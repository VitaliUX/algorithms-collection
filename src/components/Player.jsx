import { useEffect, useRef, useState, useCallback } from 'react';
import { useT } from '../lib/i18n.js';
import { getSettings } from '../lib/settings.js';
import { playFrame } from '../lib/sound.js';

const SPEEDS = [0.5, 1, 2, 4, 8];

// startAt is used once, for links that open at a given step.
export function usePlayer(frames, startAt = 0, { sound = false } = {}) {
  const [index, setIndex] = useState(() => Math.min(Math.max(0, startAt), frames.length - 1));
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const last = frames.length - 1;
  const shown = useRef(frames);

  useEffect(() => {
    if (shown.current === frames) return;
    shown.current = frames;
    setIndex(0);
    setPlaying(false);
  }, [frames]);

  useEffect(() => {
    if (!playing) return undefined;
    if (index >= last) {
      setPlaying(false);
      return undefined;
    }
    const id = setTimeout(() => setIndex((i) => Math.min(i + 1, last)), 650 / speed);
    return () => clearTimeout(id);
  }, [playing, index, speed, last]);

  // Stop when the page is hidden, so nothing moves while nobody is watching.
  useEffect(() => {
    const onHide = () => document.hidden && setPlaying(false);
    document.addEventListener('visibilitychange', onHide);
    return () => document.removeEventListener('visibilitychange', onHide);
  }, []);

  const heard = useRef(index);
  useEffect(() => {
    if (!sound || heard.current === index) return;
    heard.current = index;
    if (getSettings().sound) playFrame(frames[index], { last: index === last && last > 0 });
  }, [sound, index, frames, last]);

  const toggle = useCallback(() => {
    setPlaying((p) => {
      if (!p && index >= last) setIndex(0);
      return !p;
    });
  }, [index, last]);

  const step = useCallback(
    (d) => {
      setPlaying(false);
      setIndex((i) => Math.max(0, Math.min(last, i + d)));
    },
    [last],
  );

  const seek = useCallback((i) => {
    setPlaying(false);
    setIndex(i);
  }, []);

  return { index, playing, speed, setSpeed, toggle, step, seek, last };
}

const Icon = ({ d }) => (
  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
    <path d={d} fill="currentColor" />
  </svg>
);
const ICONS = {
  start: 'M6 5h2v14H6zM20 5v14l-10-7z',
  back: 'M18 5v14l-9-7zM6 5h2v14H6z',
  play: 'M7 4.5v15l13-7.5z',
  pause: 'M6 5h4v14H6zM14 5h4v14h-4z',
  forward: 'M6 5v14l9-7zM16 5h2v14h-2z',
  end: 'M4 5v14l10-7zM16 5h2v14h-2z',
};

// onNext replaces a forward step (used by the predict-the-next-line mode).
export function Controls({ player, onNext, canPlay = true, children }) {
  const { index, playing, speed, setSpeed, toggle, step, seek, last } = player;
  const forward = onNext || (() => step(1));
  const t = useT();

  useEffect(() => {
    const onKey = (e) => {
      if (e.target.closest('input, textarea, select, [contenteditable]') || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === ' ' && !e.target.closest('button, a')) {
        e.preventDefault();
        if (canPlay) toggle();
      } else if (e.key === 'ArrowRight') forward();
      else if (e.key === 'ArrowLeft') step(-1);
      else if (e.key === 'Home' && !e.target.closest('input, select')) seek(0);
      else if (e.key === 'End' && !e.target.closest('input, select')) seek(last);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [toggle, step, forward, canPlay, seek, last]);

  return (
    <div className="controls">
      <div className="controls-buttons">
        <button type="button" className="icon-btn" onClick={() => seek(0)} disabled={index === 0} aria-label={t('ctl.first')}>
          <Icon d={ICONS.start} />
        </button>
        <button type="button" className="icon-btn" onClick={() => step(-1)} disabled={index === 0} aria-label={t('ctl.prev')}>
          <Icon d={ICONS.back} />
        </button>
        <button type="button" className="icon-btn is-primary" onClick={toggle} aria-label={playing ? t('ctl.pause') : t('ctl.play')} disabled={last === 0 || !canPlay}>
          <Icon d={playing ? ICONS.pause : ICONS.play} />
        </button>
        <button type="button" className="icon-btn" onClick={forward} disabled={index === last} aria-label={t('ctl.next')}>
          <Icon d={ICONS.forward} />
        </button>
        <button type="button" className="icon-btn" onClick={() => seek(last)} disabled={index === last} aria-label={t('ctl.last')}>
          <Icon d={ICONS.end} />
        </button>
      </div>
      <input
        className="scrubber"
        type="range"
        min={0}
        max={last}
        value={index}
        onChange={(e) => seek(Number(e.target.value))}
        aria-label={t('ctl.step')}
        aria-valuetext={t('ctl.stepOf', { i: index + 1, n: last + 1 })}
        style={{ '--progress': `${last ? (index / last) * 100 : 100}%` }}
      />
      <span className="step-count" aria-live="off">
        {t('ctl.stepOf', { i: index + 1, n: last + 1 })}
      </span>
      <label className="speed">
        <span>{t('ctl.speed')}</span>
        <select value={speed} onChange={(e) => setSpeed(Number(e.target.value))}>
          {SPEEDS.map((s) => (
            <option key={s} value={s}>
              {s}×
            </option>
          ))}
        </select>
      </label>
      {children}
    </div>
  );
}
