// Modul V2 Pos Lalu Lintas 360° (trafficPost) — kabin oktagonal berkaca miring 4° di atas podium bertangga.
import * as THREE from 'three';
import {
  BEVEL_PRESET, rbox, cyl, lathe, extrude, pipeBetween, facets,
  at, nm, applyBoxUV, smoothCreased, mergeStaticByMaterial,
} from '../../../core/helpers.js';
import { makeSignPlate } from './shared.js';

const TAN_OCT = Math.SQRT2 - 1; // tan(22,5°): setengah lebar sisi oktagon per apotema
const COS_OCT = Math.cos(Math.PI / 8);

// Buat panel trapesium tertutup yang digeser miring (shear +Z theo +Y, det Jacobian = +1 -> signedVolume > 0, R-MESH-02).
function makeShearedTrapezoid(wBot, wTop, h, thick, tanTilt, mat, { bevel = 0.006 } = {}) {
  const s = new THREE.Shape();
  s.moveTo(-wBot / 2, 0);
  s.lineTo(wBot / 2, 0);
  s.lineTo(wTop / 2, h);
  s.lineTo(-wTop / 2, h);
  s.closePath();

  const mesh = extrude(s, thick, mat, {
    bevel: Math.min(bevel, thick * 0.25),
    curveSegments: 4,
    bevelSegments: 1,
  });
  // Pindahkan ketebalan ke [-thick/2 .. +thick/2] lalu terapkan shear z' = z + y * tanTilt
  const pos = mesh.geometry.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const z = pos.getZ(i) - thick / 2;
    pos.setZ(i, z + y * tanTilt);
  }
  pos.needsUpdate = true;
  mesh.geometry.computeVertexNormals();
  smoothCreased(mesh.geometry);
  applyBoxUV(mesh.geometry, 1.0);
  return mesh;
}

// Bangun pengeras suara corong (horn speaker) berprofil lathe + braket U.
function buildHornSpeaker(mats, dirSign) {
  const grp = new THREE.Group();
  grp.name = 'hornSpeaker';
  // Profil corong menghadap +Y lalu diputar mengarah +/-X
  const hornProf = [
    [0.001, 0.0],
    [0.036, 0.0],
    [0.044, 0.06],
    [0.055, 0.12],
    [0.105, 0.20],
    [0.125, 0.23],
    [0.112, 0.23],
    [0.045, 0.11],
    [0.001, 0.10],
  ];
  const horn = lathe(hornProf, mats.roofLight);
  horn.rotation.z = -dirSign * (Math.PI / 2 - 0.16); // sedikit menunduk ke jalan
  horn.position.set(dirSign * 0.06, 0.14, 0);
  grp.add(nm('speakerBell', horn));

  // Braket penyangga menapak tepat di dasar dudukan atap (y = 0 lokal)
  grp.add(nm('speakerBase', at(rbox(0.08, 0.018, 0.08, mats.darkSteel, { bevel: 0.004 }), dirSign * 0.08, 0.009, 0)));
  grp.add(nm('speakerStem', at(cyl(0.016, 0.020, 0.14, mats.darkSteel), dirSign * 0.08, 0.075, 0)));
  return grp;
}

// ============================================================================
// V2: POS LALU LINTAS 360° (trafficPost)
// ============================================================================
export function buildTrafficPost(mats, accentHex, postNumber) {
  const root = new THREE.Group();
  root.name = 'trafficPost';

  const podH = 0.32;
  const podR = 1.34;
  const podApothem = podR * COS_OCT; // 1,238 m
  const cabinH = 2.46;
  const floorY = podH;
  const innerFloorY = floorY + 0.04;
  const roofY = floorY + cabinH; // 2,78 m
  const tiltRad = (4 * Math.PI) / 180; // 📐 sudut kaca miring 4° (R-FORM-02)
  const tanT = Math.tan(tiltRad);
  const aBot = 0.942; // apotema dasar kabin (R_bot = 1,02 m)
  const apothemAt = (dy) => aBot + dy * tanT;
  const sideAt = (dy) => 2 * apothemAt(dy) * TAN_OCT;
  const radiusAt = (dy) => apothemAt(dy) / COS_OCT;
  const postLabel = `POS ${String(postNumber).padStart(2, '0')}`;

  // 1. Podium beton oktagonal duduk di y = 0 + lis keselamatan + 2 anak tangga belakang (-Z)
  const baseGrp = new THREE.Group();
  baseGrp.name = 'basePlatform';
  const pod = cyl(podR, podR + 0.03, podH, mats.concrete, facets(8));
  pod.rotation.y = Math.PI / 8; // sisi datar menghadap +Z, -Z, +X, -X
  pod.position.y = podH / 2;
  baseGrp.add(nm('octPodium', pod));

  // Cincin lis keselamatan kuning di tepi atas podium
  const curbRing = cyl(podR + 0.012, podR + 0.016, 0.06, mats.safetyYel, facets(8));
  curbRing.rotation.y = Math.PI / 8;
  curbRing.position.y = podH - 0.05;
  baseGrp.add(nm('podiumCurbBand', curbRing));

  // 2 anak tangga beton menapak penuh di y = 0 di belakang podium (-Z)
  baseGrp.add(nm('stepUpper', at(rbox(0.94, 0.215, 0.30, mats.concrete, BEVEL_PRESET.concrete), 0, 0.1075, -podApothem - 0.14)));
  baseGrp.add(nm('stepLower', at(rbox(0.94, 0.11, 0.30, mats.concrete, BEVEL_PRESET.concrete), 0, 0.055, -podApothem - 0.43)));

  // Pelat lantai dalam oktagonal
  const inFloor = cyl(radiusAt(0.02) - 0.04, radiusAt(0) - 0.04, 0.04, mats.floorMat, facets(8));
  inFloor.rotation.y = Math.PI / 8;
  inFloor.position.y = floorY + 0.02;
  baseGrp.add(nm('cabinFloor', inFloor));

  mergeStaticByMaterial(baseGrp, 'basePlatform', { recursive: true });
  root.add(baseGrp);

  // 2. Rangka 8 pilar miring 4°, 7 dinding bawah miring, kusen kaca 360°, & portal pintu belakang
  const shellStatic = new THREE.Group();
  shellStatic.name = 'cabinStatic';

  const sillH = 0.96;
  const winTopH = 2.08;
  const wallT = 0.068;

  // 8 pilar sudut miring 4° menghubungkan alas ke atap tanpa celah
  for (let i = 0; i < 8; i++) {
    const aCorner = (i + 0.5) * (Math.PI / 4);
    const r0 = radiusAt(0);
    const r1 = radiusAt(cabinH);
    const p0 = new THREE.Vector3(Math.sin(aCorner) * r0, floorY, Math.cos(aCorner) * r0);
    const p1 = new THREE.Vector3(Math.sin(aCorner) * r1, roofY, Math.cos(aCorner) * r1);
    shellStatic.add(pipeBetween(p0, p1, 0.044, mats.frameDark, 'cornerPost'));
  }

  let slidingGroup = null;
  let slideBaseX = 0;
  const slideMax = 0.28;

  // 7 sisi jendela miring 4° (k = 0..7 kecuali k = 4 yang jadi sisi pintu -Z)
  for (let k = 0; k < 8; k++) {
    if (k === 4) continue;
    const yaw = k * (Math.PI / 4);
    const sideGrp = new THREE.Group();
    sideGrp.rotation.y = yaw;

    // Dinding bawah miring 4° (0 .. sillH)
    const w0 = sideAt(0) - 0.03;
    const w1 = sideAt(sillH) - 0.03;
    const lowWall = makeShearedTrapezoid(w0, w1, sillH, wallT, tanT, mats.panelWhite);
    lowWall.position.set(0, floorY, apothemAt(0) - wallT / 2);
    sideGrp.add(nm('lowerWall', lowWall));

    // Plint aksen bawah miring
    const skirt = makeShearedTrapezoid(w0 + 0.008, sideAt(0.10) - 0.022, 0.10, wallT + 0.014, tanT, mats.frameDark, { bevel: 0.003 });
    skirt.position.set(0, floorY, apothemAt(0) - wallT / 2);
    sideGrp.add(nm('wallSkirting', skirt));

    // Balok header atas miring (winTopH .. cabinH)
    const headH = cabinH - winTopH;
    const headWall = makeShearedTrapezoid(sideAt(winTopH) - 0.03, sideAt(cabinH) - 0.03, headH, wallT, tanT, mats.panelWhite);
    headWall.position.set(0, floorY + winTopH, apothemAt(winTopH) - wallT / 2);
    sideGrp.add(nm('upperHeader', headWall));

    // Kusen bawah & atas jendela miring
    const sillBar = makeShearedTrapezoid(w1 + 0.006, sideAt(sillH + 0.045) - 0.024, 0.045, wallT + 0.02, tanT, mats.frameDark, { bevel: 0.003 });
    sillBar.position.set(0, floorY + sillH, apothemAt(sillH) - wallT / 2);
    sideGrp.add(nm('windowSill', sillBar));

    const topBar = makeShearedTrapezoid(sideAt(winTopH - 0.045) - 0.024, sideAt(winTopH) - 0.024, 0.045, wallT + 0.016, tanT, mats.frameDark, { bevel: 0.003 });
    topBar.position.set(0, floorY + winTopH - 0.045, apothemAt(winTopH - 0.045) - wallT / 2);
    sideGrp.add(nm('windowHeaderFrame', topBar));

    shellStatic.add(sideGrp);

    // Kaca jendela miring 4° (terpisah dari merge karena transparan)
    const gY0 = sillH + 0.045;
    const gY1 = winTopH - 0.045;
    const gH = gY1 - gY0;
    const gWBot = sideAt(gY0) - 0.08;
    const gWTop = sideAt(gY1) - 0.08;

    if (k === 0) {
      // Sisi depan (+Z): panel kiri tetap + panel kanan loket geser miring 4°
      const fixedW0 = gWBot * 0.50;
      const fixedW1 = gWTop * 0.50;
      const fixedGlass = makeShearedTrapezoid(fixedW0, fixedW1, gH, 0.014, tanT, mats.glass, { bevel: 0 });
      fixedGlass.position.set(-gWBot * 0.25, floorY + gY0, apothemAt(gY0) - wallT / 2 - 0.01);
      root.add(nm('fixedFrontGlass', fixedGlass));

      slidingGroup = new THREE.Group();
      slidingGroup.name = 'slidingWindow';
      slideBaseX = gWBot * 0.24;
      slidingGroup.position.set(slideBaseX, floorY + gY0, apothemAt(gY0) - wallT / 2 + 0.012);

      const sW = fixedW0 + 0.015;
      const sGlass = makeShearedTrapezoid(sW - 0.03, sW - 0.01, gH - 0.03, 0.012, tanT, mats.glass, { bevel: 0 });
      sGlass.position.y = 0.015;
      slidingGroup.add(nm('slidingGlass', sGlass));

      // Bingkai tipis daun geser
      const sFrameGrp = new THREE.Group();
      sFrameGrp.add(nm('slideBarBot', at(rbox(sW, 0.028, 0.024, mats.frameDark, { bevel: 0.003 }), 0, 0.014, 0)));
      sFrameGrp.add(nm('slideBarTop', at(rbox(sW + 0.02, 0.028, 0.024, mats.frameDark, { bevel: 0.003 }), 0, gH - 0.014, gH * tanT)));
      sFrameGrp.add(nm('slideHandle', at(rbox(0.018, 0.13, 0.032, mats.stainless, { bevel: 0.003 }), sW / 2 - 0.04, gH * 0.42, gH * 0.42 * tanT + 0.012)));
      mergeStaticByMaterial(sFrameGrp, 'slidingFrame', { recursive: true });
      slidingGroup.add(sFrameGrp);
      root.add(slidingGroup);
    } else {
      const gPanel = makeShearedTrapezoid(gWBot, gWTop, gH, 0.014, tanT, mats.glass, { bevel: 0 });
      const gWrap = new THREE.Group();
      gWrap.rotation.y = yaw;
      gPanel.position.set(0, floorY + gY0, apothemAt(gY0) - wallT / 2);
      gWrap.add(nm('windowGlass', gPanel));
      root.add(gWrap);
    }
  }

  // Sisi belakang (k = 4, -Z): bingkai pintu tegak + ambang atas miring rapat ke atap
  const doorW = 0.72;
  const doorH = 1.98;
  const doorZ = -(apothemAt(0) - wallT / 2);
  // Ambang atas pintu menyambung dari z pintu ke atap belakang
  const backHeader = makeShearedTrapezoid(sideAt(doorH + 0.04) - 0.03, sideAt(cabinH) - 0.03, cabinH - (doorH + 0.04), wallT, tanT, mats.panelWhite);
  const backHdrWrap = new THREE.Group();
  backHdrWrap.rotation.y = Math.PI;
  backHeader.position.set(0, floorY + doorH + 0.04, apothemAt(doorH + 0.04) - wallT / 2);
  backHdrWrap.add(nm('doorHeader', backHeader));
  shellStatic.add(backHdrWrap);

  // Kusen portal pintu belakang tegak (menutup celah kanan-kiri antara pintu tegak & pilar miring)
  for (const sx of [-1, 1]) {
    shellStatic.add(nm('doorFrame', at(rbox(0.06, doorH + 0.04, 0.16, mats.frameDark, BEVEL_PRESET.plate), sx * (doorW / 2 + 0.025), innerFloorY + doorH / 2, doorZ - 0.03)));
  }
  shellStatic.add(nm('doorFrameTop', at(rbox(doorW + 0.11, 0.055, 0.18, mats.frameDark, BEVEL_PRESET.plate), 0, innerFloorY + doorH + 0.015, doorZ - 0.04)));

  mergeStaticByMaterial(shellStatic, 'cabinStatic', { recursive: true });
  root.add(shellStatic);

  // Pintu ayun belakang (-Z, membuka ke luar via rotasi Y negatif)
  const leafW = doorW - 0.02;
  const leafH = doorH - 0.03;
  const leafT = 0.045;
  const doorPivot = new THREE.Group();
  doorPivot.name = 'boothDoor';
  doorPivot.position.set(leafW / 2, innerFloorY, doorZ - 0.075);
  const leafGrp = new THREE.Group();
  const lowH = leafH * 0.50;
  const dWinH = leafH * 0.36;
  const topH = leafH - lowH - dWinH;
  leafGrp.add(nm('doorPanelBot', at(rbox(leafW, lowH, leafT, mats.panelWhite, BEVEL_PRESET.plate), -leafW / 2, lowH / 2, leafT / 2)));
  leafGrp.add(nm('doorPanelTop', at(rbox(leafW, topH, leafT, mats.panelWhite, BEVEL_PRESET.plate), -leafW / 2, lowH + dWinH + topH / 2, leafT / 2)));
  const stileW = 0.10;
  leafGrp.add(nm('doorStileL', at(rbox(stileW, dWinH, leafT, mats.panelWhite, BEVEL_PRESET.plate), -leafW + stileW / 2, lowH + dWinH / 2, leafT / 2)));
  leafGrp.add(nm('doorStileR', at(rbox(stileW, dWinH, leafT, mats.panelWhite, BEVEL_PRESET.plate), -stileW / 2, lowH + dWinH / 2, leafT / 2)));
  leafGrp.add(nm('doorHandleOut', at(rbox(0.10, 0.022, 0.042, mats.stainless, { bevel: 0.004 }), -leafW + 0.10, 0.94, -0.022)));
  mergeStaticByMaterial(leafGrp, 'boothDoorLeaf', { recursive: true });
  doorPivot.add(leafGrp);
  doorPivot.add(nm('doorGlass', at(rbox(leafW - stileW * 2, dWinH - 0.01, 0.012, mats.glass, { bevel: 0 }), -leafW / 2, lowH + dWinH / 2, leafT / 2)));
  root.add(doorPivot);

  // 3. Interior oktagonal: meja konsol depan, kursi putar tengah, radio/monitor, lampu plafon
  const intGrp = new THREE.Group();
  intGrp.name = 'boothInterior';
  const deskY = innerFloorY + 0.74;
  intGrp.add(nm('deskTop', at(rbox(0.95, 0.04, 0.42, mats.deskWood, BEVEL_PRESET.plate), 0, deskY, 0.48)));
  for (const sx of [-0.42, 0.42]) {
    intGrp.add(nm('deskLeg', at(rbox(0.038, deskY - innerFloorY - 0.02, 0.34, mats.frameDark, BEVEL_PRESET.plate), sx, innerFloorY + (deskY - innerFloorY - 0.02) / 2, 0.48)));
  }
  intGrp.add(nm('monitorBase', at(rbox(0.16, 0.016, 0.13, mats.darkSteel, BEVEL_PRESET.plate), 0, deskY + 0.028, 0.52)));
  intGrp.add(nm('monitorNeck', at(rbox(0.036, 0.12, 0.028, mats.darkSteel, BEVEL_PRESET.plate), 0, deskY + 0.09, 0.54)));
  intGrp.add(nm('monitorScreen', at(rbox(0.36, 0.22, 0.026, mats.frameDark, BEVEL_PRESET.plate), 0, deskY + 0.22, 0.52)));
  // Kursi petugas di pusat kabin
  intGrp.add(nm('chairBase', at(cyl(0.22, 0.24, 0.03, mats.darkSteel), 0, innerFloorY + 0.015, -0.05)));
  intGrp.add(nm('chairPost', at(cyl(0.028, 0.034, 0.40, mats.darkSteel), 0, innerFloorY + 0.23, -0.05)));
  intGrp.add(nm('chairSeat', at(rbox(0.40, 0.055, 0.38, mats.frameDark, BEVEL_PRESET.rubber), 0, innerFloorY + 0.45, -0.05)));
  intGrp.add(nm('chairBackPost', at(rbox(0.042, 0.32, 0.032, mats.darkSteel, BEVEL_PRESET.plate), 0, innerFloorY + 0.61, -0.24)));
  intGrp.add(nm('chairBack', at(rbox(0.36, 0.30, 0.048, mats.frameDark, BEVEL_PRESET.rubber), 0, innerFloorY + 0.74, -0.22)));
  // Lampu plafon bundar di langit-langit
  intGrp.add(nm('ceilingLampFrame', at(cyl(0.20, 0.20, 0.03, mats.frameDark), 0, roofY - 0.045, 0)));
  intGrp.add(nm('ceilingLampLed', at(cyl(0.16, 0.16, 0.012, mats.ledWhite), 0, roofY - 0.064, 0)));
  mergeStaticByMaterial(intGrp, 'boothInterior', { recursive: true });
  root.add(intGrp);

  // 4. Atap limas oktagonal overhang + fasia warna aksen + 2 horn speaker + papan POS
  const roofGrp = new THREE.Group();
  roofGrp.name = 'roofCanopy';
  const eaveR = 1.38;
  const peakR = 0.44;
  const fasciaH = 0.16;
  const pyramidH = 0.22;

  const soffit = cyl(eaveR - 0.03, eaveR - 0.03, 0.04, mats.panelWhite, facets(8));
  soffit.rotation.y = Math.PI / 8;
  soffit.position.y = roofY - 0.01;
  roofGrp.add(nm('roofSoffit', soffit));

  const fascia = cyl(eaveR, eaveR + 0.01, fasciaH, mats.accent, facets(8));
  fascia.rotation.y = Math.PI / 8;
  fascia.position.y = roofY + fasciaH / 2;
  roofGrp.add(nm('roofFascia', fascia));

  const pyramid = cyl(peakR, eaveR - 0.02, pyramidH, mats.roofLight, facets(8));
  pyramid.rotation.y = Math.PI / 8;
  pyramid.position.y = roofY + fasciaH + pyramidH / 2;
  roofGrp.add(nm('roofPyramid', pyramid));

  const capY = roofY + fasciaH + pyramidH; // 3,16 m
  const capPad = cyl(peakR + 0.02, peakR + 0.02, 0.03, mats.darkSteel, facets(8));
  capPad.rotation.y = Math.PI / 8;
  capPad.position.y = capY + 0.015;
  roofGrp.add(nm('roofCapPad', capPad));

  // 2 Corong pengeras suara (horn speaker) menapak di puncak atap, menghadap ±X
  for (const sx of [-1, 1]) {
    const spk = buildHornSpeaker(mats, sx);
    spk.position.set(sx * 0.19, capY + 0.028, 0);
    roofGrp.add(spk);
  }
  mergeStaticByMaterial(roofGrp, 'roofCanopy', { recursive: true });
  root.add(roofGrp);

  // Papan nomor pos di fasia depan (+Z)
  const eaveApothem = eaveR * COS_OCT; // 1,275 m
  const sign = makeSignPlate(0.92, 0.22, { accentHex, topText: 'POS LALU LINTAS', mainText: postLabel, mats });
  sign.position.set(0, roofY + fasciaH / 2 + 0.01, eaveApothem + 0.018);
  root.add(sign);

  // 5. Lampu rotator kuning amber di puncak atap (R-LOOK-01: emissiveIntensity 0.78)
  const beaconGrp = new THREE.Group();
  beaconGrp.name = 'roofBeacon';
  beaconGrp.position.set(0, capY + 0.03, 0);

  beaconGrp.add(nm('beaconBase', at(cyl(0.095, 0.11, 0.045, mats.darkSteel), 0, 0.0225, 0)));
  // Reflektor berputar di dalam kubah (dikontrol oleh joint signalState)
  const reflectorPivot = new THREE.Group();
  reflectorPivot.name = 'beaconReflector';
  reflectorPivot.position.y = 0.095;
  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xffc107,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.80,
    roughness: 0.20,
    metalness: 0.10,
  });
  bulbMat.userData.noMerge = true;
  reflectorPivot.add(nm('beaconBulb', at(cyl(0.022, 0.022, 0.06, bulbMat), 0, 0, 0)));
  reflectorPivot.add(nm('beaconMirror', at(rbox(0.065, 0.065, 0.018, mats.stainless, { bevel: 0.003 }), 0, 0, -0.028)));
  beaconGrp.add(reflectorPivot);

  // Kubah lensa amber transparan via lathe (r >= 0.001 m)
  const domeMat = new THREE.MeshPhysicalMaterial({
    color: 0xf59e0b,
    emissive: 0xd97706,
    emissiveIntensity: 0.45,
    roughness: 0.12,
    metalness: 0.05,
    transparent: true,
    opacity: 0.62,
  });
  domeMat.userData.noMerge = true;
  const domeProf = [
    [0.001, 0.145],
    [0.048, 0.140],
    [0.078, 0.112],
    [0.088, 0.060],
    [0.090, 0.0],
  ];
  const dome = lathe(domeProf, domeMat);
  dome.position.y = 0.044;
  beaconGrp.add(nm('beaconDome', dome));
  root.add(beaconGrp);

  const setSignal = (v) => {
    reflectorPivot.rotation.y = v * Math.PI * 2;
    const pulse = 0.55 + 0.25 * Math.sin(v * Math.PI * 4);
    bulbMat.emissiveIntensity = pulse;
  };

  return {
    root,
    doorPivot,
    slidingGroup,
    slideBaseX,
    slideMax,
    barrierPivot: null,
    barrierMode: 'none',
    setSignal,
    serviceFrontZ: podApothem + 0.50,
  };
}
