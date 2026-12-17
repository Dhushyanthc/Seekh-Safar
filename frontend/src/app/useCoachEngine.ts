import { useEffect, useState } from 'react';
import { Api } from '../api/client';
import { SessionSync } from '../api/session';
import { API_BASE_URL, LESSON_VIDEO_URL, VIDEO_ID } from '../config';
import { SEED_COUNTS, SEED_DISHES, SEED_PROFILES } from '../data/seed';
import { CoachEngine } from '../flow/engine';
import { offlineResolver } from '../flow/offline';
import { remoteResolver } from '../flow/remote';
import { rankTiles, tileLabel, type Tile } from '../flow/tiles';
import type { NotebookEvent } from '../flow/types';
import { unlockAudioOnFirstTap } from '../voice/tts';

export interface CoachSetup {
  engine: CoachEngine;
  tiles: Tile[];
  /** Present when the backend answered: events are stored there and the creator report comes from it. */
  sync: SessionSync | null;
}

/** Lines already fetched from Sarvam, as object URLs (the backend also caches them on disk). */
function sarvamVoice(api: Api) {
  const urls = new Map<string, Promise<string | null>>();
  let dead = false;
  const release = () => {
    dead = true;
    urls.forEach((u) => void u.then((x) => x && URL.revokeObjectURL(x)));
    urls.clear();
  };
  const source = (hi: string): Promise<string | null> => {
    if (dead) return Promise.resolve(null);
    let u = urls.get(hi);
    if (!u) {
      u = api
        .tts(hi)
        .then((b) => {
          if (dead) return null; // arrived after the screen went away
          return URL.createObjectURL(b);
        })
        .catch(() => {
          urls.delete(hi);
          return null;
        });
      urls.set(hi, u);
    }
    return u;
  };
  return { source, release };
}

/**
 * One engine per screen. It starts offline (seed counts → tiles, keyword matcher, seed stories, browser voice);
 * when VITE_API_BASE_URL answers, the backend takes over mapping, stories, tiles, the notebook and the voice.
 */
export function useCoachEngine(): CoachSetup {
  const [setup, setSetup] = useState<CoachSetup>(() => {
    const { ids, mostTold } = rankTiles(SEED_COUNTS, SEED_DISHES);
    const engine = new CoachEngine({
      resolver: offlineResolver(ids),
      defaultProfile: SEED_PROFILES[mostTold]!,
      mostTold,
      tiles: ids,
      realVideo: !!LESSON_VIDEO_URL,
    });
    const tiles = ids.map((id) => ({ id, label: tileLabel(id, SEED_PROFILES[id]!.name) }));
    return { engine, tiles, sync: null };
  });

  useEffect(() => {
    const { engine } = setup;
    engine.revive();
    unlockAudioOnFirstTap();
    return () => engine.dispose();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per engine
  }, [setup.engine]);

  useEffect(() => {
    if (!API_BASE_URL) return;
    let live = true;
    const api = new Api(API_BASE_URL, VIDEO_ID);
    const { engine } = setup;
    // events from before the backend answers are kept and sent once it does
    const early: NotebookEvent[] = [];
    engine.opts.onEvent = (e) => early.push(e);
    let sync: SessionSync | null = null;
    let voice: ReturnType<typeof sarvamVoice> | null = null;
    void (async () => {
      const health = await api.health().catch(() => null);
      if (!live) return;
      if (!health?.ok) {
        engine.opts.onEvent = undefined; // offline mode stays
        return;
      }
      const offline = offlineResolver(engine.opts.tiles);
      engine.setResolver(remoteResolver(api, offline, () => engine.opts.mostTold));
      const s = new SessionSync(api);
      sync = s;
      engine.opts.onEvent = (e) => s.push(e);
      early.splice(0).forEach((e) => s.push(e));
      if (health.voice === 'sarvam') {
        voice = sarvamVoice(api);
        engine.opts.transcribe = (b) => api.stt(b);
        engine.setVoice(voice.source);
      }
      const t = await api.tiles().catch(() => null);
      if (!live) return;
      if (t?.tiles.length)
        engine.setTiles(
          t.tiles.map((x) => x.id),
          t.most_told,
        );
      setSetup((prev) => ({ ...prev, sync: s, tiles: t?.tiles.length ? t.tiles : prev.tiles }));
    })();
    return () => {
      live = false;
      sync?.stop();
      voice?.release();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per engine
  }, [setup.engine]);

  return setup;
}
