use serde::{Deserialize, Serialize};
use serde_json::Value;

pub const MAX_WS_MESSAGE_BYTES: usize = 64 * 1024;
pub const MAX_ROOM_LEN: usize = 32;
pub const MAX_NAME_LEN: usize = 64;
pub const MAX_DEVICE_ID_LEN: usize = 64;

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct PublicPeerInfo {
    pub id: String,
    #[serde(rename = "deviceId")]
    pub device_id: String,
    pub name: String,
    pub room: String,
}

#[derive(Debug, Deserialize)]
#[serde(tag = "type", rename_all = "kebab-case")]
pub enum ClientMessage {
    Join {
        name: Option<String>,
        room: Option<String>,
        #[serde(rename = "deviceId")]
        device_id: Option<String>,
    },
    Signal {
        to: String,
        #[serde(rename = "fromDeviceId")]
        from_device_id: Option<String>,
        signal: Value,
    },
    RequestConnection {
        to: String,
        #[serde(rename = "fromDeviceId")]
        from_device_id: Option<String>,
    },
    AcceptConnection {
        to: String,
        #[serde(rename = "fromDeviceId")]
        from_device_id: Option<String>,
    },
    RejectConnection {
        to: String,
        #[serde(rename = "fromDeviceId")]
        from_device_id: Option<String>,
    },
    ClientError {
        error: Value,
    },
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(tag = "type", rename_all = "kebab-case")]
pub enum ServerMessage {
    Welcome {
        id: String,
    },
    UsersUpdate {
        users: Vec<PublicPeerInfo>,
    },
    Signal {
        from: String,
        #[serde(rename = "fromDeviceId")]
        from_device_id: String,
        signal: Value,
    },
    ConnectionRequested {
        from: String,
        #[serde(rename = "fromDeviceId")]
        from_device_id: String,
    },
    ConnectionAccepted {
        from: String,
        #[serde(rename = "fromDeviceId")]
        from_device_id: String,
    },
    ConnectionRejected {
        from: String,
        #[serde(rename = "fromDeviceId")]
        from_device_id: String,
    },
}

pub fn sanitize_text(input: Option<&str>, max_len: usize, fallback: &str) -> String {
    let cleaned: String = input
        .unwrap_or("")
        .trim()
        .chars()
        .filter(|c| !c.is_control())
        .take(max_len)
        .collect();
    let trimmed = cleaned.trim();
    if trimmed.is_empty() {
        fallback.to_string()
    } else {
        trimmed.to_string()
    }
}
