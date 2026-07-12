const mongoose = require('mongoose');

const sizeSchema = new mongoose.Schema({
  size: { type: String, required: true },
  stock: { type: Number, default: 0 },
  sku: { type: String },
  priceOverride: { type: Number, default: null },
});

function nonEmptyArray(arr) {
  return Array.isArray(arr) && arr.length > 0;
}

const colorSchema = new mongoose.Schema({
  name: { type: String, required: true },
  images: {
    type: [String],
    required: true,
    validate: { validator: nonEmptyArray, message: 'Setiap warna wajib punya minimal 1 gambar' },
  },
  sizes: {
    type: [sizeSchema],
    validate: { validator: nonEmptyArray, message: 'Setiap warna wajib punya minimal 1 ukuran' },
  },
});

const productSchema = new mongoose.Schema({
  name: { type: String, required: true },
  slug: { type: String, required: true, unique: true, immutable: true },
  brand: { type: String, required: true },
  category: { type: String, required: true },
  description: { type: String },
  basePrice: { type: Number, required: true },
  isFeatured: { type: Boolean, default: false },
  colors: {
    type: [colorSchema],
    validate: { validator: nonEmptyArray, message: 'Produk wajib punya minimal 1 warna' },
  },
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('Product', productSchema);
