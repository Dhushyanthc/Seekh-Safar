import { buildRoad } from '../flow/road';
import { useCoachState, useEngine } from '../flow/useCoach';
import RoadCard from './RoadCard';

/** The vertical zig-zag road: newest card at the bottom, scroll anchored to it. */
export default function StoryRoad() {
  const e = useEngine();
  const s = useCoachState();
  const road = buildRoad(s, e.stops, e.films, e.profile.name, e.missed());
  return (
    <div
      className="road flex min-h-0 flex-1 flex-col-reverse overflow-y-auto bg-[#FCFBFE]"
      aria-label="Aapka safar road"
    >
      <div className="box-border flex min-h-full shrink-0 flex-col px-3.5 pt-2 pb-[18px]">
        {road.map((r) =>
          r.kind === 'start' ? (
            <div key={r.key} className="flex pt-1">
              <div className="flex w-[68%] justify-center">
                <span className="flex items-center gap-1.5 rounded-full bg-[#1E1726] px-3 py-1.5 text-xs font-bold text-white">
                  <svg width="12" height="12" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      d="M5 3v18M5 4h12l-3 4 3 4H5"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.4"
                      strokeLinejoin="round"
                    />
                  </svg>
                  {r.title}
                </span>
              </div>
            </div>
          ) : (
            <RoadCard
              key={r.key}
              r={r}
              onOpen={(fid) => e.openFilm(fid)}
              reminder={s.reminder}
              onShare={() => e.showToast('Prototype: yahan WhatsApp share khulega.')}
              onRemind={() => e.toggleReminder()}
            />
          ),
        )}
      </div>
    </div>
  );
}
