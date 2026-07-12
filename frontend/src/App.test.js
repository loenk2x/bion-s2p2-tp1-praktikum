import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App';
import * as productsApi from './api/products';

jest.mock('./api/products');

beforeEach(() => {
  productsApi.fetchProducts.mockResolvedValue([]);
  productsApi.fetchMeta.mockResolvedValue({ categories: [], brands: [] });
});

test('renders the Beranda hero at the root route', async () => {
  render(<App />);
  expect(screen.getByRole('heading', { name: /lari lebih jauh/i })).toBeInTheDocument();
  await screen.findByText(/tidak ada produk/i);
});

test('navigates to Daftar Produk via the navbar', async () => {
  render(<App />);
  userEvent.click(screen.getByRole('link', { name: /produk/i }));
  expect(screen.getByRole('heading', { name: /daftar produk/i })).toBeInTheDocument();
  await screen.findByText(/tidak ada produk/i);
});

test('navigates to Admin via the navbar', () => {
  render(<App />);
  userEvent.click(screen.getByRole('link', { name: /^admin$/i }));
  expect(screen.getByRole('heading', { name: /^admin$/i })).toBeInTheDocument();
});
