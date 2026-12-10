const express = require('express');
const cors = require('cors');
const http = require('http');
const { Server } = require('socket.io');

const roomRoutes = require('./routes/roomRoutes');
const registerRoomSockets = require('./sockets/roomSocket');
const { startRoomCleanup } = require('./store/rooms');

const app = express();

// 1. CRITICAL: Trust the Render proxy to get real student IPs
app.set('trust proxy', true);

app.use(cors());
app.use(express.json());

// REST Endpoints
app.use('/', roomRoutes);

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*', methods: ['GET', 'POST', 'PUT'] },
});

// Socket.io Real-Time Logic
registerRoomSockets(io);

// Auto-expire rooms after 6 hours to save memory
startRoomCleanup(io);

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => console.log(`Server running on port ${PORT}`));
