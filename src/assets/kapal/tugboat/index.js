/* ============================================================================
 * KARTU ASET — Kapal Tunda Penarik Tongkang (Barge Towing Tug)
 * ----------------------------------------------------------------------------
 * Kode QC   : A
 * Kategori  : kapal/tugboat
 * Sumber    : 📐 REF-022 — Cavalo Marinho 18 (KTU Batam, BKI 2025: 27 × 8,2 × 4,0 m, sarat 3,0 m,
 *                2 × 1.020 hp, BP 25,7 t); Karya Pacific 2232 (Robert Allan TRAder 2700: 27,1 × 8,8 × 4,0 m,
 *                propeler terbuka 4 daun Ø 2,0 m, gigi 4,96:1, anjungan gaya ASD); tug 28 m BKI (winch 30 t,
 *                kait 30 t, 2 jangkar 420 kg); tug 29 m (2 × 1.600 BHP, Kort nozzle, kait 40 t, 2 jangkar 480 kg);
 *                tug 23,5 m (2 × 600 PS, kait 15 t, 2 jangkar 360 kg); TB-23M14-1 (water cannon, liferaft 2 × 10)
 *             📐 COLREG Rule 24: kapal menunda = 2 lampu tiang (tunda ≤ 200 m) + lampu tunda kuning di atas lampu buritan
 *             📐 SOLAS: kemudi 35° → 30° sisi lain ≤ 28 s (±2,3°/s); radar kapal umum 24 rpm
 *             👤 aset terpisah dari tongkang N; tipe towing (bukan pusher); suka variasi warna
 *             ❓ bentuk lambung (sheer, stem 25°, round bilge, transom 12°), tata letak rumah & anjungan,
 *                cerobong ganda, pelengkung tali, fender (ban + silinder haluan), semua skema warna
 * Orientasi : +X haluan, -X buritan (tali tunda keluar), -Z kiri (port), +Z kanan, y = 0 muka air
 * Parameter : tugClass (1.200 / 2.000 / 3.200 HP), livery (5 skema), showSea
 * Joint     : rudderAngle, propRpm, towHookSwing, towLineOut (tali terulur + drum winch), anchorDrop,
 *             radarSpin, tide (laut)
 * Socket    : towHook (tow_line ↔ N.towPoint), portHullContact (hull_fender), chock_bow & chock_stern (mooring_line)
 * Pakai ulang: addSea, solveCatenary, mergeStaticByMaterial, helper & material bersama
 * ============================================================================ */
import * as THREE from 'three';
import { Asset } from '../../../core/asset.js';
import { paint, paintedPlate, M } from '../../../core/materials.js';
import { shadowAll, mergeStaticByMaterial, tube, nm } from '../../../core/helpers.js';
import { hold } from '../../../core/anim.js';
import { addSea } from '../../../komponen/sea.js';
import { solveCatenary } from '../../../komponen/catenary.js';
import { buildHull, hullForm, tugWaterCutout } from './hull.js';
import { buildDeckGear, deckAt } from './deck.js';
import { buildHouse } from './house.js';

const DEG = Math.PI / 180;

// Satu sumber kebenaran ukuran per kelas (📐 REF-022; ❓ ditandai)
const CLASSES = {
  '1.200 HP': { hp: 1200, loa: 23.5, beam: 7.32, depth: 3.2, draft: 2.7, propR: 0.8, nozzle: false, winch: false, bowRise: 1.15, anchorKg: 360, regNo: '1201', bulwarkH: 0.95 }, // 📐 ukuran; ❓ Ø propeler
  '2.000 HP': { hp: 2000, loa: 27.0, beam: 8.2, depth: 4.0, draft: 3.0, propR: 1.0, nozzle: false, winch: true, bowRise: 1.4, anchorKg: 420, regNo: '2001', bulwarkH: 1.0 }, // 📐 Cavalo Marinho 18 / Karya Pacific
  '3.200 HP': { hp: 3200, loa: 29.0, beam: 9.0, depth: 4.25, draft: 3.5, propR: 1.05, nozzle: true, winch: true, bowRise: 1.5, anchorKg: 480, regNo: '3201', bulwarkH: 1.0 }, // 📐 tug 29 m Kort nozzle
};

function deriveSpec(base) {
  const s = { ...base };
  const k = s.loa / 27;
  s.k = k;
  s.sternRise = 0.2; // ❓
  s.forefootY = 0.45 * s.draft; // ❓
  s.bilgeC = 0.53 * s.draft; // ❓ tinggi lengkung bilge
  s.stemRake = Math.tan(25 * DEG); // ❓
  s.transomRake = Math.tan(12 * DEG); // ❓
  s.sternCornerR = 0.9 * k; // ❓
  s.bootH = 0.32; // ❓ pita gelap boot-top
  s.rub2Drop = 0.55 * (s.depth - s.draft) + 0.05; // ❓ pelat gesek bawah tetap di atas air
  s.skegT = 0.24;
  s.tyreR = 0.42; // ❓ ban truk bekas Ø ±1,1 m
  s.tyreU = [0.335, 0.425, 0.515, 0.605, 0.695]; // bebas dari lubang buang air & nama kapal
  s.freeingPortsU = [[0.12, 0.145], [0.2, 0.225], [0.28, 0.305]];
  // rumah geladak & anjungan ❓ (tanpa gambar GA)
  s.xH0 = -s.loa / 2 + 0.42 * s.loa;
  s.xH1 = -s.loa / 2 + 0.8 * s.loa;
  s.hwH = s.beam / 2 - 0.95;
  s.houseH = 2.35;
  s.houseRA = 0.45;
  s.houseRF = 1.3 * k;
  s.houseDoorDx = 0.95;
  s.portholeDx = [1.35, 2.5, 3.65];
  s.whL = 4.4 * k;
  s.hwW = Math.min(s.hwH - 0.55, 2.2 * k);
  s.whSetback = 0.7 * k;
  s.whSill = 1.0;
  s.whWinTop = 2.22;
  s.whH = 2.5;
  s.whSlant = 0.22; // 📐 jendela miring keluar gaya ASD; besar ❓
  s.funnelA = 0.6 * k;
  s.funnelB = 0.38 * k;
  s.funnelH = 2.6 * k;
  s.funnelDx = 1.0 * k;
  s.funnelZ = s.hwH - 0.8;
  s.funnelRake = 8 * DEG;
  s.mastH = 3.4;
  s.radarDx = 1.5 * k;
  s.radarLen = 1.8 * Math.min(1, k);
  s.liferaftDx = s.xH1 - s.whSetback - s.whL - s.xH0 - s.funnelDx - s.funnelA - 0.75 - Math.tan(s.funnelRake) * (s.funnelH + 0.6); // di belakang cerobong yang miring, kepala tangga bebas
  // dek
  s.hookSetback = 2.0 * k;
  s.hookH = 0.95;
  s.hookArm = 1.0 * Math.min(1, k);
  s.archF = [0.33, 0.68];
  s.archApex = 1.75 * (s.bulwarkH / 1.0);
  s.hBittX = 1.6 * k;
  s.xAftBollard = s.xH0 - 3.0 * k;
  s.bowBollardDx = 2.8 * k;
  s.windlassDx = 1.3 * k;
  s.fairleadUFwd = 0.945; // di depan nama kapal & bollard haluan
  s.fairleadUAft = 0.075; // di depan ujung rel gesek buritan, sejajar bollard
  s.anchorU = 0.915;
  s.anchorDrop0 = 0.78 * k;
  s.hawseDeckDx = 1.3 * k;
  s.xMushroom = s.xH0 - 3.9 * k;
  s.mushroomZ = s.hwH - 0.55;
  s.xHatch = s.xH0 - 6.0 * k;
  s.hatchZ = 1.6 * k;
  // propulsi: propeler dicari paling depan yang masih berjarak ≥ 0,25 m dari lambung
  s.prop = { R: s.propR, z: 0.28 * s.beam, y: s.propR + 0.15 + (s.nozzle ? 0.3 * s.propR : 0) }; // nozzle tidak lebih rendah dari lunas
  return s;
}

function placePropeller(spec, F) {
  const P = spec.prop;
  const need = P.y + P.R * (spec.nozzle ? 1.32 : 1.0) + 0.25;
  let x = F.xS + 0.06 * F.L;
  for (let u = 0.06; u < 0.3; u += 0.0025) {
    const xx = F.xS + u * F.L;
    let ok = true;
    for (const dx of [-0.5 * P.R, 0, 0.5 * P.R]) {
      for (const dz of [-P.R, 0, P.R]) if (F.bottomY(xx + dx, P.z + dz) < need) ok = false;
    }
    if (!ok) break;
    x = xx;
  }
  P.x = x;
  P.rudderX = x - 1.15 * P.R - 0.15 - (spec.nozzle ? 0.2 * P.R : 0);
}

const LIVERY = {
  'Biru-Putih': { hull: '#1f3b5c', house: '#eef0ee', funnel: '#e3b23c', funnelTop: '#1d1f21', boot: '#1d1f21' }, // ❓
  'Hitam-Putih': { hull: '#1d1f21', house: '#eef0ee', funnel: '#e0482a', funnelTop: '#1d1f21', boot: '#2a2c2f' }, // ❓
  'Hijau-Krem': { hull: '#264a36', house: '#e8e0c8', funnel: '#264a36', funnelTop: '#1d1f21', boot: '#1d1f21' }, // ❓
  Oranye: { hull: '#d9502e', house: '#eef0ee', funnel: '#1d1f21', funnelTop: '#d9502e', boot: '#1d1f21' }, // ❓ senada tongkang N
  Abu: { hull: '#4a5058', house: '#eef0ee', funnel: '#2f5f9e', funnelTop: '#1d1f21', boot: '#1d1f21' }, // ❓
};

export default {
  id: 'tugboat',
  code: 'A',
  label: 'Kapal tunda',
  icon: 'ship',
  presets: {
    'Tug 2.000 HP (Biru-Putih)': { tugClass: '2.000 HP', livery: 'Biru-Putih', showSea: true },
    'Tug 1.200 HP (Hitam-Putih)': { tugClass: '1.200 HP', livery: 'Hitam-Putih', showSea: true },
    'Tug 3.200 HP Kort Nozzle (Oranye)': { tugClass: '3.200 HP', livery: 'Oranye', showSea: true },
    'Tug 2.000 HP (Hijau-Krem)': { tugClass: '2.000 HP', livery: 'Hijau-Krem', showSea: true },
    'Tug 2.000 HP (Abu · tanpa air)': { tugClass: '2.000 HP', livery: 'Abu', showSea: false },
  },
  params: {
    tugClass: { label: 'Kelas tug', value: '2.000 HP', options: Object.keys(CLASSES) },
    livery: { label: 'Skema warna', value: 'Biru-Putih', options: Object.keys(LIVERY) },
    showSea: { label: 'Tampilkan permukaan air', value: true },
  },
  labels: {
    tugBody: 'Badan kapal tunda',
    hullAssembly: 'Lambung',
    hullBottom: 'Lambung bawah air (antifouling)',
    hullBootTop: 'Pita gelap garis air (boot-top)',
    hullTopsides: 'Lambung atas',
    mainDeck: 'Dek utama',
    bulwarkOuter: 'Pagar lambung (bulwark) sisi luar',
    bulwarkInner: 'Pagar lambung (bulwark) sisi dalam',
    bulwarkCap: 'Bibir atas bulwark',
    bulwarkTopRail: 'Rel atas bulwark',
    bulwarkStay: 'Penyangga bulwark',
    freeingPortCheek: 'Pipi lubang buang air',
    freeingPortSoffit: 'Ambang atas lubang buang air',
    rubbingStrake: 'Pelat gesek tepi dek',
    rubbingStrakeLower: 'Pelat gesek bawah',
    stemBar: 'Batang haluan (stem bar)',
    skeg: 'Sirip lunas (skeg)',
    propShaft: 'Poros propeler',
    sternTubeBoss: 'Boss tabung buritan',
    shaftBracketBoss: 'Bossing braket poros',
    shaftBracketLeg: 'Lengan braket poros (A-bracket)',
    propellerStbd: 'Propeler kanan',
    propellerPort: 'Propeler kiri',
    propellerHub: 'Hub propeler',
    propellerBlade: 'Daun propeler',
    kortNozzle: 'Selubung propeler (Kort nozzle)',
    nozzleHeadbox: 'Pelat penopang nozzle',
    rudderStbd: 'Kemudi kanan',
    rudderPort: 'Kemudi kiri',
    rudderBlade: 'Daun kemudi',
    rudderStock: 'Poros kemudi',
    rudderTopPlate: 'Pelat atas kemudi',
    rudderTrunk: 'Dudukan poros kemudi',
    zincAnode: 'Anoda seng',
    tyreFender: 'Ban bekas fender',
    tyreFenderRope: 'Tali gantung ban',
    tyreFenderEye: 'Mata pelat ikat tali ban',
    bowFender: 'Fender karet haluan',
    bowFenderBelt: 'Sabuk fender haluan',
    tugNameBow: 'Nama kapal (haluan)',
    tugNameTransom: 'Nama & pelabuhan daftar (transom)',
    draftMark: 'Skala sarat',
    deckGear: 'Perlengkapan dek',
    towHookFoundation: 'Fondasi kait tunda',
    towHookBasePlate: 'Pelat dasar kait tunda',
    towHookPost: 'Tiang kait tunda',
    towHookGusset: 'Siku penguat tiang kait',
    towQuadrant: 'Busur rel kait tunda',
    towQuadrantRail: 'Rel busur kait tunda',
    towQuadrantStay: 'Tiang busur rel',
    towQuadrantFoot: 'Kaki tiang busur rel',
    towHookPivot: 'Kait tunda (berayun)',
    towHookHub: 'Hub putar kait tunda',
    towHookArm: 'Lengan kait tunda',
    towHookRoller: 'Rol lengan kait',
    towHookBody: 'Badan kait tunda',
    towHookJaw: 'Mulut kait tunda',
    towHookReleaseLever: 'Tuas pelepas cepat',
    towWinch: 'Winch tunda',
    winchSkid: 'Rangka dasar winch',
    winchFrame: 'Pelat sisi winch',
    winchHydraulicMotor: 'Motor hidrolik winch',
    winchGearbox: 'Gearbox winch',
    winchBandBrake: 'Rem pita winch',
    winchBrakeLever: 'Tuas rem winch',
    winchDrum: 'Drum winch (berputar)',
    winchWireLayer: 'Gulungan tali kawat',
    winchFlange: 'Flens drum',
    winchAxle: 'As drum',
    towArch: 'Pelengkung tali tunda (towing arch)',
    towArchFoot: 'Kaki pelengkung tali',
    hBitt: 'Tonggak tunda H (H-bitt)',
    hBittPost: 'Tiang H-bitt',
    hBittBasePlate: 'Pelat dasar H-bitt',
    hBittCrossbar: 'Palang H-bitt',
    sternTowRail: 'Rel gesek tali di buritan',
    bollardPair: 'Bollard ganda',
    bollardBase: 'Pelat dasar bollard',
    bollardPost: 'Tiang bollard',
    fairlead: 'Lubang tali tambat (fairlead)',
    windlass: 'Mesin jangkar (windlass)',
    windlassBedPlate: 'Pelat dasar windlass',
    windlassGearbox: 'Gearbox windlass',
    windlassMotor: 'Motor windlass',
    windlassPedestal: 'Dudukan poros windlass',
    windlassGypsy: 'Roda rantai (gipsi)',
    windlassWarpingDrum: 'Drum gulung tali',
    windlassBrakeBand: 'Rem pita windlass',
    windlassShaft: 'Poros windlass',
    chainSpurlingPipe: 'Pipa rantai ke bak rantai',
    hawsePocket: 'Kantong jangkar (hawse pocket)',
    hawsePocketFrame: 'Bingkai kantong jangkar',
    hawsePocketRecess: 'Ceruk kantong jangkar',
    hawsePipeLip: 'Bibir pipa hawse',
    hawseDeckPipe: 'Pipa hawse di dek',
    anchorStbd: 'Jangkar kanan',
    anchorPort: 'Jangkar kiri',
    anchorShank: 'Batang jangkar',
    anchorCrown: 'Mahkota jangkar',
    anchorFluke: 'Cakar jangkar',
    anchorShackle: 'Segel jangkar',
    anchorChainDeck: 'Rantai jangkar di dek',
    anchorChainHanging: 'Rantai jangkar terulur',
    gooseneckVent: 'Ventilasi leher angsa',
    gooseneckVentPipe: 'Pipa ventilasi leher angsa',
    gooseneckVentCoaming: 'Kaki ventilasi',
    mushroomVent: 'Ventilasi jamur',
    mushroomVentStem: 'Batang ventilasi jamur',
    mushroomVentCap: 'Tudung ventilasi jamur',
    escapeHatch: 'Palka darurat ruang mesin',
    escapeHatchCoaming: 'Ambang palka darurat',
    escapeHatchLid: 'Tutup palka darurat',
    escapeHatchHinge: 'Engsel palka',
    escapeHatchDog: 'Pengunci palka',
    superstructure: 'Bangunan atas',
    deckHouseWall: 'Dinding rumah geladak',
    bridgeDeck: 'Dek anjungan',
    weathertightDoor: 'Pintu kedap cuaca',
    doorFrame: 'Kusen pintu',
    doorLeaf: 'Daun pintu',
    doorWindowGlass: 'Kaca pintu',
    doorHinge: 'Engsel pintu',
    doorDog: 'Tuas pengunci pintu (dog)',
    doorHandle: 'Pegangan pintu',
    porthole: 'Jendela bulat (porthole)',
    portholeFrame: 'Bingkai porthole',
    portholeGlass: 'Kaca porthole',
    engineAirIntake: 'Lubang udara ruang mesin',
    airIntakeBox: 'Kotak lubang udara',
    airIntakeLouvre: 'Kisi lubang udara',
    inclinedStair: 'Tangga miring',
    stairStringer: 'Ibu tangga',
    stairTread: 'Anak tangga',
    stairHandrail: 'Pegangan tangga',
    stairHandrailPost: 'Tiang pegangan tangga',
    bridgeDeckRail: 'Pagar dek anjungan',
    railTop: 'Rel atas pagar',
    railMid: 'Rel tengah pagar',
    railPost: 'Tiang pagar',
    wheelhouseLowerWall: 'Dinding bawah anjungan',
    wheelhouseWindowSill: 'Bingkai bawah jendela anjungan',
    wheelhouseWindowHead: 'Bingkai atas jendela anjungan',
    wheelhouseHeader: 'Dinding atas jendela anjungan',
    wheelhouseGlass: 'Kaca anjungan',
    wheelhouseAftPanel: 'Panel belakang anjungan',
    wheelhouseMullion: 'Tiang pembagi kaca',
    windowWiper: 'Wiper kaca',
    wheelhouseRoof: 'Atap anjungan & visor',
    wheelhouseRoofRail: 'Pagar atap anjungan',
    sidelightPort: 'Lampu sisi kiri (merah)',
    sidelightStbd: 'Lampu sisi kanan (hijau)',
    sidelightScreen: 'Sekat lampu sisi',
    sidelightShelf: 'Dudukan lampu sisi',
    sidelightLens: 'Lensa lampu sisi',
    roofLadderRail: 'Tiang tangga atap',
    roofLadderRung: 'Anak tangga atap',
    roofLadderBracket: 'Kupingan tangga atap',
    funnel: 'Cerobong',
    funnelCasing: 'Selubung cerobong',
    funnelTopBand: 'Pita atas cerobong',
    funnelRim: 'Bibir cerobong',
    exhaustPipe: 'Pipa knalpot',
    exhaustRainFlap: 'Tutup hujan knalpot',
    funnelFoundation: 'Dudukan cerobong',
    mastBasePlate: 'Pelat dasar tiang',
    radarMast: 'Tiang radar',
    mastBackstay: 'Penyangga tiang',
    mastYard: 'Palang tiang (yard)',
    mastheadLightBracket: 'Dudukan lampu tiang',
    mastheadLight: 'Lampu tiang (2 = sedang menunda)',
    mastheadLightCap: 'Tudung lampu tiang',
    shipHorn: 'Klakson kapal',
    vhfAntenna: 'Antena VHF',
    gpsPost: 'Tiang GPS',
    gpsDome: 'Kubah GPS',
    radarPedestal: 'Dudukan radar',
    radarScanner: 'Antena radar (berputar)',
    radarArray: 'Batang antena radar',
    radarRotorHub: 'Hub putar radar',
    searchlight: 'Lampu sorot',
    searchlightPedestal: 'Tiang lampu sorot',
    searchlightYoke: 'Garpu lampu sorot',
    searchlightHousing: 'Rumah lampu sorot',
    searchlightLens: 'Lensa lampu sorot',
    fireMonitor: 'Monitor pemadam (water cannon)',
    fireMonitorPedestal: 'Tiang monitor pemadam',
    fireMonitorSwivel: 'Sendi putar monitor',
    fireMonitorBarrel: 'Laras monitor pemadam',
    sternLightPost: 'Tiang lampu buritan',
    sternLight: 'Lampu buritan (putih)',
    towingLight: 'Lampu tunda (kuning)',
    navLightBracket: 'Dudukan lampu navigasi',
    liferaft: 'Rakit penyelamat',
    liferaftCradle: 'Rak rakit penyelamat',
    liferaftCradleLeg: 'Kaki rak rakit',
    liferaftCanister: 'Tabung rakit penyelamat',
    liferaftStrap: 'Sabuk pengikat rakit',
    lifebuoy: 'Pelampung',
    towLine: 'Tali tunda (kawat baja)',
    seaWater: 'Permukaan air laut',
    seaBed: 'Dasar perairan',
  },

  create(p) {
    const a = new Asset('tugboat');
    const R = a.root;
    const spec = deriveSpec(CLASSES[p.tugClass] ?? CLASSES['2.000 HP']);
    const col = LIVERY[p.livery] ?? LIVERY['Biru-Putih'];
    a.spec = spec;

    const glass = new THREE.MeshStandardMaterial({ color: 0x1a2f40, roughness: 0.08, metalness: 0.4, envMapIntensity: 1.5 });
    const mats = {
      hull: paintedPlate(col.hull, 0.5),
      boot: paintedPlate(col.boot, 0.56),
      antifouling: paintedPlate('#8e2a22', 0.66),
      deck: paintedPlate('#5f6e60', 0.78), // ❓ cat dek anti-licin abu-hijau
      bulwarkIn: paint(col.house, 0.5),
      house: paintedPlate(col.house, 0.46),
      houseTrim: paint(col.house, 0.44),
      bridgeDeck: paintedPlate('#5f6e60', 0.78),
      funnel: paintedPlate(col.funnel, 0.44),
      funnelTop: paint(col.funnelTop, 0.5),
      mast: paint(col.house, 0.42),
      machinery: paint('#3d6b4f', 0.46), // ❓ hijau mesin
      towHook: paint('#26292d', 0.5),
      archSteel: paint('#2b2e33', 0.5),
      rubBar: paint(col.boot, 0.5),
      darkSteel: M.darkSteel,
      steel: M.steel,
      rubber: M.rubber,
      rope: M.rope,
      grating: M.grating,
      wire: new THREE.MeshStandardMaterial({ color: 0x3b3f44, roughness: 0.55, metalness: 0.75 }),
      bronze: new THREE.MeshStandardMaterial({ color: 0xb48a4c, roughness: 0.28, metalness: 0.92 }),
      zinc: paint('#a9adb0', 0.5),
      anchor: paint('#1d1f22', 0.6),
      safety: M.safetyYel,
      recess: paint('#141618', 0.8),
      black: paint('#151618', 0.6),
      antenna: paint('#e6e7e4', 0.4),
      fire: paint('#c0392b', 0.42),
      liferaft: paint('#f1f1ec', 0.5),
      lifebuoy: paint('#e8611f', 0.6),
      glass,
      lensRed: new THREE.MeshStandardMaterial({ color: 0xd32f2f, emissive: 0xb71c1c, emissiveIntensity: 0.8, roughness: 0.2 }),
      lensGreen: new THREE.MeshStandardMaterial({ color: 0x2e7d32, emissive: 0x1b8f3a, emissiveIntensity: 0.8, roughness: 0.2 }),
      lensWhite: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff2d0, emissiveIntensity: 0.9, roughness: 0.2 }),
      lensYellow: new THREE.MeshStandardMaterial({ color: 0xffc928, emissive: 0xffb300, emissiveIntensity: 0.9, roughness: 0.2 }),
    };

    const body = new THREE.Group();
    body.name = 'tugBody';
    body.position.y = -spec.draft;
    R.add(body);

    // ukuran turunan yang butuh bentuk lambung
    placePropeller(spec, hullForm(spec)); // propeler paling depan yang masih berjarak aman dari lambung
    const hullFinal = buildHull(spec, mats, { name: `TB. SIMUL ${spec.regNo}`, regPort: 'SAMARINDA' }); // 📐 pelabuhan daftar dari iklan
    body.add(hullFinal.group);
    const deck = buildDeckGear(spec, hullFinal, mats);
    body.add(deck.group);
    const house = buildHouse(spec, hullFinal, mats);
    body.add(house.group);

    // gabung bagian statis per material (R-PERF-01); bagian bergerak ditambahkan sesudahnya
    mergeStaticByMaterial(hullFinal.group, 'hullAssembly', { recursive: true });
    mergeStaticByMaterial(deck.group, 'deckGear', { recursive: true });
    mergeStaticByMaterial(house.group, 'superstructure', { recursive: true });
    body.add(hullFinal.tyreMesh);
    for (const m of deck.instanced) body.add(m);

    // --- bagian bergerak ---
    const props = hullFinal.moving.propellers;
    for (const pr of props) body.add(pr.obj);
    for (const rp of hullFinal.moving.rudders) body.add(rp);
    body.add(deck.moving.hookPivot);
    if (deck.moving.winchDrum) body.add(deck.moving.winchDrum);
    for (const an of deck.moving.anchors) {
      body.add(an.group);
      body.add(an.hang);
    }
    body.add(house.moving.radar);

    if (p.showSea !== false) {
      addSea(a, { seabed: -10, radius: 300, waveSpeed: 0.9, waveAmp: 0.04, cutoutHole: tugWaterCutout(spec) });
    }
    a.hideGround = true;

    // --- Joint ---
    a.addJoint('rudderAngle', {
      label: 'Sudut kemudi',
      type: 'fn',
      min: -35,
      max: 35,
      value: 0,
      unit: '°',
      apply: (v) => {
        for (const rp of hullFinal.moving.rudders) rp.rotation.y = v * DEG;
      },
      pivots: hullFinal.moving.rudders.map((obj) => ({ obj, axis: 'y', sign: 1 })),
    });
    let propPhase = 0;
    a.addJoint('propRpm', { label: 'Putaran propeler', type: 'fn', min: 0, max: 290, value: 0, unit: 'rpm', apply: () => {}, pivots: props.map((pr) => ({ obj: pr.obj, axis: 'x', sign: pr.dir })) });
    let radarPhase = 0;
    a.addJoint('radarSpin', { label: 'Putaran radar', type: 'fn', min: 0, max: 24, value: 0, unit: 'rpm', apply: () => {}, pivots: [{ obj: house.moving.radar, axis: 'y', sign: 1 }] });
    a.onUpdate((time, dt) => {
      const step = Math.min(0.1, dt || 0);
      propPhase += ((a.get('propRpm') || 0) / 60) * Math.PI * 2 * step;
      radarPhase += ((a.get('radarSpin') || 0) / 60) * Math.PI * 2 * step;
      for (const pr of props) pr.obj.rotation.x = pr.dir * propPhase;
      house.moving.radar.rotation.y = radarPhase;
    });


    // tali tunda: kait → di atas pelengkung → bibir buritan/sisi → lengkung catenary ke air
    const F = hullFinal.form;
    const sockLocal = deck.sockets.towHook.pos;
    const lineMat = mats.wire;
    let lineMesh = null;
    const rebuildLine = () => {
      const len = a.get('towLineOut') ?? 0;
      if (lineMesh) {
        body.remove(lineMesh);
        lineMesh.geometry.dispose();
        lineMesh = null;
      }
      const drum = deck.moving.winchDrum;
      if (drum) {
        drum.rotation.set(0, 0, Math.atan(deckAt(F, drum.position.x).slope));
        drum.rotateZ(-len / 0.45); // drum berputar sesuai panjang tali yang diulur
      }
      if (len <= 0.05) return;
      const hp = deck.moving.hookPivot;
      hp.updateMatrix();
      const eye = sockLocal.clone().applyMatrix4(hp.matrix);
      const th = (a.get('towHookSwing') || 0) * DEG;
      const dir = new THREE.Vector3(-Math.cos(th), 0, Math.sin(th));
      const pts = [eye.clone()];
      // telusuri sinar ke belakang sampai keluar dari garis dek
      let exit = null;
      for (let s = 0.2; s < 60; s += 0.05) {
        const q = eye.clone().addScaledVector(dir, s);
        const u = F.uAtX(q.x);
        if (q.x <= F.xS + 0.02 || Math.abs(q.z) >= F.bd(u) - 0.02) {
          exit = q;
          break;
        }
        for (const ar of deck.arches) {
          if (Math.abs(q.x - ar.x) < 0.025 && Math.abs(q.z) < ar.zb * 0.97 && !pts.some((pp) => Math.abs(pp.x - ar.x) < 0.2)) {
            const yA = ar.yFoot + (ar.yApex - ar.yFoot) * Math.sqrt(Math.max(0, 1 - (q.z / ar.zb) ** 2));
            pts.push(new THREE.Vector3(q.x, yA + 0.13, q.z));
          }
        }
      }
      const yRailTop = F.sheer(F.uAtX(exit.x)) + spec.bulwarkH + (exit.x <= F.xS + 0.05 ? 0.25 : 0.1) + 0.03; // puncak rel buritan / rel bulwark + jari-jari tali
      exit.y = yRailTop;
      exit.addScaledVector(dir, 0.15);
      pts.push(exit);
      const end = exit.clone().addScaledVector(dir, len);
      end.y = spec.draft - 1.6; // ujung tenggelam di belakang (melendut)
      const cat = solveCatenary(exit, end, exit.distanceTo(end) * 1.015);
      const N = 24;
      for (let i = 1; i <= N; i++) pts.push(cat.pointAt(i / N, new THREE.Vector3()));
      const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
      lineMesh = nm('towLine', tube(curve, 0.024, lineMat, Math.min(400, Math.round(curve.getLength() / 0.3) + 20)));
      lineMesh.castShadow = true;
      body.add(lineMesh);
    };
    a.addJoint('towLineOut', { label: 'Tali tunda terulur (dari buritan)', type: 'fn', min: 0, max: 120, value: 0, unit: 'm', apply: rebuildLine });
    a.addJoint('towHookSwing', {
      label: 'Ayun kait tunda',
      type: 'fn',
      min: -80,
      max: 80,
      value: 0,
      unit: '°',
      apply: (v) => {
        deck.moving.hookPivot.rotation.y = v * DEG;
        if ((a.get('towLineOut') || 0) > 0.05) rebuildLine();
      },
      pivots: [{ obj: deck.moving.hookPivot, axis: 'y', sign: 1 }],
    });

    a.addJoint('anchorDrop', {
      label: 'Jangkar turun',
      type: 'fn',
      min: 0,
      max: 4,
      value: 0,
      unit: 'm',
      apply: (v) => {
        for (const an of deck.moving.anchors) {
          an.group.position.copy(an.base).add(new THREE.Vector3(0, -v, 0));
          // rantai dari bibir pipa hawse ke segel jangkar
          an.group.updateMatrix();
          const shackle = new THREE.Vector3(0, an.shankTop, 0).applyMatrix4(an.group.matrix);
          const dist = an.hangTop.distanceTo(shackle);
          const n = v > 0.02 ? Math.min(60, Math.ceil(dist / an.pitch)) : 0;
          an.hang.count = n;
          const m = new THREE.Matrix4();
          const dirC = shackle.clone().sub(an.hangTop).normalize();
          const q0 = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dirC);
          const lay = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2);
          for (let i = 0; i < n; i++) {
            const tw = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), i % 2 ? Math.PI / 2 : 0);
            m.compose(an.hangTop.clone().addScaledVector(dirC, (i + 0.5) * an.pitch), q0.clone().multiply(tw).multiply(lay), new THREE.Vector3(1, 1, 1));
            an.hang.setMatrixAt(i, m);
          }
          an.hang.instanceMatrix.needsUpdate = true;
        }
      },
    });

    // --- Socket ---
    a.addSocket('towHook', deck.moving.hookPivot, sockLocal.x, sockLocal.y, sockLocal.z, { type: 'tow_line' });
    a.addSocket('portHullContact', body, 0, spec.depth - 0.3, -spec.beam / 2 - 0.4, { type: 'hull_fender' });
    for (const n of ['chock_bow', 'chock_stern']) {
      const c = deck.sockets[n].pos;
      a.addSocket(n, body, c.x, c.y, c.z, { type: 'mooring_line' });
    }

    // --- Demo: mesin hidup → tali diulur → kemudi & kait berayun → tali digulung → mesin mati ---
    a.demoDuration = 20;
    a.demo = (t) => {
      const run = hold(t, 0.02, 0.1, 0.9, 0.98);
      a.set('propRpm', 290 * run);
      a.set('radarSpin', 24 * hold(t, 0.01, 0.05, 0.95, 0.99));
      a.set('rudderAngle', 20 * Math.sin(4 * Math.PI * t) * run);
      a.set('towHookSwing', 30 * Math.sin(2 * Math.PI * t) * hold(t, 0.3, 0.4, 0.62, 0.72));
      a.set('towLineOut', 60 * hold(t, 0.08, 0.35, 0.7, 0.95));
    };

    // --- Kamera & info ---
    const fb = spec.depth - spec.draft;
    const yTopW = house.yTop - spec.draft;
    a.focus = new THREE.Box3(new THREE.Vector3(-spec.loa / 2 - 0.4, -spec.draft, -spec.beam / 2 - 0.4), new THREE.Vector3(spec.loa / 2 + 0.6, yTopW, spec.beam / 2 + 0.4));
    a.info = { length: +spec.loa.toFixed(2), width: +spec.beam.toFixed(2), height: +(house.yTop).toFixed(2) };
    const L = spec.loa;
    a.views = {
      'Serong ¾ Haluan': { cam: [L * 0.85, fb + 9, -L * 0.75], target: [L * 0.05, fb + 2.5, 0] },
      'Sisi Kiri (Port)': { cam: [0, fb + 3.5, -L * 1.25], target: [0, fb + 2.5, 0] },
      'Serong ¾ Buritan (Dek Tunda)': { cam: [-L * 0.85, fb + 9, L * 0.55], target: [-L * 0.2, fb + 1, 0] },
      'Kolong Buritan (Propeler & Kemudi)': { cam: [-L * 0.62, -2.2, spec.beam * 1.3], target: [-L * 0.36, -1.6, 0] },
      'Anjungan & Tiang Radar': { cam: [house.xW1 + 7, house.yTop - spec.draft + 1.5, -8], target: [house.xW1 - 2.5, house.yTopRoof - spec.draft - 0.5, 0] },
    };

    shadowAll(a.root);
    return a;
  },
};
