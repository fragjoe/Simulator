/* ============================================================================
 * KARTU ASET — Bucket Elevator (Menara Angkat Biji-Bijian Vertikal)
 * ----------------------------------------------------------------------------
 * Kode QC   : E
 * Kategori  : angkut/bucket-elevator
 * Sumber    : 📐 REF-017 Bühler RGEL/AHEL & AGI Sweet / Chief Agri Commercial
 *                Grain Leg (500–1.000 TPH, twin-leg galvanis, tudung kepala
 *                lengkung, panel pelepas ledakan NFPA 61, menara H-beam +
 *                tangga vertikal berkurung)
 *             👤 Konvensi arah model-domain.md (+X up-leg & headOut, -X down-leg
 *                & bootIn y = 1,20 m, +Z kaca intip & pintu inspeksi, -Z tangga
 *                & panel ledakan), keselarasan elevasi S Silo & V Conveyor
 *             ❓ Default cabang buang 2 arah (Y-diverter) & tinggi 24 m
 * Parameter : heightClass ('18 m' / '24 m' / '30 m'), supportTower (boolean),
 *             diverterMode ('twoWay' / 'single'), cargoType ('Gandum' / 'Jagung'),
 *             showCargo (boolean)
 * Joint     : beltRun (0..1), inspectionHatch (0..95°), diverterValve (0..1),
 *             cargoFlow (0..1), takeUpTension (0..0,20 m), statusBeacon (0..1)
 * Socket    : bootIn (grain_intake), headOut (grain_drop), headOutAlt (grain_drop)
 * Pakai ulang: createAnchorBolt (fasteners.js), createLadder (ladder.js),
 *              submodul tower.js, casing.js, & mechanisms.js
 * ============================================================================ */
import * as THREE from 'three';
import { Asset } from '../../../core/asset.js';
import { paintedPlate } from '../../../core/materials.js';
import { shadowAll, canvasTexture } from '../../../core/helpers.js';
import { smooth } from '../../../core/anim.js';
import { createRng } from '../../../core/rng.js';
import { buildElevatorTower } from './tower.js';
import { buildElevatorCasing } from './casing.js';
import { buildElevatorMechanisms } from './mechanisms.js';

const GRAIN_COLORS = {
  Gandum: '#d4a84f', // 📐 curah-kering.md
  Jagung: '#e2b63b', // 📐 curah-kering.md
};

const grainMatCache = new Map();
function getGrainMaterial(grainType) {
  if (grainMatCache.has(grainType)) return grainMatCache.get(grainType);
  const baseHex = GRAIN_COLORS[grainType] ?? GRAIN_COLORS.Gandum;
  const baseCol = new THREE.Color(baseHex);
  const tex = canvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, w, h);
    const rng = createRng(grainType === 'Jagung' ? 914 : 813);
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
  mat.userData.uvScale = 1.4;
  grainMatCache.set(grainType, mat);
  return mat;
}

// Satu sumber kebenaran dimensi per kelas tinggi (R-SCALE-01, 📐 REF-017)
const HEIGHT_SPECS = {
  '18 m': { headShaftY: 17.6, towerHalf: 1.60, nTowerBays: 4, nSightUp: 3 },
  '24 m': { headShaftY: 23.6, towerHalf: 1.60, nTowerBays: 5, nSightUp: 4 },
  '30 m': { headShaftY: 29.6, towerHalf: 1.80, nTowerBays: 6, nSightUp: 5 },
};

function computeSpec(p) {
  const hs = HEIGHT_SPECS[p.heightClass] ?? HEIGHT_SPECS['24 m'];
  const headShaftY = hs.headShaftY;
  const foundH = 0.24;
  const bootBottomY = foundH + 0.05; // 0.29 m (duduk tepat di atas bootPedestal)
  const bootTopY = 2.20;
  const bootShaftY = 0.90;
  const headBaseY = headShaftY - 0.55;
  const headPlatY = headBaseY - 0.08;
  const headHoodR = 0.80;
  const headPulleyR = 0.45;
  const bootPulleyR = 0.43;

  const legCenterX = 0.45;
  const legW = 0.54;
  const legD = 0.68;
  const wallT = 0.025;
  const legOuterX = legCenterX + legW / 2; // 0.72 m

  // Posisi 2 pintu inspeksi berengsel pada upLeg (bawah & atas)
  const inspectionHatches = [
    { leg: 'up', y: 3.10, w: 0.36, h: 0.62 },
    { leg: 'up', y: headBaseY - 2.40, w: 0.36, h: 0.62 },
  ];

  // Posisi kaca intip multi-titik sepanjang upLeg + 1 pembanding di downLeg bawah
  // Hindari tabrakan visual dengan balok horizontal menara (colBaseY + k * bayH)
  const colBaseY = foundH + 0.108;
  const bayH = (headPlatY - colBaseY) / hs.nTowerBays;
  const avoidBeamY = (y) => {
    for (let k = 1; k < hs.nTowerBays; k++) {
      const by = colBaseY + k * bayH;
      if (Math.abs(y - by) < 0.55) {
        return y >= by ? by + 0.65 : by - 0.65;
      }
    }
    return y;
  };

  const sightWindows = [
    { leg: 'down', y: avoidBeamY(3.10), w: 0.34, h: 0.48 }, // pembanding langsung: ember turun terbalik kosong
  ];
  const swStart = 5.4;
  const swEnd = headBaseY - 4.6;
  const nUp = hs.nSightUp;
  for (let i = 0; i < nUp; i++) {
    const f = nUp > 1 ? i / (nUp - 1) : 0.5;
    sightWindows.push({
      leg: 'up',
      y: avoidBeamY(THREE.MathUtils.lerp(swStart, swEnd, f)),
      w: 0.34,
      h: 0.48,
    });
  }

  // Bordes istirahat tangga tiap ~7 m
  const restPlatformYs = [];
  for (let ry = 7.2; ry < headPlatY - 4.0; ry += 7.0) {
    restPlatformYs.push(ry);
  }

  // Titik socket terminal (selaras V Conveyor & S Silo)
  const bootInPos = new THREE.Vector3(-1.35, 1.20, 0);
  const headOutY = headShaftY - 1.40; // ~16,2 / 22,2 / 28,2 m
  const isTwoWay = (p.diverterMode ?? 'twoWay') === 'twoWay';
  const headOutPos = isTwoWay
    ? new THREE.Vector3(2.05, headOutY, 0.55)
    : new THREE.Vector3(2.05, headOutY, 0);
  const headOutAltPos = new THREE.Vector3(2.05, headOutY, -0.55);

  return {
    heightClass: p.heightClass || '24 m',
    headShaftY,
    foundH,
    bootBottomY,
    bootTopY,
    bootShaftY,
    headBaseY,
    headPlatY,
    headHoodR,
    headPulleyR,
    bootPulleyR,
    legCenterX,
    legW,
    legD,
    wallT,
    legOuterX,
    towerHalf: hs.towerHalf,
    nTowerBays: hs.nTowerBays,
    ladderX: 0.48, // posisi tangga vertikal di sisi -Z
    inspectionHatches,
    sightWindows,
    restPlatformYs,
    bootInPos,
    headOutPos,
    headOutAltPos,
  };
}

export default {
  id: 'bucketElevator',
  code: 'E',
  label: 'Bucket elevator',
  icon: 'elevator',
  presets: {
    'Bucket Elevator 24 m + Menara (Cocok Silo 18 m · Gandum)': {
      heightClass: '24 m',
      supportTower: true,
      diverterMode: 'twoWay',
      cargoType: 'Gandum',
      showCargo: true,
    },
    'Bucket Elevator 30 m + Menara (Cocok Silo 24 m · Jagung)': {
      heightClass: '30 m',
      supportTower: true,
      diverterMode: 'twoWay',
      cargoType: 'Jagung',
      showCargo: true,
    },
    'Bucket Elevator 18 m (Cocok Silo Corong · Gandum)': {
      heightClass: '18 m',
      supportTower: true,
      diverterMode: 'single',
      cargoType: 'Gandum',
      showCargo: true,
    },
    'Bucket Elevator 24 m Tanpa Menara (Tempel Silo · QC Ember)': {
      heightClass: '24 m',
      supportTower: false,
      diverterMode: 'twoWay',
      cargoType: 'Gandum',
      showCargo: true,
    },
  },
  params: {
    heightClass: {
      label: 'Tinggi menara',
      value: '24 m',
      options: ['18 m', '24 m', '30 m'],
    },
    supportTower: {
      label: 'Menara rangka penopang',
      value: true,
    },
    diverterMode: {
      label: 'Cabang buang atas',
      value: 'twoWay',
      options: { '2 Arah (Y-Diverter)': 'twoWay', '1 Arah (Tunggal)': 'single' },
    },
    cargoType: {
      label: 'Jenis biji curah',
      value: 'Gandum',
      options: Object.keys(GRAIN_COLORS),
    },
    showCargo: {
      label: 'Tampilkan biji di ember',
      value: true,
    },
  },
  labels: {
    elevatorFoundation: 'Pondasi beton menara',
    supportTower: 'Menara penopang H-beam',
    headPlatform: 'Platform servis puncak',
    towerLadder: 'Tangga vertikal berkurung',
    bootSection: 'Kotak boot & corong masuk',
    elevatorLegs: 'Kaki saluran kembar galvanis',
    headHood: 'Tudung kepala lengkung',
    driveAssembly: 'Motor, gearbox & pelindung sabuk',
    statusBeaconLamp: 'Lampu status puncak',
    sightWindowGlass: 'Kaca intip kaki saluran',
    headSightWindowGlass: 'Kaca intip tudung kepala',
    headPulley: 'Puli kepala',
    bootTakeUp: 'Unit pengencang puli boot',
    bootPulley: 'Puli boot bersirip',
    elevatorBelt: 'Sabuk karet elevator',
    elevatorBuckets: 'Ember angkat biji',
    bucketGrainCargo: 'Muatan biji dalam ember',
    inspectionHatchDoor1: 'Pintu inspeksi bawah',
    inspectionHatchDoor2: 'Pintu inspeksi atas',
    diverterChute: 'Corong buang & Y-diverter',
    diverterValveLever: 'Tuas katup pengalih',
    dischargePourA: 'Aliran tuang biji cabang A',
    dischargePourB: 'Aliran tuang biji cabang B',
  },

  create(p = {}) {
    const a = new Asset(p);
    const spec = computeSpec(p);
    a.spec = spec;

    const supportTower = p.supportTower !== false;
    const diverterMode = p.diverterMode ?? 'twoWay';
    const cargoType = p.cargoType ?? 'Gandum';
    const showCargo = p.showCargo !== false;

    const bodyMat = paintedPlate('#bcc4cc'); // 📐 baja galvanis cerah khas Bühler / Chief
    const grainMat = getGrainMaterial(cargoType);
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0xd8eefc,
      roughness: 0.08,
      metalness: 0.1,
      transparent: true,
      opacity: 0.30,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const beaconMat = new THREE.MeshStandardMaterial({
      color: 0xffaa00,
      emissive: 0xff7700,
      emissiveIntensity: 0.8,
      roughness: 0.25,
      metalness: 0.1,
    });

    // 1. Pondasi beton, menara H-beam, bordes, platform kepala & tangga berkurung
    const towerRoot = buildElevatorTower(spec, { supportTower });
    a.root.add(towerRoot);

    // 2. Kotak boot, kaki saluran kembar berlubang fisik, panel NFPA 61, tudung kepala & motor
    const { root: casingRoot } = buildElevatorCasing(spec, { bodyMat, glassMat, beaconMat });
    a.root.add(casingRoot);

    // 3. Mekanisme gerak: puli, take-up, sabuk & ember InstancedMesh, pintu inspeksi & Y-diverter
    const mech = buildElevatorMechanisms(
      spec,
      { bodyMat, grainMat },
      { diverterMode, showCargo }
    );
    a.root.add(mech.root);

    shadowAll(a.root);

    // State internal untuk joint sinkron
    const state = {
      beltRun: 0,
      cargoFlow: 0.75,
      diverterValve: 0,
    };

    const refreshBelt = () => {
      mech.updateBuckets(state.beltRun, state.cargoFlow, showCargo);
    };
    const refreshDiverter = () => {
      mech.updateDiverter(state.diverterValve, state.cargoFlow, showCargo);
    };

    a.addJoint('beltRun', {
      label: 'Jalan sabuk & ember',
      type: 'fn',
      min: 0,
      max: 1,
      value: 0,
      unit: '',
      apply: (v) => {
        state.beltRun = v;
        refreshBelt();
      },
    });
    a.addJoint('inspectionHatch', {
      label: 'Buka pintu inspeksi',
      type: 'fn',
      min: 0,
      max: 95,
      value: 0,
      unit: '°',
      apply: (v) => mech.updateHatches(v),
    });
    a.addJoint('diverterValve', {
      label: 'Katup pengalih 2 arah',
      type: 'fn',
      min: 0,
      max: 1,
      value: 0,
      unit: '',
      apply: (v) => {
        state.diverterValve = v;
        refreshDiverter();
      },
    });
    a.addJoint('cargoFlow', {
      label: 'Aliran biji curah',
      type: 'fn',
      min: 0,
      max: 1,
      value: 0.75,
      unit: '',
      apply: (v) => {
        state.cargoFlow = v;
        refreshBelt();
        refreshDiverter();
      },
    });
    a.addJoint('takeUpTension', {
      label: 'Pengencang sabuk boot',
      type: 'fn',
      min: 0,
      max: 0.20,
      value: 0,
      unit: 'm',
      apply: (v) => mech.updateTakeUp(v),
    });
    a.addJoint('statusBeacon', {
      label: 'Lampu status puncak',
      type: 'fn',
      min: 0,
      max: 1,
      value: 0.8,
      unit: '',
      apply: (v) => {
        beaconMat.emissiveIntensity = 0.05 + v * 2.2;
      },
    });

    // Sockets terminal (selaras model-domain.md). Pakai addSocket (Object3D) agar penanda socket Viewer bisa menempel;
    // arah aliran disimpan di userData.dir.
    const sock = (name, pos, dir, type) => {
      const s = a.addSocket(name, a.root, pos.x, pos.y, pos.z, { type });
      s.userData.dir = dir;
      return s;
    };
    sock('bootIn', spec.bootInPos, new THREE.Vector3(-1, 0, 0), 'grain_intake');
    sock('headOut', spec.headOutPos, new THREE.Vector3(0, -1, 0), 'grain_drop');
    if (diverterMode === 'twoWay') sock('headOutAlt', spec.headOutAltPos, new THREE.Vector3(0, -1, 0), 'grain_drop');

    // Fokus kamera & sudut pandang cepat Viewer
    // Viewer membingkai seluruh aset (focus harus Box3/Object3D; Vector3 membuat frame() error)
    a.views = {
      'Siluet penuh menara (+Z)': {
        cam: [spec.headShaftY * 0.55, spec.headShaftY * 0.48, spec.headShaftY * 0.92],
        target: [0, spec.headShaftY * 0.46, 0],
      },
      'Boot bawah & pintu inspeksi': {
        cam: [2.8, 2.8, 4.8],
        target: [0.2, 2.2, 0],
      },
      'Kepala, motor & Y-diverter': {
        cam: [4.2, spec.headShaftY + 1.2, 4.8],
        target: [0.4, spec.headShaftY - 0.3, 0],
      },
      'Tangga berkurung & panel NFPA 61 (-Z)': {
        cam: [-4.5, spec.headShaftY * 0.45, -7.5],
        target: [0, spec.headShaftY * 0.42, 0],
      },
    };

    // Siklus demo looping (t = 0..1)
    a.demoDuration = 8;
    a.demo = (t) => {
      a.set('beltRun', (t * 2) % 1);
      const hatchPhase =
        t < 0.15
          ? smooth(t / 0.15)
          : t < 0.45
            ? 1
            : t < 0.60
              ? 1 - smooth((t - 0.45) / 0.15)
              : 0;
      a.set('inspectionHatch', hatchPhase * 85);
      const divPhase =
        t < 0.5
          ? 0
          : t < 0.65
            ? smooth((t - 0.5) / 0.15)
            : t < 0.9
              ? 1
              : 1 - smooth((t - 0.9) / 0.1);
      a.set('diverterValve', divPhase);
      a.set('cargoFlow', 0.80);
      a.set('statusBeacon', 0.5 + 0.5 * Math.sin(t * Math.PI * 8));
    };

    return a;
  },
};
