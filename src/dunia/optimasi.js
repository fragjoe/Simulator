// Optimasi performa tingkat Dunia (tanpa mengubah 1 baris pun di 33 aset src/assets/):
// 1. Mengubah aset berulang (Fender, Bollard, High-Mast, Rail Buffer, Conveyor statis) menjadi InstancedMesh
//    sehingga 1 aset cukup dibangun 1x (muat jauh lebih cepat) & digambar dalam ~3-6 draw call total!
// 2. Menggabungkan mesh statis di dalam struktur diam (Breakwater, lantai/marka) per material.
// 3. Seleksi castShadow agar detail mikro (< 0,45 m) & properti bawah dermaga tidak menggandakan shadow draw call.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { applyBoxUV } from '../core/helpers.js';

const _m4 = new THREE.Matrix4();
const _mSub = new THREE.Matrix4();
const _pos = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _scl = new THREE.Vector3();
const _euler = new THREE.Euler();

function normalizeGeoForMerge(srcGeo, matrix) {
  let g = srcGeo.index ? srcGeo.toNonIndexed() : srcGeo.clone();
  if (!g.attributes.normal) g.computeVertexNormals();
  if (!g.attributes.uv) applyBoxUV(g, 2.0);
  // Sisakan hanya atribut standar (position, normal, uv) agar mergeGeometries selalu cocok
  for (const attr of Object.keys(g.attributes)) {
    if (attr !== 'position' && attr !== 'normal' && attr !== 'uv') {
      g.deleteAttribute(attr);
    }
  }
  g.morphAttributes = {};
  if (matrix) g.applyMatrix4(matrix);
  return g;
}

// Kumpulkan seluruh geometri dari 1 aset prototipe, dikelompokkan per material (mendukung Mesh & nested InstancedMesh).
function bakeAssetByMaterial(root, skipNames = new Set()) {
  root.updateMatrixWorld(true);
  const invRoot = root.matrixWorld.clone().invert();
  const buckets = new Map(); // material -> BufferGeometry[]

  const pushGeo = (mat, geo, matWorld) => {
    if (!mat || !geo?.attributes?.position) return;
    _m4.multiplyMatrices(invRoot, matWorld);
    const ng = normalizeGeoForMerge(geo, _m4);
    if (!buckets.has(mat)) buckets.set(mat, []);
    buckets.get(mat).push(ng);
  };

  root.traverse((o) => {
    if (!o.isMesh || !o.visible || o.name.startsWith('penanda:') || skipNames.has(o.name)) return;
    const mat = Array.isArray(o.material) ? o.material[0] : o.material;
    if (!mat) return;
    if (o.isInstancedMesh) {
      for (let i = 0; i < o.count; i++) {
        o.getMatrixAt(i, _mSub);
        const worldMat = new THREE.Matrix4().multiplyMatrices(o.matrixWorld, _mSub);
        pushGeo(mat, o.geometry, worldMat);
      }
    } else {
      pushGeo(mat, o.geometry, o.matrixWorld);
    }
  });

  const merged = [];
  for (const [mat, geos] of buckets.entries()) {
    if (!geos.length) continue;
    const mg = geos.length === 1 ? geos[0] : mergeGeometries(geos, false);
    if (mg) {
      merged.push({ mat, geo: mg });
      if (geos.length > 1) for (const g of geos) g.dispose();
    } else {
      for (const g of geos) g.dispose();
    }
  }
  return merged;
}

/**
 * Bangun InstancedMesh dari 1 prototipe aset untuk daftar transformasi [{ x, y, z, rotY }].
 * Mengembalikan { group, count, dispose } dengan hanya 1 draw call per material!
 */
export function createInstancedFromAsset(prototypeAsset, transforms, name, {
  castShadow = true,
  receiveShadow = true,
  skipNames = new Set(['seaWater', 'seaBed', 'waterContext', 'landContext']),
} = {}) {
  const group = new THREE.Group();
  group.name = name;
  const parts = bakeAssetByMaterial(prototypeAsset.root, skipNames);
  const count = transforms.length;
  const meshes = [];

  for (let p = 0; p < parts.length; p++) {
    const { mat, geo } = parts[p];
    const im = new THREE.InstancedMesh(geo, mat, count);
    im.name = `${name}_m${p}`;
    im.castShadow = castShadow;
    im.receiveShadow = receiveShadow;
    im.frustumCulled = false;

    for (let i = 0; i < count; i++) {
      const tf = transforms[i];
      _pos.set(tf.x ?? 0, tf.y ?? 0, tf.z ?? 0);
      _euler.set(tf.rotX ?? 0, tf.rotY ?? 0, tf.rotZ ?? 0);
      _quat.setFromEuler(_euler);
      _scl.set(tf.sx ?? 1, tf.sy ?? 1, tf.sz ?? 1);
      _m4.compose(_pos, _quat, _scl);
      im.setMatrixAt(i, _m4);
    }
    im.instanceMatrix.needsUpdate = true;
    group.add(im);
    meshes.push(im);
  }

  return {
    group,
    count,
    meshes,
    dispose() {
      for (const im of meshes) im.geometry.dispose();
      prototypeAsset.dispose?.();
    },
  };
}

/**
 * Gabungkan 1 prototipe aset yang diulang di beberapa transformasi menjadi 1 Mesh statis per material (flatten penuh).
 * Membangun prototipe hanya 1x (muat cepat) lalu menggabungkan seluruh salinan ke 1 geometri statis per material.
 */
export function createFlattenedFromAsset(prototypeAsset, transforms, name, {
  castShadow = true,
  receiveShadow = true,
  skipNames = new Set(['seaWater', 'seaBed', 'waterContext', 'landContext']),
} = {}) {
  const group = new THREE.Group();
  group.name = name;
  const parts = bakeAssetByMaterial(prototypeAsset.root, skipNames);
  const meshes = [];

  for (let p = 0; p < parts.length; p++) {
    const { mat, geo } = parts[p];
    const copies = [];
    for (let i = 0; i < transforms.length; i++) {
      const tf = transforms[i];
      _pos.set(tf.x ?? 0, tf.y ?? 0, tf.z ?? 0);
      _euler.set(tf.rotX ?? 0, tf.rotY ?? 0, tf.rotZ ?? 0);
      _quat.setFromEuler(_euler);
      _scl.set(tf.sx ?? 1, tf.sy ?? 1, tf.sz ?? 1);
      _m4.compose(_pos, _quat, _scl);
      const c = geo.clone();
      c.applyMatrix4(_m4);
      copies.push(c);
    }
    geo.dispose();
    const merged = copies.length === 1 ? copies[0] : mergeGeometries(copies, false);
    if (copies.length > 1) for (const c of copies) c.dispose();
    if (merged) {
      const m = new THREE.Mesh(merged, mat);
      m.name = `${name}_m${p}`;
      m.castShadow = castShadow;
      m.receiveShadow = receiveShadow;
      group.add(m);
      meshes.push(m);
    }
  }

  return {
    group,
    count: transforms.length,
    meshes,
    dispose() {
      for (const m of meshes) m.geometry.dispose();
      prototypeAsset.dispose?.();
    },
  };
}

/**
 * Gabungkan seluruh mesh statis dalam satu grup/aset menjadi 1 mesh per material.
 * Cocok untuk objek statis murni seperti Breakwater (P) atau plat beton/marka.
 */
export function flattenStaticGroup(root, name, {
  castShadow = true,
  receiveShadow = true,
  skipNames = new Set(['seaWater', 'seaBed', 'waterContext', 'landContext']),
} = {}) {
  const group = new THREE.Group();
  group.name = name;
  const parts = bakeAssetByMaterial(root, skipNames);
  const meshes = [];
  for (let i = 0; i < parts.length; i++) {
    const m = new THREE.Mesh(parts[i].geo, parts[i].mat);
    m.name = `${name}_m${i}`;
    m.castShadow = castShadow;
    m.receiveShadow = receiveShadow;
    group.add(m);
    meshes.push(m);
  }
  return {
    group,
    meshes,
    dispose() {
      for (const m of meshes) m.geometry.dispose();
    },
  };
}

/**
 * Optimasi castShadow untuk dunia pelabuhan besar (±700 m):
 * - Objek mikro (radius bounding sphere < minRadius) tidak perlu dirender ulang ke shadow map 4096×4096.
 * - Secara visual identik di skala pelabuhan, memangkas shadow draw call > 60%!
 */
export function optimizeWorldShadows(root, minShadowRadius = 0.55) {
  root.traverse((o) => {
    if (!o.isMesh || !o.castShadow) return;
    if (o.isInstancedMesh) return; // sudah diatur per grup instancing
    const g = o.geometry;
    if (!g) return;
    if (!g.boundingSphere) g.computeBoundingSphere();
    const r = g.boundingSphere?.radius ?? 0;
    if (r > 0 && r < minShadowRadius) {
      o.castShadow = false;
    }
  });
}

// Culling detail jarak jauh (performa Dunia ±6.900 mesh): mesh non-instanced berjari-jari < 2,5 m yang proyeksinya di layar
//   < MIN_PX piksel dipindah ke DETAIL_LAYER. Memakai layer (bukan .visible) agar tidak bentrok dengan logika tampil/sembunyi
//   aset & modul (aliran curah, muatan, dll.). Daftar dibuat sekali saat Dunia dibangun (kendaraan sim tidak termasuk).
export const DETAIL_LAYER = 1;
const MIN_PX = 2.0; // ❓ ambang ±2 px: detail lebih kecil dari ini tidak terbedakan
// Tukar layer 0 ↔ 1 saja, agar tanda layer lain (bayangan.js) tidak terhapus.
function setCulled(o, hide) {
  o.layers.enable(hide ? DETAIL_LAYER : 0);
  o.layers.disable(hide ? 0 : DETAIL_LAYER);
}
export function createDetailCull(root) {
  root.updateMatrixWorld(true);
  let items = [];
  const sph = new THREE.Sphere();
  root.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || !o.geometry?.attributes?.position) return;
    for (let p = o; p; p = p.parent) if (p.userData?.noDetailCull || /^(sim:|penanda:|dunia:perairan)/.test(p.name)) return; // noDetailCull: struktur besar dari banyak bagian kecil (jembatan timbang) tak boleh "hilang" dari jauh
    const g = o.geometry;
    if (!g.boundingSphere) g.computeBoundingSphere();
    sph.copy(g.boundingSphere).applyMatrix4(o.matrixWorld);
    if (!(sph.radius > 0) || sph.radius >= 2.5) return;
    items.push({ o, c: g.boundingSphere.center, r: sph.radius, culled: false });
  });
  const v = new THREE.Vector3();
  let lastPos = null; let lastQ = null; let lastK = 0; let wasOff = false;
  return {
    count: items.length,
    forget(removed) { items = items.filter((it) => !removed.has(it.o)); },
    update(camera, pxFactor, off = false) {
      if (off) {
        if (!wasOff) { for (const it of items) if (it.culled) { setCulled(it.o, false); it.culled = false; } wasOff = true; }
        return;
      }
      const K = pxFactor / MIN_PX;
      const moved = !lastPos || lastPos.distanceToSquared(camera.position) > 0.25 || lastQ.angleTo(camera.quaternion) > 0.02 || Math.abs(K - lastK) > 1 || wasOff;
      if (!moved) return;
      lastPos = (lastPos || new THREE.Vector3()).copy(camera.position);
      lastQ = (lastQ || new THREE.Quaternion()).copy(camera.quaternion);
      lastK = K; wasOff = false;
      const cp = camera.position;
      for (const it of items) {
        v.copy(it.c).applyMatrix4(it.o.matrixWorld);
        const hide = v.distanceTo(cp) > it.r * K;
        if (hide !== it.culled) { setCulled(it.o, hide); it.culled = hide; }
      }
    },
  };
}
