const Product = require('../models/Product');
const { generateSlug } = require('../utils/slug');

async function getProducts(req, res) {
  try {
    const { category, brand, q, featured, sort } = req.query;
    const filter = {};
    if (category) filter.category = category;
    if (brand) filter.brand = brand;
    if (q) filter.name = { $regex: q, $options: 'i' };
    if (featured === 'true') filter.isFeatured = true;

    const sortStage = { isFeatured: -1 };
    if (sort === 'price_asc') sortStage.basePrice = 1;
    else if (sort === 'price_desc') sortStage.basePrice = -1;
    else sortStage.createdAt = -1;

    const products = await Product.find(filter).sort(sortStage);
    res.status(200).json(products);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function getProductBySlug(req, res) {
  try {
    const product = await Product.findOne({ slug: req.params.slug });
    if (!product) return res.status(404).json({ error: 'Produk tidak ditemukan' });
    res.status(200).json(product);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function createProduct(req, res) {
  try {
    const data = { ...req.body };
    delete data.slug;
    data.slug = generateSlug(data.name || '');

    let product;
    for (let attempt = 0; attempt < 5; attempt++) {
      try {
        product = await Product.create(data);
        break;
      } catch (err) {
        if (err.code === 11000 && err.keyPattern && err.keyPattern.slug) {
          data.slug = generateSlug(data.name || '');
          continue;
        }
        throw err;
      }
    }
    res.status(201).json(product);
  } catch (err) {
    if (err.name === 'ValidationError') {
      return res.status(400).json({ error: err.message });
    }
    res.status(500).json({ error: err.message });
  }
}

async function updateProduct(req, res) {
  try {
    const data = { ...req.body };
    delete data.slug;

    const product = await Product.findOneAndUpdate(
      { slug: req.params.slug },
      data,
      { returnDocument: 'after', runValidators: true, context: 'query' }
    );
    if (!product) return res.status(404).json({ error: 'Produk tidak ditemukan' });
    res.status(200).json(product);
  } catch (err) {
    if (err.name === 'ValidationError') {
      return res.status(400).json({ error: err.message });
    }
    res.status(500).json({ error: err.message });
  }
}

async function deleteProduct(req, res) {
  try {
    const product = await Product.findOneAndDelete({ slug: req.params.slug });
    if (!product) return res.status(404).json({ error: 'Produk tidak ditemukan' });
    res.status(204).send();
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function getMeta(req, res) {
  try {
    const [categories, brands] = await Promise.all([
      Product.distinct('category'),
      Product.distinct('brand'),
    ]);
    res.status(200).json({ categories, brands });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

module.exports = {
  getProducts,
  getProductBySlug,
  createProduct,
  updateProduct,
  deleteProduct,
  getMeta,
};
