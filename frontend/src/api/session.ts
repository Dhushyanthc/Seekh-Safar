// Streams notebook events to the backend in order, finishes the session and keeps the latest creator report.
import type { NotebookEvent } from '../flow/types';
import type { Api, SavedReport } from './client';

type Listener = () => void;

export class SessionSync {
  private sid: Promise<string | null> | null = null;
  private queue: Promise<unknown> = Promise.resolve();
  private listeners = new Set<Listener>();
  report: SavedReport | null = null;
  sessionId: string | null = null;
  private stopped = false;

  constructor(private api: Api) {}

  subscribe = (fn: Listener) => {
    this.listeners.add(fn);
    return () => void this.listeners.delete(fn);
  };
  getReport = () => this.report;
  private setReport(r: SavedReport | null) {
    this.report = r;
    this.listeners.forEach((l) => l());
  }

  /** The screen went away: no more report polling. */
  stop(): void {
    this.stopped = true;
  }

  /** A new coach run starts a new session on its first event. */
  reset(): void {
    this.sid = null;
    this.sessionId = null;
  }

  push(e: NotebookEvent): void {
    if (e.step === 'dish') this.reset(); // every run starts with the dish answer
    if (!this.sid) {
      this.sid = this.api
        .createSession()
        .then((r) => (this.sessionId = r.session_id))
        .catch(() => null);
    }
    const sid = this.sid;
    const end = e.step === 'finish' || e.ended_here === true;
    if (end) this.sid = null; // the next event belongs to a new run
    this.queue = this.queue.then(async () => {
      const id = await sid;
      if (!id) return;
      await this.api.events(id, [e]).catch(() => undefined);
      if (end) await this.finish(id);
    });
  }

  private async finish(id: string) {
    try {
      const out = await this.api.finish(id);
      if (out.report) this.setReport(out.report);
      // a slow AI report is still being written: pick it up when it lands
      for (let i = 0; out.pending && i < 4 && !this.stopped; i++) {
        await new Promise((r) => setTimeout(r, 4000));
        if (this.stopped) return;
        const r = await this.api.report().catch(() => null);
        if (r && r.updated !== out.report?.updated) return this.setReport(r);
      }
    } catch {
      /* offline lines stay */
    }
  }
}
