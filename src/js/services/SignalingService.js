export class SignalingService extends EventTarget {
    constructor() {
        super();
        this.ws = null;
        this.localId = null;
        this._joinPayload = null;
        this._reconnectAttempts = 0;
        this._reconnectTimer = null;
        this._closedManually = false;

        this.setupErrorRelays();
        this.connect();
    }

    getWsUrl() {
        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        return `${protocol}//${window.location.host}/ws`;
    }

    connect() {
        if (this._closedManually) return;
        if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
            return;
        }

        const ws = new WebSocket(this.getWsUrl());
        this.ws = ws;

        ws.addEventListener('message', (event) => {
            if (typeof event.data !== 'string') return;
            let msg;
            try {
                msg = JSON.parse(event.data);
            } catch (err) {
                console.warn('Invalid signaling message received:', err);
                return;
            }

            switch (msg.type) {
                case 'welcome':
                    this.localId = msg.id;
                    this._reconnectAttempts = 0;
                    this.emitEvent('connected', { socketId: msg.id });
                    break;
                case 'users-update':
                    this.emitEvent('users-update', msg.users || []);
                    break;
                case 'connection-requested':
                    this.emitEvent('connection-requested', {
                        from: msg.from,
                        fromDeviceId: msg.fromDeviceId
                    });
                    break;
                case 'connection-accepted':
                    this.emitEvent('connection-accepted', {
                        from: msg.from,
                        fromDeviceId: msg.fromDeviceId
                    });
                    break;
                case 'connection-rejected':
                    this.emitEvent('connection-rejected', {
                        from: msg.from,
                        fromDeviceId: msg.fromDeviceId
                    });
                    break;
                case 'signal':
                    this.emitEvent('signal', {
                        from: msg.from,
                        fromDeviceId: msg.fromDeviceId,
                        signal: msg.signal
                    });
                    break;
                default:
                    break;
            }
        });

        ws.addEventListener('close', () => {
            if (this.ws === ws) {
                this.ws = null;
            }
            if (!this._closedManually) {
                this.scheduleReconnect();
            }
        });

        ws.addEventListener('error', (err) => {
            console.warn('WebSocket signaling error:', err);
        });
    }

    scheduleReconnect() {
        if (this._reconnectTimer) return;
        const delay = Math.min(1000 * Math.pow(2, this._reconnectAttempts), 15000);
        this._reconnectAttempts += 1;
        this._reconnectTimer = setTimeout(() => {
            this._reconnectTimer = null;
            this.connect();
        }, delay);
    }

    send(payload) {
        if (this.ws && this.ws.readyState === WebSocket.OPEN) {
            this.ws.send(JSON.stringify(payload));
            return true;
        }
        return false;
    }

    setupErrorRelays() {
        window.addEventListener('error', (event) => {
            this.send({
                type: 'client-error',
                error: {
                    message: event.message,
                    source: event.filename,
                    lineno: event.lineno,
                    colno: event.colno,
                    stack: event.error ? event.error.stack : null
                }
            });
        });

        window.addEventListener('unhandledrejection', (event) => {
            this.send({
                type: 'client-error',
                error: {
                    message: event.reason ? event.reason.message || String(event.reason) : 'Unhandled promise rejection',
                    stack: event.reason && event.reason.stack ? event.reason.stack : null
                }
            });
        });
    }

    joinRoom(name, room, deviceId) {
        this._joinPayload = { name, room, deviceId };
        this.send({ type: 'join', name, room, deviceId });
    }

    requestConnection(toSocketId, fromDeviceId) {
        this.send({ type: 'request-connection', to: toSocketId, fromDeviceId });
    }

    acceptConnection(toSocketId, fromDeviceId) {
        this.send({ type: 'accept-connection', to: toSocketId, fromDeviceId });
    }

    rejectConnection(toSocketId, fromDeviceId) {
        this.send({ type: 'reject-connection', to: toSocketId, fromDeviceId });
    }

    sendSignal(toSocketId, fromDeviceId, signal) {
        this.send({ type: 'signal', to: toSocketId, fromDeviceId, signal });
    }

    emitEvent(type, detail) {
        this.dispatchEvent(new CustomEvent(type, { detail }));
    }
}
