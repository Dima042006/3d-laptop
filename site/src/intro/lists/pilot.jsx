import * as THREE from 'three';
import { createStage } from './stage3d.js';
import { gsap } from '../../lib/gsap.js';
import { TOUCH, asset } from '../../lib/device.js';
import { CASES, src, srcSet } from '../../data/photos.js';
import { AUTHOR } from './common.js';

/* A dark landing in the spirit of a product launch page, as one 3D scene (stage3d.js).
   Anastasia, cut out of her portrait, builds herself out of pixels; her photographs circle her head and pass behind it.
   Scrolling, we orbit round behind her (the portrait breaks into pixels), see her hands holding a camera up,
   push into its screen and come through it into the camera's interface, where the stories are browsed frame by frame.
   Then a note about her and a big name in the footer. Every photo stays whole. */
export const theme = 'pilot';
export const hint = '';

// the two portraits of Anastasia; `focus` is where her face is (0…1 of the image), kept on screen at any aspect
const SCENES = {
  hero: { src: 'photos/nastya/dark', w: 2576, h: 1697, focus: [0.52, 0.25] },
  // the "camera" scene: replace with a photo of her holding a camera when it arrives
  cam: { src: 'photos/nastya/angel', w: 1717, h: 2576, focus: [0.46, 0.47] }
};
// photos (series, frame) that circle her head
const ORBIT = [[2, 0], [9, 0], [0, 0], [4, 1], [6, 0], [10, 0], [1, 0], [7, 0], [11, 0], [3, 0]];

const LogoIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8.5A2.5 2.5 0 0 1 6.5 6h1.6l1.2-1.8h5.4L15.9 6h1.6A2.5 2.5 0 0 1 20 8.5v8A2.5 2.5 0 0 1 17.5 19h-11A2.5 2.5 0 0 1 4 16.5z" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" /><circle cx="12" cy="12.6" r="3.4" fill="none" stroke="currentColor" strokeWidth="1.7" /></svg>
);

const pad2 = n => String(n).padStart(2, '0');
// exposure read-outs, one per story, so the camera feels alive as you go through them
const EXPO = ['1/250 · F2.0 · ISO 200', '1/160 · F1.8 · ISO 400', '1/500 · F2.8 · ISO 100', '1/125 · F1.4 · ISO 640', '1/320 · F2.2 · ISO 160', '1/200 · F2.0 · ISO 250'];

const Battery = () => <svg viewBox="0 0 26 12" aria-hidden="true"><rect x=".5" y=".5" width="22" height="11" rx="2.5" fill="none" stroke="currentColor" /><rect x="2.5" y="2.5" width="15" height="7" rx="1" fill="currentColor" /><rect x="23.5" y="4" width="2" height="4" rx="1" fill="currentColor" /></svg>;

export function Markup() {
  return (
    <div className="ap">
      <canvas className="ap-gl" aria-hidden="true" />

      <div className="ap-scroll">
        <section className="ap-pin">
          <div className="ap-stick">
            <div className="ap-hero">
              <div className="ap-tick" aria-hidden="true"><div>{[...CASES, ...CASES].map((c, k) => <span key={k}>{c.t}</span>)}</div></div>
              <h1>Photographs<br />that feel like you.</h1>
              <p>Portraits, editorial and fashion photography in Warsaw — by {AUTHOR.name}.</p>
            </div>
            <div className="ap-word"><span className="ap-big">{AUTHOR.name}</span><button className="ap-enter" data-act="enter"><span>Studio</span><i>→</i></button></div>
            <p className="ap-cue" aria-hidden="true"><i />Scroll to step behind the camera</p>

            {/* the camera's interface: we arrive here through its screen */}
            <div className="ap-vf" id="ap-stories" aria-label="Stories">
              <div className="ap-vf-ims">
                {CASES.map((c, ci) => <img key={c.id} src={src(c.photos[0], 1600)} alt={`${c.t} — 1`} draggable="false" data-ci={ci} data-i={0} className={ci === 0 ? 'on' : ''} />)}
              </div>
              <div className="ap-vf-grid" aria-hidden="true"><i /><i /><i /><i /></div>
              <div className="ap-vf-af" aria-hidden="true"><i /><i /><i /><i /></div>
              <div className="ap-vf-top">
                <span className="ap-vf-mode">P</span>
                <span className="ap-vf-rec"><i />Stories</span>
                <span className="ap-vf-sp" />
                <span>RAW</span>
                <span className="ap-vf-n">01 / {pad2(CASES.length)}</span>
                <Battery />
              </div>
              <div className="ap-vf-bot">
                <div className="ap-vf-info">
                  <span className="ap-vf-expo">{EXPO[0]}</span>
                  <b className="ap-vf-t">{CASES[0].t}</b>
                  <span className="ap-vf-k">{CASES[0].kind} · {CASES[0].photos.length} photos</span>
                </div>
                <div className="ap-vf-strip">
                  {CASES.map((c, ci) => <button key={c.id} data-vf={ci} aria-label={c.t} className={ci === 0 ? 'on' : ''}><img src={src(c.photos[0], 480)} alt="" draggable="false" /></button>)}
                </div>
                <button className="ap-vf-shut" data-act="open" aria-label="Open this story"><i /><span>Open</span></button>
              </div>
            </div>
          </div>
        </section>

        <section className="ap-about" id="ap-about">
          <figure className="ap-rv"><img src={asset(SCENES.cam.src + '-1200.webp')} alt={AUTHOR.name} loading="lazy" draggable="false" style={{ aspectRatio: `${SCENES.cam.w} / ${SCENES.cam.h}` }} /></figure>
          <div className="ap-rv">
            <p className="ap-kick">About</p>
            <h2>Hi, I’m {AUTHOR.name}.</h2>
            <p>{AUTHOR.bio}</p>
            <p className="ap-mu">{AUTHOR.role} · {AUTHOR.city} · {AUTHOR.open}</p>
            <p className="ap-links"><a href={AUTHOR.instagram} target="_blank" rel="noopener"><span className="u">Instagram</span></a><a href={`mailto:${AUTHOR.email}`}><span className="u">{AUTHOR.email}</span></a></p>
          </div>
        </section>

        <footer className="ap-foot">
          <div className="ap-glow" aria-hidden="true" />
          <p className="ap-kick">Ready when you are</p>
          <button className="ap-enter big" data-act="enter"><span>Enter the studio</span><i>→</i></button>
          <div className="ap-huge" aria-hidden="true">{AUTHOR.name}</div>
          <div className="ap-fl"><span>© 2026 {AUTHOR.name} Photography</span><a href={AUTHOR.instagram} target="_blank" rel="noopener">Instagram</a><a href={`mailto:${AUTHOR.email}`}>Email</a></div>
        </footer>
      </div>

      <header className="ap-top">
        <div className="ap-tl"><button className="ap-logo" aria-label={`${AUTHOR.name} — top`} data-act="top"><LogoIcon /></button><button className="ap-menu-b" data-act="menu" aria-expanded="false"><i /><span>Menu</span></button></div>
        <div className="ap-tr"><span className="ap-note"><i />Photography by {AUTHOR.name}</span><a className="ap-book" href={`mailto:${AUTHOR.email}?subject=${encodeURIComponent('Photo shoot')}`}>Book a shoot</a></div>
      </header>
      <nav className="ap-menu" aria-label="Menu">
        <button data-go="top">Home</button><button data-go="stories">Stories</button><button data-go="ap-about">About</button><button data-act="enter">The studio</button>
        <a href={AUTHOR.instagram} target="_blank" rel="noopener">Instagram</a>
      </nav>
    </div>
  );
}

// the camera's screen in 3D shows the first frame of the interface, so coming through it is seamless
const SCREEN = { w: 1536, h: 1024 };
function drawScreen(cv, im) {
  const g = cv.getContext('2d'), { w, h } = SCREEN;
  g.fillStyle = '#050505'; g.fillRect(0, 0, w, h);
  if (im && im.naturalWidth) { const s = Math.min(w / im.naturalWidth, h / im.naturalHeight), iw = im.naturalWidth * s, ih = im.naturalHeight * s; g.drawImage(im, (w - iw) / 2, (h - ih) / 2, iw, ih); }
  const u = w / 100;
  g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = u * 0.18;
  const bx = w / 2, by = h / 2, bw = u * 9, bh = u * 6, l = u * 1.6;
  for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { g.beginPath(); g.moveTo(bx + sx * bw, by + sy * (bh - l)); g.lineTo(bx + sx * bw, by + sy * bh); g.lineTo(bx + sx * (bw - l), by + sy * bh); g.stroke(); }
  g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(0, 0, w, u * 6); g.fillRect(0, h - u * 9, w, u * 9);
  g.fillStyle = '#fff'; g.font = `600 ${u * 1.5}px Inter, system-ui, sans-serif`; g.textBaseline = 'middle';
  g.fillText('P', u * 3, u * 3); g.fillStyle = '#e5483b'; g.beginPath(); g.arc(u * 6.2, u * 3, u * 0.55, 0, 7); g.fill();
  g.fillStyle = '#fff'; g.fillText('STORIES', u * 7.4, u * 3);
  g.textAlign = 'right'; g.fillText('RAW    01 / ' + pad2(CASES.length), w - u * 6.5, u * 3);
  g.textAlign = 'left'; g.fillStyle = 'rgba(255,255,255,.7)'; g.fillText(EXPO[0], u * 3, h - u * 6);
  g.fillStyle = '#fff'; g.font = `500 ${u * 2.4}px Inter, system-ui, sans-serif`; g.fillText(CASES[0].t, u * 3, h - u * 3.2);
}

export function create(T, ctx) {
  const { RMm, openBox } = ctx;
  const mob = innerWidth < 760;
  const cv = T.querySelector('.ap-gl'), sc = T.querySelector('.ap-scroll'), pin = T.querySelector('.ap-pin');
  const hero = T.querySelector('.ap-hero'), word = T.querySelector('.ap-word'), cue = T.querySelector('.ap-cue');
  const vf = T.querySelector('.ap-vf'), vims = [...T.querySelectorAll('.ap-vf-ims img')], thumbs = [...T.querySelectorAll('.ap-vf-strip button')];
  const vN = T.querySelector('.ap-vf-n'), vT = T.querySelector('.ap-vf-t'), vK = T.querySelector('.ap-vf-k'), vE = T.querySelector('.ap-vf-expo'), af = T.querySelector('.ap-vf-af');
  const menu = T.querySelector('.ap-menu'), menuB = T.querySelector('.ap-menu-b');

  const screenCv = document.createElement('canvas'); screenCv.width = SCREEN.w; screenCv.height = SCREEN.h; drawScreen(screenCv, null);
  const stage = createStage(cv, { portrait: SCENES.hero, ring: ORBIT.map(([ci, i]) => CASES[ci].photos[i]), sheetCanvas: screenCv, mob });
  const S = { on: false, mx: 0, my: 0, tmx: 0, tmy: 0, intro: 0, menu: false, cur: -1 };
  const tl = new THREE.TextureLoader();
  const loadTex = (u, lin) => new Promise(res => tl.load(u, t => { if (!lin) t.colorSpace = THREE.SRGBColorSpace; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; res(t); }, undefined, () => res(null)));
  const loadImg = u => new Promise(res => { const im = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => res(im); im.onerror = () => res(null); im.src = u; });
  const move = e => { S.tmx = e.clientX / innerWidth * 2 - 1; S.tmy = e.clientY / innerHeight * 2 - 1; };
  addEventListener('pointermove', move);

  const ease = x => x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x);
  const seg = (p, a, b) => ease((p - a) / (b - a));
  const lin = (p, a, b) => Math.min(1, Math.max(0, (p - a) / (b - a)));
  /* scroll map over the pinned part:
     .01–.06 the copy leaves · .03–.36 we orbit round behind her · .36–.5 push into the camera's screen
     .48–.51 the real interface takes over from the 3D screen · .51–.58 it opens out to the whole window
     .58–.99 the stories, one after another, in the viewfinder */
  const P = { orbit: [0.03, 0.36], push: [0.36, 0.5], hand: [0.485, 0.505], open: [0.505, 0.58], cases: [0.58, 0.99] };
  const setCase = k => {
    if (k === S.cur) return; S.cur = k; const c = CASES[k];
    vims.forEach((e, j) => e.classList.toggle('on', j === k)); thumbs.forEach((e, j) => e.classList.toggle('on', j === k));
    vN.textContent = `${pad2(k + 1)} / ${pad2(CASES.length)}`; vT.textContent = c.t; vK.textContent = `${c.kind} · ${c.photos.length} photos`; vE.textContent = EXPO[k % EXPO.length];
    af.classList.remove('lock'); void af.offsetWidth; af.classList.add('lock');
    const t = thumbs[k]; t.parentNode.scrollTo && t.parentNode.scrollTo({ left: t.offsetLeft - t.parentNode.clientWidth / 2 + t.offsetWidth / 2, behavior: 'smooth' });
  };
  let last = performance.now();
  const tick = () => {
    const now = performance.now(), dt = Math.min(3, (now - last) / 16.67), t = now / 1000; last = now;
    S.mx += (S.tmx - S.mx) * 0.05 * dt; S.my += (S.tmy - S.my) * 0.05 * dt;
    const max = Math.max(1, pin.offsetHeight - innerHeight), p = Math.min(1, Math.max(0, sc.scrollTop / max));
    const W = innerWidth, H = innerHeight;
    const out = seg(p, 0.01, 0.06);
    hero.style.opacity = 1 - out; hero.style.transform = `translate3d(0, ${(-out * 40).toFixed(1)}px, 0)`;
    word.style.opacity = 1 - out; word.style.transform = `translate3d(0, ${(out * 60).toFixed(1)}px, 0)`;
    cue.style.opacity = (S.intro * (1 - seg(p, 0.005, 0.03))).toFixed(3);
    // the viewfinder: first exactly over the 3D screen (which fills the window, 3:2, centred), then opening to the whole window
    const hand = seg(p, ...P.hand), open = seg(p, ...P.open);
    const sw = Math.min(W, H * 1.5), sh = sw / 1.5;
    const x = (W - sw) / 2 * (1 - open), y = (H - sh) / 2 * (1 - open), w = sw + (W - sw) * open, h = sh + (H - sh) * open;
    Object.assign(vf.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px', opacity: hand.toFixed(3), visibility: hand > 0 ? 'visible' : 'hidden' });
    vf.style.fontSize = Math.max(mob ? 7.5 : 0, Math.min(14, w / 100)).toFixed(2) + 'px';
    vf.classList.toggle('full', open > 0.98); vf.style.pointerEvents = open > 0.98 ? 'auto' : 'none';
    setCase(Math.min(CASES.length - 1, Math.floor(lin(p, ...P.cases) * CASES.length)));
    // the 3D stage, until the interface covers it
    if (hand < 1) {
      Object.assign(stage.state, { orbit: lin(p, ...P.orbit), push: lin(p, ...P.push), intro: S.intro, mx: S.mx, my: S.my });
      stage.frame(t); cv.style.visibility = 'visible';
    } else cv.style.visibility = 'hidden';
  };

  const scrollP = f => { const max = pin.offsetHeight - innerHeight; sc.scrollTo({ top: max * f, behavior: RMm ? 'auto' : 'smooth' }); };
  const caseP = k => P.cases[0] + (k + 0.5) / CASES.length * (P.cases[1] - P.cases[0]);
  const go = id => { if (id === 'stories') return scrollP(caseP(0)); const el = id === 'top' ? null : T.querySelector('#' + id); sc.scrollTo({ top: el ? el.offsetTop : 0, behavior: RMm ? 'auto' : 'smooth' }); };
  const toggleMenu = v => { S.menu = v ?? !S.menu; menu.classList.toggle('on', S.menu); menuB.setAttribute('aria-expanded', S.menu ? 'true' : 'false'); };
  const click = e => {
    if (!S.on) return;
    const a = e.target.closest('[data-act]'), g = e.target.closest('[data-go]'), th = e.target.closest('[data-vf]'), im = e.target.closest('.ap-vf-ims img');
    if (g) { toggleMenu(false); go(g.dataset.go); return; }
    if (a) { const act = a.dataset.act; if (act === 'menu') toggleMenu(); else if (act === 'top') go('top'); else if (act === 'open') openBox(Math.max(0, S.cur), 0); else if (act === 'enter') { toggleMenu(false); ctx.enter(); } return; }
    if (th) { scrollP(caseP(+th.dataset.vf)); return; }
    if (im) openBox(+im.dataset.ci, 0);
  };
  T.addEventListener('click', click);
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { root: sc, threshold: 0.1 });
  T.querySelectorAll('.ap-rv').forEach(el => io.observe(el));
  const imgOf = (ci, i) => i === 0 && ci === S.cur && vf.classList.contains('full') ? vims[ci] : null;

  return {
    async load(onP) {
      let n = 0; const total = 4, step = () => onP(++n / total);
      const big = mob ? 1200 : 2400;
      const [map, depth, ringMaps] = await Promise.all([
        loadTex(asset(`photos/nastya/cut-${big}.webp`)).then(t => { step(); return t; }),
        loadTex(asset('photos/nastya/cut-depth.png'), true).then(t => { step(); return t; }),
        Promise.all(ORBIT.map(([ci, i]) => loadTex(src(CASES[ci].photos[i], 480)))).then(ts => { step(); return ts; }),
        loadImg(src(CASES[0].photos[0], 1600)).then(im => { drawScreen(screenCv, im); stage.sheetTex.needsUpdate = true; step(); })
      ]);
      stage.setTextures({ map, depth, ringMaps });
      setCase(0);
      gsap.ticker.add(tick);
    },
    reveal(tl2, t) {
      tl2.to(S, { intro: 1, duration: RMm ? 0.01 : 2.6, ease: 'power2.inOut' }, t)
        .fromTo(T.querySelectorAll('.ap-top > *'), { autoAlpha: 0, y: -10 }, { autoAlpha: 1, y: 0, duration: 0.8, stagger: 0.08, ease: 'aOut' }, t + 0.8)
        .fromTo(T.querySelectorAll('.ap-hero > *'), { autoAlpha: 0, y: 24, filter: 'blur(8px)' }, { autoAlpha: 1, y: 0, filter: 'blur(0px)', duration: 1.2, stagger: 0.1, ease: 'power3.out' }, t + 1)
        .fromTo(T.querySelector('.ap-big'), { yPercent: 40, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 1.4, ease: 'power3.out' }, t + 1.2)
        .fromTo(T.querySelector('.ap-word .ap-enter'), { scale: 0.8, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.9, ease: 'back.out(1.6)' }, t + 1.6);
    },
    setActive(v) { S.on = v; },
    rectOf(ci, i) { const im = imgOf(ci, i); return im ? im.getBoundingClientRect() : null; },
    hide(ci, i, h) { const im = imgOf(ci, i); if (im) im.style.visibility = h ? 'hidden' : ''; },
    key(e) {
      if (e.key === 'Escape' && S.menu) { toggleMenu(false); return true; }
      if (vf.classList.contains('full') && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { scrollP(caseP(Math.max(0, Math.min(CASES.length - 1, S.cur + (e.key === 'ArrowRight' ? 1 : -1))))); return true; }
    },
    destroy() { io.disconnect(); gsap.ticker.remove(tick); removeEventListener('pointermove', move); stage.destroy(); }
  };
}
