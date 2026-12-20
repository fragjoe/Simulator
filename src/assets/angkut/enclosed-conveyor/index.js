/* ============================================================================
 * KARTU ASET — Conveyor Tertutup (Enclosed Grain Conveyor)
 * ----------------------------------------------------------------------------
 * Kode QC   : V
 * Kategori  : angkut/enclosed-conveyor
 * Sumber    : 📐 REF-015 AGI Hi Roller 48" (1.200 mm) & Bruks Siwertell Air-Cushion Belt
 *                (1.000–1.500 TPH, modul truss 6 m) + Bühler RFKG / AGI Tramco Model G
 *                Enclosed Chain Conveyor (600–1.200 TPH, maks tanjakan 15°) + NFPA 68
 *             👤 Konvensi arah model-domain.md (+X aliran maju, -X ekor, -Z catwalk
 *                darat, +Z motor & pintu inspeksi), keselarasan feedIn y = 1,20 m dengan
 *                H Eco-Hopper, dan kaca intip di beberapa titik selubung & tudung kepala
 *             ❓ Warna default Abu Baja Galvanis, jarak modul flens 2,0 m & vent 6,0 m
 * Parameter : conveyorType (belt / chain), configuration (inclined / apron / gallery / roof),
 *             spanLength (8..260 m), walkway (boolean), cargoType (Gandum / Jagung),
 *             showCargo (boolean), color (Abu Baja / Biru / Kuning)
 * Joint     : beltRun (0..1), inspectionHatch (0..95°), dischargeGate (0..1),
 *             cargoFlow (0..1), takeUpTension (0..0,24 m), statusBeacon (0..1)
 * Socket    : feedIn (grain_intake), dischargeOut (grain_drop),
 *             inlet & outlet (conveyor_link)
 * Pakai ulang: createAnchorBolt (fasteners.js), createLadder (ladder.js),
 *              submodul trestle.js, housing.js, & mechanisms.js
 * ============================================================================ */
import * as THREE from 'three';
import { Asset } from '../../../core/asset.js';
import { M, paintedPlate } from '../../../core/materials.js';
import { shadowAll, canvasTexture } from '../../../core/helpers.js';
import { smooth } from '../../../core/anim.js';
import { createRng } from '../../../core/rng.js';
import { buildTrestleAndTruss } from './trestle.js';
import { buildConveyorHousing } from './housing.js';
import { buildConveyorMechanisms } from './mechanisms.js';

const DEG = Math.PI / 180;

const CONVEYOR_COLORS = {
  'Abu Baja': '#8b939c', // 📐 galvanis/cat abu industri khas Bruks / Hi Roller
  Biru: '#245c94',       // ❓ selaras armada H Eco-Hopper
  Kuning: '#d49e15',     // ❓ aksen industri curah
};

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
  mat.userData.uvScale = 1.2;
  grainMatCache.set(grainType, mat);
  return mat;
}

// Satu sumber kebenaran dimensi penampang per tipe conveyor (R-SCALE-01, 📐 REF-015)
const TYPE_SPECS = {
  belt: {
    casingW: 1.36, // 📐 Hi Roller 48" outside trunking ~53.5 in
    troughBotY: -0.34,
    sideBotY: -0.22,
    sideTopY: 0.18,
    hoodPeakY: 0.44,
    wallT: 0.032,
    pulleyR: 0.28,
    headPulleyR: 0.34,
    headHoodR: 0.48,
    trussH: 0.74,
  },
  chain: {
    casingW: 0.94, // 📐 Bühler RFKG / Tramco casing ~920–1000 mm
    troughBotY: -0.30,
    sideBotY: -0.28,
    sideTopY: 0.24,
    hoodPeakY: 0.34,
    wallT: 0.032,
    pulleyR: 0.22,
    headPulleyR: 0.26,
    headHoodR: 0.38,
    trussH: 0.70,
  },
};

function computeSpec(p) {
  const ts = TYPE_SPECS[p.conveyorType] ?? TYPE_SPECS.belt;
  const spanLength = Number(p.spanLength) || 18;
  const configuration = p.configuration || 'inclined';
  const slopeDeg = configuration === 'inclined' ? 15 : 0; // 📐 batas standar Bühler/Tramco 15°
  const slopeRad = slopeDeg * DEG;
  const cos = Math.cos(slopeRad);
  const sin = Math.sin(slopeRad);

  const headEnclosed = Boolean(p.headEnclosed);
  const tailEnclosed = Boolean(p.tailEnclosed);
  const halfW = ts.casingW / 2;
  const innerW = ts.casingW - ts.wallT * 2;
  const tailX = -spanLength / 2 + 0.65;
  const headX = spanLength / 2 - 0.65;
  const runLen = (headX - tailX) / cos;
  const inletS = (configuration === 'inclined' || tailEnclosed) ? 0.66 : configuration === 'apron' ? 0.68 : 1.30;

  let tailY;
  let inletTopY;
  if (configuration === 'apron') {
    tailY = 0.66;
    inletTopY = 1.20; // 👤 selaras tepat dengan dischargeChute H Eco-Hopper & S Silo (y = 1,20 m)
  } else if (configuration === 'inclined') {
    tailY = p.conveyorType === 'chain' ? 0.50 : 0.54;
    inletTopY = 1.20; // 👤 bibir masuk ekor tepat di y = 1,20 m, bebas benturan tudung atap miring 15°
  } else if (configuration === 'roof') {
    // 'roof': jembatan conveyor di atas puncak atap silo (tanpa kaki ke tanah; ditopang dudukan atap silo)
    tailY = 1.18;
    inletTopY = tailY + ts.sideTopY + 0.38;
  } else {
    // 'gallery': ruang bebas di bawah balok rangka ≥ 5,0 m (lega untuk T Truk Curah 3,45 m), atau elevasi bertingkat via p.galleryY
    tailY = Number(p.galleryY) > 1.5 ? Number(p.galleryY) : 6.45;
    inletTopY = tailY + ts.sideTopY + 0.38;
  }

  const runToWorld = (s, yLocal, zLocal = 0) => new THREE.Vector3(
    tailX + s * cos - yLocal * sin,
    tailY + s * sin + yLocal * cos,
    zLocal
  );

  const headWorld = runToWorld(runLen, 0, 0);
  const dischargeOutY = configuration === 'apron'
    ? 0.18
    : Math.max(0.24, headWorld.y - 0.96);

  const walkwayW = 0.75; // 📐 lebar standar catwalk servis (0,5–0,8 m)
  const trussHalfW = halfW - 0.04;
  const catwalkZ = -halfW - 0.10 - walkwayW / 2;
  const trussStartS = configuration === 'inclined' ? 3.2 : 0;

  return {
    ...ts, conveyorType: p.conveyorType, configuration, walkway: Boolean(p.walkway), showCargo: Boolean(p.showCargo),
    headEnclosed, tailEnclosed,
    supportXs: Array.isArray(p.supportXs) ? p.supportXs : null, // posisi kaki khusus (mis. bebas jalan di kolong)
    spanLength, slopeDeg, slopeRad, halfW, innerW, tailX, headX, tailY, runLen, inletS, inletTopY,
    dischargeOutY, walkwayW, trussHalfW, catwalkZ, trussStartS, runToWorld,
  };
}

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
  id: 'enclosedConveyor',
  code: 'V',
  label: 'Conveyor tertutup',
  icon: 'conveyor-belt',
  presets: {
    'Ringkas 10 m — Inspeksi Detail (Tanjakan 15°)': { conveyorType: 'belt', configuration: 'inclined', spanLength: 10, walkway: true, cargoType: 'Gandum', showCargo: true, color: 'Abu Baja' },
    'Sabuk Tertutup — Tanjakan 15° (Hi Roller / Bruks · Gandum)': { conveyorType: 'belt', configuration: 'inclined', spanLength: 18, walkway: true, cargoType: 'Gandum', showCargo: true, color: 'Abu Baja' },
    'Sabuk Tertutup — Datar Dermaga 1,20 m (Cocok Eco-Hopper)': { conveyorType: 'belt', configuration: 'apron', spanLength: 18, walkway: true, cargoType: 'Gandum', showCargo: true, color: 'Abu Baja' },
    'Sabuk Tertutup — Galeri Tinggi 6,4 m (Lintas Truk)': { conveyorType: 'belt', configuration: 'gallery', spanLength: 24, walkway: true, cargoType: 'Jagung', showCargo: true, color: 'Biru' },
    'Rantai Tertutup — Datar Dermaga (Bühler RFKG / Tramco)': { conveyorType: 'chain', configuration: 'apron', spanLength: 18, walkway: true, cargoType: 'Jagung', showCargo: true, color: 'Abu Baja' },
    'Rantai Tertutup — Tanjakan 15° (Tanpa Catwalk · Kuning)': { conveyorType: 'chain', configuration: 'inclined', spanLength: 18, walkway: false, cargoType: 'Gandum', showCargo: true, color: 'Kuning' },
  },
  params: {
    conveyorType: {
      label: 'Tipe conveyor',
      value: 'belt',
      options: { 'Sabuk Tertutup (Belt)': 'belt', 'Rantai Tertutup (Chain)': 'chain' },
    },
    configuration: {
      label: 'Susunan jalur',
      value: 'inclined',
      options: {
        'Tanjakan Galeri 15°': 'inclined',
        'Datar Dermaga (1,20 m)': 'apron',
        'Galeri Tinggi (6,4 m)': 'gallery',
        'Atap Silo (Tanpa Kaki)': 'roof',
      },
    },
    spanLength: { label: 'Panjang bentang (m)', value: 18, min: 8, max: 260, step: 2 },
    walkway: { label: 'Jalur inspeksi (Catwalk)', value: true },
    cargoType: { label: 'Jenis biji curah', value: 'Gandum', options: Object.keys(GRAIN_COLORS) },
    showCargo: { label: 'Tampilkan aliran biji', value: true },
    color: { label: 'Warna selubung', value: 'Abu Baja', options: Object.keys(CONVEYOR_COLORS) },
  },
  labels: {
    concreteFooting: 'Tapak pondasi beton',
    trestleBasePlate: 'Pelat dasar baja',
    footingAnchorBolt: 'Baut angkur pondasi',
    trestleColumn: 'Tiang menara H-beam',
    trestleGusset: 'Pelat siku penopang',
    trestleCapBeam: 'Balok kepala menara',
    trestleTieBeam: 'Palang pengaku menara',
    trestleXBrace: 'Pengaku silang menara',
    conveyorBedBeam: 'Balok duduk konveyor',
    trussBottomChord: 'Batang tepi bawah rangka',
    trussPost: 'Tiang rangka galeri',
    trussDiagonal: 'Batang diagonal rangka',
    trussTransom: 'Balok melintang rangka',
    trussLowerTie: 'Pengaku bawah rangka',
    catwalkStringer: 'Balok tepi catwalk',
    catwalkGrating: 'Lantai kisi catwalk',
    catwalkToeBoard: 'Papan tepi pengaman',
    catwalkBracket: 'Konsol penopang catwalk',
    catwalkBrace: 'Siku penopang catwalk',
    catwalkPost: 'Tiang pagar catwalk',
    catwalkEndPost: 'Tiang ujung catwalk',
    catwalkHandrail: 'Pagar pegangan catwalk',
    catwalkEndRail: 'Pagar ujung catwalk',
    ladder: 'Tangga akses',
    ladderLandingBridge: 'Jembatan masuk tangga',
    ladderBridgeRail: 'Pagar jembatan tangga',
    ladderSafetyCage: 'Kurung pengaman tangga',
    ladderSafetyCageBar: 'Batang kurung tangga',
    catwalkEntryStep: 'Anak tangga catwalk',
    catwalkEntryStringer: 'Rangka tangga catwalk',
    catwalkEntryRail: 'Pagar tangga catwalk',
    conveyorTroughPan: 'Palung bawah selubung',
    conveyorBottomPan: 'Dasar palung rantai',
    conveyorInnerLiner: 'Lapisan dalam selubung',
    conveyorTopHood: 'Tudung atas kedap hujan',
    conveyorSideWall: 'Dinding samping selubung',
    casingFlange: 'Sambungan flens modul',
    casingFlangeRoof: 'Flens sambungan atap',
    hatchCoamingFrame: 'Bingkai pintu inspeksi',
    sightWindowFrame: 'Bingkai kaca intip',
    sightWindowGasket: 'Karet kaca intip',
    sightWindowBolt: 'Baut bingkai kaca intip',
    sightWindowGlass: 'Kaca intip selubung',
    explosionVentFrame: 'Bingkai panel ledakan',
    explosionVentPanel: 'Panel pelepas ledakan',
    explosionVentDeflector: 'Tudung pengarah ledakan',
    airBlowerBracket: 'Konsol kipas blower',
    airBlowerVolute: 'Rumah keong blower',
    airBlowerMotor: 'Motor kipas blower',
    airBlowerDuct: 'Pipa udara air-cushion',
    headHoodCheek: 'Dinding tudung kepala',
    headHoodShell: 'Tudung lengkung kepala',
    headSightWindowFrame: 'Bingkai kaca intip kepala',
    headSightWindowGlass: 'Kaca intip tudung kepala',
    headBearingShelf: 'Dudukan bantalan kepala',
    headPillowBlock: 'Rumah bantalan luar kepala',
    driveMountShelf: 'Konsol dudukan motor',
    driveGearbox: 'Gearbox penggerak kepala',
    driveMotor: 'Motor listrik penggerak',
    driveMotorFin: 'Sirip pendingin motor',
    driveSafetyGuard: 'Pelindung penggerak kuning',
    controlCabinet: 'Panel kontrol listrik',
    statusBeaconPole: 'Tiang lampu status',
    pullCordCable: 'Tali sakelar darurat',
    pullCordSwitch: 'Sakelar tali darurat',
    tailTakeUpRail: 'Rel pemandu take-up ekor',
    tailTakeUpEndStop: 'Penahan ujung take-up',
    tailCasingWall: 'Dinding rumah puli ekor',
    tailEndPlate: 'Penutup ujung ekor',
    inletHopperWall: 'Corong terima muatan',
    inletFlange: 'Flens corong masuk',
    inletRubberSkirt: 'Karet penyegel masuk',
    headDischargeChute: 'Corong buang kepala',
    headDischargeFlange: 'Flens corong buang',
    headDischargeSkirt: 'Karet corong buang',
    headPulleyGroup: 'Puli kepala & poros',
    tailTakeUpGroup: 'Unit pengencang ekor',
    tailPillowBlock: 'Bantalan geser ekor',
    tailTakeUpScrew: 'Batang ulir pengencang',
    beltCleats: 'Sabuk & cleat pengangkut',
    chainFlights: 'Pelat rantai pemindah',
    internalGrainStream: 'Aliran biji di dalam',
    dischargeGrainPour: 'Curahan biji corong buang',
    inspectionHatchTail: 'Pintu inspeksi ekor',
    inspectionHatchHead: 'Pintu inspeksi kepala',
    dischargeGateBlade: 'Gerbang corong buang',
    dischargeGateActuator: 'Aktuator gerbang buang',
    statusBeaconLamp: 'Lampu status operasi',
  },

  create(p) {
    const a = new Asset('enclosedConveyor');
    const R = a.root;
    const spec = computeSpec(p);

    const mats = {
      body: paintedPlate(CONVEYOR_COLORS[p.color] ?? CONVEYOR_COLORS['Abu Baja'], 0.46),
      motor: paintedPlate('#35587a', 0.44),
      interiorDark: new THREE.MeshStandardMaterial({ color: 0x1b1e22, roughness: 0.84, metalness: 0.20 }),
      pullCordRed: new THREE.MeshStandardMaterial({ color: 0xc93428, roughness: 0.65, metalness: 0.10 }),
      glass: new THREE.MeshStandardMaterial({
        color: 0xaed0e4,
        roughness: 0.08,
        metalness: 0.22,
        envMapIntensity: 1.4,
        transparent: true,
        opacity: 0.34,
        depthWrite: false,
      }),
      grain: getGrainMaterial(p.cargoType),
    };

    const worldRoot = new THREE.Group();
    worldRoot.name = 'conveyorWorldRoot';
    const runRoot = new THREE.Group();
    runRoot.name = 'conveyorRunRoot';
    runRoot.position.set(spec.tailX, spec.tailY, 0);
    runRoot.rotation.z = spec.slopeRad;
    R.add(worldRoot, runRoot);

    worldRoot.updateMatrixWorld(true);
    runRoot.updateMatrixWorld(true);
    buildTrestleAndTruss(spec, worldRoot, runRoot);
    const housingInfo = buildConveyorHousing(spec, mats, worldRoot, runRoot);
    const mech = buildConveyorMechanisms(spec, housingInfo, mats, worldRoot, runRoot);

    shadowAll(R);

    // --- Joint (R-KIN-01 & R-KIN-02) ---
    a.addJoint('beltRun', { label: 'Gerak sabuk / rantai', type: 'fn', min: 0, max: 1, value: 0, unit: '', apply: mech.applyBeltRun });
    a.addJoint('inspectionHatch', { label: 'Buka pintu inspeksi', type: 'fn', min: 0, max: 95, value: 0, unit: '°', apply: mech.applyInspectionHatch });
    a.addJoint('dischargeGate', { label: 'Gerbang corong buang', type: 'fn', min: 0, max: 1, value: 1, unit: '', apply: mech.applyDischargeGate });
    a.addJoint('cargoFlow', { label: 'Aliran biji curah', type: 'fn', min: 0, max: 1, value: 0.85, unit: '', apply: mech.applyCargoFlow });
    a.addJoint('takeUpTension', { label: 'Pengencang ulir ekor', type: 'fn', min: 0, max: housingInfo.takeUpTravel, value: 0.10, unit: 'm', apply: mech.applyTakeUp });
    a.addJoint('statusBeacon', { label: 'Lampu status operasi', type: 'fn', min: 0, max: 1, value: 1, unit: '', apply: mech.applyBeacon });

    // --- Socket bertipe (selaras pengetahuan/model-domain.md) ---
    const inPos = housingInfo.inletWorld;
    const outPos = housingInfo.dischargeWorld;
    const tailLink = spec.runToWorld(0, 0, 0);
    const headLink = spec.runToWorld(spec.runLen, 0, 0);
    a.addSocket('feedIn', R, inPos.x, inPos.y, 0, { type: 'grain_intake' });
    a.addSocket('dischargeOut', R, outPos.x, outPos.y, 0, { type: 'grain_drop' });
    a.addSocket('inlet', R, tailLink.x, tailLink.y, 0, { type: 'conveyor_link' });
    a.addSocket('outlet', R, headLink.x, headLink.y, 0, { type: 'conveyor_link' });

    // --- Sudut kamera close-up QC ---
    const hCenter = housingInfo.headCenterWorld;
    const midPt = spec.runToWorld(spec.runLen * 0.5, 0.1, 0);
    a.views = {
      'Stasiun kepala & penggerak': {
        cam: [hCenter.x + 2.8, hCenter.y + 1.4, 3.6],
        target: [hCenter.x - 0.5, hCenter.y, 0.2],
      },
      'Stasiun ekor & corong masuk': {
        cam: [inPos.x - 2.6, inPos.y + 1.4, 3.4],
        target: [inPos.x, inPos.y - 0.25, 0],
      },
      'Kaca intip & pintu inspeksi (+Z)': {
        cam: [midPt.x + 1.4, midPt.y + 0.6, 3.2],
        target: [midPt.x, midPt.y, 0.2],
      },
      'Jalur inspeksi & tangga (-Z)': {
        cam: [hCenter.x - 4.5, hCenter.y + 1.2, -5.8],
        target: [midPt.x, midPt.y, -1.0],
      },
    };

    // --- Siklus Demo (t = 0..1) ---
    a.demoDuration = 8;
    a.demo = (t) => {
      a.set('beltRun', (t * 2) % 1);
      a.set('statusBeacon', 1);
      a.set('dischargeGate', 1);
      a.set('cargoFlow', 0.88);
      a.set('inspectionHatch', sampleKeyframes(t, [
        [0.00, 0],
        [0.18, 0],
        [0.32, 90],
        [0.62, 90],
        [0.78, 0],
        [1.00, 0],
      ]));
    };

    return a;
  },
};
