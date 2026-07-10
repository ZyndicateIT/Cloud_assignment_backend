const express = require('express');
const http = require('http');
const socketio = require('socket.io');
const cors = require('cors');
const dotenv = require('dotenv');
const connectDB = require('./config/db');

// Load environment variables
dotenv.config();

// Connect to Database
connectDB();

const app = express();
const server = http.createServer(app);

// Configure Socket.io
const io = socketio(server, {
  cors: {
    origin: '*', // For development, allow all origins. Can be restricted in production.
    methods: ['GET', 'POST', 'PUT', 'DELETE']
  }
});

// Attach socket.io to express app context so controllers can access it
app.set('io', io);

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/crops', require('./routes/cropRoutes'));
app.use('/api/sensors', require('./routes/sensorRoutes'));

// Health check endpoint
app.get('/', (req, res) => {
  res.json({ message: 'Smart Agriculture Monitoring System API is running...' });
});

// Socket.io Connection Logic
io.on('connection', (socket) => {
  console.log(`New Socket Connection: ${socket.id}`);

  // Farmer joins a room matching their User ID to receive private telemetry & alert broadcasts
  socket.on('join', (userId) => {
    if (userId) {
      socket.join(userId);
      console.log(`Socket ${socket.id} joined room: ${userId}`);
    }
  });

  socket.on('disconnect', () => {
    console.log(`Socket Disconnected: ${socket.id}`);
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  const statusCode = res.statusCode === 200 ? 500 : res.statusCode;
  res.status(statusCode).json({
    success: false,
    message: err.message,
    stack: process.env.NODE_ENV === 'production' ? null : err.stack
  });
});

const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
  console.log(`Server running in development mode on port ${PORT}`);
});
