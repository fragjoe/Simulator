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
  // 2× MHC (G kuning lama + G2 eks-biru, keduanya capit curah) parkir di halaman apron timur depan Menara VTS (👤 ditandai
  //   user, bebas jalur apron X=-152 & lalu lintas). Berbaris sejajar X menghadap barat: G2 di depan (berangkat duluan
  //   karena posisi kerjanya lebih jauh), G di belakang. Saat tidak dipakai alat kembali ke sini (dermaga bebas untuk kegiatan lain).
  //   Jalan ke dermaga: koridor Z=-21 (di luar lajur truk Z=-8), menyeberang jalan apron X=-152 dengan mengalah.
  G: {
    park: { x: -198.6, z: -18.0, rotY: 0, slew: 0, luff: 62, outrigger: 0, hoist: 5, grabOpen: 0 }, // tapak x −209,0..−188,2 · z −26,3..−13,2
    work: { x: -32,    z: -24,   rotY: 0, slew: 0, luff: 46, outrigger: 1 }, // palka 4 → H2
  },
  G2: {
    park: { x: -177.2, z: -18.0, rotY: 0, slew: 0, luff: 62, outrigger: 0, hoist: 5, grabOpen: 0 }, // bebas Menara VTS (z ≥ −28,1) 📐 ukur
    work: { x: 52,     z: -24,   rotY: 0, slew: 0, luff: 46, outrigger: 1 }, // palka 2 → H1 ❓ cermin G terhadap pasangan hopper
  },
  // Eco-hopper parkir di kotak bergaris kuning apron barat (134; -17,5; 44×16 m) 👤 ditandai user. Berjalan berkemudi
  //   ke jalur truk Z=-8 lalu lurus ke posisi kerja ❓ (asumsi: hopper ban bisa dikemudikan/ditarik saat pindah).
  //   Urutan di jalur sama dengan posisi kerja: H2 di depan (timur/-X), H1 di belakang (barat/+X).
  H1: {
    park:      { x: 146.0,  z: -17.5,  rotY: 0 },
    workTruck: { x: 25,     z: -8.0,   rotY: 0 }, // jalur truk Z=-8 (bawah corong, dalam jangkauan G2)
    workBarge: { x: -45,    z: -8.0,   rotY: 0 }, // Tongkang (dalam jangkauan boom G)
  },
  H2: {
    park:      { x: 122.0,  z: -17.5,  rotY: 0 },
    workTruck: { x: -5,     z: -8.0,   rotY: 0 }, // jalur truk Z=-8 (dalam jangkauan G)
  },
};

// Posisi bangunan & struktur darat (seluruhnya Y = Y_DECK = 3,50 m; +X = Kiri/Barat, -X = Kanan/Timur)
// Seluruh jaringan conveyor/transfer/elevator melayani KHUSUS Dermaga Barat (+X) + Zona Silo (0 conveyor di Dermaga Utama).
export const STRUCTURES = {
  vtsTower:       { x: -165.00, z: -34.00, rotY: 0 },            // Kompleks kendali di sebelah Utara (+Z) Gedung Kontrol CB (-165,00, -47,00)

  // 9× Transfer Tower (X) khusus Dermaga Barat + Zona Silo (semua arah inlet/outlet patuh gravitasi & transfer 100% di dalam menara)
  // ALUR MASUK (Bongkar U Dermaga Barat Sisi Luar X=+255,5 + RP1/RP2 → Silo):
  xPierUnload:    { x: 255.50, z: 6.00,    rotY: Math.PI / 2 },  // 2 Arah: terima V_west_pier_lift (+Z, 15°) → Galeri Selatan (-Z)
  xWestUnload:    { x: 255.50, z: -73.00,  rotY: Math.PI / 2 },  // 3 Arah T: terima Utara (+Z) → cabang Timur (-X) E_west & Selatan (-Z) X_inbound_sw
  xInboundSw:     { x: 255.50, z: -115.60, rotY: Math.PI / 2 },  // Belok 90° L: terima Utara (+Z) → belok Timur (-X) V_inbound_south (Z=-115,6, bebas V_rp_collector Z=-117,5!)
  xRpJunction:    { x: 150.90, z: -116.60, rotY: -Math.PI / 2 }, // Gabung 2→1 (Masuk): terima V_rp_collector (Z=-117,5) + V_inbound_south (Z=-115,6) → V_rp_to_ein (+Z)
  // ALUR KELUAR (Reclaim Bawah 1 bentang S1..S4 & SE1..SE4 → X_reclaim_south/north + Bucket Elevator ringkas → Galeri Tinggi Atas → X_load → X_west → X_pier → Muat L):
  xReclaimSouth:  { x: 243.30, z: -90.40,  rotY: -Math.PI / 2 }, // Terima V_reclaim_south (bawah, 1 bentang penuh S4..S1) → E_reclaim_south → atas ke V_reclaim_cross
  xReclaimNorth:  { x: 243.30, z: -61.40,  rotY: -Math.PI / 2 }, // Terima V_reclaim_north (bawah, 1 bentang penuh SE1..SE4) → E_reclaim_north + gabung V_reclaim_cross → V_reclaim_to_load
  xLoad:          { x: 243.30, z: -25.80,  rotY: 0 },            // Belok 90° R (Galeri): terima V_reclaim_to_load (Selatan -Z, atas) → keluar Timur (-X) V_load_to_west ke X_west
  xWest:          { x: 215.50, z: -25.80,  rotY: Math.PI },      // Belok 90° L: terima Barat (+X) V_load_to_west → belok Utara (+Z) V_pier_approach
  xPier:          { x: 215.50, z: 6.00,    rotY: -Math.PI / 2 }, // 2 Arah: terima Galeri Selatan (-Z) → corong vertikal dalam menara ke V_west_pier_load (+Z)

  // 4× Bucket Elevator (2 Masuk 24 m: E_in, E_west; 2 Pengangkat Reclaim Ringkas 14 m menempel X_reclaim_south/north)
  eIn:            { x: 154.00, z: -101.45, rotY: 0 },            // 2-Arah: headOutAlt (Z=-102) → atap S4..S1; headOut (Z=-100,9) → atap SH1..SH4; terima RP1/RP2 + Bongkar U
  eWest:          { x: 249.20, z: -73.00,  rotY: Math.PI },      // 1-Arah: terima corong 51° X_west_unload → headOut (-X) ke atap SE4..SE1
  eReclaimSouth:  { x: 246.60, z: -90.40,  rotY: Math.PI },      // Ringkas 14 m: angkat curahan V_reclaim_south ke inletTop X_reclaim_south (0,00 m XZ!) → V_reclaim_cross
  eReclaimNorth:  { x: 246.60, z: -61.40,  rotY: Math.PI },      // Ringkas 14 m: angkat curahan V_reclaim_north ke inletTop X_reclaim_north (0,00 m XZ!) → V_reclaim_to_load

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
  // Zona Gudang Timur (Curah Kasar Non-Bubuk + Pengemasan Bagging + Hub Logistik — bebas jalan Z=-110!)
  flatWarehouse:  { x: 152.00,  z: -49.00,  rotY: 0 },           // Gudang Curah Datar Besar (30×18 m)
  hubWarehouse:   { x: -126.50, z: -66.50,  rotY: Math.PI },     // WH Hub Logistik (3 Loading Dock) hadap Selatan (-Z) untuk palet karung hasil Bagging
  wheelLoader:    { x: -98.00,  z: -92.00,  rotY: 0.35 },
  baggingUnits: [
    { id: 'BU1', x: -120.00, z: -92.00, rotY: Math.PI / 2, bigBag: false },
    { id: 'BU2', x: -110.00, z: -92.00, rotY: Math.PI / 2, bigBag: true  },
  ],
  forklifts: [
    { id: 'FL1', x: -131.00, z: -95.00, rotY: 0, preset: '5 Ton Pelabuhan' },  // digeser dari teluk truk R4 (Z=-100,5)
    { id: 'FL2', x: -137.00, z: -95.00, rotY: 0, preset: '5 Ton Pelabuhan' },
    { id: 'FL3', x: -100.50, z: -81.00, rotY: 0,            preset: '7 Ton Apron' },     // Open Material Yard Padat Celah Timur
    { id: 'FL4', x: 26.00,   z: -92.80, rotY: 0,            preset: '5 Ton Pelabuhan' }, // Pintu selatan WH Transit Shed (bebas teluk truk R6 Z=-96)
  ],

  // Zona Tengah Multipurpose (X = -109..+91, Z = -51..-129): Transit Shed 64×30 m (6 Pintu) + Transit Shed Lebar 100×40 m (8 Pintu) + Material Yard Padat + Kontainer (C)
  transitWarehouse:     { x: 53.50,  z: -75.00, rotY: 0 },       // WH Transit Shed Sedang (64×30 m, 6 pintu 2 sisi ±Z)
  transitWarehouseWide: { x: -39.00, z: -76.00, rotY: 0 },       // WH Transit Shed Lebar (100×40 m, 8 pintu 2 sisi ±Z) tepat di sebelah WH_transit
  materialStacks: [
    // Kantong Selatan Jalan E_MATERIAL (Z = -115,5..-125,0, X = +7,5..+44,0): Open Material Yard padat
    { id: 'MS_hbeam_1',    kind: 'hBeamRack',    layers: 4, seed: 1, x:  11.00, z: -115.50, rotY: 0 },
    { id: 'MS_plates_1',   kind: 'steelPlates',  layers: 4, seed: 1, x:  24.50, z: -115.50, rotY: 0 },
    { id: 'MS_pipeRack_1', kind: 'pipeRack',     layers: 4, seed: 1, x:  38.00, z: -115.50, rotY: 0 },
    { id: 'MS_hbeam_2',    kind: 'hBeamRack',    layers: 4, seed: 2, x:  11.00, z: -120.00, rotY: 0 },
    { id: 'MS_plates_2',   kind: 'steelPlates',  layers: 4, seed: 2, x:  24.50, z: -120.00, rotY: 0 },
    { id: 'MS_pipeRack_2', kind: 'pipeRack',     layers: 4, seed: 3, x:  38.00, z: -120.00, rotY: 0 },
    { id: 'MS_rebar_1',    kind: 'rebar',        layers: 3, seed: 1, x:   7.50, z: -125.00, rotY: 0 },
    { id: 'MS_pipes_1',    kind: 'pipes',        layers: 3, seed: 1, x:  16.00, z: -125.00, rotY: 0 },
    { id: 'MS_pipes_2',    kind: 'pipes',        layers: 3, seed: 4, x:  24.50, z: -125.00, rotY: 0 },
    { id: 'MS_coils_3',    kind: 'steelCoils',   layers: 3, seed: 3, x:  32.50, z: -125.00, rotY: 0 },
    { id: 'MS_empty_1',    kind: 'emptyPallets', layers: 3, seed: 1, x:  39.50, z: -125.00, rotY: 0 },
    { id: 'MS_totes_1',    kind: 'palletTotes',  layers: 3, seed: 1, x:  44.00, z: -125.00, rotY: 0 },
    // Celah Timur antara WH_transit_wide (-90,4) & WH_hub (-112,25): Koil, Besi Beton & Blok Beton padat
    { id: 'MS_coils_1',    kind: 'steelCoils',   layers: 3, seed: 1, x: -97.50, z: -59.00,  rotY: 0 },
    { id: 'MS_coils_2',    kind: 'steelCoils',   layers: 3, seed: 2, x: -104.50, z: -59.00, rotY: 0 },
    { id: 'MS_rebar_2',    kind: 'rebar',        layers: 3, seed: 2, x: -101.00, z: -66.00, rotY: 0 },
    { id: 'MS_blocks_1',   kind: 'blocks',       layers: 4, seed: 1, x: -97.50, z: -73.00,  rotY: 0 },
    { id: 'MS_blocks_2',   kind: 'blocks',       layers: 4, seed: 2, x: -103.50, z: -73.00, rotY: 0 },
    // Palet transit di apron selatan WH_transit & depan WH_hub Timur
    // §164: digeser dari depan pintu selatan WH Transit 1 (X 35,6) ke sisi timur pintu 3 (bebas lorong truk tembus ±4 m)
    { id: 'MS_wrap_1',     kind: 'palletWrap',   layers: 3, seed: 1, x:  78.00, z: -96.50,  rotY: 0 },
    { id: 'MS_boxes_1',    kind: 'palletBoxes',  layers: 3, seed: 2, x:  81.00, z: -96.50,  rotY: 0 },
    { id: 'MS_wrap_east',  kind: 'palletWrap',   layers: 3, seed: 3, x: -129.00, z: -87.50, rotY: 0 },
  ],
  containers: [
    // Blok Petikemas 2-Lapis di Selatan Transit Shed (bebas fillet J10a X=+84,1 & jalan Z=-129,6!)
    { id: 'C_1', preset: "ISO 40' High Cube", color: 'Biru',   x: 72.00, z: -123.50, yOff: 0,     rotY: 0 },
    { id: 'C_2', preset: "ISO 40' Standar",   color: 'Merah',  x: 72.00, z: -120.20, yOff: 0,     rotY: 0 },
    { id: 'C_3', preset: "ISO 40' High Cube", color: 'Kuning', x: 72.00, z: -123.50, yOff: 2.896, rotY: 0 },
    { id: 'C_4', preset: "ISO 20' Standar",   color: 'Hijau',  x: 55.50, z: -123.50, yOff: 0,     rotY: 0 },
    { id: 'C_5', preset: "ISO 20' High Cube", color: 'Biru',   x: 55.50, z: -120.20, yOff: 0,     rotY: 0 },
    { id: 'C_6', preset: "ISO 20' Standar",   color: 'Merah',  x: 55.50, z: -123.50, yOff: 2.591, rotY: 0 },
  ],
  grainProbe:     null, // Dihapus sementara sesuai arahan user (diganti 2× jembatan timbang masuk)
  weighbridgeIn:  { x: -118.00, z: -154.71, rotY: Math.PI },      // Jalur antre aspal Z=-154,71 (geser lajur khusus timbang, 👤 user)
  weighbridgeIn2: { x: -118.00, z: -168.46, rotY: Math.PI },      // Jalur masuk selatan Z=-168,46 (geser lajur khusus timbang, 👤 user)
  weighbridgeOut: { x: 38.00,   z: -154.47, rotY: Math.PI },      // Jalur keluar Z=-154,47 (geser lajur khusus timbang, 👤 user)
  controlBldg:    { x: -165.00, z: -47.00,  rotY: Math.PI / 2 },
  controlCenter:  { x: -183.00, z: -90.00,  rotY: Math.PI / 2 }, // OB Control Center 8 lt (42×20 m + Parkir Depan & Samping) menghadap +X ke jalan utama X=-152
  modularOffice:  { x: 219.89,  z: -177.44, rotY: 0 },           // OB Modular Portacabin 3 lt (20×8 m + Parkir Depan) menghadap +Z ke koridor selatan Z=-152
  opsOffice:      { x: 189.75,  z: -166.90, rotY: 0 },           // OB Operasional Lapangan 4 lt (34×16 m, tanpa parkir) di samping timur OB_modular
  gatehouse:      { x: -18.00,  z: -182.00, rotY: -Math.PI / 2 }, // 6 lajur (3 Keluar Kiri +X, 3 Masuk Kanan -X); rotY=-90° agar +X lokal -> +Z Utara & palang setelah pos!
  stagingSlots: [], // Area antre diubah jadi jalan aspal penuh Z=-152 menuju W_in agar truk antre bergilir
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
    [-21.4, -206], [-21.4, -166, 9], [-152, -166, 9], [-152, -134, 9], [-42, -134],
  ],
  IN_BYPASS: [
    [-21.4, -206], [-21.4, -152, 9], [-152, -152, 9], [-152, -134, 9], [-42, -134],
  ],
  A_APRON: [
    [-42, -134], [-28, -134, 9], [-28, -110, 7.5], [-152, -110, 9], [-152, -8.0, 9], [96, -8.0, 9], [96, -152],
  ],
  B_HOPPER: [
    [-42, -134], [124, -134, 9], [124, -46, 9], [96, -46, 9], [96, -152],
  ],
  C_RP: [
    [-42, -134], [156, -134, 7], [169, -126, 7], [244, -126, 8], [254, -136, 7], [254, -152, 7], [148, -152],
  ],
  C_RP_BYPASS: [
    [-42, -134], [254, -134, 7], [254, -152, 7], [148, -152],
  ],
  D_BAGGING: [
    [-42, -134], [-28, -134, 9], [-28, -110, 7.5], [-152, -110, 9], [-152, -46, 9], [96, -46, 9], [96, -152],
  ],
  // Cabang 1 arah baru melalui Area Tengah Multipurpose (Transit Shed 64×30 m & Open Material Yard → pulang lewat X=+96)
  E_MATERIAL: [
    [-42, -134], [-6, -134, 8], [-6, -106, 7.5], [96, -106, 9], [96, -152],
  ],
  // Jalan 2 arah akses Dermaga Barat: ujung utara B_HOPPER (+124, -46) -> utara Gudang Datar (Z=-33,5) -> bundaran putar balik Dermaga Barat (+237, +268,5)
  F_WEST_PIER: [
    [124, -46], [124, -33.5, 6], [234.5, -33.5, 8], [234.5, 256],
  ],
  OUT: [
    [148, -152], [2, -152, 9], [-14.6, -168, 9], [-14.6, -206],
  ],
};

// Tata letak dunia: SATU keadaan dasar (👤 §160): dermaga kosong, semua alat di parkir. Kapal & alat hanya bergerak
//   lewat pemicu skenario (Kapal + Bongkar / Kapal + Muat / Selesaikan & Berangkat). Hujan nanti jadi tombol pemicu.
export const LAYOUT_PRESETS = {
  base: {
    id: 'base',
    label: 'Terminal Curah Kering',
    shipClass: 'Panamax',
    activeEquip: [],
    hopperMode: 'park',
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
  { id: 'material',  label: '7. Area Tengah · Transit Shed & Yard',   cam: [-58, 52, -162],  target: [32, 6, -82] },
  { id: 'warehouse', label: '8. Gudang Timur · Curah Kasar & Hub',    cam: [-185, 38, -148], target: [-108, 8, -76] },
  { id: 'gate',      label: '9. Gerbang GH & Antrian Truk',           cam: [-78, 36, -242],  target: [-56, 5, -168] },
  { id: 'weigh',     label: '10. Sampling GP, Timbang & CB',          cam: [-125, 36, -205], target: [-32, 6, -144] },
  { id: 'horizon', label: '11. Cakrawala laut', cam: [-44, 9, 12], target: [87, 7, 190] }, // ❓ asumsi: setinggi anjungan
  { id: 'coastal', label: '12. Pesisir', cam: [-120, 85, 96], target: [-290, 6, -72] }, // ❓ asumsi: pandangan dari kolam
];
