import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { buildCamera } from './camera3d.js';
import { MeshSurfaceSampler } from 'three/examples/jsm/math/MeshSurfaceSampler.js';

/* One 3D scene for the whole opening of the pilot page. Units are metres; her head is at the origin.
   Front: the real portrait, cut out and given a little volume from a depth map, with photographs circling her head
   (they really go behind her: the cut-out writes depth). Scrolling, we orbit round to behind her: the portrait breaks
   into pixels, and from the back we see her hair, her shoulders and her hands holding a camera up in front of her.
   Then we push into the camera's screen until it fills the view, where the page takes over with the camera's interface. */

const PV = `
uniform sampler2D uDepth; uniform float uD;
varying vec2 vUv; varying float vZ;
void main(){
  vUv = uv;
  float d = texture2D(uDepth, uv).r;
  vec3 p = position + vec3(0.0, 0.0, d * uD);
  vZ = d;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`;
const PF = `
uniform sampler2D uMap; uniform float uIn, uQ, uT, uCells; uniform vec2 uAsp;
varying vec2 vUv; varying float vZ;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main(){
  // cells in image space; a region's moment of change depends on noise and on where it is
  vec2 g = vUv * vec2(uCells * uAsp.x, uCells);
  vec2 cell = floor(g), f = fract(g) - 0.5;
  vec2 big = floor(g / 5.0);
  float n = h(big) * 0.5 + h(cell) * 0.15;
  float sI = n + length((vUv - vec2(0.52, 0.75)) * vec2(1.4, 1.0)) * 0.6;
  float sQ = n + (1.0 - vUv.y) * 0.25 + abs(vUv.x - 0.52) * 0.3;
  float kI = clamp((uIn * 1.7 - sI) / 0.45, 0.0, 1.0);
  float kQ = clamp((uQ * 1.7 - sQ) / 0.45, 0.0, 1.0);
  float L = max(sin(kI * 3.14159) * step(kI, 0.999), sin(kQ * 3.14159));
  float on = step(0.5, kI) * (1.0 - step(0.5, kQ));      // which side of its change this region is on
  vec4 c;
  if (L < 0.15) {
    c = texture2D(uMap, vUv);
  } else {
    // coarse blocks, then fine blocks, then dots; slightly glitched sideways
    float row = floor(g.y / 2.0);
    float sh = (h(vec2(row, floor(uT * 12.0))) - 0.5) * 3.0 * L * step(0.6, h(vec2(row, 3.0)));
    float lv = L < 0.45 ? 2.5 : L < 0.75 ? 1.0 : 1.0;
    vec2 gg = (g + vec2(sh, 0.0)) / lv;
    vec2 cc = (floor(gg) + 0.5) * lv;
    vec2 ff = fract(gg) - 0.5;
    vec2 uv = cc / vec2(uCells * uAsp.x, uCells);
    c = texture2D(uMap, uv);
    vec3 col = c.rgb;
    if (L >= 0.75) {
      float l = dot(col, vec3(0.299, 0.587, 0.114));
      vec3 dc = mix(col * 1.5, vec3(1.0, 0.64, 0.46) * (0.35 + l * 1.4), 0.45);
      float r = 0.18 + 0.3 * (L - 0.75) / 0.25, d = length(ff);
      col = dc * vec3(step(d, r + 0.08), step(d, r), step(d, r - 0.08));
      c.a = c.a * step(d, r + 0.08);
    } else {
      col *= step(abs(ff.x), 0.44) * step(abs(ff.y), 0.44) * (0.85 + 0.3 * h(cell + floor(uT * 9.0)));
      vec3 cr = vec3(texture2D(uMap, uv + vec2(0.004 * L, 0.0)).r, col.g, texture2D(uMap, uv - vec2(0.004 * L, 0.0)).b);
      col = mix(col, cr * step(abs(ff.x), 0.44) * step(abs(ff.y), 0.44), 0.7);
    }
    c.rgb = col;
    c.a *= on > 0.5 || L > 0.3 ? 1.0 : 0.0;
  }
  if (kI <= 0.0 || kQ >= 1.0) discard;
  if (L < 0.15 && on < 0.5) discard;
  // the photo crops her hair at its top edge: let it melt into the dark instead of ending in a line
  c.a *= smoothstep(1.0, 0.86, vUv.y) * smoothstep(0.0, 0.05, vUv.x) * smoothstep(1.0, 0.95, vUv.x);
  if (c.a < 0.04) discard;
  // a breath of shading from the volume
  c.rgb *= 0.88 + 0.16 * vZ;
  gl_FragColor = c;
  #include <colorspace_fragment>
}`;

// a canvas of fine vertical strands, for hair
function hairTexture() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512; const g = c.getContext('2d');
  g.fillStyle = '#120b08'; g.fillRect(0, 0, 512, 512);
  for (let k = 0; k < 2600; k++) {
    const x = Math.random() * 512, w = 0.6 + Math.random() * 1.4, l = Math.random() * 0.5 + 0.2;
    const v = Math.random();
    g.strokeStyle = v > 0.92 ? `rgba(150,105,78,${0.35 + Math.random() * 0.3})` : v > 0.6 ? `rgba(70,45,32,${0.5})` : `rgba(8,5,4,${0.5})`;
    g.lineWidth = w; g.beginPath();
    let y = Math.random() * 512; g.moveTo(x, y);
    for (let s = 0; s < 6; s++) { y += 512 * l / 6; g.lineTo(x + Math.sin(y * 0.02 + k) * 3, y); }
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

const capsule = (a, b, r, mat) => {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), L = A.distanceTo(B);
  const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, L, 8, 20), mat);
  m.position.copy(A).add(B).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
  return m;
};

export function createStage(canvas, { portrait, ring, sheetCanvas, mob }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, mob ? 2 : 1.75));
  renderer.setClearColor(0x000000, 1);
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer); const env = pm.fromScene(new RoomEnvironment(), 0.04).texture; pm.dispose();
  scene.environment = env; scene.environmentIntensity = 0;
  const cam = new THREE.PerspectiveCamera(mob ? 38 : 30, 1, 0.01, 30);

  /* ---------- front: the portrait ---------- */
  const PH = 0.62, PW = PH * portrait.w / portrait.h, [fx, fy] = portrait.focus;
  const blank = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1); blank.needsUpdate = true;
  const PU = { uMap: { value: blank }, uDepth: { value: blank }, uD: { value: 0.16 }, uIn: { value: 0 }, uQ: { value: 0 }, uT: { value: 0 },
    uCells: { value: mob ? 70 : 96 }, uAsp: { value: new THREE.Vector2(portrait.w / portrait.h, 1) } };
  const pmat = new THREE.ShaderMaterial({ vertexShader: PV, fragmentShader: PF, uniforms: PU, transparent: true, depthWrite: true });
  const pmesh = new THREE.Mesh(new THREE.PlaneGeometry(PW, PH, 192, 128), pmat);
  // put her face at the origin, the volume pushed forward from a plane a little behind her head
  pmesh.position.set((0.5 - fx) * PW, (fy - 0.5) * PH, -0.09);
  pmesh.renderOrder = 2;
  scene.add(pmesh);

  // the ring of photographs round her head
  const ringG = new THREE.Group(); ringG.position.set(0, 0.03, -0.04); ringG.rotation.x = 0.36; ringG.rotation.z = -0.06; scene.add(ringG);
  const ringR = mob ? 0.27 : 0.31;
  const rings = ring.map((ph, k) => {
    const w = mob ? 0.07 : 0.072, h = w * ph.h / ph.w;
    const mat = new THREE.MeshBasicMaterial({ map: blank, side: THREE.DoubleSide, transparent: true, opacity: 0, toneMapped: false });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.renderOrder = 1;
    const holder = new THREE.Group(); holder.add(m); ringG.add(holder);
    // a hairline frame
    const fr = new THREE.Mesh(new THREE.PlaneGeometry(w + 0.003, h + 0.003), new THREE.MeshBasicMaterial({ color: 0x2a2a2a, side: THREE.DoubleSide, transparent: true, opacity: 0 }));
    fr.position.z = -0.0006; holder.add(fr);
    return { m, fr, holder, base: k / ring.length * Math.PI * 2 };
  });

  /* ---------- back: her head, shoulders, hands and the camera ---------- */
  const back = new THREE.Group(); scene.add(back);
  const strandTex = hairTexture();
  const hairMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, map: strandTex, roughness: 0.5, sheen: 1, sheenColor: new THREE.Color(0x9a6a4e), sheenRoughness: 0.3 });
  strandTex.repeat.set(4, 1);
  const skin = new THREE.MeshPhysicalMaterial({ color: 0x7a5040, roughness: 0.42, sheen: 1, sheenColor: new THREE.Color(0xffb594), sheenRoughness: 0.5 });
  const cloth = new THREE.MeshStandardMaterial({ color: 0x080808, roughness: 0.9 });
  // the skull, under the hair
  const head = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), hairMat); head.scale.set(0.088, 0.108, 0.1); head.position.set(0, 0.02, -0.012); back.add(head);
  // long hair: many soft ribbons from the crown, over the back of the head and down past her shoulders
  {
    const cardTex = (() => {
      const c = document.createElement('canvas'); c.width = 64; c.height = 512; const g = c.getContext('2d');
      for (let k = 0; k < 70; k++) {
        const x = 4 + Math.random() * 56, v = Math.random();
        g.strokeStyle = v > 0.93 ? 'rgba(120,82,60,.9)' : v > 0.55 ? 'rgba(48,30,22,.95)' : 'rgba(12,8,6,1)';
        g.lineWidth = 0.8 + Math.random() * 1.8; g.beginPath(); g.moveTo(x, 0);
        for (let y = 0; y <= 512; y += 32) g.lineTo(x + Math.sin(y * 0.018 + k) * 2.5, y);
        g.stroke();
      }
      // fade at the ends and sides
      g.globalCompositeOperation = 'destination-in';
      const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.6, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 64, 512);
      const gs = g.createLinearGradient(0, 0, 64, 0); gs.addColorStop(0, 'rgba(0,0,0,0)'); gs.addColorStop(0.25, 'rgba(0,0,0,1)'); gs.addColorStop(0.75, 'rgba(0,0,0,1)'); gs.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gs; g.fillRect(0, 0, 64, 512);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
    })();
    const cardMat = new THREE.MeshPhysicalMaterial({ map: cardTex, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.5, sheen: 1, sheenColor: new THREE.Color(0x6a4636), sheenRoughness: 0.3 });
    const N = mob ? 200 : 300;
    for (let k = 0; k < N; k++) {
      // a root on the upper back half of the head, a path over the skull and down
      const az = (Math.random() - 0.5) * Math.PI * 1.7 + Math.PI;       // around the back
      const el = 0.25 + Math.random() * 0.9;                             // from the crown down
      const len = 0.26 + Math.random() * 0.16, wv = (Math.random() - 0.5) * 0.04;
      const pts = [];
      for (let i = 0; i <= 10; i++) {
        const u = i / 10, e = el - u * 2.2;                               // follow the skull while above the ear line, then fall
        let x, y, z;
        if (e > -0.2) { const ce = Math.cos(Math.max(e, -0.2)); x = Math.sin(az) * 0.096 * ce; z = Math.cos(az) * 0.106 * ce - 0.012; y = 0.02 + Math.sin(e) * 0.112; }
        else { const f = (-0.2 - e) / 2; x = Math.sin(az) * (0.096 * Math.cos(-0.2) + f * 0.05); z = Math.cos(az) * (0.1 + f * 0.03) - 0.03 - f * 0.02; y = 0.02 + Math.sin(-0.2) * 0.112 - f * len * 1.6; }
        x += Math.sin(u * 6 + k) * wv * u; pts.push(new THREE.Vector3(x * 1.06, y, z * 1.04));
      }
      const curve = new THREE.CatmullRomCurve3(pts), geo = new THREE.BufferGeometry();
      const seg = 24, w = 0.016 + Math.random() * 0.014, pos = [], uv = [], idx = [];
      for (let i = 0; i <= seg; i++) {
        const u = i / seg, p = curve.getPointAt(u), tg = curve.getTangentAt(u);
        const out = new THREE.Vector3(p.x, 0, p.z + 0.03).normalize(), side = new THREE.Vector3().crossVectors(tg, out).normalize().multiplyScalar(w * (1 - u * 0.4) / 2);
        const lift = out.clone().multiplyScalar(0.002 + 0.004 * Math.random());
        pos.push(p.x - side.x + lift.x, p.y - side.y, p.z - side.z + lift.z, p.x + side.x + lift.x, p.y + side.y, p.z + side.z + lift.z);
        uv.push(0, u, 1, u);
        if (i < seg) { const o = i * 2; idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
      }
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
      back.add(new THREE.Mesh(geo, cardMat));
    }
  }
  // a limb that tapers: a lathe profile laid between two points
  const limb = (a, b, r0, r1, mat) => {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), L = A.distanceTo(B), prof = [];
    for (let i = 0; i <= 14; i++) { const u = i / 14, r = r0 + (r1 - r0) * u + Math.sin(u * Math.PI) * 0.004; prof.push(new THREE.Vector2(r * Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(u * 2 - 1), 8))), u * L)); }
    const m = new THREE.Mesh(new THREE.LatheGeometry(prof, 28), mat);
    m.position.copy(A); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
    back.add(m); return m;
  };
  limb([0, -0.17, -0.025], [0, -0.04, -0.015], 0.044, 0.04, skin);                                 // neck
  // shoulders and back: an off-the-shoulder black top, bare shoulders
  const torso = new THREE.Mesh(new RoundedBoxGeometry(0.3, 0.3, 0.15, 8, 0.065), cloth); torso.position.set(0, -0.37, -0.03); back.add(torso);
  const sh = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.24, 10, 28), skin); sh.rotation.z = Math.PI / 2; sh.scale.set(1, 1, 0.82); sh.position.set(0, -0.2, -0.03); back.add(sh);
  // arms raised, elbows out, hands holding the camera in front of her face
  const camX = 0.05, camY = -0.015, camZ = 0.29;
  for (const s of [-1, 1]) {
    const sx = s * 0.15, el = [s * 0.22, -0.27, 0.1], wr = [camX + s * 0.082, camY - 0.035, camZ - 0.005];
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.03, 20, 14), skin); e.position.set(...el); back.add(e);
    limb([sx, -0.21, -0.03], el, 0.041, 0.031, skin);       // upper arm
    limb(el, wr, 0.031, 0.022, skin);                        // forearm
    // the hand: palm against the camera's end, fingers round its front, thumb on its back
    const palm = new THREE.Mesh(new RoundedBoxGeometry(0.026, 0.075, 0.06, 4, 0.012), skin); palm.position.set(camX + s * 0.074, camY + 0.002, camZ + 0.004); palm.rotation.z = s * 0.12; back.add(palm);
    limb([camX + s * 0.068, camY + 0.012, camZ - 0.022], [camX + s * 0.05, camY + 0.02, camZ - 0.024], 0.0085, 0.007, skin);   // thumb
  }
  const sheet = buildCamera(sheetCanvas); const camObj = sheet.group;
  camObj.scale.setScalar(0.1); camObj.position.set(camX, camY, camZ); back.add(camObj);
  limb([camX + 0.058, camY + 0.042, camZ + 0.005], [camX + 0.038, camY + 0.048, camZ + 0.014], 0.0075, 0.0065, skin);       // finger on the shutter

  /* her figure as a cloud of glowing dots (the camera stays solid): sample the shapes above, then drop them */
  const DV = `
  attribute vec3 aCol; attribute vec3 aN; attribute float aR;
  uniform float uB, uT, uScale, uSize;
  varying vec3 vC; varying float vA;
  void main(){
    float k = clamp(uB * 1.7 - aR * 0.7, 0.0, 1.0); k = k * k * (3.0 - 2.0 * k);
    vec3 scatter = (vec3(fract(aR * 91.7), fract(aR * 53.3), fract(aR * 17.9)) - 0.5) * 0.9;
    vec3 p = position + scatter * (1.0 - k) + aN * sin(uT * 1.3 + aR * 40.0) * 0.0012;
    vec4 wp = modelMatrix * vec4(p, 1.0);
    vec3 N = normalize(mat3(modelMatrix) * aN), V = normalize(cameraPosition - wp.xyz);
    float rim = pow(1.0 - abs(dot(N, V)), 2.2);
    float lam = max(dot(N, normalize(vec3(0.5, 0.7, 0.9))), 0.0);
    vC = aCol * (0.55 + 0.55 * lam + 0.7 * rim);
    vA = k;
    vec4 mv = viewMatrix * wp;
    gl_Position = projectionMatrix * mv;
    gl_PointSize = max(1.0, uSize * uScale / -mv.z * (0.75 + 0.5 * fract(aR * 7.31)));
  }`;
  const DF = `
  varying vec3 vC; varying float vA;
  void main(){
    vec2 q = gl_PointCoord - 0.5; float d = length(q);
    if (d > 0.5 || vA < 0.01) discard;
    gl_FragColor = vec4(vC, vA * smoothstep(0.5, 0.2, d));
    #include <colorspace_fragment>
  }`;
  const dotsU = { uB: { value: 0 }, uT: { value: 0 }, uScale: { value: 1 }, uSize: { value: mob ? 0.0014 : 0.0011 } };
  const dots = (() => {
    back.updateMatrixWorld(true);
    const parts = []; let total = 0;
    back.traverse(o => {
      if (!o.isMesh) return; let c = o; while (c) { if (c === camObj) return; c = c.parent; }
      const smp = new MeshSurfaceSampler(o).build(), w = o === head ? 0.12 : o.material === skin ? 1.6 : o.material === cloth ? 0.5 : 1.3, area = smp.distribution[smp.distribution.length - 1] * w;
      parts.push({ o, smp, area }); total += area;
    });
    const NPTS = mob ? 55000 : 110000, pos = new Float32Array(NPTS * 3), nor = new Float32Array(NPTS * 3), col = new Float32Array(NPTS * 3), rnd = new Float32Array(NPTS);
    const P = new THREE.Vector3(), N = new THREE.Vector3(), nm = new THREE.Matrix3();
    const HAIR = [new THREE.Color(0x3a2418), new THREE.Color(0x6e4630), new THREE.Color(0xc48a62)], SKIN = new THREE.Color(0xe0a585), CLOTH = new THREE.Color(0x3a3a40);
    let i = 0;
    for (const { o, smp, area } of parts) {
      const n = Math.round(NPTS * area / total); nm.getNormalMatrix(o.matrixWorld);
      const kind = o.material === skin ? 1 : o.material === cloth ? 2 : 0;
      for (let k = 0; k < n && i < NPTS; k++, i++) {
        smp.sample(P, N); P.applyMatrix4(o.matrixWorld); N.applyMatrix3(nm).normalize();
        pos.set([P.x, P.y, P.z], i * 3); nor.set([N.x, N.y, N.z], i * 3);
        const r = Math.random(), c = kind === 1 ? SKIN.clone().multiplyScalar(0.85 + r * 0.3) : kind === 2 ? CLOTH : (r > 0.88 ? HAIR[2] : r > 0.45 ? HAIR[1] : HAIR[0]);
        col.set([c.r, c.g, c.b], i * 3); rnd[i] = Math.random();
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos.subarray(0, i * 3), 3));
    geo.setAttribute('aN', new THREE.BufferAttribute(nor.subarray(0, i * 3), 3));
    geo.setAttribute('aCol', new THREE.BufferAttribute(col.subarray(0, i * 3), 3));
    geo.setAttribute('aR', new THREE.BufferAttribute(rnd.subarray(0, i), 1));
    parts.forEach(({ o }) => { o.parent.remove(o); o.geometry.dispose(); });
    const m = new THREE.Points(geo, new THREE.ShaderMaterial({ vertexShader: DV, fragmentShader: DF, uniforms: dotsU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    m.frustumCulled = false; scene.add(m); return m;
  })();

  // light for the back: rim lights from in front of her (so her silhouette glows), a soft key, the screen's own glow
  const rimA = new THREE.SpotLight(0xffd9c2, 0, 4, 0.7, 0.6); rimA.position.set(0.5, 0.45, 1.1); rimA.target.position.set(0, -0.05, 0); scene.add(rimA, rimA.target);
  const rimB = new THREE.SpotLight(0xc8d6ff, 0, 4, 0.7, 0.6); rimB.position.set(-0.6, 0.25, 0.9); rimB.target.position.set(0, -0.05, 0); scene.add(rimB, rimB.target);
  const key = new THREE.DirectionalLight(0xffffff, 0); key.position.set(-0.4, 0.8, -1.2); scene.add(key);
  const glow = new THREE.PointLight(0xbfd2ff, 0, 0.6, 2); glow.position.set(0, -0.02, 0.26); scene.add(glow);

  /* ---------- camera path ---------- */
  const resize = () => { const W = innerWidth, H = innerHeight; renderer.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); };
  resize(); addEventListener('resize', resize);
  const sm = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
  const lerp = (a, b, t) => a + (b - a) * t;
  const P = new THREE.Vector3(), Tg = new THREE.Vector3(), scr = new THREE.Vector3(), scrN = new THREE.Vector3();
  const state = { orbit: 0, push: 0, intro: 0, mx: 0, my: 0, gone: 0 };

  return {
    state,
    setTextures({ map, depth, ringMaps }) {
      PU.uMap.value = map; PU.uDepth.value = depth;
      ringMaps.forEach((t, k) => { rings[k].m.material.map = t; rings[k].m.material.needsUpdate = true; });
    },
    sheetTex: sheet.tex,
    frame(t) {
      const { orbit, push, intro, mx, my } = state, W = innerWidth, H = innerHeight;
      // frame her: on a wide screen her head sits right of centre, on a phone in the upper middle; this drifts to centre as we go round
      const fr = 1 - sm(orbit / 0.35);
      cam.setViewOffset(W, H, (mob ? 0 : -W * 0.1) * fr, (mob ? H * 0.12 : H * 0.08) * fr, W, H);
      // round her: θ from in front (0) to behind (π), coming in close over her right shoulder
      const th = sm(orbit) * Math.PI * 0.94, d = lerp(mob ? 1.75 : 1.25, 0.56, sm((orbit - 0.25) / 0.75));
      const side = 0.3 * sm((orbit - 0.45) / 0.55);
      P.set(Math.sin(th) * d + mx * 0.03 * fr + side, lerp(0.0, 0.06, sm(orbit)) - my * 0.02 * fr, Math.cos(th) * d);
      Tg.set(lerp(0, mob ? 0.1 : 0.05, sm((orbit - 0.4) / 0.6)), lerp(-0.04, -0.02, sm(orbit)), lerp(0, 0.29, sm((orbit - 0.4) / 0.6)));
      // the push into the screen
      if (push > 0) {
        sheet.screen.getWorldPosition(scr);
        scrN.set(0, 0, -1).applyQuaternion(sheet.screen.getWorldQuaternion(new THREE.Quaternion()));
        const sw = 0.086, sh = 0.0573, fov = THREE.MathUtils.degToRad(cam.fov / 2);
        const fit = Math.max(sh / 2 / Math.tan(fov), sw / 2 / (Math.tan(fov) * cam.aspect)) * 1.0;
        const e = sm(push);
        P.lerp(scr.clone().addScaledVector(scrN, -fit), e);
        Tg.lerp(scr, e);
        cam.setViewOffset(W, H, 0, 0, W, H);
      }
      cam.position.copy(P); cam.up.set(0, 1, 0); cam.lookAt(Tg);
      // portrait in and out
      PU.uIn.value = intro; PU.uQ.value = sm((orbit - 0.06) / 0.3); PU.uT.value = t % 10;
      pmesh.visible = PU.uQ.value < 1;
      // the ring: spins, passes behind her head, scatters as we go round
      const gone = sm((orbit - 0.02) / 0.22);
      rings.forEach((r, k) => {
        const a = r.base + t * 0.22 + orbit * 5;
        const R = ringR * (1 + gone * 1.6);
        r.holder.position.set(Math.sin(a) * R, Math.sin(t * 0.7 + k) * 0.006, Math.cos(a) * R);
        r.holder.rotation.set(0, a * 0.35, 0);
        r.holder.lookAt(cam.position.x, r.holder.getWorldPosition(new THREE.Vector3()).y, cam.position.z);
        const o = intro * (1 - gone);
        r.m.material.opacity = o; r.fr.material.opacity = o * 0.9;
        r.holder.visible = o > 0.002;
      });
      // the back lights come up as we arrive behind her
      const b = sm((orbit - 0.42) / 0.4);
      back.visible = orbit > 0.3;
      dots.visible = orbit > 0.12;
      dotsU.uB.value = sm((orbit - 0.14) / 0.5); dotsU.uT.value = t;
      dotsU.uScale.value = H / (2 * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2))) * Math.min(renderer.getPixelRatio(), 2);
      rimA.intensity = 16 * b; rimB.intensity = 7 * b; key.intensity = 0.5 * b; glow.intensity = 0.5 * b;
      scene.environmentIntensity = 0.1 * b;
      renderer.render(scene, cam);
    },
    destroy() { removeEventListener('resize', resize); renderer.dispose(); renderer.forceContextLoss && renderer.forceContextLoss(); }
  };
}
