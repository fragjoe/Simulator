// Karet dorong & fender Kapal Tunda Pelabuhan ASD (HT):
// - bowCylinderFender: silinder Ø 0,85 m mengikuti normal haluan, ujung tertutup kubah, sabuk pengikat + kuping las
// - bowWFender: 2 baris bantalan W rapat menerus, punggungnya menempel mengikuti lengkung lambung
// - sideFender: D-fender sisi & transom berujung tertutup
import * as THREE from 'three';
import { edgeNormal } from './bulwark.js';
import { applyBoxUV, cyl, facets, lathe, nm, rbox, smoothCreased, tubeAdaptive } from '../../../core/helpers.js';
import { meshOf } from './hull-form.js';

const UP = new THREE.Vector3(0, 1, 0);

// Kontur mendatar haluan dari sisi kanan (+Z) lewat hidung ke sisi kiri (-Z).
// at(s) = { p, n } pada panjang busur s; n = normal mendatar yang menghadap keluar.
export function bowContour(F, u0, yOf, n = 72) {
  const half = [];
  for (let i = 0; i <= n; i++) {
    const u = 1 - (1 - u0) * (1 - i / n) ** 2.8; // rapat di hidung karena lengkungnya paling tajam
    const v = F.vAtY(u, Math.min(yOf(u), F.sheer(u))) ?? 1;
    const p = F.P(u, v);
    p.y = yOf(u);
    if (i === n) p.z = 0;
    half.push(p);
  }
  const pts = [...half, ...half.slice(0, -1).reverse().map((p) => new THREE.Vector3(p.x, p.y, -p.z))];
  const len = [0];
  for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + pts[i].distanceTo(pts[i - 1]));
  const nrm = pts.map((_, i) => {
    const t = pts[Math.min(pts.length - 1, i + 1)].clone().sub(pts[Math.max(0, i - 1)]);
    return new THREE.Vector3(-t.z, 0, t.x).normalize();
  });
  const total = len[len.length - 1];
  const at = (s) => {
    const q = THREE.MathUtils.clamp(s, 0, total);
    let i = 1;
    while (i < len.length - 1 && len[i] < q) i++;
    const f = (q - len[i - 1]) / (len[i] - len[i - 1]);
    return { p: pts[i - 1].clone().lerp(pts[i], f), n: nrm[i - 1].clone().lerp(nrm[i], f).normalize() };
  };
  return { total, at };
}

// Profil kubah pipih (seperempat elips, tinggi 0,5 r) untuk menutup ujung tabung karet
const CAP = Array.from({ length: 11 }, (_, i) => {
  const a = (i / 10) * Math.PI / 2;
  return [Math.max(0.003, Math.cos(a)), 0.5 * Math.sin(a)];
});

// Tabung karet dengan kedua ujung tertutup kubah pipih (tanpa lubang tembus pandang)
function closedTube(g, curve, r, mat, name) {
  g.add(nm(name, tubeAdaptive(curve, r, mat)));
  for (const t of [0, 1]) {
    const cap = lathe(CAP.map(([a, y]) => [a * r, y * r]), mat);
    cap.position.copy(curve.getPointAt(t));
    cap.quaternion.setFromUnitVectors(UP, curve.getTangentAt(t).multiplyScalar(t ? 1 : -1));
    g.add(nm(name, cap));
  }
}

// Penampang W [keluar, tinggi]: punggung tertanam di lambung, 2 rusuk tebal, alur baut di tengah.
// ❓ asumsi: tinggi 0,44 m, tebal 0,36 m (REF-037 hanya menyebut "2 baris W-fender tebal").
const W_PROFILE = [
  [-0.12, -0.22], [0.27, -0.22], [0.36, -0.17], [0.36, -0.08], [0.21, -0.035],
  [0.21, 0.035], [0.36, 0.08], [0.36, 0.17], [0.27, 0.22], [-0.12, 0.22],
];

function wFenderRow(contour, mats, g) {
  const pos = [];
  const tri = (a, b, c) => pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
  const count = Math.round(contour.total / 0.58); // ❓ panjang satu bantalan ±0,55 m
  const pitch = contour.total / count;
  const np = W_PROFILE.length;
  const contourShape = W_PROFILE.map(([o, y]) => new THREE.Vector2(o, y));
  const capTris = THREE.ShapeUtils.triangulateShape(contourShape, []);
  for (let k = 0; k < count; k++) {
    const s0 = k * pitch + 0.012;
    const s1 = (k + 1) * pitch - 0.012;
    const rings = [0, 1, 2, 3].map((j) => {
      const { p, n } = contour.at(s0 + ((s1 - s0) * j) / 3);
      return W_PROFILE.map(([o, y]) => p.clone().addScaledVector(n, o).addScaledVector(UP, y));
    });
    for (let j = 0; j < 3; j++) {
      for (let i = 0; i < np; i++) {
        const a = rings[j][i], b = rings[j][(i + 1) % np];
        const c = rings[j + 1][(i + 1) % np], d = rings[j + 1][i];
        tri(a, c, b);
        tri(a, d, c);
      }
    }
    for (const [i0, i1, i2] of capTris) {
      tri(rings[0][i0], rings[0][i1], rings[0][i2]);
      tri(rings[3][i0], rings[3][i2], rings[3][i1]);
    }
    // Baut pengikat di alur tengah
    const { p, n } = contour.at((s0 + s1) / 2);
    const bolt = cyl(0.036, 0.036, 0.05, mats.steel, facets(6));
    bolt.position.copy(p).addScaledVector(n, 0.215);
    bolt.quaternion.setFromUnitVectors(UP, n);
    g.add(nm('bowWFender', bolt));
  }
  let geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo = smoothCreased(geo, 30);
  applyBoxUV(geo, 1.0);
  g.add(meshOf(geo, mats.rubber, 'bowWFender'));
}

export function buildFenders(spec, F, mats, bwOuter) {
  const g = new THREE.Group();
  g.name = 'fenders';
  const { P, sheer, vAtY } = F;
  const bwH = spec.bulwarkH;
  const cylR = spec.bowFenderD / 2;

  // Silinder raksasa di bibir atas haluan 📐
  {
    const u0 = 0.72;
    const line = bowContour(F, u0, sheer);
    const pts = [];
    for (let k = 0; k <= 56; k++) {
      const { p, n } = line.at((line.total * k) / 56);
      pts.push(p.addScaledVector(n, cylR * 0.72).addScaledVector(UP, bwH * 0.48));
    }
    const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
    closedTube(g, curve, cylR, mats.rubber, 'bowCylinderFender');

    // Sabuk baja melingkar + kuping las di muka bulwark (❓ 11 titik ikat)
    for (let k = -5; k <= 5; k++) {
      const t = 0.5 + k * 0.092;
      const band = lathe([[cylR - 0.01, -0.05], [cylR + 0.016, -0.05], [cylR + 0.016, 0.05], [cylR - 0.01, 0.05]], mats.darkSteel);
      band.position.copy(curve.getPointAt(t));
      band.quaternion.setFromUnitVectors(UP, curve.getTangentAt(t));
      g.add(nm('bowCylinderFender', band));
      const { p, n } = line.at(line.total * t);
      const w = bwOuter(F.uAtX(p.x), 0.98);
      const lug = rbox(0.10, 0.18, 0.14, mats.darkSteel, { bevel: 0.012, seg: 1 });
      lug.position.set(w.x, w.y, Math.sign(p.z) * Math.abs(w.z)).addScaledVector(n, 0.03);
      if (k === 0) lug.position.z = 0;
      lug.rotation.y = Math.atan2(-n.z, n.x);
      g.add(nm('bowCylinderFender', lug));
    }
  }

  // 2 baris bantalan W menerus tepat di bawah silinder (puncaknya di bawah tepi dek agar punggungnya tidak menembus dek)
  for (const dy of [-0.25, -0.72]) wFenderRow(bowContour(F, 0.775, (u) => sheer(u) + dy), mats, g);

  // D-fender menerus: sisi kiri → sudut buritan → transom → sisi kanan (tidak terputus di sudut)
  {
    const half = [];
    for (let i = 0; i <= 36; i++) {
      const u = 0.75 * (i / 36) ** 1.6; // rapat di sudut buritan
      half.push(P(u, 1).addScaledVector(edgeNormal(F, u), 0.14).add(new THREE.Vector3(0, -0.14, 0)));
    }
    const port = half.map((p) => new THREE.Vector3(p.x, p.y, -p.z)).reverse();
    const aft = new THREE.Vector3(half[0].x - 0.02, half[0].y, 0);
    closedTube(g, new THREE.CatmullRomCurve3([...port, aft, ...half], false, 'centripetal'), 0.18, mats.rubber, 'sideFender');
  }
  // Pelat gesek kedua
  for (const side of [-1, 1]) {
    const pts2 = [];
    for (let i = 0; i <= 26; i++) {
      const u = 0.04 + (i / 26) * 0.68;
      const yR = sheer(u) - 0.72;
      const p = P(u, vAtY(u, yR) ?? 0.8);
      pts2.push(new THREE.Vector3(p.x, yR, side * (p.z + 0.07)));
    }
    closedTube(g, new THREE.CatmullRomCurve3(pts2), 0.09, mats.rubber, 'sideFender');
  }

  return g;
}
