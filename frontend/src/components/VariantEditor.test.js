import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import VariantEditor from './VariantEditor';

function Harness() {
  const [colors, setColors] = useState([
    {
      name: 'Hitam',
      imagesText: '/a.jpg',
      sizes: [{ size: '40', stock: 5, sku: 'SKU-40', priceOverride: '' }],
    },
  ]);
  return <VariantEditor colors={colors} onChange={setColors} />;
}

test('adds a new color with an empty size row', () => {
  render(<Harness />);
  userEvent.click(screen.getByRole('button', { name: /\+ tambah warna/i }));
  expect(screen.getAllByPlaceholderText(/nama warna/i)).toHaveLength(2);
});

test('removes a color', () => {
  render(<Harness />);
  userEvent.click(screen.getByRole('button', { name: /hapus warna/i }));
  expect(screen.queryByPlaceholderText(/nama warna/i)).not.toBeInTheDocument();
});

test('adds a size row to a color', () => {
  render(<Harness />);
  userEvent.click(screen.getByRole('button', { name: /tambah ukuran/i }));
  expect(screen.getAllByPlaceholderText('Ukuran')).toHaveLength(2);
});

test('removes a size row', () => {
  render(<Harness />);
  userEvent.click(screen.getByRole('button', { name: /^hapus$/i }));
  expect(screen.queryByPlaceholderText('Ukuran')).not.toBeInTheDocument();
});
