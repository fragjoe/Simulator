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
 *             chock_bow_1/2 & chock_stern_1/2 (mooring_line), bitt_bow_1/2_a/b & bitt_stern_1/2_a/b (mooring_bitt, tiang bitt sisi Port)
 * Pakai ulang: addSea (src/komponen/sea.js), createBulkCargoVolume (src/komponen/bulk-cargo.js),
 *              mergeStaticByMaterial (helpers.js)
 * ============================================================================ */
import * as THREE from 'three';
import { Asset } from '../../../core/asset.js';
import { paint, paintedPlate } from '../../../core/materials.js';
import { shadowAll, canvasTexture } from '../../../core/helpers.js';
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
    craneBoomLen: 28.0, // 📐 REF-004 MacGregor GLB 30t outreach 24–28 m (duduk pas di boom crutch depan)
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
    craneBoomLen: 25.0, // 📐 REF-004 MacGregor GLB 30t outreach 24–28 m (duduk pas di boom crutch depan)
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
    'Ultramax 63k DWT (Supramax · 4 Crane Grab)': {
      shipClass: 'Supramax',
      hullColor: 'Hijau Laut',
      grainType: 'Jagung',
      lifeboatType: 'davit',
      craneAttachment: 'grab',
      showCargo: true,
      showSea: true,
    },
    'Handysize 38k DWT (4 Crane Kait/Hook)': {
      shipClass: 'Handysize',
      hullColor: 'Merah Marun',
      grainType: 'Gandum',
      lifeboatType: 'davit',
      craneAttachment: 'hook',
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
    craneAttachment: {
      label: 'Ujung crane dek',
      value: 'grab',
      options: { 'Capit curah (Grab)': 'grab', 'Blok kait (Hook)': 'hook' },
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
    deckGunwale: 'Pagar pipa samping dek',
    deckRailPost: 'Tiang pagar samping dek',
    gunwaleCap: 'Bibir atas bulwark dek',
    deckWalkway: 'Jalur pejalan kaki keselamatan',
    deckPipeLine: 'Jalur pipa hidrolik & pemadam dek',
    firePipeLine: 'Pipa pemadam kebakaran dek',
    fireHydrant: 'Katup hidran pemadam dek',
    deckPipeDuct: 'Saluran pelindung pipa & kabel dek',
    deckPipeSupport: 'Penopang rak pipa dek',
    pipeCrossover: 'Tangga pelintas pipa dek',
    deckVentStem: 'Pipa ventilator dek',
    deckVentCap: 'Topi ventilator jamur',
    holdAccessHatch: 'Palka akses tangga palka',
    trackwayGusset: 'Braket penguat rel palka',
    hatchNumber: 'Nomor palka muatan',
    helipadMarking: 'Marka area winching helikopter',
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
    deckCrane_1: 'Crane dek #1 (depan)',
    deckCrane_2: 'Crane dek #2',
    deckCrane_3: 'Crane dek #3',
    deckCrane_4: 'Crane dek #4 (belakang)',
    cranePedestalBase: 'Flens dasar pedestal crane',
    cranePedestal: 'Tiang pedestal crane',
    cranePedestalDoor: 'Pintu akses pedestal crane',
    craneAccessLadder: 'Tangga akses pedestal crane',
    craneServicePlatform: 'Platform servis pedestal crane',
    cranePlatformRail: 'Pagar platform servis crane',
    craneBoomCrutch: 'Sandaran boom crane (boom crutch)',
    craneSlewRing: 'Cincin putar crane',
    craneHouseBody: 'Rumah mesin crane GLB',
    craneVentLouver: 'Kisi ventilasi mesin crane',
    craneCableReel: 'Gulungan kabel daya grab crane',
    craneObstructionLight: 'Lampu penghalang puncak crane',
    craneCabin: 'Kabin operator crane',
    craneCabinGlass: 'Kaca kabin crane',
    craneCabinSupport: 'Konsol kabin crane',
    craneGantryHead: 'Kepala puli gantry crane',
    craneTopSheave: 'Puli atas gantry crane',
    craneBoomLug: 'Engsel pangkal boom',
    craneBoomPin: 'Poros pin engsel boom',
    craneBoomBody: 'Lengan boom crane meruncing',
    craneBoomCollar: 'Cincin penguat boom',
    craneBoomLadder: 'Tangga perawatan boom crane',
    craneBoomHead: 'Kepala puli ujung boom',
    craneTipSheave: 'Puli ujung boom',
    craneFloodlight: 'Lampu sorot boom',
    craneFloodlightLens: 'Lensa lampu sorot boom',
    craneWires: 'Kabel luffing, hoist & tie rod crane',
    craneHookBlock: 'Blok kait crane',
    craneHook: 'Kait angkat crane',
    craneGrabHead: 'Kepala atas capit curah (clamshell grab)',
    craneGrabLowerBeam: 'Balok engsel bawah capit grab',
    craneGrabJaw: 'Rahang capit curah (clamshell grab)',
    craneGrabCargo: 'Muatan curah biji di dalam capit',
    craneGrabPour: 'Aliran tuang curah biji capit',
    craneGrabStruts: 'Batang penggerak rahang grab',
    seaWater: 'Permukaan air laut',
    seaBed: 'Dasar perairan',
  },

  create(p) {
    const a = new Asset('bulkCarrier');
    const R = a.root;
    const spec = SHIP_SPECS[p.shipClass] ?? SHIP_SPECS.Panamax;

    // Tekstur prosedural jalur pejalan kaki keselamatan hijau bertepi garis kuning (📷 REF-008 Panamax deck)
    const walkwayTex = canvasTexture(128, 128, (ctx, w, h) => {
      ctx.fillStyle = '#2e884b';
      ctx.fillRect(0, 0, w, h);
      // Garis tepi kuning keselamatan di sisi kiri & kanan (sumbu V)
      ctx.fillStyle = '#e8c628';
      ctx.fillRect(0, 0, w, Math.round(h * 0.12));
      ctx.fillRect(0, Math.round(h * 0.88), w, Math.round(h * 0.12));
      // Tekstur anti-slip halus deterministik
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      for (let i = 0; i < 160; i++) {
        const rx = (i * 37) % w;
        const ry = Math.round(h * 0.14) + ((i * 53) % Math.round(h * 0.72));
        ctx.fillRect(rx, ry, 2, 2);
      }
    });
    walkwayTex.wrapS = THREE.RepeatWrapping;
    walkwayTex.wrapT = THREE.ClampToEdgeWrapping;
    walkwayTex.repeat.set(1, 1);

    // Material bersama khusus kapal (R-MAT-01: pelat baja besar pakai paintedPlate bergaris las halus)
    const mats = {
      topsides: paintedPlate(HULL_COLORS[p.hullColor] ?? HULL_COLORS['Biru Navy'], 0.46),
      antifouling: paintedPlate('#842b23', 0.62),
      boottop: paint('#1c1f23', 0.52),
      deck: paintedPlate('#7e3b30', 0.62), // 📷 REF-008: dek utama merah bata / oxide red khas kapal curah
      walkway: new THREE.MeshStandardMaterial({ map: walkwayTex, roughness: 0.78, metalness: 0.04 }),
      fireRed: paint('#9c2622', 0.54), // 📷 REF-008: merah pemadam industri marinir (natural, tidak menyilaukan)
      safetyYellow: paint('#e5c227', 0.48), // 📷 REF-008: marka kuning garis tengah & titik sudut tutup palka
      coaming: paintedPlate('#742d26', 0.54),
      hatchCover: paintedPlate('#7a322a', 0.52),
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
    const hull = buildHullAssembly(spec, holds, mats, { lifeboatType: p.lifeboatType });
    shipBody.add(hull.group);

    // 2. Palka coaming, rel/tutup palka bergerak, dan volume curah oktagonal (R-BULK-01)
    const showCargo = p.showCargo !== false;
    const hatches = buildHatchesAndCargo(spec, holds, hull.holdCavitySpec, mats, { showCargo });
    shipBody.add(hatches.group);

    // 3. Rumah anjungan 5 tingkat, cerobong, tiang radar, dan sekoci
    const sup = buildSuperstructure(spec, p.lifeboatType, mats);
    shipBody.add(sup.group);

    // 4. Crane dek 30t mandiri (hanya pada Supramax & Handysize, opsi Grab / Hook + pagar anti-benturan & logika angkut biji!)
    const useGrab = (p.craneAttachment ?? 'grab') !== 'hook';
    const holdOpenState = new Map(holds.map((h) => [h.index, 0.4]));
    const holdCargoState = new Map(holds.map((h) => [h.index, showCargo ? 0.85 : 0]));
    const cranes = buildDeckCranes(spec, craneXs, mats, {
      attachment: useGrab ? 'grab' : 'hook',
      holds,
      holdCavitySpec: hull.holdCavitySpec,
      getHoldOpen: (holdIdx) => holdOpenState.get(holdIdx) ?? 0,
      getHoldCargo: (holdIdx) => holdCargoState.get(holdIdx) ?? 0,
      showCargo,
    });
    if (cranes.group.children.length > 0) shipBody.add(cranes.group);
    a.getGrabDropState = (idx1) => cranes.getGrabDropState(idx1);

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
          holdOpenState.set(h.index, v);
          const hj = a.joints[`hatchHold${h.index}`];
          if (hj) hj.value = v;
        }
        cranes.refreshAll();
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
        apply: (v) => {
          holdOpenState.set(h.index, v);
          hatches.applyHoldOpen(h.index, v);
          cranes.refreshAll();
        },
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
          holdCargoState.set(h.index, v);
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
          holdCargoState.set(h.index, v);
          hatches.applyHoldCargoLevel(h.index, v);
          const cjAll = a.joints.cargoLevel;
          if (cjAll) cjAll.value = hatches.getAverageCargoLevel();
          updateDraftFromCargo();
        },
      });
    }

    // Pose sandaran tiap crane kapal (boom di crutch) → dipakai simulasi saat berlayar & sandar (§198)
    a.craneStow = (cranes.cranesMeta ?? []).map((m) => ({ idx: m.idx, slew: m.slewStowedDeg, luff: m.luffStowedDeg }));
    if (spec.craneCount > 0) {
      const defSlew = 75; // menghadap ke sisi dermaga (-Z / Port) saat pose kerja default
      const defLuff = 52;
      const defHoist = 9.0;
      const defGrab = 0.25;

      // Kontrol serempak seluruh crane dek (tetap tersedia untuk operasi cepat & QC)
      a.addJoint('craneSlew', {
        label: 'Putar semua crane',
        type: 'fn',
        min: -180,
        max: 180,
        value: defSlew,
        unit: '°',
        pivots: cranes.pivotsSlew,
        apply: (deg) => {
          cranes.applySlew(deg);
          for (let c = 1; c <= cranes.count; c++) {
            const j = a.joints[`crane${c}Slew`];
            if (j) j.value = deg;
          }
        },
      });

      a.addJoint('craneLuff', {
        label: 'Sudut semua lengan',
        type: 'fn',
        min: 0,
        max: 75,
        value: defLuff,
        unit: '°',
        pivots: cranes.pivotsLuff,
        apply: (deg) => {
          cranes.applyLuff(deg);
          for (let c = 1; c <= cranes.count; c++) {
            const j = a.joints[`crane${c}Luff`];
            if (j) j.value = deg;
          }
        },
      });

      a.addJoint('craneHoist', {
        label: 'Kabel hoist semua crane',
        type: 'fn',
        min: 1.8,
        max: 54,
        value: defHoist,
        unit: 'm',
        apply: (m) => {
          cranes.applyHoist(m);
          for (let c = 1; c <= cranes.count; c++) {
            const j = a.joints[`crane${c}Hoist`];
            if (j) j.value = m;
          }
        },
      });

      if (useGrab) {
        a.addJoint('craneGrabOpen', {
          label: 'Buka semua capit grab',
          type: 'fn',
          min: 0,
          max: 1,
          value: defGrab,
          unit: '',
          apply: (u) => {
            cranes.applyGrab(u);
            for (let c = 1; c <= cranes.count; c++) {
              const j = a.joints[`crane${c}Grab`];
              if (j) j.value = u;
            }
          },
        });
        a.addJoint('craneGrabPayload', {
          label: 'Isi biji semua capit grab',
          type: 'fn',
          min: 0,
          max: 1,
          value: showCargo ? 0.85 : 0,
          unit: '',
          apply: (u) => {
            cranes.applyPayload(u);
            for (let c = 1; c <= cranes.count; c++) {
              const j = a.joints[`crane${c}Payload`];
              if (j) j.value = u;
            }
          },
        });
      }

      // Kontrol per crane mandiri dalam sub-folder lipat (Crane #1 .. Crane #4)!
      for (let c = 1; c <= cranes.count; c++) {
        const grp = `Crane #${c}`;
        a.addJoint(`crane${c}Slew`, {
          label: 'Putar (Slew)',
          group: grp,
          type: 'fn',
          min: -180,
          max: 180,
          value: defSlew,
          unit: '°',
          apply: (deg) => cranes.applyCranePose(c, { slew: deg }),
        });
        a.addJoint(`crane${c}Luff`, {
          label: 'Sudut lengan (Luff)',
          group: grp,
          type: 'fn',
          min: 0,
          max: 75,
          value: defLuff,
          unit: '°',
          apply: (deg) => cranes.applyCranePose(c, { luff: deg }),
        });
        a.addJoint(`crane${c}Hoist`, {
          label: 'Kabel hoist',
          group: grp,
          type: 'fn',
          min: 1.8,
          max: 54,
          value: defHoist,
          unit: 'm',
          apply: (m) => cranes.applyCranePose(c, { hoist: m }),
        });
        if (useGrab) {
          a.addJoint(`crane${c}Grab`, {
            label: 'Buka capit grab',
            group: grp,
            type: 'fn',
            min: 0,
            max: 1,
            value: defGrab,
            unit: '',
            apply: (u) => cranes.applyCranePose(c, { grab: u }),
          });
          a.addJoint(`crane${c}Payload`, {
            label: 'Isi biji capit',
            group: grp,
            type: 'fn',
            min: 0,
            max: 1,
            value: showCargo ? 0.85 : 0,
            unit: '',
            apply: (u) => cranes.applyCranePose(c, { payload: u }),
          });
        }
      }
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

    a.cargoVolume = hatches.cargoVolume; // tumpukan biji per palka, untuk ujung aliran shiploader (§202)

    // --- Socket Bertipe (Selaras model-domain.md) ---
    for (const h of holds) {
      a.addSocket(`hold_${h.index}`, shipBody, h.x, spec.depth + spec.coamingH, 0, { type: 'hatch_opening' });
    }
    a.addSocket('portHullContact', shipBody, 0, spec.draftLoaded + 1.8, -spec.beam / 2, { type: 'hull_fender' });
    for (const [name, c] of Object.entries(hull.mooringSockets)) {
      const type = name.startsWith('towBitt') ? 'tow_bitt' : name.startsWith('towChock') ? 'tow_chock' : name.startsWith('bitt') ? 'mooring_bitt' : 'mooring_line';
      const socket = a.addSocket(name, shipBody, c.x, c.y, c.z, { type });
      if (name.startsWith('tow')) socket.rotation.y = c.yaw;
    }
    if (spec.craneCount > 0 && useGrab) {
      for (let c = 1; c <= cranes.count; c++) {
        const grabObj = cranes.group.getObjectByName(`craneGrab_${c}`);
        if (grabObj) a.addSocket(`crane_${c}_drop`, grabObj, 0, -2.75, 0, { type: 'grain_drop' });
      }
    }

    // --- Siklus Demo (t = 0..1): buka palka bergantian → bongkar bertahap (sebagian sampai 0 kosong) → tutup palka → pulih ---
    a.demoDuration = 18;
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
        // Fungsi interpolasi mulus C1 (sstep) & versi lembut (gsstep, puncak kecepatan 1,18× agar gerak jauh tetap anggun tanpa lonjakan!)
        const sstep = (e0, e1, x) => {
          const u = THREE.MathUtils.clamp((x - e0) / Math.max(1e-5, e1 - e0), 0, 1);
          return u * u * (3 - 2 * u);
        };
        const gsstep = (e0, e1, x) => {
          const u = THREE.MathUtils.clamp((x - e0) / Math.max(1e-5, e1 - e0), 0, 1);
          return THREE.MathUtils.lerp(u, u * u * (3 - 2 * u), 0.35);
        };
        const hingeX = 2.68;
        let sumSlew = 0, sumLuff = 0, sumHoist = 0, sumGrab = 0, sumPayload = 0;

        for (let ci = 0; ci < cranes.count; ci++) {
          const meta = cranes.cranesMeta[ci];
          const cNum = meta.idx;
          const hTarget = holds[ci]; // tiap crane #1..#4 melayani palka di depannya (#1..#4)
          const hasHoldGrain = showCargo && (holdCargoState.get(hTarget.index) ?? 0) > 0.02;
          const dxHold = Math.max(8.0, hTarget.x - meta.cx);
          const luffHold = THREE.MathUtils.clamp(
            (Math.acos(THREE.MathUtils.clamp((dxHold - hingeX - 0.33) / (meta.boomLen + 0.62), 0.15, 0.92)) * 180) / Math.PI,
            45,
            70
          );
          const luffQuay = 48; // outreach ke sisi dermaga (-Z / Port)
          const slewQuay = 88; // +88° memutar +X ke -Z (dermaga!)
          const slewStow = meta.slewStowedDeg;
          const luffStow = meta.luffStowedDeg; // 0° horizontal di sadel crutch!
          const luffLiftClear = 20; // angkat tegak +3 m keluar dari sadel U sebelum berputar (0 tabrak crutch!)
          const hoistStow = 2.2;
          const hoistCarry = spec.depth > 17 ? 18.0 : 15.0; // tetap +13 m di atas dek & bebas tutup palka lipat!
          // Mengeruk sampai dasar palka (tank top: ~47,8 m Supramax, ~41,8 m Handysize; otomatis ditahan clearance guard 8 cm di atas lantai baja!)
          const hoistHold = spec.depth > 17 ? 47.8 : 41.8;
          const hoistQuay = 19.5; // turun di atas hopper dermaga

          // Pergeseran fase alami antar-crane agar 4 crane bekerja hidup (staggered),
          // dengan urutan 2 tahap anti-tabrak crutch: ANGKAT dulu baru PUTAR saat keluar parkir, PUTAR dulu baru TURUN saat kembali parkir!
          const shift = ci * 0.008;
          const tUnstow0 = 0.01 + shift;
          const tUnstow1 = 0.22 + shift;
          const tWork0 = tUnstow1;
          const tWork1 = 0.76 + shift * 0.4;
          const tStow0 = tWork1;
          const tStow1 = 0.97 + shift * 0.4;

          let slew = slewStow;
          let luff = luffStow;
          let hoist = hoistStow;
          let grab = 0;
          let payload = 0;

          if (t < tUnstow0 || t >= tStow1) {
            // Duduk rapi horizontal (0°) di sadel boom crutch (posisi berlayar, capit tinggi & kosong!)
            slew = slewStow;
            luff = luffStow;
            hoist = hoistStow;
            grab = 0;
            payload = 0;
          } else if (t < tUnstow1) {
            // 2 tahap anti-tabrak sandaran: 0..22% angkat luff keluar dari sadel U (slew DIAM), 22..100% putar ke palka sambil naik ke luffHold!
            const u = THREE.MathUtils.clamp((t - tUnstow0) / Math.max(0.05, tUnstow1 - tUnstow0), 0, 1);
            if (u < 0.22) {
              const k = gsstep(0.0, 0.22, u);
              slew = slewStow;
              luff = THREE.MathUtils.lerp(luffStow, luffLiftClear, k);
              hoist = THREE.MathUtils.lerp(hoistStow, hoistStow + 2.5, k);
            } else {
              const k = gsstep(0.22, 1.0, u);
              slew = THREE.MathUtils.lerp(slewStow, 0, k);
              luff = THREE.MathUtils.lerp(luffLiftClear, luffHold, k);
              hoist = THREE.MathUtils.lerp(hoistStow + 2.5, hoistCarry, k);
            }
            grab = THREE.MathUtils.lerp(0, 0.85, sstep(0.45, 1.0, u));
            payload = 0;
          } else if (t < tWork1) {
            // 1 siklus bongkar penuh: turun sampai dasar palka → tutup grab & sendok biji → angkat penuh → ayun dermaga → buka & tumpah biji → angkat kosong → kembali!
            const u = THREE.MathUtils.clamp((t - tWork0) / Math.max(0.05, tWork1 - tWork0), 0, 1);

            if (u < 0.24) {
              // Turun mulus sampai dasar palka terbuka (grab terbuka, masih kosong)
              const k = gsstep(0.00, 0.24, u);
              slew = 0;
              luff = luffHold;
              hoist = THREE.MathUtils.lerp(hoistCarry, hoistHold, k);
              grab = 0.85;
              payload = 0;
            } else if (u < 0.31) {
              // Tutup grab menggenggam & menyendok biji curah dari dasar palka!
              const k = sstep(0.24, 0.31, u);
              slew = 0;
              luff = luffHold;
              hoist = hoistHold;
              grab = THREE.MathUtils.lerp(0.85, 0.0, k);
              payload = hasHoldGrain ? k : 0;
            } else if (u < 0.55) {
              // Angkat muatan biji penuh dari dasar palka sampai tinggi bersih di atas coaming & panel lipat
              const k = gsstep(0.31, 0.55, u);
              slew = 0;
              luff = luffHold;
              hoist = THREE.MathUtils.lerp(hoistHold, hoistCarry, k);
              grab = 0.0;
              payload = hasHoldGrain ? 1.0 : 0;
            } else if (u < 0.72) {
              // Putar anggun ke sisi dermaga (-Z) membawa biji curah di dalam capit tertutup (tinggi di atas seluruh crutch!)
              const k = gsstep(0.55, 0.72, u);
              slew = THREE.MathUtils.lerp(0, slewQuay, k);
              luff = THREE.MathUtils.lerp(luffHold, luffQuay, k);
              hoist = THREE.MathUtils.lerp(hoistCarry, hoistCarry + 1.0, k);
              grab = 0.0;
              payload = hasHoldGrain ? 1.0 : 0;
            } else if (u < 0.80) {
              // Turun di atas hopper dermaga, buka grab & tumpahkan aliran biji curah!
              const k = sstep(0.72, 0.80, u);
              const dumpU = sstep(0.73, 0.79, u);
              slew = slewQuay;
              luff = luffQuay;
              hoist = THREE.MathUtils.lerp(hoistCarry + 1.0, hoistQuay, k);
              grab = THREE.MathUtils.lerp(0.0, 0.95, dumpU);
              payload = hasHoldGrain ? (1.0 - dumpU) : 0;
            } else if (u < 0.86) {
              // Angkat hoist kosong aman sebelum putar balik
              const k = sstep(0.80, 0.86, u);
              slew = slewQuay;
              luff = luffQuay;
              hoist = THREE.MathUtils.lerp(hoistQuay, hoistCarry, k);
              grab = THREE.MathUtils.lerp(0.95, 0.85, k);
              payload = 0;
            } else {
              // Putar balik mulus kosong ke atas palka
              const k = gsstep(0.86, 1.00, u);
              slew = THREE.MathUtils.lerp(slewQuay, 0, k);
              luff = THREE.MathUtils.lerp(luffQuay, luffHold, k);
              hoist = hoistCarry;
              grab = 0.85;
              payload = 0;
            }
          } else {
            // 2 tahap anti-tabrak sandaran: 0..78% putar dulu ke atas crutch pada sudut luff tinggi (≥20°), 78..100% turunkan lurus ke sadel U (slew DIAM)!
            const u = THREE.MathUtils.clamp((t - tStow0) / Math.max(0.05, tStow1 - tStow0), 0, 1);
            if (u < 0.78) {
              const k = gsstep(0.0, 0.78, u);
              slew = THREE.MathUtils.lerp(0, slewStow, k);
              luff = THREE.MathUtils.lerp(luffHold, luffLiftClear, k);
              hoist = THREE.MathUtils.lerp(hoistCarry, hoistStow + 2.5, k);
              grab = THREE.MathUtils.lerp(0.85, 0, k);
            } else {
              const k = gsstep(0.78, 1.0, u);
              slew = slewStow;
              luff = THREE.MathUtils.lerp(luffLiftClear, luffStow, k);
              hoist = THREE.MathUtils.lerp(hoistStow + 2.5, hoistStow, k);
              grab = 0;
            }
            payload = 0;
          }

          a.set(`crane${cNum}Slew`, slew);
          a.set(`crane${cNum}Luff`, luff);
          a.set(`crane${cNum}Hoist`, hoist);
          if (useGrab) {
            a.set(`crane${cNum}Grab`, grab);
            a.set(`crane${cNum}Payload`, payload);
          }
          sumSlew += slew;
          sumLuff += luff;
          sumHoist += hoist;
          sumGrab += grab;
          sumPayload += payload;
        }

        if (a.joints.craneSlew) a.joints.craneSlew.value = sumSlew / cranes.count;
        if (a.joints.craneLuff) a.joints.craneLuff.value = sumLuff / cranes.count;
        if (a.joints.craneHoist) a.joints.craneHoist.value = sumHoist / cranes.count;
        if (a.joints.craneGrabOpen) a.joints.craneGrabOpen.value = sumGrab / cranes.count;
        if (a.joints.craneGrabPayload) a.joints.craneGrabPayload.value = sumPayload / cranes.count;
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
