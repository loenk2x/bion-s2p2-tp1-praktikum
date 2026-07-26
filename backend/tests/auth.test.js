const mongoose = require('mongoose');
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../server');
const User = require('../models/User');
const { seedAdminUser, ADMIN_PASSWORD } = require('../seed');

let mongod;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
});

afterEach(async () => {
  await User.deleteMany({});
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

function validRegistration(overrides = {}) {
  return {
    name: 'Rina Pratama',
    email: 'rina@919nineteen.test',
    password: 'rahasia123',
    ...overrides,
  };
}

describe('POST /api/auth/register', () => {
  test('membuat akun baru, mengembalikan token, dan tidak pernah membocorkan hash password', async () => {
    const res = await request(app).post('/api/auth/register').send(validRegistration());

    expect(res.status).toBe(201);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.user).toMatchObject({
      name: 'Rina Pratama',
      email: 'rina@919nineteen.test',
      role: 'customer',
    });
    expect(JSON.stringify(res.body)).not.toMatch(/passwordHash/);
  });

  test('selalu memberi role customer, walau body meminta admin', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send(validRegistration({ role: 'admin' }));

    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe('customer');
  });

  test('menormalkan email menjadi huruf kecil', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send(validRegistration({ email: 'Rina@919Nineteen.Test' }));

    expect(res.body.user.email).toBe('rina@919nineteen.test');
  });

  test('menolak email yang sudah terdaftar dengan 409', async () => {
    await request(app).post('/api/auth/register').send(validRegistration());
    const res = await request(app).post('/api/auth/register').send(validRegistration());

    expect(res.status).toBe(409);
    expect(res.body.error).toBeDefined();
  });

  test('menolak password kurang dari 8 karakter dengan 400', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send(validRegistration({ password: 'pendek' }));

    expect(res.status).toBe(400);
  });

  test('menolak format email tidak valid dengan 400', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send(validRegistration({ email: 'bukan-email' }));

    expect(res.status).toBe(400);
  });

  test('menolak body tanpa nama dengan 400', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ email: 'a@b.test', password: 'rahasia123' });

    expect(res.status).toBe(400);
  });
});

describe('POST /api/auth/login', () => {
  beforeEach(async () => {
    await request(app).post('/api/auth/register').send(validRegistration());
  });

  test('mengembalikan token untuk kredensial yang benar', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'rina@919nineteen.test', password: 'rahasia123' });

    expect(res.status).toBe(200);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.user.email).toBe('rina@919nineteen.test');
  });

  test('menerima email dengan huruf besar', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'RINA@919nineteen.test', password: 'rahasia123' });

    expect(res.status).toBe(200);
  });

  test('password salah dan email tidak terdaftar menghasilkan 401 dengan pesan yang sama', async () => {
    const wrongPassword = await request(app)
      .post('/api/auth/login')
      .send({ email: 'rina@919nineteen.test', password: 'salah-sekali' });
    const unknownEmail = await request(app)
      .post('/api/auth/login')
      .send({ email: 'tidakada@919nineteen.test', password: 'rahasia123' });

    expect(wrongPassword.status).toBe(401);
    expect(unknownEmail.status).toBe(401);
    expect(wrongPassword.body.error).toBe(unknownEmail.body.error);
  });
});

describe('GET /api/auth/me', () => {
  test('mengembalikan user pemilik token', async () => {
    const registered = await request(app).post('/api/auth/register').send(validRegistration());

    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${registered.body.token}`);

    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe('rina@919nineteen.test');
  });

  test('menolak request tanpa token dengan 401', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
  });

  test('menolak token yang tidak valid dengan 401', async () => {
    const res = await request(app).get('/api/auth/me').set('Authorization', 'Bearer ngawur');
    expect(res.status).toBe(401);
  });

  test('menolak token milik user yang sudah dihapus dengan 401', async () => {
    const registered = await request(app).post('/api/auth/register').send(validRegistration());
    await User.deleteMany({});

    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${registered.body.token}`);

    expect(res.status).toBe(401);
  });
});

describe('seedAdminUser', () => {
  test('membuat akun admin yang bisa dipakai login', async () => {
    const admin = await seedAdminUser();
    expect(admin.role).toBe('admin');

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: admin.email, password: ADMIN_PASSWORD });

    expect(res.status).toBe(200);
    expect(res.body.user.role).toBe('admin');
  });

  test('dijalankan dua kali tidak menghasilkan akun admin ganda', async () => {
    await seedAdminUser();
    await seedAdminUser();

    const count = await User.countDocuments({ role: 'admin' });
    expect(count).toBe(1);
  });
});
