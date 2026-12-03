// Number theory behind public-key cryptography: the extended Euclidean
// algorithm (modular inverses), textbook RSA, and the Miller–Rabin test.
import { createTrace, grid, range } from '../lib/trace.js';
import { rand, pick } from './util.js';

const cell = (r, c) => `${r},${c}`;
// Negative coefficients in brackets with a real minus sign: 2·3120 + (−367)·17.
const sg = (x) => (x < 0 ? `(−${-x})` : `${x}`);

/* ---------- Extended Euclid ---------- */

export const extEuclid = {
  id: 'extended-euclid',
  name: 'Extended Euclidean algorithm',
  category: 'Math',
  cls: 'log',
  summary: 'Finds gcd(a, b) together with whole numbers s and t such that s·a + t·b = gcd(a, b), which gives modular inverses.',
  complexity: { best: '\\Theta(1)', average: '\\Theta(\\log \\min(a,b))', worst: '\\Theta(\\log \\min(a,b))', space: 'O(1)' },
  description: [
    'Euclid\'s algorithm replaces $(a, b)$ by $(b, a \\bmod b)$ until the remainder is 0. The extended version carries two more numbers along each row, $s$ and $t$, chosen so that every remainder $r$ in the table equals $s \\cdot a + t \\cdot b$. The first two rows are trivially true, and each new row is the row two above minus $q$ times the row above, which keeps the equation true.',
    'When the remainder reaches 0, the row above holds $\\gcd(a, b) = s a + t b$, Bézout\'s identity. If the gcd is 1, then $t b \\equiv 1 \\pmod a$, so $t$ is the inverse of $b$ modulo $a$. That inverse is exactly what RSA needs to turn the public exponent into the private one, and the default input computes the private key of the RSA example.',
  ],
  formulas: [
    { label: 'Invariant of every row', tex: 'r_i = s_i\\, a + t_i\\, b' },
    { label: 'Next row', tex: 'q_i = \\lfloor r_{i-1} / r_i \\rfloor, \\quad (r, s, t)_{i+1} = (r, s, t)_{i-1} - q_i\\,(r, s, t)_i' },
    { label: 'Bézout\'s identity and the modular inverse', tex: '\\gcd(a, b) = s a + t b, \\qquad \\gcd = 1 \\Rightarrow b^{-1} \\equiv t \\pmod{a}' },
  ],
  python: `
def ext_gcd(a, b):
    r0, r1, s0, s1, t0, t1 = a, b, 1, 0, 0, 1
    while r1:
        q = r0 // r1                                     #@quotient
        r0, r1 = r1, r0 - q * r1                         #@row
        s0, s1 = s1, s0 - q * s1
        t0, t1 = t1, t0 - q * t1
    return r0, s0, t0                                    #@done
`,
  input: {
    fields: [
      { key: 'a', label: 'a', type: 'number', min: 1, max: 1000000 },
      { key: 'b', label: 'b', type: 'number', min: 1, max: 1000000 },
    ],
    initial: { a: 3120, b: 17 },
    generate: () => pick([{ a: 240, b: 46 }, { a: 3120, b: 17 }, { a: rand(100, 9999), b: rand(10, 999) }]),
  },
  run({ a, b }) {
    const t = createTrace();
    const rows = [
      [a, 1, 0, null],
      [b, 0, 1, null],
    ];
    const view = (states) => [grid(rows, { colLabels: ['r', 's', 't', 'q'], rowLabels: rows.map((_, i) => String(i)), states, cellSize: 'wide' })];
    t.step({ views: view({}), note: `Two rows that hold trivially: ${a} = 1·${a} + 0·${b} and ${b} = 0·${a} + 1·${b}.`, line: 'quotient', vars: { a, b } });
    let steps = 0;
    while (rows[rows.length - 1][0] !== 0) {
      const [r0, s0, t0] = rows[rows.length - 2];
      const [r1, s1, t1] = rows[rows.length - 1];
      const q = Math.floor(r0 / r1);
      rows[rows.length - 1][3] = q;
      steps++;
      const k = rows.length - 1;
      t.step({ views: view({ [cell(k - 1, 0)]: 'compare', [cell(k, 0)]: 'compare', [cell(k, 3)]: 'active' }), note: `${r1} goes into ${r0} ${q} times.`, line: 'quotient', vars: { q, steps } });
      rows.push([r0 - q * r1, s0 - q * s1, t0 - q * t1, null]);
      const [r, s, tt] = rows[rows.length - 1];
      t.step({ views: view(Object.fromEntries(range(3).map((c) => [cell(k + 1, c), 'swap']))), note: `New row = row ${k - 1} − ${q} × row ${k}: ${r} = ${sg(s)}·${a} + ${sg(tt)}·${b}.`, line: 'row', vars: { r, s, t: tt, steps } });
    }
    const k = rows.length - 2;
    const [g, s, tt] = rows[k];
    const inv = ((tt % a) + a) % a;
    t.step({
      views: view({ [cell(k, 0)]: 'found', [cell(k, 1)]: 'found', [cell(k, 2)]: 'found' }),
      note: g === 1 ? `The remainder is 0, so gcd = ${g} = ${sg(s)}·${a} + ${sg(tt)}·${b}. Hence ${b}·${sg(tt)} ≡ 1 (mod ${a}): the inverse of ${b} modulo ${a} is ${inv}.` : `The remainder is 0, so gcd = ${g} = ${sg(s)}·${a} + ${sg(tt)}·${b}. The gcd is not 1, so ${b} has no inverse modulo ${a}.`,
      line: 'done',
      vars: { gcd: g, s, t: tt, ...(g === 1 ? { inverse: inv } : {}), steps },
    });
    return t.finish();
  },
};

/* ---------- RSA ---------- */

const isPrimeSmall = (n) => {
  if (n < 2) return false;
  for (let d = 2; d * d <= n; d++) if (n % d === 0) return false;
  return true;
};
const gcdN = (a, b) => (b ? gcdN(b, a % b) : a);
const inverse = (e, m) => {
  let [r0, r1, t0, t1] = [m, e, 0, 1];
  while (r1) {
    const q = Math.floor(r0 / r1);
    [r0, r1] = [r1, r0 - q * r1];
    [t0, t1] = [t1, t0 - q * t1];
  }
  return ((t0 % m) + m) % m;
};

export const rsa = {
  id: 'rsa',
  name: 'RSA encryption',
  category: 'Math',
  cls: 'log',
  summary: 'Builds a public and a private key from two primes, then encrypts and decrypts a number with modular exponentiation.',
  complexity: { best: '\\Theta(\\log n)', average: '\\Theta(\\log n)', worst: '\\Theta(\\log n)', space: 'O(1)' },
  description: [
    'RSA (Rivest, Shamir and Adleman, 1977) picks two primes $p$ and $q$ and publishes $n = pq$ with an exponent $e$ that shares no factor with $\\varphi(n) = (p-1)(q-1)$. The private exponent $d$ is the inverse of $e$ modulo $\\varphi(n)$, found with the extended Euclidean algorithm. Anyone can encrypt $m$ as $c = m^e \\bmod n$; only the owner of $d$ can compute $c^d \\bmod n = m$, which works because of Euler\'s theorem.',
    'Encryption and decryption are exponentiation by squaring, so they cost $\\Theta(\\log n)$ multiplications of numbers modulo $n$. Security rests on the gap between that and factoring $n$, for which no fast classical algorithm is known, though Shor\'s algorithm would break it on a large quantum computer. The numbers here are tiny for teaching. Real keys have 2048 bits or more, and textbook RSA must never be used without random padding such as OAEP.',
  ],
  formulas: [
    { label: 'Keys', tex: 'n = pq, \\quad \\varphi(n) = (p-1)(q-1), \\quad ed \\equiv 1 \\pmod{\\varphi(n)}' },
    { label: 'Encrypt and decrypt', tex: 'c = m^{e} \\bmod n, \\qquad m = c^{d} \\bmod n' },
    { label: 'Why it works (Euler)', tex: 'm^{ed} = m^{1 + k\\varphi(n)} = m \\cdot \\big(m^{\\varphi(n)}\\big)^{k} \\equiv m \\pmod n' },
  ],
  python: `
def rsa(p, q, e, m):
    n, phi = p * q, (p - 1) * (q - 1)                    #@keys
    d = pow(e, -1, phi)                                  #@inverse
    c = pow(m, e, n)                                     #@encrypt
    back = pow(c, d, n)                                  #@decrypt
    return n, d, c, back
`,
  input: {
    fields: [
      { key: 'p', label: 'Prime p', type: 'number', min: 2, max: 997 },
      { key: 'q', label: 'Prime q', type: 'number', min: 2, max: 997 },
      { key: 'e', label: 'Public exponent e', type: 'number', min: 3, max: 65537 },
      { key: 'm', label: 'Message m (a number below n)', type: 'number', min: 0, max: 999999 },
    ],
    initial: { p: 61, q: 53, e: 17, m: 65 },
    generate: () => pick([{ p: 61, q: 53, e: 17, m: 65 }, { p: 101, q: 113, e: 3, m: 4242 }, { p: 89, q: 97, e: 5, m: 1234 }]),
  },
  run({ p, q, e, m }) {
    const t = createTrace();
    const n = p * q;
    const phi = (p - 1) * (q - 1);
    const rows = [];
    const table = (states = {}) => grid(rows.map(([, v]) => [v]), { title: 'Keys and messages', rowLabels: rows.map(([k]) => k), states, cellSize: 'wide' });
    const fail = (note) => {
      t.step({ views: [table()], note, line: 'keys', vars: { p, q, e, m } });
      return t.finish();
    };
    if (!isPrimeSmall(p) || !isPrimeSmall(q)) return fail(`Both p and q must be prime; ${!isPrimeSmall(p) ? p : q} is not.`);
    if (p === q) return fail('Choose two different primes.');
    if (gcdN(e, phi) !== 1) return fail(`e = ${e} shares a factor with φ(n) = ${phi}, so it has no inverse. Try another e.`);
    if (m >= n) return fail(`The message must be smaller than n = ${n}.`);
    let mults = 0;
    rows.push(['primes p, q', `${p}, ${q}`], ['modulus n', n], ['φ(n)', phi]);
    t.step({ views: [table({ [cell(1, 0)]: 'found', [cell(2, 0)]: 'found' })], note: `n = ${p} · ${q} = ${n} is public; φ(n) = ${p - 1} · ${q - 1} = ${phi} stays secret.`, line: 'keys', vars: { n, phi } });
    const d = inverse(e, phi);
    rows.push(['public e', e], ['private d', d]);
    t.step({ views: [table({ [cell(4, 0)]: 'found' })], note: `The extended Euclidean algorithm gives d = ${d}, because ${e} · ${d} = ${e * d} ≡ 1 (mod ${phi}). Public key (n, e) = (${n}, ${e}); private key d = ${d}.`, line: 'inverse', vars: { e, d } });
    // Square-and-multiply, one frame per bit of the exponent.
    const power = (base, exp, line) => {
      let result = 1n;
      let b = BigInt(base) % BigInt(n);
      const N = BigInt(n);
      const bits = exp.toString(2);
      for (let i = bits.length - 1, k = 0; i >= 0; i--, k++) {
        if (bits[i] === '1') {
          result = (result * b) % N;
          mults++;
        }
        const sq = b;
        b = (b * b) % N;
        if (i) mults++;
        t.step({
          views: [table(), grid([bits.split('')], { title: line === 'encrypt' ? `Encrypting: exponent ${exp} in binary` : `Decrypting: exponent ${exp} in binary`, states: { [cell(0, i)]: bits[i] === '1' ? 'found' : 'compare' } })],
          note: bits[i] === '1' ? `Bit ${k} is 1: multiply the result by ${base}^${2 ** k} ≡ ${sq} (mod ${n}). Result so far ${result}.` : `Bit ${k} is 0: skip it and keep squaring.`,
          line,
          vars: { result: Number(result), multiplications: mults },
        });
      }
      return Number(result);
    };
    const c = power(m, e, 'encrypt');
    rows.push(['message m', m], ['ciphertext c', c]);
    t.step({ views: [table({ [cell(6, 0)]: 'swap' })], note: `Ciphertext c = ${m}^${e} mod ${n} = ${c}. Anyone with the public key can do this.`, line: 'encrypt', vars: { c, multiplications: mults } });
    const back = power(c, d, 'decrypt');
    rows.push(['decrypted', back]);
    t.step({ views: [table({ [cell(7, 0)]: back === m ? 'found' : 'bad' })], note: `Decrypting with d gives ${c}^${d} mod ${n} = ${back}, the original message, after ${mults} modular multiplications in all.`, line: 'decrypt', vars: { m: back, multiplications: mults } });
    return t.finish();
  },
};

/* ---------- Miller–Rabin ---------- */

const BASES = [2, 3, 5, 7, 11, 13];
const powMod = (a, d, n) => {
  let r = 1n;
  a %= n;
  while (d > 0n) {
    if (d & 1n) r = (r * a) % n;
    a = (a * a) % n;
    d >>= 1n;
  }
  return r;
};

export const millerRabin = {
  id: 'miller-rabin',
  name: 'Miller–Rabin primality test',
  category: 'Math',
  cls: 'log',
  summary: 'Tests whether n is prime with a few modular exponentiations, catching composites that fool the simpler Fermat test.',
  complexity: { best: '\\Theta(1)', average: '\\Theta(\\log n)', worst: '\\Theta(\\log n)', space: 'O(1)' },
  description: [
    'Fermat\'s little theorem says $a^{n-1} \\equiv 1 \\pmod n$ for a prime $n$, but some composites, the Carmichael numbers, pass that test for every base coprime to them. The smallest is the default input, $561 = 3 \\cdot 11 \\cdot 17$. Miller–Rabin looks closer: write $n - 1 = 2^s d$ with $d$ odd, and square $a^d$ up to $s$ times. For a prime, 1 has no square roots other than $\\pm 1$, so the sequence must either start at 1 or pass through $n - 1$.',
    'A base $a$ whose sequence does neither is a witness that $n$ is composite. At least three quarters of all bases are witnesses for any odd composite, so $k$ random bases leave an error chance below $4^{-k}$, and each round costs $\\Theta(\\log n)$ multiplications. This version uses the fixed bases 2, 3, 5, 7, 11 and 13, which are known to give the right answer for every $n$ below $3.4 \\times 10^{14}$. Cryptographic libraries generate RSA primes this way.',
  ],
  formulas: [
    { label: 'Split off the powers of two', tex: 'n - 1 = 2^{s} d, \\quad d \\text{ odd}' },
    { label: '$n$ passes for base $a$ when', tex: 'a^{d} \\equiv 1 \\quad \\text{or} \\quad a^{2^{r} d} \\equiv -1 \\pmod n \\ \\text{ for some } 0 \\le r < s' },
    { label: 'Error with $k$ random bases', tex: '\\Pr[\\text{composite passes}] \\le 4^{-k}' },
  ],
  python: `
def is_prime(n, bases=(2, 3, 5, 7, 11, 13)):
    if n < 2:
        return False
    if n in bases:
        return True                                      #@small
    if n % 2 == 0:
        return False
    d, s = n - 1, 0
    while d % 2 == 0:
        d, s = d // 2, s + 1                             #@split
    for a in bases:
        x = pow(a, d, n)                                 #@power
        if x in (1, n - 1):
            continue
        for _ in range(s - 1):
            x = x * x % n                                #@square
            if x == n - 1:
                break
        else:
            return False                                 #@witness
    return True                                          #@prime
`,
  input: {
    fields: [{ key: 'n', label: 'n', type: 'number', min: 2, max: 999999999999 }],
    initial: { n: 561 },
    generate: () => ({ n: pick([561, 1105, 1729, 2465, 7919, 104729, 252601, 999983, 1000003, 999999999989, rand(1001, 99999) | 1]) }),
  },
  run({ n }) {
    const t = createTrace();
    const N = BigInt(n);
    let mults = 0;
    const rows = [];
    let cols = 1;
    const view = (states = {}) => grid(rows.length ? rows.map((r) => [...r, ...Array(cols - r.length).fill(null)]) : [[null]], { rowLabels: BASES.slice(0, rows.length).map((a) => `a = ${a}`), colLabels: range(cols).map((k) => (k ? `a^(d·2^${k})` : 'a^d')), states, cellSize: 'wide' });
    if (n < 2 || BASES.includes(n) || n % 2 === 0) {
      const prime = BASES.includes(n);
      t.step({ views: [view()], note: prime ? `${n} is one of the small primes used as bases.` : n < 2 ? `${n} is not prime.` : `${n} is even, so it is not prime.`, line: prime ? 'small' : 'witness', vars: { n, prime } });
      return t.finish();
    }
    let d = N - 1n;
    let s = 0;
    while (d % 2n === 0n) {
      d /= 2n;
      s++;
    }
    cols = s;
    t.step({ views: [view()], note: `n − 1 = ${n - 1} = 2^${s} · ${d}, with d = ${d} odd.`, line: 'split', vars: { n, s, d: Number(d) } });
    for (let i = 0; i < BASES.length; i++) {
      const a = BASES[i];
      let x = powMod(BigInt(a), d, N);
      mults += 2 * d.toString(2).length;
      rows.push([Number(x)]);
      const r = rows.length - 1;
      if (x === 1n || x === N - 1n) {
        t.step({ views: [view({ [cell(r, 0)]: 'found' })], note: x === 1n ? `${a}^${d} mod ${n} = 1. Base ${a} is not a witness.` : `${a}^${d} mod ${n} = ${n - 1}, which is −1. Base ${a} is not a witness.`, line: 'power', vars: { base: a, multiplications: mults } });
        continue;
      }
      t.step({ views: [view({ [cell(r, 0)]: 'compare' })], note: `${a}^${d} mod ${n} = ${x}: neither 1 nor −1, so keep squaring.`, line: 'power', vars: { base: a, multiplications: mults } });
      let passed = false;
      for (let k = 1; k < s; k++) {
        const prev = x;
        x = (x * x) % N;
        mults++;
        rows[r].push(Number(x));
        if (x === N - 1n) {
          passed = true;
          t.step({ views: [view({ [cell(r, k)]: 'found' })], note: `Squaring gives ${n - 1}, which is −1 mod ${n}. Base ${a} is not a witness.`, line: 'square', vars: { base: a, multiplications: mults } });
          break;
        }
        t.step({
          views: [view({ [cell(r, k)]: x === 1n ? 'bad' : 'compare' })],
          note: x === 1n ? `Squaring gives 1, but ${prev} is neither 1 nor −1: it is a square root of 1 that no prime modulus could have.` : `Squaring gives ${x}.`,
          line: 'square',
          vars: { base: a, multiplications: mults },
        });
        if (x === 1n) break;
      }
      if (!passed) {
        t.step({ views: [view(Object.fromEntries(rows[r].map((_, c) => [cell(r, c), 'bad'])))], note: `Base ${a} is a witness: ${n} is composite.`, line: 'witness', vars: { prime: false, multiplications: mults } });
        return t.finish();
      }
    }
    t.step({ views: [view(Object.fromEntries(rows.flatMap((row, r) => row.map((_, c) => [cell(r, c), 'done']))))], note: `No base is a witness, so ${n} is prime.`, line: 'prime', vars: { prime: true, multiplications: mults } });
    return t.finish();
  },
};
