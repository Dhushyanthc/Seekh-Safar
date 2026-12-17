import { PlayIcon } from './icons';

/** Finish: WhatsApp share, reminder and the next video (picked by where the user got stuck). */
export default function FinishCard({
  reminder,
  next,
  onShare,
  onRemind,
}: {
  reminder: boolean;
  next: { title: string; why: string };
  onShare: () => void;
  onRemind: () => void;
}) {
  return (
    <>
      <div className="grid grid-cols-2 gap-1.5 pt-0.5">
        <button
          type="button"
          onClick={onShare}
          className="min-h-11 rounded-xl border-none bg-primary text-xs font-bold text-white"
        >
          WhatsApp pe
        </button>
        <button
          type="button"
          onClick={onRemind}
          aria-pressed={reminder}
          className="min-h-11 rounded-xl border-[1.5px] border-line-strong text-xs font-bold text-[#5B12B0]"
          style={{ background: reminder ? '#F2E8FD' : '#fff' }}
        >
          {reminder ? 'Yaad dilayenge' : 'Yaad dilao'}
        </button>
      </div>
      <div className="flex items-center gap-2 rounded-xl bg-soft-2 p-2">
        <span className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full bg-[#E4D2FA] text-[#5B12B0]">
          <PlayIcon size={12} />
        </span>
        <span className="flex flex-col gap-px">
          <span className="text-[12.5px] leading-[1.3] font-bold">{next.title}</span>
          <span className="text-[11px] text-muted">{next.why}</span>
        </span>
      </div>
    </>
  );
}
