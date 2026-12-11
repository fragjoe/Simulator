/* ============================================================================
 * KARTU ASET — Pelampung Alur Navigasi (IALA Navigation Buoy)
 * ----------------------------------------------------------------------------
 * Kode QC   : NB
 * Kategori  : tambat/nav-buoy
 * Sumber    : 📐 REF-035 Standar IALA Maritime Buoyage System Region A/B &
 *                kelas pelampung alur pelabuhan Ø 2,60–3,00 m (Sealite SL-B2600 /
 *                Pharos Marine Class 2–3)
 *             👤 Konvensi perairan: y = 0 MSL (showSea: true), +Y atas, -Y bawah air
 *             ❓ Default Region A (Indonesia), kedalaman rantai jangkar 10–12 m
 * Parameter : buoyType, ialaRegion, buoyCode, showSinker, showSea
 * Joint     : beaconOn (0..1), waveBob (0..1), buoyYaw (-180..+180°),
 *             chainDepth (4..18 m), tide (laut)
 * Socket    : waterlineCenter (sea_mooring), mooringEye (anchor_chain)
 * ============================================================================ */
import * as THREE from 'three';
import { Asset } from '../../../core/asset.js';
import { paint, paintedPlate } from '../../../core/materials.js';
import { shadowAll } from '../../../core/helpers.js';
import { addSea } from '../../../komponen/sea.js';
import { buildHull, buoyWaterCutout } from './hull.js';
import { buildTower } from './tower.js';
import { buildMooring } from './mooring.js';

const DEG = Math.PI / 180;

// Palet warna IALA resmi (📐 spek §5)
const IALA_GREEN = '#1b7a3d';
const IALA_RED = '#c82828';
const IALA_WHITE = '#eef1f4';

const BEACON_COLORS = {
  green: { hex: 0x00e676, lens: 0x22c55e },
  red: { hex: 0xff3b30, lens: 0xef4444 },
  white: { hex: 0xfff8e7, lens: 0xfef9c3 },
};

// Turunkan seluruh dimensi & skema IALA dari kombinasi jenis pelampung + Region A/B.
function resolveSpec(p) {
  const buoyType = p.buoyType ?? 'Lateral Kanan';
  const region = p.ialaRegion ?? 'Region A';
  const isSafe = buoyType === 'Perairan Aman';
  const isStarboard = buoyType === 'Lateral Kanan';

  let primaryHex, secondaryHex, topmarkHex, topmarkShape, beaconKey, rhythm;
  let daymarkBg, daymarkFg;

  if (isSafe) {
    primaryHex = IALA_RED;
    secondaryHex = IALA_WHITE;
    topmarkHex = IALA_RED;
    topmarkShape = 'sphere';
    beaconKey = 'white';
    rhythm = 'iso'; // Iso.W 4s
    daymarkBg = IALA_WHITE;
    daymarkFg = IALA_RED;
  } else {
    // IALA Region A: Kanan (Starboard) = Hijau Kerucut, Kiri (Port) = Merah Kaleng.
    // IALA Region B: Warna ditukar (Kanan = Merah Kerucut, Kiri = Hijau Kaleng), bentuk tetap.
    const isGreen = (isStarboard && region === 'Region A') || (!isStarboard && region === 'Region B');
    primaryHex = isGreen ? IALA_GREEN : IALA_RED;
    secondaryHex = primaryHex;
    topmarkHex = primaryHex;
    topmarkShape = isStarboard ? 'cone' : 'can';
    beaconKey = isGreen ? 'green' : 'red';
    rhythm = 'flash'; // Fl.G 4s / Fl.R 4s
    daymarkBg = primaryHex;
    daymarkFg = IALA_WHITE;
  }

  const hullDiameter = isSafe ? 3.0 : 2.6;
  const hullRadius = hullDiameter / 2;
  const freeboard = isSafe ? 1.35 : 1.15;
  const draft = isSafe ? 2.1 : 1.85;
  const platformY = isSafe ? 4.38 : 3.88;
  const focalPlaneY = isSafe ? 4.8 : 4.2;
  const topmarkTopY = isSafe ? 5.55 : 4.85;
  const defaultChainDepth = isSafe ? 12.0 : 10.0;

  return {
    buoyType,
    region,
    buoyCode: p.buoyCode ?? (isSafe ? 'A' : isStarboard ? '1' : '2'),
    striped: isSafe,
    primaryHex,
    secondaryHex,
    topmarkHex,
    topmarkShape,
    beacon: BEACON_COLORS[beaconKey],
    rhythm,
    daymarkBg,
    daymarkFg,
    hullDiameter,
    hullRadius,
    skirtRadius: isSafe ? 0.42 : 0.36,
    freeboard,
    draft,
    towerBaseY: freeboard + 0.05,
    towerBaseR: +(hullRadius * 0.67).toFixed(3),
    towerTopR: isSafe ? 0.48 : 0.44,
    platformY,
    focalPlaneY,
    topmarkTopY,
    defaultChainDepth,
  };
}

export default {
  id: 'navBuoy',
  code: 'NB',
  label: 'Pelampung Alur Navigasi',
  icon: 'buoy',
  presets: {
    'Lateral Kanan (Hijau Kerucut)': {
      buoyType: 'Lateral Kanan',
      ialaRegion: 'Region A',
      buoyCode: '1',
      showSinker: true,
      showSea: true,
    },
    'Lateral Kiri (Merah Kaleng)': {
      buoyType: 'Lateral Kiri',
      ialaRegion: 'Region A',
      buoyCode: '2',
      showSinker: true,
      showSea: true,
    },
    'Perairan Aman (Merah-Putih Bola)': {
      buoyType: 'Perairan Aman',
      ialaRegion: 'Region A',
      buoyCode: 'A',
      showSinker: true,
      showSea: true,
    },
  },
  params: {
    buoyType: {
      label: 'Jenis pelampung IALA',
      value: 'Lateral Kanan',
      options: ['Lateral Kanan', 'Lateral Kiri', 'Perairan Aman'],
    },
    ialaRegion: {
      label: 'Wilayah IALA',
      value: 'Region A',
      options: ['Region A', 'Region B'],
    },
    buoyCode: {
      label: 'Nomor alur',
      value: '1',
      options: ['1', '2', 'A'],
    },
    showSinker: { label: 'Tampilkan blok pemberat dasar', value: true },
    showSea: { label: 'Tampilkan permukaan air', value: true },
  },
  labels: {
    pontoonHull: 'Badan ponton terapung',
    fenderRing: 'Cincin fender karet garis air',
    submergedSkirt: 'Tabung pemberat bawah air',
    mooringPadeye: 'Mata tambat bawah air',
    pontoonDeck: 'Dek servis ponton',
    batteryHatch: 'Tutup palka baterai',
    liftingLug: 'Mata angkat perawatan',
    latticeTower: 'Menara kisi baja 4 kaki',
    accessLadder: 'Tangga panjat servis',
    servicePlatform: 'Platform servis puncak',
    platformRailing: 'Pagar platform puncak',
    daymarkPlate: 'Pelat nomor identifikasi alur',
    radarReflector: 'Reflektor radar oktahedral',
    solarPanels: '3 panel surya miring 30°',
    beaconLantern: 'Lampu suar LED Fresnel',
    topmark: 'Tanda puncak IALA',
    mooringChain: 'Rantai jangkar catenary',
    sinkerBlock: 'Blok pemberat beton dasar',
    seaWater: 'Permukaan air laut',
    seaBed: 'Dasar perairan',
  },

  create(p) {
    const a = new Asset('navBuoy');
    const spec = resolveSpec(p);
    const showSinker = p.showSinker !== false;
    a.spec = spec;

    const mats = {
      ialaPrimary: paintedPlate(spec.primaryHex, 0.40),
      ialaSecondary: paintedPlate(spec.secondaryHex, 0.42),
      topmarkMat: paint(spec.topmarkHex, 0.38),
      antifouling: paintedPlate('#7c2a22', 0.68),
      aluminum: new THREE.MeshStandardMaterial({ color: 0xcfd6de, roughness: 0.22, metalness: 0.90 }),
      solarCell: new THREE.MeshStandardMaterial({ color: 0x16263d, roughness: 0.28, metalness: 0.35 }),
      beaconCore: new THREE.MeshStandardMaterial({
        color: spec.beacon.hex,
        emissive: spec.beacon.hex,
        emissiveIntensity: 3.0,
        roughness: 0.15,
      }),
      beaconLens: new THREE.MeshStandardMaterial({
        color: spec.beacon.lens,
        emissive: spec.beacon.hex,
        emissiveIntensity: 0.6,
        roughness: 0.12,
        metalness: 0.05,
        transparent: true,
        opacity: 0.58,
      }),
      beaconGlow: new THREE.MeshBasicMaterial({
        color: spec.beacon.hex,
        transparent: true,
        opacity: 0.35,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    };

    // Hierarki badan pelampung: bobGroup (oleng X/Z & heave Y) -> yawGroup (putar Y).
    const bobGroup = new THREE.Group();
    bobGroup.name = 'buoyBobPivot';
    const yawGroup = new THREE.Group();
    yawGroup.name = 'buoyYawPivot';
    bobGroup.add(yawGroup);
    a.root.add(bobGroup);

    const hull = buildHull(spec, mats);
    const tower = buildTower(spec, mats);
    yawGroup.add(hull.group, tower.group);

    // Rantai jangkar & blok pemberat di ruang tegak a.root (Box3 cepat = presisi).
    const mooring = buildMooring(spec, { showSinker });
    a.root.add(mooring.group);

    // Permukaan air laut + lubang ponton R-WATER-01.
    let sea = null;
    if (p.showSea !== false) {
      sea = addSea(a, {
        seabed: -spec.defaultChainDepth,
        radius: 120,
        waveSpeed: 1.2,
        waveAmp: 0.04,
        cutoutHole: buoyWaterCutout(spec),
      });
    }
    a.hideGround = true;

    // --- 2 Socket Bertipe (spek §8) ---
    a.addSocket('waterlineCenter', yawGroup, 0, 0, 0, { type: 'sea_mooring' });
    a.addSocket('mooringEye', yawGroup, 0, -spec.draft, 0, { type: 'anchor_chain' });

    // Helper sinkronisasi rantai terhadap posisi mooringEye & kedalaman saat ini.
    let wavePhase = 0.35 * Math.PI; // fase statis deterministik saat slider waveBob digeser manual
    let curChainDepth = spec.defaultChainDepth;
    const eyeLocal = new THREE.Vector3();

    function syncMooring() {
      a.root.updateMatrixWorld(true);
      eyeLocal.set(0, -spec.draft, 0);
      yawGroup.localToWorld(eyeLocal);
      a.root.worldToLocal(eyeLocal);
      mooring.updateChain(eyeLocal, curChainDepth);
      if (sea) sea.bed.position.y = -curChainDepth;
    }

    function applyWaveBob(amp, phase = wavePhase) {
      const roll = 12 * DEG * amp * Math.sin(phase);
      const pitch = 9 * DEG * amp * Math.cos(phase);
      const heave = 0.25 * amp * Math.sin(phase);
      bobGroup.rotation.set(pitch, 0, roll);
      bobGroup.position.set(0, heave, 0);
      syncMooring();
    }

    // --- 4 Joint Utama (spek §7) ---
    a.addJoint('beaconOn', {
      label: 'Lampu suar berkedip',
      group: 'Navigasi & Suar',
      type: 'fn',
      min: 0,
      max: 1,
      value: 1,
      unit: '',
      apply: (v) => tower.setBeaconIntensity(v),
    });

    a.addJoint('waveBob', {
      label: 'Oleng & naik-turun gelombang',
      group: 'Gerak Air',
      type: 'fn',
      min: 0,
      max: 1,
      value: 0,
      unit: '',
      apply: (v) => applyWaveBob(v, wavePhase),
      pivots: [{ obj: bobGroup, axis: 'z', sign: 1 }],
    });

    a.addJoint('buoyYaw', {
      label: 'Arah hadap pelampung',
      group: 'Gerak Air',
      type: 'rot',
      axis: 'y',
      obj: yawGroup,
      min: -180,
      max: 180,
      value: 0,
      unit: '°',
    });

    a.addJoint('chainDepth', {
      label: 'Kedalaman rantai jangkar',
      group: 'Tambat Dasar',
      type: 'fn',
      min: 4,
      max: 18,
      value: spec.defaultChainDepth,
      unit: 'm',
      apply: (v) => {
        curChainDepth = v;
        syncMooring();
      },
    });

    // --- Demo Looping 4 detik (spek §7: oleng gelombang + irama kedip IALA) ---
    a.demoDuration = 4;
    a.demo = (t) => {
      const tt = ((t % 1) + 1) % 1;
      wavePhase = tt * Math.PI * 2;
      a.set('waveBob', 0.6);

      // Irama kedip IALA 4 detik (t = 0 & t = 1 identik agar seamless loop).
      let flash = 0;
      if (spec.rhythm === 'iso') {
        // Iso.W 4s: 2 detik nyala (t = 0.05..0.55), 2 detik padam
        if (tt >= 0.05 && tt <= 0.55) {
          const edge = Math.min(tt - 0.05, 0.55 - tt);
          flash = Math.min(1, edge / 0.03);
        }
      } else {
        // Fl.G 4s / Fl.R 4s: 0.5 detik nyala tajam (t = 0.06..0.185)
        if (tt >= 0.06 && tt <= 0.185) {
          const edge = Math.min(tt - 0.06, 0.185 - tt);
          flash = Math.min(1, edge / 0.02);
        }
      }
      a.set('beaconOn', flash);
    };

    a.focus = new THREE.Box3(
      new THREE.Vector3(-spec.hullRadius - 0.4, -spec.draft - 0.6, -spec.hullRadius - 0.4),
      new THREE.Vector3(spec.hullRadius + 0.4, spec.topmarkTopY + 0.3, spec.hullRadius + 0.4)
    );
    a.info = {
      length: +spec.hullDiameter.toFixed(2),
      width: +spec.hullDiameter.toFixed(2),
      height: +spec.topmarkTopY.toFixed(2),
    };
    a.views = {
      'Serong ¾ Atas Air': { cam: [5.5, 4.2, 6.2], target: [0, 2.0, 0] },
      'Detail Puncak, Panel & Suar': { cam: [2.8, 4.8, 3.0], target: [0, 4.1, 0] },
      'Bawah Air (Skirt & Rantai)': { cam: [7.5, -3.8, 7.5], target: [0.4, -4.5, 0.2] },
    };

    shadowAll(a.root);
    return a;
  },
};
