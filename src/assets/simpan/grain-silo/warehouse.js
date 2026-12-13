// Submodul Varian 3: Gudang Curah Datar Tertutup (Flat Storage Grain Warehouse, ❓ REF-016).
// Dinding bawah beton penahan curah 3,2 m ber-buttress + dinding atas baja + atap pelana 22° + monitor masuk puncak
// + 2 pintu gerbang truk roll-up (buka memperlihatkan tumpukan biji R-BULK-01 di dalam).
import * as THREE from 'three';
import { M } from '../../../core/materials.js';
import {
  rbox, cyl, extrude, pipeBetween, canvasTexture, arcSeg,
  BEVEL_PRESET, at, nm, mergeStaticByMaterial,
} from '../../../core/helpers.js';
import { createBulkCargoVolume } from '../../../komponen/bulk-cargo.js';

const DEG = Math.PI / 180;

// Tekstur prosedural daun pintu roll-up bergaris bilah horizontal + seal karet bawah
let rollDoorMatCache = null;
function getRollDoorMaterial() {
  if (rollDoorMatCache) return rollDoorMatCache;
  const tex = canvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#aeb6be';
    ctx.fillRect(0, 0, w, h);
    const slats = 16;
    const sh = h / slats;
    for (let i = 0; i < slats; i++) {
      const y = i * sh;
      ctx.fillStyle = '#c5ccd4';
      ctx.fillRect(0, y + 1, w, sh * 0.35);
      ctx.fillStyle = '#9aa3ac';
      ctx.fillRect(0, y + sh * 0.65, w, sh * 0.25);
      ctx.fillStyle = '#586069';
      ctx.fillRect(0, y + sh - 2, w, 2);
    }
    // Strip peringatan & karet bawah pintu
    ctx.fillStyle = '#202225';
    ctx.fillRect(0, h - 10, w, 10);
  });
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  rollDoorMatCache = new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.42,
    metalness: 0.58,
  });
  return rollDoorMatCache;
}

// Pilaster buttress beton miring trapesium (rapi di luar dinding penahan curah)
function makeButtress(w, h, dBot, dTop, mat) {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.lineTo(dBot, 0);
  s.lineTo(dTop, h);
  s.lineTo(0, h);
  s.closePath();
  const m = extrude(s, w, mat, { bevel: 0.015 });
  m.geometry.translate(0, 0, -w / 2);
  return m;
}

export function buildGrainWarehouse(spec, mats, root) {
  const { lenX, widZ, wallH, showCargo } = spec;
  const staticG = new THREE.Group();
  staticG.name = 'warehouseStatic';

  const halfX = lenX / 2;
  const halfZ = widZ / 2;
  const floorH = 0.20;
  const stemH = 3.20;
  const wallT = 0.34;
  const roofPitch = 22 * DEG;
  const roofRise = halfZ * Math.tan(roofPitch);
  const ridgeY = floorH + wallH + roofRise;

  // --- 1. Lantai beton gudang + apron masuk truk di sisi +Z (y = 0) ---
  staticG.add(nm('warehouseFloor', at(rbox(lenX + 0.6, floorH, widZ + 0.6, M.concrete, BEVEL_PRESET.concrete), 0, floorH / 2, 0)));
  staticG.add(nm('warehouseTruckApron', at(rbox(lenX + 0.6, floorH * 0.7, 2.4, M.concreteDk, BEVEL_PRESET.concrete), 0, floorH * 0.35, halfZ + 1.45)));

  // --- 2. Dinding bawah beton penahan curah (3,2 m) + buttress luar setiap 4 m ---
  // Dinding belakang (-Z) & 2 dinding ujung (±X)
  staticG.add(nm('warehouseStemWall', at(rbox(lenX, stemH, wallT, M.concrete, BEVEL_PRESET.concrete), 0, floorH + stemH / 2, -halfZ + wallT / 2)));
  for (const sx of [-1, 1]) {
    staticG.add(nm('warehouseStemWall', at(rbox(wallT, stemH, widZ, M.concrete, BEVEL_PRESET.concrete), sx * (halfX - wallT / 2), floorH + stemH / 2, 0)));
  }

  // Dinding depan (+Z) dibagi untuk 2 bukaan fisik gerbang truk (cutout dilebarkan +3 cm per sisi agar 0 koplanar dengan bayDoorFrame R-SURF-02!)
  const doorW = 4.40;
  const doorH = 4.60;
  const doorHalfCut = doorW / 2 + 0.03;
  const doorCenters = [-lenX * 0.22, lenX * 0.22];
  const segments = [
    [-halfX, doorCenters[0] - doorHalfCut],
    [doorCenters[0] + doorHalfCut, doorCenters[1] - doorHalfCut],
    [doorCenters[1] + doorHalfCut, halfX],
  ];
  for (const [x0, x1] of segments) {
    const sw = x1 - x0;
    if (sw < 0.2) continue;
    staticG.add(nm('warehouseStemWall', at(rbox(sw, stemH, wallT, M.concrete, BEVEL_PRESET.concrete), (x0 + x1) / 2, floorH + stemH / 2, halfZ - wallT / 2)));
    staticG.add(nm('warehouseUpperWall', at(
      rbox(sw, wallH - stemH, 0.16, mats.warehouseWall, BEVEL_PRESET.plate),
      (x0 + x1) / 2, floorH + stemH + (wallH - stemH) / 2, halfZ - 0.14
    )));
  }
  // Pelat dinding atas di atas kusen kedua gerbang truk (mulai +4 cm di atas kusen agar 0 koplanar)
  const headerBot = floorH + doorH + 0.04;
  const headerH = Math.max(0.36, floorH + wallH - headerBot);
  for (const dcx of doorCenters) {
    staticG.add(nm('warehouseUpperWall', at(
      rbox(doorW + 0.06, headerH, 0.16, mats.warehouseWall, BEVEL_PRESET.plate),
      dcx, headerBot + headerH / 2, halfZ - 0.14
    )));
  }

  // Buttress beton miring trapesium menapak utuh sampai tanah y = 0 (0 menggantung di luar pelat lantai R-MATE-02!)
  const nBaysZ = 4; // 4 teluk antar-buttress di dinding belakang -Z → 4 kipas duduk tepat di pusat tiap teluk!
  const butSpanX = lenX - 1.2;
  const butH = floorH + stemH;
  const butXs = [];
  for (let i = 0; i <= nBaysZ; i++) {
    const bx = -butSpanX / 2 + (butSpanX * i) / nBaysZ;
    butXs.push(bx);
    const bt = makeButtress(0.42, butH, 0.58, 0.26, M.concrete);
    bt.rotation.y = Math.PI / 2; // +X extrude → -Z keluar dinding belakang
    bt.position.set(bx, 0, -halfZ + 0.02);
    staticG.add(nm('concreteButtress', bt));
  }
  for (const sx of [-1, 1]) {
    const sideSpanZ = widZ - 2.4;
    const nSide = 3;
    for (let i = 0; i <= nSide; i++) {
      const bz = -sideSpanZ / 2 + (sideSpanZ * i) / nSide;
      const bt = makeButtress(0.42, butH, 0.58, 0.26, M.concrete);
      bt.rotation.y = sx > 0 ? 0 : Math.PI;
      bt.position.set(sx * (halfX - 0.02), 0, bz);
      staticG.add(nm('concreteButtress', bt));
    }
  }

  // Dinding atas baja (-Z) & 2 dinding ujung pelana (±X, extrude segitiga gable)
  const upperH = wallH - stemH;
  staticG.add(nm('warehouseUpperWall', at(rbox(lenX, upperH, 0.16, mats.warehouseWall, BEVEL_PRESET.plate), 0, floorH + stemH + upperH / 2, -halfZ + 0.14)));

  const gableS = new THREE.Shape();
  gableS.moveTo(-halfZ, 0);
  gableS.lineTo(halfZ, 0);
  gableS.lineTo(halfZ, upperH);
  gableS.lineTo(0, upperH + roofRise);
  gableS.lineTo(-halfZ, upperH);
  gableS.closePath();
  for (const sx of [-1, 1]) {
    const gable = extrude(gableS, 0.16, mats.warehouseWall, { bevel: 0.008 });
    gable.rotation.y = Math.PI / 2;
    gable.position.set(sx * (halfX - 0.14) - 0.08, floorH + stemH, 0);
    staticG.add(nm('warehouseGableWall', gable));
  }

  // --- 3. Atap pelana 22° + monitor galeri masuk puncak (roofInlet) ---
  const slopeLen = Math.hypot(halfZ + 0.55, roofRise + 0.22);
  for (const sz of [-1, 1]) {
    const roofPanel = rbox(lenX + 0.8, 0.14, slopeLen, mats.galvanized, BEVEL_PRESET.plate);
    roofPanel.position.set(0, floorH + wallH + roofRise / 2 + 0.06, sz * (halfZ + 0.25) / 2);
    roofPanel.rotation.x = sz * roofPitch;
    staticG.add(nm('warehouseRoofPanel', roofPanel));
  }
  // Monitor bubungan puncak + corong masuk atap berdetail (berongga, flens baut, tudung hujan & rusuk siku)
  const monW = 2.20, monH = 1.15;
  staticG.add(nm('warehouseRidgeMonitor', at(rbox(lenX * 0.72, monH, monW, mats.galvanized, BEVEL_PRESET.plate), 0, ridgeY + monH / 2 - 0.18, 0)));
  staticG.add(nm('warehouseRidgeCap', at(rbox(lenX * 0.75, 0.12, monW + 0.36, M.darkSteel, BEVEL_PRESET.plate), 0, ridgeY + monH - 0.14, 0)));
  // Corong masuk atap berongga (4 dinding + flens atas + tudung pelindung hujan + rongga gelap)
  const colY = ridgeY + monH - 0.08;
  const colW = 1.12, colH = 0.46, colT = 0.06;
  for (const sx of [-1, 1]) {
    staticG.add(nm('warehouseInletCollar', at(rbox(colT, colH, colW, M.darkSteel, BEVEL_PRESET.plate), sx * (colW / 2 - colT / 2), colY + colH / 2, 0)));
  }
  for (const sz of [-1, 1]) {
    staticG.add(nm('warehouseInletCollar', at(rbox(colW - colT * 2, colH, colT, M.darkSteel, BEVEL_PRESET.plate), 0, colY + colH / 2, sz * (colW / 2 - colT / 2))));
  }
  // Flens atas BERLUBANG TEMBUS NYATA (R-MESH-01: rongga warehouseInletWell terlihat jelas di bawah tudung hujan!)
  const flOut = (colW + 0.24) / 2;
  const flIn = (colW - colT * 2) / 2;
  const flShape = new THREE.Shape();
  flShape.moveTo(-flOut, -flOut);
  flShape.lineTo(flOut, -flOut);
  flShape.lineTo(flOut, flOut);
  flShape.lineTo(-flOut, flOut);
  flShape.closePath();
  const flHole = new THREE.Path();
  flHole.moveTo(-flIn, -flIn);
  flHole.lineTo(-flIn, flIn);
  flHole.lineTo(flIn, flIn);
  flHole.lineTo(flIn, -flIn);
  flHole.closePath();
  flShape.holes.push(flHole);
  const whFlange = extrude(flShape, 0.05, M.steel, { bevel: 0.005 });
  whFlange.rotation.x = -Math.PI / 2;
  whFlange.position.y = colY + colH;
  staticG.add(nm('warehouseInletFlange', whFlange));
  staticG.add(nm('warehouseInletWell', at(rbox(colW - colT * 2, 0.04, colW - colT * 2, mats.interiorDark, { bevel: 0 }), 0, colY + 0.06, 0)));
  // 4 tiang pendek + tudung hujan miring di atas corong masuk
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      staticG.add(nm('warehouseInletHoodPost', at(rbox(0.05, 0.34, 0.05, M.steel, BEVEL_PRESET.plate), sx * 0.56, colY + colH + 0.21, sz * 0.56)));
    }
  }
  staticG.add(nm('warehouseInletHood', at(rbox(colW + 0.52, 0.06, colW + 0.52, mats.galvanized, BEVEL_PRESET.plate), 0, colY + colH + 0.40, 0)));

  // 4 kipas ventilasi dinding belakang berdetail (bingkai, kisi louver 5 bilah, hub kipas & tudung hujan) sejajar pusat teluk buttress!
  const fanY = floorH + wallH - 1.35;
  const fanZ = -halfZ - 0.02;
  for (let i = 0; i < nBaysZ; i++) {
    const vx = (butXs[i] + butXs[i + 1]) / 2;
    const fw = 1.04, fh = 1.04, fd = 0.28, bar = 0.07;
    // Bingkai kotak kipas menempel dinding
    staticG.add(nm('warehouseWallFan', at(rbox(fw, bar, fd, M.steel, BEVEL_PRESET.plate), vx, fanY + fh / 2 - bar / 2, fanZ)));
    staticG.add(nm('warehouseWallFan', at(rbox(fw, bar, fd, M.steel, BEVEL_PRESET.plate), vx, fanY - fh / 2 + bar / 2, fanZ)));
    for (const sx of [-1, 1]) {
      staticG.add(nm('warehouseWallFan', at(rbox(bar, fh - bar * 2, fd, M.steel, BEVEL_PRESET.plate), vx + sx * (fw / 2 - bar / 2), fanY, fanZ)));
    }
    // Rongga gelap & hub kipas bundar di belakang louver
    staticG.add(nm('warehouseWallFanCavity', at(rbox(fw - bar * 2, fh - bar * 2, 0.04, mats.interiorDark, { bevel: 0 }), vx, fanY, fanZ + 0.06)));
    const hub = cyl(0.14, 0.14, 0.08, M.darkSteel);
    hub.rotation.x = Math.PI / 2;
    staticG.add(nm('warehouseWallFanHub', at(hub, vx, fanY, fanZ + 0.01)));
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.014, arcSeg(0.014), arcSeg(0.36)), M.steel);
    ring.position.set(vx, fanY, fanZ - 0.02);
    staticG.add(nm('warehouseWallFanGuard', ring));
    // 5 bilah kisi louver miring 25° penolak hujan
    for (let li = 0; li < 5; li++) {
      const ly = fanY - 0.34 + li * 0.17;
      const slat = rbox(fw - bar * 2.1, 0.022, 0.14, M.darkSteel, { bevel: 0.003 });
      slat.position.set(vx, ly, fanZ - 0.08);
      slat.rotation.x = -25 * DEG;
      staticG.add(nm('warehouseWallFanLouver', slat));
    }
    // Tudung pelindung hujan miring di atas kipas
    const fHood = rbox(fw + 0.12, 0.04, 0.36, M.darkSteel, BEVEL_PRESET.plate);
    fHood.position.set(vx, fanY + fh / 2 + 0.02, fanZ - 0.14);
    fHood.rotation.x = -18 * DEG;
    staticG.add(nm('warehouseWallFanHood', fHood));
  }

  // --- 4. Kusen gerbang truk + kanopi hujan + bollard pelindung kuning + 2 daun gerbang roll-up (joint serviceDoor) ---
  const apronTopY = floorH * 0.7;
  const doorLeaves = [];
  for (const dcx of doorCenters) {
    // Kusen baja gelap membungkus penuh tebal dinding (z = halfZ-0,38..halfZ+0,10, 0 koplanar R-SURF-02) & kotak gulungan drum
    staticG.add(nm('bayDoorFrame', at(rbox(doorW + 0.36, 0.18, 0.48, M.darkSteel, BEVEL_PRESET.steel), dcx, floorH + doorH + 0.09, halfZ - 0.14)));
    staticG.add(nm('bayDoorDrumBox', at(rbox(doorW + 0.28, 0.44, 0.42, M.darkSteel, BEVEL_PRESET.steel), dcx, floorH + doorH + 0.36, halfZ + 0.14)));
    for (const sx of [-1, 1]) {
      staticG.add(nm('bayDoorFrame', at(rbox(0.16, doorH, 0.48, M.darkSteel, BEVEL_PRESET.steel), dcx + sx * (doorW / 2 + 0.08), floorH + doorH / 2, halfZ - 0.14)));
      // Bollard keselamatan kuning berpelat dasar menapak tepat di atas apron truk (y = apronTopY = 0,14 m, 0 melayang R-MATE-02!)
      const bx = dcx + sx * (doorW / 2 + 0.32);
      const bz = halfZ + 0.44;
      staticG.add(nm('bayBollardBasePlate', at(cyl(0.145, 0.145, 0.026, M.darkSteel), bx, apronTopY + 0.013, bz)));
      staticG.add(nm('baySafetyBollard', at(cyl(0.085, 0.085, 1.15, M.safetyYel), bx, apronTopY + 0.026 + 0.575, bz)));
    }
    // Kanopi hujan miring + 2 batang tarik berbraket dinding di atas gerbang
    const can = rbox(doorW + 0.9, 0.08, 1.45, M.darkSteel, BEVEL_PRESET.plate);
    can.position.set(dcx, floorH + doorH + 0.62, halfZ + 0.72);
    can.rotation.x = 12 * DEG;
    staticG.add(nm('bayRainCanopy', can));
    for (const sx of [-1, 1]) {
      const tx = dcx + sx * (doorW / 2 + 0.25);
      staticG.add(nm('bayCanopyBracket', at(rbox(0.14, 0.18, 0.08, M.darkSteel, BEVEL_PRESET.plate), tx, floorH + doorH + 1.35, halfZ - 0.04)));
      staticG.add(nm('bayCanopyTie', pipeBetween(
        new THREE.Vector3(tx, floorH + doorH + 0.50, halfZ + 1.25),
        new THREE.Vector3(tx, floorH + doorH + 1.35, halfZ - 0.02),
        0.022, M.steel
      )));
    }
    // Daun pintu roll-up bertekstur bilah horizontal (skala Y dari 1 → 0.06 menempel ke atas saat dibuka)
    const leaf = nm('bayDoorLeaf', at(rbox(doorW - 0.04, doorH - 0.04, 0.07, getRollDoorMaterial(), BEVEL_PRESET.plate), dcx, floorH + doorH / 2, halfZ - 0.02));
    root.add(leaf);
    doorLeaves.push(leaf);
  }

  // --- 5. Gundukan biji curah besar di dalam gudang (createBulkCargoVolume, R-BULK-01, sisi depan melandai 27° ke pintu!) ---
  const cargoW = lenX - wallT * 2 - 0.5;
  const cargoD = widZ - wallT * 2 - 1.6;
  const cargoMaxH = stemH + 2.4;
  const tan27 = Math.tan(27 * DEG);
  const cargoVol = createBulkCargoVolume({
    cavity: {
      height: cargoMaxH,
      xHalf: () => cargoW / 2,
      zHalf: () => cargoD / 2,
      yCeiling: (_x, z) => Math.min(wallH - 0.4, Math.max(0.05, (cargoD / 2 - z) * tan27 + 0.05)),
    },
    material: mats.grain,
    name: 'grainCargoPile',
    angleOfReposeDeg: 27,
    nx: 14,
    nz: 12,
  });
  cargoVol.mesh.position.set(0, floorH + 0.02, -0.45);
  root.add(cargoVol.mesh);

  mergeStaticByMaterial(staticG, 'warehouseStructure', { recursive: true });
  root.add(staticG);

  const st = { cargoLevel: 0.78 };
  const syncCargo = () => {
    const vis = showCargo && st.cargoLevel > 0.02;
    if (vis) {
      cargoVol.setLevel(st.cargoLevel);
    } else {
      cargoVol.setLevel(0);
    }
  };
  syncCargo();

  return {
    roofInletPos: new THREE.Vector3(0, ridgeY + monH + 0.23, 0),
    bottomOutletPos: new THREE.Vector3(-halfX, floorH + 1.0, 0),
    truckLoadBayPos: new THREE.Vector3(doorCenters[0], 0, halfZ + 1.5),
    doorCenters,
    doorW,
    doorH,
    floorH,
    halfZ,
    applyCargoLevel(v) { st.cargoLevel = v; syncCargo(); },
    applyDischargeGate() {},
    applyServiceDoor(v) {
      // Gulung ke atas masuk ke drum box
      const frac = Math.max(0.05, 1 - v * 0.95);
      for (const leaf of doorLeaves) {
        leaf.scale.y = frac;
        leaf.position.y = floorH + doorH - (doorH * frac) / 2;
      }
    },
    applyRoofHatch() {},
    applySweepAuger() {},
    peakY: ridgeY + monH,
  };
}
