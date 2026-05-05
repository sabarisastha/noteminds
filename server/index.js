const express = require('express');
const cors = require('cors');
const http = require('http');
const { Server } = require('socket.io');
const { v4: uuidv4 } = require('uuid');

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: "*", methods: ["GET", "POST", "PUT"] }
});

const rooms = {};

/**
 * Helper: Generates a 5-digit room code
 */
function generateCode() {
  return Math.floor(10000 + Math.random() * 90000).toString();
}

/**
 * Helper: Broadcasts the current user list to everyone in a room
 */
function broadcastUsers(roomCode) {
  const room = rooms[roomCode];
  if (!room) return;
  const userList = Object.values(room.users);
  io.to(roomCode).emit('update-users', userList);
}

// --- REST Endpoints ---

app.post('/create-room', (req, res) => {
  // Capture client IP to keep "Nearby" discovery local to the same network
  const clientIp = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
  
  const code = generateCode();
  const ownerToken = uuidv4();
  
  rooms[code] = {
    code,
    roomName: req.body.roomName || `Lab Room ${code}`,
    content: '',
    createdAt: Date.now(),
    discovery: req.body.discovery || 'hidden',
    security: req.body.security || 'open',
    passcode: req.body.passcode || null,
    ipAddress: clientIp, // Store IP for local discovery
    ownerToken,
    ownerSocketId: null,
    users: {} // Map: socketId -> { name, isOwner }
  };
  
  res.json({ code, ownerToken });
});

app.get('/nearby-rooms', (req, res) => {
  // Only show rooms created on the same Public/Local IP
  const clientIp = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
  
  const list = Object.values(rooms)
    .filter(r => r.discovery === 'visible' && r.ipAddress === clientIp)
    .map(r => ({ code: r.code, roomName: r.roomName, createdAt: r.createdAt }));
    
  res.json(list);
});

app.get('/room-status/:code', (req, res) => {
  const room = rooms[req.params.code];
  if (!room) return res.status(404).json({ error: 'Room not found' });
  res.json({ security: room.security, roomName: room.roomName });
});

app.get('/room/:code', (req, res) => {
  const room = rooms[req.params.code];
  if (!room) return res.status(404).json({ error: 'Room not found' });
  res.json({ content: room.content, security: room.security, roomName: room.roomName });
});

app.put('/room/:code', (req, res) => {
  if (rooms[req.params.code]) {
    rooms[req.params.code].content = req.body.content;
    res.json({ success: true });
  } else {
    res.status(404).json({ error: 'Room not found' });
  }
});

// --- Socket.io Real-Time Logic ---

io.on('connection', (socket) => {

  /**
   * Helper: Adds user to the list and cleans up duplicates from refreshes
   */
  function addUser(roomCode, name, isOwner) {
    const room = rooms[roomCode];
    if (!room) return;

    // Cleanup: Remove any existing entry with the same name to prevent duplicates on refresh
    Object.keys(room.users).forEach(sid => {
      if (room.users[sid].name === name) delete room.users[sid];
    });

    room.users[socket.id] = { name, isOwner };
    broadcastUsers(roomCode);
  }

  socket.on('join-room', ({ roomCode, ownerToken, passcode, guestName }) => {
    const room = rooms[roomCode];
    if (!room) return socket.emit('join-error', 'Room does not exist');

    // 1. Owner bypass (VIP Entry)
    if (ownerToken && ownerToken === room.ownerToken) {
      room.ownerSocketId = socket.id;
      socket.join(roomCode);
      socket.emit('receive-changes', room.content); // Sync existing notes immediately
      socket.emit('join-success', { isOwner: true, roomName: room.roomName });
      addUser(roomCode, 'Owner', true);
      return;
    }

    // 2. Passcode Entry
    if (room.security === 'passcode') {
      const input  = String(passcode  || '').trim();
      const actual = String(room.passcode || '').trim();
      if (input === actual) {
        socket.join(roomCode);
        socket.emit('receive-changes', room.content);
        socket.emit('join-success', { isOwner: false, roomName: room.roomName });
        addUser(roomCode, guestName || 'Guest', false);
      } else if (passcode !== undefined) {
        socket.emit('join-error', 'Incorrect passcode');
      }
      return;
    }

    // 3. Request Mode (Handshake)
    if (room.security === 'request') {
      if (room.ownerSocketId) {
        // Store temporary data on the socket object
        socket._pendingName = guestName || 'Anonymous';
        socket._pendingRoom = roomCode;
        
        io.to(room.ownerSocketId).emit('join-request', {
          guestId: socket.id,
          guestName: socket._pendingName
        });
        return socket.emit('waiting-for-approval');
      }
      return socket.emit('join-error', 'Owner is not in the room.');
    }

    // 4. Open Entry
    socket.join(roomCode);
    socket.emit('receive-changes', room.content);
    socket.emit('join-success', { isOwner: false, roomName: room.roomName });
    addUser(roomCode, guestName || 'Guest', false);
  });

  socket.on('approve-guest', ({ roomCode, guestId }) => {
    const room = rooms[roomCode];
    if (!room || room.ownerSocketId !== socket.id) return;

    const guestSocket = io.sockets.sockets.get(guestId);
    if (guestSocket) {
      guestSocket.join(roomCode);
      guestSocket.emit('receive-changes', room.content);
      guestSocket.emit('join-success', { isOwner: false, roomName: room.roomName });
      addUser(roomCode, guestSocket._pendingName || 'Guest', false);
    }
  });

  socket.on('reject-guest', ({ roomCode, guestId }) => {
    const room = rooms[roomCode];
    if (room && room.ownerSocketId === socket.id) {
      io.to(guestId).emit('request-rejected');
    }
  });

  socket.on('send-changes', ({ roomCode, content }) => {
    if (rooms[roomCode]) {
      rooms[roomCode].content = content;
      socket.to(roomCode).emit('receive-changes', content);
    }
  });

  socket.on('admin-close-room', (roomCode) => {
    const room = rooms[roomCode];
    if (room && room.ownerSocketId === socket.id) {
      io.to(roomCode).emit('room-expired', 'Admin closed the workspace.');
      delete rooms[roomCode];
    }
  });

  socket.on('disconnect', () => {
    for (const roomCode in rooms) {
      const room = rooms[roomCode];
      if (room.users[socket.id]) {
        delete room.users[socket.id];
        broadcastUsers(roomCode);
      }
    }
  });
});

/**
 * Memory Management: Auto-expire rooms after 6 hours
 */
setInterval(() => {
  const now = Date.now();
  for (const code in rooms) {
    if (now - rooms[code].createdAt > 6 * 60 * 60 * 1000) {
      io.to(code).emit('room-expired', 'Room has expired after 6 hours.');
      delete rooms[code];
    }
  }
}, 60 * 1000);

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => console.log(`Server running on port ${PORT}`));