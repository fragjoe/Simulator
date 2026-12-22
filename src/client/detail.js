import { Box3, BufferAttribute, Vector3 } from 'three';

// ❓ asumsi: batas kelompok detail, yaitu diagonal bagian dalam meter, dari besar ke kecil.
export const LIMITS = [3.2, 1.6, 1.1, 0.8, 0.55, 0.4, 0.28, 0.2, 0.14, 0.1, 0.07, 0.05];
export const newBins = () => Array.from({ length: LIMITS.length + 1 }, () => []);
export function binOf(size) {
  const i = LIMITS.findIndex(limit => size >= limit);
  return i < 0 ? LIMITS.length : i;
}
// Urutkan segitiga benda berulang per potongan yang saling menempel, dari besar ke kecil.
export function sortInstanced(mesh) {
  const g = mesh.geometry, p = g.attributes.position, n = g.index?.count ?? p.count;
  if (mesh.userData.detailCounts || n < 900 || n / 3 * mesh.count < 4000 || g.groups.length || g.drawRange.count !== Infinity) return;
  const at = i => g.index ? g.index.getX(i) : i;
  const ids = new Map(), parent = [], corner = new Uint32Array(n);
  const find = i => { while (parent[i] !== i) i = parent[i] = parent[parent[i]]; return i; };
  for (let i = 0; i < n; i++) {
    const k = at(i), key = Math.round(p.getX(k) * 2000) + ',' + Math.round(p.getY(k) * 2000) + ',' + Math.round(p.getZ(k) * 2000);
    let id = ids.get(key);
    if (id === undefined) { ids.set(key, id = parent.length); parent.push(id); }
    corner[i] = id;
    if (i % 3) parent[find(id)] = find(corner[i - i % 3]);
  }
  const pieces = new Map();
  const point = new Vector3();
  for (let i = 0; i < n; i++) {
    const root = find(corner[i]);
    if (!pieces.has(root)) pieces.set(root, { box: new Box3(), list: [] });
    const piece = pieces.get(root);
    piece.box.expandByPoint(point.fromBufferAttribute(p, at(i)));
    piece.list.push(at(i));
  }
  const bins = newBins();
  for (const { box, list } of pieces.values()) bins[binOf(box.getSize(point).length())].push(list);
  const index = new (p.count > 65535 ? Uint32Array : Uint16Array)(n);
  let cursor = 0;
  mesh.userData.detailCounts = bins.map(bin => {
    for (const list of bin) { index.set(list, cursor); cursor += list.length; }
    return cursor;
  });
  g.setIndex(new BufferAttribute(index, 1));
}

// Hanya untuk Client. Kelompokkan indeks bagian gabungan dari besar ke kecil
// sekali saja. Ubah panjang rentang yang digambar tanpa menyalin atribut titik.
export function createClientDetail(root) {
  const size = new Vector3(), center = new Vector3();
  const items = [];
  const seen = new Set();
  function register(node) {
    const parts = node.userData.mergedParts;
    const g = node.geometry;
    // Mesh gabungan (gabung.js) sudah diurutkan dari besar ke kecil.
    if (node.userData.detailCounts) {
      items.push({ g, node, counts: node.userData.detailCounts, far: node.userData.farShapes });
      return;
    }
    if (!node.isMesh || node.isInstancedMesh || !parts?.length || seen.has(g) ||
        g.index || g.groups.length || g.drawRange.count !== Infinity) return;
    for (let parent = node; parent; parent = parent.parent) {
      if (parent.userData.noDetailCull || parent.name === 'dunia:perairan') return;
    }
    const n = g.attributes.position.count;
    if (n < 900 || parts.length < 3 || parts.at(-1).endFace * 3 !== n) return;
    const bins = newBins();
    for (const part of parts) {
      const d = part.box.getSize(size).length();
      bins[binOf(d)].push(part);
    }
    if (bins[0].length === parts.length) return;
    const indices = new (n > 65535 ? Uint32Array : Uint16Array)(n);
    let cursor = 0;
    const counts = bins.map(bin => {
      for (const part of bin) {
        for (let i = part.startFace * 3; i < part.endFace * 3; i++) indices[cursor++] = i;
      }
      return cursor;
    });
    if (cursor !== n) return;
    g.setIndex(new BufferAttribute(indices, 1));
    if (!g.boundingSphere) g.computeBoundingSphere();
    seen.add(g);
    items.push({ g, node, counts });
  }
  root.traverse(register);
  // Kendaraan baru masuk kolam pada saat dibutuhkan.
  const registered = new WeakSet();
  // full = gambar semuanya, dipakai saat peta bayangan bangunan dibekukan.
  return (camera, factor, agents, full = false) => {
    for (const a of agents) {
      const holder = a.veh.holder;
      if (!registered.has(holder)) {
        holder.traverse(register);
        registered.add(holder);
      }
    }
    for (const { g, node, counts, far } of items) {
      const sphere = node.isInstancedMesh ? node.boundingSphere : g.boundingSphere;
      center.copy(sphere.center).applyMatrix4(node.matrixWorld);
      const scale = node.matrixWorld.getMaxScaleOnAxis();
      const distance = Math.max(0, center.distanceTo(camera.position) - sphere.radius * scale);
      const min = full ? 0 : distance / (factor * scale);
      const tier = binOf(min);
      // Bentuk sederhana dari jauh (jarak-jauh.js), saat petaknya tampil paling besar satu piksel.
      const shape = far?.findLast(f => f.cell <= min);
      const start = shape?.start ?? 0, end = (shape?.counts ?? counts)[tier];
      g.setDrawRange(start, end - start);
      if (node.userData.detailCounts) node.visible = end > start;
    }
  };
}
