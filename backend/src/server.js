// Load environment variables from .env file
require('dotenv').config();

const app = require('./app');
const { ensureSchema } = require('./db/bootstrap');

// Backend server runs on port 5001 by default
const PORT = process.env.PORT || 5001;

// Initialize database schema and start the server
(async () => {
  try {
    await ensureSchema();
    app.listen(PORT, '127.0.0.1', () => {
      console.log(`Server running on http://127.0.0.1:${PORT}`);
    });
  } catch (err) {
    console.error('Failed to initialize database schema:', err);
    process.exit(1);
  }
})();