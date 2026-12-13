// Modul QC rutin di dalam browser Orca (di-import langsung dari /tools/qc/lib/cek-rutin.mjs).
// Menyatukan cek geometri, Box3 cepat vs presisi (R-SCALE-01), joint & demo (R-KIN-01),
// deterministik (R-DET-01), skala negatif (R-MESH-02), socket, dan faceting (R-SMOOTH-01).
import * as THREE from 'three';
import * as H from '/src/core/helpers.js';

const TOL_BOX3 = 0.02;
const S = H.SMOOTH || { maxStepDeg: 10, minChord: 0.04 };
const FACET_LIMIT = S.maxStepDeg + 2;

const _a = new THREE.Vector3();
const _b = new THREE.Vector3();
const _c = new THREE.Vector3();
const _e1 = new THREE.Vector3();
const _e2 = new THREE.Vector3();
const _nA = new THREE.Vector3();
const _nB = new THREE.Vector3();
const _pos = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _sc = new THREE.Vector3();

function inspectMeshes(root) {
  root.updateMatrixWorld(true);
  let tris = 0;
  let meshes = 0;
  let nanPos = 0;
  let nanNorm = 0;
  let negScale = 0;

  root.traverse((o) => {
    if (!o.isMesh || !o.visible) return;
    meshes++;
    const g = o.geometry;
    const pos = g.attributes.position;
    const nor = g.attributes.normal;
    const n = g.index ? g.index.count / 3 : pos ? pos.count / 3 : 0;
    tris += n * (o.isInstancedMesh ? o.count : 1);

    if (pos) {
      const arr = pos.array;
      for (let i = 0; i < arr.length; i++) {
        if (!Number.isFinite(arr[i])) {
          nanPos++;
          break;
        }
      }
    }
    if (nor) {
      const arr = nor.array;
      for (let i = 0; i < arr.length; i++) {
        if (!Number.isFinite(arr[i])) {
          nanNorm++;
          break;
        }
      }
    }
    if (o.matrixWorld.determinant() < -1e-6) negScale++;
  });

  const fast = new THREE.Box3().setFromObject(root);
  const exact = new THREE.Box3().setFromObject(root, true);
  const size = new THREE.Vector3();
  exact.getSize(size);
  const finiteBox = [exact.min.x, exact.min.y, exact.min.z, exact.max.x, exact.max.y, exact.max.z].every(Number.isFinite);

  return {
    tris: Math.round(tris),
    meshes,
    nanPos,
    nanNorm,
    negScale,
    minY: exact.min.y,
    fastMinY: fast.min.y,
    boxGap: exact.min.y - fast.min.y,
    size: [Number(size.x.toFixed(3)), Number(size.y.toFixed(3)), Number(size.z.toFixed(3))],
    finiteBox,
  };
}

function analyzeMeshFaceting(mesh, parts) {
  const g = mesh.geometry;
  const pos = g.attributes.position;
  const nor = g.attributes.normal;
  if (!pos || !nor) return null;
  const idx = g.index;
  const triCount = idx ? idx.count / 3 : pos.count / 3;
  mesh.matrixWorld.decompose(_pos, _quat, _sc);
  const scale = Math.max(Math.abs(_sc.x), Math.abs(_sc.y), Math.abs(_sc.z)) || 1;
  const vi = (t, k) => (idx ? idx.getX(t * 3 + k) : t * 3 + k);
  const key = (i) => `${Math.round(pos.getX(i) * 2e3)},${Math.round(pos.getY(i) * 2e3)},${Math.round(pos.getZ(i) * 2e3)}`;
  const fN = new Float32Array(triCount * 3);
  const fA = new Float32Array(triCount);
  const edges = new Map();
  const partOf = (t) => {
    if (!parts) return mesh.name || '(tanpa nama)';
    for (const p of parts) if (t >= p.startFace && t < p.endFace) return p.name;
    return mesh.name || '(tanpa nama)';
  };
  for (let t = 0; t < triCount; t++) {
    const i0 = vi(t, 0);
    const i1 = vi(t, 1);
    const i2 = vi(t, 2);
    _a.fromBufferAttribute(pos, i0);
    _b.fromBufferAttribute(pos, i1);
    _c.fromBufferAttribute(pos, i2);
    _e1.subVectors(_b, _a);
    _e2.subVectors(_c, _a);
    const nx = _e1.y * _e2.z - _e1.z * _e2.y;
    const ny = _e1.z * _e2.x - _e1.x * _e2.z;
    const nz = _e1.x * _e2.y - _e1.y * _e2.x;
    const area2 = Math.hypot(nx, ny, nz);
    fA[t] = area2;
    const inv = area2 > 1e-12 ? 1 / area2 : 1;
    fN[t * 3] = nx * inv;
    fN[t * 3 + 1] = ny * inv;
    fN[t * 3 + 2] = nz * inv;
    const ids = [i0, i1, i2];
    for (let k = 0; k < 3; k++) {
      const p = ids[k];
      const q = ids[(k + 1) % 3];
      const kp = key(p);
      const kq = key(q);
      const ek = kp < kq ? `${kp}|${kq}` : `${kq}|${kp}`;
      const rec = edges.get(ek);
      if (!rec) edges.set(ek, { t, p, q, kp, n: 1 });
      else if (rec.n === 1) {
        rec.n = 2;
        rec.t2 = t;
        rec.p2 = p;
        rec.q2 = q;
        rec.kp2 = kp;
      } else rec.n++;
    }
  }
  const stats = new Map();
  for (const r of edges.values()) {
    if (r.n !== 2 || fA[r.t] < 1e-12 || fA[r.t2] < 1e-12) continue;
    const dot = fN[r.t * 3] * fN[r.t2 * 3] + fN[r.t * 3 + 1] * fN[r.t2 * 3 + 1] + fN[r.t * 3 + 2] * fN[r.t2 * 3 + 2];
    const theta = (Math.acos(Math.min(1, Math.max(-1, dot))) * 180) / Math.PI;
    if (theta < 1) continue;
    _a.fromBufferAttribute(pos, r.p);
    _b.fromBufferAttribute(pos, r.q);
    const len = _a.distanceTo(_b);
    if (len < 1e-6) continue;
    const w = (Math.min(fA[r.t], fA[r.t2]) / len) * scale;
    if (w < S.minChord) continue;
    const sameP = r.kp2 === r.kp ? [r.p, r.p2, r.q, r.q2] : [r.p, r.q2, r.q, r.p2];
    _nA.fromBufferAttribute(nor, sameP[0]);
    _nB.fromBufferAttribute(nor, sameP[1]);
    const s1 = _nA.dot(_nB) > 0.9994;
    _nA.fromBufferAttribute(nor, sameP[2]);
    _nB.fromBufferAttribute(nor, sameP[3]);
    const smooth = s1 && _nA.dot(_nB) > 0.9994;
    if (smooth || theta < 4 || theta >= 30) continue;
    const name = partOf(r.t);
    const st = stats.get(name) || { kasar: 0, pita: 0, maxDeg: 0, maxW: 0 };
    st.pita++;
    st.maxW = Math.max(st.maxW, w);
    stats.set(name, st);
  }
  return stats;
}

function collectFaceting(root, seenGeo, partStats) {
  root.updateMatrixWorld(true);
  root.traverse((o) => {
    if (!o.isMesh || !o.visible) return;
    if (o.material?.transparent && o.material.opacity < 0.5) return;
    const gk = o.geometry.uuid;
    if (seenGeo.has(gk)) return;
    seenGeo.add(gk);
    const parts = o.userData?.mergedParts;
    o.matrixWorld.decompose(_pos, _quat, _sc);
    const scale = Math.max(Math.abs(_sc.x), Math.abs(_sc.y), Math.abs(_sc.z)) || 1;
    const arcs = parts?.length
      ? parts.map((p) => [p.name, p.arc && { ...p.arc, chord: p.arc.chord * scale }])
      : [[o.name || '(tanpa nama)', H.arcInfo ? H.arcInfo(o.geometry, scale) : null]];
    for (const [name, arc] of arcs) {
      if (!arc || arc.stepDeg <= FACET_LIMIT || arc.chord < S.minChord) continue;
      const prev = partStats.get(name) || { kasar: 0, pita: 0, maxDeg: 0, maxW: 0 };
      prev.kasar++;
      if (arc.stepDeg > prev.maxDeg) {
        prev.maxDeg = arc.stepDeg;
        prev.maxW = Math.max(prev.maxW, arc.chord);
      }
      partStats.set(name, prev);
    }
    if (o.material?.flatShading) return;
    const st = analyzeMeshFaceting(o, parts);
    if (!st) return;
    for (const [name, s] of st) {
      const prev = partStats.get(name) || { kasar: 0, pita: 0, maxDeg: 0, maxW: 0 };
      prev.pita += s.pita;
      partStats.set(name, prev);
    }
  });
}

function checkJointsAndDemo(asset, { checkJoints = true } = {}) {
  const issues = [];
  let worst = { gap: 0, fast: 0, exact: 0, t: null };

  const measure = (tag, recordGap, tVal) => {
    asset.root.updateMatrixWorld(true);
    const fast = new THREE.Box3().setFromObject(asset.root);
    const exact = new THREE.Box3().setFromObject(asset.root, true);
    if (!Number.isFinite(exact.min.y) || !Number.isFinite(exact.max.y)) {
      issues.push(`${tag}: Box3 tidak valid (NaN/Inf)`);
      return;
    }
    if (recordGap) {
      const gap = exact.min.y - fast.min.y;
      if (gap > worst.gap) worst = { gap, fast: fast.min.y, exact: exact.min.y, t: tVal };
    }
  };

  measure('statis', true, null);

  const joints = Object.entries(asset.joints || {});
  if (checkJoints) {
    for (const [jName, j] of joints) {
      const orig = j.value;
      const mid = (j.min + j.max) / 2;
      for (const [label, val] of [['min', j.min], ['tengah', mid], ['maks', j.max]]) {
        try {
          asset.set(jName, val);
          measure(`joint ${jName}@${label}`, false, null);
        } catch (err) {
          issues.push(`joint ${jName}@${label}: ${err.message}`);
        }
      }
      asset.set(jName, orig);
    }
  }

  if (typeof asset.demo === 'function') {
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      try {
        asset.demo(t);
        measure(`demo t=${t}`, true, t);
      } catch (err) {
        issues.push(`demo t=${t}: ${err.message}`);
      }
    }
    asset.demo(0);
  }

  return { issues, worst, jointCount: joints.length };
}

function checkSockets(asset) {
  const issues = [];
  const names = Object.keys(asset.sockets || {});
  const v = new THREE.Vector3();
  asset.root.updateMatrixWorld(true);
  for (const s of names) {
    const obj = asset.sockets[s];
    if (!obj || typeof obj.getWorldPosition !== 'function') {
      issues.push(`socket ${s}: bukan Object3D`);
      continue;
    }
    obj.getWorldPosition(v);
    if (!Number.isFinite(v.x) || !Number.isFinite(v.y) || !Number.isFinite(v.z)) {
      issues.push(`socket ${s}: posisi NaN`);
    }
  }
  return { count: names.length, issues };
}

function extractSubParts(root) {
  root.updateMatrixWorld(true);
  const parts = [];
  const tv = new THREE.Vector3();
  const size = new THREE.Vector3();
  root.traverse((o) => {
    if (!o.isMesh || !o.visible || !o.geometry) return;
    if (o.name?.startsWith('penanda:')) return;
    const pos = o.geometry.attributes.position;
    if (!pos) return;
    const idx = o.geometry.index;
    const mps = o.userData?.mergedParts;
    if (mps?.length) {
      for (const mp of mps) {
        const box = new THREE.Box3();
        for (let t = mp.startFace; t < mp.endFace; t++) {
          for (let k = 0; k < 3; k++) {
            const vi = idx ? idx.getX(t * 3 + k) : t * 3 + k;
            tv.fromBufferAttribute(pos, vi).applyMatrix4(o.matrixWorld);
            box.expandByPoint(tv);
          }
        }
        if (box.isEmpty()) continue;
        box.getSize(size);
        parts.push({ name: mp.name, box, vol: size.x * size.y * size.z, mesh: o, mp });
      }
    } else {
      const box = new THREE.Box3().setFromObject(o, true);
      if (box.isEmpty()) return;
      box.getSize(size);
      parts.push({ name: o.name || '(tanpa nama)', box, vol: size.x * size.y * size.z, mesh: o, mp: null });
    }
  });
  return parts;
}

function boxGap3D(a, b) {
  const dx = Math.max(0, a.min.x - b.max.x, b.min.x - a.max.x);
  const dy = Math.max(0, a.min.y - b.max.y, b.min.y - a.max.y);
  const dz = Math.max(0, a.min.z - b.max.z, b.min.z - a.max.z);
  return Math.hypot(dx, dy, dz);
}

function boxOverlapMinAxis(a, b) {
  const ox = Math.min(a.max.x, b.max.x) - Math.max(a.min.x, b.min.x);
  const oy = Math.min(a.max.y, b.max.y) - Math.max(a.min.y, b.min.y);
  const oz = Math.min(a.max.z, b.max.z) - Math.max(a.min.z, b.min.z);
  return Math.min(ox, oy, oz);
}

function runGeometrySensors(root) {
  const parts = extractSubParts(root);
  const floating = [];
  const overlaps = [];
  const buried = [];
  const invertedLofts = [];

  const SKIP_FLOAT = /water|sea|bed|sky|cargo|grain|dust|beam|cone|effect|shadow|ground|lane|mark|stripe|buoy|line|rope|cable|chain|anchor|hook|grab|spreader|beacon|lamp|light|pallet/i;
  const IS_WHEEL = /^(front|rear|left|right|drive|steer|bogie|trailer)?wheel(s)?$|^tyre|^tire/i;
  const NOT_WHEEL = /hub|rim|bolt|cap|axle|lug|steering|wheelhouse|fender|arch|well|chock|stop|guard|bogie/i;
  const WHEEL_FORBID = /mudflap|counterweight|cabStep|ladder|fuelTank|hydraulicTank/i;
  const IS_TANK = /fuelTank|hydraulicTank/i;
  const IS_STEP = /cabStep|stepRail|ladder/i;
  const IS_AC = /acUnit/i;
  const IS_BEACON = /beacon/i;
  const IS_GLASS = /glass/i;
  const IS_GRAB = /grabRail|handrail/i;
  const IS_EXT_DETAIL = /grabHandle|beacon|lamp|mirror|doorHandle/i;
  const IS_BIG_BODY = /engineHood|counterweight|hull|chassis|cabLowerBody/i;
  const IS_ARM_STALK = /mirrorArm|lampStalk/i;

  // 1. Sensor Anti-Melayang (per sub-bagian terpisah, celah > 4 cm ke semua bagian lain)
  //    + Sensor Ujung Lengan/Tiang (harus menempel struktur padat non-kaca <= 1 cm)
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i];
    if (SKIP_FLOAT.test(p.name) || p.vol < 1e-5) continue;
    let minG = Infinity;
    let minSolidG = Infinity;
    const checkArm = IS_ARM_STALK.test(p.name);
    for (let j = 0; j < parts.length; j++) {
      if (i === j) continue;
      const q = parts[j];
      const g = boxGap3D(p.box, q.box);
      if (g < minG) minG = g;
      if (checkArm && q.name !== p.name && !IS_GLASS.test(q.name) && !/mirror$|lampHousing|headLamp/i.test(q.name) && g < minSolidG) {
        minSolidG = g;
      }
      if (!checkArm && minG <= 0.04) break;
    }
    if (minG > 0.04 && Number.isFinite(minG)) {
      floating.push(`${p.name} (celah ${(minG * 100).toFixed(1)} cm)`);
    } else if (checkArm && minSolidG > 0.01 && Number.isFinite(minSolidG)) {
      floating.push(`${p.name} kurang menempel penopang padat (celah ${(minSolidG * 100).toFixed(1)} cm)`);
    }
  }

  // Helper presisi: cek apakah titik p benar-benar di dalam geometri segitiga part B (ray parity +X/+Y/+Z)
  const ray = new THREE.Raycaster();
  const triA = new THREE.Vector3(), triB = new THREE.Vector3(), triC = new THREE.Vector3();
  const rayHit = new THREE.Vector3();
  const rayDirs = [new THREE.Vector3(0, 1, 0), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, 1)];
  const isPointInsidePart = (pt, part) => {
    const o = part.mesh;
    const pos = o.geometry.attributes.position;
    const idx = o.geometry.index;
    const f0 = part.mp ? part.mp.startFace : 0;
    const f1 = part.mp ? part.mp.endFace : (idx ? idx.count / 3 : pos.count / 3);
    let insideVotes = 0;
    for (const dir of rayDirs) {
      ray.set(pt, dir);
      let hits = 0;
      for (let t = f0; t < f1; t++) {
        const i0 = idx ? idx.getX(t * 3) : t * 3;
        const i1 = idx ? idx.getX(t * 3 + 1) : t * 3 + 1;
        const i2 = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;
        triA.fromBufferAttribute(pos, i0).applyMatrix4(o.matrixWorld);
        triB.fromBufferAttribute(pos, i1).applyMatrix4(o.matrixWorld);
        triC.fromBufferAttribute(pos, i2).applyMatrix4(o.matrixWorld);
        if (ray.ray.intersectTriangle(triA, triB, triC, false, rayHit)) hits++;
      }
      if (hits % 2 === 1) insideVotes++;
    }
    return insideVotes >= 2;
  };
  const anyVertexInsidePart = (srcPart, dstPart) => {
    const o = srcPart.mesh;
    const pos = o.geometry.attributes.position;
    const idx = o.geometry.index;
    const f0 = srcPart.mp ? srcPart.mp.startFace : 0;
    const f1 = srcPart.mp ? srcPart.mp.endFace : (idx ? idx.count / 3 : pos.count / 3);
    const step = Math.max(1, Math.floor((f1 - f0) / 40));
    const v = new THREE.Vector3();
    for (let t = f0; t < f1; t += step) {
      const vi = idx ? idx.getX(t * 3) : t * 3;
      v.fromBufferAttribute(pos, vi).applyMatrix4(o.matrixWorld);
      if (dstPart.box.containsPoint(v) && isPointInsidePart(v, dstPart)) return true;
    }
    return false;
  };

  // 2. Sensor Tabrakan Zona Terlarang & 3. Sensor Detail Tenggelam (verifikasi titik-dalam-mesh agar 0 false positive lengkung!)
  const seenOv = new Set();
  const detailCtr = new THREE.Vector3();
  for (let i = 0; i < parts.length; i++) {
    const A = parts[i];
    for (let j = i + 1; j < parts.length; j++) {
      const B = parts[j];
      const ov = boxOverlapMinAxis(A.box, B.box);
      if (ov <= 0.008) continue;

      const pairMatch = (r1, r2) => (r1.test(A.name) && r2.test(B.name)) || (r1.test(B.name) && r2.test(A.name));
      const wheelHit =
        ((IS_WHEEL.test(A.name) && !NOT_WHEEL.test(A.name) && WHEEL_FORBID.test(B.name)) ||
         (IS_WHEEL.test(B.name) && !NOT_WHEEL.test(B.name) && WHEEL_FORBID.test(A.name))) && ov > 0.015;
      const tankStepHit = pairMatch(IS_TANK, IS_STEP) && ov > 0.01;
      const acBeaconHit = pairMatch(IS_AC, IS_BEACON) && ov > 0.008;
      const glassGrabHit = pairMatch(IS_GLASS, IS_GRAB) && ov > 0.008;

      if (wheelHit || tankStepHit || acBeaconHit || glassGrabHit) {
        // Pada wheelHit (mis. counterweight melengkung / wheel well), konfirmasi benar-benar ada vertex menembus mesh!
        if (wheelHit && !anyVertexInsidePart(A, B) && !anyVertexInsidePart(B, A)) continue;
        const key = [A.name, B.name].sort().join('↔');
        if (!seenOv.has(key)) {
          seenOv.add(key);
          overlaps.push(`${key} (tembus ${(ov * 100).toFixed(1)} cm)`);
        }
      }
    }

    // Detail luar tenggelam: pusat detail benar-benar berada DI DALAM geometri aktual bodi induk (bukan sekadar AABB!)
    if (IS_EXT_DETAIL.test(A.name)) {
      A.box.getCenter(detailCtr);
      for (const B of parts) {
        if (A === B || !IS_BIG_BODY.test(B.name) || B.vol < A.vol * 8) continue;
        if (!B.box.containsPoint(detailCtr)) continue;
        if (isPointInsidePart(detailCtr, B)) {
          buried.push(`${A.name} tenggelam di dalam ${B.name}`);
          break;
        }
      }
    }
  }

  // 4. Sensor Outward Winding pada loft tertutup (R-MESH-02)
  root.traverse((o) => {
    if (!o.isMesh || !o.userData?.isClosedLoft || !o.geometry) return;
    const pos = o.geometry.attributes.position;
    const idx = o.geometry.index;
    const nTris = idx ? idx.count / 3 : pos.count / 3;
    const v0 = new THREE.Vector3(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), cr = new THREE.Vector3();
    let vol = 0;
    for (let t = 0; t < nTris; t++) {
      const i0 = idx ? idx.getX(t * 3) : t * 3;
      const i1 = idx ? idx.getX(t * 3 + 1) : t * 3 + 1;
      const i2 = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;
      v0.fromBufferAttribute(pos, i0); v1.fromBufferAttribute(pos, i1); v2.fromBufferAttribute(pos, i2);
      vol += v0.dot(cr.crossVectors(v1, v2)) / 6;
    }
    if (vol < 0) invertedLofts.push(`${o.name || '(loft)'} (vol=${vol.toFixed(4)})`);
  });

  return {
    floating: [...new Set(floating)].slice(0, 6),
    overlaps: overlaps.slice(0, 6),
    buried: [...new Set(buried)].slice(0, 6),
    invertedLofts,
  };
}

export async function auditAssetsInBrowser(modulePaths, { onlyCodes = [], mode = 'all' } = {}) {
  const only = onlyCodes.map((s) => s.toUpperCase());
  const doRoutine = mode === 'all';
  const doBox3 = mode === 'all' || mode === 'box3';
  const doFaceting = mode === 'all' || mode === 'faceting';

  const results = [];
  for (const rel of modulePaths) {
    const def = (await import(`/src/${rel}`)).default;
    const code = String(def.code || '').toUpperCase();
    if (only.length && !only.includes(code)) continue;

    const defaults = Object.fromEntries(Object.entries(def.params || {}).map(([k, v]) => [k, v.value]));
    const presets = Object.entries(def.presets || { Bawaan: {} });

    const errors = [];
    const notes = [];
    const sensorWarnings = [];
    const boxRows = [];
    const perConfig = [];
    const seenGeo = new Set();
    const partStats = new Map();
    let maxTris = 0;
    let maxMeshes = 0;
    let worstGap = 0;
    let jointCount = 0;
    let socketCount = 0;

    for (let idx = 0; idx < presets.length; idx++) {
      const [label, p] = presets[idx];
      const params = { ...defaults, ...p };
      const a = def.create(params);
      const m = inspectMeshes(a.root);
      maxTris = Math.max(maxTris, m.tris);
      maxMeshes = Math.max(maxMeshes, m.meshes);
      perConfig.push({ preset: label, tris: m.tris });

      if (doRoutine) {
        if (!m.finiteBox) errors.push(`[${label}] Box3 tidak finite`);
        if (m.nanPos) errors.push(`[${label}] ${m.nanPos} mesh ber-vertex NaN`);
        if (m.nanNorm) errors.push(`[${label}] ${m.nanNorm} mesh ber-normal NaN`);
        if (m.negScale) notes.push(`[${label}] ${m.negScale} mesh skala negatif (cek R-MESH-02)`);

        if (idx === 0) {
          const a2 = def.create(params);
          const m2 = inspectMeshes(a2.root);
          if (m.tris !== m2.tris || m.meshes !== m2.meshes || Math.abs(m.minY - m2.minY) > 1e-6) {
            errors.push(`[${label}] tidak deterministik (R-DET-01)`);
          }
          const sens = runGeometrySensors(a.root);
          for (const f of sens.invertedLofts) errors.push(`[${label}] normal loft terbalik: ${f}`);
          for (const f of sens.overlaps) sensorWarnings.push(`[${label}] tabrakan zona terlarang: ${f}`);
          for (const f of sens.buried) sensorWarnings.push(`[${label}] detail tenggelam: ${f}`);
          for (const f of sens.floating) sensorWarnings.push(`[${label}] bagian melayang: ${f}`);
        }
      }

      if (doFaceting) collectFaceting(a.root, seenGeo, partStats);

      if (doBox3) {
        const jd = checkJointsAndDemo(a, { checkJoints: doRoutine });
        jointCount = Math.max(jointCount, jd.jointCount);
        worstGap = Math.max(worstGap, jd.worst.gap);
        for (const e of jd.issues) errors.push(`[${label}] ${e}`);
        boxRows.push({
          code,
          label,
          gap: jd.worst.gap,
          fast: jd.worst.fast,
          exact: jd.worst.exact,
          t: jd.worst.t,
          ok: jd.worst.gap <= TOL_BOX3,
        });
      }

      if (doRoutine) {
        const sk = checkSockets(a);
        socketCount = Math.max(socketCount, sk.count);
        for (const e of sk.issues) errors.push(`[${label}] ${e}`);
      }
    }

    if (doBox3 && worstGap > TOL_BOX3) {
      errors.push(`Box3 selisih minY ${worstGap.toFixed(3)} m > ${TOL_BOX3} m`);
    }

    const findings = doFaceting
      ? [...partStats.entries()]
          .map(([name, s]) => {
            const sev = (s.maxDeg >= 25 && s.maxW >= 0.1) || s.pita >= 200 ? 'Major' : s.kasar || s.pita >= 20 ? 'Minor' : 'Note';
            return { name, sev, ...s, maxDeg: +s.maxDeg.toFixed(1), maxW: +s.maxW.toFixed(3) };
          })
          .sort((x, y) =>
            x.sev === y.sev
              ? y.maxDeg - x.maxDeg || y.pita - x.pita
              : x.sev === 'Major' ? -1 : y.sev === 'Major' ? 1 : x.sev === 'Minor' ? -1 : 1,
          )
      : [];

    const majorFacet = findings.filter((f) => f.sev === 'Major').length;
    const minorFacet = findings.filter((f) => f.sev === 'Minor').length;
    if (doFaceting && majorFacet > 0) {
      errors.push(`Faceting R-SMOOTH-01: ${majorFacet} bagian Major`);
    }

    results.push({
      code,
      id: def.id,
      rel,
      presetCount: presets.length,
      maxTris,
      maxMeshes,
      jointCount,
      socketCount,
      worstGap,
      majorFacet,
      minorFacet,
      findings,
      perConfig,
      boxRows,
      errors,
      notes,
      sensorWarnings,
    });
  }

  return results;
}
