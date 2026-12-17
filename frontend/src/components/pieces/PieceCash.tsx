// Generated from reference/art/pieces/cash.svg
import type { PieceProps } from './types';

export default function PieceCash({ a, col }: PieceProps) {
  return (
    <svg
      width="120"
      height="90"
      viewBox="0 0 120 90"
      aria-hidden="true"
      style={{ display: 'block', overflow: 'visible' }}
    >
      <g transform="rotate(-7 60 28)">
        <rect x="10" y="6" width="100" height="42" rx="6" fill="#6FB383"></rect>
      </g>
      <rect x="4" y="12" width="100" height="42" rx="6" fill="#8CCB9B"></rect>
      <rect x="10" y="18" width="88" height="30" rx="4" fill="none" stroke="#5E9E70" strokeWidth="1.5"></rect>
      <circle cx="54" cy="33" r="9" fill="#A9DDB5" stroke="#5E9E70" strokeWidth="1.5"></circle>
      <text x="54" y="37.5" textAnchor="middle" fontSize="12" fontWeight="800" fill="#3E7A50">
        ₹
      </text>
      <rect x="0" y="60" width="120" height="30" rx="15" style={{ fill: col }}></rect>
      <text x="60" y="80.5" textAnchor="middle" fontSize="15" fontWeight="800" fill="#fff">
        {a}
      </text>
    </svg>
  );
}
