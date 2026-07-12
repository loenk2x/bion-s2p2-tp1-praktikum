import { Link } from 'react-router-dom';
import { formatRupiah } from '../utils/format';
import { buildSrcSet } from '../utils/responsiveImage';
import '../styles/product-card.css';

function ProductCard({ product }) {
  const firstColor = product.colors?.[0];
  const image = firstColor?.images?.[0];
  const { src, srcSet } = buildSrcSet(image);

  return (
    <Link to={`/produk/${product.slug}`} className="product-card">
      <div className="product-card__image-wrap">
        {image ? (
          <img
            src={src}
            srcSet={srcSet}
            sizes="(max-width: 480px) 90vw, 300px"
            loading="lazy"
            alt={product.name}
            className="product-card__image"
          />
        ) : (
          <div className="product-card__image-placeholder" />
        )}
        {product.isFeatured && <span className="product-card__badge">Unggulan</span>}
      </div>
      <div className="product-card__body">
        <p className="product-card__brand">{product.brand}</p>
        <h3 className="product-card__name">{product.name}</h3>
        <p className="product-card__price">{formatRupiah(product.basePrice)}</p>
      </div>
    </Link>
  );
}

export default ProductCard;
