import { lazy, Suspense, type ComponentProps } from 'react';
import { loadScenePieces } from './scenePiecesChunk';

const ScenePieces = lazy(loadScenePieces);

export default function LazyScenePieces(p: ComponentProps<typeof ScenePieces>) {
  return (
    <Suspense fallback={null}>
      <ScenePieces {...p} />
    </Suspense>
  );
}
