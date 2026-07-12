import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { fetchProduct } from '../api/products';
import { formatRupiah } from '../utils/format';
import { buildSrcSet, getSmallestTier } from '../utils/responsiveImage';
import ColorPicker from '../components/ColorPicker';
import SizePicker from '../components/SizePicker';
import '../styles/detail-produk.css';

function DetailProduk() {
  const { slug } = useParams();
  const [product, setProduct] = useState(null);
  const [status, setStatus] = useState('loading');
  const [colorIndex, setColorIndex] = useState(0);
  const [sizeIndex, setSizeIndex] = useState(null);
  const [activeImage, setActiveImage] = useState(0);

  useEffect(() => {
    setStatus('loading');
    fetchProduct(slug)
      .then((data) => {
        setProduct(data);
        setColorIndex(0);
        setSizeIndex(null);
        setActiveImage(0);
        setStatus('ready');
      })
      .catch((err) => {
        setStatus(err?.response?.status === 404 ? 'not-found' : 'error');
      });
  }, [slug]);

  if (status === 'loading') {
    return <p className="state-message">Memuat produk...</p>;
  }
  if (status === 'not-found') {
    return (
      <div className="container page">
        <p className="state-message">Produk tidak ditemukan.</p>
        <Link to="/produk" className="btn btn-secondary">
          Kembali ke Daftar Produk
        </Link>
      </div>
    );
  }
  if (status === 'error') {
    return <p className="state-message error">Gagal memuat produk. Coba muat ulang halaman.</p>;
  }

  const color = product.colors[colorIndex];
  const size = sizeIndex !== null ? color.sizes[sizeIndex] : null;
  const price = size ? size.priceOverride ?? product.basePrice : product.basePrice;
  const mainImage = buildSrcSet(color.images[activeImage]);

  function handleColorChange(index) {
    setColorIndex(index);
    setSizeIndex(null);
    setActiveImage(0);
  }

  return (
    <div className="container page detail-produk">
      <div className="detail-produk__gallery">
        <img
          src={mainImage.src}
          srcSet={mainImage.srcSet}
          sizes="(max-width: 720px) 90vw, 520px"
          alt={`${product.name} - ${color.name}`}
          className="detail-produk__main-image"
        />
        {color.images.length > 1 && (
          <div className="detail-produk__thumbs">
            {color.images.map((img, i) => (
              <button
                key={img}
                type="button"
                className={`detail-produk__thumb ${i === activeImage ? 'active' : ''}`}
                onClick={() => setActiveImage(i)}
              >
                <img
                  src={getSmallestTier(img)}
                  loading="lazy"
                  alt={`${product.name} thumbnail ${i + 1}`}
                />
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="detail-produk__info">
        <p className="detail-produk__brand">{product.brand}</p>
        <h1 className="detail-produk__name">{product.name}</h1>
        <p className="detail-produk__price">{formatRupiah(price)}</p>

        {product.description && (
          <p className="detail-produk__description">{product.description}</p>
        )}

        <ColorPicker colors={product.colors} value={colorIndex} onChange={handleColorChange} />
        <SizePicker sizes={color.sizes} value={sizeIndex} onChange={setSizeIndex} />

        {size && (
          <p className="detail-produk__stock">
            {size.stock > 0 ? `Stok tersedia: ${size.stock}` : 'Stok habis untuk ukuran ini'}
          </p>
        )}
      </div>
    </div>
  );
}

export default DetailProduk;
