const User = require('../models/User');
const { signToken } = require('../utils/token');

const MIN_PASSWORD_LENGTH = 8;

async function register(req, res) {
  try {
    const { name, email, password } = req.body || {};

    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Nama, email, dan password wajib diisi' });
    }
    if (String(password).length < MIN_PASSWORD_LENGTH) {
      return res
        .status(400)
        .json({ error: `Password minimal ${MIN_PASSWORD_LENGTH} karakter` });
    }

    const normalizedEmail = String(email).toLowerCase().trim();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({ error: 'Email sudah terdaftar' });
    }

    // Role selalu customer di jalur publik - tidak ada cara menaikkan role
    // sendiri lewat API. Akun admin hanya dibuat lewat seed.js.
    const user = await User.create({
      name,
      email: normalizedEmail,
      passwordHash: await User.hashPassword(password),
      role: 'customer',
    });

    res.status(201).json({ token: signToken(user), user: user.toPublicJSON() });
  } catch (err) {
    if (err.name === 'ValidationError') {
      return res.status(400).json({ error: err.message });
    }
    if (err.code === 11000) {
      return res.status(409).json({ error: 'Email sudah terdaftar' });
    }
    res.status(500).json({ error: err.message });
  }
}

async function login(req, res) {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ error: 'Email dan password wajib diisi' });
    }

    // passwordHash di-select eksplisit karena schema menyembunyikannya.
    const user = await User.findOne({ email: String(email).toLowerCase().trim() }).select(
      '+passwordHash'
    );

    // Email tidak ada dan password salah sengaja menghasilkan pesan yang sama,
    // supaya tidak bisa dipakai menebak email mana yang terdaftar.
    const valid = user && (await user.verifyPassword(password));
    if (!valid) {
      return res.status(401).json({ error: 'Email atau password salah' });
    }

    res.status(200).json({ token: signToken(user), user: user.toPublicJSON() });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

// Dipakai frontend untuk memulihkan sesi setelah refresh halaman.
async function me(req, res) {
  res.status(200).json({ user: req.user.toPublicJSON() });
}

module.exports = { register, login, me, MIN_PASSWORD_LENGTH };
