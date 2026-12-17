// Generated from reference/art/pieces/think.svg
import type { PieceProps } from './types';

export default function PieceThink({ a }: PieceProps) {
  return (
    <svg
      width="160"
      height="88"
      viewBox="0 0 160 88"
      aria-hidden="true"
      style={{ display: 'block', overflow: 'visible' }}
    >
      <ellipse cx="80" cy="32" rx="78" ry="30" fill="#fff" stroke="#D9C2F7" strokeWidth="2"></ellipse>
      <circle cx="24" cy="70" r="7" fill="#fff" stroke="#D9C2F7" strokeWidth="2"></circle>
      <circle cx="12" cy="83" r="4" fill="#fff" stroke="#D9C2F7" strokeWidth="2"></circle>
      <text x="80" y="37" textAnchor="middle" fontSize="14" fontWeight="800" fill="#2A0E55">
        {a}
      </text>
    </svg>
  );
}
