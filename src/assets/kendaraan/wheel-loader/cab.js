// Submodul kabin ROPS berkaca luas, tangga samping kiri-kanan, interior sederhana, lampu kerja & strobo.
// Sumber: 📐 spek/wheel-loader.md (CAT 950 / Komatsu WA380-8, R-ART-01, R-COLL-03).
import * as THREE from 'three';
import { M } from '../../../core/materials.js';
import {
  rbox,
  cyl,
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

  const deckY = chassisInfo.frameY + 0.64; // ~ 1.53 m standar
  const cabTopY = spec.cabTopY;            // 3.45 m standar / 3.20 m kompak
  const cabH = cabTopY - deckY;
  const cabX0 = chassisInfo.hoodXFront + 0.02; // -1.04 m (menempel kap mesin)
  const cabX1 = 0.24;                          // tepat di atas/belakang engsel tengah
  const cabLen = cabX1 - cabX0;
  const cabCx = (cabX0 + cabX1) * 0.5;
  const cabW = spec.preset === 'kompakGudang' ? 1.38 : 1.52;
  const halfW = cabW * 0.5;
  const roofH = 0.14;
  const roofY = cabTopY - roofH * 0.5;
  const waistY = deckY + 0.56;
  const roofBotY = cabTopY - roofH;

  // === 1. LANTAI PLATFORM & DUDUKAN KABIN ===
  cabStatic.add(at(nm('cabPlatform', rbox(cabLen + 0.18, 0.12, cabW + 0.26, M.darkSteel, BEVEL_PRESET.structural)),
    cabCx - 0.04, deckY - 0.04, 0));
  // Dinding bawah kabin (di bawah garis pinggang kaca)
  cabStatic.add(at(nm('cabLowerBody', rbox(cabLen, 0.56, cabW, M.darkSteel, BEVEL_PRESET.plate)),
    cabCx, deckY + 0.28, 0));
  // Strip aksen warna bodi di pinggang kabin
  cabStatic.add(at(nm('cabTrimBand', rbox(cabLen + 0.02, 0.10, cabW + 0.02, mats.body, BEVEL_PRESET.plate)),
    cabCx, waistY - 0.02, 0));

  // === 2. RANGKA ROPS (4 PILAR SUDUT + ATAP KANOPI) ===
  const aTopX = cabX1 - 0.14; // pilar A miring aerodinamis ke belakang
  const bTopX = cabX0 + 0.06;
  const pillarR = 0.042;
  for (const s of [-1, 1]) {
    const zP = s * (halfW - 0.05);
    // Pilar A depan (miring dari ujung depan lantai ke ujung depan atap)
    cabStatic.add(pipeBetween(
      new THREE.Vector3(cabX1 - 0.04, waistY - 0.02, zP),
      new THREE.Vector3(aTopX, roofBotY + 0.02, zP),
      pillarR,
      M.darkSteel,
      'cabRopsPillarA'
    ));
    // Pilar B belakang (tegak sedikit miring)
    cabStatic.add(pipeBetween(
      new THREE.Vector3(cabX0 + 0.04, waistY - 0.02, zP),
      new THREE.Vector3(bTopX, roofBotY + 0.02, zP),
      pillarR * 1.08,
      M.darkSteel,
      'cabRopsPillarB'
    ));
    // Kusen atas & bawah samping
    cabStatic.add(pipeBetween(
      new THREE.Vector3(bTopX, roofBotY, zP),
      new THREE.Vector3(aTopX, roofBotY, zP),
      0.032,
      M.darkSteel,
      'cabWindowFrame'
    ));
    // Kusen pembagi pintu vertikal
    cabStatic.add(pipeBetween(
      new THREE.Vector3(cabCx + 0.12, waistY, zP),
      new THREE.Vector3(cabCx + 0.10, roofBotY, zP),
      0.024,
      M.darkSteel,
      'cabDoorPost'
    ));
  }
  // Kusen melintang depan & belakang (atas & bawah)
  for (const [xPos, yPos] of [[aTopX, roofBotY], [cabX1 - 0.04, waistY], [bTopX, roofBotY], [cabX0 + 0.04, waistY]]) {
    cabStatic.add(at(nm('cabWindowFrame', rbox(0.06, 0.06, cabW - 0.08, M.darkSteel, { bevel: 0.006, seg: 1 })),
      xPos, yPos, 0));
  }

  // Atap kanopi ROPS (cat warna bodi) + overhang visor depan
  const roofLen = (aTopX - bTopX) + 0.34;
  const roofCx = (aTopX + bTopX) * 0.5 + 0.06;
  cabStatic.add(at(nm('cabRoof', rbox(roofLen, roofH, cabW + 0.14, mats.body, BEVEL_PRESET.structural)),
    roofCx, roofY, 0));
  // Unit AC atap belakang
  cabStatic.add(at(nm('cabAcUnit', rbox(0.46, 0.16, 0.72, M.darkSteel, BEVEL_PRESET.plate)),
    bTopX + 0.24, cabTopY + 0.06, 0));

  // === 3. KACA KABIN BERKUSEN (cabGlass, transparan tidak di-merge) ===
  const glassH = roofBotY - waistY - 0.06;
  const glassMidY = (waistY + roofBotY) * 0.5;
  // Kaca depan miring sejajar pilar A
  const frontDx = (cabX1 - 0.04) - aTopX;
  const frontDy = roofBotY - waistY;
  const frontLen = Math.hypot(frontDx, frontDy) - 0.04;
  const frontAngle = Math.atan2(frontDx, frontDy);
  const frontGlass = rbox(0.018, frontLen, cabW - 0.16, mats.glass, { bevel: 0, seg: 1 });
  frontGlass.position.set((cabX1 - 0.04 + aTopX) * 0.5, glassMidY, 0);
  frontGlass.rotation.z = frontAngle;
  cabGroup.add(nm('cabGlass', frontGlass));

  // Kaca belakang
  const rearGlass = rbox(0.018, glassH, cabW - 0.16, mats.glass, { bevel: 0, seg: 1 });
  cabGroup.add(at(nm('cabGlass', rearGlass), cabX0 + 0.05, glassMidY, 0));

  // Kaca samping kiri & kanan
  const sideGlassLen = (aTopX - bTopX) - 0.06;
  for (const s of [-1, 1]) {
    const sg = rbox(sideGlassLen, glassH, 0.018, mats.glass, { bevel: 0, seg: 1 });
    cabGroup.add(at(nm('cabGlass', sg), (aTopX + bTopX) * 0.5, glassMidY, s * (halfW - 0.045)));
  }

  // === 4. INTERIOR SEDERHANA (kursi operator, kolom setir, konsol joystick) ===
  const seatX = cabCx - 0.18;
  cabStatic.add(at(nm('operatorSeatBase', cyl(0.16, 0.18, 0.34, M.darkSteel)), seatX, deckY + 0.19, 0));
  cabStatic.add(at(nm('operatorSeatCushion', rbox(0.42, 0.10, 0.44, M.castIron, BEVEL_PRESET.rubber)), seatX, deckY + 0.40, 0));
  cabStatic.add(at(nm('operatorSeatBack', rbox(0.10, 0.52, 0.42, M.castIron, BEVEL_PRESET.rubber)), seatX - 0.18, deckY + 0.68, 0));
  // Kolom & lingkar setir
  cabStatic.add(pipeBetween(
    new THREE.Vector3(cabX1 - 0.24, deckY + 0.12, 0),
    new THREE.Vector3(cabX1 - 0.36, deckY + 0.86, 0),
    0.032,
    M.darkSteel,
    'steeringColumn'
  ));
  const steerWheel = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.018, 10, 24), M.rubber);
  steerWheel.position.set(cabX1 - 0.36, deckY + 0.87, 0);
  steerWheel.rotation.y = Math.PI * 0.5;
  steerWheel.rotation.x = 0.25;
  cabStatic.add(nm('steeringWheel', steerWheel));
  // Konsol tuas hidrolik kanan
  cabStatic.add(at(nm('controlConsole', rbox(0.32, 0.28, 0.16, M.darkSteel, BEVEL_PRESET.plate)),
    cabCx + 0.06, deckY + 0.54, 0.34));

  // === 5. TANGGA PANJAT KIRI-KANAN (cabSteps) & PEGANGAN ===
  // Posisi X di [-0.62 .. -0.24] — bebas dari ayunan ban depan ±40° dan roda belakang (R-COLL-03)!
  const stepX = -0.44;
  const stepW = 0.36;
  for (const s of [-1, 1]) {
    const zInner = s * (halfW + 0.02);
    const zOuter = s * (halfW + 0.16);
    const zMid = (zInner + zOuter) * 0.5;
    // 2 tiang samping tangga turun ke y = 0.48 m (aman di atas tanah)
    for (const dx of [-stepW * 0.46, stepW * 0.46]) {
      cabStatic.add(pipeBetween(
        new THREE.Vector3(stepX + dx, deckY - 0.04, zMid),
        new THREE.Vector3(stepX + dx, 0.48, zMid),
        0.016,
        M.darkSteel,
        'cabStepRail'
      ));
    }
    // 3 anak tangga anti-selip (grating)
    for (let k = 0; k < 3; k++) {
      const sy = THREE.MathUtils.lerp(0.54, deckY - 0.26, k / 2);
      cabStatic.add(at(nm('cabSteps', rbox(stepW, 0.032, 0.14, M.grating, { bevel: 0.004, seg: 1 })),
        stepX, sy, zMid));
    }
    // Pegangan tangan naik ke pilar kabin
    cabStatic.add(pipeBetween(
      new THREE.Vector3(stepX + 0.20, deckY + 0.05, zOuter),
      new THREE.Vector3(stepX + 0.20, waistY + 0.62, s * (halfW + 0.06)),
      0.018,
      M.darkSteel,
      'cabGrabRail'
    ));
    cabStatic.add(pipeBetween(
      new THREE.Vector3(stepX - 0.20, deckY + 0.05, zOuter),
      new THREE.Vector3(stepX - 0.20, waistY + 0.62, s * (halfW + 0.06)),
      0.018,
      M.darkSteel,
      'cabGrabRail'
    ));
    // Spion samping di lengan pipa
    const mirZ = s * (halfW + 0.24);
    cabStatic.add(pipeBetween(
      new THREE.Vector3(aTopX + 0.02, roofBotY - 0.12, s * halfW),
      new THREE.Vector3(aTopX + 0.10, roofBotY - 0.18, mirZ),
      0.014,
      M.darkSteel,
      'cabMirrorArm'
    ));
    cabStatic.add(at(nm('cabMirror', rbox(0.06, 0.24, 0.14, M.darkSteel, BEVEL_PRESET.plate)),
      aTopX + 0.10, roofBotY - 0.26, mirZ));
  }

  // === 6. LAMPU KERJA LED ATAP & STROBO KUNING ===
  const frontLightX = roofCx + roofLen * 0.5 + 0.02;
  const rearLightX = roofCx - roofLen * 0.5 - 0.02;
  for (const s of [-1, 1]) {
    cabStatic.add(at(nm('workLampHousing', rbox(0.09, 0.09, 0.14, M.darkSteel, BEVEL_PRESET.plate)),
      frontLightX, roofY + 0.04, s * (halfW * 0.68)));
    cabGroup.add(at(nm('frontWorkLamp', rbox(0.025, 0.065, 0.11, mats.headlamp, { bevel: 0.003, seg: 1 })),
      frontLightX + 0.045, roofY + 0.04, s * (halfW * 0.68)));

    cabStatic.add(at(nm('workLampHousing', rbox(0.09, 0.09, 0.14, M.darkSteel, BEVEL_PRESET.plate)),
      rearLightX, roofY + 0.04, s * (halfW * 0.68)));
    cabGroup.add(at(nm('rearWorkLamp', rbox(0.025, 0.065, 0.11, mats.headlamp, { bevel: 0.003, seg: 1 })),
      rearLightX - 0.045, roofY + 0.04, s * (halfW * 0.68)));
  }

  // Lampu strobo kuning puncak kabin
  const beaconX = roofCx - 0.16;
  cabStatic.add(at(nm('beaconBase', cyl(0.055, 0.065, 0.06, M.darkSteel)), beaconX, cabTopY + 0.03, 0));
  cabGroup.add(at(nm('cabBeacon', cyl(0.048, 0.052, 0.12, mats.beacon)), beaconX, cabTopY + 0.12, 0));

  // Wiper kaca depan
  cabStatic.add(pipeBetween(
    new THREE.Vector3(aTopX + 0.02, roofBotY - 0.04, 0),
    new THREE.Vector3((cabX1 + aTopX) * 0.5 + 0.04, glassMidY - 0.06, 0.14),
    0.012,
    M.darkSteel,
    'cabWiper'
  ));

  mergeStaticByMaterial(cabStatic, 'loaderCab', { recursive: true });

  return { cabGroup, deckY, cabH };
}
