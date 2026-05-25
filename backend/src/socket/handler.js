const jwt = require('jsonwebtoken');
const pool = require('../config/db');

const onlineUsers = new Map(); // userId -> socketId

module.exports = (io) => {
  // Authenticate socket connection
  io.use((socket, next) => {
    const token = socket.handshake.auth.token;
    
    if (!token) {
      return next(new Error('Unauthorized: No token provided'));
    }

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.user = decoded;
      next();
    } catch (err) {
      next(new Error('Unauthorized: Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    const userId = socket.user.id;
    const username = socket.user.username;

    onlineUsers.set(userId, socket.id);
    console.log(`🟢 User connected: ${username} (${userId})`);

    // Notify all users that someone came online
    socket.broadcast.emit('user_online', { userId, username });

    // Send current online users to newly connected client
    socket.emit('online_users', {
      users: Array.from(onlineUsers.keys()),
    });

    // Handle sending an encrypted message
    socket.on('send_message', async ({ to, ciphertext, iv }) => {
      try {
        // Validate inputs
        if (!to || !ciphertext || !iv) {
          socket.emit('message_error', { error: 'Missing required fields' });
          return;
        }

        // Save encrypted message to DB (server can't read it)
        const result = await pool.query(
          `INSERT INTO messages (sender_id, receiver_id, ciphertext, iv)
           VALUES ($1, $2, $3, $4)
           RETURNING id, sender_id, receiver_id, ciphertext, iv, created_at`,
          [userId, to, ciphertext, iv]
        );

        const message = result.rows[0];

        // Deliver to recipient if online
        const recipientSocketId = onlineUsers.get(to);
        if (recipientSocketId) {
          io.to(recipientSocketId).emit('receive_message', {
            id: message.id,
            sender_id: message.sender_id,
            receiver_id: message.receiver_id,
            ciphertext: message.ciphertext,
            iv: message.iv,
            created_at: message.created_at,
          });
        }

        // Confirm delivery to sender
        socket.emit('message_sent', {
          id: message.id,
          receiver_id: message.receiver_id,
          created_at: message.created_at,
        });
      } catch (err) {
        console.error('Send message error:', err);
        socket.emit('message_error', { error: 'Failed to send message' });
      }
    });

    // Typing indicator - user started typing
    socket.on('typing', ({ to }) => {
      const recipientSocketId = onlineUsers.get(to);
      if (recipientSocketId) {
        io.to(recipientSocketId).emit('user_typing', {
          from: userId,
          username: username,
        });
      }
    });

    // Typing indicator - user stopped typing
    socket.on('stop_typing', ({ to }) => {
      const recipientSocketId = onlineUsers.get(to);
      if (recipientSocketId) {
        io.to(recipientSocketId).emit('user_stop_typing', {
          from: userId,
        });
      }
    });

    // Handle disconnect
    socket.on('disconnect', () => {
      onlineUsers.delete(userId);
      socket.broadcast.emit('user_offline', { userId });
      console.log(`🔴 User disconnected: ${username} (${userId})`);
    });
  });
};
