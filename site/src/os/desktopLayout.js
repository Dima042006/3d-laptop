import { useSyncExternalStore } from 'react';
let state = { mode: 'scatter', seed: 7, n: 0 };
const subs = new Set();
export const useDesktopLayout = () => useSyncExternalStore(f => { subs.add(f); return () => subs.delete(f); }, () => state);
export function desktopLayout(mode) { state = { mode, seed: mode === 'scatter' ? state.seed + 1 : state.seed, n: state.n + 1 }; subs.forEach(f => f()); }
