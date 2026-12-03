export const rand = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1));
export const randInts = (n, lo = 1, hi = 99) => Array.from({ length: n }, () => rand(lo, hi));
export const shuffle = (list) => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = rand(0, i);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
export const uniqueSorted = (n, lo, hi) => {
  const s = new Set();
  while (s.size < n) s.add(rand(lo, hi));
  return [...s].sort((a, b) => a - b);
};
export const pick = (list) => list[rand(0, list.length - 1)];

export const arrayField = (over = {}) => ({
  key: 'a',
  label: 'Array',
  type: 'numbers',
  min: 1,
  max: 99,
  maxLen: 20,
  ...over,
});

export const fmt = (v) => {
  if (v === Infinity) return '∞';
  if (v === -Infinity) return '−∞';
  if (typeof v === 'number' && !Number.isInteger(v)) return String(Math.round(v * 100) / 100);
  return String(v);
};

// Deterministic points for a given n, so two algorithms compared on the same
// "n" also get the same points.
export const seededPoints = (n, seed = 7) => {
  let s = (seed * 2654435761 + n * 40503) >>> 0;
  const next = () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
  const seen = new Set();
  const pts = [];
  while (pts.length < n) {
    const p = [6 + Math.floor(next() * 89), 6 + Math.floor(next() * 53)];
    if (seen.has(p.join())) continue;
    seen.add(p.join());
    pts.push(p);
  }
  return pts;
};
