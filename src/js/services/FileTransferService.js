export class FileTransferService extends EventTarget {
    constructor(webrtcManager) {
        super();
        this.webrtcManager = webrtcManager;
        this.CHUNK_SIZE = 16384;
        this.peerStates = new Map(); // targetDeviceId -> state
        this.canceledTransfers = new Set(); // fileId -> true
        this.sendQueue = Promise.resolve(); // Queue for outgoing transfers

        this.webrtcManager.addEventListener('message-received', (e) => {
            this.handleMessage(e.detail.targetDeviceId, e.detail.data);
        });
    }

    async sendFiles(files) {
        for (const file of files) {
            const iterator = async function* () {
                const CHUNK_SIZE = 1048576; // Read 1MB from disk at a time
                for (let offset = 0; offset < file.size; offset += CHUNK_SIZE) {
                    const slice = file.slice(offset, offset + CHUNK_SIZE);
                    yield await new Promise(resolve => {
                        const r = new FileReader();
                        r.onload = e => resolve(new Uint8Array(e.target.result));
                        r.readAsArrayBuffer(slice);
                    });
                }
            }();
            await this.sendStream({ name: file.name, size: file.size }, iterator);
        }
    }

    async sendStream(info, iterator) {
        const fileId = crypto.randomUUID();
        this.dispatchEvent(new CustomEvent('transfer-init', { detail: { fileId, file: info, type: 'send' } }));

        const executeTransfer = async () => {
            const peersMap = this.webrtcManager.getActivePeers();
            if (peersMap.size === 0) {
                if (typeof iterator.return === 'function') await iterator.return();
                return;
            }

            if (this.canceledTransfers.has(fileId)) {
                this.canceledTransfers.delete(fileId);
                if (typeof iterator.return === 'function') await iterator.return();
                return;
            }

            // Use 16 KB chunks for reliable cross-browser WebRTC/TURN delivery
            const maxChunkSize = 16384;
            const BUFFER_THRESHOLD = 262144;
            const LOW_THRESHOLD = 65536;

            const startMsg = JSON.stringify({ type: 'start', info: { id: fileId, name: info.name, size: info.size } });
            peersMap.forEach(peer => {
                if (peer.dc && peer.dc.readyState === 'open') {
                    peer.dc.bufferedAmountLowThreshold = LOW_THRESHOLD;
                    peer.dc.send(startMsg);
                }
            });

            let offset = 0;
            let lastTickTime = performance.now();
            let lastTickBytes = 0;
            let smoothedSpeed = 0;
            let lastProgress = -1;

            try {
                for await (const chunk of iterator) {
                    if (this.canceledTransfers.has(fileId)) {
                        const abortMsg = JSON.stringify({ type: 'abort', fileId });
                        peersMap.forEach(peer => {
                            if (peer.dc && peer.dc.readyState === 'open') peer.dc.send(abortMsg);
                        });
                        this.dispatchEvent(new CustomEvent('transfer-error', { detail: { fileId, message: 'Cancelado localmente' } }));
                        this.canceledTransfers.delete(fileId);
                        return;
                    }

                    let subOffset = 0;
                    while (subOffset < chunk.length) {
                        let hasActivePeers = false;
                        peersMap.forEach(peer => {
                            if (peer.dc && peer.dc.readyState === 'open') hasActivePeers = true;
                        });

                        if (!hasActivePeers) {
                            this.dispatchEvent(new CustomEvent('transfer-error', { detail: { fileId, message: 'Conexión perdida con el destinatario' } }));
                            return; 
                        }

                        const subChunk = chunk.subarray(subOffset, subOffset + maxChunkSize);
                        subOffset += subChunk.length;

                        let congestedPeers = [];
                        peersMap.forEach(peer => {
                            if (peer.dc && peer.dc.readyState === 'open' && peer.dc.bufferedAmount > BUFFER_THRESHOLD) {
                                congestedPeers.push(peer);
                            }
                        });

                        if (congestedPeers.length > 0) {
                            await Promise.all(congestedPeers.map(peer => new Promise(resolve => {
                                const dc = peer.dc;
                                if (!dc || dc.readyState !== 'open' || dc.bufferedAmount <= dc.bufferedAmountLowThreshold) {
                                    return resolve();
                                }

                                let done = false;
                                const cleanup = () => {
                                    if (done) return;
                                    done = true;
                                    clearInterval(poll);
                                    dc.removeEventListener('bufferedamountlow', cleanup);
                                    dc.removeEventListener('close', cleanup);
                                    dc.removeEventListener('error', cleanup);
                                    resolve();
                                };

                                dc.addEventListener('bufferedamountlow', cleanup);
                                dc.addEventListener('close', cleanup);
                                dc.addEventListener('error', cleanup);
                                const poll = setInterval(() => {
                                    if (!dc || dc.readyState !== 'open' || dc.bufferedAmount <= dc.bufferedAmountLowThreshold) {
                                        cleanup();
                                    }
                                }, 50);
                            })));
                        }

                        peersMap.forEach(peer => {
                            if (peer.dc && peer.dc.readyState === 'open') peer.dc.send(subChunk);
                        });

                        offset += subChunk.length;
                        const progress = info.size > 0 ? Math.min(100, Math.round((offset / info.size) * 100)) : 100;
                        const now = performance.now();
                        const elapsedMs = now - lastTickTime;
                        if (elapsedMs >= 200 || progress === 100 || lastProgress === -1) {
                            if (elapsedMs > 0 && offset > lastTickBytes) {
                                const instSpeed = (offset - lastTickBytes) / (elapsedMs / 1000);
                                smoothedSpeed = smoothedSpeed > 0 ? (smoothedSpeed * 0.65 + instSpeed * 0.35) : instSpeed;
                                lastTickTime = now;
                                lastTickBytes = offset;
                            }
                            if (progress !== lastProgress || elapsedMs >= 250) {
                                lastProgress = progress;
                                this.dispatchEvent(new CustomEvent('transfer-progress', {
                                    detail: { fileId, progress, speed: smoothedSpeed }
                                }));
                            }
                        }
                    }
                }

                const endMsg = JSON.stringify({ type: 'end', fileId });
                peersMap.forEach(peer => {
                    if (peer.dc && peer.dc.readyState === 'open') peer.dc.send(endMsg);
                });
                this.dispatchEvent(new CustomEvent('transfer-complete', { detail: { fileId, streamComplete: true } }));
            } catch (err) {
                console.error('Error during sendStream:', err);
                this.dispatchEvent(new CustomEvent('transfer-error', { detail: { fileId, message: 'Error al procesar stream' } }));
            }
        };

        this.sendQueue = this.sendQueue.then(executeTransfer).catch(console.error);
        return this.sendQueue;
    }

    handleMessage(targetDeviceId, data) {
        let state = this.peerStates.get(targetDeviceId);
        if (!state) {
            state = { fileId: null, info: null, chunks: [], size: 0, useStream: false, port: null };
            this.peerStates.set(targetDeviceId, state);
        }

        if (typeof data === 'string') {
            const msg = JSON.parse(data);
            if (msg.type === 'start') {
                state.fileId = msg.info.id || crypto.randomUUID();
                // Sanitize filename to prevent Directory Traversal attacks (e.g. ../../../etc/passwd)
                const safeName = msg.info.name.replace(/^.*[\\\/]/, '') || 'Archivo';
                state.info = { ...msg.info, name: safeName };
                state.size = 0;
                state.lastTickTime = performance.now();
                state.lastTickBytes = 0;
                state.smoothedSpeed = 0;
                state.lastProgress = -1;
                
                const STREAM_MIN_SIZE = 250 * 1024 * 1024; // Stream via SW only for files > 250 MB
                if (navigator.serviceWorker && navigator.serviceWorker.controller && state.info.size > STREAM_MIN_SIZE) {
                    state.useStream = true;
                    state.streamUrl = `/stream-download/${state.fileId}`;
                    const channel = new MessageChannel();
                    state.port = channel.port1;
                    
                    navigator.serviceWorker.controller.postMessage({
                        type: 'create-stream',
                        url: state.streamUrl,
                        headers: {
                            'Content-Type': 'application/octet-stream',
                            'Content-Disposition': `attachment; filename="${encodeURIComponent(state.info.name)}"`,
                            'Content-Length': state.info.size.toString()
                        }
                    }, [channel.port2]);

                    state.port.onmessage = (e) => {
                        if (e.data === 'ready') {
                            this.dispatchEvent(new CustomEvent('transfer-init', { 
                                detail: { fileId: state.fileId, file: state.info, type: 'receive', streamUrl: state.streamUrl } 
                            }));
                        } else if (e.data === 'abort') {
                            this.cancelTransfer(state.fileId);
                        }
                    };
                } else {
                    state.useStream = false;
                    state.chunks = [];
                    this.dispatchEvent(new CustomEvent('transfer-init', { detail: { fileId: state.fileId, file: state.info, type: 'receive' } }));
                }
            } else if (msg.type === 'abort') {
                // Si nosotros somos el remitente y el destinatario canceló
                if (msg.fileId) {
                    this.canceledTransfers.add(msg.fileId);
                    this.dispatchEvent(new CustomEvent('transfer-error', { detail: { fileId: msg.fileId, message: 'Cancelado por el destinatario' } }));
                }

                // Si nosotros somos el destinatario y el remitente canceló
                if (state.fileId) {
                    if (state.useStream && state.port) {
                        state.port.postMessage('abort');
                    }
                    this.dispatchEvent(new CustomEvent('transfer-error', { detail: { fileId: state.fileId, message: 'Cancelado por el remitente' } }));
                }
                
                this.peerStates.delete(targetDeviceId);
            } else if (msg.type === 'end') {
                if (state.useStream) {
                    state.port.postMessage('end');
                    this.dispatchEvent(new CustomEvent('transfer-complete', { 
                        detail: { fileId: state.fileId, filename: state.info.name, streamComplete: true } 
                    }));
                } else {
                    const blob = new Blob(state.chunks, { type: 'application/octet-stream' });
                    const url = URL.createObjectURL(blob);

                    this.dispatchEvent(new CustomEvent('transfer-complete', {
                        detail: { fileId: state.fileId, url, filename: state.info.name }
                    }));
                    state.chunks = []; // Clear memory immediately after Blob creation
                    state.fileId = null;
                }
            }
        } else {
            if (state.fileId) {
                const byteLen = data.byteLength || data.size;
                if (state.useStream) {
                    if (data instanceof ArrayBuffer) {
                        state.port.postMessage(data, [data]); // Transfer ownership to save RAM
                    } else {
                        state.port.postMessage(data);
                    }
                } else {
                    state.chunks.push(data);
                }
                state.size += byteLen;
                const progress = state.info.size > 0 ? Math.min(100, Math.round((state.size / state.info.size) * 100)) : 100;
                const now = performance.now();
                const elapsedMs = now - state.lastTickTime;
                if (elapsedMs >= 200 || progress === 100 || state.lastProgress === -1) {
                    if (elapsedMs > 0 && state.size > state.lastTickBytes) {
                        const instSpeed = (state.size - state.lastTickBytes) / (elapsedMs / 1000);
                        state.smoothedSpeed = state.smoothedSpeed > 0 ? (state.smoothedSpeed * 0.65 + instSpeed * 0.35) : instSpeed;
                        state.lastTickTime = now;
                        state.lastTickBytes = state.size;
                    }
                    if (progress !== state.lastProgress || elapsedMs >= 250) {
                        state.lastProgress = progress;
                        this.dispatchEvent(new CustomEvent('transfer-progress', {
                            detail: { fileId: state.fileId, progress, speed: state.smoothedSpeed }
                        }));
                    }
                }
            }
        }
    }

    cancelTransfer(fileId) {
        this.canceledTransfers.add(fileId);
        
        // Notify peers if it's an active receive
        this.peerStates.forEach((state, deviceId) => {
            if (state.fileId === fileId) {
                if (state.useStream && state.port) {
                    state.port.postMessage('abort');
                }
                const peer = this.webrtcManager.getActivePeers().get(deviceId);
                if (peer && peer.dc && peer.dc.readyState === 'open') {
                    peer.dc.send(JSON.stringify({ type: 'abort', fileId }));
                }
                this.dispatchEvent(new CustomEvent('transfer-error', { detail: { fileId, message: 'Cancelado localmente' } }));
                this.peerStates.delete(deviceId);
            }
        });
    }

    peerDisconnected(targetDeviceId) {
        const state = this.peerStates.get(targetDeviceId);
        if (state && state.fileId) {
            if (state.useStream && state.port) {
                state.port.postMessage('abort');
            }
            this.dispatchEvent(new CustomEvent('transfer-error', { detail: { fileId: state.fileId, message: 'Conexión perdida' } }));
            this.peerStates.delete(targetDeviceId);
        }
    }
}
