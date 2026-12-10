// Struktur utama Gedung Kontrol Terminal 2 Lantai:
// plinth pondasi beton (y = 0), dinding & kolom Lt.1, pintu masuk utama,
// pelat lantai 2 + lis korporat, dinding/kolom Lt.2, dan pintu balkon Lt.2.
import * as THREE from 'three';
import {
  rbox, at, nm, pivot, BEVEL, BEVEL_PRESET, mergeStaticByMaterial,
} from '../../../core/helpers.js';

const B_CONC = BEVEL_PRESET.concrete;
const B_STEEL = BEVEL_PRESET.steel;
const B_PLATE = BEVEL_PRESET.plate;

// Bangun dinding berlubang pintu dari 3 balok (kiri, kanan, ambang atas) agar bukaan nyata (R-MESH-01).
function addWallWithOpening(parent, {
  axis = 'z', pos, yBot, height, spanMin, spanMax, thick, openMin, openMax, openH, mat, namePrefix,
}) {
  const mkSeg = (u0, u1, v0, v1, tag) => {
    const len = u1 - u0;
    const h = v1 - v0;
    if (len < 0.02 || h < 0.02) return;
    const uMid = (u0 + u1) * 0.5;
    const vMid = (v0 + v1) * 0.5;
    const m = axis === 'z'
      ? rbox(len, h, thick, mat, B_STEEL)
      : rbox(thick, h, len, mat, B_STEEL);
    at(m, axis === 'z' ? uMid : pos, vMid, axis === 'z' ? pos : uMid);
    parent.add(nm(`${namePrefix}${tag}`, m));
  };
  mkSeg(spanMin, openMin, yBot, yBot + height, 'Left');
  mkSeg(openMax, spanMax, yBot, yBot + height, 'Right');
  mkSeg(openMin, openMax, yBot + openH, yBot + height, 'Header');
}

// Plinth pondasi beton (duduk tepat di y = 0) + dinding/kolom Lt.1 + pintu masuk utama (+Z).
export function buildPlinthAndGroundFloor(cfg, mats) {
  const { width, depth, plinthH, floor1Y, floor1H, slabY, sideSign } = cfg;
  const halfW = width / 2;
  const halfD = depth / 2;
  const wallT = 0.24;

  // --- 1. Plinth pondasi beton (y = 0 .. plinthH) ---
  const plinthGrp = new THREE.Group();
  plinthGrp.name = 'plinthBase';

  const padW = width + 0.30; // 📐 spek §4: melebar +0,15 m sekeliling tapak
  const padD = depth + 0.30;
  const mainPlinth = rbox(padW, plinthH, padD, mats.concrete, B_CONC);
  plinthGrp.add(nm('plinthSlab', at(mainPlinth, 0, plinthH / 2, 0)));

  // 2 anak tangga beton menuju pintu masuk utama di sisi +Z
  const doorW = 1.20;
  const doorH = 2.25;
  const doorX = -sideSign * (width * 0.22); // ❓ menjauhi sisi tangga luar agar alur pejalan kaki rapi
  const stepW = doorW + 0.65;
  const step1 = rbox(stepW, plinthH * 0.5, 0.36, mats.concreteDk, B_CONC);
  plinthGrp.add(nm('entryStepLower', at(step1, doorX, plinthH * 0.25, halfD + 0.15 + 0.54)));
  const step2 = rbox(stepW, plinthH, 0.36, mats.concrete, B_CONC);
  plinthGrp.add(nm('entryStepUpper', at(step2, doorX, plinthH * 0.5, halfD + 0.15 + 0.18)));

  mergeStaticByMaterial(plinthGrp, 'plinthBase', { recursive: true });

  // --- 2. Dinding & kolom struktural Lt.1 ---
  const wallGrp = new THREE.Group();
  wallGrp.name = 'groundFloorWalls';

  // Dinding depan (+Z) berlubang pintu masuk utama
  addWallWithOpening(wallGrp, {
    axis: 'z',
    pos: halfD - wallT / 2,
    yBot: floor1Y,
    height: floor1H,
    spanMin: -halfW,
    spanMax: halfW,
    thick: wallT,
    openMin: doorX - doorW / 2,
    openMax: doorX + doorW / 2,
    openH: doorH,
    mat: mats.wall,
    namePrefix: 'wallFront1',
  });

  // Dinding belakang (-Z) pejal dengan jendela servis kecil & kisi ventilasi ruang panel
  const backWall = rbox(width, floor1H, wallT, mats.wall, B_STEEL);
  wallGrp.add(nm('wallBack1', at(backWall, 0, floor1Y + floor1H / 2, -halfD + wallT / 2)));

  // Dinding samping kanan (+X) dan kiri (-X)
  for (const s of [-1, 1]) {
    const sideWall = rbox(wallT, floor1H, depth - wallT * 2, mats.wall, B_STEEL);
    wallGrp.add(nm(s > 0 ? 'wallRight1' : 'wallLeft1', at(sideWall, s * (halfW - wallT / 2), floor1Y + floor1H / 2, 0)));
  }

  // Pelat dinding interior belakang lubang pintu agar ruang lobi gelap terbaca saat pintu dibuka
  const lobbyFloor = rbox(width - wallT * 2, 0.04, depth - wallT * 2, mats.concreteDk, { bevel: 0 });
  wallGrp.add(nm('lobbyFloor', at(lobbyFloor, 0, floor1Y + 0.02, 0)));
  const lobbyBack = rbox(doorW + 1.2, doorH + 0.3, 0.10, mats.interiorWall, { bevel: 0 });
  wallGrp.add(nm('lobbyBackdrop', at(lobbyBack, doorX, floor1Y + (doorH + 0.3) / 2, halfD - 1.6)));

  // Kolom struktural sudut & kolom tengah menonjol (pilaster)
  const colCount = width >= 15 ? 4 : width >= 11 ? 3 : 2;
  const colPositionsX = [];
  for (let i = 0; i <= colCount; i++) {
    colPositionsX.push(-halfW + (width * i) / colCount);
  }
  for (let i = 0; i < colPositionsX.length; i++) {
    const cx = colPositionsX[i];
    const isCorner = i === 0 || i === colPositionsX.length - 1;
    const cw = isCorner ? 0.36 : 0.28;
    for (const sz of [-1, 1]) {
      // Hindari tumpang tindih dengan bukaan pintu depan
      if (sz > 0 && Math.abs(cx - doorX) < doorW * 0.65) continue;
      const col = rbox(cw, floor1H, 0.34, mats.wallTrim, B_STEEL);
      wallGrp.add(nm(`column1_${i}_${sz > 0 ? 'F' : 'B'}`, at(col, cx, floor1Y + floor1H / 2, sz * (halfD - 0.10))));
    }
  }

  // Kisi ventilasi ruang panel MCC pada fasad depan (+Z) & belakang (-Z)
  const louverX = sideSign * (width * 0.24);
  for (const sz of [-1, 1]) {
    const lFrame = rbox(1.50, 0.72, 0.08, mats.darkSteel, B_PLATE);
    wallGrp.add(nm(`mccLouverFrame${sz > 0 ? 'F' : 'B'}`, at(lFrame, louverX, floor1Y + 2.35, sz * (halfD + 0.01))));
    for (let k = 0; k < 5; k++) {
      const slat = rbox(1.38, 0.05, 0.09, mats.steel, { bevel: 0.004, seg: 1 });
      wallGrp.add(nm(`mccLouverSlat${k}`, at(slat, louverX, floor1Y + 2.08 + k * 0.13, sz * (halfD + 0.02))));
    }
  }

  // Kanopi kecil pelindung pintu masuk utama (+Z)
  const canopyY = floor1Y + doorH + 0.22;
  const canopyDeck = rbox(doorW + 0.80, 0.10, 1.05, mats.accent, B_STEEL);
  wallGrp.add(nm('entryCanopyDeck', at(canopyDeck, doorX, canopyY, halfD + 0.50)));
  for (const sx of [-1, 1]) {
    const strut = rbox(0.06, 0.06, 0.92, mats.darkSteel, B_PLATE);
    strut.rotation.x = 0.42;
    wallGrp.add(nm('entryCanopyStrut', at(strut, doorX + sx * (doorW * 0.5 + 0.24), canopyY - 0.22, halfD + 0.42)));
  }

  // Kusen pintu masuk utama (statis di dinding)
  const jambT = 0.08;
  const jambD = wallT + 0.06;
  wallGrp.add(nm('mainDoorJambL', at(rbox(jambT, doorH, jambD, mats.darkSteel, B_PLATE), doorX - doorW / 2 + jambT / 2, floor1Y + doorH / 2, halfD - wallT / 2)));
  wallGrp.add(nm('mainDoorJambR', at(rbox(jambT, doorH, jambD, mats.darkSteel, B_PLATE), doorX + doorW / 2 - jambT / 2, floor1Y + doorH / 2, halfD - wallT / 2)));
  wallGrp.add(nm('mainDoorHeader', at(rbox(doorW, jambT, jambD, mats.darkSteel, B_PLATE), doorX, floor1Y + doorH - jambT / 2, halfD - wallT / 2)));

  mergeStaticByMaterial(wallGrp, 'groundFloorWalls', { recursive: true });

  // --- 3. Daun pintu masuk utama (joint mainDoor, engsel di tepi kiri) ---
  const leafW = doorW - jambT * 2 - 0.02;
  const leafH = doorH - jambT - 0.02;
  const leafT = 0.06;
  const mainDoorPivot = pivot('mainDoor', doorX - leafW / 2, floor1Y + 0.01, halfD - 0.04);

  // Daun pintu berlubang kaca atas
  const botPanelH = leafH * 0.52;
  const topRailH = 0.16;
  const stileW = 0.14;
  const glassH = leafH - botPanelH - topRailH;
  const glassW = leafW - stileW * 2;

  mainDoorPivot.add(nm('mainDoorBottom', at(rbox(leafW, botPanelH, leafT, mats.darkSteel, B_PLATE), leafW / 2, botPanelH / 2, 0)));
  mainDoorPivot.add(nm('mainDoorTop', at(rbox(leafW, topRailH, leafT, mats.darkSteel, B_PLATE), leafW / 2, leafH - topRailH / 2, 0)));
  mainDoorPivot.add(nm('mainDoorStileL', at(rbox(stileW, glassH, leafT, mats.darkSteel, B_PLATE), stileW / 2, botPanelH + glassH / 2, 0)));
  mainDoorPivot.add(nm('mainDoorStileR', at(rbox(stileW, glassH, leafT, mats.darkSteel, B_PLATE), leafW - stileW / 2, botPanelH + glassH / 2, 0)));
  const doorGlass = new THREE.Mesh(new THREE.BoxGeometry(glassW, glassH, 0.016), mats.glass);
  mainDoorPivot.add(nm('mainDoorGlass', at(doorGlass, leafW / 2, botPanelH + glassH / 2, 0)));

  // Gagang pintu stainless di dua sisi
  for (const sz of [-1, 1]) {
    const handle = rbox(0.03, 0.24, 0.05, mats.steel, { bevel: 0.005, seg: 1 });
    mainDoorPivot.add(nm('mainDoorHandle', at(handle, leafW - 0.11, 1.02, sz * (leafT / 2 + 0.035))));
  }

  return { plinthGrp, wallGrp, mainDoorPivot, doorX, slabY };
}

// Pelat lantai 2 + sabuk lis korporat + dinding samping Lt.2 berlubang pintu balkon + pintu balkon.
export function buildFloorSlabAndUpperCore(cfg, mats) {
  const { width, depth, slabY, slabH, floor2Y, floor2H, sideSign, balconyDoorZ } = cfg;
  const halfW = width / 2;
  const halfD = depth / 2;
  const wallT = 0.22;

  // --- 1. Pelat lantai 2 & sabuk lis fasad korporat ---
  const slabGrp = new THREE.Group();
  slabGrp.name = 'floorSlab';

  const coreSlab = rbox(width + 0.16, slabH, depth + 0.16, mats.accent, B_STEEL);
  slabGrp.add(nm('floor2Slab', at(coreSlab, 0, slabY + slabH / 2, 0)));

  // Garis aksen baja tipis di tepi atas & bawah sabuk fasad
  const trimTop = rbox(width + 0.22, 0.04, depth + 0.22, mats.darkSteel, B_PLATE);
  slabGrp.add(nm('floorSlabTrimTop', at(trimTop, 0, slabY + slabH - 0.02, 0)));
  const trimBot = rbox(width + 0.22, 0.04, depth + 0.22, mats.darkSteel, B_PLATE);
  slabGrp.add(nm('floorSlabTrimBot', at(trimBot, 0, slabY + 0.02, 0)));

  mergeStaticByMaterial(slabGrp, 'floorSlab', { recursive: true });

  // --- 2. Dinding & kolom Lt.2 (ruang kontrol panoramik) ---
  const upperGrp = new THREE.Group();
  upperGrp.name = 'upperFloorCore';

  const sillH = cfg.sillH;
  const headerH = cfg.headerH;
  const winW = cfg.winW;
  const pierW = (width - winW) / 2;

  // Dinding bawah kaca (parapet) depan (+Z) & belakang (-Z)
  for (const sz of [-1, 1]) {
    const tag = sz > 0 ? 'Front' : 'Back';
    const sillWall = rbox(width, sillH, wallT, mats.wall, B_STEEL);
    upperGrp.add(nm(`sillWall${tag}`, at(sillWall, 0, floor2Y + sillH / 2, sz * (halfD - wallT / 2))));

    // Ambang atas di bawah atap
    const hdrWall = rbox(width, headerH, wallT, mats.wall, B_STEEL);
    upperGrp.add(nm(`headerWall${tag}`, at(hdrWall, 0, floor2Y + floor2H - headerH / 2, sz * (halfD - wallT / 2))));

    // Pier sudut kiri & kanan yang mengapit kaca panoramik
    for (const sx of [-1, 1]) {
      const pier = rbox(pierW, floor2H - sillH - headerH, wallT, mats.wall, B_STEEL);
      upperGrp.add(nm(`cornerPier${tag}${sx > 0 ? 'R' : 'L'}`, at(
        pier,
        sx * (halfW - pierW / 2),
        floor2Y + sillH + (floor2H - sillH - headerH) / 2,
        sz * (halfD - wallT / 2),
      )));
    }
  }

  // Dinding samping sisi tangga (sideSign * halfW) dengan bukaan nyata untuk pintu balkon
  const bDoorW = 0.96;
  const bDoorH = 2.15;
  addWallWithOpening(upperGrp, {
    axis: 'x',
    pos: sideSign * (halfW - wallT / 2),
    yBot: floor2Y,
    height: floor2H,
    spanMin: -halfD + wallT,
    spanMax: halfD - wallT,
    thick: wallT,
    openMin: balconyDoorZ - bDoorW / 2,
    openMax: balconyDoorZ + bDoorW / 2,
    openH: bDoorH,
    mat: mats.wall,
    namePrefix: 'wallUpperStairSide',
  });

  // Dinding samping sisi utilitas (-sideSign * halfW) dengan jendela pengawas samping
  const utilSideX = -sideSign * (halfW - wallT / 2);
  const sideWinW = depth * 0.48;
  const sideWinH = floor2H - sillH - headerH;
  const sideSill = rbox(wallT, sillH, depth - wallT * 2, mats.wall, B_STEEL);
  upperGrp.add(nm('wallUpperUtilSill', at(sideSill, utilSideX, floor2Y + sillH / 2, 0)));
  const sideHdr = rbox(wallT, headerH, depth - wallT * 2, mats.wall, B_STEEL);
  upperGrp.add(nm('wallUpperUtilHeader', at(sideHdr, utilSideX, floor2Y + floor2H - headerH / 2, 0)));
  for (const sz of [-1, 1]) {
    const pLen = (depth - wallT * 2 - sideWinW) / 2;
    const pWall = rbox(wallT, sideWinH, pLen, mats.wall, B_STEEL);
    upperGrp.add(nm(`wallUpperUtilPier${sz > 0 ? 'F' : 'B'}`, at(
      pWall,
      utilSideX,
      floor2Y + sillH + sideWinH / 2,
      sz * (sideWinW / 2 + pLen / 2),
    )));
  }
  // Bingkai jendela samping
  const sFrameTop = rbox(wallT + 0.04, 0.06, sideWinW, mats.darkSteel, B_PLATE);
  upperGrp.add(nm('sideWinTop', at(sFrameTop, utilSideX, floor2Y + sillH + sideWinH - 0.03, 0)));
  const sFrameBot = rbox(wallT + 0.04, 0.06, sideWinW, mats.darkSteel, B_PLATE);
  upperGrp.add(nm('sideWinBot', at(sFrameBot, utilSideX, floor2Y + sillH + 0.03, 0)));
  for (const sz of [-1, 0, 1]) {
    const mul = rbox(wallT + 0.04, sideWinH, 0.06, mats.darkSteel, B_PLATE);
    upperGrp.add(nm(`sideWinMul${sz + 1}`, at(mul, utilSideX, floor2Y + sillH + sideWinH / 2, sz * (sideWinW / 2 - 0.03))));
  }

  // Kolom baja sudut tipis Lt.2
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const stCol = rbox(0.22, floor2H, 0.22, mats.darkSteel, B_STEEL);
      upperGrp.add(nm(`upperCornerCol_${sx > 0 ? 'R' : 'L'}_${sz > 0 ? 'F' : 'B'}`, at(
        stCol,
        sx * (halfW - 0.06),
        floor2Y + floor2H / 2,
        sz * (halfD - 0.06),
      )));
    }
  }

  // Lantai interior & plafon ruang kontrol Lt.2
  const intFloor = rbox(width - wallT * 2, 0.04, depth - wallT * 2, mats.interiorFloor, { bevel: 0 });
  upperGrp.add(nm('controlFloorFinish', at(intFloor, 0, floor2Y + 0.02, 0)));
  const intCeil = rbox(width - wallT * 2, 0.06, depth - wallT * 2, mats.interiorWall, { bevel: 0 });
  upperGrp.add(nm('controlCeiling', at(intCeil, 0, floor2Y + floor2H - 0.05, 0)));

  // Kusen pintu balkon Lt.2
  const bjT = 0.07;
  const bjX = sideSign * (halfW - wallT / 2);
  upperGrp.add(nm('balconyJamb1', at(rbox(wallT + 0.06, bDoorH, bjT, mats.darkSteel, B_PLATE), bjX, floor2Y + bDoorH / 2, balconyDoorZ - bDoorW / 2 + bjT / 2)));
  upperGrp.add(nm('balconyJamb2', at(rbox(wallT + 0.06, bDoorH, bjT, mats.darkSteel, B_PLATE), bjX, floor2Y + bDoorH / 2, balconyDoorZ + bDoorW / 2 - bjT / 2)));
  upperGrp.add(nm('balconyHeader', at(rbox(wallT + 0.06, bjT, bDoorW, mats.darkSteel, B_PLATE), bjX, floor2Y + bDoorH - bjT / 2, balconyDoorZ)));

  mergeStaticByMaterial(upperGrp, 'upperFloorCore', { recursive: true });

  // Kaca jendela samping (transparan, tidak di-merge)
  const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(0.02, sideWinH - 0.08, sideWinW - 0.08), mats.glass);
  upperGrp.add(nm('sideWindowGlass', at(sideGlass, utilSideX, floor2Y + sillH + sideWinH / 2, 0)));

  // --- 3. Daun pintu balkon Lt.2 (joint balconyDoor, 0..95° keluar ke bordes tanpa nabrak pagar) ---
  const bLeafW = bDoorW - bjT * 2 - 0.02;
  const bLeafH = bDoorH - bjT - 0.02;
  const bLeafT = 0.055;
  // Jika sideSign = +1 (+X): engsel di tepi -Z agar rotasi +Y membuka KELUAR (+X).
  // Jika sideSign = -1 (-X): engsel di tepi +Z agar rotasi +Y membuka KELUAR (-X).
  const hingeZ = balconyDoorZ - sideSign * (bLeafW / 2);
  const leafDirZ = sideSign; // arah daun pintu dari engsel
  const balconyDoorPivot = pivot('balconyDoor', sideSign * (halfW - 0.04), floor2Y + 0.01, hingeZ);

  const bBotH = bLeafH * 0.45;
  const bTopH = 0.14;
  const bStile = 0.11;
  const bGlassH = bLeafH - bBotH - bTopH;
  const bGlassW = bLeafW - bStile * 2;
  const zMid = leafDirZ * (bLeafW / 2);

  balconyDoorPivot.add(nm('balconyDoorBot', at(rbox(bLeafT, bBotH, bLeafW, mats.darkSteel, B_PLATE), 0, bBotH / 2, zMid)));
  balconyDoorPivot.add(nm('balconyDoorTop', at(rbox(bLeafT, bTopH, bLeafW, mats.darkSteel, B_PLATE), 0, bLeafH - bTopH / 2, zMid)));
  balconyDoorPivot.add(nm('balconyDoorStile1', at(rbox(bLeafT, bGlassH, bStile, mats.darkSteel, B_PLATE), 0, bBotH + bGlassH / 2, leafDirZ * (bStile / 2))));
  balconyDoorPivot.add(nm('balconyDoorStile2', at(rbox(bLeafT, bGlassH, bStile, mats.darkSteel, B_PLATE), 0, bBotH + bGlassH / 2, leafDirZ * (bLeafW - bStile / 2))));
  const bGlass = new THREE.Mesh(new THREE.BoxGeometry(0.016, bGlassH, bGlassW), mats.glass);
  balconyDoorPivot.add(nm('balconyDoorGlass', at(bGlass, 0, bBotH + bGlassH / 2, zMid)));
  for (const sx of [-1, 1]) {
    const hnd = rbox(0.04, 0.22, 0.03, mats.steel, { bevel: 0.004, seg: 1 });
    balconyDoorPivot.add(nm('balconyDoorHandle', at(hnd, sx * (bLeafT / 2 + 0.03), 1.00, leafDirZ * (bLeafW - 0.10))));
  }

  return { slabGrp, upperGrp, balconyDoorPivot };
}
