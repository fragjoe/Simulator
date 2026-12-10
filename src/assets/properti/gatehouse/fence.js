// Modul pagar perimeter modular ISPS: tanggul beton 0,25 m + kisi BRC 2,40 m + lengan Y kawat duri 2,90 m (GH).
import * as THREE from 'three';
import {
  BEVEL_PRESET, rbox, cyl, pipeBetween,
  at, nm, mergeStaticByMaterial,
} from '../../../core/helpers.js';

export const FENCE_MODULE_LEN = 3.0; // 📐 panjang 1 segmen pagar modular

// Bangun satu bentang pagar perimeter lurus dari zMin ke zMax (kelipatan 3,0 m), menapak tepat di y = 0.
export function buildPerimeterFence(mats, { zMin, zMax, name = 'perimeterFence' }) {
  const grp = new THREE.Group();
  grp.name = name;

  const totalLen = Math.max(FENCE_MODULE_LEN, zMax - zMin);
  const segCount = Math.max(1, Math.round(totalLen / FENCE_MODULE_LEN));
  const actualLen = segCount * FENCE_MODULE_LEN;
  const zCenter = (zMin + zMax) / 2;
  const z0 = zCenter - actualLen / 2;
  const z1 = zCenter + actualLen / 2;

  const plinthH = 0.25; // 📐 tanggul beton bawah
  const postTopY = 2.40; // 📐 tinggi pagar ISPS ≥ 2,4 m
  const postW = 0.09;
  const halfPost = postW / 2;
  const barbTopY = 2.90; // 📐 +0,50 m lengan Y kawat duri

  const staticGrp = new THREE.Group();
  staticGrp.name = `${name}Structure`;

  // 1. Tanggul beton bawah menapak tepat di y = 0 (z ∈ [z0, z1])
  staticGrp.add(nm('fencePlinth', at(
    rbox(0.24, plinthH, actualLen, mats.concrete, BEVEL_PRESET.concrete),
    0, plinthH / 2, zCenter
  )));

  // 2. Tiang baja galvanis tiap 3,00 m (tiang ujung sedikit masuk 4,5 cm agar bentang pas [z0, z1] tanpa tumpang tindih)
  const postZs = [];
  for (let i = 0; i <= segCount; i++) {
    let pz = z0 + i * FENCE_MODULE_LEN;
    if (i === 0) pz += halfPost;
    else if (i === segCount) pz -= halfPost;
    postZs.push(pz);
  }

  const postH = postTopY - plinthH;
  for (const pz of postZs) {
    // Pelat kaki tiang di atas tanggul (pas dalam batas z0..z1 agar sambungan modular mulus)
    staticGrp.add(nm('fencePostBase', at(
      rbox(0.18, 0.025, 0.09, mats.darkSteel, BEVEL_PRESET.plate),
      0, plinthH + 0.0125, pz
    )));
    // Batang tiang tegak (y = 0,25..2,40 m)
    staticGrp.add(nm('fencePost', at(
      rbox(postW, postH, postW, mats.galvSteel, BEVEL_PRESET.steel),
      0, plinthH + postH / 2, pz
    )));
    // Lengan Y miring ±45° di puncak tiang (y = 2,40 → 2,90 m, lebar ±0,48 m di sumbu X)
    for (const sx of [-1, 1]) {
      staticGrp.add(pipeBetween(
        new THREE.Vector3(0, postTopY - 0.02, pz),
        new THREE.Vector3(sx * 0.48, barbTopY, pz),
        0.020, mats.galvSteel, 'barbWireY'
      ));
    }
  }

  // 3. Rel horizontal atas, tengah, bawah sepanjang bentang pagar
  const railSpan = actualLen - postW;
  for (const ry of [0.38, 1.34, 2.30]) {
    staticGrp.add(nm('fenceRail', at(
      rbox(0.045, 0.045, railSpan, mats.galvSteel, BEVEL_PRESET.plate),
      0, ry, zCenter
    )));
  }

  // 4. 3 Baris kawat duri di kedua sisi lengan Y (total 6 jalur kawat sejajar Z)
  for (const sx of [-1, 1]) {
    for (let k = 1; k <= 3; k++) {
      const f = k / 3;
      const wx = sx * (0.48 * f);
      const wy = postTopY + (barbTopY - postTopY) * f;
      const wire = cyl(0.006, 0.006, actualLen, mats.darkSteel, 8);
      wire.rotation.x = Math.PI / 2;
      staticGrp.add(nm('barbWireStrand', at(wire, wx, wy, zCenter)));
    }
  }

  mergeStaticByMaterial(staticGrp, `${name}Structure`, { recursive: true });
  grp.add(staticGrp);

  // 5. Panel kisi batang vertikal (InstancedMesh agar hemat draw call & segitiga)
  const barZs = [];
  for (let i = 0; i < segCount; i++) {
    const bayStart = z0 + i * FENCE_MODULE_LEN + 0.14;
    const bayEnd = z0 + (i + 1) * FENCE_MODULE_LEN - 0.14;
    const nBars = 18;
    for (let b = 0; b < nBars; b++) {
      const t = nBars > 1 ? b / (nBars - 1) : 0.5;
      barZs.push(bayStart + (bayEnd - bayStart) * t);
    }
  }

  const barH = 1.92; // y = 0,38..2,30 m
  const barGeo = new THREE.CylinderGeometry(0.011, 0.011, barH, 8);
  const bars = new THREE.InstancedMesh(barGeo, mats.galvSteel, barZs.length);
  bars.name = 'fencePanel';
  bars.castShadow = true;
  bars.receiveShadow = true;
  const dummy = new THREE.Object3D();
  for (let i = 0; i < barZs.length; i++) {
    dummy.position.set(0, 1.34, barZs[i]);
    dummy.updateMatrix();
    bars.setMatrixAt(i, dummy.matrix);
  }
  bars.instanceMatrix.needsUpdate = true;
  grp.add(bars);

  return grp;
}
