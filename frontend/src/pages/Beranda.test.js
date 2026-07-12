import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Beranda from './Beranda';
import * as productsApi from '../api/products';

jest.mock('../api/products');

test('shows loading, then featured products and category shortcuts', async () => {
  productsApi.fetchProducts.mockResolvedValue([
    {
      slug: 'aurorun-stride-1',
      name: 'Aurorun Stride',
      brand: 'Aurorun',
      basePrice: 729900,
      isFeatured: true,
      colors: [],
    },
  ]);
  productsApi.fetchMeta.mockResolvedValue({ categories: ['Road', 'Trail'], brands: ['Aurorun'] });

  render(
    <MemoryRouter>
      <Beranda />
    </MemoryRouter>
  );

  expect(screen.getByText(/memuat produk/i)).toBeInTheDocument();

  expect(await screen.findByText('Aurorun Stride')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Road' })).toBeInTheDocument();
  expect(productsApi.fetchProducts).toHaveBeenCalledWith({ featured: true });
});

test('shows an error state when the API call fails', async () => {
  productsApi.fetchProducts.mockRejectedValue(new Error('network error'));
  productsApi.fetchMeta.mockResolvedValue({ categories: [], brands: [] });

  render(
    <MemoryRouter>
      <Beranda />
    </MemoryRouter>
  );

  expect(await screen.findByText(/gagal memuat produk/i)).toBeInTheDocument();
});
