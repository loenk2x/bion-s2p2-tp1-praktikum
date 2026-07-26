require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const { connectDB } = require('./db');
const Product = require('./models/Product');
const User = require('./models/User');
const { generateSlug, slugify } = require('./utils/slug');

// Tanpa akun admin, tidak ada satu pun cara membuka /admin setelah deploy.
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@919nineteen.test';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin12345';
const ADMIN_NAME = process.env.ADMIN_NAME || 'Admin 919';

const SIZES = ['39', '40', '41', '42', '43', '44'];

const CATEGORY_BLURB = {
  Road: 'sepatu lari road yang responsif untuk aspal dan track harian',
  Trail: 'sepatu lari trail dengan grip kuat untuk medan tidak rata',
  Racing: 'sepatu racing ringan untuk mengejar personal best',
};

function titleCase(str) {
  return str
    .toLowerCase()
    .split(' ')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

function titleCaseColorName(name) {
  return titleCase(name.replace(/\//g, ' / '));
}

function buildDescription(brand, category) {
  const blurb = CATEGORY_BLURB[category] || 'sepatu lari serbaguna untuk kebutuhan harian';
  return `${brand} menghadirkan ${blurb}.`;
}

function randomStock() {
  return Math.floor(Math.random() * 16);
}

function buildSizes(productSlug, colorSlug) {
  return SIZES.map((size) => ({
    size,
    stock: randomStock(),
    sku: `${productSlug}-${colorSlug}-${size}`.toUpperCase(),
    priceOverride: null,
  }));
}

async function seedDatabase() {
  const catalogPath = path.join(__dirname, 'data', 'catalog.json');
  const catalog = JSON.parse(fs.readFileSync(catalogPath, 'utf8'));

  await Product.deleteMany({});

  const created = [];
  for (const [rawName, entry] of Object.entries(catalog)) {
    const name = titleCase(rawName);
    const brand = name.split(' ')[0];
    const slug = generateSlug(name);

    const colors = entry.colors.map((color) => ({
      name: titleCaseColorName(color.name),
      images: color.images,
      sizes: buildSizes(slug, slugify(color.name)),
    }));

    const product = await Product.create({
      name,
      slug,
      brand,
      category: entry.cat,
      description: buildDescription(brand, entry.cat),
      basePrice: entry.price,
      isFeatured: !!entry.feat,
      colors,
    });
    created.push(product);
  }

  return created;
}

// Idempoten: password akun admin selalu diselaraskan ulang dengan
// ADMIN_PASSWORD, jadi menjalankan seed dua kali tidak menghasilkan akun ganda
// dan tidak meninggalkan password lama.
async function seedAdminUser() {
  const email = ADMIN_EMAIL.toLowerCase().trim();
  const passwordHash = await User.hashPassword(ADMIN_PASSWORD);

  return User.findOneAndUpdate(
    { email },
    { name: ADMIN_NAME, email, passwordHash, role: 'admin' },
    { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
  );
}

if (require.main === module) {
  connectDB()
    .then(() => seedDatabase())
    .then(async (created) => {
      const admin = await seedAdminUser();
      console.log(`Seed selesai: ${created.length} produk ditambahkan.`);
      console.log(`Akun admin siap: ${admin.email}`);
      return mongoose.disconnect();
    })
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}

module.exports = { seedDatabase, seedAdminUser, ADMIN_EMAIL, ADMIN_PASSWORD };
