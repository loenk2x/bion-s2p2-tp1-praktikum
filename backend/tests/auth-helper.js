const User = require('../models/User');
const { signToken } = require('../utils/token');

let counter = 0;

// Membuat user langsung di DB dan mengembalikan token siap pakai, tanpa
// melewati endpoint register (yang punya tes sendiri di auth.test.js).
async function createUserWithToken({ role = 'customer', name = 'Tester', password = 'rahasia123' } = {}) {
  counter += 1;
  const email = `${role}${counter}@919nineteen.test`;
  const user = await User.create({
    name,
    email,
    passwordHash: await User.hashPassword(password),
    role,
  });
  return { user, email, password, token: signToken(user) };
}

async function adminAuthHeader() {
  const { token } = await createUserWithToken({ role: 'admin', name: 'Admin Tes' });
  return `Bearer ${token}`;
}

async function customerAuthHeader() {
  const { token } = await createUserWithToken({ role: 'customer', name: 'Customer Tes' });
  return `Bearer ${token}`;
}

module.exports = { createUserWithToken, adminAuthHeader, customerAuthHeader };
