import { useEffect, useRef, useState } from 'react';
import { gsap } from '../lib/gsap.js';
import { RM } from '../lib/device.js';
import { useWM, wm } from './wm.js';
import { Svg } from './ui.jsx';
import { IOS_STATUS_SVG } from './icons.js';
import { DOCK } from './dockApps.js';
import { DockIcon } from './Dock.jsx';
import { CASES, WALL_PHONE as WALL, src, srcSet } from '../data/photos.js';
import { stage } from './stage.js';
import { fromIcon, openFinder, openNotes, openMail, openCalc, openPhotoshop, openAfterEffects, openMusic, INSTAGRAM } from './open.js';
import { Windows } from './Mac.jsx';
import Notifications from './Notifications.jsx';

const fT = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' });
const dockDef = act => DOCK.find(d => d.act === act);

function App({ act, label, fn, i, macEl }) {
  return (
    <button className="ios-app" style={{ '--i': i }} onClick={e => { fromIcon(e.currentTarget.querySelector('.ios-ic').getBoundingClientRect()); fn(); }}>
      <DockIcon d={dockDef(act)} className="t ios-ic" /><span className="l">{label}</span>
    </button>
  );
}
function Widget() {
  const [k, setK] = useState(0), ref = useRef(null), { wins } = useWM();
  useEffect(() => { const t = setInterval(() => { if (stage.state === 'mac' && !wm.active()) setK(x => (x + 1) % CASES.length); }, 4200); return () => clearInterval(t); }, []);
  useEffect(() => {
    ref.current.querySelectorAll('img').forEach((im, i) => { if (RM.matches) im.style.opacity = i === k ? 1 : 0; else gsap.to(im, { opacity: i === k ? 1 : 0, scale: i === k ? 1 : 1.06, duration: 1.1, ease: 'power2.inOut' }); });
  }, [k]);
  const c = CASES[k];
  return (
    <button className="ios-w ios-app" ref={ref} style={{ '--i': 0 }} onClick={e => { fromIcon(e.currentTarget.getBoundingClientRect()); openFinder({ sec: 'case:' + k }); }}>
      {CASES.map(cc => <img key={cc.id} alt="" src={src(cc.photos[0], 960)} srcSet={srcSet(cc.photos[0])} sizes="100vw" loading="lazy" />)}
      <span className="wt"><small>Featured case</small><b>{c.t}</b><em>{c.kind} · {c.year}</em></span>
    </button>
  );
}
/* iPhone-style home screen around the same windows (each app opens full screen) */
export default function Ios({ macEl }) {
  const { wins } = useWM(), top = wm.active();
  const [time, setTime] = useState(fT.format(new Date()).replace(/\s?[AP]M$/i, ''));
  useEffect(() => { const t = setInterval(() => setTime(fT.format(new Date()).replace(/\s?[AP]M$/i, '')), 15000); return () => clearInterval(t); }, []);
  // status bar / cover colour follows the app on top
  useEffect(() => {
    macEl.classList.toggle('app-open', !!top);
    if (!top) return;
    const el = document.querySelector('#wins .win.active') || document.querySelector('#wins .win');
    if (!el) return;
    const bg = getComputedStyle(el).backgroundColor, m = bg.match(/\d+(\.\d+)?/g) || [255, 255, 255];
    macEl.style.setProperty('--appbg', bg);
    macEl.classList.toggle('app-dark', (+m[0] * 0.299 + +m[1] * 0.587 + +m[2] * 0.114) < 140);
  });
  const y0 = useRef(null);
  return <>
    <div id="wall" style={{ backgroundImage: `url(${WALL})` }} />
    <div className="ios-cover" />
    <div className="ios-home">
      <Widget />
      <App act="preview" label="Photos" fn={() => openFinder({ sec: 'all' })} i={1} />
      <App act="dark" label="Photoshop" fn={() => openPhotoshop()} i={2} />
      <App act="kf" label="After Effects" fn={openAfterEffects} i={3} />
      <App act="calc" label="Calculator" fn={openCalc} i={4} />
      <App act="ig" label="Instagram" fn={() => window.open(INSTAGRAM, '_blank', 'noopener')} i={5} />
      <App act="stand" label="Back" fn={() => stage.standUp()} i={6} />
    </div>
    <div className="ios-dock">
      <App act="finder" label="Cases" fn={() => openFinder({ sec: 'cases' })} i={8} />
      <App act="mail" label="Mail" fn={() => openMail()} i={9} />
      <App act="rec" label="Music" fn={openMusic} i={10} />
      <App act="about" label="Notes" fn={() => openNotes()} i={11} />
    </div>
    <Windows />
    <div className="ios-sb"><span className="ios-t">{time}</span><span className="ios-isl" /><span className="ios-st" dangerouslySetInnerHTML={{ __html: IOS_STATUS_SVG }} /></div>
    <button className="ios-hi" aria-label="Home"
      onPointerDown={e => { y0.current = e.clientY; e.currentTarget.setPointerCapture(e.pointerId); }}
      onPointerUp={e => { if (y0.current == null) return; const dy = e.clientY - y0.current; y0.current = null; if (dy < 8) { const a = wm.active(); if (a) wm.close(a.id); } }} />
    <Notifications />
  </>;
}
