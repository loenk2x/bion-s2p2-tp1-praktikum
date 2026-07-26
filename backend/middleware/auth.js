const User = require('../models/User');
const { verifyToken } = require('../utils/token');

function readBearerToken(req) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return null;
  return header.slice('Bearer '.length).trim() || null;
}

// Verifikasi token lalu tempel user ke req.user. Token tidak valid atau
// kedaluwarsa -> 401.
async function requireAuth(req, res, next) {
  const token = readBearerToken(req);
  if (!token) return res.status(401).json({ error: 'Token tidak ditemukan' });

  let payload;
  try {
    payload = verifyToken(token);
  } catch (err) {
    return res.status(401).json({ error: 'Token tidak valid' });
  }

  const user = await User.findById(payload.sub);
  if (!user) return res.status(401).json({ error: 'Token tidak valid' });

  req.user = user;
  next();
}

// Dipasang setelah requireAuth. Sudah login tapi bukan admin -> 403.
function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Akses khusus admin' });
  }
  next();
}

module.exports = { requireAuth, requireAdmin };
