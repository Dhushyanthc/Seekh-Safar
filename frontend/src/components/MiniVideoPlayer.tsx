import { useEffect, useRef } from 'react';
import { useCoachState, useEngine } from '../flow/useCoach';
import type { FilmPlayer } from '../flow/types';
import type { DecisionStop } from '../story/types';
import ScenePieces from './LazyScenePieces';
import { CloseIcon, SoundIcon } from './icons';

/** The 4-scene mini-video overlay. Scenes last as long as their narration; tap for the next scene. */
export default function MiniVideoPlayer({ top }: { top: number }) {
  const m = useCoachState().mv;
  return m ? <Player top={top} m={m} /> : null;
}

function Player({ top, m }: { top: number; m: FilmPlayer }) {
  const e = useEngine();
  const s = useCoachState();
  const closeRef = useRef<HTMLButtonElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const fid = m.fid;
  // a dialog: focus moves in and stays in (Tab cycles), Escape closes it, focus goes back to the film's card
  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') return e.closeFilm();
      if (ev.key !== 'Tab' || !boxRef.current) return;
      const all = [...boxRef.current.querySelectorAll<HTMLElement>('button:not([disabled])')];
      const first = all[0];
      const last = all[all.length - 1];
      if (!first || !last) return;
      const inside = boxRef.current.contains(document.activeElement);
      if (ev.shiftKey && (document.activeElement === first || !inside)) {
        ev.preventDefault();
        last.focus();
      } else if (!ev.shiftKey && (document.activeElement === last || !inside)) {
        ev.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      // the button that opened the film is gone by now: go to the film's card, or the coach screen
      const card = document.querySelector<HTMLElement>(`[data-film="${fid}"]:not([disabled])`);
      (card ?? document.querySelector<HTMLElement>('[data-phase]'))?.focus();
    };
  }, [e, fid]);
  const q = e.stops.find((z) => z.id === m.fid.slice(0, 2)) as DecisionStop;
  const o = q.opts.find((z) => z.key === m.fid.slice(2))!;
  const sc = e.films[m.fid][m.i]!;
  const inf = s.ideas[m.fid];
  const ab = m.i % 2 ? 'B' : 'A';
  return (
    <div
      className="expand absolute right-0 bottom-0 left-0 z-[5] box-border flex flex-col gap-2.5 bg-[#140D1F] px-3.5 pt-3 pb-[18px]"
      style={{ top }}
      ref={boxRef}
      role="dialog"
      aria-modal="true"
      aria-label="Raaste ka video"
    >
      <div className="flex gap-1">
        {[0, 1, 2, 3].map((j) => (
          <div key={j} className="h-1 flex-1 overflow-hidden rounded bg-white/20">
            <div
              className="h-1 bg-white"
              style={{
                width:
                  j < m.i || m.end
                    ? '100%'
                    : j > m.i
                      ? '0%'
                      : `${((m.t / (m.dur || 2500)) * 100).toFixed(1)}%`,
              }}
            />
          </div>
        ))}
      </div>
      <div className="flex items-center gap-2.5">
        <span className="rounded-full bg-primary px-2.5 py-1 text-[11.5px] font-extrabold whitespace-nowrap text-white">
          Raasta {o.key}
        </span>
        <p className="m-0 min-w-0 flex-1 text-[15px] leading-[1.25] font-extrabold text-white">
          {inf ? `Aapka idea: ${inf.short}` : `Agar: ${o.short}`}
        </p>
        <button
          type="button"
          onClick={() => e.toggleSound()}
          aria-label={s.sound ? 'Awaaz band karo' : 'Awaaz chalu karo'}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-none bg-white/10 text-white"
        >
          <SoundIcon on={s.sound} size={17} />
        </button>
        <button
          type="button"
          ref={closeRef}
          onClick={() => e.closeFilm()}
          aria-label="Video band karo"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-none bg-white/10 text-white"
        >
          <CloseIcon size={16} />
        </button>
      </div>
      <div className="flex min-h-0 flex-1 flex-col justify-center gap-3">
        <div
          className="relative mx-auto shrink-0 overflow-hidden rounded-[18px]"
          style={{ width: 346, maxWidth: '100%', aspectRatio: '346 / 231', background: sc.bg }}
        >
          <div
            className="h-full w-full"
            style={{
              transformOrigin: '50% 60%',
              animation: `kb${ab} ${(m.dur / 1000 + 0.8).toFixed(1)}s ease-out both`,
            }}
          >
            <div
              className="relative"
              style={{ width: 360, height: 240, transform: 'scale(.9611)', transformOrigin: '0 0' }}
            >
              <ScenePieces props={sc.props} live frame={m.i} />
            </div>
          </div>
          <button
            type="button"
            onClick={() => e.stepFilm(-1)}
            aria-label="Pichla scene"
            className="absolute top-0 bottom-0 left-0 w-[35%] border-none bg-transparent"
          />
          <button
            type="button"
            onClick={() => e.stepFilm(1)}
            aria-label="Agla scene"
            className="absolute top-0 right-0 bottom-0 w-[65%] border-none bg-transparent"
          />
          {m.end ? (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[rgba(20,13,31,.5)]">
              <div
                className="stamp box-border flex h-32 w-32 items-center justify-center rounded-full bg-[rgba(20,13,31,.65)]"
                style={{
                  border: `7px solid ${o.ok ? '#3DDC97' : '#FF6B5E'}`,
                  color: o.ok ? '#3DDC97' : '#FF6B5E',
                }}
              >
                <svg
                  width="60"
                  height="60"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d={o.ok ? 'M5 12.5l4.5 4.5L19 7.5' : 'M6 6l12 12M18 6L6 18'} />
                </svg>
              </div>
            </div>
          ) : null}
        </div>
        <p
          key={`${m.fid}-${m.i}`}
          className="m-0 min-h-[52px] text-center text-lg leading-[1.4] font-bold text-white"
          style={{ textWrap: 'balance', animation: `sub${ab} .45s ease both` }}
          aria-live="polite"
        >
          {sc.sub}
        </p>
        {m.end ? (
          <p
            className="pop m-0 text-center text-base font-extrabold"
            style={{ color: o.ok ? '#3DDC97' : '#FF8A7A' }}
          >
            {o.ok ? 'Ye raasta: kaam bana' : 'Ye raasta: nuksaan'}
          </p>
        ) : null}
      </div>
      <div className="flex flex-col gap-2">
        <p className="m-0 rounded-xl bg-white/10 px-3 py-2.5 text-[13px] leading-[1.4] text-[#E9DEFA]">
          {inf ? `Aapne kaha: “${inf.said}”` : `Aapka raasta: “${o.label}”`}
        </p>
        <p className="m-0 flex justify-between gap-2 text-xs text-[#A99BBE]">
          <span>Scene {m.i + 1}/4 · awaaz ke saath subtitle</span>
          <span>Tap: agla ›</span>
        </p>
      </div>
    </div>
  );
}
