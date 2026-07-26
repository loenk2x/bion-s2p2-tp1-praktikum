const express = require('express');
const {
  getProducts,
  getProductBySlug,
  createProduct,
  updateProduct,
  deleteProduct,
  getMeta,
} = require('../controllers/productController');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const productsRouter = express.Router();
// Baca tetap publik - etalase harus bisa dibuka pengunjung yang belum login.
productsRouter.get('/', getProducts);
productsRouter.get('/:slug', getProductBySlug);
// Tulis khusus admin.
productsRouter.post('/', requireAuth, requireAdmin, createProduct);
productsRouter.put('/:slug', requireAuth, requireAdmin, updateProduct);
productsRouter.delete('/:slug', requireAuth, requireAdmin, deleteProduct);

const metaRouter = express.Router();
metaRouter.get('/', getMeta);

module.exports = { productsRouter, metaRouter };
