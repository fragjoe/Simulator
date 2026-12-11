// Submodul pelindung atap OHG (Overhead Guard) / kabin pelabuhan, lampu kerja, strobo, spion & knalpot.
// Sumber: 📐 spek/forklift.md (Toyota 8FD50N / Hyster H5.0FT, R-ART-01, R-LOOK-01).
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

export function buildCab(parent, spec, mats, chassisInfo, enclosedCab = false) {
  const ohgGroup = pivot('overheadGuard', 0, 0, 0);
  parent.add(ohgGroup);

  const ohgStatic = new THREE.Group();
  ohgGroup.add(ohgStatic);

  const halfWB = spec.wheelbase * 0.5;
  const ohgTopY = spec.ohgHeight; // 2.30 m (5t) / 2.14 m (3t) / 2.48 m (7t)
  const roofBarY = ohgTopY - 0.04;
  const ohgW = Math.min(chassisInfo.bodyW * 0.84, 1.18);
  const halfOhgW = ohgW * 0.5;

  // Koordinat pangkal & puncak 4 pilar OHG
  // Pilar depan miring ±18° mengikuti garis kap/cowl depan
  const frontBotX = halfWB - 0.16;
  const frontBotY = chassisInfo.deckY + 0.56;
  const pillarRise = roofBarY - frontBotY;
  const frontTopX = frontBotX - pillarRise * Math.tan(THREE.MathUtils.degToRad(18));

  // Pilar belakang duduk kokoh di puncak counterweight
  const rearBotX = chassisInfo.cwEndX + 0.34;
  const rearBotY = chassisInfo.cwTopY - 0.02;
  const rearTopX = rearBotX + 0.10;

  const pillarR = 0.032;

  for (const s of [-1, 1]) {
    const zP = s * (halfOhgW - 0.04);
    const zCowl = s * Math.min(halfOhgW - 0.04, chassisInfo.cowlHalfW - 0.03);
    // Kaki penopang bawah pilar depan menyambung kokoh ke bahu cowl depan & apron sasis (tanpa melayang)
    ohgStatic.add(pipeBetween(
      new THREE.Vector3(frontBotX, frontBotY, zP),
      new THREE.Vector3(frontBotX - 0.02, frontBotY - 0.16, zCowl),
      pillarR * 1.05,
      M.darkSteel,
      'ohgFrontMount'
    ));
    ohgStatic.add(pipeBetween(
      new THREE.Vector3(frontBotX, frontBotY, zP),
      new THREE.Vector3(chassisInfo.frontWellBackX - 0.04, chassisInfo.deckY + 0.20, s * (chassisInfo.halfBodyW - 0.08)),
      pillarR * 0.92,
      M.darkSteel,
      'ohgFrontApronLeg'
    ));
    // Pilar depan miring 18°
    ohgStatic.add(pipeBetween(
      new THREE.Vector3(frontBotX, frontBotY, zP),
      new THREE.Vector3(frontTopX, roofBarY, zP),
      pillarR,
      M.darkSteel,
      'ohgFrontPillar'
    ));
    // Pilar belakang tegak-sedikit miring menyatu ke counterweight
    ohgStatic.add(pipeBetween(
      new THREE.Vector3(rearBotX, rearBotY, zP),
      new THREE.Vector3(rearTopX, roofBarY, zP),
      pillarR * 1.08,
      M.darkSteel,
      'ohgRearPillar'
    ));
    // Rel atap samping memanjang
    ohgStatic.add(pipeBetween(
      new THREE.Vector3(rearTopX, roofBarY, zP),
      new THREE.Vector3(frontTopX, roofBarY, zP),
      pillarR * 1.02,
      M.darkSteel,
      'ohgRoofRail'
    ));
    // Pegangan tangan naik di pilar depan (grab handle) + 2 braket pengikat ke pilar
    const ghBotX = frontBotX - 0.05;
    const ghBotY = frontBotY + 0.16;
    const ghTopX = frontBotX - 0.19;
    const ghTopY = frontBotY + 0.58;
    const zGh = s * (halfOhgW + 0.015);
    ohgStatic.add(pipeBetween(
      new THREE.Vector3(ghBotX, ghBotY, zGh),
      new THREE.Vector3(ghTopX, ghTopY, zGh),
      0.015,
      M.darkSteel,
      'grabHandle'
    ));
    ohgStatic.add(pipeBetween(
      new THREE.Vector3(ghBotX, ghBotY, zP),
      new THREE.Vector3(ghBotX, ghBotY, zGh),
      0.012,
      M.darkSteel,
      'grabHandleStandoff'
    ));
    ohgStatic.add(pipeBetween(
      new THREE.Vector3(ghTopX, ghTopY, zP),
      new THREE.Vector3(ghTopX, ghTopY, zGh),
      0.012,
      M.darkSteel,
      'grabHandleStandoff'
    ));
  }

  // Palang melintang atap depan & belakang
  ohgStatic.add(at(nm('ohgFrontHeader', rbox(0.08, 0.07, ohgW, M.darkSteel, BEVEL_PRESET.steel)),
    frontTopX, roofBarY, 0));
  ohgStatic.add(at(nm('ohgRearHeader', rbox(0.08, 0.07, ohgW, M.darkSteel, BEVEL_PRESET.steel)),
    rearTopX, roofBarY, 0));

  // Kisi pelindung atap OHG (7 bilah baja anti-benda jatuh memanjang X)
  const roofLen = frontTopX - rearTopX;
  const roofCx = (frontTopX + rearTopX) * 0.5;
  const barCount = 7;
  for (let i = 0; i < barCount; i++) {
    const bz = THREE.MathUtils.lerp(-halfOhgW + 0.12, halfOhgW - 0.12, i / (barCount - 1));
    ohgStatic.add(at(nm('ohgRoofBar', rbox(roofLen, 0.048, 0.022, M.darkSteel, { bevel: 0.004, seg: 1 })),
      roofCx, roofBarY, bz));
  }
  // 2 palang penguat melintang tengah atap
  for (const frac of [0.33, 0.67]) {
    const bx = THREE.MathUtils.lerp(rearTopX, frontTopX, frac);
    ohgStatic.add(at(nm('ohgRoofCross', rbox(0.036, 0.042, ohgW - 0.10, M.darkSteel, { bevel: 0.004, seg: 1 })),
      bx, roofBarY, 0));
  }

  // === OPSI KABIN TERTUTUP (enclosedCab: true) — kaca depan + atap pelindung hujan + kaca belakang ===
  if (enclosedCab) {
    // Kaca depan miring 18° sejajar pilar depan
    const fDx = frontBotX - frontTopX;
    const fDy = roofBarY - frontBotY;
    const fLen = Math.hypot(fDx, fDy) - 0.08;
    const fAng = Math.atan2(fDx, fDy);
    const windGlass = rbox(0.016, fLen, ohgW - 0.14, mats.glass, { bevel: 0, seg: 1 });
    windGlass.position.set((frontBotX + frontTopX) * 0.5, (frontBotY + roofBarY) * 0.5, 0);
    windGlass.rotation.z = fAng;
    ohgGroup.add(nm('cabWindshield', windGlass));

    // Wiper kaca depan
    ohgStatic.add(pipeBetween(
      new THREE.Vector3(frontTopX + 0.03, roofBarY - 0.06, 0),
      new THREE.Vector3((frontBotX + frontTopX) * 0.5 + 0.05, (frontBotY + roofBarY) * 0.5 - 0.04, 0.12),
      0.010,
      M.darkSteel,
      'cabWiper'
    ));

    // Panel atap transparan polikarbonat pelindung hujan
    const roofGlass = rbox(roofLen + 0.06, 0.016, ohgW - 0.08, mats.glass, { bevel: 0, seg: 1 });
    ohgGroup.add(at(nm('cabRoofGlass', roofGlass), roofCx, ohgTopY + 0.005, 0));

    // Kaca belakang
    const rDx = rearTopX - rearBotX;
    const rDy = roofBarY - rearBotY;
    const rLen = Math.hypot(rDx, rDy) - 0.08;
    const rAng = -Math.atan2(rDx, rDy);
    const rearGlass = rbox(0.016, rLen, ohgW - 0.14, mats.glass, { bevel: 0, seg: 1 });
    rearGlass.position.set((rearBotX + rearTopX) * 0.5, (rearBotY + roofBarY) * 0.5, 0);
    rearGlass.rotation.z = rAng;
    ohgGroup.add(nm('cabRearGlass', rearGlass));
  }

  // === LAMPU KERJA LED DEPAN & BELAKANG (workLights) ===
  const lampY = roofBarY - 0.16;
  const lampX = frontTopX + (roofBarY - lampY) * Math.tan(THREE.MathUtils.degToRad(18)) + 0.06;
  for (const s of [-1, 1]) {
    const zL = s * (halfOhgW + 0.05);
    ohgStatic.add(at(nm('workLampBracket', rbox(0.06, 0.04, 0.10, M.darkSteel, { bevel: 0.004, seg: 1 })),
      lampX - 0.03, lampY, s * halfOhgW));
    ohgStatic.add(at(nm('workLampHousing', rbox(0.09, 0.09, 0.12, M.darkSteel, BEVEL_PRESET.plate)),
      lampX, lampY, zL));
    ohgGroup.add(at(nm('workLights', rbox(0.022, 0.068, 0.095, mats.headlamp, { bevel: 0.003, seg: 1 })),
      lampX + 0.046, lampY, zL));
  }
  // Lampu kerja mundur belakang di palang belakang
  ohgStatic.add(at(nm('rearWorkLampHousing', rbox(0.07, 0.07, 0.11, M.darkSteel, BEVEL_PRESET.plate)),
    rearTopX - 0.05, roofBarY - 0.02, 0));
  ohgGroup.add(at(nm('workLights', rbox(0.020, 0.050, 0.085, mats.headlamp, { bevel: 0.003, seg: 1 })),
    rearTopX - 0.086, roofBarY - 0.02, 0));

  // === LAMPU STROBO KUNING PUNCAK (strobeBeacon) ===
  const beaconX = rearTopX + 0.14;
  const beaconBaseY = ohgTopY + (enclosedCab ? 0.015 : 0.0);
  ohgStatic.add(at(nm('beaconMount', cyl(0.046, 0.054, 0.045, M.darkSteel)), beaconX, beaconBaseY + 0.022, 0));
  ohgGroup.add(at(nm('strobeBeacon', cyl(0.040, 0.044, 0.105, mats.beacon)), beaconX, beaconBaseY + 0.095, 0));

  // === SPION CEMBUNG SAMPING (mirrors) ===
  for (const s of [-1, 1]) {
    const mirZ = s * (halfOhgW + 0.14);
    ohgStatic.add(pipeBetween(
      new THREE.Vector3(frontTopX - 0.02, roofBarY - 0.10, s * (halfOhgW - 0.02)),
      new THREE.Vector3(frontTopX + 0.04, roofBarY - 0.16, mirZ),
      0.010,
      M.darkSteel,
      'mirrorArm'
    ));
    ohgStatic.add(at(nm('mirrors', rbox(0.04, 0.16, 0.10, M.darkSteel, BEVEL_PRESET.plate)),
      frontTopX + 0.04, roofBarY - 0.22, mirZ));
  }

  // === PIPA KNALPOT TEGAK DI BELAKANG PILAR KIRI (exhaustPipe) ===
  const exX = rearBotX - 0.06;
  const exZ = -(halfOhgW - 0.14);
  ohgStatic.add(at(nm('exhaustPipe', cyl(0.032, 0.036, 0.62, M.castIron)), exX, rearBotY + 0.31, exZ));
  ohgStatic.add(pipeBetween(
    new THREE.Vector3(exX, rearBotY + 0.60, exZ),
    new THREE.Vector3(exX - 0.08, rearBotY + 0.70, exZ),
    0.030,
    M.castIron,
    'exhaustTip'
  ));

  mergeStaticByMaterial(ohgStatic, 'overheadGuard', { recursive: true });

  return { ohgGroup, ohgTopY, frontTopX, rearTopX };
}
