'use strict';

const { Server } = require('socket.io');

function attachSocketServer(server, sessionMiddleware) {
  const io = new Server(server);
  io.engine.use(sessionMiddleware);
  io.use((socket, next) => {
    const session = socket.request && socket.request.session;
    const user = session && session.user;
    if (!user || user.role !== 'seller' || !user.id) {
      return next(new Error('Seller authentication is required.'));
    }
    next();
  });
  io.on('connection', (socket) => {
    const user = socket.request.session.user;
    socket.join(`seller:${user.id}`);
  });
  return io;
}

module.exports = { attachSocketServer };
