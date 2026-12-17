// The 17 drawn scene pieces load in their own chunk: nothing before the first decision needs them.
export const loadScenePieces = () => import('./ScenePieces');

/** Start downloading the pieces early (the coach calls this when the video ends). */
export const preloadScenePieces = () => void loadScenePieces().catch(() => undefined);
