// Runs after `vite build`. Gives every algorithm its own crawlable page at
// dist/a/<id>/index.html, with its own title, description, social tags and
// structured data, and static text that the app replaces once it starts.
// Also writes robots.txt and, when SITE_URL is set, absolute canonical URLs,
// social image URLs and sitemap.xml.
//
//   SITE_URL=https://example.com/growth/ npm run build
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ALGORITHMS } from '../src/algorithms/index.js';
import { CLASSES, CLASS_BY_KEY } from '../src/lib/complexity.js';
import { SITE_DESCRIPTION, SITE_NAME, algoJsonLd, algoMeta, algoPath, richToText, siteJsonLd, texToText } from '../src/lib/seo.js';

const dist = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist');
const raw = process.env.SITE_URL?.trim();
const site = raw ? (raw.endsWith('/') ? raw : `${raw}/`) : null;
const template = readFileSync(join(dist, 'index.html'), 'utf8');
const today = new Date().toISOString().slice(0, 10);

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const jsonLd = (data) => data.map((d) => `<script type="application/ld+json">${JSON.stringify(d).replace(/</g, '\\u003c')}</script>`).join('\n    ');

function page({ title, description, url, keywords, head = '', body, base }) {
  let html = template
    .replace(/<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`)
    .replace(/(<meta (?:name|property)="(?:description|og:description|twitter:description)" content=")[^"]*"/g, `$1${esc(description)}"`)
    .replace(/(<meta (?:property|name)="(?:og:title|twitter:title)" content=")[^"]*"/g, `$1${esc(title)}"`);
  const extra = [
    keywords && `<meta name="keywords" content="${esc(keywords.join(', '))}" />`,
    url && `<meta property="og:url" content="${esc(url)}" />`,
    site && `<meta property="og:image" content="${site}og.png" />`,
    site && `<meta property="og:image:width" content="1200" />`,
    site && `<meta property="og:image:height" content="630" />`,
    site && `<meta property="og:image:alt" content="Growth curves from constant to factorial time" />`,
    site && `<meta name="twitter:image" content="${site}og.png" />`,
    head,
  ].filter(Boolean);
  html = html
    .replace('<!--seo:canonical-->', url ? `<link rel="canonical" href="${esc(url)}" data-root="${esc(site)}" />` : '')
    .replace('<!--seo:head-->', extra.join('\n    '))
    .replace('<!--seo:body-->', body);
  // Pages one folder level down resolve assets and #/ links from the site root.
  if (base) html = html.replace('<meta charset="UTF-8" />', `<meta charset="UTF-8" />\n    <base href="${base}" />`);
  return html;
}

// ---------- Home ----------
const groups = CLASSES.map((c) => ({ c, algos: ALGORITHMS.filter((a) => a.cls === c.key) })).filter((g) => g.algos.length);
const homeBody = `
      <main class="prerender">
        <h1>${SITE_NAME}: an algorithms library</h1>
        <p>${esc(SITE_DESCRIPTION)}</p>
        ${groups
          .map(
            ({ c, algos }) => `<section>
          <h2>${esc(c.name)} time, ${esc(texToText(c.tex))}</h2>
          <p>${esc(richToText(c.blurb))}</p>
          <ul>${algos.map((a) => `<li><a href="${algoPath(a.id)}">${esc(a.name)}</a>: ${esc(a.summary)}</li>`).join('')}</ul>
        </section>`,
          )
          .join('\n        ')}
      </main>`;
writeFileSync(
  join(dist, 'index.html'),
  page({ title: `${SITE_NAME}: an algorithms library from O(1) to O(n!)`, description: SITE_DESCRIPTION, url: site, head: jsonLd(siteJsonLd(ALGORITHMS, site)), body: homeBody }),
);

// ---------- One page per algorithm ----------
const CASES = [['best', 'Best case'], ['average', 'Average case'], ['worst', 'Worst case'], ['space', 'Extra space']];
ALGORITHMS.forEach((a, i) => {
  const meta = algoMeta(a);
  const cls = CLASS_BY_KEY[a.cls];
  const url = site ? `${site}${meta.path}` : null;
  const near = [ALGORITHMS[i - 1], ALGORITHMS[i + 1]].filter(Boolean);
  const body = `
      <main class="prerender">
        <article>
          <p><a href="./">${SITE_NAME}</a> / <a href="#/c/${cls.key}">${esc(cls.name)} time</a> / ${esc(a.category)}</p>
          <h1>${esc(a.name)}</h1>
          <p>${esc(a.summary)}</p>
          <h2>Cost</h2>
          <ul>${CASES.map(([k, label]) => `<li>${label}: ${esc(texToText(a.complexity[k]))}</li>`).join('')}</ul>
          <h2>How it works</h2>
          ${a.description.map((p) => `<p>${esc(richToText(p))}</p>`).join('\n          ')}
          <h2>Formulas</h2>
          <ul>${a.formulas.map((f) => `<li>${esc(richToText(f.label))}: ${esc(texToText(f.tex))}</li>`).join('')}</ul>
          <h2>${esc(a.name)} in Python</h2>
          <pre><code class="language-python">${esc(a.parsed.code)}</code></pre>
          <nav><ul>${near.map((n) => `<li><a href="${algoPath(n.id)}">${esc(n.name)}</a></li>`).join('')}</ul></nav>
        </article>
      </main>`;
  const dir = join(dist, 'a', a.id);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'index.html'), page({ ...meta, url, head: `<meta property="og:type" content="article" />\n    ${jsonLd(algoJsonLd(a, url, site))}`, body, base: '../../' }).replace('<meta property="og:type" content="website" />\n    ', ''));
});

// ---------- robots.txt and sitemap.xml ----------
writeFileSync(join(dist, 'robots.txt'), `User-agent: *\nAllow: /\n${site ? `\nSitemap: ${site}sitemap.xml\n` : ''}`);
if (site) {
  const urls = [site, ...ALGORITHMS.map((a) => `${site}${algoPath(a.id)}`)];
  writeFileSync(
    join(dist, 'sitemap.xml'),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${esc(u)}</loc><lastmod>${today}</lastmod></url>`).join('\n')}\n</urlset>\n`,
  );
}
console.log(`prerender: ${ALGORITHMS.length} algorithm pages${site ? `, sitemap for ${site}` : ' (set SITE_URL for canonical URLs and sitemap.xml)'}`);
