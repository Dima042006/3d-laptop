import { wm, deskRect, BAR } from './wm.js';
import { bounce } from './ui.jsx';
import { CASES, photoById } from '../data/photos.js';
import { isMobileLayout } from '../lib/device.js';

/* Openers: every way into an app goes through here (dock, menus, desktop, home screen, links inside apps). */
let FROM = null; // iOS: the tapped icon, so the app grows out of it
export const fromIcon = r => { FROM = r; setTimeout(() => { FROM = null; }, 60); };
const from = () => { const r = FROM; FROM = null; return r; };
const big = (mw, mh) => { const d = deskRect(); return { w: Math.min(mw, d.width - 16), h: Math.min(mh, d.height - 12) }; };

export function openFinder(opts = {}) {
  const ex = wm.byApp('finder')[0];
  if (ex) {
    wm.focus(ex.id, true);
    wm.update(ex.id, { props: { ...ex.props, ...(opts.sec ? { nav: { sec: opts.sec, n: Date.now() } } : {}), ...(opts.search ? { search: Date.now() } : {}) } });
    return;
  }
  const d = deskRect();
  wm.open({ app: 'finder', key: 'finder', title: 'Cases', w: Math.min(880, d.width * 0.86), h: Math.min(560, d.height * 0.86), from: from(), props: { sec: opts.sec || 'cases', search: opts.search ? Date.now() : 0 } });
  bounce('finder');
}
export function previewSize(p) {
  const d = deskRect(), m = isMobileLayout();
  const maxW = m ? d.width - 16 : Math.min(d.width * 0.7, 1000), maxH = (m ? d.height - 20 : d.height * 0.86) - BAR;
  let bw = maxW, bh = bw * p.h / p.w;
  if (bh > maxH) { bh = maxH; bw = bh * p.w / p.h; }
  return { w: Math.round(Math.max(bw, m ? bw : 360)), h: Math.round(bh) + BAR };
}
export function openPreview(pid, fromEl) {
  const p = photoById(pid); if (!p) return;
  wm.addRecent(pid);
  const ex = wm.byKey('p:' + pid);
  if (ex) { wm.focus(ex.id, true); return; }
  const first = !wm.byApp('preview').length, s = previewSize(p);
  wm.open({ app: 'preview', key: 'p:' + pid, title: p.t, w: s.w, h: s.h, cls: 'nosb', from: fromEl ? fromEl.getBoundingClientRect() : from(), props: { pid } });
  if (first) bounce('preview');
}
export function openCaseNote(ci) {
  const c = CASES[ci], d = deskRect();
  wm.open({ app: 'textedit', key: 'txt' + ci, title: 'Case notes — ' + c.t, w: Math.min(560, d.width * 0.86), h: Math.min(500, d.height * 0.86), cls: 'nosb', from: from(), props: { ci } });
}
export function openNotes(note) {
  const ex = wm.byApp('notes')[0];
  if (ex) { wm.focus(ex.id, true); if (note) wm.update(ex.id, { props: { ...ex.props, nav: { note, n: Date.now() } } }); return; }
  const d = deskRect();
  wm.open({ app: 'notes', key: 'notes', title: 'Notes', w: Math.min(760, d.width * 0.84), h: Math.min(520, d.height * 0.88), cls: 'notesw', from: from(), props: { note: note || 'about' } });
  bounce('about');
}
export function openMail(pre) {
  const ex = wm.byApp('mail')[0];
  if (ex) { wm.focus(ex.id, true); if (pre) wm.update(ex.id, { props: { ...ex.props, pre: { ...pre, n: Date.now() } } }); return; }
  const d = deskRect();
  wm.open({ app: 'mail', key: 'mail', title: 'New Message', w: Math.min(640, d.width * 0.9), h: Math.min(580, d.height * 0.92), cls: 'nosb mailw', from: from(), props: { pre: pre ? { ...pre, n: Date.now() } : null } });
  bounce('mail');
}
export function openCalc() {
  if (wm.byApp('calc')[0]) { wm.focus(wm.byApp('calc')[0].id, true); return; }
  const d = deskRect();
  wm.open({ app: 'calc', key: 'calc', title: 'Price Calculator', w: Math.min(360, d.width - 16), h: Math.min(640, d.height - 12), cls: 'calcw', from: from() });
  bounce('calc');
}
export function openPhotoshop(ci = 0) {
  const ex = wm.byApp('dark')[0];
  if (ex) { wm.focus(ex.id, true); return; }
  const { w, h } = big(1120, 720);
  wm.open({ app: 'dark', key: 'dark', title: 'Photoshop', w, h, cls: 'darkapp', from: from(), props: { ci } });
  bounce('dark');
}
export function openAfterEffects() {
  const ex = wm.byApp('kf')[0];
  if (ex) { wm.focus(ex.id, true); return; }
  const { w, h } = big(1120, 720);
  wm.open({ app: 'kf', key: 'kf', title: 'After Effects', w, h, cls: 'darkapp', from: from() });
  bounce('kf');
}
export function openMusic() {
  const ex = wm.byApp('rec')[0];
  if (ex) { wm.focus(ex.id, true); return; }
  const { w, h } = big(980, 660);
  wm.open({ app: 'rec', key: 'rec', title: 'Music', w, h, cls: 'recapp', from: from() });
  bounce('rec');
}
export const INSTAGRAM = 'https://www.instagram.com/bychudy/';
export const MAILTO = 'bychudy@gmail.com';
