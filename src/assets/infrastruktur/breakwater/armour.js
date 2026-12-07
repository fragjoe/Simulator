// Sub-modul pemecah ombak: geometri batu & tetrapod + penempatan instancing deterministik.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Bentuk batu: bola ikosahedron yang permukaannya diacak berdasarkan posisi titik (tidak retak).
function rockGeometry(variant, detail) {
  const g = new THREE.IcosahedronGeometry(0.5, detail);
  const pos = g.attributes.position;
  const v = new THREE.Vector3();
  const k = variant * 12.9898 + 1.7;
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const h = Math.sin(v.x * 7.1 * k + v.y * 3.3 + v.z * 5.7 * k) * 43758.5453;
    const n = h - Math.floor(h);
    v.multiplyScalar(1 + (n - 0.5) * 0.38);
    pos.setXYZ(i, v.x, v.y * 0.72, v.z * 0.9);
  }
  g.computeVertexNormals();
  return g;
}

// Tetrapod: empat kaki kerucut terpancung dari satu pusat, arah kaki = sudut tetrahedron.
function tetrapodGeometry() {
  const dirs = [
    new THREE.Vector3(0, 1, 0),
    new THREE.Vector3(0.9428, -0.3333, 0),
    new THREE.Vector3(-0.4714, -0.3333, 0.8165),
    new THREE.Vector3(-0.4714, -0.3333, -0.8165),
  ];
  const legLen = 0.5;
  const parts = dirs.map((d) => {
    const leg = new THREE.CylinderGeometry(0.11, 0.2, legLen, 7, 1);
    leg.translate(0, legLen / 2, 0);
    leg.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d));
    return leg;
  });
  const g = mergeGeometries(parts);
  g.computeVertexNormals();
  return g;
}

export function buildArmour(root, { L, m, crest, yArm, D, T, tetra, crownWall, roundHead, zOut, rand }) {
  const segs = [];
  const nSea = new THREE.Vector2(1, m).normalize();
  segs.push({ a: [zOut(yArm), yArm], b: [zOut(crest), crest], n: nSea });
  if (!crownWall) segs.push({ a: [zOut(crest), crest], b: [-zOut(crest), crest], n: new THREE.Vector2(0, 1) });
  segs.push({ a: [-zOut(crest), crest], b: [-zOut(yArm), yArm], n: new THREE.Vector2(-1, m).normalize() });

  const step = D * (tetra ? 0.95 : 0.88);
  const outer = [];
  const inner = [];

  function placeAlong(seg, cb) {
    const [az, ay] = seg.a;
    const [bz, by] = seg.b;
    const len = Math.hypot(bz - az, by - ay);
    const n = Math.max(1, Math.round(len / step));
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n;
      cb(az + (bz - az) * t, ay + (by - ay) * t, seg.n, i);
    }
  }

  // Badan lurus
  const cols = Math.max(1, Math.round(L / step));
  for (const seg of segs) {
    placeAlong(seg, (z, y, n, row) => {
      for (let c = 0; c < cols; c++) {
        const x = -L / 2 + (c + 0.5 + (row % 2) * 0.5) * (L / cols);
        if (x > L / 2) continue;
        const j = () => (rand() - 0.5) * step * 0.35;
        const d1 = D * 0.42;
        outer.push({ x: x + j(), y: y - n.y * d1 + j() * 0.4, z: z - n.x * d1 + j() * 0.5 });
        const d2 = T * 0.78;
        inner.push({ x: x + step * 0.5 + j(), y: y - n.y * d2, z: z - n.x * d2 });
      }
    });
  }

  // Kepala bulat (+X)
  if (roundHead) {
    const headSegs = [{ a: [zOut(yArm), yArm], b: [zOut(crest), crest], n: nSea }];
    if (!crownWall) headSegs.push({ a: [zOut(crest), crest], b: [0.01, crest], n: new THREE.Vector2(0, 1) });
    for (const seg of headSegs) {
      placeAlong(seg, (r, y, n, row) => {
        const arc = Math.PI * Math.max(r, 0.5);
        const k = Math.max(1, Math.round(arc / step));
        for (let i = 0; i < k; i++) {
          const phi = ((i + 0.5 + (row % 2) * 0.5) / k) * Math.PI + (rand() - 0.5) * 0.05;
          if (phi > Math.PI) continue;
          const d1 = D * 0.42;
          const rr = r - n.x * d1;
          outer.push({ x: L / 2 + rr * Math.sin(phi), y: y - n.y * d1, z: rr * Math.cos(phi) });
          const rr2 = r - n.x * T * 0.78;
          inner.push({ x: L / 2 + rr2 * Math.sin(phi + 0.5 / k), y: y - n.y * T * 0.78, z: rr2 * Math.cos(phi + 0.5 / k) });
        }
      });
    }
  }

  // Instancing dengan variasi warna basah/lumut di bawah batas pasang tertinggi
  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  const hiTide = 1.2;
  const tint = (y, base, gTint) => {
    const wet = THREE.MathUtils.smoothstep(hiTide + 0.4 - y, 0, 1.2);
    const v = 1 - 0.18 * (rand() - 0.5);
    col.copy(base).multiplyScalar(v * (1 - 0.38 * wet));
    if (gTint) col.lerp(new THREE.Color(0x4d5a3e), 0.28 * wet);
    return col;
  };

  function scatter(name, list, geos, mat, sizeOf, base, gTint) {
    const buckets = geos.map(() => []);
    list.forEach((it) => buckets[Math.floor(rand() * geos.length)].push(it));
    buckets.forEach((items, gi) => {
      if (!items.length) return;
      const im = new THREE.InstancedMesh(geos[gi], mat, items.length);
      items.forEach((it, i) => {
        const s = sizeOf();
        dummy.position.set(it.x, it.y, it.z);
        dummy.rotation.set(rand() * Math.PI * 2, rand() * Math.PI * 2, rand() * Math.PI * 2);
        dummy.scale.set(s * (0.9 + rand() * 0.25), s * (0.85 + rand() * 0.3), s * (0.9 + rand() * 0.25));
        dummy.updateMatrix();
        im.setMatrixAt(i, dummy.matrix);
        im.setColorAt(i, tint(it.y, base, gTint));
      });
      im.instanceMatrix.needsUpdate = true;
      im.name = name;
      root.add(im);
    });
  }

  const rockMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92, flatShading: true });
  scatter('underlayer', inner, [0, 1, 2].map((v) => rockGeometry(v + 10, 0)), rockMat, () => D * 0.85, new THREE.Color(0x7d786f), true);
  if (tetra) {
    const tetraMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, flatShading: true });
    scatter('tetrapod', outer, [tetrapodGeometry()], tetraMat, () => D * 1.45, new THREE.Color(0xc9c4b8), true);
  } else {
    scatter('armourRock', outer, [0, 1, 2, 3].map((v) => rockGeometry(v, 1)), rockMat, () => D * (0.85 + rand() * 0.35), new THREE.Color(0x9a958b), true);
  }
}
