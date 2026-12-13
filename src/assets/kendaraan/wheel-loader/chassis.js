// Submodul sasis artikulasi, 4 ban OTR 23.5R25/20.5R25, spakbor berbraket, selang hidrolik & silinder kemudi.
// Sumber: 📐 spek/wheel-loader.md (CAT 950 / Komatsu WA380-8, R-SMOOTH-01, R-MATE-01, R-KIN-02, R-COLL-03).
import * as THREE from 'three';
import { M } from '../../../core/materials.js';
import {
  rbox,
  cyl,
  lathe,
  extrude,
  roundedEar,
  tube,
  pipeBetween,
  smoothCreased,
  BEVEL_PRESET,
  at,
  nm,
  pivot,
  facets,
  mergeStaticByMaterial,
} from '../../../core/helpers.js';
import { buildHoodAndCounterweight } from './hood.js';

const PI = Math.PI;

// Bangun 1 roda OTR lengkap (ban lathe halus + 24 pasang tapak chevron + velg cekung + hub planetari).
function buildOtrWheel(spec, mats, name) {
  const r = spec.wheelR;
  const hw = spec.tireW * 0.5;
  const rimR = r * 0.50;
  const lugH = 0.032; // 📐 tinggi kembang tapak ban loader L3 (3,2 cm)
  const baseR = r - lugH;

  const g = pivot(name, 0, 0, 0);

  // Profil ban lathe halus dengan smoothCreased agar 0 pita bayangan (R-SMOOTH-01)
  const tyreProf = [
    [rimR - 0.012, -hw * 0.74],
    [rimR + (baseR - rimR) * 0.28, -hw * 0.96],
    [rimR + (baseR - rimR) * 0.68, -hw * 1.00],
    [baseR - 0.055, -hw * 0.95],
    [baseR - 0.012, -hw * 0.80],
    [baseR, -hw * 0.64],
    [baseR, +hw * 0.64],
    [baseR - 0.012, +hw * 0.80],
    [baseR - 0.055, +hw * 0.95],
    [rimR + (baseR - rimR) * 0.68, +hw * 1.00],
    [rimR + (baseR - rimR) * 0.28, +hw * 0.96],
    [rimR - 0.012, +hw * 0.74],
  ];

  const tyreGroup = new THREE.Group();
  const carcass = lathe(tyreProf, M.rubber, 48);
  carcass.geometry = smoothCreased(carcass.geometry, 42);
  carcass.rotation.x = PI / 2;
  tyreGroup.add(nm(name, carcass));

  // 24 pasang blok tapak chevron (L3) — ujung luar tepat di radius = r sehingga minY = 0.000
  const lugCount = 24;
  const lugLen = spec.tireW * 0.44;
  const lugW = 0.068;
  const lugRadial = lugH + 0.014;
  const lugCenterR = r - lugRadial * 0.5 - 0.0022;
  for (let i = 0; i < lugCount; i++) {
    const aL = (i / lugCount) * PI * 2;
    const aR = ((i + 0.5) / lugCount) * PI * 2;
    for (const [side, ang] of [[-1, aL], [1, aR]]) {
      const holder = new THREE.Group();
      holder.rotation.z = ang;
      const lug = rbox(lugW, lugRadial, lugLen, M.rubber, { bevel: 0.008, seg: 1 });
      lug.position.set(0, lugCenterR, side * spec.tireW * 0.21);
      lug.rotation.y = side * 0.34;
      holder.add(nm('tyreTreadLug', lug));
      tyreGroup.add(holder);
    }
  }
  mergeStaticByMaterial(tyreGroup, name, { recursive: true });
  g.add(tyreGroup);

  // Velg baja cekung berat (lathe + smoothCreased 45° agar bebas pita bayangan R-SMOOTH-01)
  const rimProf = [
    [0.08, -hw * 0.32],
    [rimR * 0.72, -hw * 0.32],
    [rimR * 0.88, -hw * 0.64],
    [rimR + 0.012, -hw * 0.76],
    [rimR + 0.012, -hw * 0.68],
    [rimR * 0.92, -hw * 0.54],
    [rimR * 0.92, +hw * 0.54],
    [rimR + 0.012, +hw * 0.68],
    [rimR + 0.012, +hw * 0.76],
    [rimR * 0.88, +hw * 0.64],
    [rimR * 0.72, +hw * 0.32],
    [0.08, +hw * 0.32],
  ];
  const rim = lathe(rimProf, mats.body, 40);
  rim.geometry = smoothCreased(rim.geometry, 35);
  rim.rotation.x = PI / 2;
  g.add(nm('wheelRim', rim));

  // Hub planetari & 12 baut roda (sengaja segi-6 via facets(6))
  const hubGroup = new THREE.Group();
  const hub = cyl(rimR * 0.44, rimR * 0.48, spec.tireW * 0.88, M.darkSteel, 36);
  hub.rotation.x = PI / 2;
  hubGroup.add(nm('wheelHub', hub));
  const cap = cyl(rimR * 0.30, rimR * 0.34, spec.tireW * 0.98, M.castIron, 32);
  cap.rotation.x = PI / 2;
  hubGroup.add(nm('planetaryCap', cap));
  const boltR = rimR * 0.60;
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * PI * 2;
    const bolt = cyl(0.016, 0.016, spec.tireW * 0.74, M.steel, facets(6));
    bolt.rotation.x = PI / 2;
    hubGroup.add(at(nm('wheelBolt', bolt), Math.cos(a) * boltR, Math.sin(a) * boltR, 0));
  }
  mergeStaticByMaterial(hubGroup, 'wheelHub', { recursive: true });
  g.add(hubGroup);

  return g;
}

// Arahkan 2 bagian silinder hidrolik (tabung + batang krom) tepat antara titik A dan titik B di ruang parent.
export function alignCylinderPair(barrelObj, rodObj, pA, pB, barrelLen, rodLen) {
  const dir = new THREE.Vector3().subVectors(pB, pA);
  const dist = Math.max(0.05, dir.length());
  const u = dir.clone().divideScalar(dist);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), u);

  barrelObj.position.copy(pA).addScaledVector(u, barrelLen * 0.5);
  barrelObj.quaternion.copy(q);

  rodObj.position.copy(pB).addScaledVector(u, -rodLen * 0.5);
  rodObj.quaternion.copy(q);
}

// Profil pelat melengkung spakbor di atas 1 ban (extrude di XY, bebas Box3 miring).
function buildWheelFender(cx, cy, r, width, startDeg, endDeg, mat) {
  const th = 0.036;
  const s = new THREE.Shape();
  const a0 = THREE.MathUtils.degToRad(startDeg);
  const a1 = THREE.MathUtils.degToRad(endDeg);
  const steps = 16;
  for (let i = 0; i <= steps; i++) {
    const a = THREE.MathUtils.lerp(a0, a1, i / steps);
    const x = cx + Math.cos(a) * (r + th);
    const y = cy + Math.sin(a) * (r + th);
    if (i === 0) s.moveTo(x, y);
    else s.lineTo(x, y);
  }
  for (let i = steps; i >= 0; i--) {
    const a = THREE.MathUtils.lerp(a0, a1, i / steps);
    s.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
  }
  s.closePath();
  const m = extrude(s, width, mat, { bevel: 0.008, curveSegments: 8, bevelSegments: 1 });
  m.geometry.translate(0, 0, -width * 0.5);
  return m;
}

export function buildChassis(root, spec, mats) {
  const halfWB = spec.wheelbase * 0.5;
  const wheelZ = spec.overTires * 0.5 - spec.tireW * 0.5;
  const r = spec.wheelR;

  // === 1. RANGKA BELAKANG (rearChassis) — tetap di root ===
  const rearGroup = pivot('rearChassis', 0, 0, 0);
  root.add(rearGroup);

  const rearStatic = new THREE.Group();
  rearGroup.add(rearStatic);

  const frameY = r + 0.08;
  const rearEndX = -(halfWB + r * 1.48);
  const frameLen = Math.abs(rearEndX) + 0.08;
  const railZ = 0.44;

  // Dua balok sasis belakang utama + pelat bawah pelindung
  for (const s of [-1, 1]) {
    rearStatic.add(at(nm('rearFrameRail', rbox(frameLen, 0.34, 0.14, M.darkSteel, BEVEL_PRESET.structural)),
      rearEndX * 0.5 + 0.04, frameY, s * railZ));
  }
  rearStatic.add(at(nm('rearFrameBelly', rbox(frameLen * 0.90, 0.10, railZ * 2.0, M.darkSteel, BEVEL_PRESET.plate)),
    rearEndX * 0.5, frameY - 0.16, 0));

  // Gardan belakang (poros + rumah diferensial)
  const rearAxle = cyl(0.11, 0.11, wheelZ * 1.94, M.castIron);
  rearAxle.rotation.x = PI / 2;
  rearStatic.add(at(nm('rearAxleHousing', rearAxle), -halfWB, r, 0));
  const rearDiff = cyl(0.24, 0.24, 0.36, M.castIron);
  rearDiff.rotation.z = PI / 2;
  rearStatic.add(at(nm('rearDifferential', rearDiff), -halfWB, r, 0));

  // Engsel artikulasi belakang (2 kuping clevis atas & bawah + pin vertikal + kunci pengaman rangka)
  const pivBotY = frameY - 0.10;
  const pivTopY = frameY + 0.52;
  for (const py of [pivBotY, pivTopY]) {
    rearStatic.add(at(nm('articulationClevis', rbox(0.36, 0.10, 0.44, M.darkSteel, BEVEL_PRESET.steel)), -0.14, py, 0));
  }
  rearStatic.add(at(nm('articulationPivot', cyl(0.062, 0.062, 0.34, M.steel)), 0, pivBotY, 0));
  rearStatic.add(at(nm('articulationPivot', cyl(0.062, 0.062, 0.34, M.steel)), 0, pivTopY, 0));
  // Batang pengaman kunci artikulasi (steering frame lock bar, merah/kuning di sisi kanan rangka belakang)
  rearStatic.add(at(nm('frameLockBar', rbox(0.42, 0.055, 0.045, mats.body, { bevel: 0.006, seg: 1 })),
    -0.28, frameY - 0.12, railZ + 0.09));

  // Tangki BBM & oli hidrolik di sisi sasis belakang (rapi di |z|=0,48..0,72 agar bebas >= 4 cm dari tangga |z|>=0,76)
  const tankOuterZ = 0.72;
  rearStatic.add(at(nm('fuelTank', rbox(0.76, 0.44, 0.24, M.darkSteel, BEVEL_PRESET.plate)), -0.58, frameY + 0.04, 0.60));
  rearStatic.add(at(nm('hydraulicTank', rbox(0.76, 0.44, 0.24, M.darkSteel, BEVEL_PRESET.plate)), -0.58, frameY + 0.04, -0.60));

  // Kap mesin berbahu miring (loft), ceruk radiator, filter udara, knalpot & counterweight
  const hoodInfo = buildHoodAndCounterweight(rearStatic, rearGroup, spec, mats, { frameY, rearEndX, halfWB, wheelR: r });

  // Spakbor belakang + braket penopang kokoh ke sasis/kap + mudflap karet bebas ban >= 10 cm (R-MATE-01, R-COLL-03)
  const rearFendR = r + 0.11;
  const rearFendW = spec.tireW * 0.94;
  for (const s of [-1, 1]) {
    rearStatic.add(at(nm('rearFender', buildWheelFender(-halfWB, r, rearFendR, rearFendW, 34, 158, M.darkSteel)),
      0, 0, s * wheelZ));
    // 2 braket pipa miring dari rearFrameRail ke sisi dalam spakbor belakang
    for (const deg of [55, 130]) {
      const a = THREE.MathUtils.degToRad(deg);
      const fx = -halfWB + Math.cos(a) * (rearFendR + 0.01);
      const fy = r + Math.sin(a) * (rearFendR + 0.01);
      rearStatic.add(pipeBetween(
        new THREE.Vector3(fx, frameY + 0.14, s * railZ),
        new THREE.Vector3(fx, fy - 0.02, s * (wheelZ - rearFendW * 0.36)),
        0.028,
        M.darkSteel,
        'rearFenderBracket'
      ));
    }
    // Pelat sambung rapat antara tepi dalam spakbor & dinding bawah kap mesin (pas di puncak spakbor, tidak mencuat ke tangga!)
    const apronW = Math.max(0.10, wheelZ - rearFendW * 0.42 - hoodInfo.hoodW * 0.48 + 0.14);
    rearStatic.add(at(nm('rearFenderApron', rbox(0.68, 0.065, apronW, M.darkSteel, BEVEL_PRESET.plate)),
      -halfWB - 0.10, r + rearFendR - 0.07, s * ((hoodInfo.hoodW * 0.5 + wheelZ - rearFendW * 0.35) * 0.5)));
    // Mudflap karet di ujung belakang spakbor belakang (158°, miring menjauh dari ban, clearance >= 10 cm)
    const mudA = THREE.MathUtils.degToRad(158);
    const mudH = 0.28;
    const mudTilt = -0.20;
    const topX = -halfWB + Math.cos(mudA) * (rearFendR + 0.015);
    const topY = r + Math.sin(mudA) * (rearFendR + 0.015);
    const rMud = rbox(0.022, mudH, rearFendW * 0.90, M.rubber, { bevel: 0.004, seg: 1 });
    rMud.position.set(topX + Math.sin(mudTilt) * (mudH * 0.5), topY - Math.cos(mudTilt) * (mudH * 0.5), s * wheelZ);
    rMud.rotation.z = mudTilt;
    rearStatic.add(nm('rearMudflap', rMud));
  }

  // Dudukan clevis belakang silinder kemudi (R-MATE-01)
  const steerY = frameY + 0.06;
  const steerRearLocal = [
    new THREE.Vector3(-0.74, steerY, -0.48),
    new THREE.Vector3(-0.74, steerY, +0.48),
  ];
  const steerFrontLocal = [
    new THREE.Vector3(+0.56, steerY, -0.48),
    new THREE.Vector3(+0.56, steerY, +0.48),
  ];
  // Dudukan clevis belakang silinder kemudi (kuping ganda ujung bulat, anti-balok R-FORM-01)
  for (const p of steerRearLocal) {
    for (const dy of [-0.072, 0.072]) {
      const ear = roundedEar(0.11, 0.068, 0.028, M.darkSteel, { name: 'steerClevisRear' });
      ear.rotation.x = PI * 0.5;
      ear.rotation.z = p.z > 0 ? PI * 0.5 : -PI * 0.5;
      rearStatic.add(at(ear, p.x, p.y + dy, p.z - Math.sign(p.z) * 0.09));
    }
    rearStatic.add(at(nm('steerPinRear', cyl(0.026, 0.026, 0.21, M.steel)), p.x, p.y, p.z));
  }

  // 3 Selang hidrolik lentur di area artikulasi tengah (ciri visual khas wheel loader, R-DETAIL-01)
  for (let i = 0; i < 3; i++) {
    const hz = (i - 1) * 0.09;
    const hy = frameY + 0.24 + i * 0.055;
    rearStatic.add(nm('hydraulicHose', tube(new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.62, hy - 0.04, hz),
      new THREE.Vector3(-0.22, hy + 0.10, hz * 1.1),
      new THREE.Vector3(0.02, hy + 0.12, hz * 0.8),
      new THREE.Vector3(0.26, hy + 0.04, hz),
    ]), 0.020, M.rubber)));
  }

  mergeStaticByMaterial(rearStatic, 'rearChassis', { recursive: true });

  // 2 Roda belakang (pivot tersendiri untuk wheelRoll)
  const rearWheelL = at(buildOtrWheel(spec, mats, 'rearWheels'), -halfWB, r, -wheelZ);
  const rearWheelR = at(buildOtrWheel(spec, mats, 'rearWheels'), -halfWB, r, +wheelZ);
  rearGroup.add(rearWheelL, rearWheelR);

  // === 3. RANGKA DEPAN ARTIKULASI (frontChassis di dalam frontPivot di origin (0,0,0)) ===
  const frontPivot = pivot('frontChassis', 0, 0, 0);
  root.add(frontPivot);

  const frontStatic = new THREE.Group();
  frontPivot.add(frontStatic);

  const frontEndX = halfWB + 0.48;
  for (const s of [-1, 1]) {
    frontStatic.add(at(nm('frontFrameRail', rbox(frontEndX, 0.34, 0.14, M.darkSteel, BEVEL_PRESET.structural)),
      frontEndX * 0.5, frameY, s * 0.42));
  }
  frontStatic.add(at(nm('frontFramePlate', rbox(frontEndX * 0.85, 0.12, 0.88, M.darkSteel, BEVEL_PRESET.plate)),
    frontEndX * 0.48, frameY - 0.14, 0));

  // Gardan depan (poros + rumah diferensial)
  const frontAxle = cyl(0.11, 0.11, wheelZ * 1.94, M.castIron);
  frontAxle.rotation.x = PI / 2;
  frontStatic.add(at(nm('frontAxleHousing', frontAxle), halfWB, r, 0));
  const frontDiff = cyl(0.24, 0.24, 0.36, M.castIron);
  frontDiff.rotation.z = PI / 2;
  frontStatic.add(at(nm('frontDifferential', frontDiff), halfWB, r, 0));

  // Menara engsel boom depan (2 pelat samping tebal extrude + pelat silang pengaku + clevis silinder angkat)
  const towerZ = 0.48;
  const towerShape = new THREE.Shape();
  towerShape.moveTo(0.12, frameY - 0.10);
  towerShape.lineTo(frontEndX - 0.08, frameY - 0.10);
  towerShape.lineTo(spec.towerX + 0.38, spec.towerY - 0.12);
  towerShape.lineTo(spec.towerX + 0.16, spec.towerY + 0.50);
  towerShape.lineTo(spec.towerX - 0.28, spec.towerY + 0.50);
  towerShape.lineTo(0.12, frameY + 0.56);
  towerShape.closePath();

  for (const s of [-1, 1]) {
    const plate = extrude(towerShape, 0.10, M.darkSteel, { bevel: 0.012, curveSegments: 4, bevelSegments: 1 });
    plate.geometry.translate(0, 0, -0.05);
    frontStatic.add(at(nm('boomTowerPlate', plate), 0, 0, s * towerZ));
    // Dudukan clevis pangkal silinder angkat berbentuk kuping ganda ujung bulat + boss pin (anti-balok R-FORM-01)
    for (const dz of [-0.068, 0.068]) {
      const ear = roundedEar(0.14, 0.082, 0.034, M.darkSteel, { name: 'liftBaseClevis' });
      frontStatic.add(at(ear, spec.towerX - 0.22, spec.frameY + 0.24, s * 0.56 + dz));
    }
    const liftPin = cyl(0.038, 0.038, 0.23, M.steel);
    liftPin.rotation.x = PI / 2;
    frontStatic.add(at(nm('liftBasePin', liftPin), spec.towerX - 0.08, spec.frameY + 0.24, s * 0.56));
  }
  frontStatic.add(at(nm('boomTowerCross', rbox(0.46, 0.24, towerZ * 2.0, M.darkSteel, BEVEL_PRESET.structural)),
    spec.towerX - 0.04, spec.towerY - 0.42, 0));
  // Dudukan clevis atas silinder jungkit: kuping ganda ujung bulat di puncak menara (bukan kotak polos!)
  for (const s of [-1, 1]) {
    const ear = roundedEar(0.18, 0.095, 0.044, M.darkSteel, { name: 'tiltTowerBracket' });
    ear.rotation.z = PI * 0.5;
    frontStatic.add(at(ear, spec.towerX - 0.06, spec.towerY + 0.20, s * 0.105));
  }
  const tiltBasePin = cyl(0.042, 0.042, 0.29, M.steel);
  tiltBasePin.rotation.x = PI / 2;
  frontStatic.add(at(nm('tiltBasePin', tiltBasePin), spec.towerX - 0.06, spec.towerY + 0.38, 0));
  // Dudukan clevis depan silinder kemudi (kuping ganda ujung bulat)
  for (const p of steerFrontLocal) {
    for (const dy of [-0.072, 0.072]) {
      const ear = roundedEar(0.11, 0.068, 0.028, M.darkSteel, { name: 'steerClevisFront' });
      ear.rotation.x = PI * 0.5;
      ear.rotation.z = p.z > 0 ? PI * 0.5 : -PI * 0.5;
      frontStatic.add(at(ear, p.x, p.y + dy, p.z - Math.sign(p.z) * 0.09));
    }
    frontStatic.add(at(nm('steerPinFront', cyl(0.026, 0.026, 0.21, M.steel)), p.x, p.y, p.z));
  }

  // Spakbor roda depan + 2 braket penopang kokoh + mudflap bebas ban >= 10 cm + lampu jalan di tengah spakbor
  const frontFendR = r + 0.11;
  const frontFendW = spec.tireW * 0.90;
  for (const s of [-1, 1]) {
    frontStatic.add(at(nm('frontFender', buildWheelFender(halfWB, r, frontFendR, frontFendW, 42, 158, M.darkSteel)), 0, 0, s * wheelZ));
    for (const deg of [62, 130]) {
      const a = THREE.MathUtils.degToRad(deg);
      const fx = halfWB + Math.cos(a) * (frontFendR + 0.01), fy = r + Math.sin(a) * (frontFendR + 0.01);
      const anchorX = Math.min(frontEndX - 0.14, Math.max(0.30, fx - 0.06));
      frontStatic.add(pipeBetween(new THREE.Vector3(anchorX, frameY + 0.10, s * 0.44), new THREE.Vector3(fx, fy - 0.02, s * (wheelZ - frontFendW * 0.34)), 0.030, M.darkSteel, 'frontFenderBracket'));
    }
    const fMudA = THREE.MathUtils.degToRad(158), fMudH = 0.28, fMudTilt = -0.22;
    const fTopX = halfWB + Math.cos(fMudA) * (frontFendR + 0.015), fTopY = r + Math.sin(fMudA) * (frontFendR + 0.015);
    const fMud = rbox(0.022, fMudH, frontFendW * 0.88, M.rubber, { bevel: 0.004, seg: 1 });
    fMud.position.set(fTopX + Math.sin(fMudTilt) * (fMudH * 0.5), fTopY - Math.cos(fMudTilt) * (fMudH * 0.5), s * wheelZ);
    fMud.rotation.z = fMudTilt;
    frontStatic.add(nm('frontMudflap', fMud));

    const stalkX = halfWB - 0.22, stalkZ = s * (wheelZ + 0.02);
    const fenderYAtStalk = r + Math.sqrt(Math.max(0.01, (frontFendR + 0.036) ** 2 - (stalkX - halfWB) ** 2));
    frontStatic.add(at(nm('frontLampFlange', rbox(0.10, 0.03, 0.10, M.darkSteel, { bevel: 0.004, seg: 1 })), stalkX, fenderYAtStalk + 0.01, stalkZ));
    frontStatic.add(at(nm('frontLampStalk', rbox(0.052, 0.30, 0.052, M.darkSteel, BEVEL_PRESET.plate)), stalkX, fenderYAtStalk + 0.15, stalkZ));
    frontStatic.add(at(nm('frontLampHousing', rbox(0.13, 0.15, 0.21, M.darkSteel, BEVEL_PRESET.plate)), stalkX + 0.03, fenderYAtStalk + 0.33, stalkZ));
    frontPivot.add(at(nm('frontHeadLamp', rbox(0.028, 0.105, 0.16, mats.headlamp, { bevel: 0.004, seg: 1 })), stalkX + 0.105, fenderYAtStalk + 0.33, stalkZ));
  }

  mergeStaticByMaterial(frontStatic, 'frontChassis', { recursive: true });
  const frontWheelL = at(buildOtrWheel(spec, mats, 'frontWheels'), halfWB, r, -wheelZ);
  const frontWheelR = at(buildOtrWheel(spec, mats, 'frontWheels'), halfWB, r, +wheelZ);
  frontPivot.add(frontWheelL, frontWheelR);

  // === 4. DUA SILINDER KEMUDI ARTIKULASI (overlap aman >= 18 cm di ±40°, R-KIN-02) ===
  const barrelLen = 0.86, rodLen = 0.88, steerPairs = [];
  for (let i = 0; i < 2; i++) {
    const barrel = nm('steerCylinder', cyl(0.064, 0.064, barrelLen, M.darkSteel));
    const rod = nm('steerCylinderRod', cyl(0.034, 0.034, rodLen, mats.chrome));
    root.add(barrel, rod);
    steerPairs.push({ barrel, rod, pRear: steerRearLocal[i], pFront: steerFrontLocal[i] });
  }
  const updateSteer = (steerDeg) => {
    const rad = THREE.MathUtils.degToRad(steerDeg), cos = Math.cos(rad), sin = Math.sin(rad);
    frontPivot.rotation.y = rad;
    for (const pair of steerPairs) {
      const pf = pair.pFront;
      alignCylinderPair(pair.barrel, pair.rod, pair.pRear, new THREE.Vector3(pf.x * cos + pf.z * sin, pf.y, -pf.x * sin + pf.z * cos), barrelLen, rodLen);
    }
  };
  updateSteer(0);

  const wheels = [frontWheelL, frontWheelR, rearWheelL, rearWheelR];
  const setWheelRoll = (deg) => { const rad = -THREE.MathUtils.degToRad(deg); for (const w of wheels) w.rotation.z = rad; };
  return { rearGroup, frontPivot, wheels, updateSteer, setWheelRoll, frameY, hoodXFront: hoodInfo.hoodXFront, hoodInfo, rearEndX, tankOuterZ, steerMetrics: { barrelLen, rodLen } };
}
