export class WebRTCManager extends EventTarget {
    constructor(signalingService, localDeviceId) {
        super();
        this.signalingService = signalingService;
        this.localDeviceId = localDeviceId;
        this.activePeers = new Map();
        this.signalQueues = new Map();
        this.iceServers = null;
        this.iceServersPromise = null;

        // Pre-warm ICE servers so the first pairing attempt doesn't stall on fetch
        this.getIceServers();

        this.signalingService.addEventListener('signal', (e) => {
            const { from, fromDeviceId, signal } = e.detail;
            const prev = this.signalQueues.get(fromDeviceId) || Promise.resolve();
            const next = prev
                .then(() => this.handleSignal(fromDeviceId, from, signal))
                .catch(err => console.error('Error handling WebRTC signal:', err));
            this.signalQueues.set(fromDeviceId, next);
        });
    }

    async getIceServers() {
        if (this.iceServers) return this.iceServers;
        if (this.iceServersPromise) return this.iceServersPromise;

        this.iceServersPromise = (async () => {
            try {
                const response = await fetch('/api/ice-servers');
                if (!response.ok) throw new Error('HTTP error ' + response.status);
                const data = await response.json();
                this.iceServers = data.iceServers;
            } catch (e) {
                console.warn('Error fetching ICE servers, using default Google STUN:', e);
                this.iceServers = [{ urls: 'stun:stun.l.google.com:19302' }];
            } finally {
                this.iceServersPromise = null;
            }
            return this.iceServers;
        })();

        return this.iceServersPromise;
    }

    async initConnection(targetDeviceId, targetSocketId, isInitiator) {
        if (this.activePeers.has(targetDeviceId)) return;

        const iceServers = await this.getIceServers();
        if (this.activePeers.has(targetDeviceId)) return;

        const pc = new RTCPeerConnection({ iceServers });

        const peerData = {
            pc,
            dc: null,
            socketId: targetSocketId,
            pendingCandidates: [],
            disconnectTimer: null
        };
        this.activePeers.set(targetDeviceId, peerData);

        pc.onicecandidate = (event) => {
            if (event.candidate) {
                const currentSocketId = peerData.socketId;
                this.signalingService.sendSignal(currentSocketId, this.localDeviceId, { candidate: event.candidate });
            }
        };

        pc.oniceconnectionstatechange = () => {
            const state = pc.iceConnectionState;
            if (state === 'connected' || state === 'completed') {
                if (peerData.disconnectTimer) {
                    clearTimeout(peerData.disconnectTimer);
                    peerData.disconnectTimer = null;
                }
            } else if (state === 'disconnected') {
                if (!peerData.disconnectTimer) {
                    peerData.disconnectTimer = setTimeout(() => {
                        peerData.disconnectTimer = null;
                        if (pc.iceConnectionState === 'disconnected' || pc.iceConnectionState === 'failed' || pc.iceConnectionState === 'closed') {
                            this.disconnectPeer(targetDeviceId);
                        }
                    }, 6000);
                }
            } else if (state === 'failed' || state === 'closed') {
                this.disconnectPeer(targetDeviceId);
            }
        };

        if (isInitiator) {
            const dc = pc.createDataChannel('fileTransfer');
            peerData.dc = dc;
            this.setupDataChannel(targetDeviceId, dc);

            const offer = await pc.createOffer();
            await pc.setLocalDescription(offer);
            this.signalingService.sendSignal(peerData.socketId, this.localDeviceId, { sdp: offer });
        } else {
            pc.ondatachannel = (event) => {
                peerData.dc = event.channel;
                this.setupDataChannel(targetDeviceId, event.channel);
            };
        }
    }

    async handleSignal(fromDeviceId, fromSocketId, signal) {
        if (!this.activePeers.has(fromDeviceId)) {
            await this.initConnection(fromDeviceId, fromSocketId, false);
        } else {
            this.activePeers.get(fromDeviceId).socketId = fromSocketId;
        }

        const peerData = this.activePeers.get(fromDeviceId);
        if (!peerData) return;
        const { pc } = peerData;

        if (signal.sdp) {
            await pc.setRemoteDescription(new RTCSessionDescription(signal.sdp));

            if (peerData.pendingCandidates.length > 0) {
                const queued = peerData.pendingCandidates;
                peerData.pendingCandidates = [];
                for (const candidate of queued) {
                    try {
                        await pc.addIceCandidate(new RTCIceCandidate(candidate));
                    } catch (e) {
                        console.warn('Queued ICE candidate error:', e);
                    }
                }
            }

            if (signal.sdp.type === 'offer') {
                const answer = await pc.createAnswer();
                await pc.setLocalDescription(answer);
                this.signalingService.sendSignal(fromSocketId, this.localDeviceId, { sdp: answer });
            }
        } else if (signal.candidate) {
            if (!pc.remoteDescription) {
                peerData.pendingCandidates.push(signal.candidate);
            } else {
                try {
                    await pc.addIceCandidate(new RTCIceCandidate(signal.candidate));
                } catch (e) {
                    console.warn('ICE candidate error:', e);
                }
            }
        }
    }

    setupDataChannel(targetDeviceId, dc) {
        dc.binaryType = 'arraybuffer';
        dc.bufferedAmountLowThreshold = 65536;
        dc.addEventListener('open', () => this.dispatchEvent(new CustomEvent('peer-connected', { detail: { targetDeviceId } })));
        dc.addEventListener('close', () => this.disconnectPeer(targetDeviceId));
        dc.addEventListener('error', (e) => {
            console.error('DataChannel error:', e);
            this.disconnectPeer(targetDeviceId);
        });

        dc.addEventListener('message', (event) => {
            this.dispatchEvent(new CustomEvent('message-received', { detail: { targetDeviceId, data: event.data } }));
        });
    }

    disconnectPeer(targetDeviceId) {
        const peer = this.activePeers.get(targetDeviceId);
        if (peer) {
            if (peer.disconnectTimer) {
                clearTimeout(peer.disconnectTimer);
                peer.disconnectTimer = null;
            }
            this.activePeers.delete(targetDeviceId);
            this.signalQueues.delete(targetDeviceId);
            if (peer.dc) peer.dc.close();
            if (peer.pc) peer.pc.close();
            this.dispatchEvent(new CustomEvent('peer-disconnected', { detail: { targetDeviceId } }));
        }
    }

    getActivePeers() {
        return this.activePeers;
    }
}
