import * as THREE from 'three';
/* Tea room: laptop on the tea tray in front of the chair, city at dusk behind the window */
export default {
  name: 'tea',
  laptopAt: { x: 22.62, z: -7.62 }, laptopYaw: Math.PI, yawOff: 5 * Math.PI / 180, drop: [0.6, 1.3], deskTop: 0.713,
  // seated in the chair behind the table: eyes ~1.18 m, the laptop right ahead, the window to the right
  start: [22.62, 1.0, -8.4], look: [22.62, 0.8, -7.2],
  // phones: the smartphone on the tray is smaller, so sit a little closer and look further down
  phone: { start: [22.62, 1.06, -8.02], look: [22.62, 0.7, -7.53] },
  bg: '#2a1f18', exposure: 0.82, env: 0.25, bloom: 0.28, ao: true, dpr: 1.75,
  lookAround: { yaw: 0.25, pitch: 0.1, dragYaw: 1.4, dragPitch: 0.35 },
  sway: null,
  lights(scene) {
    // golden hour: low warm sun through the west window, warm 2700K pendants, amber bounce
    scene.add(new THREE.HemisphereLight('#ffdcb8', '#4a3122', 0.28));
    const sun = new THREE.DirectionalLight('#ffad6b', 1.5); sun.position.set(15.8, 3.1, -9.6); sun.target.position.set(23.2, 0.2, -6.6);
    sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.radius = 4;
    Object.assign(sun.shadow.camera, { left: -4.5, right: 4.5, top: 3.5, bottom: -3.5, near: 2, far: 16 }); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.04;
    scene.add(sun, sun.target);
    const win = new THREE.RectAreaLight('#ffc792', 1.4, 3.3, 2.3); win.position.set(19.95, 1.35, -7.42); win.lookAt(25, 1.2, -7.42); scene.add(win);
    for (const p of [[21.96, 1.6, -7.53], [22.41, 1.8, -7.64]]) { const l = new THREE.PointLight('#ffae5c', 1.1, 3.8, 2); l.position.set(...p); scene.add(l); }
    const spot = new THREE.SpotLight('#ffbf80', 1.6, 4, 0.55, 0.8, 1.8); spot.position.set(22.99, 1.75, -7.63); spot.target.position.set(22.7, 0.7, -7.6);
    spot.castShadow = true; spot.shadow.mapSize.set(2048, 2048); spot.shadow.bias = -0.0015; spot.shadow.normalBias = 0.035; spot.shadow.camera.near = 0.2; scene.add(spot, spot.target);
    const ceil = new THREE.PointLight('#ffcf9a', 0.7, 7, 2); ceil.position.set(23.6, 2.6, -6.4); scene.add(ceil);
    const niche = new THREE.PointLight('#ffb66e', 0.6, 2.2, 2); niche.position.set(22.72, 2.2, -6.06); scene.add(niche);
  },
  material(name, base) {
    if (!name.startsWith('t_')) return null;
    const m = base;
    if (name === 't_glow') { m.emissive = new THREE.Color('#ffb870'); m.emissiveIntensity = 2; return m; }
    if (m.emissive) m.emissive.set(0x000000);
    if (m.map) m.map.anisotropy = 8;
    if (name === 't_city') { m.toneMapped = false; m.color.set('#a8896f'); return m; }
    if (name === 't_glass') { m.transparent = true; m.opacity = 0.06; m.depthWrite = false; m.roughness = 0.15; m.envMapIntensity = 0.2; return m; }
    if (name === 't_walnut' || name === 't_tray') m.envMapIntensity = 0.8;
    if (name === 't_ceramic') { m.roughness = 0.45; m.color.set('#e2ddd4'); }
    if (name === 't_leaf' || name === 't_curtain') m.side = THREE.DoubleSide;
    return m;
  },
};
