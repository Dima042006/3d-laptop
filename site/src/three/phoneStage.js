import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { CSS3DRenderer, CSS3DObject } from 'three/examples/jsm/renderers/CSS3DRenderer.js';
import { gsap } from '../lib/gsap.js';
import { PHN, buildPhone, shapePhone } from './phoneModel.js';

/* Phones and tablets: no room, just the phone floating on the page colour.
   Tap it: it straightens up, turns to you, wakes, and the camera flies into its screen (same seamless
   CSS3D hand-over as the laptop: the real iOS-style page is already on the glass). */

const BG = '#ecece4';
const POSE = { closed: { tilt: -0.92, yaw: 0.46, roll: -0.08 }, open: { tilt: 0, yaw: 0, roll: 0 } };
let renderer, scene, camera, phone, shadow, cssRenderer, cssScene, cssCam;
const SCR = { w: 0.0768, h: 0.16 };
const lid = { box: null, off: null, mac: null, obj: null, W: 1, H: 1, k: 0, F: 1 };
let mode = 'idle', anim = null, running = false, introP = 1, hidden = false, wakeT = 0, wakeTarget = 0;
const listeners = [];
const START = new THREE.Vector3(), LOOK = new THREE.Vector3(), curLook = new THREE.Vector3();
const spin = { v: 0, a: 0, down: null, moved: 0, dragged: false };

function fitPhone() {
  const sw = PHN.w - 2 * PHN.bezel, sh = sw / (innerWidth / innerHeight);
  if (Math.abs(sh - phone.sh) > 1e-6) shapePhone(phone, sh);
  SCR.w = sw; SCR.h = sh;
  // frame the phone so it takes ~58% of the screen height, a little above centre
  const h = phone.h, fov = THREE.MathUtils.degToRad(camera.fov), portrait = innerWidth < innerHeight;
  const dist = (h / (portrait ? 0.56 : 0.66) / 2) / Math.tan(fov / 2);
  LOOK.set(0, h * 0.46, 0);
  START.set(0, h * 0.5 + dist * 0.22, dist);
}
function layoutLid() {
  if (!lid.box) return;
  const W = innerWidth, H = innerHeight; lid.W = W; lid.H = H;
  if (phone) fitPhone();
  lid.F = Math.max(W / SCR.w, H / SCR.h);
  Object.assign(lid.box.style, { width: W + 'px', height: H + 'px' });
  if (lid.mac && lid.mac.parentNode === lid.box) Object.assign(lid.mac.style, { position: 'absolute', inset: 'auto', left: '0', top: '0', width: W + 'px', height: H + 'px', margin: '0' });
  Object.assign(lid.off.style, { width: W + 'px', height: H + 'px', inset: 'auto', left: '0', top: '0' });
}
const _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _n = new THREE.Vector3(), _c = new THREE.Vector3();
const center = new THREE.Vector3(), normal = new THREE.Vector3();
function screenQuat(out) { return out.copy(phone.root.quaternion).multiply(phone.hinge.quaternion); }
function screenPose() { phone.root.updateMatrixWorld(true); phone.screenAnchor.getWorldPosition(center); normal.set(0, 0, 1).applyQuaternion(screenQuat(new THREE.Quaternion())).normalize(); }
function syncCss() {
  if (!cssRenderer || !lid.obj) return;
  phone.root.updateMatrixWorld(true);
  phone.screenAnchor.matrixWorld.decompose(_p, _q, _s);
  screenQuat(_q); _n.set(0, 0, 1).applyQuaternion(_q);
  const F = lid.F;
  lid.obj.position.copy(_p).multiplyScalar(F); lid.obj.quaternion.copy(_q);
  lid.obj.scale.setScalar(1 - 0.018 * (1 - lid.k)); // a hair inside the glass, exactly full size at the end
  cssCam.fov = camera.fov; cssCam.aspect = camera.aspect; cssCam.near = camera.near * F; cssCam.far = camera.far * F; cssCam.updateProjectionMatrix();
  cssCam.position.copy(camera.position).multiplyScalar(F); cssCam.quaternion.copy(camera.quaternion); cssCam.updateMatrixWorld(true);
  _c.copy(camera.position).sub(_p);
  const show = _n.dot(_c) > 0.002 && wakeT > 0.02;
  if (lid.box.style.visibility !== (show ? '' : 'hidden')) lid.box.style.visibility = show ? '' : 'hidden';
  lid.box.style.opacity = Math.min(1, wakeT * 1.4).toFixed(3); // the screen lights up
  const r = ((PHN.r - PHN.bezel) * F).toFixed(2) + 'px';
  if (lid.box.dataset.r !== r) { lid.box.dataset.r = r; lid.box.style.borderRadius = r; lid.box.style.clipPath = `inset(0 round ${r})`; lid.box.style.webkitClipPath = `inset(0 round ${r})`; }
  lid.box.style.setProperty('--isl', (1 - lid.k).toFixed(3));
  cssRenderer.render(cssScene, cssCam);
}

export function mountScreen(container, offEl) {
  cssRenderer = new CSS3DRenderer();
  Object.assign(cssRenderer.domElement.style, { position: 'absolute', inset: '0', pointerEvents: 'none', zIndex: '1' });
  container.insertBefore(cssRenderer.domElement, container.querySelector('.vig'));
  cssScene = new THREE.Scene(); cssCam = new THREE.PerspectiveCamera();
  lid.box = document.createElement('div');
  Object.assign(lid.box.style, { position: 'relative', overflow: 'hidden', backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden', background: '#000', isolation: 'isolate' });
  lid.off = offEl; offEl.style.position = 'absolute'; lid.box.append(offEl);
  lid.obj = new CSS3DObject(lid.box); cssScene.add(lid.obj);
  cssRenderer.setSize(innerWidth, innerHeight);
}
export function attachMac(mac, full) { lid.mac = mac; lid.k = full ? 1 : 0; lid.box.prepend(mac); layoutLid(); if (cssRenderer) cssRenderer.domElement.style.visibility = ''; }
export function detachMac(mac) { document.body.append(mac); ['position', 'inset', 'width', 'height', 'left', 'top', 'margin'].forEach(k => (mac.style[k] = '')); if (cssRenderer) cssRenderer.domElement.style.visibility = 'hidden'; }
export function wake(on) { wakeTarget = on ? 1 : 0; if (lid.off) lid.off.classList.toggle('awake', on); }
export function setIntro(p) { introP = Math.max(0, Math.min(1, p)); }
export function setHidden(h) { hidden = !!h; }
export function consumeDrag() { const d = spin.dragged; spin.dragged = false; return d; }
const fitDist = () => (lid.H / lid.F / 2) / Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const clamp01 = x => Math.max(0, Math.min(1, x));

function setPose(a, t) {
  // a: 0 = resting (tilted back, turned away), 1 = upright and facing you
  const { closed: C, open: O } = POSE, f = mode === 'idle' ? 1 : 1 - a;
  phone.hinge.rotation.x = C.tilt + (O.tilt - C.tilt) * a;
  phone.root.rotation.y = C.yaw + (O.yaw - C.yaw) * a + spin.a * f + Math.sin(t * 0.6) * 0.05 * f;
  phone.root.rotation.z = C.roll + (O.roll - C.roll) * a;
  phone.root.position.y = Math.sin(t * 1.1) * 0.0035 * f + 0.006 * Math.sin(a * Math.PI);
}
function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false); if (cssRenderer) cssRenderer.setSize(w, h);
  camera.aspect = w / h; camera.fov = w / h < 0.8 ? 34 : 30; camera.updateProjectionMatrix();
  layoutLid();
  if (mode === 'inside') { setPose(1, 0); screenPose(); camera.position.copy(center).addScaledVector(normal, fitDist()); camera.lookAt(center); render(); }
}
function render() { renderer.render(scene, camera); syncCss(); }

const T0 = performance.now(); let last = T0, ticking = false;
function startLoop() { running = true; if (!ticking) { ticking = true; gsap.ticker.add(loop); } }
function loop() {
  if (!running) { gsap.ticker.remove(loop); ticking = false; return; }
  const now = performance.now(), t = (now - T0) / 1000, dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (anim) {
    const ms = Math.min(anim.total, anim.ms);
    anim.step(anim.dir > 0 ? ms : anim.total - ms, t);
    if (ms >= anim.total) { const d = anim.done; anim = null; d(); }
  } else if (mode === 'idle') {
    if (!spin.down) { spin.v *= Math.pow(0.9, dt * 60); spin.a += spin.v; spin.a += (0 - spin.a) * Math.min(1, dt * 1.6); }
    setPose(0, t);
    const q = 1 - (1 - Math.pow(1 - introP, 3));
    camera.position.copy(START).add(_c.set(0, q * 0.05, q * 0.18));
    curLook.copy(LOOK);
  }
  wakeT += (wakeTarget - wakeT) * Math.min(1, dt * 6);
  const lift = clamp01((phone.root.position.y + 0.004) / 0.012);
  shadow.material.opacity = 0.26 - 0.08 * lift; shadow.scale.setScalar(1 + 0.1 * lift);
  camera.lookAt(curLook);
  if (hidden && mode === 'idle') return;
  render();
  listeners.forEach(f => f());
  if (mode === 'inside') running = false;
}

export function init(canvas, _wall, onProgress) {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  scene = new THREE.Scene(); scene.background = new THREE.Color(BG);
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.9;
  camera = new THREE.PerspectiveCamera(34, 1, 0.01, 20);
  scene.add(new THREE.HemisphereLight('#ffffff', '#cfc8bc', 0.8));
  const key = new THREE.DirectionalLight('#fff4e6', 2.2); key.position.set(-0.4, 0.8, 0.6); scene.add(key);
  const rim = new THREE.DirectionalLight('#ffffff', 1.4); rim.position.set(0.5, 0.4, -0.6); scene.add(rim);
  phone = buildPhone(); scene.add(phone.root);
  // a soft contact shadow under the floating phone
  const sc = document.createElement('canvas'); sc.width = sc.height = 256; const g = sc.getContext('2d');
  const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, 'rgba(40,32,24,.9)'); gr.addColorStop(0.5, 'rgba(40,32,24,.35)'); gr.addColorStop(1, 'rgba(40,32,24,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  shadow = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.07), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false, toneMapped: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.set(0, -0.03, -0.03); scene.add(shadow);
  addEventListener('resize', resize);
  const el = canvas.parentElement;
  el.addEventListener('pointerdown', e => { if (mode === 'idle') { spin.down = e.clientX; spin.moved = 0; spin.dragged = false; } });
  addEventListener('pointermove', e => { if (spin.down == null || mode !== 'idle') return; const dx = e.clientX - spin.down; spin.down = e.clientX; spin.moved += Math.abs(dx); spin.v = dx * 0.004; spin.a += dx * 0.006; if (spin.moved > 10) spin.dragged = true; });
  const up = () => { spin.down = null; }; addEventListener('pointerup', up); addEventListener('pointercancel', up);
  resize();
  camera.position.copy(START); curLook.copy(LOOK);
  onProgress && onProgress(1);
  renderer.compile(scene, camera);
  startLoop();
  return Promise.resolve();
}

const TOTAL = 3400, A_END = 1500, B_START = 1000, WAKE_AT = 350;
function makeTimeline(dir, onWake, done) {
  // end pose: upright and facing you
  const keep = [phone.hinge.rotation.x, phone.root.rotation.y, phone.root.rotation.z, phone.root.position.y];
  setPose(1, 0); screenPose();
  const P = { center: center.clone(), normal: normal.clone(), dEnd: fitDist() };
  [phone.hinge.rotation.x, phone.root.rotation.y, phone.root.rotation.z, phone.root.position.y] = keep;
  const from = dir > 0 ? camera.position.clone() : START.clone(), look0 = dir > 0 ? curLook.clone() : LOOK.clone();
  const end = P.center.clone().addScaledVector(P.normal, P.dEnd), mid = from.clone().lerp(end, 0.1);
  const uMid = mid.clone().sub(P.center), dMid = uMid.length(); uMid.normalize();
  const spin0 = spin.a; let woke = dir < 0; const u = new THREE.Vector3();
  return { dir, total: dir > 0 ? TOTAL : 2800, done, step: (rawMs, t) => {
    const ms = dir > 0 ? rawMs : rawMs * TOTAL / 2800;
    const a = ease(clamp01(ms / A_END)), b = ease(clamp01((ms - B_START) / (TOTAL - B_START)));
    spin.a = spin0 * (1 - a);
    setPose(a, t);
    if (dir > 0 && !woke && ms > WAKE_AT) { woke = true; onWake && onWake(true); }
    if (dir < 0 && woke && ms < 700) { woke = false; onWake && onWake(false); }
    if (b <= 0) camera.position.copy(from).lerp(mid, a);
    else {
      const d = Math.exp(Math.log(dMid) + (Math.log(P.dEnd) - Math.log(dMid)) * b);
      u.copy(uMid).lerp(P.normal, Math.min(1, b * 1.15)).normalize();
      camera.position.copy(P.center).addScaledVector(u, d);
    }
    curLook.copy(look0).lerp(P.center, Math.min(1, a * 0.6 + b * 0.8));
    lid.k = clamp01((b - 0.72) / 0.28); lid.k = lid.k * lid.k * (3 - 2 * lid.k);
  } };
}
function playAnim() { anim.ms = 0; anim.tw = gsap.to(anim, { ms: anim.total, duration: anim.total / 1000, ease: 'none' }); }
export function seekAnim(p) { if (anim && anim.tw) { anim.tw.pause(); anim.tw.progress(p); } }
export function flyIn(onWake) {
  return new Promise(res => { if (mode !== 'idle') return res(); mode = 'flying'; spin.down = null; anim = makeTimeline(1, onWake, () => { mode = 'inside'; res(); }); playAnim(); });
}
export function flyOut(onWake) {
  return new Promise(res => { if (mode !== 'inside') return res(); mode = 'leaving'; spin.a = 0; startLoop(); anim = makeTimeline(-1, onWake, () => { mode = 'idle'; res(); }); playAnim(); });
}
export function screenPoint() {
  if (!phone) return null; screenPose();
  const v = center.clone().project(camera);
  return { x: (v.x * 0.5 + 0.5) * innerWidth, y: (-v.y * 0.5 + 0.5) * innerHeight };
}
export function onFrame(f) { listeners.push(f); }
export function screenRadius() { return (PHN.r - PHN.bezel) / (PHN.w - 2 * PHN.bezel) * innerWidth; }
export function hit(x, y) {
  if (!phone || mode !== 'idle') return null;
  const rc = new THREE.Raycaster(); rc.setFromCamera(new THREE.Vector2(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1), camera);
  return rc.intersectObject(phone.root, true).length ? 'laptop' : null;
}
const noop = () => {};
const API = { kind: 'phone', init, flyIn, flyOut, seekAnim, setIntro, setHidden, consumeDrag, hit, hoverProp: noop, pokeProp: noop, propLabel: () => '', screenPoint, onFrame, screenRadius, mountScreen, attachMac, detachMac, wake };
window.ROOM3D = API;
export default API;
