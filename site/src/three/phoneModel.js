import * as THREE from 'three';

/* A generic modern smartphone, built from code: rounded slab, titanium band, black glass, camera plate.
   The display always takes the viewer's screen proportions, so the last frame of the fly-in matches the site. */
export const PHN = { w: 0.082, d: 0.0083, bezel: 0.0026, r: 0.0128 };

export function buildPhone() {
  const root = new THREE.Group(), hinge = new THREE.Group(); hinge.name = 'hinge'; root.add(hinge);
  const mats = [
    new THREE.MeshPhysicalMaterial({ color: '#0d0e10', roughness: 0.22, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.08 }),
    new THREE.MeshStandardMaterial({ color: '#9a9ea6', roughness: 0.32, metalness: 0.9 })
  ];
  const body = new THREE.Mesh(new THREE.BufferGeometry(), mats); hinge.add(body);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshStandardMaterial({ color: '#000000', roughness: 0.22, metalness: 0, envMapIntensity: 0.35 }));
  hinge.add(screen);
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.0016), new THREE.MeshPhysicalMaterial({ color: '#16171a', roughness: 0.3, clearcoat: 1 }));
  const lensG = new THREE.CylinderGeometry(0.0055, 0.0055, 0.0018, 28), lensM = new THREE.MeshPhysicalMaterial({ color: '#050507', roughness: 0.05, metalness: 0.4, clearcoat: 1 });
  [[-0.0065, 0.0065], [-0.0065, -0.0065], [0.0068, 0]].forEach(([x, y]) => { const l = new THREE.Mesh(lensG, lensM); l.rotation.x = Math.PI / 2; l.position.set(x, y, -0.0017); plate.add(l); });
  hinge.add(plate);
  const btn = h => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.0007, h, 0.0026), mats[1]); hinge.add(m); return m; };
  const buttons = { pow: btn(0.016), volU: btn(0.011), volD: btn(0.011), act: btn(0.0065) };
  const screenAnchor = new THREE.Object3D(); hinge.add(screenAnchor);
  const phone = { root, hinge, body, screen, plate, buttons, screenAnchor, sh: 0, h: 0 };
  return phone;
}

const rrect = (w, h, r, y0 = 0) => {
  const s = new THREE.Shape();
  s.moveTo(-w / 2 + r, y0); s.lineTo(w / 2 - r, y0); s.quadraticCurveTo(w / 2, y0, w / 2, y0 + r); s.lineTo(w / 2, y0 + h - r); s.quadraticCurveTo(w / 2, y0 + h, w / 2 - r, y0 + h);
  s.lineTo(-w / 2 + r, y0 + h); s.quadraticCurveTo(-w / 2, y0 + h, -w / 2, y0 + h - r); s.lineTo(-w / 2, y0 + r); s.quadraticCurveTo(-w / 2, y0, -w / 2 + r, y0);
  return s;
};

/* rebuild the body for a display of height sh (width is fixed): the pivot (hinge origin) sits at the bottom edge */
export function shapePhone(p, sh) {
  p.sh = sh;
  const { w, d, bezel, r } = PHN, h = sh + 2 * bezel, b = 0.0006;
  p.h = h;
  const g = new THREE.ExtrudeGeometry(rrect(w - 2 * b, h - 2 * b, r - b), { depth: d - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 2, curveSegments: 16 });
  g.translate(0, b, -(d - 2 * b) / 2);
  p.body.geometry.dispose(); p.body.geometry = g;
  const sw = w - 2 * bezel;
  p.screen.geometry.dispose(); p.screen.geometry = new THREE.ShapeGeometry(rrect(sw, sh, r - bezel, -sh / 2), 16);
  p.screen.position.set(0, h / 2, d / 2 + 0.00012);
  p.plate.position.set(-w / 2 + 0.0205, h - 0.0205, -d / 2 - 0.0008);
  p.screenAnchor.position.set(0, h / 2, d / 2 + 0.0002);
  p.buttons.pow.position.set(w / 2 + 0.0001, h - 0.042, 0);
  p.buttons.act.position.set(-w / 2 - 0.0001, h - 0.026, 0);
  p.buttons.volU.position.set(-w / 2 - 0.0001, h - 0.039, 0);
  p.buttons.volD.position.set(-w / 2 - 0.0001, h - 0.053, 0);
  return { sw, sh };
}
