import * as THREE from 'three';

/* An endless, draggable masonry wall of photographs rendered in WebGL.
   Every tile keeps its photo's own aspect ratio — nothing is ever cropped.
   A soft barrel lens bends the wall at the edges; moving fast bends it more. */

const VERT = /* glsl */`
uniform vec2 uHalf; uniform float uK, uZoom;
varying vec2 vUv; varying float vR;
void main(){
  vUv = uv;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vec2 p = wp.xy * uZoom;
  float ar = uHalf.x / uHalf.y;
  vec2 n = p / uHalf.y;
  float r2 = dot(n, n) / (1.0 + ar * ar);
  p *= (1.0 - uK * r2) / (1.0 - uK);
  vR = r2;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 0.0, 1.0);
}`;
const FRAG = /* glsl */`
uniform sampler2D uTex; uniform vec2 uSize; uniform float uB, uA, uLoaded, uRad, uZoom;
varying vec2 vUv; varying float vR;
float sdRound(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
void main(){
  vec2 p = (vUv - 0.5) * uSize;
  float d = sdRound(p, uSize * 0.5, uRad);
  float a = clamp(0.5 - d * uZoom, 0.0, 1.0);
  vec3 c = mix(vec3(0.075), texture2D(uTex, vUv).rgb, uLoaded);
  c *= uB * (1.0 - smoothstep(0.2, 1.05, vR) * 0.7);
  gl_FragColor = vec4(c, a * uA);
  #include <colorspace_fragment>
}`;

const mod = (a, n) => ((a % n) + n) % n;
const BLANK = new THREE.DataTexture(new Uint8Array([20, 20, 20, 255]), 1, 1); BLANK.needsUpdate = true;

export function createGrid(canvas, photos, { src, touch = false, wheel = true, follow = 0, radius = null } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.setClearColor(0x0c0c0b, 1);
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -10, 10);
  const geo = new THREE.PlaneGeometry(1, 1, 24, 24);
  const shared = { uHalf: { value: new THREE.Vector2(1, 1) }, uK: { value: 0.12 }, uZoom: { value: 1 } };
  const maxAniso = renderer.capabilities.getMaxAnisotropy();

  // neighbours should come from different series: take photo 1 of every case, then photo 2 of every case, …
  const order = [...photos].sort((a, b) => a.i - b.i || a.ci - b.ci);
  const tiles = order.map(p => {
    const mat = new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthTest: false, depthWrite: false,
      uniforms: { ...shared, uTex: { value: BLANK }, uSize: { value: new THREE.Vector2(1, 1) }, uB: { value: 0.7 }, uA: { value: 0 }, uLoaded: { value: 0 }, uRad: { value: 4 } }
    });
    const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; scene.add(mesh);
    return { p, mesh, mat, col: 0, y: 0, w: 0, h: 0, x: 0, sy: 0, b: 0.7, bT: 0.7, a: 0, delay: 0, hidden: false, tex: null };
  });

  const S = { W: 1, H: 1, colW: 1, gap: 1, cols: 8, blockW: 1, colH: [], colShift: [], cur: { x: 0, y: 0 }, tgt: { x: 0, y: 0 },
    kBase: touch ? 0.08 : 0.13, zoom: 1, kExtra: 0, reveal: 0, dim: touch ? 0.92 : 0.66, hovered: null, alive: true, frozen: false };

  function layout() {
    const W = canvas.clientWidth || innerWidth, H = canvas.clientHeight || innerHeight, mob = W < 760;
    S.W = W; S.H = H;
    renderer.setSize(W, H, false);
    camera.left = -W / 2; camera.right = W / 2; camera.top = H / 2; camera.bottom = -H / 2; camera.updateProjectionMatrix();
    shared.uHalf.value.set(W / 2, H / 2);
    S.cols = 8;
    S.gap = mob ? 8 : Math.round(Math.max(10, W * 0.009));
    S.colW = mob ? W * 0.44 : Math.min(360, Math.max(210, W / 5.4));
    S.blockW = S.cols * (S.colW + S.gap);
    const colH = new Array(S.cols).fill(0);
    for (const t of tiles) {
      let c = 0; for (let k = 1; k < S.cols; k++) if (colH[k] < colH[c] - 1) c = k;
      t.col = c; t.w = S.colW; t.h = S.colW * t.p.h / t.p.w; t.y = colH[c]; colH[c] += t.h + S.gap;
      t.mat.uniforms.uSize.value.set(t.w, t.h);
      t.mat.uniforms.uRad.value = radius ?? (mob ? 3 : 4);
      t.mesh.scale.set(t.w, t.h, 1);
    }
    S.colH = colH;
    S.colShift = colH.map((h, c) => -((c * 0.37) % 1) * Math.min(h, H) * 0.9);
  }
  layout();

  function place() {
    const { W, H, colW, gap, blockW } = S;
    for (const t of tiles) {
      const ch = S.colH[t.col];
      t.x = mod(t.col * (colW + gap) + colW / 2 + S.cur.x + blockW / 2, blockW) - blockW / 2;
      t.sy = mod(t.y + t.h / 2 + S.cur.y + S.colShift[t.col] + ch / 2, ch) - ch / 2; // screen y, down is +
      t.mesh.position.set(t.x, -t.sy, 0);
      const m = 1 / Math.max(0.3, S.zoom * (1 - shared.uK.value)); t.mesh.visible = Math.abs(t.x) < W / 2 * m + t.w && Math.abs(t.sy) < H / 2 * m + t.h;
    }
  }

  /* --- textures --- */
  function loadTex(t, size) {
    return new Promise(res => {
      const img = new Image(); img.decoding = 'async'; img.crossOrigin = 'anonymous';
      img.onload = () => {
        const done = () => {
          if (!S.alive) return res();
          const tex = new THREE.Texture(img); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = Math.min(8, maxAniso);
          tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true; tex.needsUpdate = true;
          renderer.initTexture(tex);
          const old = t.tex; t.tex = tex; t.mat.uniforms.uTex.value = tex; if (old) old.dispose();
          res();
        };
        img.decode ? img.decode().then(done, done) : done();
      };
      img.onerror = () => res();
      img.src = src(t.p, size);
    });
  }
  async function pool(list, n, fn) { let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < list.length && S.alive) await fn(list[i++]); })); }
  function load(onProgress) {
    let n = 0;
    // nearest the centre first, so the first thing you see is sharp
    place();
    const byDist = [...tiles].sort((a, b) => Math.hypot(a.x, a.sy) - Math.hypot(b.x, b.sy));
    return pool(byDist, 8, async t => { await loadTex(t, 480); n++; onProgress && onProgress(n / tiles.length); });
  }
  function upgrade() { // sharper versions, quietly, after the wall is up
    const big = (devicePixelRatio || 1) * S.colW > 300 ? 960 : 0;
    if (!big) return;
    place();
    const byDist = [...tiles].sort((a, b) => Math.hypot(a.x, a.sy) - Math.hypot(b.x, b.sy));
    pool(byDist, 3, t => loadTex(t, big));
  }

  /* --- input: wheel, drag with inertia --- */
  let drag = null, moved = 0, lastV = { x: 0, y: 0 }, interactive = false;
  const onWheel = e => {
    if (!interactive) return; e.preventDefault();
    const k = e.deltaMode === 1 ? 32 : 1;
    S.tgt.x -= (e.shiftKey ? e.deltaY : e.deltaX) * k;
    S.tgt.y -= (e.shiftKey ? 0 : e.deltaY) * k;
  };
  const onDown = e => {
    if (!interactive || (e.button !== undefined && e.button !== 0)) return;
    drag = { x: e.clientX, y: e.clientY, t: performance.now() }; moved = 0; lastV = { x: 0, y: 0 };
    try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
    canvas.classList.add('dragging');
  };
  const onMove = e => {
    if (drag) {
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y, now = performance.now(), dt = Math.max(8, now - drag.t);
      moved += Math.abs(dx) + Math.abs(dy);
      S.tgt.x += dx * (touch ? 1.25 : 1); S.tgt.y += dy * (touch ? 1.25 : 1); S.cur.x += dx * 0.5; S.cur.y += dy * 0.5;
      lastV = { x: dx / dt * 16, y: dy / dt * 16 }; drag = { x: e.clientX, y: e.clientY, t: now };
    } else if (!touch) hoverAt(e.clientX, e.clientY);
  };
  const onUp = () => {
    if (!drag) return;
    drag = null; canvas.classList.remove('dragging');
    S.tgt.x += lastV.x * 14; S.tgt.y += lastV.y * 14;
  };
  if (wheel) canvas.addEventListener('wheel', onWheel, { passive: false });
  // drift toward wherever the cursor is, while it is over the wall
  const F = { x: 0, y: 0, on: false };
  if (follow && !touch) {
    canvas.addEventListener('pointermove', e => { const r = canvas.getBoundingClientRect(); F.x = (e.clientX - r.left) / r.width * 2 - 1; F.y = (e.clientY - r.top) / r.height * 2 - 1; F.on = true; });
    canvas.addEventListener('pointerleave', () => { F.on = false; });
  }
  canvas.addEventListener('pointerdown', onDown);
  addEventListener('pointermove', onMove);
  addEventListener('pointerup', onUp); addEventListener('pointercancel', onUp);
  canvas.addEventListener('pointerleave', () => { if (!drag) setHover(null); });

  /* --- picking (inverse of the lens) --- */
  function toWorld(cx, cy) {
    const r = canvas.getBoundingClientRect(), sx = cx - r.left - S.W / 2, sy = S.H / 2 - (cy - r.top);
    const K = shared.uK.value, Z = S.zoom, hy = S.H / 2, ar = S.W / S.H;
    let px = sx / Z, py = sy / Z;
    for (let i = 0; i < 5; i++) {
      const nx = px * Z / hy, ny = py * Z / hy, r2 = (nx * nx + ny * ny) / (1 + ar * ar), f = (1 - K * r2) / (1 - K) * Z;
      px = sx / f; py = sy / f;
    }
    return { x: px, y: -py };
  }
  function pick(cx, cy) {
    const w = toWorld(cx, cy);
    for (const t of tiles) if (t.mesh.visible && Math.abs(w.x - t.x) < t.w / 2 && Math.abs(w.y - t.sy) < t.h / 2) return t;
    return null;
  }
  // where a tile sits on screen right now (centre bent by the lens, size scaled with it)
  function rectOf(t, at = {}) {
    const K = at.k ?? shared.uK.value, Z = at.zoom ?? S.zoom, hy = S.H / 2, ar = S.W / S.H;
    const px = t.x * Z, py = -t.sy * Z, nx = px / hy, ny = py / hy, f = (1 - K * (nx * nx + ny * ny) / (1 + ar * ar)) / (1 - K);
    const r = canvas.getBoundingClientRect(), w = t.w * Z * f, h = t.h * Z * f;
    return { left: r.left + S.W / 2 + px * f - w / 2, top: r.top + S.H / 2 - py * f - h / 2, width: w, height: h };
  }
  let onHover = null;
  function setHover(t) { if (S.hovered === t) return; S.hovered = t; onHover && onHover(t); }
  function hoverAt(cx, cy) { if (!interactive || S.frozen) return setHover(null); setHover(pick(cx, cy)); }

  /* --- frame loop --- */
  let raf = 0, last = performance.now();
  const frame = now => {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(3, (now - last) / 16.67); last = now;
    const l = 1 - Math.pow(1 - 0.085, dt);
    if (follow && F.on && !drag && interactive) { const dz = v => Math.sign(v) * Math.max(0, Math.abs(v) - 0.25) / 0.75; S.tgt.x -= dz(F.x) * follow * dt; S.tgt.y += dz(F.y) * follow * dt; }
    S.cur.x += (S.tgt.x - S.cur.x) * l; S.cur.y += (S.tgt.y - S.cur.y) * l;
    const speed = Math.hypot(S.tgt.x - S.cur.x, S.tgt.y - S.cur.y);
    S.kExtra += (Math.min(0.14, speed * 0.0009) - S.kExtra) * 0.12 * dt;
    shared.uK.value = S.kBase + S.kExtra; shared.uZoom.value = S.zoom;
    place();
    const fast = speed > 6;
    for (const t of tiles) {
      t.bT = (S.hovered === t ? Math.max(S.dim, 1) : S.dim) * (fast && !touch ? 0.94 : 1);
      t.b += (t.bT - t.b) * 0.12 * dt;
      const ra = Math.max(0, Math.min(1, (S.reveal * 1.6 - t.delay) / 0.6));
      t.mat.uniforms.uB.value = t.b;
      t.mat.uniforms.uA.value = (t.hidden ? 0 : 1) * ra * ra * (3 - 2 * ra);
      t.mat.uniforms.uLoaded.value += ((t.tex ? 1 : 0) - t.mat.uniforms.uLoaded.value) * 0.15 * dt;
    }
    if (drag || speed > 0.5) { /* keep hover label honest while moving */ }
    renderer.render(scene, camera);
  };
  raf = requestAnimationFrame(frame);

  const onResize = () => { layout(); };
  addEventListener('resize', onResize);

  function setRevealOrder(from) {
    place();
    const md = Math.hypot(S.W, S.H) / 2, ox = from ? from.x : 0, oy = from ? from.sy : 0;
    for (const t of tiles) t.delay = Math.min(1, Math.hypot(t.x - ox, t.sy - oy) / md) * 0.9 + Math.random() * 0.12;
  }
  // the tile closest to the middle of the screen
  function centreTile() { place(); let best = null, bd = Infinity; for (const t of tiles) { const d = Math.hypot(t.x, t.sy); if (d < bd) { bd = d; best = t; } } return best; }

  return {
    S, tiles, pick, rectOf, load, upgrade, setRevealOrder, place, centreTile,
    set interactive(v) { interactive = v; if (!v) setHover(null); },
    get interactive() { return interactive; },
    set onHover(fn) { onHover = fn; },
    wasDrag: () => moved > 8,
    nudge(dx, dy) { S.tgt.x += dx; S.tgt.y += dy; },
    destroy() {
      S.alive = false; cancelAnimationFrame(raf);
      removeEventListener('resize', onResize); removeEventListener('pointermove', onMove); removeEventListener('pointerup', onUp); removeEventListener('pointercancel', onUp);
      canvas.removeEventListener('wheel', onWheel); canvas.removeEventListener('pointerdown', onDown);
      for (const t of tiles) { t.mat.dispose(); t.tex && t.tex.dispose(); }
      geo.dispose(); renderer.dispose(); renderer.forceContextLoss && renderer.forceContextLoss();
    }
  };
}
