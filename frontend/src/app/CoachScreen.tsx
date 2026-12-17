import AmanRow from '../components/AmanRow';
import ClipPlayer from '../components/ClipPlayer';
import CoachHeader from '../components/CoachHeader';
import MiniVideoPlayer from '../components/MiniVideoPlayer';
import StoryRoad from '../components/StoryRoad';
import type { Tile } from '../flow/tiles';
import { useCoachState } from '../flow/useCoach';
import ExploreScreen from './ExploreScreen';

/** The phone screen, top to bottom: video, header, Aman row, story road; the mini-video overlays the road. */
export default function CoachScreen({ tiles, showChips }: { tiles: Tile[]; showChips: boolean }) {
  const s = useCoachState();
  const vidH = s.phase === 'coach' && s.full && !s.clip ? 62 : 214;
  return (
    <div className="relative flex h-full flex-col overflow-hidden bg-white">
      <ClipPlayer />
      {s.phase === 'browse' ? <ExploreScreen /> : null}
      {s.phase === 'coach' ? (
        <>
          <CoachHeader />
          <AmanRow tiles={tiles} showChips={showChips} />
          <StoryRoad />
          <MiniVideoPlayer top={vidH} />
        </>
      ) : null}
      {s.toast ? (
        <p
          role="status"
          className="rise absolute right-4 bottom-[18px] left-4 z-[6] m-0 rounded-[14px] bg-[#1E1726] px-4 py-3.5 text-sm font-medium text-white"
        >
          {s.toast}
        </p>
      ) : null}
    </div>
  );
}
