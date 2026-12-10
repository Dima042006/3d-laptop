import { gsap } from '../../lib/gsap.js';
import { TOUCH } from '../../lib/device.js';
import { CASES, src, srcSet } from '../../data/photos.js';
import { AUTHOR } from './common.js';

/* A classic portfolio index in the darkroom: a big typographic list of the series under a red safelight.
   Hover a title and its photo develops on the right — out of blank paper, red first, then in colour —
   and keeps cycling through the series. Click a title to see the series whole.
   On phones a tapped title opens into a strip of its photos. */
export const theme = 'dark';
export const hint = TOUCH ? `${CASES.length} series · tap a title` : `${CASES.length} series · hover a title, click to open`;

export function Markup() {
  return (
    <div className="ct">
      <div className="ct-glow" aria-hidden="true" />
      <aside className="ct-about" aria-label="About the photographer">
        <p className="mono ct-k">The photographer</p>
        <h2>{AUTHOR.name}</h2>
        <p className="ct-role">{AUTHOR.role} · {AUTHOR.city}</p>
        <p>{AUTHOR.line}</p>
        <p className="mu">{AUTHOR.bio}</p>
        <p className="mono ct-open">{AUTHOR.open}</p>
      </aside>
      <div className="ct-list" role="list">
        <div className="ct-head mono" aria-hidden="true"><span>No.</span><span>Series</span><span>Type</span><span>Year</span></div>
        {CASES.map((c, ci) => (
          <div key={c.id} className="ct-row" role="listitem" data-ci={ci}>
            <button className="ct-btn" data-ci={ci} aria-expanded="false">
              <span className="mono ct-no">{String(ci + 1).padStart(2, '0')}</span>
              <span className="ct-t">{c.t}</span>
              <span className="ct-kind">{c.kind}</span>
              <span className="mono ct-y">{c.year} · {String(c.photos.length).padStart(2, '0')}</span>
            </button>
            {TOUCH && <div className="ct-strip">{c.photos.map((p, i) => (
              <img key={p.id} data-ci={ci} data-i={i} src={src(p, 480)} srcSet={srcSet(p)} sizes="60vw" alt={`${c.t} — ${i + 1}`} loading="lazy" draggable="false" style={{ aspectRatio: `${p.w} / ${p.h}` }} />
            ))}</div>}
          </div>
        ))}
        <div className="ct-end" />
      </div>
      {!TOUCH && <figure className="ct-pv" aria-live="polite">
        <div className="ct-paper"><img alt="" draggable="false" /><i className="ct-safe" /></div>
        <figcaption><b className="ct-pt" /><span className="mono ct-pn" /></figcaption>
      </figure>}
    </div>
  );
}

export function create(T, ctx) {
  const { RMm, openBox } = ctx;
  const rows = [...T.querySelectorAll('.ct-row')], list = T.querySelector('.ct-list');
  const pv = T.querySelector('.ct-pv'), paper = pv && pv.querySelector('.ct-paper'), img = pv && pv.querySelector('img'), safe = pv && pv.querySelector('.ct-safe');
  const pt = pv && pv.querySelector('.ct-pt'), pn = pv && pv.querySelector('.ct-pn');
  const S = { ci: 0, i: 0, on: false, timer: 0, open: -1 };

  /* the preview: develop a photo out of blank paper under the safelight, then fix it in colour */
  let devTl = null;
  function fit(p) {
    const r = pv.getBoundingClientRect(), maxW = r.width, maxH = r.height - 46, s = Math.min(maxW / p.w, maxH / p.h);
    paper.style.width = p.w * s + 'px'; paper.style.height = p.h * s + 'px';
  }
  function develop(ci, i) {
    if (!pv) return;
    const c = CASES[ci], p = c.photos[i];
    S.ci = ci; S.i = i;
    const show = () => {
      img.src = src(p, 960); img.srcset = srcSet(p); img.sizes = '34vw';
      fit(p);
      pt.textContent = c.t; pn.textContent = `${String(i + 1).padStart(2, '0')} / ${String(c.photos.length).padStart(2, '0')}`;
      devTl && devTl.kill();
      if (RMm) { gsap.set(img, { filter: 'none', opacity: 1 }); gsap.set(safe, { opacity: 0 }); return; }
      devTl = gsap.timeline()
        .fromTo(img, { filter: 'brightness(2.8) contrast(0.25) grayscale(1)', opacity: 0.35 }, { filter: 'brightness(1) contrast(1) grayscale(0)', opacity: 1, duration: 1.5, ease: 'power2.out' }, 0)
        .fromTo(safe, { opacity: 1 }, { opacity: 0, duration: 0.9, ease: 'power2.inOut' }, 1.15);
    };
    const pre = new Image(); pre.src = src(p, 960);
    (pre.decode ? pre.decode() : Promise.resolve()).catch(() => {}).then(() => { if (S.ci === ci && S.i === i) show(); });
  }
  // while a series is under the cursor, keep developing its next frame
  const cycle = () => { clearTimeout(S.timer); S.timer = setTimeout(() => { if (S.on && !ctx.busy()) develop(S.ci, (S.i + 1) % CASES[S.ci].photos.length); cycle(); }, 2600); };
  function activate(ci) {
    rows.forEach((r, k) => r.classList.toggle('on', k === ci));
    list.classList.toggle('hovering', ci >= 0);
    if (ci >= 0 && ci !== S.ci) { develop(ci, 0); }
    if (ci >= 0) cycle();
  }

  const over = e => { if (!S.on || TOUCH) return; const r = e.target.closest && e.target.closest('.ct-row'); if (r) activate(+r.dataset.ci); };
  const leaveList = () => { if (!TOUCH) { list.classList.remove('hovering'); } };
  const click = e => {
    if (!S.on) return;
    const im = e.target.closest('.ct-strip img'); if (im) { openBox(+im.dataset.ci, +im.dataset.i); return; }
    if (e.target.closest('.ct-paper') && !TOUCH) { openBox(S.ci, S.i); return; }
    const b = e.target.closest('.ct-btn'); if (!b) return;
    const ci = +b.dataset.ci;
    if (TOUCH) { // phones: open the row into a strip of its photos
      const was = S.open === ci; S.open = was ? -1 : ci;
      rows.forEach((r, k) => { const on = k === S.open; r.classList.toggle('open', on); r.querySelector('.ct-btn').setAttribute('aria-expanded', on ? 'true' : 'false'); });
      if (!was) setTimeout(() => rows[ci].scrollIntoView({ block: 'start', behavior: RMm ? 'auto' : 'smooth' }), 60);
      return;
    }
    openBox(ci, S.ci === ci ? S.i : 0);
  };
  T.addEventListener('pointerover', over); list.addEventListener('pointerleave', leaveList); T.addEventListener('click', click);
  const onR = () => { if (pv) fit(CASES[S.ci].photos[S.i]); };
  addEventListener('resize', onR);
  // keep wheel scrolling inside the list even though the page itself doesn't scroll
  const wheel = e => { if (!S.on || ctx.busy()) return; if (!e.target.closest || !e.target.closest('.ct')) return; e.preventDefault(); list.scrollTop += e.deltaY * (e.deltaMode === 1 ? 32 : 1); };
  addEventListener('wheel', wheel, { passive: false });

  const imgOf = (ci, i) => T.querySelector(`.ct-strip img[data-ci="${ci}"][data-i="${i}"]`);
  return {
    load(onP) { // the first frame of every series
      let n = 0;
      return Promise.all(CASES.map(c => { const im = new Image(); im.src = src(c.photos[0], TOUCH ? 480 : 960); return (im.decode ? im.decode() : Promise.resolve()).catch(() => {}).then(() => onP(++n / CASES.length)); }));
    },
    reveal(tl, t) {
      tl.from(T.querySelector('.ct-glow'), { autoAlpha: 0, duration: 1.2 }, t)
        .from(T.querySelectorAll('.ct-head > *'), { autoAlpha: 0, duration: 0.6, stagger: 0.04 }, t + 0.2)
        .fromTo(rows.map(r => r.querySelector('.ct-btn')), { yPercent: 60, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.9, stagger: 0.045, ease: 'aOut', clearProps: 'opacity,visibility,transform' }, t + 0.25)
        .fromTo(rows, { '--line': 0 }, { '--line': 1, duration: 1, stagger: 0.045, ease: 'aInOut' }, t + 0.2)
        .from(T.querySelectorAll('.ct-about > *'), { autoAlpha: 0, y: 14, duration: 0.8, stagger: 0.05, ease: 'aOut' }, t + 0.5);
      if (pv) tl.from(pv, { autoAlpha: 0, duration: 0.6 }, t + 0.6).add(() => develop(0, 0), t + 0.6);
    },
    setActive(v) { S.on = v; if (!v) clearTimeout(S.timer); else if (!TOUCH) cycle(); },
    rectOf(ci, i) {
      if (pv && S.ci === ci && S.i === i) return img.getBoundingClientRect();
      const im = imgOf(ci, i); return im && im.getBoundingClientRect();
    },
    hide(ci, i, h) {
      if (pv && S.ci === ci && S.i === i) img.style.visibility = h ? 'hidden' : '';
      const im = imgOf(ci, i); if (im) im.style.visibility = h ? 'hidden' : '';
    },
    key(e) {
      if (TOUCH) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault(); const ci = (S.ci + (e.key === 'ArrowDown' ? 1 : -1) + CASES.length) % CASES.length;
        activate(ci); rows[ci].scrollIntoView({ block: 'nearest' }); return true;
      }
    },
    destroy() { clearTimeout(S.timer); devTl && devTl.kill(); removeEventListener('resize', onR); removeEventListener('wheel', wheel); }
  };
}
