// Muatan biji di atas dek tongkang (R-BULK-01) + terpal biasa ditebar di atas gundukan (👤 "penutup tongkang ternyata terpal biasa").
// - Gundukan: createBulkCargoVolume, terklip ke kurungan dinding; di atas bibir dinding membentuk lereng 27° (📐) ke tengah.
// - Berat muatan dihitung dari volume nyata × massa jenis (📐 gandum 0,78 / jagung 0,72 t/m³) → sarat (index.js).
// - Terpal: grid lentur mengikuti gundukan (+10 cm), melandai/menggantung bila muatan rendah, tepi dilipat di bibir dinding,
//   ditindih pemberat putih (📷 foto-8). tarpCover 0..1 = ditarik dari haluan ke buritan; 0 = tanpa terpal (diparkir).
import * as THREE from 'three';
import { lathe, tube, nm, facets } from '../../../core/helpers.js';
import { createBulkCargoVolume } from '../../../komponen/bulk-cargo.js';
import { createRng } from '../../../core/rng.js';

const TAN_REPOSE = Math.tan((27 * Math.PI) / 180);

export function buildCargo(spec, cavity, mats, { density }) {
  const g = new THREE.Group();
  g.name = 'cargoAndTarp';
  const H = spec.sideBoardH;
  const yD = cavity.floorY;
  const cx = (cavity.x0 + cavity.x1) / 2;
  const xh = (cavity.x1 - cavity.x0) / 2;
  const zh = cavity.zHalf;
  const heapMax = spec.heapMax;
  const Hc = H + heapMax;

  // --- Gundukan biji: beberapa puncak sepanjang kurungan (📷 foto-8: terpal bergelombang = titik curah berulang) ---
  // Tiap segmen ±2× lebar kurungan diisi satu titik curah; lembah antar-segmen turun ke bibir dinding.
  const nSeg = Math.max(2, Math.round((2 * xh) / (2 * zh * 0.95)));
  const segHalf = xh / nSeg;
  const NX = 10;
  const NZ = 10;
  const cols = NX + 1;
  const segs = [];
  for (let k = 0; k < nSeg; k++) {
    const scx = cavity.x0 + segHalf * (2 * k + 1);
    const pile = createBulkCargoVolume({
      cavity: {
        height: Hc,
        xHalf: () => segHalf,
        zHalf: () => zh,
        yCeiling: (x, z) => Math.min(Hc - 0.05, H - 0.12 + Math.min(segHalf - Math.abs(x), zh - Math.abs(z)) * TAN_REPOSE),
      },
      material: mats.grain,
      name: 'grainCargoPile',
      nx: NX,
      nz: NZ,
    });
    pile.mesh.position.set(scx, yD, 0);
    g.add(pile.mesh);
    segs.push({ ...pile, cx: scx, pos: pile.mesh.geometry.attributes.position });
  }

  // Normal nol dari segitiga skirt yang kempis (tepi menempel lantai) → arahkan ke atas agar tidak hitam.
  const fixNormals = (geo) => {
    const n = geo.attributes.normal;
    if (!n) return;
    for (let i = 0; i < n.count; i++) if (Math.hypot(n.getX(i), n.getY(i), n.getZ(i)) < 1e-6) n.setXYZ(i, 0, 1, 0);
    n.needsUpdate = true;
  };

  // Tinggi permukaan gundukan (lokal dek) di (x, z) bargeBody — bilinear di grid seragam segmen.
  const pileHeightAt = (x, z) => {
    const k = THREE.MathUtils.clamp(Math.floor((x - cavity.x0) / (2 * segHalf)), 0, nSeg - 1);
    const sg = segs[k];
    if (!sg.mesh.visible) return 0;
    const fu = THREE.MathUtils.clamp(((x - sg.cx) / segHalf + 1) / 2, 0, 1) * NX;
    const fv = THREE.MathUtils.clamp((z / zh + 1) / 2, 0, 1) * NZ;
    const i = Math.min(NX - 1, Math.floor(fu));
    const j = Math.min(NZ - 1, Math.floor(fv));
    const a = fu - i;
    const b = fv - j;
    const y = (ii, jj) => sg.pos.getY(jj * cols + ii);
    return (y(i, j) * (1 - a) + y(i + 1, j) * a) * (1 - b) + (y(i, j + 1) * (1 - a) + y(i + 1, j + 1) * a) * b;
  };

  // Volume (m³) ≈ Σ rata-rata tinggi grid atas segmen × luas lantai segmen.
  const volume = () => {
    let total = 0;
    for (const sg of segs) {
      if (!sg.mesh.visible) continue;
      let sum = 0;
      const n = cols * (NZ + 1);
      for (let k = 0; k < n; k++) sum += sg.pos.getY(k);
      total += (sum / n) * (2 * segHalf) * (2 * zh);
    }
    return total;
  };

  // --- Terpal ---
  const zOut = zh + 0.02;
  const capOut = zOut + 0.07;
  const lipEnd = zOut + 0.27;
  const xIn0 = cavity.x0;
  const xIn1 = cavity.x1;
  const splitAxis = (inMin, inMax, n) => {
    const arr = [inMin - 0.02 - 0.27, inMin - 0.02 - 0.07, inMin];
    for (let i = 1; i < n; i++) arr.push(inMin + ((inMax - inMin) * i) / n);
    arr.push(inMax, inMax + 0.02 + 0.07, inMax + 0.02 + 0.27);
    return arr;
  };
  const xs = splitAxis(xIn0, xIn1, Math.max(24, Math.round((xIn1 - xIn0) / 1.6)));
  const zs = splitAxis(-zh, zh, Math.max(12, Math.round((2 * zh) / 1.4)));
  const nxT = xs.length;
  const nzT = zs.length;
  const tPos = new Float32Array(nxT * nzT * 3);
  const tUv = new Float32Array(nxT * nzT * 2);
  const tIdx = [];
  for (let j = 0; j < nzT - 1; j++) {
    for (let i = 0; i < nxT - 1; i++) {
      const a = j * nxT + i;
      const b = a + 1;
      const c = a + nxT + 1;
      const d = a + nxT;
      tIdx.push(a, d, c, a, c, b);
    }
  }
  const tGeo = new THREE.BufferGeometry();
  tGeo.setAttribute('position', new THREE.BufferAttribute(tPos, 3));
  tGeo.setAttribute('uv', new THREE.BufferAttribute(tUv, 2));
  tGeo.setIndex(tIdx);
  const tarp = new THREE.Mesh(tGeo, mats.tarp);
  tarp.name = 'tarpSheet';
  tarp.castShadow = true;
  tarp.receiveShadow = true;
  g.add(tarp);

  // Tinggi terpal (lokal bargeBody) di (x, z) sebelum dipotong cakupan.
  const tarpHeight = (x, z) => {
    const dzOut = Math.abs(z) - zh; // > 0 = di atas/luar dinding samping
    const dxOut = Math.max(xIn0 - x, x - xIn1);
    const dOut = Math.max(dzOut, dxOut);
    if (dOut >= 0) {
      // di atas bibir dinding lalu menggantung sedikit di luar
      if (dOut <= 0.09) return yD + H + 0.04;
      return yD + H + 0.04 - ((dOut - 0.09) / 0.2) * 0.14;
    }
    const dIn = -dOut; // jarak ke dinding terdekat (di dalam)
    const yPile = yD + pileHeightAt(x, z) + 0.1;
    const ySag = Math.max(yD + 0.1, yD + H + 0.04 - dIn * 0.35);
    const wr = Math.min(1, dIn / 0.6) * (0.07 * Math.sin(x * 1.7) * Math.sin(z * 2.3 + x * 0.4) + 0.05 * Math.sin(x * 0.6 + z * 0.9));
    return Math.max(yPile, ySag) + Math.max(0, wr);
  };

  // Gulungan terpal di batas tarikan
  const rollMat = mats.tarp;
  let roll = null;

  // Pemberat putih (📷 foto-8) — posisi deterministik (seed)
  const rng = createRng(2101);
  const nW = Math.round(((xIn1 - xIn0) * zh * 2) / 30);
  const wPts = [];
  for (let i = 0; i < nW; i++) {
    wPts.push([xIn0 + 0.8 + rng() * (xIn1 - xIn0 - 1.6), -zh + 0.6 + rng() * (2 * zh - 1.2), rng() * Math.PI]);
  }
  // tambah deretan pemberat di sepanjang bibir dinding (tali ikat)
  for (let x = xIn0 + 1.5; x < xIn1 - 1; x += 3.2) {
    wPts.push([x, -zh - 0.05, 0]);
    wPts.push([x, zh + 0.05, 0]);
  }
  const wGeo = lathe([[0.001, 0], [0.16, 0.02], [0.2, 0.08], [0.15, 0.15], [0.001, 0.17]], mats.sandbag, facets(10)).geometry; // karung kecil: sengaja bersegi
  wGeo.scale(1.2, 1, 0.9);
  const weights = new THREE.InstancedMesh(wGeo, mats.sandbag, wPts.length);
  weights.name = 'tarpWeight';
  weights.castShadow = true;
  g.add(weights);

  const tmp = new THREE.Object3D();
  let cover = 0;
  const applyTarp = (cv) => {
    cover = THREE.MathUtils.clamp(cv, 0, 1);
    const show = cover > 0.002;
    tarp.visible = show;
    weights.visible = show;
    tarp.scale.setScalar(show ? 1 : 0.001); // parkir di dalam bodi (R-PROP-01)
    weights.scale.setScalar(show ? 1 : 0.001);
    if (roll) {
      g.remove(roll);
      roll.geometry.dispose();
      roll = null;
    }
    if (!show) return;
    const xMin = xs[0];
    const xMax = xs[nxT - 1];
    const xCut = xMax - cover * (xMax - xMin);
    for (let j = 0; j < nzT; j++) {
      for (let i = 0; i < nxT; i++) {
        const k = j * nxT + i;
        const x = Math.max(xCut, xs[i]);
        const z = zs[j];
        const y = tarpHeight(x, z);
        tPos[k * 3] = x;
        tPos[k * 3 + 1] = y;
        tPos[k * 3 + 2] = z;
        tUv[k * 2] = x / 2.5;
        tUv[k * 2 + 1] = z / 2.5;
      }
    }
    tGeo.attributes.position.needsUpdate = true;
    tGeo.attributes.uv.needsUpdate = true;
    tGeo.computeVertexNormals();
    tGeo.computeBoundingBox();
    tGeo.computeBoundingSphere();

    if (cover < 0.998) {
      const r = 0.12 + 0.3 * Math.sqrt(1 - cover);
      const pts = [];
      for (let j = 0; j < nzT; j++) {
        const z = zs[j];
        pts.push(new THREE.Vector3(xCut - r * 0.6, tarpHeight(xCut, z) + r - 0.06, z));
      }
      roll = nm('tarpRoll', tube(new THREE.CatmullRomCurve3(pts), r, rollMat, nzT * 2));
      g.add(roll);
    }

    wPts.forEach(([x, z, rot], i) => {
      const vis = x >= xCut + 0.6;
      tmp.position.set(x, tarpHeight(x, z) - 0.03, z);
      tmp.rotation.set(0, rot, 0);
      tmp.scale.setScalar(vis ? 1 : 0.0001);
      tmp.updateMatrix();
      weights.setMatrixAt(i, tmp.matrix);
    });
    weights.instanceMatrix.needsUpdate = true;
    weights.computeBoundingSphere();
    weights.computeBoundingBox?.();
  };

  const applyCargo = (v) => {
    for (const sg of segs) {
      sg.setLevel(v);
      fixNormals(sg.mesh.geometry);
      sg.mesh.scale.setScalar(sg.mesh.visible ? 1 : 0.001); // parkir saat kosong (R-PROP-01)
    }
    if (cover > 0.002) applyTarp(cover);
  };

  return {
    group: g,
    applyCargo,
    applyTarp,
    mass: () => volume() * density,
    volume,
    pileHeightAt,
    topY: () => yD + Hc,
  };
}
