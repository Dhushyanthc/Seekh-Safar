// Typed client for the backend (brief §5). Every call has a timeout; callers fall back to offline code on error.
import type { DishProfile, PathKey } from '../story/types';
import type { InputMode, NotebookEvent } from '../flow/types';

export interface Health {
  ok: boolean;
  llm: { primary: 'openai' | 'none'; backup: 'gemini' | 'none' };
  voice: 'sarvam' | 'none';
}
export interface TilesOut {
  tiles: { id: string; label: string }[];
  most_told: string;
}
export interface DishMapOut {
  is_food: boolean;
  dish_id: string | null;
  name: string;
  region_label: string;
  category: string;
  cached: boolean;
  provider: string;
}
export interface IdeaMapOut {
  maps_to: PathKey | 'none';
  confidence: number;
  user_numbers: {
    quantity: number | null;
    quantity_text: string | null;
    unit: string | null;
    price: number | null;
  };
  provider: string;
}
export interface StoryOut {
  profile: DishProfile;
  source: 'seed' | 'cache' | 'generated';
}
export interface CreatorReport {
  headline: string;
  findings: { timestamp: string; text: string }[];
  audience: string;
  suggestion: string;
  low_data: boolean;
}
export interface SavedReport {
  video_id: string;
  updated: string;
  input: { sessions: number; window: string };
  report: CreatorReport;
  provider: string;
}
export interface FinishOut {
  notebook: unknown;
  report: SavedReport | null;
  pending: boolean;
}

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

export class Api {
  constructor(
    readonly base: string,
    readonly videoId: string,
  ) {}

  private async req<T>(path: string, init: RequestInit & { timeoutMs?: number } = {}): Promise<T> {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), init.timeoutMs ?? 8000);
    try {
      const r = await fetch(this.base + path, { ...init, signal: ctl.signal });
      if (!r.ok) throw new ApiError(r.status, `${path} → ${r.status}`);
      return (await r.json()) as T;
    } finally {
      clearTimeout(timer);
    }
  }
  private post<T>(path: string, body: unknown, timeoutMs?: number): Promise<T> {
    return this.req<T>(path, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
      timeoutMs,
    });
  }

  health() {
    return this.req<Health>('/api/health', { timeoutMs: 2500 });
  }
  tiles() {
    return this.req<TilesOut>(`/api/videos/${this.videoId}/tiles`, { timeoutMs: 3000 });
  }
  mapDish(text: string, input_mode: InputMode) {
    return this.post<DishMapOut>('/api/dishes/map', { video_id: this.videoId, text, input_mode }, 9000);
  }
  story(dishId: string) {
    return this.req<StoryOut>(`/api/stories/${this.videoId}/${encodeURIComponent(dishId)}`, {
      timeoutMs: 5000,
    });
  }
  mapIdea(a: { dishId: string; stop: string; tried: PathKey[]; text: string; inputMode: InputMode }) {
    return this.post<IdeaMapOut>(
      '/api/ideas/map',
      {
        video_id: this.videoId,
        dish_id: a.dishId,
        stop: a.stop,
        tried: a.tried,
        text: a.text,
        input_mode: a.inputMode,
      },
      9000,
    );
  }
  createSession() {
    return this.post<{ session_id: string }>('/api/sessions', { video_id: this.videoId });
  }
  events(sid: string, events: NotebookEvent[]) {
    return this.post<{ ok: boolean }>(`/api/sessions/${sid}/events`, { events });
  }
  finish(sid: string) {
    return this.post<FinishOut>(`/api/sessions/${sid}/finish`, {}, 15000);
  }
  report() {
    return this.req<SavedReport>(`/api/reports/${this.videoId}`);
  }
  async stt(audio: Blob): Promise<string> {
    const fd = new FormData();
    fd.append('file', audio, audio.type.includes('ogg') ? 'answer.ogg' : 'answer.webm');
    const r = await this.req<{ text: string }>('/api/voice/stt', {
      method: 'POST',
      body: fd,
      timeoutMs: 15000,
    });
    return r.text;
  }
  async tts(hi: string): Promise<Blob> {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 8000);
    try {
      const r = await fetch(this.base + '/api/voice/tts', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ text: hi, language: 'hi-IN' }),
        signal: ctl.signal,
      });
      if (!r.ok) throw new ApiError(r.status, 'tts');
      return await r.blob();
    } finally {
      clearTimeout(timer);
    }
  }
}
