// Submodul selubung tertutup, lubang fisik kaca intip & pintu inspeksi (R-MESH-01, R-ART-01),
// panel pelepas ledakan (NFPA 68), unit penggerak motor+gearbox, kipas blower, & corong masuk/buang.
import * as THREE from 'three';
import { M } from '../../../core/materials.js';
import {
  rbox, cyl, extrude, pipeBetween, arcSeg,
  BEVEL_PRESET, at, nm, mergeStaticByMaterial,
} from '../../../core/helpers.js';
import { createBolt } from '../../../komponen/fasteners.js';

function addRoundedRectPath(path, cx, cy, w, h, r) {
  const hw = w / 2, hh = h / 2;
  const rr = Math.min(r, hw * 0.45, hh * 0.45);
  path.moveTo(cx - hw + rr, cy - hh);
  path.lineTo(cx + hw - rr, cy - hh);
  path.absarc(cx + hw - rr, cy - hh + rr, rr, -Math.PI / 2, 0, false);
  path.lineTo(cx + hw, cy + hh - rr);
  path.absarc(cx + hw - rr, cy + hh - rr, rr, 0, Math.PI / 2, false);
  path.lineTo(cx - hw + rr, cy + hh);
  path.absarc(cx - hw + rr, cy + hh - rr, rr, Math.PI / 2, Math.PI, false);
  path.lineTo(cx - hw, cy - hh + rr);
  path.absarc(cx - hw + rr, cy - hh + rr, rr, Math.PI, Math.PI * 1.5, false);
}

// Buat corong piramida terpancung tertutup 4 sisi trapesium (dinding luar + dalam + bibir atas/bawah, 0 kuping sudut)
function buildFrustumChute(topW, botW, h, wallT, mat) {
  const ht = topW / 2, hb = botW / 2;
  const hti = Math.max(0.05, ht - wallT), hbi = Math.max(0.05, hb - wallT);
  const y0 = -h / 2, y1 = h / 2;
  const pos = [];
  const addQuad = (a, b, c, d) => {
    pos.push(...a, ...b, ...c, ...a, ...c, ...d);
  };
  const outBot = [[-hb, y0, -hb], [hb, y0, -hb], [hb, y0, hb], [-hb, y0, hb]];
  const outTop = [[-ht, y1, -ht], [ht, y1, -ht], [ht, y1, ht], [-ht, y1, ht]];
  const inBot  = [[-hbi, y0, -hbi], [hbi, y0, -hbi], [hbi, y0, hbi], [-hbi, y0, hbi]];
  const inTop  = [[-hti, y1, -hti], [hti, y1, -hti], [hti, y1, hti], [-hti, y1, hti]];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    // Dinding luar (normal menghadap keluar)
    addQuad(outBot[i], outTop[i], outTop[j], outBot[j]);
    // Dinding dalam (normal menghadap ke dalam rongga corong)
    addQuad(inBot[j], inTop[j], inTop[i], inBot[i]);
    // Bibir atas (+Y) & bibir bawah (-Y)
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
  s.moveTo(-len / 2, -h / 2);
  s.lineTo(len / 2, -h / 2);
  s.lineTo(len / 2, h / 2);
  s.lineTo(-len / 2, h / 2);
  s.closePath();

  const hole = new THREE.Path();
  // Lubang sejajar berlawanan arah (clockwise) untuk THREE.Shape.holes
  const hw = cutW / 2, hh = cutH / 2;
  const rr = Math.min(cutR, hw * 0.45, hh * 0.45);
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
  const frameD = 0.055;
  const bar = 0.042;
  const outZ = zWall + sz * 0.014;
  staticGroup.add(nm('sightWindowFrame', at(rbox(cutW + bar * 2, bar, frameD, M.darkSteel, BEVEL_PRESET.plate), cx, cy + cutH / 2 + bar / 2, outZ)));
  staticGroup.add(nm('sightWindowFrame', at(rbox(cutW + bar * 2, bar, frameD, M.darkSteel, BEVEL_PRESET.plate), cx, cy - cutH / 2 - bar / 2, outZ)));
  staticGroup.add(nm('sightWindowFrame', at(rbox(bar, cutH, frameD, M.darkSteel, BEVEL_PRESET.plate), cx - cutW / 2 - bar / 2, cy, outZ)));
  staticGroup.add(nm('sightWindowFrame', at(rbox(bar, cutH, frameD, M.darkSteel, BEVEL_PRESET.plate), cx + cutW / 2 + bar / 2, cy, outZ)));
  // Gasket karet tipis tepat di dalam bingkai
  staticGroup.add(nm('sightWindowGasket', at(rbox(cutW + 0.02, 0.022, 0.038, M.rubber, BEVEL_PRESET.plate), cx, cy + cutH / 2 + 0.006, zWall)));
  staticGroup.add(nm('sightWindowGasket', at(rbox(cutW + 0.02, 0.022, 0.038, M.rubber, BEVEL_PRESET.plate), cx, cy - cutH / 2 - 0.006, zWall)));
  // Baut sudut bingkai
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      const bolt = createBolt(0.011, 0.02, M.steel, 'sightWindowBolt');
      bolt.rotation.x = sz > 0 ? Math.PI / 2 : -Math.PI / 2;
      bolt.position.set(cx + sx * (cutW / 2 + bar * 0.55), cy + sy * (cutH / 2 + bar * 0.55), outZ + sz * (frameD / 2));
      staticGroup.add(bolt);
    }
  }
  // Kaca intip agak masuk ke dalam (R-ART-01) agar berdimensi nyata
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
    conveyorType, walkway,
    slopeRad, tailX, tailY, runLen,
    casingW, halfW, wallT, troughBotY, sideBotY, sideTopY, hoodPeakY,
    inletS, headHoodR, pulleyR, headPulleyR, catwalkZ,
    runToWorld,
  } = spec;

  const isBelt = conveyorType === 'belt';
  const staticRun = new THREE.Group();
  staticRun.name = 'housingRunStatic';
  const staticWorld = new THREE.Group();
  staticWorld.name = 'housingWorldStatic';
  const glassGroup = new THREE.Group();
  glassGroup.name = 'housingSightGlass';

  // --- 1. Palung bawah (trough pan) & atap tudung tahan hujan (menerus rapat sampai tailEndPlate!) ---
  const takeUpTravel = 0.24;
  const tailBackX = -pulleyR - takeUpTravel - 0.16;
  const panStartX = tailBackX;
  const panLen = (runLen - 0.08) - panStartX;
  const panBotHalf = isBelt ? halfW * 0.68 : halfW;
  const panOuter = [
    [-halfW, sideBotY + 0.01],
    [-panBotHalf, troughBotY],
    [panBotHalf, troughBotY],
    [halfW, sideBotY + 0.01],
  ];
  const panInner = [
    [-halfW + wallT, sideBotY + 0.01],
    [-panBotHalf + wallT * 0.85, troughBotY + wallT],
    [panBotHalf - wallT * 0.85, troughBotY + wallT],
    [halfW - wallT, sideBotY + 0.01],
  ];
  if (isBelt) {
    const troughMesh = extrudeProfileAlongX(panOuter, panInner, panLen, mats.body, 0.006);
    troughMesh.position.x = panStartX;
    staticRun.add(nm('conveyorTroughPan', troughMesh));
  } else {
    const botPlate = rbox(panLen, wallT, casingW, mats.body, BEVEL_PRESET.plate);
    staticRun.add(nm('conveyorBottomPan', at(botPlate, panStartX + panLen / 2, troughBotY + wallT / 2, 0)));
  }

  // Lapisan dasar dalam gelap agar sabuk/rantai & biji terlihat kontras dari kaca intip (R-LOOK-01)
  const innerFloor = rbox(panLen - 0.2, 0.016, (isBelt ? panBotHalf * 1.7 : casingW - wallT * 2.2), mats.interiorDark, { bevel: 0 });
  staticRun.add(nm('conveyorInnerLiner', at(innerFloor, panStartX + panLen / 2, troughBotY + wallT + 0.006, 0)));

  // Tudung atap berongga menerus rapat dari tailBackX ke inletHopper, lalu ke headHood
  const inletGapStart = Math.max(tailBackX + 0.25, inletS - 0.38);
  const inletGapEnd = inletS + 0.38;
  const ridgeHalf = isBelt ? halfW * 0.42 : halfW * 0.65;
  const hoodOuter = [
    [-halfW - 0.015, sideTopY - 0.01],
    [-ridgeHalf, hoodPeakY],
    [ridgeHalf, hoodPeakY],
    [halfW + 0.015, sideTopY - 0.01],
  ];
  const hoodInner = [
    [-halfW + wallT, sideTopY - 0.01],
    [-ridgeHalf + wallT * 0.6, hoodPeakY - wallT],
    [ridgeHalf - wallT * 0.6, hoodPeakY - wallT],
    [halfW - wallT, sideTopY - 0.01],
  ];

  for (const [s0, s1] of [[tailBackX, inletGapStart], [inletGapEnd, runLen - headHoodR * 0.45]]) {
    const segL = s1 - s0;
    if (segL < 0.15) continue;
    const hoodMesh = extrudeProfileAlongX(hoodOuter, hoodInner, segL, mats.body, 0.006);
    hoodMesh.position.x = s0;
    staticRun.add(nm('conveyorTopHood', hoodMesh));
  }
  // Pelat kerah penutup atap di sekeliling pangkal corong masuk agar bebas celah cahaya/hujan
  staticRun.add(nm('inletRoofCollar', at(
    rbox(0.92, 0.04, casingW - 0.04, M.darkSteel, BEVEL_PRESET.plate),
    inletS, sideTopY + 0.04, 0
  )));

  // Dinding samping rumah puli ekor (menutup rapat tailBackX..0 dengan slot rel poros take-up di y ∈ [-0.06, +0.06])
  const tailExtLen = Math.abs(tailBackX) + 0.01;
  const tailMidX = tailBackX / 2;
  const slotHalfH = 0.065;
  for (const sz of [-1, 1]) {
    const zW = sz * (halfW - wallT / 2);
    // Bagian atas & bawah slot poros
    const topH = sideTopY - slotHalfH;
    const botH = -slotHalfH - sideBotY;
    if (topH > 0.02) {
      staticRun.add(nm('tailCasingWall', at(rbox(tailExtLen, topH, wallT, mats.body, BEVEL_PRESET.plate), tailMidX, slotHalfH + topH / 2, zW)));
    }
    if (botH > 0.02) {
      staticRun.add(nm('tailCasingWall', at(rbox(tailExtLen, botH, wallT, mats.body, BEVEL_PRESET.plate), tailMidX, sideBotY + botH / 2, zW)));
    }
    // Penutup samping belakang slot di ujung tailBackX
    const rearStubLen = Math.max(0.06, -0.30 - tailBackX);
    staticRun.add(nm('tailCasingWall', at(rbox(rearStubLen, slotHalfH * 2, wallT, mats.body, BEVEL_PRESET.plate), tailBackX + rearStubLen / 2, 0, zW)));
  }

  // --- 2. Dinding samping modular per 2 m (lubang fisik kaca intip & pintu inspeksi, R-MESH-01) ---
  const nMod = Math.max(4, Math.round(runLen / 2.0));
  const modL = runLen / nMod;
  const wallH = sideTopY - sideBotY;
  const wallCenterY = (sideTopY + sideBotY) / 2;
  // Turunkan pusat jendela 3 cm agar segaris tepat dengan permukaan aliran biji & sabuk/rantai
  const winOffsetY = -0.03;
  const winCenterY = wallCenterY + winOffsetY;

  // Indeks modul untuk pintu inspeksi (+Z: ekor & kepala) dan kaca intip multi-titik (+Z & -Z, semua pasca-inlet!)
  const hatchIdx = new Set([1, nMod - 2]);
  const sightPlusZ = new Set([2, Math.floor(nMod / 2)]);
  if (nMod >= 7) sightPlusZ.add(nMod - 3);
  if (nMod >= 11) sightPlusZ.add(nMod - 5);
  const sightMinusZ = new Set([1, Math.floor(nMod / 2), nMod - 2]);

  const hatchPositions = [];
  const hatchW = Math.min(0.92, modL * 0.56);
  const hatchH = Math.min(0.28, wallH * 0.72);
  const sightW = Math.min(0.54, modL * 0.36);
  const sightH = Math.min(0.22, wallH * 0.58);

  for (let i = 0; i < nMod; i++) {
    const cx = (i + 0.5) * modL;
    const x0 = i * modL;

    // Sambungan flens baut antar-modul di sepanjang konveyor (kecuali ujung ekstrem)
    if (i > 0) {
      for (const sz of [-1, 1]) {
        staticRun.add(nm('casingFlange', at(
          rbox(0.055, wallH + 0.04, 0.05, M.steel, BEVEL_PRESET.plate),
          x0, wallCenterY, sz * (halfW + 0.015)
        )));
      }
      staticRun.add(nm('casingFlangeRoof', at(
        rbox(0.055, 0.045, ridgeHalf * 2 + 0.04, M.steel, BEVEL_PRESET.plate),
        x0, hoodPeakY + 0.012, 0
      )));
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
        hatchPositions.push({
          name: i < nMod / 2 ? 'Tail' : 'Head',
          cx,
          cy: winCenterY,
          topY: winCenterY + hatchH / 2 + 0.025,
          zOuter: sz * (halfW + 0.032),
          w: hatchW + 0.06,
          h: hatchH + 0.05,
        });
      } else if (isSight) {
        const plate = makeCutoutWallPlate(modL - 0.01, wallH, wallT, sightW, sightH, 0.035, mats.body, winOffsetY);
        plate.position.set(cx, wallCenterY, zWall);
        staticRun.add(nm('conveyorSideWall', plate));
        addSightWindowBezel(staticRun, glassGroup, {
          cx, cy: winCenterY, zWall, sz, cutW: sightW, cutH: sightH, glassMat: mats.glass,
        });
      } else {
        staticRun.add(nm('conveyorSideWall', at(
          rbox(modL - 0.01, wallH, wallT, mats.body, BEVEL_PRESET.plate),
          cx, wallCenterY, zWall
        )));
      }
    }
  }

  // --- 3. Panel pelepas ledakan debu (NFPA 68) bertudung pengarah tiap 6 m di atas atap ---
  for (let vs = 5.0; vs < runLen - 2.5; vs += 6.0) {
    const vW = isBelt ? 0.56 : 0.46;
    const vL = 0.72;
    const baseY = hoodPeakY;
    // Kerah flens baut di atas tudung atap
    staticRun.add(nm('explosionVentFrame', at(rbox(vL + 0.08, 0.05, vW + 0.08, M.steel, BEVEL_PRESET.plate), vs, baseY + 0.02, 0)));
    staticRun.add(nm('explosionVentPanel', at(rbox(vL, 0.035, vW, M.safetyYel, BEVEL_PRESET.plate), vs, baseY + 0.05, 0)));
    // Tudung pengarah miring (deflector cowl) menghalangi arah -Z (catwalk) & mengarah ke +Z/atas
    const cowlS = new THREE.Shape();
    cowlS.moveTo(-vW / 2 - 0.02, 0);
    cowlS.lineTo(-vW / 2 - 0.02, 0.28);
    cowlS.lineTo(vW / 2 + 0.06, 0.14);
    cowlS.lineTo(vW / 2 + 0.06, 0.10);
    cowlS.lineTo(-vW / 2 + 0.02, 0.22);
    cowlS.lineTo(-vW / 2 + 0.02, 0);
    cowlS.closePath();
    const cowl = extrude(cowlS, vL + 0.04, M.darkSteel, { bevel: 0.004 });
    cowl.rotation.y = -Math.PI / 2; // profil di ZY, panjang di X
    cowl.position.set(vs + (vL + 0.04) / 2, baseY + 0.04, 0);
    staticRun.add(nm('explosionVentDeflector', cowl));
  }

  // --- 4. Kipas blower air-cushion (khusus tipe Sabuk Tertutup) di sisi +Z (bebas pintu inspeksi) ---
  if (isBelt) {
    const blowerIdx = nMod >= 7 ? 3 : 2;
    const bs = (blowerIdx + 0.5) * modL;
    const bz = halfW + 0.34;
    const by = troughBotY - 0.04;
    // Konsol siku menempel dari balok duduk konveyor ke bawah volute & motor blower
    staticRun.add(nm('airBlowerBracket', at(rbox(0.56, 0.06, 0.64, M.darkSteel, BEVEL_PRESET.steel), bs, by - 0.12, halfW + 0.28)));
    staticRun.add(nm('airBlowerBracketBrace', pipeBetween(
      new THREE.Vector3(bs, by - 0.12, bz + 0.18),
      new THREE.Vector3(bs, troughBotY - 0.20, halfW - 0.04),
      0.022, M.darkSteel
    )));
    // Rumah keong blower (extrude melingkar dengan leher keluar ke atas/dalam)
    const volS = new THREE.Shape();
    volS.absarc(0, 0, 0.22, 0, Math.PI * 1.5, false);
    volS.lineTo(-0.22, -0.22);
    volS.lineTo(-0.22, 0.08);
    volS.lineTo(-0.08, 0.08);
    volS.lineTo(-0.08, 0.22);
    volS.closePath();
    const vol = extrude(volS, 0.22, mats.body, { bevel: 0.01 });
    vol.position.set(bs, by + 0.12, bz - 0.08);
    staticRun.add(nm('airBlowerVolute', vol));
    // Motor penggerak blower
    const bm = cyl(0.11, 0.11, 0.30, M.darkSteel);
    bm.rotation.x = Math.PI / 2;
    staticRun.add(nm('airBlowerMotor', at(bm, bs, by + 0.12, bz + 0.22)));
    // Pipa pasokan udara masuk ke palung bawah konveyor
    staticRun.add(nm('airBlowerDuct', pipeBetween(
      new THREE.Vector3(bs - 0.14, by + 0.24, bz),
      new THREE.Vector3(bs - 0.14, troughBotY + 0.12, halfW - 0.02),
      0.065, M.steel
    )));
  }

  // --- 5. Tudung puli kepala (headHood) + kaca intip tudung kepala + motor/gearbox + bantalan luar ---
  const hoodS = new THREE.Shape();
  hoodS.moveTo(-headHoodR * 0.45, troughBotY);
  hoodS.lineTo(-headHoodR * 0.45, hoodPeakY);
  hoodS.lineTo(0, headHoodR);
  hoodS.absarc(0, 0, headHoodR, Math.PI / 2, -Math.PI * 0.35, true);
  hoodS.lineTo(-headHoodR * 0.45, -headHoodR * 0.82);
  hoodS.closePath();
  // Lubang kaca intip fisik di pipi tudung kepala sisi -Z (di atas-depan pillow block, langsung menghadap drum puli kepala!)
  const hGlassR = isBelt ? 0.11 : 0.095;
  const hPortX = headPulleyR * 0.44;
  const hPortY = headPulleyR * 0.50;
  const hoodSWithPort = hoodS.clone();
  const hHole = new THREE.Path();
  hHole.absarc(hPortX, hPortY, hGlassR, 0, Math.PI * 2, true);
  hoodSWithPort.holes.push(hHole);

  for (const sz of [-1, 1]) {
    const shapeUse = sz < 0 ? hoodSWithPort : hoodS;
    const cheek = extrude(shapeUse, wallT, mats.body, { bevel: 0.006 });
    cheek.position.set(runLen, 0, sz * (halfW - wallT / 2) - wallT / 2);
    staticRun.add(nm('headHoodCheek', cheek));

    if (sz < 0) {
      const portZ = sz * (halfW + 0.012);
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(hGlassR + 0.018, 0.018, arcSeg(0.018), arcSeg(hGlassR + 0.018)),
        M.darkSteel
      );
      ring.position.set(runLen + hPortX, hPortY, portZ);
      staticRun.add(nm('headSightWindowFrame', ring));
      const portGlass = cyl(hGlassR, hGlassR, 0.014, mats.glass);
      portGlass.rotation.x = Math.PI / 2;
      portGlass.position.set(runLen + hPortX, hPortY, sz * (halfW - wallT * 0.4));
      glassGroup.add(nm('headSightWindowGlass', portGlass));
    }
  }

  // Penutup lengkung atas & depan tudung kepala (satu kurva ekstrusi mulus R-SMOOTH-01)
  const archR = headHoodR;
  const archInR = headHoodR - wallT;
  const aStart = Math.PI * 0.54;
  const aEnd = -Math.PI * 0.36;
  const archS = new THREE.Shape();
  archS.absarc(0, 0, archR, aStart, aEnd, true);
  archS.absarc(0, 0, archInR, aEnd, aStart, false);
  archS.closePath();
  const archShell = extrude(archS, casingW + 0.01, mats.body, { bevel: 0.004 });
  archShell.position.set(runLen, 0, -(casingW + 0.01) / 2);
  staticRun.add(nm('headHoodShell', archShell));

  // Rumah bantalan luar (external pillow block bearings) di poros kepala (+X) & pelat tutup ujung ekor (-X)
  for (const sz of [-1, 1]) {
    const bz = sz * (halfW + 0.11);
    staticRun.add(nm('headBearingShelf', at(rbox(0.42, 0.05, 0.22, M.darkSteel, BEVEL_PRESET.steel), runLen, -0.14, bz)));
    staticRun.add(nm('headPillowBlock', at(rbox(0.22, 0.18, 0.14, M.castIron, BEVEL_PRESET.castIron), runLen, -0.02, bz)));
  }

  // Unit Penggerak Kepala (Motor + Gearbox + Pelindung Penggerak Kuning di sisi +Z)
  const drvZ = halfW + 0.36;
  staticRun.add(nm('driveMountShelf', at(rbox(0.95, 0.07, 0.68, M.darkSteel, BEVEL_PRESET.structural), runLen - 0.25, -0.22, halfW + 0.33)));
  staticRun.add(nm('driveMountBrace', pipeBetween(
    new THREE.Vector3(runLen - 0.52, -0.22, drvZ + 0.22),
    new THREE.Vector3(runLen - 0.52, -0.58, halfW),
    0.028, M.darkSteel
  )));
  // Gearbox utama sejajar poros kepala
  staticRun.add(nm('driveGearbox', at(rbox(0.32, 0.32, 0.26, M.darkSteel, BEVEL_PRESET.castIron), runLen, -0.02, halfW + 0.27)));
  // Motor listrik bersirip di belakang gearbox
  const motX = runLen - 0.56;
  const motY = 0.04;
  const mot = cyl(0.16, 0.16, 0.44, mats.motor, 24);
  mot.rotation.z = Math.PI / 2;
  staticRun.add(nm('driveMotor', at(mot, motX, motY, drvZ + 0.02)));
  // Sirip pendingin & kotak terminal motor
  for (let fx = -0.16; fx <= 0.16; fx += 0.065) {
    const fin = cyl(0.175, 0.175, 0.015, M.darkSteel, 24);
    fin.rotation.z = Math.PI / 2;
    staticRun.add(nm('driveMotorFin', at(fin, motX + fx, motY, drvZ + 0.02)));
  }
  staticRun.add(nm('driveMotorJunctionBox', at(rbox(0.14, 0.10, 0.14, M.darkSteel, BEVEL_PRESET.plate), motX, motY + 0.19, drvZ + 0.02)));
  // Pelindung penggerak kuning (chain/belt guard berbentuk stadium menghubungkan motor & poros kepala)
  const gSpan = runLen - motX;
  const guardS = new THREE.Shape();
  guardS.absarc(0, 0, 0.16, Math.PI / 2, -Math.PI / 2, true);
  guardS.lineTo(-gSpan, -0.14);
  guardS.absarc(-gSpan, 0, 0.14, -Math.PI / 2, Math.PI / 2, true);
  guardS.closePath();
  const guardMesh = extrude(guardS, 0.14, M.safetyYel, { bevel: 0.01 });
  guardMesh.position.set(runLen, 0.0, drvZ + 0.12);
  staticRun.add(nm('driveSafetyGuard', guardMesh));

  // Panel kontrol listrik + tiang lampu status di sisi +Z dekat kepala (jelas dari kamera & aman dari catwalk)
  const cabX = runLen - 1.45;
  const cabZ = halfW + 0.16;
  staticRun.add(nm('controlCabinet', at(rbox(0.44, 0.56, 0.22, M.steel, BEVEL_PRESET.plate), cabX, 0.08, cabZ)));
  staticRun.add(nm('controlCabinetBracket', at(rbox(0.32, 0.06, 0.16, M.darkSteel, BEVEL_PRESET.steel), cabX, -0.20, halfW + 0.08)));
  staticRun.add(nm('statusBeaconPole', at(cyl(0.018, 0.018, 0.34, M.darkSteel), cabX, 0.52, cabZ)));

  // Tali darurat merah & sakelar tarik (pull-cord) sepanjang sisi konveyor
  const pullZ = walkway ? -halfW - 0.08 : halfW + 0.08;
  const pullY = sideTopY - 0.06;
  staticRun.add(nm('pullCordCable', pipeBetween(
    new THREE.Vector3(0.4, pullY, pullZ),
    new THREE.Vector3(runLen - 0.5, pullY, pullZ),
    0.008, mats.pullCordRed
  )));
  for (let ps = 0.6; ps <= runLen - 0.6; ps += 6.0) {
    staticRun.add(nm('pullCordSwitch', at(rbox(0.14, 0.11, 0.08, M.safetyYel, BEVEL_PRESET.plate), ps, pullY, pullZ)));
  }

  // --- 6. Rangka pemandu pengencang ulir ekor (screw take-up frame, R-KIN-02) ---
  const guideLen = takeUpTravel + 0.96;
  const railCenterX = -0.26;
  for (const sz of [-1, 1]) {
    const tz = sz * (halfW + 0.08);
    staticRun.add(nm('tailTakeUpRail', at(rbox(guideLen, 0.055, 0.12, M.darkSteel, BEVEL_PRESET.steel), railCenterX, -0.14, tz)));
    staticRun.add(nm('tailTakeUpEndStop', at(rbox(0.06, 0.24, 0.14, M.darkSteel, BEVEL_PRESET.steel), railCenterX - guideLen / 2, -0.02, tz)));
  }
  // Pelat penutup belakang ekor (tail end cover) menyatu rapat dengan tailCasingWall & conveyorTopHood
  const fullH = hoodPeakY - troughBotY;
  const fullMidY = (hoodPeakY + troughBotY) / 2;
  staticRun.add(nm('tailEndPlate', at(
    rbox(0.04, fullH, casingW, mats.body, BEVEL_PRESET.plate),
    tailBackX, fullMidY, 0
  )));

  // --- 7. Corong terima masuk (inletHopper, frustum trapesium mulus, feedIn tepat y = 1,20 m!) ---
  const inletWorldBase = runToWorld(inletS, sideTopY, 0);
  const inletTopY = spec.inletTopY; // 1.20 m pada apron & inclined!
  const inletH = Math.max(0.28, inletTopY - inletWorldBase.y + 0.14);
  const inletMidY = inletTopY - inletH / 2;
  const topW = 1.04;
  const botW = Math.min(0.76, casingW - 0.16);
  const frustum = buildFrustumChute(topW, botW, inletH, 0.032, M.darkSteel);
  frustum.position.set(inletWorldBase.x, inletMidY, 0);
  staticWorld.add(nm('inletHopperWall', frustum));
  // Kerah flens atas + rok karet penyegel debu (bibir atas = inletTopY = feedIn)
  staticWorld.add(nm('inletFlange', at(rbox(topW + 0.12, 0.05, topW + 0.12, M.steel, BEVEL_PRESET.plate), inletWorldBase.x, inletTopY - 0.08, 0)));
  staticWorld.add(nm('inletRubberSkirt', at(rbox(topW + 0.06, 0.09, topW + 0.06, M.rubber, BEVEL_PRESET.rubber), inletWorldBase.x, inletTopY - 0.045, 0)));

  // --- 8. Corong buang kepala (headDischargeChute, worldRoot, tegak lurus y = 0) ---
  const headCenterWorld = runToWorld(runLen, 0, 0);
  const chuteTopY = headCenterWorld.y - 0.14;
  const chuteOutY = spec.dischargeOutY;
  const chuteH = Math.max(0.55, chuteTopY - chuteOutY);
  const chuteW = Math.min(0.72, casingW * 0.62);
  staticWorld.add(nm('headDischargeChute', at(
    rbox(chuteW, chuteH - 0.14, chuteW, M.darkSteel, BEVEL_PRESET.plate),
    headCenterWorld.x, chuteOutY + 0.14 + (chuteH - 0.14) / 2, 0
  )));
  staticWorld.add(nm('headDischargeFlange', at(
    rbox(chuteW + 0.14, 0.055, chuteW + 0.14, M.steel, BEVEL_PRESET.plate),
    headCenterWorld.x, chuteOutY + 0.16, 0
  )));
  staticWorld.add(nm('headDischargeSkirt', at(
    rbox(chuteW + 0.04, 0.14, chuteW + 0.04, M.rubber, BEVEL_PRESET.rubber),
    headCenterWorld.x, chuteOutY + 0.07, 0
  )));

  // Merge selubung statis miring ke grup tegak di worldRoot agar Box3 & ground viewer akurat 100% (R-SCALE-01)
  runRoot.add(staticRun);
  runRoot.updateMatrixWorld(true);
  const mergedHousingWorld = new THREE.Group();
  mergedHousingWorld.name = 'housingMergedWorld';
  worldRoot.add(mergedHousingWorld);
  mergedHousingWorld.attach(staticRun);
  mergeStaticByMaterial(mergedHousingWorld, 'housingStatic', { recursive: true });
  mergeStaticByMaterial(staticWorld, 'chuteStatic', { recursive: true });
  runRoot.add(glassGroup);
  worldRoot.add(staticWorld);

  return {
    hatchPositions,
    inletWorld: new THREE.Vector3(inletWorldBase.x, inletTopY, 0),
    dischargeWorld: new THREE.Vector3(headCenterWorld.x, chuteOutY, 0),
    headCenterWorld,
    takeUpTravel,
    cabX,
    cabZ,
    railCenterX,
    guideLen,
    chuteOutY,
    chuteW,
  };
}
