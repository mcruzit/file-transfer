use std::collections::{HashMap, HashSet};
use std::sync::Arc;

use axum::extract::ws::Message;
use tokio::sync::{mpsc, RwLock};

use crate::config::Config;
use crate::protocol::{
    sanitize_text, PublicPeerInfo, ServerMessage, MAX_DEVICE_ID_LEN, MAX_NAME_LEN, MAX_ROOM_LEN,
};

pub type RoomBroadcast = (Vec<mpsc::UnboundedSender<Message>>, ServerMessage);

#[derive(Clone)]
pub struct AppState {
    pub config: Arc<Config>,
    pub registry: Arc<RwLock<RoomRegistry>>,
}

impl AppState {
    pub fn new(config: Config) -> Self {
        Self {
            config: Arc::new(config),
            registry: Arc::new(RwLock::new(RoomRegistry::default())),
        }
    }
}

struct PeerEntry {
    info: PublicPeerInfo,
    tx: mpsc::UnboundedSender<Message>,
}

#[derive(Default)]
pub struct RoomRegistry {
    peers: HashMap<String, PeerEntry>,
    rooms: HashMap<String, HashSet<String>>,
}

impl RoomRegistry {
    pub fn join_room(
        &mut self,
        peer_id: String,
        raw_name: Option<&str>,
        raw_room: Option<&str>,
        raw_device_id: Option<&str>,
        tx: mpsc::UnboundedSender<Message>,
    ) -> Vec<RoomBroadcast> {
        let short_id: String = peer_id.chars().take(4).collect();
        let fallback_name = format!("Device-{short_id}");

        let room = sanitize_text(raw_room, MAX_ROOM_LEN, "public");
        let name = sanitize_text(raw_name, MAX_NAME_LEN, &fallback_name);
        let device_id = sanitize_text(raw_device_id, MAX_DEVICE_ID_LEN, &peer_id);

        let mut updates = Vec::new();

        if let Some(prev) = self.peers.remove(&peer_id) {
            let prev_room = prev.info.room;
            if let Some(members) = self.rooms.get_mut(&prev_room) {
                members.remove(&peer_id);
                if members.is_empty() {
                    self.rooms.remove(&prev_room);
                } else if prev_room != room {
                    if let Some(update) = self.build_room_broadcast(&prev_room) {
                        updates.push(update);
                    }
                }
            }
        }

        let info = PublicPeerInfo {
            id: peer_id.clone(),
            device_id,
            name,
            room: room.clone(),
        };

        self.peers.insert(peer_id.clone(), PeerEntry { info, tx });
        self.rooms.entry(room.clone()).or_default().insert(peer_id);

        if let Some(update) = self.build_room_broadcast(&room) {
            updates.push(update);
        }

        updates
    }

    pub fn leave(&mut self, peer_id: &str) -> Option<RoomBroadcast> {
        let removed = self.peers.remove(peer_id)?;
        let room = removed.info.room;
        if let Some(members) = self.rooms.get_mut(&room) {
            members.remove(peer_id);
            if members.is_empty() {
                self.rooms.remove(&room);
                return None;
            }
        }
        self.build_room_broadcast(&room)
    }

    /// Returns `(sender_device_id, target_tx)` only if both peers exist,
    /// are distinct, and belong to the exact same room.
    pub fn resolve_same_room_target(
        &self,
        from_id: &str,
        to_id: &str,
    ) -> Option<(String, mpsc::UnboundedSender<Message>)> {
        if from_id == to_id {
            return None;
        }
        let sender = self.peers.get(from_id)?;
        let target = self.peers.get(to_id)?;
        if sender.info.room != target.info.room {
            return None;
        }
        Some((sender.info.device_id.clone(), target.tx.clone()))
    }

    fn build_room_broadcast(&self, room: &str) -> Option<RoomBroadcast> {
        let member_ids = self.rooms.get(room)?;
        let mut users = Vec::with_capacity(member_ids.len());
        let mut targets = Vec::with_capacity(member_ids.len());

        for id in member_ids {
            if let Some(entry) = self.peers.get(id) {
                users.push(entry.info.clone());
                targets.push(entry.tx.clone());
            }
        }

        users.sort_by(|a, b| a.id.cmp(&b.id));
        Some((targets, ServerMessage::UsersUpdate { users }))
    }
}

pub fn send_json(tx: &mpsc::UnboundedSender<Message>, msg: &ServerMessage) {
    if let Ok(json) = serde_json::to_string(msg) {
        let _ = tx.send(Message::Text(json.into()));
    }
}

pub fn broadcast_updates(updates: Vec<RoomBroadcast>) {
    for (targets, msg) in updates {
        if let Ok(json) = serde_json::to_string(&msg) {
            for tx in targets {
                let _ = tx.send(Message::Text(json.clone().into()));
            }
        }
    }
}
