import { useSyncExternalStore } from 'react';
/* the one dropdown (menubar menus and toolbar pop-ups share it) */
let state = { items: null, x: 0, y: 0, anchor: null, fading: false };
const subs = new Set();
const emit = () => { state = { ...state }; subs.forEach(f => f()); };
export const useMenu = () => useSyncExternalStore(f => { subs.add(f); return () => subs.delete(f); }, () => state);
export function showMenu(anchor, items, gap = 0) {
  const r = anchor.getBoundingClientRect();
  state = { items, x: r.left, y: r.bottom + gap, anchor, fading: false }; emit();
}
export function closeMenu(fade) {
  if (!state.items) return;
  if (fade) { state = { ...state, fading: true }; emit(); setTimeout(() => { if (state.fading) { state = { items: null, x: 0, y: 0, anchor: null, fading: false }; emit(); } }, 200); }
  else { state = { items: null, x: 0, y: 0, anchor: null, fading: false }; emit(); }
}
export const menuOpen = () => !!state.items;
export const menuAnchor = () => state.anchor;
