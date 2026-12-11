// Bangunan atas kapal pandu (PB): rumah kemudi aerodinamis (kaca depan miring 22° bukaan fisik),
// konsol & kursi pandu interior, 3 wiper, pintu kedap buritan (joint), lampu sorot (joint),
// tiang radar miring 18° + scanner berputar (joint), lampu COLREG Rule 29 (Putih di atas Merah),
// liferaft, pelampung, kisi udara mesin, dan tulisan PILOT di atap.
import * as THREE from 'three';
import { cyl, rbox, extrude, at, nm, pipeBetween, canvasTexture } from '../../../core/helpers.js';
import { deckAt } from './hull-form.js';
import { deckSurfaceY } from './deck.js';

const DEG = Math.PI / 180;

// Tulisan PILOT di atap rumah kemudi (terbaca dari anjungan kapal besar saat merapat)
function buildRoofPilotSign(xCenter, yRoof, signL, signW, col) {
  if (typeof document === 'undefined') return null;
  const tex = canvasTexture(512, 220, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = col.signRoof;
    ctx.font = '900 154px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('PILOT', w / 2, h / 2 + 6);
  });
  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    transparent: true,
    roughness: 0.48,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    depthWrite: false,
  });
  const m = nm('pilotSignRoof', new THREE.Mesh(new THREE.PlaneGeometry(signL, signW), mat));
  m.rotation.x = -Math.PI / 2;
  at(m, xCenter, yRoof + 0.015, 0);
  m.receiveShadow = true;
  return m;
}

// Interior rumah kemudi: konsol kemudi depan, setir, 2 layar radar, tuas gas, 3 kursi suspensi, rel pegangan atap
function buildInterior(x0, x1, yFloor, yHead, hw, mats) {
  const g = new THREE.Group();
  g.name = 'wheelhouseInterior';

  const conW = hw * 1.68;
  g.add(at(nm('helmConsole', rbox(0.58, 0.88, conW, mats.darkSteel, { bevel: 0.012, seg: 1 })), x1 - 0.56, yFloor + 0.44, 0));

  const dash = nm('helmDash', rbox(0.36, 0.24, conW * 0.92, mats.black, { bevel: 0.008, seg: 1 }));
  at(dash, x1 - 0.46, yFloor + 0.92, 0).rotation.z = -24 * DEG;
  g.add(dash);

  for (const dz of [-0.38, 0.38]) {
    const scr = nm('helmScreen', rbox(0.03, 0.19, 0.30, mats.screen, { bevel: 0.003, seg: 1 }));
    at(scr, x1 - 0.56, yFloor + 0.96, dz).rotation.z = -24 * DEG;
    g.add(scr);
  }
  // Tuas gas mesin kembar di tengah konsol
  for (const dz of [-0.04, 0.04]) {
    g.add(pipeBetween(new THREE.Vector3(x1 - 0.55, yFloor + 0.90, dz), new THREE.Vector3(x1 - 0.62, yFloor + 1.07, dz), 0.009, mats.steel, 'throttleLever', 6));
    g.add(at(nm('throttleKnob', cyl(0.018, 0.018, 0.03, mats.black, 8)), x1 - 0.62, yFloor + 1.08, dz));
  }

  // Roda kemudi berjari (sisi kanan/starboard)
  const wheel = nm('helmWheel', new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.018, 8, 20), mats.black));
  wheel.rotation.set(18 * DEG, Math.PI / 2, 0);
  g.add(at(wheel, x1 - 0.88, yFloor + 0.96, 0.38));
  g.add(at(nm('helmHub', cyl(0.04, 0.045, 0.08, mats.darkSteel, 10)), x1 - 0.85, yFloor + 0.96, 0.38));

  // 3 kursi suspensi peredam kejut (nahkoda + 2 pandu)
  const seats = [[x1 - 1.44, 0.44], [x1 - 1.44, -0.48], [x0 + 1.15, -0.52]];
  for (const [sx, sz] of seats) {
    g.add(at(nm('seatPedestal', cyl(0.065, 0.11, 0.46, mats.darkSteel, 10)), sx, yFloor + 0.23, sz));
    g.add(at(nm('seatSpring', cyl(0.085, 0.085, 0.16, mats.rubber, 10)), sx, yFloor + 0.30, sz));
    g.add(at(nm('seatCushion', rbox(0.46, 0.10, 0.46, mats.black, { bevel: 0.02, seg: 1 })), sx, yFloor + 0.50, sz));
    const back = nm('seatBackrest', rbox(0.10, 0.64, 0.44, mats.black, { bevel: 0.02, seg: 1 }));
    at(back, sx - 0.20, yFloor + 0.85, sz).rotation.z = 10 * DEG;
    g.add(back);
    for (const sgn of [-1, 1]) {
      g.add(at(nm('seatArmrest', rbox(0.32, 0.04, 0.05, mats.black, { bevel: 0.008, seg: 1 })), sx - 0.04, yFloor + 0.68, sz + sgn * 0.24));
    }
  }

  // Rel pegangan langit-langit (overhead grab rail) untuk stabilitas kru di ombak
  const yRail = yHead + 0.04;
  for (const sgn of [-1, 1]) {
    const zr = sgn * 0.36;
    g.add(pipeBetween(new THREE.Vector3(x0 + 0.35, yRail, zr), new THREE.Vector3(x1 - 0.95, yRail, zr), 0.015, mats.steel, 'overheadGrabRail', 8));
    for (const rx of [x0 + 0.45, x1 - 1.05]) {
      g.add(pipeBetween(new THREE.Vector3(rx, yRail, zr), new THREE.Vector3(rx, yRail + 0.16, zr), 0.013, mats.steel, 'overheadGrabPost', 6));
    }
  }
  return g;
}

// Pintu kedap buritan (joint: cabinDoor 0..100°, engsel di tepi kanan +Z membuka keluar ke -X)
function buildCabinDoor(x0, yFloor, doorW, doorH, mats) {
  const piv = new THREE.Group();
  piv.name = 'cabinDoorPivot';
  piv.position.set(x0 - 0.02, yFloor, doorW * 0.5);

  const leaf = nm('cabinDoorLeaf', rbox(0.065, doorH, doorW, mats.house, { bevel: 0.012, seg: 1 }));
  at(leaf, 0, doorH * 0.5, -doorW * 0.5);
  piv.add(leaf);

  // Bingkai & kaca intip di bagian atas pintu
  const winW = doorW * 0.56;
  const winH = doorH * 0.34;
  const frame = nm('cabinDoorWindowFrame', rbox(0.08, winH + 0.05, winW + 0.05, mats.darkSteel, { bevel: 0.008, seg: 1 }));
  at(frame, 0, doorH * 0.72, -doorW * 0.5);
  piv.add(frame);

  const glass = nm('cabinDoorGlass', rbox(0.086, winH, winW, mats.glass, { bevel: 0.002, seg: 1 }));
  at(glass, 0, doorH * 0.72, -doorW * 0.5);
  piv.add(glass);

  // Tuas pengunci & pegangan
  const handle = nm('cabinDoorHandle', rbox(0.08, 0.035, 0.14, mats.steel, { bevel: 0.006, seg: 1 }));
  at(handle, -0.05, doorH * 0.48, -doorW + 0.12);
  piv.add(handle);

  // 2 engsel tabung di sisi pivot (z = 0)
  for (const hy of [doorH * 0.22, doorH * 0.78]) {
    const hinge = nm('cabinDoorHinge', cyl(0.016, 0.016, 0.09, mats.steel, 10));
    at(hinge, -0.02, hy, 0);
    piv.add(hinge);
  }

  return piv;
}

// Lampu sorot pandu di atap depan (joint: searchlightPan -120°..+120° sumbu Y)
function buildSearchlight(xPos, yRoof, mats) {
  const piv = new THREE.Group();
  piv.name = 'searchlightPivot';
  piv.position.set(xPos, yRoof, 0);
  piv.add(at(nm('searchlightBase', cyl(0.08, 0.10, 0.14, mats.house, 14)), 0, 0.07, 0));
  piv.add(at(nm('searchlightYoke', rbox(0.05, 0.03, 0.26, mats.steel, { bevel: 0.005, seg: 1 })), 0, 0.15, 0));
  for (const sgn of [-1, 1]) {
    piv.add(at(nm('searchlightYokeArm', rbox(0.045, 0.20, 0.025, mats.steel, { bevel: 0.005, seg: 1 })), 0, 0.24, sgn * 0.12));
  }
  const head = nm('searchlightHousing', cyl(0.105, 0.09, 0.24, mats.house, 18));
  head.rotation.z = -Math.PI / 2;
  piv.add(at(head, 0.01, 0.30, 0));
  const lens = nm('searchlightLens', cyl(0.092, 0.092, 0.025, mats.lensSearch, 18));
  lens.rotation.z = -Math.PI / 2;
  piv.add(at(lens, 0.13, 0.30, 0));
  return piv;
}

// Tiang radar miring 18° + lampu COLREG Rule 29 (Putih di atas Merah) + antena + radarScanner
function buildRadarMast(xBase, yRoof, targetTopY, spec, mats) {
  const g = new THREE.Group();
  g.name = 'radarMast';

  const mastH = Math.max(1.35, targetTopY - yRoof - 0.26);
  const rake = 18 * DEG; // 📐 tiang radar miring 18° ke belakang (spek §3)
  const dxTop = -mastH * Math.tan(rake);
  const halfSpan = 0.44 * spec.k;
  const rMain = 0.042 * spec.k;

  // 2 kaki A-frame miring ke belakang dari atap menuju puncak platform radar
  const topLeft = new THREE.Vector3(xBase + dxTop, yRoof + mastH, -0.14);
  const topRight = new THREE.Vector3(xBase + dxTop, yRoof + mastH, 0.14);
  g.add(pipeBetween(new THREE.Vector3(xBase, yRoof - 0.02, -halfSpan), topLeft, rMain, mats.house, 'mastLegPort', 12));
  g.add(pipeBetween(new THREE.Vector3(xBase, yRoof - 0.02, halfSpan), topRight, rMain, mats.house, 'mastLegStbd', 12));

  // Penyangga belakang (backstay)
  g.add(pipeBetween(
    new THREE.Vector3(xBase - 0.55 * spec.k, yRoof - 0.02, 0),
    new THREE.Vector3(xBase + dxTop * 0.72, yRoof + mastH * 0.72, 0),
    rMain * 0.72, mats.house, 'mastBackstay', 10,
  ));

  // Pelat platform puncak tiang
  const xTop = xBase + dxTop;
  const yTop = yRoof + mastH;
  const cap = nm('mastPlatform', rbox(0.36, 0.045, 0.42, mats.house, { bevel: 0.008, seg: 1 }));
  at(cap, xTop, yTop, 0);
  g.add(cap);

  // Palang lampu (yardarm) di 68% tinggi tiang
  const yYard = yRoof + mastH * 0.68;
  const xYard = xBase + dxTop * 0.68;
  const yardW = 1.35 * spec.k;
  g.add(pipeBetween(
    new THREE.Vector3(xYard, yYard, -yardW * 0.5),
    new THREE.Vector3(xYard, yYard, yardW * 0.5),
    0.022, mats.house, 'mastYard', 10,
  ));

  // Antena VHF (2 batang tipis putih), kubah GPS, & klakson udara di yardarm
  for (const sgn of [-1, 1]) {
    g.add(at(nm('vhfAntenna', cyl(0.007, 0.012, 1.05, mats.house, 8)), xYard, yYard + 0.52, sgn * (yardW * 0.46)));
  }
  g.add(at(nm('gpsDome', cyl(0.065, 0.055, 0.075, mats.house, 14)), xYard + 0.06, yYard + 0.05, 0.28 * spec.k));
  const horn = nm('marineHorn', cyl(0.052, 0.020, 0.26, mats.steel, 12));
  horn.rotation.z = -Math.PI / 2;
  g.add(at(horn, xYard + 0.10, yYard + 0.06, -0.26 * spec.k));

  // Tiang vertikal lampu identitas pandu COLREG Rule 29: PUTIH di atas MERAH (White over Red)
  const xLight = xTop - 0.14;
  const lightPoleH = 0.78;
  g.add(pipeBetween(new THREE.Vector3(xLight, yTop, 0), new THREE.Vector3(xLight, yTop + lightPoleH, 0), 0.018, mats.steel, 'pilotLightPole', 10));
  g.add(at(nm('pilotLightRedBase', cyl(0.055, 0.055, 0.04, mats.black, 12)), xLight, yTop + 0.28, 0));
  g.add(at(nm('pilotLightRed', cyl(0.048, 0.048, 0.095, mats.lensRed, 14)), xLight, yTop + 0.35, 0));
  g.add(at(nm('pilotLightWhiteBase', cyl(0.055, 0.055, 0.04, mats.black, 12)), xLight, yTop + 0.62, 0));
  g.add(at(nm('pilotLightWhite', cyl(0.048, 0.048, 0.095, mats.lensWhite, 14)), xLight, yTop + 0.69, 0));

  // Gearbox radar statis & scanner radar terbuka (open array 1,2 m, joint: radarSpin)
  g.add(at(nm('radarGearbox', rbox(0.24, 0.14, 0.24, mats.house, { bevel: 0.012, seg: 1 })), xTop + 0.05, yTop + 0.09, 0));
  const scanner = new THREE.Group();
  scanner.name = 'radarScanner';
  scanner.position.set(xTop + 0.05, yTop + 0.20, 0);
  scanner.add(nm('radarRotorHub', cyl(0.055, 0.065, 0.06, mats.darkSteel, 14)));
  const barLen = 1.2 * Math.min(1.1, spec.k); // 📐 1,2 m (spek §4)
  scanner.add(at(nm('radarArray', rbox(0.095, 0.075, barLen, mats.house, { bevel: 0.015, seg: 1 })), 0, 0.04, 0));

  return { mastGroup: g, scanner, yTop: yTop + lightPoleH + 0.06 };
}

export function buildWheelhouse(spec, hull, mats, col) {
  const F = hull.form;
  const g = new THREE.Group();
  g.name = 'wheelhouse';

  const x0 = spec.whX0;
  const x1 = spec.whX1;
  const whL = x1 - x0;
  const hw = spec.whW * 0.5;
  const dkMid = deckAt(F, (x0 + x1) * 0.5);
  const yFloor = Math.min(deckSurfaceY(F, x0, hw), dkMid.y) - 0.06; // masuk 6 cm ke dek agar rapat di seluruh sheer
  const sillH = 0.92 * Math.pow(spec.k, 0.35);
  const winH = 0.78 * Math.pow(spec.k, 0.35);
  const headH = 0.24;
  const ySill = yFloor + sillH;
  const yHead = ySill + winH;
  const yRoof = yHead + headH;
  const wallT = 0.10;
  const rakeTan = Math.tan(22 * DEG); // 📐 kaca depan miring mundur 22° (spek §3)
  const rakeDx = winH * rakeTan;
  const xRoofFwd = x1 - rakeDx;
  const sideWinX0 = x0 + 0.42;

  // 1. Dinding bawah rumah kemudi + panel sudut belakang + header atas depan & samping (0 celah)
  for (const sgn of [-1, 1]) {
    const zW = sgn * (hw - wallT * 0.5);
    g.add(at(nm('wheelhouseLowerWall', rbox(whL, sillH + 0.02, wallT, mats.house, { bevel: 0.014, seg: 1 })), (x0 + x1) * 0.5, yFloor + sillH * 0.5, zW));
    // Panel sudut belakang antara dinding buritan dan kaca samping (menutup rapat celah belakang)
    const aftSideL = sideWinX0 - x0 + 0.03;
    g.add(at(nm('wheelhouseAftSideWall', rbox(aftSideL, winH + 0.05, wallT, mats.house, { bevel: 0.012, seg: 1 })), x0 + aftSideL * 0.5, (ySill + yHead) * 0.5, zW));
    // Header samping atas (overlap 2,5 cm ke kaca & atap)
    g.add(at(nm('wheelhouseHeader', rbox(xRoofFwd - x0 + 0.02, headH + 0.05, wallT, mats.house, { bevel: 0.012, seg: 1 })), (x0 + xRoofFwd) * 0.5, yHead + headH * 0.5, zW));
    // Kisi ventilasi udara ruang mesin
    g.add(at(nm('engineAirIntake', rbox(0.68 * spec.k, 0.34, 0.04, mats.darkSteel, { bevel: 0.006, seg: 1 })), x0 + 0.65 * spec.k, yFloor + 0.52, sgn * (hw + 0.01)));
  }
  g.add(at(nm('wheelhouseFrontLower', rbox(wallT, sillH + 0.01, hw * 2 - wallT * 1.6, mats.house, { bevel: 0.014, seg: 1 })), x1 - wallT * 0.5, yFloor + sillH * 0.5, 0));
  // Header atas depan (menutup rapat bagian atas kaca depan hingga bawah atap — 0 gap!)
  g.add(at(nm('wheelhouseFrontHeader', rbox(wallT + 0.04, headH + 0.05, hw * 2 - 0.01, mats.house, { bevel: 0.012, seg: 1 })), xRoofFwd - wallT * 0.5, yHead + headH * 0.5, 0));

  // Dinding belakang dengan bukaan fisik pintu tengah (doorW = 0,72 m, doorH = 1,66 m)
  const doorW = 0.72;
  const doorH = Math.min(yRoof - yFloor - 0.18, 1.66);
  const sideAftW = hw - doorW * 0.5 - 0.006;
  for (const sgn of [-1, 1]) {
    g.add(at(nm('wheelhouseAftWall', rbox(wallT, yRoof - yFloor + 0.02, sideAftW, mats.house, { bevel: 0.012, seg: 1 })), x0 + wallT * 0.5, (yFloor + yRoof) * 0.5, sgn * (doorW * 0.5 + sideAftW * 0.5)));
  }
  const aftHeaderH = Math.max(0.14, yRoof - (yFloor + doorH) + 0.02);
  g.add(at(nm('wheelhouseAftHeader', rbox(wallT, aftHeaderH, doorW, mats.house, { bevel: 0.01, seg: 1 })), x0 + wallT * 0.5, yFloor + doorH + aftHeaderH * 0.5, 0));

  // 2. Pilar-A miring 22°, gasket karet hitam keliling, & kaca depan rapat tanpa celah
  const frontGlassGroup = new THREE.Group();
  frontGlassGroup.name = 'wheelhouseGlassGroup';
  const winSpanH = winH + 0.045;
  const glassDiag = Math.hypot(winSpanH, winSpanH * rakeTan);
  const xGlassMid = (x1 + xRoofFwd) * 0.5 - wallT * 0.5;
  const yGlassMid = (ySill + yHead) * 0.5;

  // Pilar-A sudut kiri & kanan (menutup sudut temu kaca depan & kaca samping 100% rapat)
  for (const sgn of [-1, 1]) {
    const aPil = nm('wheelhouseAPillar', rbox(0.115, glassDiag + 0.04, wallT + 0.01, mats.darkSteel, { bevel: 0.01, seg: 1 }));
    at(aPil, xGlassMid, yGlassMid, sgn * (hw - wallT * 0.5)).rotation.z = 22 * DEG;
    g.add(aPil);
  }
  // 2 mullion tengah + gasket karet atas & bawah kaca depan
  for (const mz of [-hw * 0.34, hw * 0.34]) {
    const mul = nm('windshieldMullion', rbox(0.055, glassDiag + 0.02, 0.055, mats.rubber, { bevel: 0.006, seg: 1 }));
    at(mul, xGlassMid, yGlassMid, mz).rotation.z = 22 * DEG;
    g.add(mul);
  }
  g.add(at(nm('windowGasket', rbox(0.07, 0.055, hw * 2 - wallT + 0.02, mats.rubber, { bevel: 0.006, seg: 1 })), xRoofFwd - wallT * 0.5, yHead + 0.005, 0));
  g.add(at(nm('windowGasket', rbox(0.07, 0.055, hw * 2 - wallT + 0.02, mats.rubber, { bevel: 0.006, seg: 1 })), x1 - wallT * 0.5, ySill - 0.005, 0));

  const frontGlass = nm('wheelhouseFrontGlass', rbox(0.026, glassDiag, hw * 2 - wallT + 0.02, mats.glass, { bevel: 0.002, seg: 1 }));
  at(frontGlass, xGlassMid, yGlassMid, 0).rotation.z = 22 * DEG;
  frontGlassGroup.add(frontGlass);

  // 3 wiper kaca depan (motor box di brow + lengan pantograf + bilah karet)
  for (const pz of [-hw * 0.65, 0, hw * 0.65]) {
    g.add(at(nm('wiperMotor', rbox(0.05, 0.05, 0.06, mats.black, { bevel: 0.005, seg: 1 })), xRoofFwd + 0.01, yHead + 0.02, pz));
    const wipTop = new THREE.Vector3(xRoofFwd + 0.02, yHead - 0.01, pz);
    const wipMid = new THREE.Vector3(xGlassMid + 0.055, yGlassMid - 0.02, pz + 0.07);
    g.add(pipeBetween(wipTop, wipMid, 0.009, mats.black, 'wiper', 6));
    const blade = nm('wiperBlade', rbox(0.012, 0.36, 0.018, mats.black, { bevel: 0.002, seg: 1 }));
    at(blade, wipMid.x + 0.008, wipMid.y - 0.03, wipMid.z).rotation.z = 22 * DEG;
    g.add(blade);
  }

  // 3. Kaca samping trapesium mengikuti kemiringan 22° pilar-A + bingkai gasket karet rapat (0 celah)
  const sideShape = new THREE.Shape();
  sideShape.moveTo(sideWinX0 - 0.015, ySill - 0.02);
  sideShape.lineTo(x1 - wallT * 0.5, ySill - 0.02);
  sideShape.lineTo(xRoofFwd - wallT * 0.5, yHead + 0.02);
  sideShape.lineTo(sideWinX0 - 0.015, yHead + 0.02);
  sideShape.closePath();

  const sideBotL = (x1 - wallT * 0.5) - sideWinX0;
  const sideTopL = (xRoofFwd - wallT * 0.5) - sideWinX0;
  for (const sgn of [-1, 1]) {
    const zW = sgn * (hw - wallT * 0.5);
    // Gasket karet keliling kaca samping (atas, bawah, belakang) + 2 mullion pembagi 3 bidang
    g.add(at(nm('windowGasket', rbox(sideTopL + 0.04, 0.05, wallT + 0.008, mats.rubber, { bevel: 0.005, seg: 1 })), sideWinX0 + sideTopL * 0.5, yHead, zW));
    g.add(at(nm('windowGasket', rbox(sideBotL + 0.04, 0.05, wallT + 0.008, mats.rubber, { bevel: 0.005, seg: 1 })), sideWinX0 + sideBotL * 0.5, ySill, zW));
    g.add(at(nm('windowGasket', rbox(0.055, winH + 0.04, wallT + 0.008, mats.rubber, { bevel: 0.005, seg: 1 })), sideWinX0 + 0.01, yGlassMid, zW));
    for (const f of [0.36, 0.72]) {
      const mx = sideWinX0 + sideTopL * f;
      g.add(at(nm('sideMullion', rbox(0.055, winH + 0.04, wallT + 0.006, mats.rubber, { bevel: 0.005, seg: 1 })), mx, yGlassMid, zW));
    }
    // Bidang kaca samping trapesium (tertanam di gasket, pilar-A, header, dan dinding belakang)
    const sGlass = nm('wheelhouseSideGlass', extrude(sideShape, 0.024, mats.glass, { bevel: 0, curveSegments: 2, bevelSegments: 1 }));
    sGlass.geometry.translate(0, 0, -0.012);
    at(sGlass, 0, 0, zW);
    frontGlassGroup.add(sGlass);
  }

  // 4. Atap aerodinamis + visor brow peneduh depan
  const roofL = (xRoofFwd - x0) + 0.38; // overhang visor depan 0,28 m + belakang 0,10 m
  const xRoofCenter = (x0 - 0.10 + xRoofFwd + 0.28) * 0.5;
  const roof = nm('wheelhouseRoof', rbox(roofL, 0.14, hw * 2 + 0.16, mats.house, { bevel: 0.035, seg: 2 }));
  at(roof, xRoofCenter, yRoof + 0.05, 0);
  g.add(roof);

  // Railing pegangan sepanjang tepi atap rumah kemudi (pegangan kru saat lewat lorong samping)
  for (const sgn of [-1, 1]) {
    const zR = sgn * (hw + 0.02);
    const yR = yRoof + 0.24;
    g.add(pipeBetween(
      new THREE.Vector3(x0 + 0.12, yR, zR),
      new THREE.Vector3(xRoofFwd - 0.06, yR, zR),
      0.018, mats.handrail, 'roofHandrail', 10,
    ));
    for (let i = 0; i < 4; i++) {
      const rx = x0 + 0.18 + ((xRoofFwd - x0 - 0.30) * i) / 3;
      g.add(pipeBetween(new THREE.Vector3(rx, yRoof + 0.08, zR), new THREE.Vector3(rx, yR, zR), 0.016, mats.handrail, 'roofHandrailPost', 8));
    }
  }

  // 5. Lampu sisi COLREG (kiri merah, kanan hijau) + lampu buritan putih
  for (const sgn of [-1, 1]) {
    const xNav = xRoofFwd - 0.28;
    const zNav = sgn * (hw + 0.08);
    const scr = nm(sgn < 0 ? 'sidelightPort' : 'sidelightStbd', rbox(0.20, 0.14, 0.10, mats.black, { bevel: 0.008, seg: 1 }));
    at(scr, xNav, yRoof + 0.02, zNav);
    g.add(scr);
    const lens = nm('navLights', cyl(0.035, 0.035, 0.08, sgn < 0 ? mats.lensRed : mats.lensGreen, 12));
    at(lens, xNav + 0.05, yRoof + 0.02, zNav + sgn * 0.02);
    g.add(lens);
  }
  // Lampu buritan putih di tepi belakang atap
  const sternBase = nm('sternLightBase', rbox(0.08, 0.10, 0.10, mats.black, { bevel: 0.006, seg: 1 }));
  at(sternBase, x0 - 0.10, yRoof + 0.04, 0);
  g.add(sternBase);
  const sternLens = nm('sternLight', cyl(0.032, 0.032, 0.065, mats.lensWhite, 12));
  at(sternLens, x0 - 0.14, yRoof + 0.04, 0);
  g.add(sternLens);

  // 6. Rakit penyelamat (liferaft) berikat tali di atap belakang + 2 pelampung oranye di dinding sisi
  const lrX = x0 + 0.55;
  g.add(at(nm('liferaftCradle', rbox(0.46, 0.10, 0.96, mats.darkSteel, { bevel: 0.008, seg: 1 })), lrX, yRoof + 0.15, 0));
  const lrCan = nm('liferaft', cyl(0.24, 0.24, 1.02, mats.liferaft, 18));
  lrCan.rotation.x = Math.PI / 2;
  g.add(at(lrCan, lrX, yRoof + 0.36, 0));
  for (const dz of [-0.28, 0.28]) {
    const strap = nm('liferaftStrap', cyl(0.248, 0.248, 0.035, mats.black, 18));
    strap.rotation.x = Math.PI / 2;
    g.add(at(strap, lrX, yRoof + 0.36, dz));
  }

  for (const sgn of [-1, 1]) {
    const buoy = nm('lifebuoy', new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.068, 12, 24), mats.lifebuoy));
    at(buoy, x0 + 0.72, yFloor + 1.12, sgn * (hw + 0.075));
    g.add(buoy);
  }

  // 7. Interior (konsol, 3 kursi suspensi, rel pegangan atap)
  g.add(buildInterior(x0, x1, yFloor, yHead, hw, mats));

  // 8. Tiang radar miring 18° + scanner berputar (joint)
  const targetTopLocalY = spec.draft + spec.mastTopAboveWater;
  const mast = buildRadarMast(xRoofCenter + 0.22, yRoof + 0.10, targetTopLocalY, spec, mats);
  g.add(mast.mastGroup);

  // 9. Bagian bergerak: pintu buritan & lampu sorot atap depan
  const cabinDoor = buildCabinDoor(x0, yFloor, doorW, doorH, mats);
  const searchlight = buildSearchlight(xRoofFwd + 0.02, yRoof + 0.12, mats);

  // 10. Tulisan PILOT di atap (alpha decal)
  const roofSign = buildRoofPilotSign(xRoofCenter - 0.15, yRoof + 0.12, Math.min(2.1, roofL * 0.45), Math.min(0.95, hw * 0.72), col);

  return {
    group: g,
    glassGroup: frontGlassGroup,
    roofSign,
    yTop: mast.yTop,
    yRoof: yRoof + 0.12,
    moving: {
      cabinDoor,
      searchlight,
      radarScanner: mast.scanner,
    },
  };
}
