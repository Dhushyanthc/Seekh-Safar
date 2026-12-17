import { useCoachState, useEngine } from '../flow/useCoach';
import { ForkIcon, PlayIcon } from '../components/icons';

const UP_NEXT = [
  { title: 'Menu Kaise Banayein', len: '2 min', bg: '#EFE6FB' },
  { title: 'Swiggy Pe Kab Aana Chahiye?', len: '3 min', bg: '#F6EEDF' },
  { title: 'Pricing Ka Simple Formula', len: '2 min', bg: '#E5F0EA' },
];

/** "Aur videos dekho": the video list screen. */
export default function ExploreScreen() {
  const e = useEngine();
  const s = useCoachState();
  return (
    <div className="flex-1 overflow-y-auto">
      <div className="flex items-center gap-3 px-4 pt-4 pb-3.5">
        <div className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-xl bg-soft-1 text-primary">
          <ForkIcon size={26} />
        </div>
        <div className="flex min-w-0 flex-col gap-1.5">
          <p className="m-0 text-base leading-tight font-bold">Ghar Se Food Business Kaise Shuru Karein?</p>
          <div className="flex items-center gap-2.5">
            <span className="text-sm text-muted">Aman · Business Shuru Karo</span>
            <span className="rounded-full bg-soft-1 px-3 py-1 text-[13px] font-bold text-[#6A16D0]">
              Follow
            </span>
          </div>
        </div>
      </div>
      <div className="mx-4 h-px bg-[#ECEAF1]" />
      <h2 className="mx-4 mt-4 mb-2.5 text-[19px] font-extrabold">Up next</h2>
      <ul className="m-0 flex list-none flex-col gap-3.5 px-4">
        {UP_NEXT.map((u) => (
          <li key={u.title}>
            <button
              type="button"
              onClick={() => e.showToast('Prototype: yahan agla video chalega.')}
              className="flex w-full items-center gap-3 border-none bg-transparent p-0 text-left"
            >
              <span
                className="flex h-[76px] w-16 shrink-0 items-center justify-center rounded-xl text-[#5B12B0]"
                style={{ background: u.bg }}
              >
                <ForkIcon />
              </span>
              <span className="flex flex-1 flex-col gap-1">
                <span className="text-[15px] leading-[1.3] font-bold">{u.title}</span>
                <span className="text-[13px] text-muted">{u.len}</span>
              </span>
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-soft-1 text-[#6A16D0]">
                <PlayIcon size={16} />
              </span>
            </button>
          </li>
        ))}
      </ul>
      {s.saved ? (
        <p className="rise mx-4 mt-[18px] rounded-[14px] bg-soft-1 px-3.5 py-3 text-sm font-semibold text-[#4A0F94]">
          Aapka safar card “Mera Seekhna” mein save hai.
        </p>
      ) : null}
    </div>
  );
}
