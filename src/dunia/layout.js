// Satu sumber kebenaran koordinat (X, Y, Z), zona parkir alat/kapal, & rute lengkung 1 arah
// Terminal Curah Kering (Baru · WebGPU) — patuh R-COORD-01 (tangan kanan Three.js, 100% searah peta Blueprint):
//   +Z = Laut (ATAS layar), -Z = Darat (BAWAH layar), +X = Barat (KIRI layar), -X = Timur (KANAN layar).

export const Y_DECK = 3.5;       // Elevasi lantai beton dermaga & daratan di atas muka air rata-rata (MSL = 0)
export const SEA_DEPTH = -20.0;  // Kedalaman kolam tambat (-20 m; alur luar -22 m, siap hingga VLOC)
export const Z_FENDER = 1.35;    // Bidang kontak depan fender di Tambatan Utama

export const RAIL = {
  seaZ: -3.5,
  landZ: -15.5,
  gauge: 12.0,
  minX: -198,
  maxX: 198,
  bufferWestX: 200,  // Kiri layar (+X) = Barat
  bufferEastX: -200, // Kanan layar (-X) = Timur
};

// Rel 12 m khusus Shiploader (L) di Peron Timur / Sisi Dalam Dermaga Beton Barat (+210, menghadap Timur -X ke kolam utama)
export const WEST_RAIL = {
  seaX: 213.5,       // 3,5 m dari bibir Peron Timur Dermaga Barat (+210)
  landX: 225.5,      // gauge 12,0 m ke arah dalam Dermaga Barat
  gauge: 12.0,
  minZ: 14,
  maxZ: 274,
  bufferSouthZ: 12,
  bufferNorthZ: 276,
};

// Rel 12 m khusus Ship Unloader (U) di Sisi Luar / Barat Dermaga Beton Barat (+265, menghadap Barat +X ke laut)
export const WEST_UNLOAD_RAIL = {
  seaX: 261.5,       // 3,5 m dari bibir Sisi Luar Dermaga Barat (+265)
  landX: 249.5,      // gauge 12,0 m ke arah dalam Dermaga Barat (pusat rel X = +255,5)
  centerX: 255.5,
  gauge: 12.0,
  minZ: 14,
  maxZ: 274,
  bufferSouthZ: 12,
  bufferNorthZ: 276,
};

export const BERTH = {
  mainMinX: -210,
  mainMaxX: 210,
  mainLength: 420,
  westPierMinX: 210,  // Sisi dalam Dermaga Barat (menghadap kolam -X)
  westPierMaxX: 265,  // Sisi luar Dermaga Barat (Lay-by / Bongkar U menghadap +X)
  westPierMaxZ: 290,
};

export const ZONES = {
  apronMinZ: -48,
  storageMinZ: -124,
  landMinZ: -196,
  landMinX: -210, // Kanan layar (Timur)
  landMaxX: 265,  // Kiri layar (Barat + pangkal Dermaga Barat)
};

// Posisi parkir & posisi kerja standar alat dermaga/laut
// Catatan: Dermaga Utama (Z = 0) khusus Eco-Hopper -> Truk Langsung (tanpa conveyor apron).
export const EQUIP_POSES = {
  L: {
    park: { x: WEST_RAIL.seaX, z: 250, rotY: -Math.PI / 2, slew: 0,  luff: 52, shuttle: 0, chute: 0 }, // Parkir utara Peron Timur Dermaga Barat
    // slew 45° + luff 8° + shuttle 0 + chute 0.62 → chuteOutlet tepat di tengah palka #3 SHIP_load (X ≈ 191,1, Z ≈ 187,9, Y ≈ 8,4 m)!
    work: { x: WEST_RAIL.seaX, z: 163.5, rotY: -Math.PI / 2, slew: 45, luff: 8,  shuttle: 0, chute: 0.62 },
  },
  U: {
    park: { x: WEST_UNLOAD_RAIL.centerX, z: 250, rotY: Math.PI / 2, slew: 90, luff: 26, kick: -15, tele: 0 }, // Parkir utara Sisi Luar Dermaga Barat (+255,5)
    work: { x: WEST_UNLOAD_RAIL.centerX, z: 160, rotY: Math.PI / 2, slew: 0,  luff: 10, kick: 0,   tele: 2.0 }, // Kerja bongkar kapal di Sisi Luar Barat (+265, boom ke +X)
  },
  G: {
    park: { x: 148.00, z: -18.00, rotY: -Math.PI / 2, slew: 0, luff: 62, outrigger: 0 }, // Parkir Mobile Apron Barat
    work: { x: -32,    z: -24,    rotY: 0,            slew: 0, luff: 46, outrigger: 1 },
  },
  H1: {
    park:      { x: 119.00, z: -17.00, rotY: 0 },
    workTruck: { x: 25,     z: -8.0,   rotY: 0 }, // Tepat di bawah crane dek #2 Supramax (+25,15) pada jalur truk Z=-8
    workBarge: { x: -45,    z: -8.0,   rotY: 0 }, // Mode P3 Tongkang (G+H1 -> Truk langsung di jalur Z=-8, dalam jangkauan boom G!)
  },
  H2: {
    park:      { x: 132.00, z: -17.00, rotY: 0 },
    workTruck: { x: -5,     z: -8.0,   rotY: 0 }, // Tepat di bawah crane dek #3 Supramax (-4,85) pada jalur truk Z=-8
  },
  FC: {
    park: { x: -175, z: 52, rotY: 0, spud: 0 }, // Parkir kolam timur (bebas SHIP_main & kapal layanan tambatan timur)
    work: { x: -20,  z: 49, rotY: 0, spud: 1 },
  },
};

// Posisi bangunan & struktur darat (seluruhnya Y = Y_DECK = 3,50 m; +X = Kiri/Barat, -X = Kanan/Timur)
// Seluruh jaringan conveyor/transfer/elevator melayani KHUSUS Dermaga Barat (+X) + Zona Silo (0 conveyor di Dermaga Utama).
export const STRUCTURES = {
  vtsTower:       { x: 235.50, z: -10.00,  rotY: 0 },            // Headland pangkal Dermaga Barat (pandangan 360°, bebas X_load, CB & Gudang!)

  // 8× Transfer Tower (X) khusus Dermaga Barat + Zona Silo (semua arah inlet/outlet patuh gravitasi)
  // ALUR MASUK (Bongkar U Dermaga Barat Sisi Luar X=+255,5 → Silo):
  xPierUnload:    { x: 255.50, z: 6.00,    rotY: Math.PI / 2 },  // 2 Arah: terima V_west_pier_lift (+Z, 15°) → Galeri Selatan (-Z)
  xWestUnload:    { x: 255.50, z: -73.00,  rotY: Math.PI / 2 },  // 3 Arah T: terima Utara (+Z) → cabang Timur (-X) E_west & Selatan (-Z) X_inbound_sw
  xInboundSw:     { x: 255.50, z: -114.50, rotY: Math.PI / 2 },  // Belok 90° L: terima Utara (+Z) → belok Timur (-X) V_inbound_south (Z=-114,5, bebas V_rp_collector Z=-117,5!)
  // ALUR KELUAR (Reclaim Bawah S1..S4 & SE1..SE4 → X_reclaim_south → X_reclaim_north → V_reclaim_to_load 15° → X_load → X_west → X_pier → Muat L):
  xReclaimSouth:  { x: 243.30, z: -90.40,  rotY: Math.PI / 2 },  // Belok 90° R (Ringkas): terima V_reclaim_south_infeed (Timur -X) → keluar Utara (+Z) V_reclaim_cross
  xReclaimNorth:  { x: 243.30, z: -61.40,  rotY: Math.PI / 2 },  // Gabung 2→1 R (Ringkas): terima V_reclaim_north_infeed (Timur -X) + V_reclaim_cross (Selatan -Z) → keluar Utara (+Z) V_reclaim_to_load
  xLoad:          { x: 243.30, z: -25.80,  rotY: 0 },            // Belok 90° R (Galeri): terima V_reclaim_to_load (Selatan -Z, 15°) → keluar Timur (-X) V_load_to_west ke X_west
  xWest:          { x: 215.50, z: -25.80,  rotY: Math.PI },      // Belok 90° L: terima Barat (+X) V_load_to_west → belok Utara (+Z) V_pier_approach
  xPier:          { x: 215.50, z: 6.00,    rotY: -Math.PI / 2 }, // 2 Arah: terima Galeri Selatan (-Z) → corong curam 46° ke V_west_pier_load.feedIn (+Z)

  // 2× Bucket Elevator 24 m (Khusus Alur Masuk: E_in → S1..S4 & SH1..SH4; E_west → SE1..SE4; E_out ditiadakan!)
  eIn:            { x: 154.00, z: -101.45, rotY: 0 },            // 2-Arah: headOutAlt (Z=-102) → atap S4..S1; headOut (Z=-100,9) → atap SH1..SH4; terima RP1/RP2 + Bongkar U
  eWest:          { x: 247.50, z: -73.00,  rotY: Math.PI },      // 1-Arah: terima corong 51° X_west_unload → headOut (-X) ke atap SE4..SE1

  silos: [
    { id: 'S1', x: 228.00, z: -102.00, rotY: Math.PI / 2, cutaway: false },
    { id: 'S2', x: 208.00, z: -102.00, rotY: Math.PI / 2, cutaway: false },
    { id: 'S3', x: 188.00, z: -102.00, rotY: Math.PI / 2, cutaway: true  },
    { id: 'S4', x: 168.00, z: -102.00, rotY: Math.PI / 2, cutaway: false },
  ],
  exportSilos: [
    { id: 'SE1', x: 168.00, z: -73.00, rotY: Math.PI / 2, cutaway: false },
    { id: 'SE2', x: 188.00, z: -73.00, rotY: Math.PI / 2, cutaway: false },
    { id: 'SE3', x: 208.00, z: -73.00, rotY: Math.PI / 2, cutaway: false },
    { id: 'SE4', x: 228.00, z: -73.00, rotY: Math.PI / 2, cutaway: false },
  ],
  hopperSilos: [
    { id: 'SH1', x: 141.50, z: -94.00, rotY: 0 }, // Kolong terbuka ±X: truk pendek Tipper 6×4 atret mundur dari jalan pinggir X=+124!
    { id: 'SH2', x: 141.50, z: -84.50, rotY: 0 },
    { id: 'SH3', x: 141.50, z: -75.00, rotY: 0 },
    { id: 'SH4', x: 141.50, z: -65.50, rotY: 0 },
  ],
  // 2× Receiving Pit (RP1 & RP2) menempel rata jalan aspal C_RP di Z = -126,00 (bebas S1..S4 AABB +5,66 m!)
  receivingPit:   { x: 178.00, z: -126.00, rotY: Math.PI },
  receivingPits: [
    { id: 'RP_pit',   x: 178.00, z: -126.00, rotY: Math.PI }, // RP1 rata aspal Z=-126, conveyorOut (+Z, Z=-117,5) → V_rp_collector → E_in
    { id: 'RP_pit_2', x: 220.00, z: -126.00, rotY: Math.PI }, // RP2 rata aspal Z=-126, conveyorOut (+Z, Z=-117,5) → V_rp_collector → E_in
  ],
  flatWarehouse:  { x: -92,     z: -76,     rotY: Math.PI },     // Pintu gerbang menghadap Selatan (-Z) ke arah Wheel Loader WL_1 & pelataran!
  wheelLoader:    { x: -99.39,  z: -96.01,  rotY: 0.25 },
  baggingUnits: [
    { id: 'BU1', x: -118.03, z: -71.44, rotY: Math.PI / 2, bigBag: false },
    { id: 'BU2', x: -109.94, z: -71.47, rotY: Math.PI / 2, bigBag: true  },
  ],
  forklifts: [
    { id: 'FL1', x: -118.59, z: -91.61, rotY: -Math.PI / 2 },
    { id: 'FL2', x: -114.80, z: -90.94, rotY: -Math.PI / 2 },
  ],
  grainProbe:     { x: -114.80, z: -146.00, rotY: -Math.PI / 2 }, // truckLane tepat di X=-118,00 (0 benturan tiang pada IN_GP!)
  weighbridgeIn:  { x: -72.00,  z: -134.00, rotY: 0 },            // Dek tepat segaris jalan Z=-134,00 (0,00 m offset!)
  weighbridgeOut: { x: 38.00,   z: -152.00, rotY: Math.PI },      // Dek tepat segaris jalan Z=-152,00 (0,00 m offset!)
  controlBldg:    { x: -61.49,  z: -71.82,  rotY: 0 },
  gatehouse:      { x: -18.00,  z: -182.00, rotY: Math.PI / 2 },  // Sejajar pagar Z=-182; laneIn (-21,4 Kanan), laneOut (-14,6 Kiri)
  stagingSlots: [
    { x: -43, z: -156.5, rotY: Math.PI },
    { x: -54, z: -156.5, rotY: Math.PI },
    { x: -65, z: -156.5, rotY: Math.PI },
    { x: -76, z: -156.5, rotY: Math.PI },
    { x: -87, z: -156.5, rotY: Math.PI },
    { x: -98, z: -156.5, rotY: Math.PI },
  ],
  highMastLights: [],
};

// Data manuver ATRET (mundur masuk kolong SH1..SH4) khusus Truk Pendek Tipper 6×4 (~9,3 m) dari 1 jalan pinggir X = +124,0 m
export const SH_ATRET_BAYS = [
  { id: 'SH1', sideRoadX: 124.0, bayX: 141.5, z: -94.0, pullPastZ: -86.0, truckType: 'tipper', truckLength: 9.3, bayWidth: 4.6 },
  { id: 'SH2', sideRoadX: 124.0, bayX: 141.5, z: -84.5, pullPastZ: -76.5, truckType: 'tipper', truckLength: 9.3, bayWidth: 4.6 },
  { id: 'SH3', sideRoadX: 124.0, bayX: 141.5, z: -75.0, pullPastZ: -67.0, truckType: 'tipper', truckLength: 9.3, bayWidth: 4.6 },
  { id: 'SH4', sideRoadX: 124.0, bayX: 141.5, z: -65.5, pullPastZ: -57.5, truckType: 'tipper', truckLength: 9.3, bayWidth: 4.6 },
];

// Helper busur lengkung halus (1:1 sama dengan peta Blueprint!)
export function buildSmoothPath(waypoints, stepsPerCorner = 12) {
  if (waypoints.length < 2) return waypoints.map(([x, z]) => [x, z]);
  const out = [[waypoints[0][0], waypoints[0][1]]];
  for (let i = 1; i < waypoints.length - 1; i++) {
    const [x0, z0] = waypoints[i - 1];
    const [x1, z1, rRaw = 14] = waypoints[i];
    const [x2, z2] = waypoints[i + 1];
    const v1x = x0 - x1, v1z = z0 - z1;
    const v2x = x2 - x1, v2z = z2 - z1;
    const l1 = Math.hypot(v1x, v1z);
    const l2 = Math.hypot(v2x, v2z);
    if (l1 < 0.5 || l2 < 0.5 || rRaw <= 0) { out.push([x1, z1]); continue; }
    const u1x = v1x / l1, u1z = v1z / l1;
    const u2x = v2x / l2, u2z = v2z / l2;
    const dot = Math.max(-0.999, Math.min(0.999, u1x * u2x + u1z * u2z));
    const angle = Math.acos(dot);
    if (angle > Math.PI - 0.05 || angle < 0.05) { out.push([x1, z1]); continue; }
    const half = angle / 2;
    const maxTan = Math.min(l1 * 0.45, l2 * 0.45);
    const tanDist = Math.min(rRaw / Math.tan(half), maxTan);
    const r = tanDist * Math.tan(half);
    const p1x = x1 + u1x * tanDist, p1z = z1 + u1z * tanDist;
    const p2x = x1 + u2x * tanDist, p2z = z1 + u2z * tanDist;
    const bx = u1x + u2x, bz = u1z + u2z;
    const bl = Math.hypot(bx, bz);
    const cDist = r / Math.sin(half);
    const cx = x1 + (bx / bl) * cDist;
    const cz = z1 + (bz / bl) * cDist;
    const a1 = Math.atan2(p1z - cz, p1x - cx);
    const a2 = Math.atan2(p2z - cz, p2x - cx);
    let da = a2 - a1;
    while (da > Math.PI) da -= Math.PI * 2;
    while (da < -Math.PI) da += Math.PI * 2;
    for (let s = 0; s <= stepsPerCorner; s++) {
      const a = a1 + (da * s) / stepsPerCorner;
      out.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]);
    }
  }
  const last = waypoints[waypoints.length - 1];
  out.push([last[0], last[1]]);
  return out;
}

// Jaringan jalan 1 arah (bebas konflik lawan arus!):
//   - X = +96  : koridor pulang Selatan (-Z) untuk Apron, Gudang/BU, & Silo Corong
//   - X = +124 : 1 jalan pinggir Utara (+Z) khusus SH1..SH4 (truk pendek Tipper 6×4 atret ke X=+141,5!)
//   - Z = -126 : jalur aspal rata menempel langsung melalui kolong RP_pit_2 (+220) & RP_pit (+178) arah Timur (-X)
export const ROAD_WAYPOINTS = {
  IN_GP: [
    [-21.4, -206], [-21.4, -166, 12], [-118, -166, 14], [-118, -134, 14], [-42, -134],
  ],
  IN_BYPASS: [
    [-21.4, -206], [-21.4, -166, 12], [-104, -166, 12], [-104, -134, 12], [-42, -134],
  ],
  A_APRON: [
    [-42, -134], [-28, -134, 12], [-28, -110, 12], [-152, -110, 16], [-152, -8.0, 18], [96, -8.0, 18], [96, -152],
  ],
  B_HOPPER: [
    [-42, -134], [124, -134, 14], [124, -46, 14], [96, -46, 14], [96, -152],
  ],
  C_RP: [
    [-42, -134], [160, -134, 12], [174, -152, 12], [248, -152, 13], [248, -126, 13], [148, -126, 13], [148, -152],
  ],
  D_BAGGING: [
    [-42, -134], [-28, -134, 12], [-28, -110, 12], [-134, -110, 14], [-152, -98, 14], [-152, -46, 16], [96, -46, 16], [96, -152],
  ],
  OUT: [
    [148, -152], [2, -152, 14], [-14.6, -168, 14], [-14.6, -206],
  ],
};

// 7 Preset Tata Letak Alat & Kapal
export const LAYOUT_PRESETS = {
  P1: {
    id: 'P1',
    label: 'P1 · Bongkar Panamax (U Dermaga Barat)',
    shipClass: 'Panamax',
    activeEquip: ['U'],
    hopperMode: 'park',
    transshipment: false,
    unloadShip: true,
    rain: false,
  },
  P2: {
    id: 'P2',
    label: 'P2 · Supramax Geared (H→Truk)',
    shipClass: 'Supramax',
    activeEquip: ['H1', 'H2'],
    hopperMode: 'truck',
    transshipment: false,
    rain: false,
  },
  P3: {
    id: 'P3',
    label: 'P3 · Bongkar Tongkang (G+H→Truk)',
    shipClass: 'Barge',
    activeEquip: ['G', 'H1'],
    hopperMode: 'barge',
    transshipment: false,
    rain: false,
  },
  P4: {
    id: 'P4',
    label: 'P4 · Muat Ekspor (L Dermaga Barat)',
    shipClass: 'Panamax',
    activeEquip: ['L'],
    hopperMode: 'park',
    transshipment: false,
    mainShipVisible: false,
    loadShip: true,
    rain: false,
  },
  P5: {
    id: 'P5',
    label: 'P5 · Transshipment (FC)',
    shipClass: 'Panamax',
    activeEquip: ['U', 'FC'],
    hopperMode: 'park',
    transshipment: true,
    unloadShip: true,
    rain: false,
  },
  P6: {
    id: 'P6',
    label: 'P6 · Darurat Hujan (Parkir)',
    shipClass: 'Panamax',
    activeEquip: [],
    hopperMode: 'park',
    transshipment: false,
    rain: true,
  },
  P7: {
    id: 'P7',
    label: 'P7 · Simultan Bongkar + Muat (U+L)',
    shipClass: 'Panamax',
    activeEquip: ['U', 'L'],
    hopperMode: 'park',
    transshipment: false,
    mainShipVisible: true,
    loadShip: true,
    unloadShip: true,
    rain: false,
  },
};

// 9 Sudut Kamera Cepat (R-COORD-01: kamera default melihat dari Darat -Z ke Laut +Z agar 100% SEARAH peta Blueprint!)
export const WORLD_QUICK_VIEWS = [
  { id: 'overview',  label: '1. Tampak Udara (Searah Peta)',          cam: [-25, 260, -370], target: [25, 0, -10] },
  { id: 'sea',       label: '2. Alur Laut & Dermaga Barat',           cam: [60, 110, -90],   target: [215, 8, 155] },
  { id: 'westLoad',  label: '3. Dermaga Barat (Muat L & Bongkar U)',  cam: [115, 86, -135],  target: [235, 12, 95] },
  { id: 'apron',     label: '4. Apron Utama & Eco-Hopper Truk',       cam: [-165, 58, -75],  target: [10, 10, -6] },
  { id: 'ship',      label: '5. Sisi Palka & Eco-Hopper',             cam: [-92, 34, -48],   target: [-5, 12, 6] },
  { id: 'silo',      label: '6. Kompleks Silo 2×4, SH Atret & RP',    cam: [95, 62, -185],   target: [198, 14, -88] },
  { id: 'warehouse', label: '7. Gudang Datar & Bagging',              cam: [-185, 38, -148], target: [-108, 8, -86] },
  { id: 'gate',      label: '8. Gerbang GH & Antrian Truk',           cam: [-78, 36, -242],  target: [-56, 5, -168] },
  { id: 'weigh',     label: '9. Sampling GP, Timbang & CB',           cam: [-125, 36, -205], target: [-32, 6, -144] },
];
