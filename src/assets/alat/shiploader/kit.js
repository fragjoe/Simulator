// Alat bantu kecil khusus Shiploader (L): rangka kisi, pagar, tangga, material biji & kaca.
// Semua satuan meter, deterministik (tanpa Math.random / Date.now).
import * as THREE from 'three';
import { rbox, cyl, pipeBetween, nm, at, canvasTexture, BEVEL_PRESET } from '../../../core/helpers.js';
import { createRng } from '../../../core/rng.js';

export const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const DEG = Math.PI / 180;

// Kotak bernama dengan bevel per kelas material (BEVEL_PRESET).
export function box(name, w, h, d, mat, x, y, z, preset = 'steel') {
  return nm(name, at(rbox(w, h, d, mat, BEVEL_PRESET[preset] ?? BEVEL_PRESET.steel), x, y, z));
}

// Rangka kisi kotak sepanjang sumbu lokal +Z (dari z0 ke z1).
// 4 chord pipa + rangka sisi Warren (vertikal + diagonal) + pengaku lateral atas & bawah.
// halfW = setengah lebar (x), yTop / yBot = elevasi chord.
export function boxTruss(group, { name, z0, z1, halfW, yTop, yBot, rChord, rBrace, panel = 2.6, mat, braceTop = true }) {
  const len = z1 - z0;
  const n = Math.max(2, Math.round(len / panel));
  const step = len / n;
  for (const sx of [-1, 1]) {
    for (const y of [yTop, yBot]) {
      group.add(pipeBetween(V3(sx * halfW, y, z0), V3(sx * halfW, y, z1), rChord, mat, `${name}Chord`));
    }
  }
  for (let i = 0; i <= n; i++) {
    const z = z0 + i * step;
    for (const sx of [-1, 1]) {
      group.add(pipeBetween(V3(sx * halfW, yBot, z), V3(sx * halfW, yTop, z), rBrace, mat, `${name}Vertical`));
    }
    // balok lintang atas & bawah tiap panel
    group.add(pipeBetween(V3(-halfW, yBot, z), V3(halfW, yBot, z), rBrace, mat, `${name}CrossBeam`));
    if (braceTop) group.add(pipeBetween(V3(-halfW, yTop, z), V3(halfW, yTop, z), rBrace, mat, `${name}CrossBeam`));
    if (i < n) {
      const za = z;
      const zb = z + step;
      const up = i % 2 === 0;
      for (const sx of [-1, 1]) {
        group.add(pipeBetween(V3(sx * halfW, up ? yBot : yTop, za), V3(sx * halfW, up ? yTop : yBot, zb), rBrace, mat, `${name}Diagonal`));
      }
      group.add(pipeBetween(V3(-halfW, yBot, za), V3(halfW, yBot, zb), rBrace * 0.8, mat, `${name}LateralBrace`));
      if (braceTop) group.add(pipeBetween(V3(halfW, yTop, za), V3(-halfW, yTop, zb), rBrace * 0.8, mat, `${name}LateralBrace`));
    }
  }
  return { n, step };
}

// Pagar pengaman lurus (tiang + pegangan atas + pegangan tengah + pelat kaki), tinggi 1,1 m (📐 standar pagar industri).
export function railRun(group, a, b, mat, { h = 1.1, step = 1.6, name = 'handrail', toe = null } = {}) {
  const len = a.distanceTo(b);
  const n = Math.max(1, Math.round(len / step));
  const up = V3(0, 1, 0);
  for (let i = 0; i <= n; i++) {
    const p = a.clone().lerp(b, i / n);
    group.add(pipeBetween(p, p.clone().addScaledVector(up, h), 0.024, mat, `${name}Post`));
  }
  group.add(pipeBetween(a.clone().addScaledVector(up, h), b.clone().addScaledVector(up, h), 0.024, mat, `${name}TopRail`));
  group.add(pipeBetween(a.clone().addScaledVector(up, h * 0.5), b.clone().addScaledVector(up, h * 0.5), 0.018, mat, `${name}MidRail`));
  if (toe) {
    const mid = a.clone().lerp(b, 0.5);
    const t = rbox(len, 0.12, 0.012, toe, { bevel: 0.004, seg: 1 });
    t.position.copy(mid).addScaledVector(up, 0.07);
    t.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x);
    group.add(nm(`${name}ToePlate`, t));
  }
}

// Tangga miring (2 stringer + anak tangga grating + pegangan kiri-kanan) dari a (bawah) ke b (atas), lebar w.
// a dan b berbeda di X & Y saja (tangga sejajar sumbu X).
export function stairX(group, a, b, w, { stringer, tread, rail, name = 'accessStairs' }) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy);
  const ang = Math.atan2(dy, dx);
  const mid = a.clone().lerp(b, 0.5);
  for (const sz of [-1, 1]) {
    const s = rbox(len, 0.22, 0.05, stringer, BEVEL_PRESET.plate);
    s.position.set(mid.x, mid.y, mid.z + sz * w / 2);
    s.rotation.z = ang;
    group.add(nm(`${name}Stringer`, s));
  }
  const nSteps = Math.max(2, Math.round(dy / 0.2));
  for (let i = 1; i < nSteps; i++) {
    const p = a.clone().lerp(b, i / nSteps);
    const t = rbox(0.26, 0.035, w - 0.06, tread, { bevel: 0.004, seg: 1 });
    t.position.set(p.x, p.y + 0.06, p.z);
    group.add(nm(`${name}Tread`, t));
  }
  for (const sz of [-1, 1]) {
    const off = V3(0, 1.0, sz * w / 2);
    group.add(pipeBetween(a.clone().add(off), b.clone().add(off), 0.024, rail, `${name}Handrail`));
    const n = Math.max(2, Math.round(len / 1.6));
    for (let i = 0; i <= n; i++) {
      const p = a.clone().lerp(b, i / n).add(V3(0, 0, sz * w / 2));
      group.add(pipeBetween(p, p.clone().add(V3(0, 1.0, 0)), 0.022, rail, `${name}Post`));
    }
  }
}

// Silinder lurus antara dua titik yang panjangnya bisa diubah tiap frame (tali, silinder hidrolik, selang).
export function stretchCyl(name, r, mat) {
  const m = cyl(r, r, 1, mat);
  m.geometry.translate(0, 0.5, 0); // alas di 0, ujung di +1
  m.name = name;
  // Panjang diubah lewat posisi verteks (bukan skala) agar resolusi lengkung terbaca benar oleh cek-faceting.
  const pos = m.geometry.attributes.position;
  const baseY = Float32Array.from({ length: pos.count }, (_, i) => pos.getY(i));
  const up = V3(0, 1, 0);
  const tmp = V3();
  m.userData.length = 1;
  m.userData.setEnds = (a, b) => {
    tmp.subVectors(b, a);
    const L = Math.max(1e-3, tmp.length());
    if (Math.abs(L - m.userData.length) > 1e-5) {
      for (let i = 0; i < pos.count; i++) pos.setY(i, baseY[i] * L);
      pos.needsUpdate = true;
      m.geometry.computeBoundingSphere();
      m.geometry.computeBoundingBox();
      m.userData.length = L;
    }
    m.position.copy(a);
    m.quaternion.setFromUnitVectors(up, tmp.normalize());
  };
  return m;
}

const GRAIN_COLORS = { Gandum: '#d4a84f', Jagung: '#e2b63b' }; // 📐 curah-kering.md
export const GRAIN_TYPES = Object.keys(GRAIN_COLORS);
const grainCache = new Map();
export function grainMaterial(type) {
  if (grainCache.has(type)) return grainCache.get(type);
  const hex = GRAIN_COLORS[type] ?? GRAIN_COLORS.Gandum;
  const base = new THREE.Color(hex);
  const tex = canvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = hex;
    ctx.fillRect(0, 0, w, h);
    const rng = createRng(type === 'Jagung' ? 1914 : 1813);
    for (let i = 0; i < 4000; i++) {
      const c = base.clone().offsetHSL(0, (rng() - 0.5) * 0.05, (rng() - 0.5) * 0.24);
      ctx.fillStyle = `#${c.getHexString()}`;
      const r = 1.2 + rng() * 2.2;
      ctx.fillRect(rng() * w, rng() * h, r, r * 0.75);
    }
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  const m = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, metalness: 0, side: THREE.DoubleSide });
  m.userData.proceduralTile = true;
  m.userData.uvScale = 1.4;
  m.userData.noMerge = true; // lapisan biji di-skala per aliran, jangan digabung
  grainCache.set(type, m);
  return m;
}

let glassCache = null;
export function glassMaterial() {
  if (!glassCache) {
    glassCache = new THREE.MeshStandardMaterial({
      color: 0x9fb8c8, roughness: 0.06, metalness: 0.35, transparent: true, opacity: 0.42, depthWrite: false, side: THREE.DoubleSide,
    });
  }
  return glassCache;
}

const lampCache = new Map();
export function lampMaterial(color = 0xfff4d6, emissive = 0xfff0c8, intensity = 1.2) {
  const k = `${color}:${emissive}:${intensity}`;
  if (!lampCache.has(k)) {
    const m = new THREE.MeshStandardMaterial({ color, emissive, emissiveIntensity: intensity, roughness: 0.3, metalness: 0.1 });
    m.userData.noMerge = true;
    lampCache.set(k, m);
  }
  return lampCache.get(k);
}
