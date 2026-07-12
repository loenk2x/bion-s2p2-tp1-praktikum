import { useEffect, useState } from 'react';
import { fetchProducts, createProduct, updateProduct, deleteProduct } from '../api/products';
import { formatRupiah } from '../utils/format';
import AdminProductForm from '../components/AdminProductForm';
import '../styles/admin.css';

function Admin() {
  const [products, setProducts] = useState([]);
  const [status, setStatus] = useState('loading');
  const [view, setView] = useState('list');
  const [editingProduct, setEditingProduct] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  function load() {
    setStatus('loading');
    fetchProducts()
      .then((data) => {
        setProducts(data);
        setStatus('ready');
      })
      .catch(() => setStatus('error'));
  }

  useEffect(() => {
    load();
  }, []);

  function openCreate() {
    setEditingProduct(null);
    setFormError('');
    setView('create');
  }

  function openEdit(product) {
    setEditingProduct(product);
    setFormError('');
    setView('edit');
  }

  function closeForm() {
    setView('list');
    setEditingProduct(null);
    setFormError('');
  }

  async function handleSubmit(payload) {
    setSubmitting(true);
    setFormError('');
    try {
      if (view === 'edit') {
        await updateProduct(editingProduct.slug, payload);
      } else {
        await createProduct(payload);
      }
      closeForm();
      load();
    } catch (err) {
      setFormError(err?.response?.data?.error || 'Gagal menyimpan produk.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(product) {
    const confirmed = window.confirm(`Hapus produk "${product.name}"?`);
    if (!confirmed) return;
    await deleteProduct(product.slug);
    load();
  }

  if (view !== 'list') {
    return (
      <div className="container page">
        <h1 className="page-title">{view === 'edit' ? 'Ubah Produk' : 'Tambah Produk'}</h1>
        {formError && <p className="state-message error">{formError}</p>}
        <AdminProductForm
          product={editingProduct}
          onSubmit={handleSubmit}
          onCancel={closeForm}
          submitting={submitting}
        />
      </div>
    );
  }

  return (
    <div className="container page">
      <div className="admin-header">
        <div>
          <h1 className="page-title">Admin</h1>
          <p className="page-subtitle">Kelola produk toko.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openCreate}>
          + Tambah Produk
        </button>
      </div>

      {status === 'loading' && <p className="state-message">Memuat produk...</p>}
      {status === 'error' && <p className="state-message error">Gagal memuat produk.</p>}
      {status === 'ready' && products.length === 0 && (
        <p className="state-message">Belum ada produk. Tambahkan produk pertama.</p>
      )}
      {status === 'ready' && products.length > 0 && (
        <div className="admin-table-scroll">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Nama</th>
                <th>Brand</th>
                <th>Kategori</th>
                <th>Harga</th>
                <th>Unggulan</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {products.map((product) => (
                <tr key={product.slug}>
                  <td data-label="Nama">{product.name}</td>
                  <td data-label="Brand">{product.brand}</td>
                  <td data-label="Kategori">{product.category}</td>
                  <td data-label="Harga">{formatRupiah(product.basePrice)}</td>
                  <td data-label="Unggulan">{product.isFeatured ? 'Ya' : '-'}</td>
                  <td className="admin-table__actions" data-label="Aksi">
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => openEdit(product)}
                    >
                      Ubah
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger"
                      onClick={() => handleDelete(product)}
                    >
                      Hapus
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default Admin;
