/* ============================================================================
 * KARTU ASET — Kendaraan Staf, Patroli & Servis Pelabuhan (PV / portVehicle)
 * ----------------------------------------------------------------------------
 * Kode QC   : PV
 * Kategori  : kendaraan/port-vehicle
 * Sumber    : 📐 spek/port-vehicle.md (REF-046: Pikap Double Cabin 4×4 5,32 m,
 *                SUV Kantor 4,76 m, Van Shuttle & Ambulans 5,40 m, Road Sweeper
 *                Curah Kering 5,10 m, & Mobil Pemadam Ringan 6,25 m)
 *             👤 Konvensi arah selaras T & FT: +X depan, -X belakang, +Z kanan,
 *                -Z kiri, +Y atas, y = 0 permukaan jalan, origin di tengah.
 * Parameter : vehicleType (pickupPatrol / officeSuv / crewVan / roadSweeper /
 *                fireRescue), bodyColor, roleKit, beaconOn
 * Joint     : steerAngle (-35..+35°), wheelRoll (0..360°), accessOpen (0..1),
 *             workAction (0..1), turretYaw (-120..+120°)
 * Socket    : wheelCenter (truck_lane)
 * ============================================================================ */
import * as THREE from 'three';
import { Asset } from '../../../core/asset.js';
import { paint, paintedPlate } from '../../../core/materials.js';
import { shadowAll } from '../../../core/helpers.js';
import { smooth } from '../../../core/anim.js';
import { buildVehicleChassis } from './chassis.js';
import { buildPickupPatrol, buildOfficeSuv } from './pickup-suv.js';
import { buildCrewVan } from './crew-van.js';
import { buildRoadSweeper } from './sweeper.js';
import { buildFireRescue } from './fire-rescue.js';

const BODY_COLORS = {
  Putih: '#e6eaef',           // 📐 putih operasional patroli / shuttle / ambulans
  'Kuning K3': '#e3a712',     // 📐 kuning keselamatan K3 & road sweeper
  'Perak Kantor': '#adb6c0',  // ❓ perak metalik SUV manajer / tamu OB
  'Abu Gelap': '#3b434e',     // ❓ abu gelap SUV kantor
  'Biru Pelabuhan': '#1f5fa8', // 📐 biru armada teknisi & pelabuhan
  'Merah Pemadam': '#c92a22', // 📐 merah pemadam terminal
};

// Satu sumber kebenaran dimensi jalan raya per tipe kendaraan (R-SCALE-01, 📐 REF-046).
const SPECS = {
  pickupPatrol: {
    label: 'Pikap Double Cabin 4×4',
    totalLength: 5.32,
    bodyW: 1.86,
    wheelR: 0.38,
    tireW: 0.24,
    frontAxleX: 1.62,
    rearAxleX: -1.46,
    chassisX0: -2.42,
    chassisX1: 2.40,
    railYBot: 0.38,
    railYTop: 0.54,
    railZ: 0.36, // +7,9 cm bersih dari ban belok ±35° (R-COLL-03)
    dualRear: false,
  },
  officeSuv: {
    label: 'SUV / MPV Kantor',
    totalLength: 4.76,
    bodyW: 1.84,
    wheelR: 0.36,
    tireW: 0.23,
    frontAxleX: 1.44,
    rearAxleX: -1.34,
    chassisX0: -2.16,
    chassisX1: 2.16,
    railYBot: 0.32,
    railYTop: 0.46,
    railZ: 0.35,
    dualRear: false,
  },
  crewVan: {
    label: 'Minibus / Van Shuttle',
    totalLength: 5.40,
    bodyW: 1.92,
    wheelR: 0.36,
    tireW: 0.23,
    frontAxleX: 1.68,
    rearAxleX: -1.44,
    chassisX0: -2.48,
    chassisX1: 2.48,
    railYBot: 0.32,
    railYTop: 0.48,
    railZ: 0.37,
    dualRear: false,
  },
  roadSweeper: {
    label: 'Road Sweeper Curah Kering',
    totalLength: 5.10,
    bodyW: 1.90,
    wheelR: 0.38,
    tireW: 0.24,
    frontAxleX: 1.36,
    rearAxleX: -1.18,
    chassisX0: -2.36,
    chassisX1: 2.34,
    railYBot: 0.44,
    railYTop: 0.62,
    railZ: 0.36,
    dualRear: false,
  },
  fireRescue: {
    label: 'Mobil Pemadam Ringan',
    totalLength: 6.25,
    bodyW: 2.12,
    wheelR: 0.42,
    tireW: 0.24,
    frontAxleX: 1.98,
    rearAxleX: -1.52,
    chassisX0: -2.92,
    chassisX1: 2.90,
    railYBot: 0.50,
    railYTop: 0.70,
    railZ: 0.39, // +10,6 cm bersih dari ban belok ±35° (R-COLL-03)
    dualRear: true,
  },
};

function sampleKeys(t, keys) {
  const tt = ((t % 1) + 1) % 1;
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i], b = keys[i + 1];
    if (tt >= a[0] && tt <= b[0]) {
      const u = b[0] > a[0] ? smooth((tt - a[0]) / (b[0] - a[0])) : 0;
      return THREE.MathUtils.lerp(a[1], b[1], u);
    }
  }
  return keys[keys.length - 1][1];
}

export default {
  id: 'portVehicle',
  code: 'PV',
  label: 'Kendaraan Staf, Patroli & Servis',
  icon: 'car',
  presets: {
    'Pikap Patroli ISPS / K3 (4×4)': {
      vehicleType: 'pickupPatrol',
      bodyColor: 'Putih',
      roleKit: 'patroli',
      beaconOn: true,
    },
    'Pikap Teknisi Lapangan (4×4)': {
      vehicleType: 'pickupPatrol',
      bodyColor: 'Biru Pelabuhan',
      roleKit: 'teknisi',
      beaconOn: true,
    },
    'SUV Kantor & Tamu (Parkir OB)': {
      vehicleType: 'officeSuv',
      bodyColor: 'Perak Kantor',
      roleKit: 'standar',
      beaconOn: false,
    },
    'SUV Inspeksi Karantina / Surveyor': {
      vehicleType: 'officeSuv',
      bodyColor: 'Putih',
      roleKit: 'patroli',
      beaconOn: true,
    },
    'Van Shuttle Pekerja (Halte PD)': {
      vehicleType: 'crewVan',
      bodyColor: 'Putih',
      roleKit: 'standar',
      beaconOn: true,
    },
    'Ambulans Klinik Pelabuhan': {
      vehicleType: 'crewVan',
      bodyColor: 'Putih',
      roleKit: 'ambulans',
      beaconOn: true,
    },
    'Road Sweeper Penyapu Biji & Debu': {
      vehicleType: 'roadSweeper',
      bodyColor: 'Kuning K3',
      roleKit: 'standar',
      beaconOn: true,
    },
    'Mobil Pemadam Ringan Terminal': {
      vehicleType: 'fireRescue',
      bodyColor: 'Merah Pemadam',
      roleKit: 'standar',
      beaconOn: true,
    },
  },
  params: {
    vehicleType: {
      label: 'Jenis kendaraan',
      value: 'pickupPatrol',
      options: {
        'Pikap Double Cabin 4×4': 'pickupPatrol',
        'SUV / MPV Kantor': 'officeSuv',
        'Minibus / Van Shuttle': 'crewVan',
        'Road Sweeper Curah Kering': 'roadSweeper',
        'Mobil Pemadam Ringan': 'fireRescue',
      },
    },
    bodyColor: {
      label: 'Warna bodi',
      value: 'Putih',
      options: Object.keys(BODY_COLORS),
    },
    roleKit: {
      label: 'Paket perlengkapan',
      value: 'patroli',
      options: {
        Standar: 'standar',
        'Patroli ISPS / K3': 'patroli',
        'Teknisi / Maintenance': 'teknisi',
        'Ambulans K3': 'ambulans',
      },
    },
    beaconOn: { label: 'Lampu strobo menyala', value: true },
  },
  labels: {
    pvWheelSingleTyre: 'Ban kendaraan',
    pvWheelDualTyre: 'Ban ganda belakang pemadam',
    chassisMainRail: 'Rel sasis tangga I-beam',
    pickupCabLower: 'Bodi kabin ganda pikap',
    pickupTailgatePanel: 'Pintu bak belakang pikap',
    rollbarPost: 'Rollbar pengaman bak',
    buggyWhipFlag: 'Bendera tinggi K3 (buggy whip)',
    bedToolChest: 'Kotak perkakas teknisi',
    techLadderRail: 'Tangga lipat teknisi',
    suvLowerBody: 'Bodi SUV kantor',
    suvLiftgateSpoiler: 'Pintu bagasi belakang SUV',
    vanLowerBody: 'Bodi minibus shuttle / ambulans',
    vanSlidingDoorPanel: 'Pintu geser penumpang van',
    slidingDoorTrack: 'Rel pemandu pintu geser',
    vanRoofAcUnit: 'Unit AC atap shuttle',
    sweeperCabLower: 'Kabin panoramik Road Sweeper',
    broomBristleRing: 'Sikat piringan putar sweeper',
    suctionNozzleHood: 'Mulut penyedot bawah sweeper',
    suctionIntakeHose: 'Selang hisap curah sweeper',
    sweeperHopperTank: 'Hopper penampung biji & debu',
    sweeperDumpDoor: 'Pintu buang belakang hopper',
    fireCabLower: 'Kabin truk pemadam ringan',
    firePumpTankBody: 'Bodi tangki & pompa pemadam',
    fireShutterCurtain: 'Pintu roller shutter aluminium',
    fireHoseReel: 'Gulungan selang pemadam',
    fireMonitorGooseneck: 'Meriam air/busa atap',
    fireRearLadderRail: 'Tangga akses atap pemadam',
    lightbarLensLeft: 'Lampu strobo lightbar',
    windshieldGlass: 'Kaca depan berbingkai karet',
  },

  create(p) {
    const type = p.vehicleType in SPECS ? p.vehicleType : 'pickupPatrol';
    const spec = SPECS[type];
    const bodyHex = BODY_COLORS[p.bodyColor] ?? BODY_COLORS.Putih;
    const beaconOn = p.beaconOn !== false;
    const glow = beaconOn ? 0.72 : 0.08;

    const a = new Asset('portVehicle');
    const mats = {
      body: paintedPlate(bodyHex, 0.28),
      cabInterior: new THREE.MeshStandardMaterial({ color: 0x13171e, roughness: 0.94, metalness: 0.05 }),
      glass: new THREE.MeshStandardMaterial({
        color: 0x54748a,
        roughness: 0.10,
        metalness: 0.22,
        transparent: true,
        opacity: 0.48,
      }),
      headlamp: new THREE.MeshStandardMaterial({ color: 0xfff8e2, emissive: 0xffecc0, emissiveIntensity: 1.1, roughness: 0.25 }),
      taillamp: new THREE.MeshStandardMaterial({ color: 0xcc2018, emissive: 0xb81812, emissiveIntensity: 0.85, roughness: 0.28 }),
      amberLight: new THREE.MeshStandardMaterial({ color: 0xf29400, emissive: 0xd97d00, emissiveIntensity: 0.85, roughness: 0.25 }),
      amberStrobe: new THREE.MeshStandardMaterial({ color: 0xf29400, emissive: 0xd97d00, emissiveIntensity: glow, roughness: 0.22 }),
      blueStrobe: new THREE.MeshStandardMaterial({ color: 0x1256e6, emissive: 0x0f4cd8, emissiveIntensity: glow, roughness: 0.22 }),
      redStrobe: new THREE.MeshStandardMaterial({ color: 0xd81818, emissive: 0xc81010, emissiveIntensity: glow, roughness: 0.22 }),
      orangeSafety: paint('#e55d1a', 0.42),
      stripeYellow: paint('#e5b012', 0.38),
      stripeBlue: paint('#1d5aa6', 0.38),
      stripeRed: paint('#cf2720', 0.38),
    };

    // 1. Sasis tangga + gardan + roda kemudi InstancedMesh
    const chassisRig = buildVehicleChassis(a.root, spec);

    // 2. Bodi & modul kerja sesuai tipe kendaraan
    const opts = { roleKit: p.roleKit ?? 'standar', beaconOn };
    let bodyRig;
    if (type === 'pickupPatrol') bodyRig = buildPickupPatrol(a.root, spec, opts, mats);
    else if (type === 'officeSuv') bodyRig = buildOfficeSuv(a.root, spec, opts, mats);
    else if (type === 'crewVan') bodyRig = buildCrewVan(a.root, spec, opts, mats);
    else if (type === 'roadSweeper') bodyRig = buildRoadSweeper(a.root, spec, opts, mats);
    else bodyRig = buildFireRescue(a.root, spec, opts, mats);

    let curSteerRad = 0;
    let curSpinRad = 0;
    const syncWheels = () => chassisRig.syncWheels(curSteerRad, curSpinRad);

    // 3. Daftarkan 5 Joint universal (R-KIN-01)
    a.addJoint('steerAngle', {
      label: 'Sudut kemudi depan',
      group: 'Kemudi & Roda',
      type: 'fn',
      min: -35,
      max: 35,
      value: 0,
      unit: '°',
      apply: (deg) => { curSteerRad = THREE.MathUtils.degToRad(deg); syncWheels(); },
    });
    a.addJoint('wheelRoll', {
      label: 'Putar roda jalan',
      group: 'Kemudi & Roda',
      type: 'fn',
      min: 0,
      max: 360,
      value: 0,
      unit: '°',
      apply: (deg) => { curSpinRad = -THREE.MathUtils.degToRad(deg); syncWheels(); },
    });
    a.addJoint('accessOpen', {
      label: 'Buka pintu / bak / shutter',
      group: 'Operasi & Akses',
      type: 'fn',
      min: 0,
      max: 1,
      value: 0,
      unit: '',
      apply: (v) => bodyRig.applyAccess(v),
      pivots: bodyRig.pivots,
    });
    a.addJoint('workAction', {
      label: 'Aksi kerja (sikat / meriam)',
      group: 'Operasi & Akses',
      type: 'fn',
      min: 0,
      max: 1,
      value: type === 'roadSweeper' ? 1 : 0.35,
      unit: '',
      apply: (v) => bodyRig.applyWork(v),
    });
    a.addJoint('turretYaw', {
      label: 'Putar meriam / sikat',
      group: 'Operasi & Akses',
      type: 'fn',
      min: -120,
      max: 120,
      value: 0,
      unit: '°',
      apply: (deg) => bodyRig.applyTurret(deg),
    });

    // 4. Socket jalur jalan & parkir (type: 'truck_lane' sesuai model-domain.md)
    a.addSocket('wheelCenter', a.root, 0, 0, 0, { type: 'truck_lane' });

    // 5. Demo looping deterministik (R-DET-01, R-KIN-02)
    a.demo = (t) => {
      const steer = sampleKeys(t, [[0, 0], [0.18, 22], [0.36, -20], [0.52, 0], [1, 0]]);
      const roll = (t * 720) % 360;
      const access = sampleKeys(t, [[0, 0], [0.50, 0], [0.68, 1], [0.84, 1], [0.96, 0], [1, 0]]);
      const work = type === 'roadSweeper'
        ? sampleKeys(t, [[0, 1], [0.46, 1], [0.54, 0], [0.92, 0], [1, 1]])
        : sampleKeys(t, [[0, 0.2], [0.30, 0.85], [0.65, 0.35], [1, 0.2]]);
      const turret = type === 'roadSweeper'
        ? ((t * 240) % 240) - 120
        : sampleKeys(t, [[0, 0], [0.25, 70], [0.55, -70], [0.85, 0], [1, 0]]);
      a.set('steerAngle', steer);
      a.set('wheelRoll', roll);
      a.set('accessOpen', access);
      a.set('workAction', work);
      a.set('turretYaw', turret);
    };

    shadowAll(a.root);
    a.focus = a.root;
    return a;
  },
};
