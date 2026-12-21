import * as THREE from 'three';
import { gsap } from '../../lib/gsap.js';
import { TOUCH, asset } from '../../lib/device.js';
import { CASES, PHOTOS, src } from '../../data/photos.js';
import { AUTHOR } from './common.js';
import { createGrid } from './grid.js';

/* A dark landing in the spirit of a product launch page.
   A portrait of Anastasia builds itself out of pixels, with her photographs circling her head like a ring.
   Scrolling, the portrait breaks into blocks and dots and comes back together as the photo with the wings,
   and three steps run alongside. Then, by variant:
     ?v=pilot   — a wall of every photograph, Pinterest-like: drag it, or let it drift toward the cursor; then about and footer
     ?v=pilot3d — the photo breaks into pixels once more, into the dark, and we fall straight into the 3D studio */
const MODE = new URLSearchParams(location.search).get('v') === 'pilot3d' ? 'dive' : 'wall';
export const theme = 'pilot';
export const hint = '';

// the two portraits of Anastasia; `focus` is where her face is (0…1 of the image), kept on screen at any aspect
const SCENES = {
  hero: { src: 'photos/nastya/dark', w: 2576, h: 1697, focus: [0.52, 0.25] },
  cam: { src: 'photos/nastya/angel', w: 1717, h: 2576, focus: [0.46, 0.47] }
};
// photos (series, frame) that circle her head
const ORBIT = [[9, 0], [0, 0], [2, 0], [10, 0]];
// where each sits round her face, in units of R (x right, y down), and how big; never over the face itself
// scattered round her face, never over it: x, y in units of R (y down), size, tilt in degrees, depth for the parallax
const SPOTS = [[-1.1, -0.95, 1.0, -5, 1.2], [-1.25, 0.8, 1.12, 4, 0.8], [1.35, -0.75, 1.1, 5, 0.9], [1.55, 0.6, 0.92, -4, 1.4]];
const SPOTS_M = [[-0.8, -0.05, 1.0, -5, 1.2], [0.78, -0.55, 1.05, 5, 0.8], [0.82, 0.45, 0.9, -4, 1.4]];
// each step shows three stories (series index, frame)
const STEPS = [
  { n: 'The idea', t: 'Tell me your idea', d: 'It starts with a conversation. We talk about the mood, the place and the story — and how you want to feel when you first see the photographs.',
    l: ['Mood board together', 'Location & styling', 'Date that suits you'], cs: [[9, 0], [2, 1], [6, 0]] },
  { n: 'The shoot', t: 'A calm, unhurried shoot', d: 'In the studio, at home or outdoors. I guide every pose and every look, so you can simply stay yourself and enjoy it.',
    l: ['Gentle direction', 'Natural light or studio', '1–3 hours'], cs: [[0, 0], [4, 0], [10, 0]] },
  { n: 'The photographs', t: 'Your photographs', d: 'Carefully edited, one by one, and delivered to your private online gallery — yours to keep, print and share.',
    l: ['Hand-retouched', 'Private online gallery', 'Ready in 2 weeks'], cs: [[1, 0], [7, 0], [11, 0]] }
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
  float sB = n + (1.0 - cu.y) * 0.28 + cu.x * 0.18;                         // portrait → wings, from the top left
  float sQ = n + (1.0 - abs(cu.x - 0.5) * 2.0) * 0.15 + cu.y * 0.3;         // wings → dark
  float kI = clamp((uIn * 1.6 - sI) / 0.4, 0.0, 1.0);
  float kB = clamp((uP * 1.6 - sB) / 0.4, 0.0, 1.0);
  float kQ = clamp((uQ * 1.6 - sQ) / 0.4, 0.0, 1.0);
  vec3 col;
  if (kQ >= 1.0) col = vec3(0.0);
  else if (kQ > 0.0) col = trans(1.0, 2.0, kQ, px);
  else if (kI <= 0.0) col = vec3(0.0);
  else if (kI < 1.0) col = trans(2.0, 0.0, kI, px);
  else if (kB > 0.0 && kB < 1.0) col = trans(0.0, 1.0, kB, px);
  else col = kB >= 1.0 ? samp(uB, uRB, px) : samp(uA, uRA, px);
  // a faint dot grid in the shadows, like a screen
  vec2 f = (px - (floor(px / uCell) + 0.5) * uCell) / uCell;
  float lum = dot(col, vec3(0.299, 0.587, 0.114));
  col += vec3(0.05, 0.045, 0.04) * step(length(f), 0.09) * (1.0 - smoothstep(0.02, 0.12, lum)) * min(1.0, uIn * 2.0) * (1.0 - uQ);
  // where the wings have broken away the canvas turns see-through, and the wall of photographs behind shows
  float a = kQ >= 1.0 ? 0.0 : kQ > 0.0 ? clamp(max(col.r, max(col.g, col.b)) * 6.0, 0.0, 1.0) : 1.0;
  col += (h(px + uT) - 0.5) * 0.035;
  gl_FragColor = vec4(col * a, a);
  #include <colorspace_fragment>
}`;

const LogoIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8.5A2.5 2.5 0 0 1 6.5 6h1.6l1.2-1.8h5.4L15.9 6h1.6A2.5 2.5 0 0 1 20 8.5v8A2.5 2.5 0 0 1 17.5 19h-11A2.5 2.5 0 0 1 4 16.5z" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" /><circle cx="12" cy="12.6" r="3.4" fill="none" stroke="currentColor" strokeWidth="1.7" /></svg>
);

export function Markup() {
  return (
    <div className={'ap ap-' + MODE}>
      {MODE === 'wall' && <div className="ap-wallfix"><canvas className="ap-wall-c" aria-label={`A wall of ${PHOTOS.length} photographs — drag to explore, click one to see it whole`} /><div className="ap-wall-fade" aria-hidden="true" /></div>}
      <canvas className="ap-gl" aria-hidden="true" />
      <div className="ap-orbit" aria-hidden="true">
        {ORBIT.map(([ci, i], k) => { const ph = CASES[ci].photos[i]; return <img key={k} className="ap-ph" src={src(ph, 480)} alt="" draggable="false" style={{ aspectRatio: `${ph.w} / ${ph.h}` }} />; })}
      </div>

      <div className="ap-wall-tip" aria-hidden="true"><b /><i /></div>
      <div className="ap-scroll">
        <section className="ap-pin">
          <div className="ap-stick">
            <div className="ap-hero">
              <div className="ap-tick" aria-hidden="true"><div>{[...CASES, ...CASES].map((c, k) => <span key={k}>{c.t}</span>)}</div></div>
              <h1>Photographs<br />that feel like you.</h1>
              <p>Portraits, editorial and fashion photography in Warsaw — by {AUTHOR.name}.</p>
              <button className="ap-studio" data-act="enter" aria-label="Enter the 3D studio">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 6.5h14v9H5z" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" /><path d="M3 18h18" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
                <span>Enter the studio</span><i>→</i>
              </button>
            </div>
            <div className="ap-word"><span className="ap-big">{AUTHOR.name}</span></div>
            <div className="ap-shade" aria-hidden="true" />
            <div className="ap-steps">
              <div className="ap-pills">{STEPS.map((s, k) => <button key={k} data-step={k}><span className="n">{String(k + 1).padStart(2, '0')}</span><span className="s">Step {String(k + 1).padStart(2, '0')}</span></button>)}</div>
              <div className="ap-stext">{STEPS.map((s, k) => (
                <div key={k} className="ap-st" data-k={k}>
                  <span className="ap-st-n">{String(k + 1).padStart(2, '0')} — {s.n}</span>
                  <b>{s.t}</b>
                  <p>{s.d}</p>
                  <ul>{s.l.map(x => <li key={x}>{x}</li>)}</ul>
                </div>
              ))}</div>
            </div>
            <div className="ap-scases">
              {STEPS.map((s, k) => (
                <div key={k} className="ap-sc" data-k={k}>
                  {s.cs.map(([ci, i]) => { const ph = CASES[ci].photos[i]; return (
                    <figure key={ci}><img src={src(ph, 960)} alt={`${CASES[ci].t}`} draggable="false" data-ci={ci} data-i={i} /></figure>
                  ); })}
                </div>
              ))}
            </div>
            {MODE === 'wall' && <header className="ap-wall-h" id="ap-stories"><p className="ap-kick">Stories</p><h2>{PHOTOS.length} photographs.<br />Drag to wander.</h2><button className="ap-up" data-act="top">↑ Back to top</button></header>}
            {MODE === 'dive' && <p className="ap-dive-cue" aria-hidden="true">Keep scrolling — into the studio</p>}
            <div className="ap-side" aria-hidden="true">{Array.from({ length: 5 }, (_, k) => <i key={k} />)}</div>
          </div>
        </section>

      </div>

    </div>
  );
}

export function create(T, ctx) {
  const { RMm, openBox } = ctx;
  const mob = innerWidth < 760;
  const cv = T.querySelector('.ap-gl'), sc = T.querySelector('.ap-scroll'), pin = T.querySelector('.ap-pin');
  const phs = [...T.querySelectorAll('.ap-ph')];
  const hero = T.querySelector('.ap-hero'), word = T.querySelector('.ap-word'), steps = T.querySelector('.ap-steps'), shade = T.querySelector('.ap-shade');
  const sts = [...T.querySelectorAll('.ap-st')], pills = [...T.querySelectorAll('.ap-pills button')], side = [...T.querySelectorAll('.ap-side i')];
  const studio = T.querySelector('.ap-studio'), diveCue = T.querySelector('.ap-dive-cue'), scs = [...T.querySelectorAll('.ap-sc')], wallH = T.querySelector('.ap-wall-h'), wallFix = T.querySelector('.ap-wallfix');

  const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: false, alpha: true });
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), scene = new THREE.Scene();
  const blank = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); blank.needsUpdate = true;
  const U = { uA: { value: blank }, uB: { value: blank }, uRA: { value: new THREE.Vector4() }, uRB: { value: new THREE.Vector4() }, uRes: { value: new THREE.Vector2() },
    uP: { value: 0 }, uQ: { value: 0 }, uIn: { value: 0 }, uCell: { value: mob ? 8 : 11 }, uT: { value: 0 } };
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: U })));

  // where a photo sits: covers the screen and keeps her face in view
  const rectFor = (s, mx = 0, my = 0, z = 1.04) => {
    const W = innerWidth, H = innerHeight, sc2 = Math.max(W / s.w, H / s.h) * z, w = s.w * sc2, h = s.h * sc2;
    let x = W * (mob ? 0.5 : 0.6) - s.focus[0] * w, y = H * (mob ? 0.36 : 0.4) - s.focus[1] * h;
    x = Math.min(0, Math.max(W - w, x)); y = Math.min(0, Math.max(H - h, y));
    return { x: x + mx, y: y + my, w, h, fx: x + mx + s.focus[0] * w, fy: y + my + s.focus[1] * h };
  };
  const S = { on: false, mx: 0, my: 0, tmx: 0, tmy: 0, intro: 0, menu: false, dived: false };
  const resize = () => { renderer.setSize(innerWidth, innerHeight, false); U.uRes.value.set(innerWidth, innerHeight); };
  resize(); addEventListener('resize', resize);
  const loadTex = s => new Promise(res => { new THREE.TextureLoader().load(asset(`${s.src}-${mob ? 1200 : 2400}.webp`), t => { t.colorSpace = THREE.SRGBColorSpace; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; res(t); }, undefined, () => res(blank)); });
  const move = e => { S.tmx = e.clientX / innerWidth * 2 - 1; S.tmy = e.clientY / innerHeight * 2 - 1; };
  addEventListener('pointermove', move);

  /* the wall of photographs (wall variant) */
  let G = null, wallOn = false, wallShown = false;
  const tip = T.querySelector('.ap-wall-tip');
  if (wallFix) {
    G = createGrid(T.querySelector('.ap-wall-c'), PHOTOS, { src, touch: TOUCH, wheel: false, follow: 2.2, radius: 0 });
    G.onHover = t => {
      if (t) { tip.querySelector('b').textContent = CASES[t.p.ci].t; tip.querySelector('i').textContent = `${CASES[t.p.ci].kind} · ${CASES[t.p.ci].year}`; }
      tip.classList.toggle('on', !!t);
    };
  }
  const wallWheel = e => {
    if (!wallOn) return; e.preventDefault();
    if (e.deltaY < 0 && Math.abs(e.deltaY) > Math.abs(e.deltaX)) sc.scrollTop += e.deltaY * 1.4;
    else G.nudge(-e.deltaX, -e.deltaY);
  };
  if (G) T.querySelector('.ap-wall-c').addEventListener('wheel', wallWheel, { passive: false });
  const tipMove = e => { if (tip) tip.style.transform = `translate(${e.clientX + 16}px, ${e.clientY + 18}px)`; };
  addEventListener('pointermove', tipMove);

  const ease = x => x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x);
  const seg = (p, a, b) => ease((p - a) / (b - a));
  const N = phs.length;
  let last = performance.now(), stepNow = -1;
  /* scroll map (p over the pinned part):
     .03–.14 the copy leaves, the ring scatters · .14–.36 the portrait breaks up and comes back as the wings
     .38–.46 the steps come in, 01 → 02 → 03 as you scroll
     dive: .84–.97 the wings break into pixels into the dark, then the studio */
  const tick = () => {
    const now = performance.now(), dt = Math.min(3, (now - last) / 16.67), t = now / 1000; last = now;
    S.mx += (S.tmx - S.mx) * 0.05 * dt; S.my += (S.tmy - S.my) * 0.05 * dt;
    const max = Math.max(1, pin.offsetHeight - innerHeight), p = Math.min(1, Math.max(0, sc.scrollTop / max));
    const W = innerWidth;
    const pinGone = sc.scrollTop > pin.offsetHeight;   // past the pinned part: nothing behind to draw
    const rA = rectFor(SCENES.hero, -S.mx * 10, -S.my * 6, 1.04 + seg(p, 0, 0.2) * 0.25), rB = rectFor(SCENES.cam, -S.mx * 10, -S.my * 6);
    U.uRA.value.set(rA.x, rA.y, rA.w, rA.h); U.uRB.value.set(rB.x, rB.y, rB.w, rB.h);
    U.uP.value = seg(p, 0.14, 0.36); U.uIn.value = S.intro; U.uT.value = (t % 10);
    U.uQ.value = seg(p, 0.84, 0.97);
    cv.style.visibility = U.uQ.value >= 1 ? 'hidden' : 'visible';
    const out = seg(p, 0.03, 0.14);
    hero.style.opacity = 1 - out; hero.style.transform = `translate3d(0, ${(-out * 40).toFixed(1)}px, 0)`;
    word.style.opacity = 1 - out; word.style.transform = `translate3d(0, ${(out * 60).toFixed(1)}px, 0)`;
    studio.style.pointerEvents = out < 0.5 ? 'auto' : 'none';
    const sIn = seg(p, 0.38, 0.46) * (1 - seg(p, 0.8, 0.86));
    steps.style.opacity = sIn; shade.style.opacity = mob ? Math.max(sIn, 1 - out) : sIn; steps.style.pointerEvents = sIn > 0.5 ? 'auto' : 'none';
    const st = p < 0.54 ? 0 : p < 0.67 ? 1 : 2;
    if (st !== stepNow) { stepNow = st; sts.forEach((e, k) => e.classList.toggle('on', k === st)); pills.forEach((e, k) => e.classList.toggle('on', k === st)); scs.forEach((e, k) => e.classList.toggle('on', k === st)); }
    T.querySelector('.ap-scases').style.opacity = sIn.toFixed(3);
    side.forEach((e, k) => e.classList.toggle('on', Math.min(4, Math.floor(p * 4.999)) === k));
    if (diveCue) diveCue.style.opacity = (seg(p, 0.8, 0.84) * (1 - seg(p, 0.9, 0.95))).toFixed(3);
    // the dive: once the wings are gone, straight into the studio
    if (MODE === 'dive' && !S.dived && S.on && p > 0.975) { S.dived = true; ctx.enter(true); }

    // a few photographs float round her face, gently; they drift apart and fade as you scroll
    const gone = seg(p, 0.04, 0.18), H = innerHeight, sp = mob ? SPOTS_M : SPOTS;
    const R = mob ? W * 0.5 : Math.min(W * 0.18, H * 0.32, 290), cx = rA.fx, cy = rA.fy + (mob ? 0 : R * 0.05);
    phs.forEach((el, k) => {
      if (k >= sp.length) { el.style.opacity = '0'; return; }
      const [ux, uy, sz, rot, d] = sp[k], f1 = 0.45 + (k * 0.37) % 0.5, f2 = 0.3 + (k * 0.53) % 0.45;
      const bob = Math.sin(t * f1 + k * 1.7) * (4 + k % 3 * 3), sway = Math.cos(t * f2 + k * 2.3) * (3 + k % 2 * 4);
      const x = cx + ux * R * (1 + gone * 0.7) - S.mx * 12 * d + sway, y = cy + uy * R * (1 + gone * 0.5) - S.my * 9 * d + bob - gone * 70 * d;
      const appear = ease(Math.min(1, Math.max(0, S.intro * 1.6 - 0.5 - ((k * 3) % 7) * 0.06)));
      el.style.opacity = (appear * (1 - gone)).toFixed(3);
      el.style.zIndex = d < 1 ? 3 : 1;
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${(y + (1 - appear) * 30).toFixed(1)}px, 0) translate(-50%, -50%) rotate(${(rot + Math.sin(t * f2 + k) * 1.2 + gone * rot).toFixed(2)}deg) scale(${(sz * (0.9 + 0.1 * appear)).toFixed(3)})`;
    });
    if (!pinGone) renderer.render(scene, cam);
    // the wall: lies behind the wings, shows through as they break into pixels; ours to drag once they are gone
    if (G) {
      if (p > 0.8 && !wallShown) { wallShown = true; G.setRevealOrder(); gsap.to(G.S, { reveal: 1, duration: RMm ? 0.01 : 2.2, ease: 'power2.out' }); G.upgrade(); }
      wallFix.style.visibility = p > 0.8 ? 'visible' : 'hidden';
      const on = p > 0.95;
      if (on !== wallOn) { wallOn = on; sc.style.pointerEvents = on ? 'none' : ''; wallH.style.pointerEvents = on ? 'auto' : 'none'; }
      wallH.style.opacity = seg(p, 0.92, 0.98).toFixed(3);
      G.interactive = S.on && wallOn && !ctx.busy();
      if (!G.interactive) tip.classList.remove('on');
    }
  };

  const go = id => { const el = id === 'top' ? null : T.querySelector('#' + id); sc.scrollTo({ top: el ? el.offsetTop : 0, behavior: RMm ? 'auto' : 'smooth' }); };
  const click = e => {
    if (!S.on) return;
    const a = e.target.closest('[data-act]'), g = e.target.closest('[data-go]'), sp = e.target.closest('[data-step]'), im = e.target.closest('img[data-ci]');
    if (g) { go(g.dataset.go); return; }
    if (a) { const act = a.dataset.act; if (act === 'top') go('top'); else if (act === 'enter') ctx.enter(); return; }
    if (sp) { const max = pin.offsetHeight - innerHeight; sc.scrollTo({ top: max * [0.47, 0.6, 0.74][+sp.dataset.step], behavior: 'smooth' }); return; }
    if (e.target.classList.contains('ap-wall-c') && G && G.interactive && !G.wasDrag()) { const t2 = G.pick(e.clientX, e.clientY); if (t2) openBox(t2.p.ci, t2.p.i); return; }
    if (im) openBox(+im.dataset.ci, +im.dataset.i);
  };
  T.addEventListener('click', click);
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { root: sc, threshold: 0.1 });
  T.querySelectorAll('.ap-rv').forEach(el => io.observe(el));
  const tileOf = (ci, i) => G && G.tiles.find(t2 => t2.p.ci === ci && t2.p.i === i);

  return {
    async load(onP) {
      let n = 0; const total = 2;
      const [a, b] = await Promise.all([loadTex(SCENES.hero).then(t => { onP(++n / total); return t; }), loadTex(SCENES.cam).then(t => { onP(++n / total); return t; })]);
      U.uA.value = a; U.uB.value = b;
      if (G) G.load(() => {});
      gsap.ticker.add(tick);
    },
    reveal(tl, t) {
      tl.to(S, { intro: 1, duration: RMm ? 0.01 : 2.4, ease: 'power2.inOut' }, t)
        .fromTo(T.querySelectorAll('.ap-hero > *'), { autoAlpha: 0, y: 24, filter: 'blur(8px)' }, { autoAlpha: 1, y: 0, filter: 'blur(0px)', duration: 1.2, stagger: 0.1, ease: 'power3.out' }, t + 1)
        .fromTo(T.querySelector('.ap-big'), { yPercent: 40, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 1.4, ease: 'power3.out' }, t + 1.2);
    },
    setActive(v) { S.on = v; },
    rectOf(ci, i) { if (wallOn) { const t2 = tileOf(ci, i); return t2 && t2.mesh.visible ? G.rectOf(t2) : null; } const im = T.querySelector(`.ap-sc.on img[data-ci="${ci}"][data-i="${i}"]`); return im ? im.getBoundingClientRect() : null; },
    hide(ci, i, h) { const t2 = tileOf(ci, i); if (t2) t2.hidden = h; const im = T.querySelector(`.ap-sc.on img[data-ci="${ci}"][data-i="${i}"]`); if (im) im.style.visibility = h ? 'hidden' : ''; },
    key(e) {
      const st = 160, m = { ArrowLeft: [st, 0], ArrowRight: [-st, 0] }[e.key];
      if (m && G && G.interactive) { e.preventDefault(); G.nudge(m[0], m[1]); return true; }
    },
    destroy() { io.disconnect(); gsap.ticker.remove(tick); removeEventListener('resize', resize); removeEventListener('pointermove', move); removeEventListener('pointermove', tipMove); G && T.querySelector('.ap-wall-c').removeEventListener('wheel', wallWheel); renderer.dispose(); renderer.forceContextLoss && renderer.forceContextLoss(); G && G.destroy(); }
  };
}
