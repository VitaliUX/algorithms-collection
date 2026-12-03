// Smooth n! (Stirling's series), so fitted curves bend instead of stepping.
const factorial = (n) => (n < 1 ? 1 : Math.sqrt(2 * Math.PI * n) * (n / Math.E) ** n * (1 + 1 / (12 * n)));

// Navigation order: slowest-growing first.
export const CLASSES = [
  {
    key: 'const',
    tex: 'O(1)',
    name: 'Constant',
    blurb: 'The work does not depend on the size of the input at all.',
    f: () => 1,
  },
  {
    key: 'loglog',
    tex: 'O(\\log \\log n)',
    name: 'Doubly logarithmic',
    blurb: 'Each step shrinks the problem to roughly its square root. Even for $n = 2^{64}$ that is only 6 steps.',
    f: (n) => (n < 2 ? 0 : Math.max(0, Math.log2(Math.log2(n)))),
  },
  {
    key: 'log',
    tex: 'O(\\log n)',
    name: 'Logarithmic',
    blurb: 'Each step throws away a constant fraction of what is left, so doubling $n$ adds a single step.',
    f: (n) => Math.log2(n),
  },
  {
    key: 'sqrt',
    tex: 'O(\\sqrt{n})',
    name: 'Square root',
    blurb: 'The search stops at a $\\sqrt{n}$ bound, or moves in blocks of $\\sqrt{n}$.',
    f: (n) => Math.sqrt(n),
  },
  {
    key: 'linear',
    tex: 'O(n)',
    name: 'Linear',
    blurb: 'Each element is handled a constant number of times. Graph traversals that are linear in $V + E$ belong here too.',
    f: (n) => n,
  },
  {
    key: 'nlogn',
    tex: 'O(n \\log n)',
    name: 'Linearithmic',
    blurb: 'Divide and conquer, comparison sorting and priority-queue graph search. The fastest a comparison sort can be.',
    f: (n) => n * Math.log2(n),
  },
  {
    key: 'subquad',
    tex: 'O(n^{1.585})',
    name: 'Between linear and quadratic',
    blurb: 'Divide and conquer that saves one recursive call: three half-size subproblems instead of four gives $n^{\\log_2 3}$.',
    f: (n) => n ** Math.log2(3),
  },
  {
    key: 'quad',
    tex: 'O(n^2)',
    name: 'Quadratic',
    blurb: 'Work over pairs: two nested loops, or a two-dimensional table.',
    f: (n) => n * n,
  },
  {
    key: 'subcubic',
    tex: 'O(n^{2.807})',
    name: 'Between quadratic and cubic',
    blurb: 'Seven half-size products instead of eight: $n^{\\log_2 7}$ beats the schoolbook $n^3$.',
    f: (n) => n ** Math.log2(7),
  },
  {
    key: 'cubic',
    tex: 'O(n^3)',
    name: 'Cubic',
    blurb: 'Work over triples: three nested loops.',
    f: (n) => n ** 3,
  },
  {
    key: 'poly',
    tex: 'O(n^{k})',
    name: 'Higher polynomial',
    blurb: 'Still polynomial, so still "efficient" in theory, but with a power above 3, such as $O(VE^2)$ for max-flow.',
    f: null,
  },
  {
    key: 'pseudo',
    tex: 'O(n \\cdot W)',
    name: 'Pseudo-polynomial',
    blurb: 'Polynomial in the numeric value $W$, but exponential in the number of bits it takes to write $W$ down.',
    f: null,
  },
  {
    key: 'exp',
    tex: 'O(2^n)',
    name: 'Exponential',
    blurb: 'Every subset, or every branch of a binary choice, gets explored. One more element doubles the work.',
    f: (n) => 2 ** n,
  },
  {
    key: 'fact',
    tex: 'O(n!)',
    name: 'Factorial',
    blurb: 'Every ordering of the input gets explored. Unusable beyond a dozen or so elements.',
    f: factorial,
  },
  {
    key: 'ackermann',
    tex: 'A(n, n)',
    name: 'Beyond factorial',
    blurb: 'Grows faster than any tower of exponentials. $A(4, 2)$ already has 19 729 decimal digits.',
    f: null,
  },
];

export const CLASS_BY_KEY = Object.fromEntries(CLASSES.map((c, i) => [c.key, { ...c, rank: i }]));
