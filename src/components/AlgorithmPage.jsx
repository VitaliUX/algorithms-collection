import { Fragment, useMemo, useState } from "react";
import {
  ALGORITHMS,
  initialInput,
  TECHNIQUE_BY_KEY,
} from "../algorithms/index.js";
import { CLASS_BY_KEY } from "../lib/complexity.js";
import { activeLines } from "../lib/python.js";
import { algoLink } from "../lib/share.js";
import { partnersFor, compareHref } from "../lib/compare.js";
import { useProgress } from "../lib/progress.js";
import { Tex, RichText } from "./Tex.jsx";
import Stage from "./Stage.jsx";
import { usePlayer, Controls } from "./Player.jsx";
import CodePanel from "./CodePanel.jsx";
import InputPanel from "./InputPanel.jsx";
import GrowthChart from "./GrowthChart.jsx";
import LineCostTable from "./LineCostTable.jsx";
import MeasurePanel, { useMeasure } from "./MeasurePanel.jsx";
import Quiz from "./Quiz.jsx";
import TraceQuiz from "./TraceQuiz.jsx";
import WorkItOut from "./WorkItOut.jsx";

const PARTS = [
  ["sec-idea", "part.idea"],
  ["sec-run", "part.watch"],
  ["sec-analyse", "part.analyse"],
  ["sec-practise", "part.practise"],
  ["sec-world", "part.world"],
];
import { runStats } from "../algorithms/calcs.js";
import { bounds } from "../lib/bounds.js";
import { useT, translate } from "../lib/i18n.js";
import { getSettings } from "../lib/settings.js";
import { useSettings, setSetting } from "../lib/settings.js";
import { describeFrame } from "../lib/describe.js";
import { PRESETS as MASTER_PRESETS } from "../lib/master.js";
import InputCanvas, { drawKind } from "./InputCanvas.jsx";
import PracticePanel from "./PracticePanel.jsx";
import { L } from "../lib/content.js";

export const showVar = (v) => {
  if (Array.isArray(v)) return `[${v.join(", ")}]`;
  if (v === Infinity) return "∞";
  if (typeof v === "boolean") return v ? "True" : "False";
  if (typeof v === "number" && !Number.isInteger(v))
    return String(Math.round(v * 1000) / 1000);
  return String(v);
};

const CASES = ["best", "average", "worst", "space"];

export const runSafely = (algo, input) => {
  try {
    return algo.run(input);
  } catch (err) {
    return [
      {
        views: [],
        note: translate(getSettings().lang, "algo.cannotRun", {
          msg: err.message,
        }),
      },
    ];
  }
};

// Line -> number of frames up to and including `upTo` that highlight it.
export function lineCounts(algo, frames, upTo = frames.length - 1) {
  const counts = new Map();
  for (let i = 0; i <= upTo && i < frames.length; i++) {
    for (const l of activeLines(algo.parsed, frames[i].line))
      counts.set(l, (counts.get(l) || 0) + 1);
  }
  return counts;
}

export function VarsPanel({ frame }) {
  const t = useT();
  const vars = Object.entries(frame?.vars || {});
  return (
    <section className="vars" aria-label={t("algo.vars")}>
      <h2>{t("algo.state")}</h2>
      {vars.length ? (
        <dl>
          {vars.map(([k, v]) => (
            <div key={k}>
              <dt>{k.includes(" ") ? L(k) : k}</dt>
              <dd>{showVar(v)}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className="vars-empty">{t("algo.nothingTracked")}</p>
      )}
    </section>
  );
}

export function CostTable({ algos }) {
  const t = useT();
  return (
    <table className="cost-table">
      <caption className="cost-key">
        {t.rich("cost.key", {
          omega: <Tex>{"\\Omega"}</Tex>,
          o: <Tex>O</Tex>,
          theta: <Tex>{"\\Theta"}</Tex>,
        })}
      </caption>
      {algos.length > 1 && (
        <thead>
          <tr>
            <td />
            {algos.map((a) => (
              <th key={a.id} scope="col" className="num">
                {a.name}
              </th>
            ))}
          </tr>
        </thead>
      )}
      <tbody>
        {CASES.map((k) => (
          <Fragment key={k}>
            {k === "space" && (
              <tr className="cost-all">
                <th scope="row">{t("cost.all")}</th>
                {algos.map((a) => (
                  <td key={a.id}>
                    {bounds(a).tex ? <Tex>{bounds(a).tex}</Tex> : "–"}
                  </td>
                ))}
              </tr>
            )}
            <tr className={k === "space" ? "cost-space" : undefined}>
              <th scope="row">{t(`cost.${k}`)}</th>
              {algos.map((a) => (
                <td key={a.id}>
                  <Tex>{a.complexity[k]}</Tex>
                </td>
              ))}
            </tr>
          </Fragment>
        ))}
      </tbody>
    </table>
  );
}

const NO_GUESS = {
  on: false,
  pending: false,
  right: 0,
  total: 0,
  picked: null,
  expected: null,
};

export default function AlgorithmPage({ algo, startInput, startStep = 0 }) {
  const cls = CLASS_BY_KEY[algo.cls];
  const [input, setInput] = useState(() => startInput || initialInput(algo));
  const frames = useMemo(() => runSafely(algo, input), [algo, input]);
  const player = usePlayer(frames, startStep, { sound: true });
  const t = useT();
  const settings = useSettings();
  const [drawing, setDrawing] = useState(false);
  const [exporting, setExporting] = useState(null);
  const [embedCopied, setEmbedCopied] = useState(false);
  const canDraw = useMemo(() => !!drawKind(algo), [algo]);
  const masterPreset = MASTER_PRESETS.find((p) => p.id === algo.id);
  const frame = frames[Math.min(player.index, frames.length - 1)];
  const [guess, setGuess] = useState(NO_GUESS);
  const [linkCopied, setLinkCopied] = useState(false);
  const progress = useProgress();
  const measure = useMeasure(algo);

  const active = useMemo(
    () => activeLines(algo.parsed, frame?.line),
    [algo, frame]
  );
  const totals = useMemo(() => lineCounts(algo, frames), [algo, frames]);
  const soFar = useMemo(
    () => lineCounts(algo, frames, player.index),
    [algo, frames, player.index]
  );
  const calcRows = useMemo(() => {
    try {
      return algo.calc ? algo.calc(input, runStats(frames)) : [];
    } catch {
      return [];
    }
  }, [algo, input, frames]);
  const runnerCode = useMemo(
    () =>
      algo.example ? `${algo.parsed.code}\n\n\n${algo.example(input)}\n` : null,
    [algo, input]
  );

  const nextLines = () =>
    player.index < player.last
      ? activeLines(algo.parsed, frames[player.index + 1].line)
      : new Set();
  const onNext = guess.on
    ? () => {
        if (player.index >= player.last || guess.pending) return;
        if (!nextLines().size) player.step(1);
        else
          setGuess((g) => ({
            ...g,
            pending: true,
            picked: null,
            expected: null,
          }));
      }
    : undefined;
  const onPick = (line) => {
    const expected = nextLines();
    const ok = expected.has(line);
    setGuess((g) => ({
      ...g,
      pending: false,
      picked: line,
      expected,
      right: g.right + (ok ? 1 : 0),
      total: g.total + 1,
    }));
    player.step(1);
  };
  const toggleGuess = () => {
    if (player.playing) player.toggle();
    setGuess((g) => (g.on ? NO_GUESS : { ...NO_GUESS, on: true }));
  };

  const accentStyle = {
    "--accent": `var(--c-${cls.key})`,
    "--accent-soft": `var(--c-${cls.key}-soft)`,
  };
  const stageNode = () => document.querySelector(".stage-card .stage");
  const savePngNow = async () => {
    const { savePng } = await import("../lib/exporter.js");
    const node = stageNode();
    if (node) await savePng(node, `${algo.id}-step-${player.index + 1}.png`);
  };
  const saveGifNow = async () => {
    const node = stageNode();
    if (!node || exporting != null) return;
    setExporting(0);
    try {
      const { saveGif } = await import("../lib/exporter.js");
      await saveGif(node, frames, `${algo.id}.gif`, {
        accentStyle,
        onProgress: setExporting,
      });
    } finally {
      setExporting(null);
    }
  };
  const savePdf = () => {
    const q = algoLink(algo.id, input).split("#/a/")[1];
    const sep = q.includes("?") ? "&" : "?";
    window.open(
      `${window.location.origin}${window.location.pathname}#/print/${q}${sep}auto=1`,
      "_blank",
      "noopener"
    );
  };
  const copyEmbed = async () => {
    const q = algoLink(algo.id, input, player.index).split("#/a/")[1];
    const src = `${window.location.origin}${window.location.pathname}#/embed/${q}`;
    const snippet = `<iframe src="${src}" title="${t("algo.embedTitle", {
      name: algo.name,
    })}" width="100%" height="620" style="border:0;max-width:960px" loading="lazy"></iframe>`;
    try {
      await navigator.clipboard.writeText(snippet);
      setEmbedCopied(true);
      setTimeout(() => setEmbedCopied(false), 1800);
    } catch {
      setEmbedCopied(false);
    }
  };
  const lineText = (() => {
    const l = [...active][0];
    return l == null
      ? ""
      : t("algo.line", {
          n: l + 1,
          code: algo.parsed.code.split("\n")[l].trim(),
        });
  })();

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(
        algoLink(algo.id, input, player.index)
      );
      setLinkCopied(true);
      setTimeout(() => setLinkCopied(false), 1800);
    } catch {
      setLinkCopied(false);
    }
  };

  const i = ALGORITHMS.indexOf(ALGORITHMS.find((a) => a.id === algo.id));
  const prev = ALGORITHMS[i - 1];
  const next = ALGORITHMS[i + 1];
  const partners = partnersFor(algo);
  const lastGuessRight =
    guess.expected && guess.picked != null && guess.expected.has(guess.picked);

  return (
    <article className="algo" style={accentStyle}>
      <header className="algo-head">
        <p className="algo-meta">
          <a className="class-chip" href={`#/c/${cls.key}`}>
            <Tex>{cls.tex}</Tex>
            <span>{cls.name}</span>
          </a>
          <span className="algo-category">{L(algo.category)}</span>
          {algo.techniques.length > 0 && (
            <span className="algo-techs">
              <span className="visually-hidden">{t("algo.techniques")}: </span>
              {algo.techniques.map((k) => (
                <a key={k} className="tech-chip" href={`#/t/${k}`}>
                  {TECHNIQUE_BY_KEY[k].name}
                </a>
              ))}
            </span>
          )}
          {progress.learned[algo.id] && (
            <span className="learned-badge">{t("algo.learned")}</span>
          )}
        </p>
        <h1>{algo.name}</h1>
        <p className="algo-summary">{algo.summary}</p>
        <nav className="page-toc" aria-label={t("algo.toc")}>
          {PARTS.map(([id, key], k) => (
            <a key={id} href={`#${id}`} onClick={(e) => jump(e, id)}>
              {k + 1}. {t(key)}
            </a>
          ))}
          {masterPreset && (
            <a href={`#/master?p=${algo.id}`}>{t("algo.recursion")}</a>
          )}
        </nav>
      </header>

      <section className="part" id="sec-idea" aria-labelledby="sec-idea-title">
        <h2 className="part-title" id="sec-idea-title">
          <span className="part-num" aria-hidden="true">
            1
          </span>
          {t("part.idea")}
        </h2>
        <div className="explain">
          {algo.description.map((p, k) => (
            <p key={k}>
              <RichText>{p}</RichText>
            </p>
          ))}
          {algo.invariant && (
            <p className="invariant">
              <span className="invariant-label">{t("algo.invariant")}</span>{" "}
              <RichText>{algo.invariant}</RichText>
            </p>
          )}
        </div>
      </section>

      <section className="part" id="sec-run" aria-labelledby="sec-run-title">
        <h2 className="part-title" id="sec-run-title">
          <span className="part-num" aria-hidden="true">
            2
          </span>
          {t("part.watch")}
        </h2>
        <div className="workbench">
          <section className="stage-card" aria-label={t("algo.stage")}>
            {drawing ? (
              <InputCanvas
                algo={algo}
                value={input}
                onApply={(v) => {
                  setInput(v);
                  setDrawing(false);
                }}
              />
            ) : (
              <>
                <Stage
                  frame={frame}
                  legend={settings.symbols}
                  legendLabel={t("algo.legend")}
                />
                <p className="note">
                  <RichText>{frame?.note || ""}</RichText>
                </p>
                {settings.textView && (
                  <p className="step-text" id="step-text">
                    {describeFrame(frame)}
                  </p>
                )}
                <p
                  className="visually-hidden"
                  aria-live="polite"
                  aria-atomic="true"
                >
                  {`${frame?.note || ""} ${lineText}`.replace(/\$|`/g, "")}
                </p>
              </>
            )}
            <Controls
              player={player}
              onNext={onNext}
              canPlay={!guess.on && !drawing}
            >
              <div className="control-extras">
                <button
                  type="button"
                  className={`chip-btn ${guess.on ? "is-on" : ""}`}
                  aria-pressed={guess.on}
                  onClick={toggleGuess}
                >
                  {t("algo.predict")}
                </button>
                {canDraw && (
                  <button
                    type="button"
                    className={`chip-btn ${drawing ? "is-on" : ""}`}
                    aria-pressed={drawing}
                    onClick={() => setDrawing((d) => !d)}
                  >
                    {drawing ? t("algo.drawDone") : t("algo.draw")}
                  </button>
                )}
                <button
                  type="button"
                  className={`chip-btn ${settings.textView ? "is-on" : ""}`}
                  aria-pressed={settings.textView}
                  onClick={() => setSetting("textView", !settings.textView)}
                >
                  {t("algo.textView")}
                </button>
                <button
                  type="button"
                  className={`chip-btn ${settings.sound ? "is-on" : ""}`}
                  aria-pressed={settings.sound}
                  onClick={() => setSetting("sound", !settings.sound)}
                >
                  {t("ctl.sound")}
                </button>
                <details className="share-menu">
                  <summary className="text-btn">{t("algo.share")}</summary>
                  <div className="share-pop">
                    <button
                      type="button"
                      className="text-btn"
                      onClick={copyLink}
                    >
                      {linkCopied ? t("algo.linkCopied") : t("algo.copyLink")}
                    </button>
                    <button
                      type="button"
                      className="text-btn"
                      onClick={copyEmbed}
                    >
                      {embedCopied ? t("algo.embedCopied") : t("algo.embed")}
                    </button>
                    <button
                      type="button"
                      className="text-btn"
                      onClick={savePdf}
                    >
                      {t("algo.savePdf")}
                    </button>
                    <button
                      type="button"
                      className="text-btn"
                      onClick={savePngNow}
                      disabled={drawing}
                    >
                      {t("algo.savePng")}
                    </button>
                    <button
                      type="button"
                      className="text-btn"
                      onClick={saveGifNow}
                      disabled={drawing || exporting != null}
                    >
                      {exporting != null
                        ? t("algo.making", { p: exporting })
                        : t("algo.saveGif")}
                    </button>
                  </div>
                </details>
              </div>
            </Controls>
            {guess.on && (
              <p
                className={`guess-bar ${
                  guess.expected
                    ? lastGuessRight
                      ? "is-right"
                      : "is-wrong"
                    : ""
                }`}
                aria-live="polite"
              >
                {guess.pending
                  ? t("guess.ask")
                  : guess.expected
                  ? lastGuessRight
                    ? t("guess.right")
                    : t("guess.wrong", {
                        lines: [...guess.expected]
                          .map((l) => l + 1)
                          .join(t("guess.or")),
                      })
                  : t("guess.start")}
                {guess.total > 0 && (
                  <span className="guess-score">
                    {t("guess.score", { r: guess.right, n: guess.total })}
                  </span>
                )}
              </p>
            )}
            <InputPanel algo={algo} value={input} onChange={setInput} />
          </section>
          <div className="side">
            <CodePanel
              code={algo.parsed.code}
              active={active}
              counts={soFar}
              guess={guess}
              onPick={onPick}
              runnerCode={runnerCode}
              practice={
                algo.example ? (
                  <PracticePanel key={algo.id} algo={algo} input={input} />
                ) : null
              }
            />
            <VarsPanel frame={frame} />
          </div>
        </div>
      </section>

      <section
        className="part"
        id="sec-analyse"
        aria-labelledby="sec-analyse-title"
      >
        <h2 className="part-title" id="sec-analyse-title">
          <span className="part-num" aria-hidden="true">
            3
          </span>
          {t("part.analyse")}
        </h2>
        <div className="details">
          <div className="details-main">
          <section className="explain">
            <h2>{t("algo.formulas")}</h2>
            <dl className="formulas">
              {algo.formulas.map((f, k) => (
                <div className="formula" key={k}>
                  <dt>
                    <RichText>{f.label}</RichText>
                  </dt>
                  <dd>
                    <Tex block>{f.tex}</Tex>
                  </dd>
                </div>
              ))}
            </dl>
          </section>
            {calcRows.length > 0 && (
              <section
                className="section calc-section"
                id="sec-calc"
                aria-labelledby="calc-title"
              >
                <h2 id="calc-title">{t("algo.inNumbersTitle")}</h2>
                <p className="section-lede">{t("algo.inNumbersLede")}</p>
                <ul className="calc-list">
                  {calcRows.map((c, k) => (
                    <li key={k} className="calc-row">
                      <p className="calc-label">
                        <RichText>{c.label}</RichText>
                      </p>
                      <Tex block>{c.tex}</Tex>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
          <aside className="cost">
            <h2>{t("algo.cost")}</h2>
            <CostTable algos={[algo]} />
            {cls.f ? (
              <>
                <GrowthChart
                  highlight={cls.key}
                  band={bounds(algo)}
                  title={t("algo.chart", { cls: cls.name.toLowerCase() })}
                />
                <ul className="bound-legend">
                  {bounds(algo).lower != null && (
                    <li>
                      <span className="bound-sym">Ω</span>
                      <span>{t("cost.best")}</span>
                      <Tex>{`\\Omega(${bounds(algo).lower})`}</Tex>
                    </li>
                  )}
                  {bounds(algo).avg != null && (
                    <li>
                      <span className="bound-sym">{bounds(algo).midSym}</span>
                      <span>{t("cost.average")}</span>
                      <Tex>{algo.complexity.average}</Tex>
                    </li>
                  )}
                  {bounds(algo).upper != null && (
                    <li>
                      <span className="bound-sym">O</span>
                      <span>{t("cost.worst")}</span>
                      <Tex>{`O(${bounds(algo).upper})`}</Tex>
                    </li>
                  )}
                </ul>
                {bounds(algo).low &&
                  bounds(algo).high &&
                  bounds(algo).low !== bounds(algo).high && (
                    <p className="cost-key">
                      {t.rich("chart.band", {
                        omega: <Tex>{"\\Omega"}</Tex>,
                        o: <Tex>O</Tex>,
                      })}
                    </p>
                  )}
              </>
            ) : (
              <p className="cost-note">
                <RichText>{cls.blurb}</RichText>
              </p>
            )}
          </aside>
        </div>
        <section
          className="section"
          id="sec-lines"
          aria-labelledby="lines-title"
        >
          <h2 id="lines-title">{t("algo.costTitle")}</h2>
          <p className="section-lede">{t("algo.costLede")}</p>
          <LineCostTable algo={algo} soFar={soFar} total={totals} />
        </section>
        <MeasurePanel series={[{ algo, m: measure, color: "var(--accent)" }]} />
      </section>

      <section
        className="part"
        id="sec-practise"
        aria-labelledby="sec-practise-title"
      >
        <h2 className="part-title" id="sec-practise-title">
          <span className="part-num" aria-hidden="true">
            4
          </span>
          {t("part.practise")}
        </h2>
        <TraceQuiz algo={algo} />
        <WorkItOut algo={algo} />
        <Quiz algo={algo} />
      </section>

      <section
        className="part"
        id="sec-world"
        aria-labelledby="sec-world-title"
      >
        <h2 className="part-title" id="sec-world-title">
          <span className="part-num" aria-hidden="true">
            5
          </span>
          {t("part.world")}
        </h2>
        <div className="explain world">
          {algo.uses.length > 0 && (
            <>
              <h3>{t("algo.uses")}</h3>
              <ul className="uses">
                {algo.uses.map((u, k) => (
                  <li key={k}>
                    <RichText>{u}</RichText>
                  </li>
                ))}
              </ul>
            </>
          )}
          {partners.length > 0 && (
            <div className="compare-with">
              <h3>{t("algo.compareWith")}</h3>
              <ul>
                {partners.map(({ other, why }) => (
                  <li key={other.id}>
                    <a href={compareHref(algo.id, other.id)}>
                      <span>{other.name}</span>
                      <small>{why}</small>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </section>

      <nav className="pager" aria-label={t("algo.pager")}>
        {prev ? (
          <a href={`#/a/${prev.id}`} className="pager-link">
            <span className="pager-dir">{t("algo.previous")}</span>
            <span className="pager-name">{prev.name}</span>
          </a>
        ) : (
          <span />
        )}
        {next && (
          <a href={`#/a/${next.id}`} className="pager-link is-next">
            <span className="pager-dir">{t("algo.next")}</span>
            <span className="pager-name">{next.name}</span>
          </a>
        )}
      </nav>
    </article>
  );
}

// In-page links must not change the hash, which is the router.
function jump(e, id) {
  e.preventDefault();
  const el = document.getElementById(id);
  if (!el) return;
  el.scrollIntoView({
    behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ? "auto"
      : "smooth",
    block: "start",
  });
}
