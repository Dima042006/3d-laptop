import * as THREE from 'three';
import { gsap } from '../../lib/gsap.js';
import { TOUCH } from '../../lib/device.js';
import { CASES, src } from '../../data/photos.js';
import { AUTHOR } from './common.js';

/* The developing tray. The whole screen is the surface of the developer under a red safelight.
   One print lies under the liquid; moving the cursor / a finger stirs the liquid, and the more you agitate
   the faster the image comes up — darks first, like real paper. Fully developed, it is "fixed": the safelight
   lifts off it and it shows in colour. Scroll / swipe / arrows put the next print in the tray; the series are
   bottles on the shelf. The first print is a note about the photographer. Every photo is shown whole. */
export const theme = 'dark';
export const hint = TOUCH ? 'Stir to develop · swipe up for the next' : 'Move to stir the developer · scroll for the next print';

// print 0 is the photographer's note; then every photo of every series
const PRINTS = [{ about: true, ci: -1, i: 0, w: 1200, h: 1500 }, ...CASES.flatMap((c, ci) => c.photos.map((p, i) => ({ ...p, ci, i })))];
const firstOf = ci => PRINTS.findIndex(p => p.ci === ci);

const SIM_V = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const SIM_F = `
uniform sampler2D uPrev; uniform vec2 uTexel; uniform vec4 uDrops[12]; uniform int uN; uniform float uAspect;
varying vec2 vUv;
void main(){
  vec4 c = texture2D(uPrev, vUv);
  float s = texture2D(uPrev, vUv + vec2(uTexel.x, 0.0)).r + texture2D(uPrev, vUv - vec2(uTexel.x, 0.0)).r
          + texture2D(uPrev, vUv + vec2(0.0, uTexel.y)).r + texture2D(uPrev, vUv - vec2(0.0, uTexel.y)).r;
  float h = (s * 0.5 - c.g) * 0.982;
  for (int i = 0; i < 12; i++) {
    if (i >= uN) break;
    vec2 d = vUv - uDrops[i].xy; d.x *= uAspect;
    h -= uDrops[i].w * smoothstep(uDrops[i].z, 0.0, length(d));
  }
  gl_FragColor = vec4(h, c.r, 0.0, 1.0);
}`;
const OUT_F = `
uniform sampler2D uH, uTex; uniform vec2 uRes, uST; uniform vec4 uRect; uniform float uRot, uDev, uFix, uAlpha, uBorder, uTime, uIdle;
varying vec2 vUv;
float sdBox(vec2 p, vec2 b){ vec2 d = abs(p) - b; return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0); }
void main(){
  float hL = texture2D(uH, vUv - vec2(uST.x, 0.0)).r, hR = texture2D(uH, vUv + vec2(uST.x, 0.0)).r;
  float hD = texture2D(uH, vUv - vec2(0.0, uST.y)).r, hU = texture2D(uH, vUv + vec2(0.0, uST.y)).r, hC = texture2D(uH, vUv).r;
  vec2 g = vec2(hR - hL, hU - hD);
  float lap = hL + hR + hD + hU - 4.0 * hC;
  vec2 px = vec2(vUv.x, 1.0 - vUv.y) * uRes;
  vec2 p = px + vec2(g.x, -g.y) * 70.0;                        // refraction: the print wobbles under the waves
  // the tray floor
  vec2 cv = vUv - 0.5;
  vec3 col = vec3(0.075, 0.06, 0.055) * (1.15 - 0.9 * dot(cv, cv));
  // the print, slightly turned
  vec2 c = uRect.xy + uRect.zw * 0.5, q = p - c;
  float cs = cos(uRot), sn = sin(uRot);
  q = vec2(cs * q.x + sn * q.y, -sn * q.x + cs * q.y);
  float sd = sdBox(q, uRect.zw * 0.5);
  float a = clamp(0.5 - sd, 0.0, 1.0) * uAlpha;
  float sh = sdBox(q - vec2(0.0, 10.0), uRect.zw * 0.5);
  col *= 1.0 - 0.55 * exp(-max(sh, 0.0) / 22.0) * uAlpha;    // its shadow on the tray floor
  vec2 pu = q / uRect.zw + 0.5;
  vec2 b = vec2(uBorder) / uRect.zw;
  vec2 iu = (pu - b) / (1.0 - 2.0 * b);
  float inImg = step(0.0, iu.x) * step(iu.x, 1.0) * step(0.0, iu.y) * step(iu.y, 1.0);
  vec3 im = texture2D(uTex, vec2(iu.x, 1.0 - iu.y)).rgb;
  float lum = dot(im, vec3(0.299, 0.587, 0.114));
  float d = clamp(uDev * 1.75 - lum * 0.75, 0.0, 1.0); d = d * d * (3.0 - 2.0 * d);   // darks come up first
  vec3 paper = vec3(0.93, 0.91, 0.87);
  vec3 pc = mix(paper, im, d * inImg);
  col = mix(col, pc, a);
  // the safelight: everything in red monochrome, except a fixed print
  float L = dot(col, vec3(0.299, 0.587, 0.114));
  vec3 red = vec3(1.0, 0.21, 0.13) * L * 1.35;
  float tint = 1.0 - uFix * a;
  col = mix(col, red, tint * 0.95);
  // the liquid: highlights from the safelight and caustic glints
  vec3 n = normalize(vec3(-g * 22.0, 1.0));
  vec3 ld = normalize(vec3(-0.25, 0.55, 0.8));
  float spec = pow(max(dot(reflect(-ld, n), vec3(0.0, 0.0, 1.0)), 0.0), 80.0);
  col += vec3(1.0, 0.42, 0.32) * spec * 0.55;
  col += vec3(0.9, 0.25, 0.18) * clamp(-lap * 9.0, 0.0, 0.25) * (0.4 + 0.6 * tint);
  col *= 1.0 - 0.55 * smoothstep(0.35, 0.95, length(cv * vec2(1.0, 1.25)));
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}`;

function aboutTexture() {
  const W = 1200, H = 1500, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d'), ff = 'Inter, -apple-system, "Helvetica Neue", Arial, sans-serif';
  g.fillStyle = '#efebe3'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#1a1614';
  g.font = `500 34px ui-monospace, Menlo, monospace`; g.fillText('THE PHOTOGRAPHER', 110, 200);
  g.font = `600 190px ${ff}`; g.fillText(AUTHOR.name, 96, 420);
  g.font = `500 54px ${ff}`; g.fillText(`${AUTHOR.role} — ${AUTHOR.city}`, 110, 520);
  const wrap = (txt, y, size, color) => {
    g.font = `400 ${size}px ${ff}`; g.fillStyle = color; let line = '', yy = y;
    for (const w of txt.split(' ')) { const t = line + w + ' '; if (g.measureText(t).width > W - 220) { g.fillText(line, 110, yy); line = w + ' '; yy += size * 1.45; } else line = t; }
    g.fillText(line, 110, yy); return yy + size * 1.45;
  };
  let y = wrap(AUTHOR.line, 680, 50, '#1a1614');
  y = wrap(AUTHOR.bio, y + 30, 44, '#4a423d');
  g.font = `500 34px ui-monospace, Menlo, monospace`; g.fillStyle = '#b3241f'; g.fillText(AUTHOR.open.toUpperCase(), 110, y + 70);
  g.fillStyle = '#1a1614'; g.fillText(AUTHOR.handle, 110, H - 150);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function Markup() {
  return (
    <div className="tr">
      <canvas className="tr-c" aria-label="A developing tray — stir to develop the print, scroll for the next one" />
      <div className="tr-data">
        <div><span className="mono mu">Developer · 20 °C</span><b className="tr-t" /><span className="mono mu tr-k" /></div>
        <div className="tr-r mono"><span className="tr-stage">Developing</span><span className="tr-clock">00:00</span><span className="tr-n" /></div>
      </div>
      <p className="tr-hint mono">{TOUCH ? 'Stir with your finger' : 'Move the cursor to stir'} — the print develops</p>
      <div className="tr-btns"><button className="tr-prev" aria-label="Previous print">↑</button><button className="tr-next" aria-label="Next print">↓</button></div>
      <nav className="tr-shelf" aria-label="Series">
        <button className="tr-bt" data-s={-1}><span className="tr-glass ab" /><span className="tr-lab">00 · About</span></button>
        {CASES.map((c, ci) => <button key={c.id} className="tr-bt" data-s={ci} style={{ '--h': `${(ci * 37) % 30}deg` }}><span className="tr-glass" /><span className="tr-lab">{String(ci + 1).padStart(2, '0')} · {c.t}</span></button>)}
      </nav>
    </div>
  );
}

export function create(T, ctx) {
  const { RMm, mob, openBox } = ctx;
  const cv = T.querySelector('.tr-c'), tEl = T.querySelector('.tr-t'), kEl = T.querySelector('.tr-k'), nEl = T.querySelector('.tr-n'), clk = T.querySelector('.tr-clock'), stg = T.querySelector('.tr-stage');
  const hintEl = T.querySelector('.tr-hint'), shelf = [...T.querySelectorAll('.tr-bt')];
  const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: false, alpha: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.PlaneGeometry(2, 2);
  const rtOpts = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false };
  let rtA, rtB, SW = 2, SH = 2;
  const drops = Array.from({ length: 12 }, () => new THREE.Vector4());
  const simMat = new THREE.ShaderMaterial({ vertexShader: SIM_V, fragmentShader: SIM_F, uniforms: { uPrev: { value: null }, uTexel: { value: new THREE.Vector2() }, uDrops: { value: drops }, uN: { value: 0 }, uAspect: { value: 1 } } });
  const outMat = new THREE.ShaderMaterial({ vertexShader: SIM_V, fragmentShader: OUT_F, uniforms: {
    uH: { value: null }, uTex: { value: null }, uRes: { value: new THREE.Vector2() }, uST: { value: new THREE.Vector2() }, uRect: { value: new THREE.Vector4() },
    uRot: { value: 0 }, uDev: { value: 0 }, uFix: { value: 0 }, uAlpha: { value: 1 }, uBorder: { value: 14 }, uTime: { value: 0 }, uIdle: { value: 0 } } });
  const simScene = new THREE.Scene(); simScene.add(new THREE.Mesh(quad, simMat));
  const outScene = new THREE.Scene(); outScene.add(new THREE.Mesh(quad, outMat));
  const blank = new THREE.DataTexture(new Uint8Array([238, 234, 226, 255]), 1, 1); blank.needsUpdate = true;
  outMat.uniforms.uTex.value = blank;

  const S = { W: 1, H: 1, idx: 0, dev: 0, fix: 0, rot: 0, alpha: 0, oy: 0, on: false, busy: false, clock: 0, energy: 0 };
  const devOf = new Map(); // how far each print has come
  const tex = new Map();
  const aboutTex = aboutTexture();
  const loadTex = k => {
    const p = PRINTS[k]; if (!p) return Promise.resolve(null);
    if (p.about) return Promise.resolve(aboutTex);
    if (tex.has(k)) return tex.get(k);
    const pr = new Promise(res => { const im = new Image(); im.crossOrigin = 'anonymous'; im.decoding = 'async'; im.onload = () => { const t = new THREE.Texture(im); t.colorSpace = THREE.SRGBColorSpace; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true; renderer.initTexture(t); res(t); }; im.onerror = () => res(blank); im.src = src(p, 960); });
    tex.set(k, pr); return pr;
  };

  function rectFor(k) {
    const p = PRINTS[k], W = S.W, H = S.H, top = mob ? 150 : 96, bottom = mob ? 236 : 188;
    const aw = mob ? W - 40 : Math.min(W * 0.52, 900), ah = H - top - bottom, B = mob ? 10 : 16;
    const s = Math.min((aw - 2 * B) / p.w, (ah - 2 * B) / p.h), w = p.w * s + 2 * B, h = p.h * s + 2 * B;
    return { x: (W - w) / 2, y: top + (ah - h) / 2, w, h, B };
  }
  let R = { x: 0, y: 0, w: 1, h: 1, B: 14 };
  function resize() {
    const W = innerWidth, H = innerHeight; S.W = W; S.H = H;
    renderer.setSize(W, H, false);
    const sw = Math.max(64, Math.round(W / (mob ? 3 : 4))), sh = Math.max(64, Math.round(H / (mob ? 3 : 4)));
    if (sw !== SW || sh !== SH) {
      SW = sw; SH = sh; rtA && rtA.dispose(); rtB && rtB.dispose();
      rtA = new THREE.WebGLRenderTarget(SW, SH, rtOpts); rtB = new THREE.WebGLRenderTarget(SW, SH, rtOpts);
    }
    simMat.uniforms.uTexel.value.set(1 / SW, 1 / SH); simMat.uniforms.uAspect.value = W / H;
    outMat.uniforms.uRes.value.set(W, H); outMat.uniforms.uST.value.set(1 / SW, 1 / SH);
    R = rectFor(S.idx);
  }
  resize(); addEventListener('resize', resize);

  /* drops: stirring the liquid */
  const queue = [];
  const drop = (x, y, r, s) => { if (queue.length < 40) queue.push([x / S.W, 1 - y / S.H, r, s]); };
  let ptr = null, ptr0 = null;
  const move = e => {
    if (!S.on || ctx.busy()) { ptr = null; return; }
    const x = e.clientX, y = e.clientY;
    if (ptr) {
      const dx = x - ptr.x, dy = y - ptr.y, sp = Math.hypot(dx, dy);
      if (sp > 1) { const st = Math.min(0.09, 0.004 + sp * 0.0016); drop(x, y, mob ? 0.035 : 0.028, st); S.energy += Math.min(sp, 80); }
    }
    ptr = { x, y };
    if (sw) { sw.path += ptr0 ? Math.hypot(x - ptr0.x, y - ptr0.y) : 0; sw.dy = y - sw.y0; sw.dx = x - sw.x0; }
    ptr0 = { x, y };
  };
  const leave = () => { ptr = null; };
  addEventListener('pointermove', move); T.addEventListener('pointerleave', leave);

  /* next / previous print */
  function go(k, dir = 1) {
    if (S.busy || k === S.idx || k < 0 || k >= PRINTS.length) return;
    S.busy = true;
    devOf.set(S.idx, Math.max(devOf.get(S.idx) || 0, S.dev));
    const ready = loadTex(k);
    const tl = gsap.timeline({ onComplete: () => { S.busy = false; loadTex(k + 1); loadTex(k - 1); } });
    if (RMm) { ready.then(t => { place(k, t); S.busy = false; }); return; }
    tl.to(S, { oy: -dir * S.H * 0.9, rot: S.rot + dir * 0.08, alpha: 0, duration: 0.5, ease: 'power2.in' })
      .add(() => { tl.pause(); ready.then(t => { place(k, t); S.oy = dir * S.H * 0.7; S.alpha = 1; tl.resume(); }); })
      .to(S, { oy: 0, duration: 0.6, ease: 'power3.out' })
      .add(() => { const c = { x: R.x + R.w / 2, y: R.y + R.h / 2 }; for (let a = 0; a < 6; a++) drop(c.x + Math.cos(a) * R.w * 0.32, c.y + Math.sin(a) * R.h * 0.32, 0.06, 0.06); drop(c.x, c.y, 0.12, 0.12); });
  }
  function place(k, t) {
    S.idx = k; S.dev = devOf.get(k) || 0; S.fix = S.dev >= 1 ? 1 : 0; S.clock = 0; S.rot = (((k * 7919) % 100) / 100 - 0.5) * 0.05;
    outMat.uniforms.uTex.value = t || blank; R = rectFor(k); paint();
  }
  const step = d => go(Math.max(0, Math.min(PRINTS.length - 1, S.idx + d)), d);
  function paint() {
    const p = PRINTS[S.idx];
    if (p.about) { tEl.textContent = AUTHOR.name; kEl.textContent = `${AUTHOR.role} · ${AUTHOR.city}`; nEl.textContent = '00'; }
    else { const c = CASES[p.ci]; tEl.textContent = c.t; kEl.textContent = `${c.kind} · ${c.year}`; nEl.textContent = `${String(p.i + 1).padStart(2, '0')} / ${String(c.photos.length).padStart(2, '0')}`; }
    shelf.forEach(b => b.classList.toggle('on', +b.dataset.s === p.ci));
    const on = shelf.find(b => b.classList.contains('on'));
    if (on && mob) on.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
  }

  /* input */
  let wAcc = 0, wT = 0, sw = null;
  const wheel = e => {
    if (!S.on || ctx.busy()) return;
    e.preventDefault();
    const now = performance.now(); if (now - wT > 260) wAcc = 0; wT = now;
    wAcc += Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (Math.abs(wAcc) > 50 && !S.busy) { const d = Math.sign(wAcc); wAcc = 0; step(d); }
  };
  const down = e => { if (S.on && !ctx.busy()) { sw = { x0: e.clientX, y0: e.clientY, t: performance.now(), dx: 0, dy: 0, path: 0 }; ptr = ptr0 = { x: e.clientX, y: e.clientY }; } };
  const up = e => {
    if (!sw) return; const s = sw; sw = null; const dt = performance.now() - s.t;
    if (TOUCH && dt < 500 && Math.abs(s.dy) > 90 && Math.abs(s.dy) > Math.abs(s.dx) * 1.4 && s.path < Math.abs(s.dy) * 1.35) step(s.dy < 0 ? 1 : -1);
    else if (dt < 300 && Math.hypot(s.dx, s.dy) < 8) {   // a tap / click on the print: see it big
      const x = e.clientX, y = e.clientY;
      if (x > R.x && x < R.x + R.w && y > R.y && y < R.y + R.h && !PRINTS[S.idx].about) openBox(PRINTS[S.idx].ci, PRINTS[S.idx].i);
      else drop(x, y, 0.05, 0.1);
    }
    if (TOUCH) ptr = null;
  };
  const click = e => {
    const b = e.target.closest('.tr-bt'); if (b && S.on) { const s = +b.dataset.s, k = s < 0 ? 0 : firstOf(s); go(k, k > S.idx ? 1 : -1); return; }
    if (e.target.closest('.tr-next')) step(1); else if (e.target.closest('.tr-prev')) step(-1);
  };
  addEventListener('wheel', wheel, { passive: false });
  cv.addEventListener('pointerdown', down); addEventListener('pointerup', up); T.addEventListener('click', click);

  /* frame loop: simulate, develop, draw */
  let last = performance.now(), idleT = 0, hintGone = false;
  const tick = () => {
    const now = performance.now(), dt = Math.min(3, (now - last) / 16.67); last = now;
    // idle drips keep the surface alive
    idleT += dt; if (idleT > 90 && !RMm) { idleT = 0; drop(S.W * (0.15 + Math.random() * 0.7), S.H * (0.15 + Math.random() * 0.6), 0.02, 0.03); }
    // developing: a slow baseline, much faster while you stir
    if (S.on && !S.busy && S.dev < 1) {
      const e = Math.min(S.energy, 60); S.energy *= 0.8;
      S.dev = Math.min(1, S.dev + dt * (0.0008 + e * 0.00006));
      S.clock += dt / 60;
      if (S.dev > 0.25 && !hintGone) { hintGone = true; gsap.to(hintEl, { autoAlpha: 0, duration: 0.6 }); }
      if (S.dev >= 1) { devOf.set(S.idx, 1); gsap.to(S, { fix: 1, duration: 1.4, ease: 'power2.inOut' }); }
    } else S.energy *= 0.8;
    const sec = Math.floor(S.clock);
    clk.textContent = `00:${String(Math.min(59, sec)).padStart(2, '0')}`;
    stg.textContent = S.dev >= 1 ? 'Fixed' : 'Developing';
    stg.classList.toggle('ok', S.dev >= 1);
    // simulation (two half-steps per frame keep the waves lively)
    for (let it = 0; it < 2; it++) {
      const n = Math.min(12, queue.length);
      for (let k = 0; k < n; k++) { const q = queue.shift(); drops[k].set(q[0], q[1], q[2], q[3] * 0.5); }
      simMat.uniforms.uN.value = n;
      simMat.uniforms.uPrev.value = rtA.texture;
      renderer.setRenderTarget(rtB); renderer.render(simScene, cam);
      const t = rtA; rtA = rtB; rtB = t;
    }
    renderer.setRenderTarget(null);
    const u = outMat.uniforms;
    u.uH.value = rtA.texture;
    u.uRect.value.set(R.x, R.y + S.oy, R.w, R.h); u.uBorder.value = R.B;
    u.uRot.value = S.rot; u.uDev.value = S.dev; u.uFix.value = S.fix; u.uAlpha.value = S.alpha; u.uTime.value = now / 1000;
    renderer.render(outScene, cam);
  };
  gsap.ticker.add(tick);

  return {
    load(onP) { // the first print of every series, plus the note
      const ks = [0, ...CASES.map((_, ci) => firstOf(ci))]; let n = 0;
      return Promise.all(ks.map(k => loadTex(k).then(() => onP(++n / ks.length))));
    },
    reveal(tl, t) {
      place(0, aboutTex); S.alpha = 0; S.oy = S.H * 0.6;
      tl.fromTo(cv, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.8 }, t)
        .to(S, { alpha: 1, oy: 0, duration: 1.1, ease: 'power3.out' }, t + 0.3)
        .add(() => { drop(S.W / 2, S.H / 2, 0.14, 0.14); for (let a = 0; a < 8; a++) drop(S.W / 2 + Math.cos(a) * R.w * 0.4, S.H / 2 + Math.sin(a) * R.h * 0.4, 0.05, 0.05); loadTex(1); }, t + 1.2)
        .from(T.querySelectorAll('.tr-bt'), { y: 40, autoAlpha: 0, duration: 0.8, stagger: 0.04, ease: 'back.out(1.6)' }, t + 0.7)
        .from(T.querySelectorAll('.tr-data, .tr-hint, .tr-btns'), { autoAlpha: 0, y: 10, duration: 0.8, stagger: 0.08 }, t + 0.9);
    },
    setActive(v) { S.on = v; },
    rectOf(ci, i) { const p = PRINTS[S.idx]; if (p.ci !== ci || p.i !== i) return null; return { left: R.x + R.B, top: R.y + R.B + S.oy, width: R.w - 2 * R.B, height: R.h - 2 * R.B, right: R.x + R.w, bottom: R.y + R.h }; },
    hide(ci, i, h) { const p = PRINTS[S.idx]; if (p.ci === ci && p.i === i) S.alpha = h ? 0 : 1; },
    key(e) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight' || e.key === 'PageDown' || e.key === ' ') { e.preventDefault(); step(1); return true; }
      if (e.key === 'ArrowUp' || e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); step(-1); return true; }
    },
    destroy() {
      gsap.ticker.remove(tick); removeEventListener('resize', resize); removeEventListener('pointermove', move); removeEventListener('wheel', wheel); removeEventListener('pointerup', up);
      rtA.dispose(); rtB.dispose(); simMat.dispose(); outMat.dispose(); quad.dispose(); aboutTex.dispose();
      tex.forEach(p => p.then(t => t && t !== blank && t.dispose()));
      renderer.dispose(); renderer.forceContextLoss && renderer.forceContextLoss();
    }
  };
}
