import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App';
import * as productsApi from './api/products';

jest.mock('./api/products');

beforeEach(() => {
  window.localStorage.clear();
  window.history.pushState({}, '', '/');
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
  userEvent.click(screen.getByRole('link', { name: /^produk$/i }));
  expect(screen.getByRole('heading', { name: /daftar produk/i })).toBeInTheDocument();
  await screen.findByText(/tidak ada produk/i);
});

test('shows Masuk and Daftar in the navbar while logged out, and hides Admin', () => {
  render(<App />);
  expect(screen.getByRole('link', { name: /^masuk$/i })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /^daftar$/i })).toBeInTheDocument();
  expect(screen.queryByRole('link', { name: /^admin$/i })).not.toBeInTheDocument();
});

test('sends a logged-out visitor from /admin to the login page', () => {
  window.history.pushState({}, '', '/admin');
  render(<App />);
  expect(screen.getByRole('heading', { name: /^masuk$/i })).toBeInTheDocument();
});

test('sends a logged-out visitor from /akun to the login page', () => {
  window.history.pushState({}, '', '/akun');
  render(<App />);
  expect(screen.getByRole('heading', { name: /^masuk$/i })).toBeInTheDocument();
});
