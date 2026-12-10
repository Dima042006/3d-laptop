import { useEffect, useRef, useState } from 'react';
import { gsap } from '../lib/gsap.js';
import { RM, TOUCH } from '../lib/device.js';
import { bus } from '../lib/bus.js';
import { stage } from '../os/stage.js';
import { CASES, PHOTOS, src, srcSet } from '../data/photos.js';
import { INSTAGRAM, MAILTO, openFinder } from '../os/open.js';

/* The contact sheet.
   Preloader: a strip of negatives runs through the dark and develops frame by frame.
   Then a light table switches on: every series is a strip of film laid on the glass, each frame the whole photo.
   A loupe follows the cursor, a red grease pencil rings the frame you're over, click to see it big.
   "Enter" → the table dims and a statement is scrubbed in → desktop: the 3D room · phones: the iPhone screen. */
const N_PHOTOS = PHOTOS.length, N_SERIES = CASES.length;
const wawF = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Warsaw', hour: '2-digit', minute: '2-digit', hour12: false });
const STATEMENT = ['Every photograph starts with light, a face and a moment.', 'Then a little grain, so it feels alive.',
  `Step inside — every series lives ${TOUCH ? 'in the phone' : 'on the laptop'}.`];
const ENTER = TOUCH ? 'Open the portfolio' : 'Enter the studio';
const rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(7); // stable "random": the table looks the same every visit
const LAY = CASES.map((c, ci) => ({ r: (rnd() - 0.5) * 2.4, gr: (rnd() - 0.5) * 5, dir: ci % 2 ? 1 : -1 }));
const edgeNo = k => `${Math.floor(k / 2) + 1}${k % 2 ? 'A' : ''}`; // film edge numbers: 1, 1A, 2, 2A …
const PRE = Array.from({ length: 22 }, (_, k) => CASES[k % N_SERIES].photos[Math.floor(k / N_SERIES) % CASES[k % N_SERIES].photos.length]);

/* a hand-drawn grease-pencil ring around a w×h frame */
function ringPath(w, h) {
  const r = () => (Math.random() - 0.5), cx = w / 2, cy = h / 2, rx = w / 2 + 14, ry = h / 2 + 12, n = 26, a0 = -Math.PI * 0.62 + r() * 0.4, pts = [];
  for (let k = 0; k <= n + 3; k++) {
    const a = a0 + (k / n) * Math.PI * 2.12, j = 1 + r() * 0.05 + (k > n ? 0.05 : 0);
    const c = Math.cos(a), s = Math.sin(a), e = 0.42; // squircle-ish so it hugs a rectangle
    pts.push([cx + Math.sign(c) * Math.pow(Math.abs(c), e) * rx * j, cy + Math.sign(s) * Math.pow(Math.abs(s), e) * ry * j]);
  }
  let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let k = 1; k < pts.length - 1; k++) { const m = [(pts[k][0] + pts[k + 1][0]) / 2, (pts[k][1] + pts[k + 1][1]) / 2]; d += ` Q${pts[k][0].toFixed(1)} ${pts[k][1].toFixed(1)} ${m[0].toFixed(1)} ${m[1].toFixed(1)}`; }
  return d;
}

export default function Intro({ engine, macEl }) {
  const root = useRef(null), ld = useRef(null), tbl = useRef(null), ui = useRef(null), lb = useRef(null), stx = useRef(null), lp = useRef(null), dim = useRef(null);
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

    /* ---------- the table: vertical scroll, strips slide sideways ---------- */
    const T = tbl.current, sheet = T.querySelector('.sheet'), strips = [...T.querySelectorAll('.strip')];
    const V = { y: 0, ty: 0, max: 0, on: false };
    const SX = strips.map((el, k) => ({ el, film: el.querySelector('.film'), x: 0, tx: 0, min: 0, max: 0, w: 0, drift: LAY[k].dir }));
    const measure = () => {
      const W = innerWidth;
      V.max = Math.max(0, sheet.offsetHeight - innerHeight);
      for (const s of SX) {
        s.w = s.film.scrollWidth;
        const pad = mob ? 16 : 48;
        if (s.w + pad * 2 <= W) s.min = s.max = (W - s.w) / 2;
        else { s.min = W - s.w - pad; s.max = pad; }
        if (!s.init) { s.init = true; s.x = s.tx = s.drift > 0 ? s.min + (s.max - s.min) * 0.8 : s.min + (s.max - s.min) * 0.2; }
        s.tx = Math.min(s.max, Math.max(s.min, s.tx));
      }
      V.ty = Math.min(V.max, V.ty);
    };
    const imgs = [...T.querySelectorAll('.fr img')];
    let loaded = 0;
    const onImg = () => { loaded++; setLoad(loaded / imgs.length); };
    measure();
    addEventListener('resize', measure);

    let last = performance.now();
    const tick = () => {
      const now = performance.now(), dt = Math.min(3, (now - last) / 16.67); last = now;
      const l = 1 - Math.pow(1 - 0.09, dt);
      const vy = V.ty - V.y; V.y += vy * l;
      sheet.style.transform = `translate3d(0, ${(-V.y).toFixed(2)}px, 0)`;
      for (const s of SX) {
        // strips creep along the glass as you scroll, each its own way, and drift a little on their own
        if (V.on && !s.drag && s.max > s.min) {
          s.tx += (vy * 0.05 + (RMm ? 0 : 0.14)) * s.drift * dt;
          if (s.tx >= s.max) { s.tx = s.max; s.drift = -1; } else if (s.tx <= s.min) { s.tx = s.min; s.drift = 1; }
        }
        s.x += (s.tx - s.x) * l;
        s.film.style.transform = `translate3d(${s.x.toFixed(2)}px, 0, 0)`;
      }
      loupeTick(dt);
    };
    gsap.ticker.add(tick);

    /* input: wheel / drag — vertical moves the table, horizontal slides the strip under the pointer */
    const stripAt = y => SX.find(s => { const r = s.film.getBoundingClientRect(); return y >= r.top - 20 && y <= r.bottom + 20; });
    const wheel = e => {
      if (!V.on || api.current.box || P.on) return;
      e.preventDefault();
      const k = e.deltaMode === 1 ? 32 : 1, dx = (e.shiftKey ? e.deltaY : e.deltaX) * k, dy = e.shiftKey ? 0 : e.deltaY * k;
      V.ty = Math.min(V.max, Math.max(0, V.ty + dy));
      if (dx) { const s = stripAt(e.clientY); if (s) s.tx = Math.min(s.max, Math.max(s.min, s.tx - dx)); }
    };
    let pd = null;
    const down = e => {
      if (!V.on || api.current.box || P.on || e.target.closest('a,button')) return;
      pd = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now(), axis: null, s: stripAt(e.clientY), vx: 0, vy: 0, moved: 0 };
      api.current.dragged = false;
    };
    const lastPtr = { x: -999, y: -999, t: null };
    const move = e => {
      lastPtr.x = e.clientX; lastPtr.y = e.clientY; lastPtr.t = e.target;
      if (!pd) return;
      const dx = e.clientX - pd.x, dy = e.clientY - pd.y, now = performance.now(), dt = Math.max(8, now - pd.t);
      pd.moved += Math.abs(dx) + Math.abs(dy);
      if (!pd.axis && Math.hypot(e.clientX - pd.sx, e.clientY - pd.sy) > 6) pd.axis = Math.abs(e.clientX - pd.sx) > Math.abs(e.clientY - pd.sy) && pd.s ? 'x' : 'y';
      if (pd.axis === 'x') { pd.s.drag = true; pd.s.tx = Math.min(pd.s.max + 60, Math.max(pd.s.min - 60, pd.s.tx + dx)); pd.s.x += dx * 0.6; pd.vx = dx / dt * 16; }
      if (pd.axis === 'y') { V.ty = Math.min(V.max + 60, Math.max(-60, V.ty - dy)); V.y -= dy * 0.6; pd.vy = dy / dt * 16; }
      pd.x = e.clientX; pd.y = e.clientY; pd.t = now;
    };
    const up = () => {
      if (!pd) return;
      if (pd.axis === 'x') { pd.s.drag = false; pd.s.tx = Math.min(pd.s.max, Math.max(pd.s.min, pd.s.tx + pd.vx * 12)); }
      if (pd.axis === 'y') V.ty = Math.min(V.max, Math.max(0, V.ty - pd.vy * 14));
      api.current.dragged = pd.moved > 8; pd = null;
    };
    addEventListener('wheel', wheel, { passive: false });
    T.addEventListener('pointerdown', down);
    addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);

    /* ---------- loupe + grease pencil ---------- */
    const L = lp.current, Lg = L.querySelector('.lp-g');
    const LO = { x: innerWidth / 2, y: innerHeight / 2, s: 0, img: null };
    let ringed = null;
    function ring(fr) {
      if (ringed === fr) return;
      if (ringed) { const old = ringed.querySelector('.gp-ring'); if (old) gsap.to(old, { opacity: 0, duration: 0.25, onComplete: () => old.remove() }); }
      ringed = fr; if (!fr) return;
      const im = fr.querySelector('img'), w = im.offsetWidth, h = im.offsetHeight;
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('class', 'gp-ring'); svg.setAttribute('viewBox', `-30 -30 ${w + 60} ${h + 60}`);
      svg.style.width = w + 60 + 'px'; svg.style.height = h + 60 + 'px';
      const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', ringPath(w, h)); svg.appendChild(p);
      fr.querySelector('.fr-in').appendChild(svg);
      const len = p.getTotalLength(); p.style.strokeDasharray = len; p.style.strokeDashoffset = len;
      gsap.to(p, { strokeDashoffset: 0, duration: RMm ? 0 : 0.55, ease: 'power2.out' });
    }
    function loupeTick(dt) {
      if (!V.on || api.current.box || P.on || TOUCH || pd) {
        LO.s += (0 - LO.s) * 0.2; L.style.transform = `translate3d(${LO.x}px, ${LO.y}px, 0) scale(${LO.s.toFixed(3)})`;
        if (!TOUCH && (P.on || !V.on)) ring(null);
        return;
      }
      const fr = lastPtr.t && lastPtr.t.closest ? lastPtr.t.closest('.fr') : null, img = fr && fr.querySelector('img');
      ring(fr);
      const k = 1 - Math.pow(1 - 0.3, dt);
      LO.x += (lastPtr.x - LO.x) * k; LO.y += (lastPtr.y - LO.y) * k;
      LO.s += ((img ? 1 : 0) - LO.s) * Math.min(1, 0.16 * dt);
      if (img) {
        if (LO.img !== img) { LO.img = img; Lg.style.backgroundImage = `url(${img.dataset.big}), url(${img.currentSrc || img.src})`; }
        const r = img.getBoundingClientRect(), Z = 2.6, D = L.offsetWidth, bw = r.width * Z, bh = r.height * Z;
        Lg.style.backgroundSize = `${bw}px ${bh}px`;
        Lg.style.backgroundPosition = `${(-(LO.x - r.left) * Z + D / 2).toFixed(1)}px ${(-(LO.y - r.top) * Z + D / 2).toFixed(1)}px`;
      }
      L.style.transform = `translate3d(${LO.x.toFixed(1)}px, ${LO.y.toFixed(1)}px, 0) scale(${LO.s.toFixed(3)})`;
    }
    T.addEventListener('pointerleave', () => { lastPtr.t = null; });
    const click = e => {
      if (api.current.dragged) { api.current.dragged = false; return; }
      const fr = e.target.closest('.fr'); if (!fr || !V.on) return;
      if (TOUCH) ring(fr);
      setTimeout(() => openBox(+fr.dataset.ci, +fr.dataset.i, fr.querySelector('img')), TOUCH ? 300 : 0);
    };
    T.addEventListener('click', click);

    /* ---------- preloader: negatives develop as the frames load ---------- */
    const el = ld.current, cnt = el.querySelector('.pl-n'), pfr = [...el.querySelectorAll('.pl-fr:not(.dup)')], pdup = [...el.querySelectorAll('.pl-fr.dup')];
    const P0 = { p: 0, shown: 0 };
    const draw = () => {
      cnt.textContent = String(Math.round(P0.p * 36)).padStart(2, '0');
      const n = Math.round(P0.p * pfr.length);
      for (let k = P0.shown; k < n; k++) { pfr[k].classList.add('dev'); pdup[k].classList.add('dev'); }
      P0.shown = Math.max(P0.shown, n);
    };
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
    imgs.forEach(im => { if (im.complete && im.naturalWidth) onImg(); else { im.addEventListener('load', onImg, { once: true }); im.addEventListener('error', onImg, { once: true }); } });
    const safety = setTimeout(() => { loaded = imgs.length; setLoad(1); }, 20000); // never hold anyone forever on a slow connection
    gsap.from(el.querySelectorAll('.pl-top > *, .pl-bot > *'), { autoAlpha: 0, y: 10, duration: 0.8, stagger: 0.06, ease: 'aOut', delay: 0.15 });
    const run = gsap.fromTo(el.querySelector('.pl-strip'), { xPercent: 0 }, { xPercent: -50, duration: RMm ? 200 : 30, ease: 'none', repeat: -1 });

    /* ---------- the light table switches on, strips are laid down ---------- */
    let lit = false;
    function lightsOn() {
      if (lit) return; lit = true; clearTimeout(safety);
      measure();
      if (RMm) { el.style.display = 'none'; run.kill(); gsap.set(ui.current, { autoAlpha: 1 }); V.on = true; return; }
      gsap.timeline()
        .to(el.querySelectorAll('.pl-top > *, .pl-bot > *'), { autoAlpha: 0, duration: 0.3 }, 0)
        .to(el.querySelector('.pl-film'), { y: 60, autoAlpha: 0, duration: 0.6, ease: 'power2.in' }, 0)
        // a fluorescent tube flickering on
        .to(el, { keyframes: [{ opacity: 0.2, duration: 0.05 }, { opacity: 0.95, duration: 0.07 }, { opacity: 0.4, duration: 0.05 }, { opacity: 0.85, duration: 0.09 }, { opacity: 0, duration: 0.4 }], onComplete: () => { el.style.display = 'none'; run.kill(); } }, 0.45)
        .from(SX.map(s => s.el), { x: k => (LAY[k].dir > 0 ? -1 : 1) * innerWidth * 0.45, rotation: k => LAY[k].r * 5, autoAlpha: 0, duration: 1.3, stagger: 0.06, ease: 'aOut' }, 0.7)
        .from(T.querySelectorAll('.gp'), { autoAlpha: 0, duration: 0.6, stagger: 0.06 }, 1.25)
        .fromTo(ui.current, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.8 }, 1.3)
        .from(ui.current.querySelectorAll('.rv'), { y: 14, duration: 1, stagger: 0.05, ease: 'aOut' }, 1.3)
        .add(() => { V.on = true; }, 1.2);
    }

    /* ---------- Enter → the table dims, the statement is scrubbed in ---------- */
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
      P.c += (P.t - P.c) * 0.08; paint();
      if (P.c > 0.995) { P.on = false; finish(); }
    };
    gsap.ticker.add(stTick);

    api.current.enter = (after, direct) => {
      if (api.current.entering || !api.current.ready) return;
      api.current.entering = true; V.on = false;
      api.current.after = after;
      if (direct || RMm) { finish(); return; }
      gsap.timeline()
        .to(ui.current, { autoAlpha: 0, duration: 0.4 }, 0)
        .to(dim.current, { autoAlpha: 0.92, duration: 1.1, ease: 'power2.inOut' }, 0)
        .set(stx.current, { autoAlpha: 1 }, 0.35)
        .from(stx.current.querySelectorAll('.stx-lab > *, .stx-foot > *'), { autoAlpha: 0, y: 10, duration: 0.7, stagger: 0.05, ease: 'aOut' }, 0.35)
        .add(() => { paint(); P.on = true; P.auto = performance.now() - 1000; }, 0.4)
        .from(words, { y: 18, duration: 0.8, stagger: 0.012, ease: 'aOut' }, 0.4);
    };
    api.current.skip = () => { if (P.on) { P.on = false; finish(); } };

    /* ---------- out: desktop → the 3D room; phone → the iPhone screen ---------- */
    function finish() {
      const after = api.current.after;
      gsap.to(stx.current, { autoAlpha: 0, duration: 0.45 });
      if (TOUCH) toPhone(after); else toRoom(after);
    }
    function teardown() { gsap.ticker.remove(tick); gsap.ticker.remove(stTick); html.classList.remove('intro'); root.current.style.display = 'none'; }
    function toRoom(after) {
      const dur = RMm ? 0.01 : 1;
      R.setHidden(false);
      gsap.timeline({ onComplete: done })
        .to(ui.current, { autoAlpha: 0, duration: 0.3 * dur }, 0)
        .to(dim.current, { autoAlpha: 1, duration: 0.6 * dur }, 0)
        .to(root.current, { autoAlpha: 0, duration: 0.8 * dur, ease: 'power1.inOut' }, 0.5 * dur)
        .to({ p: 0 }, { p: 1, duration: 2 * dur, ease: 'aInOut', onUpdate() { R.setIntro(this.targets()[0].p); } }, 0.4 * dur);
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

    const key = e => {
      if (api.current.box) return;
      if (P.on) { if (e.key === 'ArrowDown' || e.key === ' ' || e.key === 'PageDown') { e.preventDefault(); scrub(0.12); } if (e.key === 'ArrowUp' || e.key === 'PageUp') scrub(-0.12); if (e.key === 'Enter' || e.key === 'Escape') api.current.skip(); return; }
      if (!V.on) return;
      if (e.key === 'Enter' && !(e.target.closest && e.target.closest('button,a'))) api.current.enter();
      if (e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === ' ') { e.preventDefault(); V.ty = Math.min(V.max, V.ty + (e.key === 'ArrowDown' ? 140 : innerHeight * 0.8)); }
      if (e.key === 'ArrowUp' || e.key === 'PageUp') { e.preventDefault(); V.ty = Math.max(0, V.ty - (e.key === 'ArrowUp' ? 140 : innerHeight * 0.8)); }
    };
    addEventListener('keydown', key);
    window.__table = { V, SX };
    return () => { clearInterval(ti); clearTimeout(safety); offP(); offR(); gsap.ticker.remove(tick); gsap.ticker.remove(stTick);
      removeEventListener('resize', measure); removeEventListener('wheel', wheel); removeEventListener('wheel', wheelS); removeEventListener('keydown', key);
      removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
      removeEventListener('pointerdown', tdown); removeEventListener('pointermove', tmove); removeEventListener('pointerup', tup); removeEventListener('pointercancel', tup); };
  }, []);

  useEffect(() => { api.current.ready = studioReady; }, [studioReady]);

  /* ---------- lightbox: the whole photo, big ---------- */
  const frameImg = (ci, i) => tbl.current && tbl.current.querySelector(`.fr[data-ci="${ci}"][data-i="${i}"] img`);
  function fitRect(p) {
    const W = innerWidth, H = innerHeight, mob = W < 760;
    const mw = mob ? W - 24 : W * 0.78, mh = mob ? H - 210 : H - 190, s = Math.min(mw / p.w, mh / p.h);
    const w = p.w * s, h = p.h * s;
    return { left: (W - w) / 2, top: (mob ? 70 : 84) + (mh - h) / 2, width: w, height: h };
  }
  function openBox(ci, i, fromEl) { api.current.from = fromEl; setBox({ ci, i }); }
  function closeBox() {
    const b = api.current.box; if (!b) return;
    const el = lb.current, img = el.querySelector('.lb-img'), f = frameImg(b.ci, b.i);
    const done = () => { if (f) f.style.visibility = ''; api.current.box = null; setBox(null); };
    const r = f && f.getBoundingClientRect();
    if (RM.matches || !r || r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth) { gsap.to(el, { autoAlpha: 0, duration: 0.25, onComplete: done }); return; }
    const cur = img.getBoundingClientRect();
    gsap.to(el.querySelectorAll('.lb-ui'), { autoAlpha: 0, duration: 0.2 });
    gsap.to(el.querySelector('.lb-bg'), { autoAlpha: 0, duration: 0.5, delay: 0.1 });
    gsap.to(img, { x: r.left - cur.left, y: r.top - cur.top, scaleX: r.width / cur.width, scaleY: r.height / cur.height, duration: 0.6, ease: 'aInOut', onComplete: done });
  }
  function step(d) {
    const b = api.current.box; if (!b) return;
    const c = CASES[b.ci], i = (b.i + d + c.photos.length) % c.photos.length;
    const f0 = frameImg(b.ci, b.i); if (f0) f0.style.visibility = '';
    const f1 = frameImg(b.ci, i); if (f1) f1.style.visibility = 'hidden';
    setBox({ ...b, i, swap: d });
  }
  useEffect(() => {
    if (!box) return;
    const el = lb.current, img = el.querySelector('.lb-img'), p = CASES[box.ci].photos[box.i], r = fitRect(p);
    Object.assign(img.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
    api.current.box = box;
    if (box.swap !== undefined) { gsap.fromTo(img, { opacity: 0, x: 24 * box.swap }, { opacity: 1, x: 0, duration: 0.5, ease: 'aOut' }); return; }
    const f = api.current.from;
    gsap.set(el, { autoAlpha: 1 });
    gsap.fromTo(el.querySelector('.lb-bg'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.5 });
    gsap.fromTo(el.querySelectorAll('.lb-ui'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.5, delay: 0.35 });
    if (f && !RM.matches) {
      const s = f.getBoundingClientRect(); f.style.visibility = 'hidden';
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
    const f = frameImg(b.ci, b.i); if (f) f.style.visibility = ''; api.current.box = null;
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
  let fno = 0;

  return (
    <div id="intro" ref={root}>
      <div className="lt" ref={tbl}>
        <div className="sheet">
          {CASES.map((c, ci) => (
            <section key={c.id} className="strip" style={{ '--r': LAY[ci].r + 'deg', '--gr': LAY[ci].gr + 'deg' }} aria-label={`${c.t}, ${c.photos.length} photographs`}>
              <h2 className="gp">{c.t} <span>’{String(c.year).slice(2)}</span></h2>
              <div className="film">
                {c.photos.map((p, i) => {
                  const k = fno++;
                  return (
                    <figure key={p.id} className="fr" data-ci={ci} data-i={i}>
                      <span className="en t"><b>{edgeNo(k)}</b>{k % 3 === 1 ? <i>ANASTASIA 400</i> : null}</span>
                      <div className="fr-in"><img src={src(p, 480)} srcSet={srcSet(p)} sizes={TOUCH ? '45vw' : '320px'} data-big={src(p, 1600)} alt={`${c.t} — ${i + 1}`} draggable="false"
                        style={{ aspectRatio: `${p.w} / ${p.h}`, backgroundImage: p.blur ? `url(${p.blur})` : undefined }} /></div>
                      <span className="en b">▸ {edgeNo(k)}</span>
                    </figure>
                  );
                })}
              </div>
            </section>
          ))}
          <div className="sheet-end"><p className="gp">that’s the whole roll</p>{enterBtn('end')}</div>
        </div>
      </div>
      <div className="lp" ref={lp} aria-hidden="true"><div className="lp-g" /></div>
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
          <p className="rv mono mu">{TOUCH ? `${N_SERIES} rolls · ${N_PHOTOS} frames · tap one` : `Scroll the table · drag a strip · ${N_SERIES} rolls · ${N_PHOTOS} frames`}</p>
          <div className="rv pills">{enterBtn('')}</div>
          <p className="rv mono mu r">{TOUCH ? 'Tap' : 'Click'} a frame to see it whole</p>
        </div>
      </div>

      <section className="stx" ref={stx} aria-label="About">
        <div className="stx-lab mono"><span>01 / About</span><span>Warsaw, 52.23° N · {time} CET</span></div>
        <p className="stx-t">{STATEMENT.map((s, si) => <span key={si} className={si === 1 ? 'mu2' : ''}>{s.split(' ').map((w, wi) => <span key={wi} className="w">{w} </span>)}</span>)}</p>
        <div className="stx-foot mono"><span>{TOUCH ? 'Swipe up' : 'Scroll'} to continue</span><span className="stx-bar"><i /></span><button className="stx-skip" onClick={() => api.current.skip && api.current.skip()}>Skip →</button></div>
      </section>

      <div id="ld" ref={ld}>
        <div className="pl-top"><div className="brand"><span className="wmk">anastasia</span><span className="mu">Photographer · Warsaw</span></div><span className="mono mu">Developing · {N_SERIES} rolls</span></div>
        <div className="pl-film"><div className="pl-strip">
          {[...PRE, ...PRE].map((p, k) => (
            <div key={k} className={'pl-fr' + (k >= PRE.length ? ' dup' : '')}><span className="en t"><b>{edgeNo(k % PRE.length)}</b>{k % 3 === 1 ? <i>ANASTASIA 400</i> : null}</span><img src={src(p, 480)} alt="" style={{ aspectRatio: `${p.w} / ${p.h}` }} /><span className="en b">▸ {edgeNo(k % PRE.length)}</span></div>
          ))}
        </div></div>
        <div className="pl-bot"><span className="mono mu">Frame</span><span className="pl-n">00</span><span className="mono mu pl-of">/ 36</span></div>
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
