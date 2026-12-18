// Fasad jendela berbingkai, sirip peneduh/rusuk modul, papan nama & papan K3,
// serta 4 jenis atap khas per tipe gedung (parapet datar, pelana rendah, over-roof, pelana overhang lebar).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  rbox, cyl, ibeam, pipeBetween, extrude, at, nm,
  BEVEL_PRESET, canvasTexture, decal, mergeStaticByMaterial, mergeStaticUpright,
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

const B_STEEL = BEVEL_PRESET.steel;
const B_PLATE = BEVEL_PRESET.plate;

const SIGN_INFO = {
  adminModern:   { title: 'PORT ADMINISTRATION OFFICE', sub: 'KANTOR ADMINISTRASI & MANAJEMEN PELABUHAN' },
  opsIndustrial: { title: 'TERMINAL OPERATIONS CENTER', sub: 'KANTOR OPERASIONAL & PENGAWASAN DERMAGA' },
  modularOffice: { title: 'FIELD STAFF MODULAR OFFICE', sub: 'KANTOR STAF LAPANGAN · UNIT MODULAR' },
  crewFacility:  { title: 'PORT STAFF & CREW FACILITY', sub: 'RUANG STAF, LOKER PEKERJA & KANTIN' },
  controlCenter: { title: 'PORT CENTRAL CONTROL TOWER', sub: 'PUSAT KONTROL & PEMANTAUAN PELABUHAN' },
};

// Buat papan nama gedung dengan canvasTexture (tanpa tekstur luar).
function makeSignBoard(title, sub, accentHex, widthM, heightM) {
  const tex = canvasTexture(1024, 256, (ctx, w, h) => {
    ctx.fillStyle = '#1b2430';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = accentHex;
    ctx.fillRect(0, 0, w, 26);
    ctx.fillRect(0, h - 14, w, 14);
    ctx.fillStyle = '#f3f6fa';
    ctx.font = 'bold 58px Inter, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, w / 2, h * 0.46);
    ctx.fillStyle = '#b9c6d4';
    ctx.font = '600 28px Inter, Arial, sans-serif';
    ctx.fillText(sub, w / 2, h * 0.74);
  });
  const grp = new THREE.Group();
  grp.name = 'buildingSignBoard';
  grp.add(nm('signBoardBacking', rbox(widthM, heightM, 0.08, null, B_PLATE)));
  const face = decal(widthM - 0.10, heightM - 0.08, tex, { transparent: false });
  face.position.z = 0.048;
  grp.add(nm('signBoardFace', face));
  return grp;
}

// Buat papan keselamatan K3 untuk tipe crewFacility di selasar depan.
function makeSafetyBoard() {
  const tex = canvasTexture(512, 320, (ctx, w, h) => {
    ctx.fillStyle = '#f2f4f7';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#1f5fa8';
    ctx.fillRect(0, 0, w, 64);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 28px Inter, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAPAN INFO K3 & SHIFT STAF', w / 2, 42);
    // 3 kotak ikon APD sederhana
    const cols = ['#dfa60c', '#26734d', '#c43c2b'];
    const labels = ['HELM APD', 'ROMPI', 'ZERO ACCIDENT'];
    for (let i = 0; i < 3; i++) {
      const bx = 28 + i * 160;
      ctx.fillStyle = cols[i];
      ctx.fillRect(bx, 94, 136, 120);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 17px Inter, Arial, sans-serif';
      ctx.fillText(labels[i], bx + 68, 162);
    }
    ctx.fillStyle = '#2d3239';
    ctx.font = '600 20px Inter, Arial, sans-serif';
    ctx.fillText('UTAMAKAN KESELAMATAN KERJA PELABUHAN', w / 2, 268);
  });
  const grp = new THREE.Group();
  grp.name = 'safetyNoticeBoard';
  const frame = rbox(2.20, 1.38, 0.06, null, B_PLATE);
  grp.add(nm('safetyBoardFrame', frame));
  const face = decal(2.08, 1.26, tex, { transparent: false });
  face.position.z = 0.036;
  grp.add(nm('safetyBoardFace', face));
  return grp;
}

// Tambah unit jendela berbingkai (R-ART-01: kusen 4 sisi + mullion + sill + rongga gelap + kaca).
function addWindowUnit(frameParent, glassParent, {
  axis = 'z', facePos, faceSign, uCenter, yBot, winW, winH,
  mullions = 1, hasVisor = false, hasVentGrille = false, mats, tag,
}) {
  const fT = 0.065;
  const fD = 0.14;
  const out = faceSign;
  const posOn = (u, y, off) => (axis === 'z'
    ? [u, y, facePos + out * off]
    : [facePos + out * off, y, u]);
  const boxDim = (du, dy, dn) => (axis === 'z' ? [du, dy, dn] : [dn, dy, du]);

  // Rongga interior gelap tipis di belakang kaca agar kedalaman & kontras R-LOOK-01 kuat
  const cavity = rbox(...boxDim(winW - fT * 2, winH - fT * 2, 0.03), mats.windowCavity, { bevel: 0 });
  frameParent.add(nm(`${tag}Cavity`, at(cavity, ...posOn(uCenter, yBot + winH / 2, 0.015))));

  // Kusen keliling 4 sisi + ambang bawah (sill) menonjol
  const topBar = rbox(...boxDim(winW, fT, fD), mats.darkSteel, B_PLATE);
  const botSill = rbox(...boxDim(winW + 0.08, fT + 0.02, fD + 0.06), mats.darkSteel, B_PLATE);
  frameParent.add(nm(`${tag}Top`, at(topBar, ...posOn(uCenter, yBot + winH - fT / 2, fD * 0.36))));
  frameParent.add(nm(`${tag}Sill`, at(botSill, ...posOn(uCenter, yBot + fT / 2, fD * 0.44))));
  for (const su of [-1, 1]) {
    const jamb = rbox(...boxDim(fT, winH - fT * 2, fD), mats.darkSteel, B_PLATE);
    frameParent.add(nm(
      `${tag}Jamb${su > 0 ? 'R' : 'L'}`,
      at(jamb, ...posOn(uCenter + su * (winW / 2 - fT / 2), yBot + winH / 2, fD * 0.36)),
    ));
  }
  for (let m = 1; m <= mullions; m++) {
    const mu = uCenter - winW / 2 + (winW * m) / (mullions + 1);
    const mul = rbox(...boxDim(0.045, winH - fT * 2, fD * 0.8), mats.darkSteel, B_PLATE);
    frameParent.add(nm(`${tag}Mul${m}`, at(mul, ...posOn(mu, yBot + winH / 2, fD * 0.32))));
  }

  // Visor peneduh hujan tipis di atas jendela (khas opsIndustrial)
  if (hasVisor) {
    const vis = rbox(...boxDim(winW + 0.16, 0.05, 0.42), mats.accent, B_PLATE);
    frameParent.add(nm(`${tag}Visor`, at(vis, ...posOn(uCenter, yBot + winH + 0.04, 0.21))));
  }

  // Kisi ventilasi di atas jendela (khas crewFacility ruang loker/kantin)
  if (hasVentGrille) {
    const vent = rbox(...boxDim(winW, 0.28, 0.08), mats.steel, B_PLATE);
    frameParent.add(nm(`${tag}Vent`, at(vent, ...posOn(uCenter, yBot + winH + 0.16, 0.04))));
  }

  // Panel kaca reflektif di depan rongga (offset +0.065 m dari muka dinding → 0 z-fighting)
  const pane = rbox(...boxDim(winW - fT * 2, winH - fT * 2, 0.025), mats.glass, { bevel: 0 });
  glassParent.add(nm(`${tag}Glass`, at(pane, ...posOn(uCenter, yBot + winH / 2, 0.065))));
}

export function buildFacadeAndRoof(cfg, mats) {
  const {
    type, floors, width, depth, plinthH, floorHeights, floorYs, roofBaseY,
    verandaD, doorW, baysX, baysZ, scheme, mccBay, stairZRange,
  } = cfg;
  const halfW = width / 2;
  const halfD = depth / 2;
  const bayW = width / baysX;
  const bayD = depth / baysZ;
  const isPanoFloor = (f) => type === 'controlCenter' && floors >= 2 && f === floors - 1;
  const panoFrontOut = 1.45;
  const panoTiltOut = 0.52;

  // --- 1. Fasad Jendela, Louver, Corrugated Rib & Papan Nama ---
  const facadeGrp = new THREE.Group();
  facadeGrp.name = 'facadeGlazing';
  const glassGrp = new THREE.Group();
  glassGrp.name = 'facadeGlassPanes';
  const facadeLights = [];

  for (let f = 0; f < floors; f++) {
    const y0 = floorYs[f];
    const fh = floorHeights[f];
    const sillY = y0 + (type === 'modularOffice' ? 0.92 : 0.95);
    const winH = Math.max(1.05, fh - (type === 'modularOffice' ? 1.32 : (type === 'crewFacility' ? 1.55 : 1.35)));
    const winW = Math.max(1.2, bayW - ((type === 'adminModern' || type === 'controlCenter') ? 0.56 : 0.92));

    if (isPanoFloor(f)) {
      // Kaca pemantau panoramik miring keluar (+Z menjorok) + pipi kaca samping depan (±X)
      const zFrontCab = halfD + panoFrontOut;
      const yBotG = y0 + 0.96;
      const yTopG = y0 + fh;
      const dyG = yTopG - yBotG;
      const slopeLen = Math.hypot(dyG, panoTiltOut);
      const tiltAng = Math.atan2(panoTiltOut, dyG); // positif: tepi atas condong ke +Z
      const yMidG = (yBotG + yTopG) * 0.5;
      const zMidG = zFrontCab - 0.08 + panoTiltOut * 0.5;

      // Rangka mullion & transom kaca miring depan (+Z) — digabung tegak lewat mergeStaticUpright
      const panoFrameHolder = new THREE.Group();
      panoFrameHolder.position.set(0, yMidG, zMidG);
      panoFrameHolder.rotation.x = tiltAng;
      const frameW = width - 0.08;
      panoFrameHolder.add(nm('panoTopBar', at(rbox(frameW, 0.08, 0.12, mats.darkSteel, B_PLATE), 0, slopeLen / 2 - 0.04, 0)));
      panoFrameHolder.add(nm('panoBotBar', at(rbox(frameW, 0.08, 0.12, mats.darkSteel, B_PLATE), 0, -slopeLen / 2 + 0.04, 0)));
      const panoBays = Math.max(4, baysX * 2);
      for (let m = 0; m <= panoBays; m++) {
        const mx = -frameW / 2 + (frameW * m) / panoBays;
        const mW = (m === 0 || m === panoBays) ? 0.11 : 0.055;
        panoFrameHolder.add(nm(`panoMullionF_${m}`, at(rbox(mW, slopeLen, 0.12, mats.darkSteel, B_PLATE), mx, 0, 0)));
      }
      mergeStaticUpright(panoFrameHolder, facadeGrp, 'panoGlazingFrameF');

      // Panel kaca depan miring (diposisikan & dimiringkan, digabung ke glassGrp via mergeSingleMatMeshes)
      const frontGlass = rbox(frameW - 0.12, slopeLen - 0.12, 0.025, mats.glass, { bevel: 0 });
      frontGlass.position.set(0, yMidG, zMidG - 0.01);
      frontGlass.rotation.x = tiltAng;
      glassGrp.add(nm('panoGlassFront', frontGlass));

      // Pipi kaca trapesium di sisi kiri (-X) & kanan (+X) menutup celah samping kaca miring!
      const frontGlassZ = halfD + 0.35;
      const cheekShape = new THREE.Shape();
      cheekShape.moveTo(frontGlassZ, yBotG);
      cheekShape.lineTo(zFrontCab - 0.08, yBotG);
      cheekShape.lineTo(zFrontCab - 0.08 + panoTiltOut, yTopG);
      cheekShape.lineTo(frontGlassZ, yTopG);
      cheekShape.closePath();
      for (const sx of [-1, 1]) {
        const cg = extrude(cheekShape, 0.03, mats.glass, { bevel: 0, curveSegments: 1, bevelSegments: 1 });
        cg.rotation.y = -Math.PI / 2;
        cg.position.set(sx * (halfW - 0.08), 0, 0);
        glassGrp.add(nm(`panoGlassCheek${sx > 0 ? 'R' : 'L'}`, cg));
        // Tiang bingkai belakang pipi kaca & ambang atas pipi
        facadeGrp.add(nm(`panoCheekPost${sx > 0 ? 'R' : 'L'}`, at(rbox(0.10, dyG, 0.10, mats.darkSteel, B_PLATE), sx * (halfW - 0.08), yMidG, frontGlassZ)));
        facadeGrp.add(nm(`panoCheekTop${sx > 0 ? 'R' : 'L'}`, at(rbox(0.10, 0.08, (zFrontCab + panoTiltOut) - frontGlassZ, mats.darkSteel, B_PLATE), sx * (halfW - 0.08), yTopG - 0.04, (frontGlassZ + zFrontCab + panoTiltOut) * 0.5)));
      }

      // Jendela standar di dinding belakang (-Z) lantai kontrol
      for (let i = 0; i < baysX; i++) {
        const bx = -halfW + (i + 0.5) * bayW;
        addWindowUnit(facadeGrp, glassGrp, {
          axis: 'z',
          facePos: -halfD,
          faceSign: -1,
          uCenter: bx,
          yBot: sillY,
          winW,
          winH,
          mullions: winW > 2.4 ? 2 : 1,
          hasVisor: false,
          hasVentGrille: false,
          mats,
          tag: `winF${f}_B_${i}`,
        });
      }
      continue;
    }

    // Jendela muka depan (+Z) & belakang (-Z) per bay
    for (let i = 0; i < baysX; i++) {
      const bx = -halfW + (i + 0.5) * bayW;
      for (const sz of [1, -1]) {
        // Hindari menabrak bukaan pintu utama Lt.1 di +Z
        if (f === 0 && sz > 0 && Math.abs(bx) < doorW * 0.5 + winW * 0.45) continue;
        // Hindari menabrak kabinet panel MCC Lt.1 di -Z
        if (f === 0 && sz < 0 && i === mccBay) continue;
        addWindowUnit(facadeGrp, glassGrp, {
          axis: 'z',
          facePos: sz * halfD,
          faceSign: sz,
          uCenter: bx,
          yBot: sillY,
          winW,
          winH,
          mullions: winW > 2.4 ? 2 : 1,
          hasVisor: type === 'opsIndustrial' && sz > 0,
          hasVentGrille: type === 'crewFacility',
          mats,
          tag: `winF${f}_${sz > 0 ? 'F' : 'B'}_${i}`,
        });
      }

      // Sirip peneduh vertikal (sun-shading louvers) khas adminModern & controlCenter di depan kusen (+Z)
      if ((type === 'adminModern' || type === 'controlCenter') && f >= 1) {
        const louverCount = 3;
        for (let k = 0; k < louverCount; k++) {
          const lx = bx - winW * 0.34 + (winW * 0.68 * k) / (louverCount - 1);
          // Dipasang bersih di depan ambang kusen (halfD + 0,17..0,39) dengan 2 braket pengikat ke fasad
          const fin = rbox(0.055, winH, 0.22, mats.accent, B_PLATE);
          facadeGrp.add(nm(`sunLouverF${f}_${i}_${k}`, at(fin, lx, sillY + winH / 2, halfD + 0.28)));
          for (const sy of [-1, 1]) {
            facadeGrp.add(nm(
              `sunLouverBrkF${f}_${i}_${k}_${sy > 0 ? 'T' : 'B'}`,
              at(rbox(0.04, 0.04, 0.16, mats.darkSteel, { bevel: 0 }), lx, sillY + winH / 2 + sy * (winH * 0.42), halfD + 0.10),
            ));
          }
        }
      }

      // Rusuk bergelombang (corrugated panel ribs) khas modularOffice di bawah & sela jendela
      if (type === 'modularOffice') {
        const ribN = Math.max(3, Math.round(bayW / 0.55));
        for (let r = 0; r < ribN; r++) {
          const rx = -halfW + i * bayW + 0.24 + ((bayW - 0.48) * r) / Math.max(1, ribN - 1);
          if (f === 0 && Math.abs(rx) < doorW * 0.5 + 0.15) continue;
          const ribH = sillY - y0 - 0.18;
          if (ribH > 0.25) {
            facadeGrp.add(nm(
              `modRibF${f}_${i}_${r}`,
              at(rbox(0.05, ribH, 0.04, mats.wallTrim, { bevel: 0 }), rx, y0 + 0.16 + ribH / 2, halfD + 0.02),
            ));
          }
        }
      }
    }

    // Jendela samping (+X dan -X) — lewati seluruh zona tangga luar (-X) agar anak tangga/pintu tidak pernah memotong kaca!
    const sideWinW = Math.max(1.1, bayD - 1.10);
    for (let j = 0; j < baysZ; j++) {
      const bz = -halfD + (j + 0.5) * bayD;
      for (const sx of [-1, 1]) {
        if (sx < 0 && stairZRange && f <= stairZRange.maxFloor) {
          const wMin = bz - sideWinW * 0.5;
          const wMax = bz + sideWinW * 0.5;
          if (wMax > stairZRange.zMin - 0.25 && wMin < stairZRange.zMax + 0.25) continue;
        }
        addWindowUnit(facadeGrp, glassGrp, {
          axis: 'x',
          facePos: sx * halfW,
          faceSign: sx,
          uCenter: bz,
          yBot: sillY,
          winW: sideWinW,
          winH,
          mullions: sideWinW > 2.4 ? 2 : 1,
          hasVisor: false,
          hasVentGrille: type === 'crewFacility',
          mats,
          tag: `winSideF${f}_${sx > 0 ? 'R' : 'L'}_${j}`,
        });
      }
    }
  }

  // Lampu fasad LED sepanjang sisi depan Lt.1 (+Z) — lewati zona kanopi pintu agar bebas benturan
  const canopyHalfW = (type === 'adminModern' || type === 'controlCenter')
    ? Math.min(width * 0.42, Math.max(5.2, doorW + 3.2)) * 0.5 + 0.35
    : (type === 'opsIndustrial' ? (doorW + 1.80) * 0.5 + 0.35 : 0);
  const lampCount = Math.max(2, Math.min(6, Math.round(width / 5.5)));
  const lampY = floorYs[0] + Math.min(floorHeights[0] - 0.35, 2.95);
  for (let i = 0; i < lampCount; i++) {
    const lx = -halfW + 1.6 + ((width - 3.2) * i) / Math.max(1, lampCount - 1);
    if (canopyHalfW > 0 && Math.abs(lx) < canopyHalfW) continue;
    const housing = rbox(0.42, 0.14, 0.16, mats.darkSteel, B_PLATE);
    facadeGrp.add(nm(`facadeLampBody_${i}`, at(housing, lx, lampY, halfD + 0.08)));
    const lens = rbox(0.34, 0.06, 0.10, mats.facadeLightEmissive, { bevel: 0 });
    at(lens, lx, lampY - 0.06, halfD + 0.10);
    nm(`facadeLampLens_${i}`, lens);
    facadeLights.push(lens);
  }

  // Papan nama gedung di fasad depan (+Z) — diposisikan bersih di atas batang tarik kanopi lobi & di bawah kusen Lt.2!
  const signMeta = SIGN_INFO[type];
  const signW = Math.min(width * 0.52, 7.6);
  const signH = 0.98;
  const signBoard = makeSignBoard(signMeta.title, signMeta.sub, scheme.accent, signW, signH);
  signBoard.children[0].material = mats.darkSteel;
  const signY = floors >= 2
    ? floorYs[1] + 0.36
    : roofBaseY - 0.35;
  const signZ = type === 'crewFacility' && floors === 1 ? halfD + verandaD + 0.10 : halfD + 0.15;
  at(signBoard, 0, signY, signZ);

  // Papan info K3 di dinding selasar depan (khusus crewFacility)
  let safetyBoard = null;
  if (type === 'crewFacility') {
    safetyBoard = makeSafetyBoard();
    safetyBoard.children[0].material = mats.darkSteel;
    const sbX = Math.min(halfW - 1.6, doorW * 0.5 + 2.2);
    at(safetyBoard, sbX, floorYs[0] + 1.65, halfD + 0.04);
  }

  mergeStaticByMaterial(facadeGrp, 'facadeGlazing', { recursive: true });
  const mergedGlass = mergeSingleMatMeshes(glassGrp.children, mats.glass, 'facadeGlassPanes');
  if (mergedGlass) facadeGrp.add(mergedGlass);
  facadeGrp.add(signBoard);
  if (safetyBoard) facadeGrp.add(safetyBoard);
  const mergedFacadeLights = mergeSingleMatMeshes(facadeLights, mats.facadeLightEmissive, 'facadeLampLenses');
  if (mergedFacadeLights) facadeGrp.add(mergedFacadeLights);

  // --- 2. Perakitan Atap Khas Per Tipe (R-SCALE-01: mergeStaticUpright untuk bidang miring) ---
  const roofGrp = new THREE.Group();
  roofGrp.name = 'roofAssembly';
  const roofFanPivots = [];

  if (type === 'adminModern' || type === 'controlCenter') {
    // Atap datar beton + dinding parapet + koping logam + penthouse tangga berpintu + 2 chiller AC (+ radar untuk controlCenter)
    const isCtrl = type === 'controlCenter' && floors >= 2;
    const paraH = isCtrl ? 0.72 : 1.05;
    const paraT = 0.26;
    const deckW = width + 0.28;
    const zBackDeck = -(halfD + 0.14);
    const zFrontDeck = isCtrl ? (halfD + panoFrontOut + panoTiltOut + 0.65) : (halfD + 0.14);
    const deckD = zFrontDeck - zBackDeck;
    const deckZMid = (zFrontDeck + zBackDeck) * 0.5;
    // Pelat atap masuk sedikit ke dalam parapet & +0,02 m di atas floorSlab agar 0 z-fighting (R-SURF-02)
    roofGrp.add(nm('flatRoofDeck', at(rbox(deckW - paraT * 2 + 0.04, 0.14, deckD - paraT * 2 + 0.04, mats.concreteDk, B_STEEL), 0, roofBaseY + 0.09, deckZMid)));
    // 4 sisi parapet
    for (const sz of [-1, 1]) {
      const pz = sz > 0 ? (zFrontDeck - paraT / 2) : (zBackDeck + paraT / 2);
      roofGrp.add(nm(`parapet${sz > 0 ? 'F' : 'B'}`, at(rbox(deckW, paraH, paraT, mats.wall, B_STEEL), 0, roofBaseY + paraH / 2, pz)));
      roofGrp.add(nm(`parapetCoping${sz > 0 ? 'F' : 'B'}`, at(rbox(deckW + 0.06, 0.08, paraT + 0.08, mats.darkSteel, B_PLATE), 0, roofBaseY + paraH + 0.04, pz)));
    }
    for (const sx of [-1, 1]) {
      roofGrp.add(nm(`parapet${sx > 0 ? 'R' : 'L'}`, at(rbox(paraT, paraH, deckD - paraT * 2, mats.wall, B_STEEL), sx * (deckW / 2 - paraT / 2), roofBaseY + paraH / 2, deckZMid)));
      roofGrp.add(nm(`parapetCoping${sx > 0 ? 'R' : 'L'}`, at(rbox(paraT + 0.08, 0.08, deckD - paraT * 2 + 0.08, mats.darkSteel, B_PLATE), sx * (deckW / 2 - paraT / 2), roofBaseY + paraH + 0.04, deckZMid)));
    }
    // Penthouse tangga / ruang mekanikal atap + pintu akses, kanopi, kisi ventilasi & flens tiang
    const phW = Math.min(4.6, width * 0.24);
    const phD = Math.min(3.6, depth * 0.34);
    const phH = 2.40;
    const phX = -width * 0.24;
    const phZ = -depth * 0.12;
    const phY0 = roofBaseY + 0.16;
    roofGrp.add(nm('roofPenthouse', at(rbox(phW, phH, phD, mats.wallTrim, B_STEEL), phX, phY0 + phH / 2, phZ)));
    roofGrp.add(nm('roofPenthousePlinth', at(rbox(phW + 0.14, 0.12, phD + 0.14, mats.concreteDk, B_PLATE), phX, phY0 + 0.06, phZ)));
    roofGrp.add(nm('roofPenthouseCap', at(rbox(phW + 0.28, 0.14, phD + 0.28, mats.accent, B_STEEL), phX, phY0 + phH + 0.07, phZ)));
    // Pintu akses rooftop berkusen + gagang + kanopi hujan di sisi +X menghadap dek atap
    const phDoorX = phX + phW / 2;
    roofGrp.add(nm('roofDoorFrame', at(rbox(0.09, 2.08, 1.04, mats.darkSteel, B_PLATE), phDoorX + 0.02, phY0 + 1.10, phZ)));
    roofGrp.add(nm('roofDoorLeaf', at(rbox(0.06, 1.96, 0.90, mats.steel, B_PLATE), phDoorX + 0.05, phY0 + 1.08, phZ)));
    roofGrp.add(nm('roofDoorHandle', at(rbox(0.06, 0.16, 0.04, mats.darkSteel, B_PLATE), phDoorX + 0.09, phY0 + 1.04, phZ + 0.32)));
    roofGrp.add(nm('roofDoorStep', at(rbox(0.42, 0.10, 1.24, mats.concreteDk, B_PLATE), phDoorX + 0.21, phY0 + 0.05, phZ)));
    roofGrp.add(nm('roofDoorCanopy', at(rbox(0.55, 0.06, 1.32, mats.accent, B_PLATE), phDoorX + 0.26, phY0 + 2.22, phZ)));
    // Kisi ventilasi louver di sisi depan penthouse (+Z)
    roofGrp.add(nm('roofPenthouseVentFrame', at(rbox(1.10, 0.52, 0.08, mats.darkSteel, B_PLATE), phX, phY0 + 1.65, phZ + phD / 2 + 0.02)));
    for (let lv = 0; lv < 4; lv++) {
      roofGrp.add(nm(`roofPenthouseVentSlat_${lv}`, at(rbox(0.98, 0.05, 0.09, mats.steel, { bevel: 0.004, seg: 1 }), phX, phY0 + 1.48 + lv * 0.11, phZ + phD / 2 + 0.04)));
    }

    // 2 Unit Chiller AC Atap berkipas putar di atas balok dudukan baja
    const chillerX = [width * 0.12, width * 0.28];
    chillerX.forEach((cx, idx) => {
      const cy = roofBaseY + 0.16;
      roofGrp.add(nm(`chillerSkid_${idx}`, at(rbox(2.20, 0.14, 1.50, mats.darkSteel, B_PLATE), cx, cy + 0.07, 0)));
      roofGrp.add(nm(`chillerBody_${idx}`, at(rbox(2.05, 1.05, 1.38, mats.acWhite, B_STEEL), cx, cy + 0.14 + 0.525, 0)));
      roofGrp.add(nm(`chillerShroud_${idx}`, at(cyl(0.46, 0.48, 0.14, mats.darkSteel), cx, cy + 1.24, 0)));
      const fanPiv = new THREE.Group();
      fanPiv.name = `chillerFanPivot_${idx}`;
      fanPiv.position.set(cx, cy + 1.26, 0);
      fanPiv.add(nm(`chillerHub_${idx}`, cyl(0.10, 0.10, 0.08, mats.steel)));
      for (let b = 0; b < 4; b++) {
        const blade = rbox(0.38, 0.02, 0.11, mats.steel, { bevel: 0.004, seg: 1 });
        blade.position.x = 0.20;
        const arm = new THREE.Group();
        arm.rotation.y = (b * Math.PI) / 2;
        arm.add(nm(`chillerBlade_${idx}_${b}`, blade));
        fanPiv.add(arm);
      }
      roofFanPivots.push({ piv: fanPiv, axis: 'y' });
    });

    // Tiang komunikasi & penangkal petir di atas penthouse lengkap dengan pelat flens dudukan
    const mastX = phX;
    const mastZ = phZ;
    const mastY0 = phY0 + phH + 0.14;
    roofGrp.add(nm('roofMastBase', at(rbox(0.46, 0.06, 0.46, mats.darkSteel, B_PLATE), mastX, mastY0 + 0.03, mastZ)));
    roofGrp.add(pipeBetween(
      new THREE.Vector3(mastX, mastY0 + 0.04, mastZ),
      new THREE.Vector3(mastX, mastY0 + (isCtrl ? 4.4 : 3.2), mastZ),
      0.048, mats.steel, 'roofCommMast',
    ));
    roofGrp.add(nm('roofBeacon', at(cyl(0.06, 0.06, 0.14, mats.beaconRed), mastX, mastY0 + (isCtrl ? 4.44 : 3.24), mastZ)));

    // Khusus controlCenter: unit radar maritim & tiang antena VHF di dek depan atap
    if (isCtrl) {
      const radX = 0;
      const radZ = halfD * 0.45;
      const radY0 = roofBaseY + 0.16;
      roofGrp.add(nm('ctrlRadarPedestal', at(rbox(0.85, 0.14, 0.85, mats.concreteDk, B_PLATE), radX, radY0 + 0.07, radZ)));
      roofGrp.add(nm('ctrlRadarTower', at(cyl(0.18, 0.24, 2.20, mats.steel), radX, radY0 + 1.24, radZ)));
      roofGrp.add(nm('ctrlRadarMotor', at(rbox(0.56, 0.36, 0.48, mats.acWhite, B_STEEL), radX, radY0 + 2.48, radZ)));
      const radBarPiv = new THREE.Group();
      radBarPiv.name = 'ctrlRadarScannerPivot';
      radBarPiv.position.set(radX, radY0 + 2.74, radZ);
      radBarPiv.add(nm('ctrlRadarBar', rbox(2.40, 0.14, 0.18, mats.accent, B_PLATE)));
      roofFanPivots.push({ piv: radBarPiv, axis: 'y' });
    }
  } else if (type === 'modularOffice') {
    // Atap over-roof baja pelindung hujan miring 5° ke belakang (-Z), bertumpu pada kolom pendek di atas modul teratas
    const slope = (5 * Math.PI) / 180;
    const overX = 0.65;
    const overF = verandaD + 0.60;
    const overB = 0.60;
    const rW = width + overX * 2;
    const zF = halfD + overF;
    const zB = -(halfD + overB);
    const rD = zF - zB;
    const zMid = (zF + zB) * 0.5;
    const drop = rD * Math.tan(slope);
    const yBackTop = roofBaseY + 0.65;
    const yMid = yBackTop + drop * 0.5;
    const roofYAt = (z) => yMid + (z - zMid) * Math.tan(slope);

    // Tiang pendek penopang rangka over-roof duduk tepat di roofBaseY (sisi depan & belakang)
    for (let i = 0; i <= baysX; i++) {
      const px = -halfW + i * bayW;
      for (const pz of [-halfD + 0.18, halfD - 0.18]) {
        const h = roofYAt(pz) - 0.10 - roofBaseY;
        roofGrp.add(nm(`overRoofPost_${i}_${pz > 0 ? 'F' : 'B'}`, at(rbox(0.14, h, 0.14, mats.darkSteel, B_PLATE), px, roofBaseY + h / 2, pz)));
      }
      // Gording miring menghubungkan kolom depan & belakang
      roofGrp.add(pipeBetween(
        new THREE.Vector3(px, roofYAt(zB) - 0.10, zB + 0.15),
        new THREE.Vector3(px, roofYAt(zF) - 0.10, zF - 0.15),
        0.065, mats.darkSteel, `overRoofRafter_${i}`,
      ));
    }

    const deckHolder = new THREE.Group();
    deckHolder.position.set(0, yMid, zMid);
    deckHolder.rotation.x = -slope;
    const rLen = rD / Math.cos(slope);
    deckHolder.add(nm('overRoofSheet', at(rbox(rW, 0.10, rLen, mats.steel, B_STEEL), 0, 0, 0)));
    deckHolder.add(nm('overRoofFasciaF', at(rbox(rW + 0.04, 0.22, 0.08, mats.accent, B_PLATE), 0, -0.04, rLen / 2)));
    deckHolder.add(nm('overRoofFasciaB', at(rbox(rW + 0.04, 0.22, 0.08, mats.accent, B_PLATE), 0, -0.04, -rLen / 2)));
    mergeStaticUpright(deckHolder, roofGrp, 'overRoofDeck');
  } else {
    // Atap pelana industri: opsIndustrial (7°, overhang 1,1 m) & crewFacility (12°, overhang 1,3 m + monitor bubungan)
    const isCrew = type === 'crewFacility';
    const slopeDeg = isCrew ? 12 : 7;
    const slope = (slopeDeg * Math.PI) / 180;
    const overX = isCrew ? 0.85 : 0.70;
    const overZ = isCrew ? 1.30 : 1.10;
    const halfSpanZ = halfD + overZ;
    const rW = width + overX * 2;
    const ridgeH = (halfD + 0.15) * Math.tan(slope);

    // Dinding gable segitiga di ujung kiri (-X) & kanan (+X) via extrude (R-FORM-01, CCW)
    const gableShape = new THREE.Shape();
    gableShape.moveTo(-halfD, 0);
    gableShape.lineTo(halfD, 0);
    gableShape.lineTo(0, ridgeH);
    gableShape.closePath();
    for (const sx of [-1, 1]) {
      const gm = extrude(gableShape, 0.24, mats.wallTrim, { bevel: 0.008, bevelSegments: 1 });
      gm.rotation.y = Math.PI / 2;
      at(gm, sx * (halfW - 0.12) - 0.12, roofBaseY, 0);
      roofGrp.add(nm(`gableEnd${sx > 0 ? 'R' : 'L'}`, gm));
    }

    // 2 sisi bidang atap pelana miring (depan +Z & belakang -Z) digabung tegak lewat mergeStaticUpright
    const slopeLen = halfSpanZ / Math.cos(slope) + 0.12;
    const eaveY = roofBaseY + ridgeH - halfSpanZ * Math.tan(slope);
    for (const sz of [-1, 1]) {
      const halfHolder = new THREE.Group();
      const midZ = sz * (halfSpanZ * 0.5);
      const midY = (roofBaseY + ridgeH + eaveY) * 0.5 + 0.08;
      halfHolder.position.set(0, midY, midZ);
      halfHolder.rotation.x = sz * slope;

      halfHolder.add(nm(`gableRoofSheet${sz > 0 ? 'F' : 'B'}`, rbox(rW, 0.12, slopeLen, mats.roofMetal, B_STEEL)));
      // Rusuk standing seam berkala di atas atap
      const ribCount = Math.max(6, Math.round(rW / 2.2));
      for (let i = 0; i <= ribCount; i++) {
        const rx = -(rW - 0.4) / 2 + ((rW - 0.4) * i) / ribCount;
        halfHolder.add(nm(
          `roofRib${sz > 0 ? 'F' : 'B'}_${i}`,
          at(rbox(0.05, 0.04, slopeLen - 0.16, mats.darkSteel, { bevel: 0.004, seg: 1 }), rx, 0.07, 0),
        ));
      }
      // Lis fascia tepi bawah
      halfHolder.add(nm(
        `roofFascia${sz > 0 ? 'F' : 'B'}`,
        at(rbox(rW + 0.04, 0.22, 0.08, mats.accent, B_PLATE), 0, -0.05, sz * (slopeLen / 2 - 0.02)),
      ));
      mergeStaticUpright(halfHolder, roofGrp, `gableSlope${sz > 0 ? 'F' : 'B'}`);

      // Talang hujan & 2 pipa turun (downspout) menempel ke dinding samping ujung
      const gutZ = sz * (halfSpanZ + 0.04);
      roofGrp.add(nm(`rainGutter${sz > 0 ? 'F' : 'B'}`, at(rbox(rW, 0.11, 0.12, mats.darkSteel, B_PLATE), 0, eaveY - 0.06, gutZ)));
      for (const sx of [-1, 1]) {
        const px = sx * (halfW + 0.10);
        const pz = sz * (halfD + 0.06);
        roofGrp.add(pipeBetween(
          new THREE.Vector3(px, eaveY - 0.06, gutZ),
          new THREE.Vector3(px, eaveY - 0.28, pz),
          0.045, mats.darkSteel, `downspoutElbow${sz > 0 ? 'F' : 'B'}_${sx > 0 ? 'R' : 'L'}`,
        ));
        roofGrp.add(pipeBetween(
          new THREE.Vector3(px, plinthH, pz),
          new THREE.Vector3(px, eaveY - 0.26, pz),
          0.045, mats.darkSteel, `downspoutPipe${sz > 0 ? 'F' : 'B'}_${sx > 0 ? 'R' : 'L'}`,
        ));
      }
    }

    // Penutup bubungan atap (ridge cap) + monitor ventilasi bubungan khusus crewFacility
    roofGrp.add(nm('roofRidgeCap', at(rbox(rW + 0.04, 0.14, 0.34, mats.accent, B_PLATE), 0, roofBaseY + ridgeH + 0.15, 0)));
    if (isCrew) {
      const monW = width * 0.62;
      const monY = roofBaseY + ridgeH + 0.18;
      roofGrp.add(nm('ridgeVentBase', at(rbox(monW, 0.46, 0.96, mats.darkSteel, B_PLATE), 0, monY + 0.23, 0)));
      roofGrp.add(nm('ridgeVentCap', at(rbox(monW + 0.40, 0.10, 1.38, mats.accent, B_STEEL), 0, monY + 0.50, 0)));
    }
  }

  mergeStaticByMaterial(roofGrp, 'roofAssembly', { recursive: true });
  for (const rf of roofFanPivots) roofGrp.add(rf.piv);

  return { facadeGrp, roofGrp, roofFanPivots };
}
