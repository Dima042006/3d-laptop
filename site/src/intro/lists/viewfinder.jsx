import { gsap } from '../../lib/gsap.js';
import { TOUCH } from '../../lib/device.js';
import { CASES, src, srcSet } from '../../data/photos.js';
import { AUTHOR } from './common.js';

/* The viewfinder: the screen is a camera's finder. One photograph at a time, always whole.
   Scroll / swipe / arrows advance the film; between frames the aperture snaps shut and opens again.
   The series sit on a dial at the side ("00" is the photographer); the data strip shows where you are. */
const BL = 9;
export const theme = 'dark';
export const hint = TOUCH ? 'Swipe for the next frame · tap the dial' : 'Scroll or ← → for frames · ↑ ↓ or the dial for series';
const SERIES = [{ about: true, t: 'The photographer' }, ...CASES];
const SHUT = ['1/60', '1/125', '1/250', '1/500'];

export function bladePaths(blades, r, n = BL) {
  const rot = r * 0.012;
  blades.forEach((b, k) => {
    const a = (k / n) * Math.PI * 2 + rot, nx = Math.cos(a), ny = Math.sin(a), tx = -ny, ty = nx;
    const P = (d, t) => `${(nx * d + tx * t).toFixed(2)},${(ny * d + ty * t).toFixed(2)}`;
    b.setAttribute('d', `M${P(r, -150)} L${P(r, 34)} L${P(r + 190, 34)} L${P(r + 190, -150)} Z`);
  });
}

export function Markup() {
  return (
    <div className="vf">
      <div className="vf-frame" aria-hidden="true"><i /><i /><i /><i /></div>
      <div className="vf-stage">
        <figure className="vf-ph"><img alt="" draggable="false" /><div className="vf-af" aria-hidden="true"><i /><i /><i /><i /></div></figure>
        <article className="vf-about" aria-label="About the photographer">
          <p className="mono">00 · the photographer</p>
          <h2>{AUTHOR.name}</h2>
          <p className="vf-role">{AUTHOR.role} — {AUTHOR.city}</p>
          <p>{AUTHOR.line}</p>
          <p className="mu">{AUTHOR.bio}</p>
          <p className="mono vf-open">{AUTHOR.open}</p>
          <p className="mono mu vf-go">{TOUCH ? 'Swipe' : 'Scroll'} to the first roll →</p>
        </article>
        <svg className="vf-iris" viewBox="-104 -104 208 208" aria-hidden="true">
          <defs><clipPath id="vfc"><circle r="100" /></clipPath>
            <linearGradient id="vfg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#2a2723" /><stop offset=".55" stopColor="#151311" /><stop offset="1" stopColor="#0d0c0b" /></linearGradient></defs>
          <g clipPath="url(#vfc)">{Array.from({ length: BL }, (_, k) => <path key={k} className="ir-b" fill="url(#vfg)" />)}</g>
        </svg>
      </div>
      <nav className="vf-dial" aria-label="Series">
        <div className="vf-drum">{SERIES.map((s, k) => <button key={k} data-k={k}><b className="mono">{String(k).padStart(2, '0')}</b><span>{s.t}</span></button>)}</div>
      </nav>
      <div className="vf-data">
        <div className="vf-l"><span className="vf-rec" /><b className="vf-t" /><span className="mono mu vf-k" /></div>
        <div className="vf-ticks" aria-hidden="true" />
        <div className="vf-r mono"><span className="vf-ex" /><span className="vf-n" /></div>
      </div>
      <div className="vf-cta"><button className="pill vf-series" hidden>Open this series →</button></div>
    </div>
  );
}

export function create(T, ctx) {
  const { RMm, mob, openBox } = ctx;
  const stage = T.querySelector('.vf-stage'), fig = T.querySelector('.vf-ph'), img = fig.querySelector('img'), about = T.querySelector('.vf-about');
  const iris = T.querySelector('.vf-iris'), blades = [...iris.querySelectorAll('.ir-b')], drum = T.querySelector('.vf-drum'), dial = [...drum.querySelectorAll('button')];
  const tEl = T.querySelector('.vf-t'), kEl = T.querySelector('.vf-k'), nEl = T.querySelector('.vf-n'), exEl = T.querySelector('.vf-ex'), ticks = T.querySelector('.vf-ticks'), af = T.querySelector('.vf-af');
  const serBtn = T.querySelector('.vf-series');
  const S = { s: 0, i: 0, busy: false, on: false, r: 104 };
  const drawIris = () => bladePaths(blades, S.r);
  drawIris();

  // fit the photo (or the about card) into the finder, whole
  const area = () => { const W = innerWidth, H = innerHeight; return mob ? { w: W - 36, h: H - 300, top: 104 } : { w: Math.min(W - 520, W * 0.6), h: H - 250, top: 110 }; };
  function layout() {
    const a = area(), cur = SERIES[S.s];
    let w, h;
    if (cur.about) { w = Math.min(a.w, 560); h = Math.min(a.h, 520); }
    else { const p = cur.photos[S.i], s = Math.min(a.w / p.w, a.h / p.h); w = p.w * s; h = p.h * s; }
    const left = (innerWidth - w) / 2, top = a.top + (a.h - h) / 2;
    Object.assign(fig.style, { left: left + 'px', top: top + 'px', width: w + 'px', height: h + 'px' });
    Object.assign(about.style, { left: left + 'px', top: top + 'px', width: w + 'px', height: h + 'px' });
    const d = Math.hypot(w, h) + 8;
    Object.assign(iris.style, { left: left + w / 2 - d / 2 + 'px', top: top + h / 2 - d / 2 + 'px', width: d + 'px', height: d + 'px' });
  }
  function paintData() {
    const cur = SERIES[S.s];
    fig.hidden = !!cur.about; about.hidden = !cur.about;
    dial.forEach((b, k) => { b.classList.toggle('on', k === S.s); b.style.setProperty('--d', Math.min(4, Math.abs(k - S.s))); });
    drum.style.transform = `translateY(${-S.s * (mob ? 34 : 40)}px)`;
    if (cur.about) {
      tEl.textContent = AUTHOR.name; kEl.textContent = `${AUTHOR.role} · ${AUTHOR.city}`;
      nEl.textContent = '00 / 00'; exEl.textContent = 'ISO 400'; ticks.innerHTML = ''; serBtn.hidden = true;
      return;
    }
    const p = cur.photos[S.i];
    img.src = src(p, 960); img.srcset = srcSet(p); img.sizes = mob ? '92vw' : '60vw'; img.alt = `${cur.t} — ${S.i + 1}`;
    img.style.backgroundImage = p.blur ? `url(${p.blur})` : '';
    tEl.textContent = cur.t; kEl.textContent = `${cur.kind} · ${cur.year}`;
    nEl.textContent = `${String(S.i + 1).padStart(2, '0')} / ${String(cur.photos.length).padStart(2, '0')}`;
    exEl.textContent = `ISO 400  ƒ/2.8  ${SHUT[(S.s + S.i) % SHUT.length]}`;
    ticks.innerHTML = cur.photos.map((_, k) => `<i class="${k === S.i ? 'on' : k < S.i ? 'past' : ''}"></i>`).join('');
    serBtn.hidden = false;
  }
  const preload = (s, i) => { const c = SERIES[s]; if (!c || c.about) return Promise.resolve(); const im = new Image(); im.src = src(c.photos[i], 960); return im.decode ? im.decode().catch(() => {}) : Promise.resolve(); };

  // move to a frame: the aperture snaps shut, the frame changes, it opens again
  function go(s, i) {
    if (S.busy || (s === S.s && i === S.i)) return;
    s = (s + SERIES.length) % SERIES.length;
    const c = SERIES[s]; if (!c.about) i = (i + c.photos.length) % c.photos.length; else i = 0;
    S.busy = true;
    const ready = preload(s, i);
    if (RMm) { ready.then(() => { S.s = s; S.i = i; layout(); paintData(); S.busy = false; }); return; }
    gsap.timeline({ onComplete: () => { S.busy = false; preload(s, i + 1); } })
      .to(S, { r: 0, duration: 0.2, ease: 'power3.in', onUpdate: drawIris })
      .add(() => ready.then(() => { S.s = s; S.i = i; layout(); paintData(); tl2.play(); }));
    const tl2 = gsap.timeline({ paused: true }).to(S, { r: 104, duration: 0.42, ease: 'power3.out', onUpdate: drawIris });
  }
  const next = d => { const c = SERIES[S.s]; if (c.about) { const L = SERIES.length - 1; return d > 0 ? go(1, 0) : go(L, SERIES[L].photos.length - 1); }
    const ni = S.i + d; if (ni >= c.photos.length) go(S.s + 1, 0); else if (ni < 0) { const ps = (S.s - 1 + SERIES.length) % SERIES.length; go(ps, SERIES[ps].about ? 0 : SERIES[ps].photos.length - 1); } else go(S.s, ni); };

  let wAcc = 0, wT = 0;
  const wheel = e => {
    if (!S.on || ctx.busy()) return;
    e.preventDefault();
    const now = performance.now(); if (now - wT > 260) wAcc = 0; wT = now;
    const onDial = e.target.closest && e.target.closest('.vf-dial');
    wAcc += Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (Math.abs(wAcc) > 40 && !S.busy) { const d = Math.sign(wAcc); wAcc = 0; onDial ? go(S.s + d, 0) : next(d); }
  };
  let sx = null;
  const down = e => { if (S.on && !ctx.busy()) sx = { x: e.clientX, y: e.clientY }; };
  const up = e => {
    if (!sx) return; const dx = e.clientX - sx.x, dy = e.clientY - sx.y; sx = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) next(dx < 0 ? 1 : -1);
    else if (TOUCH && Math.abs(dy) > 50) next(dy < 0 ? 1 : -1);
  };
  const click = e => {
    const b = e.target.closest('.vf-dial button'); if (b && S.on) return go(+b.dataset.k, 0);
    if (e.target === serBtn && S.on) return ctx.openSeries(S.s - 1);
    if (e.target.closest('.vf-ph') && S.on && !SERIES[S.s].about) openBox(S.s - 1, S.i);
  };
  // focus brackets lock on when the cursor is over the frame
  const hov = e => { af.classList.toggle('lock', !!(e.target.closest && e.target.closest('.vf-ph'))); };
  addEventListener('wheel', wheel, { passive: false });
  T.addEventListener('pointerdown', down); addEventListener('pointerup', up); T.addEventListener('click', click); T.addEventListener('pointermove', hov);
  const onR = () => layout(); addEventListener('resize', onR);
  layout(); paintData();

  return {
    load(onP) { // the about card first, then the first frame of every series
      const first = CASES.map(c => c.photos[0]);
      let n = 0;
      return Promise.all(first.map(p => { const im = new Image(); im.src = src(p, 960); return (im.decode ? im.decode() : Promise.resolve()).catch(() => {}).then(() => onP(++n / first.length)); }));
    },
    reveal(tl, t) {
      S.r = 0; drawIris();
      tl.from(T.querySelectorAll('.vf-frame i'), { scale: 1.6, autoAlpha: 0, duration: 0.9, stagger: 0.05, ease: 'aOut' }, t)
        .to(S, { r: 104, duration: 0.9, ease: 'power3.out', onUpdate: drawIris }, t + 0.25)
        .from(T.querySelectorAll('.vf-dial, .vf-data, .vf-cta'), { autoAlpha: 0, y: 12, duration: 0.8, stagger: 0.08, ease: 'aOut' }, t + 0.5);
    },
    setActive(v) { S.on = v; },
    rectOf(ci, i) { if (S.s - 1 === ci && S.i === i) return fig.getBoundingClientRect(); return null; },
    hide(ci, i, h) { if (S.s - 1 === ci && S.i === i) img.style.visibility = h ? 'hidden' : ''; },
    key(e) {
      if (e.key === 'ArrowRight') { next(1); return true; }
      if (e.key === 'ArrowLeft') { next(-1); return true; }
      if (e.key === 'ArrowDown' || e.key === 'PageDown') { e.preventDefault(); go(S.s + 1, 0); return true; }
      if (e.key === 'ArrowUp' || e.key === 'PageUp') { e.preventDefault(); go(S.s - 1, 0); return true; }
    },
    destroy() { removeEventListener('wheel', wheel); removeEventListener('pointerup', up); removeEventListener('resize', onR); }
  };
}
