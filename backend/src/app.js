const express = require('express');
const cors = require('cors');

// Import API route handlers for different features
const authRoutes = require('./routes/auth.routes');
const scenariosRoutes = require('./routes/scenarios.routes');
const attemptsRoutes = require('./routes/attempts.routes');
const certificatesRoutes = require('./routes/certificates.routes');
const levelsRoutes = require('./routes/levels.routes');
const dashboardRoutes = require('./routes/dashboard.routes');
const gradesRoutes = require('./routes/grades.routes');
const messagesRoutes = require('./routes/messages.routes');
const performanceRoutes = require('./routes/performance.routes');
const searchRoutes = require('./routes/search.routes');

const app = express();

// Allow Electron frontend and dev servers to access the API
const allowedOrigins = [
  'http://localhost:5500',
  'http://127.0.0.1:5500',
  'http://localhost:5501',
  'http://127.0.0.1:5501',
];

const corsOptions = {
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  optionsSuccessStatus: 204,
};

app.use(cors(corsOptions));

app.use(express.json());

// Health check endpoint
app.get('/', (req, res) => {
  res.send('VitaCore backend is running');
});

app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

// Mount all API routes (each with appropriate authentication middleware)
app.use('/api/auth', authRoutes);
app.use('/api/scenarios', scenariosRoutes);
app.use('/api/attempts', attemptsRoutes);
app.use('/api/certificates', certificatesRoutes);
app.use('/api/levels', levelsRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/grades', gradesRoutes);
app.use('/api/messages', messagesRoutes);
app.use('/api/performance', performanceRoutes);
app.use('/api/search', searchRoutes);

module.exports = app;