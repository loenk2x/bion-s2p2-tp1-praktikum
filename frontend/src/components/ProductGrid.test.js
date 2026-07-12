import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ProductGrid from './ProductGrid';

test('renders an empty state when there are no products', () => {
  render(
    <MemoryRouter>
      <ProductGrid products={[]} />
    </MemoryRouter>
  );
  expect(screen.getByText(/tidak ada produk/i)).toBeInTheDocument();
});

test('renders one card per product', () => {
  const products = [
    { slug: 'a-1', name: 'A', brand: 'Brand A', basePrice: 100000, colors: [] },
    { slug: 'b-2', name: 'B', brand: 'Brand B', basePrice: 200000, colors: [] },
  ];
  render(
    <MemoryRouter>
      <ProductGrid products={products} />
    </MemoryRouter>
  );
  expect(screen.getAllByRole('link')).toHaveLength(2);
});
