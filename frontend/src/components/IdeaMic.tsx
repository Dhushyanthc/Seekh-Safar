import { useEffect, useRef, useState } from 'react';
import type { MicState } from '../flow/types';
import { canRecord, MAX_RECORD_MS, Recorder } from '../voice/recorder';
import { Equaliser, MicIcon } from './icons';

type Rec = 'idle' | 'starting' | 'recording' | 'sending' | 'failed' | 'denied';

/**
 * The listening sheet for "Kuch aur" and "Apna idea". Voice first, never required: typing always works.
 * Phrase chips (demo / offline) go through the same answer path as speech.
 */
export default function IdeaMic({
  mic,
  phrases,
  onAnswer,
  onClose,
  placeholder,
  transcribe,
}: {
  mic: MicState;
  phrases: string[];
  onAnswer: (text: string, mode: 'voice' | 'typed') => void;
  onClose: () => void;
  placeholder: string;
  /** Speech-to-text for a recorded answer; absent = chips and typing only. */
  transcribe?: (audio: Blob) => Promise<string>;
}) {
  const [text, setText] = useState('');
  const [rec, setRec] = useState<Rec>('idle');
  const recorder = useRef<Recorder | null>(null);
  const live = useRef(true);
  useEffect(() => {
    live.current = true; // StrictMode runs cleanup then mounts again: come back to life
    return () => {
      live.current = false;
      recorder.current?.cancel();
    };
  }, []);
  // seconds spoken so far: the send button counts down to the auto-stop, so it is clear the mic is live
  const [secs, setSecs] = useState(0);
  useEffect(() => {
    if (rec !== 'recording') return;
    setSecs(0);
    const t = setInterval(() => setSecs((x) => x + 1), 1000);
    return () => clearInterval(t);
  }, [rec]);
  const ready = mic.stage === 'ready';
  const voice = !!transcribe && canRecord();

  const record = async () => {
    if (rec === 'recording') return recorder.current?.stop();
    if (!transcribe || rec === 'sending' || rec === 'starting') return;
    const r = new Recorder();
    recorder.current = r;
    setRec('starting');
    try {
      const { clip } = await r.start();
      setRec('recording');
      const blob = await clip;
      if (!live.current) return;
      if (!blob) return setRec(r.wasCancelled ? 'idle' : 'failed');
      setRec('sending');
      const said = (await transcribe(blob)).trim();
      if (!live.current) return;
      if (!said) return setRec('failed');
      setRec('idle');
      onAnswer(said, 'voice');
    } catch (err) {
      if (!live.current) return;
      const name = err instanceof DOMException ? err.name : '';
      setRec(name === 'NotAllowedError' || name === 'NotFoundError' ? 'denied' : 'failed');
    }
  };
  return (
    <div className="rise flex flex-col gap-1.5 rounded-2xl border-[1.5px] border-line-strong bg-white p-2.5">
      <div className="flex items-center gap-2.5">
        <span className="micPulse flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-white">
          <MicIcon size={18} />
        </span>
        {ready ? (
          <span className="text-xs leading-[1.35] text-[#4A4656]">Bolo, likho, ya neeche se chuno:</span>
        ) : (
          <>
            <span className="text-sm font-bold text-ink">Sun raha hoon…</span>
            <Equaliser />
          </>
        )}
      </div>
      {ready ? (
        <>
          {voice && rec === 'recording' ? (
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => recorder.current?.stop()}
                aria-label="Ho gaya, bhejo"
                className="flex min-h-11 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-xl border-none bg-[#0B7A47] px-2.5 text-[13.5px] font-bold text-white"
              >
                <span className="whitespace-nowrap">Ho gaya, bhejo</span>
              </button>
              <button
                type="button"
                onClick={() => recorder.current?.cancel()}
                className="min-h-11 rounded-xl border-[1.5px] border-line-strong bg-white px-2.5 text-[13px] font-bold whitespace-nowrap text-[#5B12B0] shrink-0"
              >
                Radd karo
              </button>
            </div>
          ) : null}
          {voice && rec === 'recording' ? (
            <p
              role="status"
              className="m-0 flex items-center gap-1.5 text-[11.5px] font-semibold text-[#0B7A47]"
            >
              <Equaliser />
              Sun raha hoon… {MAX_RECORD_MS / 1000 - secs} sec mein apne aap bhej dunga
            </p>
          ) : voice ? (
            <button
              type="button"
              onClick={() => void record()}
              disabled={rec === 'sending' || rec === 'starting'}
              className="flex min-h-11 items-center justify-center gap-2 rounded-xl border-none bg-primary px-3 text-[13.5px] font-bold text-white disabled:opacity-70"
            >
              <MicIcon size={16} />
              {rec === 'sending'
                ? 'Sun ke samajh raha hoon…'
                : rec === 'starting'
                  ? 'Mic chalu ho raha hai…'
                  : 'Bolkar batao'}
            </button>
          ) : null}
          {voice && rec === 'idle' ? (
            <p className="m-0 text-[11.5px] text-muted">Bolne ke baad “Ho gaya, bhejo” dabao.</p>
          ) : null}
          {rec === 'denied' ? (
            <p role="status" className="m-0 text-xs font-semibold text-[#8A4B00]">
              Mic nahi mila — koi baat nahi, neeche likh do ya chuno.
            </p>
          ) : null}
          {rec === 'failed' ? (
            <p role="status" className="m-0 text-xs font-semibold text-[#8A4B00]">
              Awaaz saaf nahi aayi — phir se bolo, ya neeche likh do.
            </p>
          ) : null}
          {phrases.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => onAnswer(p, 'voice')}
              className="min-h-11 rounded-xl border-[1.5px] border-[#E2D4F6] bg-soft-3 px-2.5 py-1.5 text-left text-[12.5px] leading-[1.3] font-semibold text-ink italic"
            >
              “{p}”
            </button>
          ))}
          <form
            className="flex gap-1.5"
            onSubmit={(ev) => {
              ev.preventDefault();
              if (text.trim()) onAnswer(text.trim(), 'typed');
            }}
          >
            <label className="sr-only" htmlFor="idea-text">
              Apna jawab likho
            </label>
            <input
              id="idea-text"
              value={text}
              onChange={(ev) => setText(ev.target.value)}
              placeholder={placeholder}
              className="min-h-11 min-w-0 flex-1 rounded-xl border-[1.5px] border-[#E2D4F6] px-2.5 text-[13px] outline-none focus:border-primary"
            />
            <button
              type="submit"
              className="min-h-11 rounded-xl border-none bg-primary px-3 text-[13px] font-bold text-white"
            >
              Bhejo
            </button>
          </form>
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 border-none bg-transparent text-[12.5px] font-bold text-muted underline"
          >
            Wapas options pe
          </button>
        </>
      ) : null}
    </div>
  );
}

/** "Aapne kaha" purple bubble + the green pill with what the AI made of it. */
export function Heard({ text, what }: { text: string; what: string }) {
  return (
    <>
      <div className="pop max-w-[94%] self-end rounded-[16px_4px_16px_16px] bg-primary px-3 py-[9px] text-white">
        <p className="m-0 text-[11px] font-bold opacity-80">Aapne kaha</p>
        <p className="m-0 mt-0.5 text-sm leading-[1.35] font-bold">“{text}”</p>
      </div>
      <p className="rise m-0 self-end rounded-full bg-good-soft px-2.5 py-[5px] text-xs font-bold text-[#0B5C38]">
        {what}
      </p>
    </>
  );
}
