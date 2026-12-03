// Runs every algorithm and lists the run-time text (step notes, table titles
// and labels, calc rows) that no catalog entry matches, so it would stay in
// English. Run: node scripts/content-gaps.mjs
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { ALGORITHMS, initialInput } from '../src/algorithms/index.js';
import { runStats } from '../src/algorithms/calcs.js';
import { L, setContent } from '../src/lib/content.js';

const catalog = JSON.parse(readFileSync(fileURLToPath(new URL('../src/content/catalog.json', import.meta.url)), 'utf8'));
// A "translation" that marks every catalog entry, so any text that comes back
// unmarked was not matched.
const MARK = '⁣';
const dict = {};
for (const file of Object.values(catalog)) for (const [h, text] of Object.entries(file)) dict[h] = MARK + text;
setContent(catalog, dict);

const misses = new Map();
const check = (algo, text) => {
  if (typeof text !== 'string' || !/[a-z]{2}/.test(text.replace(/\$[^$]*\$/g, ''))) return;
  if (!L(text).includes(MARK)) misses.set(text, algo.id);
};
for (const algo of ALGORITHMS) {
  const inputs = [initialInput(algo)];
  for (let i = 0; i < 4 && algo.input.generate; i++) inputs.push(algo.input.generate());
  for (const input of inputs) {
    let frames;
    try {
      frames = algo.run(input);
    } catch {
      continue;
    }
    for (const f of frames) {
      check(algo, f.note);
      for (const v of f.views) {
        check(algo, v.title);
        (v.colLabels || []).forEach((x) => check(algo, x));
        (v.rowLabels || []).forEach((x) => check(algo, x));
      }
    }
    if (algo.calc) {
      try {
        for (const r of algo.calc(input, runStats(frames))) check(algo, r.label);
      } catch {}
    }
  }
}
const byAlgo = {};
for (const [text, id] of misses) (byAlgo[id] ||= []).push(text);
for (const [id, list] of Object.entries(byAlgo)) console.log(`${id}:\n  ${[...new Set(list)].slice(0, 6).join('\n  ')}`);
console.log(`${misses.size} unmatched strings in ${Object.keys(byAlgo).length} algorithms`);
