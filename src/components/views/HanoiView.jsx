import { useT } from '../../lib/i18n.js';
const PEG_X = [22, 60, 98];
const NAMES = ['A', 'B', 'C'];

export default function HanoiView({ view }) {
  const t = useT();
  const { pegs, n, moving, to } = view;
  const diskH = Math.min(5, 34 / n);
  const base = 50;
  const width = (d) => 8 + (d / n) * 26;
  return (
    <svg className="hanoiview" viewBox="0 0 120 60" role="img" aria-label={t('view.pegs', { pegs: pegs.map((p, i) => `${NAMES[i]} ${p.join(' ') || t('view.empty')}`).join('; ') })}>
      <rect className="hanoi-base" x="4" y={base} width="112" height="2" rx="1" />
      {PEG_X.map((x, i) => (
        <g key={i}>
          <rect className="hanoi-peg" x={x - 0.8} y={base - (n + 1) * diskH - 2} width="1.6" height={(n + 1) * diskH + 2} rx="0.8" />
          <text className="hanoi-name" x={x} y={base + 7}>
            {NAMES[i]}
          </text>
        </g>
      ))}
      {pegs.map((stack, p) =>
        stack.map((d, level) => {
          const w = width(d);
          const isMoving = d === moving && p === to;
          return (
            <rect
              key={d}
              className={`hanoi-disk ${isMoving ? 'is-moving' : ''}`}
              style={{ '--disk': d / n }}
              x={PEG_X[p] - w / 2}
              y={base - (level + 1) * diskH}
              width={w}
              height={diskH - 0.5}
              rx={Math.min(1.6, diskH / 2)}
            />
          );
        }),
      )}
    </svg>
  );
}
