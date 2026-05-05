const express = require('express');
const cors = require('cors');
const http = require('http');
const { Server } = require('socket.io');
const { v4: uuidv4 } = require('uuid');

const app = express();

// 1. CRITICAL: Trust the Render proxy to get real student IPs
app.set('trust proxy', true);

app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: "*", methods: ["GET", "POST", "PUT"] }
});

const rooms = {};

/**
 * Helper: Extracts a clean IP address from Render headers.
 */
function getClientIp(req) {
  let ip = req.headers['x-forwarded-for'] || req.ip || req.socket.remoteAddress;
  
  if (ip && ip.includes(',')) {
    ip = ip.split(',')[0].trim();
  }
  
  if (ip && ip.startsWith('::ffff:')) {
    ip = ip.slice(7);
  }
  
  return ip;
}

/**
 * Helper: Gets the network prefix (e.g., "157.51") for campus grouping.
 */
const getPrefix = (ip) => {
  if (!ip || typeof ip !== 'string') return 'unknown';
  // Splits "157.51.19.177" into ["157", "51"] and joins them back.
  return ip.split('.').slice(0, 2).join('.');
};

function generateCode() {
  return Math.floor(10000 + Math.random() * 90000).toString();
}

function broadcastUsers(roomCode) {
  const room = rooms[roomCode];
  if (!room) return;
  const userList = Object.values(room.users);
  io.to(roomCode).emit('update-users', userList);
}

// --- REST Endpoints ---

app.post('/create-room', (req, res) => {
  const clientIp = getClientIp(req);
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
    ipAddress: clientIp, 
    ownerToken,
    ownerSocketId: null,
    users: {} 
  };
  
  console.log(`[ROOM CREATED] Code: ${code} | IP: ${clientIp} | Prefix: ${getPrefix(clientIp)}`);
  res.json({ code, ownerToken });
});

app.get('/nearby-rooms', (req, res) => {
  const clientIp = getClientIp(req);
  const clientPrefix = getPrefix(clientIp);
  
  console.log(`[NEARBY SCAN] Request from: ${clientIp} | Matching Prefix: ${clientPrefix}`);

  const list = Object.values(rooms)
    .filter(r => {
      const isVisible = r.discovery === 'visible';
      // Match by the first two segments of the IP address
      const ipMatches = getPrefix(r.ipAddress) === clientPrefix;
      return isVisible && ipMatches;
    })
    .map(r => ({ 
      code: r.code, 
      roomName: r.roomName, 
      createdAt: r.createdAt 
    }));
    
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
  function addUser(roomCode, name, isOwner) {
    const room = rooms[roomCode];
    if (!room) return;

    Object.keys(room.users).forEach(sid => {
      if (room.users[sid].name === name) delete room.users[sid];
    });

    room.users[socket.id] = { name, isOwner };
    broadcastUsers(roomCode);
  }

  socket.on('join-room', ({ roomCode, ownerToken, passcode, guestName }) => {
    const room = rooms[roomCode];
    if (!room) return socket.emit('join-error', 'Room does not exist');

    if (ownerToken && ownerToken === room.ownerToken) {
      room.ownerSocketId = socket.id;
      socket.join(roomCode);
      socket.emit('receive-changes', room.content); 
      socket.emit('join-success', { isOwner: true, roomName: room.roomName });
      addUser(roomCode, 'Owner', true);
      return;
    }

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

    if (room.security === 'request') {
      if (room.ownerSocketId) {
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

// Auto-expire rooms after 6 hours to save memory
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
