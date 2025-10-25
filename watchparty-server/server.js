/**
 * Watch Party Server
 * Real-time video synchronization for group watching
 */

const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
require('dotenv').config();

const app = express();
const server = http.createServer(app);

// Socket.IO configuration
const io = socketIo(server, {
  cors: {
    origin: process.env.ALLOWED_ORIGINS?.split(',') || ['https://monstermunchers.club', 'http://localhost:3000'],
    methods: ['GET', 'POST'],
    credentials: true
  },
  transports: ['websocket', 'polling']
});

// Middleware
app.use(cors());
app.use(express.json());

// Constants
const PORT = process.env.PORT || 3002;
const MAX_PARTICIPANTS_PER_ROOM = parseInt(process.env.MAX_PARTICIPANTS_PER_ROOM) || 10;
const ROOM_CLEANUP_INTERVAL = parseInt(process.env.ROOM_CLEANUP_INTERVAL) || 300000; // 5 minutes

// In-memory storage for active rooms and sessions
const rooms = new Map();
const userSessions = new Map();
const messageHistory = new Map();

// Database setup
const dbPath = process.env.DATABASE_PATH || path.join(__dirname, 'data', 'watchparty.db');
const db = new sqlite3.Database(dbPath);

// Initialize database
function initializeDatabase() {
  db.serialize(() => {
    // Create rooms table
    db.run(`
      CREATE TABLE IF NOT EXISTS rooms (
        id TEXT PRIMARY KEY,
        host_id TEXT NOT NULL,
        video_url TEXT NOT NULL,
        video_title TEXT NOT NULL,
        max_participants INTEGER DEFAULT 10,
        is_public BOOLEAN DEFAULT TRUE,
        password TEXT,
        settings TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create participants table
    db.run(`
      CREATE TABLE IF NOT EXISTS participants (
        id TEXT PRIMARY KEY,
        room_id TEXT NOT NULL,
        user_id TEXT NOT NULL,
        username TEXT NOT NULL,
        joined_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        last_active_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        is_host BOOLEAN DEFAULT FALSE,
        FOREIGN KEY (room_id) REFERENCES rooms (id) ON DELETE CASCADE
      )
    `);

    // Create messages table
    db.run(`
      CREATE TABLE IF NOT EXISTS messages (
        id TEXT PRIMARY KEY,
        room_id TEXT NOT NULL,
        user_id TEXT NOT NULL,
        username TEXT NOT NULL,
        content TEXT NOT NULL,
        type TEXT DEFAULT 'text',
        timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (room_id) REFERENCES rooms (id) ON DELETE CASCADE
      )
    `);

    // Create analytics table
    db.run(`
      CREATE TABLE IF NOT EXISTS analytics (
        id TEXT PRIMARY KEY,
        room_id TEXT NOT NULL,
        event_type TEXT NOT NULL,
        data TEXT,
        timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (room_id) REFERENCES rooms (id) ON DELETE CASCADE
      )
    `);

    console.log('🗄️ Database initialized');
  });
}

// Utility functions
function generateId() {
  return Math.random().toString(36).substr(2, 9);
}

function generateRoomId() {
  return 'room_' + Math.random().toString(36).substr(2, 9);
}

function trackAnalytics(roomId, eventType, data = {}) {
  const analyticsData = {
    id: generateId(),
    roomId,
    eventType,
    data: JSON.stringify(data),
    timestamp: new Date().toISOString()
  };

  db.run(
    'INSERT INTO analytics (id, room_id, event_type, data, timestamp) VALUES (?, ?, ?, ?, ?)',
    [analyticsData.id, analyticsData.roomId, analyticsData.eventType, analyticsData.data, analyticsData.timestamp],
    (err) => {
      if (err) console.error('Failed to track analytics:', err);
    }
  );
}

// Room management
function createRoom(roomData, userId) {
  const roomId = generateRoomId();

  const room = {
    id: roomId,
    hostId: userId,
    videoUrl: roomData.videoUrl,
    videoTitle: roomData.videoTitle || 'Watch Party',
    currentVideoTime: 0,
    isPlaying: false,
    participantIds: [userId],
    maxParticipants: roomData.maxParticipants || MAX_PARTICIPANTS_PER_ROOM,
    isPublic: roomData.isPublic !== false,
    password: roomData.password,
    createdAt: new Date(),
    updatedAt: new Date(),
    settings: {
      allowControl: roomData.settings?.allowControl !== false,
      allowChat: roomData.settings?.allowChat !== false,
      autoSync: roomData.settings?.autoSync !== false,
      syncThreshold: roomData.settings?.syncThreshold || 2
    }
  };

  // Store in memory
  rooms.set(roomId, room);
  messageHistory.set(roomId, []);

  // Store in database
  db.run(
    `INSERT INTO rooms (id, host_id, video_url, video_title, max_participants, is_public, password, settings)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [room.id, room.hostId, room.videoUrl, room.videoTitle, room.maxParticipants, room.isPublic ? 1 : 0, room.password, JSON.stringify(room.settings)],
    (err) => {
      if (err) console.error('Failed to save room to database:', err);
    }
  );

  trackAnalytics(roomId, 'room_created', { hostId: userId, videoTitle: room.videoTitle });

  return room;
}

function joinRoom(roomId, userId, username, password = null) {
  const room = rooms.get(roomId);

  if (!room) {
    throw new Error('Room not found');
  }

  // Check password for private rooms
  if (room.password && room.password !== password) {
    throw new Error('Invalid password');
  }

  // Check if room is full
  if (room.participantIds.length >= room.maxParticipants) {
    throw new Error('Room is full');
  }

  // Add participant if not already in room
  if (!room.participantIds.includes(userId)) {
    room.participantIds.push(userId);
    room.updatedAt = new Date();

    // Store participant in database
    db.run(
      'INSERT INTO participants (id, room_id, user_id, username, is_host) VALUES (?, ?, ?, ?, ?)',
      [generateId(), roomId, userId, username, room.hostId === userId],
      (err) => {
        if (err) console.error('Failed to save participant:', err);
      }
    );

    trackAnalytics(roomId, 'participant_joined', { userId, username });
  }

  return room;
}

function leaveRoom(roomId, userId) {
  const room = rooms.get(roomId);

  if (!room) return;

  // Remove participant
  room.participantIds = room.participantIds.filter(id => id !== userId);
  room.updatedAt = new Date();

  // Remove from database
  db.run(
    'DELETE FROM participants WHERE room_id = ? AND user_id = ?',
    [roomId, userId],
    (err) => {
      if (err) console.error('Failed to remove participant:', err);
    }
  );

  trackAnalytics(roomId, 'participant_left', { userId });

  // If host left and there are still participants, assign new host
  if (room.hostId === userId && room.participantIds.length > 0) {
    room.hostId = room.participantIds[0];
    io.to(roomId).emit('hostChanged', { newHostId: room.hostId });
    trackAnalytics(roomId, 'host_changed', { newHostId: room.hostId });
  }

  // Delete room if empty
  if (room.participantIds.length === 0) {
    rooms.delete(roomId);
    messageHistory.delete(roomId);

    db.run('DELETE FROM rooms WHERE id = ?', [roomId], (err) => {
      if (err) console.error('Failed to delete room:', err);
    });

    trackAnalytics(roomId, 'room_deleted');
  }
}

function addMessage(roomId, userId, username, content, type = 'text') {
  const message = {
    id: generateId(),
    roomId,
    userId,
    username,
    content,
    type,
    timestamp: new Date()
  };

  // Store in memory history
  const history = messageHistory.get(roomId) || [];
  history.push(message);

  // Keep only last 100 messages
  if (history.length > 100) {
    history.shift();
  }
  messageHistory.set(roomId, history);

  // Store in database
  db.run(
    'INSERT INTO messages (id, room_id, user_id, username, content, type, timestamp) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [message.id, roomId, userId, username, content, type, message.timestamp.toISOString()],
    (err) => {
      if (err) console.error('Failed to save message:', err);
    }
  );

  trackAnalytics(roomId, 'message_sent', { userId, type });

  return message;
}

// Socket.IO connection handling
io.on('connection', (socket) => {
  console.log(`👤 User connected: ${socket.id}`);

  // Store user session
  const userId = socket.handshake.query.userId || `user_${generateId()}`;
  const username = socket.handshake.query.username || `User${Math.floor(Math.random() * 1000)}`;

  userSessions.set(socket.id, { userId, username });

  socket.emit('connected', { userId, username });
  console.log(`🎬 User ${userId} (${username}) connected`);

  // Create room
  socket.on('createRoom', (roomData) => {
    try {
      const room = createRoom(roomData, userId);
      socket.join(room.id);

      socket.emit('roomCreated', room);
      console.log(`🏠 Room created: ${room.id} by ${userId}`);

      trackAnalytics(room.id, 'room_created', { userId, videoTitle: room.videoTitle });
    } catch (error) {
      socket.emit('error', { message: error.message });
      console.error('Create room error:', error);
    }
  });

  // Join room
  socket.on('joinRoom', ({ roomId, password }) => {
    try {
      const room = joinRoom(roomId, userId, username, password);
      socket.join(room.id);

      // Send room data to user
      socket.emit('roomJoined', {
        ...room,
        messages: messageHistory.get(room.id) || []
      });

      // Notify other participants
      socket.to(room.id).emit('participantJoined', {
        userId,
        username,
        participantCount: room.participantIds.length
      });

      console.log(`👥 ${username} joined room: ${room.id}`);
    } catch (error) {
      socket.emit('error', { message: error.message });
      console.error('Join room error:', error);
    }
  });

  // Leave room
  socket.on('leaveRoom', () => {
    const userSession = userSessions.get(socket.id);
    if (!userSession) return;

    // Find rooms user is in
    rooms.forEach((room, roomId) => {
      if (room.participantIds.includes(userSession.userId)) {
        leaveRoom(roomId, userSession.userId);
        socket.leave(roomId);

        socket.to(roomId).emit('participantLeft', {
          userId: userSession.userId,
          participantCount: room.participantIds.length
        });
      }
    });
  });

  // Video control events
  socket.on('play', (data) => {
    const { roomId } = data;
    const room = rooms.get(roomId);

    if (!room || room.hostId !== userId) return;

    room.isPlaying = true;
    room.updatedAt = new Date();

    socket.to(roomId).emit('play', { userId, timestamp: Date.now() });
    trackAnalytics(roomId, 'play', { userId });
  });

  socket.on('pause', (data) => {
    const { roomId } = data;
    const room = rooms.get(roomId);

    if (!room || room.hostId !== userId) return;

    room.isPlaying = false;
    room.updatedAt = new Date();

    socket.to(roomId).emit('pause', { userId, timestamp: Date.now() });
    trackAnalytics(roomId, 'pause', { userId });
  });

  socket.on('seek', (data) => {
    const { roomId, time } = data;
    const room = rooms.get(roomId);

    if (!room || room.hostId !== userId) return;

    room.currentVideoTime = time;
    room.updatedAt = new Date();

    socket.to(roomId).emit('seek', { userId, time, timestamp: Date.now() });
    trackAnalytics(roomId, 'seek', { userId, time });
  });

  socket.on('volume', (data) => {
    const { roomId, volume } = data;
    const room = rooms.get(roomId);

    if (!room || room.hostId !== userId) return;

    socket.to(roomId).emit('volume', { userId, volume, timestamp: Date.now() });
    trackAnalytics(roomId, 'volume', { userId, volume });
  });

  // Chat messages
  socket.on('sendMessage', (data) => {
    const { roomId, content, type = 'text' } = data;
    const room = rooms.get(roomId);

    if (!room || !room.settings.allowChat) return;

    const message = addMessage(roomId, userId, username, content, type);

    // Broadcast to all participants in room
    io.to(roomId).emit('messageReceived', message);
  });

  // Get public rooms
  socket.on('getPublicRooms', () => {
    const publicRooms = Array.from(rooms.values())
      .filter(room => room.isPublic)
      .map(room => ({
        id: room.id,
        videoTitle: room.videoTitle,
        participantCount: room.participantIds.length,
        maxParticipants: room.maxParticipants,
        isPlaying: room.isPlaying,
        currentVideoTime: room.currentVideoTime,
        createdAt: room.createdAt
      }));

    socket.emit('publicRooms', publicRooms);
  });

  // Handle disconnection
  socket.on('disconnect', () => {
    const userSession = userSessions.get(socket.id);
    if (userSession) {
      console.log(`👋 User ${userSession.userId} (${userSession.username}) disconnected`);

      // Remove from all rooms
      rooms.forEach((room, roomId) => {
        if (room.participantIds.includes(userSession.userId)) {
          leaveRoom(roomId, userSession.userId);

          socket.to(roomId).emit('participantLeft', {
            userId: userSession.userId,
            participantCount: room.participantIds.length
          });
        }
      });

      userSessions.delete(socket.id);
    }
  });
});

// HTTP Routes
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    activeRooms: rooms.size,
    connectedUsers: userSessions.size
  });
});

app.get('/api/rooms', (req, res) => {
  const publicRooms = Array.from(rooms.values())
    .filter(room => room.isPublic)
    .map(room => ({
      id: room.id,
      videoTitle: room.videoTitle,
      participantCount: room.participantIds.length,
      maxParticipants: room.maxParticipants,
      isPlaying: room.isPlaying,
      createdAt: room.createdAt
    }));

  res.json(publicRooms);
});

app.get('/api/rooms/:roomId', (req, res) => {
  const { roomId } = req.params;
  const room = rooms.get(roomId);

  if (!room) {
    return res.status(404).json({ error: 'Room not found' });
  }

  res.json({
    id: room.id,
    videoTitle: room.videoTitle,
    participantCount: room.participantIds.length,
    maxParticipants: room.maxParticipants,
    isPublic: room.isPublic,
    createdAt: room.createdAt
  });
});

// Cleanup inactive rooms
setInterval(() => {
  const now = Date.now();
  const INACTIVE_TIMEOUT = 30 * 60 * 1000; // 30 minutes

  rooms.forEach((room, roomId) => {
    if (now - room.updatedAt.getTime() > INACTIVE_TIMEOUT) {
      console.log(`🧹 Cleaning up inactive room: ${roomId}`);
      rooms.delete(roomId);
      messageHistory.delete(roomId);

      db.run('DELETE FROM rooms WHERE id = ?', [roomId], (err) => {
        if (err) console.error('Failed to delete inactive room:', err);
      });
    }
  });
}, ROOM_CLEANUP_INTERVAL);

// Start server
initializeDatabase();

server.listen(PORT, () => {
  console.log(`🎬 Watch Party Server running on port ${PORT}`);
  console.log(`🌐 WebSocket server ready for connections`);
  console.log(`📊 Health check: http://localhost:${PORT}/api/health`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('🛑 SIGTERM received, shutting down gracefully');

  server.close(() => {
    console.log('🔌 HTTP server closed');
    db.close((err) => {
      if (err) {
        console.error('❌ Error closing database:', err);
      } else {
        console.log('🗄️ Database connection closed');
      }
      process.exit(0);
    });
  });
});

process.on('SIGINT', () => {
  console.log('🛑 SIGINT received, shutting down gracefully');

  server.close(() => {
    console.log('🔌 HTTP server closed');
    db.close((err) => {
      if (err) {
        console.error('❌ Error closing database:', err);
      } else {
        console.log('🗄️ Database connection closed');
      }
      process.exit(0);
    });
  });
});