import { createTrace, grid, graph, bars, range } from '../lib/trace.js';
import { forestLayout } from '../lib/layout.js';
import { rand, randInts, fmt } from './util.js';

const cell = (r, c) => `${r},${c}`;

export const karatsuba = {
  id: 'karatsuba',
  name: 'Karatsuba multiplication',
  category: 'Math',
  cls: 'subquad',
  summary: 'Multiplies two n-digit numbers with three half-size multiplications instead of four.',
  complexity: { best: '\\Theta(n^{1.585})', average: '\\Theta(n^{1.585})', worst: '\\Theta(n^{1.585})', space: 'O(n)' },
  description: [
    'Split each number in half: $x = a \\cdot 10^m + b$ and $y = c \\cdot 10^m + d$. Schoolbook multiplication needs four products: $ac$, $ad$, $bc$ and $bd$. Karatsuba (1960) noticed that the middle term $ad + bc$ equals $(a + b)(c + d) - ac - bd$, so three recursive products are enough.',
    'Saving one product out of four at every level changes the exponent from $\\log_2 4 = 2$ to $\\log_2 3 \\approx 1.585$. Python\'s own `int` multiplication switches to Karatsuba for very large numbers. Faster methods based on the FFT reach $O(n \\log n)$.',
  ],
  formulas: [
    { label: 'Three products', tex: 'xy = ac \\cdot 10^{2m} + \\big((a + b)(c + d) - ac - bd\\big) \\cdot 10^{m} + bd' },
    { label: 'Recurrence', tex: 'T(n) = 3\\,T\\!\\left(\\tfrac{n}{2}\\right) + O(n)' },
    { label: 'Master theorem, case 1', tex: 'T(n) = \\Theta\\big(n^{\\log_2 3}\\big) \\approx \\Theta(n^{1.585})' },
  ],
  python: `
def karatsuba(x, y):
    if x < 10 or y < 10:
        return x * y                                   #@base
    m = max(len(str(x)), len(str(y))) // 2
    p = 10 ** m
    a, b = divmod(x, p)                                #@split
    c, d = divmod(y, p)
    ac = karatsuba(a, c)
    bd = karatsuba(b, d)
    mid = karatsuba(a + b, c + d) - ac - bd            #@combine
    return ac * p * p + mid * p + bd                   #@result
`,
  input: {
    fields: [
      { key: 'x', label: 'x', type: 'number', min: 0, max: 99999999 },
      { key: 'y', label: 'y', type: 'number', min: 0, max: 99999999 },
    ],
    initial: { x: 1234, y: 5678 },
    generate: () => ({ x: rand(1000, 9999), y: rand(1000, 9999) }),
  },
  run({ x, y }) {
    const t = createTrace();
    let id = 0;
    const build = (a, b) => {
      const node = { id: id++, label: `${a}×${b}`, a: BigInt(a), b: BigInt(b), children: [] };
      if (node.a >= 10n && node.b >= 10n) {
        const m = Math.floor(Math.max(String(a).length, String(b).length) / 2);
        const p = 10n ** BigInt(m);
        const [A, B, C, D] = [node.a / p, node.a % p, node.b / p, node.b % p];
        node.m = m;
        node.parts = [A, B, C, D];
        node.children = [build(A, C), build(B, D), build(A + B, C + D)];
      }
      return node;
    };
    const root = build(x, y);
    const laid = forestLayout([root]);
    // Pill labels like 1234×5678 need more room than circles.
    const tree = { ...laid, nodes: laid.nodes.map((n) => ({ ...n, x: n.x * 1.4 })), box: [laid.box[0] * 1.4, laid.box[1]] };
    const states = {};
    const badges = {};
    let mults = 0;
    const snap = (note, line) => t.step({ views: [graph({ ...tree, r: 3.4 }, { nodeStates: states, badges, shape: 'pill' })], note, line, vars: { 'single-digit multiplications': mults } });
    const walk = (node) => {
      states[node.id] = 'active';
      if (!node.children.length) {
        const v = node.a * node.b;
        mults++;
        states[node.id] = 'done';
        badges[node.id] = String(v);
        snap(`Base case: ${node.label} = ${v}.`, 'base');
        return v;
      }
      const [A, B, C, D] = node.parts;
      snap(`Split ${node.a} into ${A} and ${B}, and ${node.b} into ${C} and ${D}. Three products are needed, not four.`, 'split');
      states[node.id] = 'pivot';
      const ac = walk(node.children[0]);
      const bd = walk(node.children[1]);
      const mid = walk(node.children[2]) - ac - bd;
      const p = 10n ** BigInt(node.m);
      const v = ac * p * p + mid * p + bd;
      states[node.id] = 'done';
      badges[node.id] = String(v);
      snap(`Combine: ${ac}·10^${2 * node.m} + ${mid}·10^${node.m} + ${bd} = ${v}.`, 'combine');
      return v;
    };
    const v = walk(root);
    const digits = Math.max(String(x).length, String(y).length);
    snap(`${x} × ${y} = ${v}, using ${mults} small multiplications. The schoolbook method needs about ${digits * digits}.`, 'result');
    return t.finish();
  },
};

const randMatrix = (n, lo = 0, hi = 5) => range(n).map(() => randInts(n, lo, hi));
const add = (A, B) => A.map((r, i) => r.map((v, j) => v + B[i][j]));
const sub = (A, B) => A.map((r, i) => r.map((v, j) => v - B[i][j]));
const quad = (M, r, c) => {
  const h = M.length / 2;
  return M.slice(r * h, (r + 1) * h).map((row) => row.slice(c * h, (c + 1) * h));
};
const glue = (C11, C12, C21, C22) => [...C11.map((r, i) => [...r, ...C12[i]]), ...C21.map((r, i) => [...r, ...C22[i]])];

export const strassen = {
  id: 'strassen',
  name: 'Strassen matrix multiplication',
  category: 'Math',
  cls: 'subcubic',
  summary: 'Multiplies matrices with seven block products instead of eight, beating the cubic schoolbook method.',
  complexity: { best: '\\Theta(n^{2.807})', average: '\\Theta(n^{2.807})', worst: '\\Theta(n^{2.807})', space: 'O(n^2)' },
  description: [
    'Split both matrices into $2 \\times 2$ blocks. The schoolbook rule needs eight block products. Strassen (1969) found seven clever products $M_1, \\dots, M_7$ whose sums and differences give all four blocks of the result.',
    'One product saved per level turns $8 = 2^3$ into $7 = 2^{2.807}$. It was the first proof that matrix multiplication is cheaper than $n^3$, and it started a race that has pushed the exponent below 2.372. In practice it pays off only for large matrices, because the extra additions cost time.',
  ],
  formulas: [
    { label: 'The seven products', tex: '\\begin{aligned} M_1 &= (A_{11} + A_{22})(B_{11} + B_{22}) & M_2 &= (A_{21} + A_{22})B_{11} \\\\ M_3 &= A_{11}(B_{12} - B_{22}) & M_4 &= A_{22}(B_{21} - B_{11}) \\\\ M_5 &= (A_{11} + A_{12})B_{22} & M_6 &= (A_{21} - A_{11})(B_{11} + B_{12}) \\\\ M_7 &= (A_{12} - A_{22})(B_{21} + B_{22}) \\end{aligned}' },
    { label: 'Combining them', tex: 'C_{11} = M_1 + M_4 - M_5 + M_7,\\quad C_{12} = M_3 + M_5,\\quad C_{21} = M_2 + M_4,\\quad C_{22} = M_1 - M_2 + M_3 + M_6' },
    { label: 'Recurrence', tex: 'T(n) = 7\\,T\\!\\left(\\tfrac{n}{2}\\right) + \\Theta(n^2) = \\Theta\\big(n^{\\log_2 7}\\big)' },
  ],
  python: `
def add(A, B):
    return [[a + b for a, b in zip(r, s)] for r, s in zip(A, B)]

def sub(A, B):
    return [[a - b for a, b in zip(r, s)] for r, s in zip(A, B)]

def strassen(A, B):
    n = len(A)
    if n == 1:
        return [[A[0][0] * B[0][0]]]                          #@base
    h = n // 2
    def q(M, r, c):
        return [row[c * h:(c + 1) * h] for row in M[r * h:(r + 1) * h]]
    A11, A12, A21, A22 = q(A, 0, 0), q(A, 0, 1), q(A, 1, 0), q(A, 1, 1)   #@split
    B11, B12, B21, B22 = q(B, 0, 0), q(B, 0, 1), q(B, 1, 0), q(B, 1, 1)
    M1 = strassen(add(A11, A22), add(B11, B22))               #@products
    M2 = strassen(add(A21, A22), B11)
    M3 = strassen(A11, sub(B12, B22))
    M4 = strassen(A22, sub(B21, B11))
    M5 = strassen(add(A11, A12), B22)
    M6 = strassen(sub(A21, A11), add(B11, B12))
    M7 = strassen(sub(A12, A22), add(B21, B22))
    C11 = add(sub(add(M1, M4), M5), M7)                       #@combine
    C12 = add(M3, M5)
    C21 = add(M2, M4)
    C22 = add(sub(add(M1, M3), M2), M6)
    top = [r1 + r2 for r1, r2 in zip(C11, C12)]
    bottom = [r1 + r2 for r1, r2 in zip(C21, C22)]
    return top + bottom                                       #@result
`,
  input: {
    fields: [{ key: 'n', label: 'Size n', type: 'select', options: [{ value: '2', label: '2 × 2' }, { value: '4', label: '4 × 4' }, { value: '8', label: '8 × 8' }] }],
    initial: { n: '4' },
    generate: () => {
      const n = [2, 4][rand(0, 1)];
      return { n: String(n), A: randMatrix(n), B: randMatrix(n) };
    },
  },
  run({ n, A, B }) {
    n = Number(n);
    if (!A || A.length !== n) A = randMatrix(n);
    if (!B || B.length !== n) B = randMatrix(n);
    const t = createTrace();
    let mults = 0;
    const rec = (X, Y) => {
      if (X.length === 1) {
        mults++;
        return [[X[0][0] * Y[0][0]]];
      }
      const [X11, X12, X21, X22] = [quad(X, 0, 0), quad(X, 0, 1), quad(X, 1, 0), quad(X, 1, 1)];
      const [Y11, Y12, Y21, Y22] = [quad(Y, 0, 0), quad(Y, 0, 1), quad(Y, 1, 0), quad(Y, 1, 1)];
      const M = [
        rec(add(X11, X22), add(Y11, Y22)),
        rec(add(X21, X22), Y11),
        rec(X11, sub(Y12, Y22)),
        rec(X22, sub(Y21, Y11)),
        rec(add(X11, X12), Y22),
        rec(sub(X21, X11), add(Y11, Y12)),
        rec(sub(X12, X22), add(Y21, Y22)),
      ];
      return glue(add(sub(add(M[0], M[3]), M[4]), M[6]), add(M[2], M[4]), add(M[1], M[3]), add(sub(add(M[0], M[2]), M[1]), M[5]));
    };
    const h = n / 2;
    const quadStates = (size) => {
      const s = {};
      const k = size / 2;
      for (let i = 0; i < size; i++) for (let j = 0; j < size; j++) s[cell(i, j)] = ['k1', 'k2', 'k4', 'k3'][(i >= k ? 2 : 0) + (j >= k ? 1 : 0)];
      return s;
    };
    const blockNames = ['11', '12', '21', '22'];
    t.step({ views: [grid(A, { title: 'A', states: quadStates(n) }), grid(B, { title: 'B', states: quadStates(n) })], layout: 'row', note: `Split A and B into four ${h} × ${h} blocks each (colours).`, line: 'split', vars: { n } });
    const [A11, A12, A21, A22] = [0, 1, 2, 3].map((q) => quad(A, q >> 1, q & 1));
    const [B11, B12, B21, B22] = [0, 1, 2, 3].map((q) => quad(B, q >> 1, q & 1));
    const recipes = [
      ['(A11 + A22)(B11 + B22)', add(A11, A22), add(B11, B22)],
      ['(A21 + A22) B11', add(A21, A22), B11],
      ['A11 (B12 − B22)', A11, sub(B12, B22)],
      ['A22 (B21 − B11)', A22, sub(B21, B11)],
      ['(A11 + A12) B22', add(A11, A12), B22],
      ['(A21 − A11)(B11 + B12)', sub(A21, A11), add(B11, B12)],
      ['(A12 − A22)(B21 + B22)', sub(A12, A22), add(B21, B22)],
    ];
    const Ms = [];
    recipes.forEach(([label, X, Y], i) => {
      const before = mults;
      const Mi = rec(X, Y);
      Ms.push(Mi);
      t.step({ views: [grid(X, { title: 'left factor' }), grid(Y, { title: 'right factor' }), grid(Mi, { title: `M${i + 1}`, states: Object.fromEntries(Mi.flatMap((r, a) => r.map((_, b) => [cell(a, b), 'swap']))) })], layout: 'row', note: mults - before > 1 ? `M${i + 1} = ${label}: one recursive product (${mults - before} scalar multiplications).` : `M${i + 1} = ${label}: one recursive product (1 scalar multiplication).`, line: 'products', vars: { products: i + 1, 'scalar multiplications': mults } });
    });
    const C = glue(add(sub(add(Ms[0], Ms[3]), Ms[4]), Ms[6]), add(Ms[2], Ms[4]), add(Ms[1], Ms[3]), add(sub(add(Ms[0], Ms[2]), Ms[1]), Ms[5]));
    t.step({ views: [grid(C, { title: 'C = A·B', states: quadStates(n) })], layout: 'row', note: `Combine the seven products into the four blocks C${blockNames.join(', C')}. ${mults} scalar multiplications instead of ${n ** 3}.`, line: ['combine', 'result'], vars: { 'scalar multiplications': mults, schoolbook: n ** 3 } });
    return t.finish();
  },
};

const randomSystem = (n) => {
  for (;;) {
    const A = range(n).map(() => randInts(n, -5, 6));
    const x = randInts(n, -4, 5);
    const b = A.map((r) => r.reduce((s, v, j) => s + v * x[j], 0));
    // Reject (near-)singular systems.
    const M = A.map((r) => [...r]);
    let ok = true;
    for (let c = 0; c < n && ok; c++) {
      let p = c;
      for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
      if (Math.abs(M[p][c]) < 1e-9) ok = false;
      [M[c], M[p]] = [M[p], M[c]];
      for (let r = c + 1; r < n && ok; r++) {
        const f = M[r][c] / M[c][c];
        for (let k = c; k < n; k++) M[r][k] -= f * M[c][k];
      }
    }
    if (ok) return { A, b };
  }
};

export const gaussianElimination = {
  id: 'gaussian-elimination',
  name: 'Gaussian elimination',
  category: 'Math',
  cls: 'cubic',
  summary: 'Solves a system of linear equations by clearing the entries below each pivot, then substituting back.',
  complexity: { best: '\\Theta(n^3)', average: '\\Theta(n^3)', worst: '\\Theta(n^3)', space: 'O(n^2)' },
  description: [
    'Write the system as an augmented matrix $[A \\mid b]$. For each column, choose the row with the largest absolute value as the pivot (partial pivoting keeps rounding errors small) and swap it up. Then subtract multiples of the pivot row from the rows below until the column is zero underneath. The result is upper triangular and is solved from the bottom row upwards.',
    'Column $k$ touches about $(n - k)^2$ entries, and summing over $k$ gives roughly $\\frac{2}{3} n^3$ operations. The same elimination computes determinants, inverses and ranks, and it underlies the LU decomposition used by every numerical library.',
  ],
  formulas: [
    { label: 'Row operation', tex: 'R_r \\leftarrow R_r - \\frac{M_{rk}}{M_{kk}} R_k \\qquad (r > k)' },
    { label: 'Back substitution', tex: 'x_r = \\frac{1}{M_{rr}}\\Big(b_r - \\sum_{c > r} M_{rc}\\, x_c\\Big)' },
    { label: 'Operation count', tex: '\\sum_{k=1}^{n} (n - k)(n - k + 1) \\approx \\frac{n^3}{3} \\text{ multiply-adds}' },
  ],
  python: `
def gauss_solve(A, b):
    n = len(A)
    M = [row[:] + [bi] for row, bi in zip(A, b)]
    for col in range(n):
        piv = max(range(col, n), key=lambda r: abs(M[r][col]))    #@pivot
        M[col], M[piv] = M[piv], M[col]
        for r in range(col + 1, n):
            f = M[r][col] / M[col][col]
            for c in range(col, n + 1):
                M[r][c] -= f * M[col][c]                          #@eliminate
    x = [0] * n
    for r in range(n - 1, -1, -1):
        s = sum(M[r][c] * x[c] for c in range(r + 1, n))
        x[r] = (M[r][n] - s) / M[r][r]                            #@back
    return x
`,
  input: {
    fields: [{ key: 'n', label: 'Unknowns (2–5)', type: 'number', min: 2, max: 5 }],
    initial: { n: 3, A: [[2, 1, -1], [-3, -1, 2], [-2, 1, 2]], b: [8, -11, -3] },
    generate: () => {
      const n = rand(2, 4);
      return { n, ...randomSystem(n) };
    },
  },
  run({ n, A, b }) {
    if (!A || A.length !== n) ({ A, b } = randomSystem(n));
    const t = createTrace();
    const M = A.map((r, i) => [...r, b[i]]);
    let ops = 0;
    const names = 'xyzwvutsrqponmlkjihgfedcba';
    const colLabels = [...range(n).map((i) => names[i]), '= b'];
    const show = (st, note, line, vars) => t.step({ views: [grid(M.map((r) => r.map(fmt)), { colLabels, rowLabels: range(n).map((i) => `R${i + 1}`), states: st, cellSize: 'wide' })], note, line, vars });
    show({}, 'The augmented matrix [A | b].', 'pivot', {});
    for (let c = 0; c < n; c++) {
      let p = c;
      for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
      [M[c], M[p]] = [M[p], M[c]];
      show({ [cell(c, c)]: 'pivot' }, p === c ? `Pivot ${fmt(M[c][c])} in column ${names[c]} is already the largest.` : `Swap rows ${c + 1} and ${p + 1} so the largest value, ${fmt(M[c][c])}, is the pivot.`, 'pivot', { column: names[c] });
      for (let r = c + 1; r < n; r++) {
        const f = M[r][c] / M[c][c];
        if (Math.abs(f) < 1e-12) continue;
        for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k];
        ops += n + 1 - c;
        M[r][c] = 0;
        show({ [cell(c, c)]: 'pivot', ...Object.fromEntries(range(n + 1).map((k) => [cell(r, k), 'range'])), [cell(r, c)]: 'found' }, `R${r + 1} ← R${r + 1} − (${fmt(f)})·R${c + 1} clears column ${names[c]}.`, 'eliminate', { factor: fmt(f), 'multiply-adds': ops });
      }
    }
    const x = Array(n).fill(0);
    for (let r = n - 1; r >= 0; r--) {
      let s = 0;
      for (let c = r + 1; c < n; c++) s += M[r][c] * x[c];
      ops += n - r;
      x[r] = (M[r][n] - s) / M[r][r];
      show({ [cell(r, r)]: 'active', [cell(r, n)]: 'compare' }, `Back-substitute: ${names[r]} = ${fmt(x[r])}.`, 'back', { ...Object.fromEntries(range(n).filter((i) => i >= r).map((i) => [names[i], fmt(x[i])])), 'multiply-adds': ops });
    }
    return t.finish();
  },
};

export const ackermann = {
  id: 'ackermann',
  name: 'Ackermann function',
  category: 'Math',
  cls: 'ackermann',
  summary: 'A tiny recursive definition whose value, and running time, outgrows every tower of exponentials.',
  complexity: { best: '\\Theta(1)', average: 'O(A(m, n))', worst: 'O(A(m, n))', space: 'O(A(m, n))' },
  description: [
    'Ackermann\'s function (1928) is computable and total, so it always terminates, but it grows faster than any primitive recursive function: anything you can build from `for` loops with fixed bounds. Each value of $m$ climbs a rung on the ladder of addition, multiplication, exponentiation and towers.',
    'The animation follows the recursion with an explicit stack. The bars show the pending calls, and the expression in the note is what remains to be computed. $A(3, 3) = 61$ already needs 2 432 calls. Its inverse $\\alpha(n)$ is the near-constant factor in union–find.',
  ],
  formulas: [
    { label: 'Definition', tex: 'A(m, n) = \\begin{cases} n + 1 & m = 0 \\\\ A(m - 1, 1) & m > 0,\\ n = 0 \\\\ A\\big(m - 1,\\ A(m, n - 1)\\big) & m, n > 0 \\end{cases}' },
    { label: 'Rungs of the ladder', tex: 'A(1, n) = n + 2,\\quad A(2, n) = 2n + 3,\\quad A(3, n) = 2^{n+3} - 3,\\quad A(4, n) = \\underbrace{2^{2^{\\cdot^{\\cdot^{2}}}}}_{n+3} - 3' },
  ],
  python: `
def ackermann(m, n):
    if m == 0:
        return n + 1                                  #@base
    if n == 0:
        return ackermann(m - 1, 1)                    #@down
    return ackermann(m - 1, ackermann(m, n - 1))      #@nest
`,
  input: {
    fields: [
      { key: 'm', label: 'm (0–3)', type: 'number', min: 0, max: 3 },
      { key: 'n', label: 'n (0–4)', type: 'number', min: 0, max: 4 },
    ],
    initial: { m: 2, n: 2 },
    generate: () => ({ m: rand(1, 2), n: rand(1, 3) }),
  },
  run({ m, n }) {
    const t = createTrace(4000);
    const stack = [m];
    let calls = 0;
    const expr = () => `${stack.map((k) => `A(${k}, `).join('')}${n}${')'.repeat(stack.length)}`;
    t.step({ views: [bars(stack, {}, {}, { max: 3 })], note: `Compute ${expr()}.`, line: 'nest', vars: { calls } });
    while (stack.length && !t.full) {
      const k = stack.pop();
      calls++;
      if (k === 0) {
        n += 1;
        t.step({ views: [bars(stack.length ? stack : [0], stack.length ? {} : { 0: 'done' })], note: `A(0, ${n - 1}) = ${n}. Remaining: ${expr()}`, line: 'base', vars: { calls, depth: stack.length } });
      } else if (n === 0) {
        stack.push(k - 1);
        n = 1;
        t.step({ views: [bars(stack, { [stack.length - 1]: 'swap' })], note: `A(${k}, 0) becomes A(${k - 1}, 1). Remaining: ${expr()}`, line: 'down', vars: { calls, depth: stack.length } });
      } else {
        stack.push(k - 1, k);
        n -= 1;
        t.step({ views: [bars(stack, { [stack.length - 1]: 'active', [stack.length - 2]: 'pivot' })], note: `A(${k}, ${n + 1}) becomes A(${k - 1}, A(${k}, ${n})). Remaining: ${expr()}`, line: 'nest', vars: { calls, depth: stack.length } });
      }
    }
    if (!stack.length) t.step({ views: [bars([n], { 0: 'found' })], note: `Result: ${n}, after ${calls} calls.`, line: 'base', vars: { result: n, calls } });
    return t.finish();
  },
};
