// The mic: MediaRecorder → one compressed clip (≤ 30 s) for /api/voice/stt. The audio is never kept.

export const MAX_RECORD_MS = 15000;

export function canRecord(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.MediaRecorder !== 'undefined' &&
    !!navigator.mediaDevices?.getUserMedia
  );
}

function pickType(): string {
  for (const t of ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus', 'audio/mp4']) {
    if (MediaRecorder.isTypeSupported?.(t)) return t;
  }
  return '';
}

export class Recorder {
  private rec: MediaRecorder | null = null;
  private stream: MediaStream | null = null;
  private chunks: Blob[] = [];
  private cap: ReturnType<typeof setTimeout> | null = null;
  private done: ((b: Blob | null) => void) | null = null;
  private cancelled = false;

  /**
   * Asks for the mic (the browser shows its prompt) and starts recording. Resolves as soon as recording runs;
   * `clip` resolves on stop(). (The clip is wrapped: an async function returning a bare promise would wait for it.)
   */
  async start(): Promise<{ clip: Promise<Blob | null> }> {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    if (this.cancelled) {
      // the sheet closed while the browser asked for the mic: never leave it live
      stream.getTracks().forEach((t) => t.stop());
      return { clip: Promise.resolve(null) };
    }
    this.stream = stream;
    const type = pickType();
    this.rec = new MediaRecorder(this.stream, type ? { mimeType: type } : undefined);
    this.chunks = [];
    const clip = new Promise<Blob | null>((res) => (this.done = res));
    this.rec.ondataavailable = (e) => e.data.size && this.chunks.push(e.data);
    this.rec.onstop = () => {
      const blob = this.chunks.length ? new Blob(this.chunks, { type: this.rec?.mimeType || type }) : null;
      this.release();
      this.done?.(blob);
    };
    this.rec.start();
    this.cap = setTimeout(() => this.stop(), MAX_RECORD_MS);
    return { clip };
  }

  stop(): void {
    if (this.rec && this.rec.state !== 'inactive') this.rec.stop();
  }

  get wasCancelled(): boolean {
    return this.cancelled;
  }

  /** Stop and throw the clip away. */
  cancel(): void {
    this.cancelled = true;
    this.chunks = [];
    this.stop();
    this.release();
    this.done?.(null);
  }

  private release() {
    if (this.cap) clearTimeout(this.cap);
    this.cap = null;
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = null;
  }
}
