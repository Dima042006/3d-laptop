import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { gsap } from '../lib/gsap.js';
import { RM, isMobileLayout } from '../lib/device.js';
import { wm } from '../os/wm.js';
import { Svg } from '../os/ui.jsx';
import { ICO, SV, PI } from '../os/icons.js';
import { CASES, src, srcSet } from '../data/photos.js';

const T = 5; // seconds per "track" (photo)
const ICON = {
  albums: SV('<rect x="2.5" y="2.5" width="6" height="6" rx="1"/><rect x="9.5" y="2.5" width="6" height="6" rx="1"/><rect x="2.5" y="9.5" width="6" height="6" rx="1"/><rect x="9.5" y="9.5" width="6" height="6" rx="1"/>', 18),
  now: SV('<circle cx="9" cy="9" r="6.6"/><circle cx="9" cy="9" r="1.6"/>', 18),
  note: SV('<path d="M7 13.4V4.2l7.5-1.6v9.2"/><circle cx="5.2" cy="13.4" r="1.8"/><circle cx="12.7" cy="11.8" r="1.8"/>', 18)
};

/* Music: cases are albums, photos are tracks; playing shows each photo for a few seconds */
export default function Music({ win }) {
  const [v, setV] = useState('albums');
  const [hist, setHist] = useState([]);
  const [pl, setPl] = useState({ k: null, j: 0, on: false });
  const body = useRef(null), fill = useRef(null), t0 = useRef(null), tw = useRef(null), prog = useRef({ p: 0 }), plRef = useRef(pl);
  plRef.current = pl;
  const go = nv => { if (nv !== v) { setHist(h => [...h, v]); setV(nv); } };
  const play = (k, j) => {
    const n = CASES[k].photos.length;
    if (j >= n) { k = (k + 1) % CASES.length; j = 0; }
    if (j < 0) { k = (k - 1 + CASES.length) % CASES.length; j = CASES[k].photos.length - 1; }
    setPl({ k, j, on: true });
  };
  useEffect(() => {
    if (pl.k == null) return;
    tw.current?.kill();
    tw.current = gsap.fromTo(prog.current, { p: 0 }, { p: 1, duration: T, ease: 'none', paused: !pl.on, onUpdate: () => {
      if (fill.current) fill.current.style.transform = `scaleX(${prog.current.p})`;
      if (t0.current) t0.current.textContent = '0:0' + Math.floor(prog.current.p * T);
    }, onComplete: () => play(plRef.current.k, plRef.current.j + 1) });
    return () => tw.current?.kill();
  }, [pl.k, pl.j]);
  useEffect(() => { if (!tw.current) return; pl.on ? tw.current.resume() : tw.current.pause(); }, [pl.on]);
  useEffect(() => { wm.title(win.id, v === 'albums' ? 'Music' : v === 'now' ? 'Now Playing' : CASES[+v.slice(1)].t); }, [v]);
  useLayoutEffect(() => {
    if (RM.matches || !body.current) return;
    if (v === 'now') { const im = body.current.querySelector('.rnc img'); if (im) gsap.from(im, { scale: 0.92, opacity: 0, duration: 0.5, ease: 'power3.out' }); }
    else gsap.from(body.current.querySelectorAll('.ra,.rah,.rtr tr'), { opacity: 0, y: 8, duration: 0.3, stagger: 0.02, ease: 'power1.out', clearProps: 'opacity,transform' });
  }, [v, v === 'now' ? `${pl.k}-${pl.j}` : 0]);
  useEffect(() => {
    const el = body.current.closest('.win');
    const kd = e => { if (e.key === ' ' && !e.target.matches('input,textarea')) { e.preventDefault(); toggle(); } };
    el.addEventListener('keydown', kd); return () => el.removeEventListener('keydown', kd);
  });
  const toggle = () => { if (pl.k == null) play(0, 0); else setPl(s => ({ ...s, on: !s.on })); };
  const cur = pl.k != null ? CASES[pl.k].photos[pl.j] : null;
  const ttl = v === 'albums' ? 'Albums' : v === 'now' ? 'Now Playing' : CASES[+v.slice(1)].t;

  let content;
  if (v === 'albums') content = <div className="ralb">{CASES.map((c, k) => <button key={c.id} className="ra" onClick={e => { if (e.target.closest('.rplay')) play(k, 0); else go('a' + k); }}>
    <span className="rc"><img alt="" src={src(c.photos[0], 480)} srcSet={srcSet(c.photos[0])} sizes="200px" loading="lazy" /><span className="rplay"><Svg html={PI.play} /></span></span><b>{c.t}</b><span>anastasia · {c.year}</span></button>)}</div>;
  else if (v[0] === 'a') {
    const k = +v.slice(1), c = CASES[k];
    content = <>
      <div className="rah"><img alt="" src={src(c.photos[0], 480)} /><div><small>Album</small><h2>{c.t}</h2><p className="by">anastasia</p><p className="mt">{c.kind} · {c.year} · {c.photos.length} photos</p><p className="ds">{c.txt}</p>
        <div className="rbt"><button className="rbtn pri" onClick={() => play(k, 0)}><Svg html={PI.play} />Play</button><button className="rbtn" onClick={() => play(k, Math.floor(Math.random() * c.photos.length))}>Shuffle</button></div></div></div>
      <table className="rtr"><tbody>{c.photos.map((p, j) => { const on = pl.k === k && pl.j === j; return (
        <tr key={p.id} className={(on ? 'on' : '') + (on && pl.on ? ' pl' : '')} onDoubleClick={() => play(k, j)} onClick={e => { if (isMobileLayout() || e.detail === 0 || matchMedia('(hover: none)').matches) play(k, j); }}>
          <td className="n"><span>{j + 1}</span><i className="eq"><b /><b /><b /></i></td><td className="t">{p.t}</td><td className="d">0:0{T}</td></tr>); })}</tbody></table>
    </>;
  } else content = !cur ? <div className="empty">Nothing is playing yet. Open an album and press Play.</div>
    : <div className="rnow"><div className="rbg" style={{ backgroundImage: `url(${src(cur, 480)})` }} /><div className="rnc"><img key={cur.id} alt="" src={src(cur, 960)} srcSet={srcSet(cur)} sizes="400px" /><b>{cur.t}</b><span>anastasia — {CASES[pl.k].t}</span></div></div>;

  const sideOn = x => (x === v ? ' on' : '');
  return (
    <div className="split">
      <aside className="sb" data-drag="">
        <div className="sb-h">Library</div>
        <button className={'sb-i' + sideOn('albums')} onClick={() => go('albums')}><Svg html={ICON.albums} />Albums</button>
        <button className={'sb-i' + sideOn('now')} onClick={() => go('now')}><Svg html={ICON.now} />Now Playing</button>
        <div className="sb-h">Cases</div>
        {CASES.map((c, k) => <button key={c.id} className={'sb-i' + sideOn('a' + k)} onClick={() => go('a' + k)}><Svg html={ICON.note} /><span className="ell">{c.t}</span></button>)}
      </aside>
      <div className={'main' + (cur ? ' has' : '')}>
        <div className="tb" data-drag=""><div className="grp"><button className="tbb rb" aria-label="Back" disabled={!hist.length} onClick={() => { setV(hist[hist.length - 1]); setHist(h => h.slice(0, -1)); }}><Svg html={ICO.back} /></button></div><div className="tb-ttl rt">{ttl}</div><span className="tb-sp" /></div>
        <div className="body rbd" ref={body}>{content}</div>
        <div className="rbar">
          <button className="rcov" aria-label="Now playing" onClick={() => go('now')}>{cur ? <img alt="" src={src(cur, 480)} /> : null}</button>
          <div className="rmeta" onClick={() => go('now')}>{cur ? <><b>{cur.t}</b><span>anastasia — {CASES[pl.k].t}</span></> : <><b>Not playing</b><span>Pick an album</span></>}</div>
          <div className="rctl">
            <button aria-label="Previous" onClick={() => (pl.k == null ? play(0, 0) : play(pl.k, pl.j - 1))}><Svg html={PI.prev} /></button>
            <button className="rpp" aria-label={pl.on ? 'Pause' : 'Play'} onClick={toggle}><Svg html={pl.on ? PI.pause : PI.play} /></button>
            <button aria-label="Next" onClick={() => (pl.k == null ? play(0, 0) : play(pl.k, pl.j + 1))}><Svg html={PI.next} /></button>
          </div>
          <div className="rpr"><span className="rt0" ref={t0}>0:00</span><div className="rln" onClick={e => { if (!tw.current) return; const r = e.currentTarget.getBoundingClientRect(); tw.current.progress((e.clientX - r.left) / r.width); }}><i ref={fill} /></div><span className="rt1">0:0{T}</span></div>
        </div>
      </div>
    </div>
  );
}
