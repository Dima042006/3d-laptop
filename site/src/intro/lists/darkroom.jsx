import { gsap } from '../../lib/gsap.js';
import { TOUCH } from '../../lib/device.js';
import { CASES, src, srcSet } from '../../data/photos.js';
import { AUTHOR, rnd } from './common.js';

/* The darkroom: every series hangs on its own drying line, prints held by pegs, whole photos on white paper.
   Under the red safelight everything is monochrome red; a torch follows the cursor and shows true colour,
   the switch turns the room light on. Prints develop the first time they come into view and sway on their lines. */
const R = rnd(11);
const LINES = CASES.map((c, ci) => ({ sag: 18 + R() * 22, dir: ci % 2 ? 1 : -1, tilt: (R() - 0.5) * 1.2 }));

export const theme = 'dark';
export const hint = TOUCH ? `${CASES.length} lines · tap a print` : `Scroll the room · drag a line · ${CASES.length} series`;

export function Markup({ enterBtn }) {
  return (
    <div className="dr">
      <div className="dr-wall" />
      <div className="dr-sheet">
        <aside className="dr-note" aria-label="About the photographer">
          <span className="dr-clip" aria-hidden="true" />
          <p className="gp">the photographer</p>
          <h2>{AUTHOR.name}</h2>
          <p className="dr-role mono">{AUTHOR.role} · {AUTHOR.city}</p>
          <p>{AUTHOR.line}</p>
          <p>{AUTHOR.bio}</p>
          <p className="dr-open mono">{AUTHOR.open}</p>
        </aside>
        {CASES.map((c, ci) => (
          <section key={c.id} className="dr-line" style={{ '--tilt': LINES[ci].tilt + 'deg' }} aria-label={`${c.t}, ${c.photos.length} photographs`}>
            <h2 className="dr-tag"><span>{c.t}</span><i>{c.kind} · ’{String(c.year).slice(2)}</i></h2>
            <div className="dr-track">
              <svg className="dr-string" aria-hidden="true"><path /></svg>
              {c.photos.map((p, i) => (
                <figure key={p.id} className="dr-pr" data-ci={ci} data-i={i}>
                  <span className="dr-peg" aria-hidden="true" />
                  <div className="dr-paper"><img src={src(p, 480)} srcSet={srcSet(p)} sizes={TOUCH ? '40vw' : '300px'} alt={`${c.t} — ${i + 1}`} draggable="false"
                    style={{ aspectRatio: `${p.w} / ${p.h}` }} /></div>
                </figure>
              ))}
            </div>
          </section>
        ))}
        <div className="dr-end"><p className="gp">all prints are dry</p>{enterBtn('end')}</div>
      </div>
      <div className="dr-glow" aria-hidden="true" />
      <div className="dr-safe" aria-hidden="true" />
      <button className="dr-switch" aria-pressed="false" aria-label="Room light"><span className="dr-sw-k" /><span className="mono">Lights</span></button>
    </div>
  );
}

export function create(T, ctx) {
  const { RMm, mob, openBox } = ctx;
  const sheet = T.querySelector('.dr-sheet'), safe = T.querySelector('.dr-safe'), glow = T.querySelector('.dr-glow'), sw = T.querySelector('.dr-switch');
  const lines = [...T.querySelectorAll('.dr-line')];
  const V = { y: 0, ty: 0, max: 0, on: false };
  const LX = lines.map((el, k) => {
    const track = el.querySelector('.dr-track'), prints = [...el.querySelectorAll('.dr-pr')];
    return { el, track, path: el.querySelector('.dr-string path'), svg: el.querySelector('.dr-string'), prints: prints.map(p => ({ el: p, cx: 0, a: 0, v: 0 })), x: 0, tx: 0, px: 0, min: 0, max: 0, w: 0, drift: LINES[k].dir, sag: LINES[k].sag };
  });
  const measure = () => {
    const W = innerWidth;
    V.max = Math.max(0, sheet.offsetHeight - innerHeight);
    for (const L of LX) {
      const w = L.track.scrollWidth, pad = mob ? 16 : 56; L.w = w;
      if (w + pad * 2 <= W) L.min = L.max = (W - w) / 2; else { L.min = W - w - pad; L.max = pad; }
      if (!L.init) { L.init = true; L.x = L.tx = L.drift > 0 ? L.min + (L.max - L.min) * 0.75 : L.min + (L.max - L.min) * 0.25; }
      L.tx = Math.min(L.max, Math.max(L.min, L.tx));
      // the line sags between its ends; each print hangs where the string is
      const ext = 60, x0 = -ext, x1 = w + ext, sag = L.sag * (w / 1400 + 0.6);
      L.svg.setAttribute('width', x1 - x0); L.svg.setAttribute('height', sag + 20); L.svg.style.left = x0 + 'px';
      L.path.setAttribute('d', `M0 6 Q${(x1 - x0) / 2} ${6 + sag * 2} ${x1 - x0} 6`);
      const yAt = x => { const t = (x - x0) / (x1 - x0); return 6 + 4 * t * (1 - t) * sag; };
      for (const p of L.prints) { p.cx = p.el.offsetLeft + p.el.offsetWidth / 2; p.el.style.setProperty('--hang', (yAt(p.cx) - 6).toFixed(1) + 'px'); }
    }
    V.ty = Math.min(V.max, V.ty);
  };
  measure(); addEventListener('resize', measure);
  const busy = () => ctx.busy();

  /* develop prints the first time they're seen */
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('dev'); io.unobserve(e.target); } }), { threshold: 0.25 });
  const watchAll = () => T.querySelectorAll('.dr-pr:not(.dev)').forEach(p => io.observe(p));

  /* torch + light switch */
  let lights = false, torch = { x: innerWidth / 2, y: innerHeight / 2, r: 0, tr: 0 }, ptr = { x: -999, y: -999, t: null };
  const setLights = on => {
    lights = on; sw.setAttribute('aria-pressed', on ? 'true' : 'false'); sw.classList.toggle('on', on);
    T.classList.toggle('lit', on);
    if (RMm) { gsap.set(safe, { opacity: on ? 0 : 1 }); return; }
    if (on) gsap.to(safe, { keyframes: [{ opacity: 0.3, duration: 0.05 }, { opacity: 0.9, duration: 0.06 }, { opacity: 0.15, duration: 0.05 }, { opacity: 0.6, duration: 0.07 }, { opacity: 0, duration: 0.35 }] });
    else gsap.to(safe, { opacity: 1, duration: 0.25 });
    gsap.to(glow, { opacity: on ? 0 : 1, duration: 0.4 });
  };
  sw.addEventListener('click', () => setLights(!lights));

  let last = performance.now();
  const tick = () => {
    const now = performance.now(), dt = Math.min(3, (now - last) / 16.67); last = now;
    const l = 1 - Math.pow(1 - 0.09, dt), vy = V.ty - V.y; V.y += vy * l;
    sheet.style.transform = `translate3d(0, ${(-V.y).toFixed(2)}px, 0)`;
    const vyN = vy; 
    for (const L of LX) {
      if (V.on && !L.drag && L.max > L.min) {
        L.tx += (vy * 0.04 + (RMm ? 0 : 0.1)) * L.drift * dt;
        if (L.tx >= L.max) { L.tx = L.max; L.drift = -1; } else if (L.tx <= L.min) { L.tx = L.min; L.drift = 1; }
      }
      L.x += (L.tx - L.x) * l;
      const vx = (L.x - L.px) / Math.max(0.5, dt), ax = vx - (L.pvx || 0); L.px = L.x; L.pvx = vx;
      L.track.style.transform = `translate3d(${L.x.toFixed(2)}px, 0, 0)`;
      // prints swing on their pegs: pushed by the line moving sideways and the room scrolling
      if (!RMm) for (const p of L.prints) {
        const f = -ax * 1.4 + (vy - (V.pvy || 0)) * 0.03 * Math.sin(p.cx * 0.013);
        p.v += (-p.a * 0.035 - p.v * 0.075 + f * 0.05) * dt; p.a += p.v * dt;
        if (Math.abs(p.a) > 0.002 || Math.abs(p.v) > 0.002) p.el.style.setProperty('--sw', (p.a * 6).toFixed(3) + 'deg');
      }
    }
    V.pvy = vyN;
    // the torch: a soft circle of white light that eases after the cursor
    const tk = 1 - Math.pow(1 - 0.22, dt);
    torch.x += (ptr.x - torch.x) * tk; torch.y += (ptr.y - torch.y) * tk; torch.r += (torch.tr - torch.r) * 0.14 * dt;
    if (!lights && !TOUCH) safe.style.setProperty('--torch', `${torch.x.toFixed(1)}px ${torch.y.toFixed(1)}px`), safe.style.setProperty('--tr', torch.r.toFixed(1) + 'px');
  };
  gsap.ticker.add(tick);

  const lineAt = y => LX.find(L => { const r = L.track.getBoundingClientRect(); return y >= r.top - 10 && y <= r.bottom + 10; });
  const wheel = e => {
    if (!V.on || busy()) return;
    e.preventDefault();
    const k = e.deltaMode === 1 ? 32 : 1, dx = (e.shiftKey ? e.deltaY : e.deltaX) * k, dy = e.shiftKey ? 0 : e.deltaY * k;
    V.ty = Math.min(V.max, Math.max(0, V.ty + dy));
    if (dx) { const L = lineAt(e.clientY); if (L) L.tx = Math.min(L.max, Math.max(L.min, L.tx - dx)); }
  };
  let pd = null, dragged = false, hovered = null;
  const down = e => {
    if (!V.on || busy() || e.target.closest('a,button')) return;
    pd = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now(), axis: null, L: lineAt(e.clientY), vx: 0, vy: 0, moved: 0 };
    dragged = false;
  };
  const move = e => {
    ptr.x = e.clientX; ptr.y = e.clientY; ptr.t = e.target;
    const pr = V.on && !busy() && e.target.closest ? e.target.closest('.dr-pr') : null;
    torch.tr = pr ? (mob ? 0 : 170) : (V.on && !busy() ? 70 : 0);
    if (pr !== hovered) {
      if (hovered) { const h = findPrint(hovered); if (h) h.hov = false; }
      hovered = pr; if (pr) { const h = findPrint(pr); if (h) { h.hov = true; h.v += 0.04 * (Math.random() > 0.5 ? 1 : -1); } }
    }
    if (!pd) return;
    const dx = e.clientX - pd.x, dy = e.clientY - pd.y, now = performance.now(), dt = Math.max(8, now - pd.t);
    pd.moved += Math.abs(dx) + Math.abs(dy);
    if (!pd.axis && Math.hypot(e.clientX - pd.sx, e.clientY - pd.sy) > 6) pd.axis = Math.abs(e.clientX - pd.sx) > Math.abs(e.clientY - pd.sy) && pd.L ? 'x' : 'y';
    if (pd.axis === 'x') { pd.L.drag = true; pd.L.tx = Math.min(pd.L.max + 60, Math.max(pd.L.min - 60, pd.L.tx + dx)); pd.L.x += dx * 0.6; pd.vx = dx / dt * 16; }
    if (pd.axis === 'y') { V.ty = Math.min(V.max + 60, Math.max(-60, V.ty - dy)); V.y -= dy * 0.6; pd.vy = dy / dt * 16; }
    pd.x = e.clientX; pd.y = e.clientY; pd.t = now;
  };
  const up = () => {
    if (!pd) return;
    if (pd.axis === 'x') { pd.L.drag = false; pd.L.tx = Math.min(pd.L.max, Math.max(pd.L.min, pd.L.tx + pd.vx * 12)); }
    if (pd.axis === 'y') V.ty = Math.min(V.max, Math.max(0, V.ty - pd.vy * 14));
    dragged = pd.moved > 8; pd = null;
  };
  const findPrint = el => { for (const L of LX) for (const p of L.prints) if (p.el === el) return p; return null; };
  addEventListener('wheel', wheel, { passive: false });
  T.addEventListener('pointerdown', down);
  addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  const click = e => {
    if (dragged) { dragged = false; return; }
    const pr = e.target.closest('.dr-pr'); if (!pr || !V.on) return;
    pr.classList.add('dev');
    openBox(+pr.dataset.ci, +pr.dataset.i);
  };
  T.addEventListener('click', click);

  const imgOf = (ci, i) => T.querySelector(`.dr-pr[data-ci="${ci}"][data-i="${i}"] img`);
  return {
    images: () => [...T.querySelectorAll('.dr-pr img')],
    reveal(tl, t) {
      measure();
      tl.from(T.querySelectorAll('.dr-string'), { autoAlpha: 0, duration: 0.6, stagger: 0.05 }, t)
        .from(T.querySelectorAll('.dr-tag'), { autoAlpha: 0, x: -20, duration: 0.8, stagger: 0.05, ease: 'aOut' }, t + 0.2)
        .from(T.querySelectorAll('.dr-note'), { y: -60, rotation: 4, autoAlpha: 0, duration: 1.2, ease: 'aOut' }, t + 0.1)
        .fromTo(T.querySelectorAll('.dr-pr'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.5, stagger: { each: 0.012, from: 'start' } }, t + 0.15)
        .from(T.querySelectorAll('.dr-paper, .dr-peg'), { y: -50, duration: 1, stagger: { each: 0.006, from: 'start' }, ease: 'back.out(1.6)', clearProps: 'transform' }, t + 0.15)
        .add(() => { for (const L of LX) for (const p of L.prints) p.v += (Math.random() - 0.5) * 0.05; }, t + 0.6)
        .add(watchAll, t + 0.4);
    },
    setActive(v) { V.on = v; if (v) watchAll(); else torch.tr = 0; },
    rectOf(ci, i) { const im = imgOf(ci, i); return im && im.getBoundingClientRect(); },
    hide(ci, i, h) { const im = imgOf(ci, i); if (im) im.closest('.dr-pr').style.visibility = h ? 'hidden' : ''; },
    key(e) {
      if (e.key === 'l' || e.key === 'L') { setLights(!lights); return true; }
      if (e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === ' ') { e.preventDefault(); V.ty = Math.min(V.max, V.ty + (e.key === 'ArrowDown' ? 140 : innerHeight * 0.8)); return true; }
      if (e.key === 'ArrowUp' || e.key === 'PageUp') { e.preventDefault(); V.ty = Math.max(0, V.ty - (e.key === 'ArrowUp' ? 140 : innerHeight * 0.8)); return true; }
    },
    destroy() {
      io.disconnect(); gsap.ticker.remove(tick); removeEventListener('resize', measure); removeEventListener('wheel', wheel);
      removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
    }
  };
}
