/* ============================================================================
 * KARTU ASET — Tumbuhan & Pohon Jalan/Kantor Pelabuhan (Port Landscaping Vegetation)
 * ----------------------------------------------------------------------------
 * Kode QC   : TR
 * Kategori  : properti/port-vegetation
 * Sumber    : 📐 Proporsi lanskap jalan & kawasan perkantoran tropis (Ketapang Kencana
 *                5–11 m, Palem Raja 6–12 m, Glodokan Tiang 5–12 m, Tabebuya 5–10 m,
 *                Trembesi peneduh parkir 7–13 m, Semak pangkas/pot kantor 0,7–2,2 m)
 *             👤 Arahan user: khusus dekorasi jalan akses, median, parkir, gerbang (GH),
 *                dan sekitar kantor pelabuhan (OB/CB) — bukan vegetasi pantai/laut
 *             ❓ Profil lengkung batang, kepadatan rumpun daun, dan dimensi pot/kerb beton
 * Parameter : species (6 jenis), height, canopySpread, trunkLean, leafDensity,
 *             foliageTone, baseType (Tanah/Pot Beton/Ring Trotoar/Bak Taman), seed
 * Joint     : windSway (-1..1), windDir (0..360°)
 * Socket    : groundBase (ground_mount)
 * ============================================================================ */
import * as THREE from 'three';
import { Asset } from '../../../core/asset.js';
import { shadowAll, mergeStaticByMaterial } from '../../../core/helpers.js';
import { createRng } from '../../../core/rng.js';
import { getVegetationMaterials } from './materials.js';
import { buildPlanterBase } from './planter.js';
import {
  buildKetapang,
  buildRoyalPalm,
  buildAshokaTree,
  buildTabebuia,
  buildRainTree,
  buildOfficeShrub,
} from './species.js';

const DEG = Math.PI / 180;

const SPECIES_BUILDERS = {
  'Ketapang Kencana':   { fn: buildKetapang,    isShrub: false, trunkRatio: 0.022 },
  'Palem Raja':         { fn: buildRoyalPalm,   isShrub: false, trunkRatio: 0.025 },
  'Glodokan Tiang':     { fn: buildAshokaTree,  isShrub: false, trunkRatio: 0.020 },
  'Tabebuya':           { fn: buildTabebuia,    isShrub: false, trunkRatio: 0.026 },
  'Trembesi Parkir':    { fn: buildRainTree,    isShrub: false, trunkRatio: 0.036 },
  'Semak & Pot Kantor': { fn: buildOfficeShrub, isShrub: true,  trunkRatio: 0.020 },
};

const FOLIAGE_TONES = ['Hijau Segar', 'Hijau Tua', 'Bunga Kuning', 'Bunga Pink', 'Pucuk Merah'];
const BASE_TYPES = ['Tanah / Bebas', 'Pot Beton Kotak', 'Ring Beton Trotoar', 'Bak Taman'];

export default {
  id: 'portVegetation',
  code: 'TR',
  icon: 'trees',
  label: 'Tumbuhan Jalan & Kantor',
  presets: {
    'Ketapang Kencana (Trotoar)': {
      species: 'Ketapang Kencana', height: 7.6, canopySpread: 1.0, trunkLean: 0.04,
      leafDensity: 1.0, foliageTone: 'Hijau Segar', baseType: 'Ring Beton Trotoar', seed: 17,
    },
    'Palem Raja (Boulevard Gerbang)': {
      species: 'Palem Raja', height: 9.6, canopySpread: 1.0, trunkLean: 0.06,
      leafDensity: 1.0, foliageTone: 'Hijau Segar', baseType: 'Ring Beton Trotoar', seed: 23,
    },
    'Glodokan Tiang (Pagar & Jalan)': {
      species: 'Glodokan Tiang', height: 8.4, canopySpread: 1.0, trunkLean: 0.03,
      leafDensity: 1.05, foliageTone: 'Hijau Tua', baseType: 'Tanah / Bebas', seed: 31,
    },
    'Tabebuya Kuning (Depan Kantor)': {
      species: 'Tabebuya', height: 6.8, canopySpread: 1.05, trunkLean: 0.08,
      leafDensity: 1.05, foliageTone: 'Bunga Kuning', baseType: 'Ring Beton Trotoar', seed: 42,
    },
    'Trembesi Peneduh (Parkiran)': {
      species: 'Trembesi Parkir', height: 9.2, canopySpread: 1.15, trunkLean: 0.05,
      leafDensity: 1.05, foliageTone: 'Hijau Segar', baseType: 'Tanah / Bebas', seed: 55,
    },
    'Semak Pucuk Merah (Bak Taman)': {
      species: 'Semak & Pot Kantor', height: 1.4, canopySpread: 1.0, trunkLean: 0.04,
      leafDensity: 1.05, foliageTone: 'Pucuk Merah', baseType: 'Bak Taman', seed: 64,
    },
  },
  params: {
    species:      { label: 'Jenis tumbuhan', value: 'Ketapang Kencana', options: Object.keys(SPECIES_BUILDERS) },
    height:       { label: 'Tinggi total (m)', value: 7.6, min: 0.6, max: 14.0, step: 0.2 },
    canopySpread: { label: 'Lebar tajuk', value: 1.0, min: 0.6, max: 1.5, step: 0.05 },
    trunkLean:    { label: 'Kemiringan batang', value: 0.04, min: 0.0, max: 0.35, step: 0.01 },
    leafDensity:  { label: 'Kerimbunan daun', value: 1.0, min: 0.5, max: 1.5, step: 0.05 },
    foliageTone:  { label: 'Nuansa daun / bunga', value: 'Hijau Segar', options: FOLIAGE_TONES },
    baseType:     { label: 'Alas / pot tanam', value: 'Ring Beton Trotoar', options: BASE_TYPES },
    seed:         { label: 'Variasi bentuk (seed)', value: 17, min: 1, max: 999, step: 1 },
  },
  labels: {
    portVegetation: 'Tumbuhan Jalan & Kantor',
    planterBase: 'Alas & Pot Tanam',
    planterFoot: 'Kaki Pot Beton',
    planterPlinth: 'Alas Bak Taman',
    planterBody: 'Badan Pot / Bak Beton',
    planterRim: 'Bibir Pot Beton',
    concreteKerbRing: 'Ring Beton Trotoar',
    soilBed: 'Media Tanah Tanam',
    soilMound: 'Gundukan Tanah & Mulsa',
    trunkBase: 'Pangkal Batang & Akar',
    trunkLower: 'Pangkal Batang Bawah',
    trunkShaft: 'Batang Utama',
    palmRootBoss: 'Pangkal Batang Palem',
    palmTrunk: 'Batang Palem Raja',
    palmCrownshaft: 'Leher Pelepah Hijau',
    palmFrond: 'Pelepah Palem',
    palmRachis: 'Tangkai Pelepah',
    palmLeaflets: 'Helai Daun Palem',
    rootButtress: 'Banir Akar Penopang',
    horizontalBranch: 'Dahan Horizontal Bertingkat',
    droopingBranch: 'Dahan Menjuntai',
    primaryBranch: 'Dahan Utama',
    secondaryBranch: 'Dahan Sekunder',
    umbrellaLimb: 'Dahan Payung Besar',
    canopyTierPad: 'Lapisan Tajuk Bertingkat',
    canopyCrownTip: 'Pucuk Mahkota Atas',
    columnFoliage: 'Inti Tajuk Kolom',
    droopingFoliage: 'Rumpun Daun Menjuntai',
    canopyFoliage: 'Rumpun Daun Tajuk',
    blossomCluster: 'Rumpun Bunga Mekar',
    canopyUmbrella: 'Tajuk Payung Peneduh',
    understoryShrub: 'Tanaman Penutup Tanah',
    shrubBase: 'Pangkal Batang Semak',
    shrubStem: 'Batang Semak',
    shrubCanopy: 'Tajuk Semak',
    shrubBody: 'Rumpun Semak',
    shrubShoot: 'Pucuk Warna Semak',
    shrubCrown: 'Mahkota Atas Semak',
    treeCanopy: 'Batang & Tajuk Berayun',
  },

  create(p) {
    const a = new Asset('portVegetation');
    const R = a.root;

    const speciesName = SPECIES_BUILDERS[p.species] ? p.species : 'Ketapang Kencana';
    const meta = SPECIES_BUILDERS[speciesName];
    const H = THREE.MathUtils.clamp(Number(p.height) || (meta.isShrub ? 1.4 : 7.6), 0.6, 14.0);
    const spread = THREE.MathUtils.clamp(Number(p.canopySpread) || 1.0, 0.6, 1.5);
    const lean = THREE.MathUtils.clamp(Number(p.trunkLean) ?? 0.04, 0, 0.35);
    const density = THREE.MathUtils.clamp(Number(p.leafDensity) || 1.0, 0.5, 1.5);
    const tone = FOLIAGE_TONES.includes(p.foliageTone) ? p.foliageTone : 'Hijau Segar';
    const baseType = BASE_TYPES.includes(p.baseType) ? p.baseType : 'Ring Beton Trotoar';
    const seed = Math.max(1, Math.floor(Number(p.seed) || 17));

    const rng = createRng(seed * 97 + speciesName.length * 13);
    const mats = getVegetationMaterials(tone);

    const trunkRadius = THREE.MathUtils.clamp(H * meta.trunkRatio, 0.08, 0.42);
    const baseInfo = buildPlanterBase(baseType, { isShrub: meta.isShrub, trunkRadius, spread }, mats);
    R.add(baseInfo.group);

    const built = meta.fn({ H, spread, lean, density, tone, baseInfo, mats, rng });
    R.add(built.staticGroup);
    R.add(built.swayGroup);

    // Gabung geometri statis per material agar hemat draw call (R-PERF-01)
    mergeStaticByMaterial(baseInfo.group, 'planterBase', { recursive: true });
    mergeStaticByMaterial(built.staticGroup, 'trunkBase', { recursive: true });
    mergeStaticByMaterial(built.swayGroup, 'treeCanopy', { recursive: true });
    shadowAll(R);

    // Joint goyangan angin lembut (menggerakkan swayGroup tanpa menggeser minY alas di y = 0)
    const maxAngleDeg = 3.2 * built.swayScale;
    let swayVal = 0;
    let dirDeg = 35;

    const applyWind = () => {
      const rad = swayVal * maxAngleDeg * DEG;
      const dirRad = dirDeg * DEG;
      built.swayGroup.rotation.z = -Math.cos(dirRad) * rad;
      built.swayGroup.rotation.x = Math.sin(dirRad) * rad;
    };

    a.addJoint('windSway', {
      label: 'Goyangan angin',
      type: 'fn',
      min: -1,
      max: 1,
      value: 0,
      unit: '',
      apply: (v) => { swayVal = v; applyWind(); },
      pivots: [{ obj: built.swayGroup, axis: 'z', sign: -1 }],
    });

    a.addJoint('windDir', {
      label: 'Arah angin',
      type: 'fn',
      min: 0,
      max: 360,
      value: 35,
      unit: '°',
      apply: (v) => { dirDeg = v; applyWind(); },
      pivots: [],
    });

    a.addSocket('groundBase', R, 0, 0, 0, { type: 'ground_mount' });

    a.demoDuration = 5.5;
    a.demo = (t) => {
      // Goyangan angin sepoi-sepoi dua harmonik agar terasa organik dan tetap looping sempurna di t=0..1
      const s = 0.62 * Math.sin(t * Math.PI * 2) + 0.22 * Math.sin(t * Math.PI * 4 + 0.6);
      a.set('windSway', s);
    };

    return a;
  },
};
