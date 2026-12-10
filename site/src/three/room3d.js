import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { BokehPass } from 'three/examples/jsm/postprocessing/BokehPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { CSS3DRenderer, CSS3DObject } from 'three/examples/jsm/renderers/CSS3DRenderer.js';
import { createProps } from './props.js';
import { keyLegends } from './keycaps.js';
let keys = null;
import CFG from './scenes/tea.js';
import { gsap } from '../lib/gsap.js';
import { asset } from '../lib/device.js';
let props = null;

/* Bedroom layout (metres) */
const DESK = { top: CFG.deskTop };
const LAPTOP_AT = CFG.laptopAt;
const small = Math.min(innerWidth, innerHeight) < 600;
/* on a phone the laptop becomes a smartphone lying on the table: tap it, it lifts up, and the camera flies into its screen */
const HQ = !small;

let renderer, scene, camera, composer, gtao, bloom, grade, bokeh, laptopScreen, laptop, lidHinge, rectLight;
let LID_CLOSED = 1.705, LID_OPEN = 0, LID_LIFT = 0, HINGE_Y = 0;
const SCR = { w: 0.2953, h: 0.1898 };
const SCR0 = { w: 0.29531, h: 0.18979 };
let baseGroup = null, PIV_Z = 0;
let wakeT = 0, wakeTarget = 0;
const listeners = [];
function cnv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function noise(g, w, h, amt) { const id = g.getImageData(0, 0, w, h), d = id.data; for (let i = 0; i < d.length; i += 4) { const n = (Math.random() - 0.5) * amt; d[i] += n; d[i + 1] += n; d[i + 2] += n; } g.putImageData(id, 0, 0); }
function tex(c, srgb, rep) { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; if (rep) t.repeat.set(rep[0], rep[1]); t.anisotropy = renderer.capabilities.getMaxAnisotropy(); return t; }

function parquet() {
  const S = 2048, [c, g] = cnv(S, S);
  const pw = S / 8, ph = S / 2;
  for (let col = 0; col < 8; col++) for (let row = -1; row < 3; row++) {
    const off = (col % 2) * ph * 0.5;
    const y = row * ph + off;
    const b = 112 + Math.random() * 34;
    g.fillStyle = `rgb(${b},${b * 0.72},${b * 0.5})`;
    g.fillRect(col * pw, y, pw, ph);
    for (let i = 0; i < 60; i++) {
      const x = col * pw + Math.random() * pw;
      g.strokeStyle = `rgba(${Math.random() < .5 ? '70,40,20' : '220,180,140'},${0.05 + Math.random() * 0.1})`;
      g.lineWidth = 0.6 + Math.random() * 2.2;
      g.beginPath(); g.moveTo(x, y);
      for (let yy = 0; yy <= ph; yy += 32) g.lineTo(x + Math.sin((yy + i * 40) * 0.01) * 3, y + yy);
      g.stroke();
    }
    g.fillStyle = 'rgba(40,24,12,.55)'; g.fillRect(col * pw, y, 2, ph); g.fillRect(col * pw, y, pw, 2);
  }
  noise(g, S, S, 10);
  return c;
}
function grainCanvas(base, amt, blobs) {
  const [c, g] = cnv(1024, 1024);
  g.fillStyle = base; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < blobs; i++) { g.fillStyle = `rgba(${Math.random() < .5 ? '0,0,0' : '255,255,255'},${Math.random() * 0.012})`; g.beginPath(); g.arc(Math.random() * 1024, Math.random() * 1024, 6 + Math.random() * 60, 0, 7); g.fill(); }
  noise(g, 1024, 1024, amt);
  return c;
}
function woodCanvas(rgb) {
  const [c, g] = cnv(1024, 1024);
  g.fillStyle = `rgb(${rgb})`; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 220; i++) {
    const y = Math.random() * 1024;
    g.strokeStyle = `rgba(${Math.random() < .6 ? '20,10,4' : '255,230,200'},${0.03 + Math.random() * 0.08})`;
    g.lineWidth = 0.5 + Math.random() * 2.5;
    g.beginPath(); g.moveTo(0, y);
    for (let x = 0; x <= 1024; x += 32) g.lineTo(x, y + Math.sin(x * 0.006 + i) * 4);
    g.stroke();
  }
  noise(g, 1024, 1024, 8);
  return c;
}

/* world-space box UVs so procedural textures look right whatever the model's UVs were */
function boxUV(mesh, scale) {
  const geo = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
  mesh.updateMatrixWorld(true);
  const pos = geo.attributes.position, nrm = geo.attributes.normal;
  const uv = new Float32Array(pos.count * 2);
  const p = new THREE.Vector3(), n = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(mesh.matrixWorld);
  for (let i = 0; i < pos.count; i++) {
    p.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
    n.fromBufferAttribute(nrm, i).applyMatrix3(nm);
    const ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z);
    let u, v;
    if (ay >= ax && ay >= az) { u = p.x; v = p.z; } else if (ax >= az) { u = p.z; v = p.y; } else { u = p.x; v = p.y; }
    uv[i * 2] = u * scale; uv[i * 2 + 1] = v * scale;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  mesh.geometry = geo;
}

/* ---------- the real desktop, living on the laptop screen ---------- */
// The CSS scene is scaled so 1 CSS px ≈ 1 world unit: the browser rasterises the desktop at its real
// size (sharp text, no blurry upscaling), and a growing "window" box replaces clip-path (Safari-safe).
const lid = { box: null, off: null, mac: null, obj: null, bw: 1, bh: 1, W: 1, H: 1, k: 0, F: 1 };
let cssRenderer, cssScene, cssCam;
/* Adapt the laptop to the viewer's screen: the display always has the browser window's proportions,
   so the desktop fills it edge to edge and the last frame of the fly-in is pixel-identical to the site. */
function fitLaptop() {
  if (!laptop || !lidHinge) return;
  const A0 = SCR0.w / SCR0.h, a = innerWidth / innerHeight;
  let sx, k;
  if (a >= A0) { sx = a / A0; k = 1; }
  else { sx = Math.max(0.72, a / A0); k = (A0 * sx) / a; }
  laptop.scale.x = sx;
  if (baseGroup) baseGroup.scale.z = k;
  lidHinge.position.z = PIV_Z * k;
  lidHinge.scale.y = k;
  SCR.w = SCR0.w * sx; SCR.h = SCR0.h * k;
  if (keys) keys.draw(k);
  if (props) props.place(laptop.position.x, laptop.position.z, 0.158 * sx, laptop.position.y, CFG.laptopYaw + Math.PI / 2);
  placeStart();
}
function layoutLid() {
  if (!lid.box) return;
  const W = innerWidth, H = innerHeight;
  lid.W = W; lid.H = H;
  // the whole desktop (real viewport size) must fit INSIDE the laptop screen: contain, never crop
  fitLaptop();
  lid.F = Math.max(W / SCR.w, H / SCR.h);
  lid.bw = W; lid.bh = H;
  Object.assign(lid.box.style, { width: W + 'px', height: H + 'px' });
  if (lid.mac && lid.mac.parentNode === lid.box) Object.assign(lid.mac.style, { position: 'absolute', inset: 'auto', left: '0', top: '0', width: W + 'px', height: H + 'px', margin: '0' });
  Object.assign(lid.off.style, { width: W + 'px', height: H + 'px', inset: 'auto', left: '0', top: '0' });
}
function applyClip() {}
const _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _n = new THREE.Vector3(), _c = new THREE.Vector3();
function syncCss() {
  if (!cssRenderer || !lid.obj || !laptopScreen) return;
  laptop.updateMatrixWorld(true);
  laptopScreen.matrixWorld.decompose(_p, _q, _s);
  // orientation without the non-uniform scale: laptop yaw * hinge angle * screen tilt
  _q.copy(laptop.quaternion).multiply(lidHinge.quaternion).multiply(laptopScreen.quaternion);
  _n.set(0, 0, 1).applyQuaternion(_q);
  const F = lid.F;
  lid.obj.position.copy(_p).multiplyScalar(F);
  lid.obj.quaternion.copy(_q);
  lid.obj.scale.setScalar(1);
  cssCam.fov = camera.fov; cssCam.aspect = camera.aspect; cssCam.near = camera.near * F; cssCam.far = camera.far * F; cssCam.updateProjectionMatrix();
  cssCam.position.copy(camera.position).multiplyScalar(F); cssCam.quaternion.copy(camera.quaternion); cssCam.updateMatrixWorld(true);
  _c.copy(camera.position).sub(_p);
  const show = _n.dot(_c) > 0.002 && Math.abs(lidHinge.rotation.x - LID_CLOSED) > 0.12;
  if (lid.box.style.visibility !== (show ? '' : 'hidden')) lid.box.style.visibility = show ? '' : 'hidden';
  cssRenderer.render(cssScene, cssCam);
}
export function mountScreen(container, offEl) {
  cssRenderer = new CSS3DRenderer();
  Object.assign(cssRenderer.domElement.style, { position: 'absolute', inset: '0', pointerEvents: 'none', zIndex: '1' });
  container.insertBefore(cssRenderer.domElement, container.querySelector('.vig'));
  cssScene = new THREE.Scene(); cssCam = new THREE.PerspectiveCamera();
  lid.box = document.createElement('div');
  Object.assign(lid.box.style, { position: 'relative', overflow: 'hidden', backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden', background: '#000', isolation: 'isolate' });
  lid.off = offEl; offEl.style.position = 'absolute';
  lid.box.append(offEl);
  lid.obj = new CSS3DObject(lid.box);
  cssScene.add(lid.obj);
  cssRenderer.setSize(innerWidth, innerHeight);
  layoutLid();
}
export function attachMac(mac, full) {
  lid.mac = mac; lid.k = full ? 1 : 0;
  lid.box.prepend(mac);
  layoutLid();
  if (cssRenderer) cssRenderer.domElement.style.visibility = '';
}
export function detachMac(mac) {
  document.body.append(mac);
  ['position', 'inset', 'width', 'height', 'left', 'top', 'margin'].forEach(k => (mac.style[k] = ''));
  if (cssRenderer) cssRenderer.domElement.style.visibility = 'hidden';
}
export function wake(on) { wakeTarget = on ? 1 : 0; if (lid.off) lid.off.classList.toggle('awake', on); }

/* ---------- camera ---------- */
const START = new THREE.Vector3(...CFG.start);
const LOOK0 = new THREE.Vector3(...CFG.look);
function placeStart() {}
const curLook = LOOK0.clone();
const screenCenter = new THREE.Vector3(), screenNormal = new THREE.Vector3();
let mode = 'idle', anim = null, running = false;
const mouse = { x: 0, y: 0 };
/* look-around: the cursor (and a drag, on touch too) turns the head; the camera stays where you stand */
const look = { yaw: 0, pitch: 0, dYaw: 0, dPitch: 0, down: null, moved: 0, dragged: false };
const _dir = new THREE.Vector3(), _rt = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0);
let introP = 1, hidden = false; const _back = new THREE.Vector3(), _tmpUp = new THREE.Vector3();
/* scroll intro hooks: p = 0 (pulled back) .. 1 (resting view); hidden skips rendering while the page covers the room */
export function setIntro(p) { introP = Math.max(0, Math.min(1, p)); }
export function setHidden(h) { hidden = !!h; }
export function consumeDrag() { const d = look.dragged; look.dragged = false; return d; }
function screenPose() { laptop.updateMatrixWorld(true); laptopScreen.getWorldPosition(screenCenter); screenNormal.set(0, 0, 1).applyQuaternion(new THREE.Quaternion().copy(laptop.quaternion).multiply(lidHinge.quaternion).multiply(laptopScreen.quaternion)).normalize(); }
function fitDist() { return (lid.H / lid.F / 2) / Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2); }
const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false); composer.setSize(w, h);
  if (cssRenderer) cssRenderer.setSize(w, h);
  camera.aspect = w / h; camera.fov = camera.userData.fov0 = w / h < 0.8 ? 66 : 48; camera.updateProjectionMatrix();
  layoutLid();
  if (mode === 'inside') { screenPose(); camera.position.copy(screenCenter).addScaledVector(screenNormal, fitDist()); camera.lookAt(screenCenter); composer.render(); syncCss(); }
}

const T0 = performance.now(); let last = T0;
/* keep it smooth on slower machines: if frames run long, render fewer pixels, then drop the AO pass */
const perf = { prev: 0, sum: 0, n: 0, level: 0 };
function adapt(now) {
  const d = perf.prev ? now - perf.prev : 16; perf.prev = now;
  if (d > 200) return; // tab switch / first frame
  perf.sum += d; perf.n++;
  if (perf.n < 45) return;
  const avg = perf.sum / perf.n; perf.sum = 0; perf.n = 0;
  if (avg < 21 || mode !== 'idle') return;
  const pr = renderer.getPixelRatio();
  if (pr > 1.01) { const np = Math.max(1, pr - 0.25); renderer.setPixelRatio(np); composer.setPixelRatio(np); resize(); }
  else if (gtao && gtao.enabled !== null && perf.level === 0) { perf.level = 1; gtao.blendIntensity = 0; composer.removePass(gtao); gtao = null; }
}
let ticking = false;
function startLoop() { running = true; if (!ticking) { ticking = true; gsap.ticker.add(loop); } }
function loop() {
  if (!running) { gsap.ticker.remove(loop); ticking = false; return; }
  const now = performance.now(), t = (now - T0) / 1000, dt = Math.min(0.05, (now - last) / 1000); last = now;
  let flyP = 0;
  if (anim) {
    const ms = Math.min(anim.total, anim.ms); // anim.ms is tweened by GSAP
    flyP = anim.step(anim.dir > 0 ? ms : anim.total - ms);
    if (ms >= anim.total) { const d = anim.done; anim = null; renderer.shadowMap.needsUpdate = true; d(); }
  } else if (mode === 'idle' && CFG.lookAround) {
    const k = Math.min(1, dt * 4);
    const ty = -(look.touch ? 0 : mouse.x) * CFG.lookAround.yaw + look.dYaw, tp = -(look.touch ? 0 : mouse.y) * CFG.lookAround.pitch + look.dPitch;
    look.yaw += (ty - look.yaw) * k; look.pitch += (tp - look.pitch) * k;
    camera.position.set(START.x + Math.sin(t * 0.13) * 0.025, START.y + Math.sin(t * 0.19) * 0.012, START.z + Math.cos(t * 0.11) * 0.02);
    _dir.copy(LOOK0).sub(START); const dist = _dir.length(); _dir.normalize();
    _dir.applyAxisAngle(_up, look.yaw); _rt.crossVectors(_dir, _up).normalize(); _dir.applyAxisAngle(_rt, look.pitch);
    curLook.copy(camera.position).addScaledVector(_dir, dist);
    if (introP < 1) { // scroll intro: start pulled back and higher, glide in as the page reveals the room
      const e = 1 - Math.pow(1 - introP, 3), q = 1 - e;
      _back.copy(START).sub(LOOK0).setY(0).normalize();
      camera.position.addScaledVector(_back, q * 1.5).add(_tmpUp.set(0, q * 0.42, 0));
      _rt.crossVectors(_back, _up).normalize(); camera.position.addScaledVector(_rt, q * 0.3);
    }
    // a wider lens while far away that narrows as we glide in: reads as falling into the room
    { const f = (camera.userData.fov0 ?? 48) + (introP < 1 ? (1 - (1 - Math.pow(1 - introP, 3))) * 16 : 0); if (Math.abs(camera.fov - f) > 0.01) { camera.fov = f; camera.updateProjectionMatrix(); } }
  } else if (mode === 'idle') {
    let tx, ty, tz;
    if (CFG.sway) { const R = CFG.sway.right, D = CFG.sway.depth, a = Math.sin(t * 0.13) * 0.06 + mouse.x * 0.14, d = Math.cos(t * 0.13) * 0.05;
      tx = START.x + R[0] * a + D[0] * d; tz = START.z + R[2] * a + D[2] * d; ty = START.y + Math.sin(t * 0.19) * 0.03 - mouse.y * 0.08; }
    else { tx = START.x + Math.sin(t * 0.13) * 0.08 + mouse.x * 0.16; ty = START.y + Math.sin(t * 0.19) * 0.03 - mouse.y * 0.08; tz = START.z + Math.cos(t * 0.13) * 0.06; }
    camera.position.x += (tx - camera.position.x) * 0.04; camera.position.y += (ty - camera.position.y) * 0.04; camera.position.z += (tz - camera.position.z) * 0.04;
  }
  if (props && props.update(dt)) renderer.shadowMap.needsUpdate = true;
  wakeT += (wakeTarget - wakeT) * Math.min(1, dt * 5);
  rectLight.intensity = 2.5 * wakeT;
  // depth precision: a deep near plane in the room (no z-fight shimmer on the ceiling), a shallow one only while flying into the screen
  { const id = mode === 'idle', nr = id ? 0.15 : 0.01, fr = id ? 30 : 60; if (camera.near !== nr || camera.far !== fr) { camera.near = nr; camera.far = fr; camera.updateProjectionMatrix(); } }
  camera.lookAt(curLook);
  bloom.strength = (CFG.bloom ?? 0.3) * (1 - flyP * 0.8);
  if (gtao) { const want = mode === 'idle' && introP >= 1 ? 0.9 : 0; gtao.blendIntensity += (want - gtao.blendIntensity) * Math.min(1, dt * 8); gtao.enabled = gtao.blendIntensity > 0.02; }
  grade.uniforms.uVig.value = 1 - flyP * 0.85; grade.uniforms.uTime.value = t;
  if (hidden && mode === 'idle') return;
  adapt(now);
  composer.render();
  syncCss();
  listeners.forEach(f => f());
  if (mode === 'inside') running = false;
}

/* ---------- materials: the model's own textures + tuned surfaces ---------- */
function roomMaterial(name, base) {
  const n = name.toLowerCase();
  const map = base.map || null, emap = base.emissiveMap || null, nmap = base.normalMap || null;
  if (map) map.anisotropy = 8;
  const std = (o) => new THREE.MeshStandardMaterial(Object.assign({ map, normalMap: nmap, roughness: 0.75, metalness: 0, color: map ? '#ffffff' : (base.color || '#cccccc') }, o));
  const phys = (o) => new THREE.MeshPhysicalMaterial(Object.assign({ map, normalMap: nmap, roughness: 0.6, metalness: 0, color: map ? '#ffffff' : (base.color || '#cccccc') }, o));
  if (n === 'devor') return std({ color: '#efe9e1', roughness: 0.93 });
  if (n === 'patalok') return std({ color: '#f4f1ec', roughness: 0.95 });
  if (n.startsWith('dub_sumerki')) return phys({ roughness: 0.42, clearcoat: 0.3, clearcoatRoughness: 0.35 });
  if (n.startsWith('montenegro') || n === 'pianca_ala_wood' || n === 'material #2' || n === 'material #116' || n === 'material #4') return phys({ roughness: 0.38, clearcoat: 0.4, clearcoatRoughness: 0.25 });
  if (n === 'wkaf') return std({ color: '#ebe7e1', roughness: 0.5 });
  if (n === 'panel' || n === '07 - coronamtl') return std({ color: '#3a3836', roughness: 0.85 });
  if (n.startsWith('plastkwood') || n === 'plastkcolor') return std({ roughness: 0.45 });
  if (n === 'glass') return phys({ map: null, color: '#d8e6ee', transparent: true, opacity: 0.1, roughness: 0.02, envMapIntensity: 2, depthWrite: false });
  if (n === 'alumin' || n === 'hrom' || n.includes('chrom') || n === 'steel' || n === 'metal' || n === 'iron clean' || n === 'sliv') return std({ color: map ? '#ffffff' : '#b9bcc0', metalness: 1, roughness: 0.28 });
  if (n === 'gold') return std({ color: '#c9a25a', metalness: 1, roughness: 0.3 });
  if (n.startsWith('leather')) return phys({ roughness: 0.5, sheen: 0.2 });
  if (n.startsWith('ribbon_material') || n === 'material #152') return phys({ roughness: 0.95, sheen: 0.7, sheenColor: '#ffffff', sheenRoughness: 0.8 });
  if (n.startsWith('book') || n.startsWith('material #2765') || n === 'material #43' || n === 'material #50' || n === 'material #199' || n === 'material #211') return std({ roughness: 0.8 });
  if (n.startsWith('tatlin') || n === 'metall black' || n === 'plastic black' || n === 'heisuliao') return std({ map: null, color: '#1c1c1d', roughness: 0.45, metalness: 0.4 });
  if (n === 'led displei') return new THREE.MeshBasicMaterial({ map: emap || map, toneMapped: false });
  if (n === 'material #2147483605') return phys({ color: '#d9d2c7', roughness: 0.9, sheen: 0.6, sheenColor: '#ffffff' });
  if (base.transparent && base.opacity < 0.6) return phys({ map: null, color: '#cfdde6', transparent: true, opacity: 0.15, roughness: 0.03, depthWrite: false });
  const m = std({ roughness: 0.7 });
  if (!map && base.color && base.color.getHex() === 0x808080) m.color.set('#d9d4cc');
  return m;
}

/* ---------- public API ---------- */
export function init(canvas, wallpaperUrl, onProgress) {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, HQ ? (CFG.dpr || 1.5) : 1.25));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = CFG.exposure;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
  RectAreaLightUniformsLib.init();
  scene = new THREE.Scene(); scene.background = new THREE.Color(CFG.bg); 
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = CFG.env;
  camera = new THREE.PerspectiveCamera(48, 1, 0.01, 60);
  camera.position.copy(START); camera.lookAt(curLook);

  CFG.lights(scene);
  if (small) scene.traverse(o => { if (o.isLight && o.castShadow && o.shadow.mapSize.x > 2048) o.shadow.mapSize.set(2048, 2048); });

  // post
  const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
  composer = new EffectComposer(renderer, rt);
  composer.addPass(new RenderPass(scene, camera));
  if (CFG.ao && HQ) {
    gtao = new GTAOPass(scene, camera, 512, 512);
    gtao.updateGtaoMaterial({ radius: 0.35, distanceExponent: 1.5, thickness: 1.2, scale: 1, samples: 12 });
    gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 12 });
    gtao.blendIntensity = 0.9; composer.addPass(gtao);
  }
  bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.3, 0.5, 0.95); composer.addPass(bloom);
  composer.addPass(new OutputPass());
  grade = new ShaderPass({ uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uVig: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'uniform sampler2D tDiffuse; uniform float uTime; uniform float uVig; varying vec2 vUv; float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);} void main(){ vec2 c=vUv-.5; float r=dot(c,c); vec3 col=texture2D(tDiffuse,vUv).rgb; col*=mix(1.,smoothstep(.95,.15,r*1.5),.45*uVig); col+=(h(vUv*900.+uTime)-.5)*.02*uVig; gl_FragColor=vec4(col,1.); }' });
  composer.addPass(grade);

  addEventListener('resize', resize);
  addEventListener('pointermove', e => {
    if (e.pointerType !== 'touch') { mouse.x = e.clientX / innerWidth * 2 - 1; mouse.y = e.clientY / innerHeight * 2 - 1; look.touch = false; } else look.touch = true;
    if (look.down && CFG.lookAround && mode === 'idle') {
      const dx = e.clientX - look.down[0], dy = e.clientY - look.down[1]; look.down = [e.clientX, e.clientY]; look.moved += Math.abs(dx) + Math.abs(dy);
      const L = CFG.lookAround; look.dYaw = Math.max(-L.dragYaw, Math.min(L.dragYaw, look.dYaw + dx * 0.0035)); look.dPitch = Math.max(-L.dragPitch, Math.min(L.dragPitch, look.dPitch + dy * 0.0025));
      if (look.moved > 8) look.dragged = true;
    }
  });
  canvas.parentElement.addEventListener('pointerdown', e => { if (mode === 'idle') { look.down = [e.clientX, e.clientY]; look.moved = 0; look.dragged = false; if (e.pointerType === 'touch') look.touch = true; } });
  addEventListener('pointerup', () => { look.down = null; });
  addEventListener('pointercancel', () => { look.down = null; });
  resize();

  const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
  const load = (key, url) => new Promise((res, rej) => {
    loader.load(url, res, e => { if (key === 'room' && onProgress && e.total) onProgress(e.loaded / e.total); }, rej);
  });

  return Promise.all([load('room', asset('models/room_tea.glb')), load('laptop', asset('models/laptop.glb'))]).then(([roomG, lapG]) => {
    const room = roomG.scene;
    room.traverse(o => {
      if (!o.isMesh) return;
      o.castShadow = true; o.receiveShadow = true;
      const swap = m => { const r = (CFG.material && CFG.material(m.name || '', m)) || roomMaterial(m.name || '', m); r.name = m.name || ''; return r; };
      o.material = Array.isArray(o.material) ? o.material.map(swap) : swap(o.material);
      const n = (Array.isArray(o.material) ? o.material[0] : o.material);
      if (n.transparent) o.castShadow = false;
      if (n.name === 't_ceiling') dropTwins(o.geometry);
    });
    scene.add(room);

    {
      laptop = lapG.scene;
      lidHinge = laptop.getObjectByName('hinge');
      // the display area of the lid (measured from the model's screen mesh)
      laptopScreen = new THREE.Object3D();
      laptopScreen.position.set(0, 0.10853, -0.015544); laptopScreen.rotation.x = -0.146717;
      lidHinge.add(laptopScreen);
      SCR.w = SCR0.w; SCR.h = SCR0.h;
      baseGroup = laptop.getObjectByName('base'); PIV_Z = lidHinge.position.z;
      laptop.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; if (o.material.map) o.material.map.anisotropy = 8; } });
      laptop.position.set(LAPTOP_AT.x, DESK.top, LAPTOP_AT.z);
      laptop.rotation.y = CFG.laptopYaw + (CFG.yawOff || 0);
      scene.add(laptop);
      fitLaptop();
      // find the closed angle: lid lying flat on the base
      {
        const shell = lidHinge.children.find(o => o.isMesh && /Laptop/.test(o.name)) || lidHinge;
        const bb = new THREE.Box3(); let best = 1e9;
        for (let a = 1.5; a <= 1.95; a += 0.002) {
          lidHinge.rotation.x = a; laptop.updateMatrixWorld(true); bb.setFromObject(shell, true);
          const h = bb.max.y - bb.min.y; if (h < best) { best = h; LID_CLOSED = a; }
        }
        lidHinge.rotation.x = LID_CLOSED; laptop.updateMatrixWorld(true);
        const baseShell = laptop.getObjectByName('base_Laptop');
        const top = new THREE.Box3().setFromObject(baseShell, true).max.y, low = new THREE.Box3().setFromObject(shell, true).min.y;
        LID_LIFT = Math.max(0, top - low + 0.0004);
        HINGE_Y = lidHinge.position.y;
        lidHinge.position.y = HINGE_Y + LID_LIFT;
      }
      laptop.traverse(o => { if (!o.isMesh) return; if (/Keys/.test(o.name)) { o.material.color.set('#2a2a2c'); o.material.roughness = 0.55; } if (/_Laptop$/.test(o.name)) { o.material.roughness = 0.62; o.material.envMapIntensity = 0.5; } });
      { const km = laptop.getObjectByName('base_Keys'); if (km) { try { keys = keyLegends(km); window.__keyRows = keys.rows; } catch (e) { console.warn(e); } } }
    }
    // drop onto the real desk surface
    room.updateMatrixWorld(true);
    const rc = new THREE.Raycaster(); rc.set(new THREE.Vector3(LAPTOP_AT.x, 1.6, LAPTOP_AT.z), new THREE.Vector3(0, -1, 0));
    const hit = rc.intersectObject(room, true).find(i => i.point.y < CFG.drop[1] && i.point.y > CFG.drop[0]);
    if (hit) laptop.position.y = hit.point.y + 0.0005;
    props = createProps(renderer); scene.add(props.group); fitLaptop(); camera.position.copy(START); curLook.copy(LOOK0);
    // light from the screen (real size)
    rectLight = new THREE.RectAreaLight('#d6e0ff', 0, SCR.w, SCR.h);
    laptopScreen.add(rectLight); rectLight.position.set(0, 0, 0.01); rectLight.lookAt(new THREE.Vector3(0, 0, 1).applyMatrix4(laptopScreen.matrixWorld));
    rectLight.rotation.set(0, Math.PI, 0); // emit towards the viewer (+z of the screen frame)

    layoutLid();
    renderer.shadowMap.needsUpdate = true;
    renderer.compile(scene, camera);
    startLoop();
  });
}
const TOTAL = 3700, A_END = 1700, B_START = 1150, WAKE_AT = 650;
const clamp01 = x => Math.max(0, Math.min(1, x));
function poseTargets() {
  const keep = lidHinge.rotation.x, keepY = lidHinge.position.y, keepZ = lidHinge.position.z, keepYaw = laptop.rotation.y; lidHinge.rotation.x = LID_OPEN; lidHinge.position.y = HINGE_Y; laptop.rotation.y = CFG.laptopYaw; screenPose(); lidHinge.rotation.x = keep; lidHinge.position.y = keepY; lidHinge.position.z = keepZ; laptop.rotation.y = keepYaw;
  return { center: screenCenter.clone(), normal: screenNormal.clone(), dEnd: fitDist() };
}
function makeTimeline(dir, onWake, done) {
  const P = poseTargets();
  const from = dir > 0 ? camera.position.clone() : START.clone();
  const look0 = dir > 0 ? curLook.clone() : LOOK0.clone();
  const end = P.center.clone().addScaledVector(P.normal, P.dEnd);
  const mid = from.clone().lerp(end, 0.12);
  const uMid = mid.clone().sub(P.center), dMid = uMid.length(); uMid.normalize();
  let woke = dir < 0;
  const u = new THREE.Vector3();
  return { dir, t0: performance.now(), total: dir > 0 ? TOTAL : 3000, done,
    step: rawMs => {
      const ms = dir > 0 ? rawMs : rawMs * TOTAL / 3000;
      const a = ease(clamp01(ms / A_END)), b = ease(clamp01((ms - B_START) / (TOTAL - B_START)));
      lidHinge.rotation.x = LID_CLOSED + (LID_OPEN - LID_CLOSED) * a;
      laptop.rotation.y = CFG.laptopYaw + (CFG.yawOff || 0) * (1 - a); // the laptop turns to face you as it opens
      lidHinge.position.y = HINGE_Y + LID_LIFT * (1 - Math.min(1, a * 4));
      if (dir > 0 && !woke && ms > WAKE_AT) { woke = true; onWake && onWake(true); }
      if (dir < 0 && woke && ms < 900) { woke = false; onWake && onWake(false); }
      if (b <= 0) camera.position.copy(from).lerp(mid, a);
      else {
        const d = Math.exp(Math.log(dMid) + (Math.log(P.dEnd) - Math.log(dMid)) * b);
        u.copy(uMid).lerp(P.normal, Math.min(1, b * 1.15)).normalize();
        camera.position.copy(P.center).addScaledVector(u, d);
      }
      curLook.copy(look0).lerp(P.center, Math.min(1, a * 0.5 + b * 0.8));
      lid.k = clamp01((b - 0.72) / 0.28); lid.k = lid.k * lid.k * (3 - 2 * lid.k); applyClip();
      return b;
    } };
}

/* the tea-room ceiling ships with a coplanar duplicate (the same triangle twice, one per side) over the soffit:
   both halves z-fight and shimmer as the camera sways. Drop every triangle that has a twin with the same corners. */
function dropTwins(g){
  const P = g.attributes.position, I = g.index, n = (I ? I.count : P.count) / 3, key = [], seen = new Map();
  const vk = i => [P.getX(i), P.getY(i), P.getZ(i)].map(x => Math.round(x * 1e4)).join(',');
  for (let t = 0; t < n; t++) {
    const k = [0, 1, 2].map(j => vk(I ? I.getX(t * 3 + j) : t * 3 + j)).sort().join('|');
    key.push(k); seen.set(k, (seen.get(k) || 0) + 1);
  }
  const keep = [];
  for (let t = 0; t < n; t++) if (seen.get(key[t]) === 1) for (let j = 0; j < 3; j++) keep.push(I ? I.getX(t * 3 + j) : t * 3 + j);
  if (keep.length !== n * 3) g.setIndex(keep);
}
/* the fly timelines run on a GSAP tween of their clock (linear: the curves inside step() carry the easing) */
function playAnim() { anim.ms = 0; anim.tw = gsap.to(anim, { ms: anim.total, duration: anim.total / 1000, ease: 'none' }); }
export function seekAnim(p) { if (anim && anim.tw) { anim.tw.pause(); anim.tw.progress(p); } }
export function flyIn(onWake) {
  return new Promise(res => {
    if (mode !== 'idle') return res();
    mode = 'flying'; look.down = null;
    anim = makeTimeline(1, onWake, () => { mode = 'inside'; res(); }); playAnim();
  });
}
export function flyOut(onWake) {
  return new Promise(res => {
    if (mode !== 'inside') return res();
    mode = 'leaving'; startLoop();
    look.yaw = look.pitch = look.dYaw = look.dPitch = 0;
    anim = makeTimeline(-1, onWake, () => { mode = 'idle'; res(); }); playAnim();
  });
}
/* screen-space point of the laptop screen (for the pulsing ring) */
export function screenPoint() {
  if (!laptop) return null;
  screenPose();
  const v = screenCenter.clone().project(camera);
  return { x: (v.x * 0.5 + 0.5) * innerWidth, y: (-v.y * 0.5 + 0.5) * innerHeight };
}
export function onFrame(f) { listeners.push(f); }
/* corner radius of the phone screen once it fills the viewport, in CSS px */
export function screenRadius() { return 0; }

/* what is under the pointer in the room: a desk prop id, 'laptop', or null */
// hover / click picking against bounding boxes (cheap) instead of every triangle of the laptop and props
const _rc = new THREE.Raycaster(), _ndc = new THREE.Vector2(), _hitP = new THREE.Vector3();
let hitBoxes = null, hitBoxesAt = 0;
function buildHitBoxes() {
  const map = new Map();
  props.group.traverse(o => { if (o.isMesh && o.userData.prop) { const id = o.userData.prop; if (!map.has(id)) map.set(id, new THREE.Box3()); map.get(id).expandByObject(o); } });
  hitBoxes = [...map].map(([id, box]) => ({ id, box }));
  hitBoxes.push({ id: 'laptop', box: new THREE.Box3().setFromObject(laptop) });
  hitBoxesAt = performance.now();
}
export function hit(x, y) {
  if (!props || mode !== 'idle') return null;
  if (!hitBoxes || performance.now() - hitBoxesAt > 400) buildHitBoxes(); // props lift on hover, so refresh now and then
  _rc.setFromCamera(_ndc.set(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1), camera);
  let best = null, bd = Infinity;
  for (const h of hitBoxes) { if (_rc.ray.intersectBox(h.box, _hitP)) { const d = _hitP.distanceToSquared(_rc.ray.origin); if (d < bd) { bd = d; best = h.id; } } }
  return best;
}
export function hoverProp(id) { if (props) props.hover(id); }
export function pokeProp(id) { if (props) props.poke(id); }
export function propLabel(id) { return props ? props.label(id) : ''; }
function debugView(pos, look, fov, near) { running = false; camera.fov = fov || 50; camera.near = near || camera.near; if (near) camera.far = 30; camera.updateProjectionMatrix(); camera.position.set(...pos); camera.lookAt(...look); composer.render(); }
const API = { kind: 'room', screenRadius, seekAnim, setIntro, setHidden, consumeDrag, hit, hoverProp, pokeProp, propLabel, init, flyIn, flyOut, screenPoint, onFrame, debugView, mountScreen, attachMac, detachMac, wake };
window.ROOM3D = API;
export default API;
