import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SEED_PROFILES } from '../data/seed';
import { offlineResolver } from '../flow/offline';
import { remoteResolver } from '../flow/remote';
import { Talker } from '../voice/tts';
import { Api, ApiError, type DishMapOut } from './client';
import { SessionSync } from './session';

const offline = offlineResolver(['biryani', 'snacks', 'mithai']);

function fakeApi(over: Partial<Api>): Api {
  return Object.assign(Object.create(Api.prototype) as Api, over);
}

describe('remote resolver', () => {
  it('uses the AI mapping and its name before the story exists', async () => {
    const out: DishMapOut = {
      is_food: true,
      dish_id: 'rajma-chawal',
      name: 'Rajma chawal',
      region_label: 'North India',
      category: 'meals_tiffin',
      cached: false,
      provider: 'openai',
    };
    const api = fakeApi({
      mapDish: async () => out,
      story: async () => {
        throw new ApiError(404, 'no story yet');
      },
    });
    const r = remoteResolver(api, offline, () => 'biryani');
    const m = await r.mapDish('Main ghar pe rajma chawal banata hoon', 'voice');
    expect(m).toMatchObject({
      dish_id: 'rajma-chawal',
      cached: false,
      name: 'Rajma chawal',
      provider: 'openai',
    });
    // the new story is still being written: the nearest seed story stands in, marked as such
    const p = await r.loadProfile('rajma-chawal');
    expect(p?.source).toBe('category');
    expect(p?.profile.id).toBe('biryani');
  });

  it('seed stories load without the network; network errors fall back to offline matching', async () => {
    const boom = async () => {
      throw new TypeError('network down');
    };
    const api = fakeApi({ mapDish: boom, mapIdea: boom, story: boom });
    const r = remoteResolver(api, offline, () => 'biryani');
    expect((await r.loadProfile('dosa'))?.profile).toBe(SEED_PROFILES.dosa);
    expect((await r.mapDish('Main ghar pe dosa banata hoon', 'voice')).provider).toBe('offline');
    const idea = await r.mapIdea({
      dishId: 'biryani',
      stop: 'p1',
      tried: [],
      text: '8–10 dabbe karke padosiyon se review lete hain',
      inputMode: 'voice',
    });
    expect(idea).toMatchObject({ maps_to: 'A', quantity: 9, quantity_text: '8–10', provider: 'offline' });
  });
});

describe('session sync', () => {
  it('streams events in order, finishes once and starts a new session for the next run', async () => {
    const calls: string[] = [];
    let n = 0;
    const api = fakeApi({
      createSession: async () => ({ session_id: `s_${++n}` }),
      events: async (sid, ev) => {
        calls.push(`${sid}:${ev[0]!.step}`);
        return { ok: true };
      },
      finish: async (sid) => {
        calls.push(`${sid}:FINISH`);
        return {
          notebook: {},
          pending: false,
          report: {
            video_id: 'v',
            updated: '1',
            input: { sessions: 1, window: '' },
            report: { headline: 'h', findings: [], audience: '', suggestion: '', low_data: true },
            provider: 'code',
          },
        };
      },
    });
    const sync = new SessionSync(api);
    const seen: unknown[] = [];
    sync.subscribe(() => seen.push(sync.getReport()));
    sync.push({ t: '0:01', step: 'dish' });
    sync.push({ t: '0:10', step: 'p1' });
    sync.push({ t: '0:20', step: 'finish' });
    sync.push({ t: '0:01', step: 'dish' });
    await vi.waitFor(() => expect(calls.length).toBe(5));
    expect(calls).toEqual(['s_1:dish', 's_1:p1', 's_1:finish', 's_1:FINISH', 's_2:dish']);
    expect(seen).toHaveLength(1);
  });
});

describe('talker with recorded audio', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('a line whose audio is late still finishes on time (late audio is dropped)', async () => {
    const t = new Talker();
    let resolveUrl: (u: string | null) => void = () => undefined;
    t.audioSource = () => new Promise((r) => (resolveUrl = r));
    const hooks = { onStart: vi.fn(), onDone: vi.fn() };
    const est = t.talk('नमस्ते दोस्तों', 'Namaste', true, hooks);
    await vi.advanceTimersByTimeAsync(2500 + 2500 + 10);
    expect(hooks.onStart).toHaveBeenCalledTimes(1); // no browser voice in jsdom → the timer took over
    resolveUrl('blob:late');
    await vi.advanceTimersByTimeAsync(est + 10);
    expect(hooks.onDone).toHaveBeenCalledTimes(1);
  });
});
