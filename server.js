const express = require('express');
const session = require('express-session');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const compression = require('compression');
const path = require('path');
const fs = require('fs-extra');

const app = express();
const PORT = process.env.PORT || 3000;

// Ensure data directories exist
fs.ensureDirSync('./data/notes');
fs.ensureDirSync('./data/uploads');
fs.ensureDirSync('./config');

// Initialize config if not exists
const configPath = './config/nomad.json';
if (!fs.existsSync(configPath)) {
  fs.writeJsonSync(configPath, {
    ollamaUrl: 'http://localhost:11434',
    ollamaModel: 'llama3.2',
    kiwixUrl: 'http://localhost:8888',
    kolibriUrl: 'http://localhost:8080',
    qdrantUrl: 'http://localhost:6333',
    location: { lat: 39.8283, lon: -98.5795, zoom: 4 },
    theme: 'dark',
    siteName: 'Project N.O.M.A.D.'
  }, { spaces: 2 });
}

// Middleware
app.use(compression());
app.use(morgan('dev'));
app.use(cors({ origin: false }));
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'", "unpkg.com", "cdn.jsdelivr.net"],
      styleSrc: ["'self'", "'unsafe-inline'", "unpkg.com", "cdn.jsdelivr.net", "fonts.googleapis.com"],
      fontSrc: ["'self'", "fonts.gstatic.com", "data:"],
      imgSrc: ["'self'", "data:", "*.tile.openstreetmap.org", "blob:"],
      connectSrc: ["'self'", "http://localhost:*", "http://127.0.0.1:*"],
      workerSrc: ["'self'", "blob:"],
      frameSrc: ["'self'", "http://localhost:*", "http://127.0.0.1:*"]
    }
  }
}));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));
app.use(session({
  secret: 'nomad-offline-secret-key-change-in-production',
  resave: false,
  saveUninitialized: true,
  cookie: { secure: false, maxAge: 24 * 60 * 60 * 1000 }
}));
app.use(express.static(path.join(__dirname, 'public')));

// Routes
app.use('/api/ai', require('./routes/ai'));
app.use('/api/notes', require('./routes/notes'));
app.use('/api/system', require('./routes/system'));
app.use('/api/config', require('./routes/config'));

// SPA fallback for all page routes
const pages = ['/', '/ai', '/maps', '/notes', '/library', '/education', '/tools', '/settings', '/status'];
pages.forEach(page => {
  app.get(page, (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Not found' });
});

// Error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Internal server error', message: err.message });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`
╔══════════════════════════════════════════╗
║         Project N.O.M.A.D. v1.0          ║
║   Node for Offline Media, Archives,      ║
║              and Data                    ║
╠══════════════════════════════════════════╣
║  Server: http://localhost:${PORT}            ║
║  Status: ONLINE (Local Network Only)     ║
║  Mode:   Fully Offline Capable           ║
╚══════════════════════════════════════════╝
  `);
});

module.exports = app;
