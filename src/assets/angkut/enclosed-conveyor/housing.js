// Submodul selubung tertutup, lubang fisik kaca intip & pintu inspeksi (R-MESH-01, R-ART-01),
// panel pelepas ledakan (NFPA 68), unit penggerak, blower udara berpipa kurva, & corong berflens berongga
// yang selaras sambungannya dengan E (Bucket Elevator), X (Menara Transfer), & S (Silo).
import * as THREE from 'three';
import { M } from '../../../core/materials.js';
import {
  rbox, cyl, extrude, tube, pipeBetween, arcSeg, facets,
  BEVEL_PRESET, at, nm, mergeStaticByMaterial, mergeStaticUpright,
} from '../../../core/helpers.js';
import { createBolt } from '../../../komponen/fasteners.js';

// Bangun bingkai flens persegi berongga 4 sisi + baut keliling opsional (bukan balok pejal menutup corong!)
function addHollowSquareRing(group, outerW, rim, h, y, x, z, mat, name, { bolts = false } = {}) {
  const innerW = Math.max(0.12, outerW - rim * 2);
  const off = (outerW - rim) / 2;
  group.add(nm(name, at(rbox(outerW, h, rim, mat, BEVEL_PRESET.plate), x, y, z - off)));
  group.add(nm(name, at(rbox(outerW, h, rim, mat, BEVEL_PRESET.plate), x, y, z + off)));
  group.add(nm(name, at(rbox(rim, h, innerW, mat, BEVEL_PRESET.plate), x - off, y, z)));
  group.add(nm(name, at(rbox(rim, h, innerW, mat, BEVEL_PRESET.plate), x + off, y, z)));
  if (bolts) {
    const bo = outerW / 2 - rim * 0.45;
    for (const [bx, bz] of [[-bo, -bo], [0, -bo], [bo, -bo], [bo, 0], [bo, bo], [0, bo], [-bo, bo], [-bo, 0]]) {
      group.add(nm(`${name}Bolt`, at(cyl(0.011, 0.011, h + 0.022, M.steel, facets(6)), x + bx, y, z + bz)));
    }
  }
}

// Buat corong piramida terpancung berongga 4 sisi (dinding luar + dalam + bibir atas/bawah, 0 kuping sudut).
function buildFrustumChute(topW, botW, h, wallT, mat, { botX = botW, botSlope = 0 } = {}) {
  const ht = topW / 2, hbz = botW / 2, hbx = botX / 2;
  const hti = Math.max(0.05, ht - wallT), hbzi = Math.max(0.05, hbz - wallT), hbxi = Math.max(0.05, hbx - wallT);
  const y0 = -h / 2, y1 = h / 2;
  const yb = (x) => Math.min(y1 - 0.08, y0 + x * botSlope);
  const pos = [];
  const addQuad = (a, b, c, d) => { pos.push(...a, ...b, ...c, ...a, ...c, ...d); };
  const outBot = [[-hbx, yb(-hbx), -hbz], [hbx, yb(hbx), -hbz], [hbx, yb(hbx), hbz], [-hbx, yb(-hbx), hbz]];
  const outTop = [[-ht, y1, -ht], [ht, y1, -ht], [ht, y1, ht], [-ht, y1, ht]];
  const inBot  = [[-hbxi, yb(-hbxi), -hbzi], [hbxi, yb(hbxi), -hbzi], [hbxi, yb(hbxi), hbzi], [-hbxi, yb(-hbxi), hbzi]];
  const inTop  = [[-hti, y1, -hti], [hti, y1, -hti], [hti, y1, hti], [-hti, y1, hti]];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    addQuad(outBot[i], outTop[i], outTop[j], outBot[j]);
    addQuad(inBot[j], inTop[j], inTop[i], inBot[i]);
    addQuad(outTop[i], inTop[i], inTop[j], outTop[j]);
    addQuad(inBot[i], outBot[i], outBot[j], inBot[j]);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

// Buat pelat dinding samping berlubang fisik (R-MESH-01) untuk kaca intip atau pintu inspeksi
function makeCutoutWallPlate(len, h, wallT, cutW, cutH, cutR, mat, cutCy = 0) {
  const s = new THREE.Shape();
  s.moveTo(-len / 2, -h / 2); s.lineTo(len / 2, -h / 2); s.lineTo(len / 2, h / 2); s.lineTo(-len / 2, h / 2); s.closePath();
  const hole = new THREE.Path();
  const hw = cutW / 2, hh = cutH / 2, rr = Math.min(cutR, hw * 0.45, hh * 0.45);
  hole.moveTo(-hw + rr, cutCy - hh);
  hole.absarc(-hw + rr, cutCy - hh + rr, rr, -Math.PI / 2, -Math.PI, true);
  hole.lineTo(-hw, cutCy + hh - rr);
  hole.absarc(-hw + rr, cutCy + hh - rr, rr, Math.PI, Math.PI / 2, true);
  hole.lineTo(hw - rr, cutCy + hh);
  hole.absarc(hw - rr, cutCy + hh - rr, rr, Math.PI / 2, 0, true);
  hole.lineTo(hw, cutCy - hh + rr);
  hole.absarc(hw - rr, cutCy - hh + rr, rr, 0, -Math.PI / 2, true);
  hole.closePath();
  s.holes.push(hole);
  const mesh = extrude(s, wallT, mat, { bevel: 0.005 });
  mesh.geometry.translate(0, 0, -wallT / 2);
  return mesh;
}

// Bingkai karet/baja menonjol mengelilingi kaca intip + baut pojok (R-ART-01)
function addSightWindowBezel(staticGroup, glassGroup, { cx, cy, zWall, sz, cutW, cutH, glassMat }) {
  const frameD = 0.055, bar = 0.042, outZ = zWall + sz * 0.014;
  staticGroup.add(nm('sightWindowFrame', at(rbox(cutW + bar * 2, bar, frameD, M.darkSteel, BEVEL_PRESET.plate), cx, cy + cutH / 2 + bar / 2, outZ)));
  staticGroup.add(nm('sightWindowFrame', at(rbox(cutW + bar * 2, bar, frameD, M.darkSteel, BEVEL_PRESET.plate), cx, cy - cutH / 2 - bar / 2, outZ)));
  staticGroup.add(nm('sightWindowFrame', at(rbox(bar, cutH, frameD, M.darkSteel, BEVEL_PRESET.plate), cx - cutW / 2 - bar / 2, cy, outZ)));
  staticGroup.add(nm('sightWindowFrame', at(rbox(bar, cutH, frameD, M.darkSteel, BEVEL_PRESET.plate), cx + cutW / 2 + bar / 2, cy, outZ)));
  staticGroup.add(nm('sightWindowGasket', at(rbox(cutW + 0.02, 0.022, 0.038, M.rubber, BEVEL_PRESET.plate), cx, cy + cutH / 2 + 0.006, zWall)));
  staticGroup.add(nm('sightWindowGasket', at(rbox(cutW + 0.02, 0.022, 0.038, M.rubber, BEVEL_PRESET.plate), cx, cy - cutH / 2 - 0.006, zWall)));
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      const bolt = createBolt(0.011, 0.02, M.steel, 'sightWindowBolt');
      bolt.rotation.x = sz > 0 ? Math.PI / 2 : -Math.PI / 2;
      bolt.position.set(cx + sx * (cutW / 2 + bar * 0.55), cy + sy * (cutH / 2 + bar * 0.55), outZ + sz * (frameD / 2));
      staticGroup.add(bolt);
    }
  }
  const glass = new THREE.Mesh(new THREE.BoxGeometry(cutW + 0.01, cutH + 0.01, 0.014), glassMat);
  glass.position.set(cx, cy, zWall - sz * 0.008);
  glassGroup.add(nm('sightWindowGlass', glass));
}

// Profil ekstrusi pelat berongga sepanjang sumbu X (dibentuk di bidang ZY, diekstrusi sepanjang X)
function extrudeProfileAlongX(outerPts, innerPts, len, mat, bevel = 0.006) {
  const s = new THREE.Shape();
  s.moveTo(outerPts[0][0], outerPts[0][1]);
  for (let i = 1; i < outerPts.length; i++) s.lineTo(outerPts[i][0], outerPts[i][1]);
  if (innerPts) {
    for (let i = innerPts.length - 1; i >= 0; i--) s.lineTo(innerPts[i][0], innerPts[i][1]);
  }
  s.closePath();
  const mesh = extrude(s, len, mat, { bevel });
  mesh.rotation.y = Math.PI / 2; // Z extrude → +X panjang konveyor
  return mesh;
}

export function buildConveyorHousing(spec, mats, worldRoot, runRoot) {
  const {
    conveyorType, walkway, slopeRad, runLen, casingW, halfW, wallT,
    troughBotY, sideBotY, sideTopY, hoodPeakY, inletS, headHoodR, pulleyR, headPulleyR, runToWorld,
  } = spec;
  const isBelt = conveyorType === 'belt';
  const staticRun = new THREE.Group(); staticRun.name = 'housingRunStatic';
  const staticWorld = new THREE.Group(); staticWorld.name = 'housingWorldStatic';
  const glassGroup = new THREE.Group(); glassGroup.name = 'housingSightGlass';

  // --- 1. Palung bawah (trough pan) & atap tudung tahan hujan ---
  const takeUpTravel = 0.24;
  const tailBackX = -pulleyR - takeUpTravel - 0.16;
  const panStartX = tailBackX;
  const panLen = (runLen - 0.08) - panStartX;
  const panBotHalf = isBelt ? halfW * 0.68 : halfW;
  const panOuter = [[-halfW, sideBotY + 0.01], [-panBotHalf, troughBotY], [panBotHalf, troughBotY], [halfW, sideBotY + 0.01]];
  const panInner = [[-halfW + wallT, sideBotY + 0.01], [-panBotHalf + wallT * 0.85, troughBotY + wallT], [panBotHalf - wallT * 0.85, troughBotY + wallT], [halfW - wallT, sideBotY + 0.01]];
  if (isBelt) {
    const troughMesh = extrudeProfileAlongX(panOuter, panInner, panLen, mats.body, 0.006);
    troughMesh.position.x = panStartX;
    staticRun.add(nm('conveyorTroughPan', troughMesh));
  } else {
    staticRun.add(nm('conveyorBottomPan', at(rbox(panLen, wallT, casingW, mats.body, BEVEL_PRESET.plate), panStartX + panLen / 2, troughBotY + wallT / 2, 0)));
  }
  staticRun.add(nm('conveyorInnerLiner', at(rbox(panLen - 0.2, 0.016, isBelt ? panBotHalf * 1.7 : casingW - wallT * 2.2, mats.interiorDark, { bevel: 0 }), panStartX + panLen / 2, troughBotY + wallT + 0.006, 0)));

  // Tudung atap berongga menerus rapat dari tailBackX ke inletHopper, lalu ke headHood
  const inletTopW = 1.04;
  const halfFlangeClear = 0.48;
  const cosS = Math.cos(slopeRad), sinS = Math.sin(slopeRad);
  const inletGapStart = Math.max(tailBackX + 0.06, inletS - halfFlangeClear / cosS);
  const inletGapEnd = inletS + (halfFlangeClear + (hoodPeakY - sideTopY) * sinS) / cosS;
  const ridgeHalf = isBelt ? halfW * 0.42 : halfW * 0.65;
  const hoodOuter = [[-halfW - 0.015, sideTopY - 0.01], [-ridgeHalf, hoodPeakY], [ridgeHalf, hoodPeakY], [halfW + 0.015, sideTopY - 0.01]];
  const hoodInner = [[-halfW + wallT, sideTopY - 0.01], [-ridgeHalf + wallT * 0.6, hoodPeakY - wallT], [ridgeHalf - wallT * 0.6, hoodPeakY - wallT], [halfW - wallT, sideTopY - 0.01]];

  for (const [s0, s1] of [[tailBackX, inletGapStart], [inletGapEnd, runLen - headHoodR * 0.45]]) {
    const segL = s1 - s0;
    if (segL < 0.15) continue;
    const hoodMesh = extrudeProfileAlongX(hoodOuter, hoodInner, segL, mats.body, 0.006);
    hoodMesh.position.x = s0;
    staticRun.add(nm('conveyorTopHood', hoodMesh));
  }
  const bhThick = 0.028;
  for (const bx of [inletGapStart - bhThick, inletGapEnd]) {
    if (bx < tailBackX + 0.04) continue;
    const bh = extrudeProfileAlongX(hoodOuter, null, bhThick, M.darkSteel, 0.003);
    bh.position.x = bx;
    staticRun.add(nm('inletRoofCollar', bh));
  }
  // Bingkai kerah datar di sekeliling lubang pangkal corong masuk (berongga di tengah agar biji jatuh bebas ke palung!)
  const collarLen = Math.max(0.88, inletGapEnd - inletGapStart + 0.02);
  const collarMidS = (inletGapStart + inletGapEnd) / 2;
  const collarSideW = Math.max(0.06, (casingW - Math.min(0.84, casingW - 0.10)) / 2);
  for (const sz of [-1, 1]) {
    staticRun.add(nm('inletRoofCollar', at(rbox(collarLen, 0.032, collarSideW, M.darkSteel, BEVEL_PRESET.plate), collarMidS, sideTopY + 0.014, sz * (halfW - collarSideW / 2))));
  }

  // Dinding samping rumah puli ekor (menutup rapat tailBackX..0 dengan slot rel poros take-up)
  const tailExtLen = Math.abs(tailBackX) + 0.01, tailMidX = tailBackX / 2, slotHalfH = 0.065;
  for (const sz of [-1, 1]) {
    const zW = sz * (halfW - wallT / 2);
    const topH = sideTopY - slotHalfH, botH = -slotHalfH - sideBotY;
    if (topH > 0.02) staticRun.add(nm('tailCasingWall', at(rbox(tailExtLen, topH, wallT, mats.body, BEVEL_PRESET.plate), tailMidX, slotHalfH + topH / 2, zW)));
    if (botH > 0.02) staticRun.add(nm('tailCasingWall', at(rbox(tailExtLen, botH, wallT, mats.body, BEVEL_PRESET.plate), tailMidX, sideBotY + botH / 2, zW)));
    const rearStubLen = Math.max(0.06, -0.30 - tailBackX);
    staticRun.add(nm('tailCasingWall', at(rbox(rearStubLen, slotHalfH * 2, wallT, mats.body, BEVEL_PRESET.plate), tailBackX + rearStubLen / 2, 0, zW)));
  }

  // --- 2. Dinding samping modular + lubang fisik pintu inspeksi & kaca intip ---
  const modStep = runLen > 120 ? 6.0 : runLen > 40 ? 4.0 : 2.0;
  const nMod = Math.max(4, Math.round(runLen / modStep));
  const modL = runLen / nMod;
  const wallH = sideTopY - sideBotY, wallCenterY = (sideTopY + sideBotY) / 2;
  const winOffsetY = -0.03, winCenterY = wallCenterY + winOffsetY;

  const hatchIdx = new Set(nMod >= 5 ? [1, nMod - 2] : [1]);
  const sightPlusZ = new Set(nMod >= 5 ? [2, Math.floor(nMod / 2)] : [2]);
  if (nMod >= 7) sightPlusZ.add(nMod - 3);
  if (nMod >= 11) sightPlusZ.add(nMod - 5);
  const sightMinusZ = new Set(nMod >= 5 ? [1, Math.floor(nMod / 2), nMod - 2] : [1, 2]);

  const hatchPositions = [];
  const hatchW = Math.min(0.92, modL * 0.56), hatchH = Math.min(0.28, wallH * 0.72);
  const sightW = Math.min(0.54, modL * 0.36), sightH = Math.min(0.22, wallH * 0.58);

  for (let i = 0; i < nMod; i++) {
    const cx = (i + 0.5) * modL, x0 = i * modL;
    if (i > 0) {
      for (const sz of [-1, 1]) staticRun.add(nm('casingFlange', at(rbox(0.055, wallH + 0.04, 0.05, M.steel, BEVEL_PRESET.plate), x0, wallCenterY, sz * (halfW + 0.015))));
      if (x0 < inletGapStart - 0.04 || x0 > inletGapEnd + 0.04) {
        staticRun.add(nm('casingFlangeRoof', at(rbox(0.055, 0.045, ridgeHalf * 2 + 0.04, M.steel, BEVEL_PRESET.plate), x0, hoodPeakY + 0.012, 0)));
      }
    }
    for (const sz of [-1, 1]) {
      const zWall = sz * (halfW - wallT / 2);
      const isHatch = sz > 0 && hatchIdx.has(i);
      const isSight = sz > 0 ? sightPlusZ.has(i) : sightMinusZ.has(i);
      if (isHatch) {
        const plate = makeCutoutWallPlate(modL - 0.01, wallH, wallT, hatchW, hatchH, 0.03, mats.body, winOffsetY);
        plate.position.set(cx, wallCenterY, zWall);
        staticRun.add(nm('conveyorSideWall', plate));
        const lipZ = sz * (halfW + 0.015);
        staticRun.add(nm('hatchCoamingFrame', at(rbox(hatchW + 0.08, 0.035, 0.055, M.darkSteel, BEVEL_PRESET.plate), cx, winCenterY + hatchH / 2 + 0.015, lipZ)));
        staticRun.add(nm('hatchCoamingFrame', at(rbox(hatchW + 0.08, 0.035, 0.055, M.darkSteel, BEVEL_PRESET.plate), cx, winCenterY - hatchH / 2 - 0.015, lipZ)));
        staticRun.add(nm('hatchCoamingFrame', at(rbox(0.035, hatchH + 0.04, 0.055, M.darkSteel, BEVEL_PRESET.plate), cx - hatchW / 2 - 0.018, winCenterY, lipZ)));
        staticRun.add(nm('hatchCoamingFrame', at(rbox(0.035, hatchH + 0.04, 0.055, M.darkSteel, BEVEL_PRESET.plate), cx + hatchW / 2 + 0.018, winCenterY, lipZ)));
        hatchPositions.push({ name: i < nMod / 2 ? 'Tail' : 'Head', cx, cy: winCenterY, topY: winCenterY + hatchH / 2 + 0.025, zOuter: sz * (halfW + 0.032), w: hatchW + 0.06, h: hatchH + 0.05 });
      } else if (isSight) {
        const plate = makeCutoutWallPlate(modL - 0.01, wallH, wallT, sightW, sightH, 0.035, mats.body, winOffsetY);
        plate.position.set(cx, wallCenterY, zWall);
        staticRun.add(nm('conveyorSideWall', plate));
        addSightWindowBezel(staticRun, glassGroup, { cx, cy: winCenterY, zWall, sz, cutW: sightW, cutH: sightH, glassMat: mats.glass });
      } else {
        staticRun.add(nm('conveyorSideWall', at(rbox(modL - 0.01, wallH, wallT, mats.body, BEVEL_PRESET.plate), cx, wallCenterY, zWall)));
      }
    }
  }

  // --- 3. Panel pelepas ledakan debu (NFPA 68) bertudung pengarah ---
  const ventStep = runLen > 120 ? 18.0 : runLen > 40 ? 12.0 : 6.0;
  for (let vs = 5.0; vs < runLen - 2.5; vs += ventStep) {
    const vW = isBelt ? 0.56 : 0.46, vL = 0.72, baseY = hoodPeakY;
    staticRun.add(nm('explosionVentFrame', at(rbox(vL + 0.08, 0.05, vW + 0.08, M.steel, BEVEL_PRESET.plate), vs, baseY + 0.02, 0)));
    staticRun.add(nm('explosionVentPanel', at(rbox(vL, 0.035, vW, M.safetyYel, BEVEL_PRESET.plate), vs, baseY + 0.05, 0)));
    const cowlS = new THREE.Shape();
    cowlS.moveTo(-vW / 2 - 0.02, 0); cowlS.lineTo(-vW / 2 - 0.02, 0.28); cowlS.lineTo(vW / 2 + 0.06, 0.14);
    cowlS.lineTo(vW / 2 + 0.06, 0.10); cowlS.lineTo(-vW / 2 + 0.02, 0.22); cowlS.lineTo(-vW / 2 + 0.02, 0); cowlS.closePath();
    const cowl = extrude(cowlS, vL + 0.04, M.darkSteel, { bevel: 0.004 });
    cowl.rotation.y = -Math.PI / 2;
    cowl.position.set(vs + (vL + 0.04) / 2, baseY + 0.04, 0);
    staticRun.add(nm('explosionVentDeflector', cowl));
  }

  // --- 4. Kipas blower air-cushion (tipe Sabuk Tertutup) + pipa hisap kurva mulus ke selubung (R-FORM-01) ---
  if (isBelt) {
    const blowerIdx = nMod >= 7 ? 3 : 2;
    const bs = Math.min(runLen - 2.4, (blowerIdx + 0.5) * modL);
    const bz = halfW + 0.34, by = troughBotY - 0.04;
    staticRun.add(nm('airBlowerBracket', at(rbox(0.56, 0.06, 0.64, M.darkSteel, BEVEL_PRESET.steel), bs, by - 0.12, halfW + 0.28)));
    staticRun.add(nm('airBlowerBracketBrace', pipeBetween(new THREE.Vector3(bs, by - 0.12, bz + 0.18), new THREE.Vector3(bs, troughBotY - 0.20, halfW - 0.04), 0.022, M.darkSteel)));
    const volS = new THREE.Shape();
    volS.absarc(0, 0, 0.22, 0, Math.PI * 1.5, false);
    volS.lineTo(-0.22, -0.22); volS.lineTo(-0.22, 0.08); volS.lineTo(-0.08, 0.08); volS.lineTo(-0.08, 0.22); volS.closePath();
    const vol = extrude(volS, 0.22, mats.body, { bevel: 0.009 });
    vol.position.set(bs, by + 0.12, bz - 0.08);
    staticRun.add(nm('airBlowerVolute', vol));
    const bm = cyl(0.11, 0.11, 0.30, M.darkSteel);
    bm.rotation.x = Math.PI / 2;
    staticRun.add(nm('airBlowerMotor', at(bm, bs, by + 0.12, bz + 0.22)));
    // Pipa lengkung mulus dari puncak rumah keong kipas masuk langsung ke sisi palung selubung + flens sambung
    const ductCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(bs - 0.14, by + 0.22, bz + 0.02),
      new THREE.Vector3(bs - 0.14, by + 0.36, bz - 0.04),
      new THREE.Vector3(bs - 0.14, sideBotY + 0.08, halfW + 0.12),
      new THREE.Vector3(bs - 0.14, sideBotY + 0.08, halfW - 0.02),
    ]);
    staticRun.add(nm('airBlowerDuct', tube(ductCurve, 0.068, M.steel, 14)));
    staticRun.add(nm('airBlowerFlange', at(rbox(0.20, 0.20, 0.035, M.darkSteel, BEVEL_PRESET.plate), bs - 0.14, sideBotY + 0.08, halfW + 0.015)));
  }

  // --- 5. Tudung puli kepala (headHood) + kaca intip + penggerak kepala + panel kontrol ---
  const hoodS = new THREE.Shape();
  hoodS.moveTo(-headHoodR * 0.45, troughBotY); hoodS.lineTo(-headHoodR * 0.45, hoodPeakY);
  hoodS.lineTo(0, headHoodR); hoodS.absarc(0, 0, headHoodR, Math.PI / 2, -Math.PI * 0.35, true);
  hoodS.lineTo(-headHoodR * 0.45, -headHoodR * 0.82); hoodS.closePath();
  const hGlassR = isBelt ? 0.11 : 0.095, hPortX = headPulleyR * 0.44, hPortY = headPulleyR * 0.50;
  const hoodSWithPort = hoodS.clone();
  const hHole = new THREE.Path(); hHole.absarc(hPortX, hPortY, hGlassR, 0, Math.PI * 2, true);
  hoodSWithPort.holes.push(hHole);

  for (const sz of [-1, 1]) {
    const cheek = extrude(sz < 0 ? hoodSWithPort : hoodS, wallT, mats.body, { bevel: 0.006 });
    cheek.position.set(runLen, 0, sz * (halfW - wallT / 2) - wallT / 2);
    staticRun.add(nm('headHoodCheek', cheek));
    if (sz < 0) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(hGlassR + 0.018, 0.018, arcSeg(0.018), arcSeg(hGlassR + 0.018)), M.darkSteel);
      ring.position.set(runLen + hPortX, hPortY, sz * (halfW + 0.012));
      staticRun.add(nm('headSightWindowFrame', ring));
      const portGlass = cyl(hGlassR, hGlassR, 0.014, mats.glass);
      portGlass.rotation.x = Math.PI / 2;
      portGlass.position.set(runLen + hPortX, hPortY, sz * (halfW - wallT * 0.4));
      glassGroup.add(nm('headSightWindowGlass', portGlass));
    }
  }
  const archS = new THREE.Shape();
  archS.absarc(0, 0, headHoodR, Math.PI * 0.54, -Math.PI * 0.36, true);
  archS.absarc(0, 0, headHoodR - wallT, -Math.PI * 0.36, Math.PI * 0.54, false);
  archS.closePath();
  const archShell = extrude(archS, casingW + 0.01, mats.body, { bevel: 0.004 });
  archShell.position.set(runLen, 0, -(casingW + 0.01) / 2);
  staticRun.add(nm('headHoodShell', archShell));

  for (const sz of [-1, 1]) {
    const bz = sz * (halfW + 0.11);
    staticRun.add(nm('headBearingShelf', at(rbox(0.42, 0.05, 0.22, M.darkSteel, BEVEL_PRESET.steel), runLen, -0.14, bz)));
    staticRun.add(nm('headPillowBlock', at(rbox(0.22, 0.18, 0.14, M.castIron, BEVEL_PRESET.castIron), runLen, -0.02, bz)));
  }

  const drvZ = halfW + 0.36;
  staticRun.add(nm('driveMountShelf', at(rbox(0.95, 0.07, 0.68, M.darkSteel, BEVEL_PRESET.structural), runLen - 0.25, -0.22, halfW + 0.33)));
  staticRun.add(nm('driveMountBrace', pipeBetween(new THREE.Vector3(runLen - 0.52, -0.22, drvZ + 0.22), new THREE.Vector3(runLen - 0.52, -0.58, halfW), 0.028, M.darkSteel)));
  staticRun.add(nm('driveGearbox', at(rbox(0.32, 0.32, 0.26, M.darkSteel, BEVEL_PRESET.castIron), runLen, -0.02, halfW + 0.27)));
  const motX = runLen - 0.56, motY = 0.04;
  const mot = cyl(0.16, 0.16, 0.44, mats.motor, 24); mot.rotation.z = Math.PI / 2;
  staticRun.add(nm('driveMotor', at(mot, motX, motY, drvZ + 0.02)));
  for (let fx = -0.16; fx <= 0.16; fx += 0.065) {
    const fin = cyl(0.175, 0.175, 0.015, M.darkSteel, 24); fin.rotation.z = Math.PI / 2;
    staticRun.add(nm('driveMotorFin', at(fin, motX + fx, motY, drvZ + 0.02)));
  }
  staticRun.add(nm('driveMotorJunctionBox', at(rbox(0.14, 0.10, 0.14, M.darkSteel, BEVEL_PRESET.plate), motX, motY + 0.19, drvZ + 0.02)));
  const gSpan = runLen - motX;
  const guardS = new THREE.Shape();
  guardS.absarc(0, 0, 0.16, Math.PI / 2, -Math.PI / 2, true);
  guardS.lineTo(-gSpan, -0.14);
  guardS.absarc(-gSpan, 0, 0.14, -Math.PI / 2, Math.PI / 2, true);
  guardS.closePath();
  const guardMesh = extrude(guardS, 0.14, M.safetyYel, { bevel: 0.009 });
  guardMesh.position.set(runLen, 0.0, drvZ + 0.12);
  staticRun.add(nm('driveSafetyGuard', guardMesh));

  const cabX = spec.headEnclosed ? Math.max(2.0, runLen - 2.85) : runLen - 1.45, cabZ = halfW + 0.16;
  staticRun.add(nm('controlCabinet', at(rbox(0.44, 0.56, 0.22, M.steel, BEVEL_PRESET.plate), cabX, 0.08, cabZ)));
  staticRun.add(nm('controlCabinetBracket', at(rbox(0.32, 0.06, 0.16, M.darkSteel, BEVEL_PRESET.steel), cabX, -0.20, halfW + 0.08)));
  staticRun.add(nm('statusBeaconPole', at(cyl(0.018, 0.018, 0.34, M.darkSteel), cabX, 0.52, cabZ)));

  const pullZ = walkway ? -halfW - 0.08 : halfW + 0.08, pullY = sideTopY - 0.06;
  staticRun.add(nm('pullCordCable', pipeBetween(new THREE.Vector3(0.4, pullY, pullZ), new THREE.Vector3(runLen - 0.5, pullY, pullZ), 0.008, mats.pullCordRed)));
  for (let ps = 0.6; ps <= runLen - 0.6; ps += 6.0) {
    staticRun.add(nm('pullCordSwitch', at(rbox(0.14, 0.11, 0.08, M.safetyYel, BEVEL_PRESET.plate), ps, pullY, pullZ)));
  }

  // --- 6. Rangka pengencang ulir ekor & pelat penutup ekor berbentuk poligon persis profil selubung (0 kuping atas!) ---
  const guideLen = takeUpTravel + 0.96, railCenterX = -0.26;
  for (const sz of [-1, 1]) {
    const tz = sz * (halfW + 0.08);
    staticRun.add(nm('tailTakeUpRail', at(rbox(guideLen, 0.055, 0.12, M.darkSteel, BEVEL_PRESET.steel), railCenterX, -0.14, tz)));
    staticRun.add(nm('tailTakeUpEndStop', at(rbox(0.06, 0.24, 0.14, M.darkSteel, BEVEL_PRESET.steel), railCenterX - guideLen / 2, -0.02, tz)));
  }
  // Profil poligon tutup ekor persis mengikuti palung + dinding samping + atap miring tudung (0 mencuat keluar!)
  const tailPoly = [
    [-panBotHalf, troughBotY], [panBotHalf, troughBotY], [halfW, sideBotY],
    [halfW, sideTopY], [ridgeHalf, hoodPeakY], [-ridgeHalf, hoodPeakY], [-halfW, sideTopY], [-halfW, sideBotY],
  ];
  const tailCap = extrudeProfileAlongX(tailPoly, null, 0.04, mats.body, 0.005);
  tailCap.position.x = tailBackX - 0.02;
  staticRun.add(nm('tailEndPlate', tailCap));

  // --- 7. Corong terima masuk berongga nyata + flens 4 sisi berbaut 8 + rok karet berongga (selaras E/X/S/H di y = 1,20 m!) ---
  const inletWorldBase = runToWorld(inletS, sideTopY, 0);
  const inletTopY = spec.inletTopY;
  const inletH = Math.max(0.28, inletTopY - (inletWorldBase.y - 0.02));
  const topW = inletTopW, botW = Math.min(0.84, casingW - 0.10), botX = Math.min(0.88, (inletGapEnd - inletGapStart) * cosS - 0.06);
  const frustum = buildFrustumChute(topW, botW, inletH, 0.032, M.darkSteel, { botX, botSlope: Math.tan(slopeRad) });
  frustum.position.set(inletWorldBase.x, inletTopY - inletH / 2, 0);
  staticWorld.add(nm('inletHopperWall', frustum));
  addHollowSquareRing(staticWorld, topW + 0.14, 0.10, 0.048, inletTopY - 0.095, inletWorldBase.x, 0, M.steel, 'inletFlange', { bolts: true });
  addHollowSquareRing(staticWorld, topW + 0.04, 0.045, 0.085, inletTopY - 0.042, inletWorldBase.x, 0, M.rubber, 'inletRubberSkirt');

  // --- 8. Corong buang kepala berongga nyata + flens 4 sisi berbaut 8 + rok karet berongga (selaras E.bootIn / X.inlet / S!) ---
  const headCenterWorld = runToWorld(runLen, 0, 0);
  const chuteTopY = headCenterWorld.y - 0.14, chuteOutY = spec.dischargeOutY;
  const chuteH = Math.max(0.55, chuteTopY - chuteOutY);
  const chuteW = Math.min(0.72, casingW * 0.62);
  const dischargeFrustum = buildFrustumChute(chuteW, chuteW * 0.94, chuteH - 0.10, 0.030, M.darkSteel);
  dischargeFrustum.position.set(headCenterWorld.x, chuteOutY + 0.10 + (chuteH - 0.10) / 2, 0);
  staticWorld.add(nm('headDischargeChute', dischargeFrustum));
  addHollowSquareRing(staticWorld, chuteW + 0.16, 0.10, 0.052, chuteOutY + 0.14, headCenterWorld.x, 0, M.steel, 'headDischargeFlange', { bolts: true });
  addHollowSquareRing(staticWorld, chuteW + 0.02, 0.04, 0.12, chuteOutY + 0.06, headCenterWorld.x, 0, M.rubber, 'headDischargeSkirt');

  runRoot.add(staticRun);
  mergeStaticUpright(staticRun, worldRoot, 'housingStatic');
  mergeStaticByMaterial(staticWorld, 'chuteStatic', { recursive: true });
  runRoot.add(glassGroup);
  worldRoot.add(staticWorld);

  return {
    hatchPositions,
    inletWorld: new THREE.Vector3(inletWorldBase.x, inletTopY, 0),
    dischargeWorld: new THREE.Vector3(headCenterWorld.x, chuteOutY, 0),
    headCenterWorld, takeUpTravel, cabX, cabZ, railCenterX, guideLen, chuteOutY, chuteW,
  };
}
