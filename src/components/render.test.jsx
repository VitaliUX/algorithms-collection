import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { ALGORITHMS, initialInput } from '../algorithms/index.js';
import Stage from './Stage.jsx';
import AlgorithmPage from './AlgorithmPage.jsx';
import Home from './Home.jsx';
import ComparePage from './ComparePage.jsx';
import { PRESETS } from '../lib/compare.js';
import PrintPage, { pickSteps } from './PrintPage.jsx';

describe('renderers', () => {
  it.each(ALGORITHMS.map((a) => [a.id, a]))('%s renders every frame', (_, algo) => {
    const frames = algo.run(initialInput(algo));
    for (const frame of frames) {
      const html = renderToStaticMarkup(<Stage frame={frame} />);
      expect(html).toContain('stage-view');
      expect(html).not.toMatch(/NaN|undefined/);
    }
  });

  it.each(ALGORITHMS.map((a) => [a.id, a]))('%s page renders', (_, algo) => {
    const html = renderToStaticMarkup(<AlgorithmPage algo={algo} />);
    expect(html).toContain(algo.name.replace(/'/g, '&#x27;'));
    expect(html).not.toContain('katex-error');
  });

  it.each(PRESETS.map((p) => [`${p.a} vs ${p.b}`, p]))('compare %s renders', (_, p) => {
    const html = renderToStaticMarkup(<ComparePage aId={p.a} bId={p.b} />);
    expect(html).toContain('race-track');
    expect(html).not.toMatch(/NaN|katex-error/);
  });

  it.each(ALGORITHMS.map((a) => [a.id, a]))('%s handout renders', (_, algo) => {
    const html = renderToStaticMarkup(<PrintPage algo={algo} />);
    expect(html).toContain('handout-step');
    // "undefined" can be a genuine quiz option, so only the step notes are checked for it.
    expect(html).not.toMatch(/NaN|katex-error|class="handout-note">undefined/);
  });

  it('picks the first and last step for the handout', () => {
    expect(pickSteps(1)).toEqual([0]);
    expect(pickSteps(3)).toEqual([0, 1, 2]);
    expect(pickSteps(100)).toEqual([0, 20, 40, 59, 79, 99]);
  });

  it('home renders every class', () => {
    const html = renderToStaticMarkup(<Home />);
    expect(html).toContain('Factorial');
    expect(html).not.toMatch(/NaN/);
  });
});
