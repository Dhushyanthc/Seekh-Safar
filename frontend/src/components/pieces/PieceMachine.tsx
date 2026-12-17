// Generated from reference/art/pieces/machine.svg
import type { PieceProps } from './types';

export default function PieceMachine({ a }: PieceProps) {
  return (
    <svg
      width="112"
      height="110"
      viewBox="0 0 112 110"
      aria-hidden="true"
      style={{ display: 'block', overflow: 'visible' }}
    >
      <rect x="0" y="22" width="104" height="84" rx="12" fill="#9AA3B5"></rect>
      <rect x="12" y="36" width="56" height="44" rx="8" fill="#DDE3EC"></rect>
      <path d="M18 70q12-14 24-4q8 6 20-6" fill="none" stroke="#B4BDCB" strokeWidth="3"></path>
      <circle cx="86" cy="48" r="9" fill="#5E6678"></circle>
      <path d="M86 48l5-4" stroke="#fff" strokeWidth="2" strokeLinecap="round"></path>
      <rect x="77" y="64" width="18" height="8" rx="4" fill="#5E6678"></rect>
      <rect x="10" y="104" width="16" height="6" rx="2" fill="#5E6678"></rect>
      <rect x="78" y="104" width="16" height="6" rx="2" fill="#5E6678"></rect>
      <path d="M57 16L36 30" stroke="#C9A21A" strokeWidth="1.5"></path>
      <path
        d="M56 4h50a6 6 0 0 1 6 6v12a6 6 0 0 1-6 6h-50l-8-12z"
        fill="#FFE08A"
        stroke="#C9A21A"
        strokeWidth="1.5"
      ></path>
      <circle cx="57" cy="16" r="2.5" fill="#C9A21A"></circle>
      <text x="83" y="20.5" textAnchor="middle" fontSize="11" fontWeight="800" fill="#5A4500">
        {a}
      </text>
    </svg>
  );
}
