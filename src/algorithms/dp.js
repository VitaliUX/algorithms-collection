import { createTrace, grid, bars, range } from '../lib/trace.js';
import { arrayField, randInts, rand, pick, fmt } from './util.js';

const cell = (r, c) => `${r},${c}`;

const STRING_PAIRS = [
  ['ABCBDAB', 'BDCABA'],
  ['KITTEN', 'SITTING'],
  ['SUNDAY', 'SATURDAY'],
  ['AGGTAB', 'GXTXAYB'],
  ['HORSE', 'ROS'],
];

export const lcs = {
  id: 'longest-common-subsequence',
  name: 'Longest common subsequence',
  category: 'Dynamic programming',
  cls: 'quad',
  summary: 'Fills an (n+1) × (m+1) table where each cell is the LCS length of two prefixes.',
  complexity: { best: '\\Theta(nm)', average: '\\Theta(nm)', worst: '\\Theta(nm)', space: 'O(nm)' },
  description: [
    'Let $L_{i,j}$ be the length of the longest common subsequence of the first $i$ characters of $x$ and the first $j$ of $y$. If the last characters match they extend the LCS of both shorter prefixes. Otherwise the better of dropping one character from either string wins.',
    'Each cell depends only on its left, upper and upper-left neighbours, so the table fills row by row. Walking back from the bottom-right corner recovers an actual subsequence. Diff tools and DNA alignment rest on this recurrence.',
  ],
  formulas: [
    { label: 'Recurrence', tex: 'L_{i,j} = \\begin{cases} 0 & i = 0 \\lor j = 0 \\\\ L_{i-1,j-1} + 1 & x_i = y_j \\\\ \\max(L_{i-1,j},\\ L_{i,j-1}) & \\text{otherwise} \\end{cases}' },
    { label: 'Work', tex: 'T(n, m) = \\Theta(nm) \\text{ cells} \\times O(1)' },
  ],
  python: `
def lcs(x, y):
    n, m = len(x), len(y)
    L = [[0] * (m + 1) for _ in range(n + 1)]
    for i in range(1, n + 1):
        for j in range(1, m + 1):
            if x[i - 1] == y[j - 1]:
                L[i][j] = L[i - 1][j - 1] + 1                   #@match
            else:
                L[i][j] = max(L[i - 1][j], L[i][j - 1])         #@max
    out, i, j = [], n, m
    while i and j:                                              #@trace
        if x[i - 1] == y[j - 1]:
            out.append(x[i - 1])
            i, j = i - 1, j - 1
        elif L[i - 1][j] >= L[i][j - 1]:
            i -= 1
        else:
            j -= 1
    return ''.join(reversed(out))                               #@done
`,
  input: {
    fields: [
      { key: 'x', label: 'First string', type: 'string', maxLen: 10 },
      { key: 'y', label: 'Second string', type: 'string', maxLen: 10 },
    ],
    initial: { x: 'ABCBDAB', y: 'BDCABA' },
    generate: () => {
      const [x, y] = pick(STRING_PAIRS);
      return { x, y };
    },
  },
  run({ x, y }) {
    const t = createTrace();
    const n = x.length;
    const m = y.length;
    const L = range(n + 1).map(() => Array(m + 1).fill(null));
    for (let i = 0; i <= n; i++) L[i][0] = 0;
    for (let j = 0; j <= m; j++) L[0][j] = 0;
    const opts = (states) => ({ rowLabels: ['∅', ...x.split('')], colLabels: ['∅', ...y.split('')], states });
    t.step({ views: [grid(L, opts({}))], note: 'Row 0 and column 0 are 0: an empty prefix has no common subsequence.', line: 'max', vars: {} });
    for (let i = 1; i <= n; i++) {
      for (let j = 1; j <= m; j++) {
        if (x[i - 1] === y[j - 1]) {
          L[i][j] = L[i - 1][j - 1] + 1;
          t.step({ views: [grid(L, opts({ [cell(i - 1, j - 1)]: 'compare', [cell(i, j)]: 'found' }))], note: `'${x[i - 1]}' = '${y[j - 1]}': diagonal + 1 = ${L[i][j]}.`, line: 'match', vars: { i, j } });
        } else {
          L[i][j] = Math.max(L[i - 1][j], L[i][j - 1]);
          t.step({ views: [grid(L, opts({ [cell(i - 1, j)]: 'compare', [cell(i, j - 1)]: 'compare', [cell(i, j)]: 'swap' }))], note: `'${x[i - 1]}' ≠ '${y[j - 1]}': take the larger of up and left, ${L[i][j]}.`, line: 'max', vars: { i, j } });
        }
      }
    }
    const path = {};
    const out = [];
    let i = n;
    let j = m;
    while (i && j) {
      path[cell(i, j)] = 'path';
      if (x[i - 1] === y[j - 1]) {
        out.push(x[i - 1]);
        path[cell(i, j)] = 'found';
        i--;
        j--;
      } else if (L[i - 1][j] >= L[i][j - 1]) i--;
      else j--;
      t.step({ views: [grid(L, opts({ ...path }))], note: `Trace back: "${[...out].reverse().join('')}" so far.`, line: 'trace', vars: { i, j } });
    }
    const res = out.reverse().join('');
    t.step({ views: [grid(L, opts(path))], note: `An LCS is "${res}", length ${res.length}.`, line: 'done', vars: { lcs: res } });
    return t.finish();
  },
};

export const editDistance = {
  id: 'edit-distance',
  name: 'Edit distance (Levenshtein)',
  category: 'Dynamic programming',
  cls: 'quad',
  summary: 'Fewest insertions, deletions and substitutions to turn one string into another.',
  complexity: { best: '\\Theta(nm)', average: '\\Theta(nm)', worst: '\\Theta(nm)', space: 'O(nm)' },
  description: [
    '$D_{i,j}$ is the cost of turning the first $i$ characters of $x$ into the first $j$ of $y$. The last step of an optimal edit is a deletion (from $D_{i-1,j}$), an insertion (from $D_{i,j-1}$), or a substitution or free match (from $D_{i-1,j-1}$).',
    'The first row and column count pure insertions and deletions. Keeping only two rows reduces space to $O(\\min(n, m))$. Spell checkers, fuzzy search and bioinformatics all use variants of this table.',
  ],
  formulas: [
    { label: 'Recurrence', tex: 'D_{i,j} = \\min\\begin{cases} D_{i-1,j} + 1 & \\text{delete } x_i \\\\ D_{i,j-1} + 1 & \\text{insert } y_j \\\\ D_{i-1,j-1} + [x_i \\ne y_j] & \\text{substitute or match} \\end{cases}' },
    { label: 'Boundary', tex: 'D_{i,0} = i,\\qquad D_{0,j} = j' },
  ],
  python: `
def edit_distance(x, y):
    n, m = len(x), len(y)
    D = [[0] * (m + 1) for _ in range(n + 1)]
    for i in range(n + 1):
        D[i][0] = i                                    #@base
    for j in range(m + 1):
        D[0][j] = j
    for i in range(1, n + 1):
        for j in range(1, m + 1):
            cost = 0 if x[i - 1] == y[j - 1] else 1
            D[i][j] = min(D[i - 1][j] + 1,             #@cell
                          D[i][j - 1] + 1,
                          D[i - 1][j - 1] + cost)
    return D[n][m]                                     #@done
`,
  input: {
    fields: [
      { key: 'x', label: 'From', type: 'string', maxLen: 10 },
      { key: 'y', label: 'To', type: 'string', maxLen: 10 },
    ],
    initial: { x: 'KITTEN', y: 'SITTING' },
    generate: () => {
      const [x, y] = pick(STRING_PAIRS);
      return { x, y };
    },
  },
  run({ x, y }) {
    const t = createTrace();
    const n = x.length;
    const m = y.length;
    const D = range(n + 1).map(() => Array(m + 1).fill(null));
    for (let i = 0; i <= n; i++) D[i][0] = i;
    for (let j = 0; j <= m; j++) D[0][j] = j;
    const opts = (states) => ({ rowLabels: ['∅', ...x.split('')], colLabels: ['∅', ...y.split('')], states });
    t.step({ views: [grid(D, opts({}))], note: 'Turning a prefix into the empty string, or back, costs its length.', line: 'base', vars: {} });
    for (let i = 1; i <= n; i++) {
      for (let j = 1; j <= m; j++) {
        const cost = x[i - 1] === y[j - 1] ? 0 : 1;
        const del = D[i - 1][j] + 1;
        const ins = D[i][j - 1] + 1;
        const sub = D[i - 1][j - 1] + cost;
        D[i][j] = Math.min(del, ins, sub);
        const from = D[i][j] === sub ? cell(i - 1, j - 1) : D[i][j] === del ? cell(i - 1, j) : cell(i, j - 1);
        const how = D[i][j] === sub ? (cost ? 'substitute' : 'match for free') : D[i][j] === del ? `delete '${x[i - 1]}'` : `insert '${y[j - 1]}'`;
        t.step({ views: [grid(D, opts({ [cell(i - 1, j)]: 'range', [cell(i, j - 1)]: 'range', [cell(i - 1, j - 1)]: 'range', [from]: 'compare', [cell(i, j)]: 'swap' }))], note: `D[${i}][${j}] = ${D[i][j]}: ${how}.`, line: 'cell', vars: { i, j, delete: del, insert: ins, substitute: sub } });
      }
    }
    t.step({ views: [grid(D, opts({ [cell(n, m)]: 'found' }))], note: `Edit distance from "${x}" to "${y}" is ${D[n][m]}.`, line: 'done', vars: { distance: D[n][m] } });
    return t.finish();
  },
};

export const lis = {
  id: 'longest-increasing-subsequence',
  name: 'Longest increasing subsequence',
  category: 'Dynamic programming',
  cls: 'nlogn',
  summary: 'Keeps the smallest possible tail for every subsequence length and places each element by binary search.',
  complexity: { best: 'O(n \\log n)', average: '\\Theta(n \\log n)', worst: '\\Theta(n \\log n)', space: 'O(n)' },
  description: [
    '`tails[k]` is the smallest value that can end an increasing subsequence of length $k + 1$ among the elements seen so far. The array is always strictly increasing, so the place for a new element $x$ is found by binary search. Either $x$ extends the longest subsequence or it lowers an existing tail.',
    'This patience-sorting method replaces the classic $O(n^2)$ dynamic program, which checks every earlier element. The length of `tails` at the end is the answer. Recovering the subsequence itself needs predecessor links.',
  ],
  formulas: [
    { label: 'Quadratic DP', tex: '\\ell_i = 1 + \\max\\{\\ell_j : j < i,\\ a_j < a_i\\} \\quad (\\max \\emptyset = 0)' },
    { label: 'Patience step', tex: 'k = \\min\\{k : \\text{tails}_k \\ge x\\},\\qquad \\text{tails}_k \\leftarrow x' },
    { label: 'Erdős–Szekeres', tex: 'n > rs \\;\\Rightarrow\\; \\exists\\ \\text{increasing run} > r \\ \\text{or decreasing run} > s' },
  ],
  python: `
from bisect import bisect_left

def lis_length(a):
    tails = []
    for x in a:
        i = bisect_left(tails, x)        #@search
        if i == len(tails):
            tails.append(x)              #@append
        else:
            tails[i] = x                 #@replace
    return len(tails)                    #@done
`,
  input: {
    fields: [arrayField({ maxLen: 18 })],
    initial: { a: [10, 9, 2, 5, 3, 7, 101, 18, 4, 19, 20, 6] },
    generate: () => ({ a: randInts(12, 1, 60) }),
  },
  run({ a }) {
    const t = createTrace();
    const tails = [];
    let comparisons = 0;
    const view = (i, tS) => [bars(a, { ...Object.fromEntries(range(i).map((k) => [k, 'dim'])), [i]: 'active' }, { i }), grid([tails.length ? tails : [null]], { title: 'tails', colLabels: tails.map((_, k) => `len ${k + 1}`), states: tS })];
    a.forEach((x, i) => {
      let lo = 0;
      let hi = tails.length;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        comparisons++;
        if (tails[mid] < x) lo = mid + 1;
        else hi = mid;
      }
      t.step({ views: view(i, lo < tails.length ? { [cell(0, lo)]: 'compare' } : {}), note: `Binary search for ${x} in tails gives position ${lo}.`, line: 'search', vars: { x, position: lo } });
      if (lo === tails.length) {
        tails.push(x);
        t.step({ views: view(i, { [cell(0, lo)]: 'found' }), note: `${x} extends the longest subsequence to length ${tails.length}.`, line: 'append', vars: { x, length: tails.length } });
      } else {
        const old = tails[lo];
        tails[lo] = x;
        t.step({ views: view(i, { [cell(0, lo)]: 'swap' }), note: `${x} is a smaller tail than ${old} for length ${lo + 1}.`, line: 'replace', vars: { x, length: tails.length } });
      }
    });
    t.step({ views: [bars(a), grid([tails], { title: 'tails', states: Object.fromEntries(tails.map((_, k) => [cell(0, k), 'done'])) })], note: `The longest increasing subsequence has length ${tails.length}, found with ${comparisons} comparisons.`, line: 'done', vars: { length: tails.length, comparisons } });
    return t.finish();
  },
};

export const knapsack = {
  id: 'knapsack-01',
  name: '0/1 knapsack',
  category: 'Dynamic programming',
  cls: 'pseudo',
  summary: 'Chooses items of given weight and value to maximise value within a weight limit W.',
  complexity: { best: '\\Theta(nW)', average: '\\Theta(nW)', worst: '\\Theta(nW)', space: 'O(nW)' },
  description: [
    '$V_{i,c}$ is the best value achievable using the first $i$ items with capacity $c$. Item $i$ is either left out, giving $V_{i-1,c}$, or taken if it fits, giving its value plus the best for the remaining capacity $V_{i-1,c-w_i}$.',
    'The table has $(n + 1)(W + 1)$ cells. That is polynomial in the number $W$ but exponential in its bit length, which is why the problem stays NP-hard while this algorithm is "pseudo-polynomial". Iterating capacity downwards lets a single row do all the work.',
  ],
  formulas: [
    { label: 'Objective', tex: '\\max \\sum_i v_i x_i \\quad \\text{subject to} \\quad \\sum_i w_i x_i \\le W,\\; x_i \\in \\{0, 1\\}' },
    { label: 'Recurrence', tex: 'V_{i,c} = \\begin{cases} V_{i-1,c} & w_i > c \\\\ \\max(V_{i-1,c},\\ V_{i-1,c-w_i} + v_i) & w_i \\le c \\end{cases}' },
    { label: 'Size of the table in terms of input bits', tex: '(n+1)(W+1) = O\\big(n \\cdot 2^{\\log_2 W}\\big)' },
  ],
  python: `
def knapsack(weights, values, W):
    n = len(weights)
    dp = [[0] * (W + 1) for _ in range(n + 1)]
    for i in range(1, n + 1):
        w, v = weights[i - 1], values[i - 1]
        for c in range(W + 1):
            dp[i][c] = dp[i - 1][c]                       #@skip
            if w <= c and dp[i - 1][c - w] + v > dp[i][c]:
                dp[i][c] = dp[i - 1][c - w] + v           #@take
    return dp[n][W]                                       #@done
`,
  input: {
    fields: [
      arrayField({ key: 'w', label: 'Weights', min: 1, max: 10, maxLen: 6 }),
      arrayField({ key: 'v', label: 'Values', min: 1, max: 30, maxLen: 6 }),
      { key: 'W', label: 'Capacity W', type: 'number', min: 1, max: 15 },
    ],
    initial: { w: [1, 3, 4, 5], v: [1, 4, 5, 7], W: 7 },
    generate: () => ({ w: randInts(4, 1, 6), v: randInts(4, 2, 15), W: rand(6, 12) }),
  },
  run({ w, v, W }) {
    const t = createTrace();
    const n = Math.min(w.length, v.length);
    const dp = range(n + 1).map((i) => Array(W + 1).fill(i === 0 ? 0 : null));
    const opts = (states) => ({ rowLabels: ['none', ...range(n).map((i) => `#${i + 1} (w${w[i]}, v${v[i]})`)], colLabels: range(W + 1).map(String), states });
    t.step({ views: [grid(dp, opts({}))], note: 'With no items the best value is 0 for every capacity.', line: 'skip', vars: { W } });
    for (let i = 1; i <= n; i++) {
      const wi = w[i - 1];
      const vi = v[i - 1];
      for (let c = 0; c <= W; c++) {
        dp[i][c] = dp[i - 1][c];
        const can = wi <= c && dp[i - 1][c - wi] + vi > dp[i][c];
        if (can) dp[i][c] = dp[i - 1][c - wi] + vi;
        const st = { [cell(i - 1, c)]: 'compare', [cell(i, c)]: can ? 'found' : 'swap' };
        if (wi <= c) st[cell(i - 1, c - wi)] = 'pivot';
        t.step({ views: [grid(dp, opts(st))], note: wi > c ? `Item ${i} (weight ${wi}) does not fit in capacity ${c}.` : can ? `Take item ${i}: ${dp[i - 1][c - wi]} + ${vi} = ${dp[i][c]} beats ${dp[i - 1][c]}.` : `Skip item ${i}: ${dp[i - 1][c]} ≥ ${dp[i - 1][c - wi]} + ${vi}.`, line: can ? 'take' : 'skip', vars: { i, c, w: wi, v: vi } });
      }
    }
    t.step({ views: [grid(dp, opts({ [cell(n, W)]: 'found' }))], note: `Best value within capacity ${W} is ${dp[n][W]}.`, line: 'done', vars: { best: dp[n][W] } });
    return t.finish();
  },
};

export const coinChange = {
  id: 'coin-change',
  name: 'Coin change (fewest coins)',
  category: 'Dynamic programming',
  cls: 'pseudo',
  summary: 'Finds the fewest coins that sum to an amount, building up from smaller amounts.',
  complexity: { best: '\\Theta(n \\cdot A)', average: '\\Theta(n \\cdot A)', worst: '\\Theta(n \\cdot A)', space: 'O(A)' },
  description: [
    'The fewest coins for amount $x$ is one more than the fewest for $x - c$, minimised over every coin $c \\le x$. Filling the table from 0 up to $A$ guarantees each smaller amount is solved before it is needed.',
    'Greedy "largest coin first" is optimal for some coin systems, such as euro and US coins, but not in general. With coins $\\{1, 3, 4\\}$ and amount 6, greedy takes $4 + 1 + 1$ while the optimum is $3 + 3$. The DP is always right.',
  ],
  formulas: [
    { label: 'Recurrence', tex: 'f(0) = 0,\\qquad f(x) = 1 + \\min_{c \\in C,\\ c \\le x} f(x - c)' },
    { label: 'Unreachable amounts', tex: 'f(x) = \\infty \\text{ if no } c \\le x \\text{ has } f(x - c) < \\infty' },
  ],
  python: `
def min_coins(coins, amount):
    INF = float('inf')
    dp = [0] + [INF] * amount
    for x in range(1, amount + 1):
        for c in coins:                            #@coin
            if c <= x and dp[x - c] + 1 < dp[x]:
                dp[x] = dp[x - c] + 1              #@improve
    return dp[amount] if dp[amount] < INF else -1  #@done
`,
  input: {
    fields: [arrayField({ key: 'coins', label: 'Coins', min: 1, max: 20, maxLen: 5, unique: true, sorted: true }), { key: 'amount', label: 'Amount', type: 'number', min: 1, max: 24 }],
    initial: { coins: [1, 3, 4], amount: 10 },
    generate: () => ({ coins: pick([[1, 3, 4], [1, 5, 10, 25], [2, 5], [1, 7, 10], [3, 7]]), amount: rand(8, 24) }),
  },
  run({ coins, amount }) {
    const t = createTrace();
    const dp = [0, ...Array(amount).fill(Infinity)];
    const via = Array(amount + 1).fill(null);
    const view = (st) => [grid([dp.map(fmt)], { colLabels: range(amount + 1).map(String), rowLabels: ['coins'], states: st })];
    t.step({ views: view({ [cell(0, 0)]: 'done' }), note: 'Amount 0 needs no coins; everything else starts at ∞.', line: 'coin', vars: {} });
    for (let x = 1; x <= amount; x++) {
      for (const c of coins) {
        if (c > x) continue;
        const better = dp[x - c] + 1 < dp[x];
        if (better) {
          dp[x] = dp[x - c] + 1;
          via[x] = c;
        }
        t.step({ views: view({ [cell(0, x - c)]: 'compare', [cell(0, x)]: better ? 'found' : 'swap' }), note: better ? `Coin ${c}: ${fmt(dp[x - c])} + 1 = ${dp[x]} coins for ${x}.` : `Coin ${c}: ${fmt(dp[x - c] + 1)} is no better than ${fmt(dp[x])}.`, line: better ? 'improve' : 'coin', vars: { x, c } });
      }
    }
    const used = [];
    for (let x = amount; x > 0 && via[x]; x -= via[x]) used.push(via[x]);
    t.step({ views: view({ [cell(0, amount)]: 'found' }), note: dp[amount] === Infinity ? `${amount} cannot be made from these coins.` : `${amount} = ${used.join(' + ')}: ${dp[amount]} coins.`, line: 'done', vars: { coins: fmt(dp[amount]) } });
    return t.finish();
  },
};

export const subsetSum = {
  id: 'subset-sum',
  name: 'Subset sum',
  category: 'Dynamic programming',
  cls: 'pseudo',
  summary: 'Decides whether some subset adds up to a target by tracking every reachable sum.',
  complexity: { best: '\\Theta(n \\cdot T)', average: '\\Theta(n \\cdot T)', worst: '\\Theta(n \\cdot T)', space: 'O(T)' },
  description: [
    'Keep a boolean row `reach[t]` saying whether sum $t$ can be made from the numbers processed so far. Adding a number $x$ makes $t$ reachable whenever $t - x$ already was. Sweeping $t$ downwards ensures each number is used at most once.',
    'Like knapsack, the problem is NP-complete in general, and this algorithm is fast only when the target $T$ is small. Each row in the picture is the reachable set after one more number.',
  ],
  formulas: [
    { label: 'Recurrence', tex: 'R_i(t) = R_{i-1}(t) \\;\\lor\\; R_{i-1}(t - x_i),\\qquad R_0(t) = [t = 0]' },
    { label: 'As a bitset', tex: 'R_i = R_{i-1} \\;\\vert\\; (R_{i-1} \\ll x_i)' },
  ],
  python: `
def subset_sum(nums, target):
    reach = [True] + [False] * target
    for x in nums:
        for t in range(target, x - 1, -1):         #@sweep
            if reach[t - x]:
                reach[t] = True                    #@mark
    return reach[target]                           #@done
`,
  input: {
    fields: [arrayField({ key: 'nums', label: 'Numbers', min: 1, max: 20, maxLen: 6 }), { key: 'target', label: 'Target', type: 'number', min: 1, max: 24 }],
    initial: { nums: [3, 34, 4, 12, 5, 2], target: 9 },
    generate: () => ({ nums: randInts(5, 1, 12), target: rand(8, 24) }),
  },
  run({ nums, target }) {
    const t = createTrace();
    const rows = [[true, ...Array(target).fill(false)]];
    const mark = (b) => (b ? '✓' : '·');
    const view = (st) => [grid(rows.map((r) => r.map(mark)), { rowLabels: ['start', ...nums.slice(0, rows.length - 1).map((x) => `+${x}`)], colLabels: range(target + 1).map(String), states: st, cellSize: 'sm' })];
    const doneStates = () => Object.fromEntries(rows.flatMap((r, i) => r.map((b, c) => [cell(i, c), b ? 'done' : undefined])));
    t.step({ views: view(doneStates()), note: 'Only sum 0 is reachable with no numbers.', line: 'sweep', vars: { target } });
    nums.forEach((x) => {
      const prev = rows[rows.length - 1];
      const next = [...prev];
      rows.push(next);
      const i = rows.length - 1;
      for (let s = target; s >= x; s--) {
        if (prev[s - x] && !prev[s]) {
          next[s] = true;
          t.step({ views: view({ ...doneStates(), [cell(i - 1, s - x)]: 'compare', [cell(i, s)]: 'found' }), note: `${s - x} was reachable, so ${s - x} + ${x} = ${s} is now reachable.`, line: 'mark', vars: { x, t: s } });
        }
      }
      t.step({ views: view(doneStates()), note: `Reachable sums after adding ${x}.`, line: 'sweep', vars: { x } });
    });
    const ok = rows[rows.length - 1][target];
    t.step({ views: view({ ...doneStates(), [cell(rows.length - 1, target)]: ok ? 'found' : 'swap' }), note: ok ? `${target} is reachable.` : `No subset adds up to ${target}.`, line: 'done', vars: { reachable: ok } });
    return t.finish();
  },
};

export const matrixChain = {
  id: 'matrix-chain',
  name: 'Matrix chain multiplication',
  category: 'Dynamic programming',
  cls: 'cubic',
  summary: 'Chooses where to put the parentheses in a product of matrices to minimise scalar multiplications.',
  complexity: { best: '\\Theta(n^3)', average: '\\Theta(n^3)', worst: '\\Theta(n^3)', space: 'O(n^2)' },
  description: [
    'Matrix $A_i$ has shape $d_i \\times d_{i+1}$. Multiplying the chain $A_i \\cdots A_j$ splits somewhere at $k$ into $(A_i \\cdots A_k)(A_{k+1} \\cdots A_j)$. The cost is both sub-costs plus $d_i d_{k+1} d_{j+1}$ for the final product.',
    'The table is filled by increasing chain length, so every sub-chain is ready when needed. There are $O(n^2)$ cells, each trying $O(n)$ splits. The order really matters: for shapes $10 \\times 30$, $30 \\times 5$, $5 \\times 60$ one order costs 4 500 multiplications and the other 27 000.',
  ],
  formulas: [
    { label: 'Recurrence', tex: 'M_{i,j} = \\begin{cases} 0 & i = j \\\\ \\min\\limits_{i \\le k < j} \\big(M_{i,k} + M_{k+1,j} + d_i\\, d_{k+1}\\, d_{j+1}\\big) & i < j \\end{cases}' },
    { label: 'Number of possible parenthesisations (Catalan)', tex: 'P(n) = C_{n-1} = \\frac{1}{n}\\binom{2n-2}{n-1} = \\Theta\\!\\left(\\frac{4^n}{n^{3/2}}\\right)' },
  ],
  python: `
def matrix_chain(dims):
    n = len(dims) - 1
    cost = [[0] * n for _ in range(n)]
    for length in range(2, n + 1):
        for i in range(n - length + 1):
            j = i + length - 1
            cost[i][j] = float('inf')
            for k in range(i, j):                   #@split
                c = cost[i][k] + cost[k + 1][j] + dims[i] * dims[k + 1] * dims[j + 1]
                if c < cost[i][j]:
                    cost[i][j] = c                  #@better
    return cost[0][n - 1]                           #@done
`,
  input: {
    fields: [arrayField({ key: 'dims', label: 'Dimensions d₀ … dₙ', min: 1, max: 60, minLen: 3, maxLen: 7 })],
    initial: { dims: [30, 35, 15, 5, 10, 20] },
    generate: () => ({ dims: randInts(rand(4, 6), 2, 40) }),
  },
  run({ dims }) {
    const t = createTrace();
    const n = dims.length - 1;
    const M = range(n).map((i) => range(n).map((j) => (i === j ? 0 : null)));
    const labels = range(n).map((i) => `A${i + 1}`);
    const view = (st) => [grid(M.map((r) => r.map((v) => (v == null ? null : fmt(v)))), { rowLabels: labels, colLabels: labels, states: st, cellSize: 'wide' })];
    t.step({ views: view(Object.fromEntries(range(n).map((i) => [cell(i, i), 'done']))), note: `${n} matrices: ${range(n).map((i) => `${dims[i]}×${dims[i + 1]}`).join(', ')}. A single matrix costs nothing.`, line: 'split', vars: {} });
    for (let len = 2; len <= n; len++) {
      for (let i = 0; i + len - 1 < n; i++) {
        const j = i + len - 1;
        M[i][j] = Infinity;
        for (let k = i; k < j; k++) {
          const c = M[i][k] + M[k + 1][j] + dims[i] * dims[k + 1] * dims[j + 1];
          const better = c < M[i][j];
          if (better) M[i][j] = c;
          t.step({ views: view({ [cell(i, k)]: 'compare', [cell(k + 1, j)]: 'compare', [cell(i, j)]: better ? 'found' : 'swap' }), note: `Split A${i + 1}…A${j + 1} after A${k + 1}: ${M[i][k]} + ${M[k + 1][j]} + ${dims[i]}·${dims[k + 1]}·${dims[j + 1]} = ${c}.`, line: better ? 'better' : 'split', vars: { i, j, k, cost: c, best: fmt(M[i][j]) } });
        }
      }
    }
    t.step({ views: view({ [cell(0, n - 1)]: 'found' }), note: `The cheapest order needs ${M[0][n - 1]} scalar multiplications.`, line: 'done', vars: { best: M[0][n - 1] } });
    return t.finish();
  },
};
