// Submodul bersama untuk T Truk Curah Biji-Bijian (REF-014 📐/👤):
// - Kabin cab-over realistis (versi Tipper standar & versi Traktor atap tinggi ber-deflector)
// - Komponen InstancedMesh roda ban profil lathe (ban tunggal depan belok + ban ganda tandem belakang)
// - Komponen terpal gulung anti-hujan (roll-over tarpaulin) pakai ulang untuk kedua varian
import * as THREE from 'three';
import { M } from '../../../core/materials.js';
import {
  rbox,
  cyl,
  lathe,
  extrude,
  ibeam,
  tube,
  pipeBetween,
  BEVEL_PRESET,
  at,
  nm,
  pivot,
  decal,
  canvasTexture,
  mergeStaticByMaterial,
} from '../../../core/helpers.js';

const PI = Math.PI;

export const WHEEL_R = 0.54;    // 📐 ban truk jalan raya 11.00R20 (diameter 1,08 m)
export const TIRE_W = 0.28;     // 📐 lebar 1 ban
export const DUAL_GAP = 0.07;   // 📐 celah antar-ban ganda

// Buat geometri 1 ban tunggal atau 1 pasang ban ganda (lathe ber-alur + velg cekung + hub baut).
function buildWheelGeometries({ dual = false } = {}) {
  const r = WHEEL_R;
  const hw = TIRE_W * 0.5;
  const rimR = r * 0.54;
  const offsets = dual ? [-(TIRE_W + DUAL_GAP) * 0.5, +(TIRE_W + DUAL_GAP) * 0.5] : [0];

  const tyreProf = [
    [rimR - 0.008, -hw * 0.78],
    [rimR + (r - rimR) * 0.36, -hw * 0.96],
    [r - 0.045, -hw * 0.98],
    [r - 0.014, -hw * 0.84],
    [r, -hw * 0.62],
    [r, -hw * 0.14],
    [r - 0.012, 0.0],
    [r, +hw * 0.14],
    [r, +hw * 0.62],
    [r - 0.014, +hw * 0.84],
    [r - 0.045, +hw * 0.98],
    [rimR + (r - rimR) * 0.36, +hw * 0.96],
    [rimR - 0.008, +hw * 0.78],
  ];

  const rimProf = [
    [0.06, -hw * 0.45],
    [rimR * 0.72, -hw * 0.45],
    [rimR + 0.008, -hw * 0.80],
    [rimR * 0.94, -hw * 0.62],
    [rimR * 0.94, +hw * 0.62],
    [rimR + 0.008, +hw * 0.80],
    [rimR * 0.72, +hw * 0.45],
    [0.06, +hw * 0.45],
  ];

  const tyreG = new THREE.Group();
  const rimG = new THREE.Group();
  const hubG = new THREE.Group();

  for (const dz of offsets) {
    const t = lathe(tyreProf, M.rubber, 16);
    t.rotation.x = PI / 2;
    tyreG.add(at(t, 0, 0, dz));

    const rm = lathe(rimProf, M.steel, 12);
    rm.rotation.x = PI / 2;
    rimG.add(at(rm, 0, 0, dz));

    const hb = cyl(r * 0.22, r * 0.24, TIRE_W * 0.92, M.darkSteel, 10);
    hb.rotation.x = PI / 2;
    hubG.add(at(hb, 0, 0, dz));

    // 8 mur roda melingkar sebagai penanda putaran roda saat berjalan
    const lugR = r * 0.35;
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * PI * 2;
      const lug = cyl(0.015, 0.015, TIRE_W * 0.78, M.darkSteel, 5);
      lug.rotation.x = PI / 2;
      hubG.add(at(lug, Math.cos(a) * lugR, Math.sin(a) * lugR, dz));
    }
  }
  if (dual) {
    const spacer = cyl(0.14, 0.14, TIRE_W + DUAL_GAP + 0.08, M.darkSteel, 10);
    spacer.rotation.x = PI / 2;
    hubG.add(spacer);
  }

  mergeStaticByMaterial(tyreG, dual ? 'dualTyre' : 'singleTyre');
  mergeStaticByMaterial(rimG, dual ? 'dualRim' : 'singleRim');
  mergeStaticByMaterial(hubG, dual ? 'dualHub' : 'singleHub');

  return {
    tyreGeo: tyreG.children[0].geometry,
    rimGeo: rimG.children[0].geometry,
    hubGeo: hubG.children[0].geometry,
  };
}

// Kumpulan InstancedMesh roda untuk satu bodi (traktor atau trailer) agar hemat draw call (R-PERF-01).
export function createWheelSet(parent, wheelSpecs, namePrefix = 'truckWheel') {
  const singles = wheelSpecs.filter((w) => !w.dual);
  const duals = wheelSpecs.filter((w) => w.dual);
  const groups = [];

  const makeBundle = (list, dual, tag) => {
    if (!list.length) return null;
    const { tyreGeo, rimGeo, hubGeo } = buildWheelGeometries({ dual });
    const n = list.length;
    const tyreIM = nm(`${namePrefix}${tag}Tyre`, new THREE.InstancedMesh(tyreGeo, M.rubber, n));
    const rimIM = nm(`${namePrefix}${tag}Rim`, new THREE.InstancedMesh(rimGeo, M.steel, n));
    const hubIM = nm(`${namePrefix}${tag}Hub`, new THREE.InstancedMesh(hubGeo, M.darkSteel, n));
    for (const im of [tyreIM, rimIM, hubIM]) {
      im.castShadow = true;
      im.receiveShadow = true;
      im.frustumCulled = false;
      parent.add(im);
    }
    const bundle = { list, tyreIM, rimIM, hubIM };
    groups.push(bundle);
    return bundle;
  };

  const singleBundle = makeBundle(singles, false, 'Front');
  const dualBundle = makeBundle(duals, true, 'Rear');

  const _pos = new THREE.Vector3();
  const _euler = new THREE.Euler(0, 0, 0, 'YXZ');
  const _quat = new THREE.Quaternion();
  const _scale = new THREE.Vector3(1, 1, 1);
  const _mat = new THREE.Matrix4();

  const sync = (steerRad = 0, spinRad = 0) => {
    for (const b of groups) {
      for (let i = 0; i < b.list.length; i++) {
        const w = b.list[i];
        _pos.set(w.x, WHEEL_R, w.z);
        _euler.set(0, w.steerable ? steerRad : 0, spinRad, 'YXZ');
        _quat.setFromEuler(_euler);
        _mat.compose(_pos, _quat, _scale);
        b.tyreIM.setMatrixAt(i, _mat);
        b.rimIM.setMatrixAt(i, _mat);
        b.hubIM.setMatrixAt(i, _mat);
      }
      b.tyreIM.instanceMatrix.needsUpdate = true;
      b.rimIM.instanceMatrix.needsUpdate = true;
      b.hubIM.instanceMatrix.needsUpdate = true;
    }
  };

  sync(0, 0);
  return { singleBundle, dualBundle, sync };
}

// Pita reflektor keselamatan merah-putih jalan raya (deterministik).
export function createReflectorTexture() {
  const tex = canvasTexture(256, 32, (g, w, h) => {
    for (let x = 0; x < w; x += 64) {
      g.fillStyle = '#d62828';
      g.fillRect(x, 0, 32, h);
      g.fillStyle = '#f2f4f7';
      g.fillRect(x + 32, 0, 32, h);
    }
  });
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

// Bangun kabin depan cab-over realistis (R-FORM-01 & R-ART-01) + sasis depan + aksesoris samping.
export function buildCabAndChassis(parent, cfg, mats) {
  const {
    cabX0,        // dinding belakang kabin
    cabX1,        // muka depan kabin
    cabTopY,      // atap kabin (tipper ~3.05 m, tractor ~3.22 m)
    highRoof,     // true pada traktor hopper (tambah roof air deflector s.d. 3.45 m)
    bodyW,        // 2.48 m (lebar jalan raya nyata 2,50 m 📐)
    frontAxleX,
    rearAxles,    // [x1, x2]
    chassisX0,    // ujung belakang balok sasis
    chassisX1,    // ujung depan balok sasis (di belakang bumper)
    railYBot,     // 0.78 m
    railYTop,     // 1.06 m
    railZ,        // 0.44 m (bebas ban depan belok ±35°!)
    isTractor,    // true untuk Varian 2 (tambah fifth wheel di atas tandem)
    fifthX,
    fifthY,
  } = cfg;

  const staticG = new THREE.Group();
  staticG.name = 'truckCabAndChassis';
  const glassG = new THREE.Group();
  glassG.name = 'cabGlazing';
  const hw = bodyW * 0.5;
  const cabBotY = 0.68;
  const archR = WHEEL_R + 0.14; // 0.68 m -> +14 cm vertikal & +16 cm horizontal saat ban belok ±35°!

  // --- 1. Profil Bodi Kabin Cab-Over Ber-Lengkung Roda (extrude, R-FORM-01) ---
  const s = new THREE.Shape();
  const ax = frontAxleX;
  const archBotX0 = ax - archR;
  const archBotX1 = ax + archR;
  const archCy = WHEEL_R;

  // Kontur samping kabin di bidang XY (searah jarum jam / CCW: dari bawah-belakang → lengkung roda → depan → atap miring → belakang)
  s.moveTo(cabX0, cabBotY);
  if (archBotX0 > cabX0 + 0.05) {
    s.lineTo(archBotX0, cabBotY);
  }
  // Lengkung rumah roda memutar dari belakang ke depan melewati atas ban
  const aStart = Math.PI - Math.asin(THREE.MathUtils.clamp((cabBotY - archCy) / archR, -0.95, 0.95));
  const aEnd = Math.asin(THREE.MathUtils.clamp((cabBotY - archCy) / archR, -0.95, 0.95));
  s.absarc(ax, archCy, archR, aStart, aEnd, true);
  if (archBotX1 < cabX1 - 0.05) {
    s.lineTo(cabX1, cabBotY);
  } else {
    s.lineTo(cabX1, cabBotY);
  }
  // Muka depan kabin tegak lalu kaca depan miring aerodinamis ke atap
  s.lineTo(cabX1, cabBotY + 1.15);
  s.lineTo(cabX1 - 0.22, cabTopY - 0.08);
  s.lineTo(cabX1 - 0.36, cabTopY);
  s.lineTo(cabX0 + 0.08, cabTopY);
  s.lineTo(cabX0, cabTopY - 0.08);
  s.closePath();

  const cabMesh = extrude(s, bodyW, mats.cab, { bevel: 0.05, curveSegments: 10, bevelSegments: 1 });
  cabMesh.geometry.translate(0, 0, -hw);
  staticG.add(nm('truckCab', cabMesh));

  // Roof air deflector khusus traktor hopper (terinspirasi RedCabTractor Portacaba)
  if (highRoof) {
    const defS = new THREE.Shape();
    defS.moveTo(cabX0 + 0.12, cabTopY - 0.02);
    defS.lineTo(cabX1 - 0.42, cabTopY - 0.02);
    defS.quadraticCurveTo(cabX0 + 0.85, cabTopY + 0.28, cabX0 + 0.12, cabTopY + 0.25);
    defS.closePath();
    const defM = extrude(defS, bodyW - 0.24, mats.cab, { bevel: 0.025, curveSegments: 8, bevelSegments: 1 });
    defM.geometry.translate(0, 0, -(bodyW - 0.24) * 0.5);
    staticG.add(nm('cabRoofDeflector', defM));
  }

  // Bumper depan baja + lampu utama + lampu sein + pelindung bawah (depan tepat di cabX1 + 0.08)
  const bumperX = cabX1 + 0.02;
  staticG.add(nm('cabBumper', at(rbox(0.24, 0.44, bodyW + 0.04, M.darkSteel, BEVEL_PRESET.steel), bumperX, 0.72, 0)));
  for (const sz of [-1, +1]) {
    const lz = sz * (hw - 0.30);
    staticG.add(nm('cabHeadlampBox', at(rbox(0.08, 0.20, 0.40, M.castIron, BEVEL_PRESET.plate), bumperX + 0.10, 0.74, lz)));
    parent.add(nm('cabHeadlamp', at(new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.14, 0.24), mats.headlamp), bumperX + 0.14, 0.74, lz - sz * 0.05)));
    parent.add(nm('cabTurnSignal', at(new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.14, 0.10), mats.amberLight), bumperX + 0.14, 0.74, lz + sz * 0.13)));
  }

  // Gril radiator depan berongga gelap + 5 bilah horizontal krom/terang (R-ART-01)
  const grilY0 = 1.05;
  const grilY1 = 1.72;
  const grilH = grilY1 - grilY0;
  const grilY = (grilY0 + grilY1) * 0.5;
  staticG.add(nm('cabGrilleRecess', at(rbox(0.08, grilH, 1.56, M.castIron, BEVEL_PRESET.plate), cabX1 - 0.01, grilY, 0)));
  for (let k = 0; k < 5; k++) {
    const sy = THREE.MathUtils.lerp(grilY0 + 0.08, grilY1 - 0.08, k / 4);
    staticG.add(nm('cabGrilleSlat', at(rbox(0.05, 0.048, 1.46, M.steel, { bevel: 0.004, seg: 1 }), cabX1 + 0.03, sy, 0)));
  }

  // Kaca depan miring berkusen berlapis + 2 wiper + sun visor + 3 lampu marker atap
  const wsY0 = 1.88;
  const wsY1 = cabTopY - 0.22;
  const wsH = wsY1 - wsY0;
  const wsMidY = (wsY0 + wsY1) * 0.5;
  const wsSlopeAng = Math.atan2(0.22, cabTopY - 0.08 - (cabBotY + 1.15)); // miring mengikuti dahi kabin!
  const wsMidX = cabX1 - (wsMidY - (cabBotY + 1.15)) * Math.tan(wsSlopeAng);
  const wsW = bodyW - 0.28;

  const wsGroup = pivot('cabWindshield', wsMidX, wsMidY, 0);
  wsGroup.rotation.z = wsSlopeAng;
  wsGroup.add(nm('cabWindshieldFrame', at(rbox(0.07, 0.065, wsW, M.darkSteel, BEVEL_PRESET.plate), 0, +wsH * 0.5, 0)));
  wsGroup.add(nm('cabWindshieldFrame', at(rbox(0.07, 0.065, wsW, M.darkSteel, BEVEL_PRESET.plate), 0, -wsH * 0.5, 0)));
  wsGroup.add(nm('cabWindshieldFrame', at(rbox(0.07, wsH, 0.065, M.darkSteel, BEVEL_PRESET.plate), 0, 0, +wsW * 0.5)));
  wsGroup.add(nm('cabWindshieldFrame', at(rbox(0.07, wsH, 0.065, M.darkSteel, BEVEL_PRESET.plate), 0, 0, -wsW * 0.5)));
  // 2 wiper kaca depan
  for (const wz of [-0.46, +0.42]) {
    wsGroup.add(
      pipeBetween(new THREE.Vector3(0.04, -wsH * 0.44, wz), new THREE.Vector3(0.04, wsH * 0.14, wz + 0.28), 0.014, M.darkSteel, 'cabWiper', 5)
    );
  }
  staticG.add(wsGroup);

  const wsGlass = nm('cabWindshieldGlass', new THREE.Mesh(new THREE.BoxGeometry(0.03, wsH - 0.06, wsW - 0.06), mats.glass));
  wsGlass.position.set(wsMidX - 0.015, wsMidY, 0);
  wsGlass.rotation.z = wsSlopeAng;
  glassG.add(wsGlass);

  // Sun visor di atas kaca depan + 3 lampu marker amber di atap
  const visor = rbox(0.28, 0.06, bodyW + 0.04, M.darkSteel, BEVEL_PRESET.plate);
  visor.position.set(cabX1 - 0.12, cabTopY - 0.10, 0);
  visor.rotation.z = -0.22;
  staticG.add(nm('cabSunVisor', visor));
  for (const mz of [-0.52, 0, +0.52]) {
    parent.add(nm('cabRoofMarker', at(new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.055, 0.12), mats.amberLight), cabX1 - 0.34, cabTopY + 0.025, mz)));
  }

  // Kaca samping, celah & gagang pintu, spion ganda bertangkai pipa, & 2 anak tangga naik pintu
  const winLen = Math.min(1.22, (cabX1 - cabX0) * 0.52);
  const winMidX = cabX1 - 0.36 - winLen * 0.5;
  for (const sz of [-1, +1]) {
    const zFace = sz * hw;
    // Kusen kaca samping + kaca masuk sedikit
    staticG.add(nm('cabSideWinFrame', at(rbox(winLen, 0.055, 0.06, M.darkSteel, BEVEL_PRESET.plate), winMidX, wsY1 - 0.04, zFace)));
    staticG.add(nm('cabSideWinFrame', at(rbox(winLen, 0.055, 0.06, M.darkSteel, BEVEL_PRESET.plate), winMidX, wsY0 + 0.04, zFace)));
    staticG.add(nm('cabSideWinFrame', at(rbox(0.055, wsH - 0.08, 0.06, M.darkSteel, BEVEL_PRESET.plate), winMidX - winLen * 0.5, wsMidY, zFace)));
    staticG.add(nm('cabSideWinFrame', at(rbox(0.055, wsH - 0.08, 0.06, M.darkSteel, BEVEL_PRESET.plate), winMidX + winLen * 0.5, wsMidY, zFace)));
    glassG.add(nm('cabSideWinGlass', at(new THREE.Mesh(new THREE.BoxGeometry(winLen - 0.06, wsH - 0.14, 0.025), mats.glass), winMidX, wsMidY, zFace - sz * 0.01)));

    // Gagang pintu & celah pintu
    staticG.add(nm('cabDoorHandle', at(rbox(0.20, 0.055, 0.055, M.darkSteel, BEVEL_PRESET.plate), winMidX - winLen * 0.32, wsY0 - 0.24, zFace + sz * 0.025)));
    staticG.add(nm('cabDoorSeam', at(rbox(0.025, cabTopY - 0.96, 0.02, M.darkSteel, { bevel: 0.003, seg: 1 }), winMidX - winLen * 0.54, (cabTopY + 0.90) * 0.5, zFace + sz * 0.005)));

    // Spion ganda bertangkai pipa C (R-FORM-01)
    const mX = cabX1 - 0.24;
    const mZ = sz * (hw + 0.26);
    staticG.add(pipeBetween(new THREE.Vector3(mX - 0.06, wsY1 - 0.10, zFace), new THREE.Vector3(mX, wsY1 - 0.10, mZ), 0.018, M.darkSteel, 'cabMirrorArm', 6));
    staticG.add(pipeBetween(new THREE.Vector3(mX - 0.06, wsY0 + 0.06, zFace), new THREE.Vector3(mX, wsY0 + 0.06, mZ), 0.018, M.darkSteel, 'cabMirrorArm', 6));
    staticG.add(pipeBetween(new THREE.Vector3(mX, wsY0 + 0.06, mZ), new THREE.Vector3(mX, wsY1 - 0.10, mZ), 0.018, M.darkSteel, 'cabMirrorArm', 6));
    staticG.add(nm('cabMirrorHousing', at(rbox(0.08, 0.44, 0.16, M.darkSteel, BEVEL_PRESET.plate), mX + 0.02, wsMidY + 0.08, mZ)));
    staticG.add(nm('cabMirrorWide', at(rbox(0.08, 0.16, 0.15, M.darkSteel, BEVEL_PRESET.plate), mX + 0.02, wsMidY - 0.24, mZ)));

    // 2 anak tangga naik pintu di bawah pintu belakang roda depan (bebas belok roda!)
    const stepX = cabX0 + 0.34;
    if (stepX < archBotX0 - 0.18) {
      for (const sy of [0.56, 0.86]) {
        staticG.add(nm('cabEntryStep', at(rbox(0.36, 0.04, 0.16, M.grating, { bevel: 0.004, seg: 1 }), stepX, sy, zFace - sz * 0.06)));
      }
    }
  }

  // Knalpot tegak + pelindung panas di belakang kabin sisi kanan (+Z, bersih di depan bak!)
  const exX = cabX0 - 0.13;
  staticG.add(nm('exhaustStack', at(cyl(0.062, 0.068, cabTopY - 0.90, M.steel, 10), exX, (cabTopY + 0.95) * 0.5, hw - 0.24)));
  staticG.add(nm('exhaustShield', at(cyl(0.092, 0.092, 1.15, M.darkSteel, 10), exX, 1.85, hw - 0.24)));

  // --- 2. Rangka Sasis I-Beam Ganda, Palang, Gardan, Tangki BBM & Spakbor ---
  const chassisLen = chassisX1 - chassisX0;
  const chassisMidX = (chassisX0 + chassisX1) * 0.5;
  const railH = railYTop - railYBot;
  const railMidY = (railYBot + railYTop) * 0.5;

  for (const sz of [-railZ, +railZ]) {
    staticG.add(nm('chassisMainRail', at(ibeam(0.14, railH, chassisLen, M.darkSteel, { axis: 'x' }), chassisMidX, railMidY, sz)));
  }
  // Palang silang sasis
  const crossCount = 5;
  for (let i = 0; i < crossCount; i++) {
    const cx = THREE.MathUtils.lerp(chassisX0 + 0.25, chassisX1 - 0.35, i / (crossCount - 1));
    staticG.add(nm('chassisCrossMember', at(rbox(0.14, railH * 0.78, railZ * 2 - 0.08, M.darkSteel, BEVEL_PRESET.plate), cx, railMidY, 0)));
  }
  // Balok gardan & rumah diferensial untuk gandar depan dan tandem belakang
  staticG.add(nm('frontAxleBeam', at(rbox(0.14, 0.12, 1.88, M.darkSteel, BEVEL_PRESET.plate), frontAxleX, WHEEL_R, 0)));
  for (const rx of rearAxles) {
    staticG.add(nm('rearAxleHousing', at(rbox(0.18, 0.18, 1.48, M.darkSteel, BEVEL_PRESET.plate), rx, WHEEL_R, 0)));
    staticG.add(nm('rearDifferential', at(new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), M.castIron), rx, WHEEL_R, 0)));
  }

  // Tangki BBM silinder (kanan) & kotak aki + tangki udara rem (kiri) di ruang bebas antara gandar depan & tandem belakang!
  const midGapX = (cabX0 + rearAxles[0] + WHEEL_R + 0.28) * 0.5;
  const availGap = cabX0 - (rearAxles[0] + WHEEL_R + 0.32);
  const tankLen = Math.min(1.55, Math.max(0.75, availGap * 0.72));
  const fuelCyl = cyl(0.29, 0.29, tankLen, M.steel, 14);
  fuelCyl.rotation.z = PI / 2;
  staticG.add(nm('fuelTank', at(fuelCyl, midGapX, 0.76, +0.86)));
  // 2 sabuk pengikat tangki BBM
  for (const dx of [-tankLen * 0.32, +tankLen * 0.32]) {
    const strap = cyl(0.305, 0.305, 0.06, M.darkSteel, 14);
    strap.rotation.z = PI / 2;
    staticG.add(nm('fuelTankStrap', at(strap, midGapX + dx, 0.76, +0.86)));
  }
  // Kotak aki & 2 tabung udara rem di sisi kiri (-Z)
  staticG.add(nm('batteryBox', at(rbox(tankLen * 0.56, 0.44, 0.46, M.darkSteel, BEVEL_PRESET.plate), midGapX + tankLen * 0.22, 0.78, -0.84)));
  for (const ay of [0.64, 0.88]) {
    const airT = cyl(0.11, 0.11, tankLen * 0.42, M.darkSteel, 10);
    airT.rotation.z = PI / 2;
    staticG.add(nm('airBrakeTank', at(airT, midGapX - tankLen * 0.28, ay, -0.84)));
  }

  // Spakbor tandem belakang + mudflap karet belakang ban
  const tandemMinX = Math.min(...rearAxles) - WHEEL_R - 0.14;
  const tandemMaxX = Math.max(...rearAxles) + WHEEL_R + 0.14;
  const mudLen = tandemMaxX - tandemMinX;
  const mudMidX = (tandemMinX + tandemMaxX) * 0.5;
  for (const sz of [-1, +1]) {
    staticG.add(nm('rearMudguard', at(rbox(mudLen, 0.06, 0.68, M.darkSteel, BEVEL_PRESET.plate), mudMidX, 1.18, sz * 0.88)));
    staticG.add(nm('rearMudflap', at(rbox(0.03, 0.56, 0.62, M.rubber, { bevel: 0.005, seg: 1 }), tandemMinX - 0.02, 0.78, sz * 0.88)));
  }

  // Palang pelindung belakang (under-ride bar) + lampu belakang 3 warna (khusus Tipper atau belakang traktor)
  const rearBarX = chassisX0 - 0.06;
  staticG.add(nm('rearUnderrideBar', at(rbox(0.14, 0.18, bodyW - 0.16, M.darkSteel, BEVEL_PRESET.steel), rearBarX, 0.62, 0)));
  for (const sz of [-railZ, +railZ]) {
    staticG.add(nm('rearBarBracket', at(rbox(0.14, 0.36, 0.10, M.darkSteel, BEVEL_PRESET.plate), rearBarX + 0.10, 0.78, sz)));
  }
  for (const sz of [-1, +1]) {
    const lz = sz * (hw - 0.32);
    staticG.add(nm('rearLampBox', at(rbox(0.08, 0.18, 0.46, M.castIron, BEVEL_PRESET.plate), rearBarX - 0.04, 0.86, lz)));
    parent.add(nm('rearTaillamp', at(new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.12, 0.24), mats.taillamp), rearBarX - 0.085, 0.86, lz - sz * 0.06)));
    parent.add(nm('rearTurnLamp', at(new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.12, 0.12), mats.amberLight), rearBarX - 0.085, 0.86, lz + sz * 0.13)));
  }

  // Kopling Fifth Wheel khusus Varian 2 (Traktor penarik Hopper Trailer)
  if (isTractor) {
    staticG.add(nm('fifthWheelBase', at(rbox(1.10, 0.14, 1.04, M.darkSteel, BEVEL_PRESET.steel), fifthX, railYTop + 0.07, 0)));
    staticG.add(nm('fifthWheelPlate', at(cyl(0.52, 0.56, 0.10, M.castIron, 18), fifthX, fifthY - 0.04, 0)));
    // Pagar pelat pijakan kerja (catwalk) belakang kabin traktor
    const cwLen = Math.max(0.7, cabX0 - (fifthX + 0.72));
    staticG.add(nm('tractorCatwalk', at(rbox(cwLen, 0.05, 1.12, M.grating, { bevel: 0.004, seg: 1 }), cabX0 - cwLen * 0.5 - 0.12, railYTop + 0.04, 0)));
  }

  mergeStaticByMaterial(staticG, 'truckCabAndChassis', { recursive: true });
  parent.add(staticG);
  parent.add(glassG);

  // Roda 6×4 (10 roda: 2 tunggal depan belok + 8 ganda tandem belakang) dalam InstancedMesh!
  const wheelSpecs = [
    { x: frontAxleX, z: -1.04, dual: false, steerable: true },
    { x: frontAxleX, z: +1.04, dual: false, steerable: true },
  ];
  for (const rx of rearAxles) {
    wheelSpecs.push({ x: rx, z: -0.875, dual: true, steerable: false });
    wheelSpecs.push({ x: rx, z: +0.875, dual: true, steerable: false });
  }
  const wheelSet = createWheelSet(parent, wheelSpecs, 'truckWheel');

  return { wheelSet, staticG, archR };
}

// Komponen Terpal Gulung Anti-Hujan (Roll-Over Tarp) pakai ulang untuk Tipper & Hopper Trailer!
// Saat tarpOpen = 0: terpal membentang penuh menutupi seluruh lebar bak (-halfW .. +halfW).
// Saat tarpOpen = 1: terpal menggulung rapi ke sisi kiri (-halfW) membuka penuh ruang pengisian biji!
export function buildRollTarp(parent, { xMin, xMax, yBase, halfW, archH = 0.22, bowCount = 5, mats, name = 'rollTarp' }) {
  const g = new THREE.Group();
  g.name = name;
  const len = xMax - xMin;
  const xMid = (xMin + xMax) * 0.5;

  // Busur penyangga terpal melengkung (steel bows, R-FORM-01)
  const bowsG = new THREE.Group();
  for (let i = 0; i < bowCount; i++) {
    const bx = THREE.MathUtils.lerp(xMin + 0.16, xMax - 0.16, bowCount > 1 ? i / (bowCount - 1) : 0.5);
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(bx, yBase, -halfW),
      new THREE.Vector3(bx, yBase + archH * 0.78, -halfW * 0.55),
      new THREE.Vector3(bx, yBase + archH, 0),
      new THREE.Vector3(bx, yBase + archH * 0.78, +halfW * 0.55),
      new THREE.Vector3(bx, yBase, +halfW),
    ]);
    bowsG.add(nm('tarpBow', tube(curve, 0.022, M.darkSteel, 14, 6)));
  }
  mergeStaticByMaterial(bowsG, 'tarpBows');
  g.add(bowsG);

  // Lembaran terpal melengkung dinamis (12 segmen sepanjang lengkung Z, di-update saat tarpOpen berubah!)
  const segsZ = 12;
  const positions = new Float32Array((segsZ + 1) * 2 * 3);
  const uvs = new Float32Array((segsZ + 1) * 2 * 2);
  const indices = [];
  for (let i = 0; i < segsZ; i++) {
    const a = i * 2;
    const b = a + 1;
    const c = (i + 1) * 2;
    const d = c + 1;
    indices.push(a, b, d, a, d, c);
  }
  const sheetGeo = new THREE.BufferGeometry();
  sheetGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  sheetGeo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  sheetGeo.setIndex(indices);
  const sheetMesh = nm('tarpSheet', new THREE.Mesh(sheetGeo, mats.tarp));
  sheetMesh.castShadow = true;
  sheetMesh.receiveShadow = true;
  g.add(sheetMesh);

  // Batang pipa penggulung samping yang ikut bergerak menggulung lembaran terpal + engkol belakang
  const rollTube = nm('tarpRollTube', cyl(0.055, 0.055, len + 0.16, M.steel, 10));
  rollTube.rotation.z = PI / 2;
  g.add(rollTube);

  const crankHandle = nm('tarpCrankHandle', rbox(0.06, 0.36, 0.06, M.darkSteel, BEVEL_PRESET.plate));
  g.add(crankHandle);

  const archPoint = (u) => {
    // u ∈ [0, 1] dari sisi kiri (-halfW) ke sisi kanan (+halfW)
    const z = THREE.MathUtils.lerp(-halfW - 0.02, +halfW + 0.02, u);
    const y = yBase + 0.028 + archH * Math.sin(u * PI);
    return { y, z };
  };

  const setOpen = (openFrac) => {
    const t = THREE.MathUtils.clamp(openFrac, 0, 1);
    const coverU = 1.0 - t * 0.94; // saat t=0 tutup penuh u=0..1; saat t=1 tergulung di sisi kiri u=0..0.06!
    const pos = sheetGeo.attributes.position;
    const uv = sheetGeo.attributes.uv;
    for (let i = 0; i <= segsZ; i++) {
      const frac = i / segsZ;
      const u = frac * coverU;
      const { y, z } = archPoint(u);
      pos.setXYZ(i * 2, xMin + 0.04, y, z);
      pos.setXYZ(i * 2 + 1, xMax - 0.04, y, z);
      uv.setXY(i * 2, 0, frac);
      uv.setXY(i * 2 + 1, len * 0.5, frac);
    }
    pos.needsUpdate = true;
    uv.needsUpdate = true;
    sheetGeo.computeVertexNormals();
    sheetGeo.computeBoundingBox();

    // Posisi batang gulung di tepi terpal aktif (membesar sedikit saat kain tergulung)
    const edge = archPoint(coverU);
    rollTube.position.set(xMid, edge.y + 0.02, edge.z);
    const rollRScale = THREE.MathUtils.lerp(0.85, 1.55, t);
    rollTube.scale.set(rollRScale, 1, rollRScale);
    crankHandle.position.set(xMin - 0.06, edge.y - 0.14, edge.z);
  };

  setOpen(0.85);
  parent.add(g);
  return { group: g, setOpen };
}
