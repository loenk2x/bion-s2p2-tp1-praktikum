import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import DetailProduk from './DetailProduk';
import * as productsApi from '../api/products';

jest.mock('../api/products');

const product = {
  slug: 'haze-aegis-abc123',
  name: 'Haze Aegis',
  brand: 'Haze',
  basePrice: 479900,
  description: 'Sepatu lari road yang responsif.',
  colors: [
    {
      name: 'Hitam / Biru / Tosca',
      images: ['/assets/products/haze-aegis/1.jpg', '/assets/products/haze-aegis/2.jpg'],
      sizes: [
        { size: '40', stock: 0, priceOverride: null },
        { size: '41', stock: 5, priceOverride: null },
      ],
    },
    {
      name: 'Hijau / Putih',
      images: ['/assets/products/haze-aegis/green-1.jpg'],
      sizes: [{ size: '42', stock: 3, priceOverride: 459900 }],
    },
  ],
};

function renderAt(slug) {
  return render(
    <MemoryRouter initialEntries={[`/produk/${slug}`]}>
      <Routes>
        <Route path="/produk/:slug" element={<DetailProduk />} />
      </Routes>
    </MemoryRouter>
  );
}

test('renders product info after loading', async () => {
  productsApi.fetchProduct.mockResolvedValue(product);
  renderAt('haze-aegis-abc123');

  expect(screen.getByText(/memuat produk/i)).toBeInTheDocument();
  expect(await screen.findByRole('heading', { name: 'Haze Aegis' })).toBeInTheDocument();
  expect(screen.getByText('Rp479.900')).toBeInTheDocument();
  expect(screen.getByText(/sepatu lari road yang responsif/i)).toBeInTheDocument();
  expect(productsApi.fetchProduct).toHaveBeenCalledWith('haze-aegis-abc123');
});

test('disables out-of-stock sizes and shows stock for the selected size', async () => {
  productsApi.fetchProduct.mockResolvedValue(product);
  renderAt('haze-aegis-abc123');
  await screen.findByRole('heading', { name: 'Haze Aegis' });

  expect(screen.getByRole('button', { name: '40' })).toBeDisabled();
  userEvent.click(screen.getByRole('button', { name: '41' }));
  expect(screen.getByText(/stok tersedia: 5/i)).toBeInTheDocument();
});

test('switching color resets the selected size and applies the new price override', async () => {
  productsApi.fetchProduct.mockResolvedValue(product);
  renderAt('haze-aegis-abc123');
  await screen.findByRole('heading', { name: 'Haze Aegis' });

  userEvent.click(screen.getByRole('button', { name: '41' }));
  expect(screen.getByText(/stok tersedia: 5/i)).toBeInTheDocument();

  userEvent.click(screen.getByRole('button', { name: 'Hijau / Putih' }));
  expect(screen.queryByText(/stok tersedia/i)).not.toBeInTheDocument();

  userEvent.click(screen.getByRole('button', { name: '42' }));
  expect(screen.getByText('Rp459.900')).toBeInTheDocument();
});

test('shows a not-found message for an unknown slug', async () => {
  const error = new Error('Not found');
  error.response = { status: 404 };
  productsApi.fetchProduct.mockRejectedValue(error);
  renderAt('does-not-exist');

  expect(await screen.findByText(/produk tidak ditemukan/i)).toBeInTheDocument();
});

test('shows a generic error state on other failures', async () => {
  productsApi.fetchProduct.mockRejectedValue(new Error('network error'));
  renderAt('haze-aegis-abc123');

  expect(await screen.findByText(/gagal memuat produk/i)).toBeInTheDocument();
});
