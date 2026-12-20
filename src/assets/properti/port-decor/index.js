/* ============================================================================
 * KARTU ASET — Dekorasi & Perlengkapan Pelabuhan (Port Street & Site Decor)
 * ----------------------------------------------------------------------------
 * Kode QC   : PD
 * Kategori  : properti/port-decor
 * Sumber    : 📐 Perlengkapan jalan, K3, & utilitas kawasan pelabuhan industri bersih
 *                (17 variasi dalam 4 kategori pilihan user: Cone/Patok/Barikade,
 *                Jalan/Rambu/Bollard, K3/Darurat, & Halaman Kantor/Utilitas)
 *             👤 1 tab aset multi-variasi (pola MS & TR) dengan parameter interaktif
 *             ❓ Dimensi detail braket, ketebalan pelat, & jarak deret bawaan
 * Parameter : itemType (17 jenis berlabel 4 kategori), subStyle (A/B/C),
 *             count (1..6), spacing (0,8..6 m), scale (0,75..1,35),
 *             colorScheme (4 palet), crashGuard (on/off)
 * Joint     : activeFx (0..1 — lampu jalan/strobo/indikator), windPhase (0..1 — bendera)
 * Socket    : groundBase (ground_mount)
 * ============================================================================ */
import * as THREE from 'three';
import { Asset } from '../../../core/asset.js';
import { shadowAll, mergeStaticByMaterial } from '../../../core/helpers.js';
import { getDecorMaterials } from './shared.js';
import {
  buildTrafficCone,
  buildStickCone,
  buildTrafficDrum,
  buildRoadBarrier,
  buildAFrameBarricade,
} from './cat1-traffic.js';
import {
  buildStreetlight,
  buildRoadSign,
  buildSpeedBump,
  buildCrashBollard,
} from './cat2-road.js';
import {
  buildFireHydrant,
  buildLifebuoyPost,
  buildSafetyBoard,
  buildSpillKit,
} from './cat3-safety.js';
import {
  buildFlagpole,
  updateFlagCloth,
  buildWorkerShelter,
  buildWasteBin,
  buildPowerBox,
} from './cat4-office.js';

const ITEMS = {
  // Kategori 1: Cone, Patok & Barikade Jalur
  '1 · Traffic Cone':                     buildTrafficCone,
  '1 · Stick Cone + Rantai':              buildStickCone,
  '1 · Tong Pembatas (Traffic Drum)':     buildTrafficDrum,
  '1 · Water / Jersey Barrier':           buildRoadBarrier,
  '1 · Barikade Lipat (A-Frame)':         buildAFrameBarricade,
  // Kategori 2: Jalan, Rambu & Pelindung Tabrak
  '2 · Lampu Jalan LED':                  buildStreetlight,
  '2 · Rambu Jalan & Cermin Tikungan':    buildRoadSign,
  '2 · Polisi Tidur Karet (Speed Bump)':  buildSpeedBump,
  '2 · Patok Besi Pelindung (U-Guard)':   buildCrashBollard,
  // Kategori 3: Keselamatan Kerja (K3) & Darurat
  '3 · Hidran & Lemari Selang Pemadam':   buildFireHydrant,
  '3 · Pos Pelampung Dermaga (Lifebuoy)': buildLifebuoyPost,
  '3 · Plang Titik Kumpul & Papan K3':    buildSafetyBoard,
  '3 · Kotak Spill Kit & Tiang APAR':     buildSpillKit,
  // Kategori 4: Halaman Kantor, Staf & Utilitas
  '4 · Tiang Bendera Plasa':              buildFlagpole,
  '4 · Shelter / Halte Tunggu Pekerja':   buildWorkerShelter,
  '4 · Tempat Sampah Pilah & Dumpster':   buildWasteBin,
  '4 · Gardu / Panel Listrik Luar':       buildPowerBox,
};

const SUB_STYLES = ['Varian A (Utama)', 'Varian B (Alternatif)', 'Varian C (Khusus)'];
const COLOR_SCHEMES = ['Standar Lapangan', 'Kuning-Hitam K3', 'Merah-Putih', 'Biru Pelabuhan'];

export default {
  id: 'portDecor',
  code: 'PD',
  icon: 'cone-2',
  label: 'Dekorasi & Perlengkapan Pelabuhan',
  presets: {
    '1. Traffic Cone (Baris 4)':         { itemType: '1 · Traffic Cone', subStyle: 'Varian A (Utama)', count: 4, spacing: 1.4, crashGuard: false },
    '1. Traffic Cone (Tumpuk Stack)':    { itemType: '1 · Traffic Cone', subStyle: 'Varian B (Alternatif)', count: 4, spacing: 1.4, crashGuard: false },
    '1. Stick Cone + Rantai (4 Tiang)':  { itemType: '1 · Stick Cone + Rantai', subStyle: 'Varian A (Utama)', count: 4, spacing: 1.8, crashGuard: false },
    '1. Tong Pembatas + Strobo (3)':     { itemType: '1 · Tong Pembatas (Traffic Drum)', subStyle: 'Varian A (Utama)', count: 3, spacing: 1.8, crashGuard: false },
    '1. Water Barrier Merah-Putih (4)':  { itemType: '1 · Water / Jersey Barrier', subStyle: 'Varian A (Utama)', count: 4, spacing: 1.4, crashGuard: false },
    '1. Barikade Lipat A-Frame (2)':     { itemType: '1 · Barikade Lipat (A-Frame)', subStyle: 'Varian A (Utama)', count: 2, spacing: 1.8, crashGuard: false },
    '2. Lampu Jalan LED (2 Lengan)':     { itemType: '2 · Lampu Jalan LED', subStyle: 'Varian B (Alternatif)', count: 1, spacing: 4.0, crashGuard: false },
    '2. Plang Petunjuk Zona Pelabuhan':  { itemType: '2 · Rambu Jalan & Cermin Tikungan', subStyle: 'Varian A (Utama)', count: 1, spacing: 2.6, crashGuard: false },
    '2. Cermin Tikungan Cembung':        { itemType: '2 · Rambu Jalan & Cermin Tikungan', subStyle: 'Varian C (Khusus)', count: 1, spacing: 2.6, crashGuard: false },
    '2. Polisi Tidur Karet (4 m)':       { itemType: '2 · Polisi Tidur Karet (Speed Bump)', subStyle: 'Varian A (Utama)', count: 3, spacing: 1.6, crashGuard: false },
    '2. Patok U-Guard Pelindung (2)':    { itemType: '2 · Patok Besi Pelindung (U-Guard)', subStyle: 'Varian B (Alternatif)', count: 2, spacing: 1.6, crashGuard: false },
    '3. Hidran + Lemari Selang + Guard': { itemType: '3 · Hidran & Lemari Selang Pemadam', subStyle: 'Varian A (Utama)', count: 1, spacing: 2.2, crashGuard: true },
    '3. Pos Pelampung Dermaga':          { itemType: '3 · Pos Pelampung Dermaga (Lifebuoy)', subStyle: 'Varian A (Utama)', count: 1, spacing: 2.0, crashGuard: false },
    '3. Plang Titik Kumpul (K3)':        { itemType: '3 · Plang Titik Kumpul & Papan K3', subStyle: 'Varian A (Utama)', count: 1, spacing: 2.6, crashGuard: false },
    '3. Spill Kit + Lemari APAR':        { itemType: '3 · Kotak Spill Kit & Tiang APAR', subStyle: 'Varian A (Utama)', count: 1, spacing: 2.0, crashGuard: false },
    '4. Tiang Bendera Plasa (3 Tiang)':  { itemType: '4 · Tiang Bendera Plasa', subStyle: 'Varian A (Utama)', count: 1, spacing: 5.0, crashGuard: false },
    '4. Halte / Shelter Pekerja':        { itemType: '4 · Shelter / Halte Tunggu Pekerja', subStyle: 'Varian A (Utama)', count: 1, spacing: 5.0, crashGuard: false },
    '4. Tong Sampah Pilah (3 Warna)':    { itemType: '4 · Tempat Sampah Pilah & Dumpster', subStyle: 'Varian A (Utama)', count: 1, spacing: 2.6, crashGuard: false },
    '4. Gardu Trafo / Panel Listrik':    { itemType: '4 · Gardu / Panel Listrik Luar', subStyle: 'Varian A (Utama)', count: 1, spacing: 3.0, crashGuard: true },
  },
  params: {
    itemType:    { label: 'Jenis dekorasi', value: '1 · Traffic Cone', options: Object.keys(ITEMS) },
    subStyle:    { label: 'Sub-varian', value: 'Varian A (Utama)', options: SUB_STYLES },
    count:       { label: 'Jumlah / panjang deret', value: 4, min: 1, max: 6, step: 1 },
    spacing:     { label: 'Jarak antar-unit (m)', value: 1.4, min: 0.8, max: 6.0, step: 0.2 },
    scale:       { label: 'Skala ukuran', value: 1.0, min: 0.75, max: 1.35, step: 0.05 },
    colorScheme: { label: 'Skema warna', value: 'Standar Lapangan', options: COLOR_SCHEMES },
    crashGuard:  { label: 'Pelindung tabrak', value: false },
  },
  labels: {
    portDecor: 'Dekorasi & Perlengkapan Pelabuhan',
    trafficCone: 'Traffic Cone',
    coneBase: 'Alas Karet Cone',
    coneBody: 'Badan Kerucut Cone',
    reflectiveBand: 'Pita Reflektif Putih',
    stickCone: 'Stick Cone T-Top',
    delineatorBase: 'Pemberat Karet Patok',
    delineatorPost: 'Tiang Patok Plastik',
    barrierChain: 'Rantai Plastik Penghubung',
    trafficDrum: 'Tong Pembatas Jalan',
    drumTireBase: 'Pemberat Ban Karet',
    drumBody: 'Badan Tong Bertingkat',
    strobeLens: 'Lampu Kedip Kuning',
    waterBarrier: 'Water Barrier Modular',
    jerseyBarrier: 'Jersey Barrier Beton',
    aFrameBarricade: 'Barikade Lipat A-Frame',
    streetlight: 'Lampu Jalan LED',
    lightPole: 'Tiang Lampu Jalan',
    lightArm: 'Lengan Lampu Lengkung',
    lampHousing: 'Rumah Lampu LED',
    lampLens: 'Lensa LED',
    roadSign: 'Rambu & Cermin Jalan',
    wayfindingBoard: 'Plang Petunjuk Zona',
    convexMirrorGlass: 'Cermin Cembung Tikungan',
    speedBumpModule: 'Modul Polisi Tidur Karet',
    crashBollard: 'Patok Besi Pelindung',
    crashGuard: 'Lengkung U-Guard Pelindung',
    fireHydrantPillar: 'Pilar Hidran Pemadam',
    fireHoseCabinet: 'Lemari Selang Pemadam',
    lifebuoyStation: 'Pos Pelampung Dermaga',
    lifebuoyRing: 'Pelampung Cincin',
    safetyBoard: 'Papan K3 & Titik Kumpul',
    spillKitBin: 'Bin Spill Kit Beroda',
    aparStation: 'Lemari & Tabung APAR',
    flagpoleSet: 'Tiang Bendera Plasa',
    flagCloth: 'Kain Bendera',
    workerShelter: 'Shelter / Halte Pekerja',
    wasteBin: 'Tempat Sampah / Dumpster',
    powerBox: 'Gardu / Panel Listrik',
  },

  create(p) {
    const a = new Asset('portDecor');
    const R = a.root;

    const itemType = ITEMS[p.itemType] ? p.itemType : '1 · Traffic Cone';
    const subStyle = SUB_STYLES.includes(p.subStyle) ? p.subStyle : 'Varian A (Utama)';
    const count = Math.max(1, Math.min(6, Math.round(Number(p.count) || 1)));
    const spacing = THREE.MathUtils.clamp(Number(p.spacing) || 1.6, 0.8, 6.0);
    const scale = THREE.MathUtils.clamp(Number(p.scale) || 1.0, 0.75, 1.35);
    const scheme = COLOR_SCHEMES.includes(p.colorScheme) ? p.colorScheme : 'Standar Lapangan';
    const crashGuard = Boolean(p.crashGuard);

    const mats = getDecorMaterials(scheme);
    const built = ITEMS[itemType]({ subStyle, count, spacing, scheme, crashGuard }, mats);

    const holder = new THREE.Group();
    holder.name = 'decorRoot';
    holder.add(built.group);
    holder.scale.setScalar(scale);
    R.add(holder);

    // Gabungkan bagian statis per material (kain & cincin bendera ditandai noMerge agar tetap berputar)
    mergeStaticByMaterial(built.group, 'portDecor', { recursive: true });
    shadowAll(R);

    const lamps = [...new Set(built.lamps || [])];
    const flagPivots = built.flagPivots || [];

    a.addJoint('activeFx', {
      label: 'Lampu / strobo nyala',
      type: 'fn',
      min: 0,
      max: 1,
      value: 0.85,
      unit: '',
      apply: (v) => {
        for (const m of lamps) m.emissiveIntensity = v * 2.4;
      },
      pivots: [],
    });

    a.addJoint('windPhase', {
      label: 'Kibaran bendera',
      type: 'fn',
      min: 0,
      max: 1,
      value: 0,
      unit: '',
      apply: (v) => {
        const sway = Math.sin(v * Math.PI * 2) * 0.055;
        for (let i = 0; i < flagPivots.length; i++) {
          const item = flagPivots[i];
          item.pivot.rotation.y = sway + Math.cos(v * Math.PI * 2 + i * 1.35) * 0.025;
          updateFlagCloth(item.cloth, v);
        }
      },
      pivots: flagPivots.map((item) => ({ obj: item.pivot, axis: 'y', sign: 1 })),
    });

    a.addSocket('groundBase', R, 0, 0, 0, { type: 'ground_mount' });

    a.demoDuration = 5.0;
    a.demo = (t) => {
      const pulse = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * Math.PI * 4));
      a.set('activeFx', pulse);
      a.set('windPhase', t);
    };

    return a;
  },
};
