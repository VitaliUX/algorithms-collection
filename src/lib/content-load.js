// Loads the content translation for the reader's language before the app
// renders, and rewrites the algorithms, classes and presets in place.
import { ALGORITHMS, GROUPS, TECHNIQUES } from '../algorithms/index.js';
import { CLASSES, CLASS_BY_KEY } from './complexity.js';
import { PRESETS as PAIRS } from './compare.js';
import { PRESETS as RECURRENCES } from './master.js';
import { L, setContent, localizeAlgorithm } from './content.js';

const packs = import.meta.glob('../content/*/*.json', { import: 'default' });

export async function loadContent(lang) {
  const files = Object.keys(packs).filter((p) => p.includes(`/content/${lang}/`));
  if (lang === 'en' || !files.length) return;
  try {
    const [catalog, ...parts] = await Promise.all([import('../content/catalog.json').then((m) => m.default), ...files.map((p) => packs[p]())]);
    setContent(catalog, Object.assign({}, ...parts));
  } catch {
    return; // offline and never cached: stay in English
  }
  ALGORITHMS.forEach((a) => {
    a.nameEn = a.name;
    localizeAlgorithm(a);
  });
  for (const c of [...CLASSES, ...GROUPS, ...Object.values(CLASS_BY_KEY)]) {
    c.nameEn ||= c.name;
    c.name = L(c.name);
    c.blurb = L(c.blurb);
  }
  for (const t of TECHNIQUES) {
    t.nameEn = t.name;
    t.name = L(t.name);
    t.blurb = L(t.blurb);
  }
  PAIRS.forEach((p) => (p.why = L(p.why)));
  RECURRENCES.forEach((p) => (p.name = L(p.name)));
}
