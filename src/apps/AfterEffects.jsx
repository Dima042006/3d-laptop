import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { gsap } from '../lib/gsap.js';
import { RM } from '../lib/device.js';
import { wm } from '../os/wm.js';
import { Svg } from '../os/ui.jsx';
import { PI } from '../os/icons.js';
import { CASES, src, srcSet } from '../data/photos.js';

const D = 3.2, X = 0.7, COL = ['#7d6bd6', '#d6a44b', '#4fa3c9', '#c9567a', '#6cbf73', '#d77a4a'];
const tc = (t, fps = 25) => `0:00:${String(Math.floor(t)).padStart(2, '0')}:${String(Math.floor((t % 1) * fps)).padStart(2, '0')}`;
const lengthOf = n => (n - 1) * (D - X) + D;

/* After Effects: each case is a composition that plays as a short slideshow; the timeline scrubs */
export default function AfterEffects({ win }) {
  const [k, setK] = useState(0);
  const [playing, setPlaying] = useState(!RM.matches);
  const tl = useRef(null), T = useRef(1), fr = useRef(null), ln = useRef(null), ph = useRef(null), tcA = useRef(null), tcB = useRef(null), rows = useRef(null), kRef = useRef(k);
  kRef.current = k;
  const c = CASES[k], n = c.photos.length, st = D - X, len = lengthOf(n);

  useLayoutEffect(() => {
    wm.title(win.id, c.t + ' — After Effects');
    const ims = [...fr.current.querySelectorAll('img')], ttl = fr.current.querySelector('.kf-ttl');
    gsap.set(ims, { opacity: 0 });
    const t = gsap.timeline({ paused: true, onUpdate: () => {
      const time = t.time();
      ph.current.style.left = time / len * 100 + '%';
      tcA.current.textContent = tcB.current.textContent = tc(time);
      const cur = Math.min(n - 1, Math.floor(time / st));
      rows.current.querySelectorAll('.kf-r').forEach((r, x) => r.classList.toggle('on', x === cur));
    }, onComplete: () => setK((kRef.current + 1) % CASES.length) });
    ims.forEach((im, r) => {
      const t0 = r * st;
      t.to(im, { opacity: 1, duration: r ? X : 0.01, ease: 'none' }, t0).fromTo(im, { scale: 1.16, xPercent: r % 2 ? -3 : 3 }, { scale: 1, xPercent: 0, duration: D, ease: 'none' }, t0);
    });
    t.fromTo(ttl, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.6, ease: 'power2.out' }, 0.2).to(ttl, { opacity: 0, y: -8, duration: 0.5, ease: 'power2.in' }, 2);
    t.progress(0.0001).progress(0);
    tl.current = t; T.current = len;
    if (playing) t.play();
    return () => t.kill();
  }, [k]);
  useEffect(() => { const t = tl.current; if (!t) return; if (playing) { if (t.progress() >= 1) t.restart(); else t.play(); } else t.pause(); }, [playing]);
  useEffect(() => {
    const el = fr.current.closest('.win');
    const kd = e => { if (e.key === ' ') { e.preventDefault(); setPlaying(p => !p); } if (e.key === 'ArrowRight') { setK((k + 1) % CASES.length); setPlaying(true); } if (e.key === 'ArrowLeft') { setK((k - 1 + CASES.length) % CASES.length); setPlaying(true); } };
    el.addEventListener('keydown', kd); return () => el.removeEventListener('keydown', kd);
  });
  const drag = useRef(null);
  const seek = e => { const r = ln.current.getBoundingClientRect(); tl.current.time(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * T.current); };
  return (
    <div className="kf">
      <div className="da-top" data-drag=""><span className="da-ttl">After Effects</span></div>
      <div className="kf-mid">
        <div className="kf-pj"><h4>Project</h4><div className="kf-cl">{CASES.map((cc, i) =>
          <button key={cc.id} className={'kf-c' + (i === k ? ' on' : '')} onClick={() => { setK(i); setPlaying(true); }}><span className="kf-ci" /><span className="nm">{cc.t}</span><em>{tc(lengthOf(cc.photos.length)).slice(5)}</em></button>)}</div></div>
        <div className="kf-vw">
          <div className="kf-vh"><span className="kf-vn">Composition: {c.t}</span></div>
          <div className="kf-st"><div className="kf-fr" ref={fr} key={c.id}>
            {c.photos.map(p => <img key={p.id} alt="" src={src(p, 960)} srcSet={srcSet(p)} sizes="60vw" />)}
            <div className="kf-ttl"><b>{c.t}</b><span>{c.kind} · {c.year}</span></div>
          </div></div>
          <div className="kf-vb"><span>Full</span><span>Active camera</span><span className="tb-sp" /><span className="kf-tc2" ref={tcB} /></div>
        </div>
      </div>
      <div className="kf-tl">
        <div className="kf-th"><button className="kf-pl" aria-label={playing ? 'Pause' : 'Play'} onClick={() => setPlaying(p => !p)}><Svg html={playing ? PI.pause : PI.play} /></button><span className="kf-tc" ref={tcA} /><span className="kf-cn">{c.t}</span><span className="tb-sp" /><span className="kf-fps">25 fps</span></div>
        <div className="kf-tr">
          <div className="kf-nm" ref={rows}><div className="kf-rh"><span>#</span><span>Layer name</span></div>
            {c.photos.map((p, r) => <div key={p.id} className="kf-r"><span className="kf-n">{r + 1}</span><span className="kf-sw" style={{ background: COL[r % COL.length] }} /><span className="nm">{p.t}</span></div>)}
            <div className="kf-r"><span className="kf-n">{n + 1}</span><span className="kf-sw" style={{ background: '#999' }} /><span className="nm">Title</span></div></div>
          <div className="kf-ln" ref={ln}
            onPointerDown={e => { drag.current = { was: playing }; setPlaying(false); tl.current.pause(); e.currentTarget.setPointerCapture(e.pointerId); seek(e); }}
            onPointerMove={e => { if (drag.current) seek(e); }}
            onPointerUp={() => { if (drag.current?.was) setPlaying(true); drag.current = null; }}>
            <div className="kf-ru">{Array.from({ length: Math.floor(len) + 1 }, (_, s) => <i key={s} style={{ left: s / len * 100 + '%' }}><span>{s}s</span></i>)}</div>
            <div className="kf-rows">{c.photos.map((p, r) => <div key={p.id} className="kf-lr"><div className="kf-clip" style={{ left: r * st / len * 100 + '%', width: D / len * 100 + '%', '--c': COL[r % COL.length] }}><b /><b /></div></div>)}
              <div className="kf-lr"><div className="kf-clip" style={{ left: 0, width: Math.min(1, 2.2 / len) * 100 + '%', '--c': '#8a8a8a' }}><b /><b /></div></div></div>
            <div className="kf-ph" ref={ph}><i /></div>
          </div>
        </div>
      </div>
    </div>
  );
}
