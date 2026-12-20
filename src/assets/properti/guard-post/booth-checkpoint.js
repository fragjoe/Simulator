// Modul V1 Pos Pemeriksaan & Palang 1 Lajur (checkpointBooth) dan V4 Pos Loket Muatan / Timbang (tallyBooth).
import * as THREE from 'three';
import {
  BEVEL_PRESET, rbox, cyl, extrude, pipeBetween,
  at, nm, mergeStaticByMaterial,
} from '../../../core/helpers.js';
import {
  makeSignPlate, buildSafetyBollard, buildSignalBox,
  buildBoothInterior, buildHollowBoxCabin,
} from './shared.js';

// Bentuk 2D stadion (persegi panjang + ujung setengah lingkaran) untuk pulau beton V1.
function makeIslandShape(lengthX, widthZ) {
  const r = widthZ / 2;
  const halfStraight = Math.max(0.05, lengthX / 2 - r);
  const s = new THREE.Shape();
  s.absarc(halfStraight, 0, r, -Math.PI / 2, Math.PI / 2, false);
  s.absarc(-halfStraight, 0, r, Math.PI / 2, (3 * Math.PI) / 2, false);
  s.closePath();
  return s;
}

// Bangun lengan palang 1 lajur panjang armLen (3,40 m) membentang ke +Z lokal.
function createSingleBarrierArm(mats, armLen = 3.40) {
  const armGrp = new THREE.Group();
  armGrp.name = 'barrierArm';

  const segCount = Math.max(8, Math.round(armLen / 0.38));
  const segLen = armLen / segCount;

  // Penjepit poros di pangkal
  armGrp.add(nm('barrierHub', at(rbox(0.10, 0.13, 0.22, mats.darkSteel, BEVEL_PRESET.steel), 0, 0, -0.02)));
  const shaft = cyl(0.032, 0.032, 0.14, mats.steel);
  shaft.rotation.z = Math.PI / 2;
  armGrp.add(nm('barrierShaft', shaft));

  // Segmen belang merah-putih membentang ke +Z (0..+armLen)
  for (let i = 0; i < segCount; i++) {
    const zMid = (i + 0.5) * segLen;
    const mat = i % 2 === 0 ? mats.stripeRed : mats.markWhite;
    armGrp.add(nm('barrierBoom', at(
      rbox(0.052, 0.092, segLen - 0.004, mat, BEVEL_PRESET.plate),
      0, 0, zMid
    )));
  }

  // Bantalan karet bawah & tutup ujung
  armGrp.add(nm('barrierBumper', at(rbox(0.042, 0.022, armLen - 0.10, mats.rubber, { bevel: 0 }), 0, -0.056, armLen / 2)));
  armGrp.add(nm('barrierTip', at(rbox(0.056, 0.10, 0.038, mats.darkSteel, BEVEL_PRESET.plate), 0, 0, armLen + 0.01)));

  mergeStaticByMaterial(armGrp, 'barrierArm', { recursive: true });
  return armGrp;
}

// ============================================================================
// V1: POS PEMERIKSAAN & PALANG 1 LAJUR (checkpointBooth)
// ============================================================================
export function buildCheckpointBooth(mats, accentHex, postNumber) {
  const root = new THREE.Group();
  root.name = 'checkpointBooth';

  const islandH = 0.16;
  const islandLenX = 4.10; // 📐 cukup untuk kabin 2,20 m + kotak motor palang + bollard
  const islandWidZ = 2.20;
  const cabinW = 2.20;
  const cabinD = 1.80;
  const cabinH = 2.52;
  const cabinOffX = -0.36;
  const armLen = 3.40; // ❓ spek §2: menutup 1 lajur kendaraan internal pelabuhan
  const postLabel = `POS ${String(postNumber).padStart(2, '0')}`;

  // 1. Pulau beton duduk rata di y = 0 + lis keselamatan kuning-hitam + bollard + pembaca kartu
  const baseGrp = new THREE.Group();
  baseGrp.name = 'basePlatform';
  const islandMesh = extrude(makeIslandShape(islandLenX, islandWidZ), islandH, mats.concrete, {
    bevel: BEVEL_PRESET.concrete.bevel,
    curveSegments: 24,
    bevelSegments: 2,
  });
  islandMesh.rotation.x = -Math.PI / 2;
  baseGrp.add(nm('islandSlab', islandMesh));

  // Lis kuning-hitam di tepi lurus depan (+Z) & belakang (-Z)
  for (const sz of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const sx = -0.72 + i * 0.48;
      const mat = i % 2 === 0 ? mats.safetyYel : mats.darkSteel;
      baseGrp.add(nm('curbStripe', at(rbox(0.44, 0.065, 0.022, mat, { bevel: 0 }), sx, 0.085, sz * (islandWidZ / 2 + 0.002))));
    }
  }

  // 2 Bollard pelindung di kedua ujung pulau beton
  baseGrp.add(buildSafetyBollard(mats, -1.84, islandH, 0.0, 0.86));
  baseGrp.add(buildSafetyBollard(mats, 1.78, islandH, -0.22, 0.86));

  // Tiang pembaca kartu akses (RFID reader) di sudut kiri-depan pulau
  const readerX = -1.56;
  const readerZ = 0.50;
  baseGrp.add(nm('readerBase', at(rbox(0.24, 0.025, 0.24, mats.darkSteel, BEVEL_PRESET.plate), readerX, islandH + 0.0125, readerZ)));
  baseGrp.add(nm('readerPost', at(rbox(0.11, 1.12, 0.11, mats.frameDark, BEVEL_PRESET.steel), readerX, islandH + 0.025 + 0.56, readerZ)));
  baseGrp.add(nm('readerHead', at(rbox(0.22, 0.30, 0.16, mats.accent, BEVEL_PRESET.plate), readerX, islandH + 1.18, readerZ + 0.04)));
  baseGrp.add(nm('readerPad', at(rbox(0.14, 0.16, 0.024, mats.darkSteel, { bevel: 0.004 }), readerX, islandH + 1.16, readerZ + 0.125)));

  // Kotak motor palang otomatis di sisi +X pulau + tiang sandaran ujung (y = 0)
  const motorX = 1.16;
  const motorZ = 0.38;
  const pivotY = islandH + 0.76; // 0,92 m dari jalan
  const pivotZ = motorZ + 0.18;  // +0,56 m
  baseGrp.add(nm('barrierBasePlate', at(rbox(0.44, 0.026, 0.40, mats.darkSteel, BEVEL_PRESET.steel), motorX, islandH + 0.013, motorZ)));
  baseGrp.add(nm('barrierCabinet', at(rbox(0.36, 0.96, 0.32, mats.barrierOrange, BEVEL_PRESET.plate), motorX, islandH + 0.026 + 0.48, motorZ)));
  baseGrp.add(nm('barrierCap', at(rbox(0.39, 0.055, 0.35, mats.darkSteel, BEVEL_PRESET.plate), motorX, islandH + 1.01, motorZ)));
  baseGrp.add(nm('barrierDoorTrim', at(rbox(0.26, 0.56, 0.018, mats.frameDark, { bevel: 0.004 }), motorX, islandH + 0.48, motorZ + 0.162)));

  // Tiang sandaran ujung palang menapak tepat di y = 0 pada z = pivotZ + armLen - 0,10
  const tipZ = pivotZ + armLen - 0.10;
  baseGrp.add(nm('tipRestBase', at(rbox(0.24, 0.026, 0.24, mats.darkSteel, BEVEL_PRESET.steel), motorX, 0.013, tipZ)));
  baseGrp.add(nm('tipRestPost', at(cyl(0.036, 0.040, pivotY - 0.08, mats.darkSteel), motorX, 0.026 + (pivotY - 0.08) / 2, tipZ)));
  // Garpu Y penahan ujung lengan palang
  baseGrp.add(nm('tipRestForkBase', at(rbox(0.14, 0.03, 0.07, mats.rubber, { bevel: 0.004 }), motorX, pivotY - 0.068, tipZ)));
  for (const sx of [-1, 1]) {
    baseGrp.add(nm('tipRestForkArm', at(rbox(0.024, 0.10, 0.065, mats.rubber, { bevel: 0.004 }), motorX + sx * 0.058, pivotY - 0.018, tipZ)));
  }

  mergeStaticByMaterial(baseGrp, 'basePlatform', { recursive: true });
  root.add(baseGrp);

  // 2. Kabin berongga + interior
  const cabin = buildHollowBoxCabin({
    w: cabinW, d: cabinD, h: cabinH, floorY: islandH, mats,
    doorSide: 'back', sillH: 0.96, winTopH: 2.04, offsetX: cabinOffX,
  });
  root.add(cabin.cabinGroup);
  root.add(buildBoothInterior(cabinW, cabinD, cabin.innerFloorY, cabin.ceilingY, mats, { offsetX: cabinOffX }));

  // 3. Atap overhang + fasia warna aksen + lampu bawah kanopi + papan POS
  const roofW = 2.56; // x: -1,64 .. +0,92 (bebas 24 cm dari lengan palang di x = +1,16!)
  const roofD = 2.24; // z: -1,12 .. +1,12
  const roofY = islandH + cabinH;
  const roofGrp = new THREE.Group();
  roofGrp.name = 'roofCanopy';
  roofGrp.position.x = cabinOffX;
  roofGrp.add(nm('roofDeck', at(rbox(roofW - 0.06, 0.08, roofD - 0.06, mats.roofLight, BEVEL_PRESET.plate), 0, roofY + 0.18, 0)));
  roofGrp.add(nm('roofFascia', at(rbox(roofW, 0.20, roofD, mats.accent, BEVEL_PRESET.plate), 0, roofY + 0.10, 0)));
  roofGrp.add(nm('roofSoffit', at(rbox(roofW - 0.04, 0.03, roofD - 0.04, mats.panelWhite, { bevel: 0 }), 0, roofY + 0.015, 0)));
  // Lampu sorot bawah kanopi depan
  roofGrp.add(nm('canopyLedFrame', at(rbox(0.54, 0.025, 0.12, mats.frameDark, { bevel: 0.004 }), 0, roofY - 0.01, roofD / 2 - 0.11)));
  roofGrp.add(nm('canopyLedLens', at(rbox(0.48, 0.010, 0.08, mats.ledWhite, { bevel: 0 }), 0, roofY - 0.024, roofD / 2 - 0.11)));
  mergeStaticByMaterial(roofGrp, 'roofCanopy', { recursive: true });
  root.add(roofGrp);

  const sign = makeSignPlate(1.05, 0.28, { accentHex, topText: 'POS PEMERIKSAAN', mainText: postLabel, mats });
  sign.position.set(cabinOffX, roofY + 0.12, roofD / 2 + 0.013);
  root.add(sign);

  // 4. Lampu status merah/hijau di sisi kanan fasia depan (menempel ke fasia atap)
  const signal = buildSignalBox(mats, 'statusLight', { scale: 0.85 });
  signal.node.position.set(cabinOffX + roofW / 2 - 0.22, roofY - 0.14, roofD / 2 - 0.06);
  root.add(signal.node);

  // 5. Pivot & lengan palang otomatis (joint barrierAngle: 0..86° → rotation.x = -rad)
  const barrierPivot = new THREE.Group();
  barrierPivot.name = 'barrierGate';
  barrierPivot.position.set(motorX, pivotY, pivotZ);
  barrierPivot.add(createSingleBarrierArm(mats, armLen));
  root.add(barrierPivot);

  return {
    root,
    doorPivot: cabin.doorPivot,
    slidingGroup: cabin.slidingGroup,
    slideBaseX: cabin.slideBaseX,
    slideMax: cabin.slideMax,
    barrierPivot,
    barrierMode: 'arm',
    setSignal: signal.setSignal,
    serviceFrontZ: tipZ + 0.45,
  };
}

// ============================================================================
// V4: POS LOKET MUATAN / TIMBANG (tallyBooth)
// ============================================================================
export function buildTallyBooth(mats, accentHex, postNumber) {
  const root = new THREE.Group();
  root.name = 'tallyBooth';

  const baseH = 0.22; // panggung beton lebih tinggi agar sejajar jendela sopir truk
  const baseW = 3.30;
  const baseD = 2.16;
  const cabinW = 3.00;
  const cabinD = 1.80;
  const cabinH = 2.60;
  const postLabel = `POS ${String(postNumber).padStart(2, '0')}`;

  // 1. Panggung beton + 1 anak tangga masuk belakang (-Z) + 2 bollard depan (menapak y = 0)
  const baseGrp = new THREE.Group();
  baseGrp.name = 'basePlatform';
  baseGrp.add(nm('podiumSlab', at(rbox(baseW, baseH, baseD, mats.concrete, BEVEL_PRESET.concrete), 0, baseH / 2, 0)));
  // Anak tangga beton belakang (-Z) tepat di depan pintu
  baseGrp.add(nm('entryStep', at(rbox(1.06, baseH * 0.5, 0.34, mats.concrete, BEVEL_PRESET.concrete), 0, baseH * 0.25, -baseD / 2 - 0.17)));
  // Lis keselamatan kuning-hitam di tepi depan panggung (+Z)
  for (let i = 0; i < 6; i++) {
    const sx = -1.25 + i * 0.50;
    const mat = i % 2 === 0 ? mats.safetyYel : mats.darkSteel;
    baseGrp.add(nm('curbStripe', at(rbox(0.46, 0.08, 0.022, mat, { bevel: 0 }), sx, 0.11, baseD / 2 + 0.011)));
  }
  // 2 Bollard pelindung di depan kedua sudut panggung (menapak y = 0)
  baseGrp.add(buildSafetyBollard(mats, -1.56, 0, baseD / 2 + 0.24, 0.92));
  baseGrp.add(buildSafetyBollard(mats, 1.56, 0, baseD / 2 + 0.24, 0.92));
  mergeStaticByMaterial(baseGrp, 'basePlatform', { recursive: true });
  root.add(baseGrp);

  // 2. Kabin panjang berongga + interior 2 monitor
  const cabin = buildHollowBoxCabin({
    w: cabinW, d: cabinD, h: cabinH, floorY: baseH, mats,
    doorSide: 'back', sillH: 0.98, winTopH: 2.08,
  });
  root.add(cabin.cabinGroup);
  root.add(buildBoothInterior(cabinW, cabinD, cabin.innerFloorY, cabin.ceilingY, mats, { dualMonitor: true }));

  // 3. Meja loket eksternal stainless + 2 braket siku di dinding depan (+Z)
  const extGrp = new THREE.Group();
  extGrp.name = 'outerCounter';
  const counterY = baseH + 0.96;
  const frontWallZ = cabinD / 2;
  extGrp.add(nm('counterTop', at(rbox(1.70, 0.042, 0.34, mats.stainless, BEVEL_PRESET.plate), 0, counterY, frontWallZ + 0.17)));
  for (const sx of [-1, 1]) {
    const bx = sx * 0.68;
    extGrp.add(nm('counterBracketPlate', at(rbox(0.06, 0.32, 0.018, mats.darkSteel, { bevel: 0.004 }), bx, counterY - 0.16, frontWallZ + 0.009)));
    extGrp.add(pipeBetween(
      new THREE.Vector3(bx, counterY - 0.28, frontWallZ + 0.015),
      new THREE.Vector3(bx, counterY - 0.018, frontWallZ + 0.28),
      0.018, mats.darkSteel, 'counterStrut'
    ));
  }
  mergeStaticByMaterial(extGrp, 'outerCounter', { recursive: true });
  root.add(extGrp);

  // 4. Kanopi lebar menjorok 1,15 m ke +Z + 2 konsol penopang baja miring (anti melayang!)
  const roofW = 3.44;
  const roofFrontZ = frontWallZ + 1.15; // +2,05 m
  const roofBackZ = -cabinD / 2 - 0.24; // -1,14 m
  const roofD = roofFrontZ - roofBackZ; // 3,19 m
  const roofCenterZ = (roofFrontZ + roofBackZ) / 2;
  const roofY = baseH + cabinH;

  const roofGrp = new THREE.Group();
  roofGrp.name = 'roofCanopy';
  roofGrp.add(nm('roofDeck', at(rbox(roofW - 0.06, 0.09, roofD - 0.06, mats.roofLight, BEVEL_PRESET.plate), 0, roofY + 0.20, roofCenterZ)));
  roofGrp.add(nm('roofFascia', at(rbox(roofW, 0.22, roofD, mats.accent, BEVEL_PRESET.plate), 0, roofY + 0.11, roofCenterZ)));
  roofGrp.add(nm('roofSoffit', at(rbox(roofW - 0.04, 0.03, roofD - 0.04, mats.panelWhite, { bevel: 0 }), 0, roofY + 0.015, roofCenterZ)));

  // 2 konsol baja miring dari pilar depan kabin ke tepi depan kanopi
  for (const sx of [-1, 1]) {
    const cx = sx * (cabinW / 2 - 0.08);
    roofGrp.add(nm('canopyWallPlate', at(rbox(0.09, 0.16, 0.022, mats.darkSteel, { bevel: 0.004 }), cx, roofY - 0.56, frontWallZ + 0.011)));
    roofGrp.add(nm('canopyTopPlate', at(rbox(0.09, 0.022, 0.16, mats.darkSteel, { bevel: 0.004 }), cx, roofY - 0.006, roofFrontZ - 0.22)));
    roofGrp.add(pipeBetween(
      new THREE.Vector3(cx, roofY - 0.56, frontWallZ + 0.015),
      new THREE.Vector3(cx, roofY - 0.01, roofFrontZ - 0.22),
      0.030, mats.darkSteel, 'canopyStrut'
    ));
  }
  // 2 Lampu LED plafon bawah kanopi depan
  for (const sx of [-0.75, 0.75]) {
    roofGrp.add(nm('canopyLedFrame', at(rbox(0.58, 0.026, 0.14, mats.frameDark, { bevel: 0.004 }), sx, roofY - 0.01, frontWallZ + 0.60)));
    roofGrp.add(nm('canopyLedLens', at(rbox(0.52, 0.010, 0.09, mats.ledWhite, { bevel: 0 }), sx, roofY - 0.024, frontWallZ + 0.60)));
  }
  mergeStaticByMaterial(roofGrp, 'roofCanopy', { recursive: true });
  root.add(roofGrp);

  // Papan nomor pos + loket muatan di fasia depan kanopi
  const sign = makeSignPlate(1.50, 0.30, { accentHex, topText: 'LOKET MUATAN / TIMBANG', mainText: postLabel, mats });
  sign.position.set(-0.18, roofY + 0.12, roofFrontZ + 0.013);
  root.add(sign);

  // Kotak lampu status merah/hijau di sisi kanan fasia depan kanopi
  const signal = buildSignalBox(mats, 'statusLight', { scale: 0.90 });
  signal.node.position.set(roofW / 2 - 0.26, roofY - 0.14, roofFrontZ - 0.08);
  root.add(signal.node);

  return {
    root,
    doorPivot: cabin.doorPivot,
    slidingGroup: cabin.slidingGroup,
    slideBaseX: cabin.slideBaseX,
    slideMax: cabin.slideMax,
    barrierPivot: null,
    barrierMode: 'none',
    setSignal: signal.setSignal,
    serviceFrontZ: roofFrontZ + 0.45,
  };
}
