import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import DaftarProduk from './DaftarProduk';
import * as productsApi from '../api/products';

jest.mock('../api/products');

beforeEach(() => {
  productsApi.fetchMeta.mockResolvedValue({ categories: ['Road', 'Trail'], brands: ['Haze', 'Yuza'] });
  productsApi.fetchProducts.mockResolvedValue([
    { slug: 'haze-aegis-1', name: 'Haze Aegis', brand: 'Haze', basePrice: 479900, colors: [] },
  ]);
});

test('loads products with no filters by default', async () => {
  render(
    <MemoryRouter>
      <DaftarProduk />
    </MemoryRouter>
  );

  expect(await screen.findByText('Haze Aegis')).toBeInTheDocument();
  expect(productsApi.fetchProducts).toHaveBeenCalledWith({ sort: 'newest' });
});

test('re-fetches when the category filter changes', async () => {
  render(
    <MemoryRouter>
      <DaftarProduk />
    </MemoryRouter>
  );
  await screen.findByText('Haze Aegis');

  userEvent.selectOptions(screen.getByLabelText(/kategori/i), 'Trail');

  expect(screen.getByLabelText(/kategori/i)).toHaveValue('Trail');
  expect(productsApi.fetchProducts).toHaveBeenLastCalledWith({ category: 'Trail', sort: 'newest' });
});

test('reads the initial category from the URL query string', async () => {
  render(
    <MemoryRouter initialEntries={['/produk?category=Trail']}>
      <DaftarProduk />
    </MemoryRouter>
  );

  expect(await screen.findByText('Haze Aegis')).toBeInTheDocument();
  expect(productsApi.fetchProducts).toHaveBeenCalledWith({ category: 'Trail', sort: 'newest' });
});
