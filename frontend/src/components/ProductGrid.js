import ProductCard from './ProductCard';
import '../styles/product-grid.css';

function ProductGrid({ products }) {
  if (!products || products.length === 0) {
    return <p className="state-message">Tidak ada produk yang cocok.</p>;
  }

  return (
    <div className="product-grid">
      {products.map((product) => (
        <ProductCard key={product.slug} product={product} />
      ))}
    </div>
  );
}

export default ProductGrid;
