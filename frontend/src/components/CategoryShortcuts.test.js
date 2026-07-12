import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import CategoryShortcuts from './CategoryShortcuts';

test('renders nothing when there are no categories', () => {
  const { container } = render(
    <MemoryRouter>
      <CategoryShortcuts categories={[]} />
    </MemoryRouter>
  );
  expect(container).toBeEmptyDOMElement();
});

test('renders a link per category pointing at the filtered product list', () => {
  render(
    <MemoryRouter>
      <CategoryShortcuts categories={['Road', 'Trail']} />
    </MemoryRouter>
  );
  expect(screen.getByRole('link', { name: 'Road' })).toHaveAttribute(
    'href',
    '/produk?category=Road'
  );
  expect(screen.getByRole('link', { name: 'Trail' })).toHaveAttribute(
    'href',
    '/produk?category=Trail'
  );
});
