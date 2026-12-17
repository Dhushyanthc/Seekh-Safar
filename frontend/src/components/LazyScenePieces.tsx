import { Component, lazy, Suspense, type ComponentProps, type ReactNode } from 'react';
import { loadScenePieces } from './scenePiecesChunk';

const ScenePieces = lazy(loadScenePieces);

/** If the pieces chunk can't load (offline, or a new deploy), the scene stays plain instead of the app failing. */
class PiecesBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export default function LazyScenePieces(p: ComponentProps<typeof ScenePieces>) {
  return (
    <PiecesBoundary>
      <Suspense fallback={null}>
        <ScenePieces {...p} />
      </Suspense>
    </PiecesBoundary>
  );
}
