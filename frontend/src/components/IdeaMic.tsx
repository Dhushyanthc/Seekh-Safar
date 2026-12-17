import { useState } from 'react';
import type { MicState } from '../flow/types';
import { Equaliser, MicIcon } from './icons';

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
}: {
  mic: MicState;
  phrases: string[];
  onAnswer: (text: string, mode: 'voice' | 'typed') => void;
  onClose: () => void;
  placeholder: string;
}) {
  const [text, setText] = useState('');
  const ready = mic.stage === 'ready';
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
