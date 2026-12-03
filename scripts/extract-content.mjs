// Collects every English string the algorithm content shows to readers into
// src/content/catalog.json, grouped by source file and keyed by a hash of the
// text. Dynamic text (template literals) becomes a template with {0}, {1}…
// for its ${…} parts. Translations live in src/content/<lang>/<file>.json
// under the same keys. Run: node scripts/extract-content.mjs
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parseAst } from 'rolldown/parseAst';
import { contentHash } from '../src/lib/content-hash.js';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const ALGO_FILES = ['sorting', 'searching', 'arrays', 'math', 'strings', 'dp', 'graphs', 'graphs2', 'structures', 'structures2', 'geometry', 'backtracking', 'numeric', 'classics', 'approx', 'lp', 'numtheory', 'advanced', 'util'];
const FILES = [
  ...ALGO_FILES.map((f) => [f, `src/algorithms/${f}.js`]),
  ['calcs', 'src/algorithms/calcs.js'],
  ['learn', 'src/algorithms/learn.js'],
  ['uses', 'src/algorithms/uses.js'],
  ['invariants', 'src/algorithms/invariants.js'],
  ['traces', 'src/algorithms/traces.js'],
  ['problems', 'src/algorithms/problems.js'],
  ['quiz2', 'src/algorithms/quiz2.js'],
  ['paths', 'src/algorithms/paths.js'],
  ['techniques', 'src/algorithms/techniques.js'],
  ['lib', 'src/lib/complexity.js'],
  ['lib', 'src/lib/trace.js'],
  ['lib', 'src/lib/compare.js'],
  ['lib', 'src/lib/master.js'],
  ['lib', 'src/lib/input.js'],
];

// Property values that are never reader-facing text.
const SKIP_KEYS = new Set(['course', 'python', 'tex', 'id', 'cls', 'key', 'type', 'line', 'complexity', 'fit', 'markers', 'var', 'states', 'nodeStates', 'edgeStates', 'glyph', 'kase', 'dominates', 'crit', 'result', 'a', 'b', 'value']);
// Properties whose values are text even when they are a single word.
const TEXT_KEYS = new Set(['name', 'label', 'title', 'note', 'summary', 'category', 'why', 'q', 'none', 'blurb', 'xLabel', 'description', 'options', 'formulas', 'rowLabels', 'colLabels']);
// learn.js: only the measurement notes and the quizzes are text.
const LEARN_ONLY = new Set(['SCALES', 'QUIZZES']);
// Calls whose string arguments are code, not text.
const CODE_CALLS = new Set(['split', 'join', 'includes', 'startsWith', 'endsWith', 'indexOf', 'localeCompare', 'm', 'last', 'getElementById', 'querySelector', 'replace', 'padStart', 'repeat', 'add', 'has', 'get', 'set', 'push', 'toString', 'Error']);

const words = (s) => s.replace(/\$[^$]*\$/g, '').replace(/`[^`]*`/g, '');
let inCall = false;
const looksLikeText = (s, textual) => {
  const w = words(s);
  if (!/[A-Za-z]{2,}/.test(w)) return false;
  // Raw TeX (no $…$ around it) and sample input such as 'ABRACADABRA'.
  if (/\\[A-Za-z]/.test(s) && !s.includes('$')) return false;
  if (w.replace(/[^A-Za-z]/g, '').length >= 4 && w === w.toUpperCase()) return false;
  if (/^#\//.test(s)) return false;
  if (/^\s*(def |print\(|import |from |for |while |return )/.test(s) || /\n\s{4}/.test(s)) return false;
  if (textual) return true;
  // A template with a real word in it is a sentence or a label: `Visit ${v}.`
  if (/\{\d+\}/.test(s) && /[A-Za-z]{3,}/.test(w.replace(/\{\d+\}/g, ' '))) return true;
  // A lone word handed to a view helper is usually a title: 'Queue', 'left'.
  if (inCall && /^[A-Za-z][a-z]{2,}$/.test(s) && !NOT_TEXT.has(s)) return true;
  return /[A-Za-z]{2,}[^\n]*\s[^\n]*[A-Za-z]/.test(w) && !/^[\w.-]+$/.test(s.trim());
};
// Words that are states, Python line markers or field types, never text.
const NOT_TEXT = new Set(['none', 'number', 'numbers', 'string', 'select', 'bars', 'grid', 'graph', 'plane', 'hanoi', 'true', 'false', 'null']);

const catalog = {};
const add = (file, text) => ((catalog[file] ||= {})[contentHash(text)] = text);

function templateText(node) {
  let out = '';
  node.quasis.forEach((q, i) => {
    if (/\{\d+\}/.test(q.value.cooked)) console.warn(`Literal {n} clashes with placeholders: ${q.value.cooked}`);
    out += q.value.cooked;
    if (i < node.expressions.length) out += `{${i}}`;
  });
  return out;
}

function walk(node, ctx, file) {
  if (!node || typeof node !== 'object') return;
  if (Array.isArray(node)) return node.forEach((n) => walk(n, ctx, file));
  switch (node.type) {
    case 'ImportDeclaration':
    case 'ExportAllDeclaration':
      return;
    case 'Literal':
      inCall = !!ctx.inCall;
      if (typeof node.value === 'string' && !ctx.skip && looksLikeText(node.value, ctx.textual)) add(file, node.value);
      return;
    case 'TemplateLiteral': {
      if (ctx.skip) return;
      const text = templateText(node);
      if (looksLikeText(text, ctx.textual)) add(file, text);
      // Strings inside ${…} are often words spliced into the sentence.
      walk(node.expressions, { ...ctx, textual: ctx.textual || looksLikeText(text, false), inExpr: true }, file);
      return;
    }
    case 'Property': {
      const k = node.key.type === 'Identifier' ? node.key.name : node.key.value;
      const skip = ctx.skip || SKIP_KEYS.has(k);
      // Multi-word variable names in a frame's vars are shown as labels.
      if (ctx.inVars && typeof k === 'string' && /[A-Za-z]{2,}\s/.test(k)) add(file, k);
      ctx = { ...ctx, inCall: false, inVars: k === 'vars' };
      const textual = TEXT_KEYS.has(k) ? true : ctx.textual && !skip;
      return walk(node.value, { ...ctx, skip, textual }, file);
    }
    case 'BinaryExpression':
      if (['===', '!==', '==', '!=', 'in'].includes(node.operator)) return;
      break;
    case 'MemberExpression':
      return walk(node.object, ctx, file);
    case 'CallExpression': {
      const callee = node.callee.type === 'MemberExpression' ? node.callee.property.name : node.callee.name;
      if (CODE_CALLS.has(callee)) return walk(node.callee, ctx, file);
      walk(node.callee, ctx, file);
      // calcs.js: row(label, tex) and graphVE(V, E, extra).
      if (callee === 'row') return walk(node.arguments[0], { ...ctx, textual: true }, file);
      if (callee === 'q') {
        const [question, options, , why] = node.arguments;
        return walk([question, options, why], { ...ctx, textual: true }, file);
      }
      return walk(node.arguments, { ...ctx, textual: false, inCall: true }, file);
    }
  }
  for (const [k, v] of Object.entries(node)) if (k !== 'type' && v && typeof v === 'object') walk(v, ctx, file);
}

for (const [, path] of FILES) {
  const src = readFileSync(ROOT + path, 'utf8');
  for (const m of src.matchAll(/#@([\w-]+)/g)) NOT_TEXT.add(m[1]);
  for (const m of src.matchAll(/'(k\d|compare|swap|active|pivot|done|found|visited|frontier|path|bad|range|wall|dim|shade)'/g)) NOT_TEXT.add(m[1]);
}
for (const [file, path] of FILES) {
  const src = readFileSync(ROOT + path, 'utf8');
  const ast = parseAst(src);
  if (file === 'learn') {
    // Only walk the SCALES and QUIZZES declarations.
    for (const st of ast.body) {
      const decl = st.declaration || st;
      for (const d of decl.declarations || []) if (LEARN_ONLY.has(d.id.name)) walk(d.init, { textual: false }, file);
    }
  } else walk(ast.body, { textual: false }, file);
}

// Run-time text the rules above cannot see as text.
const EXTRA = { dp: ['D[{0}][{1}] = {2}: {3}.', 'substitute'], sorting: ['ones', 'tens', 'hundreds', 'thousands'], structures: ['left', 'right'], classics: ['space'], paths: ['Undergraduate', 'Graduate'], numtheory: ['primes p, q', 'modulus n', 'public e', 'private d', 'message m', 'ciphertext c', 'decrypted'] };
for (const [file, list] of Object.entries(EXTRA)) list.forEach((text) => add(file, text));

mkdirSync(ROOT + 'src/content', { recursive: true });
writeFileSync(ROOT + 'src/content/catalog.json', JSON.stringify(catalog, null, 1) + '\n');
const total = Object.values(catalog).reduce((n, f) => n + Object.keys(f).length, 0);
const chars = Object.values(catalog).reduce((n, f) => n + Object.values(f).join('').length, 0);
console.log(`${total} strings, ${chars} characters`);
for (const [f, m] of Object.entries(catalog)) console.log(f.padEnd(12), Object.keys(m).length, Object.values(m).join('').length);
