// Bangunan atas Kapal Tunda Pelabuhan ASD (HT):
// - Rumah akomodasi miring masuk 10° (tumblehome deckHouse) + pintu kedap, porthole, kisi udara
// - Dek anjungan (bridgeDeck) + pagar 1,1 m + 2 tangga luar
// - Anjungan kaca 360° panoramik oktagonal miring keluar 12° (wheelhouse360) + konsol ASD interior (bridgeConsole)
// - Cerobong kembar ramping (funnel ×2) di belakang sisi luar anjungan
// - 2 meriam air FiFi merah (fifiMonitor ×2, joint fifiPan & fifiTilt) di sudut depan atap anjungan
// - Tiang radar A-frame (radarMast) + radarScanner (joint radarSpin), lampu navigasi, rakit & pelampung.
import * as THREE from 'three';
import { cyl, lathe, rbox, extrude, at, nm, pivot, pipeBetween } from '../../../core/helpers.js';
import { gridGeometry, meshOf } from './hull-form.js';
import { deckYAt } from './deck.js';
import { buildBridgeAccess, buildLiferaft, buildRoofLadder, buildWallFittings, buildWheelhouseDoor } from './access.js';

const DEG = Math.PI / 180;

// Poligon oktagonal simetris (pusat 0,0 di bidang XZ) untuk deckhouse / anjungan 360°
function octagonXZ(hx, hz, cx, cz) {
  return [
    [hx, hz - cz], [hx - cx, hz], [-hx + cx, hz], [-hx, hz - cz],
    [-hx, -hz + cz], [-hx + cx, -hz], [hx - cx, -hz], [hx, -hz + cz],
  ];
}

// Dinding prisma miring antara poligon bawah (y0) dan poligon atas (y1)
function loftRing(pts0, y0, pts1, y1, mat, name) {
  const rows = [];
  const n = pts0.length;
  for (let i = 0; i <= n; i++) {
    const a = pts0[i % n];
    const b = pts1[i % n];
    rows.push([new THREE.Vector3(a[0], y0, a[1]), new THREE.Vector3(b[0], y1, b[1])]);
  }
  return meshOf(gridGeometry(rows, { flip: true, uvTile: 2.0 }), mat, name);
}

// Pelat tutup horisontal dari poligon XZ
function capPlate(pts, y, thick, mat, name) {
  const sh = new THREE.Shape();
  pts.forEach(([x, z], i) => (i === 0 ? sh.moveTo(x, -z) : sh.lineTo(x, -z)));
  sh.closePath();
  const m = extrude(sh, thick, mat, { bevel: 0.015, curveSegments: 4, bevelSegments: 1 });
  m.rotation.x = -Math.PI / 2;
  m.position.y = y;
  return nm(name, m);
}

// Porthole berbingkai: sumbu Y lokal = arah keluar dinding
function porthole(mats) {
  const ph = new THREE.Group();
  ph.add(nm('deckHouse', cyl(0.24, 0.24, 0.09, mats.darkSteel, 18)));
  ph.add(nm('deckHouse', cyl(0.18, 0.18, 0.10, mats.glassOpaque, 16)));
  return ph;
}

// Satu unit meriam air FiFi (water monitor) dengan joint fifiPan (Y) & fifiTilt (Z lokal)
function buildFiFiMonitor(x, y, z, mats, name) {
  const base = new THREE.Group();
  base.name = name;
  base.position.set(x, y, z);

  // Dudukan pipa pasokan merah tetap di atap anjungan
  const flange = cyl(0.24, 0.26, 0.08, mats.darkSteel, 20);
  base.add(at(nm('fifiMonitor', flange), 0, 0.04, 0));
  const ped = cyl(0.11, 0.13, 0.56, mats.fire, 20);
  base.add(at(nm('fifiMonitor', ped), 0, 0.34, 0));

  // Pivot putar horizontal (fifiPan: -110..+110° di sumbu Y)
  const panPivot = pivot(`${name}Pan`, 0, 0.64, 0);
  const swivel = cyl(0.145, 0.145, 0.16, mats.brass, 20);
  panPivot.add(nm('fifiMonitor', swivel));
  const neck = cyl(0.095, 0.105, 0.36, mats.fire, 18);
  panPivot.add(at(nm('fifiMonitor', neck), 0, 0.22, 0));
  // Motor penggerak hidrolik samping
  const actuator = rbox(0.20, 0.24, 0.14, mats.darkSteel, { bevel: 0.01, seg: 1 });
  panPivot.add(at(nm('fifiMonitor', actuator), -0.06, 0.28, 0.15));

  // Pivot elevasi laras (fifiTilt: -10..+65° di sumbu Z lokal; +X = arah tembak depan)
  const tiltPivot = pivot(`${name}Tilt`, 0, 0.42, 0);
  const elbow = cyl(0.11, 0.11, 0.22, mats.brass, 16);
  elbow.rotation.x = Math.PI / 2;
  tiltPivot.add(nm('fifiMonitor', elbow));

  // Laras meriam air merah + selubung nozel kuningan
  const barrel = cyl(0.068, 0.095, 1.02, mats.fire, 20);
  barrel.rotation.z = -Math.PI / 2;
  tiltPivot.add(at(nm('fifiMonitor', barrel), 0.50, 0, 0));

  const nozzleTip = cyl(0.046, 0.068, 0.24, mats.brass, 18);
  nozzleTip.rotation.z = -Math.PI / 2;
  tiltPivot.add(at(nm('fifiMonitor', nozzleTip), 1.12, 0, 0));

  // Roda tangan manual & braket penstabil aliran
  const ring = cyl(0.11, 0.11, 0.04, mats.brass, 16);
  ring.rotation.z = -Math.PI / 2;
  tiltPivot.add(at(nm('fifiMonitor', ring), 0.96, 0, 0));

  panPivot.add(tiltPivot);
  base.add(panPivot);
  return { root: base, panPivot, tiltPivot };
}

export function buildHouse(spec, hull, mats) {
  const g = new THREE.Group();
  g.name = 'superstructure';
  const F = hull.form;
  const L = spec.loa;
  const B = spec.beam;

  // -------------------------------------------------------------------------
  // 1. RUMAH AKOMODASI TUMBLEHOME 10° (deckHouse) 📐
  // -------------------------------------------------------------------------
  const xH0 = -L * 0.19;
  const xH1 = L * 0.145;
  const xHC = (xH0 + xH1) * 0.5;
  const hLen = xH1 - xH0;
  const houseH = 2.65;
  const yDeckBase = Math.min(deckYAt(F, xH0), deckYAt(F, xH1)) - 0.12;
  const yBridge = yDeckBase + houseH;

  const hw0 = B * 0.355;
  const tumble = houseH * Math.tan(10 * DEG); // miring masuk 10°
  const hw1 = hw0 - tumble;
  const hl0 = hLen / 2;
  const hl1 = hl0 - tumble * 0.45;

  const housePts0 = octagonXZ(hl0, hw0, 0.9, 0.9).map(([x, z]) => [x + xHC, z]);
  const housePts1 = octagonXZ(hl1, hw1, 0.85, 0.85).map(([x, z]) => [x + xHC, z]);
  g.add(loftRing(housePts0, yDeckBase, housePts1, yBridge, mats.house, 'deckHouse'));

  // Pintu kedap cuaca, porthole, & kisi udara di sisi kiri-kanan rumah
  for (const side of [-1, 1]) {
    const zMid = side * ((hw0 + hw1) * 0.5 + 0.02);
    const tiltX = -side * 10 * DEG;
    const xVent = xHC - hl0 + 1.55; // ❓ bebas dari sudut miring rumah
    g.add(buildWallFittings(side, {
      xVent, xDoor: xVent + 1.14, mats,
      wall: { hw0, yBase: yDeckBase, tilt: 10 * DEG },
    }));

    // 3 porthole berbingkai di sisi rumah
    for (const dx of [-0.15, 0.95, 2.05]) {
      const ph = porthole(mats);
      ph.position.set(xHC + dx, yDeckBase + 1.62, zMid - side * 0.06);
      ph.rotation.x = tiltX + Math.PI / 2;
      g.add(ph);
    }
  }

  // 4 porthole kabin di muka depan, menghadap dek winch: bundar karena tingkat pertama terkena ombak; bentuk dan jumlah ❓
  {
    const lean = Math.atan((hl0 - hl1) / houseH);
    for (const z of [-1.86, -0.62, 0.62, 1.86]) {
      const ph = porthole(mats);
      ph.position.set(xHC + hl0 - 1.62 * Math.tan(lean), yDeckBase + 1.62, z);
      ph.rotation.z = lean - Math.PI / 2;
      g.add(ph);
    }
  }

  // -------------------------------------------------------------------------
  // 2. DEK ANJUNGAN (bridgeDeck) + PAGAR 1,1 m + 2 TANGGA LUAR
  // -------------------------------------------------------------------------
  const bdPts = octagonXZ(hl1 + 0.32, hw1 + 0.34, 0.9, 0.9).map(([x, z]) => [x + xHC, z]);
  g.add(capPlate(bdPts, yBridge, 0.14, mats.deck, 'bridgeDeck'));

  // Pagar 1,1 m bercelah di kepala tangga + 2 tangga luar di antara cerobong (access.js)
  const railPts = octagonXZ(hl1 + 0.24, hw1 + 0.26, 0.85, 0.85).map(([x, z]) => [x + xHC, z]);
  g.add(buildBridgeAccess({ F, mats, railPts, xDeckEdge: xHC - hl1 - 0.32, yBridge }));

  // -------------------------------------------------------------------------
  // 3. ANJUNGAN KACA 360° PANORAMIK MIRING KELUAR 12° (wheelhouse360) 📐
  // -------------------------------------------------------------------------
  const xWC = xHC + 0.65;
  const whHx = Math.min(hl1 - 0.85, 2.75 * spec.kScale);
  const whHz = Math.min(hw1 - 0.72, 2.45 * spec.kScale);
  const yWhFloor = yBridge + 0.14;
  const ySill = yWhFloor + 0.92;
  const yHead = ySill + 1.48;
  const yWhRoof = yHead + 0.32;
  const outSlant = (yHead - ySill) * Math.tan(12 * DEG); // miring keluar 12° anti-silau!

  const whFloorPts = octagonXZ(whHx, whHz, 0.78, 0.78).map(([x, z]) => [x + xWC, z]);
  const whSillPts = octagonXZ(whHx + 0.04, whHz + 0.04, 0.78, 0.78).map(([x, z]) => [x + xWC, z]);
  const whHeadPts = octagonXZ(whHx + outSlant, whHz + outSlant, 0.85, 0.85).map(([x, z]) => [x + xWC, z]);
  const whVisorPts = octagonXZ(whHx + outSlant + 0.30, whHz + outSlant + 0.30, 0.92, 0.92).map(([x, z]) => [x + xWC, z]);

  // Dinding bawah anjungan + lantai dalam gelap
  g.add(loftRing(whFloorPts, yWhFloor, whSillPts, ySill, mats.house, 'wheelhouse360'));
  g.add(capPlate(whFloorPts, yWhFloor + 0.02, 0.04, mats.darkSteel, 'wheelhouse360'));
  // Lapis dalam + ambang jendela: dinding punya tebal, jadi tetap terlihat dari sisi dalam lewat kaca seberang
  const lining = octagonXZ(whHx - 0.05, whHz - 0.05, 0.76, 0.76).map(([x, z]) => [x + xWC, z]);
  const inner = lining.map((_, i) => lining[(lining.length - i) % lining.length]); // urutan dibalik: muka menghadap ke dalam
  g.add(loftRing(inner, yWhFloor, inner, ySill, mats.houseTrim, 'wheelhouse360'));
  const sillRows = [...whSillPts, whSillPts[0]].map(([x, z], i) => {
    const q = lining[i % lining.length];
    return [new THREE.Vector3(x, ySill, z), new THREE.Vector3(q[0], ySill, q[1])];
  });
  g.add(meshOf(gridGeometry(sillRows, { flip: true, uvTile: 2.0 }), mats.houseTrim, 'wheelhouse360'));
  g.add(buildWheelhouseDoor({ mats, xAft: xWC - whHx, xHead: xWC - whHx - outSlant, yFloor: yWhFloor, yHead }));

  // Kaca 360° panoramik miring keluar 12° (transparan reflektif agar konsol terlihat)
  const glassRing = loftRing(whSillPts, ySill, whHeadPts, yHead, mats.glass, 'wheelhouse360');
  glassRing.castShadow = false;
  g.add(glassRing);

  // Mullion tipis di 8 sudut + tengah panel kaca agar kokoh & jelas terbaca
  for (let i = 0; i < whSillPts.length; i++) {
    const a = whSillPts[i], b = whHeadPts[i];
    g.add(pipeBetween(new THREE.Vector3(a[0], ySill, a[1]), new THREE.Vector3(b[0], yHead, b[1]), 0.036, mats.darkSteel, 'wheelhouse360'));
    const aN = whSillPts[(i + 1) % whSillPts.length];
    const bN = whHeadPts[(i + 1) % whHeadPts.length];
    if (Math.hypot(aN[0] - a[0], aN[1] - a[1]) > 1.8) {
      g.add(pipeBetween(
        new THREE.Vector3((a[0] + aN[0]) * 0.5, ySill, (a[1] + aN[1]) * 0.5),
        new THREE.Vector3((b[0] + bN[0]) * 0.5, yHead, (b[1] + bN[1]) * 0.5),
        0.024, mats.darkSteel, 'wheelhouse360'
      ));
    }
  }

  // Tangga tegak ke atap (meriam air, radar): di belakang, antara pintu dan kepala tangga kanan ❓
  g.add(buildRoofLadder({ mats, z: 1.12, xWall: xWC - whHx, xEdge: xWC - whHx - outSlant - 0.30, yDeck: yBridge + 0.14, yRoof: yWhRoof }));

  // Atap anjungan + visor anti-silau keliling
  g.add(capPlate(whVisorPts, yHead, yWhRoof - yHead, mats.house, 'wheelhouse360'));

  // -------------------------------------------------------------------------
  // 4. KONSOL KEMUDI ASD INTERIOR (bridgeConsole) — terlihat lewat kaca 360°
  // -------------------------------------------------------------------------
  {
    const deskFwd = rbox(0.72, 0.92, whHz * 1.15, mats.darkSteel, { bevel: 0.015, seg: 1 });
    g.add(at(nm('bridgeConsole', deskFwd), xWC + whHx * 0.48, yWhFloor + 0.50, 0));
    const screen = rbox(0.06, 0.30, 0.85, mats.screenGlow, { bevel: 0.008, seg: 1 });
    g.add(at(nm('bridgeConsole', screen), xWC + whHx * 0.36, yWhFloor + 1.04, 0));

    // 2 kursi kapten di antara konsol kemudi ASD
    for (const s of [-1, 1]) {
      const zC = s * 0.72;
      g.add(at(nm('bridgeConsole', cyl(0.08, 0.14, 0.52, mats.darkSteel, 14)), xWC - 0.18, yWhFloor + 0.30, zC));
      g.add(at(nm('bridgeConsole', rbox(0.52, 0.10, 0.52, mats.black, { bevel: 0.015, seg: 1 })), xWC - 0.18, yWhFloor + 0.60, zC));
      g.add(at(nm('bridgeConsole', rbox(0.10, 0.64, 0.48, mats.black, { bevel: 0.015, seg: 1 })), xWC - 0.40, yWhFloor + 0.92, zC));
    }
  }

  // -------------------------------------------------------------------------
  // 5. CEROBONG KEMBAR RAMPING (funnel ×2) di belakang-sisi anjungan 📐
  // -------------------------------------------------------------------------
  const xFun = xH0 + 0.88;
  const zFun = hw1 - 0.58;
  const funH = 2.95 * spec.kScale;
  for (const side of [-1, 1]) {
    const fg = new THREE.Group();
    fg.position.set(xFun, yBridge + 0.05, side * zFun); // alas miring terbenam di dudukan
    g.add(at(nm('funnel', rbox(1.08, 0.10, 0.68, mats.house, { bevel: 0.015, seg: 1 })), xFun, yBridge + 0.18, side * zFun));
    fg.rotation.z = 7 * DEG; // miring halus ke belakang
    fg.add(at(nm('funnel', rbox(0.95, funH * 0.78, 0.56, mats.funnel, { bevel: 0.02, seg: 1 })), 0, funH * 0.39, 0));
    fg.add(at(nm('funnel', rbox(0.98, funH * 0.22, 0.59, mats.funnelTop, { bevel: 0.02, seg: 1 })), 0, funH * 0.88, 0));
    // Pipa knalpot kembar keluar dari puncak cerobong
    for (const dx of [-0.16, 0.16]) {
      const pipe = lathe([[0.001, 0], [0.105, 0], [0.10, 0.55], [0.082, 0.55], [0.082, 0.30], [0.001, 0.30]], mats.darkSteel); // berongga
      fg.add(at(nm('funnel', pipe), dx, funH - 0.10, 0));
    }
    g.add(fg);
  }

  // -------------------------------------------------------------------------
  // 6. TIANG RADAR A-FRAME (radarMast) & RADAR SCANNER (radarSpin)
  // -------------------------------------------------------------------------
  const xMast = xWC - whHx * 0.25;
  const yMastTargetLocal = spec.mastTopTarget + spec.hullDraft;
  const mastH = Math.max(3.8, yMastTargetLocal - yWhRoof);
  const mastBaseZ = 0.85;
  {
    // Kaki A-frame kiri & kanan + tiang belakang
    for (const s of [-1, 1]) {
      g.add(pipeBetween(
        new THREE.Vector3(xMast, yWhRoof - 0.04, s * mastBaseZ),
        new THREE.Vector3(xMast - 0.35, yWhRoof + mastH * 0.82, s * 0.14),
        0.075, mats.mast, 'radarMast'
      ));
    }
    // Tiang puncak vertikal & penopang belakang
    g.add(pipeBetween(
      new THREE.Vector3(xMast - 0.35, yWhRoof + mastH * 0.55, 0),
      new THREE.Vector3(xMast - 0.35, yWhRoof + mastH, 0),
      0.065, mats.mast, 'radarMast'
    ));
    g.add(pipeBetween(
      new THREE.Vector3(xMast - 1.35, yWhRoof - 0.04, 0),
      new THREE.Vector3(xMast - 0.35, yWhRoof + mastH * 0.72, 0),
      0.055, mats.mast, 'radarMast'
    ));
    // Palang lampu navigasi (yardarm) + antena VHF
    const yYard = yWhRoof + mastH * 0.66;
    g.add(pipeBetween(
      new THREE.Vector3(xMast - 0.35, yYard, -1.65),
      new THREE.Vector3(xMast - 0.35, yYard, 1.65),
      0.036, mats.mast, 'radarMast'
    ));
    for (const s of [-1, 1]) {
      g.add(pipeBetween(
        new THREE.Vector3(xMast - 0.35, yYard, s * 1.48),
        new THREE.Vector3(xMast - 0.35, yYard + 1.45, s * 1.48),
        0.016, mats.houseTrim, 'radarMast'
      ));
    }
    // Platform dudukan scanner radar
    const radPlat = rbox(0.76, 0.08, 0.76, mats.mast, { bevel: 0.01, seg: 1 });
    g.add(at(nm('radarMast', radPlat), xMast - 0.18, yWhRoof + mastH * 0.78, 0));
  }

  // Radar scanner berputar (joint radarSpin, sumbu Y)
  const radar = pivot('radarScanner', xMast - 0.18, yWhRoof + mastH * 0.78 + 0.24, 0);
  radar.add(at(nm('radarScanner', cyl(0.14, 0.17, 0.26, mats.houseTrim, 18)), 0, -0.08, 0));
  radar.add(at(nm('radarScanner', rbox(0.20, 0.14, 1.85, mats.houseTrim, { bevel: 0.02, seg: 1 })), 0, 0.12, 0));

  // -------------------------------------------------------------------------
  // 7. TWIN FIFI WATER MONITORS (fifiMonitor ×2) — di sudut depan atap anjungan
  //    Jarak aman dari radarMast (xFifi - xMast > 1.8 m, zFifi = ±1.4 m) → bebas tabrak!
  // -------------------------------------------------------------------------
  const xFifi = xWC + whHx * 0.56;
  const zFifi = whHz * 0.58;
  const fifiPort = buildFiFiMonitor(xFifi, yWhRoof, -zFifi, mats, 'fifiMonitorPort');
  const fifiStbd = buildFiFiMonitor(xFifi, yWhRoof, zFifi, mats, 'fifiMonitorStbd');

  // -------------------------------------------------------------------------
  // 8. RAKIT PENYELAMAT (liferaft ×2), PELAMPUNG (lifebuoy ×4), LAMPU NAVIGASI
  // -------------------------------------------------------------------------
  for (const side of [-1, 1]) {
    // Rakit penyelamat di antara cerobong dan anjungan: jalan samping dan kepala tangga tetap bebas ❓
    const xRaft = (xFun + 0.58 + xWC - whHx) / 2;
    g.add(buildLiferaft(xRaft, yBridge + 0.14, side * (hw1 - 0.14), mats));

    // 2 pelampung oranye per sisi
    for (const dx of [-1.4, 1.4]) {
      const buoy = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.085, 16, 32), mats.lifebuoy);
      buoy.position.set(xHC + dx, yBridge + 0.72, side * (hw1 + 0.28));
      g.add(nm('lifebuoy', buoy));
    }

    // Lampu sisi (port merah, stbd hijau) di sayap atap anjungan
    const sideMat = side < 0 ? mats.lensRed : mats.lensGreen;
    // Papan gelap di sisi dalam, lampu di sisi luar: terlihat dari depan sampai samping, tidak dari seberang 📐 COLREG
    const zL = side * (whHz + 0.36);
    g.add(at(nm('navLights', rbox(0.60, 0.30, 0.03, mats.black, { bevel: 0.006, seg: 1 })), xWC + 0.6, yWhRoof + 0.14, zL - side * 0.10));
    g.add(at(nm('navLights', rbox(0.03, 0.30, 0.22, mats.black, { bevel: 0.006, seg: 1 })), xWC + 0.32, yWhRoof + 0.14, zL));
    g.add(at(nm('navLights', cyl(0.075, 0.075, 0.18, sideMat)), xWC + 0.48, yWhRoof + 0.11, zL + side * 0.01));
  }

  // 2 lampu tiang vertikal COLREG (kapal menunda) + lampu puncak
  for (const frac of [0.86, 0.96]) {
    g.add(at(nm('navLights', cyl(0.08, 0.08, 0.20, mats.lensWhite, 16)), xMast - 0.18, yWhRoof + mastH * frac, 0));
  }

  return {
    group: g,
    moving: { radar, fifiMonitors: [fifiPort, fifiStbd] },
    yTop: yWhRoof + mastH,
    yWhRoof,
    xWC,
  };
}
