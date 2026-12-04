import { useEffect, useRef, useState } from 'react';
import { gsap } from '../lib/gsap.js';
import { RM, TOUCH } from '../lib/device.js';
import { bus } from '../lib/bus.js';
import { stage } from '../os/stage.js';
import { CASES, PHOTOS, src, srcSet } from '../data/photos.js';
import { INSTAGRAM, MAILTO, openFinder } from '../os/open.js';
import { createGrid } from './grid.js';

/* Preloader → an endless wall of every photograph (whole, never cropped) → click one to see it big,
   or "Enter the studio" to dive into the 3D room (the phone on touch devices). */
const N_PHOTOS = PHOTOS.length, N_SERIES = CASES.length;
const wawF = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Warsaw', hour: '2-digit', minute: '2-digit', hour12: false });

export default function Intro({ engine }) {
  const root = useRef(null), cv = useRef(null), ld = useRef(null), ui = useRef(null), tip = useRef(null), lb = useRef(null);
  const [studioP, setStudioP] = useState(0), [studioReady, setStudioReady] = useState(false);
  const [time, setTime] = useState(() => wawF.format(new Date()));
  const [box, setBox] = useState(null); // lightbox: { ci, i }
  const api = useRef({});

  useEffect(() => {
    const R = engine, html = document.documentElement, body = document.body, RMm = RM.matches;
    gsap.ticker.lagSmoothing(0); // animations keep real time even when a slow phone drops frames
    html.classList.add('intro'); bus.locked = true;
    R.setIntro(0); R.setHidden(true);
    const G = createGrid(cv.current, PHOTOS, { src, touch: TOUCH });
    api.current.G = G; window.__wall = G;

    /* clock */
    const ti = setInterval(() => setTime(wawF.format(new Date())), 10000);

    /* studio (3D) loading runs in the background; the wall doesn't wait for it */
    const offP = bus.on('progress', p => setStudioP(p));
    const offR = bus.on('ready', () => { setStudioP(1); setStudioReady(true); });

    /* hover label */
    G.onHover = t => {
      const el = tip.current; if (!el) return;
      if (t) { el.querySelector('b').textContent = CASES[t.p.ci].t; el.querySelector('i').textContent = CASES[t.p.ci].year; }
      el.classList.toggle('on', !!t); cv.current.style.cursor = t ? 'pointer' : '';
    };
    const tipMove = e => { if (tip.current) tip.current.style.transform = `translate(${e.clientX + 16}px, ${e.clientY + 18}px)`; };
    addEventListener('pointermove', tipMove);

    /* click a photo → see it whole */
    const onClick = e => {
      if (!G.interactive || G.wasDrag()) return;
      const t = G.pick(e.clientX, e.clientY); if (t) openBox(t.p.ci, t.p.i);
    };
    cv.current.addEventListener('click', onClick);

    /* preloader: counts the wall's photos in, then the wall comes up out of the dark */
    const L = { p: 0 }, cnt = ld.current.querySelector('.ld-n'), bar = ld.current.querySelector('.ld-bar i');
    const draw = () => { cnt.textContent = String(Math.round(L.p * 100)).padStart(3, '0'); bar.style.transform = `scaleX(${L.p})`; };
    const toP = gsap.quickTo(L, 'p', { duration: 0.6, ease: 'power2.out', onUpdate: draw });
    const t0 = performance.now();
    gsap.from(ld.current.querySelectorAll('.ld-w span'), { yPercent: 110, duration: 1, stagger: 0.035, ease: 'aOut', delay: 0.1 });
    let gone = false;
    G.load(p => toP(p * 0.98)).then(() => {
      const wait = Math.max(0, 1.5 - (performance.now() - t0) / 1000);
      gsap.to(L, { p: 1, duration: 0.5, delay: wait, ease: 'power2.inOut', onUpdate: draw, onComplete: reveal });
    });
    function reveal() {
      if (gone) return; gone = true;
      G.setRevealOrder();
      const S = G.S;
      if (RMm) { S.reveal = 1; S.zoom = 1; ld.current.style.display = 'none'; gsap.set(ui.current, { autoAlpha: 1 }); G.interactive = true; G.upgrade(); return; }
      S.zoom = 1.35; S.kBase += 0.22;
      gsap.timeline()
        .to(ld.current.querySelectorAll('.ld-w span'), { yPercent: -110, duration: 0.7, stagger: 0.025, ease: 'aInOut' })
        .to(ld.current.querySelectorAll('.ld-meta'), { autoAlpha: 0, duration: 0.4 }, 0)
        .to(ld.current, { autoAlpha: 0, duration: 0.6, ease: 'power1.inOut', onComplete: () => { ld.current.style.display = 'none'; } }, 0.45)
        .to(S, { reveal: 1, duration: 2.1, ease: 'power2.out' }, 0.45)
        .to(S, { zoom: 1, duration: 2.4, ease: 'aOut' }, 0.45)
        .to(S, { kBase: S.kBase - 0.22, duration: 2.4, ease: 'aOut' }, 0.45)
        .add(() => { G.nudge(0, -120); }, 0.5)
        .fromTo(ui.current, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.8, ease: 'power1.out' }, 1.5)
        .from(ui.current.querySelectorAll('.rv'), { y: 14, duration: 1, stagger: 0.05, ease: 'aOut' }, 1.5)
        .add(() => { G.interactive = true; G.upgrade(); }, 1.6);
    }

    /* enter the studio: the wall rushes past and goes dark, the 3D comes up behind it */
    api.current.enter = (after) => {
      if (api.current.entering || !api.current.ready) return;
      api.current.entering = true;
      G.interactive = false; tip.current && tip.current.classList.remove('on');
      const S = G.S, dur = RMm ? 0.01 : 1;
      R.setHidden(false);
      gsap.timeline({ onComplete: done })
        .to(ui.current, { autoAlpha: 0, duration: 0.4 * dur }, 0)
        .to(S, { zoom: 1.9, duration: 1.1 * dur, ease: 'power3.in' }, 0)
        .to(S, { kBase: S.kBase + 0.2, duration: 1.1 * dur, ease: 'power2.in' }, 0)
        .to(S, { dim: 0, duration: 0.9 * dur, ease: 'power1.in' }, 0.15 * dur)
        .add(() => { G.nudge(0, 900); }, 0)
        .to(root.current, { autoAlpha: 0, duration: 0.6 * dur, ease: 'power1.inOut' }, 0.85 * dur)
        .to({ p: 0 }, { p: 1, duration: 2 * dur, ease: 'aInOut', onUpdate() { R.setIntro(this.targets()[0].p); } }, 0.7 * dur);
      function done() {
        bus.locked = false; body.classList.add('in3d'); html.classList.remove('intro');
        root.current.style.display = 'none'; G.destroy();
        if (typeof after === 'function') { const go = () => (stage.state === 'scene' ? stage.sitDown(after) : setTimeout(go, 100)); go(); }
      }
    };

    const key = e => {
      if (api.current.box) return;
      if (e.key === 'Enter' && G.interactive) api.current.enter();
      const step = 160;
      if (G.interactive && ({ ArrowDown: 1, ArrowUp: 1, ArrowLeft: 1, ArrowRight: 1 })[e.key]) {
        e.preventDefault();
        G.nudge(e.key === 'ArrowLeft' ? step : e.key === 'ArrowRight' ? -step : 0, e.key === 'ArrowUp' ? step : e.key === 'ArrowDown' ? -step : 0);
      }
    };
    addEventListener('keydown', key);
    return () => { clearInterval(ti); offP(); offR(); removeEventListener('pointermove', tipMove); removeEventListener('keydown', key); };
  }, []);

  useEffect(() => { api.current.ready = studioReady; }, [studioReady]);

  /* ---------- lightbox: the whole photo, big ---------- */
  const tileOf = (ci, i) => api.current.G && api.current.G.tiles.find(t => t.p.ci === ci && t.p.i === i);
  function fitRect(p) {
    const W = innerWidth, H = innerHeight, mob = W < 760;
    const mw = mob ? W - 24 : W * 0.78, mh = mob ? H - 210 : H - 190, s = Math.min(mw / p.w, mh / p.h);
    const w = p.w * s, h = p.h * s;
    return { left: (W - w) / 2, top: (mob ? 70 : 84) + (mh - h) / 2, width: w, height: h };
  }
  function openBox(ci, i) { api.current.G.interactive = false; setBox({ ci, i, n: Date.now() }); }
  function closeBox() {
    const G = api.current.G, b = api.current.box; if (!b) return;
    const el = lb.current, img = el.querySelector('.lb-img'), t = tileOf(b.ci, b.i);
    const done = () => { if (t) t.hidden = false; api.current.box = null; setBox(null); G.interactive = true; };
    if (RM.matches || !t || !t.mesh.visible) { gsap.to(el, { autoAlpha: 0, duration: 0.25, onComplete: done }); return; }
    const r = G.rectOf(t), cur = img.getBoundingClientRect();
    gsap.to(el.querySelectorAll('.lb-ui'), { autoAlpha: 0, duration: 0.2 });
    gsap.to(el.querySelector('.lb-bg'), { autoAlpha: 0, duration: 0.5, delay: 0.1 });
    gsap.to(img, { x: r.left - cur.left, y: r.top - cur.top, scaleX: r.width / cur.width, scaleY: r.height / cur.height, duration: 0.6, ease: 'aInOut', onComplete: () => { done(); } });
  }
  function step(d) {
    const b = api.current.box; if (!b) return;
    const c = CASES[b.ci], i = (b.i + d + c.photos.length) % c.photos.length;
    const t0 = tileOf(b.ci, b.i); if (t0) t0.hidden = false;
    const t1 = tileOf(b.ci, i); if (t1) t1.hidden = true;
    api.current.box = { ...b, i }; setBox({ ...b, i, swap: d });
  }
  // FLIP in on open, crossfade on step
  useEffect(() => {
    if (!box) return;
    const el = lb.current, img = el.querySelector('.lb-img'), p = CASES[box.ci].photos[box.i], r = fitRect(p);
    Object.assign(img.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
    api.current.box = box;
    if (box.swap !== undefined) { gsap.fromTo(img, { opacity: 0, x: 24 * box.swap }, { opacity: 1, x: 0, duration: 0.5, ease: 'aOut' }); return; }
    const G = api.current.G, t = tileOf(box.ci, box.i);
    gsap.set(el, { autoAlpha: 1 });
    gsap.fromTo(el.querySelector('.lb-bg'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.5 });
    gsap.fromTo(el.querySelectorAll('.lb-ui'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.5, delay: 0.35 });
    if (t && !RM.matches) {
      const s = G.rectOf(t); t.hidden = true;
      gsap.fromTo(img, { x: s.left - r.left, y: s.top - r.top, scaleX: s.width / r.width, scaleY: s.height / r.height, opacity: 1 },
        { x: 0, y: 0, scaleX: 1, scaleY: 1, duration: 0.75, ease: 'aInOut' });
    } else gsap.fromTo(img, { opacity: 0 }, { opacity: 1, x: 0, y: 0, scaleX: 1, scaleY: 1, duration: 0.3 });
  }, [box]);
  useEffect(() => {
    if (!box) return;
    const k = e => { if (e.key === 'Escape') closeBox(); if (e.key === 'ArrowRight') step(1); if (e.key === 'ArrowLeft') step(-1); };
    addEventListener('keydown', k);
    const onR = () => { const img = lb.current.querySelector('.lb-img'), b = api.current.box, r = fitRect(CASES[b.ci].photos[b.i]); Object.assign(img.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' }); };
    addEventListener('resize', onR);
    return () => { removeEventListener('keydown', k); removeEventListener('resize', onR); };
  }, [box]);
  // swipe between photos on touch
  const sw = useRef(null);
  const swDown = e => { sw.current = { x: e.clientX, y: e.clientY }; };
  const swUp = e => { const s = sw.current; sw.current = null; if (!s) return; const dx = e.clientX - s.x, dy = e.clientY - s.y; if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) step(dx < 0 ? 1 : -1); else if (dy > 90) closeBox(); };

  const openSeries = () => { const b = api.current.box; if (!b) return; const ci = b.ci; closeBoxQuick(); api.current.enter(() => openFinder({ sec: 'case:' + ci })); };
  function closeBoxQuick() { const b = api.current.box; const t = b && tileOf(b.ci, b.i); if (t) t.hidden = false; api.current.box = null; gsap.to(lb.current, { autoAlpha: 0, duration: 0.3, onComplete: () => setBox(null) }); }

  const bp = box && CASES[box.ci].photos[box.i], bc = box && CASES[box.ci];
  const pct = Math.round(studioP * 100);

  return (
    <div id="intro" ref={root}>
      <canvas id="iwall" ref={cv} aria-label={`A wall of ${N_PHOTOS} photographs — drag to explore, click one to see it whole`} />
      <div className="wall-tip" ref={tip} aria-hidden="true"><b /><i /></div>

      <div className="iui" ref={ui}>
        <header className="itop">
          <div className="rv brand"><span className="wmk">anastasia</span><span className="mu">Photographer · Warsaw</span></div>
          <nav className="rv lnk">
            <a href={INSTAGRAM} target="_blank" rel="noopener"><span className="u">Instagram</span></a>
            <a href={`mailto:${MAILTO}`}><span className="u">Email</span></a>
            <span className="mu clk">Warsaw {time}</span>
          </nav>
        </header>
        <div className="ibot">
          <p className="rv mono mu">{TOUCH ? 'Drag' : 'Drag or scroll'} to explore · {N_SERIES} series · {N_PHOTOS} photographs</p>
          <div className="rv pills">
            <button className={'pill pri' + (studioReady ? '' : ' wait')} onClick={() => api.current.enter && api.current.enter()} disabled={!studioReady}>
              {studioReady ? <>Enter the studio <span aria-hidden="true">→</span></> : <>Studio loading <span className="mono">{String(pct).padStart(2, '0')}%</span></>}
              <i className="pill-p" style={{ transform: `scaleX(${studioReady ? 1 : studioP})` }} />
            </button>
          </div>
          <p className="rv mono mu r">{TOUCH ? 'Tap' : 'Click'} a photo to see it whole</p>
        </div>
      </div>

      <div id="ld" ref={ld}>
        <div className="ld-w" aria-label="anastasia">{'anastasia'.split('').map((c, i) => <span key={i}>{c}</span>)}</div>
        <div className="ld-meta mono"><span>Photographer — Warsaw</span><span><span className="ld-n">000</span></span></div>
        <div className="ld-meta ld-bar"><i /></div>
      </div>

      {box && <div id="lb" ref={lb} role="dialog" aria-modal="true" aria-label={`${bc.t}, photo ${box.i + 1} of ${bc.photos.length}`} onPointerDown={swDown} onPointerUp={swUp}>
        <div className="lb-bg" onClick={closeBox} />
        <img className="lb-img" src={src(bp, 960)} srcSet={srcSet(bp)} sizes="90vw" alt={`${bc.t} — ${box.i + 1}`} style={{ backgroundImage: bp.blur ? `url(${bp.blur})` : undefined }} onClick={closeBox} draggable="false" />
        <div className="lb-ui lb-top">
          <div><b>{bc.t}</b><span className="mu">{bc.kind} · {bc.year}</span></div>
          <button className="lb-x" onClick={closeBox} aria-label="Close">Close <span aria-hidden="true">✕</span></button>
        </div>
        <div className="lb-ui lb-bot">
          <div className="lb-nav">
            <button onClick={() => step(-1)} aria-label="Previous photo">←</button>
            <span className="mono">{String(box.i + 1).padStart(2, '0')} / {String(bc.photos.length).padStart(2, '0')}</span>
            <button onClick={() => step(1)} aria-label="Next photo">→</button>
          </div>
          <button className="pill pri" onClick={openSeries} disabled={!studioReady}>{studioReady ? <>Open the series in the studio <span aria-hidden="true">→</span></> : <>Studio loading {pct}%</>}</button>
        </div>
      </div>}
    </div>
  );
}
