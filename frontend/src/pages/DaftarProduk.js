import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { fetchProducts, fetchMeta } from '../api/products';
import ProductGrid from '../components/ProductGrid';
import '../styles/daftar-produk.css';

function DaftarProduk() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [meta, setMeta] = useState({ categories: [], brands: [] });
  const [products, setProducts] = useState([]);
  const [status, setStatus] = useState('loading');

  const category = searchParams.get('category') || '';
  const brand = searchParams.get('brand') || '';
  const sort = searchParams.get('sort') || 'newest';

  useEffect(() => {
    fetchMeta()
      .then(setMeta)
      .catch(() => {});
  }, []);

  useEffect(() => {
    setStatus('loading');
    const params = {};
    if (category) params.category = category;
    if (brand) params.brand = brand;
    if (sort) params.sort = sort;

    fetchProducts(params)
      .then((data) => {
        setProducts(data);
        setStatus('ready');
      })
      .catch(() => setStatus('error'));
  }, [category, brand, sort]);

  function updateParam(key, value) {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    setSearchParams(next);
  }

  return (
    <div className="container page">
      <h1 className="page-title">Daftar Produk</h1>
      <p className="page-subtitle">Temukan sepatu lari yang sesuai kebutuhanmu.</p>

      <div className="filters">
        <select
          aria-label="Kategori"
          value={category}
          onChange={(e) => updateParam('category', e.target.value)}
        >
          <option value="">Semua Kategori</option>
          {meta.categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <select
          aria-label="Brand"
          value={brand}
          onChange={(e) => updateParam('brand', e.target.value)}
        >
          <option value="">Semua Brand</option>
          {meta.brands.map((b) => (
            <option key={b} value={b}>
              {b}
            </option>
          ))}
        </select>

        <select
          aria-label="Urutkan"
          value={sort}
          onChange={(e) => updateParam('sort', e.target.value)}
        >
          <option value="newest">Terbaru</option>
          <option value="price_asc">Harga: Rendah ke Tinggi</option>
          <option value="price_desc">Harga: Tinggi ke Rendah</option>
        </select>
      </div>

      {status === 'loading' && <p className="state-message">Memuat produk...</p>}
      {status === 'error' && (
        <p className="state-message error">Gagal memuat produk. Coba muat ulang halaman.</p>
      )}
      {status === 'ready' && <ProductGrid products={products} />}
    </div>
  );
}

export default DaftarProduk;
