/* ============================================================================
 * KARTU ASET — Truk Curah Biji-Bijian (Dry Bulk Grain Truck)
 * ----------------------------------------------------------------------------
 * Kode QC   : T
 * Kategori  : kendaraan/bulk-truck
 * Sumber    : 📐 REF-014 Hino 500 FM 260 JD / Volvo FMX 6×4 Tipper (9,0×2,5×3,35 m,
 *                10 roda 11.00R20, bak ~22 m³) & Timpte Super Hopper / Wilson Pacesetter
 *                40 ft Grain Hopper Trailer (16,5×2,5×3,45 m, 18 roda, 2 corong bawah
 *                clearance 0,68 m, terpal gulung anti-hujan)
 *             👤 Adaptasi mekanik bak/tailgate/silinder 4 tingkat Portacaba
 *                (site-shared/machines.js) & inspirasi kabin RedCabTractor (tractors.js)
 *             👤 Konvensi arah model-domain.md & H Eco-Hopper: +X depan (searah lorong
 *                underBay), -X belakang, +Y atas, y = 0 permukaan lantai jalan/dermaga
 *             ❓ 4 pilihan warna kabin, terpal gulung penuh di kedua varian
 * Parameter : truckType (tipper / hopperTrailer), cargoType (Gandum / Jagung),
 *             showCargo (boolean), cabColor (Hijau / Putih / Merah / Biru)
 * Joint     : tarpOpen (0..1), cargoLevel (0..1), tipAngle (0..48° tipper),
 *             hopperGate (0..1 hopper), articulation (-70..+70° hopper),
 *             trailerPitch (-4..+4° hopper, angguk trailer di fifth wheel; + = ekor turun),
 *             rearBogie & trailerBogie (-6..+6°, ayun bogie tandem penyeimbang) — ketiganya
 *             diatur otomatis oleh a.groundFit.place() agar semua ban menapak di ramp,
 *             landingGear (0..1 hopper), steerAngle (-35..+35°), wheelTravel (-30..+30 m)
 * Socket    : cargoBedIn (grain_intake), cargoDischargeOut (grain_drop),
 *             wheelCenter (truck_lane)
 * ============================================================================ */
import { bulk, choices, variants } from '../work-trucks/catalog.js';
import flatbed from '../flatbed-truck/index.js';
import * as THREE from 'three';
import { Asset } from '../../../core/asset.js';
import { paint, paintedPlate } from '../../../core/materials.js';
import { shadowAll, canvasTexture } from '../../../core/helpers.js';
import { smooth } from '../../../core/anim.js';
import { createRng } from '../../../core/rng.js';
import { buildCabAndChassis, WHEEL_R, BOGIE_MAX } from './cab.js';
import { buildTipperBody } from './tipper.js';
import { buildHopperTrailer, TRAILER_PITCH_MAX } from './hopper-trailer.js';

const CAB_COLORS = {
  Hijau: '#2a6f44', // 📐 hijau khas truk curah Hino 500
  Putih: '#e4e7ec', // 📐 putih armada industri
  Merah: '#c94128', // 👤 merah inspirasi RedCabTractor Portacaba
  Biru: '#1f5fa8',  // 📐 biru armada pelabuhan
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

// Satu sumber kebenaran dimensi jalan raya nyata per varian (R-SCALE-01, 📐 REF-014).
const TRUCK_SPECS = {
  tipper: {
    label: 'Bak Curah Berterpal 6×4',
    totalLength: 9.00,
    bodyW: 2.48,
    totalHeight: 3.35,
    cabX0: 1.85,
    cabX1: 4.38,     // bumper sampai +4.50 m
    cabTopY: 3.05,
    highRoof: false,
    frontAxleX: 3.05,
    rearAxles: [-1.45, -2.77],
    chassisX0: -4.40,
    chassisX1: 4.35,
    railYBot: 0.78,
    railYTop: 1.06,
    railZ: 0.44,     // +10,6 cm bersih dari ban depan saat belok ±35° (R-COLL-03)!
    isTractor: false,
    hingeX: -4.22,
    hingeY: 1.34,
    bedXMin: -4.45,
    bedXMax: 1.55,
    bedW: 2.46,
    bedH: 1.60,
    hoistBaseX: -0.72,  // +28 cm bersih di depan rumah gardan (-1,45 m)!
    hoistBaseY: 0.88,
    hoistTopX0: 0.92,
    skipCrossRange: [-0.98, 1.05], // bebas palang silang di ruang kerja silinder jungkit!
  },
  hopperTrailer: {
    label: 'Hopper Biji Tertutup 40 ft',
    totalLength: 16.50,
    bodyW: 2.48,
    totalHeight: 3.45,
    cabX0: 5.55,
    cabX1: 8.12,     // bumper sampai +8.24 m
    cabTopY: 3.22,   // + roof air deflector s.d. 3.45 m
    highRoof: true,
    frontAxleX: 6.82,
    rearAxles: [3.35, 2.03],
    chassisX0: 1.45,
    chassisX1: 8.10,
    railYBot: 0.78,
    railYTop: 1.06,
    railZ: 0.44,
    isTractor: true,
    fifthX: 2.75,
    fifthY: 1.30,    // +12 cm bersih di atas spakbor tandem traktor saat belok ±35°!
    tubYBot: 1.56,
    tubYTop: 3.24,
    hopperBotY: 0.68,
  },
};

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
  id: 'bulkTruck',
  code: 'T',
  label: 'Truk curah biji-bijian',
  icon: 'truck',
  presets: {
    'Bak Curah Berterpal 6×4 (Hino/Volvo · Gandum)': {
      truckType: 'tipper',
      cargoType: 'Gandum',
      showCargo: true,
      cabColor: 'Hijau',
    },
    'Bak Curah Berterpal 6×4 (Kosong · QC Bak)': {
      truckType: 'tipper',
      cargoType: 'Gandum',
      showCargo: false,
      cabColor: 'Putih',
    },
    'Hopper Biji Tertutup 40 ft (Timpte · Jagung)': {
      truckType: 'hopperTrailer',
      cargoType: 'Jagung',
      showCargo: true,
      cabColor: 'Merah',
    },
    'Hopper Biji Tertutup 40 ft (Putih · Gandum)': {
      truckType: 'hopperTrailer',
      cargoType: 'Gandum',
      showCargo: true,
      cabColor: 'Putih',
    },
    ...variants(bulk),
  },
  params: {
    truckType: {
      label: 'Tipe truk curah',
      value: 'tipper',
      options: {
        'Bak curah berterpal 6×4 (10 roda)': 'tipper',
        'Hopper biji tertutup 40 ft (18 roda)': 'hopperTrailer',
        ...choices(bulk),
      },
    },
    cargoType: {
      label: 'Jenis biji curah',
      value: 'Gandum',
      options: Object.keys(GRAIN_COLORS),
    },
    showCargo: { label: 'Tampilkan muatan biji', value: true },
    cabColor: {
      label: 'Warna kabin',
      value: 'Hijau',
      options: Object.keys(CAB_COLORS),
    },
  },
  labels: {
    truckCab: 'Kabin pengemudi cab-over',
    truckCabRoof: 'Atap kabin pengemudi',
    cabDashboard: 'Dasbor interior kabin',
    cabSteeringWheel: 'Setir kemudi pengemudi',
    cabSeatBack: 'Kursi pengemudi & penumpang',
    cabRoofDeflector: 'Deflektor angin atap kabin',
    cabBumper: 'Bumper depan baja',
    cabGrilleRecess: 'Gril radiator depan',
    cabWindshieldFrame: 'Bingkai karet kaca depan utuh',
    cabWindshieldGlass: 'Kaca depan kabin',
    cabWiperPivot: 'Poros wiper kaca depan',
    cabWiperArm: 'Lengan wiper kaca depan',
    cabWiperBlade: 'Bilah karet wiper',
    cabSideWinFrame: 'Bingkai karet kaca pintu utama',
    cabSideWinGlass: 'Kaca pintu utama',
    cabRearQuarterFrame: 'Bingkai karet kaca samping belakang',
    cabRearQuarterGlass: 'Kaca samping belakang (quarter glass)',
    cabDoorOutline: 'Garis pintu kabin',
    cabGrabHandle: 'Pegangan naik pilar B',
    cabSunVisor: 'Sun visor kaca depan',
    cabSunVisorBracket: 'Braket pengikat sun visor',
    cabSafetyBeacon: 'Lampu suar kerja atap kabin',
    cabMirrorHousing: 'Spion utama',
    cabEntryStep: 'Tangga naik pintu kabin',
    exhaustStack: 'Cerobong knalpot tegak',
    chassisMainRail: 'Balok sasis I-beam utama',
    driveShaftMain: 'Poros penggerak (driveshaft)',
    fuelTank: 'Tangki bahan bakar',
    hydraulicOilTank: 'Tangki oli hidrolik jungkit',
    batteryBox: 'Kotak aki samping',
    airBrakeTank: 'Tabung udara rem',
    rearMudguard: 'Spakbor lengkung tandem belakang',
    rearMudflap: 'Penahan lumpur karet',
    rearLampCarrierBeam: 'Palang dudukan lampu belakang',
    rearUnderrideBar: 'Palang pelindung belakang',
    truckWheelFrontTyre: 'Ban depan kemudi (lathe)',
    truckWheelRearTyre: 'Ban ganda tandem belakang',
    fifthWheelPlate: 'Kopling fifth wheel',
    tipperBed: 'Bak curah jungkit berongga',
    bedCabCanopy: 'Kanopi pelindung atap kabin',
    tipperTailgate: 'Pintu belakang bak (tailgate)',
    tailgateHingePin: 'Pin engsel sudut pintu belakang',
    hoistLowerTrunnionPin: 'Pin putar bawah silinder jungkit',
    hoistUpperTrunnionPin: 'Pin putar atas silinder jungkit',
    tipperHoistStage_1: 'Silinder hidrolik jungkit tingkat 1',
    tipperHoistStage_2: 'Silinder hidrolik jungkit tingkat 2',
    tipperHoistStage_3: 'Silinder hidrolik jungkit tingkat 3',
    tipperHoistStage_4: 'Silinder hidrolik jungkit tingkat 4',
    tarpSheet: 'Lembaran terpal gulung anti-hujan',
    tarpRollTube: 'Batang penggulung terpal',
    tarpBows: 'Busur penyangga terpal',
    bulkCargoPile: 'Muatan biji curah di bak',
    tipperCargoPour: 'Aliran tuang biji belakang',
    hopperTrailer: 'Trailer hopper biji 40 ft',
    hopperSideWall: 'Dinding samping aluminium hopper',
    hopperBowl_1: 'Corong bongkar bawah depan',
    hopperBowl_2: 'Corong bongkar bawah belakang',
    hopperTrapGate_1: 'Pintu geser corong depan',
    hopperTrapGate_2: 'Pintu geser corong belakang',
    hopperGateRail: 'Rel pemandu pintu geser corong',
    hopperCrankWheel: 'Roda engkol pintu corong',
    hopperCrankBracket: 'Braket penyangga poros engkol',
    tractorAirLine: 'Selang udara rem & listrik trailer',
    hopperCargoPour_1: 'Aliran tuang biji corong depan',
    hopperCargoPour_2: 'Aliran tuang biji corong belakang',
    hopperCargoFront: 'Muatan biji kompartemen depan',
    hopperCargoRear: 'Muatan biji kompartemen belakang',
    trailerLandingGear: 'Kaki penyangga trailer (landing gear)',
    trailerLadderRail: 'Tangga naik belakang trailer',
    trailerTopPlatform: 'Platform intip atas belakang',
    trailerPlatformRail: 'Pagar pengaman platform belakang',
    trailerWheelRearTyre: 'Ban ganda tandem trailer',
  },

  create(p) {
    const isHopper = p.truckType === 'hopperTrailer';
    const spec = isHopper ? TRUCK_SPECS.hopperTrailer : TRUCK_SPECS.tipper;
    const cabHex = CAB_COLORS[p.cabColor] ?? CAB_COLORS.Hijau;

    if (bulk[p.truckType]) return flatbed.create({ ...p, preset:p.truckType, workCabHex:cabHex });
    const a = new Asset('bulkTruck');

    const mats = {
      cab: paintedPlate(cabHex, 0.44),
      cabInterior: new THREE.MeshStandardMaterial({ color: 0x181d25, roughness: 0.92, metalness: 0.05 }),
      seat: new THREE.MeshStandardMaterial({ color: 0x333c48, roughness: 0.86, metalness: 0.04 }),
      airLineRed: new THREE.MeshStandardMaterial({ color: 0xb92b27, roughness: 0.55, metalness: 0.08 }),
      airLineBlue: new THREE.MeshStandardMaterial({ color: 0x1d4e89, roughness: 0.55, metalness: 0.08 }),
      bed: paintedPlate('#d49e15', 0.48),          // kuning industri bak tipper
      hopperBody: paintedPlate('#d5dbe2', 0.36),   // aluminium bersih hopper trailer
      chrome: new THREE.MeshStandardMaterial({ color: 0xd8dee6, roughness: 0.16, metalness: 0.92 }),
      tarp: new THREE.MeshStandardMaterial({ color: 0x2a3340, roughness: 0.86, metalness: 0.04, side: THREE.DoubleSide }),
      glass: new THREE.MeshStandardMaterial({
        color: 0x2e4e66,
        roughness: 0.08,
        metalness: 0.28,
        transparent: true,
        opacity: 0.44,
      }),
      headlamp: new THREE.MeshStandardMaterial({ color: 0xfff8e2, emissive: 0xffecc0, emissiveIntensity: 1.6, roughness: 0.25 }),
      taillamp: new THREE.MeshStandardMaterial({ color: 0xcc2820, emissive: 0xd9251b, emissiveIntensity: 1.3, roughness: 0.3 }),
      amberLight: new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xf59e0b, emissiveIntensity: 1.4, roughness: 0.25 }),
      grain: getGrainMaterial(p.cargoType),
    };

    // 1. Kabin depan & rangka sasis + 10 roda traktor (InstancedMesh)
    const cabRig = buildCabAndChassis(a.root, spec, mats);

    // 2. Bodi curah sesuai varian (Bak Jungkit 6×4 vs Hopper Trailer 40 ft)
    let tipperRig = null;
    let hopperRig = null;
    if (isHopper) {
      hopperRig = buildHopperTrailer(a.root, spec, mats, { showCargo: Boolean(p.showCargo), grain: p.cargoType, fifthTilt: cabRig.fifthTilt });
    } else {
      tipperRig = buildTipperBody(a.root, spec, mats, { showCargo: Boolean(p.showCargo), grain: p.cargoType });
    }

    let curSteerRad = 0;
    let curSpinRad = 0;
    const syncWheels = () => {
      cabRig.wheelSet.sync(curSteerRad, curSpinRad);
      if (hopperRig) hopperRig.wheelSet.sync(0, curSpinRad);
    };

    // Aliran biji (§202) jatuh ke permukaan tempat truk berdiri; cargoVolumes = tumpukan di bak (tujuan aliran hopper & silo)
    const rig = isHopper ? hopperRig : tipperRig;
    a.grainStreams = rig.streams;
    a.cargoVolumes = rig.cargoVolumes;
    const ground = new THREE.Vector3();
    for (const s of rig.streams) s.set({ floor: () => a.root.getWorldPosition(ground).y + 0.02 });
    a.onUpdate((time, dt) => { for (const s of rig.streams) s.step(dt); });

    // --- 3. Daftarkan Joint Terkelompok (R-KIN-01 & R-KIN-02) ---
    a.addJoint('tarpOpen', {
      label: 'Buka terpal anti-hujan',
      group: 'Muatan & Terpal',
      type: 'fn',
      min: 0,
      max: 1,
      value: 0.85,
      unit: '',
      apply: (v) => (isHopper ? hopperRig.applyTarp(v) : tipperRig.applyTarp(v)),
    });

    a.addJoint('cargoLevel', {
      label: 'Isi muatan biji',
      group: 'Muatan & Terpal',
      type: 'fn',
      min: 0,
      max: 1,
      value: p.showCargo ? 0.82 : 0,
      unit: '',
      apply: (v) => (isHopper ? hopperRig.applyCargo(v) : tipperRig.applyCargo(v)),
    });

    if (!isHopper) {
      a.addJoint('tipAngle', {
        label: 'Sudut jungkit bak',
        group: 'Bongkar Muat',
        type: 'fn',
        min: 0,
        max: 48,
        value: 0,
        unit: '°',
        apply: (deg) => tipperRig.applyTip(deg),
        pivots: [
          { obj: tipperRig.bedPivot, axis: 'z', sign: 1 },
          { obj: tipperRig.gatePivot, axis: 'z', sign: -1 },
        ],
      });
    } else {
      a.addJoint('hopperGate', {
        label: 'Buka pintu corong bawah',
        group: 'Bongkar Muat',
        type: 'fn',
        min: 0,
        max: 1,
        value: 0,
        unit: '',
        apply: (v) => hopperRig.applyGate(v),
      });

      a.addJoint('articulation', {
        label: 'Belok trailer (Fifth Wheel)',
        group: 'Sasis & Kemudi',
        type: 'fn',
        min: -70,
        max: 70,
        value: 0,
        unit: '°',
        apply: (deg) => hopperRig.applyArticulation(deg),
        pivots: [{ obj: hopperRig.trailerPivot, axis: 'y', sign: 1 }],
      });

      a.addJoint('trailerPitch', {
        label: 'Angguk trailer (Fifth Wheel)',
        group: 'Sasis & Kemudi',
        type: 'fn',
        min: -TRAILER_PITCH_MAX,
        max: TRAILER_PITCH_MAX,
        value: 0,
        unit: '°',
        apply: (deg) => hopperRig.applyPitch(deg),
        pivots: [{ obj: hopperRig.trailerPivot, axis: 'z', sign: 1 }],
      });

      a.addJoint('landingGear', {
        label: 'Kaki penyangga trailer',
        group: 'Sasis & Kemudi',
        type: 'fn',
        min: 0,
        max: 1,
        value: 0,
        unit: '',
        apply: (v) => hopperRig.applyLandingGear(v),
      });
    }

    a.addJoint('rearBogie', {
      label: 'Ayun bogie tandem belakang',
      group: 'Sasis & Kemudi',
      type: 'fn',
      min: -BOGIE_MAX,
      max: BOGIE_MAX,
      value: 0,
      unit: '°',
      apply: (deg) => {
        cabRig.rearBogie.set(THREE.MathUtils.clamp(deg, -BOGIE_MAX, BOGIE_MAX));
        syncWheels();
      },
      pivots: [{ obj: cabRig.rearBogie.group, axis: 'z', sign: 1 }],
    });
    if (isHopper) {
      a.addJoint('trailerBogie', {
        label: 'Ayun bogie tandem trailer',
        group: 'Sasis & Kemudi',
        type: 'fn',
        min: -BOGIE_MAX,
        max: BOGIE_MAX,
        value: 0,
        unit: '°',
        apply: (deg) => {
          hopperRig.trailerBogie.set(THREE.MathUtils.clamp(deg, -BOGIE_MAX, BOGIE_MAX));
          syncWheels();
        },
        pivots: [{ obj: hopperRig.trailerBogie.group, axis: 'z', sign: 1 }],
      });
    }

    a.addJoint('steerAngle', {
      label: 'Kemudi roda depan',
      group: 'Sasis & Kemudi',
      type: 'fn',
      min: -35,
      max: 35,
      value: 0,
      unit: '°',
      apply: (deg) => {
        curSteerRad = THREE.MathUtils.degToRad(deg);
        syncWheels();
      },
    });

    a.addJoint('wheelTravel', {
      label: 'Gelinding roda (jarak)',
      group: 'Sasis & Kemudi',
      type: 'fn',
      min: -30,
      max: 30,
      value: 0,
      unit: 'm',
      apply: (dist) => {
        curSpinRad = -dist / WHEEL_R;
        syncWheels();
      },
    });

    // --- 4. Daftarkan Socket Bertipe (model-domain.md) ---
    const inAnchor = isHopper ? hopperRig.bedInAnchor : tipperRig.bedInAnchor;
    const outAnchor = isHopper ? hopperRig.bedOutAnchor : tipperRig.bedOutAnchor;
    a.addSocket('cargoBedIn', inAnchor, 0, 0, 0, { type: 'grain_intake' });
    a.addSocket('cargoDischargeOut', outAnchor, 0, 0, 0, { type: 'grain_drop' });
    a.addSocket('wheelCenter', a.root, 0, 0, 0, { type: 'truck_lane' });

    // --- Penapak tanah (bidang XY jalan): semua ban menapak di permukaan tak rata (ramp) ---
    // Tak diketahui: tinggi y0 & angguk sasis, ayun bogie tandem, (+ angguk trailer & bogie trailer).
    // Syarat: celah ban = 0 untuk gandar depan, 2 gandar tandem, (+ 2 gandar trailer) → Newton numerik kecil.
    // place(x, groundAt) mengatur joint & mengembalikan {y, pitch} untuk holder induk (posisi x, rotasi z).
    const bogieT = { px: cabRig.rearBogie.px, py: cabRig.rearBogie.py };
    const trl = isHopper
      ? { ax: hopperRig.pitchAxis, kx: spec.fifthX, bx: hopperRig.trailerBogie.px, by: hopperRig.trailerBogie.py, axles: hopperRig.axlesLocal }
      : null;
    const rot = (px, py, cx, cy, ang) => {
      const c = Math.cos(ang);
      const sn = Math.sin(ang);
      return [cx + c * (px - cx) - sn * (py - cy), cy + sn * (px - cx) + c * (py - cy)];
    };
    const gaps = (x, u, groundAt) => {
      const [y0, pitch, b1, tp, b2] = u;
      const toWorld = (px, py) => {
        const c = Math.cos(pitch);
        const sn = Math.sin(pitch);
        return [x + c * px - sn * py, y0 + sn * px + c * py];
      };
      const gap = ([wx, wy]) => wy - WHEEL_R - groundAt(wx);
      const out = [gap(toWorld(spec.frontAxleX, WHEEL_R))];
      for (const rx of spec.rearAxles) out.push(gap(toWorld(...rot(rx, WHEEL_R, bogieT.px, bogieT.py, b1))));
      if (trl) {
        for (const tx of trl.axles) {
          const [lx, ly] = rot(tx, WHEEL_R, trl.bx, trl.by, b2); // rangka lokal trailer (x dari kingpin)
          out.push(gap(toWorld(...rot(trl.kx + lx, ly, trl.ax.x, trl.ax.y, tp))));
        }
      }
      return out;
    };
    const solve = (A, bvec) => {
      const n = bvec.length;
      const m = A.map((row, i) => [...row, bvec[i]]);
      for (let c = 0; c < n; c++) {
        let piv = c;
        for (let r = c + 1; r < n; r++) if (Math.abs(m[r][c]) > Math.abs(m[piv][c])) piv = r;
        [m[c], m[piv]] = [m[piv], m[c]];
        if (Math.abs(m[c][c]) < 1e-12) return null;
        for (let r = 0; r < n; r++) {
          if (r === c) continue;
          const f = m[r][c] / m[c][c];
          for (let k = c; k <= n; k++) m[r][k] -= f * m[c][k];
        }
      }
      return m.map((row, i) => row[n] / row[i]);
    };
    const D2R = Math.PI / 180;
    const lims = [null, null, BOGIE_MAX * D2R, TRAILER_PITCH_MAX * D2R, BOGIE_MAX * D2R];
    a.groundFit = {
      wheelR: WHEEL_R,
      place: (x, groundAt) => {
        const fx = spec.frontAxleX;
        const rx = (spec.rearAxles[0] + spec.rearAxles[1]) * 0.5;
        const hf = groundAt(x + fx);
        const hr = groundAt(x + rx);
        const pitch0 = Math.atan2(hf - hr, fx - rx);
        const u = [hr - Math.sin(pitch0) * rx, pitch0, 0];
        if (trl) u.push(0, 0);
        const n = u.length;
        for (let it = 0; it < 12; it++) {
          const r = gaps(x, u, groundAt);
          if (Math.max(...r.map(Math.abs)) < 1e-5) break;
          const J = r.map(() => new Array(n).fill(0));
          for (let j = 0; j < n; j++) {
            const up = u.slice();
            up[j] += 1e-5;
            const rp = gaps(x, up, groundAt);
            for (let i = 0; i < n; i++) J[i][j] = (rp[i] - r[i]) / 1e-5;
          }
          const du = solve(J, r.map((v) => -v));
          if (!du) break;
          for (let j = 0; j < n; j++) {
            u[j] += du[j];
            if (lims[j]) u[j] = THREE.MathUtils.clamp(u[j], -lims[j], lims[j]);
          }
        }
        a.set('rearBogie', u[2] / D2R);
        if (trl) {
          a.set('trailerPitch', u[3] / D2R);
          a.set('trailerBogie', u[4] / D2R);
        }
        return { y: u[0], pitch: u[1] };
      },
    };

    a.qcMetrics = {
      spec,
      isHopper,
      getState: () => (isHopper ? hopperRig.getState() : tipperRig.getState()),
    };

    // --- 5. Siklus Demo Halus (t = 0..1, 0 teleport, aman di atas y = 0!) ---
    a.demoDuration = 14;
    if (!isHopper) {
      const tarpKeys = [
        [0.00, 1.0],
        [0.24, 1.0],
        [0.34, 0.0], // tutup terpal anti-hujan saat jalan
        [0.54, 0.0],
        [0.62, 1.0], // buka terpal sebelum bongkar
        [1.00, 1.0],
      ];
      const cargoKeys = [
        [0.00, 0.05],
        [0.22, 0.92], // terisi di bawah Eco-Hopper
        [0.68, 0.92],
        [0.86, 0.05], // mengalir keluar saat bak jungkit
        [1.00, 0.05],
      ];
      const tipKeys = [
        [0.00, 0],
        [0.60, 0],
        [0.74, 44],   // jungkit bak 44°
        [0.84, 44],
        [0.96, 0],    // turun kembali
        [1.00, 0],
      ];
      const travelKeys = [
        [0.00, 0],
        [0.34, 0],
        [0.56, 12],   // roda bergelinding berjalan
        [0.94, 12],
        [1.00, 0],
      ];
      a.demo = (t) => {
        a.set('tarpOpen', sampleKeyframes(t, tarpKeys));
        a.set('cargoLevel', p.showCargo ? sampleKeyframes(t, cargoKeys) : 0);
        a.set('tipAngle', sampleKeyframes(t, tipKeys));
        a.set('wheelTravel', t < 0.94 ? sampleKeyframes(t, travelKeys) : 12);
        a.set('steerAngle', 0);
      };
    } else {
      const tarpKeys = [
        [0.00, 1.0],
        [0.24, 1.0],
        [0.34, 0.0], // tutup terpal saat perjalanan
        [0.88, 0.0],
        [0.96, 1.0],
        [1.00, 1.0],
      ];
      const cargoKeys = [
        [0.00, 0.05],
        [0.24, 0.92],
        [0.62, 0.92],
        [0.84, 0.05], // mengalir keluar lewat 2 corong bawah
        [1.00, 0.05],
      ];
      const gateKeys = [
        [0.00, 0],
        [0.60, 0],
        [0.68, 1.0], // buka 2 pintu corong bawah
        [0.82, 1.0],
        [0.88, 0],
        [1.00, 0],
      ];
      const artKeys = [
        [0.00, 0],
        [0.36, 0],
        [0.46, 14],  // belok halus saat bermanuver
        [0.56, 0],
        [1.00, 0],
      ];
      a.demo = (t) => {
        a.set('tarpOpen', sampleKeyframes(t, tarpKeys));
        a.set('cargoLevel', p.showCargo ? sampleKeyframes(t, cargoKeys) : 0);
        a.set('hopperGate', sampleKeyframes(t, gateKeys));
        a.set('articulation', sampleKeyframes(t, artKeys));
        a.set('landingGear', 0);
        a.set('steerAngle', sampleKeyframes(t, artKeys) * 1.2);
        a.set('wheelTravel', t >= 0.34 && t <= 0.58 ? ((t - 0.34) / 0.24) * 14 : 0);
      };
    }

    a.info = {
      length: +spec.totalLength.toFixed(2),
      width: +spec.bodyW.toFixed(2),
      height: +spec.totalHeight.toFixed(2),
    };

    a.views = isHopper
      ? {
          'Keseluruhan (¾ Depan)': { cam: [13, 6.2, 11], target: [0, 1.8, 0] },
          'Kabin & Fifth Wheel': { cam: [11, 3.2, 6.2], target: [5.5, 1.8, 0] },
          '2 Corong Bawah & Engkol': { cam: [-1.5, 1.6, 5.8], target: [-2.5, 1.1, 0] },
          'Atap Terpal & Tangga Belakang': { cam: [-13, 5.8, 5.5], target: [-3.5, 2.5, 0] },
        }
      : {
          'Keseluruhan (¾ Depan)': { cam: [8.5, 4.4, 7.6], target: [0, 1.7, 0] },
          'Kabin & Roda Kemudi': { cam: [7.2, 2.2, 4.8], target: [3.0, 1.4, 0] },
          'Bak Curah & Terpal': { cam: [-6.8, 4.8, 5.4], target: [-1.2, 2.2, 0] },
          'Silinder Jungkit & Pintu Belakang': { cam: [-6.8, 2.6, 5.2], target: [-2.2, 1.7, 0] },
        };

    shadowAll(a.root);
    return a;
  },
};
