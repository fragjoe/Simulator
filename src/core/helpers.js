// Helper geometri. Semua aset dirakit dari fungsi-fungsi kecil ini.
// Satuan: meter. Atas = +Y. Depan aset = +Z (kecuali disebut lain).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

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

// Extrude: bentuk 2D (THREE.Shape) ditarik sejauh depth sepanjang +Z.
export function extrude(shape, depth, mat, { bevel = BEVEL, curveSegments = 8 } = {}) {
  const g = new THREE.ExtrudeGeometry(shape, {
    depth,
    curveSegments,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
  });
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

// Tangga monyet (rung ladder) vertikal. Lebar w, tinggi h, menghadap +Z.
export function ladder(w, h, mat, spacing = 0.3) {
  const g = new THREE.Group();
  for (const sx of [-1, 1]) g.add(at(cyl(0.018, 0.018, h, mat, 10), (sx * w) / 2, h / 2, 0));
  for (let y = spacing; y < h - 0.05; y += spacing) {
    const r = cyl(0.014, 0.014, w, mat, 8);
    r.rotation.z = Math.PI / 2;
    g.add(at(r, 0, y, 0));
  }
  return g;
}

// Beri nama bagian (muncul di viewer saat bagian diklik). nm('rusukAtap', mesh) → mesh
export function nm(name, obj) {
  obj.name = name;
  return obj;
}
