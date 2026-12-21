import * as THREE from 'three';
import { gsap } from '../../lib/gsap.js';
import { TOUCH, asset } from '../../lib/device.js';
import { CASES, src, srcSet } from '../../data/photos.js';
import { AUTHOR } from './common.js';
import { createCamera } from './camera3d.js';

/* A dark landing in the spirit of a product launch page.
   A portrait of Anastasia builds itself out of pixels, with her photographs circling her head like a ring.
   Scrolling, we move round behind her: the portrait breaks up into blocks and dots, a camera rises out of the dark,
   we orbit round to its back, and push into its screen, where the series wait as a contact sheet.
   That sheet becomes the stories grid, then a note about her and a big name in the footer. Every photo stays whole. */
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
const STEPS = [
  { t: 'Tell me your idea', d: 'We talk about the mood, the place and how you want to feel when you see the photographs.' },
  { t: 'The shoot', d: 'A calm, unhurried session — in the studio, at home or outdoors. I guide every pose, you just stay yourself.' },
  { t: 'Your photographs', d: 'Carefully edited and delivered to your private online gallery — yours to keep, print and share.' }
];

const VERT = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const FRAG = `
uniform sampler2D uA, uB; uniform vec4 uRA, uRB; uniform vec2 uRes; uniform float uP, uQ, uIn, uCell, uT;
varying vec2 vUv;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
vec3 samp(sampler2D t, vec4 r, vec2 px){
  vec2 uv = (px - r.xy) / r.zw;
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return vec3(0.0);
  return texture2D(t, vec2(uv.x, 1.0 - uv.y)).rgb;
}
// scene 0 = first portrait, 1 = second, 2 = black
vec3 scn(float i, vec2 px){ return i < 0.5 ? samp(uA, uRA, px) : i < 1.5 ? samp(uB, uRB, px) : vec3(0.0); }
vec3 dotc(vec3 c, vec2 f, float rad){
  float l = dot(c, vec3(0.299, 0.587, 0.114));
  vec3 col = mix(c * 1.5, vec3(1.0, 0.64, 0.46) * (0.35 + l * 1.4), 0.4);
  float d = length(f);
  return col * vec3(step(d, rad + 0.08), step(d, rad), step(d, rad - 0.08));
}
// a multi-scale pixel dissolve from scene i to scene j at progress k (0…1) for this pixel's region:
// the picture breaks into coarse blocks, then finer blocks, then glowing dots, swaps, and comes back up the same way
vec3 trans(float i, float j, float k, vec2 px){
  float L = sin(k * 3.14159);                         // how broken up this region is
  float side = step(0.5, k);
  // rows slide sideways a little while broken (a soft glitch)
  float row = floor(px.y / (uCell * 2.0));
  px.x += (h(vec2(row, floor(uT * 12.0))) - 0.5) * 46.0 * L * L * step(0.55, h(vec2(row, 7.0)));
  float lvl = L < 0.18 ? 0.0 : L < 0.42 ? 1.0 : L < 0.7 ? 2.0 : 3.0;
  if (lvl < 0.5) return scn(mix(i, j, side), px);
  float sz = lvl < 1.5 ? uCell : lvl < 2.5 ? uCell * 2.5 : uCell;
  vec2 cell = floor(px / sz), cc = (cell + 0.5) * sz, f = (px - cc) / sz;
  vec3 c = scn(mix(i, j, side), cc);
  if (lvl > 2.5) {                                    // the dots
    vec3 o = dotc(c, f, 0.14 + 0.32 * (L - 0.7) / 0.3);
    return o + vec3(0.04, 0.03, 0.025) * step(length(f), 0.06);
  }
  float g = step(abs(f.x), 0.44) * step(abs(f.y), 0.44);  // blocks with a hairline gap
  float fl = 0.85 + 0.3 * h(cell + floor(uT * 9.0));
  // a touch of colour split on the blocks
  vec3 cr = vec3(scn(mix(i, j, side), cc + vec2(sz * 0.18 * L, 0.0)).r, c.g, scn(mix(i, j, side), cc - vec2(sz * 0.18 * L, 0.0)).b);
  return cr * g * fl;
}
void main(){
  vec2 px = vec2(vUv.x, 1.0 - vUv.y) * uRes;
  // regions of 5×5 cells switch at their own moment, so the change ripples across the picture in chunks
  vec2 big = floor(px / (uCell * 5.0)), cu = (big + 0.5) * uCell * 5.0 / uRes;
  float n = h(big) * 0.45 + h(floor(px / uCell)) * 0.12;
  float sI = n + length((cu - vec2(0.58, 0.34)) * vec2(1.0, 0.8)) * 0.55;   // appears from her face outwards
  float sQ = n + (1.0 - abs(cu.x - 0.5) * 2.0) * 0.15 + cu.y * 0.3;         // leaves from the top and the sides
  float kI = clamp((uIn * 1.6 - sI) / 0.4, 0.0, 1.0);
  float kQ = clamp((uQ * 1.6 - sQ) / 0.4, 0.0, 1.0);
  vec3 col;
  if (kQ >= 1.0) col = vec3(0.0);
  else if (kQ > 0.0) col = trans(0.0, 2.0, kQ, px);
  else if (kI <= 0.0) col = vec3(0.0);
  else if (kI < 1.0) col = trans(2.0, 0.0, kI, px);
  else col = samp(uA, uRA, px);
  // a faint dot grid in the shadows, like a screen
  vec2 f = (px - (floor(px / uCell) + 0.5) * uCell) / uCell;
  float lum = dot(col, vec3(0.299, 0.587, 0.114));
  col += vec3(0.05, 0.045, 0.04) * step(length(f), 0.09) * (1.0 - smoothstep(0.02, 0.12, lum)) * min(1.0, uIn * 2.0) * (1.0 - uQ);
  col += (h(px + uT) - 0.5) * 0.035;
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}`;

const LogoIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8.5A2.5 2.5 0 0 1 6.5 6h1.6l1.2-1.8h5.4L15.9 6h1.6A2.5 2.5 0 0 1 20 8.5v8A2.5 2.5 0 0 1 17.5 19h-11A2.5 2.5 0 0 1 4 16.5z" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" /><circle cx="12" cy="12.6" r="3.4" fill="none" stroke="currentColor" strokeWidth="1.7" /></svg>
);

const ON_SHEET = CASES.map((c, ci) => ci).slice(0, 12);

export function Markup() {
  return (
    <div className="ap">
      <canvas className="ap-gl" aria-hidden="true" />
      <canvas className="ap-cam" aria-hidden="true" />
      <div className="ap-orbit" aria-hidden="true">
        {ORBIT.map(([ci, i], k) => { const ph = CASES[ci].photos[i]; return <img key={k} className="ap-ph" src={src(ph, 480)} alt="" draggable="false" style={{ aspectRatio: `${ph.w} / ${ph.h}` }} />; })}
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
            <div className="ap-steps">
              <div className="ap-pills">{STEPS.map((s, k) => <button key={k} data-step={k}><span className="n">{String(k + 1).padStart(2, '0')}</span><span className="s">Step {String(k + 1).padStart(2, '0')}</span></button>)}</div>
              <div className="ap-stext">{STEPS.map((s, k) => <div key={k} className="ap-st" data-k={k}><b>{s.t}</b><p>{s.d}</p></div>)}</div>
            </div>
            <div className="ap-sheet" aria-label="Stories">
              <div className="ap-sheet-in">
                {ON_SHEET.map(ci => { const ph = CASES[ci].photos[0]; return (
                  <button key={ci} className="ap-cell" data-sheet={ci} aria-label={CASES[ci].t}>
                    <img src={src(ph, 480)} alt="" draggable="false" />
                  </button>
                ); })}
              </div>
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

// the camera's back screen: the series as a contact sheet with a bit of camera read-out around it.
// The grid geometry is shared with the DOM sheet (.ap-sheet) so the hand-over at the end is seamless.
const SHEET = { w: 1536, h: 1024, cols: 4, rows: 3, padX: 0.06, padTop: 0.1, padBot: 0.1, gap: 0.018 };
function drawSheet(cv, imgs) {
  const g = cv.getContext('2d'), { w, h, cols, rows, padX, padTop, padBot, gap } = SHEET;
  g.fillStyle = '#060606'; g.fillRect(0, 0, w, h);
  const gx = w * padX, gy = h * padTop, gw = w - gx * 2, gh = h - gy - h * padBot, gp = w * gap;
  const cw = (gw - gp * (cols - 1)) / cols, ch = (gh - gp * (rows - 1)) / rows;
  imgs.forEach((im, k) => {
    const x = gx + (k % cols) * (cw + gp), y = gy + Math.floor(k / cols) * (ch + gp);
    g.fillStyle = '#141414'; g.fillRect(x, y, cw, ch);
    if (im && im.naturalWidth) { const s = Math.max(cw / im.naturalWidth, ch / im.naturalHeight), iw = im.naturalWidth * s, ih = im.naturalHeight * s;
      g.save(); g.beginPath(); g.rect(x, y, cw, ch); g.clip(); g.drawImage(im, x + (cw - iw) / 2, y + (ch - ih) / 2, iw, ih); g.restore(); }
  });
  g.font = '500 30px "Inter", system-ui, sans-serif'; g.fillStyle = 'rgba(255,255,255,.82)'; g.textBaseline = 'middle';
  const ty = h * padTop / 2, by = h - h * padBot / 2;
  g.fillText('PLAY  ▸  ALL STORIES', gx, ty);
  g.textAlign = 'right'; g.fillText('12 / 12', w - gx, ty);
  g.fillStyle = '#e5483b'; g.beginPath(); g.arc(w - gx - 150, ty, 9, 0, Math.PI * 2); g.fill();
  g.fillStyle = 'rgba(255,255,255,.6)'; g.textAlign = 'left'; g.fillText('1/250    f/2.0    ISO 200', gx, by);
  g.textAlign = 'right'; g.fillText('ANASTASIA · WARSAW', w - gx, by);
}

export function create(T, ctx) {
  const { RMm, openBox } = ctx;
  const mob = innerWidth < 760;
  const cv = T.querySelector('.ap-gl'), camCv = T.querySelector('.ap-cam'), sc = T.querySelector('.ap-scroll'), pin = T.querySelector('.ap-pin');
  const phs = [...T.querySelectorAll('.ap-ph')];
  const hero = T.querySelector('.ap-hero'), word = T.querySelector('.ap-word'), steps = T.querySelector('.ap-steps');
  const sts = [...T.querySelectorAll('.ap-st')], pills = [...T.querySelectorAll('.ap-pills button')], side = [...T.querySelectorAll('.ap-side i')];
  const sheet = T.querySelector('.ap-sheet'), sheetIn = T.querySelector('.ap-sheet-in'), cells = [...T.querySelectorAll('.ap-cell')];
  const menu = T.querySelector('.ap-menu'), menuB = T.querySelector('.ap-menu-b');

  const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: false, alpha: false });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), scene = new THREE.Scene();
  const blank = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); blank.needsUpdate = true;
  const U = { uA: { value: blank }, uB: { value: blank }, uRA: { value: new THREE.Vector4() }, uRB: { value: new THREE.Vector4(0, 0, 1, 1) }, uRes: { value: new THREE.Vector2() },
    uP: { value: 0 }, uQ: { value: 0 }, uIn: { value: 0 }, uCell: { value: mob ? 8 : 11 }, uT: { value: 0 } };
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: U })));

  // the camera's screen
  const sheetCv = document.createElement('canvas'); sheetCv.width = SHEET.w; sheetCv.height = SHEET.h; drawSheet(sheetCv, []);
  const C3 = createCamera(camCv, sheetCv);
  // the DOM sheet shares the canvas's grid
  {
    const { cols, rows, padX, padTop, padBot, gap, w, h } = SHEET, gx = padX, gy = padTop, gw = 1 - padX * 2, gh = 1 - padTop - padBot, gpx = gap, gpy = gap * w / h;
    const cw = (gw - gpx * (cols - 1)) / cols, ch = (gh - gpy * (rows - 1)) / rows;
    cells.forEach((c, k) => Object.assign(c.style, { left: (gx + (k % cols) * (cw + gpx)) * 100 + '%', top: (gy + Math.floor(k / cols) * (ch + gpy)) * 100 + '%', width: cw * 100 + '%', height: ch * 100 + '%' }));
  }

  // where the portrait sits: covers the screen and keeps her face in view; `z` zooms in toward her head as we move round her
  const rectFor = (s, mx = 0, my = 0, z = 1.04, dx = 0) => {
    const W = innerWidth, H = innerHeight, sc2 = Math.max(W / s.w, H / s.h) * z, w = s.w * sc2, h = s.h * sc2;
    let x = W * (mob ? 0.5 : 0.6) - s.focus[0] * w + dx, y = H * (mob ? 0.36 : 0.4) - s.focus[1] * h;
    x = Math.min(0, Math.max(W - w, x)); y = Math.min(0, Math.max(H - h, y));
    return { x: x + mx, y: y + my, w, h, fx: x + mx + s.focus[0] * w, fy: y + my + s.focus[1] * h };
  };
  const S = { on: false, p: 0, mx: 0, my: 0, tmx: 0, tmy: 0, intro: 0, menu: false };
  const resize = () => { renderer.setSize(innerWidth, innerHeight, false); U.uRes.value.set(innerWidth, innerHeight); };
  resize(); addEventListener('resize', resize);
  const loadTex = s => new Promise(res => { new THREE.TextureLoader().load(asset(`${s.src}-${mob ? 1200 : 2400}.webp`), t => { t.colorSpace = THREE.SRGBColorSpace; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; res(t); }, undefined, () => res(blank)); });
  const loadImg = u => new Promise(res => { const im = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => res(im); im.onerror = () => res(null); im.src = u; });

  const move = e => { S.tmx = e.clientX / innerWidth * 2 - 1; S.tmy = e.clientY / innerHeight * 2 - 1; };
  addEventListener('pointermove', move);

  const ease = x => x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x);
  const seg = (p, a, b) => ease((p - a) / (b - a));
  const N = phs.length;
  let last = performance.now(), stepNow = -1, sheetOn = false;
  /* scroll map (p over the pinned part):
     0–.14  the copy leaves, the ring spins up, we drift in toward her head
     .1–.3  the portrait breaks into blocks and dots and goes dark
     .2–1   the camera: rises (.2–.36), we go round behind it (.36–.7), push into its screen (.7–.92)
     .4–.86 the three steps run alongside
     .9–1   the screen is handed over to the real sheet of photographs, which then scrolls on into the stories */
  const tick = () => {
    const now = performance.now(), dt = Math.min(3, (now - last) / 16.67), t = now / 1000; last = now;
    S.mx += (S.tmx - S.mx) * 0.05 * dt; S.my += (S.tmy - S.my) * 0.05 * dt;
    const max = Math.max(1, pin.offsetHeight - innerHeight), p = Math.min(1, Math.max(0, sc.scrollTop / max)); S.p = p;
    const W = innerWidth, H = innerHeight;
    const dive = seg(p, 0, 0.26);
    const rA = rectFor(SCENES.hero, -S.mx * 10, -S.my * 6, 1.04 + dive * 0.5, -dive * W * 0.12);
    U.uRA.value.set(rA.x, rA.y, rA.w, rA.h);
    U.uQ.value = seg(p, 0.1, 0.3); U.uIn.value = S.intro; U.uT.value = (t % 10);
    // copy
    const out = seg(p, 0.03, 0.14);
    hero.style.opacity = 1 - out; hero.style.transform = `translate3d(0, ${(-out * 40).toFixed(1)}px, 0)`;
    word.style.opacity = 1 - out; word.style.transform = `translate3d(0, ${(out * 60).toFixed(1)}px, 0)`;
    const sIn = seg(p, 0.38, 0.44) * (1 - seg(p, 0.84, 0.9));
    steps.style.opacity = sIn; steps.style.pointerEvents = sIn > 0.5 ? 'auto' : 'none';
    const st = p < 0.56 ? 0 : p < 0.72 ? 1 : 2;
    if (st !== stepNow) { stepNow = st; sts.forEach((e, k) => e.classList.toggle('on', k === st)); pills.forEach((e, k) => e.classList.toggle('on', k === st)); }
    side.forEach((e, k) => e.classList.toggle('on', Math.min(4, Math.floor(p * 4.999)) === k));

    // the ring of photographs round her head: a tilted circle, the front passing under her chin, the back hidden behind her head
    const gone = seg(p, 0.08, 0.24), zoom = 1 + dive * 0.5;
    const R = (mob ? W * 0.42 : Math.min(W * 0.25, H * 0.42, 400)) * zoom * (1 + gone * 1.2);
    const tilt = mob ? 0.5 : 0.42, cx = rA.fx, cy = rA.fy - (mob ? 40 : 70) * zoom, head = (mob ? 80 : 150) * zoom;
    const spin = t * 0.16 + p * 7;
    phs.forEach((el, k) => {
      const a0 = spin + k / N * Math.PI * 2, a = a0 + 0.35 * Math.sin(a0), sx = Math.sin(a), cz = Math.cos(a);
      const x = sx * R, z = cz * R, y = cz * R * tilt;
      // behind her: fade out where the head would be in the way
      const behind = cz < 0 ? 1 - Math.min(1, Math.max(0, (Math.abs(x) - head * 0.6) / (head * 0.8))) : 0;
      const depth = 0.72 + 0.28 * (cz + 1) / 2;
      const vis = S.intro * (1 - gone) * (1 - behind) * (0.45 + 0.55 * (cz + 1) / 2);
      el.style.opacity = vis.toFixed(3);
      el.style.zIndex = cz < 0 ? 1 : 3;
      el.style.transform = `translate3d(${(cx + x).toFixed(1)}px, ${(cy + y + Math.sin(t * 0.8 + k) * 4).toFixed(1)}px, 0) translate(-50%, -50%) rotateY(${(sx * -38).toFixed(1)}deg) scale(${(depth * zoom ** 0.5).toFixed(3)})`;
    });
    renderer.render(scene, cam);

    // the camera
    const k3 = seg(p, 0.18, 0.95) ** 1;
    const camVis = seg(p, 0.18, 0.26) * (sheetOn ? 0 : 1);
    camCv.style.opacity = camVis.toFixed(3);
    if (camVis > 0.001) { C3.pointer(S.mx, S.my); C3.drive(k3, t); }
    // hand-over to the DOM sheet once the screen fills the view
    const hand = seg(p, 0.93, 0.97);
    sheet.style.opacity = hand.toFixed(3); sheet.style.pointerEvents = hand > 0.9 ? 'auto' : 'none';
    sheetOn = hand >= 1;
  };

  const go = id => { const el = id === 'top' ? null : T.querySelector('#' + id); sc.scrollTo({ top: el ? el.offsetTop : 0, behavior: RMm ? 'auto' : 'smooth' }); };
  const toggleMenu = v => { S.menu = v ?? !S.menu; menu.classList.toggle('on', S.menu); menuB.setAttribute('aria-expanded', S.menu ? 'true' : 'false'); };
  const click = e => {
    if (!S.on) return;
    const a = e.target.closest('[data-act]'), g = e.target.closest('[data-go]'), sp = e.target.closest('[data-step]'), im = e.target.closest('img[data-ci]'), sh = e.target.closest('[data-sheet]');
    if (g) { toggleMenu(false); go(g.dataset.go); return; }
    if (a) { const act = a.dataset.act; if (act === 'menu') toggleMenu(); else if (act === 'top') go('top'); else if (act === 'enter') { toggleMenu(false); ctx.enter(); } return; }
    if (sp) { const max = pin.offsetHeight - innerHeight; sc.scrollTo({ top: max * [0.5, 0.66, 0.8][+sp.dataset.step], behavior: 'smooth' }); return; }
    if (sh) { openBox(+sh.dataset.sheet, 0); return; }
    if (im) openBox(+im.dataset.ci, +im.dataset.i);
  };
  T.addEventListener('click', click);
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { root: sc, threshold: 0.1 });
  T.querySelectorAll('.ap-rv').forEach(el => io.observe(el));
  const imgOf = (ci, i) => T.querySelector(`.ap-story img[data-ci="${ci}"][data-i="${i}"]`);

  return {
    async load(onP) {
      let n = 0; const total = 2;
      const step = () => onP(++n / total);
      const [a] = await Promise.all([
        loadTex(SCENES.hero).then(t => { step(); return t; }),
        Promise.all(ON_SHEET.map(ci => loadImg(src(CASES[ci].photos[0], 480)))).then(ims => { drawSheet(sheetCv, ims); C3.screen.material.map.needsUpdate = true; step(); })
      ]);
      U.uA.value = a;
      gsap.ticker.add(tick);
    },
    reveal(tl, t) {
      tl.to(S, { intro: 1, duration: RMm ? 0.01 : 2.6, ease: 'power2.inOut' }, t)
        .fromTo(T.querySelectorAll('.ap-top > *'), { autoAlpha: 0, y: -10 }, { autoAlpha: 1, y: 0, duration: 0.8, stagger: 0.08, ease: 'aOut' }, t + 0.8)
        .fromTo(T.querySelectorAll('.ap-hero > *'), { autoAlpha: 0, y: 24, filter: 'blur(8px)' }, { autoAlpha: 1, y: 0, filter: 'blur(0px)', duration: 1.2, stagger: 0.1, ease: 'power3.out' }, t + 1)
        .fromTo(T.querySelector('.ap-big'), { yPercent: 40, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 1.4, ease: 'power3.out' }, t + 1.2)
        .fromTo(T.querySelector('.ap-word .ap-enter'), { scale: 0.8, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.9, ease: 'back.out(1.6)' }, t + 1.6);
    },
    setActive(v) { S.on = v; },
    rectOf(ci, i) { const im = imgOf(ci, i); if (!im) return null; const r = im.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight ? r : null; },
    hide(ci, i, h) { const im = imgOf(ci, i); if (im) im.style.visibility = h ? 'hidden' : ''; },
    key(e) { if (e.key === 'Escape' && S.menu) { toggleMenu(false); return true; } },
    destroy() { io.disconnect(); gsap.ticker.remove(tick); removeEventListener('resize', resize); removeEventListener('pointermove', move); renderer.dispose(); renderer.forceContextLoss && renderer.forceContextLoss(); C3.destroy(); }
  };
}
