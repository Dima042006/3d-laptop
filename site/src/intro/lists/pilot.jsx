import * as THREE from 'three';
import { gsap } from '../../lib/gsap.js';
import { TOUCH, asset } from '../../lib/device.js';
import { CASES, src, srcSet } from '../../data/photos.js';
import { AUTHOR } from './common.js';

/* A dark landing in the spirit of a product launch page.
   A portrait of Anastasia dissolves in out of coloured pixels; glass cards with her series float around her in 3D.
   Scrolling dissolves into the next scene and walks through three steps (idea → shoot → photographs),
   then the stories, a note about her and a big name in the footer. Every series photo stays whole. */
export const theme = 'pilot';
export const hint = '';

// the two portraits of Anastasia; `focus` is where her face is (0…1 of the image), kept on screen at any aspect
const SCENES = {
  hero: { src: 'photos/nastya/dark', w: 2576, h: 1697, focus: [0.52, 0.25] },
  // the "camera" scene: replace with a photo of her holding a camera when it arrives
  cam: { src: 'photos/nastya/angel', w: 1717, h: 2576, focus: [0.46, 0.47] }
};
const ORBIT = [0, 2, 9, 4, 6, 10, 1, 7]; // series shown on the cards around her
const STEPS = [
  { t: 'Tell me your idea', d: 'We talk about the mood, the place and how you want to feel when you see the photographs.' },
  { t: 'The shoot', d: 'A calm, unhurried session — in the studio, at home or outdoors. I guide every pose, you just stay yourself.' },
  { t: 'Your photographs', d: 'Carefully edited and delivered to your private online gallery — yours to keep, print and share.' }
];
const CAM_CARDS = [[2, 0], [9, 1], [4, 2]];

const VERT = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const FRAG = `
uniform sampler2D uA, uB; uniform vec4 uRA, uRB; uniform vec2 uRes; uniform float uP, uIn, uCell, uT;
varying vec2 vUv;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
vec3 samp(sampler2D t, vec4 r, vec2 px){
  vec2 uv = (px - r.xy) / r.zw;
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return vec3(0.0);
  return texture2D(t, vec2(uv.x, 1.0 - uv.y)).rgb;
}
vec3 dotc(vec3 c, vec2 f, float rad){
  float l = dot(c, vec3(0.299, 0.587, 0.114));
  vec3 col = mix(c * 1.5, vec3(1.0, 0.64, 0.46) * (0.35 + l * 1.4), 0.4);
  float d = length(f);
  // a little chromatic fringe: red reaches a touch further than blue
  return col * vec3(step(d, rad + 0.07), step(d, rad), step(d, rad - 0.07));
}
void main(){
  vec2 px = vec2(vUv.x, 1.0 - vUv.y) * uRes;
  vec2 cell = floor(px / uCell), cc = (cell + 0.5) * uCell, f = (px - cc) / uCell, cu = cc / uRes;
  float n = h(cell);
  float sI = n * 0.55 + length((cu - vec2(0.5, 0.35)) * vec2(1.0, 0.8)) * 0.6;
  float sB = n * 0.5 + (1.0 - cu.y) * 0.3 + cu.x * 0.2;
  float kI = clamp((uIn * 1.4 - sI) / 0.28, 0.0, 1.0);
  float kB = clamp((uP * 1.4 - sB) / 0.28, 0.0, 1.0);
  vec3 col;
  if (kB <= 0.0) col = samp(uA, uRA, px);
  else if (kB >= 1.0) col = samp(uB, uRB, px);
  else col = dotc(mix(samp(uA, uRA, cc), samp(uB, uRB, cc), kB), f, 0.12 + 0.36 * sin(kB * 3.14159));
  if (kI < 1.0) col = kI <= 0.0 ? vec3(0.0) : dotc(samp(uA, uRA, cc), f, 0.1 + 0.38 * sin(kI * 3.14159));
  // a faint dot grid lives in the dark
  float lum = dot(col, vec3(0.299, 0.587, 0.114));
  col += vec3(0.05, 0.045, 0.04) * step(length(f), 0.09) * (1.0 - smoothstep(0.02, 0.12, lum)) * min(1.0, uIn * 2.0);
  col += (h(px + uT) - 0.5) * 0.035;
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}`;

const LogoIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8.5A2.5 2.5 0 0 1 6.5 6h1.6l1.2-1.8h5.4L15.9 6h1.6A2.5 2.5 0 0 1 20 8.5v8A2.5 2.5 0 0 1 17.5 19h-11A2.5 2.5 0 0 1 4 16.5z" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" /><circle cx="12" cy="12.6" r="3.4" fill="none" stroke="currentColor" strokeWidth="1.7" /></svg>
);

function Card({ ci, cls = '' }) {
  const c = CASES[ci];
  return (
    <div className={'ap-card ' + cls} data-ci={ci}>
      <div className="ap-card-top"><span className="ap-dot" /><span>N° {String(ci + 1).padStart(2, '0')}</span><span className="ap-card-y">{c.year}</span></div>
      <div className="ap-card-ph">{c.photos.slice(0, 3).map(p => <img key={p.id} src={src(p, 480)} alt="" draggable="false" style={{ aspectRatio: `${p.w} / ${p.h}` }} />)}</div>
      <b>{c.t}</b>
      <span className="ap-card-k">{c.kind} · {c.photos.length} photos</span>
    </div>
  );
}

export function Markup() {
  return (
    <div className="ap">
      <canvas className="ap-gl" aria-hidden="true" />
      <div className="ap-orbit" aria-hidden="true">
        {ORBIT.map(ci => <Card key={'o' + ci} ci={ci} cls="o" />)}
        {CAM_CARDS.map(([ci], k) => <Card key={'c' + k} ci={ci} cls="c" />)}
      </div>

      <div className="ap-scroll">
        <section className="ap-pin">
          <div className="ap-stick">
            <div className="ap-hero">
              <div className="ap-tick" aria-hidden="true"><div>{[...CASES, ...CASES].map((c, k) => <span key={k}>{c.t}</span>)}</div></div>
              <h1>Photographs<br />that feel like you.</h1>
              <p>Portraits, editorial and fashion photography in Warsaw — by {AUTHOR.name}.</p>
            </div>
            <div className="ap-word"><span className="ap-big">{AUTHOR.name}</span><button className="ap-enter" data-act="enter"><span>Studio</span><i>→</i></button></div>
            <div className="ap-shade" aria-hidden="true" />
            <div className="ap-steps">
              <div className="ap-pills">{STEPS.map((s, k) => <button key={k} data-step={k}><span className="n">{String(k + 1).padStart(2, '0')}</span><span className="s">Step {String(k + 1).padStart(2, '0')}</span></button>)}</div>
              <div className="ap-stext">{STEPS.map((s, k) => <div key={k} className="ap-st" data-k={k}><b>{s.t}</b><p>{s.d}</p></div>)}</div>
            </div>
            <div className="ap-side" aria-hidden="true">{Array.from({ length: 5 }, (_, k) => <i key={k} />)}</div>
          </div>
        </section>

        <section className="ap-stories" id="ap-stories">
          <header><p className="ap-kick">Stories</p><h2>Twelve stories,<br />each a small world.</h2></header>
          <div className="ap-grid">
            {CASES.map((c, ci) => (
              <article key={c.id} className="ap-story ap-rv" data-ci={ci}>
                <figure><img src={src(c.photos[0], 960)} srcSet={srcSet(c.photos[0])} sizes={TOUCH ? '90vw' : '30vw'} alt={`${c.t} — 1`} loading="lazy" draggable="false" data-ci={ci} data-i={0}
                  style={{ aspectRatio: `${c.photos[0].w} / ${c.photos[0].h}`, backgroundImage: c.photos[0].blur ? `url(${c.photos[0].blur})` : undefined }} /></figure>
                <div className="ap-story-t"><span>N° {String(ci + 1).padStart(2, '0')}</span><b>{c.t}</b><span>{c.kind} · {c.photos.length}</span></div>
              </article>
            ))}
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
        <button data-go="top">Home</button><button data-go="ap-stories">Stories</button><button data-go="ap-about">About</button><button data-act="enter">The studio</button>
        <a href={AUTHOR.instagram} target="_blank" rel="noopener">Instagram</a>
      </nav>
    </div>
  );
}

export function create(T, ctx) {
  const { RMm, openBox } = ctx;
  const mob = innerWidth < 760;
  const cv = T.querySelector('.ap-gl'), sc = T.querySelector('.ap-scroll'), pin = T.querySelector('.ap-pin');
  const oCards = [...T.querySelectorAll('.ap-card.o')], cCards = [...T.querySelectorAll('.ap-card.c')];
  const hero = T.querySelector('.ap-hero'), word = T.querySelector('.ap-word'), steps = T.querySelector('.ap-steps');
  const sts = [...T.querySelectorAll('.ap-st')], pills = [...T.querySelectorAll('.ap-pills button')], side = [...T.querySelectorAll('.ap-side i')];
  const shade = T.querySelector('.ap-shade'), menu = T.querySelector('.ap-menu'), menuB = T.querySelector('.ap-menu-b');

  const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: false, alpha: false });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), scene = new THREE.Scene();
  const blank = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); blank.needsUpdate = true;
  const U = { uA: { value: blank }, uB: { value: blank }, uRA: { value: new THREE.Vector4() }, uRB: { value: new THREE.Vector4() }, uRes: { value: new THREE.Vector2() },
    uP: { value: 0 }, uIn: { value: 0 }, uCell: { value: mob ? 9 : 13 }, uT: { value: 0 } };
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: U })));

  // where an image sits on screen: covers the screen, but keeps the face in view
  const rectFor = (s, mx = 0, my = 0) => {
    const W = innerWidth, H = innerHeight, z = 1.04, sc2 = Math.max(W / s.w, H / s.h) * z, w = s.w * sc2, h = s.h * sc2;
    let x = W * (mob ? 0.5 : 0.6) - s.focus[0] * w, y = H * (mob ? 0.34 : 0.38) - s.focus[1] * h;
    x = Math.min(0, Math.max(W - w, x)); y = Math.min(0, Math.max(H - h, y));
    return { x: x + mx, y: y + my, w, h, fx: x + mx + s.focus[0] * w, fy: y + my + s.focus[1] * h };
  };
  const S = { on: false, p: 0, mx: 0, my: 0, tmx: 0, tmy: 0, intro: 0, menu: false };
  const resize = () => { renderer.setSize(innerWidth, innerHeight, false); U.uRes.value.set(innerWidth, innerHeight); };
  resize(); addEventListener('resize', resize);
  const loadTex = s => new Promise(res => { new THREE.TextureLoader().load(asset(`${s.src}-${mob ? 1200 : 2400}.webp`), t => { t.colorSpace = THREE.SRGBColorSpace; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; res(t); }, undefined, () => res(blank)); });

  const move = e => { S.tmx = e.clientX / innerWidth * 2 - 1; S.tmy = e.clientY / innerHeight * 2 - 1; };
  addEventListener('pointermove', move);

  /* the orbit: glass cards around her head, on the sides so they never cover her face */
  const BASE = mob ? [-84, 86, -100, 98, -90, 90, -150, 150] : [-62, 58, -104, 96, -140, 128, -84, 76];
  const YOFF = mob ? [-150, -60, 170, 250, -130, -110, 150, 120] : [-200, -150, 150, 40, -30, -250, 250, 200];
  const camPos = mob ? [[-120, -150, 40], [110, -40, 60], [-90, 120, 30]] : [[-330, -90, 60], [300, -180, 40], [280, 130, 80]];
  const ease = x => x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x);
  const seg = (p, a, b) => ease((p - a) / (b - a));
  let last = performance.now(), stepNow = -1;
  const tick = () => {
    const now = performance.now(), dt = Math.min(3, (now - last) / 16.67), t = now / 1000; last = now;
    S.mx += (S.tmx - S.mx) * 0.05 * dt; S.my += (S.tmy - S.my) * 0.05 * dt;
    const max = Math.max(1, pin.offsetHeight - innerHeight), p = Math.min(1, Math.max(0, sc.scrollTop / max)); S.p = p;
    const W = innerWidth, H = innerHeight;
    const rA = rectFor(SCENES.hero, -S.mx * 10, -S.my * 6), rB = rectFor(SCENES.cam, -S.mx * 10, -S.my * 6);
    U.uRA.value.set(rA.x, rA.y, rA.w, rA.h); U.uRB.value.set(rB.x, rB.y, rB.w, rB.h);
    const pB = seg(p, 0.2, 0.42); U.uP.value = pB; U.uIn.value = S.intro; U.uT.value = (t % 10);
    // hero copy out, steps in
    const out = seg(p, 0.12, 0.24);
    hero.style.opacity = 1 - out; hero.style.transform = `translate3d(0, ${(-out * 40).toFixed(1)}px, 0)`;
    word.style.opacity = 1 - seg(p, 0.08, 0.2); word.style.transform = `translate3d(0, ${(seg(p, 0.08, 0.2) * 60).toFixed(1)}px, 0)`;
    const sIn = seg(p, 0.4, 0.48); steps.style.opacity = sIn; shade.style.opacity = mob ? Math.max(sIn, 1 - out) : sIn; steps.style.pointerEvents = sIn > 0.5 ? 'auto' : 'none';
    const st = p < 0.6 ? 0 : p < 0.8 ? 1 : 2;
    if (st !== stepNow) { stepNow = st; sts.forEach((e, k) => e.classList.toggle('on', k === st)); pills.forEach((e, k) => e.classList.toggle('on', k === st)); }
    side.forEach((e, k) => e.classList.toggle('on', Math.min(4, Math.floor(p * 4.999)) === k));
    // the orbit around her head
    const spin = p * 70 + Math.sin(t * 0.25) * 5, gone = seg(p, 0.16, 0.3), Rx = mob ? W * 0.47 : Math.min(W * 0.25, 400), Rz = mob ? 160 : 280;
    oCards.forEach((c, k) => {
      const a = (BASE[k] + spin * (BASE[k] < 0 ? -0.3 : 0.3)) * Math.PI / 180;
      const x = Math.sin(a) * Rx * (1 + gone * 0.9), z = Math.cos(a) * Rz + gone * 200, y = YOFF[k] + Math.sin(t * 0.6 + k) * 8 - gone * 80 * Math.sign(YOFF[k] || 1);
      const vis = (mob && k > 3) ? 0 : S.intro * (1 - gone) * (z < 0 ? 0.55 : 1) * (mob ? 0.92 : 1);
      c.style.opacity = vis.toFixed(3);
      c.style.transform = `translate3d(${(rA.fx + x).toFixed(1)}px, ${(rA.fy + y).toFixed(1)}px, ${z.toFixed(1)}px) translate(-50%, -50%) rotateY(${(a * 180 / Math.PI * 0.55).toFixed(1)}deg) rotateX(${(-S.my * 6).toFixed(1)}deg)`;
    });
    // in the second scene a few cards come out of her hands (the camera, once that photo is in)
    const em = seg(p, 0.36, 0.5), fade = 1 - seg(p, 0.95, 1);
    cCards.forEach((c, k) => {
      const [x, y, z] = camPos[k], e = ease((em * 1.4 - k * 0.15)), sh = st === k ? 1.08 : 0.94;
      c.style.opacity = (e * fade).toFixed(3);
      c.style.transform = `translate3d(${(rB.fx + x * e).toFixed(1)}px, ${(rB.fy + 40 + y * e + Math.sin(t * 0.7 + k) * 6).toFixed(1)}px, ${(z * e).toFixed(1)}px) translate(-50%, -50%) rotateY(${(x > 0 ? -14 : 14) * e}deg) scale(${((0.4 + 0.6 * e) * sh).toFixed(3)})`;
    });
    renderer.render(scene, cam);
  };

  const go = id => { const el = id === 'top' ? null : T.querySelector('#' + id); sc.scrollTo({ top: el ? el.offsetTop : 0, behavior: RMm ? 'auto' : 'smooth' }); };
  const toggleMenu = v => { S.menu = v ?? !S.menu; menu.classList.toggle('on', S.menu); menuB.setAttribute('aria-expanded', S.menu ? 'true' : 'false'); };
  const click = e => {
    if (!S.on) return;
    const a = e.target.closest('[data-act]'), g = e.target.closest('[data-go]'), sp = e.target.closest('[data-step]'), im = e.target.closest('img[data-ci]');
    if (g) { toggleMenu(false); go(g.dataset.go); return; }
    if (a) { const act = a.dataset.act; if (act === 'menu') toggleMenu(); else if (act === 'top') go('top'); else if (act === 'enter') { toggleMenu(false); ctx.enter(); } return; }
    if (sp) { const max = pin.offsetHeight - innerHeight; sc.scrollTo({ top: max * [0.5, 0.7, 0.9][+sp.dataset.step], behavior: 'smooth' }); return; }
    if (im) openBox(+im.dataset.ci, +im.dataset.i);
  };
  T.addEventListener('click', click);
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { root: sc, threshold: 0.1 });
  T.querySelectorAll('.ap-rv').forEach(el => io.observe(el));
  // the wheel would otherwise be swallowed by the intro shell's statement handler only while it runs; keep native scrolling here
  const imgOf = (ci, i) => T.querySelector(`.ap-story img[data-ci="${ci}"][data-i="${i}"]`);

  return {
    async load(onP) {
      let n = 0; const total = 2;
      const [a, b] = await Promise.all([loadTex(SCENES.hero).then(t => { onP(++n / total); return t; }), loadTex(SCENES.cam).then(t => { onP(++n / total); return t; })]);
      U.uA.value = a; U.uB.value = b;
      gsap.ticker.add(tick);
    },
    reveal(tl, t) {
      tl.to(S, { intro: 1, duration: RMm ? 0.01 : 2.4, ease: 'power2.inOut' }, t)
        .fromTo(T.querySelectorAll('.ap-top > *'), { autoAlpha: 0, y: -10 }, { autoAlpha: 1, y: 0, duration: 0.8, stagger: 0.08, ease: 'aOut' }, t + 0.8)
        .fromTo(T.querySelectorAll('.ap-hero > *'), { autoAlpha: 0, y: 24, filter: 'blur(8px)' }, { autoAlpha: 1, y: 0, filter: 'blur(0px)', duration: 1.2, stagger: 0.1, ease: 'power3.out' }, t + 1)
        .fromTo(T.querySelector('.ap-big'), { yPercent: 40, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 1.4, ease: 'power3.out' }, t + 1.2)
        .fromTo(T.querySelector('.ap-word .ap-enter'), { scale: 0.8, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.9, ease: 'back.out(1.6)' }, t + 1.6);
    },
    setActive(v) { S.on = v; },
    rectOf(ci, i) { const im = imgOf(ci, i); if (!im) return null; const r = im.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight ? r : null; },
    hide(ci, i, h) { const im = imgOf(ci, i); if (im) im.style.visibility = h ? 'hidden' : ''; },
    key(e) { if (e.key === 'Escape' && S.menu) { toggleMenu(false); return true; } },
    destroy() { io.disconnect(); gsap.ticker.remove(tick); removeEventListener('resize', resize); removeEventListener('pointermove', move); renderer.dispose(); renderer.forceContextLoss && renderer.forceContextLoss(); }
  };
}
