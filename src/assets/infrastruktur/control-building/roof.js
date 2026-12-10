// Atap pelindung beroverhang miring 4° ke belakang (-Z), balok konsol penopang,
// peralatan atap (antena VHF, CCTV, penangkal petir, lampu puncak), dan lampu fasad + papan nama.
import * as THREE from 'three';
import {
  rbox, cyl, pipeBetween, ibeam, at, nm, BEVEL_PRESET,
  canvasTexture, decal, mergeStaticByMaterial, mergeStaticUpright,
} from '../../../core/helpers.js';

const B_STEEL = BEVEL_PRESET.steel;
const B_PLATE = BEVEL_PRESET.plate;
const ROOF_SLOPE_RAD = (4 * Math.PI) / 180; // 📐 spek §3: atap miring 4° ke belakang (-Z)

// Hitung elevasi permukaan atas pelat atap pada koordinat z tertentu.
export function roofDeckTopY(cfg, z) {
  const { depth, roofBaseY, overhangZ } = cfg;
  const zFront = depth / 2 + overhangZ;
  const zBack = -(depth / 2 + overhangZ * 0.85);
  const zMid = (zFront + zBack) * 0.5;
  const deckSpan = zFront - zBack;
  const drop = deckSpan * Math.tan(ROOF_SLOPE_RAD);
  // Tepi belakang (-Z) duduk rapi di atas roofBaseY + 0.16; tepi depan (+Z) naik +drop
  const yMid = roofBaseY + 0.16 + drop * 0.5;
  return yMid + (z - zMid) * Math.tan(ROOF_SLOPE_RAD);
}

// 1. Atap pelindung beroverhang + fascia korporat + balok konsol penopang + talang hujan.
export function buildRoofCanopy(cfg, mats) {
  const { width, depth, roofBaseY, overhangZ } = cfg;
  const halfW = width / 2;
  const halfD = depth / 2;

  const sideOver = 0.50;
  const roofW = width + sideOver * 2;
  const zFront = halfD + overhangZ;
  const zBack = -(halfD + overhangZ * 0.85);
  const roofD = zFront - zBack;
  const zMid = (zFront + zBack) * 0.5;
  const yMid = roofDeckTopY(cfg, zMid);
  const roofLen = roofD / Math.cos(ROOF_SLOPE_RAD);

  const canopyGrp = new THREE.Group();
  canopyGrp.name = 'roofCanopy';

  // Pelat atap & fascia miring 4° (rotasi X negatif = sisi +Z lebih tinggi, sisi -Z lebih rendah)
  const deckHolder = new THREE.Group();
  deckHolder.position.set(0, yMid, zMid);
  deckHolder.rotation.x = -ROOF_SLOPE_RAD;

  const deckThick = 0.14;
  const roofDeck = rbox(roofW - 0.08, deckThick, roofLen - 0.08, mats.steel, B_STEEL);
  deckHolder.add(nm('roofMetalDeck', at(roofDeck, 0, -deckThick / 2, 0)));

  // Lis fascia korporat keliling 4 sisi
  const fasciaH = 0.28;
  const fasciaT = 0.09;
  deckHolder.add(nm('fasciaFront', at(rbox(roofW, fasciaH, fasciaT, mats.accent, B_STEEL), 0, -fasciaH / 2 + 0.04, roofLen / 2 - fasciaT / 2)));
  deckHolder.add(nm('fasciaBack', at(rbox(roofW, fasciaH, fasciaT, mats.accent, B_STEEL), 0, -fasciaH / 2 + 0.04, -roofLen / 2 + fasciaT / 2)));
  for (const sx of [-1, 1]) {
    deckHolder.add(nm(`fasciaSide${sx > 0 ? 'R' : 'L'}`, at(
      rbox(fasciaT, fasciaH, roofLen - fasciaT * 2, mats.accent, B_STEEL),
      sx * (roofW / 2 - fasciaT / 2),
      -fasciaH / 2 + 0.04,
      0,
    )));
  }

  // Lis pelindung puncak parapet tipis (coping) di atas fascia
  deckHolder.add(nm('roofCopingFront', at(rbox(roofW + 0.04, 0.04, 0.12, mats.darkSteel, B_PLATE), 0, 0.06, roofLen / 2 - 0.04)));
  deckHolder.add(nm('roofCopingBack', at(rbox(roofW + 0.04, 0.04, 0.12, mats.darkSteel, B_PLATE), 0, 0.06, -roofLen / 2 + 0.04)));

  // Plafon bawah overhang (soffit) gelap
  const soffit = rbox(roofW - 0.18, 0.04, roofLen - 0.18, mats.darkSteel, { bevel: 0 });
  deckHolder.add(nm('roofSoffit', at(soffit, 0, -deckThick - 0.02, 0)));

  // Rusuk pengaku atap (standing seam ribs)
  const ribCount = Math.max(5, Math.round(roofW / 1.8));
  for (let i = 0; i <= ribCount; i++) {
    const rx = -(roofW - 0.4) / 2 + ((roofW - 0.4) * i) / ribCount;
    const rib = rbox(0.04, 0.04, roofLen - 0.24, mats.steel, { bevel: 0.005, seg: 1 });
    deckHolder.add(nm(`roofRib${i}`, at(rib, rx, 0.02, 0)));
  }

  // Talang hujan di tepi belakang (-Z)
  const gutter = rbox(roofW + 0.04, 0.11, 0.12, mats.darkSteel, B_PLATE);
  deckHolder.add(nm('rearRainGutter', at(gutter, 0, -fasciaH + 0.02, -roofLen / 2 - 0.05)));

  mergeStaticUpright(deckHolder, canopyGrp, 'roofDeck');

  // Dinding pengisi spandrel segitiga antara dinding atas tegak & pelat atap miring
  const spandrelSub = new THREE.Group();
  const beamCount = width >= 15 ? 5 : width >= 11 ? 4 : 3;
  for (let i = 0; i < beamCount; i++) {
    const bx = -(width - 0.8) / 2 + ((width - 0.8) * i) / (beamCount - 1);
    // Balok konsol penopang overhang depan (+Z) & belakang (-Z)
    for (const sz of [1, -1]) {
      const zStart = sz * (halfD - 0.12);
      const zEnd = sz * (halfD + (sz > 0 ? overhangZ : overhangZ * 0.85) - 0.12);
      const yAtWall = roofDeckTopY(cfg, zStart) - 0.18;
      const yAtTip = roofDeckTopY(cfg, zEnd) - 0.18;
      const bLen = Math.hypot(zEnd - zStart, yAtTip - yAtWall);
      const beam = ibeam(0.11, 0.16, bLen, mats.darkSteel, { axis: 'z' });
      beam.position.set(bx, (yAtWall + yAtTip) * 0.5, (zStart + zEnd) * 0.5);
      beam.rotation.x = -ROOF_SLOPE_RAD;
      spandrelSub.add(nm(`overhangBeam${sz > 0 ? 'F' : 'B'}_${i}`, beam));

      // Penopang siku diagonal bawah balok konsol (menempel ke kolom atas)
      const pA = new THREE.Vector3(bx, roofBaseY - 0.12, sz * (halfD - 0.04));
      const pB = new THREE.Vector3(bx, (yAtWall + yAtTip) * 0.5 - 0.06, (zStart + zEnd) * 0.5);
      spandrelSub.add(pipeBetween(pA, pB, 0.032, mats.darkSteel, `overhangBrace${sz > 0 ? 'F' : 'B'}_${i}`));
    }
  }

  // Pipa talang vertikal (downspout) di dua sudut belakang (-Z) turun ke plinth
  for (const sx of [-1, 1]) {
    const dx = sx * (halfW + 0.14);
    const dz = -halfD - 0.06;
    const yTop = roofDeckTopY(cfg, zBack) - 0.24;
    const downspout = pipeBetween(
      new THREE.Vector3(dx, cfg.plinthH + 0.05, dz),
      new THREE.Vector3(dx, yTop, dz),
      0.045,
      mats.darkSteel,
      `rainDownspout${sx > 0 ? 'R' : 'L'}`,
    );
    spandrelSub.add(downspout);
    // Siku sambungan dari talang ke pipa tegak
    spandrelSub.add(pipeBetween(
      new THREE.Vector3(dx, yTop, zBack - 0.04),
      new THREE.Vector3(dx, yTop, dz),
      0.045,
      mats.darkSteel,
      `rainElbow${sx > 0 ? 'R' : 'L'}`,
    ));
  }

  mergeStaticUpright(spandrelSub, canopyGrp, 'roofSupports');
  return canopyGrp;
}

// 2. Peralatan atap: antena VHF/AIS, CCTV dome, penangkal petir, lampu puncak, palka servis.
export function buildRoofEquipment(cfg, mats) {
  const { width, depth } = cfg;
  const equipGrp = new THREE.Group();
  equipGrp.name = 'roofEquipment';

  // Tiang antena VHF & AIS maritim di sisi kanan depan atap
  const mastX = width * 0.28;
  const mastZ = depth * 0.15;
  const mastY0 = roofDeckTopY(cfg, mastZ) - 0.02;
  const mastH = 1.95;

  const mastBase = rbox(0.32, 0.06, 0.32, mats.darkSteel, B_PLATE);
  equipGrp.add(nm('antennaBasePlate', at(mastBase, mastX, mastY0 + 0.03, mastZ)));
  const mastPole = cyl(0.035, 0.045, mastH, mats.steel);
  equipGrp.add(nm('vhfAntennaMast', at(mastPole, mastX, mastY0 + mastH / 2, mastZ)));

  // Palang silang & elemen antena dipole
  const crossBar = rbox(0.82, 0.03, 0.03, mats.steel, { bevel: 0.004, seg: 1 });
  equipGrp.add(nm('vhfCrossBar', at(crossBar, mastX, mastY0 + mastH * 0.72, mastZ)));
  for (const sx of [-1, 1]) {
    const whip = cyl(0.008, 0.014, 0.85, mats.steel);
    equipGrp.add(nm(`vhfWhip${sx > 0 ? 'R' : 'L'}`, at(whip, mastX + sx * 0.36, mastY0 + mastH * 0.72 + 0.38, mastZ)));
  }

  // Lampu halangan penerbangan puncak tiang (obstruction beacon merah)
  const beaconBase = cyl(0.055, 0.06, 0.08, mats.darkSteel);
  equipGrp.add(nm('beaconSocket', at(beaconBase, mastX, mastY0 + mastH + 0.04, mastZ)));
  const beaconDome = cyl(0.045, 0.048, 0.09, mats.beaconRed);
  equipGrp.add(nm('beaconRedLens', at(beaconDome, mastX, mastY0 + mastH + 0.12, mastZ)));

  // Penangkal petir di sisi kiri belakang atap
  const rodX = -width * 0.30;
  const rodZ = -depth * 0.18;
  const rodY0 = roofDeckTopY(cfg, rodZ) - 0.02;
  const rodBase = rbox(0.24, 0.05, 0.24, mats.darkSteel, B_PLATE);
  equipGrp.add(nm('lightningBase', at(rodBase, rodX, rodY0 + 0.025, rodZ)));
  const rodPole = cyl(0.012, 0.024, 1.55, mats.steel);
  equipGrp.add(nm('lightningRod', at(rodPole, rodX, rodY0 + 0.78, rodZ)));
  const rodTip = cyl(0.003, 0.016, 0.28, mats.copper);
  equipGrp.add(nm('lightningTip', at(rodTip, rodX, rodY0 + 1.68, rodZ)));

  // Kubah kamera CCTV pengawas dermaga (+Z sudut atap)
  const cctvX = -width * 0.36;
  const cctvZ = depth / 2 + cfg.overhangZ - 0.28;
  const cctvY = roofDeckTopY(cfg, cctvZ) - 0.20;
  const cctvArm = rbox(0.06, 0.24, 0.06, mats.darkSteel, B_PLATE);
  equipGrp.add(nm('cctvMountArm', at(cctvArm, cctvX, cctvY - 0.10, cctvZ)));
  const cctvCap = cyl(0.10, 0.11, 0.08, mats.steel);
  equipGrp.add(nm('cctvHousing', at(cctvCap, cctvX, cctvY - 0.24, cctvZ)));
  const cctvDome = new THREE.Mesh(new THREE.SphereGeometry(0.095, 16, 10, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5), mats.darkSteel);
  equipGrp.add(nm('cctvDome', at(cctvDome, cctvX, cctvY - 0.26, cctvZ)));

  // Palka akses perawatan atap & unit ventilasi exhaust
  const hatchZ = -depth * 0.10;
  const hatchY = roofDeckTopY(cfg, hatchZ);
  const hatch = rbox(0.95, 0.18, 0.95, mats.darkSteel, B_PLATE);
  hatch.rotation.x = -ROOF_SLOPE_RAD;
  equipGrp.add(nm('roofAccessHatch', at(hatch, 0, hatchY + 0.08, hatchZ)));

  const finalGrp = new THREE.Group();
  finalGrp.name = 'roofEquipment';
  mergeStaticUpright(equipGrp, finalGrp, 'roofEquipment');
  return finalGrp;
}

// 3. Lampu fasad LED (4 titik) & papan nama 'CONTROL ROOM'.
export function buildFacadeLighting(cfg, mats) {
  const { width, depth, slabY, slabH } = cfg;
  const halfD = depth / 2;
  const lightGrp = new THREE.Group();
  lightGrp.name = 'facadeLighting';

  const sconceY = slabY + slabH * 0.5;
  const sconceOffsetX = width * 0.34;
  for (const sz of [1, -1]) {
    for (const sx of [-1, 1]) {
      const fx = sx * sconceOffsetX;
      const fz = sz * (halfD + 0.12);
      const body = rbox(0.36, 0.12, 0.08, mats.darkSteel, { bevel: 0.006, seg: 1 });
      lightGrp.add(nm(`facadeLampBody_${sz > 0 ? 'F' : 'B'}_${sx > 0 ? 'R' : 'L'}`, at(body, fx, sconceY, fz)));
      const lens = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.06, 0.02), mats.facadeLightEmissive);
      lightGrp.add(nm(`facadeLampLens_${sz > 0 ? 'F' : 'B'}_${sx > 0 ? 'R' : 'L'}`, at(lens, fx, sconceY, fz + sz * 0.04)));
    }
  }

  // Papan nama CONTROL ROOM pada sabuk lantai 2 sisi depan (+Z)
  const signW = Math.min(3.4, width * 0.30);
  const signH = 0.42;
  const signY = slabY + slabH * 0.5;
  const signZ = halfD + 0.14;
  const signBoard = rbox(signW, signH, 0.06, mats.darkSteel, B_PLATE);
  lightGrp.add(nm('controlRoomSignBoard', at(signBoard, 0, signY, signZ)));

  mergeStaticByMaterial(lightGrp, 'facadeLighting', { recursive: true });

  if (typeof document !== 'undefined') {
    const tex = canvasTexture(512, 96, (ctx, w, h) => {
      ctx.fillStyle = '#1b2430';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#f2b705';
      ctx.lineWidth = 6;
      ctx.strokeRect(4, 4, w - 8, h - 8);
      ctx.fillStyle = '#f4f7fa';
      ctx.font = 'bold 46px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('CONTROL ROOM', w / 2, h / 2 + 2);
    });
    const plate = decal(signW - 0.08, signH - 0.08, tex, { transparent: false });
    lightGrp.add(nm('controlRoomSignText', at(plate, 0, signY, signZ + 0.036)));
  }

  return lightGrp;
}
