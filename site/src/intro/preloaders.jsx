import { gsap } from '../lib/gsap.js';
import { CASES, src } from '../data/photos.js';

/* Four preloaders to choose from — pick with ?pl=iris | darkroom | instant | film
   Each exports markup + a controller: set(p) while loading (0…1), out(tl) adds its exit to a timeline
   and returns the time at which the light table should start to appear. */
export const VARIANTS = ['pilot', 'soft', 'iris', 'darkroom', 'instant', 'film'];
export const pickVariant = (def = 'iris') => {
  const q = new URLSearchParams(location.search).get('pl');
  return VARIANTS.includes(q) ? q : def;
};

const N = CASES.length;
const edgeNo = k => `${Math.floor(k / 2) + 1}${k % 2 ? 'A' : ''}`;
const PRE = Array.from({ length: 22 }, (_, k) => CASES[k % N].photos[Math.floor(k / N) % CASES[k % N].photos.length]);
const FLASH = CASES.flatMap(c => c.photos.slice(0, 2));
const HERO_DARK = CASES[6].photos[0];   // Once Upon a Time
const HERO_INSTANT = CASES[4].photos[0]; // Colors of Her
const SOFT = [CASES[2].photos[0], CASES[9].photos[0], CASES[10].photos[0], CASES[4].photos[0], CASES[6].photos[0], CASES[2].photos[2], CASES[9].photos[2]];
const STOPS = ['22', '16', '11', '8', '5.6', '4', '2.8', '2', '1.4'];
const BLADES = 9;

const Brand = ({ right }) => (
  <div className="pl-top"><div className="brand"><span className="wmk">anastasia</span><span className="mu">Photographer · Warsaw</span></div><span className="mono mu">{right}</span></div>
);

/* ---------------- markup ---------------- */
export function PreMarkup({ v }) {
  if (v === 'pilot') return (
    <div className="pl pl-ap">
      <span className="ap-pl-l">Portfolio · 2026</span>
      <div className="ap-pl-ic"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8.5A2.5 2.5 0 0 1 6.5 6h1.6l1.2-1.8h5.4L15.9 6h1.6A2.5 2.5 0 0 1 20 8.5v8A2.5 2.5 0 0 1 17.5 19h-11A2.5 2.5 0 0 1 4 16.5z" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" /><circle cx="12" cy="12.6" r="3.4" fill="none" stroke="currentColor" strokeWidth="1.7" /></svg><i className="ap-pl-ring" /></div>
      <span className="ap-pl-r">Anastasia</span>
      <span className="ap-pl-n"><span className="pl-n">00</span>%</span>
    </div>
  );
  if (v === 'soft') return (
    <div className="pl pl-soft">
      <div className="sp-frame"><img alt="" src={src(SOFT[0], 960)} /><img alt="" /></div>
      <p className="sp-name" aria-label="Anastasia">{'Anastasia'.split('').map((c, k) => <span key={k}>{c}</span>)}</p>
      <div className="sp-meta"><span>Portrait &amp; fashion photography</span><span className="sp-n"><span className="pl-n">00</span></span></div>
      <i className="sp-line"><b /></i>
    </div>
  );
  if (v === 'iris') return (
    <div className="pl pl-iris">
      <div className="ir">
        <div className="ir-hole"><img alt="" src={src(FLASH[0], 480)} /></div>
        <svg className="ir-bl" viewBox="-104 -104 208 208" aria-hidden="true">
          <defs>
            <clipPath id="irc"><circle r="100" /></clipPath>
            <linearGradient id="irg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#2a2723" /><stop offset=".55" stopColor="#151311" /><stop offset="1" stopColor="#0d0c0b" /></linearGradient>
          </defs>
          <g clipPath="url(#irc)">{Array.from({ length: BLADES }, (_, k) => <path key={k} className="ir-b" fill="url(#irg)" />)}</g>
          <circle r="101" className="ir-rim" />
        </svg>
        <div className="ir-scale mono">{STOPS.map((s, k) => <span key={s} style={{ '--a': `${-64 + k * 16}deg` }}>{s}</span>)}</div>
      </div>
      <Brand right="Opening the aperture" />
      <div className="pl-bot"><span className="mono mu">Aperture</span><span className="pl-n"><small>f/</small><b>22</b></span></div>
    </div>
  );
  if (v === 'darkroom') return (
    <div className="pl pl-dark">
      <div className="dk-glow" />
      <div className="dk-tray"><div className="dk-liquid" /><div className="dk-print" style={{ aspectRatio: `${HERO_DARK.w} / ${HERO_DARK.h}` }}><img alt="" src={src(HERO_DARK, 960)} /></div></div>
      <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true"><filter id="dkr"><feTurbulence type="fractalNoise" baseFrequency="0.012 0.02" numOctaves="2" seed="3" /><feDisplacementMap in="SourceGraphic" scale="7" /></filter></svg>
      <div className="dk-safe" />
      <Brand right="Developer · 20 °C" />
      <div className="pl-bot"><span className="mono mu">Developing</span><span className="pl-n">00:00</span></div>
    </div>
  );
  if (v === 'instant') return (
    <div className="pl pl-inst">
      <div className="in-cam"><span className="in-slot" /><span className="mono">anastasia instant</span></div>
      <div className="in-wrap"><div className="in-card">
        <div className="in-ph" style={{ aspectRatio: `${HERO_INSTANT.w} / ${HERO_INSTANT.h}` }}><img alt="" src={src(HERO_INSTANT, 960)} /><i /></div>
        <p className="gp">anastasia — ’26</p>
      </div></div>
      <Brand right="Instant print" />
      <div className="pl-bot"><span className="mono mu">Developing</span><span className="pl-n">00</span><span className="mono mu pl-of">%</span></div>
    </div>
  );
  return (
    <div className="pl pl-filmv">
      <Brand right={`Developing · ${N} rolls`} />
      <div className="pl-film"><div className="pl-strip">
        {[...PRE, ...PRE].map((p, k) => (
          <div key={k} className={'pl-fr' + (k >= PRE.length ? ' dup' : '')}><span className="en t"><b>{edgeNo(k % PRE.length)}</b>{k % 3 === 1 ? <i>ANASTASIA 400</i> : null}</span><img src={src(p, 480)} alt="" style={{ aspectRatio: `${p.w} / ${p.h}` }} /><span className="en b">▸ {edgeNo(k % PRE.length)}</span></div>
        ))}
      </div></div>
      <div className="pl-bot"><span className="mono mu">Frame</span><span className="pl-n">00</span><span className="mono mu pl-of">/ 36</span></div>
    </div>
  );
}

/* ---------------- controllers ---------------- */
export function preController(v, el, RMm) {
  const q = s => el.querySelector(s), qa = s => [...el.querySelectorAll(s)];
  const cnt = q('.pl-n');
  const chrome = () => qa('.pl-top > *, .pl-bot > *');
  const intro = () => gsap.from(chrome(), { autoAlpha: 0, y: 10, duration: 0.8, stagger: 0.06, ease: 'aOut', delay: 0.15 });
  const killers = [];

  if (v === 'pilot') {
    const ic = q('.ap-pl-ic'), ring = q('.ap-pl-ring'), sides = qa('.ap-pl-l, .ap-pl-r, .ap-pl-n');
    return {
      intro() {
        gsap.fromTo(ic, { scale: 0.6, autoAlpha: 0, filter: 'blur(10px)' }, { scale: 1, autoAlpha: 1, filter: 'blur(0px)', duration: 1.2, ease: 'power3.out' });
        gsap.fromTo(sides, { autoAlpha: 0, filter: 'blur(12px)' }, { autoAlpha: 1, filter: 'blur(0px)', duration: 1.4, stagger: 0.12, delay: 0.3, ease: 'power2.out' });
      },
      set(p) { cnt.textContent = String(Math.round(p * 100)).padStart(2, '0'); ring.style.setProperty('--p', (p * 360).toFixed(1) + 'deg'); },
      out(tl) {
        tl.to(sides, { autoAlpha: 0, filter: 'blur(10px)', duration: 0.6, stagger: 0.05 }, 0)
          .to(ic, { scale: 0.85, autoAlpha: 0, filter: 'blur(6px)', duration: 0.7, ease: 'power2.in' }, 0.15)
          .to(el, { autoAlpha: 0, duration: 0.5 }, 0.6);
        return 0.5;
      },
      kill() {}
    };
  }
  if (v === 'soft') {
    // a quiet, light screen: the name writes itself in, photographs dissolve one into another in a frame that takes each photo's shape
    const fr = q('.sp-frame'), [a, b] = qa('.sp-frame img'), line = q('.sp-line b'), letters = qa('.sp-name span');
    const H = () => innerHeight * (innerWidth < 760 ? 0.36 : 0.42);
    const size = p => { fr.style.height = H() + 'px'; fr.style.width = (H() * p.w / p.h) + 'px'; };
    size(SOFT[0]);
    let k = 0, front = a, back = b;
    const next = () => {
      k = (k + 1) % SOFT.length; const p = SOFT[k];
      back.src = src(p, 960);
      const go = () => { size(p); gsap.fromTo(back, { opacity: 0, scale: 1.04 }, { opacity: 1, scale: 1, duration: 1.4, ease: 'power2.out' }); gsap.to(front, { opacity: 0, duration: 1.4, ease: 'power2.out' }); [front, back] = [back, front]; };
      back.decode ? back.decode().then(go, go) : go();
    };
    const flick = setInterval(next, RMm ? 3000 : 1700);
    killers.push(() => clearInterval(flick));
    return {
      intro() {
        gsap.fromTo(letters, { autoAlpha: 0, y: 18, filter: 'blur(8px)' }, { autoAlpha: 1, y: 0, filter: 'blur(0px)', duration: 1.3, stagger: 0.07, ease: 'power3.out', delay: 0.2 });
        gsap.from(fr, { autoAlpha: 0, y: 20, duration: 1.4, ease: 'power3.out' });
        gsap.from(qa('.sp-meta > *, .sp-line'), { autoAlpha: 0, duration: 1, stagger: 0.1, delay: 0.6 });
      },
      set(p) { cnt.textContent = String(Math.round(p * 100)).padStart(2, '0'); line.style.transform = `scaleX(${p})`; },
      out(tl) {
        tl.add(() => killers.forEach(f => f()), 0)
          .to(letters, { autoAlpha: 0, y: -14, filter: 'blur(6px)', duration: 0.7, stagger: 0.035, ease: 'power2.in' }, 0)
          .to(qa('.sp-meta > *, .sp-line'), { autoAlpha: 0, duration: 0.5 }, 0)
          .to(fr, { autoAlpha: 0, scale: 0.97, y: -10, duration: 0.9, ease: 'power2.inOut' }, 0.1)
          .to(el, { autoAlpha: 0, duration: 0.8, ease: 'power1.inOut' }, 0.55);
        return 0.7;
      },
      kill() { killers.forEach(f => f()); }
    };
  }

  if (v === 'iris') {
    const blades = qa('.ir-b'), ir = q('.ir'), hole = q('.ir-hole'), img = hole.querySelector('img'), stopEl = cnt.querySelector('b'), marks = qa('.ir-scale span');
    const S = { r: 6 };
    const drawBlades = () => {
      // each blade covers the half-plane beyond a tangent line at distance r: together they leave a 9-sided opening
      const r = S.r, rot = r * 0.012;
      blades.forEach((b, k) => {
        const a = (k / BLADES) * Math.PI * 2 + rot, nx = Math.cos(a), ny = Math.sin(a), tx = -ny, ty = nx;
        const P = (d, t) => `${(nx * d + tx * t).toFixed(2)},${(ny * d + ty * t).toFixed(2)}`;
        b.setAttribute('d', `M${P(r, -150)} L${P(r, 34)} L${P(r + 190, 34)} L${P(r + 190, -150)} Z`);
      });
      hole.style.setProperty('--r', (r / 100).toFixed(4));
    };
    drawBlades();
    let fi = 0;
    const flash = setInterval(() => { fi = (fi + 1) % FLASH.length; img.src = src(FLASH[fi], 480); }, RMm ? 900 : 260);
    killers.push(() => clearInterval(flash));
    gsap.from(ir, { scale: 0.85, autoAlpha: 0, duration: 1.2, ease: 'aOut' });
    let lastStop = -1;
    return {
      intro,
      set(p) {
        S.r = 6 + p * 52; drawBlades();
        const s = Math.min(STOPS.length - 1, Math.floor(p * STOPS.length));
        if (s !== lastStop) { lastStop = s; stopEl.textContent = STOPS[s]; marks.forEach((m, k) => m.classList.toggle('on', k === s)); }
      },
      out(tl) {
        // the blades swing fully open and we fall through the aperture onto the light table
        tl.to(chrome(), { autoAlpha: 0, duration: 0.3 }, 0)
          .to(q('.ir-scale'), { autoAlpha: 0, duration: 0.3 }, 0)
          .add(() => killers.forEach(f => f()), 0)
          .to(img, { autoAlpha: 0, duration: 0.35 }, 0.2)
          .to(hole, { backgroundColor: 'rgba(12,12,11,0)', duration: 0.35 }, 0.2)
          .to(S, { r: 104, duration: 0.9, ease: 'power2.inOut', onUpdate: drawBlades }, 0.15)
          .to(ir, { scale: 7, duration: 1.15, ease: 'power3.in' }, 0.45)
          .to(el, { autoAlpha: 0, duration: 0.35 }, 1.3);
        return 0.6;
      },
      kill() { killers.forEach(f => f()); }
    };
  }

  if (v === 'darkroom') {
    const img = q('.dk-print img'), tray = q('.dk-tray'), turb = el.querySelector('feTurbulence'), safe = q('.dk-safe');
    const rock = gsap.to(tray, { rotation: 1.1, duration: 2.2, ease: 'sine.inOut', yoyo: true, repeat: -1 });
    let t = 0; const ripple = () => { t += 0.012; turb.setAttribute('baseFrequency', `${(0.012 + Math.sin(t) * 0.003).toFixed(4)} ${(0.02 + Math.cos(t * 0.8) * 0.004).toFixed(4)}`); };
    if (!RMm && !el.closest('.th-pilot')) gsap.ticker.add(ripple);
    killers.push(() => { rock.kill(); gsap.ticker.remove(ripple); });
    gsap.from(tray, { y: 30, autoAlpha: 0, duration: 1.2, ease: 'aOut' });
    // in front of the dark pilot page the room is lit normally: no safelight, and the print comes up in true colour, like a real photograph
    const plain = !!el.closest('.th-pilot');
    const dev = plain
      ? p => { const e = Math.pow(p, 0.9); img.style.filter = `brightness(${(1.9 - 0.9 * e).toFixed(3)}) contrast(${(0.35 + 0.65 * e).toFixed(3)}) saturate(${(0.2 + 0.8 * e).toFixed(3)})`; img.style.opacity = Math.min(1, 0.05 + e * 1.1).toFixed(3); }
      : p => { const e = Math.pow(p, 0.8); img.style.filter = `grayscale(1) brightness(${(3.4 - 2.4 * e).toFixed(3)}) contrast(${(0.25 + 0.85 * e).toFixed(3)})`; img.style.opacity = Math.min(1, 0.15 + e); };
    if (plain) { turb.parentNode.parentNode.remove(); q('.dk-print').style.filter = 'none'; }
    dev(0);
    return {
      intro,
      set(p) {
        dev(p);
        const s = Math.round(p * 60); cnt.textContent = `0${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
      },
      out(tl) {
        // the safelight snaps off, the print turns to colour, is lifted out of the tray and the table lights up
        tl.to(chrome(), { autoAlpha: 0, duration: 0.3 }, 0)
          .add(() => killers.forEach(f => f()), 0)
          .to(safe, { keyframes: [{ opacity: 0.2, duration: 0.05 }, { opacity: 0.8, duration: 0.06 }, { opacity: 0, duration: 0.25 }] }, 0.1)
          .to(q('.dk-glow'), { autoAlpha: 0, duration: 0.3 }, 0.1)
          .to(img, { filter: plain ? 'brightness(1) contrast(1) saturate(1)' : 'grayscale(0) brightness(1) contrast(1)', opacity: 1, duration: 0.6 }, 0.2)
          .to(q('.dk-liquid'), { autoAlpha: 0, duration: 0.4 }, 0.2)
          .to(tray, { rotation: -4, y: -innerHeight * 0.15, scale: 1.08, duration: 0.7, ease: 'power2.out' }, 0.55)
          .to(tray, { y: -innerHeight * 1.2, rotation: 8, duration: 0.7, ease: 'power3.in' }, 1.15)
          .to(el, { autoAlpha: 0, duration: 0.5 }, 1.25);
        return 1.1;
      },
      kill() { killers.forEach(f => f()); }
    };
  }

  if (v === 'instant') {
    const card = q('.in-card'), veil = q('.in-ph i'), img = q('.in-ph img');
    // the print is pushed out of the camera in little motor steps
    const eject = gsap.timeline({ delay: 0.5 });
    for (let k = 1; k <= 6; k++) eject.to(card, { yPercent: -100 + k * (100 / 6), duration: 0.16, ease: 'power1.out' }).to({}, { duration: 0.07 });
    gsap.set(card, { yPercent: -100 });
    killers.push(() => eject.kill());
    return {
      intro,
      set(p) {
        veil.style.opacity = (1 - Math.min(1, p * 1.05)).toFixed(3);
        img.style.filter = `saturate(${(0.3 + 0.7 * p).toFixed(3)}) sepia(${((1 - p) * 0.5).toFixed(3)})`;
        cnt.textContent = String(Math.round(p * 100)).padStart(2, '0');
      },
      out(tl) {
        // a shake, then the print is tossed onto the table
        tl.to(chrome(), { autoAlpha: 0, duration: 0.3 }, 0)
          .add(() => { killers.forEach(f => f()); gsap.set(card, { yPercent: 0 }); }, 0)
          .to(q('.in-cam'), { y: -140, duration: 0.6, ease: 'power2.in' }, 0)
          .to(card, { keyframes: [{ rotation: -4, x: -10, duration: 0.08 }, { rotation: 4, x: 10, duration: 0.08 }, { rotation: -3, x: -6, duration: 0.08 }, { rotation: 0, x: 0, duration: 0.08 }] }, 0.1)
          .to(card, { x: innerWidth * 0.55, y: innerHeight * 0.25, rotation: 24, duration: 0.8, ease: 'power3.in' }, 0.5)
          .to(el, { autoAlpha: 0, duration: 0.5 }, 0.8);
        return 0.75;
      },
      kill() { killers.forEach(f => f()); }
    };
  }

  // film
  const pfr = qa('.pl-fr:not(.dup)'), pdup = qa('.pl-fr.dup');
  let shown = 0;
  const run = gsap.fromTo(q('.pl-strip'), { xPercent: 0 }, { xPercent: -50, duration: RMm ? 200 : 30, ease: 'none', repeat: -1 });
  killers.push(() => run.kill());
  return {
    intro,
    set(p) {
      cnt.textContent = String(Math.round(p * 36)).padStart(2, '0');
      const n = Math.round(p * pfr.length);
      for (let k = shown; k < n; k++) { pfr[k].classList.add('dev'); pdup[k].classList.add('dev'); }
      shown = Math.max(shown, n);
    },
    out(tl) {
      tl.to(chrome(), { autoAlpha: 0, duration: 0.3 }, 0)
        .to(q('.pl-film'), { y: 60, autoAlpha: 0, duration: 0.6, ease: 'power2.in' }, 0)
        .to(el, { keyframes: [{ opacity: 0.2, duration: 0.05 }, { opacity: 0.95, duration: 0.07 }, { opacity: 0.4, duration: 0.05 }, { opacity: 0.85, duration: 0.09 }, { opacity: 0, duration: 0.4 }], onComplete: () => killers.forEach(f => f()) }, 0.45);
      return 0.7;
    },
    kill() { killers.forEach(f => f()); }
  };
}
