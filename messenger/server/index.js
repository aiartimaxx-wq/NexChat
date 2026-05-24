require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*', methods: ['GET', 'POST'] }
});

// Middleware
app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Ensure uploads dir exists
if (!fs.existsSync('./uploads')) fs.mkdirSync('./uploads');

// Database
const db = require('./database');

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/users', require('./routes/users'));
app.use('/api/chats', require('./routes/chats'));
app.use('/api/messages', require('./routes/messages'));
app.use('/api/upload', require('./routes/upload'));

// Socket.io
const onlineUsers = new Map(); // userId -> socketId

io.on('connection', (socket) => {
  console.log('New connection:', socket.id);

  socket.on('user:online', (userId) => {
    onlineUsers.set(userId, socket.id);
    socket.userId = userId;
    io.emit('users:online', Array.from(onlineUsers.keys()));
  });

  socket.on('join:chat', (chatId) => {
    socket.join(`chat:${chatId}`);
  });

  socket.on('leave:chat', (chatId) => {
    socket.leave(`chat:${chatId}`);
  });

  socket.on('message:send', (data) => {
    // Broadcast to chat room
    io.to(`chat:${data.chatId}`).emit('message:new', data);
  });

  socket.on('typing:start', (data) => {
    socket.to(`chat:${data.chatId}`).emit('typing:start', { userId: data.userId, chatId: data.chatId });
  });

  socket.on('typing:stop', (data) => {
    socket.to(`chat:${data.chatId}`).emit('typing:stop', { userId: data.userId, chatId: data.chatId });
  });

  socket.on('message:read', (data) => {
    io.to(`chat:${data.chatId}`).emit('message:read', data);
  });

  socket.on('disconnect', () => {
    if (socket.userId) {
      onlineUsers.delete(socket.userId);
      io.emit('users:online', Array.from(onlineUsers.keys()));
    }
  });
});

// Make io available in routes
app.set('io', io);

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => console.log(`Server running on port ${PORT}`));
