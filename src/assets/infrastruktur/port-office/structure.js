// Struktur utama Gedung Kantor Staf Pelabuhan (OB):
// plinth pondasi beton (y = 0), dinding berlubang pintu nyata (R-MESH-01),
// pelat antar-lantai, kolom struktural/H-beam per tipe, selasar/lobi masuk,
// dan interior ruang kerja sederhana agar terlihat berongga di balik kaca (R-DETAIL-01).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  rbox, ibeam, gussetPlate, pipeBetween, at, nm,
  BEVEL_PRESET, mergeStaticByMaterial,
} from '../../../core/helpers.js';

function mergeSingleMatMeshes(meshes, mat, name) {
  if (!meshes.length) return null;
  const geos = [];
  for (const m of meshes) {
    m.updateMatrix();
    let g = m.geometry.clone();
    if (g.index) g = g.toNonIndexed();
    g.applyMatrix4(m.matrix);
    for (const k of Object.keys(g.attributes)) {
      if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    }
    geos.push(g);
    m.geometry.dispose();
  }
  const merged = mergeGeometries(geos, false);
  for (const g of geos) g.dispose();
  return nm(name, new THREE.Mesh(merged, mat));
}

const B_CONC = BEVEL_PRESET.concrete;
const B_STEEL = BEVEL_PRESET.steel;
const B_PLATE = BEVEL_PRESET.plate;

// Dinding dengan lubang pintu fisik nyata (3 segmen: kiri, kanan, ambang atas — R-MESH-01).
function addWallWithDoor(parent, {
  zPos, yBot, height, spanMin, spanMax, thick, openMin, openMax, openH, mat, prefix,
}) {
  const mk = (x0, x1, y0, y1, tag) => {
    const w = x1 - x0;
    const h = y1 - y0;
    if (w < 0.02 || h < 0.02) return;
    const m = rbox(w, h, thick, mat, B_STEEL);
    parent.add(nm(`${prefix}${tag}`, at(m, (x0 + x1) * 0.5, (y0 + y1) * 0.5, zPos)));
  };
  mk(spanMin, openMin, yBot, yBot + height, 'Left');
  mk(openMax, spanMax, yBot, yBot + height, 'Right');
  mk(openMin, openMax, yBot + openH, yBot + height, 'Header');
}

export function buildStructureAndInterior(cfg, mats) {
  const {
    type, floors, width, depth, plinthH, plinthPad, slabH,
    floorHeights, floorYs, roofBaseY, verandaD, doorW, doorH, baysX, baysZ,
  } = cfg;
  const halfW = width / 2;
  const halfD = depth / 2;
  const wallT = 0.24;

  // --- 1. Plinth Pondasi Beton (duduk tepat di y = 0, R-SCALE-01) ---
  const plinthGrp = new THREE.Group();
  plinthGrp.name = 'plinthBase';

  const padW = width + plinthPad * 2;
  const zBackPad = -(halfD + plinthPad);
  const zFrontPad = halfD + verandaD + plinthPad;
  const padD = zFrontPad - zBackPad;
  const padZMid = (zFrontPad + zBackPad) * 0.5;

  plinthGrp.add(nm(
    'plinthSlab',
    at(rbox(padW, plinthH, padD, mats.concrete, B_CONC), 0, plinthH / 2, padZMid),
  ));

  // Anak tangga masuk beton tepat di depan pintu utama (+Z)
  const stepW = doorW + 1.10;
  const stepUpper = rbox(stepW, plinthH, 0.42, mats.concrete, B_CONC);
  plinthGrp.add(nm('entryStepUpper', at(stepUpper, 0, plinthH / 2, zFrontPad + 0.19)));
  const stepLower = rbox(stepW + 0.30, plinthH * 0.5, 0.42, mats.concreteDk, B_CONC);
  plinthGrp.add(nm('entryStepLower', at(stepLower, 0, plinthH * 0.25, zFrontPad + 0.59)));

  // Jika tipe crewFacility, beri ubin/alas teras berwarna lebih terang di atas plinth selasar
  if (type === 'crewFacility' && verandaD > 0) {
    const verandaTile = rbox(width - 0.16, 0.03, verandaD - 0.08, mats.verandaFloor, { bevel: 0.005, seg: 1 });
    plinthGrp.add(nm('verandaDeckTile', at(verandaTile, 0, plinthH + 0.015, halfD + verandaD * 0.5)));
  }

  mergeStaticByMaterial(plinthGrp, 'plinthBase', { recursive: true });

  // --- 2. Struktur Utama: Dinding, Pelat Lantai, Kolom & Selasar ---
  const structGrp = new THREE.Group();
  structGrp.name = 'mainStructure';

  const wallMat = type === 'modularOffice' ? mats.modularWall : mats.wall;
  const bayW = width / baysX;
  const bayD = depth / baysZ;

  const isPanoFloor = (f) => type === 'controlCenter' && floors >= 2 && f === floors - 1;
  const hasFrontParking = cfg.parkingMode === 'Depan (+Z)' || cfg.parkingMode === 'Depan & Samping';
  const panoFrontOut = 1.45; // Dek ruang kontrol lantai atas menjorok ke depan (+Z) mengikuti struktur gedung

  for (let f = 0; f < floors; f++) {
    const y0 = floorYs[f];
    const fh = floorHeights[f];
    const yMid = y0 + fh / 2;

    if (isPanoFloor(f)) {
      // Lantai puncak controlCenter: mengikuti lebar gedung, sisi depan (+Z) menjorok keluar dengan kaca pemantau miring
      const zBack = -halfD;
      const zFrontCab = halfD + panoFrontOut;
      const cabD = zFrontCab - zBack;
      const cabZMid = (zFrontCab + zBack) * 0.5;
      const kneeH = 0.92;
      const frontGlassZ = halfD + 0.35; // kaca samping membungkus dari dekat garis fasad depan sampai ujung menjorok

      // Dinding belakang (-Z) & dinding samping belakang (-X, +X) meneruskan struktur gedung
      structGrp.add(nm(
        `backWallF${f}`,
        at(rbox(width, fh, wallT, wallMat, B_STEEL), 0, yMid, zBack + wallT / 2),
      ));
      const rearSideLen = frontGlassZ - (zBack + wallT);
      const rearSideZ = zBack + wallT + rearSideLen * 0.5;
      for (const sx of [-1, 1]) {
        structGrp.add(nm(
          `sideWall${sx > 0 ? 'R' : 'L'}F${f}`,
          at(rbox(wallT, fh, rearSideLen, wallMat, B_STEEL), sx * (halfW - wallT / 2), yMid, rearSideZ),
        ));
      }

      // Dinding bawah kaca panoramik (knee-wall) di muka depan menjorok (+Z) & pipi samping depan (±X)
      const cheekLen = zFrontCab - frontGlassZ;
      const cheekZ = frontGlassZ + cheekLen * 0.5;
      structGrp.add(nm(
        'panoKneeWallF',
        at(rbox(width, kneeH, wallT, mats.wallTrim, B_STEEL), 0, y0 + kneeH / 2, zFrontCab - wallT / 2),
      ));
      structGrp.add(nm(
        'panoSillBandF',
        at(rbox(width + 0.10, 0.08, wallT + 0.08, mats.darkSteel, B_PLATE), 0, y0 + kneeH + 0.04, zFrontCab - wallT / 2),
      ));
      for (const sx of [-1, 1]) {
        structGrp.add(nm(
          `panoKneeWall${sx > 0 ? 'R' : 'L'}`,
          at(rbox(wallT, kneeH, cheekLen, mats.wallTrim, B_STEEL), sx * (halfW - wallT / 2), y0 + kneeH / 2, cheekZ),
        ));
        structGrp.add(nm(
          `panoSillBand${sx > 0 ? 'R' : 'L'}`,
          at(rbox(wallT + 0.08, 0.08, cheekLen + 0.08, mats.darkSteel, B_PLATE), sx * (halfW - wallT / 2), y0 + kneeH + 0.04, cheekZ),
        ));
      }

      // Konsol penyangga diagonal di bawah bagian depan yang menjorok (+Z)
      const braceTopY = y0 - slabH + 0.02;
      const braceBotY = y0 - slabH - 1.35;
      for (let i = 0; i <= baysX; i++) {
        const bx = -halfW + i * bayW;
        structGrp.add(pipeBetween(
          new THREE.Vector3(bx, braceBotY, halfD - 0.06),
          new THREE.Vector3(bx, braceTopY, zFrontCab - 0.16),
          0.065, mats.darkSteel, `panoBraceF_${i}`,
        ));
      }

      // Pelat atap lantai kontrol (melebar ke depan +Z sebagai tudung anti-silau di atas kaca miring)
      const tiltOut = 0.52;
      const topFrontZ = zFrontCab + tiltOut + 0.65;
      const topBackZ = zBack - 0.14;
      const topSlabD = topFrontZ - topBackZ;
      const topSlabZ = (topFrontZ + topBackZ) * 0.5;
      const slabY = y0 + fh + slabH / 2;
      structGrp.add(nm(
        `floorSlabF${f + 1}`,
        at(rbox(width + 0.28, slabH, topSlabD, mats.accent, B_STEEL), 0, slabY, topSlabZ),
      ));
      // Catwalk/lis bawah kaca depan
      structGrp.add(nm(
        'panoUnderBeam',
        at(rbox(width + 0.24, 0.16, 0.18, mats.darkSteel, B_PLATE), 0, y0 - slabH - 0.08, zFrontCab - 0.12),
      ));
      void cabD; void cabZMid;
      continue;
    }

    // Dinding depan (+Z): Lt.1 berlubang pintu masuk ganda; lantai atas utuh dengan ceruk jendela
    if (f === 0) {
      addWallWithDoor(structGrp, {
        zPos: halfD - wallT / 2,
        yBot: y0,
        height: fh,
        spanMin: -halfW,
        spanMax: halfW,
        thick: wallT,
        openMin: -doorW / 2,
        openMax: doorW / 2,
        openH: doorH,
        mat: wallMat,
        prefix: 'frontWallF0',
      });
    } else {
      structGrp.add(nm(
        `frontWallF${f}`,
        at(rbox(width, fh, wallT, wallMat, B_STEEL), 0, yMid, halfD - wallT / 2),
      ));
    }

    // Dinding belakang (-Z) & dinding samping (-X, +X)
    structGrp.add(nm(
      `backWallF${f}`,
      at(rbox(width, fh, wallT, wallMat, B_STEEL), 0, yMid, -halfD + wallT / 2),
    ));
    for (const sx of [-1, 1]) {
      structGrp.add(nm(
        `sideWall${sx > 0 ? 'R' : 'L'}F${f}`,
        at(rbox(wallT, fh, depth - wallT * 2, wallMat, B_STEEL), sx * (halfW - wallT / 2), yMid, 0),
      ));
    }

    // Pelat pemisah lantai & lis sabuk korporat keliling (offset +0.06 m agar bebas z-fighting R-SURF-02)
    const slabY = y0 + fh + slabH / 2;
    const isUnderPano = type === 'controlCenter' && floors >= 2 && f === floors - 2;
    const bandOver = (type === 'adminModern' || type === 'controlCenter') ? 0.14 : (type === 'modularOffice' ? 0.08 : 0.10);
    const slabMat = type === 'modularOffice' ? mats.accent : (f === floors - 1 ? mats.wallTrim : mats.accent);
    if (isUnderPano) {
      const zFrontDeck = halfD + panoFrontOut + 0.14;
      const zBackDeck = -(halfD + bandOver);
      structGrp.add(nm(
        `floorSlabF${f + 1}`,
        at(rbox(width + bandOver * 2, slabH, zFrontDeck - zBackDeck, slabMat, B_STEEL), 0, slabY, (zFrontDeck + zBackDeck) * 0.5),
      ));
    } else {
      structGrp.add(nm(
        `floorSlabF${f + 1}`,
        at(rbox(width + bandOver * 2, slabH, depth + bandOver * 2, slabMat, B_STEEL), 0, slabY, 0),
      ));
    }

    // Pada modularOffice: tambahkan balok rangka bawah kontainer di atas plinth (Lt.1)
    if (type === 'modularOffice' && f === 0) {
      structGrp.add(nm(
        'modularBaseBeam',
        at(rbox(width + 0.12, 0.16, depth + 0.12, mats.accent, B_STEEL), 0, y0 + 0.08, 0),
      ));
    }
  }

  // Kolom struktural keliling (berbeda gaya per tipe!; pada controlCenter berhenti di bawah lantai panoramik)
  const shaftTopY = (type === 'controlCenter' && floors >= 2) ? (floorYs[floors - 1] - slabH) : roofBaseY;
  const totalWallH = shaftTopY - plinthH;
  const colYMid = plinthH + totalWallH / 2;
  for (let i = 0; i <= baysX; i++) {
    const cx = -halfW + i * bayW;
    for (const sz of [-1, 1]) {
      const cz = sz * (halfD + 0.05);
      if (type === 'opsIndustrial') {
        // 📐 Rangka baja H-beam ekspos + pelat siku di sudut & sambungan lantai (R-FORM-01)
        const col = ibeam(0.24, 0.26, totalWallH, mats.darkSteel, { axis: 'y' });
        structGrp.add(nm(`hbeamCol${sz > 0 ? 'F' : 'B'}_${i}`, at(col, cx, colYMid, sz * (halfD + 0.06))));
        // Pelat kaki kolom duduk di plinth
        structGrp.add(nm(
          `colBasePlate${sz > 0 ? 'F' : 'B'}_${i}`,
          at(rbox(0.36, 0.04, 0.36, mats.darkSteel, B_PLATE), cx, plinthH + 0.02, sz * (halfD + 0.06)),
        ));
      } else if (type === 'modularOffice') {
        // Tiang sudut kontainer portacabin (corner post warna aksen/gelap)
        const postW = (i === 0 || i === baysX) ? 0.22 : 0.18;
        const post = rbox(postW, totalWallH, 0.18, mats.darkSteel, B_STEEL);
        structGrp.add(nm(`modPost${sz > 0 ? 'F' : 'B'}_${i}`, at(post, cx, colYMid, cz)));
      } else {
        // Pilaster beton/komposit modern, pusat kontrol & fasilitas staf
        const pilW = (i === 0 || i === baysX) ? 0.36 : 0.28;
        const pilMat = (type === 'adminModern' || type === 'controlCenter') ? mats.wallTrim : mats.concreteDk;
        structGrp.add(nm(
          `pilaster${sz > 0 ? 'F' : 'B'}_${i}`,
          at(rbox(pilW, totalWallH, 0.14, pilMat, B_STEEL), cx, colYMid, cz),
        ));
      }
    }
  }

  // Kolom samping (-X & +X) sepanjang depth
  for (let j = 1; j < baysZ; j++) {
    const cz = -halfD + j * bayD;
    for (const sx of [-1, 1]) {
      const cx = sx * (halfW + 0.05);
      if (type === 'opsIndustrial') {
        const col = ibeam(0.24, 0.24, totalWallH, mats.darkSteel, { axis: 'y' });
        structGrp.add(nm(`hbeamSide${sx > 0 ? 'R' : 'L'}_${j}`, at(col, sx * (halfW + 0.06), colYMid, cz)));
      } else {
        const pilMat = type === 'modularOffice' ? mats.darkSteel : mats.wallTrim;
        structGrp.add(nm(
          `pilasterSide${sx > 0 ? 'R' : 'L'}_${j}`,
          at(rbox(0.14, totalWallH, 0.24, pilMat, B_STEEL), cx, colYMid, cz),
        ));
      }
    }
  }

  // --- Fitur struktur khusus pintu masuk / selasar per tipe ---
  if (type === 'adminModern' || type === 'controlCenter') {
    // Portal lobi kaca & kanopi kantilever baja + batang tarik diagonal (ditambat di bawah papan nama!)
    const canW = Math.min(width * 0.42, Math.max(5.2, doorW + 3.2));
    const canD = 2.40;
    const canY = floorYs[0] + Math.min(floorHeights[0] - 0.55, 2.95);
    structGrp.add(nm(
      'lobbyCanopyDeck',
      at(rbox(canW, 0.18, canD, mats.accent, B_STEEL), 0, canY, halfD + canD / 2 - 0.05),
    ));
    // 2 pilar baja lobi duduk di atas trotoar parkir depan (jika ada) atau y = 0 + 2 batang tarik ke sabuk Lt.2
    const colBaseY = hasFrontParking ? 0.14 : 0;
    const tieTopY = Math.min(canY + 0.56, floorYs[0] + floorHeights[0] - 0.04);
    for (const sx of [-1, 1]) {
      const px = sx * (canW / 2 - 0.32);
      const pz = halfD + canD - 0.28;
      const colH = canY - 0.09 - colBaseY;
      structGrp.add(nm(
        `lobbyCol${sx > 0 ? 'R' : 'L'}`,
        at(ibeam(0.16, 0.16, colH, mats.darkSteel, { axis: 'y' }), px, colBaseY + colH / 2, pz),
      ));
      structGrp.add(nm(
        `lobbyColBase${sx > 0 ? 'R' : 'L'}`,
        at(rbox(0.28, 0.05, 0.28, mats.darkSteel, B_PLATE), px, colBaseY + 0.025, pz),
      ));
      structGrp.add(pipeBetween(
        new THREE.Vector3(px, canY + 0.06, halfD + canD * 0.72),
        new THREE.Vector3(px, tieTopY, halfD + 0.02),
        0.028,
        mats.steel,
        `lobbyTieRod${sx > 0 ? 'R' : 'L'}`,
      ));
    }
  } else if (type === 'opsIndustrial') {
    // Kanopi pintu masuk baja siku + gusset plate di depan pintu utama (+Z)
    const canW = doorW + 1.80;
    const canD = 1.60;
    const canY = floorYs[0] + doorH + 0.32;
    structGrp.add(nm(
      'entryCanopyPlate',
      at(rbox(canW, 0.12, canD, mats.darkSteel, B_STEEL), 0, canY, halfD + canD / 2 - 0.04),
    ));
    for (const sx of [-1, 1]) {
      const gx = sx * (canW / 2 - 0.22);
      const gus = gussetPlate(1.25, 0.72, 0.04, mats.darkSteel);
      gus.rotation.x = Math.PI;
      gus.rotation.y = Math.PI / 2;
      structGrp.add(nm(`entryCanopyGusset${sx > 0 ? 'R' : 'L'}`, at(gus, gx, canY - 0.06, halfD - 0.02)));
    }
  } else if (type === 'modularOffice' && verandaD > 0) {
    // Dek koridor baja luar depan (+Z) untuk lantai 2..N + tiang kolom I-beam ke plinth
    const corrZ = halfD + verandaD / 2;
    for (let f = 1; f < floors; f++) {
      const deckY = floorYs[f];
      // Balok tepi depan & lantai grating koridor
      structGrp.add(nm(
        `modCorridorBeamF${f}`,
        at(ibeam(0.16, 0.20, width, mats.darkSteel, { axis: 'x' }), 0, deckY - 0.10, halfD + verandaD - 0.08),
      ));
      structGrp.add(nm(
        `modCorridorDeckF${f}`,
        at(rbox(width, 0.08, verandaD, mats.grating, B_PLATE), 0, deckY - 0.04, corrZ),
      ));
      // Pagar koridor depan & kanan (+X); sisi kiri (-X) terbuka untuk sambungan tangga luar
      const railTopY = deckY + 1.08;
      const railMidY = deckY + 0.56;
      const zRail = halfD + verandaD - 0.06;
      structGrp.add(pipeBetween(
        new THREE.Vector3(-halfW + 0.06, railTopY, zRail),
        new THREE.Vector3(halfW - 0.06, railTopY, zRail),
        0.024, mats.safetyYel, `modRailTopF${f}`,
      ));
      structGrp.add(pipeBetween(
        new THREE.Vector3(-halfW + 0.06, railMidY, zRail),
        new THREE.Vector3(halfW - 0.06, railMidY, zRail),
        0.018, mats.darkSteel, `modRailMidF${f}`,
      ));
      // Ujung kanan (+X) tertutup pagar
      structGrp.add(pipeBetween(
        new THREE.Vector3(halfW - 0.06, railTopY, halfD + 0.04),
        new THREE.Vector3(halfW - 0.06, railTopY, zRail),
        0.024, mats.safetyYel, `modRailEndTopF${f}`,
      ));
      structGrp.add(pipeBetween(
        new THREE.Vector3(halfW - 0.06, railMidY, halfD + 0.04),
        new THREE.Vector3(halfW - 0.06, railMidY, zRail),
        0.018, mats.darkSteel, `modRailEndMidF${f}`,
      ));
      // Tiang pagar setiap ~2 m
      const postN = Math.max(4, Math.round(width / 2.2));
      for (let i = 0; i <= postN; i++) {
        const px = -halfW + 0.06 + ((width - 0.12) * i) / postN;
        structGrp.add(pipeBetween(
          new THREE.Vector3(px, deckY, zRail),
          new THREE.Vector3(px, railTopY, zRail),
          0.022, mats.darkSteel, `modRailPostF${f}_${i}`,
        ));
      }
    }
    // Tiang penyangga koridor depan turun sampai plinthH
    const topDeckY = floorYs[floors - 1];
    const colH = topDeckY - plinthH;
    for (let i = 0; i <= baysX; i++) {
      const cx = -halfW + i * bayW;
      const col = ibeam(0.16, 0.16, colH, mats.darkSteel, { axis: 'y' });
      structGrp.add(nm(`modCorrCol_${i}`, at(col, cx, plinthH + colH / 2, halfD + verandaD - 0.10)));
    }
  } else if (type === 'crewFacility' && verandaD > 0) {
    // Selasar teduh terbuka lebar di lantai 1 depan (+Z) + meja & bangku kantin/istirahat staf
    const verYTop = floorYs[0] + floorHeights[0];
    const zEdge = halfD + verandaD - 0.14;
    // Pelat atap selasar + lis aksen
    structGrp.add(nm(
      'verandaRoofSlab',
      at(rbox(width + 0.24, 0.24, verandaD + 0.14, mats.accent, B_STEEL), 0, verYTop + 0.10, halfD + verandaD / 2),
    ));
    // Kolom selasar duduk di plinth depan (melewati area pintu masuk di x = 0 dengan aman)
    const verColCount = Math.max(4, baysX);
    for (let i = 0; i <= verColCount; i++) {
      const cx = -halfW + 0.25 + ((width - 0.50) * i) / verColCount;
      // Geser sedikit bila tepat di jalur tengah pintu masuk
      const finalX = Math.abs(cx) < 1.35 ? (cx >= 0 ? 1.65 : -1.65) : cx;
      const colH = verYTop - plinthH;
      structGrp.add(nm(
        `verandaCol_${i}`,
        at(rbox(0.24, colH, 0.24, mats.concreteDk, B_CONC), finalX, plinthH + colH / 2, zEdge),
      ));
    }
    // Meja & bangku istirahat staf di sisi kiri & kanan selasar (jauh dari jalur pintu x = 0)
    const tableSpots = width >= 20 ? [-width * 0.34, -width * 0.18, width * 0.18, width * 0.34] : [-width * 0.28, width * 0.28];
    const deckY = plinthH + 0.03;
    tableSpots.forEach((tx, idx) => {
      if (Math.abs(tx) < doorW * 0.5 + 1.4) return;
      const tz = halfD + verandaD * 0.54;
      // Daun meja + 2 kaki duduk di lantai selasar
      structGrp.add(nm(`crewTableTop_${idx}`, at(rbox(1.50, 0.06, 0.72, mats.wood, B_PLATE), tx, deckY + 0.74, tz)));
      for (const lx of [-0.58, 0.58]) {
        structGrp.add(nm(`crewTableLeg_${idx}_${lx > 0 ? 'R' : 'L'}`, at(rbox(0.06, 0.72, 0.58, mats.darkSteel, B_PLATE), tx + lx, deckY + 0.36, tz)));
      }
      // 2 bangku panjang di kiri-kanan Z meja
      for (const bz of [-0.54, 0.54]) {
        structGrp.add(nm(`crewBenchSeat_${idx}_${bz > 0 ? 'F' : 'B'}`, at(rbox(1.42, 0.05, 0.28, mats.wood, B_PLATE), tx, deckY + 0.44, tz + bz)));
        for (const lx of [-0.52, 0.52]) {
          structGrp.add(nm(`crewBenchLeg_${idx}_${bz > 0 ? 'F' : 'B'}_${lx > 0 ? 'R' : 'L'}`, at(rbox(0.05, 0.42, 0.22, mats.darkSteel, B_PLATE), tx + lx, deckY + 0.21, tz + bz)));
        }
      }
    });
  }

  mergeStaticByMaterial(structGrp, 'mainStructure', { recursive: true });

  // --- 3. Interior Ruang Kerja & Panel Lampu Plafon (R-DETAIL-01) ---
  const interiorGrp = new THREE.Group();
  interiorGrp.name = 'officeInterior';
  const ceilLights = [];

  for (let f = 0; f < floors; f++) {
    const y0 = floorYs[f];
    const fh = floorHeights[f];
    const inW = width - wallT * 2 - 0.12;
    const inD = depth - wallT * 2 - 0.12;

    if (isPanoFloor(f)) {
      // Interior Ruang Kontrol Panoramik depan (+Z menjorok): konsol operator hadap pelabuhan + pulau pengawas
      const zFrontCab = halfD + panoFrontOut;
      const pW = width - wallT * 2 - 0.12;
      const pD = (zFrontCab - (-halfD)) - wallT * 2 - 0.12;
      const pZMid = (zFrontCab - halfD) * 0.5;
      interiorGrp.add(nm(`panoFloorF${f}`, at(rbox(pW, 0.06, pD, mats.interiorFloor, { bevel: 0 }), 0, y0 + 0.03, pZMid)));

      // Meja konsol operator melintang penuh menghadap kaca panoramik depan (+Z)
      const consW = Math.max(4.0, pW - 2.2);
      const czF = zFrontCab - 1.35;
      interiorGrp.add(nm('panoConsole_F', at(rbox(consW, 0.82, 0.88, mats.darkSteel, B_PLATE), 0, y0 + 0.44, czF)));
      interiorGrp.add(nm('panoConsoleTop_F', at(rbox(consW + 0.06, 0.05, 0.94, mats.deskTop, B_PLATE), 0, y0 + 0.86, czF)));
      const monN = Math.max(3, Math.min(8, Math.floor(consW / 1.5)));
      for (let m = 0; m < monN; m++) {
        const mx = -consW * 0.42 + (consW * 0.84 * m) / Math.max(1, monN - 1);
        interiorGrp.add(nm(`panoMonFrame_F_${m}`, at(rbox(0.86, 0.48, 0.06, mats.darkSteel, { bevel: 0 }), mx, y0 + 1.14, czF + 0.24)));
        const scr = rbox(0.78, 0.40, 0.02, mats.interiorLightEmissive, { bevel: 0 });
        at(scr, mx, y0 + 1.14, czF + 0.20);
        nm(`panoMonScreen_F_${m}`, scr);
        ceilLights.push(scr);
      }
      // Pulau pengawas & rak server di bagian tengah-belakang
      interiorGrp.add(nm('panoSupervisorDesk', at(rbox(Math.min(4.6, pW * 0.36), 0.92, 1.30, mats.darkSteel, B_PLATE), 0, y0 + 0.49, pZMid - 0.6)));
      interiorGrp.add(nm('panoSupervisorTop', at(rbox(Math.min(4.7, pW * 0.36 + 0.1), 0.06, 1.38, mats.deskTop, B_PLATE), 0, y0 + 0.96, pZMid - 0.6)));

      // Lampu plafon ruang kontrol
      const lightN = Math.max(2, Math.min(6, Math.floor(pW / 4.2)));
      for (let i = 0; i < lightN; i++) {
        const lx = -pW * 0.38 + (pW * 0.76 * (i + 0.5)) / lightN;
        for (const sz of [-1, 1]) {
          const lens = rbox(1.15, 0.04, 0.30, mats.interiorLightEmissive, { bevel: 0 });
          at(lens, lx, y0 + fh - 0.04, pZMid + sz * (pD * 0.26));
          nm(`panoCeilLight_${sz > 0 ? 'F' : 'B'}_${i}`, lens);
          ceilLights.push(lens);
        }
      }
      continue;
    }

    // Lantai interior tipis duduk tepat di atas pelat lantai
    interiorGrp.add(nm(
      `intFloorF${f}`,
      at(rbox(inW, 0.04, inD, mats.interiorFloor, { bevel: 0 }), 0, y0 + 0.02, 0),
    ));

    // Dinding pembatas koridor tengah agar ada kedalaman visual dari kaca depan & belakang
    interiorGrp.add(nm(
      `intCoreWallF${f}`,
      at(rbox(inW * 0.86, fh - 0.10, 0.12, mats.interiorWall, { bevel: 0 }), 0, y0 + (fh - 0.10) / 2 + 0.04, 0),
    ));

    // Deretan meja kerja staf di dekat kaca depan & belakang (terlihat dari luar!)
    const deskCount = Math.max(2, Math.min(8, Math.floor((width - 3.5) / 3.2)));
    for (let i = 0; i < deskCount; i++) {
      const dx = -inW * 0.40 + (inW * 0.80 * (i + 0.5)) / deskCount;
      // Lewati jalur lobi pintu masuk pada lantai 1 depan
      for (const sz of [-1, 1]) {
        if (f === 0 && sz > 0 && Math.abs(dx) < doorW * 0.5 + 1.0) continue;
        const dz = sz * (halfD - 1.45);
        interiorGrp.add(nm(
          `deskTopF${f}_${sz > 0 ? 'F' : 'B'}_${i}`,
          at(rbox(1.50, 0.05, 0.72, mats.deskTop, B_PLATE), dx, y0 + 0.76, dz),
        ));
        for (const lx of [-0.66, 0.66]) {
          interiorGrp.add(nm(
            `deskLegF${f}_${sz > 0 ? 'F' : 'B'}_${i}_${lx > 0 ? 'R' : 'L'}`,
            at(rbox(0.05, 0.72, 0.64, mats.darkSteel, { bevel: 0 }), dx + lx, y0 + 0.40, dz),
          ));
        }
        // Monitor kerja tipis duduk di atas meja
        interiorGrp.add(nm(
          `deskMonitorF${f}_${sz > 0 ? 'F' : 'B'}_${i}`,
          at(rbox(0.56, 0.34, 0.04, mats.darkSteel, { bevel: 0 }), dx, y0 + 0.96, dz),
        ));
      }
    }

    // Panel lampu plafon LED (tidak di-merge karena emisif diatur joint `lighting`)
    const lightCount = Math.max(2, Math.min(6, Math.floor(width / 5.0)));
    for (let i = 0; i < lightCount; i++) {
      const lx = -inW * 0.38 + (inW * 0.76 * (i + 0.5)) / lightCount;
      for (const sz of [-1, 1]) {
        const lens = rbox(1.20, 0.04, 0.32, mats.interiorLightEmissive, { bevel: 0 });
        at(lens, lx, y0 + fh - 0.03, sz * (halfD - 1.50));
        nm(`ceilingLightF${f}_${sz > 0 ? 'F' : 'B'}_${i}`, lens);
        ceilLights.push(lens);
      }
    }
  }

  mergeStaticByMaterial(interiorGrp, 'officeInterior', { recursive: true });
  const mergedCeil = mergeSingleMatMeshes(ceilLights, mats.interiorLightEmissive, 'ceilingLights');
  if (mergedCeil) interiorGrp.add(mergedCeil);

  return { plinthGrp, structGrp, interiorGrp };
}
