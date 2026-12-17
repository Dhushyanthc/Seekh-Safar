import type { RoadCard as Card } from '../flow/road';
import { useCoachState, useEngine } from '../flow/useCoach';
import FinishCard from './FinishCard';
import ScenePieces from './LazyScenePieces';
import { PlayIcon } from './icons';

function Curve({ fx, tx, color }: { fx: number; tx: number; color: string }) {
  const d = `M ${fx} 0 C ${fx} 17, ${tx} 17, ${tx} 34`;
  return (
    <svg
      width="100%"
      height="34"
      viewBox="0 0 100 34"
      preserveAspectRatio="none"
      aria-hidden="true"
      className="block shrink-0"
    >
      <path
        d={d}
        fill="none"
        stroke={color}
        strokeWidth="12"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
      <path
        d={d}
        fill="none"
        stroke="#fff"
        strokeWidth="2"
        strokeDasharray="5 6"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

export default function RoadCard({
  r,
  onOpen,
  reminder,
  onShare,
  onRemind,
}: {
  r: Card;
  onOpen: (fid: NonNullable<Card['film']>['fid']) => void;
  reminder: boolean;
  onShare: () => void;
  onRemind: () => void;
}) {
  return (
    <div className={`${r.rewinding ? 'rewindOut' : 'grow'} flex shrink-0 flex-col`}>
      {r.fx !== r.tx ? <Curve fx={r.fx} tx={r.tx} color={r.roadC} /> : null}
      <div className="flex" style={{ justifyContent: r.right ? 'flex-end' : 'flex-start' }}>
        <div
          className={`${r.active ? 'rise glow' : 'rise'} relative box-border flex flex-col gap-1.5 rounded-2xl p-3`}
          style={{ width: r.wide ? '80%' : '68%', border: `1.5px solid ${r.border}`, background: r.bg }}
        >
          <span
            className="absolute -top-2 left-1/2 -ml-2 box-border h-4 w-4 rounded-full border-[3px] border-white"
            style={{ background: r.dotC }}
          />
          {r.rewinding ? (
            <span className="absolute inset-0 z-[2] flex items-center justify-center gap-2 rounded-[15px] bg-[rgba(122,31,224,.82)] text-sm font-extrabold text-white">
              <svg
                className="spin"
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
                <path d="M3 3v5h5" />
              </svg>
              Wapas faisle pe…
            </span>
          ) : null}
          <div className="flex items-center justify-between gap-1.5">
            <span className="text-[10.5px] font-extrabold tracking-[.07em]" style={{ color: r.tagC }}>
              {r.tag}
            </span>
            {r.badge ? (
              <span
                className="rounded-full px-2 py-0.5 text-[11px] font-extrabold whitespace-nowrap"
                style={{ background: r.badge.bg, color: r.badge.fg }}
              >
                {r.badge.text}
              </span>
            ) : null}
          </div>
          {r.film ? <FilmThumb film={r.film} active={r.active} onOpen={onOpen} /> : null}
          <p className="m-0 text-sm leading-[1.3] font-extrabold text-text">{r.title}</p>
          <p className="m-0 text-[13px] leading-[1.42] text-[#4A4656]">{r.line}</p>
          {r.tries.length ? (
            <div className="flex flex-col gap-1">
              {r.tries.map((t) => (
                <p
                  key={t.text}
                  className="m-0 rounded-[10px] px-[9px] py-[5px] text-[12.5px] leading-[1.35] font-bold text-ink"
                  style={{ background: t.bg }}
                >
                  {t.text}
                </p>
              ))}
            </div>
          ) : null}
          {r.bar ? (
            <div className="flex flex-col gap-[5px] pt-0.5">
              <div className="flex h-3.5 gap-0.5 overflow-hidden rounded-[5px]">
                {r.bar.segs.map((g, i) => (
                  <div key={i} className="seg" style={{ width: g.w, background: g.c, animationDelay: g.d }} />
                ))}
              </div>
              <p className="m-0 text-[11.5px] leading-[1.35] text-[#4A4656]">{r.bar.note}</p>
            </div>
          ) : null}
          {r.finish ? (
            <FinishCard reminder={reminder} next={r.finish.next} onShare={onShare} onRemind={onRemind} />
          ) : null}
        </div>
      </div>
    </div>
  );
}

function FilmThumb({
  film,
  active,
  onOpen,
}: {
  film: NonNullable<Card['film']>;
  active: boolean;
  onOpen: Parameters<typeof RoadCard>[0]['onOpen'];
}) {
  const e = useEngine();
  const s = useCoachState();
  const can = e.canOpenFilm(s);
  return (
    <button
      type="button"
      onClick={() => onOpen(film.fid)}
      disabled={!can}
      data-film={film.fid}
      aria-label={film.openLabel}
      className="relative block h-[150px] w-full overflow-hidden rounded-xl border-none p-0 disabled:cursor-default"
      style={{ background: film.thumbBg }}
    >
      <div
        className="absolute top-0 left-1/2 text-left"
        style={{
          width: 360,
          height: 240,
          marginLeft: -112.5,
          transform: 'scale(.625)',
          transformOrigin: '0 0',
        }}
      >
        <ScenePieces props={film.thumb} />
      </div>
      <span
        className="absolute inset-0"
        style={{ background: 'linear-gradient(180deg, rgba(20,10,30,0) 45%, rgba(20,10,30,.5))' }}
      />
      {!film.seen ? (
        <span
          className={`${active ? 'pulse' : ''} absolute top-1/2 left-1/2 -mt-[25px] -ml-[25px] flex h-[50px] w-[50px] items-center justify-center rounded-full bg-[rgba(122,31,224,.94)] text-white`}
        >
          <PlayIcon size={18} />
        </span>
      ) : null}
      <span className="absolute bottom-2 left-2 rounded-full bg-black/55 px-2 py-[3px] text-[11px] font-bold text-white">
        4 scene · 10 sec
      </span>
      {film.seen ? (
        <>
          <span
            className="absolute top-2 right-2 flex h-[34px] w-[34px] items-center justify-center rounded-full text-white"
            style={{ background: film.ok ? '#12A160' : '#D93A2B', transform: 'rotate(-8deg)' }}
            aria-hidden="true"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="3.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d={film.ok ? 'M5 12.5l4.5 4.5L19 7.5' : 'M6 6l12 12M18 6L6 18'} />
            </svg>
          </span>
          <span className="absolute right-2 bottom-2 rounded-full bg-white/90 px-2 py-[3px] text-[11px] font-bold text-ink">
            Dobara dekho
          </span>
        </>
      ) : null}
    </button>
  );
}
