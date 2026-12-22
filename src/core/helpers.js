// Helper geometri. Semua aset dirakit dari fungsi-fungsi kecil ini.
// Satuan: meter. Atas = +Y. Depan aset = +Z (kecuali disebut lain).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Bevel standar proyek: 1 cm (batas bawah agar tepi terlihat).
export const BEVEL = 0.01;

// Standar bevel per kelas material (§32): dipakai agar baja, besi cor, karet, dan beton punya karakter tepi berbeda.
// Catatan: RoundedBoxGeometry memakai smooth normals sehingga seg=1 sudah membulat halus dengan 1/3 segitiga seg=2.
export const BEVEL_PRESET = {
  plate:      { bevel: 0.008, seg: 1 }, // 📐 baja pelat tipis / detail kecil
  steel:      { bevel: 0.015, seg: 1 }, // 📐 baja struktural / las (smooth normal + highlight tepi)
  structural: { bevel: 0.020, seg: 1 }, // 📐 balok/rangka utama besar (smooth normal)
  castIron:   { bevel: 0.025, seg: 2 }, // 📐 besi cor (fillet sedang)
  rubber:     { bevel: 0.032, seg: 2 }, // 📐 karet cetak (fillet besar membulat)
  concrete:   { bevel: 0.025, seg: 1 }, // 📐 beton cor (chamfer bekisting)
};

// Resolusi lengkung otomatis (R-SMOOTH-01), meniru "Subdivision Surface" di Blender:
// kode aset cukup menentukan bentuk; jumlah segmen lengkung dihitung dari ukuran benda.
// - maxStepDeg: sudut maksimum per potongan lengkung (10° ≈ 36 segmen per putaran) ❓ dinilai user di viewer
// - minChord  : potongan yang lebih pendek dari ini (4 cm) tidak terlihat bersudut, jadi benda kecil boleh lebih kasar
// - creaseDeg : sudut di bawah ini dibayang halus (seperti Auto Smooth Blender); di atasnya tetap tepi tajam
// Untuk render video berkualitas tinggi, maxStepDeg/minChord bisa diturunkan tanpa mengubah kode aset.
export const SMOOTH = { maxStepDeg: 10, minChord: 0.04, minSeg: 8, maxSeg: 64, creaseDeg: 35 };

// Bentuk bersegi yang disengaja (mur segi-6, pipa segi-8, dll.): cyl(r, r, h, mat, facets(6)).
export function facets(n) {
  return { facets: n };
}

// Jumlah segmen keliling untuk jari-jari r. Angka yang diminta (req) hanya bisa MENAIKKAN, bukan menurunkan;
// untuk sengaja bersegi pakai facets(n).
export function arcSeg(r, req) {
  if (req && typeof req === 'object' && req.facets) return req.facets;
  const byAngle = Math.ceil(360 / SMOOTH.maxStepDeg);
  const byChord = Math.ceil((2 * Math.PI * Math.abs(r)) / SMOOTH.minChord);
  let n = Math.ceil(Math.min(byAngle, byChord) / 4) * 4;
  n = Math.min(SMOOTH.maxSeg, Math.max(SMOOTH.minSeg, n));
  return Math.max(n, typeof req === 'number' ? req : 0);
}

// Info resolusi lengkung sebuah geometri (dipakai mergeStaticByMaterial & skrip QC faceting).
// Mengembalikan { stepDeg, chord } terburuk, atau null bila bukan bentuk lengkung yang dikenali.
export function arcInfo(geo, scale = 1) {
  const p = geo.parameters || {};
  let r = 0, seg = 0, span = 2 * Math.PI;
  if (geo.userData?.arc) ({ r, seg } = geo.userData.arc);
  else if (geo.userData?.facets) return null;
  else if (geo.type === 'CylinderGeometry') { r = Math.max(p.radiusTop, p.radiusBottom); seg = p.radialSegments; span = p.thetaLength; }
  else if (geo.type === 'LatheGeometry') { r = Math.max(...p.points.map((v) => Math.abs(v.x))); seg = p.segments; span = p.phiLength; }
  else if (geo.type === 'TubeGeometry') { r = p.radius; seg = p.radialSegments; }
  else if (geo.type === 'TorusGeometry') { r = p.tube; seg = p.radialSegments; }
  else if (geo.type === 'SphereGeometry') { r = p.radius; seg = p.widthSegments; span = p.phiLength; }
  else if (geo.type === 'CircleGeometry') { r = p.radius; seg = p.segments; span = p.thetaLength; }
  else return null;
  if (!seg || !r) return null;
  const step = span / seg;
  return { stepDeg: +((step * 180) / Math.PI).toFixed(1), chord: +(2 * r * scale * Math.sin(step / 2)).toFixed(3) };
}

// Normal halus dengan batas sudut (setara Auto Smooth Blender): muka yang terhubung rusuk < creaseDeg
// masuk satu kelompok halus agar dua ujung rusuk pasti berbagi normal identik; tekukan tajam tetap jadi tepi.
export function smoothCreased(geo, creaseDeg = SMOOTH.creaseDeg) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const pos = g.attributes.position;
  const n = pos.count;
  const nTris = Math.floor(n / 3);
  const faceN = new Float32Array(nTris * 3);
  const faceU = new Float32Array(nTris * 3);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let t = 0; t < nTris; t++) {
    a.fromBufferAttribute(pos, t * 3); b.fromBufferAttribute(pos, t * 3 + 1); c.fromBufferAttribute(pos, t * 3 + 2);
    const nn = b.sub(a).cross(c.sub(a)); // panjang = 2 × luas (pembobot luas)
    faceN[t * 3] = nn.x; faceN[t * 3 + 1] = nn.y; faceN[t * 3 + 2] = nn.z;
    const len = nn.length();
    if (len > 1e-12) {
      faceU[t * 3] = nn.x / len; faceU[t * 3 + 1] = nn.y / len; faceU[t * 3 + 2] = nn.z / len;
    }
  }
  const key = (i) => `${Math.round(pos.getX(i) * 1e4)},${Math.round(pos.getY(i) * 1e4)},${Math.round(pos.getZ(i) * 1e4)}`;
  const vKey = new Array(n);
  const groups = new Map();
  for (let i = 0; i < n; i++) {
    const k = key(i);
    vKey[i] = k;
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(i);
  }
  // Kumpulkan pasangan segitiga yang berbagi rusuk geometris pada setiap titik
  const edgeMap = new Map();
  for (let t = 0; t < nTris; t++) {
    const ks = [vKey[t * 3], vKey[t * 3 + 1], vKey[t * 3 + 2]];
    for (let e = 0; e < 3; e++) {
      const ka = ks[e], kb = ks[(e + 1) % 3];
      if (ka === kb) continue;
      const ek = ka < kb ? `${ka}|${kb}` : `${kb}|${ka}`;
      let list = edgeMap.get(ek);
      if (!list) { list = []; edgeMap.set(ek, list); }
      list.push(t);
    }
  }
  const cosLim = Math.cos((creaseDeg * Math.PI) / 180);
  const smoothAdj = Array.from({ length: nTris }, () => []);
  for (const tris of edgeMap.values()) {
    for (let u = 0; u < tris.length; u++) {
      for (let v = u + 1; v < tris.length; v++) {
        const ta = tris[u], tb = tris[v];
        const dot = faceU[ta * 3] * faceU[tb * 3] + faceU[ta * 3 + 1] * faceU[tb * 3 + 1] + faceU[ta * 3 + 2] * faceU[tb * 3 + 2];
        if (dot >= cosLim) {
          smoothAdj[ta].push(tb);
          smoothAdj[tb].push(ta);
        }
      }
    }
  }
  const out = new Float32Array(n * 3);
  const sum = new THREE.Vector3();
  for (const ids of groups.values()) {
    const m = ids.length;
    const localTris = ids.map((i) => Math.floor(i / 3));
    const triSet = new Set(localTris);
    const parent = Array.from({ length: m }, (_, idx) => idx);
    const find = (x) => (parent[x] === x ? x : (parent[x] = find(parent[x])));
    const unite = (x, y) => { const rx = find(x), ry = find(y); if (rx !== ry) parent[ry] = rx; };
    const idxByTri = new Map();
    for (let idx = 0; idx < m; idx++) {
      const ti = localTris[idx];
      if (!idxByTri.has(ti)) idxByTri.set(ti, []);
      idxByTri.get(ti).push(idx);
    }
    for (let idx = 0; idx < m; idx++) {
      const ti = localTris[idx];
      for (const adj of smoothAdj[ti]) {
        if (!triSet.has(adj)) continue;
        for (const jdx of idxByTri.get(adj)) unite(idx, jdx);
      }
    }
    const compSum = new Map();
    for (let idx = 0; idx < m; idx++) {
      const r = find(idx);
      let rec = compSum.get(r);
      if (!rec) { rec = { seen: new Set(), x: 0, y: 0, z: 0 }; compSum.set(r, rec); }
      const ti = localTris[idx];
      if (!rec.seen.has(ti)) {
        rec.seen.add(ti);
        rec.x += faceN[ti * 3]; rec.y += faceN[ti * 3 + 1]; rec.z += faceN[ti * 3 + 2];
      }
    }
    for (let idx = 0; idx < m; idx++) {
      const rec = compSum.get(find(idx));
      sum.set(rec.x, rec.y, rec.z);
      if (sum.lengthSq() < 1e-20) {
        const ti = localTris[idx];
        sum.set(faceU[ti * 3], faceU[ti * 3 + 1], faceU[ti * 3 + 2]);
      } else {
        sum.normalize();
      }
      const vi = ids[idx];
      out[vi * 3] = sum.x; out[vi * 3 + 1] = sum.y; out[vi * 3 + 2] = sum.z;
    }
  }
  g.setAttribute('normal', new THREE.BufferAttribute(out, 3));
  return g;
}

function finish(mesh) {
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

// Kotak dengan tepi membulat (bevel). bevel=0 → kotak tajam biasa (untuk objek kecil/jauh).
export function rbox(w, h, d, mat, { bevel = BEVEL, seg = 2 } = {}) {
  const r = Math.min(bevel, Math.min(w, h, d) / 2 - 1e-4);
  const g = r > 0 ? new RoundedBoxGeometry(w, h, d, seg, r) : new THREE.BoxGeometry(w, h, d);
  return finish(new THREE.Mesh(g, mat));
}

// Silinder tegak (sumbu Y), alas di tengah.
// seg: kosongkan (otomatis dari ukuran, R-SMOOTH-01), angka = batas bawah, facets(n) = sengaja bersegi.
export function cyl(rTop, rBot, h, mat, seg) {
  const g = new THREE.CylinderGeometry(rTop, rBot, h, arcSeg(Math.max(rTop, rBot), seg));
  if (seg?.facets) g.userData.facets = true;
  return finish(new THREE.Mesh(g, mat));
}

// Lathe: profil 2D [[radius, y], ...] diputar mengelilingi sumbu Y.
// Tepi diberi sedikit pembulatan otomatis dengan menambah titik di sudut.
export function lathe(profile, mat, seg) {
  const pts = profile.map(([r, y]) => new THREE.Vector2(r, y));
  const g = new THREE.LatheGeometry(pts, arcSeg(Math.max(...profile.map(([r]) => Math.abs(r))), seg));
  if (seg?.facets) g.userData.facets = true;
  g.computeVertexNormals();
  return finish(new THREE.Mesh(g, mat));
}

// Pipa yang mengikuti kurva (tali, railing, selang).
export function tube(curve, radius, mat, tubular = 48, radial) {
  return finish(new THREE.Mesh(new THREE.TubeGeometry(curve, tubular, radius, arcSeg(radius, radial), false), mat));
}

// Kurva dengan titik contoh hanya di tempat yang melengkung (u merata → panjang busur ts[i])
class SampledCurve extends THREE.Curve {
  constructor(curve, ts) { super(); this.base = curve; this.ts = ts; }
  map(u) {
    const x = Math.min(1, Math.max(0, u)) * (this.ts.length - 1);
    const i = Math.min(this.ts.length - 2, Math.floor(x));
    return this.ts[i] + (this.ts[i + 1] - this.ts[i]) * (x - i);
  }
  getPoint(u, target) { return this.base.getPointAt(this.map(u), target); }
  getPointAt(u, target) { return this.getPoint(u, target); }
  getTangentAt(u, target) { return this.base.getTangentAt(this.map(u), target); }
}

// Seperti tube(), tetapi potongannya rapat hanya di tikungan: belok ≤ maxDeg dan simpangan ≤ maxErr (m) per potong.
export function tubeAdaptive(curve, radius, mat, { maxDeg = 6, maxErr = 0.006, radial } = {}) {
  const len = curve.getLength();
  const n = Math.max(60, Math.ceil(len / 0.06));
  const ts = [0];
  let prev = curve.getTangentAt(0);
  let bend = 0, last = 0;
  for (let i = 1; i <= n; i++) {
    const t = curve.getTangentAt(i / n);
    const step = prev.angleTo(t);
    const l = ((i - last) / n) * len;
    if (i - 1 > last && (bend + step > (maxDeg * Math.PI) / 180 || (l * (bend + step)) / 8 > maxErr)) {
      last = i - 1;
      ts.push(last / n);
      bend = 0;
    }
    bend += step;
    prev = t;
  }
  ts.push(1);
  const mesh = tube(new SampledCurve(curve, ts), radius, mat, ts.length - 1, radial);
  const { uv } = mesh.geometry.attributes; // koordinat tekstur tetap sebanding panjang
  const row = mesh.geometry.parameters.radialSegments + 1;
  for (let k = 0; k < uv.count; k++) uv.setX(k, ts[Math.floor(k / row)]);
  return mesh;
}

// Pipa silinder lurus antara dua titik 3D (untuk pegangan tangga, railing, pipa udara).
export function pipeBetween(a, b, radius, mat, name, radial) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
  const mesh = cyl(radius, radius, Math.max(1e-4, len), mat, radial);
  mesh.position.copy(mid);
  if (len > 1e-6) mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  return name ? nm(name, mesh) : mesh;
}

// Profil baja H/I-beam ber-bevel halus, berpusat di (0, 0, 0).
// - axis 'y': tiang tegak (panjang Y, flens di ±Z dengan lebar X = w dan kedalaman Z = h)
// - axis 'x': balok melintang X (panjang X, flens atas/bawah di ±Y dengan tinggi h dan lebar Z = w)
// - axis 'z': balok melintang Z (panjang Z, flens atas/bawah di ±Y dengan tinggi h dan lebar X = w)
export function ibeam(w, h, len, mat, { axis = 'y', flangeT, webT, bevel = 0.008 } = {}) {
  const ft = Math.min(flangeT ?? Math.max(0.028, h * 0.14), h * 0.38);
  const wt = Math.min(webT ?? Math.max(0.024, w * 0.18), w * 0.65);
  const hw = w / 2;
  const hh = h / 2;
  const hwt = wt / 2;
  const b = Math.min(bevel, ft * 0.35, wt * 0.35, len * 0.2);

  // Profil 2D I-beam di bidang XY: lebar = w, tinggi = h (flens di ±Y)
  const s = new THREE.Shape();
  s.moveTo(-hw, -hh);
  s.lineTo(hw, -hh);
  s.lineTo(hw, -hh + ft);
  s.lineTo(hwt, -hh + ft);
  s.lineTo(hwt, hh - ft);
  s.lineTo(hw, hh - ft);
  s.lineTo(hw, hh);
  s.lineTo(-hw, hh);
  s.lineTo(-hw, hh - ft);
  s.lineTo(-hwt, hh - ft);
  s.lineTo(-hwt, -hh + ft);
  s.lineTo(-hw, -hh + ft);
  s.closePath();

  const innerLen = Math.max(1e-4, len - 2 * b);
  const g = new THREE.ExtrudeGeometry(s, {
    depth: innerLen,
    curveSegments: 2,
    bevelEnabled: b > 0,
    bevelThickness: b,
    bevelSize: b * 0.45,
    bevelSegments: 1,
  });
  // Pusatkan sepanjang sumbu extrude Z ke [-len/2, +len/2]
  g.translate(0, 0, -innerLen / 2);

  if (axis === 'y') {
    // Putar +90° di sumbu X: Z extrude → +Y (panjang tiang), Y flens → -Z/+Z (muka flens di ±Z = ±h/2)
    g.rotateX(Math.PI / 2);
  } else if (axis === 'x') {
    // Putar +90° di sumbu Y: Z extrude → +X (panjang balok), Y flens tetap di ±Y (atas/bawah)
    g.rotateY(Math.PI / 2);
  }
  // axis === 'z': Z extrude sudah sepanjang Z, flens di ±Y, lebar di ±X

  g.computeVertexNormals();
  return finish(new THREE.Mesh(g, mat));
}

// Pelat siku penguat (gusset plate) berbentuk segitiga siku-siku berujung tumpul di bidang XY, tebal di Z.
export function gussetPlate(w, h, thickness, mat, { bevel = 0.006, tip = 0.04 } = {}) {
  const t = Math.min(tip, w * 0.3, h * 0.3);
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.lineTo(w, 0);
  s.lineTo(w, t);
  s.lineTo(t, h);
  s.lineTo(0, h);
  s.closePath();
  const m = extrude(s, thickness, mat, { bevel, curveSegments: 2, bevelSegments: 1 });
  m.geometry.translate(0, 0, -thickness / 2);
  return m;
}

// Kuping engsel/clevis hidrolik berujung bulat (extrude + busur 180°, anti-balok R-FORM-01).
// Pangkal lurus di x = 0 (melebar flare × earR), ujung bulat berpusat di x = reach dengan jari-jari earR, tebal di sumbu Z.
export function roundedEar(reach, earR, thickness, mat, { bevel = 0.008, flare = 1.15, name } = {}) {
  const s = new THREE.Shape();
  s.moveTo(0, -earR * flare);
  s.lineTo(reach, -earR);
  s.absarc(reach, 0, earR, -Math.PI * 0.5, Math.PI * 0.5, false);
  s.lineTo(0, earR * flare);
  s.closePath();
  const m = extrude(s, thickness, mat, { bevel, curveSegments: 10, bevelSegments: 1 });
  m.geometry.translate(0, 0, -thickness * 0.5);
  return name ? nm(name, m) : m;
}

// Hitung UV proyeksi kotak (world/local triplanar) agar tekstur prosedural berskala seragam dalam meter.
export function applyBoxUV(geo, tileMeters = 1.0) {
  const pos = geo.attributes.position;
  if (!pos) return geo;
  if (!geo.attributes.normal) geo.computeVertexNormals();
  const norm = geo.attributes.normal;
  const inv = 1 / Math.max(0.05, tileMeters);
  const uvs = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const ax = Math.abs(norm.getX(i));
    const ay = Math.abs(norm.getY(i));
    const az = Math.abs(norm.getZ(i));
    if (ay >= ax && ay >= az) {
      uvs[i * 2] = x * inv;
      uvs[i * 2 + 1] = z * inv;
    } else if (ax >= ay && ax >= az) {
      uvs[i * 2] = z * inv;
      uvs[i * 2 + 1] = y * inv;
    } else {
      uvs[i * 2] = x * inv;
      uvs[i * 2 + 1] = y * inv;
    }
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  return geo;
}

function cleanLoop(rawPts) {
  const pts = [];
  for (const p of rawPts) {
    const prev = pts[pts.length - 1];
    if (!prev || prev.distanceToSquared(p) > 1e-10) pts.push(p.clone());
  }
  if (pts.length > 1 && pts[0].distanceToSquared(pts[pts.length - 1]) < 1e-10) pts.pop();
  return pts;
}

function signedArea(pts) {
  let a = 0;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    const q = pts[(i + 1) % pts.length];
    a += p.x * q.y - q.x * p.y;
  }
  return a * 0.5;
}

// Geser poligon 2D ke dalam sejauh dist (>0 menyusutkan kontur luar, <0 memperbesar lubang).
function offsetPolygon(rawPts, dist) {
  const pts = cleanLoop(rawPts);
  const n = pts.length;
  if (n < 3) return null;
  const origArea = signedArea(pts);
  if (Math.abs(origArea) < 1e-8) return null;
  const sign = origArea > 0 ? 1 : -1;

  const normals = [];
  for (let i = 0; i < n; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % n];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    // Normal ke arah dalam poligon
    normals.push(new THREE.Vector2((-sign * dy) / len, (sign * dx) / len));
  }

  const out = [];
  const maxMiter = Math.abs(dist) * 3;
  for (let i = 0; i < n; i++) {
    const n1 = normals[(i - 1 + n) % n];
    const n2 = normals[i];
    const denom = 1 + n1.dot(n2);
    const bx = n1.x + n2.x;
    const by = n1.y + n2.y;
    const blen = Math.hypot(bx, by);
    let ox, oy;
    if (denom > 1e-4 && blen > 1e-6) {
      const k = dist / denom;
      ox = bx * k;
      oy = by * k;
      const mag = Math.hypot(ox, oy);
      if (mag > maxMiter) {
        ox *= maxMiter / mag;
        oy *= maxMiter / mag;
      }
    } else {
      ox = n2.x * dist;
      oy = n2.y * dist;
    }
    out.push(new THREE.Vector2(pts[i].x + ox, pts[i].y + oy));
  }

  const newArea = signedArea(out);
  if (Math.sign(newArea) !== Math.sign(origArea) || Math.abs(newArea) < 1e-6) return null;
  return out;
}

// Extrude: bentuk 2D (THREE.Shape) ditarik sejauh depth sepanjang +Z (rentang [0, depth]).
// Bevel dikompensasi ke dalam (inset XY + kurangi innerDepth) agar dimensi akhir tidak membesar.
// curveSegments & bevelSegments hanya bisa dinaikkan otomatis (R-SMOOTH-01); normal dihaluskan dengan batas sudut
// (smoothCreased) agar lengkung tidak berpita-pita, sedangkan sudut tajam tetap tajam.
export function extrude(shape, depth, mat, { bevel = BEVEL, curveSegments = 8, bevelSegments = 2 } = {}) {
  let b = bevel > 0 ? Math.min(bevel, depth / 2 - 1e-4) : 0;
  const bb = new THREE.Box2().setFromPoints(shape.getPoints(4));
  const shapeR = Math.max(bb.max.x - bb.min.x, bb.max.y - bb.min.y) / 2;
  const arcSegShape = arcSeg(shapeR);
  const hasWideArc = (shape.curves || [])
    .concat((shape.holes || []).flatMap((h) => h.curves || []))
    .some((c) => c.isEllipseCurve && Math.abs((c.aEndAngle ?? 0) - (c.aStartAngle ?? 0)) > Math.PI * 1.1);
  curveSegments = Math.max(curveSegments, hasWideArc ? arcSegShape : Math.ceil(arcSegShape / 4));
  if (b >= 0.01) bevelSegments = Math.max(bevelSegments, 3);
  let targetShape = shape;

  if (b > 0) {
    const outer = offsetPolygon(shape.getPoints(curveSegments), b);
    if (outer) {
      const s = new THREE.Shape(outer);
      let holesOk = true;
      for (const h of shape.holes || []) {
        const holePts = offsetPolygon(h.getPoints(curveSegments), -b);
        if (!holePts) {
          holesOk = false;
          break;
        }
        s.holes.push(new THREE.Path(holePts));
      }
      if (holesOk) targetShape = s;
      else b = 0;
    } else {
      b = 0;
    }
  }

  const innerDepth = Math.max(1e-4, depth - 2 * b);
  const g = new THREE.ExtrudeGeometry(targetShape, {
    depth: innerDepth,
    curveSegments,
    bevelEnabled: b > 0,
    bevelThickness: b,
    bevelSize: b,
    bevelSegments,
  });
  if (b > 0) g.translate(0, 0, b);
  const sg = smoothCreased(g);
  sg.userData.arc = { r: shapeR, seg: curveSegments * 4 };
  return finish(new THREE.Mesh(sg, mat));
}

// Posisi singkat: at(mesh, x, y, z) → mesh
export function at(obj, x = 0, y = 0, z = 0) {
  obj.position.set(x, y, z);
  return obj;
}

// Group sederhana dengan nama (dipakai sebagai pivot/engsel).
export function pivot(name, x = 0, y = 0, z = 0) {
  const g = new THREE.Group();
  g.name = name;
  g.position.set(x, y, z);
  return g;
}

// Pastikan semua mesh dalam objek memberi & menerima bayangan.
export function shadowAll(obj) {
  obj.traverse((o) => {
    if (o.isMesh) {
      // tempelan transparan (marka/tulisan) tidak boleh menjatuhkan bayangan kotak
      o.castShadow = !o.material.transparent;
      o.receiveShadow = true;
    }
  });
  return obj;
}

// Tekstur teks/grafis dari canvas (tanpa file gambar). Di Node tanpa browser mengembalikan tekstur kosong agar QC geometri jalan tanpa Chromium.
export function canvasTexture(w, h, draw) {
  if (typeof document === 'undefined') {
    const t = new THREE.Texture();
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// Tempelan datar (decal) untuk marka/tulisan. Sedikit di depan permukaan.
export function decal(w, h, texture, { transparent = true } = {}) {
  const m = new THREE.MeshStandardMaterial({
    map: texture,
    transparent,
    roughness: 0.6,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
  mesh.receiveShadow = true;
  return mesh;
}

// Beri nama bagian (muncul di viewer saat bagian diklik). nm('roofRib', mesh) → mesh
export function nm(name, obj) {
  obj.name = name;
  return obj;
}

// Gabungkan mesh statis bermaterial sama di dalam sebuah Group agar hemat draw call (R-PERF-01).
// Identitas tiap bagian asli (rentang segitiga, jalur nama, kotak batas lokal) disimpan di
// mesh.userData.mergedParts agar klik QC & hover di viewer tetap menunjuk bagian aslinya.
// Catatan: mesh gabungan berjauhan punya AABB melintasi ruang kosong; cek clearance wajib pakai
// irisan segitiga aktual (bukan AABB kasar).
// Saklar penggabungan mesh. Mode Edit di viewer mematikannya sebelum membangun aset supaya
// setiap bagian tetap menjadi mesh sendiri dan bisa digeser/diputar satu per satu.
export const mergeSettings = { enabled: true };

export function mergeStaticByMaterial(group, fallbackName, { recursive = false } = {}) {
  if (!mergeSettings.enabled) return group;
  group.updateMatrixWorld(true);
  const invRoot = group.matrixWorld.clone().invert();
  const buckets = new Map();
  const toRemove = [];

  const collect = (node, relPath = []) => {
    for (const child of [...node.children]) {
      if (child.isMesh) {
        if (child.isInstancedMesh) continue;
        const mat = child.material;
        if (!mat || mat.transparent || mat.polygonOffset || mat.userData?.noMerge) continue;
        if (mat.map && !mat.userData?.proceduralTile) continue;
        const ws = new THREE.Vector3();
        child.matrixWorld.decompose(new THREE.Vector3(), new THREE.Quaternion(), ws);
        const arc = arcInfo(child.geometry, Math.max(Math.abs(ws.x), Math.abs(ws.y), Math.abs(ws.z)));
        let g = child.geometry.clone();
        if (g.index) g = g.toNonIndexed();
        const m = child.matrixWorld.clone().premultiply(invRoot);
        g.applyMatrix4(m);
        if (!g.attributes.normal) g.computeVertexNormals();
        const keepUv = Boolean(mat.userData?.proceduralTile || mat.roughnessMap || mat.bumpMap || mat.map);
        if (keepUv) {
          applyBoxUV(g, mat.userData?.uvScale ?? 1.5);
        }
        for (const k of Object.keys(g.attributes)) {
          if (k !== 'position' && k !== 'normal' && !(keepUv && k === 'uv')) g.deleteAttribute(k);
        }
        if (!buckets.has(mat)) buckets.set(mat, { mat, geos: [], parts: [], faceCursor: 0, name: child.name || fallbackName });
        const bucket = buckets.get(mat);
        const faceCount = Math.floor(g.attributes.position.count / 3);
        const prevParts = child.userData?.mergedParts;
        if (prevParts?.length) {
          for (const p of prevParts) {
            bucket.parts.push({
              startFace: bucket.faceCursor + p.startFace,
              endFace: bucket.faceCursor + p.endFace,
              name: p.name,
              subPath: [...relPath, ...p.subPath],
              box: p.box.clone().applyMatrix4(m),
              arc: p.arc,
            });
          }
        } else {
          g.computeBoundingBox();
          const partName = child.name || fallbackName;
          bucket.parts.push({
            startFace: bucket.faceCursor,
            endFace: bucket.faceCursor + faceCount,
            name: partName,
            subPath: [...relPath, partName],
            box: g.boundingBox ? g.boundingBox.clone() : new THREE.Box3(),
            arc,
          });
        }
        bucket.faceCursor += faceCount;
        bucket.geos.push(g);
        toRemove.push(child);
      } else if (recursive && child.isGroup) {
        const nextPath = child.name && !child.name.startsWith('socket:') ? [...relPath, child.name] : relPath;
        collect(child, nextPath);
      }
    }
  };
  collect(group);

  for (const ch of toRemove) {
    ch.parent.remove(ch);
    ch.geometry.dispose();
  }
  for (const { mat, geos, parts, name } of buckets.values()) {
    const merged = mergeGeometries(geos, false);
    for (const g of geos) g.dispose();
    const mesh = new THREE.Mesh(merged, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData.mergedParts = parts;
    group.add(nm(name, mesh));
  }
  return group;
}

// Gabungkan bagian statis dari grup miring/berputar ke dalam grup tegak (R-PERF-01 / R-SCALE-01).
// Box3().setFromObject() mode cepat memutar AABB lokal tiap mesh ke dunia; mesh gabungan panjang
// (mis. rangka conveyor 18–30 m) di dalam grup miring 15° membuat AABB itu melar ke bawah sehingga
// minY "semu" (-0,62 m) dan lantai Viewer ikut turun. Dengan attach() ke grup tegak lebih dulu,
// titik gabungan tersimpan dalam sumbu tegak sehingga AABB = titik terendah sebenarnya.
// staticGroup : grup berisi bagian statis (boleh sudah menempel di parent miring mana pun)
// uprightParent : grup tegak (tanpa rotasi) tempat hasil gabungan ditaruh, mis. worldRoot aset
// Hanya untuk bagian yang TIDAK ikut bergerak bersama joint grup miringnya (R-PART-01).
export function mergeStaticUpright(staticGroup, uprightParent, fallbackName, opts = {}) {
  const holder = new THREE.Group();
  holder.name = `${fallbackName}Upright`;
  uprightParent.add(holder);
  uprightParent.updateMatrixWorld(true);
  staticGroup.updateMatrixWorld(true);
  holder.attach(staticGroup); // pertahankan posisi dunia, pindah ke sumbu tegak
  mergeStaticByMaterial(holder, fallbackName, { recursive: true, ...opts });
  return holder;
}
