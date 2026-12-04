import { useEffect, useRef, useState } from 'react';
import { gsap } from '../lib/gsap.js';
import { RM, TOUCH } from '../lib/device.js';
import { bus } from '../lib/bus.js';
import { stage } from '../os/stage.js';
import { CASES, PHOTOS, src, srcSet } from '../data/photos.js';
import { INSTAGRAM, MAILTO, openFinder } from '../os/open.js';
import { createGrid } from './grid.js';

/* Preloader (photos flick through a frame, a big counter) → the last photo flies into its place in an endless wall
   of every photograph (whole, never cropped) → "Enter" → a statement scrubbed in by scrolling →
   desktop: the 3D room · phones: straight into the iPhone screen. */
const N_PHOTOS = PHOTOS.length, N_SERIES = CASES.length;
const wawF = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Warsaw', hour: '2-digit', minute: '2-digit', hour12: false });
const STATEMENT = ['Every photograph starts with light, a face and a moment.', 'Then a little grain, so it feels alive.',
  `Step inside — every series lives ${TOUCH ? 'in the phone' : 'on the laptop'}.`];
const ENTER = TOUCH ? 'Open the portfolio' : 'Enter the studio';

export default function Intro({ engine, macEl }) {
  const root = useRef(null), cv = useRef(null), ld = useRef(null), ui = useRef(null), tip = useRef(null), lb = useRef(null), stx = useRef(null);
  const [studioP, setStudioP] = useState(TOUCH ? 1 : 0), [studioReady, setStudioReady] = useState(TOUCH);
  const [time, setTime] = useState(() => wawF.format(new Date()));
  const [box, setBox] = useState(null); // lightbox: { ci, i }
  const api = useRef({ ready: TOUCH });

  useEffect(() => {
    const R = engine, html = document.documentElement, body = document.body, RMm = RM.matches;
    gsap.ticker.lagSmoothing(0); // animations keep real time even when a slow device drops frames
    html.classList.add('intro'); bus.locked = true;
    if (R) { R.setIntro(0); R.setHidden(true); }
    const G = createGrid(cv.current, PHOTOS, { src, touch: TOUCH });
    api.current.G = G; window.__wall = G;
    const S = G.S;

    const ti = setInterval(() => setTime(wawF.format(new Date())), 10000);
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
    const onClick = e => { if (!G.interactive || G.wasDrag()) return; const t = G.pick(e.clientX, e.clientY); if (t) openBox(t.p.ci, t.p.i); };
    cv.current.addEventListener('click', onClick);

    /* ---------- preloader: photos flick through a frame while the wall loads ---------- */
    const L = { p: 0 }, el = ld.current, cnt = el.querySelector('.pl-n'), cap = el.querySelector('.pl-cap'), fr = el.querySelector('.pl-frame'), img = fr.querySelector('img');
    const FH = () => innerHeight * (innerWidth < 760 ? 0.38 : 0.46);
    const show = t => {
      if (!t || !t.tex) return;
      const h = FH(), w = h * t.p.w / t.p.h;
      fr.style.width = w + 'px'; fr.style.height = h + 'px';
      img.src = t.tex.image.src;
      cap.textContent = `${CASES[t.p.ci].t} — ${CASES[t.p.ci].year}`;
    };
    const draw = () => { cnt.textContent = String(Math.min(100, Math.round(L.p * 100))).padStart(2, '0'); };
    const toP = gsap.quickTo(L, 'p', { duration: 0.5, ease: 'power2.out', onUpdate: draw });
    const t0 = performance.now();
    let flick = 0;
    const flickI = setInterval(() => { // a new photo every ~170 ms, from the ones already loaded
      const ready = G.tiles.filter(t => t.tex); if (!ready.length) return;
      show(ready[(flick++ * 7) % ready.length]);
      if (flick === 1) gsap.fromTo(fr, { clipPath: 'inset(50% 0% 50% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.9, ease: 'aInOut' });
    }, RMm ? 600 : 170);
    gsap.from(el.querySelectorAll('.pl-top > *, .pl-bot > *'), { autoAlpha: 0, y: 10, duration: 0.8, stagger: 0.06, ease: 'aOut', delay: 0.15 });
    let revealed = false;
    G.load(p => toP(p * 0.97)).then(() => {
      const wait = Math.max(0, 1.8 - (performance.now() - t0) / 1000);
      gsap.to(L, { p: 1, duration: 0.6, delay: wait, ease: 'power2.inOut', onUpdate: draw, onComplete: reveal });
    });

    /* ---------- the last photo flies into its place; the wall rises around it ---------- */
    function reveal() {
      if (revealed) return; revealed = true;
      clearInterval(flickI);
      const c = G.centreTile(); show(c); c.hidden = true;
      G.setRevealOrder(c);
      if (RMm) { S.reveal = 1; c.hidden = false; el.style.display = 'none'; gsap.set(ui.current, { autoAlpha: 1 }); G.interactive = true; G.upgrade(); return; }
      const K0 = S.kBase; S.zoom = 1.22; S.kBase = K0 + 0.12;
      const fRect = fr.getBoundingClientRect(), to = G.rectOf(c, { zoom: 1, k: K0 });
      // lift the photo out of the preloader layer so the layer can fade while it travels
      const fly = img.cloneNode(); fly.className = 'pl-fly';
      Object.assign(fly.style, { left: to.left + 'px', top: to.top + 'px', width: to.width + 'px', height: to.height + 'px' });
      root.current.appendChild(fly); fr.style.visibility = 'hidden';
      gsap.timeline()
        .to(el.querySelectorAll('.pl-top > *, .pl-bot > *'), { autoAlpha: 0, y: -10, duration: 0.45, stagger: 0.03, ease: 'power2.in' }, 0)
        .to(el, { autoAlpha: 0, duration: 0.5, onComplete: () => { el.style.display = 'none'; } }, 0.2)
        .fromTo(fly, { x: fRect.left - to.left, y: fRect.top - to.top, scaleX: fRect.width / to.width, scaleY: fRect.height / to.height, filter: 'brightness(1)' },
          { x: 0, y: 0, scaleX: 1, scaleY: 1, filter: `brightness(${S.dim})`, duration: 1.25, ease: 'aInOut' }, 0.1)
        .to(S, { reveal: 1, duration: 2, ease: 'power2.out' }, 0.55)
        .to(S, { zoom: 1, kBase: K0, duration: 1.25, ease: 'aInOut' }, 0.1)
        .add(() => { c.hidden = false; c.b = S.dim; }, 1.36)
        .to(fly, { autoAlpha: 0, duration: 0.2, onComplete: () => fly.remove() }, 1.4)
        .fromTo(ui.current, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.8, ease: 'power1.out' }, 1.2)
        .from(ui.current.querySelectorAll('.rv'), { y: 14, duration: 1, stagger: 0.05, ease: 'aOut' }, 1.2)
        .add(() => { G.interactive = true; G.upgrade(); }, 1.3);
    }

    /* ---------- Enter → the statement, scrubbed in by scrolling / dragging ---------- */
    const words = [...stx.current.querySelectorAll('.w')], bar = stx.current.querySelector('.stx-bar i');
    const P = { t: 0, c: 0, on: false, auto: 0 };
    const paint = () => {
      const n = words.length, c = P.c * 1.12;
      for (let k = 0; k < n; k++) { const a = Math.max(0, Math.min(1, (c - k / n) * n / 3.2)); words[k].style.opacity = 0.13 + a * 0.87; }
      bar.style.transform = `scaleX(${P.c})`;
    };
    const scrub = d => { if (!P.on) return; P.t = Math.max(0, Math.min(1, P.t + d)); P.auto = performance.now(); };
    const wheelS = e => { if (!P.on) return; e.preventDefault(); scrub((e.deltaMode === 1 ? 32 : 1) * e.deltaY / 1300); };
    let ty = null;
    const tdown = e => { if (P.on) ty = e.clientY; };
    const tmove = e => { if (!P.on || ty === null) return; scrub((ty - e.clientY) / (innerHeight * 1.4)); ty = e.clientY; };
    const tup = () => { ty = null; };
    addEventListener('wheel', wheelS, { passive: false });
    addEventListener('pointerdown', tdown); addEventListener('pointermove', tmove); addEventListener('pointerup', tup); addEventListener('pointercancel', tup);
    const stTick = () => {
      if (!P.on) return;
      if (performance.now() - P.auto > 2200) P.t = Math.min(1, P.t + 0.0022); // drifts on by itself if you just watch
      P.c += (P.t - P.c) * 0.08;
      paint();
      if (P.c > 0.995) { P.on = false; finish(); }
    };
    gsap.ticker.add(stTick);

    api.current.enter = (after, direct) => {
      if (api.current.entering || !api.current.ready) return;
      api.current.entering = true;
      G.interactive = false; tip.current && tip.current.classList.remove('on');
      api.current.after = after;
      if (direct || RMm) { finish(); return; }
      gsap.timeline()
        .to(ui.current, { autoAlpha: 0, duration: 0.4 }, 0)
        .to(S, { dim: 0.16, duration: 1, ease: 'power2.inOut' }, 0)
        .to(S, { zoom: 1.08, duration: 1.4, ease: 'aInOut' }, 0)
        .set(stx.current, { autoAlpha: 1 }, 0.3)
        .from(stx.current.querySelectorAll('.stx-lab > *, .stx-foot > *'), { autoAlpha: 0, y: 10, duration: 0.7, stagger: 0.05, ease: 'aOut' }, 0.3)
        .add(() => { paint(); P.on = true; P.auto = performance.now() - 1000; }, 0.35)
        .from(words, { y: 18, duration: 0.8, stagger: 0.012, ease: 'aOut' }, 0.35);
    };
    api.current.skip = () => { if (P.on) { P.on = false; finish(); } };

    /* ---------- out: desktop → the 3D room; phone → the iPhone screen ---------- */
    function finish() {
      const after = api.current.after;
      gsap.to(stx.current, { autoAlpha: 0, duration: 0.45 });
      if (TOUCH) toPhone(after); else toRoom(after);
    }
    function toRoom(after) {
      const dur = RMm ? 0.01 : 1;
      R.setHidden(false);
      gsap.timeline({ onComplete: done })
        .to(ui.current, { autoAlpha: 0, duration: 0.3 * dur }, 0)
        .to(S, { zoom: 1.9, duration: 1.1 * dur, ease: 'power3.in' }, 0)
        .to(S, { kBase: S.kBase + 0.2, duration: 1.1 * dur, ease: 'power2.in' }, 0)
        .to(S, { dim: 0, duration: 0.8 * dur, ease: 'power1.in' }, 0)
        .add(() => { G.nudge(0, 900); }, 0)
        .to(root.current, { autoAlpha: 0, duration: 0.6 * dur, ease: 'power1.inOut' }, 0.75 * dur)
        .to({ p: 0 }, { p: 1, duration: 2 * dur, ease: 'aInOut', onUpdate() { R.setIntro(this.targets()[0].p); } }, 0.6 * dur);
      function done() {
        bus.locked = false; body.classList.add('in3d'); html.classList.remove('intro');
        root.current.style.display = 'none'; G.destroy();
        if (typeof after === 'function') { const go = () => (stage.state === 'scene' ? stage.sitDown(after) : setTimeout(go, 100)); go(); }
      }
    }
    function toPhone(after) {
      // the portfolio opens as the phone's own screen: it grows from a phone-shaped window to fill the display
      const W = innerWidth, H = innerHeight, pw = Math.min(W * 0.62, 300), ph = Math.min(H * 0.7, pw * 2.16), ix = (W - pw) / 2, iy = (H - ph) / 2;
      const Q = { x: ix, y: iy, r: 46, s: 0.94 };
      const clip = () => { const v = `inset(${Q.y}px ${Q.x}px ${Q.y}px ${Q.x}px round ${Q.r}px)`; macEl.style.clipPath = v; macEl.style.webkitClipPath = v; macEl.style.transform = `scale(${Q.s})`; };
      stage.state = 'mac'; bus.locked = false;
      clip(); macEl.style.visibility = ''; macEl.classList.add('booted');
      body.classList.add('on-mac', 'in3d');
      const dur = RMm ? 0.01 : 1;
      gsap.timeline({ onComplete: done })
        .to(ui.current, { autoAlpha: 0, duration: 0.3 * dur }, 0)
        .to(S, { dim: 0, zoom: 0.9, duration: 0.8 * dur, ease: 'power2.inOut' }, 0)
        .fromTo(macEl, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.5 * dur, ease: 'power1.out' }, 0.1 * dur)
        .to(Q, { x: 0, y: 0, r: 0, s: 1, duration: 1.1 * dur, ease: 'aInOut', onUpdate: clip }, 0.35 * dur)
        .add(() => macEl.classList.add('icons-in'), 0.75 * dur)
        .to(root.current, { autoAlpha: 0, duration: 0.4 * dur }, 0.9 * dur);
      function done() {
        macEl.style.clipPath = macEl.style.webkitClipPath = macEl.style.transform = '';
        html.classList.remove('intro'); root.current.style.display = 'none'; G.destroy();
        if (typeof after === 'function') setTimeout(after, 150);
      }
    }

    const key = e => {
      if (api.current.box) return;
      if (P.on) { if (e.key === 'ArrowDown' || e.key === ' ' || e.key === 'PageDown') { e.preventDefault(); scrub(0.12); } if (e.key === 'ArrowUp' || e.key === 'PageUp') scrub(-0.12); if (e.key === 'Enter' || e.key === 'Escape') api.current.skip(); return; }
      if (e.key === 'Enter' && G.interactive) api.current.enter();
      const step = 160;
      if (G.interactive && ({ ArrowDown: 1, ArrowUp: 1, ArrowLeft: 1, ArrowRight: 1 })[e.key]) {
        e.preventDefault();
        G.nudge(e.key === 'ArrowLeft' ? step : e.key === 'ArrowRight' ? -step : 0, e.key === 'ArrowUp' ? step : e.key === 'ArrowDown' ? -step : 0);
      }
    };
    addEventListener('keydown', key);
    return () => { clearInterval(ti); clearInterval(flickI); offP(); offR(); gsap.ticker.remove(stTick);
      removeEventListener('pointermove', tipMove); removeEventListener('keydown', key); removeEventListener('wheel', wheelS);
      removeEventListener('pointerdown', tdown); removeEventListener('pointermove', tmove); removeEventListener('pointerup', tup); removeEventListener('pointercancel', tup); };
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
  function openBox(ci, i) { api.current.G.interactive = false; setBox({ ci, i }); }
  function closeBox() {
    const G = api.current.G, b = api.current.box; if (!b) return;
    const el = lb.current, img = el.querySelector('.lb-img'), t = tileOf(b.ci, b.i);
    const done = () => { if (t) t.hidden = false; api.current.box = null; setBox(null); G.interactive = true; };
    if (RM.matches || !t || !t.mesh.visible) { gsap.to(el, { autoAlpha: 0, duration: 0.25, onComplete: done }); return; }
    const r = G.rectOf(t), cur = img.getBoundingClientRect();
    gsap.to(el.querySelectorAll('.lb-ui'), { autoAlpha: 0, duration: 0.2 });
    gsap.to(el.querySelector('.lb-bg'), { autoAlpha: 0, duration: 0.5, delay: 0.1 });
    gsap.to(img, { x: r.left - cur.left, y: r.top - cur.top, scaleX: r.width / cur.width, scaleY: r.height / cur.height, duration: 0.6, ease: 'aInOut', onComplete: done });
  }
  function step(d) {
    const b = api.current.box; if (!b) return;
    const c = CASES[b.ci], i = (b.i + d + c.photos.length) % c.photos.length;
    const t0 = tileOf(b.ci, b.i); if (t0) t0.hidden = false;
    const t1 = tileOf(b.ci, i); if (t1) t1.hidden = true;
    setBox({ ...b, i, swap: d });
  }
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
  const sw = useRef(null);
  const swDown = e => { sw.current = { x: e.clientX, y: e.clientY }; };
  const swUp = e => { const s = sw.current; sw.current = null; if (!s) return; const dx = e.clientX - s.x, dy = e.clientY - s.y; if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) step(dx < 0 ? 1 : -1); else if (dy > 90) closeBox(); };
  const openSeries = () => {
    const b = api.current.box; if (!b || !api.current.ready) return; const ci = b.ci;
    const t = tileOf(b.ci, b.i); if (t) t.hidden = false; api.current.box = null;
    gsap.to(lb.current, { autoAlpha: 0, duration: 0.3, onComplete: () => setBox(null) });
    api.current.enter(() => openFinder({ sec: 'case:' + ci }), true);
  };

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
              {studioReady ? <>{ENTER} <span aria-hidden="true">→</span></> : <>Studio loading <span className="mono">{String(pct).padStart(2, '0')}%</span></>}
              <i className="pill-p" style={{ transform: `scaleX(${studioReady ? 1 : studioP})` }} />
            </button>
          </div>
          <p className="rv mono mu r">{TOUCH ? 'Tap' : 'Click'} a photo to see it whole</p>
        </div>
      </div>

      <section className="stx" ref={stx} aria-label="About">
        <div className="stx-lab mono"><span>01 / About</span><span>Warsaw, 52.23° N · {time} CET</span></div>
        <p className="stx-t">{STATEMENT.map((s, si) => <span key={si} className={si === 1 ? 'mu2' : ''}>{s.split(' ').map((w, wi) => <span key={wi} className="w">{w} </span>)}</span>)}</p>
        <div className="stx-foot mono"><span>{TOUCH ? 'Swipe up' : 'Scroll'} to continue</span><span className="stx-bar"><i /></span><button className="stx-skip" onClick={() => api.current.skip && api.current.skip()}>Skip →</button></div>
      </section>

      <div id="ld" ref={ld}>
        <div className="pl-top"><div className="brand"><span className="wmk">anastasia</span><span className="mu">Photographer · Warsaw</span></div><span className="mono mu">Portfolio © 2026</span></div>
        <div className="pl-frame"><img alt="" /></div>
        <div className="pl-bot"><span className="pl-cap mono mu">Loading</span><span className="pl-n">00</span></div>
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
          <button className="pill pri" onClick={openSeries} disabled={!studioReady}>{studioReady ? <>Open the series {TOUCH ? '' : 'in the studio '}<span aria-hidden="true">→</span></> : <>Studio loading {pct}%</>}</button>
        </div>
      </div>}
    </div>
  );
}
