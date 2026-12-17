import { useEffect, useRef } from 'react';

/** The AI notebook as live JSON (desktop /demo only; never shown to the end user). */
export default function NotebookPanel({ json, narr, foot }: { json: string; narr: string; foot: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // newest events at the bottom; column-reverse keeps the scroll anchored there
    ref.current?.scrollTo({ top: ref.current.scrollHeight });
  }, [json]);
  return (
    <section className="flex min-h-0 flex-1 flex-col gap-2.5 rounded-[22px] border border-[#E6E1EE] bg-white p-[18px]">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="m-0 text-lg font-extrabold">AI notebook</h2>
        <span className="text-xs text-muted">Har tap ka record · user ko nahi dikhta</span>
      </div>
      <p className="m-0 rounded-xl bg-soft-2 px-3 py-[9px] text-[12.5px] leading-[1.4] font-semibold text-[#4A0F94]">
        AI ke do kaam: dish se kahani personalise karna, aur aakhir mein creator ke liye report. Raaste,
        hisaab aur status code tay karta hai.
      </p>
      {narr ? (
        <p className="m-0 rounded-xl bg-[#1E1726] px-3 py-2.5 text-[13px] font-medium text-white">{narr}</p>
      ) : null}
      <div
        ref={ref}
        className="road flex min-h-0 flex-1 flex-col-reverse overflow-y-auto rounded-[14px] bg-[#17121F]"
      >
        <pre
          data-testid="notebook-json"
          className="m-0 px-4 py-3.5 text-[11.5px] leading-[1.55] break-words whitespace-pre-wrap text-[#E9E1F7]"
          style={{ fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace' }}
        >
          {json}
        </pre>
      </div>
      <p className="m-0 text-[11.5px] leading-[1.4] text-[#6A6475]">{foot}</p>
    </section>
  );
}
