import type { ReportLine } from '../flow/report';

/** "CREATOR KE LIYE REPORT · AI SUMMARY" (creator view, /demo only). */
export default function CreatorReportCard({ lines, file }: { lines: ReportLine[]; file: string }) {
  return (
    <section className="rise flex flex-col gap-[7px] rounded-[22px] bg-[#1E1726] px-[18px] py-4 text-white">
      <div className="flex items-baseline justify-between gap-2.5">
        <p className="m-0 text-xs font-extrabold tracking-[.08em] text-[#D9B8FF]">
          CREATOR KE LIYE REPORT · AI SUMMARY
        </p>
        <span className="text-[11px] text-[#B9AECB]">{file}</span>
      </div>
      {lines.map((l) => (
        <p key={l.k} className="m-0 text-[12.5px] leading-[1.45]">
          <span className="font-bold text-[#D9B8FF]">{l.k}</span> {l.v}
        </p>
      ))}
    </section>
  );
}
