export class SignalingService extends EventTarget {
    constructor() {
        super();
        this.socket = io();
        this.localId = null;
        this.setupListeners();
    }

    setupListeners() {
        this.socket.on('connect', () => {
            this.localId = this.socket.id;
            this.emitEvent('connected', { socketId: this.socket.id });
        });

        this.socket.on('users-update', (users) => this.emitEvent('users-update', users));
        this.socket.on('connection-requested', (data) => this.emitEvent('connection-requested', data));
        this.socket.on('connection-accepted', (data) => this.emitEvent('connection-accepted', data));
        this.socket.on('signal', (data) => this.emitEvent('signal', data));
        
        // Client errors relay
        window.addEventListener('error', (event) => {
            this.socket.emit('client-error', { 
                message: event.message, 
                source: event.filename, 
                lineno: event.lineno, 
                colno: event.colno, 
                error: event.error ? event.error.stack : null 
            });
        });

        window.addEventListener('unhandledrejection', (event) => {
            this.socket.emit('client-error', { 
                message: event.reason ? event.reason.message || String(event.reason) : 'Unhandled promise rejection', 
                error: event.reason && event.reason.stack ? event.reason.stack : null 
            });
        });
    }

    joinRoom(name, room, deviceId) {
        this.socket.emit('join', { name, room, deviceId });
    }

    requestConnection(toSocketId, fromDeviceId) {
        this.socket.emit('request-connection', { to: toSocketId, from: this.localId, fromDeviceId });
    }

    acceptConnection(toSocketId, fromDeviceId) {
        this.socket.emit('accept-connection', { to: toSocketId, from: this.localId, fromDeviceId });
    }

    sendSignal(toSocketId, fromDeviceId, signal) {
        this.socket.emit('signal', { to: toSocketId, from: this.localId, fromDeviceId, signal });
    }

    emitEvent(type, detail) {
        this.dispatchEvent(new CustomEvent(type, { detail }));
    }
}
