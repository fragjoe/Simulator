/* ============================================================================
 * KARTU ASET — Pos Uji Sampel Truk / Alat Sampel Biji Truk (Grain Probe)
 * ----------------------------------------------------------------------------
 * Kode QC   : GP
 * Kategori  : alat/grain-probe
 * Sumber    : 📐 REF-028 datasheet Gamet Apollo / JaHam & InterSystems
 *                hydraulic pedestal truck grain probe (tiang kolom baja
 *                4,6–5,0 m, boom kantilever teleskopik berputar ±75–80°,
 *                tabung probe vakum stainless Ø 65 mm × 2,15–2,30 m,
 *                selang vakum fleksibel, unit tenaga hidrolik, siklon sampel)
 *             👤 Konvensi arah proyek (+X arah laju truk selaras T & W, +Y atas,
 *                +Z boom menjulur ke jalur truk, -Z unit hidrolik & pos grading;
 *                origin (0,0,0) di pusat pondasi kolom pada y = 0)
 *             ❓ Pos grading prefab 2,4 × 2,4 × 2,6 m di sisi -Z dan pilihan warna
 * Parameter : preset (standar / tiangSaja / ganda), hasBooth (boolean),
 *             brandColor (Biru (Gamet) / Kuning (InterSystems) / Merah)
 * Joint     : boomSlew (-75..+75° / -80..+80°), trolleyReach (1.8..4.4 / 5.2 m),
 *             probePlunge (-2.4..0 / -2.6..0 m), signalLight (0..1)
 * Socket    : truckLane (truck_lane), samplePoint (grain_intake, dinamis)
 * Pakai ulang: createAnchorBolt (fasteners.js), submodul mast.js, boom.js, booth.js
 * ============================================================================ */
import * as THREE from 'three';
import { Asset } from '../../../core/asset.js';
import { paint } from '../../../core/materials.js';
import { shadowAll } from '../../../core/helpers.js';
import { lerp, seg } from '../../../core/anim.js';
import { buildMast } from './mast.js';
import { buildBoom } from './boom.js';
import { buildBooth } from './booth.js';

const PRESET_SPECS = {
  standar: {
    mastHeight: 4.60,   // 📐 Gamet Apollo / InterSystems standar
    boomClearY: 4.40,   // 📐 lega di atas truk T (3,52 m)
    reachMin: 1.80,     // 📐 jangkauan minimum
    reachMax: 4.40,     // 📐 jangkauan maksimum (12–16 ft)
    slewMax: 75,        // 📐 sudut putar operasional ±75°
    probeLength: 2.15,  // 📐 tabung probe standar 7 ft (Ø 65 mm)
    plungeStroke: 2.40, // 📐 langkah tusuk mencapai dasar bak
    laneOffsetZ: 3.20,  // 📐 sumbu jalur truk T
  },
  tiangSaja: {
    mastHeight: 4.60,
    boomClearY: 4.40,
    reachMin: 1.80,
    reachMax: 4.40,
    slewMax: 75,
    probeLength: 2.15,
    plungeStroke: 2.40,
    laneOffsetZ: 3.20,
  },
  ganda: {
    mastHeight: 5.00,   // 📐 varian jangkauan panjang 5,2 m
    boomClearY: 4.80,
    reachMin: 1.80,
    reachMax: 5.20,
    slewMax: 80,
    probeLength: 2.30,
    plungeStroke: 2.60,
    laneOffsetZ: 3.40,
  },
};

const BRAND_COLORS = {
  'Biru (Gamet)': '#1e5aa8',         // 📐 biru industri Gamet Apollo
  'Kuning (InterSystems)': '#e2b21c', // 📐 kuning keselamatan InterSystems
  Merah: '#c43428',                  // ❓ varian merah terminal
};

export default {
  id: 'grainProbe',
  code: 'GP',
  icon: 'crosshair',
  label: 'Pos Uji Sampel Truk (Grain Probe)',
  presets: {
    standar: { preset: 'standar', hasBooth: true, brandColor: 'Biru (Gamet)' },
    tiangSaja: { preset: 'tiangSaja', hasBooth: false, brandColor: 'Biru (Gamet)' },
    ganda: { preset: 'ganda', hasBooth: true, brandColor: 'Kuning (InterSystems)' },
  },
  params: {
    preset: { label: 'Preset alat sampel', value: 'standar', options: Object.keys(PRESET_SPECS) },
    hasBooth: { label: 'Pos grading sampel', value: true },
    brandColor: { label: 'Warna utama', value: 'Biru (Gamet)', options: Object.keys(BRAND_COLORS) },
  },
  labels: {
    grainProbe: 'Pos Uji Sampel Truk',
    mastAssembly: 'Tiang Kolom & Pondasi',
    mastPedestal: 'Pondasi Beton',
    basePlate: 'Pelat Dasar',
    baseGusset: 'Sirip Penguat Dasar',
    anchorBolt: 'Baut Angkur',
    guardBollard: 'Bollard Pelindung Tiang',
    mastColumn: 'Tiang Kolom Utama',
    hydPowerPack: 'Unit Tenaga Hidrolik',
    vacuumPipe: 'Pipa Hisap Vakum',
    signalHousing: 'Rumah Lampu Isyarat',
    signalRedLens: 'Lampu Isyarat Merah',
    signalGreenLens: 'Lampu Isyarat Hijau',
    stopSign: 'Rambu Ambil Sampel',
    slewTurret: 'Kepala Putar',
    boomOuter: 'Boom Luar',
    boomInner: 'Boom Teleskopik',
    probeCarriage: 'Kereta Probe',
    probeSpear: 'Tabung Probe Vakum',
    vacuumHose: 'Selang Vakum Fleksibel',
    gradingBooth: 'Pos Grading Sampel',
    sampleCyclone: 'Siklon Pengumpul Sampel',
    pneumaticTube: 'Pipa Pneumatik Sampel',
  },

  create(p) {
    const a = new Asset('grainProbe');
    const R = a.root;

    const presetKey = PRESET_SPECS[p.preset] ? p.preset : 'standar';
    const spec = PRESET_SPECS[presetKey];
    const hasBooth = p.hasBooth !== undefined ? Boolean(p.hasBooth) : presetKey !== 'tiangSaja';
    const primaryHex = BRAND_COLORS[p.brandColor] ?? BRAND_COLORS['Biru (Gamet)'];

    const primaryMat = paint(primaryHex, 0.44);
    const stainlessMat = new THREE.MeshStandardMaterial({
      color: 0xd4dade,
      roughness: 0.24,
      metalness: 0.88,
    });
    const mats = { primaryMat, stainlessMat };

    // 1. Tiang kolom, pondasi, 4 bollard, unit hidrolik, pipa vakum & lampu isyarat
    const { mastGrp, redLensMat, greenLensMat, vpBendY, vpZ } = buildMast(spec, mats, hasBooth);
    R.add(mastGrp);

    // 2. Kepala putar, boom kantilever teleskopik, kereta probe, tabung probe & selang vakum
    const { slewPivot, carriagePivot, probePivot, tipParkY, updateHose } = buildBoom(spec, mats);
    R.add(slewPivot);

    // 3. Pos grading & siklon sampel opsional di sisi -Z
    if (hasBooth) {
      R.add(buildBooth(mats, vpBendY, vpZ));
    }

    shadowAll(R);

    // State gerak boom & probe untuk memperbarui kurva selang vakum kontinu
    let curReach = 2.60;
    let curPlunge = 0;

    // 4. Sockets (R-SOCK-01)
    a.addSocket('truckLane', R, 0, 0, spec.laneOffsetZ, { type: 'truck_lane' });
    a.addSocket('samplePoint', probePivot, 0, tipParkY, 0, { type: 'grain_intake' });

    // 5. Joints (R-KIN-01)
    a.addJoint('boomSlew', {
      label: 'Putar lengan boom',
      obj: slewPivot,
      type: 'rot',
      axis: 'y',
      min: -spec.slewMax,
      max: spec.slewMax,
      value: 0,
      unit: '°',
    });

    a.addJoint('trolleyReach', {
      label: 'Julur boom teleskopik',
      obj: carriagePivot,
      type: 'fn',
      min: spec.reachMin,
      max: spec.reachMax,
      value: curReach,
      unit: 'm',
      apply: (v) => {
        curReach = v;
        carriagePivot.position.z = v;
        updateHose(curReach, curPlunge);
      },
    });

    a.addJoint('probePlunge', {
      label: 'Tusuk tabung probe',
      obj: probePivot,
      type: 'fn',
      min: -spec.plungeStroke,
      max: 0,
      value: 0,
      unit: 'm',
      apply: (v) => {
        curPlunge = v;
        probePivot.position.y = v;
        updateHose(curReach, curPlunge);
      },
    });

    a.addJoint('signalLight', {
      label: 'Lampu isyarat sopir',
      type: 'fn',
      min: 0,
      max: 1,
      value: 0,
      unit: '',
      apply: (v) => {
        const isGreen = v >= 0.5;
        redLensMat.emissiveIntensity = isGreen ? 0.08 : 2.5;
        greenLensMat.emissiveIntensity = isGreen ? 2.5 : 0.08;
      },
    });

    // 6. Demo looping 8 detik sesuai spek/grain-probe.md §7
    a.demoDuration = 8;
    a.demo = (t) => {
      // Lampu merah selama sampling (0..0.90), hijau saat truk boleh jalan (0.90..1.00)
      a.set('signalLight', t >= 0.90 ? 1 : 0);

      // Putar boom: 0° → -35° (0.05..0.18) → +30° (0.45..0.58) → 0° (0.84..0.92)
      let slew = 0;
      if (t < 0.45) slew = lerp(0, -35, seg(t, 0.05, 0.18));
      else if (t < 0.84) slew = lerp(-35, 30, seg(t, 0.45, 0.58));
      else slew = lerp(30, 0, seg(t, 0.84, 0.92));

      // Julur troli: 2.6 → 3.1 m (0.05..0.18) → 3.4 m (0.45..0.58) → 2.6 m (0.84..0.92)
      let reach = 2.60;
      if (t < 0.45) reach = lerp(2.60, 3.10, seg(t, 0.05, 0.18));
      else if (t < 0.84) reach = lerp(3.10, 3.40, seg(t, 0.45, 0.58));
      else reach = lerp(3.40, 2.60, seg(t, 0.84, 0.92));

      // Tusuk probe: turun -1.9 m di 0.18..0.32, naik 0.32..0.45; turun -1.9 m di 0.58..0.75, naik 0.75..0.84
      let plunge = 0;
      if (t >= 0.18 && t < 0.32) plunge = lerp(0, -1.90, seg(t, 0.18, 0.30));
      else if (t >= 0.32 && t < 0.45) plunge = lerp(-1.90, 0, seg(t, 0.33, 0.44));
      else if (t >= 0.58 && t < 0.75) plunge = lerp(0, -1.90, seg(t, 0.58, 0.72));
      else if (t >= 0.75 && t < 0.85) plunge = lerp(-1.90, 0, seg(t, 0.75, 0.84));

      a.set('boomSlew', slew);
      a.set('trolleyReach', reach);
      a.set('probePlunge', plunge);
    };

    a.focus = R;
    return a;
  },
};
