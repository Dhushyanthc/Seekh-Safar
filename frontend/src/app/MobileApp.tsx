import { useEffect, useMemo } from 'react';
import { runDemo } from '../flow/demo';
import { CoachContext } from '../flow/useCoach';
import CoachScreen from './CoachScreen';
import { useCoachEngine } from './useCoachEngine';

/** `/?demo=1` or `/?demo=2` plays a scripted user on the phone screen (phrase chips on), for demos and e2e. */
function demoUser(): 1 | 2 | null {
  const d = new URLSearchParams(window.location.search).get('demo');
  return d === '1' ? 1 : d === '2' ? 2 : null;
}

/** Route "/": the phone screen only, full width (360–430 px). */
export default function MobileApp() {
  const { engine, tiles } = useCoachEngine();
  const demo = useMemo(demoUser, []);
  useEffect(() => {
    if (demo) return runDemo(engine, demo);
    engine.playVideo();
  }, [engine, demo]);
  return (
    <CoachContext.Provider value={engine}>
      <div className="mx-auto h-dvh w-full max-w-[430px]">
        <CoachScreen tiles={tiles} showChips={!!demo} />
      </div>
    </CoachContext.Provider>
  );
}
