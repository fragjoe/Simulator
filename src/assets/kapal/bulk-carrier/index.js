/* ============================================================================
 * KARTU ASET — Kapal Curah Kering (Dry Bulk Carrier)
 * ----------------------------------------------------------------------------
 * Kode QC   : K
 * Kategori  : kapal/bulk-carrier
 * Sumber    : 📐 REF-003 Kamsarmax/Panamax 82k DWT (Tsuneishi: LOA 229 m, Beam
 *                32,26 m, Depth 20,15 m, Draft 14,5/7,5 m, 7 palka, gearless),
 *                Ultramax/Supramax 63k DWT (199,9×32,26 m, 5 palka, 4 crane 30t),
 *                Handysize 38k DWT (180×28,4 m, 5 palka, 4 crane 30t)
 *             📐 REF-004 MacGregor side-rolling & folding hatch covers + GLB 30t
 *                deck cranes (outreach 26 m, slew 0,2–0,4 rpm)
 *             👤 konvensi arah kapal §60 (+X haluan, -X buritan, -Z port/dermaga,
 *                +Z starboard/laut, +Y atas, y = 0 muka air), 4 pilihan warna
 *                lambung, 2 opsi sekoci (free-fall & davit sisi), tumpukan biji
 *             ❓ kurva lambung stasiun Cb ≈ 0,84, posisi detail deck gear
 * Orientasi : +X haluan, -X buritan, -Z sisi dermaga (port), y = 0 muka air
 * Parameter : shipClass (Panamax/Supramax/Handysize), hullColor (4 warna),
 *             grainType (Gandum/Jagung), lifeboatType (freefall/davit), showCargo, showSea
 * Joint     : hatchOpen (0..1), hatchHold1..N (0..1), cargoLevel (0..1),
 *             cargoHold1..N (0..1), craneSlew (-180..+180°), craneLuff (15..75°),
 *             rudderAngle (-35..+35°)
 * Socket    : hold_1..hold_N (hatch_opening), portHullContact (hull_fender),
 *             chock_bow_1/2 & chock_stern_1/2 (mooring_line)
 * Pakai ulang: addSea (src/komponen/sea.js), createBulkCargoVolume (src/komponen/bulk-cargo.js),
 *              mergeStaticByMaterial (helpers.js)
 * ============================================================================ */
import * as THREE from 'three';
import { Asset } from '../../../core/asset.js';
import { paint, paintedPlate } from '../../../core/materials.js';
import { shadowAll } from '../../../core/helpers.js';
import { hold } from '../../../core/anim.js';
import { addSea } from '../../../komponen/sea.js';
import { buildHullAssembly, buildWaterlineCutout } from './hull.js';
import { buildHatchesAndCargo } from './hatches.js';
import { buildSuperstructure } from './superstructure.js';
import { buildDeckCranes } from './deck-crane.js';

// Satu sumber kebenaran dimensi per kelas kapal (📐 REF-003 & REF-004).
const SHIP_SPECS = {
  Panamax: {
    classLabel: 'Panamax',
    loa: 229.0,
    beam: 32.26,
    depth: 20.15,
    draftLoaded: 14.5,
    draftBallast: 7.5,
    holdCount: 7,
    hatchType: 'side-rolling',
    coamingH: 1.25,
    craneCount: 0,
    craneBoomLen: 0,
    superMaxX: -81.5,
    forecastleStartX: 87.5,
    cargoZoneMinX: -80.0,
    cargoZoneMaxX: 86.0,
    hold1: { len: 14.5, wid: 12.8 },
    holdStd: { len: 17.0, wid: 15.0 },
  },
  Supramax: {
    classLabel: 'Supramax',
    loa: 199.9,
    beam: 32.26,
    depth: 18.5,
    draftLoaded: 13.3,
    draftBallast: 6.8,
    holdCount: 5,
    hatchType: 'folding',
    coamingH: 1.25,
    craneCount: 4,
    craneBoomLen: 26.0,
    superMaxX: -69.5,
    forecastleStartX: 75.5,
    cargoZoneMinX: -68.0,
    cargoZoneMaxX: 74.0,
    hold1: { len: 14.0, wid: 13.0 },
    holdStd: { len: 17.6, wid: 16.0 },
  },
  Handysize: {
    classLabel: 'Handysize',
    loa: 180.0,
    beam: 28.4,
    depth: 15.2,
    draftLoaded: 10.4,
    draftBallast: 5.5,
    holdCount: 5,
    hatchType: 'folding',
    coamingH: 1.2,
    craneCount: 4,
    craneBoomLen: 26.0,
    superMaxX: -62.5,
    forecastleStartX: 67.5,
    cargoZoneMinX: -61.5,
    cargoZoneMaxX: 66.5,
    hold1: { len: 12.8, wid: 12.0 },
    holdStd: { len: 15.6, wid: 14.5 },
  },
};

const HULL_COLORS = {
  'Biru Navy': '#1d3557',
  Hitam: '#22262b',
  'Hijau Laut': '#1f4e46',
  'Merah Marun': '#6b2323',
};

const GRAIN_COLORS = {
  Gandum: '#d4a84f', // 📐 curah-kering.md
  Jagung: '#e2b63b', // 📐 curah-kering.md
};

// Hitung posisi X semua palka (dari haluan #1 ke buritan #N) & posisi X crane di sela antar-palka.
function computeHoldLayout(spec) {
  const { holdCount, cargoZoneMinX, cargoZoneMaxX, hold1, holdStd } = spec;
  const totalZone = cargoZoneMaxX - cargoZoneMinX;
  const sumLens = hold1.len + (holdCount - 1) * holdStd.len;
  const endMargin = spec.craneCount > 0 ? 4.0 : 4.8;
  const gap = (totalZone - sumLens - endMargin * 2) / (holdCount - 1);

  const holds = [];
  // Susun dari haluan (+X, Palka #1) ke buritan (-X, Palka #N) sesuai konvensi maritim!
  let cursor = cargoZoneMaxX - endMargin;
  for (let i = 1; i <= holdCount; i++) {
    const dim = i === 1 ? hold1 : holdStd;
    const xCenter = cursor - dim.len / 2;
    holds.push({ index: i, x: xCenter, len: dim.len, wid: dim.wid });
    cursor -= dim.len + gap;
  }

  // Posisi crane tepat di tengah sela antar-palka (0 pada Panamax)
  const craneXs = [];
  if (spec.craneCount > 0) {
    for (let i = 0; i < holds.length - 1; i++) {
      const a = holds[i];
      const b = holds[i + 1];
      craneXs.push(((a.x - a.len / 2) + (b.x + b.len / 2)) / 2);
    }
  }
  return { holds, craneXs };
}

export default {
  id: 'bulkCarrier',
  code: 'K',
  label: 'Kapal curah kering',
  icon: 'ship',
  presets: {
    'Kamsarmax 82k DWT (Panamax · Penuh)': {
      shipClass: 'Panamax',
      hullColor: 'Biru Navy',
      grainType: 'Gandum',
      lifeboatType: 'freefall',
      showCargo: true,
      showSea: true,
    },
    'Kamsarmax 82k DWT (Panamax · Kosong/QC Palka)': {
      shipClass: 'Panamax',
      hullColor: 'Biru Navy',
      grainType: 'Gandum',
      lifeboatType: 'freefall',
      showCargo: false,
      showSea: true,
    },
    'Kamsarmax 82k DWT (Panamax · Hitam)': {
      shipClass: 'Panamax',
      hullColor: 'Hitam',
      grainType: 'Jagung',
      lifeboatType: 'freefall',
      showCargo: true,
      showSea: true,
    },
    'Ultramax 63k DWT (Supramax · 4 Crane)': {
      shipClass: 'Supramax',
      hullColor: 'Hijau Laut',
      grainType: 'Jagung',
      lifeboatType: 'davit',
      showCargo: true,
      showSea: true,
    },
    'Handysize 38k DWT (Pelabuhan Dangkal)': {
      shipClass: 'Handysize',
      hullColor: 'Merah Marun',
      grainType: 'Gandum',
      lifeboatType: 'davit',
      showCargo: true,
      showSea: true,
    },
  },
  params: {
    shipClass: {
      label: 'Kelas kapal',
      value: 'Panamax',
      options: {
        'Panamax / Kamsarmax (7 palka)': 'Panamax',
        'Supramax / Ultramax (4 crane)': 'Supramax',
        'Handysize (4 crane)': 'Handysize',
      },
    },
    hullColor: { label: 'Warna lambung', value: 'Biru Navy', options: Object.keys(HULL_COLORS) },
    grainType: { label: 'Jenis biji-bijian', value: 'Gandum', options: Object.keys(GRAIN_COLORS) },
    lifeboatType: {
      label: 'Tipe sekoci',
      value: 'freefall',
      options: { 'Buritan (Free-fall)': 'freefall', 'Sisi anjungan (Davit)': 'davit' },
    },
    showCargo: { label: 'Tampilkan muatan biji', value: true },
    showSea: { label: 'Tampilkan permukaan air', value: true },
  },
  labels: {
    shipBody: 'Badan kapal curah',
    hullAssembly: 'Rakitan lambung',
    hullBody: 'Lambung baja',
    hullAntifouling: 'Lambung bawah air (antifouling)',
    hullBootTop: 'Garis batas air (boot-top)',
    hullTopsides: 'Lambung atas (topsides)',
    bulbousBow: 'Haluan gembung (bulbous bow)',
    forecastleDeck: 'Geladak haluan (forecastle)',
    forecastleHull: 'Dinding geladak haluan',
    forecastleBreakwater: 'Dinding belakang forecastle',
    forecastleFloor: 'Lantai geladak haluan',
    forecastleStair: 'Tangga naik geladak haluan',
    forecastleRearRail: 'Pagar belakang geladak haluan',
    forecastleBulwark: 'Pagar depan haluan',
    forecastleBulwarkChock: 'Lubang tambat pagar haluan',
    bosunStoreHatch: 'Palka gudang haluan (bosun store)',
    anchorWindlass: 'Mesin jangkar (windlass)',
    anchorWindlassDrum: 'Drum tali & roda rantai windlass',
    anchorWindlassMotor: 'Motor mesin jangkar',
    anchorChain: 'Rantai jangkar haluan',
    anchorPocket: 'Tabung hawsepipe jangkar',
    bowAnchor: 'Jangkar haluan',
    foremast: 'Tiang lampu haluan',
    foremastBase: 'Dudukan tiang haluan',
    foremastYard: 'Palang tiang haluan',
    foremastStay: 'Kabel penahan tiang haluan',
    foremastPlatform: 'Platform lampu haluan',
    chainStopper: 'Penghenti rantai jangkar',
    mainDeckGroup: 'Dek utama & ruang palka',
    mainDeck: 'Dek utama berlubang palka',
    deckGunwale: 'Tepi pengaman samping dek',
    gunwaleCap: 'Bibir atas bulwark dek',
    deckPipeLine: 'Jalur pipa hidrolik & pemadam dek',
    deckPipeSupport: 'Penopang rak pipa dek',
    deckVentStem: 'Pipa ventilator dek',
    deckVentCap: 'Topi ventilator jamur',
    holdAccessHatch: 'Palka akses tangga palka',
    cargoHoldInterior: 'Ruang dalam palka',
    holdFloor: 'Dasar palka (tank top)',
    bilgeWellCover: 'Penutup sumur bilga palka',
    holdLadder: 'Tangga akses dalam palka',
    holdBulkhead: 'Sekat melintang palka',
    bulkheadCorrugation: 'Rusuk bergelombang sekat palka',
    holdSideWall: 'Dinding samping palka',
    holdHopperSlope: 'Lereng hopper tank bawah palka',
    holdTopsideTank: 'Lereng topside wing tank atas palka',
    bulkheadLowerStool: 'Dudukan miring bawah sekat (lower stool)',
    holdSideFrame: 'Tulang rangka samping palka',
    sternPropulsion: 'Kemudi & baling-baling',
    sternBossing: 'Tabung poros baling-baling',
    sternSkeg: 'Sirip lunas buritan (skeg)',
    rudderHorn: 'Tanduk penyangga kemudi',
    propellerPivot: 'Baling-baling 4 daun',
    propellerHub: 'Poros baling-baling',
    propellerCap: 'Topi poros baling-baling',
    propellerBlade: 'Daun baling-baling',
    rudderPivot: 'Daun kemudi (rudder)',
    rudderStock: 'Poros kemudi',
    rudderBlade: 'Daun kemudi',
    mooringGear: 'Perlengkapan tambat dek',
    mooringChock: 'Lubang tali tambat (chock)',
    deckBollardBase: 'Pelat bollard dek',
    deckBollardPost: 'Tiang bollard dek',
    aftMooringWinch: 'Winch tambat buritan',
    aftMooringDrum: 'Drum tali tambat buritan',
    sternFlagstaff: 'Tiang bendera buritan',
    hullMarkings: 'Marka lambung & Plimsoll',
    plimsollMark: 'Marka Plimsoll',
    bowDraftMark: 'Skala sarat haluan',
    shipNameMark: 'Nama lambung kapal',
    hatchSystem: 'Sistem palka & muatan biji',
    hatchCoamingGroup: 'Dinding bibir palka (coaming)',
    hatchCoaming: 'Dinding coaming palka',
    coamingTopRail: 'Bibir rel atas coaming',
    coamingStiffener: 'Rusuk pengaku coaming',
    coamingCleat: 'Baut klem pengaman tepi coaming',
    coamingCleatBracket: 'Dudukan klem tepi coaming',
    hatchDriveBox: 'Motor penggerak tutup palka',
    foldingHydraulicBox: 'Rumah engsel hidrolik folding',
    foldingHydraulicCylinder: 'Silinder hidrolik folding',
    hatchTrackwayGroup: 'Rel geser tutup palka',
    hatchTrackway: 'Balok rel geser samping',
    trackwayLeg: 'Kaki penyangga rel geser',
    hatchCoverPanel: 'Panel tutup palka',
    hatchCoverRib: 'Rusuk pengaku tutup palka',
    hatchEdgeCleat: 'Lug klem tepi panel palka',
    hatchCrossJointClamp: 'Klem sambungan tengah panel palka',
    hatchRubberSeal: 'Seal karet kedap air tutup palka',
    hatchHinge: 'Engsel lipat panel tutup palka',
    hatchLiftingPadeye: 'Kupingan angkat tutup palka',
    hatchWheelHousing: 'Rumah roda tutup palka',
    hatchCoverWheel: 'Roda geser tutup palka',
    grainCargoPile: 'Tumpukan biji curah',
    grainCargoBody: 'Isi biji dalam palka',
    superstructure: 'Rumah anjungan & akomodasi',
    accommodationTier1: 'Akomodasi tingkat 1',
    accommodationTier2: 'Akomodasi tingkat 2',
    accommodationTier3: 'Akomodasi tingkat 3',
    accommodationTier4: 'Akomodasi tingkat 4',
    accommodationTier5: 'Akomodasi tingkat 5 (Panamax)',
    accommodationDeckCap: 'Lantai dek teras anjungan',
    deckDripEdge: 'Lis bibir dek akomodasi',
    tierSupportColumn: 'Kolom penyangga koridor dek',
    frontBulkheadStiffener: 'Rusuk pengaku dinding depan',
    cabinWindowFrame: 'Bingkai jendela kabin',
    cabinWindowSill: 'Ambang jendela kabin',
    cabinWindowGlass: 'Kaca jendela kabin',
    weathertightDoorFrame: 'Kusen pintu kedap cuaca',
    weathertightDoor: 'Pintu kedap cuaca kapal',
    doorPorthole: 'Kaca intip bundar pintu',
    terraceHandrail: 'Pagar pipa teras anjungan',
    terraceRailPost: 'Tiang pagar teras',
    exteriorStair: 'Balok tangga luar antar-tingkat',
    exteriorStairRail: 'Pegangan pipa tangga luar',
    exteriorStairTread: 'Anak tangga kisi luar',
    exteriorStairLanding: 'Bordes pendaratan tangga luar',
    funnelAccessLadder: 'Tangga akses platform cerobong',
    liferaftCradle: 'Rangka dudukan rakit penolong',
    liferaftCanister: 'Tabung rakit penolong (liferaft)',
    lifebuoyRing: 'Pelampung cincin oranye (lifebuoy)',
    accommodationLadder: 'Tangga lambung terlipat (gangway)',
    accommodationLadderDavit: 'Tiang davit tangga lambung',
    deckAhuUnit: 'Unit AHU/AC dek akomodasi',
    navigationBridge: 'Ruang kemudi anjungan (miring)',
    bridgeRoof: 'Atap anjungan (compass deck)',
    bridgeWindowFrame: 'Bingkai kaca anjungan',
    bridgeWindowGlass: 'Kaca pandang anjungan',
    bridgeFrontCatwalk: 'Catwalk depan kaca anjungan',
    bridgeCatwalkRail: 'Pagar catwalk kaca anjungan',
    bridgeCatwalkBracket: 'Konsol catwalk kaca anjungan',
    bridgeFrontSignboard: 'Papan keselamatan depan anjungan',
    deckFloodlight: 'Lampu sorot dek anjungan',
    deckFloodlightBracket: 'Braket lampu sorot dek',
    deckFloodlightLens: 'Lensa nyala lampu sorot',
    deckWorkLightHousing: 'Rumah lampu dinding teras',
    deckWorkLight: 'Lampu kerja dinding teras',
    mastheadLightHousing: 'Rumah lampu navigasi tiang',
    mastheadLight: 'Lampu navigasi tiang (masthead)',
    sternLightHousing: 'Rumah lampu navigasi buritan',
    sternLight: 'Lampu navigasi buritan (stern)',
    navLightHousing: 'Rumah layar lampu navigasi sisi',
    bridgeWingFloor: 'Lantai sayap anjungan',
    bridgeWingWall: 'Dinding sayap anjungan',
    bridgeWingFloorWindow: 'Jendela pandang bawah sayap anjungan',
    bridgeWingConsole: 'Konsol kontrol manuver sayap',
    bridgeWingConsolePanel: 'Panel kontrol sayap anjungan',
    bridgeWingRail: 'Pagar sayap anjungan',
    bridgeWingPost: 'Tiang pagar sayap',
    bridgeWingBracket: 'Konsol penopang sayap anjungan',
    navSideLight: 'Lampu navigasi sisi (merah/hijau)',
    navLightVisor: 'Tudung silau lampu navigasi',
    compassDeckRail: 'Pagar atap anjungan',
    compassBinnacle: 'Kompas magnetik (binnacle)',
    compassBinnacleDome: 'Kubah kompas magnetik',
    engineCasingLower: 'Casing kamar mesin bawah',
    swedgedBulkheadRib: 'Alur tekan dinding belakang (swedged)',
    aftCasingDeck: 'Dek samping area cerobong',
    aftDeckColumn: 'Kolom penyangga dek belakang',
    engineVentTrunk: 'Saluran ventilasi kamar mesin',
    funnelCasing: 'Casing kamar mesin atas',
    engineRoomLouver: 'Kisi ventilasi kamar mesin',
    engineRoomFan: 'Kipas hisap kamar mesin',
    funnelBridgeDeck: 'Jembatan dek area cerobong',
    funnelServiceDeck: 'Platform servis cerobong',
    funnelDeckRail: 'Pagar platform cerobong',
    funnel: 'Cerobong asap (funnel)',
    funnelBody: 'Badan cerobong asap',
    funnelStripe: 'Pita warna cerobong',
    funnelCap: 'Puncak cerobong asap',
    funnelSilencerBox: 'Boks peredam belakang cerobong',
    exhaustPipe: 'Pipa knalpot utama cerobong',
    auxExhaustPipe: 'Pipa knalpot bantu cerobong',
    provisionCranePort: 'Derek perbekalan kiri',
    provisionCraneStbd: 'Derek perbekalan kanan',
    provisionCraneBase: 'Flens dasar derek perbekalan',
    provisionCranePedestal: 'Tiang derek perbekalan',
    provisionCraneHead: 'Rumah putar derek perbekalan',
    provisionCraneBoom: 'Lengan derek perbekalan',
    provisionCraneCylinder: 'Hidrolik derek perbekalan',
    provisionCraneWire: 'Kabel derek perbekalan',
    provisionCraneHook: 'Kait derek perbekalan',
    radarMastBase: 'Dudukan tiang radar',
    radarMast: 'Tiang radar & navigasi',
    radarMastBrace: 'Penopang tripod tiang radar',
    radarMastPlatform: 'Platform servis tiang radar',
    radarYard: 'Palang antena radar',
    vsatPedestal: 'Dudukan kubah satelit VSAT',
    vsatDome: 'Kubah satelit VSAT',
    commAntenna: 'Antena komunikasi kapal',
    radarScannerPivot: 'Scanner radar berputar',
    radarPedestal: 'Dudukan scanner radar',
    radarScanner: 'Batang scanner radar',
    lifeboatSkidPost: 'Tiang penyangga ramp sekoci',
    lifeboatLaunchRamp: 'Ramp peluncur sekoci free-fall',
    lifeboatRecoveryDavit: 'Lengan derek sekoci buritan',
    lifeboatHull: 'Sekoci penyelamat oranye',
    lifeboatCanopy: 'Kabin sekoci penyelamat',
    lifeboatWindow: 'Jendela sekoci penyelamat',
    lifeboatDavit: 'Tiang davit sekoci',
    lifeboatDavitArm: 'Lengan davit sekoci',
    lifeboatCradle: 'Dudukan sekoci sisi',
    deckCranes: 'Crane dek kapal (30t)',
    cranePedestals: 'Pedestal crane dek',
    cranePedestalBase: 'Flens dasar pedestal crane',
    cranePedestal: 'Tiang pedestal crane',
    cranePedestalDoor: 'Pintu akses pedestal crane',
    craneSlewRing: 'Cincin putar crane',
    craneHouseBody: 'Rumah mesin crane GLB',
    craneVentLouver: 'Kisi ventilasi mesin crane',
    craneCabin: 'Kabin operator crane',
    craneCabinGlass: 'Kaca kabin crane',
    craneCabinSupport: 'Konsol kabin crane',
    craneGantryHead: 'Kepala puli gantry crane',
    craneTopSheave: 'Puli atas gantry crane',
    craneBoomLug: 'Engsel pangkal boom',
    craneBoomBody: 'Lengan boom crane meruncing',
    craneBoomCollar: 'Cincin penguat boom',
    craneBoomHead: 'Kepala puli ujung boom',
    craneTipSheave: 'Puli ujung boom',
    craneFloodlight: 'Lampu sorot boom',
    craneLuffWire: 'Kabel luffing crane',
    craneHoistWire: 'Kabel hoist crane',
    craneHookBlock: 'Blok kait crane',
    craneHook: 'Kait angkat crane',
    seaWater: 'Permukaan air laut',
    seaBed: 'Dasar perairan',
  },

  create(p) {
    const a = new Asset('bulkCarrier');
    const R = a.root;
    const spec = SHIP_SPECS[p.shipClass] ?? SHIP_SPECS.Panamax;

    // Material bersama khusus kapal (R-MAT-01: pelat baja besar pakai paintedPlate bergaris las halus)
    const mats = {
      topsides: paintedPlate(HULL_COLORS[p.hullColor] ?? HULL_COLORS['Biru Navy'], 0.46),
      antifouling: paintedPlate('#842b23', 0.62),
      boottop: paint('#1c1f23', 0.52),
      deck: paint('#475c52', 0.72),
      coaming: paintedPlate('#782e27', 0.54),
      hatchCover: paintedPlate('#6a2923', 0.50),
      holdInterior: paint('#565d66', 0.78),
      holdFloor: paint('#3e454d', 0.84),
      holdSlope: paint('#494f57', 0.80),
      white: paintedPlate('#e5e8eb', 0.44),
      crane: paintedPlate('#d4a017', 0.46),
      grain: paint(GRAIN_COLORS[p.grainType] ?? GRAIN_COLORS.Gandum, 0.92),
      ropeCoil: paint('#5e2621', 0.88), // 📷 MV MEDI SYDNEY REF-007: gulungan tali tambat merah-cokelat di drum windlass
      bronze: new THREE.MeshStandardMaterial({ color: 0xb88a3e, roughness: 0.30, metalness: 0.86 }),
      glass: new THREE.MeshStandardMaterial({ color: 0x162b3d, roughness: 0.08, metalness: 0.38, envMapIntensity: 1.5 }),
      lightWarm: new THREE.MeshStandardMaterial({ color: 0xfff5db, emissive: 0xffdf99, emissiveIntensity: 1.15, roughness: 0.18 }),
      lightWhite: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff6dc, emissiveIntensity: 1.25, roughness: 0.16 }),
    };

    const { holds, craneXs } = computeHoldLayout(spec);

    // Wadah utama kapal (bergeser vertikal sesuai draft: y = -draft terhadap air y = 0!)
    const shipBody = new THREE.Group();
    shipBody.name = 'shipBody';
    R.add(shipBody);

    // 1. Lambung, dek berlubang palka, forecastle, kemudi/baling-baling, tambat, marka
    const hull = buildHullAssembly(spec, holds, mats);
    shipBody.add(hull.group);

    // 2. Palka coaming, rel/tutup palka bergerak, dan volume curah oktagonal (R-BULK-01)
    const showCargo = p.showCargo !== false;
    const hatches = buildHatchesAndCargo(spec, holds, hull.holdCavitySpec, mats, { showCargo });
    shipBody.add(hatches.group);

    // 3. Rumah anjungan 5 tingkat, cerobong, tiang radar, dan sekoci
    const sup = buildSuperstructure(spec, p.lifeboatType, mats);
    shipBody.add(sup.group);

    // 4. Crane dek 30t (hanya pada Supramax & Handysize)
    const cranes = buildDeckCranes(spec, craneXs, mats);
    if (cranes.group.children.length > 0) shipBody.add(cranes.group);

    // 5. Permukaan air laut opsional di y = 0 dengan lubang kontur lambung (R-WATER-01: 0 air tembus ke palka!)
    if (p.showSea) {
      addSea(a, {
        seabed: -22,
        radius: 500,
        waveSpeed: 0.9,
        waveAmp: 0.05,
        cutoutHole: buildWaterlineCutout(spec),
      });
    }
    a.hideGround = true;

    // --- Joint (R-KIN-01 & R-PART-01) ---
    a.addJoint('hatchOpen', {
      label: 'Buka semua tutup palka',
      type: 'fn',
      min: 0,
      max: 1,
      value: 0.4,
      unit: '',
      pivots: hatches.pivotsForQc,
      apply: (v) => {
        hatches.applyHatchOpen(v);
        for (const h of holds) {
          const hj = a.joints[`hatchHold${h.index}`];
          if (hj) hj.value = v;
        }
      },
    });

    // Joint per palka agar tiap tutup palka dapat dibuka/ditutup terpisah (R-PART-01)!
    for (const h of holds) {
      a.addJoint(`hatchHold${h.index}`, {
        label: `Tutup palka #${h.index}`,
        type: 'fn',
        min: 0,
        max: 1,
        value: 0.4,
        unit: '',
        apply: (v) => hatches.applyHoldOpen(h.index, v),
      });
    }

    const updateDraftFromCargo = () => {
      const avg = hatches.getAverageCargoLevel();
      const draft = THREE.MathUtils.lerp(spec.draftBallast, spec.draftLoaded, avg);
      shipBody.position.y = -draft;
    };

    a.addJoint('cargoLevel', {
      label: 'Isi semua palka & sarat',
      type: 'fn',
      min: 0,
      max: 1,
      value: showCargo ? 0.85 : 0,
      unit: '',
      apply: (v) => {
        hatches.applyCargoLevel(v);
        for (const h of holds) {
          const cj = a.joints[`cargoHold${h.index}`];
          if (cj) cj.value = v;
        }
        updateDraftFromCargo();
      },
    });

    // Joint isi muatan per palka agar tiap palka bisa kosong/isi terpisah (sarat ikut rata-rata isi seluruh palka 📐)
    for (const h of holds) {
      a.addJoint(`cargoHold${h.index}`, {
        label: `Isi palka #${h.index}`,
        type: 'fn',
        min: 0,
        max: 1,
        value: showCargo ? 0.85 : 0,
        unit: '',
        apply: (v) => {
          hatches.applyHoldCargoLevel(h.index, v);
          const cjAll = a.joints.cargoLevel;
          if (cjAll) cjAll.value = hatches.getAverageCargoLevel();
          updateDraftFromCargo();
        },
      });
    }

    if (spec.craneCount > 0) {
      a.addJoint('craneSlew', {
        label: 'Putar crane dek',
        type: 'fn',
        min: -180,
        max: 180,
        value: -65,
        unit: '°',
        pivots: cranes.pivotsSlew,
        apply: (deg) => cranes.applySlew(deg),
      });

      a.addJoint('craneLuff', {
        label: 'Sudut lengan crane',
        type: 'fn',
        min: 15,
        max: 75,
        value: 48,
        unit: '°',
        pivots: cranes.pivotsLuff,
        apply: (deg) => cranes.applyLuff(deg),
      });
    }

    a.addJoint('rudderAngle', {
      label: 'Sudut daun kemudi',
      type: 'rot',
      obj: hull.rudderPivot,
      axis: 'y',
      min: -35,
      max: 35,
      value: 0,
      unit: '°',
    });

    // Gerak lingkungan halus deterministik (radar & baling-baling saat demo berjalan)
    a.onUpdate((time) => {
      sup.radarPivot.rotation.y = time * 1.4;
      hull.propPivot.rotation.x = time * 0.6;
    });

    // --- Socket Bertipe (Selaras model-domain.md) ---
    for (const h of holds) {
      a.addSocket(`hold_${h.index}`, shipBody, h.x, spec.depth + spec.coamingH, 0, { type: 'hatch_opening' });
    }
    a.addSocket('portHullContact', shipBody, 0, spec.draftLoaded + 1.8, -spec.beam / 2, { type: 'hull_fender' });
    for (const [name, c] of Object.entries(hull.mooringSockets)) {
      a.addSocket(name, shipBody, c.x, c.y, c.z, { type: 'mooring_line' });
    }

    // --- Siklus Demo (t = 0..1): buka palka bergantian → bongkar bertahap (sebagian sampai 0 kosong) → tutup palka → pulih ---
    a.demoDuration = 14;
    a.demo = (t) => {
      const nHolds = holds.length;
      let sumOpen = 0;
      for (let i = 0; i < nHolds; i++) {
        const h = holds[i];
        // Buka & tutup bertahap antar palka (offset 0,022 per palka) agar langsung terlihat tiap palka terbuka masing-masing!
        const shift = (i / Math.max(1, nHolds - 1)) * 0.11;
        const openH = hold(t, 0.03 + shift, 0.16 + shift, 0.64 + shift * 0.65, 0.77 + shift * 0.65);
        a.set(`hatchHold${h.index}`, openH);
        sumOpen += openH;

        // Bongkar biji bertahap: palka ganjil dibongkar hingga 0 (kosong penuh), palka genap hingga 0,25 → pulih mulus di akhir loop
        const minLvl = h.index % 2 === 1 ? 0.0 : 0.25;
        let lvl = 0.85;
        if (t >= 0.20 + shift * 0.5 && t <= 0.66) {
          const u = (t - (0.20 + shift * 0.5)) / Math.max(0.08, 0.46 - shift * 0.5);
          lvl = THREE.MathUtils.lerp(0.85, minLvl, THREE.MathUtils.clamp(u, 0, 1));
        } else if (t > 0.66 && t < 0.84) {
          lvl = minLvl;
        } else if (t >= 0.84) {
          const u = (t - 0.84) / 0.16;
          lvl = THREE.MathUtils.lerp(minLvl, 0.85, u);
        }
        a.set(`cargoHold${h.index}`, lvl);
      }
      if (a.joints.hatchOpen) a.joints.hatchOpen.value = sumOpen / nHolds;
      updateDraftFromCargo();

      if (spec.craneCount > 0) {
        const craneActive = hold(t, 0.12, 0.24, 0.60, 0.72);
        a.set('craneLuff', THREE.MathUtils.lerp(24, 56, craneActive));
        const swing = craneActive > 0.5 ? Math.sin(((t - 0.24) / 0.36) * Math.PI * 4) * 52 - 55 : 0;
        a.set('craneSlew', swing * craneActive);
      }
      a.set('rudderAngle', Math.sin(t * Math.PI * 2) * 18);
    };

    // Fokus Box3 tepat pada kapal (bukan bidang laut 1.000 m!) agar kamera, kabut, bayangan, & panel info tajam.
    const airDraft = spec.depth + 25.0;
    a.focus = new THREE.Box3(
      new THREE.Vector3(-spec.loa / 2, -spec.draftLoaded, -spec.beam / 2),
      new THREE.Vector3(spec.loa / 2, airDraft - spec.draftLoaded, spec.beam / 2)
    );

    a.info = {
      length: +spec.loa.toFixed(1),
      width: +spec.beam.toFixed(2),
      height: +(spec.depth + 25.0).toFixed(1),
    };

    const fb = spec.depth - spec.draftLoaded;
    a.views = {
      'Haluan & Palka': { cam: [spec.loa * 0.58, fb + 42, -spec.beam * 2.1], target: [spec.loa * 0.12, fb + 4, 0] },
      'Tutup Palka & Biji': { cam: [22, fb + 34, -spec.beam * 1.15], target: [8, fb + 1, 0] },
      'Anjungan & Buritan': { cam: [-spec.loa * 0.62, fb + 32, -spec.beam * 1.5], target: [-spec.loa * 0.38, fb + 9, 0] },
      'Sisi Dermaga (Port)': { cam: [0, fb + 22, -spec.loa * 0.72], target: [0, fb + 4, 0] },
      'Bawah Air (Haluan/Kemudi)': { cam: [-spec.loa * 0.58, -4, spec.beam * 1.6], target: [-spec.loa * 0.25, -4, 0] },
    };

    shadowAll(a.root);
    return a;
  },
};
