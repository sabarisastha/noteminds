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
function broadcastUsers(io, roomCode) {
  const room = rooms[roomCode];
  if (!room) return;
  const userList = Object.values(room.users);
  io.to(roomCode).emit('update-users', userList);
}

/**
 * Memory Management: Auto-expire rooms after 6 hours
 */
function startRoomCleanup(io) {
  setInterval(() => {
    const now = Date.now();
    for (const code in rooms) {
      if (now - rooms[code].createdAt > 6 * 60 * 60 * 1000) {
        io.to(code).emit('room-expired', 'Room has expired after 6 hours.');
        delete rooms[code];
      }
    }
  }, 60 * 1000);
}

module.exports = {
  rooms,
  generateCode,
  broadcastUsers,
  startRoomCleanup,
};
