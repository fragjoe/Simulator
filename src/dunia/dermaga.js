// Lapis 1 — Tambatan Utama 420 m, Dermaga Beton Barat 2 Sisi (290 m, Kiri layar +X), Fender (F), Bollard (B),
// Rel 12 m + Rail Buffer (R), & Alat Dermaga (U, L, G, H1, H2).
import * as THREE from 'three';
import { M } from '../core/materials.js';
import { at, nm } from '../core/helpers.js';
import fender from '../assets/tambat/fender/index.js';
import bollard from '../assets/tambat/bollard/index.js';
import railBuffer from '../assets/properti/rail-buffer/index.js';
import shipUnloader from '../assets/alat/ship-unloader/index.js';
import shiploader from '../assets/alat/shiploader/index.js';
import grabCrane from '../assets/alat/grab-crane/index.js';
import ecoHopper from '../assets/alat/eco-hopper/index.js';
import { Y_DECK, SEA_DEPTH, RAIL, WEST_RAIL, WEST_UNLOAD_RAIL, BERTH, EQUIP_POSES } from './layout.js';
import { createInstancedFromAsset } from './optimasi.js';

const box = (w, h, d, mat) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);

function createQuaySlab(w, d, cx, cz, name) {
  const g = new THREE.Group();
  g.name = name;
  const h = Y_DECK - SEA_DEPTH;
  const body = at(box(w, h - 0.35, d, M.concreteDk), cx, SEA_DEPTH + (h - 0.35) / 2, cz);
  const cap = at(box(w + 0.12, 0.35, d + 0.12, M.concrete), cx, Y_DECK - 0.175, cz);
  body.receiveShadow = true;
  cap.receiveShadow = true;
  g.add(nm(`${name}_wall`, body), nm(`${name}_cap`, cap));
  return g;
}

export function buildDermaga(assets, { cargoType = 'Gandum' } = {}) {
  const group = new THREE.Group();
  group.name = 'dunia:dermaga';

  // 1. Tambatan Utama (X = -210..+265, Z = 0..-48 m) — 420 m tambatan kerja + 55 m pangkal Dermaga Barat (+X)
  group.add(createQuaySlab(475, 48, 27.5, -24, 'mainQuayDeck'));

  // 2. Dermaga Beton Barat 2 Sisi Terpadu (X = +210..+265, Z = +0,06..+290 m, Kiri layar — bebas koplanar cap Z=+0,06!)
  // Sisi dalam (X = +210, menghadap -X): Service Berth PB/HT/A/FC; sisi luar (X = +265, menghadap +X): Lay-by Parkir Kapal 260 m
  group.add(createQuaySlab(55, 289.88, 237.5, 145.06, 'westIntegratedPier'));

  // Lis kuning keselamatan di tepi bibir dermaga
  const copingMat = M.safetyYel;
  const mainCoping = at(box(420, 0.04, 0.45, copingMat), 0, Y_DECK + 0.02, -0.25);
  const westInCoping = at(box(0.45, 0.04, 290, copingMat), 210.25, Y_DECK + 0.02, 145);
  const westOutCoping = at(box(0.45, 0.04, 290, copingMat), 264.75, Y_DECK + 0.02, 145);
  group.add(nm('mainQuayCoping', mainCoping), nm('westPierInCoping', westInCoping), nm('westPierOutCoping', westOutCoping));

  // 3. Rel Utama 12 m (Z = -3,50 & -15,50 m) + Rel Shiploader/Unloader 12 m di Dermaga Barat
  // Batang rel dipanjangkan sampai ke bawah klem bumper ujung rel agar railClamp benar-benar menjepit rel.
  const railSpanMinX = RAIL.bufferEastX - 1.45;
  const railSpanMaxX = RAIL.bufferWestX + 1.45;
  const railLen = railSpanMaxX - railSpanMinX;
  const railMidX = (railSpanMinX + railSpanMaxX) / 2;
  for (const [rName, rz] of [['seaRailTrack', RAIL.seaZ], ['landRailTrack', RAIL.landZ]]) {
    const channel = at(box(railLen, 0.05, 0.55, M.darkSteel), railMidX, Y_DECK + 0.005, rz);
    const bar = at(box(railLen, 0.09, 0.12, M.steel), railMidX, Y_DECK + 0.045, rz);
    group.add(nm(`${rName}_channel`, channel), nm(rName, bar));
  }
  const westRailMinZ = WEST_RAIL.bufferSouthZ - 1.45;
  const westRailMaxZ = WEST_RAIL.bufferNorthZ + 1.45;
  const westRailLen = westRailMaxZ - westRailMinZ;
  const westRailMidZ = (westRailMinZ + westRailMaxZ) / 2;
  for (const [rName, rx] of [
    ['westSeaRailTrack', WEST_RAIL.seaX],
    ['westLandRailTrack', WEST_RAIL.landX],
    ['westUnloadSeaRailTrack', WEST_UNLOAD_RAIL.seaX],
    ['westUnloadLandRailTrack', WEST_UNLOAD_RAIL.landX],
  ]) {
    const channel = at(box(0.55, 0.05, westRailLen, M.darkSteel), rx, Y_DECK + 0.005, westRailMidZ);
    const bar = at(box(0.12, 0.09, westRailLen, M.steel), rx, Y_DECK + 0.045, westRailMidZ);
    group.add(nm(`${rName}_channel`, channel), nm(rName, bar));
  }

  const instancedBatches = [];

  // 4. 12× Rail Buffer (R) via 1 prototipe + InstancedMesh (muka benturan +X lokal menghadap ke arah datangnya crane di rel)
  const rbProto = railBuffer.create(railBuffer.presets['Crane Dermaga (Berat)'] || {});
  const rbTransforms = [
    { x: RAIL.bufferWestX, y: Y_DECK, z: RAIL.seaZ,  rotY: Math.PI },
    { x: RAIL.bufferWestX, y: Y_DECK, z: RAIL.landZ, rotY: Math.PI },
    { x: RAIL.bufferEastX, y: Y_DECK, z: RAIL.seaZ,  rotY: 0 },
    { x: RAIL.bufferEastX, y: Y_DECK, z: RAIL.landZ, rotY: 0 },
    { x: WEST_RAIL.seaX,   y: Y_DECK, z: WEST_RAIL.bufferNorthZ, rotY:  Math.PI / 2 },
    { x: WEST_RAIL.landX,  y: Y_DECK, z: WEST_RAIL.bufferNorthZ, rotY:  Math.PI / 2 },
    { x: WEST_RAIL.seaX,   y: Y_DECK, z: WEST_RAIL.bufferSouthZ, rotY: -Math.PI / 2 },
    { x: WEST_RAIL.landX,  y: Y_DECK, z: WEST_RAIL.bufferSouthZ, rotY: -Math.PI / 2 },
    { x: WEST_UNLOAD_RAIL.seaX,  y: Y_DECK, z: WEST_UNLOAD_RAIL.bufferNorthZ, rotY:  Math.PI / 2 },
    { x: WEST_UNLOAD_RAIL.landX, y: Y_DECK, z: WEST_UNLOAD_RAIL.bufferNorthZ, rotY:  Math.PI / 2 },
    { x: WEST_UNLOAD_RAIL.seaX,  y: Y_DECK, z: WEST_UNLOAD_RAIL.bufferSouthZ, rotY: -Math.PI / 2 },
    { x: WEST_UNLOAD_RAIL.landX, y: Y_DECK, z: WEST_UNLOAD_RAIL.bufferSouthZ, rotY: -Math.PI / 2 },
  ];
  const rbBatch = createInstancedFromAsset(rbProto, rbTransforms, 'inst:railBuffers', { castShadow: false });
  group.add(rbBatch.group);
  instancedBatches.push(rbBatch);
  assets.R_buffers = { root: rbBatch.group, instanceCount: rbTransforms.length, dispose: () => rbBatch.dispose() };

  // 5. 26× Fender (F) & 25× Bollard (B) via 1 prototipe + InstancedMesh (buang mesh konteks viewer agar 0 z-fighting / overhang!)
  const fenderTransforms = [];
  const bollardTransforms = [];
  const FENDER_Y = -0.50; // pusat fender di Y=1,50 m (panel 0,40..2,60 m), angkur rantai atas di Y=3,05 m menempel dinding di bawah cap 3,15 m
  for (let x = -195; x <= 195; x += 30) {
    fenderTransforms.push({ x, y: FENDER_Y, z: 0, rotY: 0 });
  }
  for (let x = -180; x <= 180; x += 30) {
    bollardTransforms.push({ x, y: Y_DECK, z: -1.2, rotY: 0 });
  }
  for (let z = 25; z <= 275; z += 50) {
    fenderTransforms.push({ x: BERTH.westPierMinX, y: FENDER_Y, z, rotY: -Math.PI / 2 });
    bollardTransforms.push({ x: BERTH.westPierMinX + 1.2, y: Y_DECK, z: z + 10, rotY: -Math.PI / 2 });
    fenderTransforms.push({ x: BERTH.westPierMaxX, y: FENDER_Y, z, rotY: Math.PI / 2 });
    bollardTransforms.push({ x: BERTH.westPierMaxX - 1.2, y: Y_DECK, z: z + 10, rotY: Math.PI / 2 });
  }
  const fProto = fender.create(fender.presets['Standar 1.0x Kuning'] || {});
  const fBatch = createInstancedFromAsset(fProto, fenderTransforms, 'inst:fenders', {
    castShadow: false,
    skipNames: new Set(['quayWallContext', 'safetyStripeContext']),
  });
  group.add(fBatch.group);
  instancedBatches.push(fBatch);
  assets.F_fenders = { root: fBatch.group, instanceCount: fenderTransforms.length, dispose: () => fBatch.dispose() };

  const bProto = bollard.create({ ...(bollard.presets['Tee 100t Pelabuhan'] || {}), showRope: false });
  const bBatch = createInstancedFromAsset(bProto, bollardTransforms, 'inst:bollards', {
    castShadow: false,
    skipNames: new Set(['concretePad']),
  });
  group.add(bBatch.group);
  instancedBatches.push(bBatch);
  assets.B_bollards = { root: bBatch.group, instanceCount: bollardTransforms.length, dispose: () => bBatch.dispose() };

  // 6. Marka Zona Parkir Alat di Apron (Parkir L Barat +158, Parkir U Timur -165, Parkir Mobile +100)
  const bayMat = new THREE.MeshStandardMaterial({ color: 0xf5c42e, roughness: 0.85, metalness: 0.0 });
  const addParkingBay = (name, cx, cz, w, d) => {
    const t = 0.22;
    const y = Y_DECK + 0.025;
    const g = new THREE.Group();
    g.name = name;
    g.add(
      at(box(w, 0.02, t, bayMat), cx, y, cz + d / 2),
      at(box(w, 0.02, t, bayMat), cx, y, cz - d / 2),
      at(box(t, 0.02, d, bayMat), cx - w / 2, y, cz),
      at(box(t, 0.02, d, bayMat), cx + w / 2, y, cz)
    );
    group.add(g);
  };
  addParkingBay('bayParkirL',       219.5, 250, 16, 36);
  addParkingBay('bayParkirU',       255.5, 250, 16, 36);
  addParkingBay('bayParkirMobile',  134,   -17.5, 44, 16);

  // 7. Alat Bongkar-Muat Dermaga: U, L, G, H1, H2
  const uAsset = shipUnloader.create({
    ...(shipUnloader.presets['Vigan NIV 600 · Pneumatis (Gandum)'] || {}),
    cargoType,
  });
  group.add(uAsset.root);
  assets.U_unloader = uAsset;

  const lAsset = shiploader.create({
    ...(shiploader.presets['Panamax 1.400 TPH (Putih–Biru)'] || {}),
    showFeed: true,
    showStub: false, // conveyor tertutup tanah sudah memakai V_west_pier_load (tanpa sabuk ganda!)
    cargoType,
  });
  group.add(lAsset.root);
  assets.L_loader = lAsset;

  const gAsset = grabCrane.create({
    ...(grabCrane.presets['Liebherr LHM 550 — Capit Curah (Grab)'] || {}),
    cargoType,
  });
  group.add(gAsset.root);
  assets.G_mhc = gAsset;

  const g2Asset = grabCrane.create({
    ...(grabCrane.presets['Liebherr LHM 550 — Blok Kait 144 t'] || {}),
    bodyColor: 'Biru',
  });
  group.add(g2Asset.root);
  assets.G2_hook = g2Asset;

  const h1Asset = ecoHopper.create({
    ...(ecoHopper.presets['SAMSON EH 7.5 (Ban · Truk)'] || {}),
  });
  group.add(h1Asset.root);
  assets.H1_hopper = h1Asset;

  const h2Asset = ecoHopper.create({
    ...(ecoHopper.presets['SAMSON EH 7.5 (Ban · Truk)'] || {}),
  });
  group.add(h2Asset.root);
  assets.H2_hopper = h2Asset;

  function applyEquipmentMode(preset) {
    const act = new Set(preset?.activeEquip || []);

    const lPose = act.has('L') ? EQUIP_POSES.L.work : EQUIP_POSES.L.park;
    lAsset.root.position.set(lPose.x, Y_DECK, lPose.z);
    lAsset.root.rotation.y = lPose.rotY;
    lAsset.set?.('slew', lPose.slew ?? 0);
    lAsset.set?.('luff', lPose.luff);
    lAsset.set?.('boomShuttle', lPose.shuttle);
    lAsset.set?.('chuteTelescope', lPose.chute);
    lAsset.set?.('cargoFlow', act.has('L') && !preset.rain ? 0.8 : 0);

    const uPose = act.has('U') ? EQUIP_POSES.U.work : EQUIP_POSES.U.park;
    uAsset.root.position.set(uPose.x, Y_DECK, uPose.z);
    uAsset.root.rotation.y = uPose.rotY;
    uAsset.set?.('slew', uPose.slew);
    uAsset.set?.('luff', uPose.luff);
    uAsset.set?.('armKick', uPose.kick);
    uAsset.set?.('armTelescope', uPose.tele);
    uAsset.set?.('cargoFlow', act.has('U') && !preset.rain ? 0.85 : 0);

    const gPose = act.has('G') ? EQUIP_POSES.G.work : EQUIP_POSES.G.park;
    gAsset.root.position.set(gPose.x, Y_DECK, gPose.z);
    gAsset.root.rotation.y = gPose.rotY;
    gAsset.set?.('slew', gPose.slew);
    gAsset.set?.('luff', gPose.luff);
    gAsset.set?.('outriggerSwing', gPose.outrigger);
    gAsset.set?.('outriggerJack', gPose.outrigger);

    const g2Pose = preset?.rain ? EQUIP_POSES.G2.park : EQUIP_POSES.G2.work;
    g2Asset.root.position.set(g2Pose.x, Y_DECK, g2Pose.z);
    g2Asset.root.rotation.y = g2Pose.rotY;
    g2Asset.set?.('slew', g2Pose.slew);
    g2Asset.set?.('luff', g2Pose.luff);
    g2Asset.set?.('outriggerSwing', g2Pose.outrigger);
    g2Asset.set?.('outriggerJack', g2Pose.outrigger);

    const h1Pose = act.has('H1')
      ? (preset.hopperMode === 'barge' ? EQUIP_POSES.H1.workBarge : EQUIP_POSES.H1.workTruck)
      : EQUIP_POSES.H1.park;
    h1Asset.root.position.set(h1Pose.x, Y_DECK, h1Pose.z);
    h1Asset.root.rotation.y = h1Pose.rotY;
    h1Asset.set?.('flexFlap', act.has('H1') && !preset.rain ? 0.6 : 0);

    const h2Pose = act.has('H2') ? EQUIP_POSES.H2.workTruck : EQUIP_POSES.H2.park;
    h2Asset.root.position.set(h2Pose.x, Y_DECK, h2Pose.z);
    h2Asset.root.rotation.y = h2Pose.rotY;
    h2Asset.set?.('flexFlap', act.has('H2') && !preset.rain ? 0.6 : 0);
  }

  return {
    group,
    equipment: { U: uAsset, L: lAsset, G: gAsset, G2: g2Asset, H1: h1Asset, H2: h2Asset },
    applyEquipmentMode,
    dispose() {
      bayMat.dispose();
    },
  };
}
