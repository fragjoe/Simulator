// Lapis 2 — Kompleks Silo 2×4 (S1..S4 + SE1..SE4) + 4× Silo Corong Atret (SH1..SH4),
// 2× Bucket Elevator Masuk (E_in, E_west), 2× Receiving Pit (RP1, RP2 rata aspal),
// 8× Transfer Tower (X: 3 Masuk + 5 Keluar termasuk X_reclaim_south & X_reclaim_north),
// & Jaringan Conveyor Tertutup KHUSUS Dermaga Barat + Zona Silo
// (0 conveyor di Dermaga Utama; seluruh alur Masuk & Keluar patuh gravitasi & 0 tapak melayang!).
// R-COORD-01: +X = Barat (Kiri layar), -X = Timur (Kanan layar), +Z = Laut (Atas layar).
import * as THREE from 'three';
import { M } from '../core/materials.js';
import { at, nm, pipeBetween } from '../core/helpers.js';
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

export function buildJaringanCurah(assets, { cargoType = 'Gandum', cutawaySilo3 = true } = {}) {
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

  // 3. 2× Bucket Elevator 24 m khusus Alur Masuk (E_in 2-arah → S1..S4 & SH1..SH4; E_west 1-arah → SE1..SE4; E_out ditiadakan!)
  const elevBase = bucketElevator.presets['Bucket Elevator 24 m + Menara (Cocok Silo 18 m · Gandum)'] || {};
  const addElevator = (id, spec, diverterMode = 'single') => {
    const e = bucketElevator.create({ ...elevBase, diverterMode, cargoType });
    e.root.position.set(spec.x, Y_DECK, spec.z);
    e.root.rotation.y = spec.rotY;
    group.add(e.root);
    assets[id] = e;
    elevators.push(e);
    return e;
  };
  const eIn = addElevator('E_in', STRUCTURES.eIn, 'twoWay');
  const eWest = addElevator('E_west', STRUCTURES.eWest, 'single');

  // 4. 8× Transfer Tower (X) khusus Dermaga Barat + Zona Silo (0 menara di Dermaga Utama; seluruh arah inlet/outlet benar!)
  const xtBase = transferTower.presets['Standar 9m (Galeri)'] || {};
  const addTower = (id, spec, opts) => {
    const xt = transferTower.create({ ...xtBase, ...opts });
    xt.root.position.set(spec.x, Y_DECK, spec.z);
    xt.root.rotation.y = spec.rotY;
    group.add(xt.root);
    assets[id] = xt;
    return xt;
  };
  // ALUR MASUK (Bongkar U Dermaga Barat Sisi Luar X=+255,5 → Silo)
  const xPierUnload = addTower('X_pier_unload', STRUCTURES.xPierUnload, { portMode: '2 Arah (Lurus)', sideOutLevel: 'Galeri (6,5 m)', height: 9.0 });
  const xWestUnload = addTower('X_west_unload', STRUCTURES.xWestUnload, { portMode: '3 Arah (T)',     sideOutLevel: 'Galeri (6,5 m)', height: 8.5 });
  const xInboundSw  = addTower('X_inbound_sw',  STRUCTURES.xInboundSw,  { portMode: 'Belok 90° (L)',  sideOutLevel: 'Galeri (6,5 m)', height: 8.5 });
  // ALUR KELUAR (Reclaim Bawah S1..S4 & SE1..SE4 → X_reclaim_south → X_reclaim_north → V_reclaim_to_load 15° → X_load → X_west → X_pier → Muat L)
  const xReclaimSouth = addTower('X_reclaim_south', STRUCTURES.xReclaimSouth, {
    footprint: 'Ringkas (2,8×2,8 m)', height: 5.5, portMode: 'Belok 90° (R)', sideInLevel: 'Rendah (2,0 m)', sideOutLevel: 'Bawah (1,2 m)',
  });
  const xReclaimNorth = addTower('X_reclaim_north', STRUCTURES.xReclaimNorth, {
    footprint: 'Ringkas (2,8×2,8 m)', height: 5.5, portMode: 'Gabung 2→1 (R)', sideInLevel: 'Rendah (2,0 m)', sideOutLevel: 'Bawah (1,2 m)',
  });
  const xLoad = addTower('X_load', STRUCTURES.xLoad, { portMode: 'Belok 90° (R)', sideOutLevel: 'Galeri (6,5 m)', height: 8.5 });
  const xWest = addTower('X_west', STRUCTURES.xWest, { portMode: 'Belok 90° (L)', sideOutLevel: 'Galeri (6,5 m)', height: 8.5 });
  const xPier = addTower('X_pier', STRUCTURES.xPier, { portMode: '2 Arah (Lurus)', sideOutLevel: 'Standar',     height: 8.5 });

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
  const eWestHead   = wPos(eWest, 'headOut');   // (245.45, 25.70, -73.00)  → SE4..SE1
  const eWestBoot   = wPos(eWest, 'bootIn');    // (248.85, 4.70, -73.00)
  const xRecSouthIn = wPos(xReclaimSouth, 'inletSide');  // (241.35, 5.50, -90.40)
  const xRecSouthOut = wPos(xReclaimSouth, 'outletSide');// (243.30, 4.70, -88.45)
  const xRecNorthIn = wPos(xReclaimNorth, 'inletSide');  // (241.35, 5.50, -61.40)
  const xRecNorthBr = wPos(xReclaimNorth, 'inletBranch');// (243.30, 7.10, -63.35)
  const xRecNorthOut = wPos(xReclaimNorth, 'outletSide');// (243.30, 4.70, -59.45)
  const xLoadSideIn = wPos(xLoad, 'inletSide');          // (243.30, 10.10, -28.35)
  const xPierOut    = wPos(xPier, 'outletSide');         // (215.50, 6.73, 8.35)
  const xPierUnlIn  = wPos(xPierUnload, 'inletSide');    // (255.50, 10.60, 8.35)
  const xWestUnlBr  = wPos(xWestUnload, 'branchSide');   // (253.15, 9.95, -73.00)
  const rp1Out      = wPos(rps[0], 'conveyorOut');       // (178.00, 4.70, -117.50)
  const rp2Out      = wPos(rps[1], 'conveyorOut');       // (220.00, 4.70, -117.50)

  // =========================================================================
  // 6A. ALUR MASUK A — BONGKAR KAPAL U (SISI LUAR DERMAGA BARAT X=+255,5) → E_west & E_in
  // =========================================================================
  // 6A-1. Conveyor datar bongkar dermaga di atas plinth beton menapak penuh (Y = 3,50..4,55 m → dischargeOut = 4,73 m!)
  const vWestPierUnload = addConveyor('V_west_pier_unload', { ...apronPreset, configuration: 'apron', spanLength: 222, walkway: false }, {
    x: 255.50, y: Y_DECK + 1.05, z: 147.00, rotY: Math.PI / 2, castShadow: false,
  });
  // 6A-2. Conveyor tanjakan 15° pangkal dermaga (mengangkat 4,70 m → 10,77 m masuk gravitasi ke X_pier_unload.inletSide 10,60 m!)
  const vWestPierLift = addConveyor('V_west_pier_lift', { ...incPreset, configuration: 'inclined', spanLength: 30, walkway: true }, {
    x: 255.50, y: Y_DECK, z: 22.90, rotY: Math.PI / 2, castShadow: true,
  });
  alignSocketXZ(vWestPierLift, 'feedIn', wPos(vWestPierUnload, 'dischargeOut'));

  // 6A-3. Galeri layang masuk (y = Y_DECK = 3,50 m — 0 tapak melayang!): X_pier_unload (+6) → X_west_unload (-73) → X_inbound_sw (-114,5) → V_inbound_south (Z=-114,5)
  const vWestUnloadApproach = addConveyor('V_west_unload_approach', { ...galPreset, configuration: 'gallery', spanLength: 74 }, {
    x: 255.50, y: Y_DECK, z: -33.50, rotY: Math.PI / 2, castShadow: true,
  });
  const vInboundWest = addConveyor('V_inbound_west', { ...galPreset, configuration: 'gallery', spanLength: 37 }, {
    x: 255.50, y: Y_DECK, z: -93.75, rotY: Math.PI / 2, castShadow: false,
  });
  const vInboundSouth = addConveyor('V_inbound_south', { ...galPreset, configuration: 'gallery', spanLength: 102 }, {
    x: 201.90, y: Y_DECK, z: STRUCTURES.xInboundSw.z, rotY: Math.PI, castShadow: false,
  });

  // =========================================================================
  // 6B. ALUR MASUK B — RECEIVING PIT (RP_pit & RP_pit_2 Z=-126) → V_rp_collector → V_rp_to_ein (X=150,90 bebas tiang E_in!) → corong 45,6° → E_in.bootIn
  // =========================================================================
  const vRpCollector = addConveyor('V_rp_collector', { ...apronPreset, configuration: 'apron', spanLength: 71.08, walkway: false }, {
    x: 185.50, y: Y_DECK, z: rp2Out.z, rotY: Math.PI, castShadow: false,
  });
  alignSocketXZ(vRpCollector, 'feedIn', rp2Out);

  // Conveyor tanjakan 15° di X = 150,90 (sepenuhnya DI LUAR tapak & tiang menara E_in X=152,40!),
  // kepala naik ke Y = 6,49 m lalu corong gravitasi 45,6° masuk bersih lewat sisi -X terbuka ke E_in.bootIn (152,65, 4,70)!
  const rpCollOut = wPos(vRpCollector, 'dischargeOut');
  const rpLiftX = 150.90;
  const vRpToEin = addConveyor('V_rp_to_ein', { ...incPreset, configuration: 'inclined', spanLength: 17.95, walkway: false }, {
    x: rpLiftX, y: Y_DECK - 1.05, z: -109.50, rotY: -Math.PI / 2, castShadow: false,
  });
  alignSocketXZ(vRpToEin, 'feedIn', { x: rpLiftX, z: rpCollOut.z });

  // =========================================================================
  // 6C. ALUR MASUK ATAP SILO DATAR (S1..S4 & SE1..SE4) + ATAP SILO CORONG (SH1..SH4)
  // =========================================================================
  // Atap Silo Baris Selatan S4..S1 (Z = -102, panjang 76 m): feedIn tepat 0,000 m di bawah E_in.headOutAlt!
  const roofOldY = eInHeadAlt.y - 1.74;
  const vRoofOld = addConveyor('V_silo_roof_old', { ...galPreset, configuration: 'roof', spanLength: 76, color: 'Abu Baja' }, {
    x: eInHeadAlt.x + 36.05, y: roofOldY, z: eInHeadAlt.z, rotY: 0, castShadow: false,
  });
  alignSocketXZ(vRoofOld, 'feedIn', eInHeadAlt);

  // Atap Silo Baris Utara SE4..SE1 (Z = -73, panjang 82 m, rotY = PI): feedIn tepat 0,000 m di bawah E_west.headOut!
  const roofWestY = eWestHead.y - 1.74;
  const vRoofWest = addConveyor('V_silo_roof_west', { ...galPreset, configuration: 'roof', spanLength: 82, color: 'Abu Baja' }, {
    x: eWestHead.x - 39.05, y: roofWestY, z: eWestHead.z, rotY: Math.PI, castShadow: false,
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
  // 6D. ALUR KELUAR — RECLAIM BAWAH ALL 8 SILO DATAR (S1..S4 & SE1..SE4) → X_reclaim_south → X_reclaim_north → V_reclaim_to_load (15°) → X_load → X_west → X_pier → L_loader!
  // =========================================================================
  // Baris Selatan S4..S1 (Z = -90,40): datar menyapu S4→S1 ke X=228,80 lalu tanjakan 15° V_reclaim_south_infeed masuk X_reclaim_south.inletSide (Y=5,50 m)
  const s4Out = wPos(assets.S4, 'bottomOutlet');
  const vReclaimSouth = addConveyor('V_reclaim_south', { ...apronPreset, configuration: 'apron', spanLength: 62.78, walkway: false }, {
    x: 198.0, y: Y_DECK, z: s4Out.z, rotY: 0, castShadow: false,
  });
  alignSocketXZ(vReclaimSouth, 'feedIn', s4Out);

  const rsOut = wPos(vReclaimSouth, 'dischargeOut');
  const vReclaimSouthInfeed = addConveyor('V_reclaim_south_infeed', { ...incPreset, configuration: 'inclined', spanLength: 14.40, walkway: false }, {
    x: 235.0, y: Y_DECK - 1.05, z: s4Out.z, rotY: 0, castShadow: false,
  });
  alignSocketXZ(vReclaimSouthInfeed, 'feedIn', rsOut);

  // Conveyor penghubung tanjakan 15° V_reclaim_cross (X=243,30, bebas SE4 & E_west!) dari X_reclaim_south (Z=-90,4) → X_reclaim_north.inletBranch (Z=-63,35, Y=7,10 m)
  const vReclaimCross = addConveyor('V_reclaim_cross', { ...incPreset, configuration: 'inclined', spanLength: 25.00, walkway: false }, {
    x: STRUCTURES.xReclaimSouth.x, y: Y_DECK - 1.05, z: -76.0, rotY: -Math.PI / 2, castShadow: false,
  });
  alignSocketXZ(vReclaimCross, 'feedIn', { x: STRUCTURES.xReclaimSouth.x, z: -87.45 });

  // Baris Utara SE1..SE4 (Z = -61,40): datar menyapu SE1→SE4 ke X=228,80 lalu tanjakan 15° V_reclaim_north_infeed masuk X_reclaim_north.inletSide (Y=5,50 m)
  const se1Out = wPos(assets.SE1, 'bottomOutlet');
  const vReclaimNorth = addConveyor('V_reclaim_north', { ...apronPreset, configuration: 'apron', spanLength: 62.78, walkway: false }, {
    x: 198.0, y: Y_DECK, z: se1Out.z, rotY: 0, castShadow: false,
  });
  alignSocketXZ(vReclaimNorth, 'feedIn', se1Out);

  const rnOut = wPos(vReclaimNorth, 'dischargeOut');
  const vReclaimNorthInfeed = addConveyor('V_reclaim_north_infeed', { ...incPreset, configuration: 'inclined', spanLength: 14.40, walkway: false }, {
    x: 235.0, y: Y_DECK - 1.05, z: se1Out.z, rotY: 0, castShadow: false,
  });
  alignSocketXZ(vReclaimNorthInfeed, 'feedIn', rnOut);

  // Conveyor tanjakan utama 15° V_reclaim_to_load (X=243,30, 32 m, dengan catwalk): mengangkat gabungan 8 silo dari X_reclaim_north (Z=-59,45) → X_load.inletSide (Z=-28,35, Y=10,10 m)!
  const vReclaimToLoad = addConveyor('V_reclaim_to_load', { ...incPreset, configuration: 'inclined', spanLength: 32.00, walkway: true }, {
    x: STRUCTURES.xReclaimNorth.x, y: Y_DECK - 1.05, z: -43.5, rotY: -Math.PI / 2, castShadow: true,
  });
  alignSocketXZ(vReclaimToLoad, 'feedIn', { x: STRUCTURES.xReclaimNorth.x, z: -58.45 });

  // Galeri keluar X_load (+243,30, -26,00) → X_west (+215,50, -26,00) → V_pier_approach (+215,50) → X_pier (+215,50, +6,00) → V_west_pier_load → L!
  const vLoadToWest = addConveyor('V_load_to_west', { ...galPreset, configuration: 'gallery', spanLength: 24.40, walkway: false }, {
    x: 229.40, y: Y_DECK, z: STRUCTURES.xLoad.z, rotY: Math.PI, castShadow: true,
  });
  const vPierApproach = addConveyor('V_pier_approach', { ...galPreset, configuration: 'gallery', spanLength: 28.40 }, {
    x: 215.50, y: Y_DECK, z: -9.90, rotY: -Math.PI / 2, castShadow: true,
  });
  const vWestPierLoad = addConveyor('V_west_pier_load', { ...apronPreset, configuration: 'apron', spanLength: 250, walkway: false }, {
    x: 215.50, y: Y_DECK, z: 134.00, rotY: -Math.PI / 2, castShadow: false,
  });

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

  // Helper sumur beton rendah di permukaan deck untuk peralihan belt apron (Y=3,68) → ekor tanjakan 15° (Y=3,65)
  const addTransferPitCurb = (x, z, w = 2.4, d = 2.6) => {
    connSrc.add(at(box(w, 0.24, d, concMat), x, Y_DECK + 0.12, z));
    connSrc.add(at(box(w - 0.35, 0.36, d - 0.35, darkMat), x, Y_DECK + 0.28, z));
  };

  // Helper kerah transisi berflens X.outletSide/branchSide ↔ V.inlet atau V.outlet ↔ X.inletSide (0 celah terbuka!)
  const addGalleryCollar = (a, b, w = 0.92, h = 0.88) => {
    const dir = new THREE.Vector3().subVectors(b, a);
    const len = dir.length();
    const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
    const m = box(Math.max(0.28, len + 0.24), h, w, darkMat);
    m.position.copy(mid);
    if (len > 0.01) {
      m.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), dir.clone().normalize());
    }
    connSrc.add(m);
  };

  // 7a. Plinth beton menapak penuh (Y = 3,50..4,55 m) di bawah V_west_pier_unload (0 tapak melayang!)
  connSrc.add(at(box(1.90, 1.05, 223.0, concMat), 255.50, Y_DECK + 0.525, 147.00));
  // Corong penyegel V_west_pier_unload.dischargeOut (4,73 m) → V_west_pier_lift.feedIn (4,70 m)
  const pierUnlOut = wPos(vWestPierUnload, 'dischargeOut');
  const pierLiftIn = wPos(vWestPierLift, 'feedIn');
  connSrc.add(at(box(0.86, 0.42, 0.86, darkMat), pierLiftIn.x, (pierUnlOut.y + pierLiftIn.y) / 2, pierLiftIn.z));
  // Corong penyegel V_west_pier_lift.dischargeOut (10,77 m) → X_pier_unload.inletSide (10,60 m)
  addSquareDuct(wPos(vWestPierLift, 'dischargeOut'), xPierUnlIn, 0.72, 0.68);

  // 7b. Kerah penyegel seluruh sambungan Galeri Layang X ↔ V (y = Y_DECK = 3,50 m → elevasi 9,95 ↔ 10,10 m!)
  const galleryLinks = [
    [wPos(xPierUnload, 'outletSide'),         wPos(vWestUnloadApproach, 'inlet')],
    [wPos(vWestUnloadApproach, 'outlet'),     wPos(xWestUnload, 'inletSide')],
    [wPos(xWestUnload, 'outletSide'),         wPos(vInboundWest, 'inlet')],
    [wPos(vInboundWest, 'outlet'),            wPos(xInboundSw, 'inletSide')],
    [wPos(xInboundSw, 'branchSide'),          wPos(vInboundSouth, 'inlet')],
    [wPos(xLoad, 'outletSide'),               wPos(vLoadToWest, 'inlet')],
    [wPos(vLoadToWest, 'outlet'),             wPos(xWest, 'inletSide')],
    [wPos(xWest, 'branchSide'),               wPos(vPierApproach, 'inlet')],
    [wPos(vPierApproach, 'outlet'),           wPos(xPier, 'inletSide')],
  ];
  for (const [pA, pB] of galleryLinks) addGalleryCollar(pA, pB, 0.92, 0.94);

  // Penutup pelat buta rapi pada corong atas (inletTop) menara transfer yang tidak menerima aliran dari atas
  for (const xt of [xReclaimSouth, xReclaimNorth, xLoad, xWest]) {
    const tp = wPos(xt, 'inletTop');
    connSrc.add(at(box(1.12, 0.08, 1.12, darkMat), tp.x, tp.y + 0.04, tp.z));
  }

  // 7c. Corong gravitasi curam 50,7° X_west_unload.branchSide (253,15, 9,95, -73) → E_west.bootIn (248,85, 4,70, -73)
  addSquareDuct(xWestUnlBr, eWestBoot, 0.62, 0.58);

  // 7d. Corong gravitasi curam V_inbound_south.dischargeOut → sumur transfer V_rp_to_ein.feedIn (152,65, 3,65, -117,50)
  const inSouthOut = wPos(vInboundSouth, 'dischargeOut');
  const rpToEinIn  = wPos(vRpToEin, 'feedIn');
  const rpToEinOut = wPos(vRpToEin, 'dischargeOut');
  addSquareDuct(inSouthOut, v3(rpToEinIn.x, rpToEinIn.y + 0.25, rpToEinIn.z), 0.62, 0.58);
  // Sumur beton transfer V_rp_collector → V_rp_to_ein + corong terima RP1 (178, -117,5) + corong vertikal V_rp_to_ein → E_in.bootIn
  addTransferPitCurb(rpToEinIn.x, rpToEinIn.z, 2.2, 2.4);
  connSrc.add(at(box(0.92, 0.34, 0.92, darkMat), rp1Out.x, rp1Out.y - 0.14, rp1Out.z));
  connSrc.add(at(box(0.92, 0.34, 0.92, darkMat), rp2Out.x, rp2Out.y - 0.14, rp2Out.z));
  addSquareDuct(rpToEinOut, eInBoot, 0.64, 0.62);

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

  // 7g. Jalur atap SH1..SH4: kotak transisi rapat E_in.headOut + corong curam 54,5° → V_ein_to_sh → vertikal → V_sh_roof → 4× corong vertikal SH1..SH4!
  connSrc.add(at(box(0.86, 0.72, 0.86, darkMat), eInHead.x, eInHead.y - 0.28, eInHead.z));
  addSquareDuct(v3(eInHead.x, eInHead.y - 0.35, eInHead.z), einToShFeed, 0.52, 0.50);
  const shRoofFeed = wPos(vShRoof, 'feedIn');
  addSquareDuct(einToShOut, shRoofFeed, 0.56, 0.54);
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

  // 7h. Sambungan Reclaim Bawah (S1..S4 & SE1..SE4) → X_reclaim_south → V_reclaim_cross → X_reclaim_north → V_reclaim_to_load → X_load!
  for (const sid of ['SE2', 'SE3', 'SE4', 'S3', 'S2', 'S1']) {
    const sp = wPos(assets[sid], 'bottomOutlet');
    connSrc.add(at(box(0.84, 0.24, 0.84, darkMat), sp.x, sp.y - 0.12, sp.z));
    connSrc.add(at(box(0.96, 0.05, 0.96, chuteMat), sp.x, sp.y - 0.025, sp.z));
  }
  const rsInfIn   = wPos(vReclaimSouthInfeed, 'feedIn');
  const rsInfOut  = wPos(vReclaimSouthInfeed, 'dischargeOut');
  const rnInfIn   = wPos(vReclaimNorthInfeed, 'feedIn');
  const rnInfOut  = wPos(vReclaimNorthInfeed, 'dischargeOut');
  const rcIn      = wPos(vReclaimCross, 'feedIn');
  const rcOut     = wPos(vReclaimCross, 'dischargeOut');
  const rLoadIn   = wPos(vReclaimToLoad, 'feedIn');
  const rLoadOut  = wPos(vReclaimToLoad, 'dischargeOut');

  // 4 sumur beton transfer rendah untuk ekor conveyor tanjakan 15° (0 tapak melayang!)
  addTransferPitCurb(rsInfIn.x, rsInfIn.z, 2.2, 2.2);
  addTransferPitCurb(rnInfIn.x, rnInfIn.z, 2.2, 2.2);
  addTransferPitCurb(rcIn.x, rcIn.z, 2.2, 2.2);
  addTransferPitCurb(rLoadIn.x, rLoadIn.z, 2.2, 2.2);

  // Kerah & corong gravitasi seluruh rantai reclaim keluar (semua >= 45° atau sambungan flens rapat!)
  addGalleryCollar(rsInfOut, xRecSouthIn, 0.84, 0.84);
  addSquareDuct(xRecSouthOut, rcIn, 0.64, 0.60);
  addSquareDuct(rcOut, xRecNorthBr, 0.64, 0.60);
  addGalleryCollar(rnInfOut, xRecNorthIn, 0.84, 0.84);
  addSquareDuct(xRecNorthOut, rLoadIn, 0.66, 0.62);
  addGalleryCollar(rLoadOut, xLoadSideIn, 0.88, 0.88);

  // 7j. Corong gravitasi curam 45,7° X_pier.outletSide (215,50, 6,73, 8,35) → V_west_pier_load.feedIn (215,50, 4,70, 10,33) — 0,000 m celah!
  addSquareDuct(xPierOut, wPos(vWestPierLoad, 'feedIn'), 0.66, 0.62);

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
