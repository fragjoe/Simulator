// Pondasi plinth, pos bawah (podium), pintu masuk lobi, utilitas AC/panel,
// poros menara inti oktagonal dengan rusuk vertikal & cincin pengaku, papan VTS,
// serta 8 konsol penyangga balkon miring 45°.
import * as THREE from 'three';
import {
  rbox, cyl, extrude, pipeBetween, at, nm, pivot, facets,
  BEVEL_PRESET, canvasTexture, decal, mergeStaticByMaterial, mergeStaticUpright,
} from '../../../core/helpers.js';

const B_CONC = BEVEL_PRESET.concrete;
const B_STEEL = BEVEL_PRESET.steel;
const B_PLATE = BEVEL_PRESET.plate;
const OCT_COS = Math.cos(Math.PI / 8);
const OCT_TAN = Math.tan(Math.PI / 8);

// Helper prisma oktagonal tegak dengan 8 sisi datar sejajar ±Z dan ±X.
function octPrism(rTop, rBot, h, mat) {
  const m = cyl(rTop, rBot, h, mat, facets(8));
  m.geometry.rotateY(Math.PI / 8);
  return m;
}

// Buat tekstur papan identitas VTS kontras tinggi (canvas prosedural).
function makeVtsSignTexture(accentHex) {
  return canvasTexture(512, 192, (ctx, w, h) => {
    ctx.fillStyle = accentHex;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#f2f5f8';
    ctx.lineWidth = 10;
    ctx.strokeRect(12, 12, w - 24, h - 24);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 112px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('VTS', w * 0.5, h * 0.54);
  });
}

// 1. Plinth pondasi beton (duduk tepat di y = 0) + pos bawah + pintu masuk + utilitas.
export function buildPlinthAndPodium(cfg, mats) {
  const { podiumW, podiumD, plinthH, podiumWallH } = cfg;
  const halfW = podiumW / 2;
  const halfD = podiumD / 2;
  const podiumY = plinthH;

  // --- Plinth pondasi beton (y = 0 .. plinthH) ---
  const plinthGrp = new THREE.Group();
  plinthGrp.name = 'plinthBase';
  const padW = podiumW + 0.50; // 📐 melebar +0,25 m tiap sisi
  const padD = podiumD + 0.50;
  plinthGrp.add(nm('plinthSlab', at(rbox(padW, plinthH, padD, mats.concrete, B_CONC), 0, plinthH / 2, 0)));

  // 2 anak tangga masuk di sisi -Z (duduk tepat di y = 0)
  const stepW = 2.00;
  plinthGrp.add(nm('entryStepLow', at(rbox(stepW, plinthH * 0.5, 0.36, mats.concreteDk, B_CONC), 0, plinthH * 0.25, -padD / 2 - 0.52)));
  plinthGrp.add(nm('entryStepHigh', at(rbox(stepW, plinthH, 0.36, mats.concrete, B_CONC), 0, plinthH * 0.5, -padD / 2 - 0.17)));
  mergeStaticByMaterial(plinthGrp, 'plinthBase', { recursive: true });

  // --- Pos bawah / podium dasar (y = plinthH .. podiumY + podiumWallH) ---
  const podiumGrp = new THREE.Group();
  podiumGrp.name = 'basePodium';

  const wallT = 0.28;
  const slabH = 0.24;
  const wallH = podiumWallH - slabH;
  const doorW = 1.06;
  const doorH = 2.18;

  // Lantai interior podium
  podiumGrp.add(nm('podiumFloor', at(rbox(podiumW - 0.1, 0.08, podiumD - 0.1, mats.interiorFloor, B_PLATE), 0, podiumY + 0.04, 0)));

  // Dinding +Z (penuh menghadap alur laut), +X, dan -X (utilitas) berhenti di bawah pelat atap podium
  podiumGrp.add(nm('podiumWallNorth', at(rbox(podiumW, wallH, wallT, mats.wall, B_CONC), 0, podiumY + wallH / 2, halfD - wallT / 2)));
  podiumGrp.add(nm('podiumWallEast', at(rbox(wallT, wallH, podiumD - wallT * 2, mats.wall, B_CONC), halfW - wallT / 2, podiumY + wallH / 2, 0)));
  podiumGrp.add(nm('podiumWallWest', at(rbox(wallT, wallH, podiumD - wallT * 2, mats.wall, B_CONC), -halfW + wallT / 2, podiumY + wallH / 2, 0)));

  // Dinding -Z berlubang bukaan pintu masuk lobi (R-MESH-01)
  const sideW = (podiumW - doorW) / 2;
  podiumGrp.add(nm('podiumWallSouthL', at(rbox(sideW, wallH, wallT, mats.wall, B_CONC), -(doorW / 2 + sideW / 2), podiumY + wallH / 2, -halfD + wallT / 2)));
  podiumGrp.add(nm('podiumWallSouthR', at(rbox(sideW, wallH, wallT, mats.wall, B_CONC), doorW / 2 + sideW / 2, podiumY + wallH / 2, -halfD + wallT / 2)));
  const lintelH = wallH - doorH;
  podiumGrp.add(nm('podiumDoorLintel', at(rbox(doorW, lintelH, wallT, mats.wall, B_CONC), 0, podiumY + doorH + lintelH / 2, -halfD + wallT / 2)));

  // Ruang lobi gelap di belakang pintu (agar saat pintu dibuka terlihat kedalaman ruang)
  podiumGrp.add(nm('lobbyBackWall', at(rbox(doorW + 1.4, wallH - 0.2, 0.16, mats.interiorWall, B_PLATE), 0, podiumY + (wallH - 0.2) / 2, -halfD + 2.0)));

  // Pelat atap podium + lis fascia korporat keliling (turun 3 cm di bawah muka atas pelat agar bebas z-fighting)
  const topSlabY = podiumY + podiumWallH;
  podiumGrp.add(nm('podiumRoofSlab', at(rbox(podiumW + 0.24, slabH, podiumD + 0.24, mats.concreteDk, B_CONC), 0, topSlabY - slabH / 2, 0)));
  podiumGrp.add(nm('podiumAccentBand', at(rbox(podiumW + 0.30, 0.24, podiumD + 0.30, mats.accent, B_STEEL), 0, topSlabY - 0.15, 0)));

  // 4 pilaster sudut & kisi ventilasi ruang genset (sisi +X & +Z)
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      podiumGrp.add(nm(`podiumCorner_${sx}_${sz}`, at(
        rbox(0.38, wallH, 0.38, mats.wallTrim, B_CONC),
        sx * (halfW - 0.14),
        podiumY + wallH / 2,
        sz * (halfD - 0.14),
      )));
    }
  }
  // Kisi ventilasi genset pada dinding +X dan +Z (menonjol 2 cm di depan bingkai agar tidak koplanar)
  for (let i = 0; i < 5; i++) {
    const ly = podiumY + 2.15 + i * 0.14;
    podiumGrp.add(nm(`louverEast_${i}`, at(rbox(0.08, 0.05, 1.50, mats.darkSteel, B_PLATE), halfW + 0.04, ly, 0)));
    podiumGrp.add(nm(`louverNorth_${i}`, at(rbox(1.60, 0.05, 0.08, mats.darkSteel, B_PLATE), 0, ly, halfD + 0.04)));
  }
  podiumGrp.add(nm('louverFrameEast', at(rbox(0.10, 0.82, 1.62, mats.darkSteel, B_PLATE), halfW + 0.01, podiumY + 2.43, 0)));
  podiumGrp.add(nm('louverFrameNorth', at(rbox(1.72, 0.82, 0.10, mats.darkSteel, B_PLATE), 0, podiumY + 2.43, halfD + 0.01)));

  // Kusen pintu masuk lobi (-Z) & kanopi berpenyangga batang tarik
  const frameZ = -halfD + 0.04;
  podiumGrp.add(nm('lobbyJambL', at(rbox(0.08, doorH, 0.30, mats.darkSteel, B_PLATE), -doorW / 2 + 0.04, podiumY + doorH / 2, frameZ + 0.08)));
  podiumGrp.add(nm('lobbyJambR', at(rbox(0.08, doorH, 0.30, mats.darkSteel, B_PLATE), doorW / 2 - 0.04, podiumY + doorH / 2, frameZ + 0.08)));
  podiumGrp.add(nm('lobbyHeader', at(rbox(doorW + 0.14, 0.09, 0.32, mats.darkSteel, B_PLATE), 0, podiumY + doorH + 0.04, frameZ + 0.08)));

  const canopyY = podiumY + doorH + 0.32;
  const canopyD = 1.25;
  podiumGrp.add(nm('entryCanopy', at(rbox(2.35, 0.12, canopyD, mats.accent, B_STEEL), 0, canopyY, -halfD - canopyD / 2 + 0.04)));
  for (const sx of [-1, 1]) {
    podiumGrp.add(pipeBetween(
      new THREE.Vector3(sx * 0.96, canopyY + 0.72, -halfD),
      new THREE.Vector3(sx * 0.96, canopyY + 0.04, -halfD - canopyD + 0.16),
      0.022, mats.steel, `canopyRod_${sx > 0 ? 'R' : 'L'}`,
    ));
  }
  mergeStaticByMaterial(podiumGrp, 'basePodium', { recursive: true });

  // --- Pintu masuk pos bawah (joint lobbyDoor 0..95°, engsel kiri tampak dari -Z) ---
  // Tampak dari sisi luar -Z, tepi kiri kusen berada di +doorW/2; membuka keluar ke -Z saat rot.y negatif/positif.
  // Kita tempatkan engsel di x = -doorW/2 + 0.08 agar rotasi Y positif (+0..+95°) membuka daun pintu ke arah luar (-Z).
  const leafW = doorW - 0.16;
  const leafH = doorH - 0.06;
  const lobbyDoorPivot = pivot('lobbyDoor', -doorW / 2 + 0.08, podiumY + 0.03, -halfD + 0.04);
  const doorBody = new THREE.Group();
  doorBody.name = 'lobbyDoorLeaf';
  doorBody.add(nm('lobbyDoorStileL', at(rbox(0.11, leafH, 0.055, mats.darkSteel, B_PLATE), 0.055, leafH / 2, 0)));
  doorBody.add(nm('lobbyDoorStileR', at(rbox(0.11, leafH, 0.055, mats.darkSteel, B_PLATE), leafW - 0.055, leafH / 2, 0)));
  doorBody.add(nm('lobbyDoorBotPanel', at(rbox(leafW - 0.20, 0.96, 0.050, mats.darkSteel, B_PLATE), leafW / 2, 0.48, 0)));
  doorBody.add(nm('lobbyDoorTopRail', at(rbox(leafW - 0.20, 0.16, 0.055, mats.darkSteel, B_PLATE), leafW / 2, leafH - 0.08, 0)));
  doorBody.add(nm('lobbyDoorHandleOut', at(rbox(0.03, 0.26, 0.06, mats.steel, B_PLATE), leafW - 0.08, 1.02, -0.05)));
  doorBody.add(nm('lobbyDoorHandleIn', at(rbox(0.03, 0.26, 0.06, mats.steel, B_PLATE), leafW - 0.08, 1.02, 0.05)));
  mergeStaticByMaterial(doorBody, 'lobbyDoorLeaf', { recursive: true });
  lobbyDoorPivot.add(doorBody);
  const doorGlass = new THREE.Mesh(new THREE.BoxGeometry(leafW - 0.22, leafH - 1.12, 0.018), mats.glass);
  doorGlass.castShadow = false;
  lobbyDoorPivot.add(nm('lobbyDoorGlass', at(doorGlass, leafW / 2, 0.96 + (leafH - 1.12) / 2, 0)));

  // --- Zona utilitas sisi -X: kabinet panel daya + rak 2 unit AC outdoor + tray kabel ---
  const utilGrp = new THREE.Group();
  utilGrp.name = 'utilityPack';
  const ux = -halfW;

  // Kabinet panel listrik MCC di -X (z = -1.2)
  utilGrp.add(nm('powerCabinetBody', at(rbox(0.46, 1.65, 1.10, mats.steel, B_PLATE), ux - 0.23, podiumY + 0.90, -1.25)));
  utilGrp.add(nm('powerCabinetHood', at(rbox(0.54, 0.06, 1.16, mats.darkSteel, B_PLATE), ux - 0.25, podiumY + 1.74, -1.25)));
  utilGrp.add(nm('powerConduitPipe', at(cyl(0.045, 0.045, 0.95, mats.darkSteel), ux - 0.22, plinthH + 0.45, -1.55)));

  // 2 unit AC outdoor di rak baja sisi -X (z = +0.55 & +1.65)
  utilGrp.add(nm('acRackBeam', at(rbox(0.58, 0.07, 2.30, mats.darkSteel, B_PLATE), ux - 0.29, podiumY + 0.56, 1.10)));
  for (const az of [0.55, 1.65]) {
    utilGrp.add(nm(`acUnitBody_${az}`, at(rbox(0.42, 0.72, 0.88, mats.acWhite, B_PLATE), ux - 0.24, podiumY + 0.96, az)));
    const grille = cyl(0.24, 0.24, 0.04, mats.darkSteel);
    grille.rotation.z = Math.PI / 2;
    utilGrp.add(nm(`acFanGrille_${az}`, at(grille, ux - 0.46, podiumY + 0.98, az - 0.10)));
    utilGrp.add(nm(`acSupportLeg_${az}`, at(rbox(0.52, 0.06, 0.06, mats.darkSteel, B_PLATE), ux - 0.26, podiumY + 0.52, az)));
  }

  // Tray kabel vertikal menempel di dinding -X
  utilGrp.add(nm('cableTrayVert', at(rbox(0.08, podiumWallH - 0.30, 0.26, mats.steel, B_PLATE), ux - 0.04, podiumY + podiumWallH / 2, -0.35)));
  mergeStaticByMaterial(utilGrp, 'utilityPack', { recursive: true });

  return { plinthGrp, podiumGrp, lobbyDoorPivot, utilGrp };
}

// 2. Poros menara inti oktagonal + jendela pita tangga -Z + sabuk pengaku + papan VTS + 8 konsol 45°.
export function buildTowerShaft(cfg, mats) {
  const { shaftDia, podiumTopY, galleryBotY, galleryApothem, isRedWhite, accentHex } = cfg;
  const shaftApothem = shaftDia / 2;
  const shaftR = shaftApothem / OCT_COS;
  const shaftH = galleryBotY - podiumTopY;
  const shaftMidY = podiumTopY + shaftH / 2;

  const shaftGrp = new THREE.Group();
  shaftGrp.name = 'towerShaft';

  // Badan inti oktagonal beton/panel arsitektural
  shaftGrp.add(nm('shaftCore', at(octPrism(shaftR, shaftR, shaftH + 0.16, mats.wall), 0, shaftMidY, 0)));

  // 8 rusuk pengaku vertikal di sudut-sudut oktagon
  const ribHolder = new THREE.Group();
  for (let i = 0; i < 8; i++) {
    const ang = (i + 0.5) * (Math.PI / 4);
    const rx = Math.sin(ang) * (shaftR + 0.05);
    const rz = Math.cos(ang) * (shaftR + 0.05);
    const rib = rbox(0.20, shaftH, 0.22, mats.wallTrim, B_CONC);
    rib.position.set(rx, shaftMidY, rz);
    rib.rotation.y = ang;
    ribHolder.add(nm(`shaftRib_${i}`, rib));
  }
  mergeStaticUpright(ribHolder, shaftGrp, 'shaftRibs');

  // Cincin pengaku struktural tiap ~5,5 m (pita selang-seling merah-putih jika skema Keselamatan Merah-Putih)
  const ringStep = 5.5;
  const ringCount = Math.max(2, Math.floor(shaftH / ringStep));
  for (let i = 1; i <= ringCount; i++) {
    const ry = podiumTopY + (shaftH * i) / (ringCount + 1);
    const ringH = isRedWhite ? 1.15 : 0.34;
    const ringMat = isRedWhite ? mats.accent : (i === ringCount ? mats.accent : mats.wallTrim);
    shaftGrp.add(nm(`shaftRing_${i}`, at(octPrism(shaftR + 0.14, shaftR + 0.14, ringH, ringMat), 0, ry, 0)));
  }

  // Sabuk kepala poros di bawah konsol balkon
  const topBandY = galleryBotY - 1.35;
  shaftGrp.add(nm('shaftTopBand', at(octPrism(shaftR + 0.16, shaftR + 0.16, 0.42, mats.accent), 0, topBandY, 0)));

  // Jendela pita tangga vertikal di sisi -Z (daratan)
  const stairWinH = shaftH - 1.80;
  const stairWinW = Math.min(1.05, 2 * shaftApothem * OCT_TAN * 0.52);
  const winZ = -shaftApothem - 0.04;
  shaftGrp.add(nm('stairWinFrameL', at(rbox(0.08, stairWinH, 0.14, mats.darkSteel, B_PLATE), -stairWinW / 2, shaftMidY, winZ)));
  shaftGrp.add(nm('stairWinFrameR', at(rbox(0.08, stairWinH, 0.14, mats.darkSteel, B_PLATE), stairWinW / 2, shaftMidY, winZ)));
  shaftGrp.add(nm('stairWinTop', at(rbox(stairWinW + 0.08, 0.10, 0.14, mats.darkSteel, B_PLATE), 0, shaftMidY + stairWinH / 2, winZ)));
  shaftGrp.add(nm('stairWinBot', at(rbox(stairWinW + 0.08, 0.10, 0.14, mats.darkSteel, B_PLATE), 0, shaftMidY - stairWinH / 2, winZ)));

  // Transom lantai tangga tiap 2,8 m
  const floorCount = Math.floor(stairWinH / 2.8);
  for (let i = 1; i < floorCount; i++) {
    const ty = shaftMidY - stairWinH / 2 + (stairWinH * i) / floorCount;
    shaftGrp.add(nm(`stairWinTransom_${i}`, at(rbox(stairWinW, 0.06, 0.12, mats.darkSteel, B_PLATE), 0, ty, winZ - 0.01)));
  }
  mergeStaticByMaterial(shaftGrp, 'towerShaft', { recursive: true });

  // Kaca jendela pita tangga (transparan, tidak di-merge)
  const stairGlass = new THREE.Mesh(new THREE.BoxGeometry(stairWinW - 0.08, stairWinH - 0.10, 0.025), mats.glass);
  stairGlass.castShadow = false;
  shaftGrp.add(nm('stairRibbonGlass', at(stairGlass, 0, shaftMidY, winZ - 0.02)));

  // --- Papan identitas VTS di sabuk atas poros sisi +Z (menghadap laut) ---
  const signGrp = new THREE.Group();
  signGrp.name = 'towerSign';
  const signW = Math.min(2.20, 2 * shaftApothem * OCT_TAN * 0.90);
  const signH = 0.84;
  const signY = galleryBotY - 2.35;
  const signZ = shaftApothem + 0.15;
  signGrp.add(nm('vtsSignBacking', at(rbox(signW + 0.12, signH + 0.12, 0.12, mats.darkSteel, B_PLATE), 0, signY, signZ)));
  const signFace = decal(signW, signH, makeVtsSignTexture(accentHex), { transparent: false });
  signGrp.add(nm('vtsSignFace', at(signFace, 0, signY, signZ + 0.068)));

  // --- 8 konsol penyangga balkon miring 45° melingkari kepala poros ---
  const bracketGrp = new THREE.Group();
  bracketGrp.name = 'galleryBrackets';
  const overhang = galleryApothem - shaftApothem;
  const brH = overhang; // 📐 kemiringan 45° → tinggi = proyeksi horizontal
  const brShape = new THREE.Shape();
  brShape.moveTo(0, 0);
  brShape.lineTo(0.18, 0);
  brShape.lineTo(overhang + 0.06, brH - 0.18);
  brShape.lineTo(overhang + 0.06, brH + 0.02);
  brShape.lineTo(0, brH + 0.02);
  brShape.closePath();

  const brHolder = new THREE.Group();
  for (let i = 0; i < 8; i++) {
    const ang = i * (Math.PI / 4); // sejajar 8 muka datar (+Z, +45°, +X, ...)
    const sub = new THREE.Group();
    sub.rotation.y = ang;
    const fin = extrude(brShape, 0.24, mats.darkSteel, { bevel: 0.012, curveSegments: 2, bevelSegments: 1 });
    // extrude berada di bidang XY (+X = keluar, +Y = ke atas), putar -90° di Y agar +X → +Z
    fin.geometry.translate(0, 0, -0.12);
    fin.geometry.rotateY(-Math.PI / 2);
    sub.add(nm(`galleryBracket_${i}`, at(fin, 0, galleryBotY - brH, shaftApothem - 0.10)));
    brHolder.add(sub);
  }
  mergeStaticUpright(brHolder, bracketGrp, 'galleryBrackets');

  return { shaftGrp, signGrp, bracketGrp };
}
