// Page metadata for search engines and link previews. Pure functions, so the
// same text is used by the running app (App.jsx) and by the build-time
// prerender (scripts/prerender.mjs), which writes one static page per algorithm.
import { CLASS_BY_KEY } from './complexity.js';
import { TECHNIQUES } from '../algorithms/techniques.js';

const TECHNIQUE_BY_KEY = Object.fromEntries(TECHNIQUES.map((t) => [t.key, t]));

export const SITE_NAME = 'Growth';
export const SITE_TAGLINE = 'an algorithms library';
export const SITE_DESCRIPTION =
  'A free, visual algorithms library: 88 algorithms from O(1) to O(n!), ordered by time complexity, each with an animated step-through, KaTeX formulas, line-by-line costs and Python code.';

const SYMBOLS = {
  log: 'log', ln: 'ln', lg: 'lg', sqrt: '√', cdot: '·', times: '×', le: '≤', leq: '≤', ge: '≥', geq: '≥', ne: '≠', neq: '≠',
  approx: '≈', infty: '∞', sum: 'Σ', prod: 'Π', Theta: 'Θ', Omega: 'Ω', alpha: 'α', beta: 'β', varepsilon: 'ε', epsilon: 'ε',
  lambda: 'λ', pi: 'π', phi: 'φ', ldots: '…', dots: '…', cdots: '…', to: '→', rightarrow: '→', in: '∈', lfloor: '⌊', rfloor: '⌋',
  lceil: '⌈', rceil: '⌉', min: 'min', max: 'max', mod: 'mod', bmod: 'mod', pmod: 'mod', oplus: '⊕', land: '∧', lor: '∨', star: '*', setminus: '∖', mid: '|', cup: '∪', cap: '∩', subseteq: '⊆', emptyset: '∅', gets: '←', leftarrow: '←', neg: '¬', pm: '±', sim: '~', equiv: '≡', gamma: 'γ', mu: 'μ', sigma: 'σ', Delta: 'Δ', delta: 'δ', ell: 'ℓ', leadsto: '⇝', wedge: '∧', vee: '∨', iff: '⇔', implies: '⇒', Rightarrow: '⇒', mapsto: '↦', lt: '<', gt: '>',
};
const SUP = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹', n: 'ⁿ', k: 'ᵏ', '.': '·' };

// Plain-text reading of a TeX fragment: good enough for titles and snippets.
export function texToText(tex) {
  return String(tex)
    .replace(/\\\{/g, '\u0001')
    .replace(/\\\}/g, '\u0002')
    .replace(/\\(begin|end)\{[a-z*]+\}/g, '')
    .replace(/\\\\/g, '; ')
    .replace(/&=/g, '=')
    .replace(/&/g, ' ')
    .replace(/\\(left|right|big|Big|bigg|Bigg)\b/g, '')
    .replace(/\\(text|mathrm|mathit|mathbf|mathbb|mathcal|operatorname|textsf|texttt)\{([^{}]*)\}/g, '$2')
    .replace(/\\underbrace\{((?:[^{}]|\{[^{}]*\})*)\}_\{[^{}]*\}/g, '$1')
    .replace(/\\[dt]?frac\{((?:[^{}]|\{[^{}]*\})*)\}\{((?:[^{}]|\{[^{}]*\})*)\}/g, '($1)/($2)')
    .replace(/\\binom\{([^{}]*)\}\{([^{}]*)\}/g, 'C($1, $2)')
    .replace(/\\sqrt\{([^{}]*)\}/g, '√($1)')
    .replace(/\^\{?([0-9n.k]+)\}?/g, (m, p) => ([...p].every((c) => SUP[c]) ? [...p].map((c) => SUP[c]).join('') : `^${p}`))
    .replace(/\^\{([^{}]*)\}/g, '^($1)')
    .replace(/_\{([^{}]*)\}/g, '[$1]')
    .replace(/\\q?quad\b/g, '  ')
    .replace(/\\([a-zA-Z]+)/g, (m, name) => SYMBOLS[name] ?? name)
    .replace(/\\[,;:! ]/g, ' ')
    .replace(/\\([%$#&_])/g, '$1')
    .replace(/[{}]/g, '')
    .replace(/_/g, '')
    .replace(/\u0001/g, '{')
    .replace(/\u0002/g, '}')
    .replace(/\s+([,;)])/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

// Prose with $TeX$ and `code` spans, as plain text.
export const richToText = (s) => String(s).replace(/\$([^$]+)\$/g, (m, t) => texToText(t)).replace(/`([^`]+)`/g, '$1');

// Search snippets are cut off near 160 characters; end on a whole word.
export function clip(text, max = 160) {
  const t = text.replace(/\s+/g, ' ').trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(' ')).replace(/[,;:.]$/, '')}…`;
}

export const algoPath = (id) => `a/${id}/`;

export function algoMeta(algo) {
  const cls = CLASS_BY_KEY[algo.cls];
  const big = texToText(cls.tex);
  const worst = texToText(algo.complexity.worst);
  return {
    title: `${algo.name}: ${big} ${cls.name.toLowerCase()} time, step by step | ${SITE_NAME}`,
    description: clip(`${algo.summary} ${big} time${worst !== big ? `, ${worst} worst case` : ''}. Animated walkthrough, formulas and Python code.`),
    path: algoPath(algo.id),
    keywords: [algo.name, `${algo.name} algorithm`, `${algo.name} python`, `${algo.name} time complexity`, big, algo.category, 'algorithm visualization'],
  };
}

export function routeMeta(route, algo) {
  if (algo) return algoMeta(algo);
  if (route.kind === 'compare')
    return {
      title: `Compare algorithms side by side | ${SITE_NAME}`,
      description: 'Race two algorithms on the same input, step by step, and compare their measured growth on log–log axes.',
      path: '',
    };
  if (route.kind === 'paths')
    return {
      title: `Study paths: algorithms courses in order | ${SITE_NAME}`,
      description: 'The pages of this site in the order of well-known algorithms courses, from a first undergraduate course to graduate topics, with your progress.',
      path: '',
    };
  if (route.kind === 'lp')
    return {
      title: `Linear programming and duality | ${SITE_NAME}`,
      description: 'A small factory as a linear program: watch the best corner move, read the shadow prices, and see how duality gives max-flow/min-cut, matching and zero-sum games.',
      path: '',
    };
  if (route.kind === 'np')
    return {
      title: `P, NP and reductions | ${SITE_NAME}`,
      description: 'What P and NP mean, a clickable map of reductions between NP-complete problems, and approximation algorithms with proven guarantees.',
      path: '',
    };
  if (route.kind === 'lower')
    return {
      title: `Lower bounds: why sorting needs Ω(n log n) comparisons | ${SITE_NAME}`,
      description: 'The decision-tree argument that every comparison sort makes Ω(n log n) comparisons, how close real sorts come, and other classic lower bounds.',
      path: '',
    };
  if (route.kind === 't') {
    const tech = TECHNIQUE_BY_KEY[route.id];
    return tech
      ? { title: `${tech.name}: algorithms that use it | ${SITE_NAME}`, description: richToText(tech.blurb), path: '' }
      : { title: `Algorithm design techniques | ${SITE_NAME}`, description: 'Divide and conquer, greedy, dynamic programming, backtracking and more, each with the algorithms that use it.', path: '' };
  }
  return { title: `${SITE_NAME}: ${SITE_TAGLINE} from O(1) to O(n!)`, description: SITE_DESCRIPTION, path: '' };
}

// schema.org structured data for one algorithm page.
export function algoJsonLd(algo, url, siteUrl) {
  const cls = CLASS_BY_KEY[algo.cls];
  const data = [
    {
      '@context': 'https://schema.org',
      '@type': 'LearningResource',
      name: algo.name,
      headline: `${algo.name}: ${texToText(cls.tex)} time`,
      description: algo.summary,
      learningResourceType: ['Interactive visualization', 'Code sample'],
      educationalLevel: 'Beginner to advanced',
      inLanguage: 'en',
      isAccessibleForFree: true,
      about: [algo.category, `${cls.name} time`, 'Algorithms'].map((name) => ({ '@type': 'Thing', name })),
      teaches: `How ${algo.name.toLowerCase()} works and why it runs in ${texToText(cls.tex)} time`,
      programmingLanguage: 'Python',
      ...(url && { url }),
      isPartOf: { '@type': 'WebSite', name: SITE_NAME, ...(siteUrl && { url: siteUrl }) },
    },
  ];
  if (siteUrl && url)
    data.push({
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: SITE_NAME, item: siteUrl },
        { '@type': 'ListItem', position: 2, name: `${cls.name} time`, item: `${siteUrl}#/c/${cls.key}` },
        { '@type': 'ListItem', position: 3, name: algo.name, item: url },
      ],
    });
  return data;
}

export function siteJsonLd(algos, siteUrl) {
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: SITE_NAME,
      alternateName: `${SITE_NAME}: ${SITE_TAGLINE}`,
      description: SITE_DESCRIPTION,
      inLanguage: 'en',
      ...(siteUrl && { url: siteUrl }),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name: 'Algorithms ordered by time complexity',
      numberOfItems: algos.length,
      itemListElement: algos.map((a, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name: a.name,
        ...(siteUrl && { url: `${siteUrl}${algoPath(a.id)}` }),
      })),
    },
  ];
}

// Keep <head> in step with the current route (browser only).
export function applyMeta(meta) {
  document.title = meta.title;
  const set = (attr, key, value) => {
    let el = document.head.querySelector(`meta[${attr}="${key}"]`);
    if (!el) {
      el = document.createElement('meta');
      el.setAttribute(attr, key);
      document.head.appendChild(el);
    }
    el.setAttribute('content', value);
  };
  set('name', 'description', meta.description);
  set('property', 'og:title', meta.title);
  set('property', 'og:description', meta.description);
  set('name', 'twitter:title', meta.title);
  set('name', 'twitter:description', meta.description);
  // The canonical address of an algorithm is its static page, not the hash route.
  const canonical = document.head.querySelector('link[rel="canonical"]');
  if (canonical && canonical.dataset.root) {
    const href = new URL(meta.path, canonical.dataset.root).href;
    canonical.href = href;
    set('property', 'og:url', href);
  }
}
