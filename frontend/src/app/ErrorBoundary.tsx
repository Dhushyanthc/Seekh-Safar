import { Component, type ReactNode } from 'react';

/** Last-resort screen: one calm line and a way back, never a stack trace. */
export default class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    console.error('coach screen crashed', error);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="mx-auto flex h-dvh max-w-[430px] flex-col items-center justify-center gap-4 bg-white p-6 text-center">
        <p className="m-0 text-lg font-extrabold text-ink">Kuch gadbad ho gayi.</p>
        <p className="m-0 text-sm text-muted">Aapka safar wahin se dobara shuru kar sakte hain.</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="min-h-12 rounded-[14px] border-none bg-primary px-6 text-sm font-bold text-white"
        >
          Dobara shuru karo
        </button>
      </main>
    );
  }
}
