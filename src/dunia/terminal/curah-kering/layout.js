// Satu sumber kebenaran koordinat, elevasi, preset aset, dan metadata sambungan
// untuk Terminal Curah Kering Biji-Bijian (src/dunia/terminal/curah-kering/).
// Semua angka berasal dari audit kode 16 aset (#6) & spek/dunia-terminal-curah.md.
import { PORT_DATUM } from '../../inti/pelabuhan.js';

export const DEG = Math.PI / 180;

export const DATUM = {
  SEABED_Y: PORT_DATUM.SEABED_Y,   // -17.0 m (❓ aman untuk Panamax penuh 14,5 m + surut -1,2 m)
  MSL_Y: PORT_DATUM.MSL_Y,         // 0.0 m (📐 muka air rata-rata)
  APRON_Y: PORT_DATUM.APRON_Y,     // +3.50 m (📐 lantai apron D.top)
  RAIL_TOP_Y: PORT_DATUM.RAIL_TOP_Y, // +3.60 m (📐 puncak rel D.seaRail)
  FENDER_FACE_Z: 1.33,             // 📐 wajah panel fender D (depth = 1.33 m pada scale=1)
  SEA_RAIL_Z: -2.50,               // 📐 rel laut D (2,5 m di darat dari bibir z = 0)
  MID_RAIL_Z: -14.50,              // 📐 rel tengah 12 m untuk Shiploader L (-2,50 - 12,00)
  LAND_RAIL_Z: -32.98,             // 📐 rel darat 30,48 m untuk Ship Unloader U (-2,50 - 30,48)
  UNLOADER_FLANGE_H: 0.065,        // 📐 railTopY lokal U (y = 0 di bawah flens roda)
};

// Batas 4 Zona Terminal (koordinat dunia, meter)
export const ZONES = {
  mainQuayX: [-150, 150],      // panjang 300 m (❓)
  bargeQuayX: [-260, -150],    // panjang 110 m (❓)
  zone2Z: [0, -40],            // 📐 apron dermaga D (width = 40 m)
  zone3Z: [-40, -75],          // ❓ koridor transfer & jalur truk
  zone4Z: [-75, -135],         // ❓ zona penyimpanan tertutup (silo & gudang)
  backFenceZ: -140,            // ❓ batas pagar belakang terminal
};

// Metadata titik sambung pelabuhan agar terminal lain (mis. Petikemas) bisa menempel di sisi barat/timur
export function getTerminalPorts(worldPreset = 'penuh') {
  const westX = worldPreset === 'penuh' ? ZONES.bargeQuayX[0] : ZONES.mainQuayX[0];
  const eastX = ZONES.mainQuayX[1];
  return {
    quayWest: { x: westX, y: DATUM.APRON_Y, z: 0 },
    quayEast: { x: eastX, y: DATUM.APRON_Y, z: 0 },
    roadWest: { x: westX, y: DATUM.APRON_Y, z: -56 },
    roadEast: { x: eastX, y: DATUM.APRON_Y, z: -56 },
  };
}

// Dimensi kelas kapal (📐 audit kode K, N, A)
export const SHIP_SPECS = {
  Panamax:   { loa: 229.0,  beam: 32.26, depth: 20.15 },
  Supramax:  { loa: 199.9,  beam: 32.26, depth: 18.50 },
  Handysize: { loa: 180.0,  beam: 28.40, depth: 15.20 },
  Barge:     { loa: 91.44,  beam: 24.38, depth: 5.49  }, // 300 ft
  Tugboat:   { loa: 27.0,   beam: 8.20,  depth: 4.00  }, // 2.000 HP
};

// Hitung posisi Z pusat kapal agar sisi port (-beam/2) tepat menyentuh panel fender (+1,33 m)
export function shipBerthZ(shipClass = 'Panamax') {
  const sp = SHIP_SPECS[shipClass] || SHIP_SPECS.Panamax;
  return DATUM.FENDER_FACE_Z + sp.beam / 2;
}

// Profil geometris Jembatan Timbang W (📐 audit W: moduleCount=3, deckWidth=3.05, deckTop=0.42, ramp 5%)
// Dipindah ke gerbang timur jalan Zona 3 (di luar koridor proses transfer) agar lalu lintas bebas hambatan.
export const WEIGHBRIDGE_LAYOUT = {
  x: 124.0,
  y: DATUM.APRON_Y,
  z: -56.0,
  rotY: 0, // 0°: arus keluar ke timur (+X), roadEntry di +100,33 m, roadExit di +147,67 m
  deckLen: 18.3,
  deckWidth: 3.05,
  approachGap: 0.02,
  approachLen: 6.10,
  rampLen: 8.40,
  deckTop: 0.42,
  rampTipH: 0.03,
  laneHalfWidth: 2.2, // lebar zona deteksi getGroundY
};

/**
 * Hitung elevasi permukaan jalan/apron (termasuk ramp 5% & dek Jembatan Timbang W) pada koordinat dunia (x, z).
 * Dipakai oleh T.groundFit.place() agar seluruh ban truk menapak sempurna saat melintasi W.
 */
export function evalBulkGroundY(x, z) {
  const wb = WEIGHBRIDGE_LAYOUT;
  if (Math.abs(z - wb.z) <= wb.laneHalfWidth) {
    const dx = Math.abs(x - wb.x);
    const edge = wb.deckLen / 2 + wb.approachGap + wb.approachLen; // 15.27 m
    if (dx <= edge) return wb.y + wb.deckTop;
    const u = (dx - edge) / wb.rampLen;
    if (u <= 1) return wb.y + wb.deckTop + (wb.rampTipH - wb.deckTop) * u;
  }
  return DATUM.APRON_Y;
}

// Daftar penempatan baku seluruh aset di Terminal Curah Kering
export function buildTerminalPlacements({
  worldPreset = 'penuh',
  shipClass = 'Panamax',
  cargoType = 'Gandum',
  cutawaySilo2 = true,
} = {}) {
  const isFull = worldPreset === 'penuh';
  const useBargeAtMain = shipClass === 'Barge';

  return {
    // 1. Dermaga utama (3 × 100 m = 300 m) + dermaga samping tongkang (110 m bila mode penuh)
    quays: [
      { key: 'D_main_1', x: -100, y: 0, z: -20, rotY: 0, params: { length: 100, width: 40, bollardSpacing: 15, craneRail: true, ladder: true } },
      { key: 'D_main_2', x: 0,    y: 0, z: -20, rotY: 0, params: { length: 100, width: 40, bollardSpacing: 15, craneRail: true, ladder: true } },
      { key: 'D_main_3', x: 100,  y: 0, z: -20, rotY: 0, params: { length: 100, width: 40, bollardSpacing: 15, craneRail: true, ladder: true } },
      ...(isFull ? [
        { key: 'D_barge', x: -205, y: 0, z: -20, rotY: 0, params: { length: 110, width: 40, bollardSpacing: 15, craneRail: false, ladder: true } },
      ] : []),
    ],

    // 2. Pemecah ombak di mulut pelabuhan timur (mode penuh)
    breakwater: isFull ? {
      key: 'P_east',
      x: 195,
      y: 0,
      z: 85,
      rotY: 155 * DEG,
      params: {
        length: 110,
        depth: 10,
        crestHeight: 4.5,
        crestWidth: 5,
        slope: 1.5,
        armourType: 'tetrapod',
        armourSize: 1.6,
        armourDepth: 3,
        crownWall: false,
        roundHead: true,
        seed: 7,
      },
    } : null,

    // 3. Jembatan Timbang di Zona 3 (sampleTruck:'none' agar tidak duplikat dengan T_1)
    weighbridge: {
      key: 'W_main',
      x: WEIGHBRIDGE_LAYOUT.x,
      y: WEIGHBRIDGE_LAYOUT.y,
      z: WEIGHBRIDGE_LAYOUT.z,
      rotY: WEIGHBRIDGE_LAYOUT.rotY,
      params: {
        deckType: 'concrete',
        moduleCount: 3,
        deckWidth: 3.05,
        showControls: true,
        sampleTruck: 'none',
      },
    },

    // 4. Kapal Curah utama (K) / Tongkang (N) / Kapal Tunda (A)
    bulkCarrier: !useBargeAtMain ? {
      key: 'K_main',
      x: 0,
      y: 0,
      z: shipBerthZ(shipClass),
      rotY: 0,
      params: {
        shipClass,
        grainType: cargoType,
        showCargo: true,
        showSea: false,
      },
    } : null,

    barge: (useBargeAtMain || isFull) ? {
      key: 'N_barge',
      x: useBargeAtMain ? 0 : -205,
      y: 0,
      z: shipBerthZ('Barge'),
      rotY: 0,
      params: {
        bargeSize: '300 ft',
        grainType: cargoType === 'Gandum' ? 'Jagung' : 'Gandum',
        loadState: 'Penuh',
        tarpOn: true,
        showSea: false,
      },
    } : null,

    tugboat: isFull ? {
      key: 'A_tug',
      x: useBargeAtMain ? 82 : -132,
      y: 0,
      z: 38,
      rotY: -20 * DEG,
      params: {
        tugClass: '2.000 HP',
        showSea: false,
      },
    } : null,

    // 5. Alat Bongkar-Muat Zona 2
    grabCrane: {
      key: 'G_mhc',
      x: 62.0,
      y: DATUM.APRON_Y,
      z: -12.0,
      rotY: 0,
      params: {
        craneClass: 'lhm550',
        attachment: 'clamshell',
        cargoType,
        showCargo: true,
      },
    },

    ecoHopper: {
      key: 'H_eco',
      x: 82.0,
      y: DATUM.APRON_Y,
      z: -18.0,
      rotY: 0,
      params: {
        sizeClass: 'EH 7.5',
        mobility: 'tyre', // 📐 hindari mismatch gauge rel 8 m
        dischargeMode: 'truck',
        operatorCabin: true,
      },
    },

    shipUnloader: {
      key: 'U_unloader',
      x: 4.25, // 📐 tepat di pusat palka hold_4 K_main (Panamax) agar nozzle masuk bersih tanpa tabrak coaming
      y: DATUM.RAIL_TOP_Y - DATUM.UNLOADER_FLANGE_H, // +3.535 m (📐 kompensasi flens roda 0,065 m)
      z: DATUM.SEA_RAIL_Z - 15.24,                   // -17.74 m (tengah rel 30,48 m)
      rotY: 0,
      params: {
        unloaderType: 'pneumatic',
        railGauge: 30.48,
        cargoType,
        showCargo: true,
      },
    },

    shiploader: {
      key: 'L_loader',
      x: -45.0,
      y: DATUM.RAIL_TOP_Y,  // +3.60 m (📐 puncak rel)
      z: DATUM.SEA_RAIL_Z,  // -2.50 m (oda darat jatuh di midRail -14,50 m)
      rotY: 0,
      params: {
        machineClass: shipClass === 'Handysize' || shipClass === 'Supramax' ? 'Supramax 800 TPH' : 'Panamax 1.400 TPH',
        showFeed: true,
        cargoType,
        startPose: 'Kerja',
      },
    },

    // 6. Rantai Conveyor Tertutup (V) — jalur bongkar (x = -19 m) & jalur muat (x = -56 m), terpisah tanpa silang
    conveyors: [
      // Bongkar apron: feedIn (+4.25, 4.70, -8.50) tepat di bawah U_unloader.outChute, dischargeOut (-17.15) masuk TT_unload_1 (-19)
      {
        key: 'V_unload_apron',
        x: -5.80,
        y: DATUM.APRON_Y,
        z: -8.50,
        rotY: Math.PI,
        params: { conveyorType: 'belt', configuration: 'apron', spanLength: 24, walkway: true, cargoType, showCargo: true },
      },
      // Bongkar naik 15° lurus sepanjang x = -19 m dari TT_unload_1 (-8.5) ke TT_unload_2 (-40)
      {
        key: 'V_unload_rise',
        x: -19.0,
        y: DATUM.APRON_Y,
        z: -23.50,
        rotY: Math.PI / 2,
        params: { conveyorType: 'belt', configuration: 'inclined', spanLength: 30, walkway: true, cargoType, showCargo: true },
      },
      // Bongkar galeri melintas tinggi di atas jalan truk Zona 3 lurus sepanjang x = -19 m (sejajar E_1)
      {
        key: 'V_unload_gal',
        x: -19.0,
        y: DATUM.APRON_Y,
        z: -56.0,
        rotY: Math.PI / 2,
        params: { conveyorType: 'belt', configuration: 'gallery', spanLength: 30, walkway: true, cargoType, showCargo: true },
      },
      // Muat naik 15° dari reclaim conveyor bawah silo (z = -100) menuju TT_load_1 (-72) di x = -56 m
      {
        key: 'V_load_rise',
        x: -56.0,
        y: DATUM.APRON_Y,
        z: -88.0,
        rotY: -Math.PI / 2,
        params: { conveyorType: 'chain', configuration: 'inclined', spanLength: 30, walkway: true, cargoType, showCargo: true },
      },
      // Muat galeri melintas tinggi di atas jalan truk Zona 3 dari TT_load_1 (-72) ke TT_load_2 (-40) di x = -56 m
      {
        key: 'V_load_gal',
        x: -56.0,
        y: DATUM.APRON_Y,
        z: -56.0,
        rotY: -Math.PI / 2,
        params: { conveyorType: 'belt', configuration: 'gallery', spanLength: 30, walkway: true, cargoType, showCargo: true },
      },
      // Muat galeri apron melintas tinggi di atas rel dari TT_load_2 (-40) ke TT_load_3 (-8.50) tanpa menyentuh L_loader.quayConveyorStub
      {
        key: 'V_load_apron',
        x: -56.0,
        y: DATUM.APRON_Y,
        z: -24.25,
        rotY: -Math.PI / 2,
        params: { conveyorType: 'belt', configuration: 'gallery', spanLength: 30, walkway: true, cargoType, showCargo: true },
      },
    ],

    // 7. Menara Bucket Elevator (E) — kelas 24 m (headOut 25,70 m > semua S Sedang)
    elevators: [
      {
        key: 'E_1',
        x: -19.0,
        y: DATUM.APRON_Y,
        z: -86.0,
        rotY: 0,
        params: { heightClass: '24 m', supportTower: true, diverterMode: 'twoWay', cargoType, showCargo: true },
      },
      {
        key: 'E_2',
        x: 3.0,
        y: DATUM.APRON_Y,
        z: -86.0,
        rotY: 0,
        params: { heightClass: '24 m', supportTower: true, diverterMode: 'twoWay', cargoType, showCargo: true },
      },
    ],

    // 8. Zona 4 Penyimpanan Tertutup (3 flat-bottom + 2 hopper-bottom + 1 warehouse)
    silos: [
      {
        key: 'S_flat_1',
        x: -30.0,
        y: DATUM.APRON_Y,
        z: -100.0,
        rotY: 0,
        params: { siloType: 'flatBottom', sizeClass: 'Sedang', cargoType, showCargo: true, cutaway: false },
      },
      {
        key: 'S_flat_2',
        x: -8.0,
        y: DATUM.APRON_Y,
        z: -100.0,
        rotY: 0,
        params: { siloType: 'flatBottom', sizeClass: 'Sedang', cargoType, showCargo: true, cutaway: Boolean(cutawaySilo2) },
      },
      {
        key: 'S_flat_3',
        x: 14.0,
        y: DATUM.APRON_Y,
        z: -100.0,
        rotY: 0,
        params: { siloType: 'flatBottom', sizeClass: 'Sedang', cargoType, showCargo: true, cutaway: false },
      },
      {
        key: 'S_hop_1',
        x: 48.0,
        y: DATUM.APRON_Y,
        z: -96.0,
        rotY: 0,
        params: { siloType: 'hopperBottom', sizeClass: 'Sedang', cargoType, showCargo: true, cutaway: false },
      },
      {
        key: 'S_hop_2',
        x: 60.0,
        y: DATUM.APRON_Y,
        z: -96.0,
        rotY: 0,
        params: { siloType: 'hopperBottom', sizeClass: 'Sedang', cargoType, showCargo: true, cutaway: false },
      },
      {
        key: 'S_wh_1',
        x: -72.0,
        y: DATUM.APRON_Y,
        z: -102.0,
        rotY: 0,
        params: { siloType: 'warehouse', sizeClass: 'Sedang', cargoType, showCargo: true, cutaway: false },
      },
    ],

    // 9. Truk Curah (T_1 di kolong Eco-Hopper H, T_2 di kolong Silo Hopper)
    trucks: [
      {
        key: 'T_1',
        x: 82.0,
        y: DATUM.APRON_Y,
        z: -18.0,
        rotY: Math.PI, // menghadap -X siap keluar menuju jalur timbang W
        params: { truckType: 'hopperTrailer', cargoType, showCargo: true },
      },
      {
        key: 'T_2',
        x: 48.0,
        y: DATUM.APRON_Y,
        z: -96.0,
        rotY: 0,
        params: { truckType: 'tipper', cargoType, showCargo: true },
      },
    ],

    // 10. Titik Menara Transfer Conveyor (aset transfer-tower dari @properti)
    // rotY = +Math.PI/2 → corong masuk/keluar menghadap +Z / -Z (jalur bongkar); rotY = -Math.PI/2 → -Z / +Z (jalur muat)
    transferTowers: [
      { key: 'TT_unload_1', x: -19.0, y: DATUM.APRON_Y, z: -8.50,  rotY: Math.PI / 2,  height: 6.5 },
      { key: 'TT_unload_2', x: -19.0, y: DATUM.APRON_Y, z: -40.0,  rotY: Math.PI / 2,  height: 11.5 },
      { key: 'TT_load_1',   x: -56.0, y: DATUM.APRON_Y, z: -72.0,  rotY: -Math.PI / 2, height: 11.5 },
      { key: 'TT_load_2',   x: -56.0, y: DATUM.APRON_Y, z: -40.0,  rotY: -Math.PI / 2, height: 11.5 },
      { key: 'TT_load_3',   x: -56.0, y: DATUM.APRON_Y, z: -8.50,  rotY: -Math.PI / 2, height: 11.5 },
    ],

    // 11. Titik Tiang Lampu Sorot Pelabuhan (aset high-mast-light dari @properti)
    highMastLights: [
      { key: 'HM_1', x: -135.0, y: DATUM.APRON_Y, z: -38.0, rotY: 0 },
      { key: 'HM_2', x: -32.0,  y: DATUM.APRON_Y, z: -38.0, rotY: 0 },
      { key: 'HM_3', x: 52.0,   y: DATUM.APRON_Y, z: -38.0, rotY: 0 },
      { key: 'HM_4', x: 135.0,  y: DATUM.APRON_Y, z: -38.0, rotY: 0 },
      { key: 'HM_5', x: -95.0,  y: DATUM.APRON_Y, z: -132.0, rotY: 0 },
      { key: 'HM_6', x: 35.0,   y: DATUM.APRON_Y, z: -132.0, rotY: 0 },
    ],
  };
}
