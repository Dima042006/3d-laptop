import { gsap } from '../../lib/gsap.js';
import { TOUCH } from '../../lib/device.js';
import { CASES, src, srcSet } from '../../data/photos.js';
import { AUTHOR } from './common.js';

/* Soft: a light, airy editorial page — ivory and powder pink, an elegant italic serif, gentle reveals.
   A hero with her name and a small collage of whole photographs, then the series as a calm magazine spread
   (whole covers, a few small frames, a line of text), then a note about her and the way into the studio. */
export const theme = 'soft';
export const hint = TOUCH ? `${CASES.length} stories · tap a photo` : `${CASES.length} stories · scroll gently`;

const HERO = [CASES[2].photos[0], CASES[9].photos[0], CASES[4].photos[1]];
const first = t => { const m = (t || '').match(/^.*?[.!?](?=\s|$)/); return m ? m[0] : (t || ''); }; // no look-behind: older Safari can't parse it

export function Markup({ enterBtn }) {
  return (
    <div className="sf">
      <div className="sf-in">
        <section className="sf-hero">
          <p className="sf-kick sf-r">Portrait · Editorial · Fashion</p>
          <h1 className="sf-name sf-r" aria-label={AUTHOR.name}>{AUTHOR.name.split('').map((c, k) => <span key={k}>{c}</span>)}</h1>
          <p className="sf-sub sf-r">a photographer in Warsaw — {AUTHOR.line.toLowerCase()}</p>
          <div className="sf-col" aria-hidden="true">
            {HERO.map((p, k) => <figure key={p.id} className={`sf-c sf-c${k + 1}`}><img src={src(p, 960)} srcSet={srcSet(p)} sizes="22vw" alt="" draggable="false" style={{ aspectRatio: `${p.w} / ${p.h}` }} /></figure>)}
          </div>
          <p className="sf-cue sf-r"><span>scroll gently</span><i /></p>
        </section>

        <section className="sf-list" aria-label="Series">
          <header className="sf-h sf-r"><span className="sf-kick">Selected stories</span><span className="sf-count">{CASES.length} series · 2025 — 2026</span></header>
          {CASES.map((c, ci) => (
            <article key={c.id} className={'sf-item ' + (ci % 2 ? 'sf-rt' : 'sf-lt')}>
              <figure className="sf-cover sf-r" data-ci={ci} data-i={0}>
                <img src={src(c.photos[0], 960)} srcSet={srcSet(c.photos[0])} sizes={TOUCH ? '92vw' : '40vw'} alt={`${c.t} — 1`} loading={ci < 2 ? 'eager' : 'lazy'} draggable="false"
                  data-ci={ci} data-i={0} style={{ aspectRatio: `${c.photos[0].w} / ${c.photos[0].h}`, backgroundImage: c.photos[0].blur ? `url(${c.photos[0].blur})` : undefined }} />
              </figure>
              <div className="sf-text">
                <p className="sf-no sf-r">N° {String(ci + 1).padStart(2, '0')}</p>
                <h2 className="sf-t sf-r">{c.t}</h2>
                <p className="sf-meta sf-r">{c.kind} · {c.year} · {c.photos.length} photographs</p>
                <p className="sf-desc sf-r">{first(c.txt)}</p>
                <div className="sf-thumbs sf-r">
                  {c.photos.slice(1, 4).map((p, k) => <img key={p.id} src={src(p, 480)} srcSet={srcSet(p)} sizes="160px" alt={`${c.t} — ${k + 2}`} loading="lazy" draggable="false" data-ci={ci} data-i={k + 1} style={{ aspectRatio: `${p.w} / ${p.h}` }} />)}
                </div>
                <button className="sf-open sf-r" data-ci={ci}><span>View the story</span><i aria-hidden="true">→</i></button>
              </div>
            </article>
          ))}
        </section>

        <section className="sf-about" aria-label="About the photographer">
          <p className="sf-kick sf-r">About</p>
          <h2 className="sf-r">Hello, I’m <em>{AUTHOR.name}</em></h2>
          <p className="sf-r">{AUTHOR.bio}</p>
          <p className="sf-r sf-small">{AUTHOR.role} · {AUTHOR.city} · {AUTHOR.open}</p>
          <p className="sf-links sf-r"><a href={AUTHOR.instagram} target="_blank" rel="noopener"><span className="u">Instagram</span></a><a href={`mailto:${AUTHOR.email}`}><span className="u">{AUTHOR.email}</span></a></p>
          <div className="sf-r sf-cta">{enterBtn('soft')}</div>
        </section>
      </div>
    </div>
  );
}

export function create(T, ctx) {
  const { RMm, openBox } = ctx;
  const box = T.querySelector('.sf'), inner = T.querySelector('.sf-in'), cols = [...T.querySelectorAll('.sf-c')];
  const S = { on: false, y: 0, ty: 0 };

  /* gentle reveals as things come into view */
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { root: box, threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
  const watch = () => T.querySelectorAll('.sf-list .sf-r, .sf-about .sf-r').forEach(el => io.observe(el));

  /* soft, eased scrolling on desktop; native on touch */
  const wheel = e => {
    if (!S.on || ctx.busy() || TOUCH) return;
    if (!e.target.closest || !e.target.closest('.sf')) return;
    e.preventDefault();
    S.ty = Math.max(0, Math.min(box.scrollHeight - box.clientHeight, S.ty + e.deltaY * (e.deltaMode === 1 ? 32 : 1)));
  };
  const onScroll = () => { if (TOUCH || Math.abs(box.scrollTop - S.y) > 2) { S.y = S.ty = box.scrollTop; } };
  box.addEventListener('scroll', onScroll, { passive: true });
  let last = performance.now();
  const tick = () => {
    const now = performance.now(), dt = Math.min(3, (now - last) / 16.67); last = now;
    if (!TOUCH && Math.abs(S.ty - S.y) > 0.3) { S.y += (S.ty - S.y) * (1 - Math.pow(1 - 0.085, dt)); box.scrollTop = S.y; }
    // the hero collage drifts a little slower than the page
    const y = box.scrollTop;
    if (y < innerHeight * 1.2 && !RMm) cols.forEach((c, k) => { c.style.transform = `translate3d(0, ${(y * [0.12, -0.08, 0.2][k]).toFixed(1)}px, 0)`; });
  };
  gsap.ticker.add(tick);
  addEventListener('wheel', wheel, { passive: false });

  const click = e => {
    if (!S.on) return;
    const b = e.target.closest('.sf-open'); if (b) { openBox(+b.dataset.ci, 0); return; }
    const im = e.target.closest('img[data-ci]'); if (im) openBox(+im.dataset.ci, +im.dataset.i);
  };
  T.addEventListener('click', click);

  const imgOf = (ci, i) => T.querySelector(`img[data-ci="${ci}"][data-i="${i}"]`);
  return {
    load(onP) { // the hero collage and the first two covers
      const ps = [...HERO, CASES[0].photos[0], CASES[1].photos[0]]; let n = 0;
      return Promise.all(ps.map(p => { const im = new Image(); im.src = src(p, 960); return (im.decode ? im.decode() : Promise.resolve()).catch(() => {}).then(() => onP(++n / ps.length)); }));
    },
    reveal(tl, t) {
      const letters = T.querySelectorAll('.sf-name span');
      tl.fromTo(T.querySelector('.sf'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.8 }, t - 0.2)
        .fromTo(letters, { autoAlpha: 0, yPercent: 30, filter: 'blur(10px)' }, { autoAlpha: 1, yPercent: 0, filter: 'blur(0px)', duration: 1.5, stagger: 0.06, ease: 'power3.out' }, t)
        .fromTo(T.querySelectorAll('.sf-hero .sf-kick, .sf-hero .sf-sub, .sf-hero .sf-cue'), { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 1.1, stagger: 0.12, ease: 'power2.out' }, t + 0.5)
        .fromTo(T.querySelectorAll('.sf-c img'), { autoAlpha: 0, y: 40, scale: 0.96 }, { autoAlpha: 1, y: 0, scale: 1, duration: 1.6, stagger: 0.15, ease: 'power3.out' }, t + 0.25)
        .add(watch, t + 0.6);
    },
    setActive(v) { S.on = v; },
    rectOf(ci, i) { const im = imgOf(ci, i); if (!im) return null; const r = im.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight ? r : null; },
    hide(ci, i, h) { const im = imgOf(ci, i); if (im) im.style.visibility = h ? 'hidden' : ''; },
    key(e) {
      if (TOUCH) return;
      const H = box.clientHeight;
      if (e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === ' ') { e.preventDefault(); S.ty = Math.min(box.scrollHeight - H, S.ty + (e.key === 'ArrowDown' ? 120 : H * 0.85)); return true; }
      if (e.key === 'ArrowUp' || e.key === 'PageUp') { e.preventDefault(); S.ty = Math.max(0, S.ty - (e.key === 'ArrowUp' ? 120 : H * 0.85)); return true; }
    },
    destroy() { io.disconnect(); gsap.ticker.remove(tick); removeEventListener('wheel', wheel); box.removeEventListener('scroll', onScroll); }
  };
}
