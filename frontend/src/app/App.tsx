import { SEED_DISHES } from '../data/seed';

export default function App() {
  return (
    <main className="mx-auto max-w-[430px] p-4">
      <h1 className="text-xl font-bold text-ink">Seekho After-Video Coach</h1>
      <p className="mt-1 text-sm text-muted">Phase 1: story engine ready for {SEED_DISHES.length} dishes.</p>
    </main>
  );
}
