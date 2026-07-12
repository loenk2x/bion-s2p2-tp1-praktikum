import { useEffect, useState } from 'react';
import { fetchProducts, fetchMeta } from '../api/products';
import ProductGrid from '../components/ProductGrid';
import CategoryShortcuts from '../components/CategoryShortcuts';
import '../styles/beranda.css';

function Beranda() {
  const [featured, setFeatured] = useState([]);
  const [categories, setCategories] = useState([]);
  const [status, setStatus] = useState('loading');

  useEffect(() => {
    Promise.all([fetchProducts({ featured: true }), fetchMeta()])
      .then(([products, meta]) => {
        setFeatured(products);
        setCategories(meta.categories || []);
        setStatus('ready');
      })
      .catch(() => setStatus('error'));
  }, []);

  return (
    <div>
      <section className="hero">
        <div className="container hero__inner">
          <h1 className="hero__title">Lari Lebih Jauh, Lebih Cepat</h1>
          <p className="hero__subtitle">
            919 Nineteen menghadirkan sepatu lari road, trail, dan racing untuk
            performa terbaikmu.
          </p>
        </div>
      </section>

      <div className="container page">
        <CategoryShortcuts categories={categories} />

        <h2 className="page-title section-title">Produk Unggulan</h2>
        {status === 'loading' && <p className="state-message">Memuat produk...</p>}
        {status === 'error' && (
          <p className="state-message error">Gagal memuat produk. Coba muat ulang halaman.</p>
        )}
        {status === 'ready' && <ProductGrid products={featured} />}
      </div>
    </div>
  );
}

export default Beranda;
