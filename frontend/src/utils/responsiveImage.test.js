import { buildSrcSet } from './responsiveImage';

test('derives 480w/800w/1200w candidates from a canonical 1200w path', () => {
  const { src, srcSet } = buildSrcSet('/assets/products/haze-aegis/hitam-1-1200.webp');

  expect(src).toBe('/assets/products/haze-aegis/hitam-1-1200.webp');
  expect(srcSet).toBe(
    '/assets/products/haze-aegis/hitam-1-480.webp 480w, ' +
      '/assets/products/haze-aegis/hitam-1-800.webp 800w, ' +
      '/assets/products/haze-aegis/hitam-1-1200.webp 1200w'
  );
});

test('falls back to a plain src with no srcSet for non-conforming paths', () => {
  const { src, srcSet } = buildSrcSet('/assets/products/custom/whatever.jpg');
  expect(src).toBe('/assets/products/custom/whatever.jpg');
  expect(srcSet).toBeUndefined();
});

test('handles a missing path without throwing', () => {
  const { src, srcSet } = buildSrcSet(undefined);
  expect(src).toBeUndefined();
  expect(srcSet).toBeUndefined();
});
