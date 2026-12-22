import * as THREE from 'three';
import { addFarShapes } from './jarak-jauh.js';

// Hanya untuk Client. Bayangan crane, kapal dan kendaraan semula digambar dari ratusan bagian terpisah.
// Di sini bagian yang bergerak bersama digabung menjadi satu bentuk khusus bayangan, tidak tampil di kamera.
// Bagian yang ternyata bergerak, disembunyikan atau berubah bentuk sendiri dikeluarkan otomatis (lihat check).
const plain = m => !!m && !Array.isArray(m) && !m.transparent && !m.alphaTest && !m.alphaMap && !m.positionNode &&
  !m.displacementMap && !m.castShadowNode && !m.castShadowPositionNode && !m.maskNode && m.visible;
// 📐 Audit skenario A dan B: selain sendi, kelompok berikut bergerak atau disembunyikan sebagai satu kesatuan.
// Nama yang belum terdaftar tetap aman, hanya bagiannya kembali digambar terpisah.
const GROUPS = /^(shipBody|hopperTrailer|cargoRow|tipperBed|ecoHopperBody|outriggerArm|superstructure|rearBogie|headblockGroup|undercarriage|chuteHang|bowWinchDrum|hatchCover|boomPivot|propellerPivot|radarScannerPivot)/;
const casters = new Map();
function casterMaterial(side) {
  if (!casters.has(side)) {
    const m = new THREE.NodeMaterial();
    m.side = side;
    casters.set(side, m);
  }
  return casters.get(side);
}

// Titik dan indeks lengkap satu bagian, disederhanakan ringan karena satu titik peta bayangan paling halus 4 cm.
const shapes = new WeakMap();
function shapeOf(o) {
  const g = o.geometry;
  if (shapes.has(g)) return shapes.get(g);
  let index = g.index?.array;
  if (o.userData.detailCounts) index = index.subarray(0, o.userData.detailCounts.at(-1)); // tanpa bentuk jarak jauh
  const points = g.attributes.position.count;
  const copy = new THREE.BufferGeometry();
  for (const name of ['position', 'normal']) {
    const a = g.attributes[name], array = new Float32Array(points * 3);
    for (let i = 0; i < points; i++) { array[i * 3] = a.getX(i); array[i * 3 + 1] = a.getY(i); array[i * 3 + 2] = a.getZ(i); }
    copy.setAttribute(name, new THREE.BufferAttribute(array, 3));
  }
  copy.setIndex(new THREE.BufferAttribute(index ? new Uint32Array(index) : Uint32Array.from({ length: points }, (_, i) => i), 1));
  const far = addFarShapes(copy, [copy.index.count], []);
  const used = far ? copy.index.array.subarray(far[0].start, far[0].counts[0]) : copy.index.array;
  // Simpan hanya titik yang dipakai.
  const from = copy.attributes.position.array, place = new Int32Array(from.length / 3).fill(-1), list = [];
  const out = new Uint32Array(used.length);
  for (let i = 0; i < used.length; i++) {
    const v = used[i];
    if (place[v] < 0) { place[v] = list.length / 3; list.push(from[v * 3], from[v * 3 + 1], from[v * 3 + 2]); }
    out[i] = place[v];
  }
  const shape = { position: new Float32Array(list), index: out };
  shapes.set(g, shape);
  return shape;
}

const pose = o => o.matrixAutoUpdate
  ? [...o.position.toArray(), o.quaternion.x, o.quaternion.y, o.quaternion.z, o.quaternion.w, ...o.scale.toArray()]
  : o.matrix.toArray();
function moved(node) {
  const { o, at } = node;
  // detail.js menyembunyikan mesh gabungan yang terlalu kecil di kamera; itu bukan perubahan bentuk.
  if (!o.visible && !o.userData.detailCounts) return true;
  if (!o.matrixAutoUpdate) return at.length !== 16 || o.matrix.elements.some((v, i) => v !== at[i]);
  const { position: p, quaternion: q, scale: s } = o;
  return p.x !== at[0] || p.y !== at[1] || p.z !== at[2] || q.x !== at[3] || q.y !== at[4] || q.z !== at[5] || q.w !== at[6] ||
    s.x !== at[7] || s.y !== at[8] || s.z !== at[9];
}

// layer = lapisan peta bayangan benda bergerak (bayangan.js).
export function createCasters(layer) {
  const nodes = new Map(); // simpul di antara bagian dan pemiliknya -> bagian yang bergantung padanya
  const parts = new Set(), left = [];
  const meshes = [];

  // pivots = benda yang boleh bergerak sendiri; setiap bagian ikut pivot terdekat di atasnya.
  function add(root, pivots) {
    root.updateMatrixWorld(true);
    const groups = new Map();
    const visit = (o, owner, chain) => {
      if (pivots.has(o) || o === root || (!o.isMesh && GROUPS.test(o.name))) { owner = o; chain = []; }
      else {
        if (!o.visible && !o.userData.detailCounts) return;
        chain = [...chain, o];
      }
      const g = o.geometry;
      if (o.isMesh && o !== owner && !o.isInstancedMesh && !o.isSkinnedMesh && o.castShadow && o.layers.isEnabled(layer) && plain(o.material) &&
          g.attributes.position && g.attributes.normal && !Object.keys(g.morphAttributes).length && o.matrixWorld.determinant() > 0 &&
          (o.userData.detailCounts || o.userData.mergedParts || g.drawRange.count === Infinity)) {
        const side = o.material.shadowSide ?? o.material.side, key = owner.uuid + side;
        if (!groups.has(key)) groups.set(key, { owner, side, list: [] });
        groups.get(key).list.push({ o, chain });
      }
      for (const child of [...o.children]) visit(child, owner, chain);
    };
    visit(root, root, []);
    for (const { owner, side, list } of groups.values()) if (list.length > 1) build(owner, side, list);
  }

  function build(owner, side, list) {
    const all = list.map(({ o }) => shapeOf(o));
    const position = new Float32Array(all.reduce((sum, s) => sum + s.position.length, 0));
    const index = new Uint32Array(all.reduce((sum, s) => sum + s.index.length, 0));
    const inverse = owner.matrixWorld.clone().invert(), matrix = new THREE.Matrix4(), v = new THREE.Vector3();
    const g = new THREE.BufferGeometry(), attribute = new THREE.BufferAttribute(index, 1);
    let base = 0, cursor = 0;
    list.forEach(({ o, chain }, k) => {
      const s = all[k];
      matrix.multiplyMatrices(inverse, o.matrixWorld);
      for (let i = 0; i < s.position.length; i += 3) v.fromArray(s.position, i).applyMatrix4(matrix).toArray(position, base * 3 + i);
      for (let i = 0; i < s.index.length; i++) index[cursor + i] = base + s.index[i];
      const part = { o, geometry: o.geometry, version: o.geometry.attributes.position.version, attribute, from: cursor, to: cursor + s.index.length };
      parts.add(part);
      for (const node of chain) {
        if (!nodes.has(node)) nodes.set(node, { o: node, at: pose(node), parts: new Set() });
        nodes.get(node).parts.add(part);
      }
      o.layers.disable(layer);
      base += s.position.length / 3;
      cursor += s.index.length;
    });
    g.setAttribute('position', new THREE.BufferAttribute(position, 3));
    g.setIndex(attribute);
    g.computeBoundingSphere();
    const mesh = new THREE.Mesh(g, casterMaterial(side));
    mesh.name = 'client:bayangan';
    mesh.castShadow = true;
    mesh.layers.set(layer);
    owner.add(mesh);
    meshes.push(mesh);
  }

  function release(part, why) {
    if (!parts.delete(part)) return;
    part.attribute.array.fill(0, part.from, part.to); // segitiga kosong, tidak digambar
    part.attribute.needsUpdate = true;
    part.o.layers.enable(layer);
    left.push(why + ' > ' + part.o.name);
  }

  // Dipanggil sebelum bayangan digambar. Bagian yang tidak lagi diam terhadap pemiliknya kembali membuat bayangan sendiri.
  function check() {
    for (const [key, node] of nodes) {
      if (!moved(node)) continue;
      for (const part of node.parts) release(part, node.o.name);
      nodes.delete(key);
    }
    for (const part of parts) {
      if (part.o.geometry !== part.geometry || part.geometry.attributes.position.version !== part.version) release(part, 'bentuk');
    }
  }
  return { add, check, parts, meshes, left };
}
