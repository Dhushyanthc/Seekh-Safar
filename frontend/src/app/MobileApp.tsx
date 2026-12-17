import { useEffect } from 'react';
import { CoachContext } from '../flow/useCoach';
import CoachScreen from './CoachScreen';
import { useCoachEngine } from './useCoachEngine';

/** Route "/": the phone screen only, full width (360–430 px). */
export default function MobileApp() {
  const { engine, tiles } = useCoachEngine();
  useEffect(() => engine.playVideo(), [engine]);
  return (
    <CoachContext.Provider value={engine}>
      <div className="mx-auto h-dvh w-full max-w-[430px]">
        <CoachScreen tiles={tiles} showChips={false} />
      </div>
    </CoachContext.Provider>
  );
}
