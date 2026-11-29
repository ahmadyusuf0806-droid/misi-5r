import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { R5, PRESETS, BANK } from './data.js';

{
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const shuffle = a => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

// =============== STATE ===============
const st = {
  m: -1, scen: null, scenKey: 'assy', scenSrc: 'preset',
  scores: [null, null, null, null, null], logs: [[], [], [], [], []],
  busy: false, sel: null, xr: null, aiTexts: {}
};
const MAX = [20, 20, 20, 20, 20];

// =============== RENDERER & SCENE ===============
const stage = $('#stage');
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.xr.enabled = true;
stage.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const BG = new THREE.Color('#cfd8d3');
scene.background = BG;
scene.fog = new THREE.Fog(BG, 12, 26);
const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.03, 60);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.maxPolarAngle = Math.PI * 0.49;
controls.minDistance = 1.2; controls.maxDistance = 11;
const world = new THREE.Group(); scene.add(world);
const env = new THREE.Group(); world.add(env);
const decor = new THREE.Group(); env.add(decor);

scene.add(new THREE.HemisphereLight('#ffffff', '#5d7a6b', 1.1));
const sun = new THREE.DirectionalLight('#fff6e8', 2.2);
sun.position.set(3.5, 7, 4.5); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 20 });
sun.shadow.bias = -0.0005;
scene.add(sun);

const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, metalness: 0.05, ...o });
function box(w, h, d, m, x = 0, y = 0, z = 0, parent = env) {
  const me = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), typeof m === 'string' ? mat(m) : m);
  me.position.set(x, y, z); me.castShadow = true; me.receiveShadow = true; parent.add(me); return me;
}
function cyl(r, h, m, x = 0, y = 0, z = 0, parent = env, seg = 20) {
  const me = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), typeof m === 'string' ? mat(m) : m);
  me.position.set(x, y, z); me.castShadow = true; me.receiveShadow = true; parent.add(me); return me;
}

// ---- text helpers ----
const FONT = '"Barlow Semi Condensed", "Barlow", system-ui, sans-serif';
function textCanvas(lines, { w = 1024, h = 256, bg = '#ffffff', fg = '#14221c', size = 64, weight = 700, align = 'center', pad = 40, sub = null } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  g.fillStyle = fg; g.textAlign = align; g.textBaseline = 'middle';
  g.font = `${weight} ${size}px ${FONT}`;
  const L = Array.isArray(lines) ? lines : [lines];
  const lh = size * 1.15, total = L.length * lh + (sub ? size * 0.8 : 0);
  let y = h / 2 - total / 2 + lh / 2;
  const x = align === 'center' ? w / 2 : pad;
  for (const t of L) { g.fillText(t, x, y); y += lh; }
  if (sub) { g.font = `500 ${Math.round(size * 0.55)}px ${FONT}`; g.globalAlpha = 0.8; g.fillText(sub, x, y - lh / 2 + size * 0.55); }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  return tex;
}
function sign(text, w, h, opts, x, y, z, parent = env) {
  const H = opts.px || 256;
  const tex = textCanvas(text, { w: Math.min(4096, Math.round(H * w / h)), h: H, ...opts });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 }));
  m.position.set(x, y, z); parent.add(m); return m;
}
function label(text, { bg = 'rgba(20,34,28,0.88)', fg = '#ffffff', h = 0.09 } = {}) {
  const c = document.createElement('canvas'); const g = c.getContext('2d');
  const fs = 44; g.font = `600 ${fs}px ${FONT}`;
  const tw = Math.ceil(g.measureText(text).width);
  c.width = tw + 44; c.height = 70;
  g.font = `600 ${fs}px ${FONT}`;
  g.fillStyle = bg; const r = 16;
  g.beginPath(); g.roundRect(0, 0, c.width, c.height, r); g.fill();
  g.fillStyle = fg; g.textBaseline = 'middle'; g.textAlign = 'center'; g.fillText(text, c.width / 2, c.height / 2 + 2);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
  sp.scale.set(h * c.width / c.height, h, 1); sp.renderOrder = 10;
  return sp;
}

// =============== ENVIRONMENT ===============
// lantai epoxy hijau khas pabrik di kawasan industri
const floorTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
  g.fillStyle = '#4f7d68'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * 0.05})`; g.fillRect(Math.random() * 512, Math.random() * 512, 2, 2); }
  g.strokeStyle = 'rgba(0,0,0,0.12)'; g.lineWidth = 3; g.strokeRect(0, 0, 512, 512);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(6, 5); t.colorSpace = THREE.SRGBColorSpace; return t;
})();
const floor = new THREE.Mesh(new THREE.PlaneGeometry(12, 10), new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.45, metalness: 0.05 }));
floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, 0.8); floor.receiveShadow = true; decor.add(floor);
const wall = box(12, 3.4, 0.1, mat('#e9ece8', { roughness: 0.95 }), 0, 1.7, -1.15, decor);
box(12, 0.9, 0.11, mat('#3c6b58', { roughness: 0.9 }), 0, 0.45, -1.14, decor); // dado hijau
const arBase = new THREE.Mesh(new THREE.PlaneGeometry(11, 5), new THREE.MeshBasicMaterial({ color: '#4f7d68', transparent: true, opacity: 0.45 }));
arBase.rotation.x = -Math.PI / 2; arBase.position.set(0, 0, 0.9); arBase.visible = false; world.add(arBase);
// kolom bergaris kuning-hitam
for (const x of [-5.6, 5.6]) {
  box(0.35, 3.4, 0.35, '#b9c0bb', x, 1.7, -0.95, decor);
  const c = document.createElement('canvas'); c.width = 64; c.height = 256; const g = c.getContext('2d');
  for (let i = -4; i < 12; i++) { g.fillStyle = i % 2 ? '#1c1a10' : '#f2c230'; g.beginPath(); g.moveTo(0, i * 32); g.lineTo(64, i * 32 - 32); g.lineTo(64, i * 32); g.lineTo(0, i * 32 + 32); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  box(0.37, 1.0, 0.37, new THREE.MeshStandardMaterial({ map: t }), x, 0.5, -0.95, decor);
}
sign(['GERAKAN 5R LINE 3'], 4.2, 0.5, { bg: '#1f6b52', fg: '#ffffff', size: 120, sub: 'Ringkas · Rapi · Resik · Rawat · Rajin' }, 0.4, 2.85, -1.09, decor);
sign(['Silih asah · silih asih · silih asuh'], 3.0, 0.28, { bg: '#f2c230', fg: '#1c1a10', size: 110 }, 0.4, 2.42, -1.09, decor);
// pintu gudang
box(1.1, 2.1, 0.06, '#7d8d95', -4.5, 1.05, -1.1);
sign(['GUDANG'], 0.9, 0.22, { bg: '#1c1a10', fg: '#f2c230', size: 130 }, -4.5, 2.3, -1.06);
// papan info line
const infoBoard = box(1.0, 0.75, 0.04, '#ffffff', -1.85, 1.55, -1.08);
sign(['PAPAN INFO LINE'], 0.9, 0.12, { bg: '#1f6b52', fg: '#fff', size: 120 }, -1.85, 1.84, -1.055);
const checklist = sign(['Checklist 5R harian', '☐ Ringkas  ☐ Rapi  ☐ Resik', '☐ Rawat  ☐ Rajin'], 0.7, 0.42, { bg: '#fffbe6', fg: '#14221c', size: 74, weight: 600, px: 600 }, -1.85, 1.48, -1.055);
checklist.visible = false;

// meja kerja (ESD mat biru-abu)
const bench = new THREE.Group(); env.add(bench);
box(2.4, 0.05, 0.9, mat('#3e5a6b', { roughness: 0.8 }), 0, 0.875, 0, bench);
for (const [x, z] of [[-1.15, -0.4], [1.15, -0.4], [-1.15, 0.4], [1.15, 0.4]]) box(0.05, 0.85, 0.05, '#9aa5a0', x, 0.425, z, bench);
box(2.3, 0.04, 0.8, '#a5b0ab', 0, 0.2, 0, bench);
// pegboard / shadow board
const pegTex = (() => {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 420; const g = c.getContext('2d');
  g.fillStyle = '#f3f0e6'; g.fillRect(0, 0, 1024, 420); g.fillStyle = '#c8c2b0';
  for (let x = 16; x < 1024; x += 32) for (let y = 16; y < 420; y += 32) { g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
})();
box(2.2, 0.9, 0.03, new THREE.MeshStandardMaterial({ map: pegTex, roughness: 0.9 }), 0, 1.45, -0.47, bench);
for (const x of [-1.12, 1.12]) box(0.04, 1.1, 0.04, '#9aa5a0', x, 1.45, -0.47, bench);
sign(['SHADOW BOARD'], 0.7, 0.09, { bg: '#1c1a10', fg: '#f2c230', size: 120 }, 0, 1.96, -0.45, bench);
// zona jangkauan operator di meja (dipakai di misi Rapi)
const reachZone = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.32), new THREE.MeshBasicMaterial({ color: '#f2c230', transparent: true, opacity: 0.0 }));
reachZone.rotation.x = -Math.PI / 2; reachZone.position.set(0, 0.902, 0.24); reachZone.userData.hoverOp = 0.8; env.add(reachZone);

// mesin dengan menara lampu andon
const machine = new THREE.Group(); machine.position.set(2.75, 0, -0.2); env.add(machine);
box(1.3, 1.6, 1.1, mat('#d6dcd8', { roughness: 0.5 }), 0, 0.8, 0, machine);
box(1.32, 0.18, 1.12, '#3c6b58', 0, 0.09, 0, machine);
box(0.7, 0.6, 0.02, mat('#25343a', { roughness: 0.15, metalness: 0.4 }), -0.1, 1.05, 0.56, machine);
box(0.28, 0.4, 0.12, '#2b3a40', 0.5, 1.15, 0.6, machine);
for (const [c, y] of [['#2fb36b', 1.73], ['#f2c230', 1.82], ['#e0463b', 1.91]]) cyl(0.05, 0.08, mat(c, { emissive: c, emissiveIntensity: c === '#2fb36b' ? 0.9 : 0.1 }), 0.55, y, -0.4, machine);
cyl(0.015, 0.1, '#888', 0.55, 1.65, -0.4, machine);
// selang hidrolik yang bocor (muncul saat misi Resik)
const hose = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(-0.66, 0.5, 0.2), new THREE.Vector3(-0.8, 0.3, 0.35), new THREE.Vector3(-0.7, 0.12, 0.5)]), 20, 0.022, 8), mat('#151515'));
hose.castShadow = true; machine.add(hose);
const drop = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 8), mat('#3a2a10', { roughness: 0.1, metalness: 0.3 }));
drop.visible = false; machine.add(drop);
const abnTag = label('TAG ABNORMAL', { bg: '#f2c230', fg: '#1c1a10', h: 0.07 }); abnTag.position.set(-0.7, 0.75, 0.58); abnTag.visible = false; machine.add(abnTag);

// rak
const rack = new THREE.Group(); rack.position.set(-2.75, 0, -0.55); env.add(rack);
for (const [x, z] of [[-0.6, -0.22], [0.6, -0.22], [-0.6, 0.22], [0.6, 0.22]]) box(0.04, 1.8, 0.04, '#2f6fb5', x, 0.9, z, rack);
for (const y of [0.3, 0.9, 1.5]) box(1.24, 0.03, 0.48, '#c9d1cc', 0, y, 0, rack);
box(0.35, 0.22, 0.3, '#2f6fb5', -0.3, 1.63, 0, rack); box(0.35, 0.22, 0.3, '#2f6fb5', 0.15, 1.03, 0, rack);
const rackLbl = label('Rak area kerja', { h: 0.08 }); rackLbl.position.set(0, 1.95, 0.25); rack.add(rackLbl);

// palet barang OK
const pallet = new THREE.Group(); pallet.position.set(4.1, 0, 0.9); env.add(pallet);
box(1.0, 0.12, 0.9, '#b58b5a', 0, 0.06, 0, pallet);
for (const [x, z, y] of [[-0.24, -0.2, 0.27], [0.24, -0.2, 0.27], [-0.24, 0.22, 0.27], [0.0, 0.0, 0.57]]) box(0.44, 0.3, 0.38, '#2f6fb5', x, y, z, pallet);

// tokoh: Kang Dadan (leader) dan Mang Ujang (operator)
function person(shirt, name, x, z, ry) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry;
  box(0.32, 0.8, 0.2, '#25313a', 0, 0.4, 0, g);
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.42, 6, 14), mat(shirt)); body.position.y = 1.12; body.castShadow = true; g.add(body);
  box(0.06, 0.12, 0.01, '#f2c230', 0.1, 1.25, 0.2, g);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 20, 16), mat('#b9825a')); head.position.y = 1.55; head.castShadow = true; g.add(head);
  const helm = new THREE.Mesh(new THREE.SphereGeometry(0.145, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat('#f2c230', { roughness: 0.4 })); helm.position.y = 1.58; g.add(helm);
  const lb = label(name, { h: 0.085 }); lb.position.y = 1.9; g.add(lb);
  env.add(g); return g;
}
const dadan = person('#1f4e8c', 'Kang Dadan · Leader', -1.95, 1.05, 0.5);
const ujang = person('#2c8a66', 'Mang Ujang · Operator', 3.55, 1.8, -0.9);

// =============== ZONES (lantai) ===============
function zone(w, d, x, z, name) {
  const g = new THREE.Group(); g.position.set(x, 0.006, z); world.add(g);
  const hit = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.06, depthWrite: false }));
  hit.rotation.x = -Math.PI / 2; hit.userData.hoverOp = 0.25; g.add(hit);
  const border = new THREE.Group(); g.add(border);
  const setColor = (c, wdt = 0.05) => {
    border.clear();
    for (const [bw, bd, bx, bz] of [[w, wdt, 0, -d / 2], [w, wdt, 0, d / 2], [wdt, d, -w / 2, 0], [wdt, d, w / 2, 0]]) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(bw, bd), new THREE.MeshStandardMaterial({ color: c, roughness: 0.5 }));
      m.rotation.x = -Math.PI / 2; m.position.set(bx, 0.002, bz); border.add(m);
    }
  };
  setColor('#ffffff', 0.02);
  const lb = label(name, { h: 0.09 }); lb.position.set(0, 0.25, 0); g.add(lb);
  g.userData = { setColor, hit, lb, name };
  return g;
}
const zWalk = zone(8.6, 0.8, 0, 2.35, 'Jalur pejalan kaki');
const zRed = zone(1.3, 1.3, -3.85, 0.7, 'Area red tag');
const zOK = zone(1.25, 1.15, 4.1, 0.9, 'Area barang OK');

// =============== PICKING ===============
const pickables = new Set();
const ray = new THREE.Raycaster();
const ptr = new THREE.Vector2();
let hovered = null;
function addPick(o, fn, hoverTarget) { o.userData.onPick = fn; o.userData.hoverTarget = hoverTarget || o; pickables.add(o); }
function removePick(o) { pickables.delete(o); if (hovered === o) setHover(null); }
function findPick(obj) { while (obj) { if (pickables.has(obj)) return obj; obj = obj.parent; } return null; }
function castFrom(rc) {
  const hits = rc.intersectObjects([...pickables].filter(o => o.visible), true);
  for (const h of hits) { if (!isVisibleChain(h.object)) continue; const p = findPick(h.object); if (p) return p; }
  return null;
}
function isVisibleChain(o) { while (o) { if (!o.visible) return false; o = o.parent; } return true; }
function setHover(o) {
  if (hovered === o) return;
  if (hovered) glow(hovered.userData.hoverTarget, false);
  hovered = o; if (o) glow(o.userData.hoverTarget, true);
  renderer.domElement.style.cursor = o ? 'pointer' : 'grab';
}
function glow(o, on) {
  o.traverse(m => {
    if (!m.isMesh || !m.material) return;
    if (m.userData.hoverOp !== undefined) { if (on) { m.userData.op0 = m.material.opacity; m.material.opacity = m.userData.hoverOp; } else if (m.userData.op0 !== undefined) m.material.opacity = m.userData.op0; return; }
    if (m.material.emissive && !m.userData.noGlow) { if (on) { m.userData.e0 = m.userData.e0 ?? m.material.emissive.getHex(); m.material.emissive.setHex(0x3a5a20); } else if (m.userData.e0 !== undefined) m.material.emissive.setHex(m.userData.e0); }
  });
}
let down = null;
renderer.domElement.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY }; });
renderer.domElement.addEventListener('pointermove', e => {
  if (st.xr) return;
  const r = renderer.domElement.getBoundingClientRect();
  ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ptr, camera); setHover(st.busy ? null : castFrom(ray));
});
renderer.domElement.addEventListener('pointerup', e => {
  if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8 || st.xr) return;
  const r = renderer.domElement.getBoundingClientRect();
  ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ptr, camera); trigger(castFrom(ray));
});
function trigger(p) { if (!p) return; if (st.busy && !p.userData.vrBtn) return; p.userData.onPick(p); }

// =============== TWEENS ===============
const tweens = [];
function tweenTo(o, pos, { rot = null, scale = null, dur = 0.6, arc = 0.25 } = {}) {
  return new Promise(res => tweens.push({ o, p0: o.position.clone(), p1: pos.clone(), r0: o.rotation.clone(), r1: rot, s0: o.scale.clone(), s1: scale, t: 0, dur, arc, res }));
}
function runTweens(dt) {
  for (let i = tweens.length - 1; i >= 0; i--) {
    const w = tweens[i]; w.t = Math.min(1, w.t + dt / w.dur); const k = w.t < 0.5 ? 2 * w.t * w.t : 1 - (-2 * w.t + 2) ** 2 / 2;
    w.o.position.lerpVectors(w.p0, w.p1, k); w.o.position.y += Math.sin(Math.PI * k) * w.arc;
    if (w.r1) w.o.rotation.set(w.r0.x + (w.r1.x - w.r0.x) * k, w.r0.y + (w.r1.y - w.r0.y) * k, w.r0.z + (w.r1.z - w.r0.z) * k);
    if (w.s1) w.o.scale.lerpVectors(w.s0, w.s1, k);
    if (w.t >= 1) { tweens.splice(i, 1); w.res(); }
  }
}

// =============== ITEM BUILDERS ===============
function hashColor(s) { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0; const pal = ['#2f6fb5', '#d8452f', '#e2a400', '#6b7c88', '#2e8b57', '#b98a55', '#8e6cc9']; return pal[Math.abs(h) % pal.length]; }
function buildShape(bentuk, warna) {
  const g = new THREE.Group(); const m = mat(warna, { roughness: 0.55 });
  switch (bentuk) {
    case 'silinder': cyl(0.04, 0.2, m, 0, 0.1, 0, g); break;
    case 'lembaran': box(0.21, 0.01, 0.28, m, 0, 0.005, 0, g); break;
    case 'cincin': { const t = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.014, 10, 28), m); t.rotation.x = Math.PI / 2; t.position.y = 0.014; t.castShadow = true; g.add(t); break; }
    case 'alat': { const h = cyl(0.02, 0.11, m, 0, 0.02, 0, g); h.rotation.z = Math.PI / 2; const s = cyl(0.005, 0.13, '#b9c0c4', 0.12, 0.02, 0, g); s.rotation.z = Math.PI / 2; break; }
    case 'bola': { const s = new THREE.Mesh(new THREE.IcosahedronGeometry(0.08, 1), m); s.position.y = 0.07; s.scale.y = 0.7; s.castShadow = true; g.add(s); break; }
    default: box(0.24, 0.16, 0.2, m, 0, 0.08, 0, g);
  }
  return g;
}
// alat untuk shadow board: dibangun tegak (sumbu panjang = Y) di bidang XY
function buildTool(key) {
  const g = new THREE.Group(); const M = c => mat(c, { roughness: 0.45, metalness: c === '#b9c0c4' ? 0.6 : 0.05 });
  if (key === 'obeng') { cyl(0.02, 0.11, M('#d8452f'), 0, -0.07, 0, g); cyl(0.005, 0.15, M('#b9c0c4'), 0, 0.06, 0, g); }
  if (key === 'torsi') { cyl(0.013, 0.32, M('#2b3a40'), 0, -0.02, 0, g); box(0.06, 0.05, 0.026, M('#b9c0c4'), 0, 0.16, 0, g); }
  if (key === 'tang') { for (const s of [-1, 1]) { const a = box(0.022, 0.15, 0.014, M('#2f6fb5'), s * 0.03, -0.07, 0, g); a.rotation.z = s * 0.25; const j = box(0.016, 0.08, 0.014, M('#b9c0c4'), s * 0.006, 0.05, 0, g); j.rotation.z = -s * 0.08; } }
  if (key === 'gunting') { for (const s of [-1, 1]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.008, 8, 20), M('#e2a400')); r.position.set(s * 0.035, -0.08, 0); r.castShadow = true; g.add(r); const b = box(0.012, 0.11, 0.01, M('#b9c0c4'), s * 0.01, 0.02, 0, g); b.rotation.z = s * 0.15; } }
  if (key === 'kunciL') { box(0.012, 0.2, 0.012, M('#1c1a10'), 0, 0, 0, g); box(0.07, 0.012, 0.012, M('#1c1a10'), 0.03, 0.094, 0, g); }
  return g;
}
const TOOL_Y = 0.922;
const TOOLS = [
  { key: 'obeng', nama: 'Obeng' }, { key: 'torsi', nama: 'Kunci torsi' }, { key: 'tang', nama: 'Tang' },
  { key: 'gunting', nama: 'Gunting kabel' }, { key: 'kunciL', nama: 'Kunci L' }
];

// =============== UI ===============
const chipsEl = $('#chips');
chipsEl.innerHTML = R5.map((r, i) => `<span class="chip" data-i="${i}"><b>${i + 1}</b><span>${r.nama}</span></span>`).join('');
function updateChips() {
  chipsEl.querySelectorAll('.chip').forEach((c, i) => { c.classList.toggle('on', i === st.m); c.classList.toggle('done', st.scores[i] !== null); });
  const tot = st.scores.reduce((a, b) => a + (b || 0), 0);
  $('#score').textContent = `${Math.round(tot)}/100`;
}
let tasks = [];
function setTasks(t) { tasks = t; renderTasks(); }
function tick(i, text) { if (text) tasks[i].t = text; tasks[i].ok = true; renderTasks(); }
function renderTasks() { $('#tasks').innerHTML = tasks.map(t => `<li class="${t.ok ? 'ok' : ''}">${esc(t.t)}</li>`).join(''); vrPanelDraw(); }
function setPanel({ jp, title, inti = '', instr = '' }) {
  $('#jp').textContent = jp; $('#mTitle').textContent = title; $('#inti').textContent = inti; $('#instr').textContent = instr;
  vr.title = title; vr.body = instr; vr.fb = ''; vrPanelDraw();
}
function feedback(text, kind = '') { const f = $('#fb'); f.className = kind; f.textContent = text; vr.fb = text; vrPanelDraw(); if (text) f.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
function actions(list) {
  const a = $('#acts'); a.innerHTML = '';
  list.forEach(({ t, fn, cls = 'btn', id }) => { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.textContent = t; if (id) b.id = id; b.addEventListener('click', fn); a.appendChild(b); });
}
let toastT;
function toast(text, kind = '') { const t = $('#toast'); t.textContent = text; t.className = 'show ' + kind; clearTimeout(toastT); toastT = setTimeout(() => t.className = '', 2600); }

// ---- modal pilihan (HTML atau 3D saat VR) ----
function choose(title, text, options, sub = '') {
  st.busy = true; setHover(null);
  return new Promise(res => {
    const done = i => { st.busy = false; closeModal(); vrChoiceHide(); res(i); };
    if (st.xr === 'vr' || (st.xr === 'ar' && !st.domOverlay)) { vrChoiceShow(title, text, options, done); return; }
    openModal(`<div class="hd"><small>${esc(sub)}</small><h2>${esc(title)}</h2></div><div class="bd"><p>${esc(text)}</p></div>
      <div class="opts">${options.map((o, i) => `<button type="button" data-i="${i}">${esc(o)}</button>`).join('')}</div>`);
    $('#box').querySelectorAll('.opts button').forEach(b => b.addEventListener('click', () => done(+b.dataset.i)));
  });
}
function openModal(html) { $('#box').innerHTML = html; $('#modal').classList.add('open'); const f = $('#box').querySelector('button,input'); f && f.focus(); }
function closeModal() { $('#modal').classList.remove('open'); }

// =============== VR PANEL (teks 3D) ===============
const vr = { title: '', body: '', fb: '' };
const vrCanvas = document.createElement('canvas'); vrCanvas.width = 1024; vrCanvas.height = 420;
const vrTex = new THREE.CanvasTexture(vrCanvas); vrTex.colorSpace = THREE.SRGBColorSpace;
const vrPanel = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.615), new THREE.MeshBasicMaterial({ map: vrTex }));
vrPanel.position.set(0, 2.5, -0.42); vrPanel.visible = false; world.add(vrPanel);
function wrap(g, text, maxW) { const out = []; for (const para of String(text).split('\n')) { let line = ''; for (const w of para.split(' ')) { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t; } out.push(line); } return out; }
function vrPanelDraw() {
  if (!st.xr) return;
  const g = vrCanvas.getContext('2d'); g.fillStyle = '#ffffff'; g.fillRect(0, 0, 1024, 420);
  g.fillStyle = '#1f6b52'; g.fillRect(0, 0, 1024, 84); g.fillStyle = '#f2c230'; g.fillRect(0, 84, 1024, 8);
  g.fillStyle = '#fff'; g.font = `700 52px ${FONT}`; g.textBaseline = 'middle'; g.fillText(vr.title, 30, 44);
  g.fillStyle = '#14221c'; g.font = `500 30px ${FONT}`; let y = 124;
  for (const l of wrap(g, vr.body, 960).slice(0, 4)) { g.fillText(l, 30, y); y += 36; }
  g.font = `500 28px ${FONT}`;
  for (const t of tasks.slice(0, 4)) { g.fillStyle = t.ok ? '#1f7a3f' : '#53625b'; g.fillText((t.ok ? '✔ ' : '○ ') + t.t, 30, y); y += 34; }
  if (vr.fb) { g.fillStyle = '#7a5a00'; for (const l of wrap(g, vr.fb, 960).slice(0, 3)) { if (y > 405) break; g.fillText(l, 30, y); y += 32; } }
  vrTex.needsUpdate = true;
}
const vrBtns = [];
function vrChoiceShow(title, text, options, done) {
  vr.body = title + ': ' + text; vrPanelDraw();
  options.forEach((o, i) => {
    const tex = textCanvas(wrapShort(o), { w: 640, h: 200, bg: '#1f6b52', fg: '#fff', size: 46, weight: 600 });
    const b = new THREE.Mesh(new THREE.PlaneGeometry(0.48, 0.15), new THREE.MeshBasicMaterial({ map: tex }));
    const n = options.length; b.position.set((i - (n - 1) / 2) * 0.52, 2.08, -0.38);
    b.userData.vrBtn = true; world.add(b); addPick(b, () => done(i)); vrBtns.push(b);
  });
}
function wrapShort(s) { const w = s.split(' '); const out = []; let l = ''; for (const x of w) { if ((l + ' ' + x).length > 24 && l) { out.push(l); l = x; } else l = l ? l + ' ' + x : x; } out.push(l); return out.slice(0, 3); }
function vrChoiceHide() { for (const b of vrBtns) { removePick(b); world.remove(b); } vrBtns.length = 0; }

// =============== GENERATIVE AI ===============
let sample = null;
const aiPill = $('#aiPill');
function setAI(on, note) { aiPill.className = 'pill' + (on ? ' ai' : ''); aiPill.textContent = on ? 'Tutor AI aktif' : 'Mode offline'; aiPill.title = note || ''; }
setAI(false, 'Memeriksa ketersediaan AI…'); aiPill.textContent = 'Memeriksa AI…';
(async () => {
  try { if (window.claude && window.claude.use) sample = await window.claude.use('sample'); } catch (e) { sample = null; }
  setAI(!!sample, sample ? '' : 'AI tidak tersedia di tampilan ini. Tutor memakai bank jawaban.');
  refreshScenAI();
})();
async function askAI(input, onText) {
  if (!sample) return null;
  try { const r = await sample(input, onText ? { onText: ({ text }) => onText(text), cache: false } : { cache: false }); return r.text; }
  catch (e) { if (e && e.code === 'not_granted') { sample = null; setAI(false, 'Izin AI tidak diberikan.'); } else toast('AI sedang sibuk, memakai mode offline.', 'bad'); return null; }
}
async function askJSON(prompt) {
  if (!sample) return null;
  try {
    if (typeof sample.json === 'function') return await sample.json(prompt);
    const t = await askAI(prompt); if (!t) return null; const m = t.match(/\{[\s\S]*\}/); return m ? JSON.parse(m[0]) : null;
  } catch (e) { if (e && e.code === 'not_granted') { sample = null; setAI(false, 'Izin AI tidak diberikan.'); } return null; }
}
const PERSONA = 'Kamu adalah Kang Dadan, leader Line 3 di PT Sinar Mitra Presisi (perusahaan fiktif) di Kawasan Industri MM2100, Cikarang. Kamu membimbing mahasiswa vokasi Teknologi Rekayasa Manufaktur yang sedang berlatih 5R (Ringkas, Rapi, Resik, Rawat, Rajin = 5S Seiri, Seiton, Seiso, Seiketsu, Shitsuke) di simulasi 3D. Gaya bicaramu ramah, sopan, praktis seperti leader di lantai produksi, boleh sesekali menyapa "Rekan" atau memakai ungkapan Sunda ringan, dan memegang falsafah silih asah, silih asih, silih asuh. Jawab dalam bahasa Indonesia yang wajar, maksimal 110 kata, tanpa markdown, tanpa daftar bernomor panjang. Saat mahasiswa masih mengerjakan misi, beri petunjuk dan pertanyaan pancingan, jangan langsung membocorkan jawaban. Jangan mengarang data atau standar resmi; kalau standar bisa berbeda antar pabrik, katakan begitu.';
function contextText() {
  const m = st.m >= 0 && st.m < 5 ? R5[st.m] : null;
  const errs = st.logs.flat().filter(l => !l.ok).slice(-6).map(l => `- ${l.q}: jawaban "${l.a}" (kurang tepat)`).join('\n');
  return `Konteks simulasi: skenario ${st.scen ? st.scen.line : '-'}. Misi aktif: ${m ? m.nama + ' (' + m.jp + ')' : 'belum mulai/selesai'}. Instruksi misi: ${$('#instr').textContent}. Skor sementara: ${st.scores.map((s, i) => R5[i].nama + '=' + (s === null ? '-' : Math.round(s))).join(', ')}.${errs ? '\nKesalahan terakhir mahasiswa:\n' + errs : ''}`;
}

// =============== SCENARIO (apel pagi) ===============
function validScen(o) {
  if (!o || !Array.isArray(o.items)) return null;
  const shapes = ['kotak', 'silinder', 'lembaran', 'cincin', 'alat', 'bola'];
  const items = o.items.slice(0, 10).filter(i => i && typeof i.nama === 'string' && typeof i.perlu === 'boolean').map(i => ({
    nama: i.nama.slice(0, 34), perlu: i.perlu, alasan: String(i.alasan || '').slice(0, 220),
    bentuk: shapes.includes(i.bentuk) ? i.bentuk : 'kotak', warna: /^#[0-9a-f]{6}$/i.test(i.warna || '') ? i.warna : hashColor(i.nama)
  }));
  if (items.length < 8 || items.filter(i => i.perlu).length < 3 || items.filter(i => !i.perlu).length < 3) return null;
  return { line: String(o.line || 'Line kustom').slice(0, 40), ket: 'Skenario disusun AI', items };
}
function refreshScenAI() { const b = $('#genBtn'); if (b) { b.disabled = !sample; $('#genNote').textContent = sample ? 'AI akan menyusun 10 barang khas line tersebut untuk misi Ringkas.' : 'Butuh tutor AI aktif. Di mode offline, pilih salah satu skenario di atas.'; } }
function intro() {
  st.busy = true;
  const keys = Object.keys(PRESETS);
  openModal(`<div class="hd"><small>Pukul 07.30 · Apel pagi sebelum shift 1</small><h2>Wilujeng enjing, Rekan!</h2></div>
  <div class="bd"><p>Saya Kang Dadan, leader Line 3. Minggu ini line kita ikut <b>Lomba 5R antar-line</b>. Tugas Rekan hari ini membenahi stasiun kerja lewat lima misi: Ringkas, Rapi, Resik, Rawat, dan Rajin. Di akhir shift, hasilnya dinilai pakai lembar audit.</p>
  <p class="cond" style="font-weight:700;margin-bottom:6px">Pilih stasiun kerja yang mau dibenahi</p>
  <div class="scen">${keys.map(k => `<button type="button" data-k="${k}" class="${k === st.scenKey ? 'sel' : ''}">${esc(PRESETS[k].line)}<small>${esc(PRESETS[k].ket)}</small></button>`).join('')}</div>
  <p class="cond" style="font-weight:700;margin-bottom:6px">Atau minta AI menyusun skenario line lain</p>
  <div class="row"><input id="genIn" placeholder="contoh: line pengecatan bodi motor"><button id="genBtn" class="btn alt" type="button">Susun</button></div>
  <p id="genNote" class="note" style="margin-top:6px"></p>
  <p class="note">Cara main: klik atau ketuk objek di stasiun kerja. Seret untuk memutar kamera, cubit/scroll untuk zoom. Kang Dadan bisa ditanya kapan saja lewat tombol kuning di kanan bawah.</p></div>
  <div class="opts"><button id="goBtn" type="button" class="pri">Mulai misi Ringkas</button></div>`);
  refreshScenAI();
  $('#box').querySelectorAll('.scen button').forEach(b => b.addEventListener('click', () => {
    st.scenKey = b.dataset.k; st.scenSrc = 'preset'; st.scen = PRESETS[b.dataset.k];
    $('#box').querySelectorAll('.scen button').forEach(x => x.classList.toggle('sel', x === b)); $('#genNote').textContent = '';
  }));
  $('#genBtn').addEventListener('click', async () => {
    const want = $('#genIn').value.trim(); if (!want) { $('#genNote').textContent = 'Tulis dulu jenis line-nya.'; return; }
    $('#genBtn').disabled = true; $('#genNote').textContent = 'Kang Dadan sedang menyiapkan skenario…';
    const prompt = `${PERSONA}\n\nSusun skenario latihan Ringkas (Seiri) untuk stasiun kerja "${want.slice(0, 80)}" di pabrik Indonesia. Buat tepat 10 barang yang mungkin ditemukan di meja atau lantai stasiun kerja itu: 5 barang yang memang perlu ada di stasiun (alat, komponen, APD, dokumen yang berlaku) dan 5 barang yang tidak perlu (rusak, kedaluwarsa, sampah proses, barang pribadi, barang model lama). Hindari barang yang statusnya ambigu. Alasan ditulis 1 kalimat, akurat secara teknis. Balas HANYA JSON: {"line":"nama line singkat","items":[{"nama":"maks 30 karakter","perlu":true,"alasan":"…","bentuk":"kotak|silinder|lembaran|cincin|alat|bola","warna":"#rrggbb"}]}`;
    const out = validScen(await askJSON(prompt));
    $('#genBtn').disabled = !sample;
    if (!out) { $('#genNote').textContent = 'Skenario AI gagal dibuat atau tidak lolos validasi. Coba lagi atau pilih skenario siap pakai.'; return; }
    st.scen = out; st.scenSrc = 'ai';
    $('#box').querySelectorAll('.scen button').forEach(x => x.classList.remove('sel'));
    $('#genNote').textContent = `Siap: ${out.line} (${out.items.length} barang, disusun AI dan lolos validasi format).`;
  });
  $('#goBtn').addEventListener('click', () => { closeModal(); st.busy = false; if (!st.scen) st.scen = PRESETS[st.scenKey]; startMission(0); });
}

// =============== MISSIONS ===============
const m1 = { objs: [] }, m2 = { tools: [], slots: [], extra: [] }, m3 = { spots: [] }, m5 = {};
const SPOTS = [[-1.0, 0.9, 0.12], [-0.5, 0.9, -0.16], [0.05, 0.9, 0.2], [0.55, 0.9, -0.12], [1.0, 0.9, 0.16], [-1.0, 0, 1.35], [0.7, 0, 1.55], [2.1, 0, 1.65], [-2.5, 0, 1.35], [-0.1, 0, 1.95]];
let keepRow = 0, redRow = 0;

function startMission(i) {
  st.m = i; updateChips(); feedback(''); $('#std').style.display = 'none'; $('#kz').style.display = 'none';
  const r = R5[i];
  [setupRingkas, setupRapi, setupResik, setupRawat, setupRajin][i]();
  setPanel({ jp: `Misi ${i + 1} dari 5 · ${r.jp}`, title: r.nama, inti: r.inti, instr: $('#instr').dataset.next || '' });
}
function instr(t) { $('#instr').dataset.next = t; $('#instr').textContent = t; vr.body = t; vrPanelDraw(); }
function log(q, a, ok, why) { st.logs[st.m].push({ q, a, ok, why }); }
function finishMission(score, summary) {
  const i = st.m; st.scores[i] = Math.max(0, Math.min(MAX[i], score)); updateChips();
  const errs = st.logs[i].filter(l => !l.ok).length;
  feedback(`${summary}\nNilai misi ${R5[i].nama}: ${Math.round(st.scores[i])}/${MAX[i]}${errs ? ` · ${errs} keputusan perlu ditinjau` : ''}.`, errs ? '' : 'good');
  actions([
    { t: 'Umpan balik Kang Dadan', cls: 'btn alt', fn: () => missionFeedback(i) },
    { t: i < 4 ? `Lanjut ke ${R5[i + 1].nama}` : 'Lihat lembar audit', fn: () => i < 4 ? startMission(i + 1) : audit() }
  ]);
}
async function missionFeedback(i) {
  const L = st.logs[i];
  const lines = L.map(l => `- ${l.q}: ${l.a} → ${l.ok ? 'tepat' : 'kurang tepat'}${l.why ? ' (' + l.why + ')' : ''}`).join('\n');
  const fbEl = $('#fb'); fbEl.className = 'ai'; fbEl.textContent = 'Kang Dadan sedang menulis umpan balik…';
  const t = await askAI(`${PERSONA}\n\nMahasiswa baru menyelesaikan misi ${R5[i].nama} (${R5[i].jp}) pada skenario ${st.scen.line} dengan nilai ${Math.round(st.scores[i])}/${MAX[i]}. Catatan keputusannya:\n${lines}\n\nBeri umpan balik personal: satu hal yang sudah baik, jelaskan konsep di balik keputusan yang kurang tepat (kalau ada), lalu satu pertanyaan refleksi yang mengaitkan dengan pabrik nyata di Cikarang. Maksimal 120 kata.`, txt => { fbEl.textContent = txt; vr.fb = txt; });
  if (!t) {
    const bad = L.filter(l => !l.ok);
    fbEl.textContent = (bad.length ? 'Catatan dari Kang Dadan (mode offline):\n' + bad.map(l => `• ${l.q}: ${l.why}`).join('\n') : 'Mantap, semua keputusan tepat. Coba pikirkan: di line praktik kampus, barang apa yang paling sering menumpuk tanpa fungsi?') + '\n\nPertanyaan refleksi: apa yang membuat kondisi ini bisa terjadi di pabrik sungguhan?';
  } else { st.aiTexts[i] = t; }
  vr.fb = fbEl.textContent; vrPanelDraw();
}

// ---------- 1. RINGKAS ----------
function setupRingkas() {
  for (const o of m1.objs) { removePick(o); world.remove(o); } m1.objs = []; keepRow = 0; redRow = 0;
  const items = shuffle(st.scen.items); const pos = shuffle(SPOTS);
  items.forEach((it, k) => {
    const g = buildShape(it.bentuk, it.warna || hashColor(it.nama));
    const p = pos[k]; g.position.set(p[0], p[1], p[2]); g.rotation.y = (Math.random() - 0.5) * 1.2;
    if (p[1] === 0 && (it.bentuk === 'kotak' || it.bentuk === 'bola')) g.scale.setScalar(1.6);
    const lb = label(it.nama); lb.position.y = 0.32; lb.userData.isLabel = true; g.add(lb); g.userData.lb = lb;
    g.userData.item = it; world.add(g); m1.objs.push(g);
    addPick(g, onRingkas);
  });
  instr(`Stasiun ${st.scen.line} sedang berantakan. Klik setiap barang di meja dan lantai, lalu putuskan: perlu ada di stasiun kerja, atau tempel red tag.`);
  setTasks([{ t: `Periksa semua barang (0/${items.length})` }, { t: 'Pindahkan barang ber-red tag ke area red tag' }]);
  actions([{ t: 'Minta petunjuk', cls: 'btn alt', fn: () => openChat('Saya bingung menentukan barang yang perlu dan tidak perlu. Ada petunjuk?') }]);
  zRed.userData.setColor('#ffffff', 0.02);
}
async function onRingkas(g) {
  const it = g.userData.item; if (g.userData.done) return;
  const a = await choose(it.nama, 'Barang ini perlu ada di stasiun kerja?', ['Perlu, simpan di stasiun kerja', 'Tidak perlu, tempel red tag'], 'Misi Ringkas');
  const keep = a === 0, ok = keep === it.perlu;
  log(it.nama, keep ? 'disimpan' : 'red tag', ok, it.alasan);
  g.userData.done = true; removePick(g);
  toast(ok ? 'Tepat!' : 'Kurang tepat', ok ? 'good' : 'bad');
  feedback(`${ok ? 'Tepat.' : 'Kurang tepat.'} ${it.nama}: ${it.alasan}`, ok ? 'good' : 'bad');
  g.scale.setScalar(1);
  const n = m1.objs.filter(o => o.userData.done).length;
  tasks[0].t = `Periksa semua barang (${n}/${m1.objs.length})`; renderTasks();
  if (keep) {
    const x = -1.05 + (keepRow % 10) * 0.233; keepRow++;
    await tweenTo(g, new THREE.Vector3(x, 0.9, -0.3), { rot: new THREE.Euler(0, 0, 0) });
  } else {
    const tag = label('RED TAG', { bg: '#c8372d', h: 0.06 }); tag.position.y = 0.2; g.add(tag);
    const c = redRow % 3, r = Math.floor(redRow / 3); redRow++;
    await tweenTo(g, new THREE.Vector3(-4.25 + c * 0.4, 0, 0.25 + r * 0.32), { arc: 0.8, dur: 0.9 });
  }
  g.userData.lb.visible = false;
  if (n === m1.objs.length) {
    tick(0); tick(1); zRed.userData.setColor('#ffffff', 0.04);
    const okN = st.logs[0].filter(l => l.ok).length;
    finishMission(okN / m1.objs.length * 20, `Semua barang sudah diputuskan. ${okN} dari ${m1.objs.length} keputusan tepat. Barang ber-red tag menunggu keputusan akhir di area red tag.`);
  }
}

// ---------- 2. RAPI ----------
function setupRapi() {
  for (const o of m1.objs) { if (o.userData.lb) o.userData.lb.visible = false; }
  m2.tools = []; m2.slots = []; m2.extra = []; m2.b = false; st.sel = null;
  const order = shuffle(TOOLS);
  TOOLS.forEach((t, k) => {
    const g = buildTool(t.key); g.rotation.x = -Math.PI / 2; g.position.set(-0.8 + k * 0.4, TOOL_Y, 0.2); g.rotation.z = (Math.random() - 0.5) * 0.8;
    const lb = label(t.nama); lb.position.set(0, 0, 0.22); g.add(lb); g.userData = { ...g.userData, tool: t, lb };
    world.add(g); m2.tools.push(g); addPick(g, onTool);
  });
  order.forEach((t, k) => {
    const x = -0.8 + k * 0.4;
    const sil = buildTool(t.key); sil.traverse(m => { if (m.isMesh) { m.material = new THREE.MeshBasicMaterial({ color: '#5a5f62' }); m.castShadow = false; m.userData.noGlow = true; } });
    sil.scale.z = 0.05; sil.position.set(x, 1.45, -0.452); world.add(sil);
    const hit = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.6), new THREE.MeshStandardMaterial({ color: '#f2c230', transparent: true, opacity: 0, depthWrite: false }));
    hit.position.set(x, 1.45, -0.445); hit.userData.hoverOp = 0.35; hit.userData.slot = t.key; hit.userData.filled = false; world.add(hit);
    m2.slots.push(hit); addPick(hit, onSlot, hit);
  });
  instr('Bagian A: klik sebuah alat di meja, lalu klik siluet yang cocok di shadow board. Setiap alat punya tempatnya sendiri, jadi alat yang hilang langsung kelihatan.');
  setTasks([{ t: 'Gantung 5 alat di shadow board (0/5)' }, { t: 'Bagian B: tentukan tempat 3 barang sesuai frekuensi pakai' }]);
  actions([{ t: 'Minta petunjuk', cls: 'btn alt', fn: () => openChat('Apa fungsi shadow board dan bagaimana menata alat sesuai frekuensi pemakaian?') }]);
}
function onTool(g) {
  if (g.userData.placed) return;
  if (st.sel && st.sel !== g) { st.sel.position.y = TOOL_Y; }
  st.sel = g; g.position.y = TOOL_Y + 0.05; toast(`${g.userData.tool.nama} dipilih. Klik siluetnya di shadow board.`);
}
async function onSlot(hit) {
  if (hit.userData.filled) return;
  const g = st.sel; if (!g) { toast('Pilih alatnya dulu di meja.'); return; }
  const ok = g.userData.tool.key === hit.userData.slot;
  if (!ok) { log(`Gantung ${g.userData.tool.nama}`, 'siluet salah', false, 'Cocokkan bentuk alat dengan siluetnya. Siluet membuat tempat setiap alat jelas.'); toast('Bentuk siluet tidak cocok', 'bad'); feedback('Siluet itu bukan untuk alat ini. Perhatikan panjang dan bentuk ujungnya.', 'bad'); return; }
  log(`Gantung ${g.userData.tool.nama}`, 'siluet tepat', true, '');
  hit.userData.filled = true; g.userData.placed = true; removePick(g); removePick(hit); st.sel = null; g.userData.lb.visible = false;
  const n = m2.tools.filter(t => t.userData.placed).length;
  await tweenTo(g, new THREE.Vector3(hit.position.x, 1.45, -0.42), { rot: new THREE.Euler(0, 0, 0), arc: 0.15 });
  tasks[0].t = `Gantung 5 alat di shadow board (${n}/5)`; renderTasks();
  feedback('Pas. Alat tergantung di tempatnya dan siluet di belakangnya menandai posisi baku.', 'good');
  if (n === 5) { tick(0); rapiB(); }
}
const PLACES = [
  { nama: 'Bin baut M4', ket: 'diambil di setiap siklus', ans: 'reach', why: 'Barang yang dipakai setiap siklus ditaruh dalam jangkauan tangan operator supaya tidak ada gerakan mencari atau berjalan.' },
  { nama: 'Jig cadangan', ket: 'dipakai saat ganti model, kira-kira sebulan sekali', ans: 'rack', why: 'Barang yang dipakai mingguan atau bulanan cukup di rak area kerja: dekat, tapi tidak memenuhi meja.' },
  { nama: 'Manual mesin asli', ket: 'dibuka setahun sekali saat overhaul', ans: 'gudang', why: 'Barang yang sangat jarang dipakai disimpan di gudang atau arsip, dengan catatan lokasinya jelas.' }
];
const zoneTargets = {};
function rapiB() {
  if (m2.b) return; m2.b = true;
  instr('Bagian B: klik barang di sisi kanan meja, lalu klik tempat yang tepat: zona kuning di meja (dalam jangkauan), rak area kerja, atau pintu gudang. Patokannya frekuensi pemakaian:\n• Bin baut M4: diambil di setiap siklus\n• Jig cadangan: dipakai saat ganti model, kira-kira sebulan sekali\n• Manual mesin asli: dibuka setahun sekali saat overhaul');
  reachZone.material.opacity = 0.45;
  const gudangHit = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 2.1), new THREE.MeshBasicMaterial({ color: '#f2c230', transparent: true, opacity: 0, depthWrite: false })); gudangHit.userData.hoverOp = 0.3; gudangHit.position.set(-4.5, 1.05, -1.06); world.add(gudangHit);
  const rackHit = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.85, 0.55), new THREE.MeshBasicMaterial({ color: '#f2c230', transparent: true, opacity: 0, depthWrite: false })); rackHit.userData.hoverOp = 0.22; rackHit.position.set(-2.75, 0.92, -0.55); world.add(rackHit);
  Object.assign(zoneTargets, { reach: reachZone, rack: rackHit, gudang: gudangHit });
  const targetPos = { reach: () => new THREE.Vector3(-0.15 + m2.extra.filter(e => e.userData.at === 'reach').length * 0.3, 0.9, 0.24), rack: () => new THREE.Vector3(-2.75 + 0.3, 0.92, -0.55), gudang: () => new THREE.Vector3(-4.5, 0.02, -0.75) };
  for (const [k, z] of Object.entries(zoneTargets)) addPick(z, () => onPlace(k, targetPos[k]()), k === 'reach' ? reachZone : z);
  const names = { reach: 'Dalam jangkauan operator', rack: 'Rak area kerja', gudang: 'Gudang' };
  const lbs = [];
  for (const [k, z] of Object.entries(zoneTargets)) { const lb = label(names[k], { bg: '#f2c230', fg: '#1c1a10', h: 0.08 }); lb.position.copy(z.position); lb.position.y += k === 'reach' ? 0.12 : k === 'rack' ? 1.2 : 1.55; world.add(lb); lbs.push(lb); }
  m2.zoneLabels = lbs;
  PLACES.forEach((p, k) => {
    const g = buildShape(k === 2 ? 'lembaran' : 'kotak', k === 0 ? '#2f6fb5' : k === 1 ? '#6b7c88' : '#e7d9a8');
    g.position.set(0.55 + k * 0.28, 0.9, 0.12); const lb = label(p.nama, { h: 0.07 }); lb.position.y = 0.24 + k * 0.08; g.add(lb);
    g.userData = { ...g.userData, place: p, lb }; world.add(g); m2.extra.push(g); addPick(g, e => { if (e.userData.at) return; st.sel = e; m2.extra.forEach(x => x.position.y = x.userData.at ? x.position.y : 0.9); e.position.y = 0.95; toast(`${p.nama} dipilih. Klik tempatnya.`); });
  });
  tasks[1].t = 'Bagian B: tentukan tempat 3 barang (0/3)'; renderTasks();
}
async function onPlace(k, pos) {
  const g = st.sel; if (!g || !g.userData.place) { toast('Pilih barang di meja dulu (bin baut, jig cadangan, atau manual).'); return; }
  const p = g.userData.place; const ok = p.ans === k;
  log(`Tempat ${p.nama}`, k, ok, p.why);
  g.userData.at = k; removePick(g); st.sel = null; g.userData.lb.visible = false;
  toast(ok ? 'Tepat!' : 'Kurang tepat', ok ? 'good' : 'bad');
  feedback(`${ok ? 'Tepat.' : 'Kurang tepat.'} ${p.why}`, ok ? 'good' : 'bad');
  const n = m2.extra.filter(e => e.userData.at).length;
  await tweenTo(g, pos, { arc: 0.6, dur: 0.8 });
  tasks[1].t = `Bagian B: tentukan tempat 3 barang (${n}/3)`; renderTasks();
  if (n === 3) {
    tick(1); reachZone.material.opacity = 0.18;
    for (const z of Object.values(zoneTargets)) removePick(z); m2.zoneLabels.forEach(l => world.remove(l));
    const toolErr = st.logs[1].filter(l => !l.ok && l.q.startsWith('Gantung')).length;
    const placeOk = st.logs[1].filter(l => l.ok && l.q.startsWith('Tempat')).length;
    const score = Math.max(0, 10 - toolErr * 2) + placeOk / 3 * 10;
    finishMission(score, `Shadow board terisi lengkap${toolErr ? ` (${toolErr}x salah siluet)` : ''} dan ${placeOk} dari 3 barang ditempatkan sesuai frekuensi pemakaian.`);
  }
}

// ---------- 3. RESIK ----------
function setupResik() {
  m3.spots = []; m3.decided = false;
  const defs = [
    { t: 'oli', p: [0.95, 0.002, 1.05] }, { t: 'geram', p: [-0.6, 0.905, 0.05] }, { t: 'geram', p: [2.75, 1.605, 0.2] },
    { t: 'oli', p: [1.95, 0.002, 0.55], leak: true }, { t: 'geram', p: [-1.4, 0.002, 1.7] }
  ];
  defs.forEach(d => {
    const g = new THREE.Group(); g.position.set(...d.p);
    if (d.t === 'oli') { const m = new THREE.Mesh(new THREE.CircleGeometry(0.26, 24), new THREE.MeshStandardMaterial({ color: '#2a2214', roughness: 0.08, metalness: 0.2, transparent: true, opacity: 0.85 })); m.rotation.x = -Math.PI / 2; m.scale.set(1, 0.7, 1); g.add(m); }
    else for (let i = 0; i < 26; i++) { const c = box(0.02 + Math.random() * 0.02, 0.006, 0.006, mat('#b9c0c4', { metalness: 0.8, roughness: 0.3 }), (Math.random() - 0.5) * 0.3, 0.004, (Math.random() - 0.5) * 0.2, g); c.rotation.y = Math.random() * 3; c.castShadow = false; }
    const lb = label(d.t === 'oli' ? 'Ceceran oli' : 'Geram logam', { h: 0.065 }); lb.position.y = 0.18; g.add(lb);
    g.userData = { ...g.userData, hits: 3, def: d, lb }; world.add(g); m3.spots.push(g); addPick(g, onSpot);
  });
  instr('Ada ceceran oli dan geram logam di meja, mesin, dan lantai. Klik setiap kotoran beberapa kali untuk membersihkannya. Sambil membersihkan, perhatikan kalau ada yang tidak normal.');
  setTasks([{ t: 'Bersihkan 5 titik kotor (0/5)' }, { t: 'Tindak lanjuti temuan tidak normal' }]);
  actions([{ t: 'Minta petunjuk', cls: 'btn alt', fn: () => openChat('Kenapa membersihkan disebut juga memeriksa?') }]);
}
async function onSpot(g) {
  g.userData.hits--; g.scale.multiplyScalar(0.72);
  if (g.userData.hits > 0) { toast('Menyeka…'); return; }
  removePick(g); world.remove(g); g.userData.clean = true;
  const n = m3.spots.filter(s => s.userData.clean).length;
  tasks[0].t = `Bersihkan 5 titik kotor (${n}/5)`; renderTasks();
  if (g.userData.def.leak) {
    drop.visible = true; m3.leaking = true;
    feedback('Ceceran oli ini muncul lagi dari arah mesin. Lihat selang hidrolik di sisi kiri mesin: ada tetesan oli.', 'bad');
    await sleep(900);
    const a = await choose('Temuan saat Resik', 'Ada tetesan oli dari selang hidrolik mesin. Apa tindakan Rekan?', ['Lap saja, lalu lanjut kerja', 'Pasang tag abnormal dan laporkan ke maintenance', 'Biarkan, nanti dibersihkan shift berikutnya'], 'Misi Resik');
    const ok = a === 1; m3.decided = true; m3.ok = ok;
    log('Tetesan oli dari selang hidrolik', ['lap saja', 'tag abnormal & lapor', 'dibiarkan'][a], ok, 'Resik berarti membersihkan sambil memeriksa. Kebocoran harus ditandai dan dilaporkan supaya sumbernya diperbaiki, kalau tidak oli akan terus menetes dan lantai licin bisa membuat orang terpeleset.');
    abnTag.visible = true; tick(1);
    feedback(ok ? 'Tepat. Tag abnormal terpasang dan maintenance sudah diberi tahu. Kotoran yang sumbernya dibiarkan akan terus kembali.' : 'Kurang tepat. Kalau sumbernya tidak diperbaiki, oli akan terus menetes dan lantai jadi licin. Kang Dadan memasang tag abnormal dan melapor ke maintenance.', ok ? 'good' : 'bad');
    setTimeout(() => { drop.visible = false; m3.leaking = false; }, 2500);
  }
  if (n === 5 && m3.decided && !m3.fin && (m3.fin = true)) finishMission(10 + (m3.ok ? 10 : 0), 'Stasiun kerja sudah bersih dan temuan kebocoran sudah ditindaklanjuti.');
  else if (n === 5) feedback('Semua titik bersih. Selesaikan dulu tindak lanjut temuan tidak normal.', '');
}

// ---------- 4. RAWAT ----------
const COLORS = [{ n: 'Kuning', c: '#f2c230' }, { n: 'Merah', c: '#d8352a' }, { n: 'Hijau', c: '#2fb36b' }];
function setupRawat() {
  m5.r = { zones: 0, board: false };
  const std = $('#std'); std.style.display = 'block';
  std.innerHTML = `<div>Standar visual PT Sinar Mitra Presisi</div>
    <div><i style="background:#f2c230"></i>Kuning: jalur pejalan kaki dan batas area kerja</div>
    <div><i style="background:#d8352a"></i>Merah: area red tag dan barang NG</div>
    <div><i style="background:#2fb36b"></i>Hijau: area barang OK / siap kirim</div>
    <div class="note">Perusahaan dalam simulasi ini fiktif. Kode warna tiap pabrik bisa berbeda; yang penting dibakukan dan dipahami semua orang.</div>`;
  const zs = [{ z: zWalk, ans: 0 }, { z: zRed, ans: 1 }, { z: zOK, ans: 2 }];
  zs.forEach(({ z, ans }) => addPick(z, async () => {
    const a = await choose(z.userData.name, 'Pilih warna garis lantai untuk area ini sesuai standar perusahaan.', COLORS.map(c => c.n), 'Misi Rawat');
    const ok = a === ans; log(`Warna ${z.userData.name}`, COLORS[a].n, ok, `Menurut standar perusahaan, ${z.userData.name.toLowerCase()} memakai warna ${COLORS[ans].n.toLowerCase()}.`);
    z.userData.setColor(COLORS[a].c, 0.07); removePick(z); m5.r.zones++;
    toast(ok ? 'Sesuai standar' : 'Tidak sesuai standar', ok ? 'good' : 'bad');
    feedback(ok ? `Sesuai. ${z.userData.name} sekarang bergaris ${COLORS[a].n.toLowerCase()}.` : `Kurang tepat. Standar perusahaan untuk ${z.userData.name.toLowerCase()} adalah ${COLORS[ans].n.toLowerCase()}. Garis yang tidak sesuai standar membingungkan orang dari line lain.`, ok ? 'good' : 'bad');
    if (!ok) { await sleep(600); z.userData.setColor(COLORS[ans].c, 0.07); }
    tasks[0].t = `Beri garis warna pada 3 area lantai (${m5.r.zones}/3)`; renderTasks();
    if (m5.r.zones === 3) tick(0); rawatDone();
  }, z.userData.hit));
  addPick(infoBoard, () => {
    if (m5.r.board) return; m5.r.board = true; checklist.visible = true; removePick(infoBoard); tick(1);
    log('Checklist 5R harian', 'dipasang', true, ''); feedback('Checklist 5R harian terpasang di papan info line. Setiap awal shift operator mencentangnya, jadi kondisi baik tidak bergantung pada ingatan orang.', 'good'); rawatDone();
  });
  instr('Bakukan hasil tiga misi sebelumnya. Klik tiap area lantai dan beri garis warna sesuai standar perusahaan, lalu klik papan info line untuk memasang checklist 5R harian.');
  setTasks([{ t: 'Beri garis warna pada 3 area lantai (0/3)' }, { t: 'Pasang checklist 5R harian di papan info line' }]);
  actions([{ t: 'Minta petunjuk', cls: 'btn alt', fn: () => openChat('Apa bedanya Rawat dengan Resik, dan kenapa perlu standar visual?') }]);
}
function rawatDone() {
  if (m5.r.zones < 3 || !m5.r.board || m5.r.fin) return; m5.r.fin = true;
  const okZ = st.logs[3].filter(l => l.ok && l.q.startsWith('Warna')).length;
  finishMission(okZ * 5 + 5, `Area lantai sudah bergaris warna standar (${okZ} dari 3 tepat) dan checklist harian terpasang.`);
}

// ---------- 5. RAJIN ----------
function setupRajin() {
  $('#std').style.display = 'none';
  m5.found = 0; m5.resp = null; m5.kz = false;
  // penyimpangan 1: kardus kembali di lantai
  const kardus = buildShape('kotak', '#b98a55'); kardus.scale.setScalar(1.6); kardus.position.set(0.6, 0, 0.85); world.add(kardus);
  // penyimpangan 2: obeng tidak di shadow board, tergeletak di atas mesin
  const ob = m2.tools.find(t => t.userData.tool.key === 'obeng');
  if (ob) { ob.position.set(2.45, 1.6, 0.1); ob.rotation.set(-Math.PI / 2, 0, 0.6); }
  // penyimpangan 3: geram di jalur pejalan kaki
  const ger = new THREE.Group(); ger.position.set(-0.8, 0.008, 2.3); for (let i = 0; i < 30; i++) { const c = box(0.03, 0.006, 0.006, mat('#b9c0c4', { metalness: 0.8, roughness: 0.3 }), (Math.random() - 0.5) * 0.34, 0.004, (Math.random() - 0.5) * 0.24, ger); c.rotation.y = Math.random() * 3; } world.add(ger);
  const devs = [
    { o: kardus, n: 'Kardus bekas kembali di lantai dekat meja', resp: true },
    { o: ob, n: 'Obeng tidak kembali ke shadow board', why: 'Siluet obeng di shadow board kosong. Alat yang tidak dikembalikan membuat operator berikutnya mencari-cari.' },
    { o: ger, n: 'Geram logam di jalur pejalan kaki', why: 'Jalur pejalan kaki harus bebas dari benda yang bisa membuat orang terpeleset.' }
  ].filter(d => d.o);
  m5.devs = devs;
  devs.forEach(d => addPick(d.o, async () => {
    if (d.done) return; d.done = true; removePick(d.o); m5.found++;
    const tag = label('TEMUAN', { bg: '#c8372d', h: 0.06 }); tag.position.y = d.o === ob ? 0.15 : 0.35; d.o.add(tag);
    toast('Penyimpangan ditemukan', 'good');
    if (d.resp) {
      const a = await choose('Kardus itu milik Mang Ujang', 'Mang Ujang menaruh kardus kemasan di lantai karena belum ada tempat untuk kardus kosong. Bagaimana Rekan menyikapinya?', ['Tegur keras di depan rekan-rekannya', 'Ingatkan dengan baik, rapikan bersama, lalu cari tahu kenapa kardus kembali', 'Diamkan saja, rapikan sendiri diam-diam'], 'Misi Rajin · silih asuh');
      const ok = a === 1; m5.resp = ok;
      log('Menyikapi Mang Ujang', ['tegur keras', 'ingatkan & cari penyebab', 'diamkan'][a], ok, 'Rajin tumbuh dari budaya saling mengingatkan, bukan dari rasa takut. Sesuai silih asuh, ingatkan dengan baik, rapikan bersama, lalu perbaiki penyebabnya: di sini belum ada tempat untuk kardus kosong.');
      feedback(ok ? 'Tepat. Mang Ujang mengangguk dan cerita bahwa memang belum ada tempat untuk kardus kosong. Itu bahan kaizen yang bagus.' : 'Kurang tepat. Teguran keras membuat orang menutupi masalah, sedangkan diam membuat kebiasaan buruk berulang. Ingatkan dengan baik, rapikan bersama, lalu cari penyebabnya.', ok ? 'good' : 'bad');
      await tweenTo(d.o, new THREE.Vector3(-3.95 + Math.random() * 0.3, 0, 1.15), { arc: 0.6 });
    } else { log(d.n, 'ditemukan', true, d.why); feedback(`Temuan: ${d.n}. ${d.why}`, 'good'); }
    tasks[0].t = `Temukan 3 penyimpangan saat patroli (${m5.found}/3)`; renderTasks();
    if (m5.found === devs.length) { tick(0); kaizenStep(); }
  }));
  // pengecoh: barang yang sudah sesuai standar
  const fine = m2.tools.filter(t => t !== ob).slice(0, 4).map(t => t);
  for (const f of [...fine, pallet]) addPick(f, () => { toast('Ini sudah sesuai standar.'); log('Patroli', 'klik objek yang sudah sesuai', true, ''); });
  m5.fine = [...fine, pallet];
  instr('Seminggu kemudian, Kang Dadan mengajak Rekan patroli 5R. Kondisi line mulai kendor lagi. Temukan 3 penyimpangan dari standar, lalu tulis usulan kaizen supaya tidak terulang.');
  setTasks([{ t: 'Temukan 3 penyimpangan saat patroli (0/3)' }, { t: 'Tulis usulan kaizen' }]);
  actions([{ t: 'Minta petunjuk', cls: 'btn alt', fn: () => openChat('Apa saja yang perlu saya perhatikan saat patroli 5R?') }]);
}
function kaizenStep() {
  if (m5.kz) return; m5.kz = true;
  for (const f of m5.fine) removePick(f);
  $('#kz').style.display = 'block';
  instr('Tulis usulan kaizen untuk salah satu temuan (misalnya kardus yang selalu kembali). Jelaskan masalah, penyebab, usulan perbaikan, penanggung jawab dan waktu, serta dampaknya. Kang Dadan akan menilai usulanmu.');
  if (st.xr) feedback('Lepas headset atau keluar dari mode AR untuk menulis usulan kaizen di panel.', '');
  actions([{ t: 'Kirim usulan ke Kang Dadan', id: 'kzSend', fn: sendKaizen }, { t: 'Minta contoh', cls: 'btn alt', fn: () => openChat('Bisa beri contoh struktur usulan kaizen yang baik tanpa langsung memberi jawabannya?') }]);
  $('#kzText').focus();
}
function offlineKaizen(t) {
  const s = t.toLowerCase(); const crit = [
    ['Masalah jelas', /masalah|kardus|obeng|geram|terulang|kembali/], ['Penyebab', /karena|penyebab|akar|why|sebab/],
    ['Usulan konkret', /usul|buat|pasang|sediakan|tambah|ganti|tandai|label|rak|tempat/], ['Penanggung jawab & waktu', /oleh|pic|penanggung|leader|operator|tanggal|minggu|hari|shift/],
    ['Dampak', /dampak|sehingga|agar|supaya|mengurangi|hemat|aman|cepat/]];
  const res = crit.map(([n, re]) => ({ n, ok: re.test(s) }));
  const score = res.filter(r => r.ok).length * 20 * (t.length > 120 ? 1 : 0.7);
  return { skor: Math.round(score), umpan_balik: 'Penilaian mode offline (pemeriksaan kelengkapan unsur, bukan AI):\n' + res.map(r => `${r.ok ? '✔' : '✘'} ${r.n}`).join('\n') + (res.some(r => !r.ok) ? '\nLengkapi unsur yang bertanda ✘ supaya usulan bisa dijalankan.' : '\nUnsurnya lengkap. Pastikan usulanmu menyentuh penyebab, bukan hanya gejala.') };
}
async function sendKaizen() {
  const t = $('#kzText').value.trim();
  if (t.length < 40) { feedback('Usulannya masih terlalu singkat. Coba jelaskan masalah, penyebab, dan usulan perbaikannya.', 'bad'); return; }
  $('#kzSend').disabled = true; feedback('Kang Dadan sedang membaca usulanmu…', 'ai');
  let r = await askJSON(`${PERSONA}\n\nNilai usulan kaizen mahasiswa berikut untuk temuan patroli 5R di stasiun kerja (kardus kosong selalu kembali ke lantai karena belum ada tempatnya, obeng tidak dikembalikan ke shadow board, geram di jalur pejalan kaki).\n\nUsulan:\n"""${t.slice(0, 1500)}"""\n\nGunakan 5 kriteria, masing-masing 0-20: masalah dirumuskan jelas, penyebab (bukan menyalahkan orang), usulan perbaikan konkret dan masuk akal di pabrik, penanggung jawab dan waktu, dampak yang terukur atau jelas. Balas HANYA JSON: {"skor": 0-100, "kriteria":[{"nama":"…","nilai":0-20}], "umpan_balik":"maks 90 kata, ramah gaya Kang Dadan, sebut satu kekuatan dan satu saran konkret"}`);
  if (!r || typeof r.skor !== 'number') r = offlineKaizen(t);
  else r.umpan_balik = (Array.isArray(r.kriteria) ? r.kriteria.map(k => `${String(k.nama).slice(0, 40)}: ${Math.round(+k.nilai || 0)}/20`).join('\n') + '\n\n' : '') + String(r.umpan_balik || '');
  const ks = Math.max(0, Math.min(100, r.skor));
  log('Usulan kaizen', `skor ${Math.round(ks)}/100`, ks >= 60, String(r.umpan_balik).slice(0, 300));
  st.kaizen = { text: t, skor: ks, fb: r.umpan_balik }; tick(1);
  const devPts = m5.found / 3 * 9, respPts = m5.resp ? 4 : 0, kzPts = ks / 100 * 7;
  finishMission(devPts + respPts + kzPts, `Usulan kaizen dinilai ${Math.round(ks)}/100.\n\n${r.umpan_balik}`);
  $('#fb').className = 'ai';
}

// =============== AUDIT ===============
function audit() {
  st.m = 5; updateChips();
  const tot = st.scores.reduce((a, b) => a + (b || 0), 0);
  const pred = tot >= 85 ? 'Line Teladan 5R' : tot >= 70 ? 'Baik' : tot >= 55 ? 'Cukup' : 'Perlu pembinaan';
  const rows = R5.map((r, i) => `<tr><td>${r.nama} <span class="note">${r.jp}</span></td><td class="n">${Math.round(st.scores[i] || 0)} / ${MAX[i]}</td><td class="n">${st.logs[i].filter(l => !l.ok).length}</td></tr>`).join('');
  openModal(`<div class="hd"><small>Lomba 5R antar-line · ${esc(st.scen.line)}${st.scenSrc === 'ai' ? ' (skenario AI)' : ''}</small><h2>Lembar Audit 5R</h2></div>
  <div class="bd"><table class="audit"><thead><tr><th>Aspek</th><th>Nilai</th><th>Perlu ditinjau</th></tr></thead><tbody>${rows}</tbody>
  <tfoot><tr><td>Total</td><td class="n">${Math.round(tot)} / 100</td><td></td></tr></tfoot></table>
  <p>Predikat line: <span class="badge">${pred}</span></p>
  <p class="note">"Silih asah, silih asih, silih asuh." Bagikan hasil ini ke rekan sekelas dan bandingkan keputusan kalian di misi Ringkas.</p></div>
  <div class="opts"><button id="cpBtn" type="button">Salin ringkasan hasil</button><button id="clBtn" type="button">Tutup dan lihat stasiun kerja</button><button id="againBtn" type="button" class="pri">Ulangi dengan skenario lain</button></div>`);
  st.busy = true;
  $('#cpBtn').addEventListener('click', async () => {
    const txt = `Hasil Misi 5R (${st.scen.line})\n` + R5.map((r, i) => `${r.nama}: ${Math.round(st.scores[i] || 0)}/${MAX[i]}`).join('\n') + `\nTotal: ${Math.round(tot)}/100 · ${pred}` + (st.kaizen ? `\n\nUsulan kaizen:\n${st.kaizen.text}` : '');
    try { await navigator.clipboard.writeText(txt); $('#cpBtn').textContent = 'Tersalin'; } catch { $('#cpBtn').textContent = 'Gagal menyalin, salin manual dari layar'; }
  });
  $('#againBtn').addEventListener('click', () => location.reload());
  $('#clBtn').addEventListener('click', () => { closeModal(); st.busy = false; });
  setPanel({ jp: 'Selesai', title: 'Audit 5R', inti: '', instr: `Total ${Math.round(tot)}/100 · ${pred}.` });
  actions([{ t: 'Buka lembar audit', fn: audit }]);
}

// =============== CHAT TUTOR ===============
const chat = $('#chat'), msgs = $('#msgs');
const chatHist = [];
function addMsg(who, text) { const d = document.createElement('div'); d.className = 'msg ' + who; d.textContent = text; msgs.appendChild(d); msgs.scrollTop = msgs.scrollHeight; return d; }
function openChat(q) { chat.classList.add('open'); if (q) sendChat(q); else $('#chatIn').focus(); }
$('#chatBtn').addEventListener('click', () => chat.classList.contains('open') ? chat.classList.remove('open') : openChat());
$('#chatX').addEventListener('click', () => chat.classList.remove('open'));
addPick(dadan, () => openChat());
addPick(ujang, () => toast('Mang Ujang: "Punten, Kang. Saya fokus di line dulu, tanya Kang Dadan saja ya."'));
const SUGG = ['Apa itu red tag?', 'Beda Ringkas dan Rapi?', 'Kenapa membersihkan = memeriksa?', 'Apa arti silih asah, asih, asuh?'];
$('#sugg').innerHTML = SUGG.map(s => `<button type="button">${esc(s)}</button>`).join('');
$('#sugg').querySelectorAll('button').forEach(b => b.addEventListener('click', () => sendChat(b.textContent)));
addMsg('bot', 'Mangga, Rekan. Saya Kang Dadan. Tanyakan apa saja soal 5R atau misi yang sedang dikerjakan. Saya kasih petunjuk, tapi keputusan tetap di tangan Rekan.');
$('#chatForm').addEventListener('submit', e => { e.preventDefault(); const v = $('#chatIn').value.trim(); if (v) { $('#chatIn').value = ''; sendChat(v); } });
function offlineAnswer(q) {
  const s = q.toLowerCase();
  const hit = BANK.find(b => b.k.some(k => s.includes(k)));
  if (hit) return hit.a;
  const m = st.m >= 0 && st.m < 5 ? R5[st.m] : null;
  return m ? `Kita sedang di misi ${m.nama}. Intinya: ${m.inti} Coba lihat lagi instruksi di panel, lalu tanyakan istilah yang membingungkan (misalnya red tag, shadow board, atau kaizen).` : 'Tanyakan istilah 5R, misalnya red tag, shadow board, standar warna, atau kaizen.';
}
async function sendChat(q) {
  addMsg('me', q); chatHist.push({ role: 'user', content: q });
  const d = addMsg('bot', '…');
  let t = null;
  if (sample) {
    let conv = chatHist.slice(-8); while (conv.length && conv[0].role !== 'user') conv = conv.slice(1);
    conv = conv.map((h, i) => i === conv.length - 1 ? { role: 'user', content: `${PERSONA}\n\n${contextText()}\n\nPertanyaan mahasiswa: ${q}` } : { role: h.role, content: h.content });
    t = await askAI(conv, txt => { d.textContent = txt; msgs.scrollTop = msgs.scrollHeight; });
  }
  if (!t) { t = offlineAnswer(q); d.textContent = t; addMsg('note', 'Jawaban dari bank jawaban (mode offline)'); }
  chatHist.push({ role: 'assistant', content: t });
}

// =============== CAMERA VIEWS ===============
const VIEWS = { op: [[0.15, 1.75, 2.15], [0, 1.0, -0.25]], all: [[0.1, 3.6, 6.0], [-0.2, 0.85, 0.3]] };
function viewVec(k) {
  const [p, t] = VIEWS[k]; const T = new THREE.Vector3(...t), P = new THREE.Vector3(...p);
  const a = innerWidth / innerHeight, f = a < 0.8 ? 1.75 : a < 1.2 ? 1.3 : 1;
  return [P.sub(T).multiplyScalar(f).add(T), T];
}
function view(k) { const [p, t] = viewVec(k); camTween = { p0: camera.position.clone(), p1: p, t0: controls.target.clone(), t1: t, k: 0 }; }
let camTween = null;
$('#vOp').addEventListener('click', () => view('op'));
$('#vAll').addEventListener('click', () => view('all'));
{ const [p, t] = viewVec('all'); camera.position.copy(p); controls.target.copy(t); }

// =============== WEBXR (VR & AR) ===============
async function supported(mode) { try { return !!(navigator.xr && await navigator.xr.isSessionSupported(mode)); } catch (e) { return false; } }
const tmpM = new THREE.Matrix4();
const ctrls = [0, 1].map(i => {
  const c = renderer.xr.getController(i);
  const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 0, -4)]), new THREE.LineBasicMaterial({ color: '#f2c230' }));
  line.visible = false; c.add(line); c.userData.line = line;
  c.addEventListener('select', () => {
    tmpM.identity().extractRotation(c.matrixWorld);
    ray.ray.origin.setFromMatrixPosition(c.matrixWorld); ray.ray.direction.set(0, 0, -1).applyMatrix4(tmpM);
    trigger(castFrom(ray));
  });
  scene.add(c); return c;
});
async function startXR(mode) {
  if (st.xr) { renderer.xr.getSession()?.end(); return; }
  const isAR = mode === 'immersive-ar';
  const opts = isAR ? { requiredFeatures: [], optionalFeatures: ['dom-overlay', 'local-floor'], domOverlay: { root: $('#ui') } } : { optionalFeatures: ['local-floor', 'bounded-floor'] };
  try {
    const session = await navigator.xr.requestSession(mode, opts);
    renderer.xr.setReferenceSpaceType(isAR ? 'local' : 'local-floor');
    await renderer.xr.setSession(session);
    st.xr = isAR ? 'ar' : 'vr'; st.domOverlay = isAR && !!session.domOverlayState;
    if (isAR) { decor.visible = false; arBase.visible = true; scene.background = null; scene.fog = null; world.scale.setScalar(0.14); world.position.set(0, -0.55, -0.9); }
    else { world.position.set(0, 0, -1.0); ctrls.forEach(c => c.userData.line.visible = true); }
    vrPanel.visible = !st.domOverlay; vrPanelDraw();
    $('#ui').querySelectorAll('button,input,textarea,#panel').forEach(el => el.addEventListener('beforexrselect', ev => ev.preventDefault()));
    session.addEventListener('end', () => {
      st.xr = null; vrPanel.visible = false; vrChoiceHide(); world.scale.setScalar(1); world.position.set(0, 0, 0);
      decor.visible = true; arBase.visible = false; scene.background = BG; scene.fog = new THREE.Fog(BG, 12, 26);
      ctrls.forEach(c => c.userData.line.visible = false); xrLabels();
    });
    xrLabels();
  } catch (e) { toast('Sesi ' + (isAR ? 'AR' : 'VR') + ' gagal dimulai: ' + (e.message || e), 'bad'); }
}
async function xrLabels() {
  const [v, a] = await Promise.all([supported('immersive-vr'), supported('immersive-ar')]);
  $('#vVR').textContent = st.xr === 'vr' ? 'Keluar VR' : 'Mode VR'; $('#vAR').textContent = st.xr === 'ar' ? 'Keluar AR' : 'Mode AR';
  $('#vVR').dataset.ok = v ? '1' : ''; $('#vAR').dataset.ok = a ? '1' : '';
}
xrLabels();
const xrHelpHTML = mode => openModal(`<div class="hd"><small>WebXR</small><h2>${mode} belum tersedia di tampilan ini</h2></div><div class="bd">
  <p>Mode ${mode} memakai WebXR, yang butuh perangkat dan browser pendukung, dan halaman harus dibuka langsung (bukan di dalam bingkai pratinjau).</p>
  <p><b>VR:</b> buka tautan prototipe di browser headset (misalnya Meta Quest Browser), lalu tekan Mode VR. Arahkan sinar controller ke objek dan tekan trigger.</p>
  <p><b>AR:</b> buka di Chrome Android yang mendukung ARCore, tekan Mode AR, dan stasiun kerja mini akan muncul di depan kamera. Ketuk objek di layar untuk berinteraksi.</p>
  <p class="note">Tanpa perangkat XR, gunakan tombol "Sudut operator" untuk melihat dari posisi berdiri operator.</p></div>
  <div class="opts"><button type="button" class="pri" id="okX">Mengerti</button></div>`);
const xrHelp = mode => { xrHelpHTML(mode); $('#okX').addEventListener('click', closeModal); };
$('#vVR').addEventListener('click', () => $('#vVR').dataset.ok || st.xr ? startXR('immersive-vr') : xrHelp('VR'));
$('#vAR').addEventListener('click', () => $('#vAR').dataset.ok || st.xr ? startXR('immersive-ar') : xrHelp('AR'));

// =============== LOOP ===============
const clock = new THREE.Clock();
let dropT = 0;
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05);
  runTweens(dt);
  if (camTween) { camTween.k = Math.min(1, camTween.k + dt * 1.6); const k = 1 - (1 - camTween.k) ** 3; camera.position.lerpVectors(camTween.p0, camTween.p1, k); controls.target.lerpVectors(camTween.t0, camTween.t1, k); if (camTween.k >= 1) camTween = null; }
  if (drop.visible) { dropT = (dropT + dt * 1.4) % 1; drop.position.set(-0.7, 0.12 - dropT * 0.12, 0.5); }
  if (!st.xr) controls.update();
  renderer.render(scene, camera);
});
function fit() {
  const W = innerWidth, H = innerHeight; camera.aspect = W / H; renderer.setSize(W, H);
  const pr = $('#panel').getBoundingClientRect();
  if (W > 760) { const off = Math.round(pr.width + 24); camera.setViewOffset(W + off, H, off, 0, W, H); }
  else { const off = Math.round(Math.min(pr.height, H * 0.44) * 0.8); camera.setViewOffset(W, H + off, 0, off, W, H); }
  camera.updateProjectionMatrix();
}
addEventListener('resize', fit); fit();

// mulai
Promise.race([document.fonts ? document.fonts.ready : Promise.resolve(), sleep(1500)]).then(() => {
  setPanel({ jp: 'Apel pagi', title: 'Siap mulai', inti: '', instr: 'Pilih skenario stasiun kerja di jendela apel pagi.' });
  updateChips(); intro();
});
window.__dbg = { st, pickables, R5, m1, m2, m3, m5, camera, controls, view };
}
