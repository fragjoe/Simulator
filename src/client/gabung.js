import * as THREE from 'three';
import { attribute, texture } from 'three/tsl';
import { binOf, newBins, sortInstanced } from './detail.js';

// Hanya untuk Client. Gabungkan bagian kaku menjadi sedikit mesh: per petak tanah untuk bangunan,
// per bagian bergerak untuk crane, hopper dan palang. Studio tetap memakai bagian asli agar kode QC-nya utuh.
// Kapal tidak digabung karena buih dan riaknya memakai lambung asli.
const MODULES = ['dunia:jaringanCurah', 'dunia:gudangGerbang', 'dunia:dermaga', 'dunia:dekorasi', 'vtsTower'];
// 📐 Audit simulasi skenario A dan B: selain sendi, hanya nama berikut yang bergerak atau berubah.
// Aset baru yang bergerak tanpa sendi harus ditambahkan di sini.
const MOVING = new RegExp('^(' + [
  'dockDoor', 'roofTurbine', 'beacon', 'flag',
  'shiploader', 'shipUnloader', 'slewing', 'boomPivot', 'boomShuttle', 'chute', 'telescopicChute', 'dustLoadingHead', 'grainPour', 'aspirationHose', 'luff',
  'grabCrane', 'undercarriage', 'outrigger', 'superstructure', 'apexSheave', 'rearApexSheave', 'latticeBoom', 'tipSheave', 'hoist', 'headblock',
  'grabLowerBeam', 'grabPour', 'grabJaw', 'grabTieRod', 'grabCargo', 'ecoHopper', 'tyreWheel', 'flexFlap',
].join('|') + ')');
// Lampu dan layar yang berganti warna tetap memakai mesh dan material sendiri.
const LAMPS = /^(signal|trafficLight|weightDisplay|beacon)/;
// ❓ asumsi: petak 100 m, cukup kecil agar bagian di luar kamera tidak ikut digambar.
const CELL = 100;

// Warna, kasar, logam dan nyala disimpan di titik mesh, sehingga puluhan cat yang mirip cukup satu material.
// Lampu dan layar yang berubah saat simulasi sudah disaring lewat LAMPS.
const canBake = m => !!m.isMeshStandardMaterial && !m.isNodeMaterial && !m.vertexColors && !m.metalnessMap && !m.emissiveMap && !m.isMeshPhysicalMaterial;
const glows = m => !!m.emissive?.getHex() && m.emissiveIntensity > 0;

function materialKey(m) {
  const bake = canBake(m);
  if (m.isNodeMaterial) return m.uuid;
  const out = [bake, bake && glows(m)];
  for (const [k, v] of Object.entries(m)) {
    if (/^(uuid|name|userData|_listeners|version)$/.test(k) || v == null) continue;
    if (bake && (/^(roughness|metalness|emissive|emissiveIntensity)$/.test(k) || k === 'color' || (k === 'bumpScale' && !m.bumpMap))) continue;
    if (typeof v === 'function') return m.uuid;
    if (typeof v !== 'object') out.push(k + v);
    else if (v.isColor) out.push(k + v.r + ',' + v.g + ',' + v.b);
    else if (v.isTexture) out.push(k + v.uuid);
    else if (v.isVector2 || v.isEuler || v.isVector3) out.push(k + v.toArray());
    else if (k === 'defines') out.push(JSON.stringify(v));
    else return m.uuid;
  }
  return out.join('|');
}

function bakedMaterial(m) {
  const mat = new THREE.MeshStandardNodeMaterial();
  for (const k of Object.keys(m)) {
    if (!/^(uuid|type|name|userData|version|defines|_listeners)$/.test(k)) mat[k] = m[k]?.isColor || m[k]?.isVector2 ? m[k].clone() : m[k];
  }
  mat.color.set(0xffffff);
  mat.vertexColors = true;
  const surface = attribute('surface', 'vec2');
  mat.roughnessNode = m.roughnessMap ? surface.x.mul(texture(m.roughnessMap).g) : surface.x;
  mat.metalnessNode = surface.y;
  if (glows(m)) mat.emissiveNode = attribute('glow', 'vec3');
  return mat;
}

function findJoints(world) {
  const joints = new Set();
  for (const asset of Object.values(world.assets)) {
    for (const joint of Object.values(asset?.joints ?? {})) {
      for (const o of [joint.obj, joint.pivots].flat(3)) if (o?.isObject3D) joints.add(o);
    }
  }
  return joints;
}

export function mergeStaticWorld(world) {
  world.root.updateMatrixWorld(true);
  const joints = findJoints(world);
  const shared = new Map(), removed = new Set();
  const center = new THREE.Vector3(), size = new THREE.Vector3();
  const empty = new THREE.BufferGeometry();

  for (const name of MODULES) {
    const module = world.root.getObjectByName(name);
    const keys = new Map(), buckets = new Map();
    const visit = (o, keep, owner) => {
      if (!o.visible || LAMPS.test(o.name)) return;
      const moves = joints.has(o) || MOVING.test(o.name);
      if (moves) owner = o;
      keep ||= !!o.userData.noDetailCull;
      const m = o.material, g = o.geometry;
      if (o.isMesh && !moves && !o.isInstancedMesh && !Array.isArray(m) && !o.children.length &&
          g.attributes.position && g.attributes.normal && g.attributes.uv && g.drawRange.count === Infinity &&
          o.matrixWorld.determinant() > 0) {
        if (!keys.has(m)) {
          const key = materialKey(m);
          if (!shared.has(key)) {
            const bake = canBake(m);
            shared.set(key, { bake, mat: bake ? bakedMaterial(m) : m });
          }
          keys.set(m, key);
        }
        if (!g.boundingSphere) g.computeBoundingSphere();
        center.copy(g.boundingSphere.center).applyMatrix4(o.matrixWorld);
        const id = [owner === module ? Math.floor(center.x / CELL) + ',' + Math.floor(center.z / CELL) : owner.uuid, o.castShadow, o.receiveShadow, keep, o.renderOrder, keys.get(m)].join('/');
        if (!buckets.has(id)) buckets.set(id, { ...shared.get(keys.get(m)), keep, owner, list: [] });
        buckets.get(id).list.push(o);
      }
      for (const child of o.children) visit(child, keep, owner);
    };
    visit(module, false, module);
    for (const { mat, bake, keep, owner, list } of buckets.values()) {
      if (list.length < 2) continue;
      const mesh = build(list, mat, owner.matrixWorld.clone().invert(), keep, bake);
      owner.add(mesh);
      for (const o of list) {
        removed.add(o);
        o.removeFromParent();
        o.geometry = empty; // lepaskan salinan lama dari memori
      }
    }
  }
  world.forgetDetail(removed);

  function build(list, mat, inverse, keep, bake) {
    let points = 0, corners = 0;
    for (const { geometry: g } of list) {
      points += g.attributes.position.count;
      corners += g.index?.count ?? g.attributes.position.count;
    }
    const position = new Float32Array(points * 3), normal = new Float32Array(points * 3), uv = new Float32Array(points * 2);
    // Warna linear 16 bit per titik, cukup halus untuk cat gelap.
    const color = bake && new Uint16Array(points * 4).fill(65535);
    const surface = bake && new Uint16Array(points * 2);
    const glow = bake && glows(list[0].material) && new Float32Array(points * 3);
    const index = new (points > 65535 ? Uint32Array : Uint16Array)(corners);
    const bins = newBins();
    const matrix = new THREE.Matrix4(), turn = new THREE.Matrix3(), v = new THREE.Vector3();
    let base = 0;
    for (const o of list) {
      const m = o.material, paint = m.color.toArray();
      const light = glow && m.emissive.clone().multiplyScalar(m.emissiveIntensity).toArray();
      const g = o.geometry, { position: p, normal: n, uv: t } = g.attributes;
      matrix.multiplyMatrices(inverse, o.matrixWorld);
      turn.getNormalMatrix(matrix);
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i).applyMatrix4(matrix).toArray(position, (base + i) * 3);
        v.fromBufferAttribute(n, i).applyMatrix3(turn).normalize().toArray(normal, (base + i) * 3);
        uv[(base + i) * 2] = t.getX(i);
        uv[(base + i) * 2 + 1] = t.getY(i);
        if (surface) {
          surface[(base + i) * 2] = Math.round(m.roughness * 65535);
          surface[(base + i) * 2 + 1] = Math.round(m.metalness * 65535);
        }
        if (glow) glow.set(light, (base + i) * 3);
        if (color) for (let c = 0; c < 3; c++) color[(base + i) * 4 + c] = Math.round(paint[c] * 65535);
      }
      const count = g.index?.count ?? p.count, parts = o.userData.mergedParts;
      const scale = matrix.getMaxScaleOnAxis();
      // Benda terpisah berjari-jari di bawah 2,5 m semula hilang bila lebih kecil dari 2 piksel (optimasi.js).
      // Aturan detail Client empat kali lebih longgar, jadi ukurannya dibagi empat agar hasilnya sama.
      const span = g.boundingSphere.radius * scale;
      const limit = keep || span >= 2.5 ? Infinity : span / 2;
      if (parts?.length && !g.index && parts.at(-1).endFace * 3 === count) {
        for (const q of parts) bins[binOf(Math.min(limit, q.box.getSize(size).length() * scale))].push([g, base, q.startFace * 3, q.endFace * 3]);
      } else {
        if (!g.boundingBox) g.computeBoundingBox();
        bins[binOf(Math.min(limit, g.boundingBox.getSize(size).length() * scale))].push([g, base, 0, count]);
      }
      base += p.count;
    }
    let cursor = 0;
    const counts = bins.map(ranges => {
      for (const [g, first, from, to] of ranges) {
        for (let i = from; i < to; i++) index[cursor++] = first + (g.index ? g.index.getX(i) : i);
      }
      return cursor;
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(position, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    if (color) g.setAttribute('color', new THREE.BufferAttribute(color, 4, true));
    if (surface) g.setAttribute('surface', new THREE.BufferAttribute(surface, 2, true));
    if (glow) g.setAttribute('glow', new THREE.BufferAttribute(glow, 3));
    g.setIndex(new THREE.BufferAttribute(index, 1));
    g.computeBoundingSphere();
    const mesh = new THREE.Mesh(g, mat);
    mesh.name = 'client:diam';
    mesh.castShadow = list[0].castShadow;
    mesh.receiveShadow = list[0].receiveShadow;
    mesh.renderOrder = list[0].renderOrder;
    if (!keep) mesh.userData.detailCounts = counts;
    return mesh;
  }
  return removed.size;
}

// Salinan berulang (pagar, lampu, pohon) semula selalu digambar walau di luar kamera.
export function cullInstances(world) {
  world.modules.dermaga.group.traverse(o => {
    if (!o.isInstancedMesh || !/^inst:/.test(o.name)) return; // fender, bollard dan sejenisnya
    o.computeBoundingSphere();
    sortInstanced(o);
  });
  for (const name of ['dunia:jaringanCurah', 'dunia:gudangGerbang', 'dunia:daratan', 'dunia:dekorasi']) {
    world.root.getObjectByName(name).traverse(o => {
      if (!o.isInstancedMesh || /bucket|moving/i.test(o.name)) return; // curah yang berjalan dibiarkan
      o.computeBoundingSphere();
      o.boundingSphere.radius += 3; // ❓ asumsi: ruang untuk ayunan daun
      o.frustumCulled = true;
      if (!/^inst:TR_/.test(o.name)) sortInstanced(o); // daun pohon tidak dipilah agar tajuk tidak menipis
    });
  }
}
