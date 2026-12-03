import { useEffect, useRef } from 'react';
import { RM } from '../lib/device.js';
import { useWM, wm } from './wm.js';
import { Svg } from './ui.jsx';
import { DOCK, appOfAct } from './dockApps.js';
import { openFinder, openNotes, openMail, openCalc, openPhotoshop, openAfterEffects, openMusic } from './open.js';
import { stage } from './stage.js';

export const DockIcon = ({ d, className = 't' }) => d.icon
  ? <span className={className + ' img' + (d.cover ? ' cover' : '')} style={d.bg ? { background: d.bg } : null}><img alt="" src={d.icon} /></span>
  : <span className={className + ' ' + d.cls}><Svg html={d.svg} /></span>;

const ACT = { finder: () => openFinder(), about: () => openNotes(), mail: () => openMail(), calc: openCalc, dark: () => openPhotoshop(), kf: openAfterEffects, rec: openMusic, stand: () => stage.standUp(),
  preview: () => { const w = wm.byApp('preview').sort((a, b) => b.z - a.z)[0]; if (w) wm.focus(w.id, true); } };

export default function Dock() {
  const { wins } = useWM(), dock = useRef(null);
  const has = app => wins.some(w => w.app === app && !w.closing);
  // magnification
  useEffect(() => {
    if (!matchMedia('(hover: hover) and (min-width: 641px)').matches || RM.matches) return;
    const el = dock.current; let raf = 0, mx = null; const cur = new Map();
    const step = () => {
      raf = 0; let moving = false;
      el.querySelectorAll('.dk:not([hidden])').forEach(it => {
        let target = 1;
        if (mx != null) { const r = it.getBoundingClientRect(), c = r.left + r.width / 2, d = Math.abs(mx - c) / 48; target = d < 2.6 ? 1 + 0.62 * (Math.cos(Math.PI * d / 2.6) + 1) / 2 : 1; }
        const v = cur.get(it) ?? 1, nv = v + (target - v) * 0.35;
        cur.set(it, Math.abs(nv - target) < 0.002 ? target : nv);
        if (Math.abs(nv - target) >= 0.002) moving = true;
        it.style.setProperty('--m', cur.get(it).toFixed(4));
      });
      if (moving) raf = requestAnimationFrame(step);
    };
    const kick = () => { if (!raf) raf = requestAnimationFrame(step); };
    const mv = e => { mx = e.clientX; kick(); }, lv = () => { mx = null; kick(); };
    el.addEventListener('pointermove', mv); el.addEventListener('pointerleave', lv);
    return () => { el.removeEventListener('pointermove', mv); el.removeEventListener('pointerleave', lv); cancelAnimationFrame(raf); };
  }, []);
  return (
    <div className="dock-wrap">
      <nav className="dock" id="dock" aria-label="Dock" ref={dock}>
        {DOCK.map((d, i) => d.sep ? <span key={i} className="dsep" />
          : d.href ? <a key={d.act} className="dk" data-ig="" href={d.href} target="_blank" rel="noopener"><DockIcon d={d} /><span className="tip">{d.tip}</span></a>
          : <button key={d.act} className={'dk' + (has(appOfAct[d.act]) ? ' on' : '')} data-act={d.act} hidden={d.onlyOpen && !has('preview')} onClick={() => ACT[d.act]()}>
              <DockIcon d={d} /><span className="tip">{d.tip}</span>{d.act !== 'stand' ? <i className="run" /> : null}</button>)}
      </nav>
    </div>
  );
}
