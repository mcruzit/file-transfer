import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import { internalIpV4 } from 'internal-ip';

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
    cors: {
        origin: "*",
        methods: ["GET", "POST"]
    }
});

app.use(express.static('public'));

app.get('/api/ice-servers', (req, res) => {
    const iceServers = [
        { urls: process.env.STUN_SERVER || 'stun:stun.l.google.com:19302' }
    ];
    if (process.env.TURN_SERVER) {
        iceServers.push({
            urls: process.env.TURN_SERVER,
            username: process.env.TURN_USERNAME || '',
            credential: process.env.TURN_PASSWORD || ''
        });
    }
    res.json({ iceServers });
});

const users = new Map();

const getUsersInRoom = (roomName) => {
    return Array.from(users.values()).filter(u => u.room === roomName);
};

io.on('connection', (socket) => {
    console.log('User connected:', socket.id);

    socket.on('join', (userData) => {
        const roomName = userData.room || 'public';
        socket.join(roomName);

        users.set(socket.id, {
            id: socket.id,
            deviceId: userData.deviceId || socket.id,
            name: userData.name || `Device-${socket.id.substr(0, 4)}`,
            ip: socket.handshake.address,
            room: roomName
        });

        // Broadcast updated user list ONLY to the room
        io.to(roomName).emit('users-update', getUsersInRoom(roomName));
    });

    socket.on('signal', ({ to, from, fromDeviceId, signal }) => {
        io.to(to).emit('signal', { from, fromDeviceId, signal });
    });

    socket.on('request-connection', ({ to, from, fromDeviceId }) => {
        io.to(to).emit('connection-requested', { from, fromDeviceId });
    });

    socket.on('accept-connection', ({ to, from, fromDeviceId }) => {
        io.to(to).emit('connection-accepted', { from, fromDeviceId });
    });

    socket.on('client-error', (err) => {
        console.error(`[Client Error from ${socket.id}]:`, err);
    });

    socket.on('disconnect', () => {
        console.log('User disconnected:', socket.id);
        const user = users.get(socket.id);
        if (user) {
            const roomName = user.room;
            users.delete(socket.id);
            io.to(roomName).emit('users-update', getUsersInRoom(roomName));
        } else {
            users.delete(socket.id);
        }
    });
});

const PORT = process.env.PORT || 3000;

async function start() {
    const ip = await internalIpV4();
    server.listen(PORT, '0.0.0.0', () => {
        console.log(`
🚀 Servidor iniciado con éxito!
   - Accede desde este equipo: http://localhost:${PORT}
   - Accede desde otro equipo: http://${ip || 'TU_IP_LOCAL'}:${PORT}
    `);
    });
}

start();
