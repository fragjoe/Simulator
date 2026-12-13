/* ============================================================================
 * KARTU ASET — Lubang Bongkar Truk / Pit Terima Truk Curah (Receiving Pit)
 * ----------------------------------------------------------------------------
 * Kode QC   : RP
 * Kategori  : angkut/receiving-pit
 * Sumber    : 📐 REF-026 standar drive-over grain receiving pit komersial
 *                (GSI / Sukup / Brock): kisi baja tahan beban gandar 20–25 t,
 *                corong bunker bawah tanah 48°, konveyor penarik miring ke -Z
 *                menuju elevasi y = 1,20 m (selaras E.bootIn & V.feedIn),
 *                kanopi drive-through tinggi bebas 5,40 m & lebar bersih 6,20 m.
 *             👤 Konvensi arah proyek: +X arah truk melaju, +Y atas, -Z sisi
 *                silo (keluar konveyor), +Z sisi kontrol operator, y = 0 permukaan
 *                apron & kisi, titik nol (0, 0, 0) pusat lubang kisi.
 *             ❓ Warna selubung abu baja #8b939c (selaras V/E/X), tirai strip PVC
 *                di ujung kanopi, dan arah keluar konveyor tetap ke -Z.
 * Parameter : grateLength (4,2..10,0 m), hasCanopy (true/false), pitDepth (2,0..3,4 m)
 * Joint     : pitGate (0..1), takeawaySpeed (0..1), entryLight (0..1), dustHood (0..1)
 * Socket    : truckEntry, truckStop, truckExit (truck_lane),
 *             pitIntake (grain_intake), conveyorOut (conveyor_link, y = 1,20 m)
 * Pakai ulang: createAnchorBolt (fasteners.js)
 * ============================================================================ */
import * as THREE from 'three';
import { Asset } from '../../../core/asset.js';
import { M, paint, paintedPlate } from '../../../core/materials.js';
import { shadowAll, mergeStaticByMaterial } from '../../../core/helpers.js';
import { seg } from '../../../core/anim.js';
import { buildPit } from './pit.js';
import { buildTakeaway } from './takeaway.js';
import { buildCanopyAndControls } from './canopy.js';

function makeSpec(p) {
  const grateLength = Number(p.grateLength ?? 8.4);
  const pitDepth = Number(p.pitDepth ?? 2.8);
  const hasCanopy = Boolean(p.hasCanopy ?? true);

  // Turunan sesuai spek/receiving-pit.md §2 & §6
  const apronLength = grateLength <= 4.2
    ? 12.0
    : Math.max(12.0, +(grateLength + 9.6).toFixed(2));
  const laneWidth = 4.40;  // 📐 truk 2,50 m + 0,95 m/sisi
  const grateWidth = 3.00; // 📐 lebar bukaan kisi standar
  const apronWidth = 7.20; // 📐 memuat jalur 4,40 m + curb + pondasi tiang kanopi ±3,24 m (+margin 13 cm/sisi)
  const apronT = 0.30;     // 📐 tebal pelat beton apron

  // Jarak Z ujung keluar konveyor: 8,50 m (pitDepth 2,8 m) dan 7,60 m (pitDepth 2,2 m)
  const takeawayOutZ = +THREE.MathUtils.clamp(7.60 + (pitDepth - 2.20) * 1.50, 7.60, 8.80).toFixed(2);

  // Kanopi drive-through
  const canopyClearW = 6.20; // 📐 lebar bersih antar tiang
  const canopyClearH = 5.40; // 📐 tinggi bebas truk
  const canopyLength = +Math.min(apronLength - 1.6, grateLength + 4.8).toFixed(2);
  const portalCount = Math.max(4, Math.min(6, Math.round(canopyLength / 3.2) + 1));

  return {
    grateLength,
    grateWidth,
    pitDepth,
    hasCanopy,
    apronLength,
    apronWidth,
    apronT,
    laneWidth,
    troughW: 0.65,
    troughH: 0.55,
    takeawayOutZ,
    canopyClearW,
    canopyClearH,
    canopyLength,
    portalCount,
  };
}

function makeMaterials() {
  const pvcClear = new THREE.MeshStandardMaterial({
    color: 0xd9e6ee,
    roughness: 0.18,
    metalness: 0.05,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });
  pvcClear.userData.noMerge = true;

  const pvcYellow = new THREE.MeshStandardMaterial({
    color: 0xe2b21c,
    roughness: 0.24,
    metalness: 0.05,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  });
  pvcYellow.userData.noMerge = true;

  const dustFlow = new THREE.MeshStandardMaterial({
    color: 0xcfd9e0,
    emissive: 0x8ea4b5,
    emissiveIntensity: 0.35,
    roughness: 0.6,
    transparent: true,
    opacity: 0.38,
    depthWrite: false,
  });
  dustFlow.userData.noMerge = true;

  const grain = new THREE.MeshStandardMaterial({
    color: 0xd4a94e,
    roughness: 0.82,
    metalness: 0.0,
  });
  grain.userData.noMerge = true;

  return {
    concrete: M.concrete,
    bunker: new THREE.MeshStandardMaterial({ color: 0x1c2024, roughness: 0.85, metalness: 0.12 }),
    pitFloor: new THREE.MeshStandardMaterial({ color: 0x2e3338, roughness: 0.72, metalness: 0.35 }),
    grateSteel: paint('#383e45', 0.58),
    grateBar: M.darkSteel,
    baffleRubber: M.rubber,
    cladding: paintedPlate('#8b939c', 0.46), // ❓ selaras V/E/X
    claddingDark: paint('#6e7680', 0.50),
    frame: paint('#3f464e', 0.50),           // 📐 selaras X
    dustHood: paintedPlate('#5c646d', 0.48),
    motor: paint('#264c73', 0.42),
    steel: M.steel,
    safetyYel: paint('#e2b21c', 0.48),       // 📐 kuning keselamatan
    safetyRed: paint('#c4281c', 0.38),
    safetyGrn: paint('#1e8a3e', 0.38),
    pvcClear,
    pvcYellow,
    dustFlow,
    grain,
  };
}

export default {
  id: 'receivingPit',
  code: 'RP',
  label: 'Lubang Bongkar Truk (Receiving Pit)',
  icon: 'inbox',
  presets: {
    'Standar + Kanopi': {
      grateLength: 8.4, hasCanopy: true, pitDepth: 2.8,
    },
    'Terbuka (Tanpa Kanopi)': {
      grateLength: 8.4, hasCanopy: false, pitDepth: 2.8,
    },
    'Ringkas 4,2 m': {
      grateLength: 4.2, hasCanopy: true, pitDepth: 2.2,
    },
  },
  params: {
    grateLength: { label: 'Panjang kisi (m)', value: 8.4, min: 4.2, max: 10.0, step: 0.6 },
    hasCanopy: { label: 'Kanopi anti-hujan', value: true },
    pitDepth: { label: 'Kedalaman bunker (m)', value: 2.8, min: 2.0, max: 3.4, step: 0.2 },
  },
  labels: {
    apronSlab: 'Pelat beton apron',
    drainTrench: 'Parit drainase apron',
    wheelCurb: 'Tanggul pemandu roda',
    wheelCurbStripe: 'Garis kuning pemandu roda',
    pitBunker: 'Corong bunker bawah tanah',
    pitCollarWall: 'Dinding kerah bunker',
    pitHopperWall: 'Dinding miring bunker 48°',
    pitFloor: 'Palung dasar bunker',
    pitTroughWall: 'Dinding palung dasar',
    grateFrame: 'Bingkai siku baja kisi',
    grateBeam: 'Balok I penopang kisi',
    grateBar: 'Bilah kisi baja berat',
    grateTieBar: 'Batang pengikat kisi',
    pitBaffle: 'Sirip penutup anti-debu',
    pitBaffleBlade: 'Daun sirip anti-debu',
    pitBaffleShaft: 'Poros engsel sirip',
    takeawayHousing: 'Saluran konveyor penarik',
    takeawayCover: 'Tutup atas konveyor',
    takeawayFlange: 'Flens pengaku konveyor',
    takeawayBoot: 'Kotak boot ekor konveyor',
    takeawayHead: 'Kotak kepala konveyor',
    takeawayChute: 'Corong jatuh keluar',
    takeawayOutletFlange: 'Flens keluar konveyor (y=1,20 m)',
    takeawaySupport: 'Tiang penyangga konveyor',
    takeawaySupportBase: 'Pelat dasar penyangga',
    takeawaySupportBeam: 'Balok dudukan konveyor',
    takeawaySupportBrace: 'Pengaku penyangga',
    takeawayMotor: 'Motor penggerak konveyor',
    takeawayGearbox: 'Gearbox konveyor',
    takeawayChainGuard: 'Pelindung rantai penggerak',
    takeawayPulley: 'Puli indikator konveyor',
    takeawayGrainStream: 'Aliran biji keluar',
    canopyColumn: 'Tiang H-beam kanopi',
    canopyBasePlate: 'Pelat dasar tiang kanopi',
    canopyRafter: 'Kuda-kuda atap kanopi',
    canopyTieBeam: 'Balok pengikat kanopi',
    canopyRoof: 'Atap pelana kanopi 15°',
    canopyRidgeCap: 'Nok puncak atap kanopi',
    canopyGutter: 'Talang atap kanopi',
    canopyCladding: 'Dinding samping kanopi',
    canopyGable: 'Dinding segitiga ujung kanopi',
    stripCurtain: 'Tirai strip PVC ujung kanopi',
    dustHood: 'Kap aspirasi debu',
    dustDuct: 'Pipa hisap aspirasi debu',
    dustCollectorBody: 'Tabung kolektor debu',
    dustFanPivot: 'Kipas hisap kolektor debu',
    dustSuctionFlow: 'Indikator hisap debu',
    safetyBollard: 'Bollard pelindung kuning',
    signalLightHousing: 'Rumah lampu isyarat jalur',
    signalLightRed: 'Lampu isyarat merah',
    signalLightGreen: 'Lampu isyarat hijau',
    controlBox: 'Panel tombol kontrol operator',
  },

  create(p) {
    const spec = makeSpec(p);
    const a = new Asset('receivingPit');
    const R = a.root;
    const mats = makeMaterials();

    // 1. Pondasi apron, bunker 48°, kisi baja & sirip anti-debu (R-ORDER-01)
    const pit = buildPit(R, spec, mats);
    // 2. Konveyor penarik miring keluar (-Z) ke y = 1,20 m
    const takeaway = buildTakeaway(R, spec, mats);
    // 3. Kanopi drive-through, kap debu, bollard, lampu isyarat & panel kontrol
    const canopy = buildCanopyAndControls(R, spec, mats);

    // Gabung mesh statis per material (R-PERF-01, identitas terjaga di mergedParts)
    mergeStaticByMaterial(pit.staticGroup, 'pitStructure', { recursive: true });
    mergeStaticByMaterial(takeaway.staticGroup, 'takeawayAssembly', { recursive: true });
    mergeStaticByMaterial(canopy.staticGroup, 'canopyAndControls', { recursive: true });

    // ---------- Joint (R-KIN-01) ----------
    a.addJoint('pitGate', {
      label: 'Sirip penutup / anti-debu kisi',
      group: 'Lubang Bongkar',
      type: 'fn',
      min: 0,
      max: 1,
      value: 0,
      unit: '',
      pivots: pit.bafflePivots.map((obj) => ({ obj, axis: 'x', sign: 1 })),
      apply: (v) => pit.setPitGate(v),
    });

    a.addJoint('takeawaySpeed', {
      label: 'Aliran konveyor penarik',
      group: 'Konveyor Penarik',
      type: 'fn',
      min: 0,
      max: 1,
      value: 0,
      unit: '',
      pivots: [{ obj: takeaway.pulleyPivot, axis: 'x', sign: 1 }],
      apply: (v) => takeaway.setTakeawaySpeed(v),
    });

    a.addJoint('entryLight', {
      label: 'Lampu isyarat jalur (0 merah, 1 hijau)',
      group: 'Pemandu Truk',
      type: 'fn',
      min: 0,
      max: 1,
      value: 1,
      unit: '',
      apply: (v) => canopy.guidance.setEntryLight(v),
    });

    a.addJoint('dustHood', {
      label: 'Aspirasi debu aktif',
      group: 'Aspirasi Debu',
      type: 'fn',
      min: 0,
      max: 1,
      value: 0,
      unit: '',
      pivots: [{ obj: canopy.dust.fanPivot, axis: 'y', sign: 1 }],
      apply: (v) => canopy.dust.setDustHood(v),
    });

    // Pembaruan putaran puli & kipas kontinu di viewer saat joint aktif
    a.onUpdate((_time, dt) => {
      takeaway.tick(dt);
      canopy.dust.tick(dt);
    });

    // ---------- Socket (spek/receiving-pit.md §8) ----------
    a.addSocket('truckEntry', R, -spec.apronLength / 2, 0, 0, { type: 'truck_lane' });
    a.addSocket('truckStop', R, 0, 0, 0, { type: 'truck_lane' });
    a.addSocket('truckExit', R, spec.apronLength / 2, 0, 0, { type: 'truck_lane' });
    a.addSocket('pitIntake', R, 0, 0, 0, { type: 'grain_intake' });
    a.addSocket('conveyorOut', R, 0, 1.20, -spec.takeawayOutZ, { type: 'conveyor_link' });

    // ---------- demo(t) 8 detik (spek/receiving-pit.md §7) ----------
    a.demoDuration = 8;
    a.demo = (t) => {
      // 0..0,15 hijau → 0,15..0,88 merah (bongkar) → 0,88..1,00 hijau kembali
      a.set('entryLight', (t < 0.15 || t >= 0.88) ? 1 : 0);
      // dustHood & pitGate buka 0,15..0,30, tutup 0,75..0,88
      const openPhase = seg(t, 0.15, 0.30) * (1 - seg(t, 0.75, 0.88));
      a.set('dustHood', openPhase);
      a.set('pitGate', openPhase);
      // takeawaySpeed aktif 0,30..0,75
      const flowPhase = seg(t, 0.30, 0.38) * (1 - seg(t, 0.68, 0.76));
      a.set('takeawaySpeed', flowPhase);
    };

    a.qcMetrics = { spec, pit, takeaway, canopy };
    a.info = {
      length: spec.apronLength,
      width: +(spec.apronWidth / 2 + spec.takeawayOutZ + 0.5).toFixed(2),
      height: spec.hasCanopy ? 6.40 : 3.40,
    };
    a.views = {
      'Serong ¾ Masuk (-X/+Z)': { cam: [-16, 7.5, 13], target: [0, 1.8, -1.0] },
      'Tampak Atas (Kisi & Bunker)': { cam: [0, 14, 0.01], target: [0, -0.5, 0] },
      'Sisi Konveyor Keluar (-Z)': { cam: [7, 4.5, -(spec.takeawayOutZ + 6)], target: [0, 0.8, -3.5] },
      'Detail Bunker Bawah': { cam: [9, -0.6, 8], target: [0, -1.4, 0] },
    };

    shadowAll(R);
    return a;
  },
};
