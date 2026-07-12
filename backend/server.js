require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { connectDB } = require('./db');
const { productsRouter, metaRouter } = require('./routes/products');

const app = express();
app.use(cors());
app.use(express.json());

app.use('/api/products', productsRouter);
app.use('/api/meta', metaRouter);

const PORT = process.env.PORT || 5000;

if (require.main === module) {
  connectDB().then(() => {
    app.listen(PORT, () => console.log(`Server listening on port ${PORT}`));
  });
}

module.exports = app;
