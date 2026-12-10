/* ============================================================================
 * KARTU ASET — Tongkang Curah (Deck Cargo Barge)
 * ----------------------------------------------------------------------------
 * Kode QC   : N
 * Kategori  : kapal/barge
 * Sumber    : 📐 REF-021 (Blackpink 331 BKI 100,58×27,43×6,10 m; 300 ft 91,44×24,38×5,49 m;
 *                270 ft 82,30×21,34×4,88 m; dinding 3,66 m pelat 9 mm, tiang I 8" tiap 1,83 m;
 *                perlengkapan spek 180 ft: 8 bollard ganda, 4 braket Smit + fairlead, jangkar
 *                stockless + winch tangan 5 t, lampu surya, fender karet & ban, 4 tangga, manhole)
 *             📐 REF-012 kelas muatan 270/300/330 ft (5.500 / 7.500–8.000 / 10.000–12.000 t)
 *             📷 REF-021b foto user: dinding 4 sisi, tiang luar + tiang miring, ban bekas, terpal biru
 *                biasa ditindih pemberat putih; diagram konstruksi (chine 45° + round bar, doubling
 *                plate, water drainage gate, tug push pad, flat plate fender)
 *             👤 aset terpisah kode N; semua ukuran; terpal = opsi (biasa terlihat terbuka); tug aset lain
 *             ❓ panjang/sudut rake, tinggi dinding 270/300 ft, sarat penuh 270/330 ft, warna, letak push pad
 * Orientasi : +X haluan (ditarik tug), -X buritan, -Z sisi dermaga (port), y = 0 muka air
 * Parameter : bargeSize (270/300/330 ft), hullColor, grainType, loadState, tarpOn, showSea
 * Joint     : cargoLevel (0..1, sarat dari berat nyata), tarpCover (0..1), tide (laut)
 * Socket    : hold_1..hold_3 (hatch_opening), portHullContact (hull_fender),
 *             chock_bow_1/2 & chock_stern_1/2 (mooring_line), towPoint (tow_line → kapal tunda, menyusul)
 * Pakai ulang: addSea, createBulkCargoVolume, createLadder, mergeStaticByMaterial
 * ============================================================================ */
import * as THREE from 'three';
import { Asset } from '../../../core/asset.js';
import { paint, paintedPlate, M } from '../../../core/materials.js';
import { shadowAll, mergeStaticByMaterial } from '../../../core/helpers.js';
import { hold, seg } from '../../../core/anim.js';
import { addSea } from '../../../komponen/sea.js';
import { buildHull, bargeWaterCutout } from './hull.js';
import { buildDeck } from './deck.js';
import { buildCargo } from './cargo.js';

// Satu sumber kebenaran ukuran per kelas (📐 REF-021 / REF-012; ❓ ditandai).
const SIZES = {
  '270 ft': { ft: 270, loa: 82.3, beam: 21.34, depth: 4.88, draftLoaded: 3.9, draftLight: 0.55, sideBoardH: 2.4 }, // ❓ sarat & dinding
  '300 ft': { ft: 300, loa: 91.44, beam: 24.38, depth: 5.49, draftLoaded: 4.3, draftLight: 0.55, sideBoardH: 3.0 }, // ❓ dinding
  '330 ft': { ft: 330, loa: 100.58, beam: 27.43, depth: 6.1, draftLoaded: 5.0, draftLight: 0.65, sideBoardH: 3.66 }, // 📐 dinding 3,66 m
};

function deriveSpec(base) {
  const s = { ...base };
  s.bowRakeLen = 0.1 * s.loa; // ❓ ±10% panjang
  s.sternRakeLen = 0.08 * s.loa; // ❓ ±8% panjang
  s.headlogH = 0.27 * s.depth; // ❓ tinggi dinding ujung tegak (≈1,5 m pada 300 ft)
  s.chine = 0.6; // ❓ lebar chine 45°
  s.bootLine = s.draftLight + 0.3; // ❓ batas pita gelap (foto-1)
  s.walkway = 1.0; // ❓ lorong dek di luar dinding muatan (foto-8)
  s.bowWork = 0.065 * s.loa; // ❓ dek kerja haluan
  s.sternWork = 0.055 * s.loa; // ❓ dek kerja buritan
  s.stanchionSpacing = 1.83; // 📐 6 ft
  s.bandH = 0.3 * s.sideBoardH; // 📷 pita atas warna aksen (foto-8)
  s.braceFoot = 0.6; // ❓ kaki tiang miring dari muka luar dinding
  s.heapMax = Math.min(3.0, 0.45 * s.sideBoardH + 1.6); // ❓ tinggi gundukan di atas bibir dinding
  s.skegZ = 0.3 * s.beam; // ❓
  s.pushPadZ = 0.2 * s.beam; // ❓
  s.smitInset = 0.11 * s.beam; // ❓ braket tunda dari sisi
  s.anchorZ = 0.27 * s.beam; // ❓ jangkar di haluan kanan
  s.rubBandY = [s.depth - 0.5, s.depth - 0.33 * s.depth - 0.4];
  const binX0 = -s.loa / 2 + s.sternWork;
  const binX1 = s.loa / 2 - s.bowWork;
  const L = binX1 - binX0;
  s.midBollardXs = [binX0 + L * 0.27, binX1 - L * 0.27];
  // luas bidang air ≈ bagian tengah + separuh rake (Cwp ≈ 0,91) ❓
  s.waterplane = s.beam * (s.loa - 0.5 * (s.bowRakeLen + s.sternRakeLen));
  return s;
}

const HULL_COLORS = {
  'Hitam-Oranye': { hull: '#25282c', wall: '#25282c', band: '#d8492c', boot: '#1d2024' }, // 📷 foto-8
  Oranye: { hull: '#d2502f', wall: '#d2502f', band: '#d2502f', boot: '#1f2225' }, // 📷 foto-1
  'Abu tua': { hull: '#4a5058', wall: '#4a5058', band: '#d8492c', boot: '#25282c' }, // ❓
};

const GRAIN = {
  Gandum: { color: '#d4a84f', density: 0.78 }, // 📐 curah-kering.md
  Jagung: { color: '#e2b63b', density: 0.72 },
};

const LOAD = { Penuh: 0.85, Setengah: 0.45, Kosong: 0 };

export default {
  id: 'barge',
  code: 'N',
  label: 'Tongkang curah',
  icon: 'anchor',
  presets: {
    'Tongkang 300 ft (Penuh · Terbuka)': { bargeSize: '300 ft', hullColor: 'Hitam-Oranye', grainType: 'Gandum', loadState: 'Penuh', tarpOn: false, showSea: true },
    'Tongkang 300 ft (Kosong)': { bargeSize: '300 ft', hullColor: 'Hitam-Oranye', grainType: 'Gandum', loadState: 'Kosong', tarpOn: false, showSea: true },
    'Tongkang 270 ft (Hujan · Berterpal)': { bargeSize: '270 ft', hullColor: 'Oranye', grainType: 'Jagung', loadState: 'Penuh', tarpOn: true, showSea: true },
    'Tongkang 330 ft (Penuh · Terbuka)': { bargeSize: '330 ft', hullColor: 'Abu tua', grainType: 'Jagung', loadState: 'Penuh', tarpOn: false, showSea: true },
  },
  params: {
    bargeSize: { label: 'Ukuran tongkang', value: '300 ft', options: Object.keys(SIZES) },
    hullColor: { label: 'Warna lambung', value: 'Hitam-Oranye', options: Object.keys(HULL_COLORS) },
    grainType: { label: 'Jenis biji-bijian', value: 'Gandum', options: Object.keys(GRAIN) },
    loadState: { label: 'Muatan awal', value: 'Penuh', options: Object.keys(LOAD) },
    tarpOn: { label: 'Pasang terpal', value: false },
    showSea: { label: 'Tampilkan permukaan air', value: true },
  },
  labels: {
    bargeBody: 'Badan tongkang',
    hullAssembly: 'Lambung ponton',
    hullSideShell: 'Pelat sisi lambung',
    hullBootTop: 'Pita gelap lambung bawah',
    chinePlate: 'Pelat chine miring',
    bottomShell: 'Pelat dasar & rake',
    bowHeadlog: 'Dinding ujung haluan (headlog)',
    sternHeadlog: 'Dinding ujung buritan (headlog)',
    chineRoundBarUpper: 'Round bar chine atas',
    chineRoundBarLower: 'Round bar chine bawah',
    sheerRoundBar: 'Round bar tepi dek',
    twinSkeg: 'Sirip buritan (twin skeg)',
    flatPlateFender: 'Pelat gesek lambung (flat plate fender)',
    cornerRubberFender: 'Fender karet sudut',
    tugPushPad: 'Bantalan dorong tug (push pad)',
    tugPushPadRubber: 'Karet bantalan dorong tug',
    tyreFender: 'Ban bekas fender lambung',
    tyreFenderChain: 'Rantai gantung ban fender',
    zincAnode: 'Anoda seng',
    hullSideLadder: 'Tangga sisi lambung',
    ladderRail: 'Tiang tangga',
    ladderRung: 'Anak tangga',
    ladderBracket: 'Kupingan tangga',
    bargeNameMark: 'Nama tongkang',
    draftMark: 'Skala sarat',
    loadLineMark: 'Marka garis muat',
    deckAssembly: 'Dek & kurungan muatan',
    mainDeck: 'Dek utama',
    deckEdgeGuard: 'Siku pelindung tepi dek',
    cargoBoards: 'Dinding muatan',
    sideBoardStbd: 'Dinding muatan kanan',
    sideBoardPort: 'Dinding muatan kiri',
    endBoardBow: 'Dinding muatan depan',
    endBoardStern: 'Dinding muatan belakang',
    sideBoardPlate: 'Pelat dinding muatan',
    sideBoardBand: 'Pita atas dinding muatan',
    sideBoardCap: 'Bibir atas dinding muatan',
    sideBoardStanchion: 'Tiang dinding (H-beam)',
    sideBoardSupportStanchion: 'Tiang miring penopang dinding',
    stanchionDoublingPlate: 'Pelat dasar tiang (doubling plate)',
    sideBoardStiffener: 'Penguat horizontal dinding',
    drainGateFlap: 'Daun gerbang buang air',
    drainGateHinge: 'Engsel gerbang buang air',
    cornerPost: 'Tiang sudut kurungan',
    cornerPostCap: 'Topi tiang sudut',
    boardAccessLadder: 'Tangga dinding muatan',
    deckManhole: 'Manhole dek',
    mooringBollard: 'Bollard ganda',
    bollardBasePlate: 'Pelat dasar bollard',
    bollardPost: 'Tiang bollard',
    towBracket: 'Braket tunda (Smit)',
    towBracketBase: 'Pelat dasar braket tunda',
    towBracketPlate: 'Pelat mata braket tunda',
    towBracketPin: 'Pin braket tunda',
    towFairlead: 'Fairlead tunda',
    towFlounderPlate: 'Pelat segitiga tali kekang',
    towBridleChain: 'Rantai tali kekang tunda',
    anchorWinch: 'Winch jangkar tangan',
    winchBase: 'Rangka winch',
    winchSidePlate: 'Pelat sisi winch',
    winchDrum: 'Drum winch',
    winchGear: 'Roda gigi winch',
    winchCrankShaft: 'Poros engkol winch',
    winchCrankArm: 'Lengan engkol winch',
    winchCrankHandle: 'Pegangan engkol winch',
    anchorChainRoller: 'Rol rantai jangkar',
    anchorRollerCheek: 'Pipi rol rantai',
    bowAnchor: 'Jangkar haluan',
    anchorShank: 'Batang jangkar',
    anchorCrown: 'Mahkota jangkar',
    anchorFluke: 'Cakar jangkar',
    anchorShackle: 'Segel jangkar',
    anchorRack: 'Bantalan jangkar',
    anchorChain: 'Rantai jangkar',
    navLightPost: 'Tiang lampu navigasi surya',
    navPostBase: 'Pelat dasar tiang lampu',
    navPostPole: 'Tiang lampu',
    navPostStay: 'Penyangga tiang lampu',
    navPostStayFoot: 'Kaki penyangga tiang lampu',
    navLanternBase: 'Dudukan lampu navigasi',
    navLanternLens: 'Lensa lampu navigasi',
    navLanternCap: 'Tudung lampu navigasi',
    navSolarPanel: 'Panel surya lampu',
    navSolarBracket: 'Braket panel surya',
    handrailPost: 'Tiang pagar lepas pasang',
    handrailSocket: 'Soket tiang pagar',
    handrailPipe: 'Pipa pagar',
    boardSignPlate: 'Papan tanda dinding depan',
    cargoAndTarp: 'Muatan & terpal',
    grainCargoPile: 'Tumpukan biji curah',
    tarpSheet: 'Terpal penutup',
    tarpRoll: 'Gulungan terpal',
    tarpWeight: 'Pemberat terpal',
    seaWater: 'Permukaan air laut',
    seaBed: 'Dasar perairan',
  },

  create(p) {
    const a = new Asset('barge');
    const R = a.root;
    const spec = deriveSpec(SIZES[p.bargeSize] ?? SIZES['300 ft']);
    const col = HULL_COLORS[p.hullColor] ?? HULL_COLORS['Hitam-Oranye'];
    const grain = GRAIN[p.grainType] ?? GRAIN.Gandum;
    a.spec = spec;

    const mats = {
      hullTop: paintedPlate(col.hull, 0.58),
      hullBoot: paintedPlate(col.boot, 0.6),
      hullBootBar: paint(col.boot, 0.6),
      antifouling: paintedPlate('#6e2b24', 0.68),
      deck: paintedPlate('#6f3a2e', 0.74), // ❓ merah oksida dek
      wallLower: paintedPlate(col.wall, 0.56),
      wallBand: paintedPlate(col.band, 0.5),
      darkSteel: M.darkSteel,
      steel: M.steel,
      rubber: M.rubber,
      zinc: paint('#a9adb0', 0.5),
      safety: paint('#e3b21b', 0.46),
      winch: paint('#2f6e8e', 0.5),
      anchor: paint('#1d1f22', 0.6),
      solar: new THREE.MeshStandardMaterial({ color: 0x18233a, roughness: 0.2, metalness: 0.5 }),
      lensRed: new THREE.MeshStandardMaterial({ color: 0xd32f2f, emissive: 0xb71c1c, emissiveIntensity: 0.8, roughness: 0.2 }),
      lensGreen: new THREE.MeshStandardMaterial({ color: 0x2e7d32, emissive: 0x1b8f3a, emissiveIntensity: 0.8, roughness: 0.2 }),
      lensWhite: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff2d0, emissiveIntensity: 0.9, roughness: 0.2 }),
      grain: paint(grain.color, 0.92),
      tarp: new THREE.MeshStandardMaterial({ color: 0x1f3f7f, roughness: 0.72, metalness: 0.02, side: THREE.DoubleSide }), // 📷 foto-8
      sandbag: new THREE.MeshStandardMaterial({ color: 0xeeeeea, roughness: 0.9, metalness: 0 }),
    };
    mats.tarp.userData.noMerge = true;

    const body = new THREE.Group();
    body.name = 'bargeBody';
    R.add(body);

    const hull = buildHull(spec, mats, { name: `BG. SIMUL ${spec.ft}1` });
    body.add(hull.group);
    const deck = buildDeck(spec, hull.frame, mats);
    body.add(deck.group);

    // gabung bagian statis per material (R-PERF-01); instanced & decal dilewati otomatis
    mergeStaticByMaterial(hull.group, 'hullAssembly', { recursive: true });
    mergeStaticByMaterial(deck.group, 'deckAssembly', { recursive: true });

    const cargo = buildCargo(spec, deck.cavity, mats, { density: grain.density });
    body.add(cargo.group);

    if (p.showSea !== false) {
      addSea(a, { seabed: -8, radius: 400, waveSpeed: 0.9, waveAmp: 0.04, cutoutHole: bargeWaterCutout(spec) });
    }
    a.hideGround = true;

    // --- Sarat dari berat muatan nyata ---
    const updateDraft = () => {
      const t = cargo.mass();
      const draft = Math.min(spec.draftLoaded, spec.draftLight + t / (1.025 * spec.waterplane));
      body.position.y = -draft;
      a.state = { cargoTonnes: Math.round(t), cargoM3: Math.round(cargo.volume()), draft: +draft.toFixed(2) };
    };

    a.addJoint('cargoLevel', {
      label: 'Isi muatan & sarat',
      type: 'fn',
      min: 0,
      max: 1,
      value: LOAD[p.loadState] ?? 0.85,
      unit: '',
      apply: (v) => {
        cargo.applyCargo(v);
        updateDraft();
      },
    });
    a.addJoint('tarpCover', {
      label: 'Tutup terpal',
      type: 'fn',
      min: 0,
      max: 1,
      value: p.tarpOn ? 1 : 0,
      unit: '',
      apply: (v) => cargo.applyTarp(v),
    });

    // --- Socket ---
    const { cavity } = deck;
    const top = cavity.wallTop;
    const span = cavity.x1 - cavity.x0;
    [0.25, 0.5, 0.75].forEach((f, i) => {
      a.addSocket(`hold_${i + 1}`, body, cavity.x1 - span * f, top, 0, { type: 'hatch_opening' });
    });
    a.addSocket('portHullContact', body, 0, spec.depth - 1.0, -spec.beam / 2, { type: 'hull_fender' });
    for (const [n, c] of Object.entries(deck.mooringSockets)) a.addSocket(n, body, c.x, c.y, c.z, { type: 'mooring_line' });
    a.addSocket('towPoint', body, deck.towPoint.x, deck.towPoint.y, deck.towPoint.z, { type: 'tow_line' });

    // --- Demo: terpal dibuka → bongkar → kosong → muat lagi → terpal dipasang ---
    const startLoad = LOAD[p.loadState] ?? 0.85;
    const full = Math.max(0.6, startLoad);
    a.demoDuration = 16;
    a.demo = (t) => {
      const tarpV = 1 - hold(t, 0.03, 0.17, 0.86, 0.98);
      const unload = seg(t, 0.2, 0.52);
      const reload = seg(t, 0.62, 0.84);
      const lvl = THREE.MathUtils.lerp(full, 0.04, unload * (1 - reload));
      a.set('cargoLevel', lvl);
      a.set('tarpCover', tarpV);
    };

    const fbTop = spec.depth + spec.sideBoardH + spec.heapMax;
    a.focus = new THREE.Box3(
      new THREE.Vector3(-spec.loa / 2, -spec.draftLoaded, -spec.beam / 2),
      new THREE.Vector3(spec.loa / 2, fbTop - spec.draftLight, spec.beam / 2)
    );
    a.info = { length: +spec.loa.toFixed(2), width: +spec.beam.toFixed(2), height: +(spec.depth + spec.sideBoardH).toFixed(2) };
    const fb = spec.depth - spec.draftLoaded;
    a.views = {
      'Serong ¾ Haluan': { cam: [spec.loa * 0.7, fb + 26, -spec.beam * 1.9], target: [spec.loa * 0.15, fb + 2, 0] },
      'Sisi Dermaga (Port)': { cam: [0, fb + 8, -spec.loa * 0.75], target: [0, fb + 1, 0] },
      'Atas (Isi Biji)': { cam: [0.1, fb + spec.loa * 0.9, -2], target: [0, fb, 0] },
      'Haluan (Jangkar & Braket Tunda)': { cam: [spec.loa * 0.5 + 14, fb + 7, -9], target: [spec.loa * 0.5 - 2, fb + 1, 0] },
      'Buritan & Skeg': { cam: [-spec.loa * 0.5 - 16, -1, spec.beam * 0.9], target: [-spec.loa * 0.5 + 4, -1.5, 0] },
    };

    shadowAll(a.root);
    return a;
  },
};
