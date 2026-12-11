// Atap pelindung beroverhang 1,10 m + pagar servis atap,
// menara pedestal radar kisi baja + tangga servis,
// antena radar X-band berputar (joint radarSpin),
// antena AIS/VHF/Yagi/GPS & lampu halangan penerbangan merah ICAO (joint obstructionBeacon).
import * as THREE from 'three';
import {
  rbox, cyl, pipeBetween, at, nm, pivot, facets,
  BEVEL_PRESET, mergeStaticByMaterial, mergeStaticUpright,
} from '../../../core/helpers.js';

const B_STEEL = BEVEL_PRESET.steel;
const B_PLATE = BEVEL_PRESET.plate;
const OCT_COS = Math.cos(Math.PI / 8);

function octPrism(rTop, rBot, h, mat) {
  const m = cyl(rTop, rBot, h, mat, facets(8));
  m.geometry.rotateY(Math.PI / 8);
  return m;
}

// 1. Atap beroverhang anti-silau 1,10 m + lis fascia korporat + pagar servis atap.
export function buildCabRoof(cfg, mats) {
  const { cabTopY, towerHeight, cabTopApothem } = cfg;
  const roofApothem = cabTopApothem + 1.10; // 📐 spek §3: overhang 1,10 m anti-silau
  const roofR = roofApothem / OCT_COS;
  const slabH = 0.42;
  const roofDeckY = cabTopY + slabH;

  const roofGrp = new THREE.Group();
  roofGrp.name = 'cabRoof';

  // Pelat atap oktagonal utama + soffit gelap bawah + lis fascia korporat keliling (dipisah vertikal >= 3 cm agar bebas z-fighting)
  const soffitH = 0.06;
  const mainSlabH = slabH - soffitH;
  const fasciaH = slabH - 0.07;
  roofGrp.add(nm('roofSoffit', at(octPrism(roofR - 0.04, roofR - 0.04, soffitH, mats.darkSteel), 0, cabTopY + soffitH / 2, 0)));
  roofGrp.add(nm('roofMainSlab', at(octPrism(roofR, roofR, mainSlabH, mats.concreteDk), 0, cabTopY + soffitH + mainSlabH / 2, 0)));
  roofGrp.add(nm('roofFasciaBand', at(octPrism(roofR + 0.06, roofR + 0.06, fasciaH, mats.accent), 0, cabTopY + 0.04 + fasciaH / 2, 0)));

  // Palka akses servis atap di sisi -Z
  roofGrp.add(nm('roofAccessHatch', at(rbox(1.05, 0.24, 1.05, mats.steel, B_PLATE), 0, roofDeckY + 0.12, -cabTopApothem * 0.42)));
  roofGrp.add(nm('roofHatchLid', at(rbox(1.14, 0.07, 1.14, mats.darkSteel, B_PLATE), 0, roofDeckY + 0.27, -cabTopApothem * 0.42)));

  // Pagar servis atap (mencapai tepat towerHeight)
  const railH = Math.max(0.55, towerHeight - roofDeckY);
  const railR = (roofApothem - 0.18) / OCT_COS;
  const railHolder = new THREE.Group();
  const corners = [];
  for (let i = 0; i < 8; i++) {
    const ang = (i + 0.5) * (Math.PI / 4);
    corners.push(new THREE.Vector3(Math.sin(ang) * railR, roofDeckY, Math.cos(ang) * railR));
  }
  for (let i = 0; i < 8; i++) {
    const a = corners[i];
    const b = corners[(i + 1) % 8];
    railHolder.add(nm(`roofRailPost_${i}`, at(cyl(0.022, 0.022, railH, mats.steel), a.x, roofDeckY + railH / 2, a.z)));
    railHolder.add(pipeBetween(
      new THREE.Vector3(a.x, roofDeckY + railH, a.z),
      new THREE.Vector3(b.x, roofDeckY + railH, b.z),
      0.024, mats.steel, `roofTopRail_${i}`,
    ));
    railHolder.add(pipeBetween(
      new THREE.Vector3(a.x, roofDeckY + railH * 0.52, a.z),
      new THREE.Vector3(b.x, roofDeckY + railH * 0.52, b.z),
      0.018, mats.steel, `roofMidRail_${i}`,
    ));
  }
  mergeStaticUpright(railHolder, roofGrp, 'roofServiceRail');
  mergeStaticByMaterial(roofGrp, 'cabRoof', { recursive: true });

  return { roofGrp, roofDeckY, roofApothem };
}

// 2. Pedestal radar kisi baja + antena radar X-band berputar + antena AIS/VHF/GPS + lampu ICAO.
export function buildRadarAndAntennas(cfg, mats) {
  const { roofDeckY, totalHeight, radarSpan, roofApothem } = cfg;
  const mastSpan = totalHeight - roofDeckY;
  const pedestalH = Math.min(2.85, Math.max(2.25, mastSpan * 0.55)); // 📐 ~2,4–2,8 m

  // --- Menara pedestal radar (rangka kisi baja 4 kaki + platform servis + tangga vertikal) ---
  const pedGrp = new THREE.Group();
  pedGrp.name = 'radarPedestal';

  // Pelat dasar baut di tengah atap
  pedGrp.add(nm('pedestalBasePlate', at(rbox(1.55, 0.14, 1.55, mats.darkSteel, B_STEEL), 0, roofDeckY + 0.07, 0)));

  const bHalf = 0.58;
  const tHalf = 0.36;
  const y0 = roofDeckY + 0.14;
  const yTop = roofDeckY + pedestalH;
  const lattice = new THREE.Group();

  const botPts = [
    new THREE.Vector3(-bHalf, y0, -bHalf),
    new THREE.Vector3(bHalf, y0, -bHalf),
    new THREE.Vector3(bHalf, y0, bHalf),
    new THREE.Vector3(-bHalf, y0, bHalf),
  ];
  const topPts = [
    new THREE.Vector3(-tHalf, yTop, -tHalf),
    new THREE.Vector3(tHalf, yTop, -tHalf),
    new THREE.Vector3(tHalf, yTop, tHalf),
    new THREE.Vector3(-tHalf, yTop, tHalf),
  ];

  // 4 kaki utama + 2 tingkat pengaku silang (X-bracing)
  for (let i = 0; i < 4; i++) {
    lattice.add(pipeBetween(botPts[i], topPts[i], 0.042, mats.steel, `pedestalLeg_${i}`));
    const j = (i + 1) % 4;
    const midA = new THREE.Vector3().lerpVectors(botPts[i], topPts[i], 0.5);
    const midB = new THREE.Vector3().lerpVectors(botPts[j], topPts[j], 0.5);
    lattice.add(pipeBetween(midA, midB, 0.024, mats.steel, `pedestalMidBar_${i}`));
    lattice.add(pipeBetween(botPts[i], midB, 0.020, mats.steel, `pedestalDiagLowA_${i}`));
    lattice.add(pipeBetween(botPts[j], midA, 0.020, mats.steel, `pedestalDiagLowB_${i}`));
    lattice.add(pipeBetween(midA, topPts[j], 0.020, mats.steel, `pedestalDiagHiA_${i}`));
    lattice.add(pipeBetween(midB, topPts[i], 0.020, mats.steel, `pedestalDiagHiB_${i}`));
  }

  // Platform servis kisi baja dekat puncak pedestal
  const platY = yTop - 0.55;
  pedGrp.add(nm('pedestalPlatform', at(rbox(1.50, 0.08, 1.50, mats.grating, B_PLATE), 0, platY, 0)));
  pedGrp.add(nm('pedestalTopPlate', at(cyl(0.46, 0.50, 0.12, mats.darkSteel), 0, yTop - 0.06, 0)));

  // Tangga vertikal servis di sisi -Z pedestal
  const ladZ = -bHalf - 0.12;
  lattice.add(pipeBetween(new THREE.Vector3(-0.20, y0, ladZ), new THREE.Vector3(-0.20, platY + 0.65, ladZ), 0.018, mats.steel, 'pedLadderRailL'));
  lattice.add(pipeBetween(new THREE.Vector3(0.20, y0, ladZ), new THREE.Vector3(0.20, platY + 0.65, ladZ), 0.018, mats.steel, 'pedLadderRailR'));
  const rungs = Math.floor((platY - y0) / 0.30);
  for (let r = 1; r <= rungs; r++) {
    const ry = y0 + r * 0.30;
    lattice.add(pipeBetween(new THREE.Vector3(-0.20, ry, ladZ), new THREE.Vector3(0.20, ry, ladZ), 0.012, mats.steel, `pedLadderRung_${r}`));
  }

  mergeStaticUpright(lattice, pedGrp, 'radarPedestalLattice');
  mergeStaticByMaterial(pedGrp, 'radarPedestal', { recursive: true });

  // --- Antena radar X-band besar berputar (joint radarSpin, sumbu Y di puncak pedestal) ---
  const radarGrp = new THREE.Group();
  radarGrp.name = 'xBandRadar';
  const radarPivot = pivot('xBandRadarPivot', 0, yTop, 0);

  // Rumah motor pemutar (turning unit) statis di puncak pedestal
  radarGrp.add(nm('radarTurningUnit', at(rbox(0.62, 0.44, 0.56, mats.radarWhite, B_STEEL), 0, yTop + 0.22, 0)));
  radarGrp.add(nm('radarNeckHub', at(cyl(0.16, 0.20, 0.22, mats.darkSteel), 0, yTop + 0.52, 0)));

  // Batang slotted waveguide besar (3,6 / 4,0 / 4,4 m) yang berputar
  const barY = 0.72; // relatif terhadap radarPivot (yTop)
  const spinBody = new THREE.Group();
  spinBody.name = 'xBandWaveguideAssembly';
  const tipW = 0.24;
  const centerW = radarSpan - tipW * 2;
  spinBody.add(nm('radarRotorCollar', at(cyl(0.18, 0.18, 0.18, mats.darkSteel), 0, barY - 0.14, 0)));
  spinBody.add(nm('radarWaveguideMain', at(rbox(centerW, 0.22, 0.26, mats.radarWhite, B_STEEL), 0, barY, 0)));
  // Pelat celah radiasi gelap di sisi depan waveguide
  spinBody.add(nm('radarApertureSlot', at(rbox(centerW - 0.16, 0.12, 0.04, mats.darkSteel, B_PLATE), 0, barY, 0.13)));
  // Aksen oranye visibilitas tinggi di kedua ujung antena (step 1,5 cm agar tidak koplanar dengan badan utama)
  for (const sx of [-1, 1]) {
    spinBody.add(nm(`radarTip_${sx > 0 ? 'R' : 'L'}`, at(
      rbox(tipW, 0.19, 0.22, mats.radarOrange, B_STEEL),
      sx * (centerW / 2 + tipW / 2 - 0.01),
      barY,
      0,
    )));
  }
  mergeStaticByMaterial(spinBody, 'xBandWaveguideAssembly', { recursive: true });
  radarPivot.add(spinBody);
  radarGrp.add(radarPivot);

  // --- Antena AIS, VHF, Yagi, GPS & tiang penangkal petir + lampu halangan ICAO ---
  // Semua ditempatkan di luar radius sapuan radar (radarSpan/2 + >= 1,15 m) agar bebas benturan (R-COLL-02).
  const antGrp = new THREE.Group();
  antGrp.name = 'aisVhfAntennas';
  const safeR = Math.min(roofApothem - 0.65, radarSpan / 2 + 1.25);

  // Tiang utama penangkal petir & lampu halangan penerbangan di sisi -Z (puncak tepat totalHeight)
  const mainMastZ = -safeR;
  const beaconY = totalHeight - 0.22;
  const mainMastH = beaconY - roofDeckY;
  antGrp.add(nm('mainAntennaMast', at(cyl(0.055, 0.095, mainMastH, mats.steel), 0, roofDeckY + mainMastH / 2, mainMastZ)));
  antGrp.add(nm('mainMastFlange', at(cyl(0.22, 0.22, 0.08, mats.darkSteel), 0, roofDeckY + 0.04, mainMastZ)));
  // Palang atas dudukan lampu halangan ganda ICAO
  antGrp.add(nm('beaconCrossbar', at(rbox(0.56, 0.05, 0.06, mats.darkSteel, B_PLATE), 0, beaconY - 0.06, mainMastZ)));
  // Batang penangkal petir di tengah palang (puncak tepat totalHeight)
  antGrp.add(nm('lightningRod', at(cyl(0.008, 0.016, 0.28, mats.steel), 0, totalHeight - 0.14, mainMastZ)));

  // 2 tiang antena AIS & VHF vertikal ramping di sisi +X dan -X atap
  for (const sx of [-1, 1]) {
    const ax = sx * safeR;
    const poleH = 2.60;
    antGrp.add(nm(`vhfMastBase_${sx > 0 ? 'R' : 'L'}`, at(cyl(0.036, 0.052, poleH, mats.steel), ax, roofDeckY + poleH / 2, -0.35)));
    antGrp.add(nm(`vhfWhip_${sx > 0 ? 'R' : 'L'}`, at(cyl(0.010, 0.016, 1.85, mats.radarWhite), ax, roofDeckY + poleH + 0.90, -0.35)));
  }

  // 1 antena directional Yagi pada tiang sisi +X menghadap alur laut (+Z)
  const yagiY = roofDeckY + 2.15;
  const yagiX = safeR;
  antGrp.add(nm('yagiBoom', at(rbox(0.035, 0.035, 1.15, mats.steel, B_PLATE), yagiX, yagiY, 0.22)));
  for (let e = 0; e < 4; e++) {
    const ez = -0.18 + e * 0.28;
    const ew = 0.62 - e * 0.08;
    antGrp.add(nm(`yagiElem_${e}`, at(rbox(ew, 0.02, 0.02, mats.steel, B_PLATE), yagiX, yagiY, ez)));
  }

  // 1 kubah satelit/GPS maritim putih di sisi -X depan
  const domeX = -safeR * 0.85;
  const domeZ = 0.95;
  antGrp.add(nm('gpsDomePedestal', at(cyl(0.14, 0.18, 0.55, mats.steel), domeX, roofDeckY + 0.275, domeZ)));
  const domeGeo = new THREE.SphereGeometry(0.32, 32, 18);
  const domeMesh = new THREE.Mesh(domeGeo, mats.radarWhite);
  domeMesh.castShadow = true;
  domeMesh.receiveShadow = true;
  antGrp.add(nm('gpsSatcomDome', at(domeMesh, domeX, roofDeckY + 0.68, domeZ)));

  mergeStaticByMaterial(antGrp, 'aisVhfAntennas', { recursive: true });

  // --- Lampu halangan penerbangan merah ganda ICAO di puncak tertinggi (joint obstructionBeacon) ---
  const beaconGrp = new THREE.Group();
  beaconGrp.name = 'obstructionLight';
  for (const sx of [-1, 1]) {
    const bx = sx * 0.22;
    beaconGrp.add(nm(`beaconBase_${sx > 0 ? 'R' : 'L'}`, at(cyl(0.06, 0.068, 0.08, mats.darkSteel), bx, beaconY, mainMastZ)));
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.072, 20, 14), mats.beaconRed);
    globe.castShadow = false;
    beaconGrp.add(nm(`beaconGlobe_${sx > 0 ? 'R' : 'L'}`, at(globe, bx, beaconY + 0.09, mainMastZ)));
  }

  return { pedGrp, radarGrp, radarPivot, antGrp, beaconGrp };
}
