export class WebRTCManager extends EventTarget {
    constructor(signalingService, localDeviceId) {
        super();
        this.signalingService = signalingService;
        this.localDeviceId = localDeviceId;
        this.activePeers = new Map();
        this.iceServers = null;

        this.signalingService.addEventListener('signal', async (e) => {
            const { from, fromDeviceId, signal } = e.detail;
            await this.handleSignal(fromDeviceId, from, signal);
        });
    }

    async getIceServers() {
        if (this.iceServers) return this.iceServers;
        try {
            const response = await fetch('/api/ice-servers');
            if (!response.ok) throw new Error('HTTP error ' + response.status);
            const data = await response.json();
            this.iceServers = data.iceServers;
        } catch (e) {
            console.warn('Error fetching ICE servers, using default Google STUN:', e);
            this.iceServers = [{ urls: 'stun:stun.l.google.com:19302' }];
        }
        return this.iceServers;
    }

    async initConnection(targetDeviceId, targetSocketId, isInitiator) {
        if (this.activePeers.has(targetDeviceId)) return;

        const iceServers = await this.getIceServers();
        const pc = new RTCPeerConnection({ iceServers });
        
        const peerData = { pc, dc: null, socketId: targetSocketId };
        this.activePeers.set(targetDeviceId, peerData);

        pc.onicecandidate = (event) => {
            if (event.candidate) {
                const currentSocketId = peerData.socketId; 
                this.signalingService.sendSignal(currentSocketId, this.localDeviceId, { candidate: event.candidate });
            }
        };

        pc.oniceconnectionstatechange = () => {
            if (pc.iceConnectionState === 'failed' || pc.iceConnectionState === 'closed' || pc.iceConnectionState === 'disconnected') {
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

        const { pc } = this.activePeers.get(fromDeviceId);

        if (signal.sdp) {
            await pc.setRemoteDescription(new RTCSessionDescription(signal.sdp));
            if (signal.sdp.type === 'offer') {
                const answer = await pc.createAnswer();
                await pc.setLocalDescription(answer);
                this.signalingService.sendSignal(fromSocketId, this.localDeviceId, { sdp: answer });
            }
        } else if (signal.candidate) {
            try {
                await pc.addIceCandidate(new RTCIceCandidate(signal.candidate));
            } catch (e) {
                console.warn("ICE candidate error:", e);
            }
        }
    }

    setupDataChannel(targetDeviceId, dc) {
        dc.binaryType = 'arraybuffer';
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
            if (peer.dc) peer.dc.close();
            if (peer.pc) peer.pc.close();
            this.activePeers.delete(targetDeviceId);
            this.dispatchEvent(new CustomEvent('peer-disconnected', { detail: { targetDeviceId } }));
        }
    }

    getActivePeers() {
        return this.activePeers;
    }
}
