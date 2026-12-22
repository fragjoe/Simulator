/* ============================================================================
 * KARTU ASET — Grab Crane Pelabuhan / Mobile Harbor Crane (MHC)
 * ----------------------------------------------------------------------------
 * Kode QC   : G
 * Kategori  : alat/grab-crane
 * Sumber    : 📐 REF-013 Liebherr LHM 550 (154 t, boom 54 m, menara 35,9 m,
 *                tapak outrigger 13,5×13,5 m, undercarriage 20,7 m, 1.500–2.000 TPH)
 *                & Liebherr LHM 420 (124 t, boom 48 m, menara 32,8 m, tapak 12,5×12,5 m)
 *             👤 Adaptasi rancangan MHC Portacaba (mobile-harbor-crane.js &
 *                mhc-attachments.js: 16 bogie ban ganda, 4 outrigger X, kabin atas
 *                panoramik berkaca lantai, 2 silinder luffing, 4 alat ujung cepat-ganti)
 *             👤 Konvensi arah model-domain.md: sasis sepanjang X (dermaga),
 *                slew = 0° boom menghadap +Z (laut/kapal), -Z darat, y = 0 lantai dermaga
 *             ❓ Pelat alas outrigger 2,40×1,96 m, LHM 420 memakai 7 baris gandar,
 *                rak parkir alat ujung (quay cradle) dipisah dari aset G
 * Parameter : craneClass (lhm550 / lhm420), attachment (clamshell / hook /
 *             spreader / orangePeel), spreaderSize (20 / 40 / 45), cargoType
 *             (Gandum / Jagung), showCargo (boolean), bodyColor (Kuning / Biru / Merah)
 * Joint     : slew (-180..+180°), luff (13..81°), hoist (4,5..65 m), rotator (-180..+180°),
 *             grabOpen (0..1), grabPayload (0..1), outriggerSwing (0..1),
 *             outriggerJack (0..1), steerAngle (-45..+45°), wheelTravel (-20..+20 m)
 * Socket    : grabMouth (grain_drop, dinamis), quaysideBase (rail_track),
 *             upperCabinEye (FPV), boomTipCam (down-look)
 * API       : getGrabDropState() untuk skenario gabungan K → G → H
 * ============================================================================ */
import * as THREE from 'three';
import { Asset } from '../../../core/asset.js';
import { M, paint, paintedPlate } from '../../../core/materials.js';
import { shadowAll, canvasTexture } from '../../../core/helpers.js';
import { smooth } from '../../../core/anim.js';
import { createRng } from '../../../core/rng.js';
import { buildUndercarriage } from './undercarriage.js';
import { buildHoistHeadAndAttachment } from './attachments.js';
import { buildSuperstructureAndBoom } from './boom.js';

// Satu sumber kebenaran dimensi per kelas crane (R-SCALE-01, 📐 Liebherr LHM 550 & LHM 420 + 👤 Portacaba).
const CRANE_SPECS = {
  lhm550: {
    modelLabel: 'LHM 550',
    swlTonnes: 154,        // 📐 kapasitas angkat maks Liebherr LHM 550
    chassisL: 19.8,        // 📐 panjang bodi sasis (total dengan bumper 20,7 m)
    totalL: 20.7,          // 📐 panjang undercarriage datasheet LHM 550
    chassisW: 6.4,         // 👤 lebar sasis Portacaba
    clearance: 0.85,
    deckBotY: 2.15,        // dasar overhang dek samping (bersih di atas pad outrigger terlipat 1,92 m!)
    deckY: 2.60,           // 👤 permukaan dek kerja sasis
    slewY: 3.60,           // 👤 tinggi pusat cincin putar
    axleLines: 8,          // 📐 8 baris gandar × 2 sisi = 16 bogie ban ganda
    trackW: 5.0,           // 👤 jarak pusat bogie kiri-kanan
    wheelR: 0.76,          // 👤 jari-jari ban heavy-duty
    tireW: 0.42,           // 👤 lebar 1 ban
    dualGap: 0.12,         // 👤 celah antar-ban ganda
    outriggerSpan: 13.5,   // 📐 tapak outrigger 13,5 × 13,5 m (LHM 550)
    tailR: 8.2,            // 👤 radius ayun counterweight belakang
    towerTopY: 35.9,       // 📐 tinggi puncak menara LHM 550
    upperCabY: 24.3,       // 📐 elevasi mata kabin operator atas LHM 550
    boomFootX: 2.5,        // 👤 posisi engsel boom di depan pusat putar
    boomFootY: 18.0,       // 👤 elevasi engsel pangkal boom
    boomLength: 54.0,      // 📐 panjang boom jangkauan maks 54 m (LHM 550)
    luffMinDeg: 13,        // 📐 sudut boom minimum
    luffMaxDeg: 81,        // 📐 sudut boom maksimum
  },
  lhm420: {
    modelLabel: 'LHM 420',
    swlTonnes: 124,        // 📐 kapasitas angkat maks Liebherr LHM 420
    chassisL: 19.1,        // 📐 panjang bodi sasis (total dengan bumper 20,0 m)
    totalL: 20.0,          // 📐 panjang undercarriage datasheet LHM 420
    chassisW: 6.0,         // ❓ proporsional lebih ramping dari LHM 550
    clearance: 0.85,
    deckBotY: 2.12,
    deckY: 2.50,           // ❓ sedikit lebih rendah dari LHM 550
    slewY: 3.50,
    axleLines: 7,          // ❓ 7 baris gandar × 2 sisi = 14 bogie ban ganda
    trackW: 4.7,           // ❓ jarak pusat bogie kiri-kanan
    wheelR: 0.76,
    tireW: 0.42,
    dualGap: 0.12,
    outriggerSpan: 12.5,   // 📐 tapak outrigger 12,5 × 12,5 m (LHM 420)
    tailR: 7.6,            // ❓ radius ayun counterweight LHM 420
    towerTopY: 32.8,       // 📐 tinggi puncak menara LHM 420
    upperCabY: 24.0,       // 📐 elevasi mata kabin operator atas LHM 420
    boomFootX: 2.4,        // ❓ posisi engsel boom
    boomFootY: 16.8,       // ❓ elevasi engsel pangkal boom LHM 420
    boomLength: 48.0,      // 📐 panjang boom jangkauan maks 48 m (LHM 420)
    luffMinDeg: 13,
    luffMaxDeg: 81,
  },
};

const BODY_COLORS = {
  Kuning: '#d6a22c', // 👤/📐 kuning okre khas MHC pelabuhan
  Biru: '#1f5fa8',   // 📐 biru industri pelabuhan
  Merah: '#c94128',  // 📐 merah-oranye crane pelabuhan
};

const GRAIN_COLORS = {
  Gandum: '#d4a84f', // 📐 curah-kering.md
  Jagung: '#e2b63b', // 📐 curah-kering.md
};

// Material biji curah prosedural deterministik (selaras K Kapal Curah, R-DET-01).
const grainMatCache = new Map();
function getGrainMaterial(grainType) {
  if (grainMatCache.has(grainType)) return grainMatCache.get(grainType);
  const baseHex = GRAIN_COLORS[grainType] ?? GRAIN_COLORS.Gandum;
  const baseCol = new THREE.Color(baseHex);
  const tex = canvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, w, h);
    const rng = createRng(grainType === 'Jagung' ? 912 : 811);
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

// Interpolasi keyframe halus (smoothstep antar titik, C1 mulus untuk demo looping).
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
  id: 'grabCrane',
  code: 'G',
  label: 'Grab crane pelabuhan (MHC)',
  icon: 'crane',
  presets: {
    'Liebherr LHM 550 — Capit Curah (Grab)': {
      craneClass: 'lhm550',
      attachment: 'clamshell',
      spreaderSize: '40',
      cargoType: 'Gandum',
      showCargo: true,
      bodyColor: 'Kuning',
    },
    'Liebherr LHM 420 — Capit Curah (Grab)': {
      craneClass: 'lhm420',
      attachment: 'clamshell',
      spreaderSize: '40',
      cargoType: 'Jagung',
      showCargo: true,
      bodyColor: 'Biru',
    },
    'Liebherr LHM 550 — Blok Kait 144 t': {
      craneClass: 'lhm550',
      attachment: 'hook',
      spreaderSize: '40',
      cargoType: 'Gandum',
      showCargo: false,
      bodyColor: 'Kuning',
    },
    'Liebherr LHM 550 — Spreader 40 ft': {
      craneClass: 'lhm550',
      attachment: 'spreader',
      spreaderSize: '40',
      cargoType: 'Gandum',
      showCargo: false,
      bodyColor: 'Merah',
    },
  },
  params: {
    craneClass: {
      label: 'Kelas crane',
      value: 'lhm550',
      options: {
        'Liebherr LHM 550 (154 t · 54 m)': 'lhm550',
        'Liebherr LHM 420 (124 t · 48 m)': 'lhm420',
      },
    },
    attachment: {
      label: 'Alat ujung',
      value: 'clamshell',
      options: {
        'Capit curah 4-tali (Clamshell)': 'clamshell',
        'Blok kait ganda (Ramshorn 144 t)': 'hook',
        'Spreader petikemas (20/40/45 ft)': 'spreader',
        'Capit cakar 6 (Orange Peel)': 'orangePeel',
      },
    },
    spreaderSize: {
      label: 'Ukuran spreader (ft)',
      value: '40',
      options: { '20 ft': '20', '40 ft': '40', '45 ft': '45' },
    },
    cargoType: {
      label: 'Jenis biji curah',
      value: 'Gandum',
      options: Object.keys(GRAIN_COLORS),
    },
    showCargo: { label: 'Tampilkan muatan biji', value: true },
    bodyColor: {
      label: 'Warna cat crane',
      value: 'Kuning',
      options: Object.keys(BODY_COLORS),
    },
  },
  labels: {
    undercarriage: 'Rangka bawah & bogie',
    chassisFrame: 'Rangka sasis utama',
    chassisSpine: 'Tulang punggung sasis',
    chassisDeck: 'Pelat dek sasis',
    chassisSideBeam: 'Balok I-beam samping sasis',
    chassisDeckGrating: 'Lantai kisi dek sasis',
    chassisBumper: 'Bumper sasis',
    chassisChevron: 'Strip bahaya bumper',
    chassisPlacard: 'Rambu bahaya ayun belakang',
    chassisHeadlamp: 'Lampu depan sasis',
    chassisTaillamp: 'Lampu belakang sasis',
    chassisBeacon: 'Lampu suar sudut sasis',
    chassisStair: 'Tangga akses sasis',
    chassisStairStep: 'Anak tangga kisi sasis',
    chassisDeckRailTop: 'Pagar atas dek sasis',
    slewingPedestal: 'Pedestal cincin putar',
    slewingFlangeRing: 'Flens cincin putar',
    bogieFork: 'Garpu kemudi bogie',
    bogieTyre: 'Ban ganda bogie',
    bogieRim: 'Velg roda bogie',
    bogieHub: 'Poros & mur roda bogie',
    outriggerArm_1: 'Lengan outrigger #1 (depan-laut)',
    outriggerArm_2: 'Lengan outrigger #2 (depan-darat)',
    outriggerArm_3: 'Lengan outrigger #3 (belakang-laut)',
    outriggerArm_4: 'Lengan outrigger #4 (belakang-darat)',
    outriggerBeam: 'Balok lengan outrigger',
    outriggerJackHousing: 'Rumah dongkrak outrigger',
    outriggerPad_1: 'Pelat alas outrigger #1',
    outriggerPad_2: 'Pelat alas outrigger #2',
    outriggerPad_3: 'Pelat alas outrigger #3',
    outriggerPad_4: 'Pelat alas outrigger #4',
    outriggerPadPlate: 'Pelat baja alas outrigger',
    outriggerJackRod: 'Batang piston dongkrak',
    superstructure: 'Superstruktur & menara',
    machineryHouse: 'Rumah mesin utama',
    machineryHouseSkirt: 'Lis bawah rumah mesin',
    roofRadiator: 'Unit radiator atap',
    exhaustStack: 'Cerobong knalpot mesin',
    engineLouverBox: 'Kisi pendingin mesin',
    hoistWinchDrum: 'Drum winch kabel hoist',
    counterweight: 'Beban penyeimbang (counterweight)',
    counterweightChevron: 'Strip bahaya counterweight',
    lowerCabin: 'Kabin pengemudi bawah',
    craneTower: 'Menara utama 4 sisi',
    towerApexHead: 'Kepala puli puncak menara',
    towerBeacon: 'Lampu suar puncak menara',
    boomFootBracket: 'Braket engsel pangkal boom',
    boomFootPin: 'Pin engsel pangkal boom',
    upperCabin: 'Kabin operator atas panoramik',
    upperCabinVisor: 'Visor atap kabin atas',
    upperCabinFloorWinGlass: 'Kaca pandang bawah kabin atas',
    upperCabinLanding: 'Bordes akses pintu kabin atas',
    towerLadderRail: 'Tangga menara bersangkar',
    towerRestLanding: 'Bordes istirahat tangga menara',
    apexSheave_1: 'Puli puncak menara #1',
    apexSheave_2: 'Puli puncak menara #2',
    latticeBoom: 'Boom kisi baja (lattice)',
    boomChord: 'Pipa chord utama boom',
    boomBracing: 'Rangka silang Warren boom',
    boomCatwalk: 'Catwalk kisi perawatan boom',
    boomTipHead: 'Kepala puli ujung boom',
    boomSwlPlacard: 'Papan kapasitas SWL boom',
    tipSheave_1: 'Puli ujung boom #1',
    tipSheave_2: 'Puli ujung boom #2',
    luffCylinderPosZ: 'Silinder hidrolik luffing kanan',
    luffCylinderNegZ: 'Silinder hidrolik luffing kiri',
    luffPistonPosZ: 'Batang piston luffing kanan',
    luffPistonNegZ: 'Batang piston luffing kiri',
    hoistWinchRope: 'Kabel winch ke puncak menara',
    hoistBoomRope: 'Kabel puncak ke ujung boom',
    hoistDropRope: 'Kabel angkat vertikal',
    headblockBody: 'Blok puli gantung (headblock)',
    headblockRotator: 'Rotator & kopel cepat',
    attClamshellGrab: 'Capit curah 4-tali (Clamshell)',
    grabUpperHead: 'Kepala penahan atas capit',
    grabLowerBeam: 'Balok engsel bawah capit',
    grabJawPosZ: 'Daun capit kanan',
    grabJawNegZ: 'Daun capit kiri',
    grabTieRod: 'Batang tarik capit (tie rod)',
    grabCargo: 'Muatan biji curah di capit',
    grabPour: 'Aliran tuang biji curah',
    attHookBlock: 'Blok kait ganda Ramshorn',
    ramshornHook: 'Kait ganda Ramshorn',
    attSpreader: 'Spreader petikemas teleskopik',
    attOrangePeel: 'Capit cakar 6 (Orange Peel)',
  },

  create(p) {
    const spec = CRANE_SPECS[p.craneClass] ?? CRANE_SPECS.lhm550;
    const bodyHex = BODY_COLORS[p.bodyColor] ?? BODY_COLORS.Kuning;

    const a = new Asset('grabCrane');

    // Palet material prosedural industri bersih (R-MAT-01)
    const mats = {
      body: paintedPlate(bodyHex, 0.46),
      house: paintedPlate('#e4e5ea', 0.48),
      chassis: paintedPlate('#2d3b55', 0.52),
      chrome: new THREE.MeshStandardMaterial({ color: 0xd8dee6, roughness: 0.16, metalness: 0.92 }),
      wireRope: new THREE.MeshStandardMaterial({ color: 0x26292e, roughness: 0.48, metalness: 0.62 }),
      signalRed: paint('#c9342b', 0.42),
      glass: new THREE.MeshStandardMaterial({
        color: 0x2a4559,
        roughness: 0.12,
        metalness: 0.35,
        transparent: true,
        opacity: 0.72,
      }),
      headlamp: new THREE.MeshStandardMaterial({ color: 0xfff8e2, emissive: 0xffecc0, emissiveIntensity: 1.6, roughness: 0.25 }),
      taillamp: new THREE.MeshStandardMaterial({ color: 0xcc2820, emissive: 0xd9251b, emissiveIntensity: 1.3, roughness: 0.3 }),
      floodlight: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff7dc, emissiveIntensity: 1.8, roughness: 0.2 }),
      amberBeacon: new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xf59e0b, emissiveIntensity: 1.4, roughness: 0.25 }),
      redBeacon: new THREE.MeshStandardMaterial({ color: 0xe63228, emissive: 0xff2b20, emissiveIntensity: 1.7, roughness: 0.25 }),
      grain: getGrainMaterial(p.cargoType),
    };

    // 1. Rangka bawah, 14–16 bogie ban ganda & 4 kaki outrigger X
    const uc = buildUndercarriage(spec, mats);
    a.root.add(uc.group);

    // 2. Headblock, rotator & alat ujung aktif
    const hoistRig = buildHoistHeadAndAttachment(mats, {
      attachmentKind: p.attachment,
      spreaderSize: Number(p.spreaderSize || 40),
      showCargo: Boolean(p.showCargo),
      grain: p.cargoType,
    });

    // 3. Superstruktur, menara meruncing, kabin atas/bawah, tangga, boom kisi & 2 silinder hidrolik
    const superRig = buildSuperstructureAndBoom(spec, mats, hoistRig);
    a.root.add(superRig.group);

    // --- 4. Daftarkan 10 Joint Terkelompok (R-KIN-01) ---
    a.addJoint('slew', {
      label: 'Putar menara (0°=Laut)',
      group: 'Operasi Crane',
      type: 'fn',
      min: -180,
      max: 180,
      value: 0,
      unit: '°',
      apply: (deg) => superRig.applySlew(deg),
      pivots: [{ obj: superRig.group, axis: 'y', sign: 1 }],
    });

    a.addJoint('luff', {
      label: 'Sudut boom (Luff)',
      group: 'Operasi Crane',
      type: 'fn',
      min: spec.luffMinDeg,
      max: spec.luffMaxDeg,
      value: 42,
      unit: '°',
      apply: (deg) => superRig.applyLuff(deg),
      pivots: [{ obj: superRig.boomGroup, axis: 'z', sign: 1 }],
    });

    a.addJoint('hoist', {
      label: 'Panjang tali hoist',
      group: 'Operasi Crane',
      type: 'fn',
      min: 4.5,
      max: 65.0,
      value: 20.0,
      unit: 'm',
      apply: (len) => superRig.applyHoist(len),
    });

    a.addJoint('rotator', {
      label: 'Putar alat ujung',
      group: 'Operasi Crane',
      type: 'fn',
      min: -180,
      max: 180,
      value: 0,
      unit: '°',
      apply: (deg) => superRig.applyRotator(deg),
      pivots: [{ obj: hoistRig.rotatorGroup, axis: 'y', sign: 1 }],
    });

    if (p.attachment === 'clamshell' || p.attachment === 'orangePeel') {
      a.addJoint('grabOpen', {
        label: 'Buka capit grab',
        group: 'Capit & Muatan',
        type: 'fn',
        min: 0,
        max: 1,
        value: 0.25,
        unit: '',
        apply: (v) => {
          hoistRig.attachment.setOpen(v);
          superRig.sync();
        },
        pivots: hoistRig.attachment.jawPivots,
      });
    }

    if (p.attachment === 'clamshell') {
      a.addJoint('grabPayload', {
        label: 'Isi biji di capit',
        group: 'Capit & Muatan',
        type: 'fn',
        min: 0,
        max: 1,
        value: p.showCargo ? 0.85 : 0,
        unit: '',
        apply: (v) => {
          hoistRig.attachment.setPayload(v);
          superRig.sync();
        },
      });
    }

    a.addJoint('outriggerSwing', {
      label: 'Ayun kaki outrigger',
      group: 'Sasis & Kaki',
      type: 'fn',
      min: 0,
      max: 1,
      value: 1,
      unit: '',
      apply: (v) => {
        const lift = uc.applyOutriggerSwing(v);
        superRig.setChassisLift(lift);
      },
      pivots: uc.outriggerPivots,
    });

    a.addJoint('outriggerJack', {
      label: 'Dongkrak outrigger',
      group: 'Sasis & Kaki',
      type: 'fn',
      min: 0,
      max: 1,
      value: 1,
      unit: '',
      apply: (v) => {
        const lift = uc.applyOutriggerJack(v);
        superRig.setChassisLift(lift);
      },
    });

    a.addJoint('steerAngle', {
      label: 'Kemudi bogie (Crab)',
      group: 'Sasis & Kaki',
      type: 'fn',
      min: -45,
      max: 45,
      value: 0,
      unit: '°',
      apply: (deg) => uc.applySteer(deg),
    });

    a.addJoint('wheelTravel', {
      label: 'Gelinding roda',
      group: 'Sasis & Kaki',
      type: 'fn',
      min: -20,
      max: 20,
      value: 0,
      unit: 'm',
      apply: (dist) => uc.applyTravel(dist),
    });

    // Aliran biji (§202): di Studio jatuh ke tanah; di Dunia simulasi mengarahkannya ke hopper / permukaan muatan.
    const grab = hoistRig.attachment;
    a.grainStreams = grab.grainStream ? [grab.grainStream] : [];
    if (grab.grainStream) {
      a.setGrainFloor = grab.setGrainFloor;
      a.setGrainFloor(() => a.root.position.y);
      a.onUpdate((time, dt) => grab.grainStream.step(dt));
    }

    // --- 5. Daftarkan Socket Bertipe (model-domain.md) ---
    a.addSocket('grabMouth', hoistRig.mouthAnchor, 0, 0, 0, { type: 'grain_drop' });
    a.addSocket('quaysideBase', a.root, 0, 0, 0, { type: 'rail_track' });
    a.addSocket('upperCabinEye', superRig.upperCabinEye, 0, 0, 0, { type: 'camera_fpv' });
    a.addSocket('boomTipCam', superRig.boomTipCam, 0, 0, 0, { type: 'camera_down' });

    // API skenario & inspeksi QC (selaras K Kapal Curah)
    const _worldMouth = new THREE.Vector3();
    a.getGrabDropState = () => {
      a.root.updateMatrixWorld(true);
      hoistRig.mouthAnchor.getWorldPosition(_worldMouth);
      const st = hoistRig.attachment.getState();
      return {
        position: _worldMouth.clone(),
        attachment: p.attachment,
        cargoType: p.cargoType,
        open: st.open ?? 0,
        payload: st.payload ?? 0,
        pouring: Boolean(st.pouring),
      };
    };
    a.setSteerPreset = (mode, crabDeg) => uc.setSteerPreset(mode, crabDeg);
    a.qcMetrics = {
      spec,
      uc: uc.metrics,
      boom: superRig.metrics,
      getAttachmentState: () => hoistRig.attachment.getState(),
      getUndercarriageLift: () => uc.getLift(),
    };

    // --- 6. Siklus Demo Bongkar Curah Halus (t = 0..1, 0 teleport, 0 tembus lantai y = 0!) ---
    const hoistForTargetY = (luffDeg, targetMouthY) => {
      const tipY = spec.boomFootY + uc.getLift() + spec.boomLength * Math.sin(THREE.MathUtils.degToRad(luffDeg));
      return THREE.MathUtils.clamp(tipY - hoistRig.totalDropFromHeadblock - targetMouthY, 4.5, 64.0);
    };

    const slewKeys = [
      [0.00, 0],
      [0.32, 0],
      [0.56, 58],
      [0.74, 58],
      [0.98, 0],
      [1.00, 0],
    ];
    const luffKeys = [
      [0.00, 42],
      [0.20, 42],
      [0.32, 56],
      [0.76, 56],
      [0.98, 42],
      [1.00, 42],
    ];
    const mouthYKeys = [
      [0.00, 14.0], // mulai melayang siap turun di atas palka (+Z laut)
      [0.10, 1.4],  // turun mendekati palka (aman di atas lantai y = 0 di Viewer!)
      [0.20, 1.4],  // tahan saat capit menutup menyendok biji
      [0.32, 26.0], // angkat tinggi melewati bibir palka & dinding hopper
      [0.56, 26.0], // tiba di atas mulut Eco-Hopper
      [0.62, 14.5], // turun tepat di atas mulut corong Eco-Hopper (y ≈ 14 m)
      [0.70, 14.5], // tahan saat capit membuka & menuang biji
      [0.76, 26.0], // angkat capit kosong
      [0.98, 14.0], // kembali ke posisi awal
      [1.00, 14.0],
    ];
    const grabOpenKeys = [
      [0.00, 0.95],
      [0.11, 0.95],
      [0.19, 0.0],  // tutup rapat menyendok
      [0.62, 0.0],  // jaga rapat selama ayun & turun ke hopper
      [0.69, 0.95], // buka menuang biji curah!
      [1.00, 0.95],
    ];
    const payloadKeys = [
      [0.00, 0.0],
      [0.12, 0.0],
      [0.20, 1.0],  // terisi penuh saat capit menutup
      [0.63, 1.0],
      [0.71, 0.0],  // kosong bertahap selama menuang
      [1.00, 0.0],
    ];

    a.demoDuration = 18;
    a.demo = (t) => {
      // Pastikan outrigger terpasang kokoh selama operasi bongkar demo
      a.set('outriggerSwing', 1);
      a.set('outriggerJack', 1);
      const slew = sampleKeyframes(t, slewKeys);
      const luff = sampleKeyframes(t, luffKeys);
      const targetMouthY = sampleKeyframes(t, mouthYKeys);
      a.set('slew', slew);
      a.set('luff', luff);
      a.set('hoist', hoistForTargetY(luff, targetMouthY));
      a.set('rotator', -slew * 0.5);
      if (a.joints.grabOpen) a.set('grabOpen', sampleKeyframes(t, grabOpenKeys));
      if (a.joints.grabPayload) a.set('grabPayload', p.showCargo ? sampleKeyframes(t, payloadKeys) : 0);
    };

    a.info = {
      length: +spec.totalL.toFixed(1),
      width: +spec.outriggerSpan.toFixed(1),
      height: +(spec.boomFootY + spec.boomLength * Math.sin(THREE.MathUtils.degToRad(42))).toFixed(1),
    };

    a.views = {
      'Keseluruhan (¾ Laut)': { cam: [44, 34, 52], target: [0, 22, 12] },
      'Sasis, Bogie & Outrigger': { cam: [17, 7.5, 16], target: [0, 2.2, 0] },
      'Kabin Atas & Tangga Menara': { cam: [14, 28, -14], target: [0, 23, 0] },
      'Capit Grab & Puli Ujung': { cam: [14, 28, 52], target: [0, 24, 38] },
    };

    shadowAll(a.root);
    return a;
  },
};
