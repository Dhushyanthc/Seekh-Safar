// Generated from reference/art/pieces/cal.svg
import type { PieceProps } from './types';

export default function PieceCal({ a, b, c }: PieceProps) {
  return (
    <svg
      width="90"
      height="102"
      viewBox="0 0 90 102"
      aria-hidden="true"
      style={{ display: 'block', overflow: 'visible' }}
    >
      <rect x="0" y="4" width="90" height="98" rx="12" fill="#fff" stroke="#E2DCEB" strokeWidth="2"></rect>
      <path d="M0 16a12 12 0 0 1 12-12h66a12 12 0 0 1 12 12v14H0z" fill="#D93A2B"></path>
      <rect x="20" y="0" width="6" height="12" rx="3" fill="#5E6678"></rect>
      <rect x="64" y="0" width="6" height="12" rx="3" fill="#5E6678"></rect>
      <text x="45" y="24" textAnchor="middle" fontSize="10" fontWeight="800" fill="#fff" letterSpacing="1">
        {a}
      </text>
      <text x="45" y="72" textAnchor="middle" fontSize="36" fontWeight="900" fill="#1F1B27">
        {b}
      </text>
      <text x="45" y="92" textAnchor="middle" fontSize="11" fontWeight="600" fill="#5D5A66">
        {c}
      </text>
    </svg>
  );
}
