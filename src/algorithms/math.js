import { createTrace, grid, graph, range, wrapRows, wrapKey } from '../lib/trace.js';
import { forestLayout } from '../lib/layout.js';
import { rand, randInts, arrayField } from './util.js';

const cell = (r, c) => `${r},${c}`;

export const gaussSum = {
  id: 'gauss-sum',
  name: 'Sum of 1 to n (Gauss)',
  category: 'Math',
  cls: 'const',
  summary: 'Adds the numbers 1 to n with a single multiplication instead of a loop.',
  complexity: { best: '\\Theta(1)', average: '\\Theta(1)', worst: '\\Theta(1)', space: 'O(1)' },
  description: [
    'Write the sum forwards and backwards and add the two copies term by term: every pair adds up to $n + 1$, and there are $n$ pairs. That is twice the sum, so the sum is $n(n+1)/2$.',
    'The picture shows the same argument geometrically: two staircases of $1 + 2 + \\dots + n$ squares fit together into an $n \\times (n + 1)$ rectangle. A closed form replaces $n$ additions with a constant number of arithmetic operations.',
  ],
  formulas: [
    { label: 'Arithmetic series', tex: '\\sum_{k=1}^{n} k = \\frac{n(n+1)}{2}' },
    { label: 'Pairing argument', tex: '2S = \\sum_{k=1}^{n} \\big(k + (n + 1 - k)\\big) = n(n+1)' },
    { label: 'Related closed forms', tex: '\\sum_{k=1}^{n} k^2 = \\frac{n(n+1)(2n+1)}{6},\\qquad \\sum_{k=1}^{n} k^3 = \\left(\\frac{n(n+1)}{2}\\right)^{2}' },
  ],
  python: `
def sum_to(n):
    return n * (n + 1) // 2       #@formula
`,
  input: {
    fields: [{ key: 'n', label: 'n', type: 'number', min: 1, max: 14 }],
    initial: { n: 8 },
    generate: () => ({ n: rand(3, 14) }),
  },
  run({ n }) {
    const t = createTrace();
    const rows = range(n).map(() => Array(n + 1).fill(null));
    const states = {};
    const opts = () => ({ states: { ...states }, cellSize: 'xs', gaps: true, rowLabels: range(n).map((r) => String(r + 1)) });
    for (let r = 0; r < n; r++) for (let c = 0; c <= r; c++) {
      rows[r][c] = '';
      states[cell(r, c)] = 'k0';
    }
    t.step({ views: [grid(rows, opts())], note: `A staircase of 1 + 2 + … + ${n} squares.`, line: 'formula', vars: { n } });
    for (let r = 0; r < n; r++) for (let c = r + 1; c <= n; c++) {
      rows[r][c] = '';
      states[cell(r, c)] = 'k1';
    }
    t.step({ views: [grid(rows, opts())], note: `A second, rotated copy completes a ${n} × ${n + 1} rectangle.`, line: 'formula', vars: { n, rectangle: n * (n + 1) } });
    t.step({ views: [grid(rows, opts())], note: `So the sum is half the rectangle: ${n}·${n + 1} / 2 = ${(n * (n + 1)) / 2}.`, line: 'formula', vars: { n, sum: (n * (n + 1)) / 2 } });
    return t.finish();
  },
};

const bits = (x, w) => x.toString(2).padStart(w, '0').split('');

export const powerOfTwo = {
  id: 'power-of-two',
  name: 'Power-of-two test',
  category: 'Math',
  cls: 'const',
  summary: 'Checks whether a number is a power of two with one subtraction and one bitwise AND.',
  complexity: { best: '\\Theta(1)', average: '\\Theta(1)', worst: '\\Theta(1)', space: 'O(1)' },
  description: [
    'A power of two has exactly one set bit. Subtracting 1 clears that bit and sets every bit below it, so `x & (x - 1)` is zero exactly when $x$ had a single set bit.',
    'The same trick, `x & (x - 1)`, clears the lowest set bit of any number. Repeating it counts set bits in time proportional to their number (Kernighan\'s method). `x & -x` isolates the lowest set bit, which Fenwick trees rely on.',
  ],
  formulas: [
    { label: 'Test', tex: 'x > 0 \\;\\wedge\\; x \\mathbin{\\&} (x - 1) = 0 \\iff x = 2^k \\text{ for some } k \\ge 0' },
    { label: 'Why: subtracting one flips the trailing bits', tex: '2^k = 1\\underbrace{0\\cdots0}_{k},\\qquad 2^k - 1 = 0\\underbrace{1\\cdots1}_{k}' },
    { label: 'Lowest set bit', tex: '\\text{lsb}(x) = x \\mathbin{\\&} (-x)' },
  ],
  python: `
def is_power_of_two(x):
    return x > 0 and x & (x - 1) == 0   #@check
`,
  input: {
    fields: [{ key: 'x', label: 'x (1–255)', type: 'number', min: 1, max: 255 }],
    initial: { x: 64 },
    generate: () => ({ x: Math.random() < 0.5 ? 2 ** rand(0, 7) : rand(1, 255) }),
  },
  run({ x }) {
    const t = createTrace();
    const w = 8;
    const labels = range(w).map((i) => String(2 ** (w - 1 - i)));
    const r0 = bits(x, w);
    const r1 = bits(x - 1, w);
    const r2 = bits(x & (x - 1), w);
    const ones = (row, r, s) => Object.fromEntries(row.map((b, c) => [cell(r, c), b === '1' ? s : 'dim']));
    t.step({ views: [grid([r0], { rowLabels: [`x = ${x}`], colLabels: labels, states: ones(r0, 0, 'active') })], note: `${x} in binary.`, line: 'check', vars: { x } });
    t.step({ views: [grid([r0, r1], { rowLabels: [`x = ${x}`, `x − 1 = ${x - 1}`], colLabels: labels, states: { ...ones(r0, 0, 'active'), ...ones(r1, 1, 'compare') } })], note: 'Subtracting 1 clears the lowest set bit and sets every bit below it.', line: 'check', vars: { x, 'x - 1': x - 1 } });
    const res = x & (x - 1);
    t.step({
      views: [grid([r0, r1, r2], { rowLabels: [`x = ${x}`, `x − 1 = ${x - 1}`, `x & (x − 1) = ${res}`], colLabels: labels, states: { ...ones(r0, 0, 'active'), ...ones(r1, 1, 'compare'), ...ones(r2, 2, res === 0 ? 'found' : 'swap') } })],
      note: res === 0 ? `The AND is 0: ${x} is a power of two (2^${Math.log2(x)}).` : `The AND is ${res}, not 0: ${x} is not a power of two.`,
      line: 'check',
      vars: { result: res === 0 },
    });
    return t.finish();
  },
};

export const fastPower = {
  id: 'fast-power',
  name: 'Exponentiation by squaring',
  category: 'Math',
  cls: 'log',
  summary: 'Computes b^e with about log₂ e multiplications by walking the bits of the exponent.',
  complexity: { best: '\\Theta(\\log e)', average: '\\Theta(\\log e)', worst: '\\Theta(\\log e)', space: 'O(1)' },
  description: [
    'Write the exponent in binary. Each bit position $i$ corresponds to the factor $b^{2^i}$, which is obtained by squaring the previous one. The result is the product of the factors whose bits are set.',
    'The loop runs once per bit of $e$, so it needs at most $2\\lfloor \\log_2 e \\rfloor$ multiplications instead of $e - 1$. With a modulus applied after each step this is modular exponentiation, the workhorse of RSA, Diffie–Hellman and primality testing. Python\'s built-in `pow(b, e, m)` does the same.',
  ],
  formulas: [
    { label: 'Binary expansion of the exponent', tex: 'e = \\sum_{i} e_i 2^i \\;\\Rightarrow\\; b^e = \\prod_{i \\,:\\, e_i = 1} b^{2^i}' },
    { label: 'Recursive form', tex: 'b^e = \\begin{cases} 1 & e = 0 \\\\ \\left(b^{e/2}\\right)^2 & e \\text{ even} \\\\ b \\cdot b^{e-1} & e \\text{ odd} \\end{cases}' },
    { label: 'Multiplications', tex: 'M(e) \\le 2\\lfloor \\log_2 e \\rfloor + 1' },
  ],
  python: `
def fast_pow(base, exp):
    result = 1
    while exp > 0:                 #@loop
        if exp & 1:
            result *= base         #@mul
        base *= base               #@square
        exp >>= 1
    return result                  #@done
`,
  input: {
    fields: [
      { key: 'base', label: 'Base', type: 'number', min: 2, max: 9 },
      { key: 'exp', label: 'Exponent', type: 'number', min: 1, max: 60 },
    ],
    initial: { base: 3, exp: 13 },
    generate: () => ({ base: rand(2, 9), exp: rand(5, 60) }),
  },
  run({ base, exp }) {
    const t = createTrace();
    const eBits = exp.toString(2).split('');
    const w = eBits.length;
    let result = 1n;
    let b = BigInt(base);
    let e = exp;
    let i = 0;
    const view = (state) =>
      grid([eBits], {
        title: `Exponent ${exp} in binary`,
        colLabels: range(w).map((k) => `2^${w - 1 - k}`),
        states: { ...Object.fromEntries(range(w).map((k) => [cell(0, k), w - 1 - k < i ? 'dim' : undefined])), [cell(0, w - 1 - i)]: state },
      });
    let mults = 0;
    while (e > 0) {
      const bit = e & 1;
      t.step({ views: [view('compare')], note: `Bit ${i} of the exponent is ${bit}.`, line: 'loop', vars: { [`base^(2^${i})`]: b.toString(), result: result.toString(), multiplications: mults } });
      if (bit) {
        result *= b;
        mults++;
        t.step({ views: [view('found')], note: `The bit is set: multiply the result by ${base}^${2 ** i}.`, line: 'mul', vars: { [`base^(2^${i})`]: b.toString(), result: result.toString(), multiplications: mults } });
      }
      e >>= 1;
      if (e > 0) {
        b *= b;
        mults++;
        i++;
        t.step({ views: [view('active')], note: `Square the base to get ${base}^${2 ** i}.`, line: 'square', vars: { [`base^(2^${i})`]: b.toString(), result: result.toString(), multiplications: mults } });
      } else i++;
    }
    t.step({ views: [view()], note: `${base}^${exp} = ${result} using ${mults} multiplications instead of ${exp - 1}.`, line: 'done', vars: { result: result.toString(), multiplications: mults } });
    return t.finish();
  },
};

export const gcd = {
  id: 'euclid-gcd',
  name: 'Euclidean GCD',
  category: 'Math',
  cls: 'log',
  summary: 'Finds the greatest common divisor by repeatedly replacing (a, b) with (b, a mod b).',
  complexity: { best: '\\Theta(1)', average: '\\Theta(\\log \\min(a,b))', worst: '\\Theta(\\log \\min(a,b))', space: 'O(1)' },
  description: [
    'Any common divisor of $a$ and $b$ also divides $a - qb$, and in particular $a \\bmod b$. So $\\gcd(a, b) = \\gcd(b, a \\bmod b)$, and the pair shrinks until the remainder is zero.',
    'The remainder at least halves every two steps, so the number of steps is logarithmic. Lamé\'s theorem shows the worst inputs are consecutive Fibonacci numbers. The extended version also produces Bézout coefficients, which give modular inverses.',
  ],
  formulas: [
    { label: 'Recurrence', tex: '\\gcd(a, b) = \\begin{cases} a & b = 0 \\\\ \\gcd(b,\\ a \\bmod b) & b > 0 \\end{cases}' },
    { label: 'Lamé\'s bound on steps', tex: '\\text{steps}(a, b) \\le \\log_{\\varphi}\\!\\big(\\sqrt{5}\\,\\min(a, b)\\big),\\qquad \\varphi = \\tfrac{1 + \\sqrt{5}}{2}' },
    { label: 'Bézout identity', tex: '\\exists\\, x, y \\in \\mathbb{Z}:\\; ax + by = \\gcd(a, b)' },
  ],
  python: `
def gcd(a, b):
    while b:                       #@loop
        a, b = b, a % b            #@step
    return a                       #@done
`,
  input: {
    fields: [
      { key: 'a', label: 'a', type: 'number', min: 1, max: 1000000 },
      { key: 'b', label: 'b', type: 'number', min: 1, max: 1000000 },
    ],
    initial: { a: 1071, b: 462 },
    generate: () => {
      const g = rand(2, 30);
      return { a: g * rand(5, 200), b: g * rand(5, 200) };
    },
  },
  run({ a, b }) {
    const t = createTrace();
    const rows = [];
    const view = (hl) => [grid(rows.length ? rows : [[a, b, null, null]], { colLabels: ['a', 'b', 'a // b', 'a mod b'], rowLabels: rows.map((_, i) => `step ${i + 1}`), states: hl, cellSize: 'wide' })];
    t.step({ views: view({}), note: `Start with a = ${a}, b = ${b}.`, line: 'loop', vars: { a, b } });
    while (b) {
      const q = Math.floor(a / b);
      const r = a % b;
      rows.push([a, b, q, r]);
      const k = rows.length - 1;
      t.step({ views: view({ [cell(k, 3)]: 'swap' }), note: `${a} = ${q} · ${b} + ${r}, so gcd(${a}, ${b}) = gcd(${b}, ${r}).`, line: 'step', vars: { a, b, 'a % b': r } });
      a = b;
      b = r;
    }
    const k = rows.length - 1;
    t.step({ views: view({ [cell(k, 1)]: 'found' }), note: `The remainder is 0, so the GCD is ${a}.`, line: 'done', vars: { gcd: a } });
    return t.finish();
  },
};

export const trialDivision = {
  id: 'trial-division',
  name: 'Primality by trial division',
  category: 'Math',
  cls: 'sqrt',
  summary: 'Tests divisors from 2 up to √n. A composite number always has a divisor in that range.',
  complexity: { best: '\\Theta(1)', average: 'O(\\sqrt{n})', worst: '\\Theta(\\sqrt{n})', space: 'O(1)' },
  description: [
    'If $n = d \\cdot e$ with $d \\le e$, then $d^2 \\le n$. So a composite $n$ always has a divisor no larger than $\\sqrt{n}$, and it is enough to try $d = 2, 3, \\dots, \\lfloor \\sqrt{n} \\rfloor$.',
    'The cost is $\\sqrt{n}$ divisions, which is exponential in the number of digits of $n$. Large numbers are tested with probabilistic methods such as Miller–Rabin instead. Skipping even divisors after 2, or using the $6k \\pm 1$ pattern, cuts the constant factor by up to two-thirds.',
  ],
  formulas: [
    { label: 'Divisor bound', tex: 'n = d \\cdot e,\\ d \\le e \\;\\Rightarrow\\; d \\le \\sqrt{n}' },
    { label: 'Work', tex: 'T(n) = O(\\sqrt{n}) = O\\big(2^{b/2}\\big) \\text{ for a } b\\text{-bit } n' },
    { label: 'Every prime above 3 is $6k \\pm 1$', tex: 'p > 3 \\text{ prime} \\;\\Rightarrow\\; p \\bmod 6 \\in \\{1, 5\\}' },
  ],
  python: `
import math

def is_prime(n):
    if n < 2:
        return False
    for d in range(2, math.isqrt(n) + 1):   #@loop
        if n % d == 0:
            return False                    #@composite
    return True                             #@prime
`,
  input: {
    fields: [{ key: 'n', label: 'n (2–10 000)', type: 'number', min: 2, max: 10000 }],
    initial: { n: 667 },
    generate: () => ({ n: rand(50, 10000) }),
  },
  run({ n }) {
    const t = createTrace();
    const lim = Math.floor(Math.sqrt(n));
    const ds = range(Math.max(0, lim - 1)).map((i) => i + 2);
    const w = 12;
    const view = (s) => [grid(ds.length ? wrapRows(ds, w) : [[null]], { title: `Candidate divisors 2 … ${lim}`, states: s, cellSize: 'sm' })];
    const s = {};
    if (!ds.length) {
      t.step({ views: view({}), note: `√${n} < 2, so there is nothing to test: ${n} is prime.`, line: 'prime', vars: { n } });
      return t.finish();
    }
    for (let i = 0; i < ds.length; i++) {
      const d = ds[i];
      if (n % d === 0) {
        s[wrapKey(i, w)] = 'found';
        t.step({ views: view(s), note: `${d} divides ${n} (${n} = ${d} × ${n / d}): composite.`, line: 'composite', vars: { n, d, 'n % d': 0 } });
        return t.finish();
      }
      s[wrapKey(i, w)] = 'compare';
      t.step({ views: view(s), note: `${n} mod ${d} = ${n % d}.`, line: 'loop', vars: { n, d, 'n % d': n % d } });
      s[wrapKey(i, w)] = 'dim';
    }
    t.step({ views: view(s), note: `No divisor up to ${lim}: ${n} is prime.`, line: 'prime', vars: { n } });
    return t.finish();
  },
};

export const sieve = {
  id: 'sieve-of-eratosthenes',
  name: 'Sieve of Eratosthenes',
  category: 'Math',
  cls: 'nlogn',
  summary: 'Lists every prime up to n by crossing out the multiples of each prime in turn.',
  complexity: { best: '\\Theta(n \\log \\log n)', average: '\\Theta(n \\log \\log n)', worst: '\\Theta(n \\log \\log n)', space: 'O(n)' },
  description: [
    'Start with every number from 2 to $n$ marked as prime. Take the smallest unmarked number $p$, which must be prime, and cross out its multiples. Begin at $p^2$, because smaller multiples were already crossed out by smaller primes. Stop once $p^2 > n$.',
    'Each composite is crossed out once for every prime factor at most $\\sqrt{n}$. Summing $n/p$ over the primes gives $n \\ln \\ln n$, which grows so slowly that the sieve is effectively linear. It sits in this group because it is strictly faster than $n \\log n$ but not quite $O(n)$.',
  ],
  formulas: [
    { label: 'Total crossings (Mertens\' second theorem)', tex: '\\sum_{p \\le \\sqrt{n}} \\frac{n}{p} = n \\ln \\ln n + O(n)' },
    { label: 'Prime number theorem', tex: '\\pi(n) \\sim \\frac{n}{\\ln n}' },
  ],
  python: `
def sieve(n):
    is_prime = [True] * (n + 1)
    is_prime[0] = is_prime[1] = False
    p = 2
    while p * p <= n:                          #@outer
        if is_prime[p]:
            for m in range(p * p, n + 1, p):   #@cross
                is_prime[m] = False
        p += 1
    return [i for i in range(n + 1) if is_prime[i]]   #@collect
`,
  input: {
    fields: [{ key: 'n', label: 'n (up to 200)', type: 'number', min: 10, max: 200 }],
    initial: { n: 100 },
    generate: () => ({ n: rand(40, 200) }),
  },
  run({ n }) {
    const t = createTrace();
    const w = 10;
    const nums = range(n + 1);
    const prime = Array(n + 1).fill(true);
    prime[0] = prime[1] = false;
    const base = () => {
      const s = {};
      nums.forEach((i) => {
        if (!prime[i]) s[wrapKey(i, w)] = 'dim';
      });
      return s;
    };
    const view = (s) => [grid(wrapRows(nums, w), { states: s, cellSize: 'sm' })];
    t.step({ views: view(base()), note: `Every number from 2 to ${n} starts out as a possible prime.`, line: 'outer', vars: { n } });
    for (let p = 2; p * p <= n; p++) {
      if (!prime[p]) continue;
      const primesSoFar = {};
      for (let q = 2; q <= p; q++) if (prime[q]) primesSoFar[wrapKey(q, w)] = 'done';
      t.step({ views: view({ ...base(), ...primesSoFar, [wrapKey(p, w)]: 'active' }), note: `${p} is prime. Cross out its multiples from ${p * p}.`, line: 'outer', vars: { p } });
      for (let m = p * p; m <= n; m += p) {
        const was = prime[m];
        prime[m] = false;
        if (was) t.step({ views: view({ ...base(), ...primesSoFar, [wrapKey(p, w)]: 'active', [wrapKey(m, w)]: 'swap' }), note: `Cross out ${m} = ${p} × ${m / p}.`, line: 'cross', vars: { p, m } });
      }
    }
    const s = base();
    let count = 0;
    nums.forEach((i) => {
      if (prime[i]) {
        s[wrapKey(i, w)] = 'done';
        count++;
      }
    });
    t.step({ views: view(s), note: `${count} primes up to ${n}.`, line: 'collect', vars: { primes: count } });
    return t.finish();
  },
};

export const fibonacciDP = {
  id: 'fibonacci-iterative',
  name: 'Fibonacci (iterative)',
  category: 'Math',
  cls: 'linear',
  summary: 'Computes Fₙ bottom-up, keeping only the last two values.',
  complexity: { best: '\\Theta(n)', average: '\\Theta(n)', worst: '\\Theta(n)', space: 'O(1)' },
  description: [
    'Each Fibonacci number is the sum of the previous two. Working upwards from $F_0 = 0$ and $F_1 = 1$ computes each value exactly once, and two variables are enough to hold the state.',
    'Compare this with the naive recursion, which recomputes the same values exponentially often. This is dynamic programming in its simplest form. The matrix form allows $O(\\log n)$ time via exponentiation by squaring, and Binet\'s formula gives a closed form.',
  ],
  formulas: [
    { label: 'Recurrence', tex: 'F_0 = 0,\\quad F_1 = 1,\\quad F_n = F_{n-1} + F_{n-2}' },
    { label: 'Binet\'s formula', tex: 'F_n = \\frac{\\varphi^n - \\psi^n}{\\sqrt{5}},\\qquad \\varphi = \\frac{1 + \\sqrt{5}}{2},\\ \\psi = \\frac{1 - \\sqrt{5}}{2}' },
    { label: 'Matrix form', tex: '\\begin{pmatrix} F_{n+1} & F_n \\\\ F_n & F_{n-1} \\end{pmatrix} = \\begin{pmatrix} 1 & 1 \\\\ 1 & 0 \\end{pmatrix}^{n}' },
  ],
  python: `
def fib(n):
    if n < 2:
        return n
    prev, cur = 0, 1
    for _ in range(2, n + 1):          #@loop
        prev, cur = cur, prev + cur    #@step
    return cur                         #@done
`,
  input: {
    fields: [{ key: 'n', label: 'n (up to 50)', type: 'number', min: 1, max: 50 }],
    initial: { n: 20 },
    generate: () => ({ n: rand(8, 50) }),
  },
  run({ n }) {
    const t = createTrace();
    const w = 6;
    const f = [0, 1];
    const view = (s) => {
      const vals = f.map((v, i) => `F${i} = ${v}`);
      return [grid(wrapRows(vals, w), { states: s, cellSize: 'wide' })];
    };
    t.step({ views: view({ [wrapKey(0, w)]: 'done', [wrapKey(1, w)]: 'done' }), note: 'F₀ = 0 and F₁ = 1.', line: 'loop', vars: { prev: 0, cur: 1 } });
    for (let i = 2; i <= n; i++) {
      f.push(f[i - 1] + f[i - 2]);
      t.step({ views: view({ [wrapKey(i - 2, w)]: 'compare', [wrapKey(i - 1, w)]: 'compare', [wrapKey(i, w)]: 'swap' }), note: `F${i} = F${i - 1} + F${i - 2} = ${f[i - 1]} + ${f[i - 2]} = ${f[i]}.`, line: 'step', vars: { i, prev: f[i - 1], cur: f[i] } });
    }
    t.step({ views: view({ [wrapKey(n, w)]: 'found' }), note: `F${n} = ${f[n]}, after ${Math.max(0, n - 1)} additions.`, line: 'done', vars: { result: f[n] } });
    return t.finish();
  },
};

export const fibonacciNaive = {
  id: 'fibonacci-recursive',
  name: 'Fibonacci (naive recursion)',
  category: 'Math',
  cls: 'exp',
  summary: 'The direct recursive definition, which recomputes the same subproblems over and over.',
  complexity: { best: '\\Theta(\\varphi^n)', average: '\\Theta(\\varphi^n)', worst: '\\Theta(\\varphi^n)', space: 'O(n)' },
  description: [
    'Calling `fib(n - 1) + fib(n - 2)` directly builds a binary call tree. Its size grows like $F_n$ itself, about $1.618^n$, because the same subproblems appear in many branches: the tree for $n = 6$ computes `fib(2)` five times.',
    'Running the animation shows the repeated subtrees. Memoising the function, for example with `functools.cache`, collapses the tree to $n$ distinct calls and gives linear time. That is the whole idea of top-down dynamic programming.',
  ],
  formulas: [
    { label: 'Number of calls', tex: 'C(n) = C(n-1) + C(n-2) + 1,\\quad C(0) = C(1) = 1 \\;\\Rightarrow\\; C(n) = 2F_{n+1} - 1' },
    { label: 'Growth rate', tex: 'C(n) = \\Theta(\\varphi^n),\\qquad \\varphi \\approx 1.618 < 2' },
  ],
  python: `
def fib(n):
    if n < 2:                          #@base
        return n
    return fib(n - 1) + fib(n - 2)     #@recurse
`,
  input: {
    fields: [{ key: 'n', label: 'n (up to 6)', type: 'number', min: 1, max: 6 }],
    initial: { n: 5 },
    generate: () => ({ n: rand(3, 6) }),
  },
  run({ n }) {
    const t = createTrace();
    let id = 0;
    const build = (k) => {
      const node = { id: id++, label: `f(${k})`, k, children: [] };
      if (k >= 2) node.children = [build(k - 1), build(k - 2)];
      return node;
    };
    const root = build(n);
    const tree = forestLayout([root]);
    tree.r = 4.2;
    const states = {};
    const badges = {};
    let calls = 0;
    const snap = (note, line) => t.step({ views: [graph(tree, { nodeStates: states, badges })], note, line, vars: { calls } });
    const walk = (node) => {
      calls++;
      states[node.id] = 'active';
      snap(`Call fib(${node.k}).`, node.k < 2 ? 'base' : 'recurse');
      if (node.k < 2) {
        states[node.id] = 'done';
        badges[node.id] = String(node.k);
        snap(`Base case: fib(${node.k}) = ${node.k}.`, 'base');
        return node.k;
      }
      states[node.id] = 'pivot';
      const v = walk(node.children[0]) + walk(node.children[1]);
      states[node.id] = 'done';
      badges[node.id] = String(v);
      snap(`fib(${node.k}) = ${v}.`, 'recurse');
      return v;
    };
    const v = walk(root);
    snap(`fib(${n}) = ${v} took ${calls} calls.`, 'recurse');
    return t.finish();
  },
};

const fmtC = (z) => {
  const r = (x) => {
    const v = Math.round(x * 100) / 100;
    return Object.is(v, -0) ? 0 : v;
  };
  const re = r(z.re);
  const im = r(z.im);
  if (im === 0) return String(re);
  if (re === 0) return `${im}i`;
  return `${re}${im < 0 ? '−' : '+'}${Math.abs(im)}i`;
};

export const fft = {
  id: 'fft',
  name: 'Fast Fourier transform',
  category: 'Math',
  cls: 'nlogn',
  summary: 'Computes the discrete Fourier transform by splitting into even and odd indices (Cooley–Tukey).',
  complexity: { best: '\\Theta(n \\log n)', average: '\\Theta(n \\log n)', worst: '\\Theta(n \\log n)', space: 'O(n)' },
  description: [
    'The discrete Fourier transform evaluates a polynomial with coefficients $a_0, \\dots, a_{n-1}$ at the $n$ complex roots of unity. Done directly that is $n^2$ multiplications. Cooley–Tukey splits the coefficients into even and odd indices, transforms both halves recursively, and combines them with $n/2$ butterflies.',
    'Each butterfly uses the twiddle factor $\\omega_n^k$ to produce two outputs, $X_k$ and $X_{k+n/2}$. There are $\\log_2 n$ levels of $n$ work, so the total is $n \\log n$. The FFT underlies signal processing, image compression and fast multiplication of large integers and polynomials. Input here is zero-padded to a power of two.',
  ],
  formulas: [
    { label: 'Discrete Fourier transform', tex: 'X_k = \\sum_{j=0}^{n-1} a_j\\, \\omega_n^{jk},\\qquad \\omega_n = e^{-2\\pi i / n}' },
    { label: 'Butterfly (even part $E$, odd part $O$)', tex: 'X_k = E_k + \\omega_n^k O_k,\\qquad X_{k + n/2} = E_k - \\omega_n^k O_k' },
    { label: 'Recurrence', tex: 'T(n) = 2\\,T\\!\\left(\\tfrac{n}{2}\\right) + \\Theta(n) = \\Theta(n \\log n)' },
  ],
  python: `
import cmath

def fft(a):
    n = len(a)
    if n == 1:                                       #@base
        return a
    even = fft(a[0::2])                              #@split
    odd = fft(a[1::2])
    out = [0] * n
    for k in range(n // 2):
        w = cmath.exp(-2j * cmath.pi * k / n) * odd[k]   #@twiddle
        out[k] = even[k] + w                         #@butterfly
        out[k + n // 2] = even[k] - w
    return out                                       #@done
`,
  input: {
    fields: [arrayField({ min: -9, max: 9, maxLen: 8, label: 'Coefficients (padded to 2, 4 or 8)' })],
    initial: { a: [1, 2, 3, 4, 0, 0, 0, 0] },
    generate: () => ({ a: randInts(8, -4, 6) }),
  },
  run({ a }) {
    const t = createTrace();
    let n = 1;
    while (n < a.length) n *= 2;
    const input = [...a, ...Array(n - a.length).fill(0)].map((x) => ({ re: x, im: 0 }));
    const add = (x, y) => ({ re: x.re + y.re, im: x.im + y.im });
    const sub = (x, y) => ({ re: x.re - y.re, im: x.im - y.im });
    const mul = (x, y) => ({ re: x.re * y.re - x.im * y.im, im: x.re * y.im + x.im * y.re });
    const rec = (arr, path) => {
      const m = arr.length;
      if (m === 1) return arr;
      t.step({ views: [grid([arr.map(fmtC)], { title: `fft(${path})`, cellSize: 'wide' })], note: `Split ${m} values into even and odd positions.`, line: 'split', vars: { n: m } });
      const even = rec(arr.filter((_, i) => i % 2 === 0), `${path}[0::2]`);
      const odd = rec(arr.filter((_, i) => i % 2 === 1), `${path}[1::2]`);
      const out = Array(m).fill(null);
      for (let k = 0; k < m / 2; k++) {
        const ang = (-2 * Math.PI * k) / m;
        const w = mul({ re: Math.cos(ang), im: Math.sin(ang) }, odd[k]);
        out[k] = add(even[k], w);
        out[k + m / 2] = sub(even[k], w);
        t.step({
          views: [
            grid([even.map(fmtC), odd.map(fmtC)], { title: `Halves of fft(${path})`, rowLabels: ['E', 'O'], states: { [cell(0, k)]: 'compare', [cell(1, k)]: 'compare' }, cellSize: 'wide' }),
            grid([out.map((z) => (z ? fmtC(z) : null))], { title: `Output of fft(${path})`, states: { [cell(0, k)]: 'swap', [cell(0, k + m / 2)]: 'swap' }, colLabels: range(m).map((i) => `X${i}`), cellSize: 'wide' }),
          ],
          note: `Butterfly k = ${k}: twiddle ω${m}^${k}, then X${k} = E${k} + ωO${k} and X${k + m / 2} = E${k} − ωO${k}.`,
          line: ['twiddle', 'butterfly'],
          vars: { n: m, k, 'ω·O[k]': fmtC(w) },
        });
      }
      return out;
    };
    const res = rec(input, 'a');
    t.step({ views: [grid([res.map(fmtC)], { title: 'Spectrum X', colLabels: range(n).map((i) => `X${i}`), states: Object.fromEntries(range(n).map((i) => [cell(0, i), 'done'])), cellSize: 'wide' })], note: 'The full transform.', line: 'done' });
    return t.finish();
  },
};

const randMatrix = (n) => range(n).map(() => randInts(n, 0, 5));

export const matrixMultiply = {
  id: 'matrix-multiplication',
  name: 'Matrix multiplication',
  category: 'Math',
  cls: 'cubic',
  summary: 'Multiplies two n × n matrices with the schoolbook triple loop.',
  complexity: { best: '\\Theta(n^3)', average: '\\Theta(n^3)', worst: '\\Theta(n^3)', space: 'O(n^2)' },
  description: [
    'Entry $C_{ij}$ is the dot product of row $i$ of $A$ and column $j$ of $B$. There are $n^2$ entries and each dot product takes $n$ multiply-adds, which gives $n^3$ in total.',
    'Strassen showed that seven recursive half-size products are enough instead of eight, which gives $O(n^{2.807})$. Later work has pushed the exponent $\\omega$ below 2.372. In practice the triple loop, reordered and blocked for the cache, still wins for small and medium matrices.',
  ],
  formulas: [
    { label: 'Definition', tex: 'C_{ij} = \\sum_{k=1}^{n} A_{ik} B_{kj}' },
    { label: 'Multiply-adds', tex: 'n \\cdot n \\cdot n = n^3' },
    { label: 'Strassen', tex: 'T(n) = 7\\,T\\!\\left(\\tfrac{n}{2}\\right) + \\Theta(n^2) = \\Theta\\big(n^{\\log_2 7}\\big) \\approx \\Theta(n^{2.807})' },
  ],
  python: `
def mat_mul(A, B):
    n, m, p = len(A), len(B), len(B[0])
    C = [[0] * p for _ in range(n)]
    for i in range(n):                         #@i
        for j in range(p):
            for k in range(m):
                C[i][j] += A[i][k] * B[k][j]   #@mac
    return C                                   #@done
`,
  input: {
    fields: [{ key: 'n', label: 'Size n (2–4)', type: 'number', min: 2, max: 4 }],
    initial: { n: 3 },
    generate: () => {
      const n = rand(2, 4);
      return { n, A: randMatrix(n), B: randMatrix(n) };
    },
  },
  run({ n, A, B }) {
    if (!A || A.length !== n) A = randMatrix(n);
    if (!B || B.length !== n) B = randMatrix(n);
    const t = createTrace();
    const C = range(n).map(() => Array(n).fill(null));
    let ops = 0;
    const labels = range(n).map(String);
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        C[i][j] = 0;
        for (let k = 0; k < n; k++) {
          C[i][j] += A[i][k] * B[k][j];
          ops++;
          const aS = { ...Object.fromEntries(range(n).map((c) => [cell(i, c), 'range'])), [cell(i, k)]: 'compare' };
          const bS = { ...Object.fromEntries(range(n).map((r) => [cell(r, j), 'range'])), [cell(k, j)]: 'compare' };
          t.step({
            views: [
              grid(A, { title: 'A', states: aS, rowLabels: labels, colLabels: labels }),
              grid(B, { title: 'B', states: bS, rowLabels: labels, colLabels: labels }),
              grid(C, { title: 'C = A·B', states: { [cell(i, j)]: 'swap' }, rowLabels: labels, colLabels: labels }),
            ],
            layout: 'row',
            note: `C[${i}][${j}] += A[${i}][${k}] · B[${k}][${j}] = ${A[i][k]} · ${B[k][j]}.`,
            line: 'mac',
            vars: { i, j, k, 'multiply-adds': ops },
          });
        }
      }
    }
    t.step({ views: [grid(A, { title: 'A' }), grid(B, { title: 'B' }), grid(C, { title: 'C = A·B', states: Object.fromEntries(range(n * n).map((x) => [cell(Math.floor(x / n), x % n), 'done'])) })], layout: 'row', note: `${ops} multiply-adds = ${n}³.`, line: 'done', vars: { 'multiply-adds': ops } });
    return t.finish();
  },
};
