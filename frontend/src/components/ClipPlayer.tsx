// The lesson video at the top: plays with subtitles, freezes on "Video pura hua", plays the creator's own clip
// on a wrong path, and shrinks to a 62 px bar in full-road mode. Simulated (poster + subtitles) unless
// VITE_LESSON_VIDEO_URL points at a real MP4.
import { useEffect, useRef, useState } from 'react';
import cuesFile from '../data/seed/cues.json';
import { useCoachState, useEngine } from '../flow/useCoach';
import { VIDEO_MS } from '../flow/engine';
import { fmtT } from '../story/format';
import { LESSON_VIDEO_URL } from '../config';
import { ForkIcon, FullIcon, PotIcon } from './icons';

const CUES = cuesFile.cues as [number, number, string][];
const cueAt = (t: number) => CUES.find((c) => t >= c[0] && t < c[1])?.[2] ?? '';

export default function ClipPlayer() {
  const e = useEngine();
  const s = useCoachState();
  const vid = s.phase === 'video';
  const clip = s.phase === 'coach' && !!s.clip;
  const small = s.phase === 'coach' && s.full && !clip;
  const sub = vid ? cueAt(s.vt) : clip && s.clip ? cueAt(s.clip.t) : '';
  const prog = vid
    ? (s.vt / VIDEO_MS) * 100
    : clip && s.clip
      ? ((s.clip.t - s.clip.from) / (s.clip.to - s.clip.from)) * 100
      : 100;
  const cur = e.stops[s.cur];
  const clipLabel = cur && cur.kind === 'decision' ? cur.clipLabel : '';
  const ref = useRef<HTMLVideoElement>(null);
  const [broken, setBroken] = useState(false);
  const real = !!LESSON_VIDEO_URL && !broken;

  // real video: follow the engine (play the lesson, or seek to the clip)
  const clipFrom = s.clip?.from;
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    if (vid) {
      v.currentTime = 0;
      v.play().catch(() => {
        // autoplay with sound was blocked: start muted (Aman's voice unlocks on the first tap anyway)
        v.muted = true;
        void v.play().catch(() => undefined);
      });
    } else if (clipFrom != null) {
      v.currentTime = clipFrom / 1000;
      void v.play().catch(() => undefined);
    } else v.pause();
  }, [vid, clipFrom]);

  return (
    <div
      className="relative flex shrink-0 items-center justify-center overflow-hidden bg-video"
      style={{ height: small ? 62 : 214, transition: 'height .4s cubic-bezier(.2,.8,.2,1)' }}
    >
      {real && !small ? (
        <video
          ref={ref}
          src={LESSON_VIDEO_URL}
          playsInline
          muted={!s.sound}
          className="absolute inset-0 h-full w-full object-cover"
          onTimeUpdate={(ev) => e.videoTime(ev.currentTarget.currentTime * 1000)}
          onEnded={() => vid && e.startCoach()}
          onError={() => {
            setBroken(true);
            e.videoFailed();
          }}
        />
      ) : null}
      {!small && !real ? <PotIcon /> : null}
      {small ? (
        <button
          type="button"
          onClick={() => e.toggleFull()}
          aria-label="Video wapas bada karo"
          className="absolute inset-x-0 top-0 bottom-[6px] flex items-center gap-2.5 border-none bg-transparent px-3.5 text-left text-white"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-[#2A1E16]">
            <ForkIcon size={20} />
          </span>
          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="truncate text-[13px] font-bold">Ghar Se Food Business Kaise Shuru Karein?</span>
            <span className="text-[11.5px] text-[#CDBFDD]">Video pura hua · bada karne ke liye dabao</span>
          </span>
          <FullIcon full={false} />
        </button>
      ) : null}
      {vid ? (
        <>
          <span className="absolute top-3 left-3.5 rounded-full bg-black/45 px-2.5 py-1 text-xs font-bold text-white">
            {fmtT(s.vt)} / 3:00
          </span>
          <button
            type="button"
            onClick={() => e.startCoach()}
            className="absolute top-2 right-2.5 flex h-11 items-center gap-1.5 rounded-full border-none bg-white/90 px-3.5 text-[13px] font-bold text-text"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M5 5v14l9-7zM14 5v14l9-7z" fill="currentColor" />
            </svg>
            Skip
          </button>
        </>
      ) : null}
      {clip ? (
        <>
          <div className="absolute inset-0 bg-[rgba(10,6,4,.3)]" />
          <span className="absolute top-3 left-3.5 flex items-center gap-1.5 rounded-full bg-primary px-2.5 py-[5px] text-xs font-bold text-white">
            <span className="live h-[7px] w-[7px] rounded-full bg-white" />
            Video · {clipLabel}
          </span>
          <button
            type="button"
            onClick={() => e.stopClip()}
            className="absolute top-2 right-2.5 h-11 rounded-full border-none bg-white/90 px-3.5 text-[13px] font-bold text-text"
          >
            Clip roko
          </button>
        </>
      ) : null}
      {!vid && !clip && !small ? (
        <span className="absolute top-3 left-3.5 rounded-full bg-white/15 px-2.5 py-[5px] text-xs font-bold text-white">
          Video pura hua
        </span>
      ) : null}
      {sub ? (
        <p
          className="absolute right-5 bottom-[26px] left-5 m-0 text-center text-[15px] leading-[1.35] text-white"
          style={{ fontFamily: "Georgia, 'Times New Roman', serif", textShadow: '0 1px 3px #000' }}
          aria-live="polite"
        >
          {sub}
        </p>
      ) : null}
      {!small ? (
        <div className="absolute right-4 bottom-1.5 left-4 h-[3px] rounded bg-white/30">
          <div className="h-[3px] rounded bg-white" style={{ width: `${prog.toFixed(1)}%` }} />
        </div>
      ) : null}
    </div>
  );
}
