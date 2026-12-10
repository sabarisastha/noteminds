const { rooms, broadcastUsers } = require('../store/rooms');

function registerRoomSockets(io) {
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
      broadcastUsers(io, roomCode);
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
        const input = String(passcode || '').trim();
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
            guestName: socket._pendingName,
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
          broadcastUsers(io, roomCode);
        }
      }
    });
  });
}

module.exports = registerRoomSockets;
