import { CLASSES, CLASS_BY_KEY } from './complexity.js';
import { translate } from './i18n.js';
import { getSettings } from './settings.js';

// Small deterministic PRNG so a page's generated question stays the same between visits.
const seeded = (str) => {
  let h = 2166136261;
  for (const ch of str) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
};

const shuffleWith = (list, rnd) => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

// One generated question per algorithm, about its growth class.
export function classQuestion(algo) {
  const rnd = seeded(algo.id);
  const own = CLASS_BY_KEY[algo.cls];
  const near = CLASSES.filter((c) => c.key !== own.key).sort((a, b) => Math.abs(CLASS_BY_KEY[a.key].rank - own.rank) - Math.abs(CLASS_BY_KEY[b.key].rank - own.rank));
  const distractors = shuffleWith(near.slice(0, 5), rnd).slice(0, 3);
  const options = shuffleWith([own, ...distractors], rnd);
  return {
    q: translate(getSettings().lang, 'quiz.classQ', { name: algo.name }),
    options: options.map((c) => `$${c.tex}$ ${c.name.toLowerCase()}`),
    answer: options.indexOf(own),
    why: translate(getSettings().lang, 'quiz.classWhy', { average: `$${algo.complexity.average}$`, cls: own.name.toLowerCase(), worst: `$${algo.complexity.worst}$` }),
  };
}

export const questionsFor = (algo) => [classQuestion(algo), ...algo.quiz];
