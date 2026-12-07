// Submodul rumah anjungan (accommodation superstructure 5 tingkat, sayap anjungan + konsol,
// jendela berlapis, cerobong asap/funnel, tiang radar berputar, serta 2 opsi sekoci: free-fall & davit sisi).
import * as THREE from 'three';
import { M, paint } from '../../../core/materials.js';
import { rbox, cyl, at, nm, mergeStaticByMaterial } from '../../../core/helpers.js';

function strutBetween(a, b, thickness, mat, name) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
  const mesh = rbox(thickness, len, thickness, mat, { bevel: 0.01, seg: 1 });
  mesh.position.copy(mid);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  return nm(name, mesh);
}

// Baris jendela berlapis (bingkai gelap + kaca, R-ART-01) pada wajah depan (+X) atau samping (±Z).
function addWindowRow(parent, { count, span, y, faceCoord, axis, w = 1.05, h = 0.82 }, mats) {
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0 : i / (count - 1) - 0.5;
    const pos = t * span;
    if (axis === '+x') {
      const frame = rbox(0.12, h + 0.14, w + 0.14, M.darkSteel, { bevel: 0.01, seg: 1 });
      parent.add(nm('cabinWindowFrame', at(frame, faceCoord + 0.03, y, pos)));
      const glass = rbox(0.08, h, w, mats.glass, { bevel: 0, seg: 1 });
      parent.add(nm('cabinWindowGlass', at(glass, faceCoord + 0.07, y, pos)));
    } else {
      const side = axis === '+z' ? 1 : -1;
      const frame = rbox(w + 0.14, h + 0.14, 0.12, M.darkSteel, { bevel: 0.01, seg: 1 });
      parent.add(nm('cabinWindowFrame', at(frame, pos, y, faceCoord + side * 0.03)));
      const glass = rbox(w, h, 0.08, mats.glass, { bevel: 0, seg: 1 });
      parent.add(nm('cabinWindowGlass', at(glass, pos, y, faceCoord + side * 0.07)));
    }
  }
}

export function buildSuperstructure(spec, lifeboatType, mats) {
  const g = new THREE.Group();
  g.name = 'superstructure';

  const { beam, depth, superMaxX } = spec;
  const y0 = depth;
  const tierH = 2.85; // ❓ tinggi per lantai akomodasi (5 tingkat = 14,25 m)
  const scaleW = beam / 32.26;

  // 4 tingkat akomodasi bertingkat mundur + tingkat ke-5 anjungan navigasi (bridge)
  const tiers = [
    { name: 'accommodationTier1', len: 18.0 * scaleW, wid: beam * 0.62, dxFront: 0.0 },
    { name: 'accommodationTier2', len: 15.6 * scaleW, wid: beam * 0.56, dxFront: -1.4 },
    { name: 'accommodationTier3', len: 13.4 * scaleW, wid: beam * 0.50, dxFront: -2.6 },
    { name: 'accommodationTier4', len: 11.4 * scaleW, wid: beam * 0.44, dxFront: -3.6 },
  ];

  const tierInfo = [];
  for (let i = 0; i < tiers.length; i++) {
    const t = tiers[i];
    const xFront = superMaxX + t.dxFront;
    const xCenter = xFront - t.len / 2;
    const yBot = y0 + i * tierH;
    const yMid = yBot + tierH / 2;

    const block = rbox(t.len, tierH + 0.04, t.wid, mats.white, { bevel: 0.03, seg: 1 });
    g.add(nm(t.name, at(block, xCenter, yMid, 0)));

    // Lapisan lantai dek luar di bagian depan & samping yang menonjol
    const cap = rbox(t.len + 0.16, 0.16, t.wid + 0.16, mats.deck, { bevel: 0.015, seg: 1 });
    g.add(nm('accommodationDeckCap', at(cap, xCenter, yBot + tierH + 0.04, 0)));

    // Jendela depan (+X) dan samping (-Z / +Z)
    addWindowRow(g, {
      count: Math.max(4, Math.round(t.wid / 2.6)),
      span: t.wid * 0.76,
      y: yMid + 0.25,
      faceCoord: xFront,
      axis: '+x',
    }, mats);
    for (const ax of ['-z', '+z']) {
      addWindowRow(g, {
        count: Math.max(3, Math.round(t.len / 3.4)),
        span: t.len * 0.72,
        y: yMid + 0.25,
        faceCoord: (ax === '+z' ? 1 : -1) * (t.wid / 2),
        axis: ax,
      }, mats);
    }

    // Pagar depan tiap teras bertingkat (tiang menancap penuh ke atap tingkat bawah)
    if (i > 0) {
      const prev = tierInfo[i - 1];
      const railX = prev.xFront - 0.18;
      const railY = yBot + 0.08;
      const railSpan = prev.wid - 0.5;
      const topBar = rbox(0.08, 0.08, railSpan, mats.white, { bevel: 0.01, seg: 1 });
      g.add(nm('terraceHandrail', at(topBar, railX, railY + 1.05, 0)));
      const midBar = rbox(0.06, 0.06, railSpan, mats.white, { bevel: 0.01, seg: 1 });
      g.add(nm('terraceHandrail', at(midBar, railX, railY + 0.55, 0)));
      const nPosts = 7;
      for (let p = 0; p < nPosts; p++) {
        const pz = -railSpan / 2 + (p / (nPosts - 1)) * railSpan;
        const post = rbox(0.08, 1.08, 0.08, mats.white, { bevel: 0.01, seg: 1 });
        g.add(nm('terraceRailPost', at(post, railX, railY + 0.54, pz)));
      }
    }

    tierInfo.push({ ...t, xFront, xBack: xFront - t.len, xCenter, yBot, yTop: yBot + tierH });
  }

  // --- Tingkat 5: Anjungan Navigasi (Bridge) + Sayap Anjungan (Bridge Wings) ---
  const t4 = tierInfo[3];
  const brLen = 7.4 * scaleW;
  const brWid = beam * 0.44;
  const brH = 3.0;
  const brFront = t4.xFront + 0.85; // sedikit menjorok ke depan khas bridge kapal curah
  const brCenter = brFront - brLen / 2;
  const yBrBot = t4.yTop + 0.04;
  const yBrTop = yBrBot + brH;

  // Badan ruang kemudi utama
  const bridgeBox = rbox(brLen, brH, brWid, mats.white, { bevel: 0.03, seg: 1 });
  g.add(nm('navigationBridge', at(bridgeBox, brCenter, yBrBot + brH / 2, 0)));
  // Atap anjungan (compass deck) dengan overhang tipis
  const brRoof = rbox(brLen + 1.1, 0.24, brWid + 0.8, mats.white, { bevel: 0.02, seg: 1 });
  g.add(nm('bridgeRoof', at(brRoof, brCenter + 0.2, yBrTop + 0.1, 0)));

  // Deretan kaca pandang anjungan depan lebar (R-ART-01: frame + kaca gelap + ambang)
  const winBandW = brWid * 0.88;
  const winFrame = rbox(0.18, 1.32, winBandW + 0.25, M.darkSteel, { bevel: 0.015, seg: 1 });
  g.add(nm('bridgeWindowFrame', at(winFrame, brFront + 0.02, yBrBot + 1.75, 0)));
  const winGlass = rbox(0.12, 1.12, winBandW, mats.glass, { bevel: 0, seg: 1 });
  g.add(nm('bridgeWindowGlass', at(winGlass, brFront + 0.08, yBrBot + 1.75, 0)));

  // Sayap Anjungan (Bridge Wings) melebar hingga ~92% beam agar nakhoda melihat sisi dermaga!
  const wingSpanHalf = beam * 0.46;
  const wingLenX = 2.8;
  const wingCenterX = brFront - 1.5;
  const wingInnerZ = brWid / 2;
  const wingExt = wingSpanHalf - wingInnerZ;

  for (const side of [-1, 1]) {
    const zMid = side * (wingInnerZ + wingExt / 2);
    // Pelat lantai sayap & dinding pelindung depan/samping (dodger)
    const wingFloor = rbox(wingLenX, 0.26, wingExt + 0.2, mats.white, { bevel: 0.02, seg: 1 });
    g.add(nm('bridgeWingFloor', at(wingFloor, wingCenterX, yBrBot + 0.12, zMid)));

    const dodgerFront = rbox(0.20, 1.25, wingExt + 0.12, mats.white, { bevel: 0.015, seg: 1 });
    g.add(nm('bridgeWingWall', at(dodgerFront, wingCenterX + wingLenX / 2 - 0.10, yBrBot + 0.72, zMid)));

    const dodgerEnd = rbox(wingLenX, 1.25, 0.20, mats.white, { bevel: 0.015, seg: 1 });
    g.add(nm('bridgeWingWall', at(dodgerEnd, wingCenterX, yBrBot + 0.72, side * (wingSpanHalf - 0.10))));

    // Pagar belakang sayap + tiang sudut
    const backRail = rbox(0.08, 0.08, wingExt, mats.white, { bevel: 0.01, seg: 1 });
    g.add(nm('bridgeWingRail', at(backRail, wingCenterX - wingLenX / 2 + 0.08, yBrBot + 1.15, zMid)));
    for (const f of [0.33, 0.66, 0.98]) {
      const pz = side * (wingInnerZ + wingExt * f);
      const post = rbox(0.08, 1.1, 0.08, mats.white, { bevel: 0.01, seg: 1 });
      g.add(nm('bridgeWingPost', at(post, wingCenterX - wingLenX / 2 + 0.08, yBrBot + 0.62, pz)));
    }

    // 2 konsol siku miring kokoh dari bawah sayap menancap langsung ke dinding Tier 4 (R-MATE-02!)
    for (const ox of [-wingLenX * 0.34, wingLenX * 0.34]) {
      const topAnchor = new THREE.Vector3(wingCenterX + ox, yBrBot + 0.06, side * (wingSpanHalf - 0.85));
      const wallAnchor = new THREE.Vector3(wingCenterX + ox, yBrBot - 2.35, side * (wingInnerZ - 0.08));
      g.add(strutBetween(topAnchor, wallAnchor, 0.32, mats.white, 'bridgeWingBracket'));
    }
  }

  // --- Cerobong Asap (Funnel) di belakang Tier 3–4 ---
  const t3 = tierInfo[2];
  const fnX = t3.xBack - 1.8;
  const fnBaseY = tierInfo[1].yTop;
  const fnH = 9.4;
  // Casing bawah cerobong menancap kokoh ke dek Tier 1–2
  const fnCasing = rbox(5.6, tierH * 2 + 0.4, 5.2, mats.white, { bevel: 0.03, seg: 1 });
  g.add(nm('funnelCasing', at(fnCasing, fnX, y0 + tierH, 0)));

  const funnelG = new THREE.Group();
  funnelG.name = 'funnel';
  funnelG.position.set(fnX, fnBaseY - 0.1, 0);
  funnelG.rotation.z = 0.11; // sedikit miring ke belakang (-X)

  const fnMain = rbox(4.6, fnH * 0.72, 3.8, mats.topsides, { bevel: 0.18, seg: 2 });
  funnelG.add(nm('funnelBody', at(fnMain, 0, fnH * 0.36, 0)));
  // Pita identitas putih/kuning di badan cerobong
  const fnBand = rbox(4.66, 1.35, 3.86, mats.white, { bevel: 0.04, seg: 1 });
  funnelG.add(nm('funnelStripe', at(fnBand, 0, fnH * 0.46, 0)));
  // Puncak cerobong baja gelap + 2 pipa knalpot
  const fnTop = rbox(4.2, fnH * 0.24, 3.4, M.darkSteel, { bevel: 0.12, seg: 2 });
  funnelG.add(nm('funnelCap', at(fnTop, 0, fnH * 0.82, 0)));
  for (const ez of [-0.65, 0.65]) {
    const pipe = cyl(0.36, 0.40, 1.8, M.castIron, 12);
    funnelG.add(nm('exhaustPipe', at(pipe, -0.35, fnH * 0.96, ez)));
  }
  g.add(funnelG);

  // --- Tiang Radar & Scanner Berputar di atas Compass Deck ---
  const mastX = brCenter - 0.2;
  const mastBaseY = yBrTop + 0.18;
  const mastH = 10.6;
  const mastPed = rbox(1.4, 0.5, 1.4, mats.white, { bevel: 0.02, seg: 1 });
  g.add(nm('radarMastBase', at(mastPed, mastX, mastBaseY + 0.22, 0)));

  const mastPost = cyl(0.18, 0.34, mastH, mats.white, 12);
  mastPost.position.set(mastX - 0.4, mastBaseY + mastH / 2, 0);
  mastPost.rotation.z = 0.08;
  g.add(nm('radarMast', mastPost));

  // Palang radar & tiang bantu
  const yard1 = cyl(0.08, 0.08, 6.2, mats.white, 10);
  yard1.rotation.x = Math.PI / 2;
  g.add(nm('radarYard', at(yard1, mastX - 0.55, mastBaseY + mastH * 0.62, 0)));

  const radarPivot = new THREE.Group();
  radarPivot.name = 'radarScannerPivot';
  radarPivot.position.set(mastX - 0.25, mastBaseY + mastH * 0.66, 0);
  const scannerPed = cyl(0.18, 0.22, 0.55, mats.white, 10);
  radarPivot.add(nm('radarPedestal', at(scannerPed, 0, 0.25, 0)));
  const scannerBar = rbox(0.24, 0.16, 2.8, mats.white, { bevel: 0.02, seg: 1 });
  radarPivot.add(nm('radarScanner', at(scannerBar, 0, 0.58, 0)));
  mergeStaticByMaterial(radarPivot, 'radarScannerPivot');

  // --- Sekoci Penyelamat (2 Opsi: 'freefall' di buritan atau 'davit' di sisi kiri-kanan) ---
  const orangeMat = paint('#e05a1f', 0.42);
  if (lifeboatType === 'freefall') {
    // Free-fall lifeboat di dek buritan belakang funnel (khas Kamsarmax 82k modern!)
    const ffX = fnX - 5.8;
    const rampBaseY = y0;
    const rampH = 3.2;

    // 4 kaki penyangga baja menancap langsung ke mainDeck (celah = 0!)
    for (const ox of [-2.0, 2.0]) {
      for (const oz of [-1.25, 1.25]) {
        const hCol = ox < 0 ? rampH * 0.58 : rampH * 1.15;
        const col = rbox(0.30, hCol + 0.08, 0.30, M.darkSteel, { bevel: 0.01, seg: 1 });
        g.add(nm('lifeboatSkidPost', at(col, ffX + ox, rampBaseY + hCol / 2 - 0.02, oz)));
      }
    }
    // Ramp peluncur miring ke belakang (-X) sudut 30°
    const ramp = rbox(6.2, 0.28, 2.9, M.darkSteel, { bevel: 0.02, seg: 1 });
    ramp.position.set(ffX, rampBaseY + rampH * 0.88, 0);
    ramp.rotation.z = 0.52;
    g.add(nm('lifeboatLaunchRamp', ramp));

    // Kapsul sekoci oranye duduk tepat di atas ramp
    const boatG = new THREE.Group();
    boatG.position.set(ffX + 0.15, rampBaseY + rampH * 0.88 + 1.05, 0);
    boatG.rotation.z = 0.52;
    const hullB = rbox(5.6, 1.55, 2.25, orangeMat, { bevel: 0.36, seg: 2 });
    boatG.add(nm('lifeboatHull', hullB));
    const canopy = rbox(4.2, 0.72, 1.9, orangeMat, { bevel: 0.24, seg: 2 });
    boatG.add(nm('lifeboatCanopy', at(canopy, 0.2, 0.82, 0)));
    g.add(boatG);
  } else {
    // 2 sekoci oranye di rangka davit sisi kiri (-Z) dan kanan (+Z) anjungan
    const lbX = tierInfo[0].xCenter - 1.2;
    const lbBaseY = y0;
    const lbZOff = tierInfo[0].wid / 2 + 1.75;

    for (const side of [-1, 1]) {
      const zBoat = side * lbZOff;
      // 2 lengan davit kokoh menancap ke dek utama & bersandar ke dinding Tier 1
      for (const ox of [-2.4, 2.4]) {
        const post = rbox(0.32, 3.6, 0.32, mats.white, { bevel: 0.015, seg: 1 });
        g.add(nm('lifeboatDavit', at(post, lbX + ox, lbBaseY + 1.78, side * (tierInfo[0].wid / 2 + 0.22))));
        const arm = strutBetween(
          new THREE.Vector3(lbX + ox, lbBaseY + 3.45, side * (tierInfo[0].wid / 2 + 0.18)),
          new THREE.Vector3(lbX + ox, lbBaseY + 4.35, zBoat),
          0.26,
          mats.white,
          'lifeboatDavitArm'
        );
        g.add(arm);
        const cradle = strutBetween(
          new THREE.Vector3(lbX + ox, lbBaseY + 1.9, side * (tierInfo[0].wid / 2 + 0.18)),
          new THREE.Vector3(lbX + ox, lbBaseY + 2.55, zBoat),
          0.22,
          mats.white,
          'lifeboatCradle'
        );
        g.add(cradle);
      }
      // Badan sekoci oranye tertutup
      const boat = rbox(6.4, 1.65, 2.25, orangeMat, { bevel: 0.38, seg: 2 });
      g.add(nm('lifeboatHull', at(boat, lbX, lbBaseY + 3.25, zBoat)));
    }
  }

  mergeStaticByMaterial(g, 'superstructure', { recursive: true });
  g.add(radarPivot); // radar berputar tetap terpisah dari mesh gabungan statis!

  return { group: g, radarPivot };
}
