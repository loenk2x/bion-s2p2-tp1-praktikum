import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ProductCard from './ProductCard';

const product = {
  slug: 'haze-aegis-abc123',
  name: 'Haze Aegis',
  brand: 'Haze',
  basePrice: 479900,
  isFeatured: true,
  colors: [{ name: 'Hitam / Biru / Tosca', images: ['/assets/products/haze-aegis/1.jpg'] }],
};

test('renders product name, brand, formatted price, image, and featured badge', () => {
  render(
    <MemoryRouter>
      <ProductCard product={product} />
    </MemoryRouter>
  );

  expect(screen.getByText('Haze Aegis')).toBeInTheDocument();
  expect(screen.getByText('Haze')).toBeInTheDocument();
  expect(screen.getByText('Rp479.900')).toBeInTheDocument();
  expect(screen.getByRole('img', { name: 'Haze Aegis' })).toHaveAttribute(
    'src',
    '/assets/products/haze-aegis/1.jpg'
  );
  expect(screen.getByText('Unggulan')).toBeInTheDocument();
});

test('links to the product detail page', () => {
  render(
    <MemoryRouter>
      <ProductCard product={product} />
    </MemoryRouter>
  );
  expect(screen.getByRole('link')).toHaveAttribute('href', '/produk/haze-aegis-abc123');
});
