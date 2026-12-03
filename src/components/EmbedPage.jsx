import { useMemo } from 'react';
import { CLASS_BY_KEY } from '../lib/complexity.js';
import { activeLines } from '../lib/python.js';
import { algoLink } from '../lib/share.js';
import { initialInput } from '../algorithms/index.js';
import { useT } from '../lib/i18n.js';
import { useSettings } from '../lib/settings.js';
import { Tex, RichText } from './Tex.jsx';
import Stage from './Stage.jsx';
import { usePlayer, Controls } from './Player.jsx';
import CodePanel from './CodePanel.jsx';
import { lineCounts, runSafely } from './AlgorithmPage.jsx';

// A stripped-down step-through for iframes: #/embed/<id>?in=…&step=…
export default function EmbedPage({ algo, startInput, startStep = 0 }) {
  const t = useT();
  const settings = useSettings();
  const cls = CLASS_BY_KEY[algo.cls];
  const input = startInput || initialInput(algo);
  const frames = useMemo(() => runSafely(algo, input), [algo, input]);
  const player = usePlayer(frames, startStep, { sound: true });
  const frame = frames[Math.min(player.index, frames.length - 1)];
  const active = useMemo(() => activeLines(algo.parsed, frame?.line), [algo, frame]);
  const counts = useMemo(() => lineCounts(algo, frames, player.index), [algo, frames, player.index]);
  const href = algoLink(algo.id, startInput, player.index).replace('/embed/', '/a/');

  return (
    <main className="embed algo" style={{ '--accent': `var(--c-${cls.key})`, '--accent-soft': `var(--c-${cls.key}-soft)` }}>
      <header className="embed-head">
        <h1>
          {algo.name} <Tex>{cls.tex}</Tex>
        </h1>
        <a href={href} target="_blank" rel="noopener">
          {t('embed.open')}
        </a>
      </header>
      <div className="embed-body">
        <section className="stage-card" aria-label={t('algo.stage')}>
          <Stage frame={frame} legend={settings.symbols} legendLabel={t('algo.legend')} />
          <p className="note" aria-live="polite">
            <RichText>{frame?.note || ''}</RichText>
          </p>
          <Controls player={player} />
        </section>
        <CodePanel code={algo.parsed.code} active={active} counts={counts} compact />
      </div>
    </main>
  );
}
