import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App';

test('renders Beranda at the root route', () => {
  render(<App />);
  expect(screen.getByRole('heading', { name: /beranda/i })).toBeInTheDocument();
});

test('navigates to Daftar Produk via the navbar', () => {
  render(<App />);
  userEvent.click(screen.getByRole('link', { name: /produk/i }));
  expect(screen.getByRole('heading', { name: /daftar produk/i })).toBeInTheDocument();
});

test('navigates to Admin via the navbar', () => {
  render(<App />);
  userEvent.click(screen.getByRole('link', { name: /^admin$/i }));
  expect(screen.getByRole('heading', { name: /^admin$/i })).toBeInTheDocument();
});
