import type { Prop } from '../story/types';
import { PIECES } from './pieces';

/** One 360×240 stage of scene props. `live` pops props in one by one (prototype scene()). */
export default function ScenePieces({
  props,
  live = false,
  frame = 0,
}: {
  props: Prop[];
  live?: boolean;
  frame?: number;
}) {
  return (
    <>
      {props.map((q, n) => {
        const Piece = PIECES[q.t];
        if (!Piece) return null;
        const anim = live
          ? `pin${frame % 2 ? 'B' : 'A'} .55s cubic-bezier(.2,.9,.25,1.2) ${(0.15 + n * 0.22).toFixed(2)}s both`
          : 'none';
        return (
          <div
            key={`${frame}-${n}-${q.t}`}
            style={{
              position: 'absolute',
              left: q.x,
              top: q.y,
              transform: `scale(${q.s ?? 1})`,
              transformOrigin: '0 0',
            }}
          >
            <div className="motion-piece" style={{ animation: anim }}>
              <Piece
                a={q.a ?? ''}
                b={q.b ?? ''}
                c={q.c ?? ''}
                col={q.col ?? '#7A1FE0'}
                lines={q.lines ?? []}
              />
            </div>
          </div>
        );
      })}
    </>
  );
}
