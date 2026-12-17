import { useEffect, useState } from 'react';
import { SEED_COUNTS, SEED_DISHES, SEED_PROFILES } from '../data/seed';
import { CoachEngine } from '../flow/engine';
import { offlineResolver } from '../flow/offline';
import { rankTiles, tileLabel, type Tile } from '../flow/tiles';
import { unlockAudioOnFirstTap } from '../voice/tts';
import { LESSON_VIDEO_URL } from '../config';

export interface CoachSetup {
  engine: CoachEngine;
  tiles: Tile[];
}

/** One engine per screen. Phase 2: offline (seed counts → tiles, keyword matcher, seed stories). */
export function useCoachEngine(): CoachSetup {
  const [setup] = useState<CoachSetup>(() => {
    const { ids, mostTold } = rankTiles(SEED_COUNTS, SEED_DISHES);
    const engine = new CoachEngine({
      resolver: offlineResolver(ids),
      defaultProfile: SEED_PROFILES[mostTold]!,
      mostTold,
      tiles: ids,
      realVideo: !!LESSON_VIDEO_URL,
    });
    const tiles = ids.map((id) => ({ id, label: tileLabel(id, SEED_PROFILES[id]!.name) }));
    return { engine, tiles };
  });
  useEffect(() => {
    setup.engine.revive();
    unlockAudioOnFirstTap();
    return () => setup.engine.dispose();
  }, [setup]);
  return setup;
}
