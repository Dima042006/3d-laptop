import * as THREE from 'three';
import { gsap } from '../lib/gsap.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

/* Desk props: two notebooks, a pen and a pencil. Procedural, light, interactive. */
function canvasTex(w, h, draw, renderer) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy(); return t;
}
function grain(g, w, h, amt) { const id = g.getImageData(0, 0, w, h), d = id.data; for (let i = 0; i < d.length; i += 4) { const n = (Math.random() - 0.5) * amt; d[i] += n; d[i + 1] += n; d[i + 2] += n; } g.putImageData(id, 0, 0); }
function coverTex(renderer, base, ink, label, sub) {
  return canvasTex(512, 728, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h); grain(g, w, h, 14);
    g.fillStyle = ink; g.textAlign = 'left';
    g.font = '600 34px -apple-system, "SF Pro Display", "Helvetica Neue", Arial, sans-serif'; g.fillText(label, 44, h - 92);
    g.font = '400 22px -apple-system, "Helvetica Neue", Arial, sans-serif'; g.globalAlpha = 0.75; g.fillText(sub, 44, h - 54); g.globalAlpha = 1;
  }, renderer);
}
function pagesTex(renderer) {
  return canvasTex(256, 64, (g, w, h) => {
    g.fillStyle = '#efe9de'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 2) { g.fillStyle = `rgba(120,100,80,${0.05 + Math.random() * 0.08})`; g.fillRect(0, y, w, 1); }
  }, renderer);
}

function notebook(renderer, o) {
  const W = 0.148, D = 0.21, T = o.t || 0.013, c = 0.0016;
  const g = new THREE.Group();
  const coverMat = new THREE.MeshPhysicalMaterial({ map: coverTex(renderer, o.color, o.ink, o.label, o.sub), roughness: o.rough, sheen: 0.35, sheenRoughness: 0.7, sheenColor: '#ffffff' });
  const edgeMat = new THREE.MeshStandardMaterial({ color: o.color, roughness: o.rough });
  const pages = new THREE.MeshStandardMaterial({ map: pagesTex(renderer), roughness: 0.95 });
  const bottom = new THREE.Mesh(new RoundedBoxGeometry(W, c, D, 2, 0.0008), edgeMat); bottom.position.y = c / 2;
  const top = new THREE.Mesh(new RoundedBoxGeometry(W, c, D, 2, 0.0008), [edgeMat, edgeMat, coverMat, edgeMat, edgeMat, edgeMat]); top.position.y = T - c / 2;
  // RoundedBoxGeometry has no groups: give the top face the printed cover via a thin decal plane instead
  top.material = edgeMat;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.002, D - 0.002), coverMat); face.rotation.x = -Math.PI / 2; face.position.y = T + 0.00005;
  const block = new THREE.Mesh(new THREE.BoxGeometry(W - 0.004, T - 2 * c, D - 0.006), pages); block.position.set(0.001, T / 2, 0);
  const spine = new THREE.Mesh(new RoundedBoxGeometry(0.004, T, D, 2, 0.0015), edgeMat); spine.position.set(-W / 2 + 0.0015, T / 2, 0);
  g.add(bottom, top, face, block, spine);
  if (o.band) {
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.0045, T + 0.0012, D + 0.0012), new THREE.MeshStandardMaterial({ color: o.band, roughness: 0.6 }));
    band.position.set(W / 2 - 0.022, T / 2, 0); g.add(band);
  }
  if (o.ribbon) {
    const rb = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.0004, 0.03), new THREE.MeshStandardMaterial({ color: o.ribbon, roughness: 0.7 }));
    rb.position.set(0.02, 0.0002, D / 2 + 0.013); g.add(rb);
  }
  return g;
}

function pen(o) {
  const g = new THREE.Group();
  const L = o.len, R = o.r;
  const body = new THREE.MeshPhysicalMaterial({ color: o.color, roughness: o.rough, clearcoat: o.coat || 0, clearcoatRoughness: 0.3 });
  const metal = new THREE.MeshStandardMaterial({ color: o.metal || '#c9c6c0', metalness: 1, roughness: 0.25 });
  const seg = o.hex ? 6 : 24;
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(R, R, L, seg), body); barrel.rotation.z = Math.PI / 2;
  g.add(barrel);
  if (o.hex) {
    const wood = new THREE.MeshStandardMaterial({ color: '#d9b98a', roughness: 0.8 });
    const tipW = new THREE.Mesh(new THREE.ConeGeometry(R, 0.018, seg), wood); tipW.rotation.z = -Math.PI / 2; tipW.position.x = L / 2 + 0.009;
    const lead = new THREE.Mesh(new THREE.ConeGeometry(R * 0.32, 0.0058, 12), new THREE.MeshStandardMaterial({ color: '#2b2b2d', roughness: 0.4, metalness: 0.3 }));
    lead.rotation.z = -Math.PI / 2; lead.position.x = L / 2 + 0.0208;
    const fer = new THREE.Mesh(new THREE.CylinderGeometry(R * 1.04, R * 1.04, 0.009, 20), metal); fer.rotation.z = Math.PI / 2; fer.position.x = -L / 2 - 0.0045;
    const er = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.98, R * 0.98, 0.008, 20), new THREE.MeshStandardMaterial({ color: '#d98c8c', roughness: 0.9 })); er.rotation.z = Math.PI / 2; er.position.x = -L / 2 - 0.013;
    g.add(tipW, lead, fer, er);
  } else {
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.35, R, 0.016, 24), body); cone.rotation.z = -Math.PI / 2; cone.position.x = L / 2 + 0.008;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(R * 0.35, 0.004, 16), metal); tip.rotation.z = -Math.PI / 2; tip.position.x = L / 2 + 0.018;
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(R * 1.02, R * 1.02, 0.003, 24), metal); ring.rotation.z = Math.PI / 2; ring.position.x = -L / 2 + 0.04;
    const cap = new THREE.Mesh(new THREE.SphereGeometry(R, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), body); cap.rotation.z = Math.PI / 2; cap.position.x = -L / 2;
    const clip = new THREE.Mesh(new RoundedBoxGeometry(0.045, 0.0016, 0.003, 2, 0.0007), metal); clip.position.set(-L / 2 + 0.024, R + 0.001, 0);
    g.add(cone, tip, ring, cap, clip);
  }
  g.position.y = R;
  const w = new THREE.Group(); w.add(g); w.userData.radius = R; return w;
}

export function createProps(renderer) {
  const group = new THREE.Group(); group.name = 'props';
  const items = [
    { id: 'about', label: 'Notes · about', obj: notebook(renderer, { color: '#1d1e21', ink: '#8a8780', label: 'anastasia', sub: 'notes', rough: 0.55, band: '#c8643b', ribbon: '#c8643b' }) },
    { id: 'projects', label: 'Projects', obj: notebook(renderer, { color: '#b38c5f', ink: '#5a4026', label: 'projects', sub: '2023 — 2026', rough: 0.85, t: 0.009 }) },
    { id: 'pen', label: 'Pen', obj: pen({ len: 0.118, r: 0.0047, color: '#151517', rough: 0.35, coat: 0.6, metal: '#d6c7a6' }) },
    { id: 'pencil', label: 'Pencil', obj: pen({ len: 0.15, r: 0.0042, color: '#2b2f2c', rough: 0.6, hex: true }) },
  ];
  items.forEach(it => {
    it.obj.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; m.userData.prop = it.id; } });
    it.h = 0; it.target = 0; it.spin = -1; it.base = { pos: new THREE.Vector3(), ry: 0, y: 0 };
    group.add(it.obj);
  });
  const byId = Object.fromEntries(items.map(i => [i.id, i]));

  /* laptop: center (x,z) on the desk, half-width along z, desk height y, yaw of the laptop */
  function place(lx, lz, halfW, y, yaw) {
    // laptop frame: r = viewer's right, f = towards the viewer
    const rx = Math.sin(yaw), rz = Math.cos(yaw), fx = -Math.cos(yaw), fz = Math.sin(yaw);
    const R = halfW + 0.05, L = -halfW - 0.05;
    const set = (id, across, depth, ry, dy = 0) => { const it = byId[id]; it.base.pos.set(lx + rx * across + fx * depth, y + dy, lz + rz * across + fz * depth); it.base.ry = ry; };
    // right of the laptop: kraft notebook under the black one, pen on top
    const NB = -Math.PI / 2 + yaw; // notebooks: long side away from the viewer, cover text upright
    set('projects', R + 0.07, -0.01, NB + 0.16);
    set('about', R + 0.095, 0.02, NB - 0.06, 0.0092);
    set('pen', R + 0.215, 0.035, yaw + 0.25, 0);
    // left of the laptop: a pencil lying loose
    set('pencil', L - 0.045, 0.04, yaw - 0.45, 0);
    update(0, true);
  }
  /* motion is tweened by GSAP (it.h = hover lift, it.s = poke), this only applies it; returns true while moving */
  function update(dt, force) {
    let moving = !!force;
    for (const it of items) {
      if (gsap.isTweening(it)) moving = true;
      let lift = it.h * 0.012, ry = it.base.ry, tilt = it.h * 0.06, roll = 0;
      const s = it.s || 0;
      if (s > 0 && s < 1) {
        lift += Math.sin(s * Math.PI) * 0.03;
        if (it.id === 'pen' || it.id === 'pencil') { ry += s * Math.PI * 2; roll = s * Math.PI * 4; }
        else tilt += Math.sin(s * Math.PI) * 0.25;
      }
      const o = it.obj; o.position.copy(it.base.pos); o.position.y += lift; o.rotation.set(0, ry, 0);
      const inner = o.children[0];
      if (it.id === 'pen' || it.id === 'pencil') { inner.rotation.x = roll; o.rotation.z = 0; }
      else o.rotateZ(tilt);
    }
    return moving;
  }
  return {
    group, items,
    place, update,
    hover(id) { items.forEach(it => { const t = it.id === id ? 1 : 0; if (it.target !== t) { it.target = t; gsap.to(it, { h: t, duration: t ? 0.45 : 0.3, ease: t ? 'back.out(2)' : 'power2.out', overwrite: 'auto' }); } }); },
    poke(id) { const it = byId[id]; if (it && !(it.s > 0 && it.s < 1)) gsap.fromTo(it, { s: 0 }, { s: 1, duration: 0.9, ease: 'power3.inOut' }); },
    label(id) { return byId[id] ? byId[id].label : ''; },
  };
}
