// Rumah genset & akomodasi buritan 2 tingkat (deckHouse), hopper transfer anti-debu (transferHopper),
// boom conveyor pemuat tongkang (loadingConveyor), pagar dek (deckRails), dan tiang navigasi (navMastLights).
import * as THREE from 'three';
import {
  rbox,
  cyl,
  facets,
  ibeam,
  pipeBetween,
  at,
  nm,
  pivot,
  BEVEL_PRESET,
  mergeStaticByMaterial,
} from '../../../core/helpers.js';
import { M } from '../../../core/materials.js';

const PI = Math.PI;
const DEG = PI / 180;

// Rumah genset & akomodasi kru 2 tingkat di buritan (-X) + tangga luar + 2 cerobong genset.
function buildDeckHouse(spec, F, mats) {
  const g = new THREE.Group();
  g.name = 'deckHouse';
  const yD = F.yDeck + 0.07;

  const dhL = Math.max(7.6, spec.loa * 0.165); // panjang sepanjang X
  const dhW = Math.max(8.8, spec.beam * 0.50); // lebar sepanjang Z (aman di dalam spudWells!)
  const f1H = 2.65;
  const f2H = 2.55;
  const dhX = -spec.loa / 2 + dhL / 2 + 2.2;

  // Lantai 1 (ruang genset & panel listrik)
  g.add(nm('deckHouseLower', at(rbox(dhL, f1H, dhW, mats.house, BEVEL_PRESET.structural), dhX, yD + f1H / 2, 0)));
  // Lis aksen warna di atas lantai 1
  g.add(nm('deckHouseStripe', at(rbox(dhL + 0.06, 0.28, dhW + 0.06, mats.accent, BEVEL_PRESET.plate), dhX, yD + f1H - 0.18, 0)));

  // Lantai 2 (akomodasi kru & ruang kontrol kecil, sedikit mundur di depan untuk beranda)
  const f2L = dhL * 0.78;
  const f2W = dhW * 0.86;
  const f2X = dhX - (dhL - f2L) * 0.35;
  const yF2 = yD + f1H;
  g.add(nm('deckHouseUpper', at(rbox(f2L, f2H, f2W, mats.house, BEVEL_PRESET.structural), f2X, yF2 + f2H / 2, 0)));
  // Pelat atap & bibir parapet
  const yRoof = yF2 + f2H;
  g.add(nm('deckHouseRoof', at(rbox(f2L + 0.28, 0.16, f2W + 0.28, mats.deck, BEVEL_PRESET.plate), f2X, yRoof + 0.08, 0)));

  // Kisi ventilasi genset (sisi +Z & -Z lantai 1)
  for (const s of [-1, 1]) {
    g.add(nm('genLouver', at(rbox(2.4, 1.35, 0.10, M.darkSteel, BEVEL_PRESET.plate), dhX - 0.6, yD + 1.45, s * (dhW / 2 + 0.04))));
  }

  // Pintu kedap air (depan lantai 1 & depan lantai 2)
  const addDoor = (x, y, z) => {
    g.add(nm('watertightDoorFrame', at(rbox(0.10, 1.98, 0.96, M.darkSteel, BEVEL_PRESET.plate), x, y + 0.99, z)));
    g.add(nm('watertightDoorLeaf', at(rbox(0.08, 1.84, 0.82, mats.accent, BEVEL_PRESET.plate), x + 0.04, y + 0.99, z)));
  };
  addDoor(dhX + dhL / 2 + 0.02, yD + 0.10, 1.6);
  addDoor(f2X + f2L / 2 + 0.02, yF2 + 0.10, -1.4);

  // Jendela berbingkai di depan & sisi lantai 2
  const winCount = 4;
  for (let i = 0; i < winCount; i++) {
    const wz = THREE.MathUtils.lerp(-f2W * 0.36, f2W * 0.36, i / (winCount - 1));
    if (Math.abs(wz - -1.4) < 0.75) continue;
    g.add(nm('cabinWindowFrame', at(rbox(0.10, 0.92, 1.18, M.darkSteel, BEVEL_PRESET.plate), f2X + f2L / 2 + 0.02, yF2 + 1.52, wz)));
    g.add(nm('cabinWindowGlass', at(rbox(0.06, 0.78, 1.04, mats.glass, { bevel: 0 }), f2X + f2L / 2 + 0.05, yF2 + 1.52, wz)));
  }
  for (const s of [-1, 1]) {
    for (const wx of [f2X - f2L * 0.22, f2X + f2L * 0.20]) {
      g.add(nm('cabinWindowFrame', at(rbox(1.18, 0.92, 0.10, M.darkSteel, BEVEL_PRESET.plate), wx, yF2 + 1.52, s * (f2W / 2 + 0.02))));
      g.add(nm('cabinWindowGlass', at(rbox(1.04, 0.78, 0.06, mats.glass, { bevel: 0 }), wx, yF2 + 1.52, s * (f2W / 2 + 0.05))));
    }
  }

  // 2 Cerobong knalpot genset di belakang lantai 2
  const exX = f2X - f2L / 2 + 0.65;
  for (const ez of [-1.25, +1.25]) {
    g.add(nm('exhaustStackBase', at(rbox(0.75, 0.55, 0.75, M.darkSteel, BEVEL_PRESET.steel), exX, yRoof + 0.35, ez)));
    g.add(nm('exhaustStackPipe', at(cyl(0.22, 0.26, 2.35, M.darkSteel), exX, yRoof + 1.75, ez)));
    g.add(nm('exhaustStackCap', at(cyl(0.26, 0.22, 0.24, M.steel), exX, yRoof + 3.02, ez)));
  }

  // Tangga akses luar dari dek ke beranda lantai 2 (di muka depan rumah)
  const stX0 = dhX + dhL / 2 + 1.55;
  const stX1 = dhX + dhL / 2 + 0.05;
  const stZ = -dhW * 0.32;
  for (const oz of [-0.38, +0.38]) {
    g.add(pipeBetween(new THREE.Vector3(stX0, yD, stZ + oz), new THREE.Vector3(stX1, yF2, stZ + oz), 0.045, M.darkSteel, 'houseStairStringer'));
    g.add(pipeBetween(new THREE.Vector3(stX0, yD + 1.0, stZ + oz), new THREE.Vector3(stX1, yF2 + 1.0, stZ + oz), 0.028, M.safetyYel, 'houseStairRail'));
  }
  const steps = 9;
  for (let i = 1; i <= steps; i++) {
    const f = i / (steps + 1);
    const sx = THREE.MathUtils.lerp(stX0, stX1, f);
    const sy = THREE.MathUtils.lerp(yD, yF2, f);
    g.add(nm('houseStairStep', at(rbox(0.24, 0.04, 0.72, M.grating, { bevel: 0 }), sx, sy, stZ)));
  }

  return { group: g, roofY: yRoof + 0.16, roofX: f2X, roofL: f2L, roofW: f2W, dhX, dhL, dhW };
}

// Tiang navigasi, radar scanner & lampu COLREG di atap rumah buritan (navMastLights).
function buildNavMast(dh, mats) {
  const g = new THREE.Group();
  g.name = 'navMastLights';
  const mx = dh.roofX + dh.roofL * 0.25;
  const my = dh.roofY;

  g.add(nm('navMastBase', at(rbox(0.56, 0.14, 0.56, M.darkSteel, BEVEL_PRESET.steel), mx, my + 0.07, 0)));
  g.add(nm('navMastPole', at(cyl(0.08, 0.12, 4.4, M.steel), mx, my + 2.25, 0)));
  // Palang atas lampu & dudukan radar
  g.add(nm('navMastYardarm', at(rbox(0.10, 0.10, 2.8, M.steel, BEVEL_PRESET.plate), mx, my + 3.45, 0)));
  g.add(nm('radarPedestal', at(rbox(0.46, 0.28, 0.42, mats.house, BEVEL_PRESET.plate), mx + 0.12, my + 2.55, 0)));
  g.add(nm('radarScanner', at(rbox(0.16, 0.14, 1.75, mats.house, BEVEL_PRESET.plate), mx + 0.12, my + 2.80, 0)));

  // Lampu navigasi COLREG: putih puncak (jangkar), merah (-Z port), hijau (+Z starboard)
  g.add(nm('navLightWhite', at(cyl(0.09, 0.09, 0.22, mats.lensWhite), mx, my + 4.56, 0)));
  g.add(nm('navLightPortRed', at(cyl(0.08, 0.08, 0.18, mats.lensRed), mx, my + 3.58, -1.32)));
  g.add(nm('navLightStbdGreen', at(cyl(0.08, 0.08, 0.18, mats.lensGreen), mx, my + 3.58, +1.32)));
  return g;
}

// Pagar pengaman dek (1,10 m) & atap rumah buritan (deckRails).
function buildDeckRails(spec, F, dh) {
  const g = new THREE.Group();
  g.name = 'deckRails';
  const yD = F.yDeck + 0.25; // berdiri di atas bibir coaming
  const railH = 1.10;
  const rPipe = 0.026;
  const addRun = (x0, z0, x1, z1, yBase, mat = M.safetyYel) => {
    const len = Math.hypot(x1 - x0, z1 - z0);
    if (len < 0.5) return;
    const posts = Math.max(2, Math.round(len / 2.2) + 1);
    for (let i = 0; i < posts; i++) {
      const f = i / (posts - 1);
      const px = THREE.MathUtils.lerp(x0, x1, f);
      const pz = THREE.MathUtils.lerp(z0, z1, f);
      g.add(nm('railPost', at(cyl(rPipe, rPipe, railH, mat), px, yBase + railH / 2, pz)));
    }
    for (const h of [railH * 0.52, railH]) {
      g.add(pipeBetween(new THREE.Vector3(x0, yBase + h, z0), new THREE.Vector3(x1, yBase + h, z1), rPipe, mat, 'railPipe'));
    }
  };

  // Pagar haluan & buritan (menyisakan celah di titik tow haluan)
  const bx = spec.loa / 2 - 0.18;
  const sx = -spec.loa / 2 + 0.18;
  const hz = F.hb - 0.18;
  addRun(bx, -hz, bx, -1.6, yD);
  addRun(bx, +1.6, bx, +hz, yD);
  addRun(sx, -hz, sx, +hz, yD);

  // Pagar sisi kanan (+Z) & kiri (-Z) di zona kerja depan/tengah
  addRun(-spec.loa * 0.26, +hz, spec.loa * 0.32, +hz, yD);
  addRun(-spec.loa * 0.26, -hz, spec.loa * 0.02, -hz, yD);

  // Pagar atap rumah buritan
  const rx0 = dh.roofX - dh.roofL / 2;
  const rx1 = dh.roofX + dh.roofL / 2;
  const rz = dh.roofW / 2;
  addRun(rx0, -rz, rx1, -rz, dh.roofY, M.steel);
  addRun(rx0, +rz, rx1, +rz, dh.roofY, M.steel);
  addRun(rx0, -rz, rx0, +rz, dh.roofY, M.steel);
  addRun(rx1, -rz, rx1, +rz, dh.roofY, M.steel);
  return g;
}

// Hopper transfer anti-debu (transferHopper) & boom conveyor pemuat tongkang (loadingConveyor).
function buildHopperAndConveyor(spec, F, mats) {
  const hopperG = new THREE.Group();
  hopperG.name = 'transferHopper';
  const yD = F.yDeck + 0.07;

  const hs = spec.hopperSize; // 7,0 m untuk CBG 300 📐
  const hx = spec.hopperX;
  const hz = spec.hopperZ;
  const legH = 2.6;
  const binH = 3.2;
  const hoodH = 1.45;
  const yBinBot = yD + legH;
  const yBinTop = yBinBot + binH;

  // 4 Kaki portal baja I-beam + bracing silang bertumpu kokoh di dek
  const legOff = hs * 0.42;
  for (const ox of [-legOff, +legOff]) {
    for (const oz of [-legOff, +legOff]) {
      hopperG.add(nm('hopperFootPlate', at(rbox(0.68, 0.10, 0.68, M.darkSteel, BEVEL_PRESET.steel), hx + ox, yD + 0.05, hz + oz)));
      hopperG.add(nm('hopperPortalLeg', at(ibeam(0.32, 0.32, legH, M.darkSteel, { axis: 'y' }), hx + ox, yD + legH / 2, hz + oz)));
    }
  }
  // Balok ring penyangga hopper di yBinBot
  for (const oz of [-legOff, +legOff]) {
    hopperG.add(nm('hopperRingBeamX', at(ibeam(0.30, 0.34, legOff * 2 + 0.3, M.darkSteel, { axis: 'x' }), hx, yBinBot, hz + oz)));
  }
  for (const ox of [-legOff, +legOff]) {
    hopperG.add(nm('hopperRingBeamZ', at(ibeam(0.30, 0.34, legOff * 2 + 0.3, M.darkSteel, { axis: 'z' }), hx + ox, yBinBot, hz)));
  }

  // Corong piramida terbalik (frustum 4 sisi sengaja bersegi)
  const coneMesh = cyl(hs * 0.70, 1.55, binH, mats.hopper, facets(4));
  coneMesh.geometry.rotateY(PI / 4);
  hopperG.add(nm('hopperConeBody', at(coneMesh, hx, yBinBot + binH / 2, hz)));

  // Tudung angin anti-debu (wind shroud) di 3 sisi + bingkai bibir atas + kisi penyaring (grizzly)
  const wallT = 0.14;
  hopperG.add(nm('hopperRimXPos', at(rbox(wallT, hoodH, hs, mats.hopper, BEVEL_PRESET.plate), hx + hs / 2, yBinTop + hoodH / 2, hz)));
  hopperG.add(nm('hopperRimXNeg', at(rbox(wallT, hoodH, hs, mats.hopper, BEVEL_PRESET.plate), hx - hs / 2, yBinTop + hoodH / 2, hz)));
  hopperG.add(nm('hopperRimZPos', at(rbox(hs, hoodH, wallT, mats.hopper, BEVEL_PRESET.plate), hx, yBinTop + hoodH / 2, hz + hs / 2)));
  hopperG.add(nm('hopperRimZNeg', at(rbox(hs, hoodH * 0.45, wallT, mats.hopper, BEVEL_PRESET.plate), hx, yBinTop + hoodH * 0.225, hz - hs / 2)));
  // Kisi batang grizzly di mulut atas
  for (let i = -2; i <= 2; i++) {
    hopperG.add(nm('hopperGrizzlyBar', at(rbox(hs - 0.3, 0.14, 0.08, M.darkSteel, { bevel: 0 }), hx, yBinTop + 0.08, hz + i * (hs * 0.16))));
  }
  // Kotak pengumpan dasar (feeder box) di bawah corong
  hopperG.add(nm('hopperFeederBox', at(rbox(2.0, 1.05, 2.2, M.darkSteel, BEVEL_PRESET.steel), hx, yBinBot - 0.55, hz)));

  // Tiang menara penahan kabel conveyor (A-frame di sisi -Z hopper)
  const mastH = 6.2;
  const mastZ = hz - legOff;
  for (const ox of [-1.2, +1.2]) {
    hopperG.add(pipeBetween(
      new THREE.Vector3(hx + ox, yBinBot, mastZ),
      new THREE.Vector3(hx + ox * 0.55, yBinBot + mastH, mastZ),
      0.11, M.darkSteel, 'conveyorMastLeg'
    ));
  }
  hopperG.add(nm('conveyorMastTop', at(rbox(1.55, 0.24, 0.28, M.darkSteel, BEVEL_PRESET.steel), hx, yBinBot + mastH, mastZ)));

  mergeStaticByMaterial(hopperG, 'transferHopper', { recursive: true });

  // --- Boom conveyor pemuat (loadingConveyor, berengsel di dasar hopper menjulur ke -Z) ---
  const convPivotY = yBinBot - 0.55;
  const convPivotZ = hz - 1.0;
  const convPivot = pivot('loadingConveyor', hx, convPivotY, convPivotZ);
  const convLen = spec.convLen;
  const convW = 1.45;
  const convH = 1.15;

  const boomStatic = new THREE.Group();
  // Rangka galeri tertutup + sabuk konveyor
  boomStatic.add(nm('conveyorFrame', at(rbox(convW, 0.32, convLen, M.darkSteel, BEVEL_PRESET.steel), 0, 0, -convLen / 2)));
  boomStatic.add(nm('conveyorBelt', at(rbox(convW * 0.72, 0.08, convLen - 0.4, M.rubber, { bevel: 0 }), 0, 0.20, -convLen / 2)));
  // Tudung galeri anti-debu melengkung/kotak di atas sabuk
  boomStatic.add(nm('conveyorHood', at(rbox(convW * 0.96, convH * 0.68, convLen - 0.5, mats.craneMain, BEVEL_PRESET.plate), 0, 0.58, -convLen / 2)));
  // Rangka sisi truss ringan
  for (const sx of [-convW / 2 - 0.05, +convW / 2 + 0.05]) {
    boomStatic.add(nm('conveyorSideRail', at(rbox(0.08, 0.22, convLen, M.darkSteel, BEVEL_PRESET.plate), sx, 0.42, -convLen / 2)));
  }
  // Corong buang ujung (discharge chute) mengarah ke -Y
  boomStatic.add(nm('conveyorDischargeChute', at(cyl(0.46, 0.38, 1.45, M.darkSteel), 0, -0.58, -convLen + 0.35)));
  boomStatic.add(nm('conveyorChuteSkirt', at(cyl(0.42, 0.48, 0.45, M.rubber), 0, -1.42, -convLen + 0.35)));
  mergeStaticByMaterial(boomStatic, 'loadingConveyor', { recursive: true });
  convPivot.add(boomStatic);

  // Anchor dinamis untuk socket transferOut di ujung corong buang
  const transferOutAnchor = new THREE.Object3D();
  transferOutAnchor.name = 'transferOutAnchor';
  transferOutAnchor.position.set(0, -1.65, -convLen + 0.35);
  convPivot.add(transferOutAnchor);

  // 2 Tali penahan dinamis (stay cables) dari puncak tiang conveyor ke 75% panjang boom
  const stayMat = M.steel;
  const stayCables = [];
  const stayTopLocal = [
    new THREE.Vector3(hx - 0.65, yBinBot + mastH, mastZ),
    new THREE.Vector3(hx + 0.65, yBinBot + mastH, mastZ),
  ];
  for (let i = 0; i < 2; i++) {
    const cable = cyl(0.032, 0.032, 1.0, stayMat, 20);
    cable.name = 'conveyorStayCable';
    stayCables.push(cable);
  }

  const _up = new THREE.Vector3(0, 1, 0);
  const _dir = new THREE.Vector3();
  const _mid = new THREE.Vector3();
  const _end = new THREE.Vector3();
  const stayAttachDist = convLen * 0.72;

  const applyLuff = (deg) => {
    const rad = deg * DEG;
    convPivot.rotation.x = rad;
    const attachY = convPivotY + stayAttachDist * Math.sin(rad) + 0.92 * Math.cos(rad);
    const attachZ = convPivotZ - stayAttachDist * Math.cos(rad) + 0.92 * Math.sin(rad);
    for (let i = 0; i < 2; i++) {
      const a = stayTopLocal[i];
      const ox = i === 0 ? -0.65 : +0.65;
      _end.set(hx + ox, attachY, attachZ);
      _dir.subVectors(_end, a);
      const len = Math.max(0.1, _dir.length());
      _mid.addVectors(a, _end).multiplyScalar(0.5);
      stayCables[i].position.copy(_mid);
      stayCables[i].scale.set(1, len, 1);
      stayCables[i].quaternion.setFromUnitVectors(_up, _dir.normalize());
    }
  };

  return { hopperG, convPivot, stayCables, transferOutAnchor, applyLuff };
}

export function buildDeckStructures(spec, F, mats, { hasTransferHopper = true } = {}) {
  const group = new THREE.Group();
  group.name = 'deckStructures';

  const dh = buildDeckHouse(spec, F, mats);
  const nav = buildNavMast(dh, mats);
  const rails = buildDeckRails(spec, F, dh);

  const staticG = new THREE.Group();
  staticG.name = 'deckHouseAndRails';
  staticG.add(dh.group, nav, rails);
  mergeStaticByMaterial(staticG, 'deckHouse', { recursive: true });
  group.add(staticG);

  let convPivot = null;
  let applyConveyorLuff = () => {};
  let transferOutAnchor;

  if (hasTransferHopper) {
    const hc = buildHopperAndConveyor(spec, F, mats);
    group.add(hc.hopperG, hc.convPivot, ...hc.stayCables);
    convPivot = hc.convPivot;
    applyConveyorLuff = hc.applyLuff;
    transferOutAnchor = hc.transferOutAnchor;
  } else {
    transferOutAnchor = new THREE.Object3D();
    transferOutAnchor.name = 'transferOutAnchor';
    transferOutAnchor.position.set(spec.hopperX, F.yDeck + 1.5, -F.hb - 0.5);
    group.add(transferOutAnchor);
  }

  return { group, convPivot, applyConveyorLuff, transferOutAnchor };
}
