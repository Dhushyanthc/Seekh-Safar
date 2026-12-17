import { useCoachState, useEngine } from '../flow/useCoach';
import { BackIcon, CloseIcon, FullIcon, SoundIcon } from './icons';

const iconBtn = 'flex h-11 w-11 items-center justify-center rounded-full border-none bg-transparent';

export default function CoachHeader() {
  const e = useEngine();
  const s = useCoachState();
  const P = e.stops;
  const stepIdx = s.mode === 'done' ? P.length : Math.max(0, s.cur);
  return (
    <div className="flex shrink-0 items-center gap-0.5 border-b border-[#EEE8F6] px-1.5 py-1">
      <button
        type="button"
        onClick={() => e.playVideo()}
        aria-label="Video dobara dekho"
        className={`${iconBtn} text-[#3B3842]`}
      >
        <BackIcon />
      </button>
      <div className="flex flex-1 flex-col items-center gap-1">
        <p className="m-0 text-sm font-extrabold">Aapka safar</p>
        <div
          className="flex gap-1"
          role="img"
          aria-label={`Padaav ${Math.min(stepIdx + 1, P.length)} / ${P.length}`}
        >
          {P.map((q, i) => (
            <span
              key={q.id}
              className="h-[5px] rounded-[5px]"
              style={{
                width: i === s.cur && s.mode !== 'done' ? 22 : 12,
                background: i <= stepIdx && s.cur >= 0 ? '#7A1FE0' : '#E4D2FA',
                transition: 'all .3s',
              }}
            />
          ))}
        </div>
      </div>
      <button
        type="button"
        onClick={() => e.toggleFull()}
        aria-label={s.full ? 'Video wapas bada karo' : 'Aman aur road ko poori screen do'}
        className={`${iconBtn} text-[#5B12B0]`}
      >
        <FullIcon full={s.full} />
      </button>
      <button
        type="button"
        onClick={() => e.toggleSound()}
        aria-label={s.sound ? 'Awaaz band karo' : 'Awaaz chalu karo'}
        aria-pressed={!s.sound}
        className={`${iconBtn} text-[#5B12B0]`}
      >
        <SoundIcon on={s.sound} />
      </button>
      <button
        type="button"
        onClick={() => e.close()}
        aria-label="Band karo"
        className={`${iconBtn} text-[#3B3842]`}
      >
        <CloseIcon />
      </button>
    </div>
  );
}
