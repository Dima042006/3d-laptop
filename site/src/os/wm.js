import { useSyncExternalStore } from 'react';
import { TOUCH, isMobileLayout } from '../lib/device.js';

/* A tiny window manager store: every open window is plain data; <Window> renders and animates it. */
let state = { wins: [], recent: [] };
let z = 30, cascade = 0, uid = 0;
const subs = new Set();
const emit = () => { state = { ...state }; subs.forEach(f => f()); };
const subscribe = f => { subs.add(f); return () => subs.delete(f); };
export const useWM = () => useSyncExternalStore(subscribe, () => state);
export const getWM = () => state;

export const APP_NAMES = { finder: 'Finder', preview: 'Preview', notes: 'Notes', textedit: 'TextEdit', mail: 'Mail', calc: 'Calculator', dark: 'Photoshop', kf: 'After Effects', rec: 'Music' };
export const dockFor = app => (app === 'notes' ? 'about' : app === 'textedit' ? 'finder' : app);

export const deskRect = () => {
  const d = document.getElementById('desk');
  if (d) { const r = d.getBoundingClientRect(); if (r.width) return r; }
  return { left: 0, top: 24, width: innerWidth, height: innerHeight - 24, right: innerWidth, bottom: innerHeight };
};
export const BAR = 49;

function place(w, h, fresh, cur) {
  const d = deskRect();
  w = Math.min(w, d.width - 16); h = Math.min(h, d.height - 12);
  let x, y;
  if (fresh) {
    const k = isMobileLayout() ? 0 : (cascade++ % 6) * 26;
    x = d.left + (d.width - w) / 2 + k; y = d.top + (d.height - h) / 2 + k - (isMobileLayout() ? 0 : 16);
  } else { x = cur.x + cur.w / 2 - w / 2; y = cur.y + cur.h / 2 - h / 2; }
  x = Math.max(d.left + 8, Math.min(d.right - w - 8, x));
  y = Math.max(d.top + 6, Math.min(d.bottom - h - 6, y));
  return { x, y, w, h };
}
const find = id => state.wins.find(w => w.id === id);
const set = (id, patch) => { state.wins = state.wins.map(w => (w.id === id ? { ...w, ...patch } : w)); emit(); };

export const wm = {
  find,
  byKey: key => state.wins.find(w => w.key === key && !w.closing),
  byApp: app => state.wins.filter(w => w.app === app && !w.closing),
  active() { return state.wins.filter(w => !w.min && !w.closing).sort((a, b) => b.z - a.z)[0] || null; },
  open({ app, key, title, w, h, cls = '', from = null, props = {} }) {
    const ex = key && wm.byKey(key);
    if (ex) { wm.focus(ex.id, true); if (props && Object.keys(props).length) set(ex.id, { props: { ...ex.props, ...props } }); return ex.id; }
    const id = ++uid;
    state.wins = [...state.wins, { id, app, key, title, cls, from, props, z: ++z, min: false, max: null, rect: place(w, h, true), rectAnim: false, closing: false }];
    emit();
    return id;
  },
  close(id) { const w = find(id); if (!w || w.closing) return; set(id, { closing: true }); },
  remove(id) { const w = find(id); state.wins = state.wins.filter(x => x.id !== id); emit(); if (w && w.onClose) w.onClose(); },
  focus(id, restore) { const w = find(id); if (!w) return; set(id, { z: ++z, ...(restore && w.min ? { min: false } : {}) }); },
  minimize(id) { if (find(id)) set(id, { min: true }); },
  toggleMax(id) {
    const w = find(id); if (!w) return;
    if (w.max) set(id, { rect: w.max, max: null, rectAnim: true });
    else { const d = deskRect(); set(id, { max: w.rect, rect: { x: d.left + 4, y: d.top + 4, w: d.width - 8, h: d.height - 8 }, rectAnim: true }); }
  },
  move(id, x, y) { const w = find(id); if (!w) return; w.rect = { ...w.rect, x, y }; w.max = null; }, // live drag writes through (no re-render)
  resize(id, w, h, anim = true) { const win = find(id); if (!win || win.max) return; set(id, { rect: place(w, h, false, win.rect), rectAnim: anim }); },
  update(id, patch) { if (find(id)) set(id, patch); },
  title(id, t) { const w = find(id); if (w && w.title !== t) set(id, { title: t }); },
  closeAll() { state.wins.forEach(w => wm.close(w.id)); },
  replaceAll() { state.wins.forEach(w => { if (!w.max) set(w.id, { rect: place(w.rect.w, w.rect.h, false, w.rect), rectAnim: false }); }); },
  recent: () => state.recent,
  addRecent(pid) { if (!state.recent.includes(pid)) { state.recent = [pid, ...state.recent]; emit(); } }
};
export { TOUCH };
