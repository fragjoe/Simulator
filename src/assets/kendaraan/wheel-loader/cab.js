// Submodul kabin ROPS kaca penuh turun rendah, kaca samping trapesium rapat pilar A,
// atap berprofil, pegangan di pilar baja, AC & strobo terpisah, serta tangga rapi bebas tangki.
// Sumber: 📐 spek/wheel-loader.md (CAT 950 / Komatsu WA380-8, R-ART-01, R-DETAIL-01, R-MATE-01, R-COLL-03).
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

export function buildCab(rearGroup, spec, mats, chassisInfo) {
  const cabGroup = pivot('loaderCab', 0, 0, 0);
  rearGroup.add(cabGroup);

  const cabStatic = new THREE.Group();
  cabGroup.add(cabStatic);

  const deckY = chassisInfo.frameY + 0.64; // ~1,53 m standar
  const cabTopY = spec.cabTopY;            // 3,45 m standar / 3,20 m kompak
  const cabH = cabTopY - deckY;
  const cabX0 = chassisInfo.hoodXFront + 0.02; // -1,04 m (menempel kap mesin)
  const cabX1 = 0.24;                          // tepat di atas/belakang engsel tengah
  const cabLen = cabX1 - cabX0;
  const cabCx = (cabX0 + cabX1) * 0.5;
  const cabW = spec.preset === 'kompakGudang' ? 1.38 : 1.52;
  const halfW = cabW * 0.5;
  const roofH = 0.14;
  const roofY = cabTopY - roofH * 0.5;
  // Garis bawah kaca rendah (24 cm di atas lantai) khas wheel loader modern agar pandang roda & bucket luas (📐 CAT 950)
  const waistY = deckY + 0.24;
  const roofBotY = cabTopY - roofH;

  // === 1. LANTAI PLATFORM & DINDING BAWAH RENDAH RAMPING (tanpa sabuk kotak kaku) ===
  cabStatic.add(at(nm('cabPlatform', rbox(cabLen + 0.16, 0.10, cabW + 0.20, M.darkSteel, BEVEL_PRESET.structural)),
    cabCx - 0.04, deckY - 0.04, 0));

  const lowerShape = new THREE.Shape();
  lowerShape.moveTo(cabX0, deckY);
  lowerShape.lineTo(cabX1 + 0.02, deckY);
  lowerShape.lineTo(cabX1, waistY);
  lowerShape.lineTo(cabX0, waistY);
  lowerShape.closePath();
  const lowerMesh = extrude(lowerShape, cabW, M.darkSteel, { bevel: 0.014, curveSegments: 4, bevelSegments: 1 });
  lowerMesh.geometry.translate(0, 0, -halfW);
  cabStatic.add(nm('cabLowerBody', lowerMesh));

  // === 2. RANGKA ROPS (4 PILAR SUDUT + HEADER KACA + ATAP BERPROFIL AERODINAMIS) ===
  const aBotX = cabX1 - 0.04;
  const aTopX = cabX1 - 0.16; // pilar A miring ke belakang mengikuti profil kaca penuh
  const bBotX = cabX0 + 0.04;
  const bTopX = cabX0 + 0.06;
  const doorSplitX = cabCx + 0.14;
  const pillarR = 0.040;
  for (const s of [-1, 1]) {
    const zP = s * (halfW - 0.045);
    // Pilar A depan (miring dari dasar rendah ke atap)
    cabStatic.add(pipeBetween(
      new THREE.Vector3(aBotX, waistY - 0.02, zP),
      new THREE.Vector3(aTopX, roofBotY + 0.02, zP),
      pillarR,
      M.darkSteel,
      'cabRopsPillarA'
    ));
    // Pilar B belakang
    cabStatic.add(pipeBetween(
      new THREE.Vector3(bBotX, waistY - 0.02, zP),
      new THREE.Vector3(bTopX, roofBotY + 0.02, zP),
      pillarR * 1.08,
      M.darkSteel,
      'cabRopsPillarB'
    ));
    // Kusen atas & bawah samping
    cabStatic.add(pipeBetween(
      new THREE.Vector3(bTopX, roofBotY, zP),
      new THREE.Vector3(aTopX, roofBotY, zP),
      0.030,
      M.darkSteel,
      'cabWindowFrame'
    ));
    cabStatic.add(pipeBetween(
      new THREE.Vector3(bBotX, waistY + 0.01, zP),
      new THREE.Vector3(aBotX, waistY + 0.01, zP),
      0.024,
      M.rubber,
      'cabWindowGasket'
    ));
    // Tiang bingkai pintu penuh + gagang pintu & 2 engsel pintu (R-ART-01)
    cabStatic.add(pipeBetween(
      new THREE.Vector3(doorSplitX, deckY + 0.04, zP),
      new THREE.Vector3(doorSplitX - 0.03, roofBotY, zP),
      0.024,
      M.darkSteel,
      'cabDoorPost'
    ));
    // Palang pintu tipis di tinggi pegangan tangan + gagang & 2 engsel di pilar B
    const handleY = deckY + 0.72;
    cabStatic.add(at(nm('cabDoorHandle', rbox(0.045, 0.14, 0.042, M.castIron, { bevel: 0.004, seg: 1 })),
      doorSplitX - 0.02, handleY, s * (halfW + 0.022)));
    for (const hy of [deckY + 0.42, deckY + 1.18]) {
      cabStatic.add(at(nm('cabDoorHinge', rbox(0.05, 0.08, 0.038, M.castIron, { bevel: 0.004, seg: 1 })),
        bBotX + 0.02, hy, s * (halfW + 0.016)));
    }
  }
  // Balok header kaca depan + kusen karet melintang depan & belakang (0 celah R-DETAIL-01)
  cabStatic.add(at(nm('cabFrontHeader', rbox(0.12, 0.08, cabW - 0.06, M.darkSteel, BEVEL_PRESET.steel)),
    aTopX + 0.01, roofBotY + 0.01, 0));
  for (const [xPos, yPos] of [[aBotX, waistY + 0.01], [bTopX, roofBotY], [bBotX, waistY + 0.01]]) {
    cabStatic.add(at(nm('cabWindowFrame', rbox(0.06, 0.055, cabW - 0.08, M.rubber, { bevel: 0.006, seg: 1 })),
      xPos, yPos, 0));
  }

  // Atap kanopi ROPS berprofil aerodinamis (extrude miring dengan visor depan, R-FORM-01)
  const roofX0 = bTopX - 0.14;
  const roofX1 = aTopX + 0.24;
  const roofShape = new THREE.Shape();
  roofShape.moveTo(roofX0, roofBotY);
  roofShape.lineTo(roofX1, roofBotY - 0.01);
  roofShape.lineTo(roofX1 - 0.04, cabTopY - 0.03);
  roofShape.lineTo(aTopX - 0.04, cabTopY);
  roofShape.lineTo(bTopX + 0.04, cabTopY);
  roofShape.lineTo(roofX0 + 0.02, cabTopY - 0.03);
  roofShape.closePath();
  const roofMesh = extrude(roofShape, cabW + 0.14, mats.body, { bevel: 0.018, curveSegments: 6, bevelSegments: 2 });
  roofMesh.geometry.translate(0, 0, -(cabW + 0.14) * 0.5);
  cabStatic.add(nm('cabRoof', roofMesh));
  const roofLen = roofX1 - roofX0;
  const roofCx = (roofX0 + roofX1) * 0.5;

  // Unit AC atap belakang (terpisah jelas >= 28 cm dari lampu strobo depan!)
  const acX = bTopX + 0.22;
  cabStatic.add(at(nm('cabAcUnit', rbox(0.42, 0.14, 0.70, M.darkSteel, BEVEL_PRESET.plate)),
    acX, cabTopY + 0.06, 0));

  // === 3. KACA KABIN PENUH RAPAT PILAR A (KACA SAMPING TRAPESIUM, 0 CELAH, R-DETAIL-01) ===
  const glassMidY = (waistY + roofBotY) * 0.5;
  const frontDx = aBotX - aTopX;
  const frontDy = roofBotY - waistY;
  const frontLen = Math.hypot(frontDx, frontDy) - 0.02;
  const frontAngle = Math.atan2(frontDx, frontDy);
  const frontGlass = rbox(0.016, frontLen, cabW - 0.12, mats.glass, { bevel: 0, seg: 1 });
  frontGlass.position.set((aBotX + aTopX) * 0.5, glassMidY, 0);
  frontGlass.rotation.z = frontAngle;
  cabGroup.add(nm('cabGlass', frontGlass));

  const rearDx = bBotX - bTopX;
  const rearLen = Math.hypot(rearDx, frontDy) - 0.02;
  const rearAngle = Math.atan2(rearDx, frontDy);
  const rearGlass = rbox(0.016, rearLen, cabW - 0.12, mats.glass, { bevel: 0, seg: 1 });
  rearGlass.position.set((bBotX + bTopX) * 0.5, glassMidY, 0);
  rearGlass.rotation.z = rearAngle;
  cabGroup.add(nm('cabGlass', rearGlass));

  const sideTrap = new THREE.Shape();
  sideTrap.moveTo(bBotX + 0.01, waistY + 0.015);
  sideTrap.lineTo(aBotX - 0.01, waistY + 0.015);
  sideTrap.lineTo(aTopX - 0.01, roofBotY - 0.015);
  sideTrap.lineTo(bTopX + 0.01, roofBotY - 0.015);
  sideTrap.closePath();
  for (const s of [-1, 1]) {
    const sg = extrude(sideTrap, 0.014, mats.glass, { bevel: 0, curveSegments: 2, bevelSegments: 1 });
    sg.geometry.translate(0, 0, -0.007);
    cabGroup.add(at(nm('cabGlass', sg), 0, 0, s * (halfW - 0.048)));
  }

  // === 4. INTERIOR KOKPIT OPERATOR LENGKAP (kursi bersuspensi + headrest/armrest, dashboard, joystick, pedal) ===
  const seatX = cabCx - 0.18;
  cabStatic.add(at(nm('operatorSeatBase', cyl(0.16, 0.18, 0.34, M.darkSteel)), seatX, deckY + 0.19, 0));
  cabStatic.add(at(nm('operatorSeatCushion', rbox(0.44, 0.11, 0.46, M.castIron, BEVEL_PRESET.rubber)), seatX, deckY + 0.40, 0));
  cabStatic.add(at(nm('operatorSeatBack', rbox(0.11, 0.54, 0.44, M.castIron, BEVEL_PRESET.rubber)), seatX - 0.18, deckY + 0.69, 0));
  cabStatic.add(at(nm('operatorHeadrest', rbox(0.09, 0.18, 0.24, M.rubber, BEVEL_PRESET.rubber)), seatX - 0.17, deckY + 1.04, 0));
  for (const s of [-1, 1]) {
    cabStatic.add(at(nm('operatorArmrest', rbox(0.32, 0.06, 0.08, M.rubber, BEVEL_PRESET.rubber)), seatX - 0.02, deckY + 0.62, s * 0.26));
  }
  const dash = rbox(0.24, 0.20, 0.56, M.darkSteel, BEVEL_PRESET.plate);
  dash.position.set(cabX1 - 0.24, deckY + 0.64, 0);
  dash.rotation.z = -0.35;
  cabStatic.add(nm('cabDashboard', dash));
  for (const pz of [-0.14, 0.12]) {
    const pedal = rbox(0.12, 0.025, 0.07, M.castIron, { bevel: 0.003, seg: 1 });
    pedal.position.set(cabX1 - 0.24, deckY + 0.11, pz);
    pedal.rotation.z = 0.45;
    cabStatic.add(nm('cabPedal', pedal));
  }
  cabStatic.add(pipeBetween(
    new THREE.Vector3(cabX1 - 0.26, deckY + 0.12, 0),
    new THREE.Vector3(cabX1 - 0.36, deckY + 0.88, 0),
    0.032,
    M.darkSteel,
    'steeringColumn'
  ));
  const steerWheel = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.018, 12, 28), M.rubber);
  steerWheel.position.set(cabX1 - 0.36, deckY + 0.89, 0);
  steerWheel.rotation.y = Math.PI * 0.5;
  steerWheel.rotation.x = 0.25;
  cabStatic.add(nm('steeringWheel', steerWheel));
  cabStatic.add(at(nm('controlConsole', rbox(0.34, 0.28, 0.16, M.darkSteel, BEVEL_PRESET.plate)),
    cabCx + 0.06, deckY + 0.54, 0.36));
  for (const [jx, jz] of [[cabCx + 0.10, 0.33], [cabCx + 0.10, 0.40]]) {
    cabStatic.add(at(nm('hydraulicJoystick', cyl(0.012, 0.016, 0.18, M.rubber)), jx, deckY + 0.76, jz));
    cabStatic.add(at(nm('hydraulicJoystickKnob', cyl(0.020, 0.016, 0.05, M.castIron)), jx, deckY + 0.86, jz));
  }

  // === 5. TANGGA PANJAT KIRI-KANAN (BEBAS TANGKI >= 4 cm) & PEGANGAN DI PILAR BAJA (TIDAK NEMPEL KACA!) ===
  const stepX = -0.44;
  const stepW = 0.36;
  const stepDepth = 0.13;
  const tankOuterZ = chassisInfo.tankOuterZ ?? 0.72;
  // Tepi dalam tangga dijamin >= tankOuterZ + 0,045 m (0 tembus tangki!)
  const zStepInnerAbs = Math.max(halfW + 0.025, tankOuterZ + 0.045);
  const zStepMidAbs = zStepInnerAbs + stepDepth * 0.5;

  for (const s of [-1, 1]) {
    const zMid = s * zStepMidAbs;
    for (const dx of [-stepW * 0.46, stepW * 0.46]) {
      cabStatic.add(pipeBetween(
        new THREE.Vector3(stepX + dx, deckY - 0.04, zMid),
        new THREE.Vector3(stepX + dx, 0.48, zMid),
        0.016,
        M.darkSteel,
        'cabStepRail'
      ));
      // Braket pendek kokoh menyambung muka luar tangki (tankOuterZ) ke tiang tangga (0 tembus ke dalam tangki!)
      cabStatic.add(pipeBetween(
        new THREE.Vector3(stepX + dx, chassisInfo.frameY + 0.04, s * tankOuterZ),
        new THREE.Vector3(stepX + dx, chassisInfo.frameY + 0.04, zMid),
        0.018,
        M.darkSteel,
        'cabStepSupport'
      ));
    }
    for (let k = 0; k < 3; k++) {
      const sy = THREE.MathUtils.lerp(0.54, deckY - 0.24, k / 2);
      cabStatic.add(at(nm('cabSteps', rbox(stepW, 0.032, stepDepth, M.grating, { bevel: 0.004, seg: 1 })),
        stepX, sy, zMid));
    }

    // Pegangan tangan sejajar pilar baja pintu (doorSplitX) & pilar B belakang (bBotX) — 7 cm di luar pilar, 0 menempel kaca!
    const zRail = s * (halfW + 0.075);
    const zPillarMount = s * (halfW - 0.02);
    const grabPosts = [
      [doorSplitX, deckY + 0.08, doorSplitX - 0.02, deckY + 1.05],
      [bBotX + 0.02, deckY + 0.08, bBotX + 0.03, deckY + 1.05],
    ];
    for (const [gx0, gy0, gx1, gy1] of grabPosts) {
      cabStatic.add(pipeBetween(
        new THREE.Vector3(gx0, gy0, zRail),
        new THREE.Vector3(gx1, gy1, zRail),
        0.017,
        M.darkSteel,
        'cabGrabRail'
      ));
      cabStatic.add(pipeBetween(
        new THREE.Vector3(gx0, gy0, zPillarMount),
        new THREE.Vector3(gx0, gy0, zRail),
        0.014,
        M.darkSteel,
        'cabGrabBracket'
      ));
      cabStatic.add(pipeBetween(
        new THREE.Vector3(gx1, gy1, zPillarMount),
        new THREE.Vector3(gx1, gy1, zRail),
        0.014,
        M.darkSteel,
        'cabGrabBracket'
      ));
    }

    // Spion samping menancap penuh ke sumbu cabRopsPillarA lewat klem + 2 lengan atas/bawah (0 celah R-MATE-01!)
    const mirZ = s * (halfW + 0.24);
    const zPillarA = s * (halfW - 0.045);
    const pillarXAtY = (y) => {
      const t = THREE.MathUtils.clamp((y - (waistY - 0.02)) / ((roofBotY + 0.02) - (waistY - 0.02)), 0, 1);
      return THREE.MathUtils.lerp(aBotX, aTopX, t);
    };
    const yMirTop = roofBotY - 0.14;
    const yMirBot = roofBotY - 0.38;
    const xMirTop = pillarXAtY(yMirTop);
    const xMirBot = pillarXAtY(yMirBot);
    // Klem pengikat melingkari sumbu pilar A
    cabStatic.add(at(nm('cabMirrorMount', rbox(0.09, 0.06, 0.10, M.castIron, { bevel: 0.005, seg: 1 })), xMirTop, yMirTop, zPillarA));
    cabStatic.add(at(nm('cabMirrorMount', rbox(0.09, 0.06, 0.10, M.castIron, { bevel: 0.005, seg: 1 })), xMirBot, yMirBot, zPillarA));
    // Lengan pipa atas & bawah menancap langsung dari sumbu pilar A ke gagang spion
    const mirX = xMirTop + 0.10;
    cabStatic.add(pipeBetween(
      new THREE.Vector3(xMirTop, yMirTop, zPillarA),
      new THREE.Vector3(mirX, yMirTop - 0.02, mirZ),
      0.013,
      M.darkSteel,
      'cabMirrorArm'
    ));
    cabStatic.add(pipeBetween(
      new THREE.Vector3(xMirBot, yMirBot, zPillarA),
      new THREE.Vector3(mirX, yMirBot + 0.02, mirZ),
      0.012,
      M.darkSteel,
      'cabMirrorArm'
    ));
    cabStatic.add(pipeBetween(
      new THREE.Vector3(mirX, yMirTop - 0.02, mirZ),
      new THREE.Vector3(mirX, yMirBot + 0.02, mirZ),
      0.012,
      M.darkSteel,
      'cabMirrorPost'
    ));
    cabStatic.add(at(nm('cabMirror', rbox(0.06, 0.24, 0.14, M.darkSteel, BEVEL_PRESET.plate)),
      mirX, (yMirTop + yMirBot) * 0.5, mirZ));
  }

  // === 6. LAMPU KERJA LED ATAP, STROBO KUNING (TERPISAH DARI AC >= 30 cm!) & WIPER ===
  const frontLightX = roofCx + roofLen * 0.5 + 0.01;
  const rearLightX = roofCx - roofLen * 0.5 - 0.01;
  for (const s of [-1, 1]) {
    cabStatic.add(at(nm('workLampHousing', rbox(0.09, 0.09, 0.14, M.darkSteel, BEVEL_PRESET.plate)),
      frontLightX, roofY + 0.02, s * (halfW * 0.68)));
    cabGroup.add(at(nm('frontWorkLamp', rbox(0.025, 0.065, 0.11, mats.headlamp, { bevel: 0.003, seg: 1 })),
      frontLightX + 0.045, roofY + 0.02, s * (halfW * 0.68)));

    cabStatic.add(at(nm('workLampHousing', rbox(0.09, 0.09, 0.14, M.darkSteel, BEVEL_PRESET.plate)),
      rearLightX, roofY + 0.02, s * (halfW * 0.68)));
    cabGroup.add(at(nm('rearWorkLamp', rbox(0.025, 0.065, 0.11, mats.headlamp, { bevel: 0.003, seg: 1 })),
      rearLightX - 0.045, roofY + 0.02, s * (halfW * 0.68)));
  }

  // Lampu strobo kuning di atap tengah-depan (bebas > 30 cm dari cabAcUnit di belakang!)
  const beaconX = roofCx + 0.22;
  cabStatic.add(at(nm('beaconBase', cyl(0.055, 0.065, 0.06, M.darkSteel)), beaconX, cabTopY + 0.03, 0));
  cabGroup.add(at(nm('cabBeacon', cyl(0.048, 0.052, 0.12, mats.beacon)), beaconX, cabTopY + 0.12, 0));

  cabStatic.add(pipeBetween(
    new THREE.Vector3(aTopX + 0.02, roofBotY - 0.04, 0),
    new THREE.Vector3((aBotX + aTopX) * 0.5 + 0.04, glassMidY - 0.12, 0.14),
    0.012,
    M.darkSteel,
    'cabWiper'
  ));

  mergeStaticByMaterial(cabStatic, 'loaderCab', { recursive: true });

  return { cabGroup, deckY, cabH };
}
