/* ============================================================================
 * KARTU ASET — Floating Crane Ponton (Liebherr CBG 300 / 350)
 * ----------------------------------------------------------------------------
 * Kode QC   : FC
 * Kategori  : kapal/floating-crane
 * Sumber    : 📐 REF-032 Liebherr CBG 300 (SWL 30 t, outreach 36 m, grab 14 m³) &
 *                CBG 350 (SWL 45 t, outreach 36 m, grab 18 m³, extended cabin 8 m)
 *             📐 REF-007 Kapal Curah (K) & REF-021 Tongkang (N) pasangan transshipment
 *             👤 Konvensi sumbu §60: +X haluan (towPoint), -X buritan (deckHouse),
 *                +Z kanan (kapal induk K), -Z kiri (tongkang N & hopper transfer), y = 0 MSL
 *             ❓ Dimensi ponton 3 kelas (42×18, 54×22, 66×26 m), pedestal geser +Z,
 *                2 tiang spud buritan untuk perairan dangkal/sungai
 * Parameter : craneClass, livery, hasTransferHopper, showSea
 * Joint     : craneSlew (-180..+180°), boomLuff (18..75°), hoistDrop (4..28 m),
 *             grabOpen (0..55°), spudDrop (0..8 m), conveyorBoomLuff (-10..+25°), tide (laut)
 * Socket    : grabMouth, transferOut, portHullContact, starboardHullContact, towPoint,
 *             chock_bow_port, chock_stern_port, chock_bow_stbd, chock_stern_stbd
 * ============================================================================ */
import * as THREE from 'three';
import { Asset } from '../../../core/asset.js';
import { paint, paintedPlate, M } from '../../../core/materials.js';
import { shadowAll } from '../../../core/helpers.js';
import { smooth } from '../../../core/anim.js';
import { addSea } from '../../../komponen/sea.js';
import { buildPontoon, pontoonWaterCutout } from './hull.js';
import { buildDeckStructures } from './deckhouse.js';
import { buildCrane } from './crane.js';

// Satu sumber kebenaran dimensi per kelas floating crane (📐 REF-032 + ❓ asumsi ponton).
const CLASSES = {
  'Kompak 25t': {
    loa: 42.0,
    beam: 18.0,
    depth: 3.6,
    draft: 2.2,
    pedestalH: 4.5,
    towerH: 6.5,
    pedestalR: 1.8,
    boomLength: 28.0,
    swl: 25,
    grabM3: 10,
    spudH: 15.0,
    spudR: 0.55,
    cabinExt: 3.5,
    hopperSize: 6.0,
    convLen: 12.0,
  },
  'CBG 300': {
    loa: 54.0,
    beam: 22.0,
    depth: 4.2,
    draft: 2.6,
    pedestalH: 5.5,
    towerH: 8.5,
    pedestalR: 2.0,
    boomLength: 36.0,
    swl: 30,
    grabM3: 14,
    spudH: 18.0,
    spudR: 0.65,
    cabinExt: 5.0,
    hopperSize: 7.0,
    convLen: 14.0,
  },
  'CBG 350': {
    loa: 66.0,
    beam: 26.0,
    depth: 4.8,
    draft: 3.0,
    pedestalH: 6.5,
    towerH: 9.5,
    pedestalR: 2.3,
    boomLength: 36.0,
    swl: 45,
    grabM3: 18,
    spudH: 20.0,
    spudR: 0.70,
    cabinExt: 8.0,
    hopperSize: 7.5,
    convLen: 16.0,
  },
};

function deriveSpec(base) {
  const s = { ...base };
  s.freeboard = +(s.depth - s.draft).toFixed(3);
  s.pedX = +(s.loa * 0.037).toFixed(2); // ~ +2.0 m pada 54 m ❓
  s.pedZ = +(s.beam * 0.068).toFixed(2); // ~ +1.5 m ke sisi kapal (+Z) ❓
  s.boomFootX = 1.6;
  s.boomFootY = 2.6;
  s.hopperX = +(s.loa * 0.185).toFixed(2); // ~ +10.0 m pada 54 m 📐/❓
  s.hopperZ = +(-s.beam / 2 + s.hopperSize / 2 + 0.55).toFixed(2);
  return s;
}

const LIVERIES = {
  'Liebherr Kuning': {
    hull: '#1f3b5c',
    craneMain: '#eab308',
    craneSecondary: '#f1f3f5',
    hopper: '#1f5fa8',
    grab: '#d95b16',
    accent: '#1f5fa8',
    house: '#eef0ee',
  },
  'Maritim Putih-Biru': {
    hull: '#2f353d',
    craneMain: '#eef0ee',
    craneSecondary: '#1f5fa8',
    hopper: '#e3b21b',
    grab: '#34373b',
    accent: '#1f5fa8',
    house: '#eef0ee',
  },
  'Oranye Lepas Pantai': {
    hull: '#1f3b5c',
    craneMain: '#e0601f',
    craneSecondary: '#eef0ee',
    hopper: '#565d63',
    grab: '#eab308',
    accent: '#e0601f',
    house: '#eef0ee',
  },
};

function sampleKeys(t, keys) {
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
  id: 'floatingCrane',
  code: 'FC',
  label: 'Floating Crane Ponton',
  icon: 'crane',
  presets: {
    'Liebherr CBG 300 (30 t · 36 m)': {
      craneClass: 'CBG 300',
      livery: 'Liebherr Kuning',
      hasTransferHopper: true,
      showSea: true,
    },
    'Liebherr CBG 350 (45 t · 36 m)': {
      craneClass: 'CBG 350',
      livery: 'Maritim Putih-Biru',
      hasTransferHopper: true,
      showSea: true,
    },
    'Kompak Sungai (25 t · 28 m)': {
      craneClass: 'Kompak 25t',
      livery: 'Oranye Lepas Pantai',
      hasTransferHopper: false,
      showSea: true,
    },
  },
  params: {
    craneClass: { label: 'Kelas floating crane', value: 'CBG 300', options: Object.keys(CLASSES) },
    livery: { label: 'Skema warna', value: 'Liebherr Kuning', options: Object.keys(LIVERIES) },
    hasTransferHopper: { label: 'Hopper & conveyor transfer', value: true },
    showSea: { label: 'Tampilkan permukaan air', value: true },
  },
  labels: {
    pontoonAssembly: 'Lambung ponton & dek',
    pontoonHull: 'Lambung ponton baja',
    pontoonHullLower: 'Lambung bawah air (antifouling)',
    pontoonBootTop: 'Pita garis air (boot-top)',
    pontoonHullUpper: 'Lambung atas air',
    hullFenders: 'Fender karet keliling',
    cylindricalFender: 'Fender karet silinder',
    mainDeck: 'Dek utama & coaming tepi',
    mooringWinches: '4 winch tambat & bollard',
    spudWells: '2 rumah pemandu spud & gantry',
    spudLegs: '2 tiang spud penahan',
    deckHouse: 'Rumah genset & akomodasi 2 Lt.',
    deckRails: 'Pagar pengaman dek',
    navMastLights: 'Tiang navigasi, radar & lampu',
    transferHopper: 'Hopper transfer anti-debu',
    loadingConveyor: 'Boom conveyor pemuat tongkang',
    conveyorStayCable: 'Kabel penahan boom conveyor',
    cranePedestal: 'Pedestal & slew ring',
    craneTurret: 'Menara putar & rumah mesin',
    operatorCabin: 'Kabin operator berkaca tinggi',
    craneBoom: 'Boom luffing 4-tali',
    boomLuffRope: 'Tali luffing boom',
    hoistRopes: '4 tali kawat baja hoist',
    clamshellGrab: 'Clamshell grab 2-rahang',
    grabJawPosZ: 'Rahang grab kanan',
    grabJawNegZ: 'Rahang grab kiri',
    grabPushRod: 'Batang tekan rahang grab',
    seaWater: 'Permukaan air laut',
    seaBed: 'Dasar perairan',
  },

  create(p) {
    const a = new Asset('floatingCrane');
    const spec = deriveSpec(CLASSES[p.craneClass] ?? CLASSES['CBG 300']);
    const liv = LIVERIES[p.livery] ?? LIVERIES['Liebherr Kuning'];
    const hasHopper = p.hasTransferHopper !== false;
    a.spec = spec;

    const mats = {
      hull: paintedPlate(liv.hull, 0.54),
      bootTop: paintedPlate('#1d2024', 0.58),
      antifouling: paintedPlate('#8e2a22', 0.66),
      deck: paintedPlate('#565d63', 0.85),
      craneMain: paintedPlate(liv.craneMain, 0.44),
      craneSecondary: paintedPlate(liv.craneSecondary, 0.46),
      hopper: paintedPlate(liv.hopper, 0.50),
      grab: paintedPlate(liv.grab, 0.48),
      accent: paint(liv.accent, 0.46),
      house: paintedPlate(liv.house, 0.50),
      cargo: paint('#d4a84f', 0.92),
      glass: new THREE.MeshStandardMaterial({
        color: 0x264156,
        roughness: 0.14,
        metalness: 0.35,
        transparent: true,
        opacity: 0.72,
      }),
      floodlight: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff4d6, emissiveIntensity: 1.6, roughness: 0.2 }),
      lensRed: new THREE.MeshStandardMaterial({ color: 0xd32f2f, emissive: 0xb71c1c, emissiveIntensity: 0.9, roughness: 0.2 }),
      lensGreen: new THREE.MeshStandardMaterial({ color: 0x2e7d32, emissive: 0x1b8f3a, emissiveIntensity: 0.9, roughness: 0.2 }),
      lensWhite: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff2d0, emissiveIntensity: 1.0, roughness: 0.2 }),
    };

    const body = new THREE.Group();
    body.name = 'floatingCraneBody';
    a.root.add(body);

    const pontoon = buildPontoon(spec, mats);
    const deckStruct = buildDeckStructures(spec, pontoon.frame, mats, { hasTransferHopper: hasHopper });
    const crane = buildCrane(spec, pontoon.frame, mats);
    body.add(pontoon.group, deckStruct.group, crane.group);

    if (p.showSea !== false) {
      addSea(a, { seabed: -12, radius: 420, waveSpeed: 0.9, waveAmp: 0.04, cutoutHole: pontoonWaterCutout(spec) });
    }
    a.hideGround = true;

    // --- 6 Joint Utama (R-KIN-01) ---
    a.addJoint('craneSlew', {
      label: 'Putar menara crane',
      group: 'Operasi Crane',
      type: 'fn',
      min: -180,
      max: 180,
      value: 60,
      unit: '°',
      apply: (deg) => crane.applySlew(deg),
      pivots: [{ obj: crane.turret, axis: 'y', sign: -1 }],
    });

    a.addJoint('boomLuff', {
      label: 'Angkat/turun boom',
      group: 'Operasi Crane',
      type: 'fn',
      min: 18,
      max: 75,
      value: 45,
      unit: '°',
      apply: (deg) => crane.applyLuff(deg),
      pivots: [{ obj: crane.boomPivot, axis: 'z', sign: 1 }],
    });

    a.addJoint('hoistDrop', {
      label: 'Ulur tali & grab',
      group: 'Operasi Crane',
      type: 'fn',
      min: 4,
      max: 28,
      value: 12,
      unit: 'm',
      apply: (v) => crane.applyHoist(v),
    });

    a.addJoint('grabOpen', {
      label: 'Buka/tutup rahang grab',
      group: 'Operasi Crane',
      type: 'fn',
      min: 0,
      max: 55,
      value: 15,
      unit: '°',
      apply: (deg) => crane.applyGrabOpen(deg),
      pivots: crane.jawPivots,
    });

    a.addJoint('spudDrop', {
      label: 'Turun tiang spud',
      group: 'Ponton & Tambat',
      type: 'fn',
      min: 0,
      max: 8,
      value: 4,
      unit: 'm',
      apply: (v) => {
        pontoon.spudLegs.position.y = -v;
      },
    });

    a.addJoint('conveyorBoomLuff', {
      label: 'Sudut boom conveyor',
      group: 'Hopper & Conveyor',
      type: 'fn',
      min: -10,
      max: 25,
      value: 8,
      unit: '°',
      apply: (deg) => deckStruct.applyConveyorLuff(deg),
      pivots: deckStruct.convPivot ? [{ obj: deckStruct.convPivot, axis: 'x', sign: 1 }] : [],
    });

    // --- 9 Socket Bertipe (spek §8) ---
    a.addSocket('grabMouth', crane.grabMouthAnchor, 0, 0, 0, { type: 'grain_drop' });
    a.addSocket('transferOut', deckStruct.transferOutAnchor, 0, 0, 0, { type: 'grain_drop' });
    a.addSocket('portHullContact', body, 0, 0.8, -spec.beam / 2, { type: 'hull_fender' });
    a.addSocket('starboardHullContact', body, 0, 0.8, spec.beam / 2, { type: 'hull_fender' });
    a.addSocket('towPoint', body, pontoon.towPoint.x, pontoon.towPoint.y, pontoon.towPoint.z, { type: 'tow_line' });
    for (const [k, pos] of Object.entries(pontoon.mooringSockets)) {
      a.addSocket(k, body, pos.x, pos.y, pos.z, { type: 'mooring_line' });
    }

    // --- Siklus Demo Transshipment Penuh (t = 0..1, seamless loop) ---
    const slewKeys = [
      [0.00, 90],
      [0.22, 90],
      [0.48, -82],
      [0.72, -82],
      [0.98, 90],
      [1.00, 90],
    ];
    const luffKeys = [
      [0.00, 44],
      [0.24, 44],
      [0.48, 56],
      [0.72, 56],
      [0.98, 44],
      [1.00, 44],
    ];
    const hoistKeys = [
      [0.00, 8],
      [0.10, 16],
      [0.20, 16],
      [0.32, 6],
      [0.50, 6],
      [0.58, 10],
      [0.68, 10],
      [0.76, 6],
      [0.98, 8],
      [1.00, 8],
    ];
    const grabKeys = [
      [0.00, 50],
      [0.11, 50],
      [0.19, 0],
      [0.58, 0],
      [0.66, 55],
      [0.98, 50],
      [1.00, 50],
    ];

    a.demoDuration = 16;
    a.demo = (t) => {
      a.set('craneSlew', sampleKeys(t, slewKeys));
      a.set('boomLuff', sampleKeys(t, luffKeys));
      a.set('hoistDrop', sampleKeys(t, hoistKeys));
      a.set('grabOpen', sampleKeys(t, grabKeys));
      a.set('spudDrop', 4);
      a.set('conveyorBoomLuff', 8);
    };

    const topY = spec.freeboard + spec.pedestalH + spec.boomFootY + spec.boomLength * Math.sin(45 * Math.PI / 180);
    a.focus = new THREE.Box3(
      new THREE.Vector3(-spec.loa / 2, -spec.draft, -spec.beam / 2 - (hasHopper ? spec.convLen * 0.6 : 0)),
      new THREE.Vector3(spec.loa / 2, topY, spec.beam / 2 + spec.boomLength * 0.5)
    );
    a.info = {
      length: +spec.loa.toFixed(1),
      width: +spec.beam.toFixed(1),
      height: +topY.toFixed(1),
    };
    a.views = {
      'Serong ¾ Transshipment': { cam: [46, 30, 48], target: [2, 12, 0] },
      'Sisi Tongkang & Hopper (-Z)': { cam: [18, 18, -52], target: [6, 8, -4] },
      'Kabin & Menara CBG': { cam: [22, 18, 22], target: [spec.pedX, 11, spec.pedZ] },
      'Buritan, Spud & Deckhouse': { cam: [-46, 16, 28], target: [-16, 6, 0] },
    };

    shadowAll(a.root);
    return a;
  },
};
