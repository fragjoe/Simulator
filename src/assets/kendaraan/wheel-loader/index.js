/* ============================================================================
 * KARTU ASET — Wheel Loader Curah (Articulated Dry Bulk Wheel Loader)
 * ----------------------------------------------------------------------------
 * Kode QC   : WL
 * Kategori  : kendaraan/wheel-loader
 * Sumber    : 📐 REF-027 CAT 950 Next Gen / Komatsu WA380-8 (kelas 18–19 t,
 *                artikulasi tengah ±40°, Z-bar linkage, bucket curah 5,0 m³
 *                bibir rata tanpa gigi + spill guard)
 *             👤 Konvensi arah: +X depan (bucket), -X belakang (counterweight),
 *                +Y atas, y = 0 bidang sentuh keempat ban, origin (0,0,0) di
 *                proyeksi tanah poros artikulasi tengah
 *             ❓ 3 pilihan warna bodi (Kuning Alat Berat, Oranye, Putih Terminal)
 * Parameter : preset (curahStandar / highLift / kompakGudang),
 *             bodyColor (Kuning Alat Berat / Oranye / Putih Terminal),
 *             cargoType (gandum / jagung / kedelai)
 * Joint     : steerAngle (-40..+40°), boomLift (-8..+52°),
 *             bucketTilt (-50..+45°), wheelRoll (0..360°), grainLoad (0..1)
 * Socket    : wheelCenter (truck_lane), bucketMouth (grain_drop)
 * ============================================================================ */
import * as THREE from 'three';
import { Asset } from '../../../core/asset.js';
import { paintedPlate } from '../../../core/materials.js';
import { shadowAll, canvasTexture } from '../../../core/helpers.js';
import { smooth } from '../../../core/anim.js';
import { createRng } from '../../../core/rng.js';
import { buildChassis } from './chassis.js';
import { buildCab } from './cab.js';
import { buildArm } from './arm.js';

const BODY_COLORS = {
  'Kuning Alat Berat': '#e2a814', // 📐 CAT / Komatsu
  Oranye: '#d96b1c',              // ❓ armada terminal curah
  'Putih Terminal': '#e5e7eb',    // ❓ armada pelabuhan
};

const GRAIN_COLORS = {
  gandum: '#d4a84f',  // 📐 curah-kering.md
  jagung: '#e2b63b',  // 📐 curah-kering.md
  kedelai: '#c9b478', // 📐 curah-kering.md
};

// Satu sumber kebenaran dimensi nyata per preset (R-SCALE-01, 📐 spek/wheel-loader.md).
const LOADER_SPECS = {
  curahStandar: {
    preset: 'curahStandar',
    label: 'Curah Biji 5,0 m³ (Standar)',
    totalLength: 8.45,
    wheelbase: 3.30,
    overTires: 2.76,
    bucketWidth: 3.00,
    bucketDepth: 1.36,
    bucketHeight: 1.24,
    cabTopY: 3.45,
    maxPinY: 4.18,
    dumpClearance: 3.08,
    wheelR: 0.81, // 📐 23.5R25 Ø 1,62 m
    tireW: 0.60,
    towerX: 0.75,
    towerY: 2.34,
    boomLen: 3.52,
    boomRestDeg: -20,
    frameY: 0.89,
  },
  highLift: {
    preset: 'highLift',
    label: 'High-Lift Muat Truk (Pin 4,65 m)',
    totalLength: 8.95,
    wheelbase: 3.30,
    overTires: 2.76,
    bucketWidth: 3.00,
    bucketDepth: 1.36,
    bucketHeight: 1.24,
    cabTopY: 3.45,
    maxPinY: 4.65,
    dumpClearance: 3.55,
    wheelR: 0.81, // 📐 23.5R25 Ø 1,62 m
    tireW: 0.60,
    towerX: 0.75,
    towerY: 2.38,
    boomLen: 4.05,
    boomRestDeg: -18,
    frameY: 0.89,
  },
  kompakGudang: {
    preset: 'kompakGudang',
    label: 'Kompak Gudang (3,5 m³)',
    totalLength: 7.40,
    wheelbase: 2.90,
    overTires: 2.48,
    bucketWidth: 2.65,
    bucketDepth: 1.22,
    bucketHeight: 1.12,
    cabTopY: 3.20,
    maxPinY: 3.75,
    dumpClearance: 2.75,
    wheelR: 0.74, // 📐 20.5R25 Ø 1,48 m
    tireW: 0.52,
    towerX: 0.65,
    towerY: 2.12,
    boomLen: 3.08,
    boomRestDeg: -20,
    frameY: 0.82,
  },
};

const grainMatCache = new Map();
function getGrainMaterial(cargoType) {
  if (grainMatCache.has(cargoType)) return grainMatCache.get(cargoType);
  const baseHex = GRAIN_COLORS[cargoType] ?? GRAIN_COLORS.gandum;
  const baseCol = new THREE.Color(baseHex);
  const seed = cargoType === 'jagung' ? 914 : cargoType === 'kedelai' ? 721 : 813;
  const tex = canvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, w, h);
    const rng = createRng(seed);
    for (let i = 0; i < 4200; i++) {
      const x = rng() * w;
      const y = rng() * h;
      const r = 1.2 + rng() * 2.2;
      const d = (rng() - 0.5) * 0.24;
      const c = baseCol.clone().offsetHSL(0, (rng() - 0.5) * 0.05, d);
      ctx.fillStyle = `#${c.getHexString()}`;
      ctx.fillRect(x, y, r, r * 0.75);
    }
  });
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.90,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });
  mat.userData.proceduralTile = true;
  mat.userData.uvScale = 1.2;
  grainMatCache.set(cargoType, mat);
  return mat;
}

function sampleKeyframes(t, keys) {
  const tt = ((t % 1) + 1) % 1;
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i];
    const b = keys[i + 1];
    if (tt >= a[0] && tt <= b[0]) {
      const u = b[0] > a[0] ? smooth((tt - a[0]) / (b[0] - a[0])) : 0;
      return THREE.MathUtils.lerp(a[1], b[1], u);
    }
  }
  return keys[keys.length - 1][1];
}

export default {
  id: 'wheelLoader',
  code: 'WL',
  label: 'Wheel Loader Curah',
  icon: 'truck',
  presets: {
    'Curah Biji 5,0 m³ (Standar)': {
      preset: 'curahStandar',
      bodyColor: 'Kuning Alat Berat',
      cargoType: 'gandum',
    },
    'High-Lift Muat Truk (Pin 4,65 m)': {
      preset: 'highLift',
      bodyColor: 'Kuning Alat Berat',
      cargoType: 'jagung',
    },
    'Kompak Gudang (3,5 m³)': {
      preset: 'kompakGudang',
      bodyColor: 'Oranye',
      cargoType: 'kedelai',
    },
  },
  params: {
    preset: {
      label: 'Varian loader',
      value: 'curahStandar',
      options: {
        'Curah Biji 5,0 m³ (Standar)': 'curahStandar',
        'High-Lift Muat Truk (Pin 4,65 m)': 'highLift',
        'Kompak Gudang (3,5 m³)': 'kompakGudang',
      },
    },
    bodyColor: {
      label: 'Warna bodi',
      value: 'Kuning Alat Berat',
      options: Object.keys(BODY_COLORS),
    },
    cargoType: {
      label: 'Jenis biji muatan',
      value: 'gandum',
      options: {
        Gandum: 'gandum',
        Jagung: 'jagung',
        Kedelai: 'kedelai',
      },
    },
  },
  labels: {
    frontWheels: 'Ban depan OTR 23.5R25',
    rearWheels: 'Ban belakang OTR 23.5R25',
    wheelRim: 'Velg baja cekung berat',
    wheelHub: 'Hub planetari & baut roda',
    rearChassis: 'Rangka sasis belakang',
    frontChassis: 'Rangka sasis depan & menara boom',
    articulationPivot: 'Pin engsel artikulasi tengah',
    steerCylinder: 'Silinder hidrolik kemudi',
    steerCylinderRod: 'Batang krom silinder kemudi',
    engineHood: 'Kap mesin miring 8°',
    radiatorGrille: 'Kisi radiator belakang',
    counterweight: 'Pemberat belakang melengkung',
    exhaustPipe: 'Pipa knalpot tegak',
    loaderCab: 'Kabin operator ROPS',
    cabGlass: 'Kaca kabin ROPS',
    cabSteps: 'Tangga panjat samping kabin',
    cabBeacon: 'Lampu strobo kuning atap',
    boomArms: 'Lengan angkat boom Z-bar',
    liftCylinder: 'Silinder hidrolik angkat',
    liftCylinderRod: 'Batang krom silinder angkat',
    zBarBellcrank: 'Tuas ayun Z-bar (bellcrank)',
    tiltCylinder: 'Silinder hidrolik jungkit',
    tiltCylinderRod: 'Batang krom silinder jungkit',
    tiltLink: 'Batang dorong bucket (tilt link)',
    grainBucket: 'Bucket curah berongga 5,0 m³',
    cuttingEdge: 'Bibir potong rata (tanpa gigi)',
    spillGuard: 'Pelindung tumpah atas (spill guard)',
    bucketCargo: 'Muatan biji curah di bucket',
  },

  create(p) {
    const spec = LOADER_SPECS[p.preset] ?? LOADER_SPECS.curahStandar;
    const bodyHex = BODY_COLORS[p.bodyColor] ?? BODY_COLORS['Kuning Alat Berat'];

    const a = new Asset('wheelLoader');

    const mats = {
      body: paintedPlate(bodyHex, 0.42),
      chrome: new THREE.MeshStandardMaterial({ color: 0xd6dce2, roughness: 0.18, metalness: 0.92 }),
      glass: new THREE.MeshStandardMaterial({
        color: 0x8fb3c9,
        roughness: 0.12,
        metalness: 0.25,
        transparent: true,
        opacity: 0.42,
      }),
      headlamp: new THREE.MeshStandardMaterial({ color: 0xfff8e2, emissive: 0xffecc0, emissiveIntensity: 1.6, roughness: 0.25 }),
      taillamp: new THREE.MeshStandardMaterial({ color: 0xcc2820, emissive: 0xd9251b, emissiveIntensity: 1.3, roughness: 0.30 }),
      beacon: new THREE.MeshStandardMaterial({ color: 0xffaa00, emissive: 0xffaa00, emissiveIntensity: 1.8, roughness: 0.22 }),
      grain: getGrainMaterial(p.cargoType),
    };

    // 1. Sasis artikulasi, 4 ban OTR, kap mesin, counterweight, knalpot & silinder kemudi
    const chassisRig = buildChassis(a.root, spec, mats);

    // 2. Kabin ROPS berkaca luas, tangga samping, interior & lampu kerja/strobo
    buildCab(chassisRig.rearGroup, spec, mats, chassisRig);

    // 3. Lengan Z-bar, silinder angkat/jungkit, bucket curah berongga & muatan biji
    const armRig = buildArm(chassisRig.frontPivot, spec, mats);

    // --- 4. Daftarkan 5 Joint (spek/wheel-loader.md §7) ---
    a.addJoint('steerAngle', {
      label: 'Kemudi artikulasi tengah',
      group: 'Sasis & Kemudi',
      type: 'fn',
      min: -40,
      max: 40,
      value: 0,
      unit: '°',
      apply: (deg) => chassisRig.updateSteer(deg),
      pivots: [{ obj: chassisRig.frontPivot, axis: 'y', sign: 1 }],
    });

    a.addJoint('boomLift', {
      label: 'Angkat lengan boom',
      group: 'Lengan & Bucket',
      type: 'fn',
      min: -8,
      max: 52,
      value: 0,
      unit: '°',
      apply: (deg) => armRig.setBoomLift(deg),
      pivots: [{ obj: armRig.boomPivot, axis: 'z', sign: 1 }],
    });

    a.addJoint('bucketTilt', {
      label: 'Jungkit / sendok bucket',
      group: 'Lengan & Bucket',
      type: 'fn',
      min: -50,
      max: 45,
      value: 0,
      unit: '°',
      apply: (deg) => armRig.setBucketTilt(deg),
      pivots: [{ obj: armRig.bucketPivot, axis: 'z', sign: 1 }],
    });

    a.addJoint('wheelRoll', {
      label: 'Putar roda',
      group: 'Sasis & Kemudi',
      type: 'fn',
      min: 0,
      max: 360,
      value: 0,
      unit: '°',
      apply: (deg) => chassisRig.setWheelRoll(deg),
      pivots: chassisRig.wheels.map((w) => ({ obj: w, axis: 'z', sign: -1 })),
    });

    a.addJoint('grainLoad', {
      label: 'Isi muatan biji di bucket',
      group: 'Muatan Biji',
      type: 'fn',
      min: 0,
      max: 1,
      value: 0.75,
      unit: '',
      apply: (v) => armRig.setGrainLoad(v),
    });

    // --- 5. Daftarkan 2 Socket Bertipe (spek/wheel-loader.md §8) ---
    a.addSocket('wheelCenter', a.root, 0, 0, 0, { type: 'truck_lane' });
    a.addSocket('bucketMouth', armRig.bucketMouthAnchor, 0, 0, 0, { type: 'grain_drop' });

    // --- 6. Siklus Demo 8 Detik (spek/wheel-loader.md §7) ---
    a.demoDuration = 8;
    const boomKeys = [
      [0.00, -4],
      [0.20, 4],
      [0.50, 46],
      [0.72, 46],
      [1.00, -4],
    ];
    const tiltKeys = [
      [0.00, 0],
      [0.20, 35],
      [0.50, 35],
      [0.64, -45],
      [0.74, -45],
      [0.92, 0],
      [1.00, 0],
    ];
    const steerKeys = [
      [0.00, 0],
      [0.20, 0],
      [0.50, 22],
      [0.72, 22],
      [1.00, 0],
    ];
    const loadKeys = [
      [0.00, 0.02],
      [0.20, 0.92],
      [0.52, 0.92],
      [0.70, 0.02],
      [1.00, 0.02],
    ];

    a.demo = (t) => {
      a.set('boomLift', sampleKeyframes(t, boomKeys));
      a.set('bucketTilt', sampleKeyframes(t, tiltKeys));
      a.set('steerAngle', sampleKeyframes(t, steerKeys));
      a.set('grainLoad', sampleKeyframes(t, loadKeys));
      a.set('wheelRoll', 0);
    };

    a.qcMetrics = {
      spec,
      getHingePinY: () => armRig.getHingePinY(),
      arm: armRig.kinematicsMetrics,
      steer: chassisRig.steerMetrics,
      hoodInfo: chassisRig.hoodInfo,
    };

    a.info = {
      length: spec.totalLength,
      width: spec.bucketWidth,
      height: spec.cabTopY,
    };

    a.views = {
      'Keseluruhan (¾ Depan)': { cam: [7.6, 3.8, 6.8], target: [0.6, 1.5, 0] },
      'Samping Penuh': { cam: [0.8, 2.2, 10.5], target: [0.6, 1.5, 0] },
      'Belakang & Kap Mesin': { cam: [-7.0, 3.2, 4.8], target: [-0.8, 1.5, 0] },
      'Z-Bar & Bucket Curah': { cam: [5.6, 2.4, 4.6], target: [3.2, 1.3, 0] },
    };

    shadowAll(a.root);
    return a;
  },
};
