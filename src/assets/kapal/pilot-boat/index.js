/* ============================================================================
 * KARTU ASET — Kapal Pandu (Pilot Boat)
 * ----------------------------------------------------------------------------
 * Kode QC   : PB
 * Kategori  : kapal/pilot-boat
 * Sumber    : 📐 REF-036 — Damen Stan Pilot 1505 (15,0 × 4,8 m, draft 1,3 m, 2 × 550 hp, ~25 kn),
 *                Damen Stan Pilot 1705 (17,0 × 5,3 m, draft 1,45 m), Safehaven Interceptor 48
 *             📐 COLREG Rule 29: lampu identitas pandu Putih di atas Merah (White over Red)
 *             ❓ varian Kompak 13 m, detail konsol interior, bordes boarding haluan, skema warna
 * Orientasi : +X haluan, -X buritan, -Z kiri (port), +Z kanan (starboard), y = 0 muka air MSL
 * Parameter : boatClass (Kompak 13 m / Standar 15 m / Lepas Pantai 17 m), livery (3 skema), showSea
 * Joint     : rudderAngle (±35°), propSpin, radarSpin, searchlightPan (±120°), cabinDoor (0..100°),
 *             pilotLights (0..1), tide (saat showSea: true)
 * Socket    : pilotBoardingPort, pilotBoardingStbd, hullFenderPort, bowMooring, sternMooring
 * ============================================================================ */
import * as THREE from 'three';
import { Asset } from '../../../core/asset.js';
import { paint, paintedPlate, M } from '../../../core/materials.js';
import { shadowAll, mergeStaticByMaterial } from '../../../core/helpers.js';
import { hold } from '../../../core/anim.js';
import { addSea } from '../../../komponen/sea.js';
import { pilotWaterCutout } from './hull-form.js';
import { buildHull } from './hull.js';
import { buildDeck } from './deck.js';
import { buildWheelhouse } from './wheelhouse.js';

const DEG = Math.PI / 180;

// 📐 Ukuran utama 3 kelas kapal pandu (spek/pilot-boat.md §2)
const CLASSES = {
  'Kompak 13 m': {
    loa: 13.0, beam: 4.30, depth: 2.10, draft: 1.15, mastTopAboveWater: 4.90, propR: 0.30, // ❓ 13 m
  },
  'Standar 15 m': {
    loa: 15.0, beam: 4.80, depth: 2.35, draft: 1.30, mastTopAboveWater: 5.40, propR: 0.34, // 📐 Damen 1505
  },
  'Lepas Pantai 17 m': {
    loa: 17.0, beam: 5.30, depth: 2.60, draft: 1.45, mastTopAboveWater: 5.90, propR: 0.38, // 📐 Damen 1705
  },
};

// 📐 Palet visibilitas tinggi kapal pandu (spek/pilot-boat.md §5)
const LIVERY = {
  'Oranye Keselamatan': {
    hull: '#e04826', house: '#f0f2f2', signHull: '#ffffff', signRoof: '#e04826',
    antifouling: '#3a2020', boot: '#1e2024', handrail: '#d6dce2', // 📐 standar pandu
  },
  'Merah-Kuning': {
    hull: '#c82820', house: '#f2b705', signHull: '#ffffff', signRoof: '#ffffff',
    antifouling: '#222428', boot: '#181a1d', handrail: '#d6dce2', // 📐 standar UK/Eropa
  },
  'Kuning-Putih': {
    hull: '#e6a817', house: '#f0f2f2', signHull: '#1b1e22', signRoof: '#1b1e22',
    antifouling: '#7c241d', boot: '#1e2024', handrail: '#dfa60c', // ❓ variasi kuning
  },
};

function deriveSpec(base) {
  const s = { ...base };
  s.k = s.loa / 15.0;
  s.fenderT = 0.22; // 📐 ketebalan fender karet keliling 0,22 m (spek §6)
  s.bowRise = 0.45 * s.k; // 📐 kenaikan sheer ke haluan 0,45 m (spek §3)
  // Rumah kemudi: 38% loa, posisi tengah-belakang (menyisakan 32%+ dek boarding depan)
  const whL = 0.38 * s.loa;
  s.whX0 = -0.32 * s.loa;
  s.whX1 = s.whX0 + whL;
  s.whW = Math.min(s.beam - 2 * s.fenderT - 1.04, 0.64 * s.beam);
  return s;
}

export default {
  id: 'pilotBoat',
  code: 'PB',
  label: 'Kapal Pandu (Pilot Boat)',
  icon: 'ship',
  presets: {
    'Standar 15 m (Oranye)': { boatClass: 'Standar 15 m', livery: 'Oranye Keselamatan', showSea: true },
    'Pelabuhan Kompak 13 m (Merah-Kuning)': { boatClass: 'Kompak 13 m', livery: 'Merah-Kuning', showSea: true },
    'Lepas Pantai 17 m (Kuning-Putih)': { boatClass: 'Lepas Pantai 17 m', livery: 'Kuning-Putih', showSea: true },
  },
  params: {
    boatClass: { label: 'Kelas kapal pandu', value: 'Standar 15 m', options: Object.keys(CLASSES) },
    livery: { label: 'Skema warna', value: 'Oranye Keselamatan', options: Object.keys(LIVERY) },
    showSea: { label: 'Tampilkan permukaan air', value: true },
  },
  labels: {
    pilotBoatBody: 'Badan kapal pandu',
    hullAssembly: 'Lambung deep-V',
    hullBottom: 'Lambung bawah air (antifouling)',
    hullBootTop: 'Garis boot-top',
    hullTopsides: 'Lambung atas keselamatan',
    mainDeck: 'Dek utama anti-selip',
    perimeterFender: 'Fender karet D-profile keliling',
    fenderClamp: 'Pelat penjepit fender',
    diagonalFender: 'Fender dorong karet diagonal',
    lowerRubbingStrake: 'Strake karet pelindung chine',
    bowPushFender: 'Bantalan dorong haluan',
    skeg: 'Sirip lunas & pelindung poros',
    propShaft: 'Poros propeler',
    sternTubeBoss: 'Boss tabung buritan',
    shaftBracket: 'Braket poros (P-bracket)',
    propellerPort: 'Propeler kiri',
    propellerStbd: 'Propeler kanan',
    propellerHub: 'Hub propeler',
    propellerBlade: 'Daun propeler',
    rudderPort: 'Kemudi kiri',
    rudderStbd: 'Kemudi kanan',
    rudderBlade: 'Daun kemudi',
    rudderStock: 'Poros kemudi',
    zincAnode: 'Anoda seng',
    sternRescuePlatform: 'Platform penyelamat buritan (MOB)',
    mobLadderRail: 'Tiang tangga MOB',
    mobLadderRung: 'Anak tangga MOB',
    pilotSignPort: 'Tulisan PILOT lambung kiri',
    pilotSignStbd: 'Tulisan PILOT lambung kanan',
    pilotSignRoof: 'Tulisan PILOT atap',
    deckGear: 'Perlengkapan dek',
    boardingPlatform: 'Bordes naik pandu haluan',
    boardingPlate: 'Pelat pijakan boarding',
    boardingStepPlate: 'Pelat pijakan bantu boarding',
    boardingToeRail: 'Bibir penahan kaki',
    pilotHandrail: 'Railing pegangan pandu',
    bollardBowPort: 'Bollard haluan kiri',
    bollardBowStbd: 'Bollard haluan kanan',
    bollardSternPort: 'Bollard buritan kiri',
    bollardSternStbd: 'Bollard buritan kanan',
    cleatMidPort: 'Cleat tambat kiri tengah',
    cleatMidStbd: 'Cleat tambat kanan tengah',
    fairleadBowPort: 'Fairlead haluan kiri',
    fairleadBowStbd: 'Fairlead haluan kanan',
    anchorLockerHatch: 'Palka rantai jangkar',
    engineRoomHatch: 'Palka ruang mesin dek buritan',
    deckExhaust: 'Pipa knalpot transom',
    wheelhouse: 'Rumah kemudi aerodinamis',
    wheelhouseFrontHeader: 'Balok header atas kaca depan',
    wheelhouseAftSideWall: 'Dinding sudut belakang kabin',
    wheelhouseAPillar: 'Pilar-A kaca depan miring 22°',
    windowGasket: 'Gasket karet bingkai kaca',
    wheelhouseInterior: 'Konsol kemudi & 3 kursi pandu',
    overheadGrabRail: 'Rel pegangan langit-langit kabin',
    wheelhouseFrontGlass: 'Kaca depan miring 22°',
    wheelhouseSideGlass: 'Kaca samping trapesium gelap',
    wiper: 'Wiper kaca depan',
    marineHorn: 'Klakson udara kapal',
    cabinDoorPivot: 'Pintu kedap buritan',
    searchlightPivot: 'Lampu sorot pandu',
    radarMast: 'Tiang radar miring 18°',
    radarScanner: 'Antena radar (berputar)',
    pilotLightWhite: 'Lampu identitas pandu (Putih)',
    pilotLightRed: 'Lampu identitas pandu (Merah)',
    sidelightPort: 'Lampu sisi kiri (merah)',
    sidelightStbd: 'Lampu sisi kanan (hijau)',
    sternLight: 'Lampu buritan (putih)',
    liferaft: 'Rakit penyelamat',
    lifebuoy: 'Pelampung penyelamat',
    engineAirIntake: 'Kisi udara ruang mesin',
    seaWater: 'Permukaan air laut',
    seaBed: 'Dasar perairan',
  },

  create(p) {
    const a = new Asset('pilotBoat');
    const R = a.root;
    const spec = deriveSpec(CLASSES[p.boatClass] ?? CLASSES['Standar 15 m']);
    const col = LIVERY[p.livery] ?? LIVERY['Oranye Keselamatan'];
    a.spec = spec;

    // 📐 Material sesuai palet & kontras spek/pilot-boat.md §5
    const glass = new THREE.MeshStandardMaterial({
      color: 0x182633,
      roughness: 0.10,
      metalness: 0.35,
      transparent: true,
      opacity: 0.55,
      envMapIntensity: 1.4,
    });
    const lensRed = new THREE.MeshStandardMaterial({ color: 0xe53935, emissive: 0xd50000, emissiveIntensity: 1.0, roughness: 0.2 });
    const lensGreen = new THREE.MeshStandardMaterial({ color: 0x2e7d32, emissive: 0x00c853, emissiveIntensity: 1.0, roughness: 0.2 });
    const lensWhite = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff5d6, emissiveIntensity: 1.1, roughness: 0.18 });
    const lensSearch = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff8e1, emissiveIntensity: 1.3, roughness: 0.12 });
    const screenMat = new THREE.MeshStandardMaterial({ color: 0x0f2537, emissive: 0x1d7ea8, emissiveIntensity: 0.55, roughness: 0.25 });

    const mats = {
      hull: paintedPlate(col.hull, 0.38),
      house: paintedPlate(col.house, 0.35),
      antifouling: paintedPlate(col.antifouling, 0.65),
      boot: paintedPlate(col.boot, 0.52),
      deck: paintedPlate('#495057', 0.85),
      rubber: M.rubber,
      darkSteel: M.darkSteel,
      steel: M.steel,
      grating: M.grating,
      safety: M.safetyYel,
      handrail: paint(col.handrail, 0.32),
      black: paint('#181a1e', 0.55),
      bronze: new THREE.MeshStandardMaterial({ color: 0xb88c4a, roughness: 0.28, metalness: 0.90 }),
      liferaft: paint('#f1f2ee', 0.48),
      lifebuoy: paint('#ef5a1f', 0.52),
      glass,
      screen: screenMat,
      lensRed,
      lensGreen,
      lensWhite,
      lensSearch,
    };

    const body = new THREE.Group();
    body.name = 'pilotBoatBody';
    body.position.y = -spec.draft; // lunas di y = -draft, muka air MSL di y = 0
    R.add(body);

    // 1. Bangun modul lambung, dek, dan rumah kemudi
    const hull = buildHull(spec, mats, col);
    body.add(hull.group);
    const deck = buildDeck(spec, hull, mats);
    body.add(deck.group);
    const wh = buildWheelhouse(spec, hull, mats, col);
    body.add(wh.group);

    // 2. Gabung bagian statis per material dalam sumbu tegak (R-PERF-01 & Box3 presisi)
    mergeStaticByMaterial(hull.group, 'hullAssembly', { recursive: true });
    mergeStaticByMaterial(deck.group, 'deckGear', { recursive: true });
    mergeStaticByMaterial(wh.group, 'wheelhouse', { recursive: true });

    // 3. Tempel elemen transparan/alpha & bagian bergerak setelah merge statis
    body.add(wh.glassGroup);
    if (hull.pilotSign) body.add(hull.pilotSign);
    if (wh.roofSign) body.add(wh.roofSign);

    for (const pr of hull.moving.propellers) body.add(pr.obj);
    for (const rd of hull.moving.rudders) body.add(rd);
    body.add(wh.moving.cabinDoor);
    body.add(wh.moving.searchlight);
    body.add(wh.moving.radarScanner);

    // 4. Permukaan laut dengan lubang potong lambung (R-WATER-01)
    if (p.showSea !== false) {
      addSea(a, { seabed: -10, radius: 260, waveSpeed: 1.0, waveAmp: 0.035, cutoutHole: pilotWaterCutout(spec) });
    }
    a.hideGround = true;

    // 5. Semua 6 joint wajib (spek/pilot-boat.md §7)
    a.addJoint('rudderAngle', {
      label: 'Sudut kemudi',
      type: 'fn',
      min: -35,
      max: 35,
      value: 0,
      unit: '°',
      apply: (v) => {
        for (const rd of hull.moving.rudders) rd.rotation.y = v * DEG;
      },
      pivots: hull.moving.rudders.map((obj) => ({ obj, axis: 'y', sign: 1 })),
    });

    a.addJoint('propSpin', {
      label: 'Putaran propeler',
      type: 'fn',
      min: 0,
      max: 1,
      value: 0,
      apply: (v) => {
        const ang = v * Math.PI * 2;
        for (const pr of hull.moving.propellers) pr.obj.rotation.x = pr.dir * ang;
      },
      pivots: hull.moving.propellers.map((pr) => ({ obj: pr.obj, axis: 'x', sign: pr.dir })),
    });

    a.addJoint('radarSpin', {
      label: 'Putaran antena radar',
      type: 'fn',
      min: 0,
      max: 1,
      value: 0,
      apply: (v) => {
        wh.moving.radarScanner.rotation.y = v * Math.PI * 2;
      },
      pivots: [{ obj: wh.moving.radarScanner, axis: 'y', sign: 1 }],
    });

    a.addJoint('searchlightPan', {
      label: 'Arah lampu sorot',
      type: 'rot',
      obj: wh.moving.searchlight,
      axis: 'y',
      min: -120,
      max: 120,
      value: 0,
      unit: '°',
    });

    a.addJoint('cabinDoor', {
      label: 'Pintu kedap buritan',
      type: 'rot',
      obj: wh.moving.cabinDoor,
      axis: 'y',
      min: 0,
      max: 100,
      value: 0,
      unit: '°',
    });

    a.addJoint('pilotLights', {
      label: 'Lampu pandu & navigasi',
      type: 'fn',
      min: 0,
      max: 1,
      value: 1,
      apply: (v) => {
        lensRed.emissiveIntensity = 1.0 * v;
        lensGreen.emissiveIntensity = 1.0 * v;
        lensWhite.emissiveIntensity = 1.1 * v;
        lensSearch.emissiveIntensity = 1.3 * v;
        screenMat.emissiveIntensity = 0.2 + 0.4 * v;
      },
    });

    // 6. Semua 5 socket wajib (spek/pilot-boat.md §8; dalam koordinat body local: y = depth + delta)
    a.addSocket('pilotBoardingPort', body, +0.26 * spec.loa, spec.depth + 0.15, -spec.beam / 2, { type: 'boarding_contact' });
    a.addSocket('pilotBoardingStbd', body, +0.26 * spec.loa, spec.depth + 0.15, +spec.beam / 2, { type: 'boarding_contact' });
    a.addSocket('hullFenderPort', body, 0, spec.depth, -spec.beam / 2, { type: 'hull_fender' });
    a.addSocket('bowMooring', body, +0.42 * spec.loa, spec.depth + 0.35, -spec.beam * 0.28, { type: 'mooring_line' });
    a.addSocket('sternMooring', body, -0.44 * spec.loa, spec.depth + 0.20, -spec.beam * 0.38, { type: 'mooring_line' });

    // 7. Animasi demo(t) mulus & looping sempurna (t = 0 ≈ t = 1)
    a.demoDuration = 12;
    a.demo = (t) => {
      a.set('propSpin', (t * 8) % 1);
      a.set('radarSpin', (t * 3) % 1);
      a.set('rudderAngle', 25 * Math.sin(2 * Math.PI * t));
      a.set('searchlightPan', 65 * Math.sin(2 * Math.PI * t));
      a.set('cabinDoor', 85 * hold(t, 0.15, 0.30, 0.55, 0.72));
      a.set('pilotLights', 1);
    };

    // 8. Kamera, focus & info
    const fb = spec.depth - spec.draft;
    const yTopW = wh.yTop - spec.draft;
    a.focus = new THREE.Box3(
      new THREE.Vector3(-spec.loa / 2 - 0.5, -spec.draft, -spec.beam / 2 - 0.3),
      new THREE.Vector3(spec.loa / 2 + 0.5, yTopW + 0.2, spec.beam / 2 + 0.3),
    );
    a.info = {
      length: +spec.loa.toFixed(2),
      width: +spec.beam.toFixed(2),
      height: +wh.yTop.toFixed(2),
    };
    const L = spec.loa;
    a.views = {
      'Serong ¾ Haluan': { cam: [L * 0.82, fb + 4.8, -L * 0.72], target: [L * 0.05, fb + 1.4, 0] },
      'Sisi Kiri (Port)': { cam: [0, fb + 2.2, -L * 1.15], target: [0, fb + 1.5, 0] },
      'Dek Boarding Haluan': { cam: [L * 0.65, fb + 3.2, -L * 0.35], target: [L * 0.24, fb + 0.8, 0] },
      'Buritan & Platform MOB': { cam: [-L * 0.82, fb + 3.8, L * 0.55], target: [-L * 0.25, fb + 0.9, 0] },
      'Kolong Buritan (Propeler & Kemudi)': { cam: [-L * 0.58, -1.2, spec.beam * 1.05], target: [-L * 0.34, -0.7, 0] },
    };

    shadowAll(a.root);
    return a;
  },
};
