import { useState } from 'react';
import VariantEditor from './VariantEditor';
import '../styles/admin.css';

const emptyColor = () => ({
  name: '',
  imagesText: '',
  sizes: [{ size: '', stock: 0, sku: '', priceOverride: '' }],
});

function toFormState(product) {
  if (!product) {
    return {
      name: '',
      brand: '',
      category: '',
      description: '',
      basePrice: '',
      isFeatured: false,
      colors: [emptyColor()],
    };
  }
  return {
    name: product.name,
    brand: product.brand,
    category: product.category,
    description: product.description || '',
    basePrice: String(product.basePrice),
    isFeatured: !!product.isFeatured,
    colors: product.colors.map((c) => ({
      name: c.name,
      imagesText: c.images.join(', '),
      sizes: c.sizes.map((s) => ({
        size: s.size,
        stock: s.stock,
        sku: s.sku || '',
        priceOverride: s.priceOverride != null ? String(s.priceOverride) : '',
      })),
    })),
  };
}

function toPayload(form) {
  return {
    name: form.name.trim(),
    brand: form.brand.trim(),
    category: form.category.trim(),
    description: form.description.trim(),
    basePrice: Number(form.basePrice),
    isFeatured: form.isFeatured,
    colors: form.colors.map((c) => ({
      name: c.name.trim(),
      images: c.imagesText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      sizes: c.sizes.map((s) => ({
        size: s.size.trim(),
        stock: Number(s.stock) || 0,
        sku: s.sku.trim(),
        priceOverride: s.priceOverride === '' ? null : Number(s.priceOverride),
      })),
    })),
  };
}

function AdminProductForm({ product, onSubmit, onCancel, submitting }) {
  const [form, setForm] = useState(() => toFormState(product));

  function updateField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function handleSubmit(e) {
    e.preventDefault();
    onSubmit(toPayload(form));
  }

  return (
    <form className="admin-form" onSubmit={handleSubmit}>
      <div className="admin-form__grid">
        <label>
          Nama Produk
          <input
            type="text"
            required
            value={form.name}
            onChange={(e) => updateField('name', e.target.value)}
          />
        </label>
        <label>
          Brand
          <input
            type="text"
            required
            value={form.brand}
            onChange={(e) => updateField('brand', e.target.value)}
          />
        </label>
        <label>
          Kategori
          <input
            type="text"
            required
            value={form.category}
            onChange={(e) => updateField('category', e.target.value)}
          />
        </label>
        <label>
          Harga Dasar (Rp)
          <input
            type="number"
            min="0"
            required
            value={form.basePrice}
            onChange={(e) => updateField('basePrice', e.target.value)}
          />
        </label>
      </div>

      <label>
        Deskripsi
        <textarea
          rows={3}
          value={form.description}
          onChange={(e) => updateField('description', e.target.value)}
        />
      </label>

      <label className="admin-form__checkbox">
        <input
          type="checkbox"
          checked={form.isFeatured}
          onChange={(e) => updateField('isFeatured', e.target.checked)}
        />
        Tandai sebagai produk unggulan
      </label>

      <VariantEditor colors={form.colors} onChange={(colors) => updateField('colors', colors)} />

      <div className="admin-form__actions">
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? 'Menyimpan...' : 'Simpan'}
        </button>
        <button type="button" className="btn btn-secondary" onClick={onCancel}>
          Batal
        </button>
      </div>
    </form>
  );
}

export default AdminProductForm;
