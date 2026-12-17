import type { DecisionStop } from '../story/types';
import { MicIcon } from './icons';

/** Paths A/B/C as rows with letter badges, plus "Kuch aur? Apna idea bolo". Tried paths are struck through. */
export default function PathOptions({
  stop,
  tried,
  onPick,
  onMic,
}: {
  stop: DecisionStop;
  tried: number[];
  onPick: (j: number) => void;
  onMic: () => void;
}) {
  return (
    <div className="rise flex flex-col gap-1.5">
      {stop.opts.map((o, j) => {
        const t = tried.includes(j);
        return (
          <button
            key={o.key}
            type="button"
            onClick={() => !t && onPick(j)}
            aria-disabled={t}
            aria-label={t ? `Raasta ${o.key}, dekh liya: ${o.label}` : `Raasta ${o.key}: ${o.label}`}
            className="flex min-h-11 items-center gap-2 rounded-[14px] bg-white px-2.5 py-[7px] text-left text-[13px] leading-[1.3] font-bold text-ink"
            style={{ border: `1.5px solid ${t ? '#ECE6F3' : '#CDB2F4'}`, opacity: t ? 0.5 : 1 }}
          >
            <span
              className="flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full text-xs font-extrabold"
              style={{ background: t ? '#FDE9E6' : '#F2E8FD', color: t ? '#A11B12' : '#6A16D0' }}
            >
              {t ? '✗' : o.key}
            </span>
            <span style={{ textDecoration: t ? 'line-through' : 'none' }}>{o.label}</span>
          </button>
        );
      })}
      <button
        type="button"
        onClick={onMic}
        className="flex min-h-11 items-center justify-center gap-2 rounded-[14px] border-[1.5px] border-dashed border-[#B57BF5] bg-soft-3 px-3 py-1.5 text-[13px] font-bold text-[#5B12B0]"
      >
        <MicIcon />
        Kuch aur? Apna idea bolo
      </button>
    </div>
  );
}
