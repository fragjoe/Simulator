// Helper geometri. Semua aset dirakit dari fungsi-fungsi kecil ini.
// Satuan: meter. Atas = +Y. Depan aset = +Z (kecuali disebut lain).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Bevel standar proyek: 1 cm.
export const BEVEL = 0.01;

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
export function cyl(rTop, rBot, h, mat, seg = 24) {
  return finish(new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, seg), mat));
}

// Lathe: profil 2D [[radius, y], ...] diputar mengelilingi sumbu Y.
// Tepi diberi sedikit pembulatan otomatis dengan menambah titik di sudut.
export function lathe(profile, mat, seg = 32) {
  const pts = profile.map(([r, y]) => new THREE.Vector2(r, y));
  const g = new THREE.LatheGeometry(pts, seg);
  g.computeVertexNormals();
  return finish(new THREE.Mesh(g, mat));
}

// Pipa yang mengikuti kurva (tali, railing, selang).
export function tube(curve, radius, mat, tubular = 48, radial = 8) {
  return finish(new THREE.Mesh(new THREE.TubeGeometry(curve, tubular, radius, radial, false), mat));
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
export function extrude(shape, depth, mat, { bevel = BEVEL, curveSegments = 8 } = {}) {
  let b = bevel > 0 ? Math.min(bevel, depth / 2 - 1e-4) : 0;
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
    bevelSegments: 2,
  });
  if (b > 0) g.translate(0, 0, b);
  return finish(new THREE.Mesh(g, mat));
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

// Tekstur teks/grafis dari canvas (tanpa file gambar).
export function canvasTexture(w, h, draw) {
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
// Catatan: mesh gabungan berjauhan punya AABB melintasi ruang kosong; cek clearance wajib pakai
// irisan segitiga aktual (bukan AABB kasar).
export function mergeStaticByMaterial(group, fallbackName, { recursive = false } = {}) {
  group.updateMatrixWorld(true);
  const invRoot = group.matrixWorld.clone().invert();
  const buckets = new Map();
  const toRemove = [];

  const collect = (node) => {
    for (const child of [...node.children]) {
      if (child.isMesh) {
        if (child.isInstancedMesh) continue;
        const mat = child.material;
        if (!mat || mat.map || mat.transparent) continue;
        let g = child.geometry.clone();
        if (g.index) g = g.toNonIndexed();
        const m = child.matrixWorld.clone().premultiply(invRoot);
        g.applyMatrix4(m);
        if (!g.attributes.normal) g.computeVertexNormals();
        for (const k of Object.keys(g.attributes)) {
          if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
        }
        if (!buckets.has(mat)) buckets.set(mat, { mat, geos: [], name: child.name || fallbackName });
        buckets.get(mat).geos.push(g);
        toRemove.push(child);
      } else if (recursive && child.isGroup) {
        collect(child);
      }
    }
  };
  collect(group);

  for (const ch of toRemove) {
    ch.parent.remove(ch);
    ch.geometry.dispose();
  }
  for (const { mat, geos, name } of buckets.values()) {
    const merged = mergeGeometries(geos, false);
    for (const g of geos) g.dispose();
    const mesh = new THREE.Mesh(merged, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(nm(name, mesh));
  }
  return group;
}
