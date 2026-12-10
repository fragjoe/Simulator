/* ============================================================================
 * SUBMODUL — Puli Kepala & Boot (Take-Up), Sabuk & Ember InstancedMesh,
 *            Pintu Inspeksi Berengsel, & Corong Buang Y-Diverter
 * Bucket Elevator (`E`)
 * ----------------------------------------------------------------------------
 * Sumber: 📐 REF-017 (Bühler RGEL/AHEL, AGI Sweet/Chief Agri)
 *         👤 Aliran biji naik di upLeg & ember terbalik kosong di downLeg
 * ============================================================================ */
import * as THREE from 'three';
import { M } from '../../../core/materials.js';
import { rbox, cyl, extrude, mergeStaticByMaterial } from '../../../core/helpers.js';

const DEG = Math.PI / 180;

// Material ember HDPE oranye industri (khas Tapco / Maxi-Lift commercial grain bucket)
const BUCKET_MAT = new THREE.MeshStandardMaterial({
  color: 0xd96b1f, // 📐 warna oranye/kuning HDPE Tapco/Maxi-Lift agar kontras jelas lewat kaca intip
  roughness: 0.45,
  metalness: 0.05,
});

/**
 * Buat geometri 1 ember biji curah (profil wadah trapesium berbibir) dalam ruang lokal:
 *   x = 0 menempel di sabuk, x > 0 menonjol keluar dari sabuk (+X saat di upLeg)
 *   y > 0 = mulut ember menghadap atas saat di upLeg (rotZ = 0)
 */
function createBucketGeometry() {
  const wZ = 0.44;
  const shape = new THREE.Shape();
  shape.moveTo(0.0, -0.10);
  shape.lineTo(0.025, -0.10);
  shape.lineTo(0.185, -0.02);
  shape.lineTo(0.195, 0.075);
  shape.lineTo(0.165, 0.075);
  shape.lineTo(0.155, -0.005);
  shape.lineTo(0.028, -0.072);
  shape.lineTo(0.028, 0.085);
  shape.lineTo(0.0, 0.085);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: wZ,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.005,
    bevelSegments: 1,
  });
  geo.translate(0, 0, -wZ / 2);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Buat geometri gundukan biji di dalam 1 ember (cocok persis rongga createBucketGeometry).
 */
function createBucketGrainGeometry() {
  const wZ = 0.41;
  const shape = new THREE.Shape();
  shape.moveTo(0.030, -0.068);
  shape.lineTo(0.152, -0.002);
  shape.lineTo(0.162, 0.072);
  shape.lineTo(0.105, 0.102); // puncak gundukan biji di atas bibir ember
  shape.lineTo(0.030, 0.082);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: wZ,
    bevelEnabled: false,
  });
  geo.translate(0, 0, -wZ / 2);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Bangun seluruh mekanisme gerak Bucket Elevator.
 */
export function buildElevatorMechanisms(spec, mats, opts = {}) {
  const { bodyMat, grainMat } = mats;
  const { diverterMode, showCargo } = opts;

  const root = new THREE.Group();
  root.name = 'elevatorMechanismsRoot';

  const headShaftY = spec.headShaftY;
  const bootShaftY = spec.bootShaftY;
  const headR = spec.headPulleyR; // 0.45 m
  const bootR = spec.bootPulleyR; // 0.43 m
  const legCx = spec.legCenterX;  // 0.45 m
  const halfD = spec.legD / 2;    // 0.34 m

  // =========================================================================
  // 1. PULI KEPALA (`headPulley`, berputar pada poros Z)
  // =========================================================================
  const headPulleyPivot = new THREE.Group();
  headPulleyPivot.name = 'headPulley';
  headPulleyPivot.position.set(0, headShaftY, 0);

  const hpDrum = cyl(headR - 0.015, headR - 0.015, 0.56, M.rubber, 24);
  hpDrum.rotation.x = Math.PI / 2;
  headPulleyPivot.add(hpDrum);

  // Pelat sisi & poros baja puli kepala
  for (const sz of [-0.27, 0.27]) {
    const disc = cyl(headR - 0.02, headR - 0.02, 0.025, M.darkSteel, 24);
    disc.rotation.x = Math.PI / 2;
    disc.position.z = sz;
    headPulleyPivot.add(disc);
  }
  const hpShaft = cyl(0.065, 0.065, 1.32, M.steel, 14);
  hpShaft.rotation.x = Math.PI / 2;
  headPulleyPivot.add(hpShaft);
  root.add(headPulleyPivot);

  // =========================================================================
  // 2. UNIT TAKE-UP & PULI BOOT BERSIRIP (`bootTakeUp`, gerak vertikal 0..0,20 m)
  // =========================================================================
  const takeUpGroup = new THREE.Group();
  takeUpGroup.name = 'bootTakeUp';
  takeUpGroup.position.set(0, bootShaftY, 0);

  const bootPulleyPivot = new THREE.Group();
  bootPulleyPivot.name = 'bootPulley';

  // Inti puli & 8 sirip pembersih otomatis (self-cleaning winged boot pulley)
  const bpHub = cyl(0.14, 0.14, 0.54, M.darkSteel, 14);
  bpHub.rotation.x = Math.PI / 2;
  bootPulleyPivot.add(bpHub);

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const wing = rbox(bootR - 0.02, 0.024, 0.54, M.steel, 0.004);
    wing.position.set(Math.cos(a) * (bootR / 2), Math.sin(a) * (bootR / 2), 0);
    wing.rotation.z = a;
    bootPulleyPivot.add(wing);
  }
  const bpShaft = cyl(0.055, 0.055, 1.12, M.steel, 14);
  bpShaft.rotation.x = Math.PI / 2;
  bootPulleyPivot.add(bpShaft);
  takeUpGroup.add(bootPulleyPivot);

  // Bantalan pillow block luar ikut naik-turun bersama takeUpGroup di dalam rel pemandu
  const bootHalfD = spec.legD / 2 + 0.04;
  for (const sz of [-1, 1]) {
    const bearingBlock = rbox(0.28, 0.18, 0.12, M.darkSteel, 0.01);
    bearingBlock.position.set(0, 0, sz * (bootHalfD + 0.04));
    takeUpGroup.add(bearingBlock);

    const cap = cyl(0.055, 0.055, 0.04, M.steel, 12);
    cap.rotation.x = Math.PI / 2;
    cap.position.set(0, 0, sz * (bootHalfD + 0.105));
    takeUpGroup.add(cap);
  }
  root.add(takeUpGroup);

  // =========================================================================
  // 3. SABUK KARET & EMBER INSTANCED (`elevatorBuckets` + `bucketGrain`)
  // =========================================================================
  const beltGroup = new THREE.Group();
  beltGroup.name = 'elevatorBelt';
  const straightH = headShaftY - bootShaftY;
  const beltW = 0.48;
  const beltT = 0.018;

  // 2 pita sabuk vertikal (naik di +legCx, turun di -legCx)
  for (const sx of [-1, 1]) {
    const strip = rbox(beltT, straightH, beltW, M.rubber, 0.003);
    strip.position.set(sx * legCx, bootShaftY + straightH / 2, 0);
    beltGroup.add(strip);
  }
  root.add(mergeStaticByMaterial(beltGroup, 'elevatorBelt'));

  // Parameter lintasan tertutup untuk ember
  const headArcL = Math.PI * headR;
  const bootArcL = Math.PI * bootR;
  const totalLoopL = straightH * 2 + headArcL + bootArcL;
  const spacing = 0.42; // 📐 jarak antar ember 380–450 mm pada elevator 500–1.000 TPH
  const nBuckets = Math.max(24, Math.floor(totalLoopL / spacing));

  const bucketGeo = createBucketGeometry();
  const grainGeo = createBucketGrainGeometry();

  const bucketMesh = new THREE.InstancedMesh(bucketGeo, BUCKET_MAT, nBuckets);
  bucketMesh.name = 'elevatorBuckets';
  bucketMesh.castShadow = true;
  bucketMesh.receiveShadow = true;
  root.add(bucketMesh);

  const grainMesh = new THREE.InstancedMesh(grainGeo, grainMat, nBuckets);
  grainMesh.name = 'bucketGrainCargo';
  grainMesh.castShadow = false;
  grainMesh.receiveShadow = true;
  root.add(grainMesh);

  const dummy = new THREE.Object3D();

  function updateBuckets(phase, cargoFlow, isCargoShown) {
    const p = ((phase % 1) + 1) % 1;
    // Putar kedua puli sinkron dengan perpindahan sabuk
    const headAngle = p * (totalLoopL / headR);
    headPulleyPivot.rotation.z = headAngle;
    bootPulleyPivot.rotation.z = p * (totalLoopL / bootR);

    for (let i = 0; i < nBuckets; i++) {
      const s = ((i / nBuckets + p) % 1) * totalLoopL;
      let bx = 0;
      let by = 0;
      let rotZ = 0;
      let hasGrain = false;

      if (s < straightH) {
        // Segmen 1: Naik di upLeg (+X), mulut menghadap +Y, penuh biji
        bx = legCx;
        by = bootShaftY + s;
        rotZ = 0;
        hasGrain = true;
      } else if (s < straightH + headArcL) {
        // Segmen 2: Melingkari puli kepala (θ = 0 .. π), mulai tumpah di atas puncak
        const theta = (s - straightH) / headR;
        bx = Math.cos(theta) * headR;
        by = headShaftY + Math.sin(theta) * headR;
        rotZ = theta;
        hasGrain = theta < Math.PI * 0.42;
      } else if (s < straightH * 2 + headArcL) {
        // Segmen 3: Turun terbalik di downLeg (-X), mulut menghadap -Y, KOSONG
        const d = s - (straightH + headArcL);
        bx = -legCx;
        by = headShaftY - d;
        rotZ = Math.PI;
        hasGrain = false;
      } else {
        // Segmen 4: Melingkari puli boot (θ = π .. 2π), mengambil biji lagi menjelang naik
        const theta = Math.PI + (s - (straightH * 2 + headArcL)) / bootR;
        bx = Math.cos(theta) * bootR;
        by = bootShaftY + Math.sin(theta) * bootR;
        rotZ = theta;
        hasGrain = theta > Math.PI * 1.75;
      }

      dummy.position.set(bx, by, 0);
      dummy.rotation.set(0, 0, rotZ);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      bucketMesh.setMatrixAt(i, dummy.matrix);

      if (isCargoShown && hasGrain && cargoFlow > 0.02) {
        const gScale = 0.55 + 0.45 * cargoFlow;
        dummy.scale.set(1, gScale, 1);
        dummy.updateMatrix();
        grainMesh.setMatrixAt(i, dummy.matrix);
      } else {
        dummy.position.set(0, bootShaftY, 0);
        dummy.scale.set(0.001, 0.001, 0.001);
        dummy.updateMatrix();
        grainMesh.setMatrixAt(i, dummy.matrix);
      }
    }
    bucketMesh.instanceMatrix.needsUpdate = true;
    grainMesh.instanceMatrix.needsUpdate = true;
  }

  // =========================================================================
  // 4. DUA PINTU INSPEKSI BERENGSEL (`inspectionHatch`, 0°..95°)
  // =========================================================================
  const hatchPivots = [];
  for (let idx = 0; idx < spec.inspectionHatches.length; idx++) {
    const ih = spec.inspectionHatches[idx];
    const cx = ih.leg === 'up' ? legCx : -legCx;
    // Engsel di sisi +X pintu agar membuka keluar ke kanan-depan (+X/+Z)
    const pivot = new THREE.Group();
    pivot.name = `inspectionHatchPivot${idx + 1}`;
    pivot.position.set(cx + ih.w / 2 + 0.02, ih.y, halfD + 0.022);

    const doorPanel = rbox(ih.w + 0.04, ih.h + 0.04, 0.028, bodyMat, 0.006);
    doorPanel.position.set(-(ih.w / 2 + 0.02), 0, 0.014);
    doorPanel.name = `inspectionHatchDoor${idx + 1}`;
    pivot.add(doorPanel);

    // Strip gasket karet hitam di sisi dalam pintu
    const gasket = rbox(ih.w + 0.01, ih.h + 0.01, 0.01, M.rubber, 0.002);
    gasket.position.set(-(ih.w / 2 + 0.02), 0, -0.002);
    pivot.add(gasket);

    // 2 engsel silinder di x = 0 (sumbu pivot)
    for (const hy of [-ih.h * 0.32, ih.h * 0.32]) {
      const hinge = cyl(0.016, 0.016, 0.07, M.darkSteel, 10);
      hinge.position.set(0, hy, 0.01);
      pivot.add(hinge);
    }
    // Gagang & tuas pengunci cam-latch di sisi kiri pintu
    const handle = rbox(0.028, 0.16, 0.045, M.safetyYel, 0.006);
    handle.position.set(-(ih.w - 0.02), 0, 0.042);
    pivot.add(handle);

    root.add(pivot);
    hatchPivots.push(pivot);
  }

  // =========================================================================
  // 5. CORONG BUANG ATAS & KATUP PENGALIH 2 ARAH (`diverterChute`)
  // =========================================================================
  const chuteGroup = new THREE.Group();
  chuteGroup.name = 'diverterChute';

  const throatX = spec.headHoodR - 0.04; // ~0.76 m
  const throatY = headShaftY - 0.12;
  const boxX = throatX + 0.62;          // ~1.38 m
  const boxY = throatY - 0.42;

  // Leher buang miring dari tudung kepala ke kotak diverter / flens keluar
  const neckLen = Math.hypot(boxX - throatX, throatY - boxY) + 0.16;
  const neckSlope = Math.atan2(throatY - boxY, boxX - throatX);
  const neck = rbox(neckLen, 0.42, 0.50, M.darkSteel, 0.008);
  neck.position.set((throatX + boxX) / 2, (throatY + boxY) / 2, 0);
  neck.rotation.z = -neckSlope;
  chuteGroup.add(neck);

  let valveHandlePivot = null;
  const pourMeshes = [];

  if (diverterMode === 'twoWay') {
    // Kotak Y-diverter 2 arah (cabang A ke +Z, cabang B ke -Z, sama-sama maju ke +X)
    const divBox = rbox(0.56, 0.56, 0.62, M.darkSteel, 0.012);
    divBox.position.set(boxX, boxY, 0);
    chuteGroup.add(divBox);

    // 2 cabang corong miring ke headOut (+Z) dan headOutAlt (-Z)
    const outTargets = [spec.headOutPos, spec.headOutAltPos];
    for (let ci = 0; ci < outTargets.length; ci++) {
      const target = outTargets[ci];
      const dx = target.x - boxX;
      const dy = target.y - boxY;
      const dz = target.z - 0;
      const len = Math.hypot(dx, dy, dz);

      const branch = new THREE.Mesh(
        new THREE.CylinderGeometry(0.19, 0.21, len, 36),
        M.darkSteel
      );
      const dir = new THREE.Vector3(dx, dy, dz).normalize();
      branch.position.set(boxX + dx / 2, boxY + dy / 2, dz / 2);
      branch.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir);
      chuteGroup.add(branch);

      // Flens sambung bawah di titik socket headOut / headOutAlt
      const fl = cyl(0.26, 0.26, 0.045, M.steel, 36);
      fl.position.copy(target);
      chuteGroup.add(fl);

      // Aliran tuang biji (parkir scale 0.01 saat off R-SCALE-01)
      const pour = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.11, 0.90, 36),
        grainMat
      );
      pour.position.set(target.x, target.y - 0.45, target.z);
      pour.name = ci === 0 ? 'dischargePourA' : 'dischargePourB';
      pour.scale.set(0.01, 0.01, 0.01);
      root.add(pour);
      pourMeshes.push(pour);
    }

    // Tuas aktuator pengalih katup di atas/depan kotak Y-diverter (berputar saat diverterValve digeser)
    valveHandlePivot = new THREE.Group();
    valveHandlePivot.name = 'diverterValveLever';
    valveHandlePivot.position.set(boxX, boxY + 0.30, 0);

    const actuator = cyl(0.06, 0.06, 0.16, M.steel, 12);
    valveHandlePivot.add(actuator);
    const arm = rbox(0.04, 0.04, 0.42, M.safetyYel, 0.006);
    arm.position.set(0, 0.06, 0.18);
    valveHandlePivot.add(arm);
    const knob = cyl(0.032, 0.032, 0.08, M.safetyYel, 10);
    knob.position.set(0, 0.09, 0.36);
    valveHandlePivot.add(knob);
    root.add(valveHandlePivot);
  } else {
    // Mode single: 1 corong miring langsung ke headOut
    const target = spec.headOutPos;
    const dx = target.x - boxX;
    const dy = target.y - boxY;
    const len = Math.hypot(dx, dy);
    const branch = new THREE.Mesh(
      new THREE.CylinderGeometry(0.20, 0.22, len + 0.12, 36),
      M.darkSteel
    );
    const dir = new THREE.Vector3(dx, dy, 0).normalize();
    branch.position.set(boxX + dx / 2, boxY + dy / 2, 0);
    branch.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir);
    chuteGroup.add(branch);

    const fl = cyl(0.28, 0.28, 0.045, M.steel, 36);
    fl.position.copy(target);
    chuteGroup.add(fl);

    const pour = new THREE.Mesh(
      new THREE.CylinderGeometry(0.15, 0.11, 0.90, 36),
      grainMat
    );
    pour.position.set(target.x, target.y - 0.45, target.z);
    pour.name = 'dischargePourA';
    pour.scale.set(0.01, 0.01, 0.01);
    root.add(pour);
    pourMeshes.push(pour);
  }

  root.add(mergeStaticByMaterial(chuteGroup, 'diverterChute'));

  function updateDiverter(valvePos, cargoFlow, isCargoShown) {
    if (valveHandlePivot) {
      // 0 = mengarah cabang A (+Z), 1 = mengarah cabang B (-Z)
      valveHandlePivot.rotation.x = THREE.MathUtils.lerp(-0.55, 0.55, valvePos);
    }
    const active = isCargoShown && cargoFlow > 0.02;
    if (pourMeshes.length === 2) {
      const fA = active ? (1 - valvePos) * cargoFlow : 0;
      const fB = active ? valvePos * cargoFlow : 0;
      const sA = fA > 0.05 ? 0.5 + 0.5 * fA : 0.01;
      const sB = fB > 0.05 ? 0.5 + 0.5 * fB : 0.01;
      pourMeshes[0].scale.set(sA, fA > 0.05 ? 1 : 0.01, sA);
      pourMeshes[1].scale.set(sB, fB > 0.05 ? 1 : 0.01, sB);
    } else if (pourMeshes.length === 1) {
      const sA = active ? 0.5 + 0.5 * cargoFlow : 0.01;
      pourMeshes[0].scale.set(sA, active ? 1 : 0.01, sA);
    }
  }

  function updateHatches(deg) {
    const rad = deg * DEG;
    for (const p of hatchPivots) {
      p.rotation.y = rad;
    }
  }

  function updateTakeUp(meters) {
    takeUpGroup.position.y = bootShaftY - meters;
  }

  // Inisialisasi posisi default
  updateBuckets(0, 0.75, showCargo);
  updateDiverter(0, 0.75, showCargo);
  updateHatches(0);
  updateTakeUp(0);

  return {
    root,
    updateBuckets,
    updateDiverter,
    updateHatches,
    updateTakeUp,
  };
}
