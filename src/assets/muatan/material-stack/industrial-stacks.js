// Submodul tumpukan material baja industri berat skala 1:1 m (adaptasi Portacaba site.js & gc-vehicles.js).
// Varian: rebar (besi beton ulir), pipes (pipa baja berongga), steelCoils (gulungan pelat baja).
import * as THREE from 'three';
import { M } from '../../../core/materials.js';
import {
  rbox, cyl, arcSeg, smoothCreased, BEVEL_PRESET, at, nm, mergeStaticByMaterial,
} from '../../../core/helpers.js';

// Silinder berongga (pipa baja / gulungan baja) via LatheGeometry ber-chamfer + normal halus (R-MESH-02, R-SMOOTH-01).
// Sumbu silinder awalnya di Y ([-len/2, +len/2]); pemanggil merotasi lalu merge agar Box3 tegak akurat.
function hollowCylinder(rOut, rIn, len, mat, seg) {
  const s = arcSeg(rOut, seg);
  const h = len * 0.5;
  const b = Math.min(0.012, (rOut - rIn) * 0.25, len * 0.05);
  const pts = [
    new THREE.Vector2(rIn + b, -h),
    new THREE.Vector2(rOut - b, -h),
    new THREE.Vector2(rOut, -h + b),
    new THREE.Vector2(rOut, h - b),
    new THREE.Vector2(rOut - b, h),
    new THREE.Vector2(rIn + b, h),
    new THREE.Vector2(rIn, h - b),
    new THREE.Vector2(rIn, -h + b),
    new THREE.Vector2(rIn + b, -h),
  ];
  const g = smoothCreased(new THREE.LatheGeometry(pts, s), 35);
  g.userData.arc = { r: rOut, seg: s };
  const m = new THREE.Mesh(g, mat);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

// Balok kayu pengganjal segitiga (timber chock) untuk mencegah pipa/gulungan menggelinding.
function addTimberChock(parent, mat, x, baseY, z, lenX, wZ, hY) {
  parent.add(at(nm('timberChock', rbox(lenX, hY, wZ, mat, { bevel: 0.008, seg: 1 })),
    x, baseY + hY * 0.5, z));
}

// 1. Tumpukan Besi Beton Ulir (Rebar Bundles, 📐 panjang 6,0 m standar potong / pengiriman pelabuhan).
export function buildRebarStack(parent, mats) {
  const staticG = new THREE.Group();
  staticG.name = 'rebarStackStatic';
  const len = 6.0; // 📐 6 m besi beton siap muat truk/kapal
  const dunnageH = 0.12;
  const dunnageW = 0.15;
  const dunnageD = 1.65;

  // 3 balok kayu dunnage dasar duduk di y = 0
  for (const dx of [-2.2, 0, 2.2]) {
    staticG.add(at(nm('dunnageTimber', rbox(dunnageW, dunnageH, dunnageD, mats.dunnageWood, BEVEL_PRESET.concrete)),
      dx, dunnageH * 0.5, 0));
  }

  // Helper 1 ikat/bundel besi beton (7 batang baja + 3 cincin pengikat baja)
  const barR = 0.026; // ❓ representasi bundel batang ulir (agar terbaca jelas di jarak sedang)
  const ringR = 0.056;
  const bundleR = ringR + barR; // 0,082 m radius bundel
  const addBundle = (cy, cz) => {
    for (let k = 0; k < 7; k++) {
      const a = (k / 6) * Math.PI * 2;
      const rr = k === 6 ? 0 : ringR;
      const rod = nm('rebarRod', cyl(barR, barR, len, mats.rebarSteel, 12));
      rod.rotation.z = Math.PI / 2;
      rod.position.set(0, cy + rr * Math.sin(a), cz + rr * Math.cos(a));
      staticG.add(rod);
    }
    // 3 cincin strap baja pengikat bundel
    for (const sx of [-2.1, 0, 2.1]) {
      const strap = nm('bundleStrap', hollowCylinder(bundleR + 0.012, bundleR - 0.002, 0.055, mats.strap, 20));
      strap.rotation.z = Math.PI / 2;
      strap.position.set(sx, cy, cz);
      staticG.add(strap);
    }
  };

  // Lapis 1: 4 bundel sejajar di atas dunnage dasar
  const y1 = dunnageH + bundleR;
  for (const bz of [-0.54, -0.18, 0.18, 0.54]) {
    addBundle(y1, bz);
  }
  // Pasak pengganjal samping di ujung dunnage agar bundel tidak bergeser
  for (const dx of [-2.2, 2.2]) {
    for (const sz of [-1, 1]) {
      addTimberChock(staticG, mats.dunnageWood, dx, dunnageH, sz * 0.72, 0.12, 0.10, 0.09);
    }
  }

  // Balok kayu pemisah antar-lapis (spacer)
  const spacerY = dunnageH + bundleR * 2;
  const spacerH = 0.09;
  for (const dx of [-1.8, 1.8]) {
    staticG.add(at(nm('spacerTimber', rbox(0.12, spacerH, 1.32, mats.dunnageWood, { bevel: 0.008, seg: 1 })),
      dx, spacerY + spacerH * 0.5, 0));
  }

  // Lapis 2: 3 bundel di atas spacer
  const y2 = spacerY + spacerH + bundleR;
  for (const bz of [-0.36, 0, 0.36]) {
    addBundle(y2, bz);
  }

  // Label tag identitas proyek (kuning keselamatan) menempel di strap depan
  staticG.add(at(nm('bundleTag', rbox(0.08, 0.05, 0.008, M.safetyYel, { bevel: 0.002, seg: 1 })),
    2.1, y2, 0.36 + bundleR + 0.014));

  mergeStaticByMaterial(staticG, 'rebarStack', { recursive: true });
  parent.add(staticG);
  return { totalH: y2 + bundleR + 0.02, widthX: len, depthZ: dunnageD };
}

// 2. Tumpukan Pipa Baja Industri Berongga 3-2-1 (📐 Ø 42 cm × 6 m, adaptasi Portacaba pipes).
export function buildPipesStack(parent, mats) {
  const staticG = new THREE.Group();
  staticG.name = 'pipesStackStatic';
  const len = 6.0;
  const rOut = 0.21; // 📐 pipa baja industri Ø 420 mm (16 inci)
  const rIn = 0.18;  // tebal dinding pipa 30 mm (tampak jelas berongga)
  const dunnageH = 0.14;
  const dunnageD = 1.66;

  // 2 balok kayu dunnage dasar duduk di y = 0
  for (const dx of [-2.0, 2.0]) {
    staticG.add(at(nm('dunnageTimber', rbox(0.18, dunnageH, dunnageD, mats.dunnageWood, BEVEL_PRESET.concrete)),
      dx, dunnageH * 0.5, 0));
    // Ganjal penahan kiri-kanan di atas dunnage menempel pipa terluar
    for (const sz of [-1, 1]) {
      addTimberChock(staticG, mats.dunnageWood, dx, dunnageH, sz * 0.69, 0.16, 0.14, 0.12);
    }
  }

  // Susunan piramida 3 - 2 - 1 pipa baja berongga
  const rows = [3, 2, 1];
  const pitchZ = rOut * 2 + 0.012;
  const stepY = Math.sqrt(Math.max(0.01, (2 * rOut) ** 2 - (pitchZ * 0.5) ** 2));
  let maxTopY = 0;

  rows.forEach((cnt, row) => {
    const cy = dunnageH + rOut + row * stepY;
    maxTopY = Math.max(maxTopY, cy + rOut);
    for (let i = 0; i < cnt; i++) {
      const cz = (i - (cnt - 1) * 0.5) * pitchZ;
      const pipeMat = row === 1 ? mats.pipeCoatAlt : mats.pipeCoat;
      const pipe = nm('steelPipe', hollowCylinder(rOut, rIn, len, pipeMat));
      pipe.rotation.z = Math.PI / 2;
      pipe.position.set(0, cy, cz);
      staticG.add(pipe);

      // Cincin ujung pipa baja telanjang (bevel weld end) di kedua ujung ±X
      for (const sx of [-1, 1]) {
        const endRing = nm('pipeWeldBevel', hollowCylinder(rOut + 0.002, rIn - 0.001, 0.032, M.steel));
        endRing.rotation.z = Math.PI / 2;
        endRing.position.set(sx * (len * 0.5 - 0.016), cy, cz);
        staticG.add(endRing);
      }
    }
  });

  // 2 sabuk pengikat baja (lashing bands) membungkus piramida pipa di x = ±1.6 m
  for (const lx of [-1.6, 1.6]) {
    const botY = dunnageH + rOut;
    const topY = dunnageH + rOut + 2 * stepY + rOut;
    // Sabuk sisi miring kiri & kanan menempel pinggang piramida
    for (const sz of [-1, 1]) {
      const pBot = new THREE.Vector3(lx, botY, sz * (pitchZ + rOut + 0.008));
      const pTop = new THREE.Vector3(lx, topY + 0.006, sz * (rOut * 0.45));
      const dir = new THREE.Vector3().subVectors(pTop, pBot);
      const slen = dir.length();
      const mid = new THREE.Vector3().addVectors(pBot, pTop).multiplyScalar(0.5);
      const band = nm('pipeLashingStrap', rbox(0.035, slen, 0.012, mats.strap, { bevel: 0.002, seg: 1 }));
      band.position.copy(mid);
      band.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
      staticG.add(band);
    }
    // Jembatan sabuk atas di puncak pipa teratas
    staticG.add(at(nm('pipeLashingStrap', rbox(0.035, 0.012, rOut * 0.94, mats.strap, { bevel: 0.002, seg: 1 })),
      lx, topY + 0.008, 0));
  }

  mergeStaticByMaterial(staticG, 'pipesStack', { recursive: true });
  parent.add(staticG);
  return { totalH: maxTopY + 0.02, widthX: len, depthZ: dunnageD };
}

// 3. Gulungan Pelat Baja (3× Steel Coils di atas cradle kayu, 📐 adaptasi Portacaba Mafi coils).
export function buildSteelCoilsStack(parent, mats) {
  const staticG = new THREE.Group();
  staticG.name = 'steelCoilsStatic';
  const rOut = 0.68; // 📐 Ø 1,36 m gulungan baja canai dingin/panas (~12–15 ton/coil)
  const rIn = 0.28;  // lubang inti Ø 560 mm
  const coilW = 1.15; // lebar gulungan sepanjang Z
  const cradleBaseH = 0.14;
  const spacingX = 1.62;

  for (let i = -1; i <= 1; i++) {
    const cx = i * spacingX;
    // Dudukan kayu (coil cradle): alas papan + 2 balok penyangga miring membentuk V
    staticG.add(at(nm('coilCradleBase', rbox(1.24, cradleBaseH, coilW + 0.14, mats.dunnageWood, BEVEL_PRESET.concrete)),
      cx, cradleBaseH * 0.5, 0));
    for (const sx of [-1, 1]) {
      staticG.add(at(nm('coilCradleChock', rbox(0.24, 0.20, coilW + 0.06, mats.dunnageWood, { bevel: 0.01, seg: 1 })),
        cx + sx * 0.44, cradleBaseH + 0.10, 0));
    }

    // Gulungan baja berongga (sumbu lubang sejajar Z) duduk pas di atas cradle
    const cy = cradleBaseH + rOut - 0.01;
    const coilMat = i === 0 ? mats.coilSteelBright : mats.coilSteel;
    const coil = nm('steelCoilBody', hollowCylinder(rOut, rIn, coilW, coilMat));
    coil.rotation.x = Math.PI / 2;
    coil.position.set(cx, cy, 0);
    staticG.add(coil);

    // 3 pita pengikat baja keliling (circumferential steel straps)
    for (const sz of [-coilW * 0.36, 0, coilW * 0.36]) {
      const strap = nm('coilStrap', hollowCylinder(rOut + 0.008, rOut - 0.002, 0.032, M.darkSteel));
      strap.rotation.x = Math.PI / 2;
      strap.position.set(cx, cy, sz);
      staticG.add(strap);
    }

    // Cincin pelindung tepi dalam (inner core guard ring) di kedua sisi lubang
    for (const sz of [-1, 1]) {
      const guard = nm('coilEdgeGuard', hollowCylinder(rIn + 0.035, rIn - 0.004, 0.025, M.safetyYel));
      guard.rotation.x = Math.PI / 2;
      guard.position.set(cx, cy, sz * (coilW * 0.5 + 0.004));
      staticG.add(guard);
    }
  }

  mergeStaticByMaterial(staticG, 'steelCoilsStack', { recursive: true });
  parent.add(staticG);
  return { totalH: cradleBaseH + rOut * 2, widthX: spacingX * 2 + rOut * 2, depthZ: coilW + 0.14 };
}
