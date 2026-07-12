import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import Admin from './Admin';
import * as productsApi from '../api/products';

jest.mock('../api/products');

const sampleProduct = {
  slug: 'haze-aegis-abc123',
  name: 'Haze Aegis',
  brand: 'Haze',
  category: 'Road',
  description: 'Sepatu lari road.',
  basePrice: 479900,
  isFeatured: true,
  colors: [
    {
      name: 'Hitam / Biru',
      images: ['/assets/products/haze-aegis/1.jpg'],
      sizes: [{ size: '42', stock: 5, sku: 'HA-42', priceOverride: null }],
    },
  ],
};

beforeEach(() => {
  productsApi.fetchProducts.mockResolvedValue([sampleProduct]);
});

test('renders the product table', async () => {
  render(
    <MemoryRouter>
      <Admin />
    </MemoryRouter>
  );
  expect(await screen.findByText('Haze Aegis')).toBeInTheDocument();
  expect(screen.getByText('Road')).toBeInTheDocument();
  expect(screen.getByText('Rp479.900')).toBeInTheDocument();
});

test('creates a product via the form', async () => {
  productsApi.createProduct.mockResolvedValue({ ...sampleProduct, slug: 'new-product-x' });
  render(
    <MemoryRouter>
      <Admin />
    </MemoryRouter>
  );
  await screen.findByText('Haze Aegis');

  userEvent.click(screen.getByRole('button', { name: /tambah produk/i }));
  userEvent.type(screen.getByLabelText(/nama produk/i), 'Produk Baru');
  userEvent.type(screen.getByLabelText(/^brand$/i), 'Haze');
  userEvent.type(screen.getByLabelText(/kategori/i), 'Road');
  userEvent.type(screen.getByLabelText(/harga dasar/i), '500000');
  userEvent.type(screen.getByPlaceholderText(/nama warna/i), 'Hitam');
  userEvent.type(screen.getByPlaceholderText(/path gambar/i), '/assets/products/x/1.jpg');
  userEvent.type(screen.getByPlaceholderText('Ukuran'), '42');

  userEvent.click(screen.getByRole('button', { name: /^simpan$/i }));

  await screen.findByText('Haze Aegis');
  expect(productsApi.createProduct).toHaveBeenCalledTimes(1);
  const payload = productsApi.createProduct.mock.calls[0][0];
  expect(payload.name).toBe('Produk Baru');
  expect(payload.basePrice).toBe(500000);
  expect(payload.colors[0].images).toEqual(['/assets/products/x/1.jpg']);
  expect(payload.colors[0].sizes[0].size).toBe('42');
});

test('opens the edit form prefilled with the existing product', async () => {
  render(
    <MemoryRouter>
      <Admin />
    </MemoryRouter>
  );
  await screen.findByText('Haze Aegis');

  userEvent.click(screen.getByRole('button', { name: /ubah/i }));

  expect(screen.getByLabelText(/nama produk/i)).toHaveValue('Haze Aegis');
  expect(screen.getByLabelText(/^brand$/i)).toHaveValue('Haze');
  expect(screen.getByDisplayValue('/assets/products/haze-aegis/1.jpg')).toBeInTheDocument();
});

test('deletes a product after confirmation', async () => {
  window.confirm = jest.fn(() => true);
  productsApi.deleteProduct.mockResolvedValue();
  productsApi.fetchProducts.mockResolvedValueOnce([sampleProduct]).mockResolvedValueOnce([]);

  render(
    <MemoryRouter>
      <Admin />
    </MemoryRouter>
  );
  await screen.findByText('Haze Aegis');

  userEvent.click(screen.getByRole('button', { name: /^hapus$/i }));

  expect(productsApi.deleteProduct).toHaveBeenCalledWith('haze-aegis-abc123');
  await screen.findByText(/belum ada produk/i);
});

test('does not delete when the confirmation is declined', async () => {
  window.confirm = jest.fn(() => false);
  productsApi.deleteProduct.mockResolvedValue();

  render(
    <MemoryRouter>
      <Admin />
    </MemoryRouter>
  );
  await screen.findByText('Haze Aegis');

  userEvent.click(screen.getByRole('button', { name: /^hapus$/i }));

  expect(productsApi.deleteProduct).not.toHaveBeenCalled();
});
