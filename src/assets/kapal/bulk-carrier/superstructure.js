// Submodul rumah anjungan (Revisi Besar):
// - FIX jendela samping melayang: centerCoord = xCenter (100% menempel pada dinding anjungan!)
// - 5 tingkat akomodasi bertingkat mundur + jendela depan/samping/belakang + tangga luar antar-tingkat
// - Anjungan navigasi berkaca melingkar + sayap anjungan + lampu navigasi merah/hijau + kubah VSAT
// - Cerobong asap meruncing aerodinamis + kisi ventilasi mesin + pipa knalpot kembar
// - 2 opsi sekoci realistis berujung lancip: free-fall buritan (+ recovery davit) atau davit sisi kiri-kanan
import * as THREE from 'three';
import { M, paint } from '../../../core/materials.js';
import { rbox, cyl, extrude, pipeBetween, BEVEL_PRESET, at, nm, mergeStaticByMaterial } from '../../../core/helpers.js';

function strutBetween(a, b, thickness, mat, name) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
  const mesh = rbox(thickness, len, thickness, mat, { bevel: 0.025, seg: 1 });
  mesh.position.copy(mid);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  return nm(name, mesh);
}

// Baris jendela berlapis (bingkai + kaca, R-ART-01) tepat pada pusat dinding (centerCoord).
function addWindowRow(parent, { count, span, y, faceCoord, centerCoord = 0, axis, w = 1.05, h = 0.82 }, mats) {
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0 : i / (count - 1) - 0.5;
    const pos = centerCoord + t * span;
    if (axis === '+x' || axis === '-x') {
      const s = axis === '+x' ? 1 : -1;
      const frame = rbox(0.12, h + 0.14, w + 0.14, M.darkSteel, BEVEL_PRESET.plate);
      parent.add(nm('cabinWindowFrame', at(frame, faceCoord + s * 0.03, y, pos)));
      const glass = rbox(0.08, h, w, mats.glass, { bevel: 0, seg: 1 });
      parent.add(nm('cabinWindowGlass', at(glass, faceCoord + s * 0.07, y, pos)));
    } else {
      const s = axis === '+z' ? 1 : -1;
      const frame = rbox(w + 0.14, h + 0.14, 0.12, M.darkSteel, BEVEL_PRESET.plate);
      parent.add(nm('cabinWindowFrame', at(frame, pos, y, faceCoord + s * 0.03)));
      const glass = rbox(w, h, 0.08, mats.glass, { bevel: 0, seg: 1 });
      parent.add(nm('cabinWindowGlass', at(glass, pos, y, faceCoord + s * 0.07)));
    }
  }
}

// Sekoci penyelamat tertutup oranye berujung tirus aerodinamis.
function buildLifeboatCapsule(len, h, w, orangeMat, glassMat) {
  const bg = new THREE.Group();
  const body = rbox(len * 0.68, h * 0.72, w, orangeMat, { bevel: 0.28, seg: 2 });
  bg.add(nm('lifeboatHull', body));
  // Haluan & buritan meruncing
  for (const sx of [-1, 1]) {
    const nose = cyl(w * 0.16, w * 0.48, len * 0.24, orangeMat, 12);
    nose.rotation.z = sx * -Math.PI / 2;
    nose.scale.set(1, 1, 0.72);
    bg.add(nm('lifeboatHull', at(nose, sx * (len * 0.42), 0.04, 0)));
  }
  const canopy = rbox(len * 0.52, h * 0.45, w * 0.78, orangeMat, { bevel: 0.18, seg: 2 });
  bg.add(nm('lifeboatCanopy', at(canopy, 0.1, h * 0.42, 0)));
  const win = rbox(0.12, 0.34, w * 0.56, glassMat, { bevel: 0, seg: 1 });
  bg.add(nm('lifeboatWindow', at(win, -len * 0.25, h * 0.44, 0)));
  return bg;
}

export function buildSuperstructure(spec, lifeboatType, mats) {
  const g = new THREE.Group();
  g.name = 'superstructure';

  const { beam, depth, superMaxX } = spec;
  const y0 = depth;
  const tierH = 2.85;
  const scaleW = beam / 32.26;

  // 4 tingkat akomodasi bertingkat mundur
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

    const block = rbox(t.len, tierH + 0.04, t.wid, mats.white, { bevel: 0.11, seg: 2 });
    g.add(nm(t.name, at(block, xCenter, yMid, 0)));

    // Lapisan lantai dek teras atas tiap tingkat
    const cap = rbox(t.len + 0.18, 0.16, t.wid + 0.18, mats.deck, { bevel: 0.045, seg: 1 });
    g.add(nm('accommodationDeckCap', at(cap, xCenter, yBot + tierH + 0.04, 0)));

    // Jendela depan (+X), belakang (-X), dan samping (-Z / +Z) — semuanya berpusat tepat di xCenter!
    addWindowRow(g, {
      count: Math.max(4, Math.round(t.wid / 2.6)),
      span: t.wid * 0.76,
      y: yMid + 0.25,
      faceCoord: xFront,
      centerCoord: 0,
      axis: '+x',
    }, mats);
    for (const ax of ['-z', '+z']) {
      addWindowRow(g, {
        count: Math.max(3, Math.round(t.len / 3.2)),
        span: t.len * 0.72,
        y: yMid + 0.25,
        faceCoord: (ax === '+z' ? 1 : -1) * (t.wid / 2),
        centerCoord: xCenter,
        axis: ax,
      }, mats);
    }
    // Jendela belakang kanan-kiri cerobong
    if (i >= 1) {
      for (const side of [-1, 1]) {
        addWindowRow(g, {
          count: 2,
          span: 2.2,
          y: yMid + 0.25,
          faceCoord: xFront - t.len,
          centerCoord: side * (t.wid * 0.32),
          axis: '-x',
          w: 0.9,
        }, mats);
      }
    }

    // Pagar pipa bulat depan tiap teras bertingkat + tangga miring luar antar-tingkat (R-FORM-01)
    if (i > 0) {
      const prev = tierInfo[i - 1];
      const railX = prev.xFront - 0.16;
      const railY = yBot + 0.08;
      const railSpan = prev.wid - 0.5;
      g.add(pipeBetween(
        new THREE.Vector3(railX, railY + 1.05, -railSpan / 2),
        new THREE.Vector3(railX, railY + 1.05, +railSpan / 2),
        0.04,
        mats.white,
        'terraceHandrail',
        8
      ));
      g.add(pipeBetween(
        new THREE.Vector3(railX, railY + 0.55, -railSpan / 2),
        new THREE.Vector3(railX, railY + 0.55, +railSpan / 2),
        0.028,
        mats.white,
        'terraceHandrail',
        6
      ));
      const nPosts = 7;
      for (let p = 0; p < nPosts; p++) {
        const pz = -railSpan / 2 + (p / (nPosts - 1)) * railSpan;
        const post = cyl(0.034, 0.034, 1.08, mats.white, 8);
        g.add(nm('terraceRailPost', at(post, railX, railY + 0.54, pz)));
      }

      // Tangga miring eksternal di sisi port (-Z) & starboard (+Z) pada bagian belakang bebas jendela (aft corner)
      for (const side of [-1, 1]) {
        const sz = side * (t.wid / 2 + 0.44);
        const aPt = new THREE.Vector3(prev.xBack + 0.6, yBot + 0.08, sz);
        const bPt = new THREE.Vector3(prev.xBack + 3.4, yBot + tierH + 0.08, sz);
        g.add(strutBetween(aPt, bPt, 0.16, M.darkSteel, 'exteriorStair'));
        g.add(pipeBetween(
          aPt.clone().add(new THREE.Vector3(0, 0.95, 0)),
          bPt.clone().add(new THREE.Vector3(0, 0.95, 0)),
          0.032,
          mats.white,
          'exteriorStairRail',
          8
        ));
      }
    }

    tierInfo.push({ ...t, xFront, xBack: xFront - t.len, xCenter, yBot, yTop: yBot + tierH });
  }

  // --- Tingkat 5: Anjungan Navigasi (Bridge) + Sayap Anjungan + Lampu Sisi Merah/Hijau ---
  const t4 = tierInfo[3];
  const brLen = 7.6 * scaleW;
  const brWid = beam * 0.44;
  const brH = 3.05;
  const brFront = t4.xFront + 0.95;
  const brCenter = brFront - brLen / 2;
  const yBrBot = t4.yTop + 0.04;
  const yBrTop = yBrBot + brH;

  const bridgeBox = rbox(brLen, brH, brWid, mats.white, { bevel: 0.10, seg: 2 });
  g.add(nm('navigationBridge', at(bridgeBox, brCenter, yBrBot + brH / 2, 0)));
  // Atap anjungan (compass deck) dengan tudung anti-silau di depan kaca
  const brRoof = rbox(brLen + 1.4, 0.26, brWid + 1.1, mats.white, { bevel: 0.06, seg: 1 });
  g.add(nm('bridgeRoof', at(brRoof, brCenter + 0.3, yBrTop + 0.1, 0)));

  // Kaca pandang melingkar depan + samping anjungan (R-ART-01)
  const winBandW = brWid * 0.90;
  const winFrame = rbox(0.20, 1.34, winBandW + 0.24, M.darkSteel, { bevel: 0.03, seg: 1 });
  g.add(nm('bridgeWindowFrame', at(winFrame, brFront + 0.02, yBrBot + 1.80, 0)));
  const winGlass = rbox(0.12, 1.12, winBandW, mats.glass, { bevel: 0, seg: 1 });
  g.add(nm('bridgeWindowGlass', at(winGlass, brFront + 0.09, yBrBot + 1.80, 0)));
  // Mullion vertikal pembagi kaca anjungan
  for (const f of [-0.3, 0, 0.3]) {
    const mull = rbox(0.14, 1.16, 0.12, M.darkSteel, BEVEL_PRESET.plate);
    g.add(nm('bridgeWindowFrame', at(mull, brFront + 0.10, yBrBot + 1.80, f * winBandW)));
  }

  // Sayap Anjungan (Bridge Wings) melebar ~92% beam + konsol siku + lampu navigasi merah/hijau!
  const wingSpanHalf = beam * 0.46;
  const wingLenX = 3.0;
  const wingCenterX = brFront - 1.5;
  const wingInnerZ = brWid / 2;
  const wingExt = wingSpanHalf - wingInnerZ;
  const portLightMat = new THREE.MeshStandardMaterial({ color: 0xd92626, emissive: 0x881111, roughness: 0.3 });
  const stbdLightMat = new THREE.MeshStandardMaterial({ color: 0x1e9c4a, emissive: 0x0e662b, roughness: 0.3 });

  for (const side of [-1, 1]) {
    const zMid = side * (wingInnerZ + wingExt / 2);
    const wingFloor = rbox(wingLenX, 0.28, wingExt + 0.25, mats.white, { bevel: 0.05, seg: 1 });
    g.add(nm('bridgeWingFloor', at(wingFloor, wingCenterX, yBrBot + 0.14, zMid)));

    // Dinding pelindung angin (dodger) depan & ujung ber-bevel tegas
    const dodgerFront = rbox(0.22, 1.25, wingExt + 0.12, mats.white, { bevel: 0.045, seg: 1 });
    g.add(nm('bridgeWingWall', at(dodgerFront, wingCenterX + wingLenX / 2 - 0.11, yBrBot + 0.72, zMid)));
    const dodgerEnd = rbox(wingLenX, 1.25, 0.22, mats.white, { bevel: 0.045, seg: 1 });
    g.add(nm('bridgeWingWall', at(dodgerEnd, wingCenterX, yBrBot + 0.72, side * (wingSpanHalf - 0.11))));

    // Lampu navigasi sisi (port = merah -Z, starboard = hijau +Z)
    const navBox = rbox(0.65, 0.42, 0.38, side < 0 ? portLightMat : stbdLightMat, { bevel: 0.04, seg: 1 });
    g.add(nm('navSideLight', at(navBox, wingCenterX + wingLenX / 2 + 0.15, yBrBot + 1.15, side * (wingSpanHalf - 0.32))));

    // Pagar pipa bulat belakang sayap + tiang pipa (R-FORM-01)
    const rxBack = wingCenterX - wingLenX / 2 + 0.08;
    g.add(pipeBetween(
      new THREE.Vector3(rxBack, yBrBot + 1.15, side * wingInnerZ),
      new THREE.Vector3(rxBack, yBrBot + 1.15, side * wingSpanHalf),
      0.038,
      mats.white,
      'bridgeWingRail',
      8
    ));
    g.add(pipeBetween(
      new THREE.Vector3(rxBack, yBrBot + 0.65, side * wingInnerZ),
      new THREE.Vector3(rxBack, yBrBot + 0.65, side * wingSpanHalf),
      0.026,
      mats.white,
      'bridgeWingRail',
      6
    ));
    for (const f of [0.33, 0.66, 0.98]) {
      const pz = side * (wingInnerZ + wingExt * f);
      const post = cyl(0.034, 0.034, 1.1, mats.white, 8);
      g.add(nm('bridgeWingPost', at(post, rxBack, yBrBot + 0.62, pz)));
    }

    // 2 konsol siku miring menancap kokoh ke dinding Tier 4 (R-MATE-02!)
    for (const ox of [-wingLenX * 0.34, wingLenX * 0.34]) {
      const topAnchor = new THREE.Vector3(wingCenterX + ox, yBrBot + 0.06, side * (wingSpanHalf - 0.85));
      const wallAnchor = new THREE.Vector3(wingCenterX + ox, yBrBot - 2.35, side * (wingInnerZ - 0.08));
      g.add(strutBetween(topAnchor, wallAnchor, 0.34, mats.white, 'bridgeWingBracket'));
    }
  }

  // --- Cerobong Asap Meruncing Aerodinamis (Funnel) + Kisi Ventilasi Mesin ---
  const t3 = tierInfo[2];
  const fnX = t3.xBack - 1.9;
  const fnBaseY = tierInfo[1].yTop;
  const fnH = 9.8;

  // Casing mesin di belakang akomodasi menancap langsung ke mainDeck (bevel lembut skala kapal, celah = 0!)
  const fnCasing = rbox(6.2, tierH * 2 + 0.4, 5.8, mats.white, { bevel: 0.10, seg: 2 });
  g.add(nm('funnelCasing', at(fnCasing, fnX, y0 + tierH, 0)));
  // Kisi ventilasi kamar mesin berlapis (bingkai + 4 bilah kisi horizontal, R-ART-01)
  for (const side of [-1, 1]) {
    const louver = rbox(3.4, 1.4, 0.16, M.darkSteel, BEVEL_PRESET.steel);
    g.add(nm('engineRoomLouver', at(louver, fnX, y0 + tierH * 1.45, side * 2.94)));
    for (const dy of [-0.42, -0.14, 0.14, 0.42]) {
      const slat = rbox(3.1, 0.09, 0.10, M.steel, BEVEL_PRESET.plate);
      g.add(nm('engineRoomLouver', at(slat, fnX, y0 + tierH * 1.45 + dy, side * 3.01)));
    }
  }

  // Profil trapesium miring aerodinamis (extrude) untuk badan cerobong ber-bevel tegas
  const fnShape = new THREE.Shape();
  fnShape.moveTo(-2.5, 0);
  fnShape.lineTo(+2.5, 0);
  fnShape.lineTo(+1.3, fnH * 0.74);
  fnShape.lineTo(-2.9, fnH * 0.74);
  fnShape.closePath();

  const funnelG = new THREE.Group();
  funnelG.name = 'funnel';
  funnelG.position.set(fnX, fnBaseY - 0.08, 0);

  const fnMain = extrude(fnShape, 3.6, mats.topsides, { bevel: 0.14, bevelSegments: 2 });
  fnMain.position.z = -1.8;
  funnelG.add(nm('funnelBody', fnMain));

  // Pita identitas putih miring di badan cerobong
  const stripeShape = new THREE.Shape();
  stripeShape.moveTo(-2.65, fnH * 0.34);
  stripeShape.lineTo(+1.96, fnH * 0.34);
  stripeShape.lineTo(+1.72, fnH * 0.50);
  stripeShape.lineTo(-2.74, fnH * 0.50);
  stripeShape.closePath();
  const fnBand = extrude(stripeShape, 3.72, mats.white, { bevel: 0.03, bevelSegments: 1 });
  fnBand.position.z = -1.86;
  funnelG.add(nm('funnelStripe', fnBand));

  // Puncak cerobong baja gelap meruncing + 2 pipa knalpot
  const capShape = new THREE.Shape();
  capShape.moveTo(-2.85, fnH * 0.72);
  capShape.lineTo(+1.25, fnH * 0.72);
  capShape.lineTo(+0.92, fnH * 0.94);
  capShape.lineTo(-2.98, fnH * 0.94);
  capShape.closePath();
  const fnTop = extrude(capShape, 3.2, M.darkSteel, { bevel: 0.10, bevelSegments: 2 });
  fnTop.position.z = -1.6;
  funnelG.add(nm('funnelCap', fnTop));

  for (const ez of [-0.62, 0.62]) {
    const pipe = cyl(0.34, 0.38, 1.55, M.castIron, 12);
    funnelG.add(nm('exhaustPipe', at(pipe, -1.15, fnH * 0.98, ez)));
  }
  g.add(funnelG);

  // --- Atap Anjungan: Tiang Radar + 2 Kubah Satelit VSAT + Scanner Berputar ---
  const mastX = brCenter - 0.2;
  const mastBaseY = yBrTop + 0.18;
  const mastH = 10.6;
  const mastPed = rbox(1.5, 0.5, 1.5, mats.white, { bevel: 0.05, seg: 1 });
  g.add(nm('radarMastBase', at(mastPed, mastX, mastBaseY + 0.22, 0)));

  const mastPost = cyl(0.18, 0.36, mastH, mats.white, 12);
  mastPost.position.set(mastX - 0.35, mastBaseY + mastH / 2, 0);
  mastPost.rotation.z = 0.07;
  g.add(nm('radarMast', mastPost));
  // 2 kaki penyangga samping tiang radar
  for (const sz of [-1, 1]) {
    g.add(strutBetween(
      new THREE.Vector3(mastX - 0.15, mastBaseY + 0.2, sz * 1.45),
      new THREE.Vector3(mastX - 0.28, mastBaseY + 4.4, sz * 0.16),
      0.12,
      mats.white,
      'radarMastBrace'
    ));
  }
  const yard1 = cyl(0.08, 0.08, 6.4, mats.white, 10);
  yard1.rotation.x = Math.PI / 2;
  g.add(nm('radarYard', at(yard1, mastX - 0.50, mastBaseY + mastH * 0.62, 0)));

  // 2 Kubah satelit VSAT putih di compass deck (khas kapal curah modern!)
  const domeGeo = new THREE.SphereGeometry(0.68, 14, 10);
  for (const sz of [-1, 1]) {
    const domePed = cyl(0.32, 0.40, 0.72, mats.white, 10);
    g.add(nm('vsatPedestal', at(domePed, brCenter + 1.2, mastBaseY + 0.36, sz * (brWid * 0.32))));
    const dome = new THREE.Mesh(domeGeo, mats.white);
    dome.castShadow = true;
    dome.receiveShadow = true;
    g.add(nm('vsatDome', at(dome, brCenter + 1.2, mastBaseY + 1.05, sz * (brWid * 0.32))));
  }

  const radarPivot = new THREE.Group();
  radarPivot.name = 'radarScannerPivot';
  radarPivot.position.set(mastX - 0.25, mastBaseY + mastH * 0.66, 0);
  const scannerPed = cyl(0.18, 0.22, 0.55, mats.white, 10);
  radarPivot.add(nm('radarPedestal', at(scannerPed, 0, 0.25, 0)));
  const scannerBar = rbox(0.24, 0.16, 2.9, mats.white, { bevel: 0.02, seg: 1 });
  radarPivot.add(nm('radarScanner', at(scannerBar, 0, 0.58, 0)));
  mergeStaticByMaterial(radarPivot, 'radarScannerPivot');

  // --- Sekoci Penyelamat (2 Opsi: 'freefall' di buritan atau 'davit' di sisi kiri-kanan) ---
  const orangeMat = paint('#e05a1f', 0.42);
  if (lifeboatType === 'freefall') {
    const ffX = fnX - 5.9;
    const rampBaseY = y0;
    const rampH = 3.2;

    // 4 kaki penyangga ramp menancap kokoh ke mainDeck (celah = 0!)
    for (const ox of [-2.1, 2.1]) {
      for (const oz of [-1.28, 1.28]) {
        const hCol = ox < 0 ? rampH * 0.56 : rampH * 1.18;
        const col = rbox(0.32, hCol + 0.08, 0.32, M.darkSteel, { bevel: 0.035, seg: 1 });
        g.add(nm('lifeboatSkidPost', at(col, ffX + ox, rampBaseY + hCol / 2 - 0.02, oz)));
      }
    }
    const ramp = rbox(6.6, 0.28, 2.95, M.darkSteel, { bevel: 0.045, seg: 1 });
    ramp.position.set(ffX, rampBaseY + rampH * 0.88, 0);
    ramp.rotation.z = 0.54;
    g.add(nm('lifeboatLaunchRamp', ramp));

    // Lengan recovery davit A-frame di depan ramp
    for (const oz of [-1.25, 1.25]) {
      g.add(strutBetween(
        new THREE.Vector3(ffX + 2.6, rampBaseY, oz),
        new THREE.Vector3(ffX + 0.8, rampBaseY + 6.4, oz * 0.72),
        0.24,
        mats.white,
        'lifeboatRecoveryDavit'
      ));
    }
    g.add(pipeBetween(
      new THREE.Vector3(ffX + 0.8, rampBaseY + 6.4, -1.0),
      new THREE.Vector3(ffX + 0.8, rampBaseY + 6.4, +1.0),
      0.13,
      mats.white,
      'lifeboatRecoveryDavit',
      10
    ));

    // Kapsul sekoci oranye aerodinamis duduk tepat di atas ramp (menghadap buritan -X)
    const boatG = buildLifeboatCapsule(6.2, 1.85, 2.35, orangeMat, mats.glass);
    boatG.position.set(ffX + 0.15, rampBaseY + rampH * 0.88 + 1.02, 0);
    boatG.rotation.z = 0.54;
    g.add(boatG);
  } else {
    // 2 sekoci sisi di rangka gravity davit kokoh (berjarak rapi dari dinding akomodasi)
    const lbX = tierInfo[0].xCenter - 1.2;
    const lbBaseY = y0;
    const wallZ = tierInfo[0].wid / 2;
    const lbZOff = wallZ + 2.25;

    for (const side of [-1, 1]) {
      const zBoat = side * lbZOff;
      for (const ox of [-2.45, 2.45]) {
        // Rangka gravity davit berbentuk L/A bertumpu ke mainDeck (celah = 0!)
        const post = rbox(0.36, 4.4, 0.36, mats.white, { bevel: 0.035, seg: 1 });
        g.add(nm('lifeboatDavit', at(post, lbX + ox, lbBaseY + 2.18, side * (wallZ + 0.45))));
        const outerFoot = rbox(0.32, 2.2, 0.32, mats.white, { bevel: 0.035, seg: 1 });
        g.add(nm('lifeboatDavit', at(outerFoot, lbX + ox, lbBaseY + 1.08, zBoat)));
        g.add(strutBetween(
          new THREE.Vector3(lbX + ox, lbBaseY + 4.35, side * (wallZ + 0.45)),
          new THREE.Vector3(lbX + ox, lbBaseY + 5.15, zBoat),
          0.26,
          mats.white,
          'lifeboatDavitArm'
        ));
        g.add(strutBetween(
          new THREE.Vector3(lbX + ox, lbBaseY + 2.1, side * (wallZ + 0.45)),
          new THREE.Vector3(lbX + ox, lbBaseY + 2.2, zBoat),
          0.24,
          mats.white,
          'lifeboatCradle'
        ));
      }
      const boat = buildLifeboatCapsule(6.8, 1.9, 2.35, orangeMat, mats.glass);
      boat.position.set(lbX, lbBaseY + 3.25, zBoat);
      g.add(boat);
    }
  }

  mergeStaticByMaterial(g, 'superstructure', { recursive: true });
  g.add(radarPivot);

  return { group: g, radarPivot };
}
