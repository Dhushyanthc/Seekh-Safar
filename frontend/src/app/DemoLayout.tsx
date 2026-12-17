import { useEffect, useRef, useSyncExternalStore } from 'react';
import type { SessionSync } from '../api/session';
import CreatorReportCard from '../components/CreatorReportCard';
import NotebookPanel from '../components/NotebookPanel';
import { PlayIcon } from '../components/icons';
import { runDemo } from '../flow/demo';
import { formatNotebook, notebook } from '../flow/notebook';
import { remoteLines, SAMPLE_REPORT_LINES, sessionLine } from '../flow/report';
import { CoachContext, useCoachState, useEngine } from '../flow/useCoach';
import CoachScreen from './CoachScreen';
import { useCoachEngine } from './useCoachEngine';

/** Route "/demo": the phone (390×844) + the live AI notebook + the creator report. */
export default function DemoLayout() {
  const { engine, tiles, sync } = useCoachEngine();
  useEffect(() => engine.playVideo(), [engine]);
  return (
    <CoachContext.Provider value={engine}>
      <DemoBody tiles={tiles} sync={sync} />
    </CoachContext.Provider>
  );
}

const noReport = { subscribe: () => () => undefined, getReport: () => null };

function DemoBody({
  tiles,
  sync,
}: {
  tiles: Parameters<typeof CoachScreen>[0]['tiles'];
  sync: SessionSync | null;
}) {
  const engine = useEngine();
  const s = useCoachState();
  const src = sync ?? noReport;
  const remote = useSyncExternalStore(src.subscribe, src.getReport);
  const sid = sync?.sessionId ?? 's_0142';
  const stopDemo = useRef<(() => void) | null>(null);
  useEffect(() => () => stopDemo.current?.(), []);
  const start = (u: 1 | 2) => {
    stopDemo.current?.();
    stopDemo.current = runDemo(engine, u);
  };
  const restart = () => {
    stopDemo.current?.();
    engine.narrate('');
    engine.playVideo();
  };
  const tilesLine = tiles.map((t) => t.label).join(' · ') + ' (top 3) + Kuch aur';
  const json = formatNotebook(notebook(s, sid, engine.profile, tilesLine));
  const foot = s.report
    ? sync
      ? `Saved: data/runtime/notebooks/${sid}.json · creator report: reports/ghar-se-food-business.json`
      : 'Saved: notebooks/s_0142.json · creator report: reports/ghar-se-food-business.json (offline demo: browser mein)'
    : sync
      ? 'Har tap / bola hua yahan JSON mein judta hai → backend pe save'
      : 'Har tap / bola hua yahan JSON mein judta hai (offline demo)';

  return (
    <div className="box-border flex min-h-screen flex-col gap-5 bg-[#F4F2F8] p-8">
      <header className="flex flex-wrap items-center justify-between gap-6">
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className="m-0 text-[22px] font-extrabold tracking-[-0.02em]">After-video coach · demo</h1>
          <p className="m-0 text-[13px] text-muted">
            Video: “Ghar se food business kaise shuru karein” · Aman · 3 min · sab numbers udaharan (sample)
            hain
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => start(1)}
            className="flex h-11 items-center gap-2 rounded-full border-none bg-primary px-[18px] text-sm font-bold whitespace-nowrap text-white"
          >
            <PlayIcon />
            User 1 · Biryani, samajh gaya
          </button>
          <button
            type="button"
            onClick={() => start(2)}
            className="flex h-11 items-center gap-2 rounded-full border-2 border-primary bg-white px-[18px] text-sm font-bold whitespace-nowrap text-[#5B12B0]"
          >
            <PlayIcon />
            User 2 · Dosa bolkar, ek jagah atka
          </button>
          <button
            type="button"
            onClick={restart}
            className="h-11 rounded-full border border-[#D9D5E2] bg-transparent px-4 text-sm font-semibold whitespace-nowrap text-[#3B3842]"
          >
            Restart
          </button>
        </div>
      </header>
      <div className="flex flex-wrap items-start gap-8">
        <div className="box-border h-[844px] w-[390px] shrink-0 rounded-[48px] bg-[#111014] p-2 shadow-[0_24px_60px_rgba(40,10,80,.22)]">
          <div
            className="relative h-[828px] w-[374px] overflow-hidden rounded-[40px] bg-white"
            data-testid="phone"
          >
            <CoachScreen tiles={tiles} showChips />
          </div>
        </div>
        <div className="flex h-[844px] min-w-[320px] flex-1 flex-col gap-3.5">
          <NotebookPanel json={json} narr={s.narr} foot={foot} />
          {s.report ? (
            <CreatorReportCard
              lines={[
                sessionLine(s, engine.profile),
                ...(remote ? remoteLines(remote) : SAMPLE_REPORT_LINES),
              ]}
              file={'reports/ghar-se-food-business.json' + (remote ? ` · ${remote.provider}` : ' · sample')}
            />
          ) : null}
        </div>
      </div>
    </div>
  );
}
