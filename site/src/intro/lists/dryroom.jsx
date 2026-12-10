import * as THREE from 'three';
import { gsap } from '../../lib/gsap.js';
import { CASES, src } from '../../data/photos.js';
import { AUTHOR } from './common.js';

/* The darkroom in 3D. Drying lines cross the room one behind another, one line per series, prints pegged on them —
   whole photos on white paper. Red safelights; your cursor is a torch that shows true colour where it points.
   Scroll walks you down the room, moving the mouse looks along the line, prints sway when touched,
   develop as you come close, and a click shows one big. The first line holds a note about the photographer. */
export const theme = 'dark';
export const hint = 'Scroll to walk the room · move to look along a line · click a print';

const GAP = 3.4, SY = 2.42, SAG = 0.22, PH = 0.66, BORDER = 0.035, SPACING = 0.2;
const LINES = [{ about: true, t: 'The photographer' }, ...CASES];
const lineZ = k => -k * GAP;

export function Markup() {
  return (
    <div className="dk3">
      <canvas className="dk3-c" aria-label="A darkroom: drying lines with prints, one line per series" />
      <div className="dk3-data">
        <div><span className="mono mu dk3-k">Line 00 / {String(CASES.length).padStart(2, '0')}</span><b className="dk3-t">{AUTHOR.name}</b><span className="mono mu dk3-s">The photographer</span></div>
      </div>
      <nav className="dk3-idx" aria-label="Series">{LINES.map((l, k) => <button key={k} data-k={k} aria-label={l.t}><i /><span>{l.t}</span></button>)}</nav>
      <button className="dr-switch dk3-sw" aria-pressed="false" aria-label="Room light"><span className="dr-sw-k" /><span className="mono">Lights</span></button>
    </div>
  );
}

async function handFont() { try { await Promise.race([document.fonts.load('600 64px Caveat'), new Promise(r => setTimeout(r, 900))]); } catch (_) {} return document.fonts && document.fonts.check('600 64px Caveat') ? 'Caveat' : '"Bradley Hand", "Segoe Print", cursive'; }

function tagTexture(text, sub, hand) {
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 300; const g = cv.getContext('2d');
  g.fillStyle = 'rgba(232,216,172,0.95)'; g.fillRect(0, 0, 1024, 300);
  g.fillStyle = '#1a1614'; g.font = `600 150px ${hand}`; g.fillText(text, 40, 170);
  g.font = '500 44px ui-monospace, Menlo, monospace'; g.globalAlpha = 0.6; g.fillText(sub.toUpperCase(), 44, 255);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function noteTexture(hand) {
  const W = 1000, H = 1250, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'), ff = 'Inter, -apple-system, "Helvetica Neue", Arial, sans-serif';
  g.fillStyle = '#f2eee6'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#c3241e'; g.font = `600 84px ${hand}`; g.fillText('the photographer', 80, 170);
  g.fillStyle = '#1a1614'; g.font = `600 170px ${ff}`; g.fillText(AUTHOR.name, 70, 360);
  g.font = `500 46px ${ff}`; g.fillText(`${AUTHOR.role} · ${AUTHOR.city}`, 84, 450);
  const wrap = (txt, y, size, col) => { g.font = `400 ${size}px ${ff}`; g.fillStyle = col; let line = '', yy = y; for (const w of txt.split(' ')) { const t = line + w + ' '; if (g.measureText(t).width > W - 170) { g.fillText(line, 84, yy); line = w + ' '; yy += size * 1.45; } else line = t; } g.fillText(line, 84, yy); return yy + size * 1.45; };
  let y = wrap(AUTHOR.line, 590, 44, '#1a1614'); y = wrap(AUTHOR.bio, y + 20, 38, '#4a423d');
  g.fillStyle = '#c3241e'; g.font = '500 32px ui-monospace, Menlo, monospace'; g.fillText(AUTHOR.open.toUpperCase(), 84, y + 60);
  g.fillStyle = '#1a1614'; g.fillText(AUTHOR.handle, 84, H - 90);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

export function create(T, ctx) {
  const { RMm, openBox } = ctx;
  const cv = T.querySelector('.dk3-c'), sw = T.querySelector('.dk3-sw'), idxBtns = [...T.querySelectorAll('.dk3-idx button')];
  const kEl = T.querySelector('.dk3-k'), tEl = T.querySelector('.dk3-t'), sEl = T.querySelector('.dk3-s');

  const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0c0606); scene.fog = new THREE.Fog(0x0c0606, 5, 15);
  const camera = new THREE.PerspectiveCamera(52, 1, 0.05, 60);
  const END = lineZ(LINES.length - 1);

  /* the room */
  const wallM = new THREE.MeshStandardMaterial({ color: 0x3a312c, roughness: 1 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(20, Math.abs(END) + 20), new THREE.MeshStandardMaterial({ color: 0x1c1714, roughness: 0.9 }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, END / 2); floor.receiveShadow = true; scene.add(floor);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(20, 6), wallM); back.position.set(0, 3, END - 3.2); back.receiveShadow = true; scene.add(back);
  for (const sx of [-1, 1]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(Math.abs(END) + 20, 6), wallM); w.rotation.y = -sx * Math.PI / 2; w.position.set(sx * 6.2, 3, END / 2); w.receiveShadow = true; scene.add(w); }

  /* light: red safelights, a torch that follows the cursor, the room light behind the switch */
  const amb = new THREE.AmbientLight(0xff3020, 0.05); scene.add(amb);
  const room = new THREE.HemisphereLight(0xfff4e6, 0x2a2420, 0); scene.add(room);
  const lamps = [];
  for (let k = 0; k < LINES.length; k += 3) {
    const z = lineZ(k) - GAP * 0.5;
    const bulb = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.12, 24), new THREE.MeshStandardMaterial({ color: 0x111, emissive: 0xff2a12, emissiveIntensity: 2.2 }));
    bulb.position.set(0, 3.32, z); scene.add(bulb);
  }
  // the safelight that matters walks with you, a little ahead and above; the lamps on the ceiling are the look
  const walk = new THREE.PointLight(0xff2a12, 14, 8.5, 1.4); scene.add(walk); lamps.push(walk);
  const fill = new THREE.DirectionalLight(0xff3018, 0.35); fill.position.set(0, 3, 10); scene.add(fill);
  const torch = new THREE.SpotLight(0xfff1dd, 0, 14, 0.2, 0.65, 1.2);
  torch.castShadow = true; torch.shadow.mapSize.set(1024, 1024); torch.shadow.bias = -0.0004; torch.shadow.camera.near = 0.2; torch.shadow.camera.far = 14;
  scene.add(torch); scene.add(torch.target);

  /* lines and prints */
  const stringM = new THREE.MeshStandardMaterial({ color: 0xd8ccb4, roughness: 0.8 });
  const pegM = new THREE.MeshStandardMaterial({ color: 0xc08c55, roughness: 0.6 });
  const paperM = new THREE.MeshStandardMaterial({ color: 0xeeeae1, roughness: 0.9, side: THREE.DoubleSide });
  const plane = new THREE.PlaneGeometry(1, 1), peg = new THREE.BoxGeometry(0.03, 0.1, 0.03);
  const prints = [], lines = [];
  const devUniform = () => ({ value: 0 });
  function photoMaterial(tex, dev) {
    const m = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.75 });
    m.onBeforeCompile = sh => { sh.uniforms.uDev = dev; sh.fragmentShader = 'uniform float uDev;\n' + sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n  { float l = dot(diffuseColor.rgb, vec3(.299,.587,.114)); float d = clamp(uDev*1.7 - l*.7, 0., 1.); diffuseColor.rgb = mix(vec3(.86,.84,.80), diffuseColor.rgb, d*d*(3.-2.*d)); }'); };
    return m;
  }
  let hand = 'cursive';
  const loader = new THREE.TextureLoader();
  function buildLine(k) {
    const L = LINES[k], z = lineZ(k), items = L.about ? [{ about: true, w: 1000, h: 1250 }] : L.photos.map((p, i) => ({ ...p, ci: k - 1, i }));
    const ws = items.map(p => PH * p.w / p.h + BORDER * 2), total = ws.reduce((a, b) => a + b, 0) + SPACING * (items.length - 1), half = total / 2 + 0.6;
    const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(-half, SY, z), new THREE.Vector3(0, SY - SAG * 2, z), new THREE.Vector3(half, SY, z));
    const str = new THREE.Mesh(new THREE.TubeGeometry(curve, 64, 0.005, 5), stringM); scene.add(str);
    const yAt = x => { const t = (x + half) / (2 * half); return SY - 2 * t * (1 - t) * SAG * 2; };
    let x = -total / 2;
    const line = { k, z, half: total / 2, prints: [], loaded: false };
    items.forEach((p, n) => {
      const w = ws[n], cx = x + w / 2; x += w + SPACING;
      const g = new THREE.Group(); g.position.set(cx, yAt(cx), z); scene.add(g);
      const pw = w, ph = PH + BORDER * 2 + 0.06;
      const paper = new THREE.Mesh(plane, paperM); paper.scale.set(pw, ph, 1); paper.position.set(0, -ph / 2 - 0.02, 0); paper.castShadow = true; g.add(paper);
      const dev = devUniform();
      const ph1 = new THREE.Mesh(plane, photoMaterial(null, dev)); ph1.scale.set(pw - BORDER * 2, PH, 1); ph1.position.set(0, -0.02 - BORDER - PH / 2, 0.002); g.add(ph1);
      const pg = new THREE.Mesh(peg, pegM); pg.position.set(0, -0.01, 0.012); pg.castShadow = true; g.add(pg);
      const P = { g, photo: ph1, dev, p, line, a: 0, v: 0, b: 0, vb: 0, shown: false, w: pw, h: ph };
      ph1.userData.P = P; paper.userData.P = P; P.paper = paper; prints.push(P); line.prints.push(P);
    });
    // the tag: series name on masking tape at the start of the line
    const tex = L.about ? null : tagTexture(L.t, `${L.kind} · ${L.year}`, hand);
    if (tex) { const tg = new THREE.Mesh(plane, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, transparent: true })); tg.scale.set(0.95, 0.28, 1); tg.position.set(-total / 2 - 0.1, SY + 0.22, z + 0.01); tg.rotation.z = 0.04; scene.add(tg); }
    lines.push(line);
  }
  function loadLine(line) {
    if (line.loaded) return Promise.resolve(); line.loaded = true;
    return Promise.all(line.prints.map(P => new Promise(res => {
      if (P.p.about) { P.photo.material.map = noteTexture(hand); P.photo.material.needsUpdate = true; return res(); }
      loader.load(src(P.p, 480), t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; P.photo.material.map = t; P.photo.material.needsUpdate = true; res(); }, undefined, () => res());
    })));
  }

  /* camera: walk down the room with the scroll, look along the line with the mouse */
  const C = { z: 3.2, tz: 3.2, x: 0, tx: 0, mx: 0, my: 0, on: false, lit: false };
  const zMin = END + 2.6, zMax = 3.2;
  const curLine = () => Math.max(0, Math.min(LINES.length - 1, Math.round((3.2 - C.z) / GAP)));
  const resize = () => { const W = innerWidth, H = innerHeight; renderer.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix(); };
  resize(); addEventListener('resize', resize);

  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), pickables = () => { const a = []; for (const P of prints) if (Math.abs(C.z - P.line.z) < 9) a.push(P.photo, P.paper); return a; };
  let hover = null, pointer = { x: innerWidth / 2, y: innerHeight / 2, in: false };
  const move = e => { pointer.x = e.clientX; pointer.y = e.clientY; pointer.in = true; C.mx = e.clientX / innerWidth * 2 - 1; C.my = e.clientY / innerHeight * 2 - 1; };
  const leave = () => { pointer.in = false; };
  const wheel = e => { if (!C.on || ctx.busy()) return; e.preventDefault(); C.tz = Math.max(zMin, Math.min(zMax, C.tz - (e.deltaY + e.deltaX * 0.3) * (e.deltaMode === 1 ? 32 : 1) * 0.0032)); };
  const goLine = k => { C.tz = Math.min(zMax, 3.2 - k * GAP); };
  const click = e => {
    const b = e.target.closest && e.target.closest('.dk3-idx button'); if (b) { goLine(+b.dataset.k); return; }
    if (e.target !== cv || !C.on || ctx.busy() || !hover || hover.p.about) return;
    openBox(hover.p.ci, hover.p.i);
  };
  const setLights = on => {
    C.lit = on; sw.classList.toggle('on', on); sw.setAttribute('aria-pressed', on ? 'true' : 'false');
    gsap.to(room, { intensity: on ? 1.6 : 0, duration: RMm ? 0 : 0.5, ease: on ? 'steps(4)' : 'power1.out' });
    gsap.to(scene.fog, { far: on ? 26 : 15, duration: 0.6 });
    lamps.forEach(l => gsap.to(l, { intensity: on ? 4 : 14, duration: 0.5 }));
  };
  sw.addEventListener('click', () => setLights(!C.lit));
  addEventListener('pointermove', move); cv.addEventListener('pointerleave', leave);
  addEventListener('wheel', wheel, { passive: false }); T.addEventListener('click', click);

  const _v = new THREE.Vector3(), _look = new THREE.Vector3();
  let last = performance.now(), shownLine = -1, rafHit = 0;
  const tick = () => {
    const now = performance.now(), dt = Math.min(3, (now - last) / 16.67), t = now / 1000; last = now;
    const k = 1 - Math.pow(1 - 0.07, dt);
    const vz = C.tz - C.z; C.z += vz * k;
    const L = lines[curLine()];
    const range = Math.max(0, L.half - 1.1);
    C.tx = C.on ? C.mx * range : 0; C.x += (C.tx - C.x) * (1 - Math.pow(1 - 0.05, dt));
    camera.position.set(C.x, 1.62 + Math.sin(t * 0.7) * 0.012, C.z);
    walk.position.set(C.x * 0.6, 3.0, C.z - 1.3);
    _look.set(C.x + C.mx * 0.35, 1.95 - C.my * 0.25, C.z - 4); camera.lookAt(_look);
    // lines near the camera load and develop
    for (const ln of lines) { const d = C.z - ln.z; if (d < 9 && d > -2) loadLine(ln); }
    const cl = curLine();
    if (cl !== shownLine) { shownLine = cl; paintData(cl); }
    // hover: raycast once a frame
    if (C.on && !ctx.busy() && pointer.in) {
      ndc.set(pointer.x / innerWidth * 2 - 1, -(pointer.y / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera);
      const h = ray.intersectObjects(pickables(), false)[0], P = h ? h.object.userData.P : null;
      if (P !== hover) { if (P) { P.v += 0.03 * (Math.random() > 0.5 ? 1 : -1); P.vb += 0.02; } hover = P; cv.style.cursor = P && !P.p.about ? 'zoom-in' : ''; }
      // the torch points where you point
      const target = h ? h.point : ray.ray.at(6, _v);
      torch.position.set(C.x + 0.25, 1.75, C.z + 0.3); torch.target.position.lerp(target, 0.25);
      torch.intensity += ((h ? 26 : 7) - torch.intensity) * 0.15;
    } else { torch.intensity += (0 - torch.intensity) * 0.1; if (hover) { hover = null; cv.style.cursor = ''; } }
    // sway: pushed by walking and by the cursor
    for (const P of prints) {
      const near = Math.abs(C.z - P.line.z) < 8;
      if (!near && Math.abs(P.a) < 0.001) continue;
      const f = (P === hover ? Math.sin(t * 3 + P.g.position.x) * 0.0006 : 0) - vz * 0.0009;
      P.v += (-P.a * 0.03 - P.v * 0.06) * dt + f * dt; P.a += P.v * dt;
      P.vb += (-P.b * 0.03 - P.vb * 0.06) * dt + vz * 0.0012 * dt; P.b += P.vb * dt;
      P.g.rotation.z = P.a; P.g.rotation.x = P.b;
      // develop the first time we're close
      if (!P.shown && C.z - P.line.z < 5.5 && P.photo.material.map) { P.shown = true; gsap.to(P.dev, { value: 1, duration: RMm ? 0 : 2.6, ease: 'power1.inOut', delay: Math.random() * 0.6 }); }
    }
    renderer.render(scene, camera);
  };

  function paintData(k) {
    const L = LINES[k];
    kEl.textContent = `Line ${String(k).padStart(2, '0')} / ${String(CASES.length).padStart(2, '0')}`;
    tEl.textContent = L.about ? AUTHOR.name : L.t;
    sEl.textContent = L.about ? 'The photographer' : `${L.kind} · ${L.year} · ${L.photos.length} prints`;
    idxBtns.forEach((b, i) => b.classList.toggle('on', i === k));
  }

  return {
    async load(onP) {
      hand = await handFont();
      LINES.forEach((_, k) => buildLine(k));
      const first = lines.slice(0, 4); let n = 0;
      await Promise.all(first.map(ln => loadLine(ln).then(() => onP(++n / first.length))));
      gsap.ticker.add(tick);
    },
    reveal(tl, t) {
      C.z = C.tz = 6.5;
      lamps.forEach(l => { l.userData.i = l.intensity; l.intensity = 0; });
      tl.fromTo(cv, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.6 }, t)
        .add(() => lamps.forEach((l, i) => gsap.to(l, { keyframes: [{ intensity: l.userData.i * 0.6, duration: 0.06 }, { intensity: 0.5, duration: 0.07 }, { intensity: l.userData.i, duration: 0.3 }], delay: i * 0.12 })), t + 0.1)
        .add(() => { C.tz = 3.2; }, t + 0.3)
        .from(T.querySelectorAll('.dk3-data, .dk3-idx, .dk3-sw'), { autoAlpha: 0, y: 12, duration: 0.8, stagger: 0.08, ease: 'aOut' }, t + 0.8);
    },
    setActive(v) { C.on = v; },
    rectOf(ci, i) {
      const P = prints.find(q => q.p.ci === ci && q.p.i === i); if (!P) return null;
      P.photo.updateWorldMatrix(true, false);
      const pts = [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]].map(([a, b]) => _v.set(a, b, 0).applyMatrix4(P.photo.matrixWorld).project(camera)).map(v => [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]);
      const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
      const left = Math.min(...xs), top = Math.min(...ys), right = Math.max(...xs), bottom = Math.max(...ys);
      return { left, top, right, bottom, width: right - left, height: bottom - top };
    },
    hide(ci, i, h) { const P = prints.find(q => q.p.ci === ci && q.p.i === i); if (P) P.g.visible = !h; },
    key(e) {
      if (e.key === 'l' || e.key === 'L') { setLights(!C.lit); return true; }
      if (e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === ' ') { e.preventDefault(); goLine(Math.min(LINES.length - 1, curLine() + 1)); return true; }
      if (e.key === 'ArrowUp' || e.key === 'PageUp') { e.preventDefault(); goLine(Math.max(0, curLine() - 1)); return true; }
    },
    destroy() {
      gsap.ticker.remove(tick); removeEventListener('resize', resize); removeEventListener('pointermove', move); removeEventListener('wheel', wheel);
      scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { const m = o.material; if (m.map) m.map.dispose(); m.dispose(); } });
      renderer.dispose(); renderer.forceContextLoss && renderer.forceContextLoss();
    }
  };
}
