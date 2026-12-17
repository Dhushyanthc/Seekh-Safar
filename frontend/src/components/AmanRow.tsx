import { useCoachState, useEngine } from '../flow/useCoach';
import type { Tile } from '../flow/tiles';
import Aman from './Aman';
import DishTiles from './DishTiles';
import IdeaMic, { Heard } from './IdeaMic';
import PathOptions from './PathOptions';
import SpeechBubble from './SpeechBubble';
import { Equaliser, PlayIcon } from './icons';

const primaryBtn =
  'rise flex min-h-11 items-center justify-center gap-2 rounded-[14px] border-none bg-primary px-3 py-2 text-[13.5px] font-bold text-white';

/** Aman + his line + the answer tray. Every button waits until Aman stops talking. */
export default function AmanRow({ tiles, showChips }: { tiles: Tile[]; showChips: boolean }) {
  const e = useEngine();
  const s = useCoachState();
  const p = e.stops[s.cur];
  const dec = p && p.kind === 'decision' ? p : null;
  const free = !s.busy;
  const tried = dec ? (s.tries[dec.id] ?? []) : [];
  const listening = s.mode === 'listen' && s.mic && s.mic.stage !== 'heard';
  const phrases = !showChips
    ? []
    : s.micFor === 'dish'
      ? ['Main ghar pe dosa banata hoon']
      : dec && (dec.id === 'p1' || dec.id === 'p3')
        ? e.story.ideas[dec.id].filter((d) => !tried.includes(d.maps)).map((d) => d.said)
        : [];
  const waiting = s.busy && ['ask', 'again', 'film', 'dish'].includes(s.mode ?? '');

  return (
    <div className="relative flex shrink-0 gap-2.5 border-b border-[#ECE4F7] bg-[linear-gradient(180deg,#F7F2FE,#F1E8FD)] pt-2.5 pr-3 pb-3 pl-0.5">
      <button
        type="button"
        onClick={() => e.replay()}
        aria-label="Aman ko dobara suno"
        className="enter relative h-[178px] w-[136px] shrink-0 self-end border-none bg-transparent p-0"
      >
        <Aman expr={s.expr} talking={s.speaking} />
        <span className="absolute bottom-1 left-0.5 flex items-center gap-1 rounded-full border border-[#E2D4F6] bg-white px-2 py-[3px] text-[11px] font-bold text-[#5B12B0]">
          <svg width="11" height="11" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor" />
          </svg>
          Suno
        </span>
      </button>
      <div className="flex min-w-0 flex-1 flex-col gap-2 pt-0.5" data-testid="tray">
        {s.bubble ? <SpeechBubble tag={s.bubTag} text={s.bubble} talking={s.speaking} seq={s.seq} /> : null}
        {s.mode === 'dish' && free ? (
          <DishTiles tiles={tiles} onPick={(id) => void e.pickDish(id, 'tile')} onMic={() => e.openMic()} />
        ) : null}
        {s.mode === 'ask' && free && dec ? (
          <PathOptions
            stop={dec}
            tried={tried}
            onPick={(j) => e.choose(s.cur, j)}
            onMic={() => e.openMic()}
          />
        ) : null}
        {listening && s.mic ? (
          <IdeaMic
            mic={s.mic}
            phrases={phrases}
            onAnswer={(t, m) => void e.answer(t, m)}
            onClose={() => e.closeMic()}
            placeholder={s.micFor === 'dish' ? 'Jaise: main dosa banata hoon' : 'Apna idea likho…'}
            transcribe={e.opts.transcribe}
          />
        ) : null}
        {s.mic?.stage === 'heard' && s.mic.text ? <Heard text={s.mic.text} what={s.mic.what ?? ''} /> : null}
        {s.mode === 'film' && !s.mv && free ? (
          <button type="button" onClick={() => e.openFilm(s.filmCur)} className={primaryBtn}>
            <PlayIcon />
            Raaste ka video dekho
          </button>
        ) : null}
        {s.mode === 'again' && free && dec ? (
          <div className="rise flex flex-col gap-1.5">
            {!s.tagged[dec.id] ? (
              <>
                <button type="button" onClick={() => e.playTag()} className={primaryBtn.replace('rise ', '')}>
                  <PlayIcon size={12} />
                  Video {dec.clipLabel} dekho
                </button>
                <button
                  type="button"
                  onClick={() => e.otherPath()}
                  className="min-h-11 rounded-[14px] border-[1.5px] border-line-strong bg-white px-3 py-1.5 text-[13px] font-bold text-[#5B12B0]"
                >
                  Doosra raasta chuno
                </button>
              </>
            ) : (
              <button type="button" onClick={() => e.otherPath()} className={primaryBtn.replace('rise ', '')}>
                Doosra raasta chuno
              </button>
            )}
            <button
              type="button"
              onClick={() => e.endRoad()}
              className="min-h-11 border-none bg-transparent text-[13px] font-bold text-muted underline"
            >
              Raasta yahin khatam karo
            </button>
          </div>
        ) : null}
        {waiting ? (
          <p className="pop m-0 flex items-center gap-2 px-1 py-1.5 text-[12.5px] font-bold text-[#6A16D0]">
            <Equaliser />
            Aman ki baat poori hone do…
          </p>
        ) : null}
        {s.mode === 'done' && free ? (
          <button
            type="button"
            onClick={() => e.explore()}
            className={`${primaryBtn} min-h-12 text-sm font-extrabold`}
          >
            <PlayIcon />
            Aur videos dekho
          </button>
        ) : null}
        {(s.mode === 'say' || s.mode === 'result') && !s.mv && free ? (
          <button
            type="button"
            onClick={() => e.nextNow()}
            className="min-h-11 self-end rounded-full border-[1.5px] border-line-strong bg-white px-4 py-1.5 text-[13px] font-bold text-[#5B12B0]"
          >
            Aage ›
          </button>
        ) : null}
      </div>
    </div>
  );
}
