// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';

window.matchMedia ||= (q) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} });
import { renderToStaticMarkup } from 'react-dom/server';
import axe from 'axe-core';
import { ALGORITHMS, BY_ID } from '../algorithms/index.js';
import AlgorithmPage from './AlgorithmPage.jsx';
import Home from './Home.jsx';
import RacePage from './RacePage.jsx';
import MasterPage from './MasterPage.jsx';
import TechniquePage from './TechniquePage.jsx';
import LowerBoundsPage from './LowerBoundsPage.jsx';
import NpPage from './NpPage.jsx';
import LpPage from './LpPage.jsx';
import PathsPage from './PathsPage.jsx';
import ReviewPage from './ReviewPage.jsx';
import ComparePage from './ComparePage.jsx';
import EmbedPage from './EmbedPage.jsx';
import Sidebar from './Sidebar.jsx';
import InputCanvas from './InputCanvas.jsx';
import PrintPage from './PrintPage.jsx';
import { initialInput } from '../algorithms/index.js';

// jsdom has no layout, so colour contrast is checked separately (contrast.test.js).
const RULES = { 'color-contrast': { enabled: false }, region: { enabled: false } };

async function violations(element, wrap = 'main') {
  document.documentElement.lang = 'en';
  document.body.innerHTML = `<${wrap} id="main">${renderToStaticMarkup(element)}</${wrap}>`;
  const res = await axe.run(document.body, { rules: RULES, resultTypes: ['violations'] });
  return res.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.slice(0, 2).map((n) => n.target.join(' ')).join(', ')})`);
}

describe('accessibility (axe)', { timeout: 60000 }, () => {
  it('home page', async () => expect(await violations(<Home />)).toEqual([]));
  it('sidebar', async () => expect(await violations(<Sidebar current="home" />, 'div')).toEqual([]));
  it('sorting race', async () => expect(await violations(<RacePage />)).toEqual([]));
  it('recursion trees', async () => expect(await violations(<MasterPage />)).toEqual([]));
  it('study paths', async () => expect(await violations(<PathsPage />)).toEqual([]));
  it('study path', async () => expect(await violations(<PathsPage pathKey="mit-6006" />)).toEqual([]));
  it('linear programming', async () => expect(await violations(<LpPage />)).toEqual([]));
  it('P and NP', async () => expect(await violations(<NpPage />)).toEqual([]));
  it('lower bounds', async () => expect(await violations(<LowerBoundsPage />)).toEqual([]));
  it('techniques index', async () => expect(await violations(<TechniquePage />)).toEqual([]));
  it('technique page', async () => expect(await violations(<TechniquePage techKey="divide" />)).toEqual([]));
  it('review', async () => expect(await violations(<ReviewPage />)).toEqual([]));
  it('compare', async () => expect(await violations(<ComparePage aId="bubble-sort" bId="merge-sort" />)).toEqual([]));
  it.each(['merge-sort', 'dijkstra'])('handout for %s', async (id) => expect(await violations(<PrintPage algo={BY_ID[id]} />, 'div')).toEqual([]));
  it('embed', async () => expect(await violations(<EmbedPage algo={BY_ID['quick-sort']} />, 'div')).toEqual([]));
  it.each(['bubble-sort', 'convex-hull', 'a-star'])('draw editor for %s', async (id) => {
    const algo = BY_ID[id];
    expect(await violations(<InputCanvas algo={algo} value={initialInput(algo)} onApply={() => {}} />)).toEqual([]);
  });
  // One algorithm per view type, plus a few with unusual inputs.
  const sample = ['gauss-sum', 'binary-search', 'merge-sort', 'dijkstra', 'longest-common-subsequence', 'convex-hull', 'tower-of-hanoi', 'n-queens', 'a-star', 'trie'].filter((id) => BY_ID[id]);
  it.each(sample)('%s page', async (id) => expect(await violations(<AlgorithmPage algo={BY_ID[id]} />)).toEqual([]));
  it('covers every view type', () => {
    const types = new Set(sample.flatMap((id) => BY_ID[id].run(initialInput(BY_ID[id]))[0].views.map((v) => v.type)));
    expect([...types].sort()).toEqual(['bars', 'graph', 'grid', 'hanoi', 'plane'].filter((t) => ALGORITHMS.some((a) => a.run(initialInput(a))[0].views.some((v) => v.type === t))));
  });
});
