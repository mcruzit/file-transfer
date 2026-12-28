use axum::{extract::State, Json};
use serde::Serialize;

use crate::state::AppState;

#[derive(Debug, Serialize)]
pub struct IceServer {
    pub urls: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub username: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub credential: Option<String>,
}

#[derive(Debug, Serialize)]
pub struct IceServersResponse {
    #[serde(rename = "iceServers")]
    pub ice_servers: Vec<IceServer>,
}

pub async fn get_ice_servers(State(state): State<AppState>) -> Json<IceServersResponse> {
    let mut ice_servers = vec![IceServer {
        urls: state.config.stun_server.clone(),
        username: None,
        credential: None,
    }];

    if let Some(turn_url) = &state.config.turn_server {
        ice_servers.push(IceServer {
            urls: turn_url.clone(),
            username: Some(state.config.turn_username.clone()),
            credential: Some(state.config.turn_password.clone()),
        });
    }

    Json(IceServersResponse { ice_servers })
}
