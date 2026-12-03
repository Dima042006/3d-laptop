import { useSyncExternalStore } from 'react';
let list = []; let uid = 0;
const subs = new Set();
const emit = () => subs.forEach(f => f());
export const useNotes = () => useSyncExternalStore(f => { subs.add(f); return () => subs.delete(f); }, () => list);
export function notify(app, text) { list = [...list, { id: ++uid, app, text }]; emit(); }
export function dismiss(id) { list = list.filter(n => n.id !== id); emit(); }
