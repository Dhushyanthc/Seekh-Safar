// Generated from reference/art/pieces/phone.svg
import type { PieceProps } from './types';

export default function PiecePhone({ a, b, c, col }: PieceProps) {
  return (
    <svg
      width="90"
      height="150"
      viewBox="0 0 90 150"
      aria-hidden="true"
      style={{ display: 'block', overflow: 'visible' }}
    >
      <rect x="0" y="0" width="90" height="150" rx="16" fill="#1E1726"></rect>
      <rect x="5" y="12" width="80" height="128" rx="9" fill="#fff"></rect>
      <rect x="5" y="12" width="80" height="26" rx="9" style={{ fill: col }}></rect>
      <rect x="5" y="28" width="80" height="10" style={{ fill: col }}></rect>
      <rect x="35" y="5" width="20" height="3.5" rx="1.75" fill="#3B3346"></rect>
      <text x="45" y="29" textAnchor="middle" fontSize="10" fontWeight="800" fill="#fff" letterSpacing="1">
        {a}
      </text>
      <text x="45" y="76" textAnchor="middle" fontSize="12.5" fontWeight="800" fill="#1F1B27">
        {b}
      </text>
      <text x="45" y="96" textAnchor="middle" fontSize="10.5" fill="#5D5A66">
        {c}
      </text>
      <rect x="17" y="112" width="56" height="16" rx="8" opacity=".2" style={{ fill: col }}></rect>
    </svg>
  );
}
