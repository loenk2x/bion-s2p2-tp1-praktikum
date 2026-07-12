const TIERS = [480, 800, 1200];
const CANONICAL_SUFFIX = `-${TIERS[TIERS.length - 1]}.webp`;

// Product images are stored as the largest tier (see backend/data/catalog.json
// and scripts that generated frontend/public/assets/products/**/*-{480,800,1200}.webp).
// Given that canonical path, derive the smaller tiers by convention instead of
// storing every size in the database. Falls back to a plain <img> (no srcSet)
// for any path that doesn't follow the convention (e.g. hand-entered admin data).
export function buildSrcSet(imagePath) {
  if (!imagePath || !imagePath.endsWith(CANONICAL_SUFFIX)) {
    return { src: imagePath, srcSet: undefined };
  }

  const base = imagePath.slice(0, -CANONICAL_SUFFIX.length);
  const srcSet = TIERS.map((width) => `${base}-${width}.webp ${width}w`).join(', ');
  return { src: imagePath, srcSet };
}

// For small fixed-size UI (e.g. thumbnail strips) there's no need for a
// srcSet - just point straight at the smallest tier instead of the
// canonical (largest) path.
export function getSmallestTier(imagePath) {
  if (!imagePath || !imagePath.endsWith(CANONICAL_SUFFIX)) {
    return imagePath;
  }
  const base = imagePath.slice(0, -CANONICAL_SUFFIX.length);
  return `${base}-${TIERS[0]}.webp`;
}
