import { createTrace, grid, range } from '../lib/trace.js';
import { pick } from './util.js';

const cell = (r, c) => `${r},${c}`;

const SAMPLES = [
  { text: 'ABABDABACDABABCABAB', pattern: 'ABABCABAB' },
  { text: 'AABAACAADAABAABA', pattern: 'AABA' },
  { text: 'THIS IS A TEST TEXT', pattern: 'TEST' },
  { text: 'GCATCGCAGAGAGTATACAGTACG', pattern: 'GCAGAGAG' },
];

const textFields = (maxText = 28, maxPat = 10) => [
  { key: 'text', label: 'Text', type: 'string', maxLen: maxText },
  { key: 'pattern', label: 'Pattern', type: 'string', maxLen: maxPat },
];

// Text on row 0, pattern on row 1 shifted to start at column s.
const aligned = (text, pattern, s, states, extraRows = [], extraLabels = []) =>
  grid(
    [
      text.split(''),
      [...Array(Math.max(0, s)).fill(null), ...pattern.split(''), ...Array(Math.max(0, text.length - s - pattern.length)).fill(null)],
      ...extraRows,
    ],
    { colLabels: range(text.length).map(String), rowLabels: ['text', 'pattern', ...extraLabels], states, gaps: true, cellSize: text.length > 14 ? 'sm' : 'md' },
  );

export const naiveMatch = {
  id: 'naive-string-search',
  name: 'Naive string search',
  category: 'Strings',
  cls: 'quad',
  summary: 'Tries every alignment of the pattern against the text and compares character by character.',
  complexity: { best: '\\Theta(n)', average: '\\Theta(n + m)', worst: '\\Theta(nm)', space: 'O(1)' },
  description: [
    'For every shift $s$ from $0$ to $n - m$, compare the pattern with the text starting at $s$ until a mismatch or a full match. Nothing learned at one shift is reused at the next.',
    'On random text most shifts fail on the first character or two, so it runs in close to linear time. Adversarial input such as text `AAAA…A` and pattern `AA…AB` forces about $m$ comparisons at every shift, which gives $\\Theta(nm)$.',
  ],
  formulas: [
    { label: 'Shift $s$ is a match when', tex: 'T[s + j] = P[j] \\quad \\forall\\, 0 \\le j < m' },
    { label: 'Worst-case comparisons', tex: 'C = (n - m + 1)\\, m = \\Theta(nm)' },
  ],
  python: `
def naive_search(text, pat):
    n, m = len(text), len(pat)
    hits = []
    for s in range(n - m + 1):                   #@shift
        j = 0
        while j < m and text[s + j] == pat[j]:   #@compare
            j += 1
        if j == m:
            hits.append(s)                       #@match
    return hits
`,
  input: { fields: textFields(), initial: { text: 'AABAACAADAABAABA', pattern: 'AABA' }, generate: () => pick(SAMPLES) },
  run({ text, pattern }) {
    const t = createTrace();
    const n = text.length;
    const m = pattern.length;
    const hits = [];
    let comps = 0;
    for (let s = 0; s + m <= n; s++) {
      let j = 0;
      for (;;) {
        if (j >= m) break;
        comps++;
        const ok = text[s + j] === pattern[j];
        const st = {};
        for (let q = 0; q < j; q++) {
          st[cell(0, s + q)] = 'found';
          st[cell(1, s + q)] = 'found';
        }
        st[cell(0, s + j)] = ok ? 'compare' : 'swap';
        st[cell(1, s + j)] = ok ? 'compare' : 'swap';
        t.step({ views: [aligned(text, pattern, s, st)], note: ok ? `Shift ${s}: '${text[s + j]}' matches.` : `Shift ${s}: '${text[s + j]}' ≠ '${pattern[j]}', try the next shift.`, line: 'compare', vars: { s, j, comparisons: comps, hits: hits.join(', ') || '—' } });
        if (!ok) break;
        j++;
      }
      if (j === m) {
        hits.push(s);
        const st = Object.fromEntries(range(m).flatMap((q) => [[cell(0, s + q), 'found'], [cell(1, s + q), 'found']]));
        t.step({ views: [aligned(text, pattern, s, st)], note: `Match at shift ${s}.`, line: 'match', vars: { s, comparisons: comps, hits: hits.join(', ') } });
      }
    }
    t.step({ views: [aligned(text, pattern, -1, Object.fromEntries(hits.flatMap((h) => range(m).map((q) => [cell(0, h + q), 'found']))))], note: hits.length ? `Matches at ${hits.join(', ')} using ${comps} comparisons.` : `No match, after ${comps} comparisons.`, line: 'match', vars: { comparisons: comps } });
    return t.finish();
  },
};

export const kmp = {
  id: 'kmp',
  name: 'Knuth–Morris–Pratt',
  category: 'Strings',
  cls: 'linear',
  summary: 'Never re-reads a text character: on a mismatch the pattern jumps using its own prefix structure.',
  complexity: { best: '\\Theta(n + m)', average: '\\Theta(n + m)', worst: '\\Theta(n + m)', space: 'O(m)' },
  description: [
    'KMP first computes the failure table, or longest proper prefix that is also a suffix (`lps`), for every prefix of the pattern. After matching $j$ characters and then hitting a mismatch, the last `lps[j-1]` characters matched are already a prefix of the pattern. The search continues from there instead of restarting.',
    'The text index never moves backwards, so the search makes at most $2n$ comparisons. Building the table costs $O(m)$ by the same argument applied to the pattern against itself.',
  ],
  formulas: [
    { label: 'Failure function', tex: '\\pi[q] = \\max\\{k < q + 1 : P[0..k) = P[q - k + 1..q]\\}' },
    { label: 'Fallback on mismatch after $j$ matched characters', tex: 'j \\leftarrow \\pi[j - 1]' },
    { label: 'Total comparisons', tex: 'C \\le 2n + 2m = O(n + m)' },
  ],
  python: `
def build_lps(pat):
    lps, k = [0] * len(pat), 0
    for i in range(1, len(pat)):
        while k and pat[i] != pat[k]:
            k = lps[k - 1]                  #@lpsfall
        if pat[i] == pat[k]:
            k += 1
        lps[i] = k                          #@lpsset
    return lps

def kmp_search(text, pat):
    lps, j, hits = build_lps(pat), 0, []
    for i, c in enumerate(text):
        while j and c != pat[j]:
            j = lps[j - 1]                  #@fallback
        if c == pat[j]:                     #@compare
            j += 1
        if j == len(pat):
            hits.append(i - j + 1)          #@match
            j = lps[j - 1]
    return hits
`,
  input: { fields: textFields(), initial: { text: 'ABABDABACDABABCABAB', pattern: 'ABABCABAB' }, generate: () => pick(SAMPLES) },
  run({ text, pattern }) {
    const t = createTrace();
    const m = pattern.length;
    const lps = Array(m).fill(0);
    const table = (st) => grid([pattern.split(''), lps.map(String)], { title: 'Failure table', rowLabels: ['pattern', 'lps'], colLabels: range(m).map(String), states: st });
    let k = 0;
    t.step({ views: [table({ [cell(1, 0)]: 'done' })], note: 'lps[0] is always 0.', line: 'lpsset', vars: {} });
    for (let i = 1; i < m; i++) {
      while (k && pattern[i] !== pattern[k]) {
        k = lps[k - 1];
        t.step({ views: [table({ [cell(0, i)]: 'swap', [cell(0, k)]: 'compare' })], note: `'${pattern[i]}' does not extend the border: fall back to k = ${k}.`, line: 'lpsfall', vars: { i, k } });
      }
      if (pattern[i] === pattern[k]) k++;
      lps[i] = k;
      t.step({ views: [table({ [cell(0, i)]: 'active', [cell(1, i)]: 'swap' })], note: `Longest border of "${pattern.slice(0, i + 1)}" has length ${k}.`, line: 'lpsset', vars: { i, k } });
    }
    const hits = [];
    let j = 0;
    let comps = 0;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      while (j && c !== pattern[j]) {
        const prev = j;
        j = lps[j - 1];
        comps++;
        t.step({ views: [aligned(text, pattern, i - j, { [cell(0, i)]: 'swap', ...Object.fromEntries(range(j).map((q) => [cell(1, i - j + q), 'range'])) }), table({ [cell(1, prev - 1)]: 'pivot' })], note: j === 1 ? `Mismatch after ${prev} matched: slide the pattern so 1 character stays matched.` : `Mismatch after ${prev} matched: slide the pattern so ${j} characters stay matched.`, line: 'fallback', vars: { i, j, comparisons: comps } });
      }
      comps++;
      const ok = c === pattern[j];
      if (ok) j++;
      const s = i - j + 1 - (ok ? 0 : 0);
      const st = {};
      for (let q = 0; q < j; q++) {
        st[cell(0, i - j + 1 + q)] = 'found';
        st[cell(1, i - j + 1 + q)] = 'found';
      }
      st[cell(0, i)] = ok ? 'compare' : 'swap';
      t.step({ views: [aligned(text, pattern, ok ? s : i, st), table({})], note: ok ? `text[${i}] = '${c}' matches: ${j} matched.` : `text[${i}] = '${c}' does not match pattern[0].`, line: 'compare', vars: { i, j, comparisons: comps, hits: hits.join(', ') || '—' } });
      if (j === m) {
        hits.push(i - m + 1);
        t.step({ views: [aligned(text, pattern, i - m + 1, Object.fromEntries(range(m).map((q) => [cell(0, i - m + 1 + q), 'found']))), table({ [cell(1, m - 1)]: 'pivot' })], note: `Match at ${i - m + 1}. Continue with j = lps[${m - 1}] = ${lps[m - 1]}.`, line: 'match', vars: { i, comparisons: comps, hits: hits.join(', ') } });
        j = lps[j - 1];
      }
    }
    t.step({ views: [aligned(text, pattern, -1, Object.fromEntries(hits.flatMap((h) => range(m).map((q) => [cell(0, h + q), 'found'])))), table({})], note: hits.length ? `Matches at ${hits.join(', ')} using ${comps} comparisons.` : `No match, after ${comps} comparisons.`, line: 'match', vars: { comparisons: comps } });
    return t.finish();
  },
};

export const rabinKarp = {
  id: 'rabin-karp',
  name: 'Rabin–Karp',
  category: 'Strings',
  cls: 'linear',
  summary: 'Compares rolling hashes of each window and checks characters only when the hashes agree.',
  complexity: { best: '\\Theta(n + m)', average: '\\Theta(n + m)', worst: '\\Theta(nm)', space: 'O(1)' },
  description: [
    'Rabin–Karp treats each length-$m$ window as a number in base $b$, reduced modulo a prime $q$. Sliding the window one step drops the leading character and appends a new one in constant time: a rolling hash.',
    'Only windows whose hash equals the pattern\'s hash are verified character by character. With a good modulus, spurious hits are rare, giving expected $O(n + m)$. Rolling hashes also make it easy to search for many patterns at once and to find duplicate substrings.',
  ],
  formulas: [
    { label: 'Polynomial hash', tex: 'h(s_0 \\dots s_{m-1}) = \\Big(\\sum_{j=0}^{m-1} s_j\\, b^{m-1-j}\\Big) \\bmod q' },
    { label: 'Rolling update', tex: 'h_{i+1} = \\big((h_i - s_i\\, b^{m-1})\\, b + s_{i+m}\\big) \\bmod q' },
    { label: 'Expected spurious hits', tex: '\\mathbb{E}[\\text{false matches}] \\approx \\frac{n - m + 1}{q}' },
  ],
  python: `
def rabin_karp(text, pat, base=256, mod=101):
    n, m = len(text), len(pat)
    if m > n:
        return []
    h = pow(base, m - 1, mod)
    hp = ht = 0
    for i in range(m):                                  #@init
        hp = (hp * base + ord(pat[i])) % mod
        ht = (ht * base + ord(text[i])) % mod
    hits = []
    for s in range(n - m + 1):
        if hp == ht and text[s:s + m] == pat:           #@check
            hits.append(s)                              #@match
        if s < n - m:
            ht = ((ht - ord(text[s]) * h) * base + ord(text[s + m])) % mod   #@roll
    return hits
`,
  input: { fields: textFields(), initial: { text: 'THIS IS A TEST TEXT', pattern: 'TEST' }, generate: () => pick(SAMPLES) },
  run({ text, pattern }) {
    const t = createTrace();
    const n = text.length;
    const m = pattern.length;
    const B = 256;
    const Q = 101;
    const mod = (x) => ((x % Q) + Q) % Q;
    if (m > n) {
      t.step({ views: [aligned(text, pattern, 0, {})], note: 'The pattern is longer than the text.', line: 'init' });
      return t.finish();
    }
    let h = 1;
    for (let i = 0; i < m - 1; i++) h = mod(h * B);
    let hp = 0;
    let ht = 0;
    for (let i = 0; i < m; i++) {
      hp = mod(hp * B + pattern.charCodeAt(i));
      ht = mod(ht * B + text.charCodeAt(i));
    }
    const win = (s, state) => Object.fromEntries(range(m).map((q) => [cell(0, s + q), state]));
    t.step({ views: [aligned(text, pattern, 0, win(0, 'range'))], note: `Hash of the pattern is ${hp}; hash of the first window is ${ht} (mod ${Q}).`, line: 'init', vars: { 'h(pattern)': hp, 'h(window)': ht } });
    const hits = [];
    let spurious = 0;
    for (let s = 0; s + m <= n; s++) {
      const same = hp === ht;
      const real = same && text.slice(s, s + m) === pattern;
      if (real) hits.push(s);
      else if (same) spurious++;
      t.step({
        views: [aligned(text, pattern, s, win(s, real ? 'found' : same ? 'swap' : 'range'))],
        note: real ? `Hashes match and the characters agree: match at ${s}.` : same ? `Hashes match but the characters differ: a spurious hit.` : `Window hash ${ht} ≠ ${hp}: skip without comparing characters.`,
        line: real ? 'match' : 'check',
        vars: { s, 'h(pattern)': hp, 'h(window)': ht, hits: hits.join(', ') || '—', spurious },
      });
      if (s < n - m) {
        ht = mod((ht - text.charCodeAt(s) * h) * B + text.charCodeAt(s + m));
        t.step({ views: [aligned(text, pattern, s + 1, { ...win(s + 1, 'range'), [cell(0, s)]: 'dim', [cell(0, s + m)]: 'active' })], note: `Roll: drop '${text[s]}', add '${text[s + m]}'. New hash ${ht}.`, line: 'roll', vars: { s: s + 1, 'h(pattern)': hp, 'h(window)': ht } });
      }
    }
    t.step({ views: [aligned(text, pattern, -1, Object.fromEntries(hits.flatMap((x) => range(m).map((q) => [cell(0, x + q), 'found']))))], note: hits.length ? `Matches at ${hits.join(', ')}.` : 'No match.', line: 'match', vars: { spurious } });
    return t.finish();
  },
};

export const longestPalindrome = {
  id: 'longest-palindrome',
  name: 'Longest palindromic substring',
  category: 'Strings',
  cls: 'quad',
  summary: 'Expands outwards from each of the 2n − 1 possible centres while the ends match.',
  complexity: { best: '\\Theta(n)', average: '\\Theta(n^2)', worst: '\\Theta(n^2)', space: 'O(1)' },
  description: [
    'Every palindrome is symmetric around its centre, which is either a character (odd length) or the gap between two characters (even length). For each of the $2n - 1$ centres, expand left and right while the characters match, and keep the longest result.',
    'A string of one repeated letter is the worst case, because every expansion runs to the edge. Manacher\'s algorithm reuses the mirror image of previously found palindromes and brings this down to $O(n)$.',
  ],
  formulas: [
    { label: 'Centres', tex: 'c \\in \\{0, 1, \\dots, 2n - 2\\},\\qquad l = \\lfloor c/2 \\rfloor,\\ r = \\lceil c/2 \\rceil' },
    { label: 'Total expansion work in the worst case', tex: '\\sum_{c} \\min(l + 1,\\ n - r) = \\Theta(n^2)' },
  ],
  python: `
def longest_palindrome(s):
    best = (0, 0)
    for c in range(2 * len(s) - 1):                         #@center
        l, r = c // 2, (c + 1) // 2
        while l >= 0 and r < len(s) and s[l] == s[r]:       #@expand
            l -= 1
            r += 1
        if r - l - 1 > best[1] - best[0]:                   #@better
            best = (l + 1, r)
    return s[best[0]:best[1]]                               #@done
`,
  input: {
    fields: [{ key: 's', label: 'Text', type: 'string', maxLen: 24 }],
    initial: { s: 'FORGEEKSSKEEGFOR' },
    generate: () => ({ s: pick(['BANANAS', 'ABACDFGDCABA', 'CIVICRACECAR', 'XABBAYZZYAB', 'FORGEEKSSKEEGFOR']) }),
  },
  run({ s }) {
    const t = createTrace();
    const n = s.length;
    let best = [0, 1];
    const view = (l, r, extra) => {
      const st = {};
      for (let k = best[0]; k < best[1]; k++) st[cell(0, k)] = 'pivot';
      for (let k = l; k <= r; k++) if (k >= 0 && k < n) st[cell(0, k)] = 'range';
      return [grid([s.split('')], { colLabels: range(n).map(String), states: { ...st, ...extra } })];
    };
    for (let c = 0; c < 2 * n - 1; c++) {
      let l = Math.floor(c / 2);
      let r = Math.ceil(c / 2);
      t.step({ views: view(l + 1, r - 1, l === r ? { [cell(0, l)]: 'active' } : {}), note: l === r ? `Centre on '${s[l]}' at ${l}.` : `Centre on the gap between ${l} and ${r}.`, line: 'center', vars: { c, l, r, best: s.slice(...best) } });
      while (l >= 0 && r < n && s[l] === s[r]) {
        t.step({ views: view(l + 1, r - 1, { [cell(0, l)]: 'compare', [cell(0, r)]: 'compare' }), note: `s[${l}] = s[${r}] = '${s[l]}': expand.`, line: 'expand', vars: { c, l, r, best: s.slice(...best) } });
        l--;
        r++;
      }
      if (r - l - 1 > best[1] - best[0]) {
        best = [l + 1, r];
        t.step({ views: view(l + 1, r - 1, {}), note: `New longest palindrome: "${s.slice(l + 1, r)}".`, line: 'better', vars: { best: s.slice(...best) } });
      }
    }
    t.step({ views: [grid([s.split('')], { colLabels: range(n).map(String), states: Object.fromEntries(range(n).map((k) => [cell(0, k), k >= best[0] && k < best[1] ? 'found' : 'dim'])) })], note: `Longest palindrome: "${s.slice(...best)}" (length ${best[1] - best[0]}).`, line: 'done', vars: { best: s.slice(...best) } });
    return t.finish();
  },
};

export const zAlgorithm = {
  id: 'z-algorithm',
  name: 'Z-algorithm',
  category: 'Strings',
  cls: 'linear',
  summary: 'For every position, the length of the longest substring starting there that matches a prefix. Pattern search falls out for free.',
  complexity: { best: '\\Theta(n + m)', average: '\\Theta(n + m)', worst: '\\Theta(n + m)', space: 'O(n + m)' },
  description: [
    '$Z[i]$ is the length of the longest common prefix of the whole string and the suffix starting at $i$. The algorithm keeps the Z-box $[l, r)$: the rightmost window already known to match a prefix. Inside the box, $Z[i]$ can start from its mirror value $Z[i - l]$ instead of zero, and only characters beyond $r$ are ever compared again.',
    'Because $r$ only moves right, the total number of extending comparisons is linear. Searching for a pattern is then simple: build Z over `pattern + "$" + text`, and every position whose value equals the pattern length is a match.',
  ],
  formulas: [
    { label: 'Definition', tex: 'Z[i] = \\max\\{k : S[0..k) = S[i..i+k)\\}' },
    { label: 'Reuse inside the Z-box $[l, r)$', tex: 'i < r \;\\Rightarrow\; Z[i] \\ge \\min\\big(r - i,\\ Z[i - l]\\big)' },
    { label: 'Match test on the joined string S = pattern + "$" + text', tex: 'Z[i] = |P| \\iff T \\text{ matches } P \\text{ at } i - |P| - 1' },
  ],
  python: `
def z_array(s):
    n = len(s)
    z = [0] * n
    l = r = 0
    for i in range(1, n):
        if i < r:
            z[i] = min(r - i, z[i - l])              #@reuse
        while i + z[i] < n and s[z[i]] == s[i + z[i]]:
            z[i] += 1                                #@extend
        if i + z[i] > r:
            l, r = i, i + z[i]                       #@box
    return z

def z_search(text, pat):
    s = pat + '$' + text
    z = z_array(s)
    return [i - len(pat) - 1 for i in range(len(s)) if z[i] == len(pat)]   #@match
`,
  input: { fields: textFields(22, 6), initial: { text: 'ABABCABABAB', pattern: 'ABAB' }, generate: () => pick([{ text: 'AABAACAADAABAABA', pattern: 'AABA' }, { text: 'ABABCABABAB', pattern: 'ABAB' }, { text: 'BANANABANDANA', pattern: 'ANA' }]) },
  run({ text, pattern }) {
    const t = createTrace();
    const s = `${pattern}$${text}`;
    const n = s.length;
    const z = Array(n).fill(null);
    z[0] = '—';
    let l = 0;
    let r = 0;
    const view = (st) => [grid([s.split(''), z.map((v) => (v == null ? null : v))], { rowLabels: ['S', 'Z'], colLabels: range(n).map(String), states: { ...Object.fromEntries(range(Math.max(0, r - l)).map((d) => [cell(0, l + d), 'range'])), ...st }, cellSize: n > 16 ? 'sm' : 'md' })];
    t.step({ views: view({}), note: `Search "${pattern}" by computing Z over pattern + "$" + text.`, line: 'reuse', vars: {} });
    for (let i = 1; i < n; i++) {
      let zi = 0;
      if (i < r) {
        zi = Math.min(r - i, z[i - l]);
        z[i] = zi;
        t.step({ views: view({ [cell(1, i - l)]: 'pivot', [cell(1, i)]: 'swap' }), note: `${i} is inside the Z-box [${l}, ${r}): start from the mirror value Z[${i - l}], capped at ${r - i}, so Z[${i}] ≥ ${zi}.`, line: 'reuse', vars: { i, l, r } });
      }
      while (i + zi < n && s[zi] === s[i + zi]) {
        zi++;
        z[i] = zi;
        t.step({ views: view({ [cell(0, zi - 1)]: 'compare', [cell(0, i + zi - 1)]: 'compare', [cell(1, i)]: 'swap' }), note: `S[${zi - 1}] = S[${i + zi - 1}] = '${s[zi - 1]}': extend to ${zi}.`, line: 'extend', vars: { i, 'z[i]': zi, l, r } });
      }
      z[i] = zi;
      if (i + zi > r) {
        l = i;
        r = i + zi;
        t.step({ views: view({ [cell(1, i)]: 'active' }), note: `New rightmost Z-box [${l}, ${r}).`, line: 'box', vars: { i, l, r } });
      }
    }
    const m = pattern.length;
    const hits = range(n).filter((i) => z[i] === m);
    const st = {};
    hits.forEach((i) => {
      st[cell(1, i)] = 'found';
      for (let k = 0; k < m; k++) st[cell(0, i + k)] = 'found';
    });
    t.step({ views: view(st), note: hits.length ? `Z equals ${m} at ${hits.join(', ')}: matches in the text at ${hits.map((i) => i - m - 1).join(', ')}.` : `No position has Z = ${m}: no match.`, line: 'match', vars: { matches: hits.map((i) => i - m - 1).join(', ') || '—' } });
    return t.finish();
  },
};

export const manacher = {
  id: 'manacher',
  name: 'Manacher\'s palindromes',
  category: 'Strings',
  cls: 'linear',
  summary: 'Finds the longest palindromic substring in linear time by reusing mirror images inside the rightmost palindrome.',
  complexity: { best: '\\Theta(n)', average: '\\Theta(n)', worst: '\\Theta(n)', space: 'O(n)' },
  description: [
    'Insert `#` between characters so every palindrome has odd length and a single centre. Keep the palindrome reaching furthest right, with centre $c$ and right edge $r$. For a position $i$ inside it, the mirror position $2c - i$ already knows its radius, so $i$ can start from that value instead of from zero.',
    'Only expansions past $r$ do new work, and $r$ never moves left, so the total is linear. Compare it with expanding around every centre, which is quadratic on strings like `AAAA…A`.',
  ],
  formulas: [
    { label: 'Mirror rule', tex: 'i < r \;\\Rightarrow\; P[i] \\ge \\min\\big(r - i,\\ P[2c - i]\\big)' },
    { label: 'Radius in the padded string equals the length in the original', tex: '\\text{length} = P[i],\\qquad \\text{start} = \\frac{i - P[i]}{2}' },
  ],
  python: `
def manacher(s):
    t = '#' + '#'.join(s) + '#'
    n = len(t)
    p = [0] * n
    c = r = 0
    for i in range(n):
        if i < r:
            p[i] = min(r - i, p[2 * c - i])                     #@mirror
        while (i - p[i] - 1 >= 0 and i + p[i] + 1 < n
               and t[i - p[i] - 1] == t[i + p[i] + 1]):
            p[i] += 1                                           #@expand
        if i + p[i] > r:
            c, r = i, i + p[i]                                  #@move
    k = max(range(n), key=lambda i: p[i])
    return s[(k - p[k]) // 2:(k + p[k]) // 2]                   #@done
`,
  input: {
    fields: [{ key: 's', label: 'Text', type: 'string', maxLen: 14 }],
    initial: { s: 'ABACABAD' },
    generate: () => ({ s: pick(['ABACABAD', 'BANANAS', 'XABBAYAB', 'RACECARS', 'AAAAAB']) }),
  },
  run({ s }) {
    const t = createTrace();
    const T = `#${s.split('').join('#')}#`;
    const n = T.length;
    const p = Array(n).fill(null);
    let c = 0;
    let r = 0;
    const view = (st) => [grid([T.split(''), p], { rowLabels: ['T', 'P'], colLabels: range(n).map(String), cellSize: n > 18 ? 'sm' : 'md', states: { ...Object.fromEntries(range(Math.max(0, r - (2 * c - r) + 1)).map((d) => [cell(0, 2 * c - r + d), 'range'])), ...st } })];
    for (let i = 0; i < n; i++) {
      let pi = 0;
      if (i < r) {
        pi = Math.min(r - i, p[2 * c - i]);
        p[i] = pi;
        t.step({ views: view({ [cell(1, 2 * c - i)]: 'pivot', [cell(1, i)]: 'swap', [cell(0, c)]: 'active' }), note: `${i} is inside the palindrome around ${c}: its mirror ${2 * c - i} has radius ${p[2 * c - i]}, so start at ${pi}.`, line: 'mirror', vars: { i, c, r } });
      } else p[i] = 0;
      while (i - pi - 1 >= 0 && i + pi + 1 < n && T[i - pi - 1] === T[i + pi + 1]) {
        pi++;
        p[i] = pi;
        t.step({ views: view({ [cell(0, i - pi)]: 'compare', [cell(0, i + pi)]: 'compare', [cell(1, i)]: 'swap' }), note: `'${T[i - pi]}' = '${T[i + pi]}': radius ${pi}.`, line: 'expand', vars: { i, 'p[i]': pi, c, r } });
      }
      if (i + pi > r) {
        c = i;
        r = i + pi;
        t.step({ views: view({ [cell(0, c)]: 'active' }), note: `New rightmost palindrome: centre ${c}, reaching ${r}.`, line: 'move', vars: { i, c, r } });
      }
    }
    let k = 0;
    for (let i = 1; i < n; i++) if (p[i] > p[k]) k = i;
    const res = s.slice((k - p[k]) / 2, (k + p[k]) / 2);
    const st = {};
    for (let d = k - p[k]; d <= k + p[k]; d++) st[cell(0, d)] = 'found';
    st[cell(1, k)] = 'found';
    t.step({ views: view(st), note: `Largest radius is ${p[k]} at ${k}: the longest palindrome is "${res}".`, line: 'done', vars: { longest: res } });
    return t.finish();
  },
};
