import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import SizePicker from './SizePicker';

const sizes = [
  { size: '40', stock: 0 },
  { size: '41', stock: 5 },
];

test('disables sizes with zero stock', () => {
  render(<SizePicker sizes={sizes} value={null} onChange={() => {}} />);
  expect(screen.getByRole('button', { name: '40' })).toBeDisabled();
  expect(screen.getByRole('button', { name: '41' })).toBeEnabled();
});

test('calls onChange with the clicked size index', () => {
  const onChange = jest.fn();
  render(<SizePicker sizes={sizes} value={null} onChange={onChange} />);
  userEvent.click(screen.getByRole('button', { name: '41' }));
  expect(onChange).toHaveBeenCalledWith(1);
});
