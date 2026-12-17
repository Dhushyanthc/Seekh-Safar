// From reference/art/pieces/big.html
import type { PieceProps } from './types';

export default function PieceBig({ a, b, col }: PieceProps) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 2, whiteSpace: 'nowrap' }}>
      <span style={{ fontSize: 50, lineHeight: 1, fontWeight: 900, letterSpacing: '-0.03em', color: col }}>
        {a}
      </span>
      <span style={{ fontSize: 15, fontWeight: 700, color: '#3B3842' }}>{b}</span>
    </div>
  );
}
