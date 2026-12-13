// Submodul lengan boom Z-bar (kinematika 4-batang eksak), silinder hidrolik anti-bottom-out,
// bucket curah berongga bertulang pengaku & baut bibir potong (0 tembus belakang), serta muatan biji (R-BULK-01).
// Sumber: 📐 spek/wheel-loader.md (CAT 950 / WA380-8, R-KIN-02, R-MESH-01, R-DETAIL-01, R-BULK-01).
import * as THREE from 'three';
import { M } from '../../../core/materials.js';
import {
  rbox,
  cyl,
  extrude,
  roundedEar,
  facets,
  BEVEL_PRESET,
  at,
  nm,
  pivot,
  mergeStaticByMaterial,
} from '../../../core/helpers.js';
import { createBulkCargoVolume } from '../../../komponen/bulk-cargo.js';
import { alignCylinderPair } from './chassis.js';

const PI = Math.PI;

function rot2D(ox, oy, lx, ly, ang) {
  const c = Math.cos(ang);
  const s = Math.sin(ang);
  return new THREE.Vector3(ox + lx * c - ly * s, oy + lx * s + ly * c, 0);
}

// Arahkan 1 batang kaku (tiltLink) panjang tetap antara titik A dan titik B tanpa pernah di-scale.
function alignRigidFixed(mesh, pA, pB) {
  const dir = new THREE.Vector3().subVectors(pB, pA);
  const len = Math.max(0.05, dir.length());
  mesh.position.copy(pA).add(pB).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.divideScalar(len));
}

export function buildArm(frontPivot, spec, mats) {
  const boomZ = 0.56;
  const alpha0 = THREE.MathUtils.degToRad(spec.boomRestDeg);
  const L = spec.boomLen;
  const endX = L * Math.cos(alpha0);
  const endY = L * Math.sin(alpha0);

  // === 1. LENGAN BOOM (boomArms) — pivot di menara depan (towerX, towerY, 0) ===
  const boomPivot = pivot('boomArms', spec.towerX, spec.towerY, 0);
  frontPivot.add(boomPivot);

  const boomStatic = new THREE.Group();
  boomPivot.add(boomStatic);

  const midX = endX * 0.50;
  const midY = endY * 0.50 + 0.16;
  const boomShape = new THREE.Shape();
  boomShape.moveTo(-0.12, -0.13);
  boomShape.lineTo(midX - 0.10, midY - 0.22);
  boomShape.lineTo(endX - 0.04, endY - 0.095);
  boomShape.lineTo(endX + 0.065, endY - 0.07);
  boomShape.lineTo(endX + 0.075, endY + 0.07);
  boomShape.lineTo(midX + 0.14, midY + 0.20);
  boomShape.lineTo(0.06, 0.15);
  boomShape.lineTo(-0.12, 0.13);
  boomShape.closePath();

  for (const s of [-1, 1]) {
    const armPlate = extrude(boomShape, 0.08, mats.body, { bevel: 0.014, curveSegments: 6, bevelSegments: 1 });
    armPlate.geometry.translate(0, 0, -0.04);
    boomStatic.add(at(nm('boomArmPlate', armPlate), 0, 0, s * boomZ));

    const rearBoss = cyl(0.105, 0.105, 0.15, M.darkSteel);
    rearBoss.rotation.x = PI / 2;
    boomStatic.add(at(nm('boomPivotBoss', rearBoss), 0, 0, s * boomZ));

    const tipBoss = cyl(0.085, 0.085, 0.14, M.darkSteel);
    tipBoss.rotation.x = PI / 2;
    boomStatic.add(at(nm('bucketHingeBoss', tipBoss), endX, endY, s * boomZ));

    // Kuping clevis ganda ujung bulat di bawah boom untuk ujung atas silinder angkat (R-FORM-01)
    for (const dz of [-0.065, 0.065]) {
      const ear = roundedEar(0.18, 0.078, 0.032, M.darkSteel, { name: 'liftClevis' });
      ear.rotation.z = -PI * 0.5;
      boomStatic.add(at(ear, midX - 0.08, midY - 0.14, s * boomZ + dz));
    }
    const liftTopPin = cyl(0.032, 0.032, 0.20, M.steel);
    liftTopPin.rotation.x = PI / 2;
    boomStatic.add(at(nm('liftTopPin', liftTopPin), midX - 0.08, midY - 0.24, s * boomZ));
  }

  const torqueTube = cyl(0.14, 0.14, boomZ * 2.04, mats.body);
  torqueTube.rotation.x = PI / 2;
  boomStatic.add(at(nm('boomTorqueTube', torqueTube), midX + 0.04, midY, 0));

  const bellLocalX = midX + 0.04;
  const bellLocalY = midY + 0.26;
  for (const s of [-1, 1]) {
    const ear = roundedEar(0.26, 0.095, 0.065, mats.body, { name: 'bellcrankTower' });
    ear.rotation.z = PI * 0.5;
    boomStatic.add(at(ear, bellLocalX, midY + 0.06, s * 0.13));
  }
  const bellPin = cyl(0.052, 0.052, 0.38, M.steel);
  bellPin.rotation.x = PI / 2;
  boomStatic.add(at(nm('bellcrankPin', bellPin), bellLocalX, bellLocalY, 0));

  mergeStaticByMaterial(boomStatic, 'boomArms', { recursive: true });

  // === 2. TUAS AYUN Z-BAR (zBarBellcrank) — kinematika 4-batang eksak (0 melar pada tiltLink) ===
  const bellPivot = pivot('zBarBellcrank', bellLocalX, bellLocalY, 0);
  boomPivot.add(bellPivot);

  const bellScale = L / 3.52;
  const bellTopOff = new THREE.Vector2(-0.06 * bellScale, +0.30 * bellScale);
  const bellBotOff = new THREE.Vector2(+0.04, -0.52);
  const bellShape = new THREE.Shape();
  bellShape.moveTo(bellTopOff.x - 0.08, bellTopOff.y + 0.08);
  bellShape.lineTo(bellTopOff.x + 0.09, bellTopOff.y + 0.06);
  bellShape.lineTo(0.14, 0.06);
  bellShape.lineTo(bellBotOff.x + 0.09, bellBotOff.y - 0.06);
  bellShape.lineTo(bellBotOff.x - 0.08, bellBotOff.y - 0.08);
  bellShape.lineTo(-0.12, -0.06);
  bellShape.closePath();

  const bellMesh = extrude(bellShape, 0.14, M.darkSteel, { bevel: 0.012, curveSegments: 6, bevelSegments: 1 });
  bellMesh.geometry.translate(0, 0, -0.07);
  bellPivot.add(nm('zBarBellcrank', bellMesh));

  // === 3. BUCKET CURAH BERONGGA (dinding belakang di x >= +0,14 agar 0 tembus ujung boom!) ===
  const bucketPivot = pivot('grainBucket', endX, endY, 0);
  boomPivot.add(bucketPivot);

  const bW = spec.bucketWidth;
  const bHalfW = bW * 0.5;
  const bDepth = spec.bucketDepth;
  const bH = spec.bucketHeight;
  const floorY = -0.34;
  const shellT = 0.036;
  const bxOff = 0.14; // geser rongga bucket ke depan +14 cm sehingga engsel boom selalu bersih di BELAKANG dinding bucket!

  const bucketStatic = new THREE.Group();
  bucketPivot.add(bucketStatic);

  // Profil C melengkung halus (R-MESH-01: berongga nyata, bebas tembus boom!)
  const shellShape = new THREE.Shape();
  shellShape.moveTo(bxOff + 0.40, floorY + bH);
  shellShape.quadraticCurveTo(bxOff - 0.02, floorY + bH * 0.78, bxOff + 0.02, floorY + bH * 0.36);
  shellShape.quadraticCurveTo(bxOff + 0.04, floorY - shellT, bxOff + 0.28, floorY - shellT);
  shellShape.lineTo(bxOff + bDepth - 0.06, floorY - shellT);
  shellShape.lineTo(bxOff + bDepth - 0.06, floorY + 0.004);
  shellShape.lineTo(bxOff + 0.30, floorY);
  shellShape.quadraticCurveTo(bxOff + 0.08, floorY + 0.02, bxOff + 0.07, floorY + bH * 0.36);
  shellShape.quadraticCurveTo(bxOff + 0.05, floorY + bH * 0.74, bxOff + 0.43, floorY + bH - shellT);
  shellShape.closePath();

  const shellMesh = extrude(shellShape, bW - 0.04, M.darkSteel, { bevel: 0.006, curveSegments: 12, bevelSegments: 1 });
  shellMesh.geometry.translate(0, 0, -(bW - 0.04) * 0.5);
  bucketStatic.add(nm('bucketShell', shellMesh));

  // 4 tulang pengaku punggung luar bucket (wear ribs / wrap-around straps, R-DETAIL-01)
  const ribShape = new THREE.Shape();
  ribShape.moveTo(bxOff + 0.38, floorY + bH - 0.02);
  ribShape.quadraticCurveTo(bxOff - 0.055, floorY + bH * 0.78, bxOff - 0.015, floorY + bH * 0.36);
  ribShape.quadraticCurveTo(bxOff + 0.01, floorY - shellT - 0.032, bxOff + 0.28, floorY - shellT - 0.032);
  ribShape.lineTo(bxOff + bDepth - 0.14, floorY - shellT - 0.032);
  ribShape.lineTo(bxOff + bDepth - 0.14, floorY - shellT + 0.002);
  ribShape.lineTo(bxOff + 0.28, floorY - shellT + 0.002);
  ribShape.quadraticCurveTo(bxOff + 0.045, floorY - shellT + 0.002, bxOff + 0.022, floorY + bH * 0.36);
  ribShape.quadraticCurveTo(bxOff - 0.015, floorY + bH * 0.78, bxOff + 0.40, floorY + bH - 0.02);
  ribShape.closePath();
  for (const rz of [-bHalfW * 0.72, -bHalfW * 0.26, bHalfW * 0.26, bHalfW * 0.72]) {
    const rib = extrude(ribShape, 0.065, M.castIron, { bevel: 0.006, curveSegments: 10, bevelSegments: 1 });
    rib.geometry.translate(0, 0, -0.0325);
    bucketStatic.add(at(nm('bucketWearRib', rib), 0, 0, rz));
  }

  // Pelat dinding samping kiri & kanan + bibir pemotong samping (side cutters)
  const sideShape = new THREE.Shape();
  sideShape.moveTo(bxOff + 0.42, floorY + bH);
  sideShape.quadraticCurveTo(bxOff - 0.02, floorY + bH * 0.78, bxOff + 0.02, floorY + bH * 0.36);
  sideShape.quadraticCurveTo(bxOff + 0.04, floorY - shellT, bxOff + 0.28, floorY - shellT);
  sideShape.lineTo(bxOff + bDepth, floorY - shellT);
  sideShape.lineTo(bxOff + bDepth - 0.06, floorY + 0.14);
  sideShape.lineTo(bxOff + 0.46, floorY + bH - 0.02);
  sideShape.closePath();

  for (const s of [-1, 1]) {
    const sp = extrude(sideShape, 0.032, M.darkSteel, { bevel: 0.006, curveSegments: 8, bevelSegments: 1 });
    sp.geometry.translate(0, 0, -0.016);
    bucketStatic.add(at(nm('bucketSidePlate', sp), 0, 0, s * (bHalfW - 0.016)));
    const scAng = Math.atan2(bH - 0.16, -(bDepth - 0.52));
    const scLen = Math.hypot(bH - 0.16, bDepth - 0.52) * 0.55;
    const sc = rbox(0.08, scLen, 0.024, M.steel, { bevel: 0.004, seg: 1 });
    sc.position.set(bxOff + bDepth - 0.34, floorY + 0.44, s * (bHalfW + 0.006));
    sc.rotation.z = scAng - PI * 0.5;
    bucketStatic.add(nm('bucketSideCutter', sc));
  }

  // Bibir potong rata baut-on + 11 baut hex
  bucketStatic.add(at(nm('cuttingEdge', rbox(0.18, 0.038, bW + 0.02, M.steel, { bevel: 0.005, seg: 1 })),
    bxOff + bDepth + 0.02, floorY - shellT * 0.45, 0));
  for (let i = 0; i < 11; i++) {
    const bz = THREE.MathUtils.lerp(-bHalfW + 0.12, bHalfW - 0.12, i / 10);
    bucketStatic.add(at(nm('cuttingEdgeBolt', cyl(0.014, 0.014, 0.052, M.castIron, facets(6))),
      bxOff + bDepth - 0.02, floorY - shellT * 0.45 + 0.012, bz));
  }

  // Kuping engsel belakang bucket ujung bulat (menempel belakang dinding luar bucket di x = +0,16 -> pin di x = 0!)
  const bucketUpperLug = new THREE.Vector2(0.02, 0.38);
  for (const s of [-1, 1]) {
    for (const dz of [-0.085, 0.085]) {
      const ear = roundedEar(0.18, 0.092, 0.044, M.darkSteel, { name: 'bucketBoomEar' });
      ear.rotation.z = PI; // ujung bulat mengarah ke -X (poros pin x=0), pangkal menempel ke belakang bucket (x=+0,18)
      bucketStatic.add(at(ear, 0.18, 0, s * boomZ + dz));
    }
    const hingePin = cyl(0.044, 0.044, 0.26, M.steel);
    hingePin.rotation.x = PI / 2;
    bucketStatic.add(at(nm('bucketBoomPin', hingePin), 0, 0, s * boomZ));
  }
  for (const s of [-1, 1]) {
    const ear = roundedEar(0.18, 0.088, 0.046, M.darkSteel, { name: 'bucketTiltEar' });
    ear.rotation.z = PI;
    bucketStatic.add(at(ear, bucketUpperLug.x + 0.18, bucketUpperLug.y, s * 0.088));
  }
  const tiltEarPin = cyl(0.042, 0.042, 0.26, M.steel);
  tiltEarPin.rotation.x = PI / 2;
  bucketStatic.add(at(nm('bucketTiltPin', tiltEarPin), bucketUpperLug.x, bucketUpperLug.y, 0));

  // Pelindung tumpah atas miring (spillGuard) + bibir penahan atas
  const sgBaseX = bxOff + 0.40;
  const sgBaseY = floorY + bH;
  const sgTopX = bxOff + 0.28;
  const sgTopY = sgBaseY + 0.30;
  const sgW = bW - 0.06;
  const sgBarH = Math.hypot(sgTopX - sgBaseX, sgTopY - sgBaseY);
  const sgAng = Math.atan2(sgBaseX - sgTopX, sgTopY - sgBaseY);
  const sgGroup = new THREE.Group();
  sgGroup.position.set((sgBaseX + sgTopX) * 0.5, (sgBaseY + sgTopY) * 0.5, 0);
  sgGroup.rotation.z = sgAng;
  sgGroup.add(at(nm('spillGuard', rbox(0.040, 0.044, sgW, M.darkSteel, { bevel: 0.005, seg: 1 })), 0, sgBarH * 0.5, 0));
  sgGroup.add(at(nm('spillGuard', rbox(0.036, 0.042, sgW, M.darkSteel, { bevel: 0.004, seg: 1 })), 0, -sgBarH * 0.5 + 0.02, 0));
  sgGroup.add(at(nm('spillGuard', rbox(0.030, 0.028, sgW, M.darkSteel, { bevel: 0.004, seg: 1 })), 0, 0, 0));
  sgGroup.add(at(nm('spillGuardLip', rbox(0.09, 0.026, sgW, M.darkSteel, { bevel: 0.004, seg: 1 })), 0.045, sgBarH * 0.5 + 0.01, 0));
  for (let i = 0; i < 9; i++) {
    const zPos = THREE.MathUtils.lerp(-sgW * 0.48, sgW * 0.48, i / 8);
    sgGroup.add(at(nm('spillGuardBar', rbox(0.028, sgBarH, 0.028, M.darkSteel, { bevel: 0.003, seg: 1 })), 0, 0, zPos));
  }
  bucketStatic.add(sgGroup);

  mergeStaticByMaterial(bucketStatic, 'grainBucket', { recursive: true });

  // === 4. MUATAN BIJI CURAH CUMBUNG ALAMI DI DALAM BUCKET (R-BULK-01) ===
  const cargoXMin = bxOff + 0.14;
  const cargoXMax = bxOff + bDepth - 0.10;
  const cargoCenterX = (cargoXMin + cargoXMax) * 0.5;
  const cargoHalfX = (cargoXMax - cargoXMin) * 0.5;
  const cargoHalfZ = bHalfW - 0.055;
  const cargoH = bH * 0.92;

  const bucketCargo = createBulkCargoVolume({
    name: 'bucketCargo',
    material: mats.grain,
    angleOfReposeDeg: 29,
    nx: 14,
    nz: 16,
    uvScale: 1.4,
    cavity: {
      height: cargoH,
      xHalf: (y) => {
        const u = THREE.MathUtils.clamp(y / cargoH, 0, 1);
        return Math.max(0.14, cargoHalfX * (1 - u * 0.28));
      },
      zHalf: () => cargoHalfZ,
      yFloor: () => 0.01,
      // Kubah cembung alami di tengah-belakang bucket lalu melandai halus ke bibir depan (tidak datar seperti papan!)
      yCeiling: (x, z) => {
        const fx = THREE.MathUtils.clamp((x + cargoHalfX) / (cargoHalfX * 2), 0, 1);
        const fz = Math.min(1, Math.abs(z) / Math.max(0.1, cargoHalfZ));
        const crown = Math.sin(Math.pow(1 - fx, 0.85) * PI) * 0.26 * (1 - 0.45 * fz * fz);
        return THREE.MathUtils.lerp(cargoH * 0.90, 0.16, Math.pow(fx, 1.35)) + crown;
      },
    },
  });
  bucketCargo.mesh.position.set(cargoCenterX, floorY + 0.01, 0);
  bucketPivot.add(bucketCargo.mesh);

  const bucketMouthAnchor = pivot('bucketMouthAnchor', bxOff + bDepth + 0.06, floorY, 0);
  bucketPivot.add(bucketMouthAnchor);

  // === 5. KINEMATIKA 4-BATANG Z-BAR EKSAK & SILINDER HIDROLIK ANTI-BOTTOM-OUT (R-KIN-02) ===
  const rBell = bellBotOff.length();
  const baseBotAng = Math.atan2(bellBotOff.y, bellBotOff.x);
  const pBellBot0 = new THREE.Vector2(bellLocalX + bellBotOff.x, bellLocalY + bellBotOff.y);
  const pBucketU0 = new THREE.Vector2(endX + bucketUpperLug.x, endY + bucketUpperLug.y);
  const tiltLinkFixedLen = pBellBot0.distanceTo(pBucketU0);

  const solveBellRad = (tiltRad) => {
    const c = Math.cos(tiltRad);
    const s = Math.sin(tiltRad);
    const ux = endX + bucketUpperLug.x * c - bucketUpperLug.y * s;
    const uy = endY + bucketUpperLug.x * s + bucketUpperLug.y * c;
    const dx = ux - bellLocalX;
    const dy = uy - bellLocalY;
    const d = Math.max(1e-4, Math.hypot(dx, dy));
    const a = (rBell * rBell - tiltLinkFixedLen * tiltLinkFixedLen + d * d) / (2 * d);
    const h = Math.sqrt(Math.max(0, rBell * rBell - a * a));
    const mx = bellLocalX + (a / d) * dx;
    const my = bellLocalY + (a / d) * dy;
    const ex = mx + (h / d) * dy;
    const ey = my - (h / d) * dx;
    return Math.atan2(ey - bellLocalY, ex - bellLocalX) - baseBotAng;
  };

  const liftBasePos = [
    new THREE.Vector3(spec.towerX - 0.08, spec.frameY + 0.24, -boomZ),
    new THREE.Vector3(spec.towerX - 0.08, spec.frameY + 0.24, +boomZ),
  ];
  const liftBoomLocal = [
    new THREE.Vector3(midX - 0.08, midY - 0.24, -boomZ),
    new THREE.Vector3(midX - 0.08, midY - 0.24, +boomZ),
  ];
  const tiltBase = new THREE.Vector3(spec.towerX - 0.06, spec.towerY + 0.38, 0);

  let liftMin = Infinity, liftMax = 0;
  let tiltMin = Infinity, tiltMax = 0;
  for (let bl = -8; bl <= 52; bl += 4) {
    const bRad = THREE.MathUtils.degToRad(bl);
    const pLiftTop = rot2D(spec.towerX, spec.towerY, liftBoomLocal[0].x, liftBoomLocal[0].y, bRad);
    pLiftTop.z = liftBoomLocal[0].z;
    const ld = liftBasePos[0].distanceTo(pLiftTop);
    liftMin = Math.min(liftMin, ld);
    liftMax = Math.max(liftMax, ld);

    const bellOrigin = rot2D(spec.towerX, spec.towerY, bellLocalX, bellLocalY, bRad);
    for (let bt = -50; bt <= 45; bt += 5) {
      const bellRad = solveBellRad(THREE.MathUtils.degToRad(bt));
      const pBellTop = rot2D(bellOrigin.x, bellOrigin.y, bellTopOff.x, bellTopOff.y, bRad + bellRad);
      const td = tiltBase.distanceTo(pBellTop);
      tiltMin = Math.min(tiltMin, td);
      tiltMax = Math.max(tiltMax, td);
    }
  }

  const liftBarrelLen = +(liftMin - 0.08).toFixed(3);
  const liftRodLen = +Math.min(liftBarrelLen, Math.max(liftMax - liftBarrelLen + 0.18, liftBarrelLen * 0.85)).toFixed(3);
  const tiltBarrelLen = +(tiltMin - 0.08).toFixed(3);
  const tiltRodLen = +Math.min(tiltBarrelLen, Math.max(tiltMax - tiltBarrelLen + 0.16, tiltBarrelLen * 0.88)).toFixed(3);

  const liftPairs = [];
  for (let i = 0; i < 2; i++) {
    const barrel = nm('liftCylinder', cyl(0.082, 0.082, liftBarrelLen, M.darkSteel));
    const rod = nm('liftCylinderRod', cyl(0.044, 0.044, liftRodLen, mats.chrome));
    frontPivot.add(barrel, rod);
    liftPairs.push({ barrel, rod, base: liftBasePos[i], boomLoc: liftBoomLocal[i] });
  }

  const tiltBarrel = nm('tiltCylinder', cyl(0.088, 0.088, tiltBarrelLen, M.darkSteel));
  const tiltRod = nm('tiltCylinderRod', cyl(0.048, 0.048, tiltRodLen, mats.chrome));
  frontPivot.add(tiltBarrel, tiltRod);

  const tiltLink = nm('tiltLink', rbox(0.10, tiltLinkFixedLen, 0.11, M.darkSteel, { bevel: 0.010, seg: 1 }));
  frontPivot.add(tiltLink);

  let curBoomDeg = 0;
  let curTiltDeg = 0;
  let curLoad = 0.75;

  const updateKinematics = () => {
    const boomRad = THREE.MathUtils.degToRad(curBoomDeg);
    const tiltRad = THREE.MathUtils.degToRad(curTiltDeg);
    const bellRad = solveBellRad(tiltRad);

    boomPivot.rotation.z = boomRad;
    bucketPivot.rotation.z = tiltRad;
    bellPivot.rotation.z = bellRad;

    for (const lp of liftPairs) {
      const pTop = rot2D(spec.towerX, spec.towerY, lp.boomLoc.x, lp.boomLoc.y, boomRad);
      pTop.z = lp.boomLoc.z;
      alignCylinderPair(lp.barrel, lp.rod, lp.base, pTop, liftBarrelLen, liftRodLen);
    }

    const bellOrigin = rot2D(spec.towerX, spec.towerY, bellLocalX, bellLocalY, boomRad);
    const bellWorldAng = boomRad + bellRad;
    const pBellTop = rot2D(bellOrigin.x, bellOrigin.y, bellTopOff.x, bellTopOff.y, bellWorldAng);
    const pBellBot = rot2D(bellOrigin.x, bellOrigin.y, bellBotOff.x, bellBotOff.y, bellWorldAng);

    alignCylinderPair(tiltBarrel, tiltRod, tiltBase, pBellTop, tiltBarrelLen, tiltRodLen);

    const bucketOrigin = rot2D(spec.towerX, spec.towerY, endX, endY, boomRad);
    const pBucketUpper = rot2D(bucketOrigin.x, bucketOrigin.y, bucketUpperLug.x, bucketUpperLug.y, boomRad + tiltRad);
    alignRigidFixed(tiltLink, pBellBot, pBucketUpper);
  };

  updateKinematics();
  bucketCargo.setLevel(curLoad);

  return {
    boomPivot,
    bucketPivot,
    bellPivot,
    bucketMouthAnchor,
    bucketCargo,
    kinematicsMetrics: {
      tiltLinkFixedLen,
      liftBarrelLen,
      liftRodLen,
      liftMin,
      liftMax,
      tiltBarrelLen,
      tiltRodLen,
      tiltMin,
      tiltMax,
      checkCurrentLinkErr: () => {
        const boomRad = THREE.MathUtils.degToRad(curBoomDeg);
        const tiltRad = THREE.MathUtils.degToRad(curTiltDeg);
        const bellRad = solveBellRad(tiltRad);
        const bellOrigin = rot2D(spec.towerX, spec.towerY, bellLocalX, bellLocalY, boomRad);
        const pBellBot = rot2D(bellOrigin.x, bellOrigin.y, bellBotOff.x, bellBotOff.y, boomRad + bellRad);
        const bucketOrigin = rot2D(spec.towerX, spec.towerY, endX, endY, boomRad);
        const pBucketUpper = rot2D(bucketOrigin.x, bucketOrigin.y, bucketUpperLug.x, bucketUpperLug.y, boomRad + tiltRad);
        return Math.abs(pBellBot.distanceTo(pBucketUpper) - tiltLinkFixedLen);
      },
    },
    setBoomLift: (deg) => { curBoomDeg = deg; updateKinematics(); },
    setBucketTilt: (deg) => { curTiltDeg = deg; updateKinematics(); },
    setGrainLoad: (v) => { curLoad = v; bucketCargo.setLevel(v); },
    getHingePinY: () => {
      const boomRad = THREE.MathUtils.degToRad(curBoomDeg);
      return spec.towerY + endX * Math.sin(boomRad) + endY * Math.cos(boomRad);
    },
  };
}
