// Submodul kap mesin berprofil (engineHood), jok operator ergonomis (operatorSeat) & kontrol kokpit.
// Sumber: 📐 spek/forklift.md (Toyota 8FD50N / Hyster H5.0FT, R-SMOOTH-01, R-COLL-03).
import * as THREE from 'three';
import { M } from '../../../core/materials.js';
import {
  rbox,
  cyl,
  extrude,
  pipeBetween,
  BEVEL_PRESET,
  at,
  nm,
  pivot,
  mergeStaticByMaterial,
} from '../../../core/helpers.js';

const PI = Math.PI;

// Bangun kap mesin industri berprofil landai + kisi ventilasi samping + dek pijakan cekung.
function buildEngineHood(parent, spec, mats, info) {
  const { deckY, cwTopY, cwUpperBotY, bodyW, rearArchFrontX, cwTailXFront, seatX, hoodDeckY } = info;
  const hoodGroup = pivot('engineHood', 0, 0, 0);
  parent.add(hoodGroup);

  const hoodRearX = cwTailXFront + 0.14;
  const hoodFrontX = seatX + 0.30;
  const hoodW = Math.min(bodyW * 0.64, info.frontInnerFaceZ * 2 - 0.06);
  const halfHoodW = hoodW * 0.5;
  const slopeStartX = seatX - 0.30;
  const wheelClearX = rearArchFrontX + 0.02;
  const floorTopY = deckY + 0.05;

  // Profil samping kap mesin (extrude di sumbu Z):
  // - Bagian belakang (x < wheelClearX) tetap di atas cwUpperBotY agar aman saat roda belakang belok ±75°.
  // - Bagian atas melandai mulus dari puncak counterweight (cwTopY) turun ke dek jok (hoodDeckY).
  // - Bagian depan merosot miring ke dek pijakan kaki operator (footwell) dengan ruang tumit lega.
  const hoodShape = new THREE.Shape();
  hoodShape.moveTo(hoodRearX, cwUpperBotY + 0.01);
  hoodShape.lineTo(wheelClearX, cwUpperBotY + 0.01);
  hoodShape.lineTo(wheelClearX + 0.05, floorTopY);
  hoodShape.lineTo(hoodFrontX + 0.05, floorTopY);
  hoodShape.lineTo(hoodFrontX - 0.04, hoodDeckY - 0.03);
  hoodShape.quadraticCurveTo(hoodFrontX - 0.06, hoodDeckY, hoodFrontX - 0.12, hoodDeckY);
  hoodShape.lineTo(slopeStartX, hoodDeckY);
  hoodShape.quadraticCurveTo(
    (slopeStartX + hoodRearX) * 0.5,
    (hoodDeckY + cwTopY) * 0.5 + 0.05,
    hoodRearX,
    cwTopY + 0.015
  );
  hoodShape.closePath();

  const mainHood = extrude(hoodShape, hoodW, M.darkSteel, {
    bevel: 0.020,
    curveSegments: 10,
    bevelSegments: 2,
  });
  mainHood.geometry.translate(0, 0, -halfHoodW);
  hoodGroup.add(nm('engineHoodBody', mainHood));

  // Pipi samping kap mesin warna bodi (side fairing) agar menyatu mulus dengan sasis & counterweight
  const cheekLen = Math.max(0.45, hoodFrontX - wheelClearX - 0.06);
  const cheekCx = (wheelClearX + hoodFrontX) * 0.5;
  const cheekH = Math.max(0.22, hoodDeckY - floorTopY - 0.06);
  for (const s of [-1, 1]) {
    const zSide = s * (halfHoodW + 0.022);
    hoodGroup.add(at(
      nm('engineHoodCheek', rbox(cheekLen, cheekH, 0.036, mats.body, BEVEL_PRESET.plate)),
      cheekCx, floorTopY + cheekH * 0.5 + 0.02, zSide
    ));
    // Ceruk ventilasi samping + 5 kisi louver pendingin mesin
    const ventLen = Math.min(0.36, cheekLen * 0.62);
    const ventH = Math.min(0.18, cheekH * 0.68);
    const ventCx = cheekCx - 0.02;
    const ventCy = floorTopY + cheekH * 0.52 + 0.02;
    hoodGroup.add(at(
      nm('engineHoodVentRecess', rbox(ventLen, ventH, 0.016, M.castIron, { bevel: 0.003, seg: 1 })),
      ventCx, ventCy, zSide + s * 0.014
    ));
    for (let i = 0; i < 5; i++) {
      const ly = ventCy - ventH * 0.34 + (i / 4) * ventH * 0.68;
      const louver = rbox(ventLen - 0.03, 0.014, 0.016, M.darkSteel, { bevel: 0.002, seg: 1 });
      louver.position.set(ventCx, ly, zSide + s * 0.020);
      louver.rotation.x = s * 0.25;
      hoodGroup.add(nm('engineHoodLouver', louver));
    }
    // Kait pelepas kap mesin (hood latch) di sisi belakang
    hoodGroup.add(at(
      nm('engineHoodLatch', rbox(0.06, 0.032, 0.022, M.steel, { bevel: 0.003, seg: 1 })),
      slopeStartX + 0.08, hoodDeckY - 0.06, zSide + s * 0.014
    ));
  }

  // Bibir transisi atas kap belakang ke counterweight + karpet karet anti-selip di dek pijakan
  const matX0 = hoodFrontX + 0.06;
  const matX1 = info.dashX - 0.14;
  if (matX1 - matX0 > 0.12) {
    const matW = Math.min(bodyW * 0.62, info.frontInnerFaceZ * 2 - 0.12);
    hoodGroup.add(at(
      nm('footwellMat', rbox(matX1 - matX0, 0.014, matW, M.rubber, { bevel: 0.003, seg: 1 })),
      (matX0 + matX1) * 0.5, floorTopY + 0.012, 0
    ));
  }

  mergeStaticByMaterial(hoodGroup, 'engineHood', { recursive: true });
}

// Bangun jok operator ergonomis (suspensi akordeon, dudukan berkontur + bolster samping,
// sandaran miring berkontur + bolster, sandaran tangan, sandaran kepala & sabuk pengaman oranye).
function buildOperatorSeat(parent, mats, info) {
  const { seatX, hoodDeckY } = info;
  const seatGroup = pivot('operatorSeat', seatX, hoodDeckY + 0.02, 0);
  parent.add(seatGroup);

  const seatMat = mats.seatVinyl;
  const beltMat = mats.seatBelt;

  // 1. Rel geser baja + dudukan suspensi akordeon (pedestal)
  for (const s of [-1, 1]) {
    seatGroup.add(at(
      nm('seatSlideRail', rbox(0.36, 0.024, 0.032, M.steel, { bevel: 0.003, seg: 1 })),
      0, 0.012, s * 0.15
    ));
  }
  // 3 lipatan karet pelindung suspensi (accordion boot)
  for (let i = 0; i < 3; i++) {
    const py = 0.034 + i * 0.028;
    const shrink = i % 2 === 0 ? 0 : 0.022;
    seatGroup.add(at(
      nm('seatSuspensionBoot', rbox(0.30 - shrink, 0.026, 0.30 - shrink, M.rubber, { bevel: 0.006, seg: 1 })),
      -0.01, py, 0
    ));
  }
  // Pelat dasar rangka jok + kenop pengatur berat badan di depan
  const panY = 0.11;
  seatGroup.add(at(
    nm('seatBasePlate', rbox(0.38, 0.022, 0.38, M.darkSteel, BEVEL_PRESET.plate)),
    0.01, panY, 0
  ));
  const weightKnob = cyl(0.022, 0.020, 0.04, M.rubber, 14);
  weightKnob.rotation.z = PI / 2;
  seatGroup.add(at(nm('seatAdjustKnob', weightKnob), 0.19, 0.065, 0));

  // 2. Bantalan dudukan berkontur (contoured seat cushion + waterfall front + side thigh bolsters)
  const cushShape = new THREE.Shape();
  cushShape.moveTo(-0.20, 0.0);
  cushShape.lineTo(0.20, 0.012);
  cushShape.quadraticCurveTo(0.245, 0.020, 0.245, 0.055);
  cushShape.quadraticCurveTo(0.240, 0.088, 0.18, 0.088);
  cushShape.lineTo(-0.17, 0.072);
  cushShape.quadraticCurveTo(-0.21, 0.068, -0.21, 0.030);
  cushShape.closePath();

  const cushion = extrude(cushShape, 0.36, seatMat, {
    bevel: 0.018,
    curveSegments: 10,
    bevelSegments: 2,
  });
  cushion.geometry.translate(0, 0, -0.18);
  cushion.position.set(0.01, panY + 0.012, 0);
  seatGroup.add(nm('operatorSeatCushion', cushion));

  // Bolster samping paha kiri & kanan (memberi siluet kursi bucket industri yang jelas)
  for (const s of [-1, 1]) {
    const bolster = rbox(0.41, 0.095, 0.075, seatMat, { bevel: 0.026, seg: 2 });
    bolster.position.set(0.01, panY + 0.068, s * 0.205);
    bolster.rotation.z = -0.05;
    seatGroup.add(nm('seatThighBolster', bolster));
  }

  // 3. Sandaran punggung berkontur miring 12° (reclined backrest + side bolsters + cangkang belakang)
  const backPivot = new THREE.Group();
  backPivot.position.set(-0.18, panY + 0.075, 0);
  backPivot.rotation.z = THREE.MathUtils.degToRad(12); // miring nyaman ke belakang (-X)
  seatGroup.add(backPivot);

  // Profil lengkung lumbar sandaran punggung
  const backShape = new THREE.Shape();
  backShape.moveTo(-0.045, 0.0);
  backShape.lineTo(0.035, 0.0);
  backShape.quadraticCurveTo(0.062, 0.15, 0.042, 0.32);
  backShape.quadraticCurveTo(0.032, 0.44, 0.015, 0.48);
  backShape.lineTo(-0.042, 0.48);
  backShape.quadraticCurveTo(-0.058, 0.24, -0.045, 0.0);
  backShape.closePath();

  const backCore = extrude(backShape, 0.34, seatMat, {
    bevel: 0.018,
    curveSegments: 10,
    bevelSegments: 2,
  });
  backCore.geometry.translate(0, 0, -0.17);
  backPivot.add(nm('operatorSeatBack', backCore));

  // Cangkang plastik/baja belakang + kantong dokumen
  backPivot.add(at(
    nm('seatBackShell', rbox(0.028, 0.44, 0.36, M.darkSteel, BEVEL_PRESET.plate)),
    -0.052, 0.24, 0
  ));
  backPivot.add(at(
    nm('seatDocPouch', rbox(0.026, 0.18, 0.24, M.rubber, { bevel: 0.008, seg: 1 })),
    -0.070, 0.22, 0
  ));

  // Bolster samping punggung kiri & kanan (menjepit ergonomis ke depan)
  for (const s of [-1, 1]) {
    const sideB = rbox(0.095, 0.46, 0.072, seatMat, { bevel: 0.024, seg: 2 });
    sideB.position.set(0.018, 0.24, s * 0.198);
    sideB.rotation.y = -s * 0.22;
    backPivot.add(nm('seatBackBolster', sideB));
  }

  // 4. Sandaran kepala (headrest) di atas 2 batang penyangga baja
  for (const s of [-1, 1]) {
    backPivot.add(at(
      nm('headrestPost', cyl(0.010, 0.010, 0.10, M.steel, 12)),
      -0.01, 0.51, s * 0.075
    ));
  }
  const headrest = rbox(0.085, 0.145, 0.24, seatMat, { bevel: 0.028, seg: 2 });
  headrest.position.set(0.005, 0.595, 0);
  headrest.rotation.z = THREE.MathUtils.degToRad(-8);
  backPivot.add(nm('seatHeadrest', headrest));

  // 5. Sandaran tangan / penahan pinggul samping kiri & kanan (armrests / hip restraints)
  for (const s of [-1, 1]) {
    const az = s * 0.258;
    // Braket baja melengkung dari pelat jok ke sandaran tangan
    seatGroup.add(pipeBetween(
      new THREE.Vector3(-0.10, panY + 0.02, s * 0.18),
      new THREE.Vector3(-0.12, panY + 0.22, az),
      0.013,
      M.darkSteel,
      'armrestBracket'
    ));
    seatGroup.add(pipeBetween(
      new THREE.Vector3(0.08, panY + 0.02, s * 0.18),
      new THREE.Vector3(0.10, panY + 0.22, az),
      0.013,
      M.darkSteel,
      'armrestBracket'
    ));
    // Bantalan sandaran tangan
    const armPad = rbox(0.30, 0.044, 0.062, seatMat, { bevel: 0.016, seg: 2 });
    armPad.position.set(-0.01, panY + 0.238, az);
    armPad.rotation.z = -0.05;
    seatGroup.add(nm('seatArmrest', armPad));
  }

  // 6. Sabuk pengaman oranye visibilitas tinggi (retractor + strap + buckle)
  seatGroup.add(at(
    nm('seatBeltRetractor', rbox(0.06, 0.08, 0.05, M.darkSteel, { bevel: 0.006, seg: 1 })),
    -0.14, panY + 0.09, -0.23
  ));
  seatGroup.add(at(
    nm('seatBeltStrap', rbox(0.048, 0.010, 0.42, beltMat, { bevel: 0.002, seg: 1 })),
    0.02, panY + 0.112, 0
  ));
  seatGroup.add(at(
    nm('seatBeltBuckle', rbox(0.052, 0.042, 0.032, beltMat, { bevel: 0.005, seg: 1 })),
    -0.02, panY + 0.105, 0.225
  ));

  mergeStaticByMaterial(seatGroup, 'operatorSeat', { recursive: true });
}

// Bangun konsol kemudi miring, roda setir + spinner knob, panel instrumen, pedal kaki & 3 tuas hidrolik.
function buildCockpitControls(parent, mats, info) {
  const { deckY, dashX } = info;
  const ctrlGroup = pivot('cockpitControls', 0, 0, 0);
  parent.add(ctrlGroup);

  const floorTopY = deckY + 0.05;

  // 1. Konsol dasbor miring ke arah operator + panel instrumen LCD
  const dashShape = new THREE.Shape();
  dashShape.moveTo(dashX + 0.12, floorTopY);
  dashShape.lineTo(dashX + 0.12, deckY + 0.62);
  dashShape.lineTo(dashX - 0.10, deckY + 0.66);
  dashShape.lineTo(dashX - 0.18, deckY + 0.56);
  dashShape.lineTo(dashX - 0.12, floorTopY);
  dashShape.closePath();

  const dashBody = extrude(dashShape, 0.36, M.darkSteel, {
    bevel: 0.014,
    curveSegments: 6,
    bevelSegments: 2,
  });
  dashBody.geometry.translate(0, 0, -0.18);
  ctrlGroup.add(nm('steeringConsole', dashBody));

  // Panel instrumen / layar indikator menghadap operator
  const gaugePanel = rbox(0.024, 0.11, 0.22, M.castIron, { bevel: 0.004, seg: 1 });
  gaugePanel.position.set(dashX - 0.145, deckY + 0.60, 0);
  gaugePanel.rotation.z = THREE.MathUtils.degToRad(-28);
  ctrlGroup.add(nm('instrumentPanel', gaugePanel));

  // 2. Kolom setir miring + roda setir 3-palang + kenop putar (spinner knob)
  const colBot = new THREE.Vector3(dashX - 0.05, deckY + 0.58, 0);
  const colTop = new THREE.Vector3(dashX - 0.26, deckY + 0.91, 0);
  ctrlGroup.add(pipeBetween(colBot, colTop, 0.028, M.darkSteel, 'steeringColumn'));

  const wheelHub = new THREE.Group();
  wheelHub.position.copy(colTop);
  // Sumbu lokal +Y hub sejajar arah kolom setir (mengarah ke operator)
  const colDir = new THREE.Vector3().subVectors(colTop, colBot).normalize();
  wheelHub.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), colDir);
  ctrlGroup.add(wheelHub);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.017, 12, 28), M.rubber);
  rim.rotation.x = PI / 2;
  wheelHub.add(nm('steeringWheel', rim));
  wheelHub.add(nm('steeringCenterCap', cyl(0.042, 0.046, 0.036, M.darkSteel, 18)));

  // 3 palang setir
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * PI * 2 + PI * 0.5;
    wheelHub.add(pipeBetween(
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(Math.cos(a) * 0.145, 0, Math.sin(a) * 0.145),
      0.011,
      M.darkSteel,
      'steeringSpoke'
    ));
  }
  // Spinner knob forklift klasik di tepi kiri atas setir
  wheelHub.add(at(nm('steeringSpinnerKnob', cyl(0.018, 0.014, 0.048, M.rubber, 14)), 0.11, 0.03, -0.095));

  // 3. Pedal kaki (inching, rem, gas) di lantai footwell menghadap operator
  const pedalConfigs = [
    { z: -0.14, w: 0.075, h: 0.095 }, // inching
    { z:  0.00, w: 0.085, h: 0.095 }, // brake
    { z:  0.14, w: 0.055, h: 0.135 }, // accelerator
  ];
  for (const pd of pedalConfigs) {
    ctrlGroup.add(pipeBetween(
      new THREE.Vector3(dashX - 0.10, floorTopY + 0.01, pd.z),
      new THREE.Vector3(dashX - 0.19, floorTopY + 0.11, pd.z),
      0.009,
      M.steel,
      'floorPedals'
    ));
    const pad = rbox(0.018, pd.h, pd.w, M.rubber, { bevel: 0.003, seg: 1 });
    pad.position.set(dashX - 0.20, floorTopY + 0.12, pd.z);
    pad.rotation.z = THREE.MathUtils.degToRad(-38);
    ctrlGroup.add(nm('floorPedals', pad));
  }

  // 4. Konsol & 3 tuas hidrolik (lift, tilt, fork spread) di sisi kanan dasbor
  ctrlGroup.add(at(
    nm('hydraulicValvePod', rbox(0.18, 0.20, 0.22, M.darkSteel, BEVEL_PRESET.plate)),
    dashX - 0.08, deckY + 0.50, 0.24
  ));
  for (let i = 0; i < 3; i++) {
    const lz = 0.17 + i * 0.068;
    const lxBot = dashX - 0.08;
    const lxTop = dashX - 0.17 - i * 0.012;
    ctrlGroup.add(at(nm('leverBoot', cyl(0.014, 0.022, 0.036, M.rubber, 12)), lxBot, deckY + 0.61, lz));
    ctrlGroup.add(pipeBetween(
      new THREE.Vector3(lxBot, deckY + 0.61, lz),
      new THREE.Vector3(lxTop, deckY + 0.83, lz),
      0.007,
      M.steel,
      'hydraulicLever'
    ));
    ctrlGroup.add(at(nm('leverKnob', cyl(0.017, 0.013, 0.044, M.rubber, 14)), lxTop, deckY + 0.845, lz));
  }

  // 5. Tuas rem tangan (parking brake) di sisi kiri dasbor
  ctrlGroup.add(pipeBetween(
    new THREE.Vector3(dashX - 0.08, deckY + 0.52, -0.22),
    new THREE.Vector3(dashX - 0.18, deckY + 0.72, -0.22),
    0.010,
    M.darkSteel,
    'parkingBrake'
  ));
  ctrlGroup.add(at(nm('parkingBrakeGrip', cyl(0.015, 0.014, 0.06, M.rubber, 12)), dashX - 0.19, deckY + 0.74, -0.22));

  mergeStaticByMaterial(ctrlGroup, 'cockpitControls', { recursive: true });
}

export function buildCockpit(parent, spec, mats, chassisInfo) {
  const halfWB = spec.wheelbase * 0.5;
  const dashX = halfWB - 0.22;
  // Posisi X jok proporsional terhadap wheelbase agar jarak ke setir 0,48–0,55 m pada semua preset
  const seatOffset = spec.wheelbase <= 1.85 ? 0.72 : (spec.wheelbase <= 2.20 ? 0.80 : 0.82);
  const seatX = dashX - seatOffset;
  const hoodDeckY = Math.max(chassisInfo.deckY + 0.34, spec.rearWheelR * 2 + 0.09);

  const info = { ...chassisInfo, dashX, seatX, hoodDeckY };
  buildEngineHood(parent, spec, mats, info);
  buildOperatorSeat(parent, mats, info);
  buildCockpitControls(parent, mats, info);

  return { seatX, hoodDeckY };
}
