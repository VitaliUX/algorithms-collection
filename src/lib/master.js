// T(n) = a T(n / b) + Θ(n^d log^k n), solved level by level and by the
// Master Theorem.

export const PRESETS = [
  { id: 'binary-search', name: 'Binary search', a: 1, b: 2, d: 0, k: 0 },
  { id: 'merge-sort', name: 'Merge sort', a: 2, b: 2, d: 1, k: 0 },
  { id: 'karatsuba', name: 'Karatsuba', a: 3, b: 2, d: 1, k: 0 },
  { id: 'strassen', name: 'Strassen', a: 7, b: 2, d: 2, k: 0 },
  { id: 'quickselect', name: 'Quickselect (average)', a: 1, b: 2, d: 1, k: 0 },
  { id: null, name: 'Tree traversal', a: 2, b: 2, d: 0, k: 0 },
  { id: null, name: 'Naive matrix multiply', a: 8, b: 2, d: 2, k: 0 },
];

const fmt = (x) => (Number.isInteger(x) ? String(x) : x.toFixed(3).replace(/0+$/, '').replace(/\.$/, ''));
const nTex = (d, k) => {
  const pow = d === 0 ? '' : d === 1 ? 'n' : `n^{${fmt(d)}}`;
  const log = k === 0 ? '' : k === 1 ? '\\log n' : `\\log^{${k}} n`;
  return pow || log ? [pow, log].filter(Boolean).join(' ') : '1';
};

export function fTex({ d, k }) {
  return nTex(d, k);
}

export function recurrenceTex({ a, b, d, k }) {
  return `T(n) = ${a === 1 ? '' : a}\\,T\\!\\left(\\tfrac{n}{${b}}\\right) + \\Theta(${nTex(d, k)})`;
}

// Which case applies, and the closed form.
export function solve({ a, b, d, k }) {
  const c = Math.log(a) / Math.log(b);
  const crit = a === 1 ? '1' : Number.isInteger(c) ? (c === 1 ? 'n' : `n^{${c}}`) : `n^{\\log_{${b}} ${a}} \\approx n^{${c.toFixed(3)}}`;
  const eps = 1e-9;
  if (d < c - eps)
    return {
      kase: 1,
      c,
      result: `\\Theta(${a === 1 ? '1' : Number.isInteger(c) ? (c === 1 ? 'n' : `n^{${c}}`) : `n^{${c.toFixed(3)}}`})`,
      why: `The work per call, $${nTex(d, k)}$, grows more slowly than $${crit}$, the number of leaves. The leaves dominate: the cost grows level by level towards the bottom of the tree.`,
      crit,
      dominates: 'leaves',
    };
  if (Math.abs(d - c) < eps)
    return {
      kase: 2,
      c,
      result: `\\Theta(${nTex(d, k + 1)})`,
      why: `The work per call matches $${crit}$, so every level costs about the same, $${nTex(d, k)}$. There are $\\log_{${b}} n$ levels, which adds one factor of $\\log n$.`,
      crit,
      dominates: 'every level',
    };
  return {
    kase: 3,
    c,
    result: `\\Theta(${nTex(d, k)})`,
    why: `The work per call, $${nTex(d, k)}$, grows faster than $${crit}$. Each level costs a constant factor less than the one above (ratio $a / b^{d} = ${fmt(a / b ** d)}$), so the root dominates.`,
    crit,
    dominates: 'root',
  };
}

// Level-by-level cost for a concrete n (rounded down to a power of b).
export function levels({ a, b, d, k }, n) {
  const L = Math.max(0, Math.round(Math.log(n) / Math.log(b)));
  const out = [];
  for (let i = 0; i <= L; i++) {
    const size = n / b ** i;
    const nodes = a ** i;
    const f = size ** d * (k ? Math.max(Math.log2(size), 1) ** k : 1);
    out.push({ level: i, nodes, size, perNode: f, total: nodes * f });
  }
  return out;
}

export { fmt as fmtNum };
