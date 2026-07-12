import { formatRupiah } from './format';

test('formats an integer as Indonesian Rupiah with thousands separators', () => {
  expect(formatRupiah(750000)).toBe('Rp750.000');
});

test('formats small numbers without separators', () => {
  expect(formatRupiah(500)).toBe('Rp500');
});

test('formats a string-typed number', () => {
  expect(formatRupiah('420000')).toBe('Rp420.000');
});
