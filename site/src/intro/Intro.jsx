import { useEffect, useRef, useState } from 'react';
import { gsap } from '../lib/gsap.js';
import { RM, TOUCH } from '../lib/device.js';
import { bus } from '../lib/bus.js';
import { stage } from '../os/stage.js';
import { CASES, src, srcSet } from '../data/photos.js';
import { INSTAGRAM, MAILTO, openFinder } from '../os/open.js';
import { PreMarkup, preController, pickVariant } from './preloaders.jsx';
import { LISTS, PAIR, pickList } from './lists/index.js';

/* The intro shell: preloader → a case list (one of several versions, ?v=) → "Enter" → a statement scrubbed in →
   desktop: a continuous dive into the 3D room · phones: straight into the iPhone screen.
   The shell owns the preloader, header/footer, the big photo view, the statement and the way out. */
const wawF = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Warsaw', hour: '2-digit', minute: '2-digit', hour12: false });
const STATEMENT = ['Every photograph starts with light, a face and a moment.', 'Then a little grain, so it feels alive.',
  `Step inside — every series lives ${TOUCH ? 'in the phone' : 'on the laptop'}.`];
const ENTER = TOUCH ? 'Open the portfolio' : 'Enter the studio';
const V = pickList(), LIST = LISTS[V], PL = pickVariant(PAIR[V]);

export default function Intro({ engine, macEl }) {
  const root = useRef(null), ld = useRef(null), lst = useRef(null), ui = useRef(null), lb = useRef(null), stx = useRef(null), dim = useRef(null);
  const [studioP, setStudioP] = useState(TOUCH ? 1 : 0), [studioReady, setStudioReady] = useState(TOUCH);
  const [time, setTime] = useState(() => wawF.format(new Date()));
  const [box, setBox] = useState(null);
  const api = useRef({ ready: TOUCH });

  useEffect(() => {
    const R = engine, html = document.documentElement, body = document.body, RMm = RM.matches, mob = innerWidth < 760;
    gsap.ticker.lagSmoothing(0);
    html.classList.add('intro'); bus.locked = true;
    if (R) { R.setIntro(0); R.setHidden(true); }
    const ti = setInterval(() => setTime(wawF.format(new Date())), 10000);
    const offP = bus.on('progress', p => setStudioP(p));
    const offR = bus.on('ready', () => { setStudioP(1); setStudioReady(true); });
    const P = { t: 0, c: 0, on: false, auto: 0 };
    const busy = () => !!api.current.box || P.on || !!api.current.entering;

    /* the case list */
    const L = LIST.create(lst.current, { RMm, mob, busy, openBox: (ci, i) => openBox(ci, i), openSeries: ci => openSeriesNow(ci), enter: direct => api.current.enter && api.current.enter(undefined, direct) });
    api.current.L = L;

    /* preloader */
    const el = ld.current, PC = preController(PL, el, RMm);
    const P0 = { p: 0 };
    const draw = () => PC.set(P0.p);
    const toP = gsap.quickTo(P0, 'p', { duration: 0.6, ease: 'power2.out', onUpdate: draw });
    const t0 = performance.now();
    let ready = false;
    function setLoad(p) {
      if (ready) return; toP(Math.min(0.97, p));
      if (p >= 1 || (p >= 0.6 && performance.now() - t0 > 9000)) {
        ready = true;
        gsap.to(P0, { p: 1, duration: 0.7, delay: Math.max(0, 2.4 - (performance.now() - t0) / 1000), ease: 'power2.inOut', onUpdate: draw, onComplete: lightsOn });
      }
    }
    if (L.images) {
      const imgs = L.images(); let n = 0;
      const one = () => setLoad(++n / imgs.length);
      imgs.forEach(im => { if (im.complete && im.naturalWidth) one(); else { im.addEventListener('load', one, { once: true }); im.addEventListener('error', one, { once: true }); } });
    } else L.load(p => setLoad(p)).then(() => setLoad(1));
    const safety = setTimeout(() => setLoad(1), 20000); // never hold anyone forever on a slow connection
    PC.intro();

    let lit = false;
    function lightsOn() {
      if (lit) return; lit = true; clearTimeout(safety);
      if (RMm) { el.style.display = 'none'; PC.kill(); gsap.set(ui.current, { autoAlpha: 1 }); L.reveal(gsap.timeline(), 0); L.setActive(true); return; }
      const tl = gsap.timeline(), t = PC.out(tl);
      tl.add(() => { el.style.display = 'none'; }, '>');
      L.reveal(tl, t);
      tl.fromTo(ui.current, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.8 }, t + 0.6)
        .from(ui.current.querySelectorAll('.rv'), { y: 14, duration: 1, stagger: 0.05, ease: 'aOut' }, t + 0.6)
        .add(() => L.setActive(true), t + 0.5);
    }

    /* Enter → the list goes dark, the statement is scrubbed in */
    const words = [...stx.current.querySelectorAll('.w')], bar = stx.current.querySelector('.stx-bar i');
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
      P.c += (P.t - P.c) * 0.08; paint();
      if (P.c > 0.995) { P.on = false; finish(); }
    };
    gsap.ticker.add(stTick);

    api.current.enter = (after, direct) => {
      if (api.current.entering || !api.current.ready) return;
      api.current.entering = true; L.setActive(false);
      api.current.after = after;
      if (direct || RMm) { finish(); return; }
      gsap.timeline()
        .to(ui.current, { autoAlpha: 0, duration: 0.4 }, 0)
        .to(dim.current, { autoAlpha: 1, duration: 1.1, ease: 'power2.inOut' }, 0)
        .set(stx.current, { autoAlpha: 1 }, 0.35)
        .from(stx.current.querySelectorAll('.stx-lab > *, .stx-foot > *'), { autoAlpha: 0, y: 10, duration: 0.7, stagger: 0.05, ease: 'aOut' }, 0.35)
        .add(() => { paint(); P.on = true; P.auto = performance.now() - 1000; }, 0.4)
        .from(words, { y: 18, duration: 0.8, stagger: 0.012, ease: 'aOut' }, 0.4);
    };
    api.current.skip = () => { if (P.on) { P.on = false; finish(); } };

    function finish() {
      const after = api.current.after;
      if (TOUCH) { gsap.to(stx.current, { autoAlpha: 0, duration: 0.45 }); toPhone(after); } else toRoom(after);
    }
    let gone = false;
    const kill = () => { if (!gone) { gone = true; L.destroy(); } };
    function teardown() { gsap.ticker.remove(stTick); kill(); html.classList.remove('intro'); root.current.style.display = 'none'; }
    function toRoom(after) {
      // one continuous move forward: the words rush past the camera and the room comes out of the dark already gliding in
      const dur = RMm ? 0.01 : 1;
      gsap.killTweensOf(stx.current);
      R.setHidden(false);
      gsap.set(stx.current, { autoAlpha: 1 });
      gsap.timeline({ onComplete: done })
        .to(ui.current, { autoAlpha: 0, duration: 0.3 * dur }, 0)
        .to(dim.current, { autoAlpha: 1, duration: 0.3 * dur }, 0)
        .to(stx.current.querySelectorAll('.stx-lab, .stx-foot'), { autoAlpha: 0, duration: 0.3 * dur }, 0)
        .to(stx.current.querySelector('.stx-t'), { scale: 3.2, duration: 1.1 * dur, ease: 'power3.in' }, 0)
        .to(words, { opacity: 0, filter: 'blur(10px)', duration: 0.7 * dur, ease: 'power2.in', stagger: { each: 0.004, from: 'center' } }, 0.3 * dur)
        .to({ p: 0 }, { p: 1, duration: 3.2 * dur, ease: 'none', onUpdate() { R.setIntro(this.targets()[0].p); } }, 0.55 * dur)
        .to(root.current, { autoAlpha: 0, duration: 1.1 * dur, ease: 'power1.inOut' }, 0.6 * dur);
      function done() {
        bus.locked = false; body.classList.add('in3d'); teardown();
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
        .to(dim.current, { autoAlpha: 1, duration: 0.6 * dur }, 0)
        .fromTo(macEl, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.5 * dur, ease: 'power1.out' }, 0.1 * dur)
        .to(Q, { x: 0, y: 0, r: 0, s: 1, duration: 1.1 * dur, ease: 'aInOut', onUpdate: clip }, 0.35 * dur)
        .add(() => macEl.classList.add('icons-in'), 0.75 * dur)
        .to(root.current, { autoAlpha: 0, duration: 0.4 * dur }, 0.9 * dur);
      function done() {
        macEl.style.clipPath = macEl.style.webkitClipPath = macEl.style.transform = '';
        teardown();
        if (typeof after === 'function') setTimeout(after, 150);
      }
    }
    function openSeriesNow(ci) { api.current.enter(() => openFinder({ sec: 'case:' + ci }), true); }

    const key = e => {
      if (api.current.box) return;
      if (P.on) { if (e.key === 'ArrowDown' || e.key === ' ' || e.key === 'PageDown') { e.preventDefault(); scrub(0.12); } if (e.key === 'ArrowUp' || e.key === 'PageUp') scrub(-0.12); if (e.key === 'Enter' || e.key === 'Escape') api.current.skip(); return; }
      if (!lit || api.current.entering) return;
      if (e.key === 'Enter' && !(e.target.closest && e.target.closest('button,a'))) { api.current.enter(); return; }
      L.key && L.key(e);
    };
    addEventListener('keydown', key);
    window.__intro = { V, PL, L }; window.__slow = k => gsap.globalTimeline.timeScale(k || 1 / 6);
    return () => { clearInterval(ti); clearTimeout(safety); PC.kill(); offP(); offR(); gsap.ticker.remove(stTick); kill();
      removeEventListener('wheel', wheelS); removeEventListener('keydown', key);
      removeEventListener('pointerdown', tdown); removeEventListener('pointermove', tmove); removeEventListener('pointerup', tup); removeEventListener('pointercancel', tup); };
  }, []);

  useEffect(() => { api.current.ready = studioReady; }, [studioReady]);

  /* ---------- the big view: the whole photo ---------- */
  const Lc = () => api.current.L;
  function fitRect(p) {
    const W = innerWidth, H = innerHeight, mob = W < 760;
    const mw = mob ? W - 24 : W * 0.78, mh = mob ? H - 210 : H - 190, s = Math.min(mw / p.w, mh / p.h);
    const w = p.w * s, h = p.h * s;
    return { left: (W - w) / 2, top: (mob ? 70 : 84) + (mh - h) / 2, width: w, height: h };
  }
  function openBox(ci, i) { api.current.from = Lc().rectOf(ci, i); setBox({ ci, i });}
  function closeBox() {
    const b = api.current.box; if (!b) return;
    const el = lb.current, img = el.querySelector('.lb-img');
    const done = () => { Lc().hide(b.ci, b.i, false); api.current.box = null; setBox(null); };
    const r = Lc().rectOf(b.ci, b.i);
    if (RM.matches || !r || r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth) { gsap.to(el, { autoAlpha: 0, duration: 0.25, onComplete: done }); return; }
    const cur = img.getBoundingClientRect();
    gsap.to(el.querySelectorAll('.lb-ui'), { autoAlpha: 0, duration: 0.2 });
    gsap.to(el.querySelector('.lb-bg'), { autoAlpha: 0, duration: 0.5, delay: 0.1 });
    gsap.to(img, { x: r.left - cur.left, y: r.top - cur.top, scaleX: r.width / cur.width, scaleY: r.height / cur.height, duration: 0.6, ease: 'aInOut', onComplete: done });
  }
  function step(d) {
    const b = api.current.box; if (!b) return;
    const c = CASES[b.ci], i = (b.i + d + c.photos.length) % c.photos.length;
    Lc().hide(b.ci, b.i, false); Lc().hide(b.ci, i, true);
    setBox({ ...b, i, swap: d });
  }
  useEffect(() => {
    if (!box) return;
    const el = lb.current, img = el.querySelector('.lb-img'), p = CASES[box.ci].photos[box.i], r = fitRect(p);
    Object.assign(img.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
    api.current.box = box;
    if (box.swap !== undefined) { gsap.fromTo(img, { opacity: 0, x: 24 * box.swap }, { opacity: 1, x: 0, duration: 0.5, ease: 'aOut' }); return; }
    const s = api.current.from;
    gsap.set(el, { autoAlpha: 1 });
    gsap.fromTo(el.querySelector('.lb-bg'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.5 });
    gsap.fromTo(el.querySelectorAll('.lb-ui'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.5, delay: 0.35 });
    if (s && !RM.matches) {
      Lc().hide(box.ci, box.i, true);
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
    Lc().hide(b.ci, b.i, false); api.current.box = null;
    gsap.to(lb.current, { autoAlpha: 0, duration: 0.3, onComplete: () => setBox(null) });
    api.current.enter(() => openFinder({ sec: 'case:' + ci }), true);
  };

  const bp = box && CASES[box.ci].photos[box.i], bc = box && CASES[box.ci];
  const pct = Math.round(studioP * 100);
  const enterBtn = cls => (
    <button className={'pill pri ' + cls + (studioReady ? '' : ' wait')} onClick={() => api.current.enter && api.current.enter()} disabled={!studioReady}>
      {studioReady ? <>{ENTER} <span aria-hidden="true">→</span></> : <>Studio loading <span className="mono">{String(pct).padStart(2, '0')}%</span></>}
      <i className="pill-p" style={{ transform: `scaleX(${studioReady ? 1 : studioP})` }} />
    </button>
  );
  const Markup = LIST.Markup;

  return (
    <div id="intro" ref={root} className={`v-${V} th-${LIST.theme || 'light'}`}>
      <div className="lst" ref={lst}><Markup enterBtn={enterBtn} /></div>
      <div className="lt-dim" ref={dim} />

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
          <p className="rv mono mu">{LIST.hint}</p>
          <div className="rv pills">{enterBtn('')}</div>
          <p className="rv mono mu r">{TOUCH ? 'Tap' : 'Click'} a photo to see it whole</p>
        </div>
      </div>

      <section className="stx" ref={stx} aria-label="About">
        <div className="stx-lab mono"><span>01 / About</span><span>Warsaw, 52.23° N · {time} CET</span></div>
        <p className="stx-t">{STATEMENT.map((s, si) => <span key={si} className={si === 1 ? 'mu2' : ''}>{s.split(' ').map((w, wi) => <span key={wi} className="w">{w} </span>)}</span>)}</p>
        <div className="stx-foot mono"><span>{TOUCH ? 'Swipe up' : 'Scroll'} to continue</span><span className="stx-bar"><i /></span><button className="stx-skip" onClick={() => api.current.skip && api.current.skip()}>Skip →</button></div>
      </section>

      <div id="ld" ref={ld} className={'v-' + PL}><PreMarkup v={PL} /></div>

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
