import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { gsap } from '../lib/gsap.js';
import { RM, isMobileLayout } from '../lib/device.js';
import { wm } from '../os/wm.js';
import { Svg } from '../os/ui.jsx';
import { SV, DR_TOOLS, NOISE } from '../os/icons.js';
import { CASES, src, srcSet } from '../data/photos.js';

const ADJ = [['exp', 'Exposure', -100, 100, 0], ['con', 'Contrast', -100, 100, 0], ['sat', 'Saturation', -100, 100, 0], ['warm', 'Warmth', 0, 100, 0], ['grain', 'Grain', 0, 100, 25]];
const ADJ0 = Object.fromEntries(ADJ.map(a => [a[0], a[4]]));

/* Photoshop: tabs are cases, layers are the photos of the case, adjustments really change the picture */
export default function Photoshop({ win }) {
  const [at, setAt] = useState({ k: win.props.ci || 0, j: 0, dir: 1 });
  const [tool, setTool] = useState('move');
  const [zoomed, setZoomed] = useState(false);
  const [adj, setAdj] = useState(ADJ0);
  const [info, setInfo] = useState({ z: '', dim: '' });
  const imgs = useRef(null), art = useRef(null), cv = useRef(null), tabs = useRef(null), prev = useRef(null);
  const c = CASES[at.k], p = c.photos[at.j];

  const fit = () => {
    const el = cv.current; if (!el || !art.current) return;
    const pad = isMobileLayout() ? 16 : 40;
    const s = Math.min((el.clientWidth - pad * 2) / p.w, (el.clientHeight - pad * 2) / p.h) * (zoomed ? 1.7 : 1);
    art.current.style.width = p.w * s + 'px'; art.current.style.height = p.h * s + 'px';
    setInfo({ z: (s * 100).toFixed(1) + '%', dim: `${p.w} × ${p.h} px · 8 bit` });
  };
  useLayoutEffect(() => {
    const box = imgs.current, im = new Image();
    im.alt = p.t; im.src = src(p, 1600); im.srcset = srcSet(p); im.sizes = '60vw';
    box.append(im); fit();
    const old = [...box.children].slice(0, -1), caseChanged = prev.current && prev.current.k !== at.k;
    if (RM.matches || !prev.current) old.forEach(o => o.remove());
    else {
      gsap.fromTo(im, { opacity: 0, x: caseChanged ? 0 : at.dir * 24, scale: caseChanged ? 1.04 : 1 }, { opacity: 1, x: 0, scale: 1, duration: 0.45, ease: 'power3.out' });
      old.forEach(o => gsap.to(o, { opacity: 0, duration: 0.3, onComplete: () => o.remove() }));
    }
    prev.current = at;
    tabs.current?.querySelector('.dr-tab.on')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    wm.title(win.id, c.t + ' — Photoshop');
  }, [at.k, at.j]);
  useEffect(() => { const ro = new ResizeObserver(fit); ro.observe(cv.current); return () => ro.disconnect(); });
  useEffect(() => { art.current.classList.add('zt'); fit(); const t = setTimeout(() => art.current?.classList.remove('zt'), 400); return () => clearTimeout(t); }, [zoomed]);

  const show = (k, j, dir = 1) => { const n = CASES[k].photos.length; setAt({ k, j: (j + n) % n, dir }); };
  const step = d => {
    const n = c.photos.length, j = at.j + d;
    if (j >= n) show((at.k + 1) % CASES.length, 0, 1);
    else if (j < 0) { const k = (at.k - 1 + CASES.length) % CASES.length; show(k, CASES[k].photos.length - 1, -1); }
    else show(at.k, j, d);
  };
  useEffect(() => {
    const el = cv.current.closest('.win');
    const kd = e => { if (e.target.matches('input')) return; if (e.key === 'ArrowRight') step(1); if (e.key === 'ArrowLeft') step(-1); };
    el.addEventListener('keydown', kd); return () => el.removeEventListener('keydown', kd);
  });
  const filter = `brightness(${1 + adj.exp / 220}) contrast(${1 + adj.con / 160}) saturate(${1 + adj.sat / 100}) sepia(${adj.warm / 230})`;
  const toolSvg = DR_TOOLS.find(t => t[0] === tool)[2];
  const onCanvas = e => {
    if (tool === 'zoom') setZoomed(z => !z);
    else if (tool === 'move' && e.target.closest('.dr-art')) { const r = art.current.getBoundingClientRect(); step(e.clientX - r.left > r.width / 2 ? 1 : -1); }
  };
  return (
    <div className="dr">
      <div className="da-top" data-drag=""><span className="da-ttl">{`${c.t}.tif @ ${zoomed ? '85' : '50'}% (${p.t}, RGB/8)`}</span></div>
      <div className="dr-opt" data-drag="">
        <span className="dr-ti"><Svg html={SV(toolSvg)} /></span><span className="dr-o">Auto-select <b>Layer</b></span><span className="dr-o hide-m">Show transform controls</span><span className="tb-sp" />
        <button className="dr-nav" aria-label="Previous case" onClick={() => show((at.k - 1 + CASES.length) % CASES.length, 0, -1)}>‹</button>
        <span className="dr-cn">{`Case ${at.k + 1} of ${CASES.length}`}</span>
        <button className="dr-nav" aria-label="Next case" onClick={() => show((at.k + 1) % CASES.length, 0, 1)}>›</button>
      </div>
      <div className="dr-mid">
        <div className="dr-tools">
          {DR_TOOLS.map(([id, n, d]) => <button key={id} className={'dr-tool' + (tool === id ? ' on' : '')} aria-label={n} title={n} onClick={() => setTool(id)}><Svg html={SV(d)} /></button>)}
          <span className="dr-sw"><i /><i /></span>
        </div>
        <div className="dr-doc">
          <div className="dr-tabs" ref={tabs}>{CASES.map((cc, k) => <button key={cc.id} className={'dr-tab' + (k === at.k ? ' on' : '')} onClick={() => show(k, 0)}>{cc.t}.tif @ 50% <i>×</i></button>)}</div>
          <div className="dr-cv" ref={cv} data-tool={tool} onClick={onCanvas}>
            <div className="dr-art" ref={art}><div className="dr-imgs" ref={imgs} style={{ filter }} /><div className="dr-grain" style={{ backgroundImage: NOISE, opacity: adj.grain / 100 * 0.55 }} /></div>
          </div>
        </div>
        <div className="dr-pn">
          <section><h4>Adjustments <button className="dr-rs" onClick={() => setAdj(ADJ0)}>Reset</button></h4>
            {ADJ.map(([id, n, a, b]) => <label key={id} className="dr-sl"><span>{n}<em>{adj[id] > 0 && id !== 'grain' && id !== 'warm' ? '+' + adj[id] : adj[id]}</em></span>
              <input type="range" min={a} max={b} value={adj[id]} onChange={e => setAdj({ ...adj, [id]: +e.target.value })} /></label>)}
          </section>
          <section className="grow"><h4>Layers</h4>
            <div className="dr-ly">{c.photos.map((x, r) => ({ x, r })).reverse().map(({ x, r }) =>
              <button key={x.id} className={'dr-l' + (r === at.j ? ' on' : '')} onClick={() => show(at.k, r, r > at.j ? 1 : -1)}><span className="eye">{r === at.j ? '●' : ''}</span><img alt="" src={src(x, 480)} loading="lazy" /><span>{x.t}</span></button>)}</div>
          </section>
          <section className="dr-inf"><h4>Info</h4><p><b>{c.t}</b><br />{c.kind} · {c.year}</p><p className="m">{c.txt}</p></section>
        </div>
      </div>
      <div className="dr-st"><span className="dr-z">{info.z}</span><span className="dr-dim">{info.dim}</span><span className="tb-sp" /><span className="dr-hint">← → photos · click the canvas with the zoom tool</span></div>
    </div>
  );
}
