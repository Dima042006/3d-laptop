import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

/* A mirrorless camera, built from simple shapes. Its back screen shows a contact sheet of the series.
   drive(k): 0 = rises in, front three-quarter view (lens toward us) · 0.5 = we have turned around behind it ·
   1 = we're pressed up against the screen, which fills the view. */
export function createCamera(canvas, sheetCanvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; pm.dispose();
  const cam = new THREE.PerspectiveCamera(32, 1, 0.01, 50);

  const { group: g, screen } = buildCamera(sheetCanvas); scene.add(g);
  const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(2, 3, 3); scene.add(key);
  const rim = new THREE.DirectionalLight(0xffc6a0, 2.4); rim.position.set(-3, 1.5, -2.5); scene.add(rim);
  scene.add(new THREE.AmbientLight(0xffffff, 0.15));

  const resize = () => { const W = innerWidth, H = innerHeight; renderer.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); };
  resize(); addEventListener('resize', resize);

  const sm = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
  const _p = new THREE.Vector3(), _q = new THREE.Vector3();
  let mx = 0, my = 0;
  return {
    screen,
    pointer(x, y) { mx = x; my = y; },
    drive(k, t) {
      const rise = sm(k / 0.22), turn = sm((k - 0.18) / 0.5), push = sm((k - 0.66) / 0.34);
      g.position.set(0, -1.6 * (1 - rise) + Math.sin(t * 0.8) * 0.02 * (1 - push) + (cam.aspect < 1 ? 0.55 : 0.1) * (1 - push), 0);
      g.rotation.set(0.12 * (1 - push) + my * 0.05 * (1 - push), -0.55 + turn * (Math.PI + 0.55) + mx * 0.08 * (1 - push), -0.04 * (1 - turn));
      // the camera orbits with the object, then pushes in to the screen until it fills the frame
      const fit = (0.573 / 2) / Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * Math.max(1, (0.86 / 0.573) / cam.aspect) * 1.0;
      g.updateMatrixWorld(); screen.getWorldPosition(_p);
      const far = 4.2 * Math.max(1, 1.15 / cam.aspect), dist = far + (fit - far) * push;
      _q.set(_p.x * push, _p.y * push + 0.12 * (1 - push), dist + _p.z * push);
      cam.position.copy(_q); cam.lookAt(_p.x * push, _p.y * push, _p.z * push);
      renderer.render(scene, cam);
    },
    destroy() { removeEventListener('resize', resize); renderer.dispose(); renderer.forceContextLoss && renderer.forceContextLoss(); }
  };
}

/* the camera body on its own, for other scenes: { group, screen }. 1 unit ≈ 10 cm. */
export function buildCamera(sheetCanvas) {
  const body = new THREE.MeshPhysicalMaterial({ color: 0x141414, roughness: 0.62, metalness: 0.15, clearcoat: 0.25, clearcoatRoughness: 0.6 });
  const leather = new THREE.MeshStandardMaterial({ color: 0x0d0d0d, roughness: 0.9 });
  const metal = new THREE.MeshStandardMaterial({ color: 0x9c968f, roughness: 0.32, metalness: 1 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x0a0a0a, roughness: 0.45, metalness: 0.4 });
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x0c1018, roughness: 0.04, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 1.6 });
  const coat = new THREE.MeshPhysicalMaterial({ color: 0x3a1f5a, roughness: 0.1, metalness: 0.5, transparent: true, opacity: 0.55, clearcoat: 1 });
  const red = new THREE.MeshStandardMaterial({ color: 0xc1281e, roughness: 0.4 });

  const g = new THREE.Group();
  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); g.add(m); return m; };
  // body, grip and the viewfinder hump
  add(new RoundedBoxGeometry(1.34, 0.84, 0.4, 6, 0.08), body, 0, 0, 0);
  add(new RoundedBoxGeometry(1.28, 0.5, 0.405, 4, 0.04), leather, 0, -0.1, 0);
  add(new RoundedBoxGeometry(0.32, 0.86, 0.36, 6, 0.12), body, 0.54, -0.01, 0.12);
  add(new RoundedBoxGeometry(0.46, 0.26, 0.38, 6, 0.06), body, -0.06, 0.5, -0.01);
  add(new RoundedBoxGeometry(0.3, 0.16, 0.06, 4, 0.03), dark, -0.06, 0.52, -0.2);
  // dials and the shutter button
  const cyl = (r, h, s = 40) => new THREE.CylinderGeometry(r, r, h, s);
  add(cyl(0.11, 0.07), metal, -0.42, 0.455, 0); add(cyl(0.09, 0.07), metal, 0.3, 0.455, -0.04);
  add(cyl(0.055, 0.05), metal, 0.54, 0.45, 0.14); add(cyl(0.035, 0.03), red, 0.38, 0.44, 0.14);
  // the lens: mount, barrel with grip rings, front ring and glass
  const L = new THREE.Group(); L.position.set(-0.08, -0.02, 0.2); L.rotation.x = Math.PI / 2; g.add(L);
  const lens = (geo, mat, y) => { const m = new THREE.Mesh(geo, mat); m.position.y = y; L.add(m); return m; };
  lens(cyl(0.34, 0.05), metal, 0.03); lens(cyl(0.31, 0.22), dark, 0.17);
  for (let k = 0; k < 7; k++) lens(new THREE.TorusGeometry(0.312, 0.012, 8, 48), leather, 0.09 + k * 0.025).rotation.x = Math.PI / 2;
  lens(cyl(0.3, 0.2), body, 0.38); lens(cyl(0.315, 0.035), metal, 0.49);
  const gl = lens(new THREE.CircleGeometry(0.27, 48), glass, 0.508); gl.rotation.x = -Math.PI / 2;
  const cg = lens(new THREE.CircleGeometry(0.17, 48), coat, 0.5); cg.rotation.x = -Math.PI / 2;
  // the back: screen in a bezel, a few buttons
  const tex = new THREE.CanvasTexture(sheetCanvas); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const screenMat = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false });
  add(new RoundedBoxGeometry(0.92, 0.62, 0.03, 4, 0.02), dark, -0.12, -0.04, -0.205);
  const screen = add(new THREE.PlaneGeometry(0.86, 0.573), screenMat, -0.12, -0.04, -0.222, 0, Math.PI, 0);
  for (const [x, y] of [[0.46, 0.18], [0.46, 0.02], [0.46, -0.14], [0.46, -0.28]]) add(cyl(0.035, 0.03), dark, x, y, -0.21, Math.PI / 2);
  add(new THREE.TorusGeometry(0.07, 0.014, 8, 32), metal, 0.46, -0.06 + 0.0, -0.215);

  return { group: g, screen, tex };
}
