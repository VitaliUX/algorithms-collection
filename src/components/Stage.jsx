import { useT } from '../lib/i18n.js';
import BarsView from './views/BarsView.jsx';
import GridView from './views/GridView.jsx';
import GraphView from './views/GraphView.jsx';
import PlaneView from './views/PlaneView.jsx';
import HanoiView from './views/HanoiView.jsx';
import { STATES, statesIn } from '../lib/describe.js';

const RENDERERS = { bars: BarsView, grid: GridView, graph: GraphView, plane: PlaneView, hanoi: HanoiView };
const LIGHT = new Set(['compare', 'frontier', 'visited', 'range', 'shade']);
const swatch = (s) => (/^k\d$/.test(s) ? `var(--${s})` : `var(--s-${s})`);

export function Legend({ frame, label }) {
  const t = useT();
  const stateName = (s) => (/^k\d$/.test(s) ? t('state.group', { n: Number(s.slice(1)) + 1 }) : t(`state.${s}`));
  const states = statesIn(frame).filter((s) => !['dim', 'shade', 'range', 'wall'].includes(s));
  if (!states.length) return null;
  return (
    <ul className="stage-legend" aria-label={label || t('algo.legend')}>
      {states.map((s) => (
        <li key={s}>
          <span className={`legend-swatch ${LIGHT.has(s) ? 'is-light' : ''}`} style={{ '--sw': swatch(s) }} aria-hidden="true">
            <span className="glyph">{STATES[s].glyph}</span>
          </span>
          {stateName(s)}
        </li>
      ))}
    </ul>
  );
}

export default function Stage({ frame, legend = false, legendLabel }) {
  if (!frame) return null;
  return (
    <>
      <div className={`stage ${frame.layout === 'row' ? 'is-row' : ''}`}>
        {frame.views.map((v, i) => {
          const View = RENDERERS[v.type];
          return (
            <div className={`stage-view kind-${v.type}`} key={i}>
              <View view={v} />
            </div>
          );
        })}
      </div>
      {legend && <Legend frame={frame} label={legendLabel} />}
    </>
  );
}
