// Dek flatbed kayu/baja, headboard pelindung kabin, twistlock sudut, pagar samping lipat (drop-side),
// & pagar belakang lipat (tailgate) untuk aset FT Truk Flatbed & Palet Karung (📐 spek/flatbed-truck.md).
import * as THREE from 'three';
import { M } from '../../../core/materials.js';
import { rbox, cyl, gussetPlate, BEVEL_PRESET, at, nm, pivot, mergeStaticByMaterial } from '../../../core/helpers.js';

const PI = Math.PI;

// Bangun dek datar kayu keras berbingkai baja + headboard berkisi + pagar samping & belakang lipat 0..170°.
export function buildFlatbedDeck(parent, spec, mats, { showSideRails = true } = {}) {
  const {
    deckX0,
    deckX1,
    deckW,
    deckHeight,
    headboardTopY,
    sideRailPanels,
    sideRailH,
    isSemi,
    fifthX,
    railZ,
  } = spec;

  const xOrigin = isSemi ? fifthX : 0;
  const lx0 = deckX0 - xOrigin;
  const lx1 = deckX1 - xOrigin;
  const deckLen = lx1 - lx0;
  const deckMidX = (lx0 + lx1) * 0.5;
  const hw = deckW * 0.5;

  const deckG = new THREE.Group();
  deckG.name = 'flatbedDeck';

  // 1. Rangka tepi baja (perimeter channel) + palang lintang bawah dek
  const frameH = 0.12;
  const frameY = deckHeight - frameH * 0.5;
  const edgeT = 0.08;
  for (const sz of [-1, +1]) {
    deckG.add(nm('deckSideChannel', at(rbox(deckLen, frameH, edgeT, M.darkSteel, BEVEL_PRESET.structural), deckMidX, frameY, sz * (hw - edgeT * 0.5))));
  }
  deckG.add(nm('deckFrontChannel', at(rbox(edgeT, frameH, deckW - edgeT * 2, M.darkSteel, BEVEL_PRESET.structural), lx1 - edgeT * 0.5, frameY, 0)));
  deckG.add(nm('deckRearChannel', at(rbox(edgeT, frameH, deckW - edgeT * 2, M.darkSteel, BEVEL_PRESET.structural), lx0 + edgeT * 0.5, frameY, 0)));

  const bearerCount = Math.max(6, Math.round(deckLen / 0.95) + 1);
  for (let i = 0; i < bearerCount; i++) {
    const bx = THREE.MathUtils.lerp(lx0 + 0.25, lx1 - 0.25, i / (bearerCount - 1));
    deckG.add(nm('deckCrossBearer', at(rbox(0.08, 0.08, deckW - 0.16, M.darkSteel, BEVEL_PRESET.plate), bx, deckHeight - 0.08, 0)));
  }

  // Dudukan sub-frame memanjang menopang dek ke rel sasis
  if (!isSemi) {
    const subH = Math.max(0.06, deckHeight - frameH - spec.railYTop + 0.04);
    for (const sz of [-railZ, +railZ]) {
      deckG.add(nm('deckSubframeRail', at(rbox(deckLen - 0.20, subH, 0.11, M.darkSteel, BEVEL_PRESET.steel), deckMidX, spec.railYTop + subH * 0.5 - 0.02, sz)));
    }
  }

  // 2. Lantai papan kayu keras (hardwood planks) — permukaan atas tepat di y = deckHeight
  const plankAreaW = deckW - edgeT * 2 - 0.02;
  const plankCount = 10;
  const plankGap = 0.008;
  const plankW = (plankAreaW - plankGap * (plankCount - 1)) / plankCount;
  const plankT = 0.055;
  const plankLen = deckLen - edgeT * 2 - 0.01;
  for (let i = 0; i < plankCount; i++) {
    const pz = -plankAreaW * 0.5 + plankW * 0.5 + i * (plankW + plankGap);
    const matPlank = i % 2 === 0 ? mats.deckWood : mats.deckWoodAlt;
    deckG.add(nm('deckWoodPlank', at(rbox(plankLen, plankT, plankW, matPlank, { bevel: 0.004, seg: 1 }), deckMidX, deckHeight - plankT * 0.5, pz)));
  }

  // 3. Twistlock sudut (4 buah untuk rigid, 8 buah untuk semi-trailer 40 ft) & winch pengait tali
  const tlXs = isSemi
    ? [lx0 + 0.14, deckMidX - 3.0, deckMidX + 3.0, lx1 - 0.14]
    : [lx0 + 0.14, lx1 - 0.14];
  for (const tx of tlXs) {
    for (const sz of [-1, +1]) {
      deckG.add(nm('twistlockHousing', at(rbox(0.16, frameH, 0.14, M.darkSteel, BEVEL_PRESET.plate), tx, frameY, sz * (hw - 0.05))));
      deckG.add(nm('twistlockHead', at(rbox(0.08, 0.05, 0.08, mats.strap, BEVEL_PRESET.plate), tx, deckHeight + 0.015, sz * (hw - 0.05))));
    }
  }
  const winchCount = sideRailPanels + 1;
  for (let i = 0; i < winchCount; i++) {
    const wx = THREE.MathUtils.lerp(lx0 + 0.55, lx1 - 0.55, winchCount > 1 ? i / (winchCount - 1) : 0.5);
    for (const sz of [-1, +1]) {
      const wCyl = cyl(0.032, 0.032, 0.08, M.darkSteel);
      wCyl.rotation.x = PI / 2;
      deckG.add(nm('tieDownWinch', at(wCyl, wx, deckHeight - 0.15, sz * (hw - 0.10))));
    }
  }

  // 4. Headboard pelindung kabin di ujung depan dek (+X)
  const hbH = headboardTopY - deckHeight;
  const hbX = lx1 - 0.055;
  const hbYMid = deckHeight + hbH * 0.5;
  for (const hz of [-(hw - 0.05), -(hw * 0.36), +(hw * 0.36), +(hw - 0.05)]) {
    deckG.add(nm('headboardPost', at(rbox(0.09, hbH, 0.085, M.darkSteel, BEVEL_PRESET.steel), hbX, hbYMid, hz)));
  }
  deckG.add(nm('headboardTopBeam', at(rbox(0.095, 0.095, deckW, M.darkSteel, BEVEL_PRESET.steel), hbX, headboardTopY - 0.045, 0)));
  const kickH = Math.min(0.42, hbH * 0.34);
  deckG.add(nm('headboardKickPlate', at(rbox(0.04, kickH, deckW - 0.14, M.darkSteel, BEVEL_PRESET.plate), hbX, deckHeight + kickH * 0.5, 0)));
  const slatCount = 4;
  for (let k = 0; k < slatCount; k++) {
    const sy = THREE.MathUtils.lerp(deckHeight + kickH + 0.14, headboardTopY - 0.18, k / (slatCount - 1));
    deckG.add(nm('headboardSlat', at(rbox(0.045, 0.06, deckW - 0.16, M.darkSteel, BEVEL_PRESET.plate), hbX, sy, 0)));
  }
  for (const sz of [-1, +1]) {
    const g = gussetPlate(0.24, 0.28, 0.036, M.darkSteel);
    g.rotation.y = PI; // rotasi murni ke arah -X belakang dek (R-MESH-02)
    deckG.add(nm('headboardGusset', at(g, hbX - 0.04, deckHeight, sz * (hw - 0.055))));
    deckG.add(nm('headboardMarker', at(rbox(0.04, 0.14, 0.05, mats.strap, { bevel: 0.005, seg: 1 }), hbX + 0.04, headboardTopY - 0.08, sz * (hw - 0.04))));
  }

  // Parameter pagar samping & belakang lipat (drop-side & tailgate)
  const hingeY = deckHeight - 0.02;
  const hingeZ = hw + 0.022;
  const hingeX = lx0 - 0.022;
  const usableX0 = lx0 + 0.11;
  const usableX1 = lx1 - 0.14;
  const totalSpan = usableX1 - usableX0;
  const segGap = 0.075;
  const segLen = (totalSpan - segGap * (sideRailPanels - 1)) / sideRailPanels;
  const panelT = 0.040;
  const railBotY = 0.025;
  const railTopY = railBotY + sideRailH;
  const railMidY = railBotY + sideRailH * 0.5;
  const ribFrac = [0.35, 0.68];

  // Tiang sudut belakang + tiang pemisah antar panel samping + telinga engsel baja pada tepi dek
  if (showSideRails) {
    for (const sz of [-1, +1]) {
      // Tiang pengunci sudut belakang + selongsong pangkal (stake pocket) di tepi dek
      deckG.add(nm('rearCornerPost', at(rbox(0.08, sideRailH + 0.04, 0.075, M.darkSteel, BEVEL_PRESET.plate), lx0 + 0.045, deckHeight + (sideRailH + 0.04) * 0.5, sz * (hw - 0.04))));
      deckG.add(nm('stakePocket', at(rbox(0.11, 0.11, 0.10, M.darkSteel, BEVEL_PRESET.plate), lx0 + 0.045, deckHeight + 0.03, sz * (hw - 0.04))));
      // Tiang vertikal tengah antar panel pagar samping + stake pocket pangkal
      for (let i = 1; i < sideRailPanels; i++) {
        const postX = usableX0 + i * (segLen + segGap) - segGap * 0.5;
        deckG.add(nm('sideRailPost', at(rbox(0.055, sideRailH + 0.02, 0.06, M.darkSteel, BEVEL_PRESET.plate), postX, deckHeight + (sideRailH + 0.02) * 0.5, sz * (hw - 0.032))));
        deckG.add(nm('stakePocket', at(rbox(0.085, 0.10, 0.085, M.darkSteel, BEVEL_PRESET.plate), postX, deckHeight + 0.025, sz * (hw - 0.032))));
      }
      // Dudukan engsel tetap di tepi samping dek
      for (let i = 0; i < sideRailPanels; i++) {
        const px0 = usableX0 + i * (segLen + segGap);
        for (const hx of [px0 + 0.20, px0 + segLen - 0.20]) {
          deckG.add(nm('sideRailHingeLug', at(rbox(0.045, 0.045, 0.038, M.darkSteel, BEVEL_PRESET.plate), hx, hingeY, sz * (hw + 0.008))));
        }
      }
    }
    // Dudukan engsel tetap di tepi belakang dek untuk tailgate (3 titik)
    const tailHalfW = hw - 0.095;
    for (const hz of [-tailHalfW * 0.72, 0, +tailHalfW * 0.72]) {
      deckG.add(nm('rearTailgateHingeLug', at(rbox(0.038, 0.045, 0.05, M.darkSteel, BEVEL_PRESET.plate), lx0 - 0.008, hingeY, hz)));
    }
  }

  mergeStaticByMaterial(deckG, 'flatbedDeck', { recursive: true });
  parent.add(deckG);

  // 5. Pagar samping lipat (drop-side rails) kiri (-Z) & kanan (+Z), terpusat pada poros engsel
  // sehingga bebas tabrakan dengan rangka dek, ban, maupun tangki di seluruh rentang 0..170°.
  const sideRailLeft = pivot('sideRailLeft', 0, hingeY, -hingeZ);
  const sideRailRight = pivot('sideRailRight', 0, hingeY, +hingeZ);
  const rearTailgate = pivot('rearTailgate', hingeX, hingeY, 0);

  if (showSideRails) {
    const buildSidePanels = (sidePivot, sideSign) => {
      const st = new THREE.Group();
      for (let i = 0; i < sideRailPanels; i++) {
        const px0 = usableX0 + i * (segLen + segGap);
        const pxMid = px0 + segLen * 0.5;
        // Pelat panel baja berbingkai (warna bodi truk)
        st.add(nm('sideRailPanel', at(rbox(segLen - 0.05, sideRailH - 0.06, panelT * 0.62, mats.cab, BEVEL_PRESET.plate), pxMid, railMidY, 0)));
        // Rel bingkai atas & bawah panel
        st.add(nm('sideRailTopBar', at(rbox(segLen, 0.048, panelT, M.darkSteel, BEVEL_PRESET.plate), pxMid, railTopY - 0.024, 0)));
        st.add(nm('sideRailBotBar', at(rbox(segLen, 0.048, panelT, M.darkSteel, BEVEL_PRESET.plate), pxMid, railBotY + 0.024, 0)));
        // 2 rusuk struktural horizontal menonjol ke luar
        for (const f of ribFrac) {
          st.add(nm('sideRailHorizRib', at(rbox(segLen - 0.04, 0.042, panelT * 0.96, M.darkSteel, BEVEL_PRESET.plate), pxMid, railBotY + sideRailH * f, sideSign * 0.004)));
        }
        // Tiang tepi & rusuk penguat vertikal panel
        for (const dx of [-segLen * 0.5 + 0.022, 0, +segLen * 0.5 - 0.022]) {
          st.add(nm('sideRailRib', at(rbox(0.044, sideRailH, panelT, M.darkSteel, BEVEL_PRESET.plate), pxMid + dx, railMidY, 0)));
        }
        // Engsel bawah (pin silinder sepanjang sumbu X tepat di y = 0, z = 0 pivot) + pelat lengan engsel
        for (const hx of [px0 + 0.20, px0 + segLen - 0.20]) {
          const hPin = cyl(0.017, 0.017, 0.09, M.steel);
          hPin.rotation.z = PI / 2;
          st.add(nm('sideRailHinge', at(hPin, hx, 0, 0)));
          st.add(nm('sideRailHingeStrap', at(rbox(0.04, 0.07, 0.018, M.darkSteel, BEVEL_PRESET.plate), hx, 0.03, sideSign * (panelT * 0.5 + 0.005))));
        }
        // Tuas pengunci atas di kedua ujung panel (depan & belakang)
        for (const lx of [px0 + 0.045, px0 + segLen - 0.045]) {
          st.add(nm('sideRailLatch', at(rbox(0.036, 0.14, 0.026, M.steel, BEVEL_PRESET.plate), lx, railTopY - 0.09, sideSign * (panelT * 0.5 + 0.014))));
        }
      }
      mergeStaticByMaterial(st, sideSign > 0 ? 'sideRailsRight' : 'sideRailsLeft');
      sidePivot.add(st);
    };

    buildSidePanels(sideRailLeft, -1);
    buildSidePanels(sideRailRight, +1);

    // 6. Pagar belakang lipat (rear tailgate) — tinggi, profil rusuk, engsel & kunci serasi side rail
    const tailW = deckW - 0.19;
    const tailHalfW = tailW * 0.5;
    const tg = new THREE.Group();
    tg.add(nm('rearTailgatePanel', at(rbox(panelT * 0.62, sideRailH - 0.06, tailW - 0.05, mats.cab, BEVEL_PRESET.plate), 0, railMidY, 0)));
    tg.add(nm('rearTailgateTopBar', at(rbox(panelT, 0.048, tailW, M.darkSteel, BEVEL_PRESET.plate), 0, railTopY - 0.024, 0)));
    tg.add(nm('rearTailgateBotBar', at(rbox(panelT, 0.048, tailW, M.darkSteel, BEVEL_PRESET.plate), 0, railBotY + 0.024, 0)));
    for (const f of ribFrac) {
      tg.add(nm('rearTailgateHorizRib', at(rbox(panelT * 0.96, 0.042, tailW - 0.04, M.darkSteel, BEVEL_PRESET.plate), -0.004, railBotY + sideRailH * f, 0)));
    }
    for (const dz of [-tailHalfW + 0.022, -tailHalfW * 0.34, +tailHalfW * 0.34, +tailHalfW - 0.022]) {
      tg.add(nm('rearTailgateRib', at(rbox(panelT, sideRailH, 0.044, M.darkSteel, BEVEL_PRESET.plate), 0, railMidY, dz)));
    }
    // 3 engsel bawah tailgate (pin silinder sepanjang sumbu Z tepat di x = 0, y = 0 pivot)
    for (const hz of [-tailHalfW * 0.72, 0, +tailHalfW * 0.72]) {
      const hPin = cyl(0.017, 0.017, 0.095, M.steel);
      hPin.rotation.x = PI / 2;
      tg.add(nm('rearTailgateHinge', at(hPin, 0, 0, hz)));
      tg.add(nm('rearTailgateHingeStrap', at(rbox(0.018, 0.07, 0.042, M.darkSteel, BEVEL_PRESET.plate), -(panelT * 0.5 + 0.005), 0.03, hz)));
    }
    // 2 tuas pengunci atas kiri & kanan mengunci ke rearCornerPost
    for (const sz of [-1, +1]) {
      tg.add(nm('rearTailgateLatch', at(rbox(0.026, 0.14, 0.036, M.steel, BEVEL_PRESET.plate), -(panelT * 0.5 + 0.014), railTopY - 0.09, sz * (tailHalfW - 0.045))));
    }
    mergeStaticByMaterial(tg, 'rearTailgateStatic');
    rearTailgate.add(tg);
  }

  parent.add(sideRailLeft);
  parent.add(sideRailRight);
  parent.add(rearTailgate);

  // Fungsi lipat pagar samping & belakang 0..170°:
  // sisi kanan (+Z) putar +X, sisi kiri (-Z) putar -X, belakang (-X) putar +Z (membuka ke belakang-bawah).
  const applySideRailFold = (deg) => {
    const rad = THREE.MathUtils.degToRad(THREE.MathUtils.clamp(deg, 0, 170));
    sideRailRight.rotation.x = +rad;
    sideRailLeft.rotation.x = -rad;
    rearTailgate.rotation.z = +rad;
  };

  return {
    deckG,
    sideRailLeft,
    sideRailRight,
    rearTailgate,
    applySideRailFold,
    deckBounds: { lx0, lx1, deckMidX, deckLen, deckW, deckHeight },
  };
}
