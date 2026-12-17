// Generated from reference/art/pieces/chat.svg
import type { PieceProps } from './types';

export default function PieceChat({ a, b }: PieceProps) {
  return (
    <svg
      width="180"
      height="80"
      viewBox="0 0 180 80"
      aria-hidden="true"
      style={{ display: 'block', overflow: 'visible' }}
    >
      <rect x="0" y="0" width="176" height="34" rx="13" fill="#DCF7C5"></rect>
      <path d="M8 30l-6 9 13-5z" fill="#DCF7C5"></path>
      <text x="12" y="21.5" fontSize="11.5" fontWeight="600" fill="#1F3B12">
        {a}
      </text>
      <rect
        x="12"
        y="44"
        width="164"
        height="34"
        rx="13"
        fill="#fff"
        stroke="#CDE9B8"
        strokeWidth="1.5"
      ></rect>
      <text x="24" y="65.5" fontSize="11.5" fontWeight="600" fill="#1F3B12">
        {b}
      </text>
    </svg>
  );
}
