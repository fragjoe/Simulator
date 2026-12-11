// Submodul tiang mast 2-stage teleskopik, 2 silinder tilt, rantai angkat, kereta garpu & sepasang garpu baja.
// Sumber: 📐 spek/forklift.md (Toyota 8FD50N / Hyster H5.0FT, R-KIN-02, R-COLL-03).
import * as THREE from 'three';
import { M } from '../../../core/materials.js';
import {
  rbox,
  cyl,
  extrude,
  BEVEL_PRESET,
  at,
  nm,
  pivot,
  mergeStaticByMaterial,
} from '../../../core/helpers.js';
import { alignCylinderPair } from './chassis.js';

const PI = Math.PI;

// Profil 1 bilah garpu L-section meruncing ke ujung +X (permukaan atas datar di y = 0).
function buildForkBlade(forkLen, shankH, thick, width, mat) {
  const s = new THREE.Shape();
  const tipT = Math.max(0.016, thick * 0.36);
  const heelBack = -thick;
  // Mulai dari muka dalam siku garpu (0, 0), susuri permukaan atas datar ke ujung +X
  s.moveTo(0, 0);
  s.lineTo(forkLen, 0);
  s.lineTo(forkLen, -tipT);
  s.lineTo(forkLen * 0.35, -thick);
  s.lineTo(heelBack, -thick);
  s.lineTo(heelBack, shankH);
  s.lineTo(0, shankH);
  s.closePath();

  const m = extrude(s, width, mat, { bevel: 0.006, curveSegments: 4, bevelSegments: 1 });
  m.geometry.translate(0, 0, -width * 0.5);
  return m;
}

export function buildMast(root, spec, mats, chassisInfo) {
  const mastPivotX = spec.mastPivotX;
  const mastPivotY = spec.frontWheelR * 0.68;

  // Pivot utama mast (berputar di sumbu Z untuk mastTilt: negatif = maju, positif = mundur)
  const mastPivot = pivot('mastPivot', mastPivotX, mastPivotY, 0);
  root.add(mastPivot);

  // Lebar mast luar — dipastikan masuk di antara ban depan (R-COLL-03)
  const outerHalfZ = Math.min(chassisInfo.frontInnerFaceZ - 0.065, spec.mastWidth * 0.5);
  const innerHalfZ = outerHalfZ - 0.088;
  const railDepth = 0.14;
  const railThick = 0.055;

  const localBotY = 0.16 - mastPivotY;
  const localTopY = spec.mastLowered - mastPivotY;
  const outerH = localTopY - localBotY;
  const outerMidY = (localBotY + localTopY) * 0.5;

  // === 1. TIANG MAST LUAR (outerMast) ===
  const outerGroup = pivot('outerMast', 0, 0, 0);
  mastPivot.add(outerGroup);
  const outerStatic = new THREE.Group();
  outerGroup.add(outerStatic);

  for (const s of [-1, 1]) {
    const zR = s * outerHalfZ;
    // Kanal-C luar (web samping + flens depan & belakang)
    outerStatic.add(at(nm('outerMastRail', rbox(railDepth, outerH, 0.026, M.darkSteel, BEVEL_PRESET.structural)),
      0, outerMidY, zR + s * 0.018));
    outerStatic.add(at(nm('outerMastFlange', rbox(0.026, outerH, railThick, M.darkSteel, BEVEL_PRESET.steel)),
      railDepth * 0.5 - 0.013, outerMidY, zR));
    outerStatic.add(at(nm('outerMastFlange', rbox(0.026, outerH, railThick, M.darkSteel, BEVEL_PRESET.steel)),
      -railDepth * 0.5 + 0.013, outerMidY, zR));
    // Rumah poros engsel bawah mast
    const boss = cyl(0.068, 0.068, 0.09, M.castIron, 20);
    boss.rotation.x = PI / 2;
    outerStatic.add(at(nm('mastPivotBoss', boss), 0, 0, zR));
    // Kuping dudukan silinder tilt di belakang rel luar
    outerStatic.add(at(nm('tiltMastBracket', rbox(0.12, 0.12, 0.06, M.darkSteel, BEVEL_PRESET.steel)),
      -railDepth * 0.5 - 0.04, 0.24, s * (outerHalfZ - 0.03)));
  }

  // Palang pengikat atas, tengah & bawah outerMast
  const spanOuter = outerHalfZ * 2.0 + 0.04;
  outerStatic.add(at(nm('outerMastCrossTop', rbox(0.09, 0.11, spanOuter, M.darkSteel, BEVEL_PRESET.structural)),
    -0.02, localTopY - 0.06, 0));
  outerStatic.add(at(nm('outerMastCrossMid', rbox(0.07, 0.09, spanOuter - 0.04, M.darkSteel, BEVEL_PRESET.steel)),
    -0.03, outerMidY + 0.08, 0));
  outerStatic.add(at(nm('outerMastCrossBot', rbox(0.11, 0.12, spanOuter, M.darkSteel, BEVEL_PRESET.structural)),
    -0.01, localBotY + 0.08, 0));

  // 2 tabung silinder angkat hidrolik utama (menempel di belakang rel outerMast)
  const liftCylH = outerH * 0.84;
  const liftCylBaseY = localBotY + 0.10;
  const liftCylZ = innerHalfZ - 0.045;
  for (const s of [-1, 1]) {
    outerStatic.add(at(nm('liftCylinderBarrel', cyl(0.038, 0.040, liftCylH, M.darkSteel, 20)),
      -0.055, liftCylBaseY + liftCylH * 0.5, s * liftCylZ));
  }

  mergeStaticByMaterial(outerStatic, 'outerMast', { recursive: true });

  // === 2. TIANG MAST DALAM TELESKOPIK (innerMast) ===
  const innerH = outerH - 0.08;
  const innerBotY = localBotY + 0.05;
  const innerTopY = innerBotY + innerH;
  const innerMidY = (innerBotY + innerTopY) * 0.5;
  const maxInnerRise = outerH * 0.86; // tetap menyisakan ≥14% tumpang-tindih di dalam outerMast

  const innerGroup = pivot('innerMast', 0, 0, 0);
  mastPivot.add(innerGroup);
  const innerStatic = new THREE.Group();
  innerGroup.add(innerStatic);

  for (const s of [-1, 1]) {
    const zI = s * innerHalfZ;
    innerStatic.add(at(nm('innerMastRail', rbox(railDepth * 0.84, innerH, 0.024, M.darkSteel, BEVEL_PRESET.steel)),
      0.01, innerMidY, zI + s * 0.014));
    innerStatic.add(at(nm('innerMastFlange', rbox(0.022, innerH, 0.046, M.darkSteel, BEVEL_PRESET.steel)),
      0.01 + railDepth * 0.40, innerMidY, zI));
    innerStatic.add(at(nm('innerMastFlange', rbox(0.022, innerH, 0.046, M.darkSteel, BEVEL_PRESET.steel)),
      0.01 - railDepth * 0.40, innerMidY, zI));
    // Batang krom silinder angkat yang ikut memanjang bersama innerMast
    innerStatic.add(at(nm('liftCylinderRod', cyl(0.024, 0.024, liftCylH * 0.94, mats.chrome, 18)),
      -0.055, innerTopY - liftCylH * 0.47 - 0.06, s * liftCylZ));
    // Puli rantai angkat (sheave) di puncak innerMast
    const sheave = cyl(0.056, 0.056, 0.036, M.castIron, 20);
    sheave.rotation.x = PI / 2;
    innerStatic.add(at(nm('chainSheave', sheave), 0.02, innerTopY - 0.04, s * liftCylZ));
  }
  const spanInner = innerHalfZ * 2.0 + 0.03;
  innerStatic.add(at(nm('innerMastCrossTop', rbox(0.08, 0.09, spanInner, M.darkSteel, BEVEL_PRESET.steel)),
    0.01, innerTopY - 0.05, 0));
  innerStatic.add(at(nm('innerMastCrossBot', rbox(0.08, 0.08, spanInner, M.darkSteel, BEVEL_PRESET.steel)),
    0.01, innerBotY + 0.06, 0));

  mergeStaticByMaterial(innerStatic, 'innerMast', { recursive: true });

  // === 3. RANTAI ANGKAT (leafChain × 2: sisi belakang & depan puli, skala dinamis) ===
  const chainGeo = new THREE.BoxGeometry(0.014, 1.0, 0.024);
  const rearChains = [];
  const frontChains = [];
  for (const s of [-1, 1]) {
    const cz = s * liftCylZ;
    const rc = nm('liftChainRear', new THREE.Mesh(chainGeo, mats.chrome));
    rc.position.set(-0.028, 0, cz);
    mastPivot.add(rc);
    rearChains.push(rc);

    const fc = nm('liftChainFront', new THREE.Mesh(chainGeo, mats.chrome));
    fc.position.set(0.068, 0, cz);
    mastPivot.add(fc);
    frontChains.push(fc);
  }

  // === 4. KERETA GARPU (forkCarriage), SANDARAN BEBAN (loadBackrest) & GARPU BAJA (steelForks) ===
  const forkThick = spec.forkThick;
  const forkBaseBottomY = 0.06; // 6 cm ground clearance saat garpu turun penuh
  const forkTopWorldY0 = forkBaseBottomY + forkThick;
  const forkTopLocalY0 = forkTopWorldY0 - mastPivotY;
  const forkFaceLocalX = spec.forkFaceX - mastPivotX;

  const carriageGroup = pivot('forkCarriage', 0, forkTopLocalY0, 0);
  mastPivot.add(carriageGroup);
  const carriageStatic = new THREE.Group();
  carriageGroup.add(carriageStatic);

  const carriageW = spec.carriageWidth;
  const carriageH = 0.44;
  const carriageX = forkFaceLocalX - forkThick - 0.032;

  // Pelat rel geser atas & bawah kereta garpu (Class III/IV FEM)
  carriageStatic.add(at(nm('carriageTopBar', rbox(0.048, 0.075, carriageW, M.darkSteel, BEVEL_PRESET.steel)),
    carriageX, carriageH - 0.02, 0));
  carriageStatic.add(at(nm('carriageBotBar', rbox(0.048, 0.075, carriageW, M.darkSteel, BEVEL_PRESET.steel)),
    carriageX, 0.04, 0));
  // 2 pelat vertikal penopang rol pemandu di dalam rel innerMast
  for (const s of [-1, 1]) {
    carriageStatic.add(at(nm('carriageSidePlate', rbox(0.11, carriageH + 0.04, 0.032, M.darkSteel, BEVEL_PRESET.steel)),
      carriageX - 0.04, carriageH * 0.5 + 0.01, s * (innerHalfZ - 0.035)));
    // Rol pemandu atas & bawah
    for (const ry of [0.06, carriageH - 0.02]) {
      const roller = cyl(0.038, 0.038, 0.028, M.steel, 16);
      roller.rotation.x = PI / 2;
      carriageStatic.add(at(nm('carriageRoller', roller), 0.01, ry, s * (innerHalfZ - 0.028)));
    }
  }

  // Sandaran beban (loadBackrest) — kisi baja pelindung belakang palet
  const brH = 0.94;
  const brX = carriageX - 0.015;
  carriageStatic.add(at(nm('loadBackrestTop', rbox(0.036, 0.042, carriageW, M.darkSteel, BEVEL_PRESET.plate)),
    brX, carriageH + brH - 0.04, 0));
  for (const s of [-1, 1]) {
    carriageStatic.add(at(nm('loadBackrestPost', rbox(0.036, brH, 0.042, M.darkSteel, BEVEL_PRESET.plate)),
      brX, carriageH + brH * 0.5 - 0.04, s * (carriageW * 0.5 - 0.021)));
  }
  // 5 bilah vertikal pelindung beban
  const guardBars = 5;
  for (let i = 0; i < guardBars; i++) {
    const gz = THREE.MathUtils.lerp(-carriageW * 0.36, carriageW * 0.36, i / (guardBars - 1));
    carriageStatic.add(at(nm('loadBackrestBar', rbox(0.024, brH - 0.04, 0.024, M.darkSteel, { bevel: 0.004, seg: 1 })),
      brX, carriageH + brH * 0.5 - 0.04, gz));
  }
  // Palang tengah penguat backrest
  carriageStatic.add(at(nm('loadBackrestMid', rbox(0.026, 0.032, carriageW - 0.04, M.darkSteel, { bevel: 0.004, seg: 1 })),
    brX, carriageH + brH * 0.46, 0));

  mergeStaticByMaterial(carriageStatic, 'forkCarriage', { recursive: true });

  // Sepasang garpu baja L-section (steelForks) yang dapat digeser simetris (forkSpread)
  const forkW = spec.forkWidth;
  const shankH = carriageH + 0.06;
  const leftFork = pivot('steelForks', forkFaceLocalX, 0, -0.36);
  const rightFork = pivot('steelForks', forkFaceLocalX, 0, +0.36);
  leftFork.add(nm('steelForks', buildForkBlade(spec.forkLen, shankH, forkThick, forkW, M.darkSteel)));
  rightFork.add(nm('steelForks', buildForkBlade(spec.forkLen, shankH, forkThick, forkW, M.darkSteel)));
  carriageGroup.add(leftFork, rightFork);

  // Titik jangkar dinamis pusat permukaan atas garpu (untuk muatan palet & socket forkCargo)
  const forkCargoAnchor = pivot('forkCargoAnchor', forkFaceLocalX + spec.forkLen * 0.48, 0, 0);
  carriageGroup.add(forkCargoAnchor);

  // === 5. DUA SILINDER TILT HORIZONTAL (tiltCylinder kiri-kanan, R-KIN-02) ===
  const tiltZ = outerHalfZ - 0.03;
  const tiltLocalY = 0.24;
  const tiltMastLocal = [
    new THREE.Vector3(-railDepth * 0.5 - 0.06, tiltLocalY, -tiltZ),
    new THREE.Vector3(-railDepth * 0.5 - 0.06, tiltLocalY, +tiltZ),
  ];
  const tiltChassisWorld = [
    new THREE.Vector3(mastPivotX - 0.68, mastPivotY + tiltLocalY, -tiltZ),
    new THREE.Vector3(mastPivotX - 0.68, mastPivotY + tiltLocalY, +tiltZ),
  ];
  const tiltBarrelLen = 0.44;
  const tiltRodLen = 0.44;
  const tiltPairs = [];
  for (let i = 0; i < 2; i++) {
    const barrel = nm('tiltCylinder', cyl(0.046, 0.046, tiltBarrelLen, M.darkSteel, 20));
    const rod = nm('tiltCylinderRod', cyl(0.025, 0.025, tiltRodLen, mats.chrome, 16));
    root.add(barrel, rod);
    tiltPairs.push({ barrel, rod, pChassis: tiltChassisWorld[i], pMast: tiltMastLocal[i] });
  }

  // Fungsi pembaruan jungkit mast (-6°..+10°; negatif = maju, positif = mundur)
  const setMastTilt = (deg) => {
    const rad = THREE.MathUtils.degToRad(deg);
    mastPivot.rotation.z = rad;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    for (const pair of tiltPairs) {
      const pm = pair.pMast;
      const pMastWorld = new THREE.Vector3(
        mastPivotX + pm.x * cos - pm.y * sin,
        mastPivotY + pm.x * sin + pm.y * cos,
        pm.z
      );
      alignCylinderPair(pair.barrel, pair.rod, pair.pChassis, pMastWorld, tiltBarrelLen, tiltRodLen);
    }
  };

  // Fungsi pembaruan tinggi angkat garpu (0..maxForkHeight) + teleskopik innerMast + rantai dinamis
  const freeLift = spec.maxForkHeight * 0.45;
  const chainRearAnchorY = localBotY + 0.14;
  const setForkLift = (liftM) => {
    const lift = THREE.MathUtils.clamp(liftM, 0, spec.maxForkHeight);
    carriageGroup.position.y = forkTopLocalY0 + lift;

    // innerMast mulai naik di atas free lift (> 45% tinggi angkat maks)
    const innerFrac = lift > freeLift ? (lift - freeLift) / Math.max(0.01, spec.maxForkHeight - freeLift) : 0;
    const innerOffset = innerFrac * maxInnerRise;
    innerGroup.position.y = innerOffset;

    // Rantai angkat belakang (outerMast anchor → puli innerMast) & depan (puli → forkCarriage)
    const sheaveY = innerTopY - 0.04 + innerOffset;
    const rearLen = Math.max(0.10, sheaveY - chainRearAnchorY);
    const frontAnchorY = carriageGroup.position.y + carriageH * 0.72;
    const frontMinY = Math.min(sheaveY, frontAnchorY);
    const frontMaxY = Math.max(sheaveY, frontAnchorY);
    const frontLen = Math.max(0.08, frontMaxY - frontMinY);
    for (let i = 0; i < 2; i++) {
      rearChains[i].scale.y = rearLen;
      rearChains[i].position.y = chainRearAnchorY + rearLen * 0.5;
      frontChains[i].scale.y = frontLen;
      frontChains[i].position.y = frontMinY + frontLen * 0.5;
    }
  };

  // Fungsi geser lebar bentang garpu simetris (0.36..1.15 m, dibatasi lebar carriage)
  const maxAllowedSpread = Math.min(1.15, carriageW - forkW - 0.04);
  const setForkSpread = (spreadM) => {
    const s = THREE.MathUtils.clamp(spreadM, 0.36, maxAllowedSpread);
    leftFork.position.z = -s * 0.5;
    rightFork.position.z = +s * 0.5;
  };

  setMastTilt(0);
  setForkLift(0);
  setForkSpread(Math.min(0.76, maxAllowedSpread));

  return {
    mastPivot,
    outerGroup,
    innerGroup,
    carriageGroup,
    leftFork,
    rightFork,
    forkCargoAnchor,
    forkFaceLocalX,
    setMastTilt,
    setForkLift,
    setForkSpread,
    getInnerMastRise: () => innerGroup.position.y,
    getForkTopWorldY: () => {
      root.updateMatrixWorld(true);
      return forkCargoAnchor.getWorldPosition(new THREE.Vector3()).y;
    },
  };
}
