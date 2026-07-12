const express = require('express');
const {
  getProducts,
  getProductBySlug,
  createProduct,
  updateProduct,
  deleteProduct,
  getMeta,
} = require('../controllers/productController');

const productsRouter = express.Router();
productsRouter.get('/', getProducts);
productsRouter.get('/:slug', getProductBySlug);
productsRouter.post('/', createProduct);
productsRouter.put('/:slug', updateProduct);
productsRouter.delete('/:slug', deleteProduct);

const metaRouter = express.Router();
metaRouter.get('/', getMeta);

module.exports = { productsRouter, metaRouter };
