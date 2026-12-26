import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// ---------- helpers ----------
const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const std = (o) => new THREE.MeshStandardMaterial(o);
const phys = (o) => new THREE.MeshPhysicalMaterial(o);
const mesh = (name, geo, mat) => { const m = new THREE.Mesh(geo, mat); m.name = name; return m; };
const group = (name, ...kids) => { const g = new THREE.Group(); g.name = name; kids.forEach(k => g.add(k)); return g; };
function boxAt(w, h, d, x, y, z) { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); return g; }

// ---------- materials ----------
const MAT = {
  steel: std({ name: 'steel', color: 0xa4a7ab, metalness: 1, roughness: 0.32 }),
  darkMetal: std({ name: 'darkMetal', color: 0x2a2b2f, metalness: 0.85, roughness: 0.42 }),
  blade: std({ name: 'apertureBlade', color: 0x2a2b2e, metalness: 0.85, roughness: 0.3 }),
  gold: std({ name: 'gold', color: 0xd4a94e, metalness: 1, roughness: 0.28 }),
  copper: std({ name: 'copper', color: 0xc07a4c, metalness: 1, roughness: 0.35 }),
  ceramic: std({ name: 'ceramic', color: 0xd9d3c5, metalness: 0, roughness: 0.62 }),
  blackPlastic: std({ name: 'blackPlastic', color: 0x1a1a1c, metalness: 0, roughness: 0.55 }),
  smd: std({ name: 'smdParts', color: 0x2e2a26, metalness: 0.2, roughness: 0.5 }),
  capTan: std({ name: 'capacitor', color: 0xb58a4a, metalness: 0.1, roughness: 0.45 }),
  connector: std({ name: 'connector', color: 0xe8e2d0, metalness: 0, roughness: 0.5 }),
  mirror: std({ name: 'reflexMirror', color: 0xe8ecef, metalness: 1, roughness: 0.04 }),
  sensorDie: phys({ name: 'sensorDie', color: 0x2c2346, metalness: 0.55, roughness: 0.12, iridescence: 1, iridescenceIOR: 1.7, iridescenceThicknessRange: [180, 820], clearcoat: 1, clearcoatRoughness: 0.05 }),
  glass: phys({ name: 'lensGlass', color: 0xffffff, metalness: 0, roughness: 0.02, transmission: 1, thickness: 0.25, ior: 1.52, attenuationColor: new THREE.Color(0xcfe6e0), attenuationDistance: 1.2, specularIntensity: 1, iridescence: 0.35, iridescenceIOR: 1.38, iridescenceThicknessRange: [250, 450] }),
  coverGlass: phys({ name: 'coverGlass', color: 0xffffff, metalness: 0, roughness: 0.02, transmission: 1, thickness: 0.05, ior: 1.5, attenuationColor: new THREE.Color(0x9fd8e6), attenuationDistance: 0.4 }),
};

// PCB texture
const pcbTex = canvasTex(1024, 820, (g, w, h) => {
  g.fillStyle = '#123524'; g.fillRect(0, 0, w, h);
  // ground pour noise
  for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(30,80,52,${rnd() * 0.25})`; g.fillRect(rnd() * w, rnd() * h, 2, 2); }
  // traces
  g.lineCap = 'round';
  for (let i = 0; i < 260; i++) {
    let x = rnd() * w, y = rnd() * h; g.strokeStyle = rnd() < 0.15 ? '#b88b3e' : '#2c6b45'; g.lineWidth = rnd() < 0.2 ? 4 : 1.6; g.beginPath(); g.moveTo(x, y);
    for (let k = 0; k < 4; k++) { if (rnd() < 0.5) x += (rnd() - 0.5) * 260; else y += (rnd() - 0.5) * 220; g.lineTo(x, y); }
    g.stroke();
  }
  // vias
  for (let i = 0; i < 500; i++) { const x = rnd() * w, y = rnd() * h; g.fillStyle = '#c9a050'; g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); g.fillStyle = '#0d1f16'; g.beginPath(); g.arc(x, y, 1.2, 0, 7); g.fill(); }
  // pads under parts
  for (let i = 0; i < 160; i++) { g.fillStyle = '#d1ad5f'; g.fillRect(rnd() * w, rnd() * h, 6 + rnd() * 8, 4); }
  // silkscreen
  g.fillStyle = '#e8e8e0'; g.font = 'bold 34px DejaVu Sans, sans-serif'; g.fillText('LAQTA X1  MAIN BOARD  REV 2.1', 40, h - 40);
  g.font = '18px DejaVu Sans, sans-serif';
  for (let i = 0; i < 40; i++) g.fillText(['C', 'R', 'U', 'L', 'Q', 'J'][i % 6] + (100 + Math.floor(rnd() * 800)), rnd() * (w - 60), 30 + rnd() * (h - 90));
  g.strokeStyle = '#e8e8e0'; g.lineWidth = 2; g.strokeRect(372, 250, 260, 260); // processor outline
  // mounting holes
  for (const [x, y] of [[40, 40], [w - 40, 40], [40, h - 90], [w - 40, h - 90]]) { g.fillStyle = '#d1ad5f'; g.beginPath(); g.arc(x, y, 22, 0, 7); g.fill(); g.fillStyle = '#05080a'; g.beginPath(); g.arc(x, y, 12, 0, 7); g.fill(); }
});
MAT.pcb = std({ name: 'pcb', map: pcbTex, metalness: 0.15, roughness: 0.5 });
MAT.pcbPlain = std({ name: 'pcbEdge', color: 0x143a28, metalness: 0.1, roughness: 0.55 });

const chipTex = canvasTex(512, 512, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#2a2c30'); gr.addColorStop(1, '#17181b'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(255,255,255,${rnd() * 0.04})`; g.fillRect(rnd() * w, rnd() * h, 2, 2); }
  g.fillStyle = '#cfcfcf'; g.textAlign = 'center';
  g.font = 'bold 86px DejaVu Sans, sans-serif'; g.fillText('LAQTA', w / 2, 210);
  g.font = 'bold 52px DejaVu Sans, sans-serif'; g.fillText('X1 ENGINE', w / 2, 290);
  g.font = '30px DejaVu Sans Mono, monospace'; g.fillStyle = '#9a9a9a'; g.fillText('LQ-7X  2026', w / 2, 360); g.fillText('8K60  NPU', w / 2, 400);
  g.fillStyle = '#9a9a9a'; g.beginPath(); g.arc(46, 46, 14, 0, 7); g.fill();
});
MAT.chip = std({ name: 'processorTop', map: chipTex, metalness: 0.25, roughness: 0.32 });
MAT.substrate = std({ name: 'substrate', color: 0x2f5a3c, metalness: 0.1, roughness: 0.5 });

const batTex = canvasTex(512, 860, (g, w, h) => {
  g.fillStyle = '#26272b'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#34363b'; g.fillRect(0, 560, w, 90);
  g.fillStyle = '#e9e9e6'; g.textAlign = 'center';
  g.font = 'bold 96px DejaVu Sans, sans-serif'; g.fillText('LAQTA', w / 2, 230);
  g.font = 'bold 50px DejaVu Sans, sans-serif'; g.fillText('EN-X1', w / 2, 320);
  g.font = '40px DejaVu Sans, sans-serif'; g.fillStyle = '#c8c8c8'; g.fillText('Li-ion  7.2V', w / 2, 400); g.fillText('1900mAh  14Wh', w / 2, 455);
  g.fillStyle = '#c9a24a'; g.fillRect(w / 2 - 70, 600, 140, 12);
  g.font = '26px DejaVu Sans, sans-serif'; g.fillStyle = '#8a8a8a'; g.fillText('MADE FOR LAQTA X1', w / 2, 760);
});
MAT.battery = std({ name: 'battery', map: batTex, metalness: 0.1, roughness: 0.45 });

const lcdTex = canvasTex(1024, 768, (g, w, h) => {
  const gr = g.createRadialGradient(w * 0.5, h * 0.45, 40, w * 0.5, h * 0.5, w * 0.7); gr.addColorStop(0, '#3c4a57'); gr.addColorStop(0.55, '#1e252d'); gr.addColorStop(1, '#0b0e12');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  // soft "photo" silhouette
  const sky = g.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, 'rgba(60,90,120,.55)'); sky.addColorStop(0.55, 'rgba(214,160,110,.45)'); sky.addColorStop(0.62, 'rgba(40,40,46,.7)'); sky.addColorStop(1, 'rgba(10,10,14,.9)'); g.fillStyle = sky; g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(15,15,20,.85)'; g.beginPath(); g.moveTo(0, h * 0.62); for (let x = 0; x <= w; x += 32) g.lineTo(x, h * 0.62 - 20 - Math.abs(Math.sin(x * 0.013)) * 70 - (x % 96 === 0 ? 40 : 0)); g.lineTo(w, h); g.lineTo(0, h); g.fill();
  g.fillStyle = 'rgba(255,255,255,.85)'; g.font = '30px DejaVu Sans, sans-serif';
  g.fillText('1/250', 40, h - 40); g.fillText('F8', 220, h - 40); g.fillText('ISO 400', 330, h - 40); g.fillText('[ 1250 ]', w - 190, h - 40);
  g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 3; g.strokeRect(w / 2 - 60, h / 2 - 45, 120, 90);
  g.fillStyle = 'rgba(255,255,255,.85)'; g.fillText('LAQTA X1', 40, 60);
});
MAT.lcd = std({ name: 'screenLcd', map: lcdTex, emissive: 0xffffff, emissiveMap: lcdTex, emissiveIntensity: 0.35, metalness: 0, roughness: 0.12 });

// ---------- internals ----------
function lensElement(name, r, t, z, sag = 0.18) {
  const pts = []; const n = 18;
  for (let i = 0; i <= n; i++) { const a = i / n; const rr = r * a; pts.push(new THREE.Vector2(rr, t / 2 + sag * (1 - a * a))); }
  for (let i = n; i >= 0; i--) { const a = i / n; const rr = r * a; pts.push(new THREE.Vector2(rr, -t / 2 - sag * 0.8 * (1 - a * a))); }
  const g = new THREE.LatheGeometry(pts, 64); g.rotateX(Math.PI / 2); g.translate(0, 0, z);
  const glass = mesh(name, g, MAT.glass);
  const ringG = new THREE.CylinderGeometry(r + 0.05, r + 0.05, t * 0.7, 64, 1, true); ringG.rotateX(Math.PI / 2); ringG.translate(0, 0, z);
  const ring = mesh(name + '_retainer', ringG, MAT.darkMetal); ring.material.side = THREE.DoubleSide;
  return group(name, glass, ring);
}
function apertureBlades(z, R = 1.95, r0 = 0.72) {
  const g = group('apertureBlades');
  const housingG = new THREE.RingGeometry(R - 0.12, R + 0.3, 72); housingG.translate(0, 0, z + 0.06);
  const housing = mesh('apertureHousing', housingG, MAT.darkMetal); housing.material.side = THREE.DoubleSide; g.add(housing);
  const backG = new THREE.RingGeometry(R - 0.12, R + 0.3, 72); backG.translate(0, 0, z - 0.03);
  g.add(mesh('apertureHousingBack', backG, MAT.darkMetal));
  const N = 9, h = Math.sqrt(R * R - r0 * r0), sag = 0.16;
  for (let i = 0; i < N; i++) {
    const s = new THREE.Shape();
    // blade = circular cap beyond a gently curved chord at distance r0; local origin at the pivot (r0, h)
    s.moveTo(0, 0);
    s.quadraticCurveTo(-sag * 2, -h, 0, -2 * h);
    const a0 = Math.atan2(-h, r0), a1 = Math.atan2(h, r0);
    for (let k = 1; k <= 24; k++) { const t = a0 + (a1 - a0) * (k / 24); s.lineTo(Math.cos(t) * R - r0, Math.sin(t) * R - h); }
    const bg = new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: false, curveSegments: 20 });
    const blade = mesh('blade' + i, bg, MAT.blade);
    const pivot = new THREE.Group(); pivot.name = 'bladePivot' + i;
    const a = (i / N) * Math.PI * 2; pivot.position.set(Math.cos(a) * r0 - Math.sin(a) * h, Math.sin(a) * r0 + Math.cos(a) * h, z + i * 0.005);
    pivot.rotation.z = a; pivot.add(blade); g.add(pivot);
  }
  return g;
}

function sensorStack(cx, cy, z) {
  // mount plate with opening
  const plate = new THREE.Shape(); plate.moveTo(-2.7, -2.2); plate.lineTo(2.7, -2.2); plate.lineTo(2.7, 2.2); plate.lineTo(-2.7, 2.2); plate.lineTo(-2.7, -2.2);
  const hole = new THREE.Path(); hole.moveTo(-1.45, -1.0); hole.lineTo(-1.45, 1.0); hole.lineTo(1.45, 1.0); hole.lineTo(1.45, -1.0); hole.lineTo(-1.45, -1.0); plate.holes.push(hole);
  const pg = new THREE.ExtrudeGeometry(plate, { depth: 0.16, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.03, bevelSegments: 2 }); pg.translate(cx, cy, z - 0.45);
  const screws = []; for (const [sx, sy] of [[-2.3, -1.8], [2.3, -1.8], [-2.3, 1.8], [2.3, 1.8]]) { const sg = new THREE.CylinderGeometry(0.16, 0.16, 0.12, 20); sg.rotateX(Math.PI / 2); sg.translate(cx + sx, cy + sy, z - 0.22); screws.push(sg); const head = new THREE.CylinderGeometry(0.05, 0.05, 0.13, 6); head.rotateX(Math.PI / 2); head.translate(cx + sx, cy + sy, z - 0.21); }
  const sensorMount = group('sensorMount', mesh('sensorMountPlate', pg, MAT.steel), mesh('sensorMountScrews', mergeGeometries(screws), MAT.darkMetal));
  // sensor package
  const pkg = new RoundedBoxGeometry(3.3, 2.5, 0.18, 2, 0.04); pkg.translate(cx, cy, z - 0.62);
  const die = new THREE.BoxGeometry(2.36, 1.56, 0.04); die.translate(cx, cy, z - 0.51);
  const cover = new THREE.BoxGeometry(2.7, 1.9, 0.05); cover.translate(cx, cy, z - 0.47);
  const pads = []; for (let i = 0; i < 26; i++) { const px = -1.25 + i * 0.1; pads.push(boxAt(0.05, 0.12, 0.02, cx + px, cy + 1.08, z - 0.525)); pads.push(boxAt(0.05, 0.12, 0.02, cx + px, cy - 1.08, z - 0.525)); }
  const sensor = group('sensor', mesh('sensorPackage', pkg, MAT.ceramic), mesh('sensorDie', die, MAT.sensorDie), mesh('sensorBondPads', mergeGeometries(pads), MAT.gold), mesh('sensorCoverGlass', cover, MAT.coverGlass));
  return { sensorMount, sensor };
}

function mainBoard(cx, cy, z) {
  const W = 7.4, H = 5.9;
  const board = new RoundedBoxGeometry(W, H, 0.12, 2, 0.05); board.translate(cx, cy, z);
  // uv for top face: RoundedBox has default uvs per face; good enough
  const front = z + 0.06;
  const parts = [], caps = [], conn = [], shields = [];
  for (let i = 0; i < 140; i++) { const x = cx + (rnd() - 0.5) * (W - 0.6), y = cy + (rnd() - 0.5) * (H - 0.6); if (Math.abs(x - cx) < 1.3 && Math.abs(y - cy) < 1.3) continue; const s = 0.06 + rnd() * 0.12; parts.push(boxAt(s * 1.8, s, 0.05, x, y, front + 0.025)); }
  for (let i = 0; i < 26; i++) { const x = cx + (rnd() - 0.5) * (W - 0.8), y = cy + (rnd() - 0.5) * (H - 0.8); if (Math.abs(x - cx) < 1.4 && Math.abs(y - cy) < 1.4) continue; caps.push(boxAt(0.22, 0.14, 0.12, x, y, front + 0.06)); }
  for (const [x, y, w, h] of [[-2.9, 2.3, 1.4, 0.35], [2.6, -2.4, 1.7, 0.35], [3.1, 1.4, 0.35, 1.5], [-3.1, -1.2, 0.35, 1.2]]) conn.push(boxAt(w, h, 0.22, cx + x, cy + y, front + 0.11));
  for (const [x, y, w, h] of [[-2.1, -1.9, 1.9, 1.3], [2.2, 1.9, 1.6, 1.1]]) shields.push(new RoundedBoxGeometry(w, h, 0.18, 2, 0.03).translate(cx + x, cy + y, front + 0.09));
  // processor
  const sub = new RoundedBoxGeometry(2.0, 2.0, 0.07, 2, 0.02); sub.translate(cx, cy, front + 0.035);
  const die = new RoundedBoxGeometry(1.6, 1.6, 0.14, 2, 0.03); die.translate(cx, cy, front + 0.14);
  // put chip texture on the top face only by a separate plane
  const top = new THREE.PlaneGeometry(1.52, 1.52); top.translate(cx, cy, front + 0.2105);
  const balls = []; for (let i = 0; i < 14; i++) for (let j = 0; j < 14; j++) if (i === 0 || j === 0 || i === 13 || j === 13) balls.push(boxAt(0.05, 0.05, 0.03, cx - 0.92 + i * 0.141, cy - 0.92 + j * 0.141, front + 0.012));
  const processor = group('processor', mesh('processorSubstrate', sub, MAT.substrate), mesh('processorBody', die, MAT.darkMetal), mesh('processorMark', top, MAT.chip), mesh('processorContacts', mergeGeometries(balls), MAT.gold));
  const boardG = group('mainBoard',
    mesh('mainBoardPcb', board, MAT.pcbPlain),
    mesh('mainBoardTop', new THREE.PlaneGeometry(W - 0.08, H - 0.08).translate(cx, cy, front + 0.002), MAT.pcb),
    mesh('mainBoardSmd', mergeGeometries(parts), MAT.smd),
    mesh('mainBoardCapacitors', mergeGeometries(caps), MAT.capTan),
    mesh('mainBoardConnectors', mergeGeometries(conn), MAT.connector),
    mesh('mainBoardShields', mergeGeometries(shields), MAT.steel));
  return { boardG, processor };
}

// ---------- main ----------
const PART = {
  body: [0], strapLugs: [16], hotShoe: [8, 26, 33, 34, 35, 36, 39], shutterButton: [20],
  modeDial: [5], commandDial: [6], powerSwitch: [7, 28], topLcd: [10],
  buttons: [13, 14, 17, 18, 19, 21, 22, 23, 24, 25, 27, 29, 30, 31, 32, 40, 41, 42],
  viewfinder: [4, 9], screenFrame: [11], lensRelease: [12], lensSwitches: [15, 37, 38],
  lensBarrel: [1], focusRing: [2], zoomRing: [3],
};

export async function build(scaleTo = 0.1) {
  const gltf = await new GLTFLoader().loadAsync('split.glb');
  const src = gltf.scene; src.updateMatrixWorld(true);
  const byIdx = {}; src.traverse(o => { if (o.isMesh) { const m = /^c(\d+)$/.exec(o.name); if (m) byIdx[+m[1]] = o; else byIdx[o.name] = o; } });
  const all = Object.keys(byIdx).filter(k => /^\d+$/.test(k)).map(Number);
  const used = new Set(Object.values(PART).flat()); const left = all.filter(i => !used.has(i)); if (left.length) PART.buttons.push(...left);

  // body material: matte, with metal/rough map from luminance
  const bodyMat = byIdx[0].material.clone(); bodyMat.name = 'cameraBody';
  const img = bodyMat.map.image; const S = 1024; const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'); g.drawImage(img, 0, 0, S, S);
  const d = g.getImageData(0, 0, S, S); const a = d.data;
  for (let i = 0; i < a.length; i += 4) { const l = (a[i] * 0.3 + a[i + 1] * 0.59 + a[i + 2] * 0.11) / 255; const metal = l > 0.55 && Math.abs(a[i] - a[i + 2]) < 18 ? 200 : 0; const rough = Math.round(255 * Math.min(0.85, Math.max(0.28, 0.78 - l * 0.6 + (metal ? -0.2 : 0)))); a[i] = 255; a[i + 1] = rough; a[i + 2] = metal; a[i + 3] = 255; }
  g.putImageData(d, 0, 0); const mr = new THREE.CanvasTexture(c); mr.flipY = false; mr.colorSpace = THREE.NoColorSpace;
  bodyMat.metalnessMap = mr; bodyMat.roughnessMap = mr; bodyMat.metalness = 1; bodyMat.roughness = 1; bodyMat.color.set(0xffffff);

  const root = new THREE.Group(); root.name = 'LaqtaX1';
  const take = (name, idxs) => { const grp = group(name); idxs.forEach(i => { const m = byIdx[i]; const mm = new THREE.Mesh(m.geometry, bodyMat); mm.name = idxs.length === 1 ? name + 'Mesh' : name + '_' + i; grp.add(mm); }); return grp; };

  const body = take('body', PART.body);
  const dials = group('dialsAndButtons', take('modeDial', PART.modeDial), take('commandDial', PART.commandDial), take('powerSwitch', PART.powerSwitch), take('topLcd', PART.topLcd), take('buttons', PART.buttons), take('lensRelease', PART.lensRelease));
  const shutter = take('shutterButton', PART.shutterButton);
  const hotShoe = take('hotShoe', PART.hotShoe);
  const lugs = take('strapLugs', PART.strapLugs);
  const viewfinder = take('viewfinder', PART.viewfinder);

  // screen: frame + LCD panel + hinge
  const fb = new THREE.Box3().setFromObject(byIdx[11]);
  const sc = fb.getCenter(new THREE.Vector3()); const ss = fb.getSize(new THREE.Vector3());
  const lcdG = new THREE.PlaneGeometry(ss.x - 0.42, ss.y - 0.42); lcdG.rotateY(Math.PI); lcdG.translate(sc.x, sc.y, fb.min.z - 0.005);
  // plane uvs are fine, flipY=false means flip v
  const hingeG = new THREE.CylinderGeometry(0.13, 0.13, ss.x * 0.86, 24); hingeG.rotateZ(Math.PI / 2); hingeG.translate(sc.x, fb.min.y + 0.05, fb.max.z - 0.05);
  const bayG = new THREE.PlaneGeometry(ss.x - 0.1, ss.y - 0.1); bayG.rotateY(Math.PI); bayG.translate(sc.x, sc.y, fb.max.z + 0.06);
  body.add(mesh('screenBay', bayG, MAT.blackPlastic));
  const screen = group('screen', ...take('screenFrame', PART.screenFrame).children, mesh('screenLcd', lcdG, MAT.lcd));
  const screenHinge = group('screenHinge', mesh('screenHingeBarrel', hingeG, MAT.darkMetal));
  const hp = new THREE.Vector3(sc.x, fb.min.y + 0.05, fb.max.z - 0.05); screen.position.copy(hp); screen.children.forEach(ch => ch.position.sub(hp));

  // lens: axis from front glass
  const lf = byIdx['lens_1']; const lb = new THREE.Box3().setFromObject(lf); const axis = lb.getCenter(new THREE.Vector3());
  const lensGlassFront = group('lensGlassFront', mesh('lensGlassFrontMesh', lf.geometry, MAT.glass));
  const barrel = take('lensBarrel', PART.lensBarrel); take('lensSwitches', PART.lensSwitches).children.slice().forEach(ch => barrel.add(ch));
  const focusRing = take('focusRing', PART.focusRing); const zoomRing = take('zoomRing', PART.zoomRing);
  const elements = group('lensElements');
  const rear = mesh('lensElementRearCap', byIdx['lens_0'].geometry, MAT.glass);
  [[2.1, 0.3, 6.3, 0.26], [1.95, 0.16, 4.9, 0.06], [1.62, 0.34, 3.7, 0.22], [1.5, 0.14, 1.6, -0.08], [1.35, 0.28, 0.6, 0.18]].forEach(([r, t, z, s], i) => {
    const e = lensElement('lensElement' + i, r, t, 0, s); e.position.set(axis.x, axis.y, z); elements.add(e);
  });
  elements.add(group('lensElementRear', rear));
  const blades = apertureBlades(0, 1.85); blades.position.set(axis.x, axis.y, 2.65);

  // internals
  const sensorZ = -3.3;
  const { sensorMount, sensor } = sensorStack(axis.x, axis.y, sensorZ);
  const { boardG, processor } = mainBoard(axis.x - 0.2, axis.y + 0.3, -5.3);
  // mirror
  const mg = new THREE.BoxGeometry(2.7, 0.03, 1.95); const mirror = mesh('reflexMirrorMesh', mg, MAT.mirror); const mirrorG = group('reflexMirror', mirror); mirror.rotation.x = -Math.PI / 4; mirrorG.position.set(axis.x, axis.y + 0.1, -1.7);
  // battery in the grip (grip side = -x)
  const batG = new RoundedBoxGeometry(1.45, 3.7, 2.2, 3, 0.12); const bat = mesh('batteryCell', batG, MAT.battery);
  const contacts = []; for (let i = 0; i < 3; i++) contacts.push(boxAt(0.18, 0.04, 0.26, -0.35 + i * 0.35, -1.86, 0.4));
  const battery = group('battery', bat, mesh('batteryContacts', mergeGeometries(contacts), MAT.gold)); battery.position.set(-4.75, 2.55, -1.1);
  const doorG = new RoundedBoxGeometry(1.9, 0.14, 2.55, 2, 0.05); const door = mesh('batteryDoorPanel', doorG, MAT.blackPlastic);
  const latch = mesh('batteryDoorLatch', boxAt(0.5, 0.06, 0.25, 0, -0.08, 1.05), MAT.darkMetal);
  const batteryDoor = group('batteryDoor', door, latch); batteryDoor.position.set(-4.75, 0.78, -1.1);

  // assemble hierarchy
  const lens = group('lens', barrel, focusRing, zoomRing, elements, blades, lensGlassFront);
  const internals = group('internals', mirrorG, sensorMount, sensor, boardG, processor, battery);
  screenHinge.children.forEach(ch => { ch.position.sub(hp); }); screen.add(screenHinge);
  root.add(body, dials, shutter, hotShoe, lugs, viewfinder, screen, batteryDoor, lens, internals);

  // exploded offsets (model units before scaling, + rotation in radians)
  const E = (o, p, r) => { o.userData.explode = p; if (r) o.userData.explodeRot = r; };
  E(body, [0, 7.5, -1.5]); E(dials, [0, 8.6, -1.5]); E(shutter, [0, 9.8, -1.5]); E(hotShoe, [0, 10.2, -1.9]); E(lugs, [2.2, 7.5, -1.5]); E(viewfinder, [0, 8.4, -3.0]);
  E(screen, [0, -0.6, -4.2], [-0.45, 0, 0]);
  E(batteryDoor, [0, -5.6, 0], [0, 0, 0.5]); E(battery, [0, -3.3, 0]);
  E(sensorMount, [0, 0, 0.4]); E(sensor, [0, 0, -0.6]); E(boardG, [0, 0, -2.6]); E(processor, [0, 0, -1.3]); E(mirrorG, [0, 2.6, 0.6]);
  E(barrel, [0, 0, 3.0]); E(zoomRing, [0, 0, 3.6]); E(focusRing, [0, 0, 4.6]); E(blades, [0, 0, 11.65]); E(lensGlassFront, [0, 0, 13.7]);
  elements.children.forEach((e, i) => E(e, [0, 0, [13.3, 13.6, 14.1, 15.0, 15.4, 9.33][i] ?? 10]));
  lens.userData.axis = [axis.x, axis.y];

  // recenter on body, scale
  const bb = new THREE.Box3().setFromObject(body); const ctr = bb.getCenter(new THREE.Vector3());
  const wrap = group('LaqtaX1Scene'); root.position.set(-ctr.x * scaleTo, -ctr.y * scaleTo, -ctr.z * scaleTo); root.scale.setScalar(scaleTo); wrap.add(root);
  root.userData.unitScale = scaleTo; root.userData.source = 'camera.glb from user (source and license unknown), logos replaced with LAQTA';
  return wrap;
}

export function applyExplode(root, t) {
  root.traverse(o => {
    if (!o.userData.explode) return;
    if (!o.userData.base) o.userData.base = { p: o.position.clone(), r: o.rotation.clone() };
    const b = o.userData.base, e = o.userData.explode, r = o.userData.explodeRot || [0, 0, 0];
    o.position.set(b.p.x + e[0] * t, b.p.y + e[1] * t, b.p.z + e[2] * t);
    o.rotation.set(b.r.x + r[0] * t, b.r.y + r[1] * t, b.r.z + r[2] * t);
  });
}

export async function exportGLB(obj) {
  return new Promise((res, rej) => new GLTFExporter().parse(obj, (buf) => res(buf), rej, { binary: true, maxTextureSize: 2048 }));
}
