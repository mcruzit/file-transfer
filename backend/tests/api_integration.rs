use std::net::SocketAddr;
use std::path::PathBuf;
use std::time::Duration;

use axum::body::Body;
use axum::http::{Request, StatusCode};
use file_local_transfer_backend::{build_router, config::Config, state::AppState};
use futures_util::{SinkExt, StreamExt};
use http_body_util::BodyExt;
use serde_json::{json, Value};
use tokio::net::TcpListener;
use tokio::time::timeout;
use tokio_tungstenite::{connect_async, tungstenite::Message as WsMessage};
use tower::ServiceExt;

fn test_config(turn_server: Option<&str>, static_dir: PathBuf) -> Config {
    Config {
        port: 0,
        static_dir,
        stun_server: "stun:stun.example.com:3478".to_string(),
        turn_server: turn_server.map(str::to_string),
        turn_username: "turn_user".to_string(),
        turn_password: "turn_pass".to_string(),
    }
}

async fn spawn_test_server(config: Config) -> SocketAddr {
    let app = build_router(AppState::new(config));
    let listener = TcpListener::bind("127.0.0.1:0").await.unwrap();
    let addr = listener.local_addr().unwrap();
    tokio::spawn(async move {
        let _ = axum::serve(listener, app).await;
    });
    addr
}

async fn recv_json<S>(stream: &mut S) -> Value
where
    S: StreamExt<Item = Result<WsMessage, tokio_tungstenite::tungstenite::Error>> + Unpin,
{
    loop {
        let frame = timeout(Duration::from_secs(3), stream.next())
            .await
            .expect("Timed out waiting for WebSocket message")
            .expect("WebSocket stream closed unexpectedly")
            .expect("WebSocket receive error");
        if let WsMessage::Text(text) = frame {
            return serde_json::from_str(text.as_str()).expect("Valid JSON message");
        }
    }
}

async fn send_json<S>(sink: &mut S, value: Value)
where
    S: SinkExt<WsMessage> + Unpin,
    S::Error: std::fmt::Debug,
{
    sink.send(WsMessage::Text(value.to_string().into()))
        .await
        .expect("Failed to send WebSocket message");
}

#[tokio::test]
async fn ice_servers_stun_only_and_with_turn() {
    let stun_app = build_router(AppState::new(test_config(None, PathBuf::from("."))));
    let res = stun_app
        .oneshot(
            Request::builder()
                .uri("/api/ice-servers")
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(res.status(), StatusCode::OK);
    let body = res.into_body().collect().await.unwrap().to_bytes();
    let json_val: Value = serde_json::from_slice(&body).unwrap();
    assert_eq!(
        json_val,
        json!({
            "iceServers": [
                { "urls": "stun:stun.example.com:3478" }
            ]
        })
    );

    let turn_app = build_router(AppState::new(test_config(
        Some("turn:turn.example.com:3478"),
        PathBuf::from("."),
    )));
    let res = turn_app
        .oneshot(
            Request::builder()
                .uri("/api/ice-servers")
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(res.status(), StatusCode::OK);
    let body = res.into_body().collect().await.unwrap().to_bytes();
    let json_val: Value = serde_json::from_slice(&body).unwrap();
    assert_eq!(
        json_val,
        json!({
            "iceServers": [
                { "urls": "stun:stun.example.com:3478" },
                {
                    "urls": "turn:turn.example.com:3478",
                    "username": "turn_user",
                    "credential": "turn_pass"
                }
            ]
        })
    );
}

#[tokio::test]
async fn serves_static_index_html() {
    let temp_dir = std::env::temp_dir().join(format!("flt-static-{}", uuid::Uuid::new_v4()));
    std::fs::create_dir_all(&temp_dir).unwrap();
    std::fs::write(temp_dir.join("index.html"), "<h1>P2P Transfer OK</h1>").unwrap();

    let app = build_router(AppState::new(test_config(None, temp_dir.clone())));
    let res = app
        .oneshot(Request::builder().uri("/").body(Body::empty()).unwrap())
        .await
        .unwrap();

    assert_eq!(res.status(), StatusCode::OK);
    let body = res.into_body().collect().await.unwrap().to_bytes();
    assert_eq!(std::str::from_utf8(&body).unwrap(), "<h1>P2P Transfer OK</h1>");

    let _ = std::fs::remove_dir_all(&temp_dir);
}

#[tokio::test]
async fn ws_room_lifecycle_join_request_accept_signal_disconnect() {
    let addr = spawn_test_server(test_config(None, PathBuf::from("."))).await;
    let url = format!("ws://{addr}/ws");

    let (ws_a, _) = connect_async(&url).await.unwrap();
    let (mut sink_a, mut stream_a) = ws_a.split();
    let welcome_a = recv_json(&mut stream_a).await;
    assert_eq!(welcome_a["type"], "welcome");
    let id_a = welcome_a["id"].as_str().unwrap().to_string();

    send_json(
        &mut sink_a,
        json!({ "type": "join", "name": "Linux-A", "room": "K7M9PQ", "deviceId": "dev_a" }),
    )
    .await;
    let update_a1 = recv_json(&mut stream_a).await;
    assert_eq!(update_a1["type"], "users-update");
    assert_eq!(update_a1["users"].as_array().unwrap().len(), 1);

    let (ws_b, _) = connect_async(&url).await.unwrap();
    let (mut sink_b, mut stream_b) = ws_b.split();
    let welcome_b = recv_json(&mut stream_b).await;
    assert_eq!(welcome_b["type"], "welcome");
    let id_b = welcome_b["id"].as_str().unwrap().to_string();

    send_json(
        &mut sink_b,
        json!({ "type": "join", "name": "iOS-B", "room": "K7M9PQ", "deviceId": "dev_b" }),
    )
    .await;

    let update_a2 = recv_json(&mut stream_a).await;
    let update_b1 = recv_json(&mut stream_b).await;
    assert_eq!(update_a2["users"].as_array().unwrap().len(), 2);
    assert_eq!(update_b1["users"].as_array().unwrap().len(), 2);

    // Request connection A -> B
    send_json(
        &mut sink_a,
        json!({ "type": "request-connection", "to": id_b, "fromDeviceId": "dev_a" }),
    )
    .await;
    let req_b = recv_json(&mut stream_b).await;
    assert_eq!(req_b["type"], "connection-requested");
    assert_eq!(req_b["from"], id_a);
    assert_eq!(req_b["fromDeviceId"], "dev_a");

    // Accept connection B -> A
    send_json(
        &mut sink_b,
        json!({ "type": "accept-connection", "to": id_a, "fromDeviceId": "dev_b" }),
    )
    .await;
    let acc_a = recv_json(&mut stream_a).await;
    assert_eq!(acc_a["type"], "connection-accepted");
    assert_eq!(acc_a["from"], id_b);
    assert_eq!(acc_a["fromDeviceId"], "dev_b");

    // Signal A -> B
    send_json(
        &mut sink_a,
        json!({
            "type": "signal",
            "to": id_b,
            "fromDeviceId": "dev_a",
            "signal": { "sdp": { "type": "offer", "sdp": "v=0" } }
        }),
    )
    .await;
    let sig_b = recv_json(&mut stream_b).await;
    assert_eq!(sig_b["type"], "signal");
    assert_eq!(sig_b["from"], id_a);
    assert_eq!(sig_b["signal"]["sdp"]["type"], "offer");

    // Disconnect B -> A receives updated users list with 1 peer
    drop(sink_b);
    drop(stream_b);

    let update_a3 = recv_json(&mut stream_a).await;
    assert_eq!(update_a3["type"], "users-update");
    assert_eq!(update_a3["users"].as_array().unwrap().len(), 1);
    assert_eq!(update_a3["users"][0]["id"], id_a);
}

#[tokio::test]
async fn ws_reject_connection_notifies_requester() {
    let addr = spawn_test_server(test_config(None, PathBuf::from("."))).await;
    let url = format!("ws://{addr}/ws");

    let (ws_a, _) = connect_async(&url).await.unwrap();
    let (mut sink_a, mut stream_a) = ws_a.split();
    let id_a = recv_json(&mut stream_a).await["id"].as_str().unwrap().to_string();
    send_json(
        &mut sink_a,
        json!({ "type": "join", "name": "Linux-A", "room": "REJ001", "deviceId": "dev_a" }),
    )
    .await;
    let _ = recv_json(&mut stream_a).await;

    let (ws_b, _) = connect_async(&url).await.unwrap();
    let (mut sink_b, mut stream_b) = ws_b.split();
    let id_b = recv_json(&mut stream_b).await["id"].as_str().unwrap().to_string();
    send_json(
        &mut sink_b,
        json!({ "type": "join", "name": "Android-B", "room": "REJ001", "deviceId": "dev_b" }),
    )
    .await;
    let _ = recv_json(&mut stream_a).await;
    let _ = recv_json(&mut stream_b).await;

    send_json(
        &mut sink_b,
        json!({ "type": "reject-connection", "to": id_a, "fromDeviceId": "dev_b" }),
    )
    .await;

    let rej_a = recv_json(&mut stream_a).await;
    assert_eq!(rej_a["type"], "connection-rejected");
    assert_eq!(rej_a["from"], id_b);
    assert_eq!(rej_a["fromDeviceId"], "dev_b");
}

#[tokio::test]
async fn ws_room_isolation_blocks_cross_room_messages() {
    let addr = spawn_test_server(test_config(None, PathBuf::from("."))).await;
    let url = format!("ws://{addr}/ws");

    let (ws_a, _) = connect_async(&url).await.unwrap();
    let (mut sink_a, mut stream_a) = ws_a.split();
    let _id_a = recv_json(&mut stream_a).await["id"].as_str().unwrap().to_string();
    send_json(
        &mut sink_a,
        json!({ "type": "join", "name": "PeerA", "room": "ROOM1", "deviceId": "dev_a" }),
    )
    .await;
    let _ = recv_json(&mut stream_a).await;

    let (ws_b, _) = connect_async(&url).await.unwrap();
    let (_sink_b, mut stream_b) = ws_b.split();
    let id_b = recv_json(&mut stream_b).await["id"].as_str().unwrap().to_string();
    let mut sink_b = _sink_b;
    send_json(
        &mut sink_b,
        json!({ "type": "join", "name": "PeerB", "room": "ROOM2", "deviceId": "dev_b" }),
    )
    .await;
    let _ = recv_json(&mut stream_b).await;

    // Attempt cross-room request-connection and signal
    send_json(
        &mut sink_a,
        json!({ "type": "request-connection", "to": id_b, "fromDeviceId": "dev_a" }),
    )
    .await;
    send_json(
        &mut sink_a,
        json!({ "type": "signal", "to": id_b, "fromDeviceId": "dev_a", "signal": { "test": true } }),
    )
    .await;

    let cross_room = timeout(Duration::from_millis(200), stream_b.next()).await;
    assert!(
        cross_room.is_err(),
        "Expected cross-room messages to be blocked, but received: {cross_room:?}"
    );
}
