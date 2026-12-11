/* ============================================================================
 * KARTU ASET — Menara Radar VTS (Vessel Traffic Service Tower)
 * ----------------------------------------------------------------------------
 * Kode QC   : VT
 * Kategori  : infrastruktur/vts-tower
 * Sumber    : 📐 Standar IALA V-128 (menara VTS 22–32 m, ruang kontrol 360°
 *                kaca miring keluar 14° anti-silau, balkon keliling berpagar
 *                1,10 m ditopang 8 konsol 45°, antena radar X-band 3,6–4,4 m)
 *                & lampu halangan penerbangan ICAO Annex 14 (REF-038).
 *             👤 Konvensi arah proyek (+Z alur laut/dermaga, -Z darat/pintu
 *                masuk, -X zona utilitas panel/AC, y = 0 muka tanah/apron).
 *             ❓ Denah oktagonal, 3 preset ukuran (22/27/32 m), 3 skema warna.
 * Parameter : towerSize (Pelabuhan Sedang (22 m) / VTS Utama (27 m) / Pelabuhan Besar (32 m)),
 *             colorScheme (Maritim Putih-Biru / Keselamatan Merah-Putih / Beton Modern)
 * Joint     : radarSpin (0..1), obstructionBeacon (0..1), ptzCameraPan (-180..+180°),
 *             lobbyDoor (0..95°), galleryDoor (0..95°), controlRoomLight (0..1)
 * Socket    : groundBase (ground_pad), entryAccess (pedestrian_access),
 *             powerConduitIn (power_feed), radarSightline (view_point)
 * ============================================================================ */
import * as THREE from 'three';
import { Asset } from '../../../core/asset.js';
import { M, paint, paintedPlate } from '../../../core/materials.js';
import { shadowAll } from '../../../core/helpers.js';
import { hold } from '../../../core/anim.js';
import { buildPlinthAndPodium, buildTowerShaft } from './base-shaft.js';
import { buildObservationGallery, buildControlCab, buildVtsConsole } from './gallery-cab.js';
import { buildCabRoof, buildRadarAndAntennas } from './roof-radar.js';

// 📐/❓ Dimensi 3 ukuran menara sesuai spek §2
const SIZE_SPECS = {
  'Pelabuhan Sedang (22 m)': {
    towerHeight: 22.0,
    totalHeight: 26.0,
    podiumW: 7.0,
    podiumD: 7.0,
    shaftDia: 3.8,
    cabDia: 6.8,
    galleryW: 1.1,
    radarSpan: 3.6,
  },
  'VTS Utama (27 m)': {
    towerHeight: 27.0,
    totalHeight: 31.5,
    podiumW: 8.0,
    podiumD: 8.0,
    shaftDia: 4.4,
    cabDia: 8.0,
    galleryW: 1.2,
    radarSpan: 4.0,
  },
  'Pelabuhan Besar (32 m)': {
    towerHeight: 32.0,
    totalHeight: 37.0,
    podiumW: 9.2,
    podiumD: 9.2,
    shaftDia: 5.0,
    cabDia: 9.2,
    galleryW: 1.3,
    radarSpan: 4.4,
  },
};

// ❓ Palet warna menara sesuai spek §5
const COLOR_SCHEMES = {
  'Maritim Putih-Biru':      { wall: '#e4e7eb', wallTrim: '#d0d5dc', accent: '#1d5696', isRedWhite: false },
  'Keselamatan Merah-Putih': { wall: '#ebeef0', wallTrim: '#d7dce0', accent: '#c42b23', isRedWhite: true },
  'Beton Modern':            { wall: '#bcc2c9', wallTrim: '#a8afb8', accent: '#e3b21b', isRedWhite: false },
};

function buildMaterials(scheme) {
  // 📐 spek §5: kaca panoramik biru-hijau gelap reflektif agar konsol di dalam terbaca samar
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0x192b38,
    roughness: 0.10,
    metalness: 0.20,
    transparent: true,
    opacity: 0.46,
  });
  glass.userData.noMerge = true;

  const screenEmissive = new THREE.MeshStandardMaterial({
    color: 0x102534,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.45,
    roughness: 0.22,
    metalness: 0.10,
  });
  screenEmissive.userData.noMerge = true;

  const ceilingLightEmissive = new THREE.MeshStandardMaterial({
    color: 0xf4f6f8,
    emissive: 0xfff3d4,
    emissiveIntensity: 0.30,
    roughness: 0.28,
    metalness: 0.0,
  });
  ceilingLightEmissive.userData.noMerge = true;

  const beaconRed = new THREE.MeshStandardMaterial({
    color: 0x9e1616,
    emissive: 0xff1e1e,
    emissiveIntensity: 1.8,
    roughness: 0.20,
    metalness: 0.10,
  });
  beaconRed.userData.noMerge = true;

  return {
    concrete: M.concrete,
    concreteDk: M.concreteDk,
    steel: M.steel,
    darkSteel: M.darkSteel,
    grating: M.grating,
    wall: paint(scheme.wall, 0.78),
    wallTrim: paint(scheme.wallTrim, 0.74),
    accent: paintedPlate(scheme.accent, 0.45),
    acWhite: paint('#dcdfe3', 0.46),
    radarWhite: paint('#e8eaed', 0.40),
    radarOrange: paint('#e0621b', 0.42),
    interiorWall: paint('#d4dae0', 0.85),
    interiorFloor: paint('#464d56', 0.76),
    consoleTop: paint('#323841', 0.48),
    chairMat: paint('#242930', 0.80),
    glass,
    screenEmissive,
    ceilingLightEmissive,
    beaconRed,
  };
}

export default {
  id: 'vtsTower',
  code: 'VT',
  icon: 'building',
  label: 'Menara Radar VTS',
  presets: {
    'VTS Utama 27 m (Putih-Biru)': {
      towerSize: 'VTS Utama (27 m)',
      colorScheme: 'Maritim Putih-Biru',
    },
    'VTS Sedang 22 m (Merah-Putih)': {
      towerSize: 'Pelabuhan Sedang (22 m)',
      colorScheme: 'Keselamatan Merah-Putih',
    },
    'VTS Pelabuhan Besar 32 m (Beton)': {
      towerSize: 'Pelabuhan Besar (32 m)',
      colorScheme: 'Beton Modern',
    },
  },
  params: {
    towerSize: { label: 'Tinggi menara VTS', value: 'VTS Utama (27 m)', options: Object.keys(SIZE_SPECS) },
    colorScheme: { label: 'Skema warna', value: 'Maritim Putih-Biru', options: Object.keys(COLOR_SCHEMES) },
  },
  labels: {
    vtsTower: 'Menara Radar VTS',
    plinthBase: 'Plinth Pondasi Beton',
    basePodium: 'Pos Bawah & Ruang Genset',
    towerShaft: 'Poros Menara Inti (Lift/Tangga)',
    galleryBrackets: 'Konsol Penyangga Balkon',
    observationGallery: 'Balkon Pengamatan Keliling',
    controlCab: 'Ruang Kontrol Panoramik 360°',
    vtsConsole: 'Konsol Operator VTS Interior',
    cabRoof: 'Atap Beroverhang Anti-Silau',
    radarPedestal: 'Menara Pedestal Radar',
    xBandRadar: 'Antena Radar X-Band',
    aisVhfAntennas: 'Antena AIS, VHF & GPS',
    obstructionLight: 'Lampu Halangan Penerbangan',
    lobbyDoor: 'Pintu Masuk Pos Bawah',
    galleryDoor: 'Pintu Keluar Balkon',
    ptzCamera: 'Kamera Pengawas EO/IR PTZ',
    utilityPack: 'Panel Listrik & 2 Unit AC Outdoor',
    towerSign: 'Papan Identitas VTS',
  },

  create(p) {
    const a = new Asset('vtsTower');
    const R = a.root;

    const spec = SIZE_SPECS[p.towerSize] ?? SIZE_SPECS['VTS Utama (27 m)'];
    const scheme = COLOR_SCHEMES[p.colorScheme] ?? COLOR_SCHEMES['Maritim Putih-Biru'];
    const mats = buildMaterials(scheme);

    // Elevasi vertikal konsisten untuk semua 3 ukuran (📐 spek §3 & §6)
    const plinthH = 0.40;
    const podiumWallH = 3.80;
    const podiumTopY = plinthH + podiumWallH; // 4,20 m
    const cabH = 4.30;
    const roofTotalH = 1.20;
    const cabTopY = spec.towerHeight - roofTotalH;
    const galleryTopY = cabTopY - cabH;
    const gallerySlabH = 0.45;
    const galleryBotY = galleryTopY - gallerySlabH;
    const galleryApothem = spec.cabDia / 2 + spec.galleryW;

    const cfg = {
      ...spec,
      plinthH,
      podiumWallH,
      podiumTopY,
      galleryBotY,
      galleryTopY,
      galleryApothem,
      cabH,
      cabTopY,
      isRedWhite: scheme.isRedWhite,
      accentHex: scheme.accent,
    };

    // 1. Plinth pondasi (y = 0), pos bawah, pintu masuk lobi & utilitas (-X)
    const { plinthGrp, podiumGrp, lobbyDoorPivot, utilGrp } = buildPlinthAndPodium(cfg, mats);
    R.add(plinthGrp, podiumGrp, lobbyDoorPivot, utilGrp);

    // 2. Poros menara inti oktagonal, papan identitas VTS (+Z) & 8 konsol balkon 45°
    const { shaftGrp, signGrp, bracketGrp } = buildTowerShaft(cfg, mats);
    R.add(shaftGrp, signGrp, bracketGrp);

    // 3. Balkon pengamatan keliling + kamera PTZ (+Z), ruang kontrol 360° miring 14° & konsol VTS
    const { galleryGrp, ptzMountGrp, ptzPanPivot } = buildObservationGallery(cfg, mats);
    const { cabGrp, galleryDoorPivot, cabTopApothem } = buildControlCab(cfg, mats);
    const { consoleGrp } = buildVtsConsole(cfg, mats);
    R.add(galleryGrp, ptzMountGrp, cabGrp, galleryDoorPivot, consoleGrp);

    // 4. Atap beroverhang, pedestal radar, antena X-band, AIS/VHF/GPS & lampu ICAO
    const { roofGrp, roofDeckY, roofApothem } = buildCabRoof({ ...cfg, cabTopApothem }, mats);
    const { pedGrp, radarGrp, radarPivot, antGrp, beaconGrp } = buildRadarAndAntennas(
      { ...cfg, roofDeckY, roofApothem },
      mats,
    );
    R.add(roofGrp, pedGrp, radarGrp, antGrp, beaconGrp);

    // --- Sockets (📐 spek §8) ---
    a.addSocket('groundBase', R, 0, 0, 0, { type: 'ground_pad' });
    a.addSocket('entryAccess', R, 0, 0, -spec.podiumD / 2 - 1.0, { type: 'pedestrian_access' });
    a.addSocket('powerConduitIn', R, -spec.podiumW / 2, 1.2, 0, { type: 'power_feed' });
    a.addSocket('radarSightline', R, 0, spec.towerHeight - 2.0, spec.cabDia / 2, { type: 'view_point' });

    // --- Joints (📐 spek §7) ---
    a.addJoint('radarSpin', {
      label: 'Putaran radar X-band',
      group: 'Sensor Puncak',
      type: 'fn',
      min: 0,
      max: 1,
      value: 0,
      unit: 'siklus',
      pivots: [{ obj: radarPivot, axis: 'y', sign: 1 }],
      apply: (v) => {
        radarPivot.rotation.y = v * Math.PI * 2;
      },
    });
    a.addJoint('obstructionBeacon', {
      label: 'Kedip lampu halangan',
      group: 'Sensor Puncak',
      type: 'fn',
      min: 0,
      max: 1,
      value: 0.5,
      unit: '',
      apply: (v) => {
        mats.beaconRed.emissiveIntensity = 0.25 + v * 3.25;
      },
    });
    a.addJoint('ptzCameraPan', {
      label: 'Arah kamera EO/IR',
      group: 'Sensor Puncak',
      obj: ptzPanPivot,
      type: 'rot',
      axis: 'y',
      min: -180,
      max: 180,
      value: 0,
    });
    a.addJoint('lobbyDoor', {
      label: 'Pintu masuk pos bawah',
      group: 'Pintu & Akses',
      obj: lobbyDoorPivot,
      type: 'rot',
      axis: 'y',
      min: 0,
      max: 95,
      value: 0,
    });
    a.addJoint('galleryDoor', {
      label: 'Pintu keluar balkon',
      group: 'Pintu & Akses',
      obj: galleryDoorPivot,
      type: 'rot',
      axis: 'y',
      min: 0,
      max: 95,
      value: 0,
    });
    a.addJoint('controlRoomLight', {
      label: 'Lampu ruang kontrol VTS',
      group: 'Ruang Kontrol',
      type: 'fn',
      min: 0,
      max: 1,
      value: 0.35,
      unit: '',
      apply: (v) => {
        mats.ceilingLightEmissive.emissiveIntensity = 0.15 + v * 2.35;
        mats.screenEmissive.emissiveIntensity = 0.25 + v * 1.55;
      },
    });

    // --- Siklus demo 10 detik (📐 spek §7) ---
    a.demoDuration = 10;
    a.demo = (t) => {
      // Antena radar X-band berputar kontinu (4 putaran penuh / siklus ≈ 24 rpm)
      a.set('radarSpin', (t * 4) % 1);
      // Lampu halangan penerbangan merah berkedip ritmis (~40 kedip/menit ≈ 6–7 kedip/10 dtk)
      a.set('obstructionBeacon', 0.5 - 0.5 * Math.cos(t * Math.PI * 14));
      // Kamera EO/IR menyapu -90° → +90° → -90° mengawasi alur kapal
      a.set('ptzCameraPan', -90 * Math.cos(t * Math.PI * 2));
      // Pintu pos bawah membuka-menutup singkat
      a.set('lobbyDoor', hold(t, 0.12, 0.22, 0.34, 0.44) * 80);
      // Pintu balkon membuka sebentar
      a.set('galleryDoor', hold(t, 0.50, 0.60, 0.72, 0.82) * 75);
      // Lampu ruang kontrol menyala hangat di paruh kedua siklus
      a.set('controlRoomLight', 0.25 + 0.75 * hold(t, 0.45, 0.58, 0.86, 0.96));
    };

    shadowAll(R);
    a.focus = R;
    return a;
  },
};
