// Lapis 2 — Kompleks Silo 2×4 (S1..S4 + SE1..SE4) + 4× Silo Corong Atret (SH1..SH4),
// 2× Bucket Elevator Masuk (E_in, E_west), 2× Receiving Pit (RP1, RP2 rata aspal),
// 8× Transfer Tower (X: 3 Masuk + 5 Keluar termasuk X_reclaim_south & X_reclaim_north),
// & Jaringan Conveyor Tertutup KHUSUS Dermaga Barat + Zona Silo
// (0 conveyor di Dermaga Utama; seluruh alur Masuk & Keluar patuh gravitasi & 0 tapak melayang!).
// R-COORD-01: +X = Barat (Kiri layar), -X = Timur (Kanan layar), +Z = Laut (Atas layar).
import * as THREE from 'three';
import { M } from '../core/materials.js';
import { at, nm, pipeBetween, tube } from '../core/helpers.js';
import grainSilo from '../assets/simpan/grain-silo/index.js';
import bucketElevator from '../assets/angkut/bucket-elevator/index.js';
import transferTower from '../assets/angkut/transfer-tower/index.js';
import enclosedConveyor from '../assets/angkut/enclosed-conveyor/index.js';
import receivingPit from '../assets/angkut/receiving-pit/index.js';
import { Y_DECK, STRUCTURES, EQUIP_POSES } from './layout.js';
import { flattenStaticGroup } from './optimasi.js';

const box = (w, h, d, mat) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);

function setCastShadow(root, enabled) {
  root.traverse((o) => {
    if (o.isMesh) o.castShadow = enabled;
  });
}

// Hopper terima bergerak (open traveling receiving hopper) yang menunggangi V_west_pier_unload tepat di bawah U_unloader.outChute
function buildTravelingReceivingHopper(chuteMat, darkMat, rubberMat) {
  const g = new THREE.Group();
  g.name = 'uTravelingHopper';
  // Kerangka bodi pengapit tudung conveyor (Y = 4,90..5,65 m di atas Y_DECK = 3,50 → lokal Y = 0..1,20 dari yBase = 4,55)
  // Menggunakan koordinat dunia Y langsung (grup ditempatkan di x = 255,5, y = 0, z = uZ)
  const w = 1.66, d = 2.60;
  // 2 pelat sisi pengapit selubung + 4 roda rel pemandu di atas plinth (Y = 4,55..5,55)
  for (const sx of [-1, 1]) {
    g.add(nm('hopperSideWall', at(box(0.08, 0.92, d, darkMat), sx * (w / 2), 5.06, 0)));
    for (const sz of [-0.95, 0.95]) {
      g.add(nm('hopperWheel', at(box(0.14, 0.24, 0.24, chuteMat), sx * (w / 2 + 0.06), 4.68, sz)));
    }
  }
  // Corong terbuka 4 sisi di atas tudung (mulut atas tepat di Y = 5,75 m = U_unloader.outChute, tanpa tutup pejal!)
  const mouthW = 1.24, mouthD = 1.36, wallH = 0.56, wallT = 0.06;
  const mouthCenterY = 5.75 - wallH / 2;
  for (const sx of [-1, 1]) {
    g.add(nm('hopperFunnelWall', at(box(wallT, wallH, mouthD, chuteMat), sx * (mouthW / 2 - wallT / 2), mouthCenterY, 0)));
  }
  for (const sz of [-1, 1]) {
    g.add(nm('hopperFunnelWall', at(box(mouthW - wallT * 2, wallH, wallT, chuteMat), 0, mouthCenterY, sz * (mouthD / 2 - wallT / 2))));
  }
  // Flens bibir atas & rok karet penyegel tepat bertemu U_unloader.outChute (Y = 5,75 m)
  for (const sx of [-1, 1]) {
    g.add(nm('hopperRubberSkirt', at(box(0.07, 0.14, mouthD + 0.08, rubberMat), sx * (mouthW / 2 + 0.02), 5.78, 0)));
  }
  for (const sz of [-1, 1]) {
    g.add(nm('hopperRubberSkirt', at(box(mouthW + 0.08, 0.14, 0.07, rubberMat), 0, 5.78, sz * (mouthD / 2 + 0.02))));
  }
  // Rongga gelap di dalam mulut corong agar terlihat nyata terbuka menerima curahan biji
  g.add(nm('hopperIntakeThroat', at(box(mouthW - wallT * 2 - 0.04, 0.06, mouthD - wallT * 2 - 0.04, M.rubber), 0, 5.42, 0)));
  return g;
}

export function buildJaringanCurah(assets, { cargoType = 'Gandum', cutawaySilo3 = false } = {}) {
  const group = new THREE.Group();
  group.name = 'dunia:jaringanCurah';

  const conveyors = [];
  const elevators = [];

  // 1a. 4× Flat-Bottom Silo Baris Selatan Ø 18 m (S1..S4 di Z = -102 m)
  const flatPreset = grainSilo.presets['Silo Dasar Datar 18 m (GSI 40-Series · Gandum)'] || {};
  for (const s of STRUCTURES.silos) {
    const silo = grainSilo.create({
      ...flatPreset,
      cargoType,
      cutaway: s.cutaway && cutawaySilo3,
    });
    silo.root.position.set(s.x, Y_DECK, s.z);
    silo.root.rotation.y = s.rotY ?? 0;
    group.add(silo.root);
    assets[s.id] = silo;
  }

  // 1b. 4× Flat-Bottom Silo Ekspor Baris Utara Ø 18 m (SE1..SE4 di Z = -73 m)
  for (const s of STRUCTURES.exportSilos) {
    const silo = grainSilo.create({
      ...flatPreset,
      cargoType,
      cutaway: false,
    });
    silo.root.position.set(s.x, Y_DECK, s.z);
    silo.root.rotation.y = s.rotY ?? 0;
    group.add(silo.root);
    assets[s.id] = silo;
  }

  // 2. 4× Hopper-Bottom Silo Atret Truk Pendek (SH1..SH4 di X = +141,5 m, kolong 4,5 m terbuka ke jalan pinggir X = +124 m)
  const hopperPreset = grainSilo.presets['Silo Corong Drive-Through Truk (GSI/CESCO · Jagung)'] || {};
  for (const sh of STRUCTURES.hopperSilos) {
    const hs = grainSilo.create({ ...hopperPreset, cargoType });
    hs.root.position.set(sh.x, Y_DECK, sh.z);
    hs.root.rotation.y = sh.rotY;
    group.add(hs.root);
    assets[sh.id] = hs;
  }

  // 3. 4× Bucket Elevator: 2× 24 m Alur Masuk (E_in, E_west) + 2× 14 m Pengangkat Reclaim Ringkas (E_reclaim_south, E_reclaim_north)
  const elevBase = bucketElevator.presets['Bucket Elevator 24 m + Menara (Cocok Silo 18 m · Gandum)'] || {};
  const addElevator = (id, spec, opts = {}) => {
    const e = bucketElevator.create({ ...elevBase, ...opts, cargoType });
    e.root.position.set(spec.x, Y_DECK, spec.z);
    e.root.rotation.y = spec.rotY;
    group.add(e.root);
    assets[id] = e;
    elevators.push(e);
    return e;
  };
  const eIn = addElevator('E_in', STRUCTURES.eIn, { diverterMode: 'twoWay' });
  const eWest = addElevator('E_west', STRUCTURES.eWest, { diverterMode: 'single' });
  const eReclaimSouth = addElevator('E_reclaim_south', STRUCTURES.eReclaimSouth, { heightClass: '14 m', supportTower: false, diverterMode: 'single' });
  const eReclaimNorth = addElevator('E_reclaim_north', STRUCTURES.eReclaimNorth, { heightClass: '14 m', supportTower: false, diverterMode: 'single' });

  // 4. 8× Transfer Tower (X) khusus Dermaga Barat + Zona Silo (mode throughWall: proses transfer 100% di dalam menara!)
  const xtBase = transferTower.presets['Standar 9m (Galeri)'] || {};
  const addTower = (id, spec, opts) => {
    const xt = transferTower.create({ ...xtBase, throughWall: true, ...opts });
    xt.root.position.set(spec.x, Y_DECK, spec.z);
    xt.root.rotation.y = spec.rotY;
    group.add(xt.root);
    assets[id] = xt;
    return xt;
  };
  const galPortal = (face, galY) => ({ face, y: galY - 0.39, w: 1.56, h: 1.82 });
  const apronPortal = (face) => ({ face, y: 0.64, w: 1.56, h: 1.04 });

  // ALUR MASUK (Bongkar U Dermaga Barat Sisi Luar X=+255,5 + RP1/RP2 → Silo)
  const xPierUnload = addTower('X_pier_unload', STRUCTURES.xPierUnload, {
    portMode: '2 Arah (Lurus)', height: 10.0, platformY: 4.4,
    portals: [{ face: '-x', y: 8.04, w: 1.56, h: 1.94 }, galPortal('+x', 6.45)],
  });
  const xWestUnload = addTower('X_west_unload', STRUCTURES.xWestUnload, {
    portMode: '3 Arah (T)', height: 8.5, platformY: 4.0, keepBranchStub: true, sideOutLevel: 'Standar',
    portals: [galPortal('-x', 6.45), galPortal('+x', 4.85)],
  });
  const xInboundSw = addTower('X_inbound_sw', STRUCTURES.xInboundSw, {
    portMode: 'Belok 90° (L)', height: 7.2, platformY: 3.6,
    portals: [galPortal('-x', 4.85), galPortal('-z', 3.25)],
  });
  const xRpJunction = addTower('X_rp_junction', STRUCTURES.xRpJunction, {
    footprint: 'Besar (4,4×4,4 m)', portMode: 'Gabung 2→1 (R)', height: 6.2, platformY: 3.4,
    portals: [
      { face: '-z', u: -0.90, y: 0.64, w: 1.56, h: 1.04 },
      { face: '-z', u: +1.00, y: 3.25 - 0.39, w: 1.56, h: 1.82 },
      { face: '+x', u: 0, y: 1.32, w: 1.56, h: 1.24 },
    ],
  });
  // ALUR KELUAR (Reclaim 1 bentang S1..S4 & SE1..SE4 → X_reclaim_south/north + Bucket Elevator 14 m → Galeri Tinggi → X_load → X_west → X_pier → Muat L)
  const xReclaimSouth = addTower('X_reclaim_south', STRUCTURES.xReclaimSouth, {
    height: 12.85, platformY: 5.5, portMode: 'Belok 90° (R)',
    hasTopInlet: true, topInletOffset: [0, -1.25], topInletY: 13.60,
    portals: [apronPortal('+z'), galPortal('+x', 11.65)],
  });
  const xReclaimNorth = addTower('X_reclaim_north', STRUCTURES.xReclaimNorth, {
    height: 12.85, platformY: 5.5, portMode: 'Gabung 2→1 (R)',
    hasTopInlet: true, topInletOffset: [0, -1.25], topInletY: 13.60,
    portals: [apronPortal('+z'), galPortal('-x', 11.65), galPortal('+x', 9.85)],
  });
  const xLoad = addTower('X_load', STRUCTURES.xLoad, {
    height: 11.0, platformY: 5.0, portMode: 'Belok 90° (R)',
    portals: [galPortal('-z', 9.85), galPortal('-x', 8.15)],
  });
  const xWest = addTower('X_west', STRUCTURES.xWest, {
    height: 9.5, platformY: 4.5, portMode: 'Belok 90° (L)',
    portals: [galPortal('-x', 8.15), galPortal('-z', 6.45)],
  });
  const xPier = addTower('X_pier', STRUCTURES.xPier, {
    height: 8.5, platformY: 4.2, portMode: '2 Arah (Lurus)',
    portals: [galPortal('-x', 6.45), apronPortal('+x')],
  });

  // 5. 2× Receiving Pit Berkanopi (RP1 +178 & RP2 +220, Z = -126,00 m — menempel rata jalan aspal C_RP & bebas S1..S4!)
  const rpPreset = receivingPit.presets['Standar + Kanopi'] || {};
  const rps = [];
  for (const rpSpec of STRUCTURES.receivingPits) {
    const rpItem = receivingPit.create(rpPreset);
    rpItem.root.position.set(rpSpec.x, Y_DECK, rpSpec.z);
    rpItem.root.rotation.y = rpSpec.rotY;
    group.add(rpItem.root);
    assets[rpSpec.id] = rpItem;
    rps.push(rpItem);
  }
  const rp = rps[0];

  // 6. Jaringan Conveyor Tertutup — SEMUA galeri di y = Y_DECK (0 tapak melayang!) & 100% gravitasi valid!
  const apronPreset = enclosedConveyor.presets['Sabuk Tertutup — Datar Dermaga 1,20 m (Cocok Eco-Hopper)'] || {};
  const galPreset   = enclosedConveyor.presets['Sabuk Tertutup — Galeri Tinggi 6,4 m (Lintas Truk)'] || {};
  const incPreset   = enclosedConveyor.presets['Sabuk Tertutup — Tanjakan 15° (Hi Roller / Bruks · Gandum)'] || {};

  const addConveyor = (id, params, { x, y = Y_DECK, z, rotY = 0, castShadow = true }) => {
    const c = enclosedConveyor.create({ ...params, cargoType });
    c.root.position.set(x, y, z);
    c.root.rotation.y = rotY;
    if (!castShadow) setCastShadow(c.root, false);
    group.add(c.root);
    assets[id] = c;
    conveyors.push(c);
    return c;
  };

  group.updateMatrixWorld(true);
  const wPos = (asset, sock) => {
    const p = new THREE.Vector3();
    asset.sockets?.[sock]?.getWorldPosition(p);
    return p;
  };
  const alignSocketXZ = (conv, sockName, target) => {
    conv.root.updateMatrixWorld(true);
    const cur = wPos(conv, sockName);
    conv.root.position.x += target.x - cur.x;
    conv.root.position.z += target.z - cur.z;
    conv.root.updateMatrixWorld(true);
  };

  const eInHead     = wPos(eIn, 'headOut');     // (156.05, 25.70, -100.90) → SH1..SH4
  const eInHeadAlt  = wPos(eIn, 'headOutAlt');  // (156.05, 25.70, -102.00) → S4..S1
  const eInBoot     = wPos(eIn, 'bootIn');      // (152.65, 4.70, -101.45)
  const eWestHead   = wPos(eWest, 'headOut');   // (247.15, 25.70, -73.00)  → SE4..SE1
  const eWestBoot   = wPos(eWest, 'bootIn');    // (250.55, 4.70, -73.00)
  const eRecSHead   = wPos(eReclaimSouth, 'headOut'); // (244.75, 16.70, -90.40) → X_reclaim_south.inletTop
  const eRecNHead   = wPos(eReclaimNorth, 'headOut'); // (244.75, 16.70, -61.40) → X_reclaim_north.inletTop
  const xWestUnlBr  = wPos(xWestUnload, 'branchSide');
  const rp1Out      = wPos(rps[0], 'conveyorOut');       // (178.00, 4.70, -117.50)
  const rp2Out      = wPos(rps[1], 'conveyorOut');       // (220.00, 4.70, -117.50)

  // =========================================================================
  // 6A. ALUR MASUK A — BONGKAR KAPAL U (SISI LUAR DERMAGA BARAT X=+255,5) → E_west & E_in
  // =========================================================================
  // 6A-1. Conveyor datar bongkar dermaga di atas plinth beton menapak penuh (Y = 3,50..4,55 m → dischargeOut = 4,73 m!)
  const vWestPierUnload = addConveyor('V_west_pier_unload', { ...apronPreset, configuration: 'apron', spanLength: 222, walkway: false }, {
    x: 255.50, y: Y_DECK + 1.05, z: 147.00, rotY: Math.PI / 2, castShadow: false,
  });
  // 6A-2. Conveyor tanjakan 15° pangkal dermaga (kepala masuk penuh ke dalam X_pier_unload di Z = +6,00!)
  const vWestPierLift = addConveyor('V_west_pier_lift', { ...incPreset, configuration: 'inclined', spanLength: 32.54, walkway: true, headEnclosed: true }, {
    x: 255.50, y: Y_DECK, z: 21.30, rotY: Math.PI / 2, castShadow: true,
  });
  alignSocketXZ(vWestPierLift, 'feedIn', wPos(vWestPierUnload, 'dischargeOut'));

  // 6A-3. Galeri layang masuk bertingkat gravitasi (ujung ekor & kepala masuk penuh ke dalam menara transfer!)
  const vWestUnloadApproach = addConveyor('V_west_unload_approach', { ...galPreset, configuration: 'gallery', galleryY: 6.45, spanLength: 80.96, tailEnclosed: true, headEnclosed: true }, {
    x: 255.50, y: Y_DECK, z: -33.50, rotY: Math.PI / 2, castShadow: true,
  });
  alignSocketXZ(vWestUnloadApproach, 'feedIn', STRUCTURES.xPierUnload);

  const vInboundWest = addConveyor('V_inbound_west', { ...galPreset, configuration: 'gallery', galleryY: 4.85, spanLength: 44.56, tailEnclosed: true, headEnclosed: true }, {
    x: 255.50, y: Y_DECK, z: -94.30, rotY: Math.PI / 2, castShadow: false,
  });
  alignSocketXZ(vInboundWest, 'feedIn', STRUCTURES.xWestUnload);

  const vInboundSouth = addConveyor('V_inbound_south', { ...galPreset, configuration: 'gallery', galleryY: 3.25, spanLength: 106.56, tailEnclosed: true, headEnclosed: true }, {
    x: 203.20, y: Y_DECK, z: STRUCTURES.xInboundSw.z, rotY: Math.PI, castShadow: false,
  });
  alignSocketXZ(vInboundSouth, 'feedIn', STRUCTURES.xInboundSw);

  // =========================================================================
  // 6B. ALUR MASUK B — RECEIVING PIT (RP_pit & RP_pit_2) + V_inbound_south → X_rp_junction → V_rp_to_ein (menapak Y_DECK!) → saluran siku 3-segmen → E_in.bootIn
  // =========================================================================
  const vRpCollector = addConveyor('V_rp_collector', { ...apronPreset, configuration: 'apron', spanLength: 71.08, walkway: false, headEnclosed: true }, {
    x: 185.50, y: Y_DECK, z: rp2Out.z, rotY: Math.PI, castShadow: false,
  });
  alignSocketXZ(vRpCollector, 'feedIn', rp2Out);

  // Conveyor tanjakan 15° di X = 150,90 (menapak normal di Y_DECK = 3,50 m, 0 kaki tertanam; ekor 100% di dalam X_rp_junction!)
  const rpLiftX = STRUCTURES.xRpJunction.x;
  const vRpToEin = addConveyor('V_rp_to_ein', { ...incPreset, configuration: 'inclined', spanLength: 17.04, walkway: false, tailEnclosed: true }, {
    x: rpLiftX, y: Y_DECK, z: -109.00, rotY: -Math.PI / 2, castShadow: false,
  });
  alignSocketXZ(vRpToEin, 'feedIn', STRUCTURES.xRpJunction);

  // =========================================================================
  // 6C. ALUR MASUK ATAP SILO DATAR (S1..S4 & SE1..SE4) + ATAP SILO CORONG (SH1..SH4)
  // =========================================================================
  // Atap Silo Baris Selatan S4..S1 (Z = -102, panjang 76 m): feedIn tepat 0,000 m di bawah E_in.headOutAlt!
  const roofOldY = eInHeadAlt.y - 1.74;
  const vRoofOld = addConveyor('V_silo_roof_old', { ...galPreset, configuration: 'roof', spanLength: 76, color: 'Abu Baja' }, {
    x: eInHeadAlt.x + 36.05, y: roofOldY, z: eInHeadAlt.z, rotY: 0, castShadow: false,
  });
  alignSocketXZ(vRoofOld, 'feedIn', eInHeadAlt);

  // Atap Silo Baris Utara SE4..SE1 (Z = -73, panjang 83,7 m, rotY = PI): feedIn tepat 0,000 m di bawah E_west.headOut!
  const roofWestY = eWestHead.y - 1.74;
  const vRoofWest = addConveyor('V_silo_roof_west', { ...galPreset, configuration: 'roof', spanLength: 83.7, color: 'Abu Baja' }, {
    x: eWestHead.x - 39.85, y: roofWestY, z: eWestHead.z, rotY: Math.PI, castShadow: false,
  });
  alignSocketXZ(vRoofWest, 'feedIn', eWestHead);

  // Jembatan conveyor atas dari E_in.headOut (Z=-100,9) → V_ein_to_sh (Z=-99,4) → V_sh_roof (X=+141,5, Z=-99,4..-64) → SH1..SH4!
  const einToShFeed = new THREE.Vector3(eInHead.x, 23.60, -99.40);
  const vEinToSh = addConveyor('V_ein_to_sh', { ...galPreset, configuration: 'roof', spanLength: 17.15, walkway: false, color: 'Abu Baja' }, {
    x: 148.80, y: einToShFeed.y - 1.74, z: einToShFeed.z, rotY: Math.PI, castShadow: false,
  });
  alignSocketXZ(vEinToSh, 'feedIn', einToShFeed);
  const einToShOut = wPos(vEinToSh, 'dischargeOut');

  const shRoofY = Y_DECK + 16.56; // 20,06 m → roofConvBotY = 20,54 m (0,58 m di atas SH.roofInlet 19,96 m, sama dengan S1..S4!)
  const vShRoof = addConveyor('V_sh_roof', { ...galPreset, configuration: 'roof', spanLength: 38, walkway: true, color: 'Abu Baja' }, {
    x: 141.50, y: shRoofY, z: -80.40, rotY: -Math.PI / 2, castShadow: false,
  });
  alignSocketXZ(vShRoof, 'feedIn', { x: 141.50, z: einToShOut.z });

  // =========================================================================
  // 6D. ALUR KELUAR — RECLAIM 1 BENTANG PENUH → X_reclaim + E_reclaim (14 m) → GALERI TINGGI ATAS → X_load → X_west → X_pier → L_loader!
  // =========================================================================
  // Baris Selatan S4..S1 (Z = -90,40): 1 bentang lurus menerus tanpa putus langsung masuk ke dalam X_reclaim_south!
  const s4Out = wPos(assets.S4, 'bottomOutlet');
  const vReclaimSouth = addConveyor('V_reclaim_south', { ...apronPreset, configuration: 'apron', spanLength: 77.78, walkway: false, headEnclosed: true }, {
    x: 205.5, y: Y_DECK, z: s4Out.z, rotY: 0, castShadow: false,
  });
  alignSocketXZ(vReclaimSouth, 'feedIn', s4Out);

  // Baris Utara SE1..SE4 (Z = -61,40): 1 bentang lurus menerus tanpa putus langsung masuk ke dalam X_reclaim_north!
  const se1Out = wPos(assets.SE1, 'bottomOutlet');
  const vReclaimNorth = addConveyor('V_reclaim_north', { ...apronPreset, configuration: 'apron', spanLength: 77.78, walkway: false, headEnclosed: true }, {
    x: 205.5, y: Y_DECK, z: se1Out.z, rotY: 0, castShadow: false,
  });
  alignSocketXZ(vReclaimNorth, 'feedIn', se1Out);

  // Jembatan galeri tinggi atas dari puncak X_reclaim_south (11,65 m) → puncak X_reclaim_north (11,65 m) → X_load (9,85 m) → X_west (8,15 m) → X_pier (6,45 m) → V_west_pier_load!
  const vReclaimCross = addConveyor('V_reclaim_cross', { ...galPreset, configuration: 'gallery', galleryY: 11.65, spanLength: 30.96, walkway: false, tailEnclosed: true, headEnclosed: true }, {
    x: STRUCTURES.xReclaimSouth.x, y: Y_DECK, z: -75.90, rotY: -Math.PI / 2, castShadow: true,
  });
  alignSocketXZ(vReclaimCross, 'feedIn', STRUCTURES.xReclaimSouth);

  const vReclaimToLoad = addConveyor('V_reclaim_to_load', { ...galPreset, configuration: 'gallery', galleryY: 9.85, spanLength: 37.56, walkway: true, tailEnclosed: true, headEnclosed: true }, {
    x: STRUCTURES.xReclaimNorth.x, y: Y_DECK, z: -43.60, rotY: -Math.PI / 2, castShadow: true,
  });
  alignSocketXZ(vReclaimToLoad, 'feedIn', STRUCTURES.xReclaimNorth);

  // Kaki galeri digeser keluar badan jalan F_WEST_PIER (X=+230,3..+238,7): kolong bebas 12 m (lokal x = 229,4 − X dunia)
  const vLoadToWest = addConveyor('V_load_to_west', { ...galPreset, configuration: 'gallery', galleryY: 8.15, spanLength: 29.76, walkway: false, tailEnclosed: true, headEnclosed: true, supportXs: [-10.9, 0.6, 6.2, 11.58] }, {
    x: 229.40, y: Y_DECK, z: STRUCTURES.xLoad.z, rotY: Math.PI, castShadow: true,
  });
  alignSocketXZ(vLoadToWest, 'feedIn', STRUCTURES.xLoad);

  const vPierApproach = addConveyor('V_pier_approach', { ...galPreset, configuration: 'gallery', galleryY: 6.45, spanLength: 33.76, walkway: true, tailEnclosed: true, headEnclosed: true }, {
    x: 215.50, y: Y_DECK, z: -9.90, rotY: -Math.PI / 2, castShadow: true,
  });
  alignSocketXZ(vPierApproach, 'feedIn', STRUCTURES.xWest);

  const vWestPierLoad = addConveyor('V_west_pier_load', { ...apronPreset, configuration: 'apron', spanLength: 254.0, walkway: false, tailEnclosed: true }, {
    x: 215.50, y: Y_DECK, z: 132.00, rotY: -Math.PI / 2, castShadow: false,
  });
  alignSocketXZ(vWestPierLoad, 'feedIn', STRUCTURES.xPier);

  // =========================================================================
  // 7. SAMBUNGAN MEKANIS, CORONG GRAVITASI, PLINTH BETON, & PENYEGEL SOCKET-TO-SOCKET
  // =========================================================================
  group.updateMatrixWorld(true);
  const connSrc = new THREE.Group();
  connSrc.name = 'siloConnectorsSrc';
  const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const chuteMat = M.steel;
  const darkMat  = M.darkSteel;
  const concMat  = M.concreteDk;

  const addSquareDuct = (a, b, w = 0.62, h = 0.56) => {
    const dir = new THREE.Vector3().subVectors(b, a);
    const len = dir.length();
    if (len < 0.04) return;
    const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
    const m = box(len, h, w, chuteMat);
    m.position.copy(mid);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), dir.clone().normalize());
    connSrc.add(m);
    for (const pt of [a, b]) {
      const fl = box(0.10, h + 0.14, w + 0.14, darkMat);
      fl.position.copy(pt);
      fl.quaternion.copy(m.quaternion);
      connSrc.add(fl);
    }
  };

  // Helper saluran siku 3-segmen berflens (leher lurus sejajar flens awal → lutut → miring curam → lutut → leher lurus sejajar flens tujuan, 0 sudut patah!)
  const addMiteredChute = (a, b, topDir, botDir, w = 0.52, h = 0.52, legLen = 0.30) => {
    const tDir = topDir.clone().normalize();
    const bDir = botDir.clone().normalize();
    const p1 = a.clone().addScaledVector(tDir, legLen);
    const p2 = b.clone().addScaledVector(bDir, -legLen);
    const addSeg = (pA, pB, withFlangeA, withFlangeB) => {
      const d = new THREE.Vector3().subVectors(pB, pA);
      const l = d.length();
      if (l < 0.02) return;
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), d.clone().normalize());
      const seg = box(l, h, w, chuteMat);
      seg.position.copy(pA).addScaledVector(d, 0.5);
      seg.quaternion.copy(q);
      connSrc.add(seg);
      if (withFlangeA) {
        const fl = box(0.08, h + 0.14, w + 0.14, darkMat);
        fl.position.copy(pA);
        fl.quaternion.copy(q);
        connSrc.add(fl);
      }
      if (withFlangeB) {
        const fl = box(0.08, h + 0.14, w + 0.14, darkMat);
        fl.position.copy(pB);
        fl.quaternion.copy(q);
        connSrc.add(fl);
      }
    };
    addSeg(a, p1, true, false);
    addSeg(p1, p2, false, false);
    addSeg(p2, b, false, true);
    for (const kp of [p1, p2]) {
      connSrc.add(at(box(w + 0.06, h + 0.06, w + 0.06, darkMat), kp.x, kp.y, kp.z));
    }
  };

  // Helper tudung penutup kedap cuaca pada mulut masuk conveyor (0 lubang gandum terbuka ke langit!) + pipa lengkung hitam mulus
  const addIntakeTransitionHood = (pt) => {
    connSrc.add(at(box(1.14, 0.08, 1.14, darkMat), pt.x, pt.y + 0.04, pt.z));
    connSrc.add(at(box(0.84, 0.30, 0.84, darkMat), pt.x, pt.y + 0.22, pt.z));
    return v3(pt.x, pt.y + 0.36, pt.z);
  };
  const addCurvedChutePipe = (fromPt, toTopPt, r = 0.195) => {
    const dy = fromPt.y - toTopPt.y;
    const curve = new THREE.CatmullRomCurve3([
      fromPt.clone(),
      v3(fromPt.x, fromPt.y - dy * 0.28, fromPt.z),
      v3((fromPt.x + toTopPt.x) * 0.5, (fromPt.y + toTopPt.y) * 0.5, (fromPt.z + toTopPt.z) * 0.5),
      v3(toTopPt.x, toTopPt.y + dy * 0.28, toTopPt.z),
      toTopPt.clone(),
    ]);
    connSrc.add(tube(curve, r, darkMat, 16));
    connSrc.add(at(box(0.56, 0.07, 0.56, darkMat), fromPt.x, fromPt.y - 0.02, fromPt.z));
    connSrc.add(at(box(0.56, 0.07, 0.56, darkMat), toTopPt.x, toTopPt.y + 0.02, toTopPt.z));
  };

  // 7a. Plinth beton menapak penuh (Y = 3,50..4,55 m) di bawah V_west_pier_unload (0 tapak melayang!)
  connSrc.add(at(box(1.90, 1.05, 223.0, concMat), 255.50, Y_DECK + 0.525, 147.00));
  // Corong penyegel V_west_pier_unload.dischargeOut (4,73 m) → V_west_pier_lift.feedIn (4,70 m)
  const pierUnlOut = wPos(vWestPierUnload, 'dischargeOut');
  const pierLiftIn = wPos(vWestPierLift, 'feedIn');
  connSrc.add(at(box(0.86, 0.42, 0.86, darkMat), pierLiftIn.x, (pierUnlOut.y + pierLiftIn.y) / 2, pierLiftIn.z));

  // 7b. Corong transfer internal tertutup 100% DI DALAM seluruh 9 menara transfer (V_in.dischargeOut → V_out.feedIn)
  const internalDrops = [
    [wPos(vWestPierLift, 'dischargeOut'),       wPos(vWestUnloadApproach, 'inlet')],
    [wPos(vWestUnloadApproach, 'dischargeOut'), wPos(vInboundWest, 'feedIn')],
    [wPos(vInboundWest, 'dischargeOut'),        wPos(vInboundSouth, 'feedIn')],
    [wPos(vReclaimCross, 'dischargeOut'),       wPos(vReclaimToLoad, 'feedIn')],
    [wPos(vReclaimToLoad, 'dischargeOut'),      wPos(vLoadToWest, 'feedIn')],
    [wPos(vLoadToWest, 'dischargeOut'),         wPos(vPierApproach, 'feedIn')],
    [wPos(vPierApproach, 'dischargeOut'),       wPos(vWestPierLoad, 'feedIn')],
  ];
  for (const [pFrom, pTo] of internalDrops) {
    addSquareDuct(pFrom, pTo, 0.64, 0.64);
  }

  // 7c. Corong gravitasi curam 3-segmen berflens X_west_unload (dalam menara → cabang -X) → E_west.bootIn (250,55, 4,70, -73)
  const xWestDrop = wPos(vWestUnloadApproach, 'dischargeOut');
  addSquareDuct(xWestDrop, xWestUnlBr, 0.58, 0.54);
  addMiteredChute(xWestUnlBr, eWestBoot, v3(-1, 0, 0), v3(-1, 0, 0), 0.52, 0.52, 0.28);

  // 7d. Sambungan internal di dalam X_rp_junction (V_inbound_south + V_rp_collector → V_rp_to_ein) + corong terima RP1/RP2 + saluran siku 3-segmen V_rp_to_ein → E_in.bootIn!
  const inSouthOut = wPos(vInboundSouth, 'dischargeOut');
  const rpCollOut  = wPos(vRpCollector, 'dischargeOut');
  const rpToEinIn  = wPos(vRpToEin, 'feedIn');
  const rpToEinOut = wPos(vRpToEin, 'dischargeOut');
  addSquareDuct(inSouthOut, rpToEinIn, 0.60, 0.58);
  // Kotak transfer internal di dasar X_rp_junction menghubungkan V_rp_collector ke pangkal V_rp_to_ein (tertutup penuh di dalam menara)
  connSrc.add(at(box(1.10, 0.90, 1.50, darkMat), STRUCTURES.xRpJunction.x, Y_DECK + 0.50, (rpCollOut.z + rpToEinIn.z) / 2));
  connSrc.add(at(box(0.92, 0.34, 0.92, darkMat), rp1Out.x, rp1Out.y - 0.14, rp1Out.z));
  connSrc.add(at(box(0.92, 0.34, 0.92, darkMat), rp2Out.x, rp2Out.y - 0.14, rp2Out.z));
  addMiteredChute(rpToEinOut, eInBoot, v3(0, -1, 0), v3(1, 0, 0), 0.52, 0.52, 0.32);

  // 7e. Corong jatuh vertikal + pelana atap S1..S4 & SE1..SE4
  const roofConvBotY = roofOldY + 0.48;
  for (const s of [...STRUCTURES.silos, ...STRUCTURES.exportSilos]) {
    connSrc.add(at(box(0.72, 1.02, 0.72, chuteMat), s.x, Y_DECK + 20.68, s.z));
    connSrc.add(at(box(0.92, 0.10, 0.92, darkMat), s.x, Y_DECK + 20.36, s.z));
    for (const dx of [-3.4, 3.4]) {
      for (const dz of [-0.62, 0.62]) {
        connSrc.add(pipeBetween(
          v3(s.x + dx, roofConvBotY, s.z + dz),
          v3(s.x + dx, Y_DECK + 18.85, s.z + dz),
          0.075, darkMat, 'roofSaddleLeg', 8
        ));
      }
      connSrc.add(at(box(0.18, 0.14, 1.48, darkMat), s.x + dx, roofConvBotY - 0.06, s.z));
    }
  }

  // 7f. Kerah penyegel E_in.headOutAlt → V_silo_roof_old & E_west.headOut → V_silo_roof_west
  connSrc.add(at(box(0.86, 0.42, 0.86, darkMat), eInHeadAlt.x, eInHeadAlt.y - 0.06, eInHeadAlt.z));
  connSrc.add(at(box(0.86, 0.42, 0.86, darkMat), eWestHead.x,  eWestHead.y - 0.06,  eWestHead.z));

  // 7g. Jalur atap SH1..SH4: pipa lengkung mulus E_in.headOut → tudung tertutup V_ein_to_sh → pipa lengkung → tudung tertutup V_sh_roof → 4× corong vertikal SH1..SH4!
  const einToShHoodTop = addIntakeTransitionHood(einToShFeed);
  addCurvedChutePipe(eInHead, einToShHoodTop, 0.195);
  const shRoofFeed = wPos(vShRoof, 'feedIn');
  const shRoofHoodTop = addIntakeTransitionHood(shRoofFeed);
  addCurvedChutePipe(einToShOut, shRoofHoodTop, 0.205);
  // Menara rangka baja penopang jembatan V_ein_to_sh (menapak penuh di Y_DECK = 3,50 m pada celah bersih X = 148,5, Z = -99,4!)
  const supYTop = einToShFeed.y - 1.26;
  const supH = supYTop - Y_DECK;
  for (const sx of [-0.65, 0.65]) {
    for (const sz of [-0.55, 0.55]) {
      connSrc.add(at(box(0.22, supH, 0.22, darkMat), 148.50 + sx, Y_DECK + supH / 2, -99.40 + sz));
      connSrc.add(at(box(0.48, 0.22, 0.48, concMat), 148.50 + sx, Y_DECK + 0.11, -99.40 + sz));
    }
    connSrc.add(at(box(0.22, 0.24, 1.36, darkMat), 148.50 + sx, supYTop, -99.40));
  }
  for (let by = Y_DECK + 4.0; by < supYTop - 1.5; by += 4.5) {
    connSrc.add(at(box(1.42, 0.14, 1.22, darkMat), 148.50, by, -99.40));
  }
  // Penopang ujung barat V_sh_roof di atas ujung selatan (X = 141,5, Z = -99,4)
  for (const sx of [-0.62, 0.62]) {
    const shEndH = shRoofY + 0.48 - Y_DECK;
    connSrc.add(at(box(0.20, shEndH, 0.20, darkMat), 141.50 + sx, Y_DECK + shEndH / 2, -99.40));
    connSrc.add(at(box(0.44, 0.20, 0.44, concMat), 141.50 + sx, Y_DECK + 0.10, -99.40));
  }
  connSrc.add(at(box(1.50, 0.22, 0.24, darkMat), 141.50, shRoofY + 0.42, -99.40));
  // 4× corong jatuh vertikal + kaki pelana atap SH1..SH4 (0 kemiringan dangkal, 0 tabrakan!)
  const shConvBotY = shRoofY + 0.48;
  for (const sh of STRUCTURES.hopperSilos) {
    connSrc.add(at(box(0.62, 0.88, 0.62, chuteMat), sh.x, Y_DECK + 16.72, sh.z));
    connSrc.add(at(box(0.84, 0.10, 0.84, darkMat), sh.x, Y_DECK + 16.46, sh.z));
    for (const dz of [-1.8, 1.8]) {
      for (const dx of [-0.58, 0.58]) {
        connSrc.add(pipeBetween(
          v3(sh.x + dx, shConvBotY, sh.z + dz),
          v3(sh.x + dx, Y_DECK + 15.20, sh.z + dz),
          0.065, darkMat, 'shRoofSaddleLeg', 8
        ));
      }
      connSrc.add(at(box(1.36, 0.12, 0.16, darkMat), sh.x, shConvBotY - 0.05, sh.z + dz));
    }
  }

  // 7h. Sambungan Reclaim Bawah (S1..S4 & SE1..SE4) → V_reclaim_south/north (1 bentang masuk menara) → boot E_reclaim_south/north → vertikal 90° masuk atap X_reclaim → galeri tinggi!
  for (const sid of ['SE2', 'SE3', 'SE4', 'S3', 'S2', 'S1']) {
    const sp = wPos(assets[sid], 'bottomOutlet');
    connSrc.add(at(box(0.84, 0.24, 0.84, darkMat), sp.x, sp.y - 0.12, sp.z));
    connSrc.add(at(box(0.96, 0.05, 0.96, chuteMat), sp.x, sp.y - 0.025, sp.z));
  }
  const addReclaimElevatorLink = (vRec, xTow, eRec, vOut) => {
    const recOut = wPos(vRec, 'dischargeOut');
    const ePos = eRec.root.position;
    const xPos = xTow.root.position;
    // Kotak boot tertutup di dasar menara menyalurkan curahan V_reclaim langsung ke boot E_reclaim (menapak Y_DECK, 0 celah!)
    const ductLen = Math.max(1.2, (ePos.x - 0.35) - (recOut.x - 0.40));
    const ductCx = (recOut.x - 0.40 + ePos.x - 0.35) / 2;
    connSrc.add(at(box(ductLen, 0.22, 0.86, concMat), ductCx, Y_DECK + 0.11, xPos.z));
    connSrc.add(at(box(ductLen, 0.58, 0.72, darkMat), ductCx, Y_DECK + 0.50, xPos.z));
    // Pengaku baja horizontal mengikat bodi E_reclaim (tanpa menara terpisah) ke rangka H-beam menara transfer
    const tieLen = (ePos.x - 0.50) - (xPos.x + 1.68);
    const tieCx = (xPos.x + 1.68 + ePos.x - 0.50) / 2;
    for (const ty of [Y_DECK + 6.0, Y_DECK + 11.8]) {
      for (const sz of [-0.34, 0.34]) {
        connSrc.add(at(box(tieLen, 0.14, 0.12, darkMat), tieCx, ty, xPos.z + sz));
      }
    }
    // Kerah penyegel vertikal 90° tepat di bawah E_reclaim.headOut (0,00 m XZ — seragam E_west!) + saluran miring curam DI DALAM menara menuju V_out.feedIn
    const eHead = wPos(eRec, 'headOut');
    const xTop = wPos(xTow, 'inletTop');
    const outFeed = wPos(vOut, 'feedIn');
    connSrc.add(at(box(0.86, 0.38, 0.86, darkMat), eHead.x, eHead.y - 0.04, eHead.z));
    addSquareDuct(v3(xTop.x, xTop.y - 0.80, xTop.z), outFeed, 0.58, 0.56);
  };
  addReclaimElevatorLink(vReclaimSouth, xReclaimSouth, eReclaimSouth, vReclaimCross);
  addReclaimElevatorLink(vReclaimNorth, xReclaimNorth, eReclaimNorth, vReclaimToLoad);

  // Gabungkan seluruh sambungan mekanis statis menjadi ~3 mesh (hemat draw call!)
  const connFlat = flattenStaticGroup(connSrc, 'flat:siloConnectors', { castShadow: true, receiveShadow: true });
  connSrc.traverse((o) => { if (o.isMesh) o.geometry?.dispose(); });
  group.add(connFlat.group);
  assets.V_siloConnectors = { root: connFlat.group, instanceCount: 1, dispose: () => connFlat.dispose() };

  // 8. Hopper terima bergerak (terbuka) di atas V_west_pier_unload mengikuti posisi kerja/parkir U_unloader
  const uHopper = buildTravelingReceivingHopper(chuteMat, darkMat, M.rubber);
  uHopper.position.set(255.50, 0, EQUIP_POSES.U.work.z);
  group.add(uHopper);
  assets.V_uTravelingHopper = { root: uHopper, instanceCount: 1 };

  return {
    group,
    conveyors,
    elevators,
    rp,
    rps,
    setUnloaderZ(z) {
      uHopper.position.z = z;
      uHopper.updateMatrixWorld(true);
    },
    setFlow(mode) {
      const unloadOn = mode === 'unload' || mode === 'both';
      const loadOn = mode === 'load' || mode === 'both';
      for (const c of conveyors) c.set?.('cargoFlow', unloadOn || loadOn ? 0.75 : 0);
      eIn.set?.('cargoFlow', unloadOn ? 0.75 : 0);
      eWest.set?.('cargoFlow', unloadOn ? 0.75 : 0);
      eReclaimSouth.set?.('cargoFlow', loadOn ? 0.75 : 0);
      eReclaimNorth.set?.('cargoFlow', loadOn ? 0.75 : 0);
    },
    update(t, dt) {
      for (const c of conveyors) c.update?.(t, dt);
      for (const e of elevators) e.update?.(t, dt);
      for (const r of rps) r.update?.(t, dt);
    },
    dispose() {
      connFlat.dispose();
    },
  };
}
