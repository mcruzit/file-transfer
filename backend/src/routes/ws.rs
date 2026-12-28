use std::time::Duration;

use axum::{
    extract::{
        ws::{Message, WebSocket, WebSocketUpgrade},
        State,
    },
    response::IntoResponse,
};
use futures_util::{SinkExt, StreamExt};
use tokio::sync::mpsc;
use tokio::time::{interval, Instant};
use uuid::Uuid;

use crate::protocol::{ClientMessage, ServerMessage, MAX_WS_MESSAGE_BYTES};
use crate::state::{broadcast_updates, send_json, AppState};

const HEARTBEAT_INTERVAL: Duration = Duration::from_secs(25);
const CLIENT_TIMEOUT: Duration = Duration::from_secs(55);

pub async fn ws_handler(
    ws: WebSocketUpgrade,
    State(state): State<AppState>,
) -> impl IntoResponse {
    ws.max_message_size(MAX_WS_MESSAGE_BYTES)
        .on_upgrade(move |socket| handle_socket(socket, state))
}

async fn handle_socket(socket: WebSocket, state: AppState) {
    let peer_id = Uuid::new_v4().to_string();
    let (mut sender, mut receiver) = socket.split();
    let (tx, mut rx) = mpsc::unbounded_channel::<Message>();

    send_json(&tx, &ServerMessage::Welcome { id: peer_id.clone() });

    let send_task = tokio::spawn(async move {
        while let Some(msg) = rx.recv().await {
            if sender.send(msg).await.is_err() {
                break;
            }
        }
    });

    let mut heartbeat = interval(HEARTBEAT_INTERVAL);
    // Consume immediate first tick
    heartbeat.tick().await;
    let mut last_activity = Instant::now();

    loop {
        tokio::select! {
            _ = heartbeat.tick() => {
                if last_activity.elapsed() > CLIENT_TIMEOUT {
                    tracing::debug!(peer_id = %peer_id, "Closing stale WebSocket connection");
                    break;
                }
                if tx.send(Message::Ping(vec![].into())).is_err() {
                    break;
                }
            }
            incoming = receiver.next() => {
                match incoming {
                    Some(Ok(Message::Text(text))) => {
                        last_activity = Instant::now();
                        handle_text_message(text.as_str(), &peer_id, &tx, &state).await;
                    }
                    Some(Ok(Message::Pong(_))) | Some(Ok(Message::Ping(_))) => {
                        last_activity = Instant::now();
                    }
                    Some(Ok(Message::Close(_))) | None => break,
                    Some(Ok(_)) => {
                        last_activity = Instant::now();
                    }
                    Some(Err(err)) => {
                        tracing::debug!(peer_id = %peer_id, error = %err, "WebSocket receive error");
                        break;
                    }
                }
            }
        }
    }

    let update = {
        let mut registry = state.registry.write().await;
        registry.leave(&peer_id)
    };
    if let Some(broadcast) = update {
        broadcast_updates(vec![broadcast]);
    }

    send_task.abort();
    tracing::debug!(peer_id = %peer_id, "Peer disconnected");
}

async fn handle_text_message(
    text: &str,
    peer_id: &str,
    tx: &mpsc::UnboundedSender<Message>,
    state: &AppState,
) {
    let msg = match serde_json::from_str::<ClientMessage>(text) {
        Ok(parsed) => parsed,
        Err(err) => {
            tracing::debug!(peer_id = %peer_id, error = %err, "Invalid client WebSocket payload");
            return;
        }
    };

    match msg {
        ClientMessage::Join {
            name,
            room,
            device_id,
        } => {
            let updates = {
                let mut registry = state.registry.write().await;
                registry.join_room(
                    peer_id.to_string(),
                    name.as_deref(),
                    room.as_deref(),
                    device_id.as_deref(),
                    tx.clone(),
                )
            };
            broadcast_updates(updates);
        }
        ClientMessage::RequestConnection { to, from_device_id } => {
            let target = {
                let registry = state.registry.read().await;
                registry.resolve_same_room_target(peer_id, &to)
            };
            if let Some((registered_device_id, target_tx)) = target {
                let effective_device_id = from_device_id
                    .filter(|s| !s.trim().is_empty())
                    .unwrap_or(registered_device_id);
                send_json(
                    &target_tx,
                    &ServerMessage::ConnectionRequested {
                        from: peer_id.to_string(),
                        from_device_id: effective_device_id,
                    },
                );
            }
        }
        ClientMessage::AcceptConnection { to, from_device_id } => {
            let target = {
                let registry = state.registry.read().await;
                registry.resolve_same_room_target(peer_id, &to)
            };
            if let Some((registered_device_id, target_tx)) = target {
                let effective_device_id = from_device_id
                    .filter(|s| !s.trim().is_empty())
                    .unwrap_or(registered_device_id);
                send_json(
                    &target_tx,
                    &ServerMessage::ConnectionAccepted {
                        from: peer_id.to_string(),
                        from_device_id: effective_device_id,
                    },
                );
            }
        }
        ClientMessage::RejectConnection { to, from_device_id } => {
            let target = {
                let registry = state.registry.read().await;
                registry.resolve_same_room_target(peer_id, &to)
            };
            if let Some((registered_device_id, target_tx)) = target {
                let effective_device_id = from_device_id
                    .filter(|s| !s.trim().is_empty())
                    .unwrap_or(registered_device_id);
                send_json(
                    &target_tx,
                    &ServerMessage::ConnectionRejected {
                        from: peer_id.to_string(),
                        from_device_id: effective_device_id,
                    },
                );
            }
        }
        ClientMessage::Signal {
            to,
            from_device_id,
            signal,
        } => {
            let target = {
                let registry = state.registry.read().await;
                registry.resolve_same_room_target(peer_id, &to)
            };
            if let Some((registered_device_id, target_tx)) = target {
                let effective_device_id = from_device_id
                    .filter(|s| !s.trim().is_empty())
                    .unwrap_or(registered_device_id);
                send_json(
                    &target_tx,
                    &ServerMessage::Signal {
                        from: peer_id.to_string(),
                        from_device_id: effective_device_id,
                        signal,
                    },
                );
            }
        }
        ClientMessage::ClientError { error } => {
            tracing::warn!(peer_id = %peer_id, error = %error, "Client error reported");
        }
    }
}
