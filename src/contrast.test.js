import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

// WCAG contrast for the design tokens in both themes: 4.5:1 for text,
// 3:1 for graphics such as bars, nodes and focus rings (WCAG 1.4.3 and 1.4.11).
const css = readFileSync(new URL('./styles.css', import.meta.url), 'utf8');
const block = (selector) => {
  const i = css.indexOf(selector);
  const body = css.slice(css.indexOf('{', i) + 1, css.indexOf('\n}', i));
  return Object.fromEntries([...body.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6})/gi)].map((m) => [m[1], m[2]]));
};
const light = block(':root {');
const themes = { light, dark: { ...light, ...block("[data-theme='dark'] {") } };

const lum = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const contrast = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

const CLASSES = Object.keys(light).filter((k) => /^c-[a-z]+$/.test(k));

describe.each(Object.entries(themes))('%s theme', (_, t) => {
  const check = (fg, bg, min) => {
    const ratio = contrast(t[fg] || fg, t[bg] || bg);
    expect(ratio, `${fg} on ${bg}: ${ratio.toFixed(2)}`).toBeGreaterThanOrEqual(min);
  };
  it('body text', () => {
    for (const fg of ['ink', 'ink-2', 'ink-3']) for (const bg of ['paper', 'surface', 'surface-2']) check(fg, bg, 4.5);
  });
  it('class colours as text, on the page and on their tinted chips', () => {
    for (const c of CLASSES) {
      check(c, 'surface', 4.5);
      check(c, 'paper', 4.5);
      check(c, `${c}-soft`, 4.5);
    }
  });
  it('state colours as graphics against the card', () => {
    for (const s of ['s-compare', 's-swap', 's-active', 's-pivot', 's-done', 's-found', 's-bad', 's-path', 'k0', 'k1', 'k2', 'k3', 'k4', 'k6', 'k7']) check(s, 'surface', 3);
  });
  it('focus ring', () => {
    check('focus', 'paper', 3);
    check('focus', 'surface', 3);
  });
});
