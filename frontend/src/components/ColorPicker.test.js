import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ColorPicker from './ColorPicker';

const colors = [{ name: 'Hitam / Biru' }, { name: 'Hijau / Putih' }];

test('renders one button per color and marks the selected one active', () => {
  render(<ColorPicker colors={colors} value={0} onChange={() => {}} />);
  expect(screen.getByRole('button', { name: 'Hitam / Biru' })).toHaveClass('active');
  expect(screen.getByRole('button', { name: 'Hijau / Putih' })).not.toHaveClass('active');
});

test('calls onChange with the clicked color index', () => {
  const onChange = jest.fn();
  render(<ColorPicker colors={colors} value={0} onChange={onChange} />);
  userEvent.click(screen.getByRole('button', { name: 'Hijau / Putih' }));
  expect(onChange).toHaveBeenCalledWith(1);
});
