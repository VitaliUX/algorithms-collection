// Translated algorithm content. English is the source: scripts/extract-content.mjs
// collects every reader-facing string into src/content/catalog.json, keyed by
// contentHash(). Each language has src/content/<lang>/<file>.json with the same
// keys. Text built at run time (step notes, table titles) is matched against
// the catalog's templates, whose {0}, {1}… stand for the ${…} parts.
import { contentHash } from './content-hash.js';

let dict = null; // hash -> translated text
let buckets = null; // first characters of a template -> [{ re, hash }]
const cache = new Map();

const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const HOLE = /\{(\d+)\}/g;
const prefixKey = (s) => s.slice(0, 3);

export function setContent(catalog, translations) {
  dict = translations;
  buckets = {};
  cache.clear();
  for (const text of Object.values(catalog).flatMap(Object.values)) {
    if (!HOLE.test(text)) continue;
    HOLE.lastIndex = 0;
    const order = [];
    const literal = text.split(HOLE).map((part, i) => (i % 2 ? (order.push(Number(part)), '([\\s\\S]*?)') : escape(part)));
    const lead = text.split(HOLE)[0];
    const entry = { re: new RegExp(`^${literal.join('')}$`), hash: contentHash(text), order, weight: text.replace(HOLE, '').length };
    (buckets[lead.length >= 3 ? prefixKey(lead) : '*'] ||= []).push(entry);
  }
  for (const list of Object.values(buckets)) list.sort((a, b) => b.weight - a.weight);
}

export const hasContent = () => dict != null;

// Translate one piece of English content; anything unknown comes back as is.
export function L(text) {
  if (!dict || typeof text !== 'string' || !/[A-Za-z]/.test(text)) return text;
  if (cache.has(text)) return cache.get(text);
  let out = dict[contentHash(text)];
  if (out == null) {
    out = text;
    for (const entry of [...(buckets[prefixKey(text)] || []), ...(buckets['*'] || [])]) {
      const m = entry.re.exec(text);
      const tr = m && dict[entry.hash];
      if (!tr) continue;
      const vals = [];
      entry.order.forEach((n, i) => (vals[n] = m[i + 1]));
      out = tr.replace(HOLE, (_, n) => L(vals[n] ?? ''));
      break;
    }
  }
  if (cache.size > 20000) cache.clear();
  cache.set(text, out);
  return out;
}

const viewText = (v) => {
  const out = { ...v };
  if (v.title) out.title = L(v.title);
  if (Array.isArray(v.colLabels)) out.colLabels = v.colLabels.map(L);
  if (Array.isArray(v.rowLabels)) out.rowLabels = v.rowLabels.map(L);
  return out;
};

// Rewrite one algorithm (in place) into the loaded language.
export function localizeAlgorithm(algo) {
  if (!dict || algo.localized) return algo;
  algo.localized = true;
  algo.name = L(algo.name);
  algo.summary = L(algo.summary);
  algo.description = algo.description.map(L);
  algo.uses = (algo.uses || []).map(L);
  if (algo.invariant) algo.invariant = L(algo.invariant);
  algo.formulas = algo.formulas.map((f) => ({ ...f, label: L(f.label) }));
  if (algo.input?.fields) {
    algo.input = {
      ...algo.input,
      fields: algo.input.fields.map((f) => ({ ...f, label: L(f.label), ...(f.options ? { options: f.options.map((o) => (typeof o === 'object' ? { ...o, label: L(o.label) } : o)) } : {}) })),
    };
  }
  algo.quiz = algo.quiz.map((q) => ({ ...q, q: L(q.q), options: q.options.map(L), why: L(q.why) }));
  if (algo.scale) algo.scale = { ...algo.scale, label: L(algo.scale.label), xLabel: L(algo.scale.xLabel), note: L(algo.scale.note), none: L(algo.scale.none) };
  const run = algo.run;
  algo.run = (input) => run(input).map((f) => ({ ...f, note: L(f.note), views: f.views.map(viewText) }));
  if (algo.calc) {
    const calc = algo.calc;
    algo.calc = (input, stats) => calc(input, stats).map((r) => ({ ...r, label: L(r.label) }));
  }
  return algo;
}
