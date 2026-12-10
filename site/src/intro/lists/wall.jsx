import { gsap } from '../../lib/gsap.js';
import { TOUCH } from '../../lib/device.js';
import { CASES, PHOTOS, src } from '../../data/photos.js';
import { AUTHOR } from './common.js';
import { createGrid } from './grid.js';

/* The wall: an endless WebGL masonry of every photograph (whole, never cropped), with a soft lens at the edges.
   Drag or scroll to roam, hover for the series, click for the big view. */
export const theme = 'dark';
export const hint = TOUCH ? `Drag to explore · ${PHOTOS.length} photographs` : `Drag or scroll to explore · ${PHOTOS.length} photographs`;

export function Markup() {
  return (
    <div className="wl">
      <canvas className="wl-c" aria-label={`A wall of ${PHOTOS.length} photographs — drag to explore, click one to see it whole`} />
      <div className="wall-tip" aria-hidden="true"><b /><i /></div>
      <aside className="wl-about" aria-label="About the photographer">
        <p className="mono mu">The photographer</p>
        <h2>{AUTHOR.name}</h2>
        <p>{AUTHOR.line}</p>
        <p className="mono mu">{AUTHOR.city} · {AUTHOR.open}</p>
      </aside>
    </div>
  );
}

export function create(T, ctx) {
  const { RMm, openBox } = ctx;
  const cv = T.querySelector('.wl-c'), tip = T.querySelector('.wall-tip');
  const G = createGrid(cv, PHOTOS, { src, touch: TOUCH });
  const S = G.S;
  G.onHover = t => {
    if (t) { tip.querySelector('b').textContent = CASES[t.p.ci].t; tip.querySelector('i').textContent = CASES[t.p.ci].year; }
    tip.classList.toggle('on', !!t); cv.style.cursor = t ? 'pointer' : '';
  };
  const tipMove = e => { tip.style.transform = `translate(${e.clientX + 16}px, ${e.clientY + 18}px)`; };
  addEventListener('pointermove', tipMove);
  const click = e => { if (!G.interactive || G.wasDrag()) return; const t = G.pick(e.clientX, e.clientY); if (t) openBox(t.p.ci, t.p.i); };
  cv.addEventListener('click', click);
  const tileOf = (ci, i) => G.tiles.find(t => t.p.ci === ci && t.p.i === i);
  let active = false;
  const sync = () => { G.interactive = active && !ctx.busy(); };
  gsap.ticker.add(sync);
  return {
    load: onP => G.load(onP),
    reveal(tl, t) {
      G.setRevealOrder();
      if (RMm) { S.reveal = 1; G.upgrade(); return; }
      const K0 = S.kBase; S.zoom = 1.35; S.kBase = K0 + 0.2;
      tl.to(S, { reveal: 1, duration: 2.1, ease: 'power2.out' }, t)
        .to(S, { zoom: 1, kBase: K0, duration: 2.2, ease: 'aOut' }, t)
        .from(T.querySelector('.wl-about'), { autoAlpha: 0, y: 16, duration: 1, ease: 'aOut' }, t + 1)
        .add(() => G.upgrade(), t + 1);
    },
    setActive(v) { active = v; sync(); if (!v) tip.classList.remove('on'); },
    rectOf(ci, i) { const t = tileOf(ci, i); if (!t || !t.mesh.visible) return null; return G.rectOf(t); },
    hide(ci, i, h) { const t = tileOf(ci, i); if (t) t.hidden = h; },
    key(e) {
      const st = 160, m = { ArrowLeft: [st, 0], ArrowRight: [-st, 0], ArrowUp: [0, st], ArrowDown: [0, -st] }[e.key];
      if (m && G.interactive) { e.preventDefault(); G.nudge(m[0], m[1]); return true; }
    },
    dim(to, d) { return gsap.to(S, { dim: to, duration: d }); },
    destroy() { gsap.ticker.remove(sync); removeEventListener('pointermove', tipMove); G.destroy(); }
  };
}
