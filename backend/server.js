require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { connectDB } = require('./db');
const { productsRouter, metaRouter } = require('./routes/products');
const { authRouter } = require('./routes/auth');

const app = express();

// Allowlist origin dari CORS_ORIGINS (dipisah koma). Bila variabel kosong -
// misalnya saat development lokal - semua origin diizinkan seperti sebelumnya.
const allowedOrigins = (process.env.CORS_ORIGINS || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

const corsOptions = allowedOrigins.length
  ? {
      origin(origin, callback) {
        // origin kosong = request non-browser (curl, health check).
        callback(null, !origin || allowedOrigins.includes(origin));
      },
    }
  : {};

app.use(cors(corsOptions));
app.use(express.json());

// Dipakai Render sebagai Health Check Path: memastikan service hidup tanpa
// menyentuh database.
app.get('/api/health', (req, res) => res.status(200).json({ status: 'ok' }));

app.use('/api/auth', authRouter);
app.use('/api/products', productsRouter);
app.use('/api/meta', metaRouter);

const PORT = process.env.PORT || 5000;

if (require.main === module) {
  connectDB().then(() => {
    app.listen(PORT, () => console.log(`Server listening on port ${PORT}`));
  });
}

module.exports = app;
