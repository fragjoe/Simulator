/* ============================================================================
 * KARTU ASET — Forklift Pelabuhan (Counterbalance Port Forklift)
 * ----------------------------------------------------------------------------
 * Kode QC   : FL
 * Kategori  : kendaraan/forklift
 * Sumber    : 📐 REF-033 Toyota 8FD50N / 8FD70N & Hyster H5.0FT / H7.0FT
 *                (kelas 3–7 ton, ban pneumatik industri, tiang mast 2-stage
 *                teleskopik, pelindung atap OHG / kabin pelabuhan)
 *             👤 Konvensi arah: +X depan (garpu & mast), -X belakang
 *                (counterweight), +Y atas, y = 0 bidang sentuh ban, origin
 *                (0,0,0) di tengah jarak sumbu roda pada permukaan lantai
 *             ❓ Default warna kuning Hyster (#e5a916) & OHG terbuka
 * Parameter : preset (5 Ton Pelabuhan / 3 Ton Kompak / 7 Ton Apron),
 *             bodyColor (Kuning / Oranye / Merah),
 *             cargoKind (karung50kg / jumboBag1t), enclosedCab (boolean)
 * Joint     : forkLift (0..maxForkHeight), mastTilt (-6..+10°),
 *             forkSpread (0.36..1.15 m), rearSteer (-75..+75°),
 *             wheelRoll (0..360°), palletLoad (0..1)
 * Socket    : wheelCenter (truck_lane), forkCargo (pallet_mount)
 * ============================================================================ */
import * as THREE from 'three';
import { Asset } from '../../../core/asset.js';
import { paint, paintedPlate } from '../../../core/materials.js';
import { shadowAll } from '../../../core/helpers.js';
import { smooth } from '../../../core/anim.js';
import { buildChassis } from './chassis.js';
import { buildCockpit } from './cockpit.js';
import { buildCab } from './cab.js';
import { buildMast } from './mast.js';
import { buildCargo } from './cargo.js';

const BODY_COLORS = {
  Kuning: '#e5a916', // 📐 Hyster kuning pelabuhan (default)
  Oranye: '#df5a1e', // 📐 Toyota oranye
  Merah: '#c43228',  // ❓ armada merah
};

// Satu sumber kebenaran dimensi nyata per preset (R-SCALE-01, 📐 spek/forklift.md §2).
const FORKLIFT_SPECS = {
  '5 Ton Pelabuhan': {
    preset: '5 Ton Pelabuhan',
    lenToForkFace: 3.28,
    forkLen: 1.22,
    totalLength: 4.50,
    wheelbase: 2.15,
    overallWidth: 1.48,
    ohgHeight: 2.30,
    mastLowered: 2.45,
    maxForkHeight: 4.50,
    frontWheelR: 0.42, // 📐 300-15 Ø 0,84 m × 0,30 m
    frontTireW: 0.30,
    dualFront: false,
    rearWheelR: 0.335, // 📐 7.00-12 Ø 0,67 m × 0,19 m
    rearTireW: 0.19,
    mastPivotX: 1.315,
    forkFaceX: 1.655,
    rearEndX: -1.625,
    mastWidth: 0.78,
    carriageWidth: 1.22,
    forkWidth: 0.14,
    forkThick: 0.052,
  },
  '3 Ton Kompak': {
    preset: '3 Ton Kompak',
    lenToForkFace: 2.70,
    forkLen: 1.07,
    totalLength: 3.77,
    wheelbase: 1.70,
    overallWidth: 1.24,
    ohgHeight: 2.14,
    mastLowered: 2.18,
    maxForkHeight: 4.00,
    frontWheelR: 0.355, // 📐 28×9-15 Ø 0,71 m × 0,22 m
    frontTireW: 0.22,
    dualFront: false,
    rearWheelR: 0.29, // 📐 6.50-10 Ø 0,58 m × 0,17 m
    rearTireW: 0.17,
    mastPivotX: 1.06,
    forkFaceX: 1.36,
    rearEndX: -1.34,
    mastWidth: 0.68,
    carriageWidth: 1.08,
    forkWidth: 0.125,
    forkThick: 0.045,
  },
  '7 Ton Apron': {
    preset: '7 Ton Apron',
    lenToForkFace: 3.60,
    forkLen: 1.52,
    totalLength: 5.12,
    wheelbase: 2.30,
    overallWidth: 1.96, // 📐 ban depan ganda
    ohgHeight: 2.48,
    mastLowered: 2.70,
    maxForkHeight: 5.00,
    frontWheelR: 0.42, // 📐 8.25-15 ganda Ø 0,84 m × 0,22 m
    frontTireW: 0.22,
    dualFront: true,
    rearWheelR: 0.42, // 📐 8.25-15 Ø 0,84 m × 0,22 m
    rearTireW: 0.22,
    mastPivotX: 1.41,
    forkFaceX: 1.75,
    rearEndX: -1.85,
    mastWidth: 0.90,
    carriageWidth: 1.32,
    forkWidth: 0.155,
    forkThick: 0.060,
  },
};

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
  id: 'forklift',
  code: 'FL',
  label: 'Forklift Pelabuhan',
  icon: 'truck',
  presets: {
    '5 Ton Pelabuhan': {
      preset: '5 Ton Pelabuhan',
      bodyColor: 'Kuning',
      cargoKind: 'karung50kg',
      enclosedCab: false,
    },
    '3 Ton Kompak': {
      preset: '3 Ton Kompak',
      bodyColor: 'Oranye',
      cargoKind: 'karung50kg',
      enclosedCab: false,
    },
    '7 Ton Apron': {
      preset: '7 Ton Apron',
      bodyColor: 'Kuning',
      cargoKind: 'jumboBag1t',
      enclosedCab: true,
    },
  },
  params: {
    preset: {
      label: 'Kelas forklift',
      value: '5 Ton Pelabuhan',
      options: Object.keys(FORKLIFT_SPECS),
    },
    bodyColor: {
      label: 'Warna bodi',
      value: 'Kuning',
      options: Object.keys(BODY_COLORS),
    },
    cargoKind: {
      label: 'Jenis muatan palet',
      value: 'karung50kg',
      options: {
        'Palet Karung 50 kg': 'karung50kg',
        'Jumbo Bag FIBC 1 t': 'jumboBag1t',
      },
    },
    enclosedCab: {
      label: 'Kabin tertutup',
      value: false,
    },
  },
  labels: {
    frontWheels: 'Ban penggerak depan pneumatik',
    rearWheels: 'Ban kemudi belakang pneumatik',
    wheelRim: 'Velg baja cekung',
    wheelHub: 'Hub & baut roda',
    mainChassis: 'Sasis utama & dek pijakan',
    counterweight: 'Pemberat belakang melengkung',
    engineHood: 'Kap mesin berprofil & kisi ventilasi',
    operatorSeat: 'Jok operator suspensi & sabuk',
    cockpitControls: 'Setir, pedal & tuas hidrolik',
    mastPivot: 'Engsel poros tiang mast',
    tiltCylinder: 'Silinder hidrolik jungkit mast',
    tiltCylinderRod: 'Batang krom silinder tilt',
    outerMast: 'Tiang mast luar (kanal-C)',
    innerMast: 'Tiang mast dalam teleskopik',
    liftChainRear: 'Rantai angkat belakang (leaf chain)',
    liftChainFront: 'Rantai angkat depan (leaf chain)',
    overheadGuard: 'Pelindung atap OHG / kabin',
    forkCarriage: 'Kereta garpu (fork carriage)',
    loadBackrestTop: 'Sandaran beban (load backrest)',
    steelForks: 'Sepasang garpu baja L-section',
    palletCargo: 'Muatan palet karung / jumbo bag',
    workLights: 'Lampu kerja LED depan & belakang',
    strobeBeacon: 'Lampu strobo kuning atap',
    mirrors: 'Spion cembung samping',
    exhaustPipe: 'Pipa knalpot tegak',
  },

  create(p) {
    const spec = FORKLIFT_SPECS[p.preset] ?? FORKLIFT_SPECS['5 Ton Pelabuhan'];
    const bodyHex = BODY_COLORS[p.bodyColor] ?? BODY_COLORS.Kuning;

    const a = new Asset('forklift');

    const mats = {
      body: paintedPlate(bodyHex, 0.42),
      rim: paint('#2a2e33', 0.48),
      chrome: new THREE.MeshStandardMaterial({ color: 0xd6dce2, roughness: 0.18, metalness: 0.92 }),
      glass: new THREE.MeshStandardMaterial({
        color: 0x8fb3c9,
        roughness: 0.12,
        metalness: 0.25,
        transparent: true,
        opacity: 0.38,
      }),
      headlamp: new THREE.MeshStandardMaterial({ color: 0xfff8e7, emissive: 0xffecc0, emissiveIntensity: 1.6, roughness: 0.24 }),
      taillamp: new THREE.MeshStandardMaterial({ color: 0xcc2820, emissive: 0xd9251b, emissiveIntensity: 1.3, roughness: 0.30 }),
      beacon: new THREE.MeshStandardMaterial({ color: 0xffaa00, emissive: 0xffaa00, emissiveIntensity: 1.8, roughness: 0.22 }),
      palletWood: new THREE.MeshStandardMaterial({ color: 0xb8935c, roughness: 0.82, metalness: 0.0 }),
      sack: new THREE.MeshStandardMaterial({ color: 0xece7da, roughness: 0.90, metalness: 0.0 }),
      fibcBand: paint('#1f5fa8', 0.55),
      seatVinyl: new THREE.MeshStandardMaterial({ color: 0x2a2f36, roughness: 0.68, metalness: 0.06 }),
      seatBelt: new THREE.MeshStandardMaterial({ color: 0xe06418, roughness: 0.72, metalness: 0.04 }),
    };

    // 1. Sasis utama, counterweight melengkung & ban pneumatik depan/belakang
    const chassisRig = buildChassis(a.root, spec, mats);

    // 1b. Kap mesin berprofil, jok operator ergonomis & kontrol kokpit (setir, pedal, tuas hidrolik)
    buildCockpit(chassisRig.chassisGroup, spec, mats, chassisRig);

    // 2. Pelindung atap OHG / kabin pelabuhan, lampu kerja, strobo, spion & knalpot
    buildCab(chassisRig.chassisGroup, spec, mats, chassisRig, Boolean(p.enclosedCab));

    // 3. Tiang mast 2-stage teleskopik, 2 silinder tilt, rantai angkat, kereta garpu & garpu baja
    const mastRig = buildMast(a.root, spec, mats, chassisRig);

    // 4. Muatan palet kayu + karung 50 kg / jumbo bag FIBC 1 t
    const cargoRig = buildCargo(mastRig.carriageGroup, spec, mats, mastRig, p.cargoKind);

    // --- 5. Daftarkan 6 Joint (spek/forklift.md §7) ---
    a.addJoint('forkLift', {
      label: 'Tinggi angkat garpu',
      group: 'Mast & Garpu',
      type: 'fn',
      min: 0,
      max: spec.maxForkHeight,
      value: 0.15,
      unit: 'm',
      apply: (v) => mastRig.setForkLift(v),
    });

    a.addJoint('mastTilt', {
      label: 'Jungkit tiang mast',
      group: 'Mast & Garpu',
      type: 'fn',
      min: -6,
      max: 10,
      value: 0,
      unit: '°',
      apply: (deg) => mastRig.setMastTilt(deg),
      pivots: [{ obj: mastRig.mastPivot, axis: 'z', sign: 1 }],
    });

    a.addJoint('forkSpread', {
      label: 'Jarak bentang garpu',
      group: 'Mast & Garpu',
      type: 'fn',
      min: 0.36,
      max: 1.15,
      value: Math.min(0.76, spec.carriageWidth - spec.forkWidth - 0.04),
      unit: 'm',
      apply: (v) => mastRig.setForkSpread(v),
    });

    a.addJoint('rearSteer', {
      label: 'Kemudi roda belakang',
      group: 'Sasis & Roda',
      type: 'fn',
      min: -75,
      max: 75,
      value: 0,
      unit: '°',
      apply: (deg) => chassisRig.setRearSteer(deg),
      pivots: chassisRig.rearSteerPivots.map((obj) => ({ obj, axis: 'y', sign: 1 })),
    });

    a.addJoint('wheelRoll', {
      label: 'Putar roda',
      group: 'Sasis & Roda',
      type: 'fn',
      min: 0,
      max: 360,
      value: 0,
      unit: '°',
      apply: (deg) => chassisRig.setWheelRoll(deg),
      pivots: [...chassisRig.frontWheelNodes, ...chassisRig.rearWheelNodes].map((obj) => ({ obj, axis: 'z', sign: -1 })),
    });

    a.addJoint('palletLoad', {
      label: 'Muatan palet di garpu',
      group: 'Muatan Palet',
      type: 'fn',
      min: 0,
      max: 1,
      value: 1,
      unit: '',
      apply: (v) => cargoRig.setPalletLoad(v),
    });

    // --- 6. Daftarkan 2 Socket Bertipe (spek/forklift.md §8) ---
    a.addSocket('wheelCenter', a.root, 0, 0, 0, { type: 'truck_lane' });
    a.addSocket('forkCargo', mastRig.forkCargoAnchor, 0, 0, 0, { type: 'pallet_mount' });

    // --- 7. Siklus Demo 8 Detik (spek/forklift.md §7) ---
    a.demoDuration = 8;
    const liftKeys = [
      [0.00, 0.25],
      [0.25, 0.25],
      [0.52, 1.45],
      [0.70, 1.45],
      [0.92, 0.25],
      [1.00, 0.25],
    ];
    const tiltKeys = [
      [0.00, 5],
      [0.25, 5],
      [0.45, 0],
      [0.58, -2],
      [0.72, 0],
      [0.92, 5],
      [1.00, 5],
    ];
    const steerKeys = [
      [0.00, 0],
      [0.14, 28],
      [0.28, 0],
      [0.76, 0],
      [0.88, -18],
      [1.00, 0],
    ];

    a.demo = (t) => {
      a.set('forkLift', sampleKeyframes(t, liftKeys));
      a.set('mastTilt', sampleKeyframes(t, tiltKeys));
      a.set('rearSteer', sampleKeyframes(t, steerKeys));
      a.set('palletLoad', 1);
      a.set('wheelRoll', 0);
    };

    a.qcMetrics = {
      spec,
      getInnerMastRise: () => mastRig.getInnerMastRise(),
      getForkTopWorldY: () => mastRig.getForkTopWorldY(),
    };

    a.info = {
      length: spec.totalLength,
      width: spec.overallWidth,
      height: Math.max(spec.ohgHeight, spec.mastLowered),
    };

    a.views = {
      'Keseluruhan (¾ Depan)': { cam: [4.6, 2.4, 4.2], target: [0.3, 1.1, 0] },
      'Samping Penuh': { cam: [0.3, 1.4, 6.2], target: [0.3, 1.1, 0] },
      'Belakang & Counterweight': { cam: [-4.5, 2.2, 3.0], target: [-0.4, 1.0, 0] },
      'Mast & Palet Garpu': { cam: [3.6, 1.6, 2.8], target: [1.6, 1.0, 0] },
    };

    shadowAll(a.root);
    return a;
  },
};
