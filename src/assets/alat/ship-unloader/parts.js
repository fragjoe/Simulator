// Bagian bantu khusus Ship Unloader (U): kotak meruncing, pagar, tangga miring, kabin operator.
// Dipakai bersama oleh gantry.js, turret.js, boom.js, intake.js.
import * as THREE from 'three';
import { rbox, cyl, pipeBetween, at, nm, BEVEL_PRESET, canvasTexture } from '../../../core/helpers.js';
import { M } from '../../../core/materials.js';

const lerp = THREE.MathUtils.lerp;

// Lathe dengan titik di sumbu (r = 0) menghasilkan normal nol di kutub → arahkan ke atas/bawah (R-MESH-01).
export function poleFix(m) {
  const g = m.geometry;
  const n = g.attributes.normal;
  const pos = g.attributes.position;
  g.computeBoundingBox();
  const midY = (g.boundingBox.min.y + g.boundingBox.max.y) / 2;
  for (let i = 0; i < n.count; i++) {
    if (Math.hypot(n.getX(i), n.getY(i), n.getZ(i)) < 1e-4) n.setXYZ(i, 0, pos.getY(i) >= midY ? 1 : -1, 0);
  }
  n.needsUpdate = true;
  return m;
}

// Kotak meruncing tegak (frustum persegi ber-bevel), alas di y = 0, puncak di y = h.
// Kemiringan kecil (< 3°) sehingga normal bawaan RoundedBox tetap benar (R-FORM-02).
export function taperBoxY(w0, d0, w1, d1, h, mat, preset = BEVEL_PRESET.structural) {
  const W = Math.max(w0, w1);
  const D = Math.max(d0, d1);
  const m = rbox(W, h, D, mat, preset);
  const pos = m.geometry.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const t = (y + h / 2) / h;
    pos.setX(i, pos.getX(i) * (lerp(w0, w1, t) / W));
    pos.setZ(i, pos.getZ(i) * (lerp(d0, d1, t) / D));
    pos.setY(i, y + h / 2);
  }
  pos.needsUpdate = true;
  m.geometry.computeBoundingBox();
  m.geometry.computeBoundingSphere();
  return m;
}

// Kotak meruncing memanjang +Z (z = 0..len), muka atas rata di y = 0, tinggi h0 → h1, lebar w0 → w1.
export function taperBoxZ(w0, h0, w1, h1, len, mat, preset = BEVEL_PRESET.structural) {
  const W = Math.max(w0, w1);
  const H = Math.max(h0, h1);
  const m = rbox(W, H, len, mat, preset);
  const pos = m.geometry.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const z = pos.getZ(i);
    const t = (z + len / 2) / len;
    const hz = lerp(h0, h1, t);
    pos.setY(i, (pos.getY(i) - H / 2) * (hz / H));
    pos.setX(i, pos.getX(i) * (lerp(w0, w1, t) / W));
    pos.setZ(i, z + len / 2);
  }
  pos.needsUpdate = true;
  m.geometry.computeBoundingBox();
  m.geometry.computeBoundingSphere();
  return m;
}

// Balok kotak lurus antara dua titik (pengaku, kaki A-frame). Penampang w × w.
export function boxBetween(a, b, w, mat, name, preset = BEVEL_PRESET.steel) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  const m = rbox(w, len, w, mat, preset);
  m.position.copy(a).add(b).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  return name ? nm(name, m) : m;
}

// Pagar pengaman 1,1 m mengikuti polyline (tiang tiap ≤ 1,6 m, pegangan atas & tengah, papan kaki).
export function railing(points, mat, { height = 1.1, name = 'handrail', toe = true, closed = false } = {}) {
  const g = new THREE.Group();
  g.name = name;
  const pts = closed ? [...points, points[0]] : points;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    const len = a.distanceTo(b);
    if (len < 0.05) continue;
    const n = Math.max(1, Math.ceil(len / 1.6));
    for (let k = 0; k <= n; k++) {
      if (k === 0 && i > 0) continue;
      const p = a.clone().lerp(b, k / n);
      g.add(pipeBetween(p, p.clone().add(new THREE.Vector3(0, height, 0)), 0.024, mat, `${name}Post`));
    }
    const up = new THREE.Vector3(0, height, 0);
    const mid = new THREE.Vector3(0, height * 0.5, 0);
    g.add(pipeBetween(a.clone().add(up), b.clone().add(up), 0.024, mat, `${name}Top`));
    g.add(pipeBetween(a.clone().add(mid), b.clone().add(mid), 0.018, mat, `${name}Mid`));
    if (toe) {
      const dir = new THREE.Vector3().subVectors(b, a);
      const tb = rbox(0.008, 0.1, len, mat, BEVEL_PRESET.plate);
      tb.position.copy(a).add(b).multiplyScalar(0.5);
      tb.position.y += 0.05;
      tb.rotation.y = Math.atan2(dir.x, dir.z);
      g.add(nm(`${name}Toe`, tb));
    }
  }
  return g;
}

// Tangga miring (stringer kanal + anak tangga grating + pegangan kedua sisi) dari titik bawah a ke titik atas b.
// Lebar tangga tegak lurus arah horizontal a→b.
export function stair(a, b, width, mats, name = 'stair') {
  const g = new THREE.Group();
  g.name = name;
  const dir = new THREE.Vector3().subVectors(b, a);
  const horiz = new THREE.Vector3(dir.x, 0, dir.z);
  const run = horiz.length();
  const side = new THREE.Vector3(-horiz.z, 0, horiz.x).normalize().multiplyScalar(width / 2);
  for (const s of [-1, 1]) {
    const o = side.clone().multiplyScalar(s);
    g.add(boxBetween(a.clone().add(o), b.clone().add(o), 0.16, mats.dark, `${name}Stringer`, BEVEL_PRESET.plate));
    const up = new THREE.Vector3(0, 1.0, 0);
    g.add(pipeBetween(a.clone().add(o).add(up), b.clone().add(o).add(up), 0.022, mats.yellow, `${name}Handrail`));
    const n = Math.max(2, Math.ceil(a.distanceTo(b) / 2.2));
    for (let k = 0; k <= n; k++) {
      const p = a.clone().lerp(b, k / n).add(o);
      g.add(pipeBetween(p, p.clone().add(up), 0.022, mats.yellow, `${name}Post`));
    }
  }
  const steps = Math.max(2, Math.round(dir.y / 0.2));
  const yaw = Math.atan2(horiz.x, horiz.z);
  for (let k = 1; k < steps; k++) {
    const p = a.clone().lerp(b, k / steps);
    const t = rbox(width - 0.04, 0.04, Math.min(0.26, run / steps + 0.04), mats.grating, BEVEL_PRESET.plate);
    t.position.copy(p);
    t.rotation.y = yaw;
    g.add(nm(`${name}Tread`, t));
  }
  return g;
}

// Kaca kabin: memantulkan langit, sedikit tembus (penanda-nyata B).
export function glassMaterial() {
  return new THREE.MeshStandardMaterial({
    color: 0x9fbfd2, roughness: 0.06, metalness: 0.35, transparent: true, opacity: 0.42, depthWrite: false, side: THREE.DoubleSide,
  });
}

// Kabin operator: badan kotak, muka depan (+Z) miring ke luar + kaca lantai depan, bingkai, wiper, pintu sisi, unit AC.
// Alas kabin di y = 0, depan menghadap +Z. Ukuran 2,4 × 2,5 × 2,8 m (❓ asumsi proporsi kabin crane pelabuhan).
export function buildCab(mats, name = 'operatorCab') {
  const g = new THREE.Group();
  g.name = name;
  const w = 2.4, h = 2.5, d = 2.8;
  const body = new THREE.Group();
  body.name = `${name}Body`;
  // lantai & atap
  body.add(nm('cabFloor', at(rbox(w, 0.16, d, mats.body, BEVEL_PRESET.steel), 0, 0.08, 0)));
  body.add(nm('cabRoof', at(rbox(w + 0.16, 0.14, d + 0.25, mats.body, BEVEL_PRESET.steel), 0, h - 0.07, 0.05)));
  // dinding belakang & sisi (dengan jendela sisi berupa lubang bingkai)
  body.add(nm('cabRearWall', at(rbox(w, h - 0.3, 0.08, mats.body, BEVEL_PRESET.plate), 0, h / 2, -d / 2 + 0.04)));
  for (const s of [-1, 1]) {
    // dinding sisi: bagian bawah, tiang belakang, & tiang depan → jendela sisi terbuka berbingkai
    body.add(nm('cabSideWall', at(rbox(0.08, 1.0, d, mats.body, BEVEL_PRESET.plate), (s * w) / 2, 0.66, 0)));
    body.add(nm('cabSidePost', at(rbox(0.08, h - 1.3, 0.5, mats.body, BEVEL_PRESET.plate), (s * w) / 2, 1.16 + (h - 1.3) / 2, -d / 2 + 0.25)));
    body.add(nm('cabSidePost', at(rbox(0.1, h - 1.3, 0.1, mats.dark, BEVEL_PRESET.plate), (s * w) / 2, 1.16 + (h - 1.3) / 2, d / 2 - 0.05)));
    body.add(nm('cabSideSill', at(rbox(0.12, 0.06, d - 0.5, mats.dark, BEVEL_PRESET.plate), (s * w) / 2, 1.19, 0.25)));
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(d - 0.6, h - 1.36), mats.glass);
    sg.rotation.y = Math.PI / 2;
    sg.position.set((s * w) / 2 - s * 0.015, 1.18 + (h - 1.36) / 2, 0.22);
    body.add(nm('cabSideGlass', sg));
  }
  // muka depan miring ke luar (bawah masuk) agar operator bisa melihat ke bawah palka
  const frontLean = 0.35;
  const fBot = new THREE.Vector3(0, 0.6, d / 2 - frontLean);
  const fTop = new THREE.Vector3(0, h - 0.14, d / 2);
  for (const s of [-1, 1]) {
    body.add(pipeBetween(fBot.clone().setX((s * w) / 2 - s * 0.04), fTop.clone().setX((s * w) / 2 - s * 0.04), 0.045, mats.dark, 'cabFrontPillar'));
  }
  body.add(pipeBetween(fBot.clone().setX(0), fTop.clone().setX(0), 0.03, mats.dark, 'cabFrontMullion'));
  body.add(nm('cabFrontSill', at(rbox(w, 0.5, 0.08, mats.body, BEVEL_PRESET.plate), 0, 0.35, d / 2 - frontLean)));
  // kaca lantai depan (lihat ke palka)
  const fg = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.12, fTop.distanceTo(fBot)), mats.glass);
  fg.position.copy(fBot).add(fTop).multiplyScalar(0.5);
  fg.rotation.x = -Math.atan2(frontLean, fTop.y - fBot.y);
  body.add(nm('cabFrontGlass', fg));
  // wiper & visor
  const wp = pipeBetween(new THREE.Vector3(-0.5, 0.95, d / 2 - frontLean + 0.1), new THREE.Vector3(-0.2, 1.75, d / 2 - frontLean * 0.45 + 0.06), 0.012, mats.dark, 'cabWiper');
  body.add(wp);
  body.add(nm('cabVisor', at(rbox(w + 0.2, 0.05, 0.45, mats.body, BEVEL_PRESET.plate), 0, h - 0.18, d / 2 + 0.2)));
  // pintu belakang berbingkai + gagang
  body.add(nm('cabDoorFrame', at(rbox(0.9, 2.0, 0.04, mats.dark, BEVEL_PRESET.plate), 0.55, 1.1, -d / 2 - 0.02)));
  body.add(nm('cabDoor', at(rbox(0.8, 1.9, 0.04, mats.body, BEVEL_PRESET.plate), 0.55, 1.1, -d / 2 - 0.045)));
  body.add(nm('cabDoorHandle', at(rbox(0.12, 0.03, 0.04, mats.steel, BEVEL_PRESET.plate), 0.25, 1.1, -d / 2 - 0.08)));
  // unit AC di atap
  body.add(nm('cabAirCon', at(rbox(1.0, 0.32, 0.8, mats.steel, BEVEL_PRESET.steel), -0.4, h + 0.16, -0.6)));
  g.add(body);
  g.userData.size = { w, h, d };
  return g;
}

// Tekstur rambu kecil (kapasitas & nama tipe) untuk pelat nama di turret.
export function nameplateTexture(lines) {
  return canvasTexture(512, 128, (ctx, w, h) => {
    ctx.fillStyle = '#f2f0ea';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#2e3237';
    ctx.font = 'bold 52px Inter, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(lines[0], w / 2, 58);
    ctx.font = '34px Inter, Arial, sans-serif';
    ctx.fillText(lines[1] ?? '', w / 2, 108);
  });
}

export { M };
