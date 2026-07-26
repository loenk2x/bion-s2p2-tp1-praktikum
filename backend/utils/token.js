const jwt = require('jsonwebtoken');

const EXPIRES_IN = '7d';

function getSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error('JWT_SECRET belum diset');
  return secret;
}

// Payload sengaja minimal: id user + role. Nama/email diambil dari DB saat
// dibutuhkan, supaya token tidak menyimpan data yang bisa basi.
function signToken(user) {
  return jwt.sign({ sub: user._id.toString(), role: user.role }, getSecret(), {
    expiresIn: EXPIRES_IN,
  });
}

function verifyToken(token) {
  return jwt.verify(token, getSecret());
}

module.exports = { signToken, verifyToken, EXPIRES_IN };
