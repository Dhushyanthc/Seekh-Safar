// From reference/art/pieces/bill.html: the ledger, rows computed by the story builder
import type { PieceProps } from './types';

export default function PieceBill({ lines = [] }: PieceProps) {
  return (
    <div
      style={{
        position: 'relative',
        width: 144,
        boxSizing: 'border-box',
        padding: '10px 12px 18px',
        background: '#fff',
        border: '2px solid #E2DCEB',
        borderRadius: '6px 6px 0 0',
        boxShadow: '0 6px 18px rgba(40,10,80,.08)',
        display: 'flex',
        flexDirection: 'column',
        gap: 3,
      }}
    >
      <span
        style={{
          fontSize: 9.5,
          fontWeight: 800,
          letterSpacing: '.08em',
          color: '#6A16D0',
          textAlign: 'center',
          paddingBottom: 4,
          borderBottom: '1.5px solid #ECE6F3',
        }}
      >
        HISAAB · 1 PLATE
      </span>
      {lines.map((l) => (
        <div
          key={l.t}
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            gap: 6,
            fontSize: 12,
            lineHeight: 1.35,
            marginTop: l.top,
            paddingTop: l.top,
            borderTop: `${l.bt} dashed #2A2730`,
            fontWeight: l.fw,
            color: l.col,
          }}
        >
          <span>{l.t}</span>
          <span>{l.v}</span>
        </div>
      ))}
      <svg
        width="144"
        height="8"
        viewBox="0 0 144 8"
        preserveAspectRatio="none"
        aria-hidden="true"
        style={{ position: 'absolute', left: -2, bottom: -8, display: 'block' }}
      >
        <path
          d="M0 0L9 8L18 0L27 8L36 0L45 8L54 0L63 8L72 0L81 8L90 0L99 8L108 0L117 8L126 0L135 8L144 0Z"
          fill="#fff"
          stroke="#E2DCEB"
          strokeWidth="2"
        />
      </svg>
    </div>
  );
}
