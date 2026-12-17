import { Equaliser } from './icons';

/** Aman's line: the tag, one short Roman line (the voice speaks the Devanagari), an equaliser while talking. */
export default function SpeechBubble({
  tag,
  text,
  talking,
  seq,
}: {
  tag: string;
  text: string;
  talking: boolean;
  seq: number;
}) {
  return (
    <div aria-live="polite">
      <div
        key={seq}
        className="pop rounded-[4px_16px_16px_16px] border border-[#E7DDF6] bg-white px-3 py-2.5 shadow-[0_2px_10px_rgba(74,15,148,.06)]"
      >
        <div className="flex items-center justify-between gap-1.5">
          <p className="m-0 text-xs font-extrabold text-[#6A16D0]">{tag}</p>
          {talking ? <Equaliser /> : null}
        </div>
        <p className="m-0 mt-0.5 text-[14.5px] leading-[1.42] text-[#1F1B27]">{text}</p>
      </div>
    </div>
  );
}
