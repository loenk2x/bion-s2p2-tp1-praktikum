const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const { seedDatabase } = require('../seed');
const Product = require('../models/Product');

let mongod;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

test('seeds exactly 10 products with unique slugs', async () => {
  const created = await seedDatabase();
  expect(created).toHaveLength(10);

  const count = await Product.countDocuments();
  expect(count).toBe(10);

  const slugs = created.map((p) => p.slug);
  expect(new Set(slugs).size).toBe(10);
});

test('every product has required fields, valid colors, sizes, and image paths', async () => {
  await seedDatabase();
  const products = await Product.find();

  for (const p of products) {
    expect(p.name).toBeTruthy();
    expect(p.brand).toBeTruthy();
    expect(['Road', 'Trail', 'Racing']).toContain(p.category);
    expect(p.basePrice).toBeGreaterThan(0);
    expect(p.colors.length).toBeGreaterThanOrEqual(1);

    for (const color of p.colors) {
      expect(color.images.length).toBeGreaterThanOrEqual(1);
      for (const image of color.images) {
        expect(image).toMatch(/^\/assets\/products\//);
      }
      expect(color.sizes).toHaveLength(6);
      for (const size of color.sizes) {
        expect(size.stock).toBeGreaterThanOrEqual(0);
        expect(size.sku).toBeTruthy();
      }
    }
  }
});

test('marks the 4 products flagged feat:true in the catalog as isFeatured', async () => {
  await seedDatabase();
  const featured = await Product.find({ isFeatured: true });
  expect(featured).toHaveLength(4);
});

test('re-running seedDatabase clears prior data instead of duplicating', async () => {
  await seedDatabase();
  await seedDatabase();
  const count = await Product.countDocuments();
  expect(count).toBe(10);
});
