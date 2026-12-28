use std::env;
use std::path::PathBuf;

#[derive(Clone, Debug)]
pub struct Config {
    pub port: u16,
    pub static_dir: PathBuf,
    pub stun_server: String,
    pub turn_server: Option<String>,
    pub turn_username: String,
    pub turn_password: String,
}

impl Config {
    pub fn from_env() -> Self {
        let port = env::var("PORT")
            .ok()
            .and_then(|v| v.parse::<u16>().ok())
            .unwrap_or(3000);

        let static_dir = env::var("STATIC_DIR")
            .ok()
            .map(|v| v.trim().to_string())
            .filter(|v| !v.is_empty())
            .map(PathBuf::from)
            .unwrap_or_else(|| PathBuf::from("public"));

        let stun_server = env::var("STUN_SERVER")
            .ok()
            .map(|v| v.trim().to_string())
            .filter(|v| !v.is_empty())
            .unwrap_or_else(|| "stun:stun.l.google.com:19302".to_string());

        let turn_server = env::var("TURN_SERVER")
            .ok()
            .map(|v| v.trim().to_string())
            .filter(|v| !v.is_empty());

        let turn_username = env::var("TURN_USERNAME").unwrap_or_default();
        let turn_password = env::var("TURN_PASSWORD").unwrap_or_default();

        Self {
            port,
            static_dir,
            stun_server,
            turn_server,
            turn_username,
            turn_password,
        }
    }
}
