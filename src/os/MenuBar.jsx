import { useEffect, useState } from 'react';
import { useWM, wm, getWM, APP_NAMES } from './wm.js';
import { Svg } from './ui.jsx';
import { DOCK_SVG, BAR_SVG } from './icons.js';
import { useMenu, showMenu, closeMenu } from './menu.js';
import { desktopLayout } from './desktopLayout.js';
import { stage } from './stage.js';
import { openFinder, openNotes, openMail, openCalc, openPhotoshop, openAfterEffects, openMusic } from './open.js';

const fD = new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
const fT = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' });
function Clock() {
  const [now, setNow] = useState(new Date());
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 15000); return () => clearInterval(t); }, []);
  const p = fD.formatToParts(now), g = k => p.find(x => x.type === k).value;
  return <span className="clock" id="clock">{`${g('weekday')} ${g('day')} ${g('month')} ${fT.format(now)}`}</span>;
}
const finderCmd = patch => { const f = wm.byApp('finder')[0]; if (f) wm.update(f.id, { props: { ...f.props, ...patch } }); };
export const MENUS = {
  brand: () => [['About', () => openNotes('about')], ['Cases', () => openFinder({ sec: 'cases' })], ['FAQ', () => openNotes('book')], ['Price Calculator', openCalc], ['Contact', () => openMail()], '-',
    ['Photoshop', () => openPhotoshop()], ['After Effects', openAfterEffects], ['Music', openMusic], '-', ['Close laptop', () => stage.standUp(), 'Esc']],
  app: () => {
    const a = wm.active(), app = a ? a.app : 'finder', close = () => a && wm.close(a.id);
    if (app === 'preview') return [['Open Finder', () => openFinder()], '-', ['Close all photos', () => wm.byApp('preview').forEach(w => wm.close(w.id))]];
    if (app === 'notes') return [['About', () => openNotes('about')], ['FAQ', () => openNotes('book')], '-', ['Close Notes', close]];
    if (app === 'mail') return [['Close', close]];
    if (app === 'calc') return [['Close Calculator', close]];
    if (['dark', 'kf', 'rec', 'textedit'].includes(app)) return [['Open Cases in Finder', () => openFinder({ sec: 'cases' })], '-', ['Close ' + APP_NAMES[app], close]];
    return [['New Finder window', () => openFinder()], ['Search photos', () => openFinder({ search: true })], '-', ['Close all windows', () => wm.closeAll(), '', !wm.active()]];
  },
  file: () => [['Open Cases', () => openFinder({ sec: 'cases' })], ['All photos', () => openFinder({ sec: 'all' })], '-', ['Close window', () => { const a = wm.active(); if (a) wm.close(a.id); }, '', !wm.active()]],
  view: () => { const f = wm.byApp('finder')[0]; return [
    ['as Icons', () => finderCmd({ view: { v: 'grid', n: Date.now() } }), '', !f], ['as List', () => finderCmd({ view: { v: 'list', n: Date.now() } }), '', !f], '-',
    ['Arrange icons on desktop', () => desktopLayout('grid')], ['Scatter icons on desktop', () => desktopLayout('scatter')]]; },
  window: () => { const ws = getWM().wins.filter(w => !w.closing); const act = wm.active(); return [
    ['Minimize', () => act && wm.minimize(act.id), '', !act], ['Zoom', () => act && wm.toggleMax(act.id), '', !act], '-',
    ...(ws.length ? ws.map(w => [w.title + (w.min ? ' (minimized)' : ''), () => wm.focus(w.id, true), '', false, w === act ? 'chk' : 'unchk']) : [['No open windows', null, '', true]])]; },
  help: () => [['How to use', () => openNotes('about')], ['FAQ', () => openNotes('book')], ['Contact', () => openMail()]]
};

export default function MenuBar() {
  useWM();
  const m = useMenu();
  const act = wm.active();
  const open = (e, key) => { e.stopPropagation(); if (m.anchor === e.currentTarget) closeMenu(); else showMenu(e.currentTarget, MENUS[key]()); };
  const enter = (e, key) => { if (m.items && m.anchor && m.anchor !== e.currentTarget && m.anchor.closest('#menubar')) showMenu(e.currentTarget, MENUS[key]()); };
  const B = (key, cls, label, extra = {}) => <button className={'mb ' + cls} data-menu={key} aria-haspopup="true" aria-expanded={m.anchor?.dataset?.menu === key} onClick={e => open(e, key)} onPointerEnter={e => enter(e, key)} {...extra}>{label}</button>;
  return (
    <header className="menubar" id="menubar">
      {B('brand', 'mark', <Svg html={DOCK_SVG.mark} />, { 'aria-label': 'anastasia menu' })}
      {B('app', 'app', act ? APP_NAMES[act.app] : 'Finder', { id: 'appname' })}
      {B('file', 'opt', 'File')}{B('view', 'opt', 'View')}{B('window', 'opt', 'Window')}{B('help', 'opt', 'Help')}
      <span className="mb-sp" />
      <div className="st">
        <span className="mb opt" aria-hidden="true"><Svg html={BAR_SVG.bat} /></span>
        <span className="mb opt" aria-hidden="true"><Svg html={BAR_SVG.wifi} /></span>
        <button className="mb" id="spot" aria-label="Search photos" onClick={() => openFinder({ search: true })}><Svg html={BAR_SVG.spot} /></button>
        <span className="mb opt cc" aria-hidden="true"><Svg html={BAR_SVG.cc} /></span>
        <Clock />
      </div>
    </header>
  );
}
