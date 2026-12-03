import { measureSteps } from './trace.js';
import { CLASS_BY_KEY } from './complexity.js';

// Runs the algorithm at size n (averaged over scale.repeat runs) and returns
// the counted work: steps by default, or hits on chosen Python lines, or a
// counter the algorithm reports in its final state.
export function measureAt(algo, n) {
  const s = algo.scale;
  const reps = s.repeat || 1;
  let total = 0;
  let capped = false;
  for (let r = 0; r < reps; r++) {
    const m = measureSteps(() => algo.run(s.input(n)));
    capped ||= m.capped;
    let v;
    if (s.var) v = Number(m.vars?.[s.var] ?? 0);
    else if (s.markers) v = s.markers.reduce((acc, k) => acc + (m.lines[k] || 0), 0);
    else v = m.steps;
    if (s.per) v /= s.per(n);
    total += v;
  }
  return { n, value: total / reps, capped };
}

export const fitFor = (algo) => algo.scale?.fit || CLASS_BY_KEY[algo.cls].f;

// Least-squares constant c for value ≈ c · f(n), fitted in log space.
export function fitConstant(points, f) {
  const usable = points.filter((p) => p.value > 0 && f(p.n) > 0);
  if (!usable.length) return null;
  const meanLog = usable.reduce((s, p) => s + Math.log(p.value / f(p.n)), 0) / usable.length;
  return Math.exp(meanLog);
}

// Local slope on log–log axes: the exponent k in value ≈ n^k.
export const slope = (a, b) => (a.n > 0 && b.n > a.n && a.value > 0 && b.value > 0 ? Math.log(b.value / a.value) / Math.log(b.n / a.n) : null);
