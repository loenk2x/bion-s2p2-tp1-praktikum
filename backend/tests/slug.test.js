const { generateSlug, slugify } = require('../utils/slug');

describe('slugify', () => {
  test('lowercases and hyphenates spaces', () => {
    expect(slugify('Haze Aegis')).toBe('haze-aegis');
  });

  test('collapses punctuation and version numbers into single hyphens', () => {
    expect(slugify('Haze Tempo 2.0')).toBe('haze-tempo-2-0');
  });

  test('trims leading/trailing hyphens from non-alphanumeric edges', () => {
    expect(slugify('  Yuza Speedgoth! ')).toBe('yuza-speedgoth');
  });
});

describe('generateSlug', () => {
  test('appends a 6-char lowercase alphanumeric token to the slugified name', () => {
    const slug = generateSlug('Haze Aegis');
    expect(slug).toMatch(/^haze-aegis-[a-z0-9]{6}$/);
  });

  test('produces different tokens across calls for the same name', () => {
    const a = generateSlug('Kanzaki 1.0');
    const b = generateSlug('Kanzaki 1.0');
    expect(a).not.toBe(b);
  });
});
