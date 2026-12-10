// Submodul lengan boom Z-bar, 2 silinder angkat, silinder jungkit, bellcrank, batang dorong,
// bucket curah berongga (bibir rata + spill guard), dan muatan biji terklip (createBulkCargoVolume).
// Sumber: 📐 spek/wheel-loader.md (CAT 950 / WA380-8, R-KIN-02, R-MESH-01, R-BULK-01).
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
import { createBulkCargoVolume } from '../../../komponen/bulk-cargo.js';
import { alignCylinderPair } from './chassis.js';

const PI = Math.PI;

function rot2D(ox, oy, lx, ly, ang) {
  const c = Math.cos(ang);
  const s = Math.sin(ang);
  return new THREE.Vector3(ox + lx * c - ly * s, oy + lx * s + ly * c, 0);
}

// Arahkan 1 batang kaku (tiltLink) tepat antara dua titik 3D di ruang parent.
function alignRigidLink(mesh, pA, pB) {
  const dir = new THREE.Vector3().subVectors(pB, pA);
  const len = Math.max(0.05, dir.length());
  mesh.position.copy(pA).add(pB).multiplyScalar(0.5);
  mesh.scale.set(1, len, 1);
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

  // Profil lengan boom Z-bar melengkung sedikit di tengah (extrude tebal 8 cm × 2 sisi)
  const midX = endX * 0.50;
  const midY = endY * 0.50 + 0.16;
  const boomShape = new THREE.Shape();
  boomShape.moveTo(-0.14, -0.14);
  boomShape.lineTo(midX - 0.10, midY - 0.22);
  boomShape.lineTo(endX - 0.04, endY - 0.12);
  boomShape.lineTo(endX + 0.12, endY - 0.06);
  boomShape.lineTo(endX + 0.12, endY + 0.10);
  boomShape.lineTo(midX + 0.14, midY + 0.20);
  boomShape.lineTo(0.06, 0.16);
  boomShape.lineTo(-0.14, 0.14);
  boomShape.closePath();

  for (const s of [-1, 1]) {
    const armPlate = extrude(boomShape, 0.08, mats.body, { bevel: 0.014, curveSegments: 6, bevelSegments: 1 });
    armPlate.geometry.translate(0, 0, -0.04);
    boomStatic.add(at(nm('boomArmPlate', armPlate), 0, 0, s * boomZ));

    // Boss pin menara & boss pin bucket di ujung lengan
    const rearBoss = cyl(0.11, 0.11, 0.16, M.darkSteel);
    rearBoss.rotation.x = PI / 2;
    boomStatic.add(at(nm('boomPivotBoss', rearBoss), 0, 0, s * boomZ));

    const tipBoss = cyl(0.095, 0.095, 0.16, M.darkSteel);
    tipBoss.rotation.x = PI / 2;
    boomStatic.add(at(nm('bucketHingeBoss', tipBoss), endX, endY, s * boomZ));

    // Kuping dudukan atas silinder angkat di bawah boom
    boomStatic.add(at(nm('liftClevis', rbox(0.24, 0.18, 0.14, M.darkSteel, BEVEL_PRESET.steel)),
      midX - 0.08, midY - 0.24, s * boomZ));
  }

  // Palang torsi silinder besar penghubung 2 lengan boom + menara engsel bellcrank di tengah
  const torqueTube = cyl(0.14, 0.14, boomZ * 2.04, mats.body);
  torqueTube.rotation.x = PI / 2;
  boomStatic.add(at(nm('boomTorqueTube', torqueTube), midX + 0.04, midY, 0));

  const bellLocalX = midX + 0.04;
  const bellLocalY = midY + 0.24;
  for (const s of [-1, 1]) {
    boomStatic.add(at(nm('bellcrankTower', rbox(0.26, 0.34, 0.07, mats.body, BEVEL_PRESET.steel)),
      bellLocalX, midY + 0.14, s * 0.13));
  }
  const bellPin = cyl(0.055, 0.055, 0.38, M.steel);
  bellPin.rotation.x = PI / 2;
  boomStatic.add(at(nm('bellcrankPin', bellPin), bellLocalX, bellLocalY, 0));

  mergeStaticByMaterial(boomStatic, 'boomArms', { recursive: true });

  // === 2. TUAS AYUN Z-BAR (zBarBellcrank) — pivot di atas palang torsi boom ===
  const bellPivot = pivot('zBarBellcrank', bellLocalX, bellLocalY, 0);
  boomPivot.add(bellPivot);

  const bellTopOff = new THREE.Vector2(-0.14, +0.58); // titik sambung batang silinder jungkit
  const bellBotOff = new THREE.Vector2(+0.20, -0.44); // titik sambung batang dorong (tiltLink)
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

  // === 3. BUCKET CURAH BERONGGA (grainBucket), SPILL GUARD & MUATAN BIJI (bucketCargo) ===
  const bucketPivot = pivot('grainBucket', endX, endY, 0);
  boomPivot.add(bucketPivot);

  const bW = spec.bucketWidth;
  const bHalfW = bW * 0.5;
  const bDepth = spec.bucketDepth; // 1.36 m standar, 1.22 m kompak
  const bH = spec.bucketHeight;    // 1.24 m standar, 1.12 m kompak
  const floorY = -0.34;            // bidang dalam lantai bucket
  const shellT = 0.036;            // tebal dinding baja bucket

  const bucketStatic = new THREE.Group();
  bucketPivot.add(bucketStatic);

  // Profil C melengkung halus untuk dinding belakang & lantai bucket (R-MESH-01: benar-benar berongga!)
  const shellShape = new THREE.Shape();
  // Kontur luar (dari bibir atas -> lengkung belakang -> lantai bawah -> bibir potong depan)
  shellShape.moveTo(0.40, floorY + bH);
  shellShape.quadraticCurveTo(-0.02, floorY + bH * 0.78, 0.02, floorY + bH * 0.36);
  shellShape.quadraticCurveTo(0.04, floorY - shellT, 0.28, floorY - shellT);
  shellShape.lineTo(bDepth, floorY - shellT);
  // Bibir potong rata tajam di depan (tanpa gigi batu!)
  shellShape.lineTo(bDepth + 0.06, floorY - shellT * 0.3);
  shellShape.lineTo(bDepth, floorY + 0.008);
  // Kontur dalam (kembali sepanjang lantai dalam & lengkung dalam)
  shellShape.lineTo(0.30, floorY);
  shellShape.quadraticCurveTo(0.08, floorY + 0.02, 0.07, floorY + bH * 0.36);
  shellShape.quadraticCurveTo(0.05, floorY + bH * 0.74, 0.43, floorY + bH - shellT);
  shellShape.closePath();

  const shellMesh = extrude(shellShape, bW - 0.04, M.darkSteel, { bevel: 0.006, curveSegments: 10, bevelSegments: 1 });
  shellMesh.geometry.translate(0, 0, -(bW - 0.04) * 0.5);
  bucketStatic.add(nm('bucketShell', shellMesh));

  // Pelat dinding samping kiri & kanan (contoured side cutters)
  const sideShape = new THREE.Shape();
  sideShape.moveTo(0.42, floorY + bH);
  sideShape.quadraticCurveTo(-0.02, floorY + bH * 0.78, 0.02, floorY + bH * 0.36);
  sideShape.quadraticCurveTo(0.04, floorY - shellT, 0.28, floorY - shellT);
  sideShape.lineTo(bDepth, floorY - shellT);
  sideShape.lineTo(bDepth - 0.06, floorY + 0.14);
  sideShape.lineTo(0.46, floorY + bH - 0.02);
  sideShape.closePath();

  for (const s of [-1, 1]) {
    const sp = extrude(sideShape, 0.032, M.darkSteel, { bevel: 0.006, curveSegments: 8, bevelSegments: 1 });
    sp.geometry.translate(0, 0, -0.016);
    bucketStatic.add(at(nm('bucketSidePlate', sp), 0, 0, s * (bHalfW - 0.016)));
  }

  // Bibir potong rata baut-on (straight bolt-on cutting edge) — aksen baja terang tanpa gigi!
  bucketStatic.add(at(nm('cuttingEdge', rbox(0.18, 0.032, bW + 0.02, M.steel, { bevel: 0.004, seg: 1 })),
    bDepth - 0.02, floorY - shellT * 0.45, 0));

  // Kuping engsel belakang bucket (2 pasang bawah untuk boom + 1 pasang atas untuk tiltLink)
  const bucketUpperLug = new THREE.Vector2(-0.06, floorY + bH * 0.76);
  for (const s of [-1, 1]) {
    bucketStatic.add(at(nm('bucketBoomEar', rbox(0.24, 0.22, 0.10, M.darkSteel, BEVEL_PRESET.steel)),
      -0.02, 0, s * (boomZ + 0.08)));
    bucketStatic.add(at(nm('bucketBoomEar', rbox(0.24, 0.22, 0.10, M.darkSteel, BEVEL_PRESET.steel)),
      -0.02, 0, s * (boomZ - 0.08)));
  }
  for (const s of [-1, 1]) {
    bucketStatic.add(at(nm('bucketTiltEar', rbox(0.24, 0.22, 0.06, M.darkSteel, BEVEL_PRESET.steel)),
      bucketUpperLug.x + 0.04, bucketUpperLug.y, s * 0.09));
  }
  const tiltEarPin = cyl(0.042, 0.042, 0.26, M.steel);
  tiltEarPin.rotation.x = PI / 2;
  bucketStatic.add(at(nm('bucketTiltPin', tiltEarPin), bucketUpperLug.x, bucketUpperLug.y, 0));

  // Pelindung tumpah atas miring (spillGuard) — bingkai baja + kisi batang agar biji tidak tumpah ke belakang
  const sgBaseX = 0.40;
  const sgBaseY = floorY + bH;
  const sgTopX = 0.26;
  const sgTopY = sgBaseY + 0.30;
  const sgW = bW - 0.12;
  const sgBarH = Math.hypot(sgTopX - sgBaseX, sgTopY - sgBaseY);
  const sgAng = Math.atan2(sgBaseX - sgTopX, sgTopY - sgBaseY);
  const sgGroup = new THREE.Group();
  sgGroup.position.set((sgBaseX + sgTopX) * 0.5, (sgBaseY + sgTopY) * 0.5, 0);
  sgGroup.rotation.z = sgAng;
  // Palang atas & bawah spill guard
  sgGroup.add(at(nm('spillGuard', rbox(0.036, 0.042, sgW, M.darkSteel, { bevel: 0.004, seg: 1 })), 0, sgBarH * 0.5, 0));
  sgGroup.add(at(nm('spillGuard', rbox(0.036, 0.042, sgW, M.darkSteel, { bevel: 0.004, seg: 1 })), 0, -sgBarH * 0.5 + 0.02, 0));
  sgGroup.add(at(nm('spillGuard', rbox(0.030, 0.028, sgW, M.darkSteel, { bevel: 0.004, seg: 1 })), 0, 0, 0));
  // 9 kisi tegak spill guard
  for (let i = 0; i < 9; i++) {
    const zPos = THREE.MathUtils.lerp(-sgW * 0.48, sgW * 0.48, i / 8);
    sgGroup.add(at(nm('spillGuardBar', rbox(0.028, sgBarH, 0.028, M.darkSteel, { bevel: 0.003, seg: 1 })), 0, 0, zPos));
  }
  bucketStatic.add(sgGroup);

  mergeStaticByMaterial(bucketStatic, 'grainBucket', { recursive: true });

  // === 4. MUATAN BIJI CURAH TERKLIP DI DALAM BUCKET (createBulkCargoVolume, R-BULK-01) ===
  const cargoXMin = 0.14;
  const cargoXMax = bDepth - 0.10;
  const cargoCenterX = (cargoXMin + cargoXMax) * 0.5;
  const cargoHalfX = (cargoXMax - cargoXMin) * 0.5;
  const cargoHalfZ = bHalfW - 0.055;
  const cargoH = bH * 0.88;

  const bucketCargo = createBulkCargoVolume({
    name: 'bucketCargo',
    material: mats.grain,
    angleOfReposeDeg: 27,
    nx: 10,
    nz: 12,
    uvScale: 1.4,
    cavity: {
      height: cargoH,
      // Menyempit sedikit di puncak agar selalu berada di dalam lengkung C & sisi miring bucket
      xHalf: (y) => {
        const u = THREE.MathUtils.clamp(y / cargoH, 0, 1);
        return Math.max(0.14, cargoHalfX * (1 - u * 0.34));
      },
      zHalf: () => cargoHalfZ,
      yFloor: () => 0.01,
      // Langit-langit miring turun ke arah bibir depan (+x) agar tidak pernah menembus keluar dinding
      yCeiling: (x) => {
        const fx = THREE.MathUtils.clamp((x + cargoHalfX) / (cargoHalfX * 2), 0, 1);
        return THREE.MathUtils.lerp(cargoH * 0.96, 0.16, Math.pow(fx, 1.35));
      },
    },
  });
  bucketCargo.mesh.position.set(cargoCenterX, floorY + 0.01, 0);
  bucketPivot.add(bucketCargo.mesh);

  // Titik jangkar socket bucketMouth tepat di bibir potong depan
  const bucketMouthAnchor = pivot('bucketMouthAnchor', bDepth + 0.04, floorY, 0);
  bucketPivot.add(bucketMouthAnchor);

  // === 5. SILINDER HIDROLIK ANGKAT (×2), SILINDER JUNGKIT (×1), & BATANG DORONG Z-BAR ===
  const liftBarrelLen = L * 0.44;
  const liftRodLen = L * 0.44;
  const liftBasePos = [
    new THREE.Vector3(spec.towerX - 0.08, spec.frameY + 0.24, -boomZ),
    new THREE.Vector3(spec.towerX - 0.08, spec.frameY + 0.24, +boomZ),
  ];
  const liftBoomLocal = [
    new THREE.Vector3(midX - 0.08, midY - 0.24, -boomZ),
    new THREE.Vector3(midX - 0.08, midY - 0.24, +boomZ),
  ];
  const liftPairs = [];
  for (let i = 0; i < 2; i++) {
    const barrel = nm('liftCylinder', cyl(0.082, 0.082, liftBarrelLen, M.darkSteel));
    const rod = nm('liftCylinderRod', cyl(0.044, 0.044, liftRodLen, mats.chrome));
    frontPivot.add(barrel, rod);
    liftPairs.push({ barrel, rod, base: liftBasePos[i], boomLoc: liftBoomLocal[i] });
  }

  // Silinder jungkit tengah atas (tiltCylinder)
  const tiltBarrelLen = L * 0.40;
  const tiltRodLen = L * 0.42;
  const tiltBase = new THREE.Vector3(spec.towerX - 0.06, spec.towerY + 0.38, 0);
  const tiltBarrel = nm('tiltCylinder', cyl(0.088, 0.088, tiltBarrelLen, M.darkSteel));
  const tiltRod = nm('tiltCylinderRod', cyl(0.048, 0.048, tiltRodLen, mats.chrome));
  frontPivot.add(tiltBarrel, tiltRod);

  // Batang dorong bawah Z-bar (tiltLink) — panjang unit 1 m di-scale dinamis antara bellcrank & bucket
  const tiltLink = nm('tiltLink', rbox(0.10, 1.0, 0.11, M.darkSteel, { bevel: 0.010, seg: 1 }));
  frontPivot.add(tiltLink);

  let curBoomDeg = 0;
  let curTiltDeg = 0;
  let curLoad = 0.75;

  const updateKinematics = () => {
    const boomRad = THREE.MathUtils.degToRad(curBoomDeg);
    const tiltRad = THREE.MathUtils.degToRad(curTiltDeg);

    boomPivot.rotation.z = boomRad;
    bucketPivot.rotation.z = tiltRad;
    // Z-bar bellcrank berayun sinkron dengan sudut jungkit bucket
    const bellRad = tiltRad * 0.68;
    bellPivot.rotation.z = bellRad;

    // 1. Arahkan 2 silinder angkat (liftCylinder) di ruang frontPivot
    for (const lp of liftPairs) {
      const pTop = rot2D(spec.towerX, spec.towerY, lp.boomLoc.x, lp.boomLoc.y, boomRad);
      pTop.z = lp.boomLoc.z;
      alignCylinderPair(lp.barrel, lp.rod, lp.base, pTop, liftBarrelLen, liftRodLen);
    }

    // 2. Posisi poros bellcrank di ruang frontPivot
    const bellOrigin = rot2D(spec.towerX, spec.towerY, bellLocalX, bellLocalY, boomRad);
    const bellWorldAng = boomRad + bellRad;
    const pBellTop = rot2D(bellOrigin.x, bellOrigin.y, bellTopOff.x, bellTopOff.y, bellWorldAng);
    const pBellBot = rot2D(bellOrigin.x, bellOrigin.y, bellBotOff.x, bellBotOff.y, bellWorldAng);

    // 3. Arahkan silinder jungkit (tiltCylinder) dari menara atas ke ujung atas bellcrank
    alignCylinderPair(tiltBarrel, tiltRod, tiltBase, pBellTop, tiltBarrelLen, tiltRodLen);

    // 4. Posisi ujung boom & kuping atas bucket di ruang frontPivot -> pasang tiltLink
    const bucketOrigin = rot2D(spec.towerX, spec.towerY, endX, endY, boomRad);
    const pBucketUpper = rot2D(
      bucketOrigin.x,
      bucketOrigin.y,
      bucketUpperLug.x,
      bucketUpperLug.y,
      boomRad + tiltRad
    );
    alignRigidLink(tiltLink, pBellBot, pBucketUpper);
  };

  updateKinematics();
  bucketCargo.setLevel(curLoad);

  return {
    boomPivot,
    bucketPivot,
    bellPivot,
    bucketMouthAnchor,
    bucketCargo,
    setBoomLift: (deg) => {
      curBoomDeg = deg;
      updateKinematics();
    },
    setBucketTilt: (deg) => {
      curTiltDeg = deg;
      updateKinematics();
    },
    setGrainLoad: (v) => {
      curLoad = v;
      bucketCargo.setLevel(v);
    },
    getHingePinY: () => {
      const boomRad = THREE.MathUtils.degToRad(curBoomDeg);
      return spec.towerY + endX * Math.sin(boomRad) + endY * Math.cos(boomRad);
    },
  };
}
