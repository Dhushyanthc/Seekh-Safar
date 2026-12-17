import type { Tile } from '../flow/tiles';
import { MicIcon } from './icons';

const ICONS: Record<string, JSX.Element> = {
  biryani: (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="#B5520C"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M3 11h18M5 11v3a6 6 0 0 0 6 6h2a6 6 0 0 0 6-6v-3" fill="#F6D7AE" />
      <path d="M9 7.5c0-1.2 1.2-1.6 1.2-3M14 7.5c0-1.2 1.2-1.6 1.2-3" />
    </svg>
  ),
  snacks: (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="#B86E00"
      strokeWidth="2"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 4L21 19H3z" fill="#F6E1B5" />
      <path d="M8 15h8" strokeLinecap="round" />
    </svg>
  ),
  mithai: (
    <svg width="20" height="20" viewBox="0 0 24 24" stroke="#B86E00" strokeWidth="1.6" aria-hidden="true">
      <circle cx="8" cy="15" r="4" fill="#F9C96A" />
      <circle cx="16" cy="15" r="4" fill="#F9C96A" />
      <circle cx="12" cy="8.5" r="4" fill="#FBD98C" />
    </svg>
  ),
};

const tileBtn = 'flex min-h-12 items-center gap-2 rounded-[14px] px-2.5 py-1.5 text-sm font-extrabold';

export default function DishTiles({
  tiles,
  onPick,
  onMic,
}: {
  tiles: Tile[];
  onPick: (id: string) => void;
  onMic: () => void;
}) {
  return (
    <div className="rise grid grid-cols-2 gap-1.5">
      {tiles.map((t) => (
        <button
          key={t.id}
          type="button"
          onClick={() => onPick(t.id)}
          className={`${tileBtn} border-[1.5px] border-line-strong bg-white text-left text-ink`}
        >
          <span className="flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-[9px] bg-[#FFF4E6]">
            {ICONS[t.id] ?? ICONS.biryani}
          </span>
          {t.label}
        </button>
      ))}
      <button
        type="button"
        onClick={onMic}
        aria-label="Kuch aur — apni dish bolo ya likho"
        className={`${tileBtn} justify-center border-[1.5px] border-dashed border-[#B57BF5] bg-soft-3 text-[#5B12B0]`}
      >
        <MicIcon />
        Kuch aur
      </button>
    </div>
  );
}
