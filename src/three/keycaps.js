import * as THREE from 'three';

/* Key legends for the laptop keyboard: finds every key top in the mesh, maps the keyboard with a
   planar UV and paints the labels (Latin + Ukrainian) into a canvas texture. */
const LAYOUT = [
  // [main, second (top-left / Cyrillic), kind]
  ['esc', 'F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7', 'F8', 'F9', 'F10', 'F11', 'F12', ''],
  [['`', '~'], ['1', '!'], ['2', '@'], ['3', '#'], ['4', '$'], ['5', '%'], ['6', '^'], ['7', '&'], ['8', '*'], ['9', '('], ['0', ')'], ['-', '_'], ['=', '+'], 'delete'],
  ['tab', 'Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P', ['[', '{'], [']', '}'], ['\\', '|']],
  ['caps lock', 'A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', [';', ':'], ["'", '"'], 'return'],
  ['shift', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', [',', '<'], ['.', '>'], ['/', '?'], 'shift'],
  ['fn', ['control', '⌃'], ['option', '⌥'], ['command', '⌘'], '', ['command', '⌘'], ['option', '⌥'], '▲'],
  ['◀', '▼', '▶'],
];

export function keyLegends(mesh) {
  const g = mesh.geometry, P = g.attributes.position, idx = g.index ? g.index.array : null;
  const n = idx ? idx.length : P.count;
  const vi = i => (idx ? idx[i] : i);
  let maxY = -1e9; for (let i = 0; i < P.count; i++) maxY = Math.max(maxY, P.getY(i));
  // islands of up-facing triangles near the top = key caps
  const parent = new Map(), find = a => { while (parent.get(a) !== a) { parent.set(a, parent.get(parent.get(a))); a = parent.get(a); } return a; };
  const uni = (a, b) => { a = find(a); b = find(b); if (a !== b) parent.set(a, b); };
  const key = i => Math.round(P.getX(i) * 2000) + ',' + Math.round(P.getY(i) * 2000) + ',' + Math.round(P.getZ(i) * 2000);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), nrm = new THREE.Vector3();
  const tris = [];
  for (let t = 0; t < n; t += 3) {
    a.fromBufferAttribute(P, vi(t)); b.fromBufferAttribute(P, vi(t + 1)); c.fromBufferAttribute(P, vi(t + 2));
    nrm.subVectors(c, b).cross(new THREE.Vector3().subVectors(a, b)).normalize();
    if (Math.abs(nrm.y) < 0.9 || Math.min(a.y, b.y, c.y) < maxY - 0.15) continue;
    const ks = [key(vi(t)), key(vi(t + 1)), key(vi(t + 2))];
    ks.forEach(k => { if (!parent.has(k)) parent.set(k, k); }); uni(ks[0], ks[1]); uni(ks[1], ks[2]);
    tris.push([ks[0], a.clone(), b.clone(), c.clone()]);
  }
  const isl = new Map();
  for (const [k0, ...pts] of tris) { const r = find(k0); if (!isl.has(r)) isl.set(r, [1e9, 1e9, -1e9, -1e9]); const B = isl.get(r); for (const q of pts) { B[0] = Math.min(B[0], q.x); B[1] = Math.min(B[1], q.z); B[2] = Math.max(B[2], q.x); B[3] = Math.max(B[3], q.z); } }
  const rects = [...isl.values()].map(B => ({ x0: B[0], z0: B[1], x1: B[2], z1: B[3], x: (B[0] + B[2]) / 2, z: (B[1] + B[3]) / 2, w: B[2] - B[0], d: B[3] - B[1] }))
    .filter(r => r.w > 0.04 && r.d > 0.03);
  rects.sort((p, q) => p.z - q.z);
  const rows = [];
  for (const r of rects) { const row = rows.find(R => Math.abs(R[0].z - r.z) < 0.04); if (row) row.push(r); else rows.push([r]); }
  rows.forEach(R => R.sort((p, q) => p.x - q.x));
  // planar UVs over the whole keyboard
  const bb = new THREE.Box3().setFromBufferAttribute(P), X0 = bb.min.x, X1 = bb.max.x, Z0 = bb.min.z, Z1 = bb.max.z;
  const uv = new Float32Array(P.count * 2);
  for (let i = 0; i < P.count; i++) { uv[i * 2] = (P.getX(i) - X0) / (X1 - X0); uv[i * 2 + 1] = 1 - (P.getZ(i) - Z0) / (Z1 - Z0); }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));

  const W = 2048, H = Math.round(W * (Z1 - Z0) / (X1 - X0));
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const px = x => (x - X0) / (X1 - X0) * W, pz = z => (z - Z0) / (Z1 - Z0) * H;
  const FONT = '-apple-system, "SF Pro Text", "Helvetica Neue", Arial, sans-serif';
  let lastK = -1;
  function draw(k) {
    if (Math.abs(k - lastK) < 0.03) return; lastK = k;
    ctx.fillStyle = '#2a2a2c'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#dcdce0'; ctx.textBaseline = 'middle';
    rows.forEach((R, ri) => {
      const L = LAYOUT[ri] || [];
      R.forEach((r, ci) => {
        const lab = L[ci]; if (!lab) return;
        const cx = px(r.x), cz = pz(r.z), kw = px(r.x1) - px(r.x0), kd = pz(r.z1) - pz(r.z0);
        ctx.save(); ctx.translate(cx, cz); ctx.scale(1, 1 / k); // keep glyphs round when the base is stretched
        const u = kw * 0.012 + 1; const unit = Math.min(kw, kd * k);
        const s = unit / 100;
        if (Array.isArray(lab)) {
          const [m, sub] = lab;
          if (/^[A-Z]$/.test(m)) { // letter + Cyrillic
            ctx.textAlign = 'center'; ctx.font = `500 ${40 * s}px ${FONT}`; ctx.fillText(m, -kw * 0.16, -kd * k * 0.14);
            ctx.font = `400 ${28 * s}px ${FONT}`; ctx.globalAlpha = 0.75; ctx.fillText(sub, kw * 0.2, kd * k * 0.2); ctx.globalAlpha = 1;
          } else if (m.length > 1) { // modifier: symbol top-right, word bottom
            ctx.font = `400 ${22 * s}px ${FONT}`; ctx.textAlign = 'right'; ctx.fillText(sub, kw * 0.38, -kd * k * 0.26);
            ctx.textAlign = m === 'command' && ci > 3 ? 'left' : 'left'; ctx.font = `400 ${18 * s}px ${FONT}`; ctx.fillText(m, -kw * 0.4, kd * k * 0.28);
          } else { // symbol pair: shifted on top
            ctx.textAlign = 'center'; ctx.font = `400 ${24 * s}px ${FONT}`; ctx.fillText(sub, 0, -kd * k * 0.2);
            ctx.font = `500 ${28 * s}px ${FONT}`; ctx.fillText(m, 0, kd * k * 0.2);
          }
        } else if (/^[A-Z]$/.test(lab)) { // US letter key
          ctx.textAlign = 'center'; ctx.font = `500 ${42 * s}px ${FONT}`; ctx.fillText(lab, 0, 0);
        } else if (/^F\d+$|^esc$/.test(lab)) {
          ctx.textAlign = 'center'; ctx.font = `400 ${20 * s}px ${FONT}`; ctx.fillText(lab, 0, kd * k * 0.22);
        } else if (/^[◀▼▶▲]$/.test(lab)) {
          ctx.textAlign = 'center'; ctx.font = `400 ${18 * s}px ${FONT}`; ctx.fillText(lab, 0, 0);
        } else { // wide keys: word at the bottom, left or right aligned like a Mac
          const right = ci > 0 && ci === R.length - 1;
          ctx.font = `400 ${19 * s}px ${FONT}`; ctx.textAlign = right ? 'right' : 'left';
          ctx.fillText(lab, right ? kw * 0.42 : -kw * 0.42, kd * k * 0.28);
        }
        void u; ctx.restore();
      });
    });
    tex.needsUpdate = true;
  }
  const mat = mesh.material.clone(); mat.map = tex; mat.color.set('#ffffff'); mesh.material = mat;
  draw(1);
  return { draw, rows: rows.map(R => R.length) };
}
