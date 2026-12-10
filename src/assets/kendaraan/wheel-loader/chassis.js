// Submodul sasis artikulasi, 4 ban OTR 23.5R25/20.5R25, kap mesin miring, pemberat & silinder kemudi.
// Sumber: 📐 spek/wheel-loader.md (CAT 950 / Komatsu WA380-8, R-SMOOTH-01, R-KIN-02, R-COLL-03).
import * as THREE from 'three';
import { M } from '../../../core/materials.js';
import {
  rbox,
  cyl,
  lathe,
  extrude,
  pipeBetween,
  BEVEL_PRESET,
  at,
  nm,
  pivot,
  facets,
  mergeStaticByMaterial,
} from '../../../core/helpers.js';

const PI = Math.PI;

// Bangun 1 roda OTR lengkap (ban lathe halus + 24 pasang tapak chevron + velg cekung + hub planetari).
function buildOtrWheel(spec, mats, name) {
  const r = spec.wheelR;
  const hw = spec.tireW * 0.5;
  const rimR = r * 0.50;
  const lugH = 0.032; // 📐 tinggi kembang tapak ban loader L3 (3,2 cm)
  const baseR = r - lugH;

  const g = pivot(name, 0, 0, 0);

  // Profil ban lathe halus (sumbu Y lokal -> diputar ke Z agar bergelinding di bidang XY)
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
  const carcass = lathe(tyreProf, M.rubber);
  carcass.rotation.x = PI / 2;
  tyreGroup.add(nm(name, carcass));

  // 24 pasang blok tapak chevron (L3) — ujung luar tepat di radius = r sehingga minY = 0.000!
  const lugCount = 24;
  const lugLen = spec.tireW * 0.44;
  const lugW = 0.068;
  const lugRadial = lugH + 0.014; // sedikit tertanam ke carcass agar 0 celah
  const lugCenterR = r - lugRadial * 0.5 - 0.0022; // kompensasi sudut miring blok tapak agar minY = 0.000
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

  // Velg baja cekung berat (lathe) + cincin pengunci ban (beadlock)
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
  const rim = lathe(rimProf, mats.body);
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
  const up = new THREE.Vector3(0, 1, 0);
  const q = new THREE.Quaternion().setFromUnitVectors(up, u);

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
  const steps = 12;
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
  const m = extrude(s, width, mat, { bevel: 0.008, curveSegments: 6, bevelSegments: 1 });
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
  const rearEndX = -(halfWB + r * 1.48); // ~ -2.85 m standar, -2.54 m kompak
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

  // Engsel artikulasi belakang (2 kuping clevis atas & bawah di x = 0)
  const pivBotY = frameY - 0.10;
  const pivTopY = frameY + 0.52;
  for (const py of [pivBotY, pivTopY]) {
    rearStatic.add(at(nm('articulationClevis', rbox(0.36, 0.10, 0.44, M.darkSteel, BEVEL_PRESET.steel)), -0.14, py, 0));
  }
  // Pin vertikal artikulasi atas & bawah
  rearStatic.add(at(nm('articulationPivot', cyl(0.062, 0.062, 0.34, M.steel)), 0, pivBotY, 0));
  rearStatic.add(at(nm('articulationPivot', cyl(0.062, 0.062, 0.34, M.steel)), 0, pivTopY, 0));

  // Spakbor lengkung roda belakang (kiri & kanan)
  for (const s of [-1, 1]) {
    rearStatic.add(at(nm('rearFender', buildWheelFender(-halfWB, r, r + 0.11, spec.tireW * 0.94, 34, 152, M.darkSteel)),
      0, 0, s * wheelZ));
  }

  // Tangki BBM & oli hidrolik di sisi sasis belakang (antara engsel & roda belakang)
  rearStatic.add(at(nm('fuelTank', rbox(0.76, 0.44, 0.28, M.darkSteel, BEVEL_PRESET.plate)), -0.58, frameY + 0.04, 0.64));
  rearStatic.add(at(nm('hydraulicTank', rbox(0.76, 0.44, 0.28, M.darkSteel, BEVEL_PRESET.plate)), -0.58, frameY + 0.04, -0.64));

  // === 2. KAP MESIN MIRING ±8° (engineHood) & PEMBERAT (counterweight) ===
  const hoodXFront = -1.06;
  const hoodXBack = rearEndX + 0.10;
  const hoodYBot = frameY + 0.14;
  const hoodYFrontTop = spec.cabTopY - 0.72; // ~ 2.73 m standar
  const hoodYBackTop = hoodYFrontTop - Math.abs(hoodXFront - hoodXBack) * Math.tan(THREE.MathUtils.degToRad(8));
  const hoodW = Math.min(1.56, spec.overTires - spec.tireW * 2 + 0.16);

  const hoodShape = new THREE.Shape();
  hoodShape.moveTo(hoodXBack, hoodYBot);
  hoodShape.lineTo(hoodXFront, hoodYBot);
  hoodShape.lineTo(hoodXFront, hoodYFrontTop);
  hoodShape.lineTo(hoodXBack + 0.12, hoodYBackTop);
  hoodShape.quadraticCurveTo(hoodXBack, hoodYBackTop, hoodXBack, hoodYBackTop - 0.16);
  hoodShape.closePath();

  const hoodMesh = extrude(hoodShape, hoodW, mats.body, { bevel: 0.025, curveSegments: 8, bevelSegments: 2 });
  hoodMesh.geometry.translate(0, 0, -hoodW * 0.5);
  rearStatic.add(nm('engineHood', hoodMesh));

  // Kisi radiator belakang gelap & bilah ventilasi
  const grilleH = (hoodYBackTop - hoodYBot) * 0.68;
  const grilleY = hoodYBot + grilleH * 0.5 + 0.14;
  rearStatic.add(at(nm('radiatorGrille', rbox(0.06, grilleH, hoodW * 0.78, M.darkSteel, BEVEL_PRESET.plate)),
    hoodXBack - 0.01, grilleY, 0));
  for (let i = 0; i < 6; i++) {
    const ly = grilleY - grilleH * 0.40 + (i / 5) * grilleH * 0.80;
    rearStatic.add(at(nm('grilleLouver', rbox(0.04, 0.032, hoodW * 0.72, M.castIron, { bevel: 0.004, seg: 1 })),
      hoodXBack - 0.035, ly, 0));
  }
  // Ventilasi samping kap mesin (kiri & kanan)
  for (const s of [-1, 1]) {
    rearStatic.add(at(nm('hoodSideVent', rbox(0.88, 0.34, 0.03, M.darkSteel, BEVEL_PRESET.plate)),
      (hoodXFront + hoodXBack) * 0.52, hoodYBot + 0.62, s * (hoodW * 0.5 + 0.008)));
  }

  // Pemberat belakang melengkung (counterweight) — membungkus ekor -X
  const cwW = Math.min(2.26, spec.overTires * 0.84);
  const cwH = 0.72;
  const cwY = frameY + 0.06;
  const cwX = rearEndX - 0.06;
  const cwShape = new THREE.Shape();
  cwShape.moveTo(cwX + 0.46, -cwW * 0.5);
  cwShape.lineTo(cwX + 0.12, -cwW * 0.5);
  cwShape.quadraticCurveTo(cwX - 0.16, -cwW * 0.46, cwX - 0.18, 0);
  cwShape.quadraticCurveTo(cwX - 0.16, +cwW * 0.46, cwX + 0.12, +cwW * 0.5);
  cwShape.lineTo(cwX + 0.46, +cwW * 0.5);
  cwShape.lineTo(cwX + 0.46, +cwW * 0.34);
  cwShape.lineTo(cwX + 0.18, +cwW * 0.34);
  cwShape.lineTo(cwX + 0.18, -cwW * 0.34);
  cwShape.lineTo(cwX + 0.46, -cwW * 0.34);
  cwShape.closePath();

  const cwMesh = extrude(cwShape, cwH, mats.body, { bevel: 0.025, curveSegments: 10, bevelSegments: 2 });
  cwMesh.geometry.rotateX(PI / 2);
  cwMesh.geometry.translate(0, cwY + cwH * 0.5, 0);
  rearStatic.add(nm('counterweight', cwMesh));

  // Pin derek belakang + lampu belakang (taillamps)
  rearStatic.add(at(nm('rearTowPin', cyl(0.035, 0.035, 0.28, M.steel)), cwX - 0.10, cwY, 0));
  for (const s of [-1, 1]) {
    rearStatic.add(at(nm('rearLampHousing', rbox(0.08, 0.14, 0.24, M.darkSteel, BEVEL_PRESET.plate)),
      cwX - 0.02, cwY + 0.18, s * (cwW * 0.36)));
    rearGroup.add(at(nm('rearTailLamp', rbox(0.03, 0.09, 0.18, mats.taillamp, { bevel: 0.004, seg: 1 })),
      cwX - 0.06, cwY + 0.18, s * (cwW * 0.36)));
  }

  // Knalpot tegak (exhaustPipe) + peredam di atas kap mesin
  const exX = hoodXFront - 0.48;
  const exZ = -0.34;
  const exBaseY = hoodYFrontTop - 0.18;
  rearStatic.add(at(nm('exhaustMuffler', cyl(0.11, 0.11, 0.46, M.darkSteel)), exX, exBaseY + 0.14, exZ));
  rearStatic.add(at(nm('exhaustPipe', cyl(0.052, 0.056, 0.64, M.castIron)), exX, exBaseY + 0.62, exZ));
  const exTip = pipeBetween(
    new THREE.Vector3(exX, exBaseY + 0.92, exZ),
    new THREE.Vector3(exX - 0.14, exBaseY + 1.04, exZ),
    0.050,
    M.castIron,
    'exhaustTip'
  );
  rearStatic.add(exTip);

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

  // Balok rangka depan dari pivot x=0 ke gardan depan & menara boom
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

  // Menara engsel boom depan (2 pelat samping tebal extrude + pelat silang pengaku)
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
  }
  // Pengaku silang menara & dudukan silinder jungkit atas
  frontStatic.add(at(nm('boomTowerCross', rbox(0.46, 0.24, towerZ * 2.0, M.darkSteel, BEVEL_PRESET.structural)),
    spec.towerX - 0.04, spec.towerY - 0.42, 0));
  frontStatic.add(at(nm('tiltTowerBracket', rbox(0.34, 0.28, 0.32, M.darkSteel, BEVEL_PRESET.steel)),
    spec.towerX - 0.06, spec.towerY + 0.38, 0));

  // Spakbor roda depan + lampu jalan depan di tiang samping
  for (const s of [-1, 1]) {
    frontStatic.add(at(nm('frontFender', buildWheelFender(halfWB, r, r + 0.11, spec.tireW * 0.90, 42, 138, M.darkSteel)),
      0, 0, s * wheelZ));
    frontStatic.add(at(nm('frontLampStalk', rbox(0.06, 0.36, 0.06, M.darkSteel, BEVEL_PRESET.plate)),
      halfWB - 0.30, frameY + 0.88, s * (towerZ + 0.42)));
    frontStatic.add(at(nm('frontLampHousing', rbox(0.14, 0.16, 0.22, M.darkSteel, BEVEL_PRESET.plate)),
      halfWB - 0.26, frameY + 1.08, s * (towerZ + 0.42)));
    frontPivot.add(at(nm('frontHeadLamp', rbox(0.03, 0.11, 0.17, mats.headlamp, { bevel: 0.004, seg: 1 })),
      halfWB - 0.18, frameY + 1.08, s * (towerZ + 0.42)));
  }

  mergeStaticByMaterial(frontStatic, 'frontChassis', { recursive: true });

  // 2 Roda depan (pivot tersendiri di frontPivot untuk wheelRoll)
  const frontWheelL = at(buildOtrWheel(spec, mats, 'frontWheels'), halfWB, r, -wheelZ);
  const frontWheelR = at(buildOtrWheel(spec, mats, 'frontWheels'), halfWB, r, +wheelZ);
  frontPivot.add(frontWheelL, frontWheelR);

  // === 4. DUA SILINDER KEMUDI ARTIKULASI (steerCylinder kiri-kanan, R-KIN-02) ===
  const steerY = frameY + 0.06;
  const steerRearLocal = [
    new THREE.Vector3(-0.74, steerY, -0.48),
    new THREE.Vector3(-0.74, steerY, +0.48),
  ];
  const steerFrontLocal = [
    new THREE.Vector3(+0.56, steerY, -0.48),
    new THREE.Vector3(+0.56, steerY, +0.48),
  ];
  const barrelLen = 0.78;
  const rodLen = 0.78;
  const steerPairs = [];

  for (let i = 0; i < 2; i++) {
    const barrel = nm('steerCylinder', cyl(0.064, 0.064, barrelLen, M.darkSteel));
    const rod = nm('steerCylinderRod', cyl(0.034, 0.034, rodLen, mats.chrome));
    root.add(barrel, rod);
    steerPairs.push({ barrel, rod, pRear: steerRearLocal[i], pFront: steerFrontLocal[i] });
  }

  const updateSteer = (steerDeg) => {
    const rad = THREE.MathUtils.degToRad(steerDeg);
    frontPivot.rotation.y = rad;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    for (const pair of steerPairs) {
      const pf = pair.pFront;
      const pFrontInRoot = new THREE.Vector3(
        pf.x * cos + pf.z * sin,
        pf.y,
        -pf.x * sin + pf.z * cos
      );
      alignCylinderPair(pair.barrel, pair.rod, pair.pRear, pFrontInRoot, barrelLen, rodLen);
    }
  };
  updateSteer(0);

  const wheels = [frontWheelL, frontWheelR, rearWheelL, rearWheelR];
  const setWheelRoll = (deg) => {
    const rad = -THREE.MathUtils.degToRad(deg);
    for (const w of wheels) w.rotation.z = rad;
  };

  return {
    rearGroup,
    frontPivot,
    wheels,
    updateSteer,
    setWheelRoll,
    frameY,
    hoodXFront,
    rearEndX,
  };
}
