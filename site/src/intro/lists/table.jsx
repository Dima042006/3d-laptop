import { gsap } from '../../lib/gsap.js';
import { TOUCH } from '../../lib/device.js';
import { CASES, src, srcSet } from '../../data/photos.js';
import { AUTHOR, rnd } from './common.js';

/* The light table: every series is a strip of film on the glass, each frame the whole photo.
   Scroll the table, drag a strip sideways, a loupe follows the cursor, a grease pencil rings the frame. */
const R = rnd(7);
const LAY = CASES.map((c, ci) => ({ r: (R() - 0.5) * 2.4, gr: (R() - 0.5) * 5, dir: ci % 2 ? 1 : -1 }));
const edgeNo = k => `${Math.floor(k / 2) + 1}${k % 2 ? 'A' : ''}`;

function ringPath(w, h) {
  const r = () => (Math.random() - 0.5), cx = w / 2, cy = h / 2, rx = w / 2 + 14, ry = h / 2 + 12, n = 26, a0 = -Math.PI * 0.62 + r() * 0.4, pts = [];
  for (let k = 0; k <= n + 3; k++) {
    const a = a0 + (k / n) * Math.PI * 2.12, j = 1 + r() * 0.05 + (k > n ? 0.05 : 0), c = Math.cos(a), s = Math.sin(a), e = 0.42;
    pts.push([cx + Math.sign(c) * Math.pow(Math.abs(c), e) * rx * j, cy + Math.sign(s) * Math.pow(Math.abs(s), e) * ry * j]);
  }
  let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let k = 1; k < pts.length - 1; k++) { const m = [(pts[k][0] + pts[k + 1][0]) / 2, (pts[k][1] + pts[k + 1][1]) / 2]; d += ` Q${pts[k][0].toFixed(1)} ${pts[k][1].toFixed(1)} ${m[0].toFixed(1)} ${m[1].toFixed(1)}`; }
  return d;
}
export { ringPath };

export const hint = TOUCH ? `${CASES.length} rolls · tap a frame` : `Scroll the table · drag a strip · ${CASES.length} rolls`;

export function Markup({ enterBtn }) {
  let fno = 0;
  return (
    <div className="lt">
      <div className="sheet">
        <aside className="lt-note" aria-label="About the photographer">
          <p className="gp">the photographer —</p>
          <h2>{AUTHOR.name}</h2>
          <p className="lt-role">{AUTHOR.role} · {AUTHOR.city}</p>
          <p>{AUTHOR.line} {AUTHOR.bio}</p>
          <p className="mono">{AUTHOR.open}</p>
        </aside>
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
      <div className="lp" aria-hidden="true"><div className="lp-g" /></div>
    </div>
  );
}

export function create(T, ctx) {
  const { RMm, mob, openBox } = ctx;
  const sheet = T.querySelector('.sheet'), strips = [...T.querySelectorAll('.strip')];
  const V = { y: 0, ty: 0, max: 0, on: false };
  const SX = strips.map((el, k) => ({ el, film: el.querySelector('.film'), x: 0, tx: 0, min: 0, max: 0, drift: LAY[k].dir }));
  const measure = () => {
    const W = innerWidth;
    V.max = Math.max(0, sheet.offsetHeight - innerHeight);
    for (const s of SX) {
      const w = s.film.scrollWidth, pad = mob ? 16 : 48;
      if (w + pad * 2 <= W) s.min = s.max = (W - w) / 2; else { s.min = W - w - pad; s.max = pad; }
      if (!s.init) { s.init = true; s.x = s.tx = s.drift > 0 ? s.min + (s.max - s.min) * 0.8 : s.min + (s.max - s.min) * 0.2; }
      s.tx = Math.min(s.max, Math.max(s.min, s.tx));
    }
    V.ty = Math.min(V.max, V.ty);
  };
  measure(); addEventListener('resize', measure);
  const busy = () => ctx.busy();

  let last = performance.now();
  const tick = () => {
    const now = performance.now(), dt = Math.min(3, (now - last) / 16.67); last = now;
    const l = 1 - Math.pow(1 - 0.09, dt), vy = V.ty - V.y; V.y += vy * l;
    sheet.style.transform = `translate3d(0, ${(-V.y).toFixed(2)}px, 0)`;
    for (const s of SX) {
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

  const stripAt = y => SX.find(s => { const r = s.film.getBoundingClientRect(); return y >= r.top - 20 && y <= r.bottom + 20; });
  const wheel = e => {
    if (!V.on || busy()) return;
    e.preventDefault();
    const k = e.deltaMode === 1 ? 32 : 1, dx = (e.shiftKey ? e.deltaY : e.deltaX) * k, dy = e.shiftKey ? 0 : e.deltaY * k;
    V.ty = Math.min(V.max, Math.max(0, V.ty + dy));
    if (dx) { const s = stripAt(e.clientY); if (s) s.tx = Math.min(s.max, Math.max(s.min, s.tx - dx)); }
  };
  let pd = null, dragged = false;
  const down = e => {
    if (!V.on || busy() || e.target.closest('a,button')) return;
    pd = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now(), axis: null, s: stripAt(e.clientY), vx: 0, vy: 0, moved: 0 };
    dragged = false;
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
    dragged = pd.moved > 8; pd = null;
  };
  addEventListener('wheel', wheel, { passive: false });
  T.addEventListener('pointerdown', down);
  addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);

  /* loupe + grease pencil */
  const L = T.querySelector('.lp'), Lg = L.querySelector('.lp-g'), LO = { x: innerWidth / 2, y: innerHeight / 2, s: 0, img: null };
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
    if (!V.on || busy() || TOUCH || pd) {
      LO.s += (0 - LO.s) * 0.2; L.style.transform = `translate3d(${LO.x}px, ${LO.y}px, 0) scale(${LO.s.toFixed(3)})`;
      if (!TOUCH && !V.on) ring(null);
      return;
    }
    const fr = lastPtr.t && lastPtr.t.closest ? lastPtr.t.closest('.fr') : null, img = fr && fr.querySelector('img');
    ring(fr);
    const k = 1 - Math.pow(1 - 0.3, dt);
    LO.x += (lastPtr.x - LO.x) * k; LO.y += (lastPtr.y - LO.y) * k;
    LO.s += ((img ? 1 : 0) - LO.s) * Math.min(1, 0.16 * dt);
    if (img) {
      if (LO.img !== img) { LO.img = img; Lg.style.backgroundImage = `url(${img.dataset.big}), url(${img.currentSrc || img.src})`; }
      const r = img.getBoundingClientRect(), Z = 2.6, D = L.offsetWidth;
      Lg.style.backgroundSize = `${r.width * Z}px ${r.height * Z}px`;
      Lg.style.backgroundPosition = `${(-(LO.x - r.left) * Z + D / 2).toFixed(1)}px ${(-(LO.y - r.top) * Z + D / 2).toFixed(1)}px`;
    }
    L.style.transform = `translate3d(${LO.x.toFixed(1)}px, ${LO.y.toFixed(1)}px, 0) scale(${LO.s.toFixed(3)})`;
  }
  const leave = () => { lastPtr.t = null; };
  T.addEventListener('pointerleave', leave);
  const click = e => {
    if (dragged) { dragged = false; return; }
    const fr = e.target.closest('.fr'); if (!fr || !V.on) return;
    if (TOUCH) ring(fr);
    setTimeout(() => openBox(+fr.dataset.ci, +fr.dataset.i), TOUCH ? 300 : 0);
  };
  T.addEventListener('click', click);

  const imgOf = (ci, i) => T.querySelector(`.fr[data-ci="${ci}"][data-i="${i}"] img`);
  return {
    images: () => [...T.querySelectorAll('.fr img')],
    reveal(tl, t) {
      measure();
      tl.from(SX.map(s => s.el), { x: k => (LAY[k].dir > 0 ? -1 : 1) * innerWidth * 0.45, rotation: k => LAY[k].r * 5, autoAlpha: 0, duration: 1.3, stagger: 0.06, ease: 'aOut' }, t)
        .from(T.querySelectorAll('.lt-note'), { y: 30, rotation: -3, autoAlpha: 0, duration: 1, ease: 'aOut' }, t + 0.2)
        .from(T.querySelectorAll('.strip .gp'), { autoAlpha: 0, duration: 0.6, stagger: 0.06 }, t + 0.55);
    },
    setActive(v) { V.on = v; if (!v) ring(null); },
    rectOf(ci, i) { const im = imgOf(ci, i); return im && im.getBoundingClientRect(); },
    hide(ci, i, h) { const im = imgOf(ci, i); if (im) im.style.visibility = h ? 'hidden' : ''; },
    key(e) {
      if (e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === ' ') { e.preventDefault(); V.ty = Math.min(V.max, V.ty + (e.key === 'ArrowDown' ? 140 : innerHeight * 0.8)); return true; }
      if (e.key === 'ArrowUp' || e.key === 'PageUp') { e.preventDefault(); V.ty = Math.max(0, V.ty - (e.key === 'ArrowUp' ? 140 : innerHeight * 0.8)); return true; }
    },
    destroy() {
      gsap.ticker.remove(tick); removeEventListener('resize', measure); removeEventListener('wheel', wheel);
      removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
    }
  };
}
