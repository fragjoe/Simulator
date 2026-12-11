// Submodul sasis, pemberat melengkung (counterweight), ban pneumatik depan/belakang & kemudi belakang ±75°.
// Sumber: 📐 spek/forklift.md (Toyota 8FD50N / Hyster H5.0FT, R-SMOOTH-01, R-KIN-02, R-COLL-03).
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

// Bangun 1 roda pneumatik industri (ban lathe halus + 20 pasang blok tapak + velg baja cekung + baut hub).
function buildPneumaticWheel(radius, tireW, mats, name) {
  const hw = tireW * 0.5;
  const rimR = radius * 0.52;
  const lugH = Math.min(0.024, radius * 0.06); // 📐 kembang tapak ban pneumatik industri
  const baseR = radius - lugH;

  const g = pivot(name, 0, 0, 0);

  const tyreProf = [
    [rimR - 0.010, -hw * 0.72],
    [rimR + (baseR - rimR) * 0.28, -hw * 0.96],
    [rimR + (baseR - rimR) * 0.68, -hw * 1.00],
    [baseR - 0.032, -hw * 0.94],
    [baseR - 0.008, -hw * 0.80],
    [baseR, -hw * 0.64],
    [baseR, +hw * 0.64],
    [baseR - 0.008, +hw * 0.80],
    [baseR - 0.032, +hw * 0.94],
    [rimR + (baseR - rimR) * 0.68, +hw * 1.00],
    [rimR + (baseR - rimR) * 0.28, +hw * 0.96],
    [rimR - 0.010, +hw * 0.72],
  ];

  const tyreGroup = new THREE.Group();
  const carcass = lathe(tyreProf, M.rubber);
  carcass.rotation.x = PI / 2;
  tyreGroup.add(nm(name, carcass));

  // 20 pasang blok tapak miring — ujung luar tepat di radius = radius sehingga minY = 0.000
  const lugCount = 20;
  const lugLen = tireW * 0.42;
  const lugW = Math.max(0.034, radius * 0.115);
  const lugRadial = lugH + 0.010;
  const lugCenterR = radius - lugRadial * 0.5 + 0.0002;
  for (let i = 0; i < lugCount; i++) {
    const aL = (i / lugCount) * PI * 2;
    const aR = ((i + 0.5) / lugCount) * PI * 2;
    for (const [side, ang] of [[-1, aL], [1, aR]]) {
      const holder = new THREE.Group();
      holder.rotation.z = ang;
      const lug = rbox(lugW, lugRadial, lugLen, M.rubber, { bevel: 0.005, seg: 1 });
      lug.position.set(0, lugCenterR, side * tireW * 0.21);
      lug.rotation.y = side * 0.28;
      holder.add(nm('tyreTreadLug', lug));
      tyreGroup.add(holder);
    }
  }
  mergeStaticByMaterial(tyreGroup, name, { recursive: true });
  g.add(tyreGroup);

  // Velg baja cekung (lathe) dengan aksen warna bodi / gelap
  const rimProf = [
    [0.04, -hw * 0.30],
    [rimR * 0.72, -hw * 0.30],
    [rimR * 0.88, -hw * 0.62],
    [rimR + 0.008, -hw * 0.74],
    [rimR + 0.008, -hw * 0.66],
    [rimR * 0.92, -hw * 0.52],
    [rimR * 0.92, +hw * 0.52],
    [rimR + 0.008, +hw * 0.66],
    [rimR + 0.008, +hw * 0.74],
    [rimR * 0.88, +hw * 0.62],
    [rimR * 0.72, +hw * 0.30],
    [0.04, +hw * 0.30],
  ];
  const rim = lathe(rimProf, mats.rim);
  rim.rotation.x = PI / 2;
  g.add(nm('wheelRim', rim));

  // Hub & 8 baut roda segi-6
  const hubGroup = new THREE.Group();
  const hub = cyl(rimR * 0.42, rimR * 0.46, tireW * 0.84, M.darkSteel, 28);
  hub.rotation.x = PI / 2;
  hubGroup.add(nm('wheelHub', hub));
  const cap = cyl(rimR * 0.26, rimR * 0.30, tireW * 0.94, M.castIron, 24);
  cap.rotation.x = PI / 2;
  hubGroup.add(nm('wheelCap', cap));
  const boltR = rimR * 0.60;
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * PI * 2;
    const bolt = cyl(0.011, 0.011, tireW * 0.72, M.steel, facets(6));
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

// Profil pelat melengkung spakbor di atas roda depan.
function buildFrontArch(cx, cy, r, width, startDeg, endDeg, mat) {
  const th = 0.028;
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
  const m = extrude(s, width, mat, { bevel: 0.006, curveSegments: 6, bevelSegments: 1 });
  m.geometry.translate(0, 0, -width * 0.5);
  return m;
}

export function buildChassis(root, spec, mats) {
  const halfWB = spec.wheelbase * 0.5;
  const frontR = spec.frontWheelR;
  const rearR = spec.rearWheelR;
  const halfW = spec.overallWidth * 0.5;

  // Lebar posisi Z roda depan (tunggal atau ganda pada 7 Ton)
  const frontWheelZs = [];
  if (spec.dualFront) {
    const outerZ = halfW - spec.frontTireW * 0.5;
    const innerZ = outerZ - spec.frontTireW - 0.03;
    frontWheelZs.push(outerZ, innerZ);
  } else {
    frontWheelZs.push(halfW - spec.frontTireW * 0.5);
  }
  const frontInnerFaceZ = frontWheelZs[frontWheelZs.length - 1] - spec.frontTireW * 0.5;

  // Posisi Z roda kemudi belakang — tetap aman dalam lebar bodi & bebas saat belok ±75°
  const bodyW = spec.dualFront ? 1.44 : spec.overallWidth * 0.92;
  const halfBodyW = bodyW * 0.5;
  const rearWheelZ = halfBodyW - spec.rearTireW * 0.5 - 0.02;
  const rearSweepR = Math.hypot(rearR, spec.rearTireW * 0.5) + 0.03; // jarak aman belok ±75°

  const chassisGroup = pivot('mainChassis', 0, 0, 0);
  root.add(chassisGroup);
  const staticGroup = new THREE.Group();
  chassisGroup.add(staticGroup);

  const bellyY = Math.max(0.24, rearR * 0.68);
  const deckY = Math.max(0.56, frontR * 1.42);
  const frontBodyX = halfWB + 0.08;
  const rearArchFrontX = -halfWB + rearSweepR + 0.02;
  const rearArchBackX = -halfWB - rearSweepR - 0.02;
  const cwEndX = spec.rearEndX;

  // === 1. GARDAN DEPAN & POROS KEMUDI BELAKANG ===
  const frontAxleLen = frontWheelZs[0] * 2.0 - 0.06;
  const frontAxle = cyl(0.085, 0.085, frontAxleLen, M.castIron);
  frontAxle.rotation.x = PI / 2;
  staticGroup.add(at(nm('frontAxleHousing', frontAxle), halfWB, frontR, 0));
  const frontDiff = cyl(0.16, 0.16, 0.28, M.castIron);
  frontDiff.rotation.z = PI / 2;
  staticGroup.add(at(nm('frontDifferential', frontDiff), halfWB, frontR, 0));

  // Poros kemudi belakang (steer axle beam di antara dua knuckle)
  const rearBeamLen = Math.max(0.32, (rearWheelZ - spec.rearTireW * 0.5 - 0.04) * 2);
  staticGroup.add(at(nm('rearSteerAxle', rbox(0.18, 0.14, rearBeamLen, M.castIron, BEVEL_PRESET.castIron)),
    -halfWB, rearR, 0));
  // Silinder kemudi melintang di poros belakang
  const steerCyl = cyl(0.042, 0.042, rearBeamLen * 0.84, M.darkSteel);
  steerCyl.rotation.x = PI / 2;
  staticGroup.add(at(nm('rearSteerCylinder', steerCyl), -halfWB + 0.12, rearR, 0));

  // === 2. SASIS UTAMA, DEK PIJAKAN & SPAKBOR DEPAN ===
  // Pelat dasar sasis tengah (bebas ruang roda depan & bebas sapuan belok roda belakang ±75°)
  const frontWellBackX = halfWB - frontR - 0.05;
  const midLen = Math.max(0.45, frontWellBackX - rearArchFrontX);
  const midCx = (frontWellBackX + rearArchFrontX) * 0.5;
  staticGroup.add(at(nm('chassisUnderbody', rbox(midLen, deckY - bellyY, bodyW * 0.86, M.darkSteel, BEVEL_PRESET.structural)),
    midCx, (deckY + bellyY) * 0.5, 0));

  // Rangka depan sempit yang masuk bersih di antara sepasang roda depan (R-COLL-03)
  const frontNoseW = Math.min(bodyW * 0.86, frontInnerFaceZ * 2 - 0.08);
  const noseLen = Math.max(0.24, frontBodyX - frontWellBackX + 0.04);
  const noseCx = (frontBodyX + frontWellBackX) * 0.5;
  staticGroup.add(at(nm('chassisFrontFrame', rbox(noseLen, deckY - bellyY, frontNoseW, M.darkSteel, BEVEL_PRESET.structural)),
    noseCx, (deckY + bellyY) * 0.5, 0));

  // Panel samping warna bodi (kiri & kanan, di antara roda depan & ruang belok belakang)
  const sideX0 = rearArchFrontX + 0.02;
  const sideX1 = frontWellBackX;
  const sideLen = Math.max(0.55, sideX1 - sideX0);
  const sideCx = (sideX0 + sideX1) * 0.5;
  const sideH = deckY - bellyY + 0.24;
  for (const s of [-1, 1]) {
    staticGroup.add(at(nm('chassisSidePanel', rbox(sideLen, sideH, 0.12, mats.body, BEVEL_PRESET.plate)),
      sideCx, bellyY + sideH * 0.5 + 0.02, s * (halfBodyW - 0.06)));
    // Pijakan kaki naik operator (step recess)
    staticGroup.add(at(nm('entryStep', rbox(0.34, 0.04, 0.16, M.grating, { bevel: 0.004, seg: 1 })),
      sideCx + 0.06, bellyY + 0.14, s * (halfBodyW - 0.04)));
  }

  // Dek pijakan operator (lantai datar anti-selip, lebar aman dari ban depan)
  const floorX0 = rearArchFrontX + 0.06;
  const floorX1 = halfWB - 0.06;
  const floorW = Math.min(bodyW * 0.78, frontInnerFaceZ * 2 - 0.08);
  staticGroup.add(at(nm('operatorFloor', rbox(floorX1 - floorX0, 0.06, floorW, M.darkSteel, BEVEL_PRESET.plate)),
    (floorX0 + floorX1) * 0.5, deckY + 0.03, 0));

  // Spakbor lengkung di atas roda depan + dinding penahan lumpur
  const fenderW = spec.dualFront ? spec.frontTireW * 2 + 0.05 : spec.frontTireW * 0.96;
  const fenderZ = spec.dualFront ? (frontWheelZs[0] + frontWheelZs[1]) * 0.5 : frontWheelZs[0];
  for (const s of [-1, 1]) {
    staticGroup.add(at(nm('frontFender', buildFrontArch(halfWB, frontR, frontR + 0.065, fenderW, 35, 148, M.darkSteel)),
      0, 0, s * fenderZ));
  }

  // Pelat depan bawah penopang rumah poros engsel mast (cowl depan)
  const cowlW = Math.min(bodyW * 0.88, frontInnerFaceZ * 2 - 0.04);
  staticGroup.add(at(nm('frontCowl', rbox(0.42, 0.62, cowlW, M.darkSteel, BEVEL_PRESET.structural)),
    halfWB - 0.14, deckY + 0.30, 0));

  // === 3. PEMBERAT BELAKANG MELENGKUNG (counterweight, -X) ===
  // Duduk di belakang ruang belok roda belakang (x <= rearArchBackX) dan melengkung ke atas di atas roda belakang
  const cwTopY = deckY + 0.64; // ~ 1.24 m (5 ton)
  const cwBotY = bellyY + 0.04;
  const cwUpperBotY = rearR * 2 + 0.07; // aman di atas ban belakang saat belok ±75°!

  // Bagian ekor penuh (belakang roda belakang, x dari rearArchBackX sampai cwEndX — bebas sapuan ±75°)
  const cwTailXFront = Math.min(rearArchBackX, -halfWB - rearR - 0.05);
  const cwShape = new THREE.Shape();
  cwShape.moveTo(cwTailXFront, -halfBodyW);
  cwShape.lineTo(cwEndX + 0.24, -halfBodyW);
  cwShape.quadraticCurveTo(cwEndX, -halfBodyW * 0.82, cwEndX, 0);
  cwShape.quadraticCurveTo(cwEndX, +halfBodyW * 0.82, cwEndX + 0.24, +halfBodyW);
  cwShape.lineTo(cwTailXFront, +halfBodyW);
  cwShape.closePath();

  const cwTailH = cwTopY - cwBotY;
  const cwTail = extrude(cwShape, cwTailH, mats.body, { bevel: 0.025, curveSegments: 12, bevelSegments: 2 });
  cwTail.geometry.rotateX(PI / 2);
  cwTail.geometry.translate(0, cwTopY, 0);
  staticGroup.add(nm('counterweight', cwTail));

  // Bagian atas counterweight yang membungkus di atas lengkung roda belakang (y > rearR*2 + 0.07)
  const cwArchLen = rearArchFrontX - cwTailXFront + 0.14;
  const cwArchCx = (rearArchFrontX + cwTailXFront) * 0.5;
  const cwUpperH = Math.max(0.24, cwTopY - cwUpperBotY);
  staticGroup.add(at(nm('counterweightArch', rbox(cwArchLen, cwUpperH, bodyW, mats.body, BEVEL_PRESET.structural)),
    cwArchCx, cwUpperBotY + cwUpperH * 0.5, 0));

  // Ceruk kisi radiator belakang & pin tarik (tow pin)
  const grilleH = cwTailH * 0.38;
  const grilleY = cwTopY - grilleH * 0.5 - 0.14;
  staticGroup.add(at(nm('radiatorRecess', rbox(0.08, grilleH, bodyW * 0.44, M.darkSteel, BEVEL_PRESET.plate)),
    cwEndX + 0.03, grilleY, 0));
  for (let i = 0; i < 4; i++) {
    const ly = grilleY - grilleH * 0.34 + (i / 3) * grilleH * 0.68;
    staticGroup.add(at(nm('radiatorLouver', rbox(0.04, 0.022, bodyW * 0.38, M.castIron, { bevel: 0.003, seg: 1 })),
      cwEndX + 0.005, ly, 0));
  }
  // Pin tarik belakang (tow pin)
  staticGroup.add(at(nm('towPinHousing', rbox(0.10, 0.14, 0.16, M.darkSteel, BEVEL_PRESET.steel)),
    cwEndX + 0.04, cwBotY + 0.22, 0));
  staticGroup.add(at(nm('towPin', cyl(0.022, 0.022, 0.20, M.steel)), cwEndX + 0.02, cwBotY + 0.24, 0));

  // Lampu belakang kombinasi di sudut counterweight
  for (const s of [-1, 1]) {
    staticGroup.add(at(nm('rearLampHousing', rbox(0.06, 0.10, 0.16, M.darkSteel, BEVEL_PRESET.plate)),
      cwEndX + 0.12, cwTopY - 0.12, s * (halfBodyW * 0.66)));
    chassisGroup.add(at(nm('rearTailLamp', rbox(0.025, 0.065, 0.12, mats.taillamp, { bevel: 0.003, seg: 1 })),
      cwEndX + 0.09, cwTopY - 0.12, s * (halfBodyW * 0.66)));
  }

  mergeStaticByMaterial(staticGroup, 'mainChassis', { recursive: true });

  // === 5. RODA DEPAN (TUNGGAL ATAU GANDA) & RODA KEMUDI BELAKANG (±75°) ===
  const frontWheelNodes = [];
  for (const s of [-1, 1]) {
    for (const wz of frontWheelZs) {
      const w = at(buildPneumaticWheel(frontR, spec.frontTireW, mats, 'frontWheels'), halfWB, frontR, s * wz);
      chassisGroup.add(w);
      frontWheelNodes.push(w);
    }
  }

  const rearSteerPivots = [];
  const rearWheelNodes = [];
  for (const s of [-1, 1]) {
    const steerPiv = pivot(`rearSteerPivot${s < 0 ? 'L' : 'R'}`, -halfWB, rearR, s * rearWheelZ);
    // Kingpin knuckle visual
    const knuckle = cyl(0.036, 0.036, rearR * 0.82, M.castIron, 16);
    steerPiv.add(nm('steerKnuckle', knuckle));
    const w = buildPneumaticWheel(rearR, spec.rearTireW, mats, 'rearWheels');
    steerPiv.add(w);
    chassisGroup.add(steerPiv);
    rearSteerPivots.push(steerPiv);
    rearWheelNodes.push(w);
  }

  // Kemudi roda belakang (Ackermann sederhana, ±75°)
  const setRearSteer = (deg) => {
    const rad = THREE.MathUtils.degToRad(deg);
    for (const p of rearSteerPivots) p.rotation.y = rad;
  };

  // Putar roda depan & belakang dengan rasio jari-jari sinkron
  const radiusRatio = frontR / rearR;
  const setWheelRoll = (deg) => {
    const frontRad = -THREE.MathUtils.degToRad(deg);
    const rearRad = frontRad * radiusRatio;
    for (const w of frontWheelNodes) w.rotation.z = frontRad;
    for (const w of rearWheelNodes) w.rotation.z = rearRad;
  };

  return {
    chassisGroup,
    frontWheelNodes,
    rearWheelNodes,
    rearSteerPivots,
    setRearSteer,
    setWheelRoll,
    deckY,
    cwTopY,
    cwUpperBotY,
    cwEndX,
    cwTailXFront,
    rearArchFrontX,
    frontWellBackX,
    cowlHalfW: cowlW * 0.5,
    bodyW,
    halfBodyW,
    frontInnerFaceZ,
    dashX: halfWB - 0.22,
  };
}
