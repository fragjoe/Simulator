// Submodul mekanisme bergerak Conveyor Tertutup (V) — R-KIN-01, R-KIN-02, R-PART-01, R-SCALE-01:
//   1. Puli kepala & puli ekor bersirip (lathe) + poros baja & pengencang ulir ekor (takeUpTension)
//   2. Sabuk ber-cleat / pelat rantai UHMW (InstancedMesh) + aliran biji di dalam selubung (scroll UV)
//   3. 2 pintu inspeksi berengsel + kaca intip (inspectionHatch 0..95°) terpisah dari bodi statis
//   4. Gerbang geser corong buang kepala (dischargeGate) + aliran biji jatuh (dischargePour) + lampu status
import * as THREE from 'three';
import { M } from '../../../core/materials.js';
import { rbox, cyl, lathe, pipeBetween, BEVEL_PRESET, at, nm, pivot, arcSeg } from '../../../core/helpers.js';

const DEG = Math.PI / 180;

function buildPulleyDrum(radius, width, mat, isWinged = false) {
  const hw = width / 2;
  const g = new THREE.Group();
  if (isWinged) {
    // Puli ekor bersirip pembersih otomatis (📐 AGI Hi Roller spiral-winged tail pulley)
    g.add(nm('pulleyHub', at(cyl(radius * 0.42, radius * 0.42, width, M.darkSteel), 0, 0, 0)));
    const wingCount = 8;
    for (let i = 0; i < wingCount; i++) {
      const a = (i / wingCount) * Math.PI * 2;
      const fin = rbox(radius * 0.62, width * 0.96, 0.024, mat, { bevel: 0.004 });
      fin.position.set(Math.cos(a) * radius * 0.68, 0, Math.sin(a) * radius * 0.68);
      fin.rotation.y = -a;
      g.add(nm('pulleyWing', fin));
    }
    for (const sy of [-hw + 0.02, hw - 0.02]) {
      g.add(nm('pulleyRim', at(cyl(radius, radius, 0.024, mat), 0, sy, 0)));
    }
  } else {
    // Puli drum mahkota (lathe R-SMOOTH-01, r >= 0.005 m agar normal tutup tidak nol)
    const prof = [
      [0.005, -hw],
      [radius * 0.96, -hw],
      [radius, 0],
      [radius * 0.96, hw],
      [0.005, hw],
    ];
    g.add(nm('pulleyDrum', lathe(prof, mat)));
  }
  g.rotation.x = Math.PI / 2; // sumbu puli sejajar Z (melintangi lebar konveyor)
  return g;
}

// Bangun volume aliran biji di dalam palung (mengikuti sudut lereng alami 27° R-BULK-01)
function buildGrainStreamGeo(len, width, peakH) {
  const hw = width / 2;
  const s = new THREE.Shape();
  s.moveTo(-hw, 0);
  s.lineTo(-hw * 0.42, peakH * 0.72);
  s.lineTo(0, peakH);
  s.lineTo(hw * 0.42, peakH * 0.72);
  s.lineTo(hw, 0);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: len, bevelEnabled: false, curveSegments: 1 });
  g.rotateY(Math.PI / 2); // membentang sepanjang +X
  // UV proporsional meter agar tekstur biji mengalir searah +X (u = x, v = z)
  const pos = g.attributes.position;
  const uvs = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    uvs[i * 2] = pos.getX(i) * 0.65;
    uvs[i * 2 + 1] = pos.getZ(i) * 0.85;
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  g.computeVertexNormals();
  return g;
}

export function buildConveyorMechanisms(spec, housingInfo, mats, worldRoot, runRoot) {
  const {
    conveyorType, showCargo,
    runLen, halfW, innerW, troughBotY, wallT,
    pulleyR, headPulleyR, inletS,
  } = spec;
  const isBelt = conveyorType === 'belt';

  // --- 1. Puli Kepala & Poros Penggerak (runRoot di s = runLen) ---
  const headPulleyPivot = pivot('headPulleyGroup', runLen, 0, 0);
  headPulleyPivot.add(buildPulleyDrum(headPulleyR, innerW * 0.92, M.rubber, false));
  const headShaftLen = halfW * 2 + 0.68;
  const headShaft = cyl(0.055, 0.055, headShaftLen, M.steel);
  headShaft.rotation.x = Math.PI / 2;
  headShaft.position.z = 0.16; // memanjang sampai masuk kotak gearbox/guard sisi +Z
  headPulleyPivot.add(nm('headPulleyShaft', headShaft));
  runRoot.add(headPulleyPivot);

  // --- 2. Stasiun Ekor & Pengencang Ulir (takeUpTension, R-KIN-02) ---
  const tailTakeUpGroup = pivot('tailTakeUpGroup', 0, 0, 0);
  const tailPulleyPivot = pivot('tailPulleyGroup', 0, 0, 0);
  // Radius & lebar puli ekor pas di dalam ruang bawah tudung miring agar tidak menembus atap ekor
  const tailPulleyR = Math.min(pulleyR, isBelt ? 0.21 : 0.20);
  tailPulleyPivot.add(buildPulleyDrum(tailPulleyR, innerW * 0.80, M.steel, isBelt));
  const tailShaft = cyl(0.045, 0.045, halfW * 2 + 0.34, M.steel);
  tailShaft.rotation.x = Math.PI / 2;
  tailPulleyPivot.add(nm('tailPulleyShaft', tailShaft));
  tailTakeUpGroup.add(tailPulleyPivot);

  const screwStopX = housingInfo.railCenterX - housingInfo.guideLen / 2;
  const screwRods = [];
  for (const sz of [-1, 1]) {
    const tz = sz * (halfW + 0.08);
    // Pelat segel debu menutup celah slot poros ekor + blok geser rumah bantalan ekor
    tailTakeUpGroup.add(nm('tailSealPlate', at(rbox(0.28, 0.16, 0.016, M.darkSteel, BEVEL_PRESET.plate), 0, 0, sz * (halfW + 0.008))));
    tailTakeUpGroup.add(nm('tailPillowBlock', at(rbox(0.24, 0.16, 0.13, M.castIron, BEVEL_PRESET.castIron), 0, -0.03, tz)));
    // Batang ulir pengencang tetap terhubung eksak ke stop ujung ekor (R-KIN-02)
    const rod = cyl(0.018, 0.018, 1.0, M.steel);
    rod.rotation.z = Math.PI / 2;
    runRoot.add(nm('tailTakeUpScrew', rod));
    screwRods.push({ rod, tz });
  }
  runRoot.add(tailTakeUpGroup);

  // --- 3. Alas Sabuk / Rel Rantai & Cleat/Flight Bergerak (InstancedMesh, segaris kaca intip) ---
  const beltY = troughBotY + wallT + (isBelt ? 0.13 : 0.09);
  const streamStart = Math.max(0.2, inletS - 0.35);
  const streamLen = Math.max(2.0, runLen - streamStart - 0.15);

  if (isBelt) {
    // Alas sabuk cekung datar + sayap samping karet di dalam selubung
    const bMidW = innerW * 0.56;
    const wingW = innerW * 0.24;
    runRoot.add(nm('internalBeltFlat', at(rbox(runLen - 0.2, 0.022, bMidW, M.rubber, { bevel: 0 }), runLen / 2, beltY, 0)));
    for (const sz of [-1, 1]) {
      const wing = rbox(runLen - 0.2, 0.02, wingW, M.rubber, { bevel: 0 });
      wing.position.set(runLen / 2, beltY + 0.055, sz * (bMidW / 2 + wingW * 0.44));
      wing.rotation.x = sz * (-28 * DEG);
      runRoot.add(nm('internalBeltTroughWing', wing));
    }
  } else {
    for (const sz of [-1, 1]) {
      runRoot.add(nm('internalChainGuide', at(
        rbox(runLen - 0.2, 0.04, 0.04, M.steel, { bevel: 0 }),
        runLen / 2, beltY + 0.02, sz * (innerW * 0.42)
      )));
    }
  }

  // Cleat sabuk (karet) atau Flight pemindah rantai (UHMW putih-krim kontras tinggi!)
  const stepSpacing = isBelt ? 0.55 : 0.45;
  const itemSpan = runLen - 0.4;
  const itemCount = Math.max(6, Math.floor(itemSpan / stepSpacing));
  const actualSpacing = itemSpan / itemCount;
  const itemGeo = isBelt
    ? new THREE.BoxGeometry(0.036, 0.032, innerW * 0.52)
    : new THREE.BoxGeometry(0.032, 0.09, innerW * 0.86);
  const itemMat = isBelt ? M.rubber : M.uhmw;
  const movingItems = new THREE.InstancedMesh(itemGeo, itemMat, itemCount);
  movingItems.name = isBelt ? 'beltCleats' : 'chainFlights';
  movingItems.castShadow = true;
  movingItems.receiveShadow = true;
  runRoot.add(movingItems);

  // Aliran biji di dalam palung (scroll tekstur + tinggi berdasar cargoFlow, R-BULK-01)
  const streamMat = mats.grain.clone();
  if (mats.grain.map) {
    streamMat.map = mats.grain.map.clone();
    streamMat.map.needsUpdate = true;
  }
  const streamH = isBelt ? 0.25 : 0.22;
  const streamGeo = buildGrainStreamGeo(streamLen, innerW * (isBelt ? 0.64 : 0.80), streamH);
  const streamMesh = new THREE.Mesh(streamGeo, streamMat);
  streamMesh.name = 'internalGrainStream';
  streamMesh.position.set(streamStart, beltY + 0.012, 0);
  runRoot.add(streamMesh);

  // --- 4. Aliran tuang biji di bawah corong kepala (worldRoot, parkir scale 0.01 saat nonaktif R-SCALE-01) ---
  const pourDrop = Math.min(0.45, Math.max(0.08, housingInfo.chuteOutY - 0.04));
  const pourGeo = new THREE.CylinderGeometry(
    housingInfo.chuteW * 0.24, housingInfo.chuteW * 0.34, pourDrop, arcSeg(housingInfo.chuteW * 0.34, 36)
  );
  const pourMesh = new THREE.Mesh(pourGeo, streamMat);
  pourMesh.name = 'dischargeGrainPour';
  worldRoot.add(pourMesh);

  // --- 5. Dua Pintu Inspeksi Berengsel + Kaca Intip Kecil (R-PART-01, sisi +Z) ---
  const hatchPivots = [];
  for (const hp of housingInfo.hatchPositions) {
    const pv = pivot(`inspectionHatch${hp.name}`, hp.cx, hp.topY, hp.zOuter);
    const dw = hp.w;
    const dh = hp.h;
    const bar = 0.055;
    // Bingkai pintu berlubang fisik untuk kaca intip kecil di tengah pintu inspeksi
    const glW = dw * 0.56;
    const glH = dh * 0.48;
    const cy = -dh / 2;
    pv.add(nm('hatchDoorFrame', at(rbox(dw, (dh - glH) / 2, 0.032, mats.body, BEVEL_PRESET.plate), 0, cy + (dh + glH) / 4, 0)));
    pv.add(nm('hatchDoorFrame', at(rbox(dw, (dh - glH) / 2, 0.032, mats.body, BEVEL_PRESET.plate), 0, cy - (dh + glH) / 4, 0)));
    pv.add(nm('hatchDoorFrame', at(rbox((dw - glW) / 2, glH, 0.032, mats.body, BEVEL_PRESET.plate), -(dw + glW) / 4, cy, 0)));
    pv.add(nm('hatchDoorFrame', at(rbox((dw - glW) / 2, glH, 0.032, mats.body, BEVEL_PRESET.plate), (dw + glW) / 4, cy, 0)));
    const hGlass = new THREE.Mesh(new THREE.BoxGeometry(glW, glH, 0.012), mats.glass);
    hGlass.position.set(0, cy, -0.004);
    pv.add(nm('hatchDoorGlass', hGlass));
    // Engsel atas, pegangan bawah & 2 klem pengunci
    for (const sx of [-0.30, 0.30]) {
      const hinge = cyl(0.016, 0.016, 0.07, M.steel);
      hinge.rotation.z = Math.PI / 2;
      pv.add(nm('hatchHinge', at(hinge, sx, 0, 0.016)));
      pv.add(nm('hatchLatch', at(rbox(0.032, 0.06, 0.035, M.darkSteel, BEVEL_PRESET.plate), sx, -dh + 0.03, 0.02)));
    }
    pv.add(nm('hatchHandle', at(rbox(0.16, 0.024, 0.045, M.steel, BEVEL_PRESET.plate), 0, -dh + 0.04, 0.028)));
    runRoot.add(pv);
    hatchPivots.push(pv);
  }

  // --- 6. Gerbang Geser Corong Buang Kepala dengan rel pemandu berlubang & penyangga (worldRoot, 0 melayang!) ---
  const gateY = housingInfo.chuteOutY + 0.24;
  const gateBaseX = housingInfo.dischargeWorld.x;
  const gateW = housingInfo.chuteW + 0.04;
  const gateBlade = nm('dischargeGateBlade', at(rbox(gateW * 0.92, 0.024, gateW * 0.92, M.steel, BEVEL_PRESET.plate), gateBaseX, gateY, 0));
  worldRoot.add(gateBlade);
  // Bingkai rel pemandu U-channel 2 sisi berlubang di tengah (bukan balok padat menutup corong!) + 2 penyangga miring ke corong
  const railX0 = gateBaseX - gateW * 0.52;
  const railX1 = gateBaseX + gateW * 1.24;
  const railLen = railX1 - railX0;
  const railMidX = (railX0 + railX1) / 2;
  const railOffZ = gateW * 0.52;
  for (const sz of [-1, 1]) {
    worldRoot.add(nm('dischargeGateFrame', at(rbox(railLen, 0.055, 0.045, M.darkSteel, BEVEL_PRESET.plate), railMidX, gateY, sz * railOffZ)));
    worldRoot.add(pipeBetween(
      new THREE.Vector3(railX1 - 0.04, gateY + 0.02, sz * railOffZ),
      new THREE.Vector3(gateBaseX + housingInfo.chuteW * 0.48, gateY + 0.28, sz * (housingInfo.chuteW * 0.44)),
      0.016, M.darkSteel, 'dischargeGateSupport'
    ));
  }
  worldRoot.add(nm('dischargeGateFrame', at(rbox(0.045, 0.055, railOffZ * 2 + 0.045, M.darkSteel, BEVEL_PRESET.plate), railX0, gateY, 0)));
  worldRoot.add(nm('dischargeGateFrame', at(rbox(0.05, 0.06, railOffZ * 2 + 0.045, M.darkSteel, BEVEL_PRESET.plate), railX1, gateY, 0)));
  const actCyl = cyl(0.030, 0.030, gateW * 0.42, M.darkSteel);
  actCyl.rotation.z = Math.PI / 2;
  worldRoot.add(nm('dischargeGateActuator', at(actCyl, railX1 + gateW * 0.20, gateY, 0)));

  // --- 7. Lampu Status Menara Kepala (statusBeacon) ---
  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0x2ecc71, emissive: 0x2ecc71, emissiveIntensity: 1.4, roughness: 0.25,
  });
  const beaconMesh = nm('statusBeaconLamp', at(
    cyl(0.045, 0.052, 0.11, beaconMat),
    housingInfo.cabX, 0.74, housingInfo.cabZ
  ));
  runRoot.add(beaconMesh);

  // State internal untuk pembaruan fungsi joint
  const state = {
    beltRun: 0,
    inspectionHatch: 0,
    dischargeGate: 1,
    cargoFlow: 0.85,
    takeUpTension: 0.10,
    statusBeacon: 1,
  };
  const dummy = new THREE.Object3D();

  function syncFlowVisuals() {
    const active = showCargo && state.cargoFlow > 0.02;
    streamMesh.visible = active;
    if (active) {
      streamMesh.scale.set(1, 0.25 + 0.75 * state.cargoFlow, 1);
      if (streamMat.map) {
        streamMat.map.offset.x = -(state.beltRun * 4.5) % 1;
      }
    } else {
      streamMesh.scale.setScalar(0.01);
    }

    const pouring = active && state.dischargeGate > 0.05;
    pourMesh.visible = pouring;
    if (pouring) {
      const sRad = 0.35 + 0.65 * Math.min(state.cargoFlow, state.dischargeGate);
      pourMesh.position.set(housingInfo.dischargeWorld.x, housingInfo.chuteOutY - pourDrop * 0.45, 0);
      pourMesh.scale.set(sRad, 1, sRad);
    } else {
      // Parkir di dalam corong dengan scale 0.01 saat nonaktif agar Box3 bersih (R-SCALE-01)
      pourMesh.position.set(housingInfo.dischargeWorld.x, housingInfo.chuteOutY + 0.25, 0);
      pourMesh.scale.setScalar(0.01);
    }
  }

  function applyBeltRun(v) {
    state.beltRun = v;
    const revAngle = -v * Math.PI * 2 * 3; // putar searah jarum jam saat dilihat dari +Z agar puncak maju +X
    headPulleyPivot.rotation.z = revAngle;
    tailPulleyPivot.rotation.z = revAngle * (headPulleyR / pulleyR);

    const travelOffset = (v * actualSpacing * 6) % itemSpan;
    for (let i = 0; i < itemCount; i++) {
      const s = 0.2 + ((i * actualSpacing + travelOffset) % itemSpan);
      dummy.position.set(s, beltY + (isBelt ? 0.02 : 0.048), 0);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      movingItems.setMatrixAt(i, dummy.matrix);
    }
    movingItems.instanceMatrix.needsUpdate = true;
    syncFlowVisuals();
  }

  function applyInspectionHatch(deg) {
    state.inspectionHatch = deg;
    const rad = -deg * DEG; // rotasi negatif X mengayun tepi bawah pintu ke luar (+Z) dan atas
    for (const pv of hatchPivots) pv.rotation.x = rad;
  }

  function applyDischargeGate(v) {
    state.dischargeGate = v;
    gateBlade.position.x = gateBaseX + v * (gateW * 0.74);
    syncFlowVisuals();
  }

  function applyCargoFlow(v) {
    state.cargoFlow = v;
    syncFlowVisuals();
  }

  function applyTakeUp(m) {
    state.takeUpTension = m;
    tailTakeUpGroup.position.x = -m;
    const xEnd = -m;
    const len = Math.max(0.12, xEnd - screwStopX);
    for (const { rod, tz } of screwRods) {
      rod.scale.set(1, len, 1);
      rod.position.set((screwStopX + xEnd) / 2, -0.03, tz);
    }
  }

  function applyBeacon(v) {
    state.statusBeacon = v;
    const on = v >= 0.5;
    beaconMat.color.setHex(on ? 0x2ecc71 : 0xe74c3c);
    beaconMat.emissive.setHex(on ? 0x2ecc71 : 0xe74c3c);
  }

  // Inisialisasi posisi awal semua mekanisme
  applyTakeUp(state.takeUpTension);
  applyInspectionHatch(state.inspectionHatch);
  applyDischargeGate(state.dischargeGate);
  applyBeltRun(state.beltRun);
  applyBeacon(state.statusBeacon);

  return {
    applyBeltRun,
    applyInspectionHatch,
    applyDischargeGate,
    applyCargoFlow,
    applyTakeUp,
    applyBeacon,
    hatchPivots,
    tailTakeUpGroup,
    gateBlade,
  };
}
