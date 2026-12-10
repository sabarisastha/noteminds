const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { rooms, generateCode } = require('../store/rooms');

const router = express.Router();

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
  return ip.split('.').slice(0, 2).join('.');
};

router.post('/create-room', (req, res) => {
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
    users: {},
  };

  console.log(`[ROOM CREATED] Code: ${code} | IP: ${clientIp} | Prefix: ${getPrefix(clientIp)}`);
  res.json({ code, ownerToken });
});

router.get('/nearby-rooms', (req, res) => {
  const clientIp = getClientIp(req);
  const clientPrefix = getPrefix(clientIp);

  console.log(`[NEARBY SCAN] Request from: ${clientIp} | Matching Prefix: ${clientPrefix}`);

  const list = Object.values(rooms)
    .filter(r => {
      const isVisible = r.discovery === 'visible';
      const ipMatches = getPrefix(r.ipAddress) === clientPrefix;
      return isVisible && ipMatches;
    })
    .map(r => ({
      code: r.code,
      roomName: r.roomName,
      createdAt: r.createdAt,
    }));

  res.json(list);
});

router.get('/room-status/:code', (req, res) => {
  const room = rooms[req.params.code];
  if (!room) return res.status(404).json({ error: 'Room not found' });
  res.json({ security: room.security, roomName: room.roomName });
});

router.get('/room/:code', (req, res) => {
  const room = rooms[req.params.code];
  if (!room) return res.status(404).json({ error: 'Room not found' });
  res.json({ content: room.content, security: room.security, roomName: room.roomName });
});

router.put('/room/:code', (req, res) => {
  if (rooms[req.params.code]) {
    rooms[req.params.code].content = req.body.content;
    res.json({ success: true });
  } else {
    res.status(404).json({ error: 'Room not found' });
  }
});

module.exports = router;
