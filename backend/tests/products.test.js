const mongoose = require('mongoose');
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../server');
const Product = require('../models/Product');
const { adminAuthHeader, customerAuthHeader } = require('./auth-helper');

let mongod;
// Endpoint tulis produk khusus admin, jadi tiap request tulis di berkas ini
// membawa token admin. Tanpa header ini hasilnya 401.
let adminAuth;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
  adminAuth = await adminAuthHeader();
});

afterEach(async () => {
  await Product.deleteMany({});
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

function validProductPayload(overrides = {}) {
  return {
    name: 'Haze Aegis',
    brand: 'Haze',
    category: 'Road',
    description: 'Sepatu lari road',
    basePrice: 479900,
    isFeatured: false,
    colors: [
      {
        name: 'Hitam/Biru/Tosca',
        images: ['/assets/products/haze-aegis/hitam-biru-tosca-1.jpg'],
        sizes: [{ size: '42', stock: 5, sku: 'HA-42', priceOverride: null }],
      },
    ],
    ...overrides,
  };
}

describe('POST /api/products', () => {
  test('creates a product and computes the slug server-side', async () => {
    const res = await request(app)
      .post('/api/products')
      .set('Authorization', adminAuth)
      .send(validProductPayload({ slug: 'attacker-supplied-slug' }));

    expect(res.status).toBe(201);
    expect(res.body.name).toBe('Haze Aegis');
    expect(res.body.slug).toMatch(/^haze-aegis-[a-z0-9]{6}$/);
  });

  test('rejects a product missing required fields with 400', async () => {
    const res = await request(app)
      .post('/api/products')
      .set('Authorization', adminAuth)
      .send({ name: 'Missing Fields' });

    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();
  });

  test('rejects a product with no colors with 400', async () => {
    const res = await request(app)
      .post('/api/products')
      .set('Authorization', adminAuth)
      .send(validProductPayload({ colors: [] }));

    expect(res.status).toBe(400);
  });
});

describe('GET /api/products', () => {
  test('lists featured products first, then by newest', async () => {
    await Product.create({ ...validProductPayload({ name: 'A' }), slug: 'a-111111', isFeatured: false });
    await Product.create({ ...validProductPayload({ name: 'B' }), slug: 'b-222222', isFeatured: true });

    const res = await request(app).get('/api/products');
    expect(res.status).toBe(200);
    expect(res.body.map((p) => p.name)).toEqual(['B', 'A']);
  });

  test('filters by category and brand', async () => {
    await Product.create({ ...validProductPayload({ name: 'Road Shoe', category: 'Road', brand: 'Haze' }), slug: 'r-111111' });
    await Product.create({ ...validProductPayload({ name: 'Trail Shoe', category: 'Trail', brand: 'Yuza' }), slug: 't-222222' });

    const byCategory = await request(app).get('/api/products?category=Trail');
    expect(byCategory.body.map((p) => p.name)).toEqual(['Trail Shoe']);

    const byBrand = await request(app).get('/api/products?brand=Haze');
    expect(byBrand.body.map((p) => p.name)).toEqual(['Road Shoe']);
  });

  test('filters by featured=true', async () => {
    await Product.create({ ...validProductPayload({ name: 'Featured' }), slug: 'f-111111', isFeatured: true });
    await Product.create({ ...validProductPayload({ name: 'Not Featured' }), slug: 'nf-222222', isFeatured: false });

    const res = await request(app).get('/api/products?featured=true');
    expect(res.body.map((p) => p.name)).toEqual(['Featured']);
  });

  test('sorts by price_asc and price_desc within the same featured tier', async () => {
    await Product.create({ ...validProductPayload({ name: 'Cheap', basePrice: 100000 }), slug: 'c-111111' });
    await Product.create({ ...validProductPayload({ name: 'Pricey', basePrice: 900000 }), slug: 'p-222222' });

    const asc = await request(app).get('/api/products?sort=price_asc');
    expect(asc.body.map((p) => p.name)).toEqual(['Cheap', 'Pricey']);

    const desc = await request(app).get('/api/products?sort=price_desc');
    expect(desc.body.map((p) => p.name)).toEqual(['Pricey', 'Cheap']);
  });

  test('searches by name via q', async () => {
    await Product.create({ ...validProductPayload({ name: 'Aurorun Stride' }), slug: 'as-111111' });
    await Product.create({ ...validProductPayload({ name: 'Kanzaki 1.0' }), slug: 'k-222222' });

    const res = await request(app).get('/api/products?q=auro');
    expect(res.body.map((p) => p.name)).toEqual(['Aurorun Stride']);
  });
});

describe('GET /api/products/:slug', () => {
  test('returns the product for a known slug', async () => {
    const created = await Product.create({ ...validProductPayload(), slug: 'known-111111' });
    const res = await request(app).get(`/api/products/${created.slug}`);
    expect(res.status).toBe(200);
    expect(res.body.name).toBe('Haze Aegis');
  });

  test('returns 404 for an unknown slug', async () => {
    const res = await request(app).get('/api/products/does-not-exist');
    expect(res.status).toBe(404);
  });
});

describe('PUT /api/products/:slug', () => {
  test('updates fields but keeps the slug immutable', async () => {
    const created = await Product.create({ ...validProductPayload(), slug: 'immutable-111111' });

    const res = await request(app)
      .put(`/api/products/${created.slug}`)
      .set('Authorization', adminAuth)
      .send(validProductPayload({ name: 'Haze Aegis V2', basePrice: 500000, slug: 'hacked-slug' }));

    expect(res.status).toBe(200);
    expect(res.body.name).toBe('Haze Aegis V2');
    expect(res.body.basePrice).toBe(500000);
    expect(res.body.slug).toBe('immutable-111111');
  });

  test('returns 404 for an unknown slug', async () => {
    const res = await request(app)
      .put('/api/products/does-not-exist')
      .set('Authorization', adminAuth)
      .send(validProductPayload());
    expect(res.status).toBe(404);
  });
});

describe('DELETE /api/products/:slug', () => {
  test('deletes an existing product and returns 204', async () => {
    const created = await Product.create({ ...validProductPayload(), slug: 'deleteme-111111' });

    const res = await request(app)
      .delete(`/api/products/${created.slug}`)
      .set('Authorization', adminAuth);
    expect(res.status).toBe(204);

    const stillThere = await Product.findOne({ slug: created.slug });
    expect(stillThere).toBeNull();
  });

  test('returns 404 for an unknown slug', async () => {
    const res = await request(app)
      .delete('/api/products/does-not-exist')
      .set('Authorization', adminAuth);
    expect(res.status).toBe(404);
  });
});

describe('akses tulis produk', () => {
  test('menolak create/update/delete tanpa token dengan 401', async () => {
    const created = await Product.create({ ...validProductPayload(), slug: 'guard-111111' });

    const post = await request(app).post('/api/products').send(validProductPayload());
    const put = await request(app).put(`/api/products/${created.slug}`).send(validProductPayload());
    const del = await request(app).delete(`/api/products/${created.slug}`);

    expect([post.status, put.status, del.status]).toEqual([401, 401, 401]);
  });

  test('menolak token yang tidak valid dengan 401', async () => {
    const res = await request(app)
      .post('/api/products')
      .set('Authorization', 'Bearer token-palsu')
      .send(validProductPayload());

    expect(res.status).toBe(401);
  });

  test('menolak user customer dengan 403', async () => {
    const customerAuth = await customerAuthHeader();
    const created = await Product.create({ ...validProductPayload(), slug: 'guard-222222' });

    const post = await request(app)
      .post('/api/products')
      .set('Authorization', customerAuth)
      .send(validProductPayload());
    const del = await request(app)
      .delete(`/api/products/${created.slug}`)
      .set('Authorization', customerAuth);

    expect([post.status, del.status]).toEqual([403, 403]);
  });

  test('endpoint baca tetap terbuka tanpa token', async () => {
    const created = await Product.create({ ...validProductPayload(), slug: 'public-111111' });

    const list = await request(app).get('/api/products');
    const detail = await request(app).get(`/api/products/${created.slug}`);
    const meta = await request(app).get('/api/meta');

    expect([list.status, detail.status, meta.status]).toEqual([200, 200, 200]);
  });
});

describe('GET /api/health', () => {
  test('returns ok without touching the database', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });
});

describe('GET /api/meta', () => {
  test('returns distinct categories and brands', async () => {
    await Product.create({ ...validProductPayload({ category: 'Road', brand: 'Haze' }), slug: 'm1-111111' });
    await Product.create({ ...validProductPayload({ category: 'Trail', brand: 'Yuza' }), slug: 'm2-222222' });

    const res = await request(app).get('/api/meta');
    expect(res.status).toBe(200);
    expect(res.body.categories.sort()).toEqual(['Road', 'Trail']);
    expect(res.body.brands.sort()).toEqual(['Haze', 'Yuza']);
  });
});
