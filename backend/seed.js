require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const { connectDB } = require('./db');
const Product = require('./models/Product');
const { generateSlug, slugify } = require('./utils/slug');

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

if (require.main === module) {
  connectDB()
    .then(() => seedDatabase())
    .then((created) => {
      console.log(`Seed selesai: ${created.length} produk ditambahkan.`);
      return mongoose.disconnect();
    })
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}

module.exports = { seedDatabase };
