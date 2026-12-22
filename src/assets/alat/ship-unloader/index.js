/* ============================================================================
 * KARTU ASET — Ship Unloader (Pembongkar Kontinu di Rel Dermaga)
 * ----------------------------------------------------------------------------
 * Kode QC   : U
 * Kategori  : alat/ship-unloader
 * Sumber    : 📐 REF-018 Vigan NIV 600 (pneumatis 600 TPH, boom berputar 28,5 m,
 *                pipa teleskopik, gantry rel + gulungan kabel, winch 10 t, filter +
 *                airlock + turbo blower), Bühler Portalink (rantai HL-SKT tertutup,
 *                intake boot, kick-in/out, 440–1.200 TPH), Bruks Siwertell rel
 *                (inlet feeder berputar berlawanan, sekrup vertikal + horizontal,
 *                chute vertikal di turret, kabin ikut boom, hoist bantu)
 *             👤 semua tipe ship unloader (§61), konvensi arah §60
 *             ❓ ukuran portal/turret/lengan diturunkan dari jangkauan palka K (spek §2.3)
 * Orientasi : +Z laut (boom bekerja), -Z darat, X sepanjang rel, y = 0 ujung bawah flens roda
 *             (puncak kepala rel di y = 0,065 → socket railContact*)
 * Parameter : unloaderType ('pneumatic' / 'chainLeg' / 'screw'), railGauge (12 / 30.48),
 *             cargoType ('Gandum' / 'Jagung'), showCargo (boolean)
 * Joint     : travel (-20..20 m), slew (-120..120°), luff (-15..30°), armKick (-15..20°),
 *             armTelescope (0..6 m, pneumatis), intakeRun (0..1), cargoFlow (0..1),
 *             auxHoist (0..25 m), statusBeacon (0..1)
 * Socket    : railContactSea / railContactLand (rail_track), intakeHead (hatch_opening),
 *             outChute (grain_drop → V feedIn), auxHook
 * Pakai ulang: createBolt (fasteners.js), createLadder (ladder.js), parts.js (tangga,
 *              pagar, kabin), submodul gantry.js, turret.js, boom.js, intake.js
 * ============================================================================ */
import * as THREE from 'three';
import { Asset } from '../../../core/asset.js';
import { M, paint, paintedPlate } from '../../../core/materials.js';
import { shadowAll, canvasTexture } from '../../../core/helpers.js';
import { seg, hold } from '../../../core/anim.js';
import { createRng } from '../../../core/rng.js';
import { glassMaterial } from './parts.js';
import { buildGantry } from './gantry.js';
import { buildTurret } from './turret.js';
import { buildBoom } from './boom.js';
import { buildArm } from './intake.js';

const DEG = Math.PI / 180;

const GRAIN_COLORS = { Gandum: '#d4a84f', Jagung: '#e2b63b' }; // 📐 curah-kering.md
const grainMatCache = new Map();
function grainMaterial(type) {
  if (grainMatCache.has(type)) return grainMatCache.get(type);
  const hex = GRAIN_COLORS[type] ?? GRAIN_COLORS.Gandum;
  const base = new THREE.Color(hex);
  const tex = canvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = hex;
    ctx.fillRect(0, 0, w, h);
    const rng = createRng(type === 'Jagung' ? 1914 : 1813);
    for (let i = 0; i < 4200; i++) {
      const c = base.clone().offsetHSL(0, (rng() - 0.5) * 0.05, (rng() - 0.5) * 0.24);
      ctx.fillStyle = `#${c.getHexString()}`;
      const r = 1.2 + rng() * 2.2;
      ctx.fillRect(rng() * w, rng() * h, r, r * 0.75);
    }
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, metalness: 0 });
  mat.userData.proceduralTile = true;
  grainMatCache.set(type, mat);
  return mat;
}

// Identitas per tipe (📐 REF-018) — kapasitas hanya untuk pelat nama/label edukasi.
const TYPES = {
  pneumatic: { label: 'Pneumatis (penyedot)', model: 'Vigan NIV 600', tph: 600 },
  chainLeg: { label: 'Rantai (marine leg)', model: 'Bühler Portalink', tph: 1000 },
  screw: { label: 'Sekrup tertutup', model: 'Siwertell rel', tph: 1500 },
};

// Satu sumber kebenaran ukuran (R-SCALE-01). Semua ❓ kecuali yang ditandai.
function computeSpec(p) {
  const type = TYPES[p.unloaderType] ? p.unloaderType : 'pneumatic';
  const gauge = Number(p.railGauge) > 20 ? 30.48 : 12.0; // 📐 30,48 m = rel dermaga D; 12 m ❓ portal khas
  const deckY = 11.06; // ❓ puncak lantai portal (cincin putar duduk di sini)
  const pivotY = 20.0; // ❓ tinggi engsel boom (spek §2.3)
  const turretZ = gauge / 2 - 6.0; // turret selalu 6 m di belakang rel laut → jangkauan sama di kedua gauge
  const boomLen = 28.5; // 📐 Vigan NIV 600
  const carrierH = { pneumatic: 0.92, chainLeg: 0.8, screw: 1.32 }[type];
  const armLen = 22.0, pneuOuterLen = 15.4, nozzleH = 0.6;
  const teleMax = 6.0;     // ❓ langkah teleskopik
  const teleOverlap = 1.4; // ❓ sisa pipa dalam di dalam pipa luar saat memanjang penuh (R-KIN-02)
  return {
    type,
    gauge,
    halfX: 6.0, // ❓ as bogie ±6 m (lebar portal 12 m)
    wheelR: 0.4, // ❓ roda crane rel Ø 0,8 m
    railTopY: 0.065, // tinggi flens roda di bawah puncak kepala rel (y = 0 = ujung bawah flens)
    sillY: 2.03,
    legBaseY: 2.48,
    girderBotY: 9.6,
    deckY,
    clearY: 7.5, // ❓ tinggi bebas kolong portal
    turretZ,
    chuteSkirtY: 2.6,
    outY: 1.2, // 👤 tinggi feedIn V Conveyor
    pivotY,
    boomLen,
    armLen, // ❓ lengan vertikal (spek §2.3)
    pneuOuterLen,
    teleMax,
    teleOverlap,
    pneuInnerLen: armLen - nozzleH - pneuOuterLen + teleMax + teleOverlap, // dihitung dari pose memanjang penuh → tidak pernah lepas
    bootH: 1.6,
    feederH: 1.2,
    luffCylX: 1.0,
    maxArmRel: 35, // ❓ interlock sudut lengan relatif boom (°)
    cylBarrel: 5.8,
    cylRod: 5.8,
    pivotLocal: new THREE.Vector3(0, pivotY - deckY, 3.0),
    nameplate: [TYPES[type].model, `${TYPES[type].label} · ${TYPES[type].tph} TPH`],
    turret: {
      deckTop: 1.2, deckW: 7.0, deckZ0: -5.5, deckZ1: 4.5,
      houseZ0: -5.3, houseZ1: -2.2, houseH: 3.4, houseW: 6.6,
      cwtZ0: -6.2, cwtZ1: -5.35,
      towerFrontZ: 4.3, towerRearZ: 1.7, cylBaseZ: 4.25,
      cabX: 3.0, cabY: 5.0, cabZ: 3.0,
      recvZ: -0.5, recvBotY: 3.4, recvTopY: 8.2,
      hoodY: 6.6,
    },
    boom: {
      top: 0.5, h0: 1.8, h1: 1.1, w0: 1.4, w1: 1.2,
      girderStart: -0.8, girderEnd: boomLen - 1.0,
      armPivot: new THREE.Vector3(0, -0.55, boomLen),
      noseHalf: 0.75, headR: 0.62,
      carrierH, carrierS0: 0.6,
      cylPinS: 7.0, walkY: -0.45, walkS0: 8.5, hoistS: 19.0,
      cabX: 2.55, cabY: -1.3, cabS: 4.0,
    },
  };
}

function makeMaterials(cargoType) {
  const body = paint('#e9e6dc', 0.5); // ❓ putih krem netral (tidak meniru warna merek)
  return {
    body,
    plate: paintedPlate('#e9e6dc', 0.5),
    deck: paint('#7d8287', 0.62),
    dark: M.darkSteel,
    steel: M.steel,
    galv: paint('#bcc4cc', 0.38), // 📐 pipa galvanis
    yellow: M.safetyYel,
    grating: M.grating,
    rubber: M.rubber,
    hose: M.rubber,
    motor: paint('#245c94', 0.45), // 📐 motor biru industri (selaras aset E)
    cwt: paint('#6b6f73', 0.62),
    rope: paint('#3a3d40', 0.5),
    chrome: new THREE.MeshStandardMaterial({ color: 0xdfe3e6, roughness: 0.14, metalness: 0.95 }),
    glass: glassMaterial(),
    lamp: new THREE.MeshStandardMaterial({ color: 0xfff6dc, emissive: 0xfff1c8, emissiveIntensity: 0.6, roughness: 0.2 }),
    beacon: new THREE.MeshStandardMaterial({ color: 0xffaa00, emissive: 0xff7700, emissiveIntensity: 0.8, roughness: 0.25 }),
    grain: grainMaterial(cargoType),
  };
}

export default {
  id: 'shipUnloader',
  code: 'U',
  label: 'Ship unloader (pembongkar kontinu)',
  icon: 'building-factory-2',
  presets: {
    'Vigan NIV 600 · Pneumatis (Gandum)': { unloaderType: 'pneumatic', railGauge: 12, cargoType: 'Gandum', showCargo: true },
    'Bühler Portalink 1000 · Rantai (Jagung)': { unloaderType: 'chainLeg', railGauge: 12, cargoType: 'Jagung', showCargo: true },
    'Siwertell Rel 1500 · Sekrup (Gandum)': { unloaderType: 'screw', railGauge: 12, cargoType: 'Gandum', showCargo: true },
    'Pneumatis · Rel Dermaga 30,48 m': { unloaderType: 'pneumatic', railGauge: 30.48, cargoType: 'Gandum', showCargo: true },
  },
  params: {
    unloaderType: {
      label: 'Tipe',
      value: 'pneumatic',
      options: { 'Pneumatis (penyedot)': 'pneumatic', 'Rantai (marine leg)': 'chainLeg', 'Sekrup tertutup': 'screw' },
    },
    railGauge: { label: 'Gauge rel', value: 12, options: { '12 m (portal grain)': 12, '30,48 m (rel dermaga)': 30.48 } },
    cargoType: { label: 'Jenis biji', value: 'Gandum', options: Object.keys(GRAIN_COLORS) },
    showCargo: { label: 'Tampilkan aliran biji', value: true },
  },
  labels: {
    travelBogie: 'Bogie roda rel', travelWheel: 'Roda rel', portalLeg: 'Kaki portal', portalBeam: 'Balok portal',
    sillBeam: 'Balok sill', portalBracing: 'Pengaku silang portal', kneeBrace: 'Siku lutut portal', portalDeck: 'Lantai portal',
    cableReel: 'Gulungan kabel listrik', transferChute: 'Chute buang ke conveyor', dischargePour: 'Aliran biji ke conveyor',
    portalStair: 'Tangga portal', slewingRing: 'Cincin putar', turretDeck: 'Lantai turret', machineryHouse: 'Rumah mesin & listrik',
    counterweight: 'Pemberat belakang', boomTower: 'Menara engsel boom', luffCylinder: 'Silinder angkat boom',
    operatorCab: 'Kabin operator', filterReceiver: 'Tabung filter (pneumatis)', airlock: 'Katup putar airlock',
    blowerSilencer: 'Cerobong peredam blower', flexHose: 'Selang fleksibel boom', transferHousing: 'Rumah transfer tengah',
    boomGirder: 'Girder boom', boomPipe: 'Pipa hisap boom', boomChainCasing: 'Casing rantai boom', boomScrewTube: 'Tabung sekrup boom',
    boomWalkway: 'Walkway boom', auxHoistTrolley: 'Troli hoist bantu', auxHoistBlock: 'Blok kait hoist',
    boomTipHead: 'Kepala engsel lengan', armOuterPipe: 'Pipa luar lengan', armInnerPipe: 'Pipa teleskopik',
    suctionNozzle: 'Nosel hisap', armChainCasing: 'Casing rantai lengan', chainPaddles: 'Rantai-dayung intake',
    intakeSprocket: 'Sproket intake boot', armScrewTube: 'Tabung sekrup vertikal', inletFeederSleeve: 'Inlet feeder (selongsong)',
    inletFeederScrew: 'Inlet feeder (ujung sekrup)', beaconLamp: 'Lampu putar peringatan',
  },

  create(p = {}) {
    const a = new Asset('shipUnloader');
    const S = computeSpec(p);
    a.spec = S;
    const type = S.type;
    const showCargo = p.showCargo !== false;
    const mats = makeMaterials(p.cargoType ?? 'Gandum');

    // Grup jalan di rel (travel) — semua bagian ikut
    const mobile = new THREE.Group();
    mobile.name = 'unloaderMobile';
    a.root.add(mobile);

    // (1)+(2) bogie, rangka portal, chute & akses
    const gantry = buildGantry(S, mats);
    mobile.add(gantry.root);

    // (3) sendi putar → turret
    const tur = buildTurret(S, mats, type);
    tur.root.position.set(0, S.deckY, S.turretZ);
    mobile.add(tur.root);

    // (4) boom di engsel menara
    const boom = buildBoom(S, mats, type);
    boom.root.position.copy(S.pivotLocal);
    tur.root.add(boom.root);

    // (5) lengan vertikal + kepala ambil di engsel ujung boom
    const arm = buildArm(S, mats, type);
    arm.root.position.copy(S.boom.armPivot);
    boom.root.add(arm.root);

    shadowAll(a.root);

    const st = { luff: 28, kick: 0, tele: 0, run: 0, flow: 0, hoist: 2 };
    const pins = [boom.pinAt(-1), boom.pinAt(1)];
    const tmp = new THREE.Vector3();
    const refreshLuff = () => {
      const L = st.luff * DEG;
      boom.root.rotation.x = -L;
      // Interlock kick-in (R-COLL-01 batas desain): sudut lengan terhadap boom (luff − kick) dibatasi ≤ 35°
      // agar lengan tidak menyentuh girder saat boom tinggi. ❓ asumsi: interlock PLC seperti alat nyata.
      const kickEff = Math.max(st.kick, st.luff - S.maxArmRel);
      st.kickEff = kickEff;
      arm.root.rotation.x = L - kickEff * DEG; // lengan dijaga tegak + sudut kick (kick + = ujung ke laut)
      boom.hoistPivot.rotation.x = L; // kait hoist selalu tegak
      if (boom.cabPivot) boom.cabPivot.rotation.x = L; // kabin sekrup selalu datar
      boom.root.updateMatrix();
      tur.updateCylinders(pins.map((pp) => pp.clone().applyMatrix4(boom.root.matrix)));
      if (boom.rootPort) {
        const pa = boom.rootPort.pos.clone().applyMatrix4(boom.root.matrix);
        const da = boom.rootPort.dir.clone().applyQuaternion(boom.root.quaternion);
        const T = S.turret;
        tur.updateHose(pa, tmp.set(0, T.recvTopY - 0.7, T.recvZ + 1.5), da);
      }
    };
    const refreshArm = () => arm.update(st.run, type === 'pneumatic' ? st.tele : 0);
    const refreshFlow = () => {
      const pour = gantry.update.pour;
      const on = showCargo && st.flow > 0.02;
      pour.visible = on;
      // parkir di dalam chute saat mati (R-SCALE-01)
      pour.scale.set(on ? 0.6 + 0.4 * st.flow : 0.01, on ? pour.userData.fullH : 0.01, on ? 0.6 + 0.4 * st.flow : 0.01);
    };
    const refreshHoist = () => {
      for (const r of boom.ropes) r.scale.y = Math.max(0.05, st.hoist);
      boom.block.position.y = -st.hoist;
    };

    a.addJoint('travel', {
      label: 'Jalan di rel', type: 'fn', min: -20, max: 20, value: 0, unit: 'm',
      apply: (v) => {
        mobile.position.x = v;
        for (const w of gantry.update.wheels) w.rotation.z = -v / S.wheelR;
        gantry.update.drum.rotation.z = v / 0.8; // gulungan kabel ikut berputar
      },
    });
    a.addJoint('slew', { label: 'Putar turret', obj: tur.root, type: 'rot', axis: 'y', min: -120, max: 120, value: 90 });
    a.addJoint('luff', {
      label: 'Angkat-turun boom', type: 'fn', min: -15, max: 30, value: 28, unit: '°',
      pivots: [{ obj: boom.root, axis: 'x', sign: -1 }],
      apply: (v) => { st.luff = v; refreshLuff(); },
    });
    a.addJoint('armKick', {
      label: 'Ayun lengan (kick-in/out)', type: 'fn', min: -15, max: 20, value: 0, unit: '°',
      pivots: [{ obj: arm.root, axis: 'x', sign: -1 }],
      apply: (v) => { st.kick = v; refreshLuff(); },
    });
    if (type === 'pneumatic') {
      a.addJoint('armTelescope', {
        label: 'Pipa teleskopik', type: 'fn', min: 0, max: S.teleMax, value: 0, unit: 'm',
        apply: (v) => { st.tele = v; refreshArm(); },
      });
    }
    a.addJoint('intakeRun', {
      label: type === 'pneumatic' ? 'Hisap nosel' : type === 'chainLeg' ? 'Jalan rantai intake' : 'Putar inlet feeder',
      type: 'fn', min: 0, max: 1, value: 0, unit: '',
      apply: (v) => { st.run = v; refreshArm(); },
    });
    a.addJoint('cargoFlow', {
      label: 'Aliran biji', type: 'fn', min: 0, max: 1, value: 0, unit: '',
      apply: (v) => { st.flow = v; refreshFlow(); },
    });
    a.addJoint('auxHoist', {
      label: 'Hoist bantu (panjang tali)', type: 'fn', min: 0.3, max: 25, value: 2, unit: 'm',
      apply: (v) => { st.hoist = v; refreshHoist(); },
    });
    a.addJoint('statusBeacon', {
      label: 'Lampu putar', type: 'fn', min: 0, max: 1, value: 0.6, unit: '',
      apply: (v) => { mats.beacon.emissiveIntensity = 0.05 + v * 2.2; },
    });

    // Pegangan untuk skrip QC (tools/qc/qc-ship-unloader.mjs)
    a._qc = { S, gantry, tur, boom, arm, mobile };

    // Socket (model-domain.md)
    a.addSocket('railContactSea', mobile, 0, S.railTopY, S.gauge / 2, { type: 'rail_track' });
    a.addSocket('railContactLand', mobile, 0, S.railTopY, -S.gauge / 2, { type: 'rail_track' });
    a.addSocket('intakeHead', arm.tele ?? arm.root, 0, arm.tele ? -S.armLen : -S.armLen, 0, { type: 'hatch_opening' });
    a.addSocket('outChute', mobile, 0, S.chuteSkirtY - 0.35, S.turretZ, { type: 'grain_drop' });
    a.addSocket('auxHook', boom.block, 0, -1.0, 0);

    // Sudut kamera cepat
    const tz = S.turretZ;
    a.views = {
      'Siluet ¾ dari darat': { cam: [-38, 26, tz - 32], target: [0, 14, tz + 10] },
      'Samping (rel)': { cam: [-58, 16, tz + 12], target: [0, 14, tz + 12] },
      'Turret, kabin & menara': { cam: [14, 22, tz - 10], target: [0, 15, tz] },
      'Bogie rel & gulungan kabel': { cam: [16, 4, -S.gauge / 2 - 9], target: [6, 1.5, -S.gauge / 2] },
      'Kepala ambil': { cam: [8, 4, tz + 38], target: [0, 1.5, tz + 31] },
    };

    // demo(t): parkir → putar ke laut → turunkan → ambil & alirkan → angkat → kembali parkir
    // Lantai aman (R-KIN-02): di viewer tanpa kapal, kepala ambil berhenti ±0,4 m di atas lantai.
    const lowLuff = type === 'pneumatic' ? 14 : 6.5;
    const lowTele = type === 'pneumatic' ? 4 : 0;
    a.demoDuration = 30;
    a.demo = (t) => {
      a.set('travel', 3 * seg(t, 0.0, 0.08) - 3 * seg(t, 0.94, 1.0));
      a.set('slew', 90 * (1 - seg(t, 0.08, 0.22)) + 90 * seg(t, 0.8, 0.94));
      a.set('luff', 28 - (28 - lowLuff) * seg(t, 0.22, 0.34) + (28 - lowLuff) * seg(t, 0.7, 0.8));
      if (type === 'pneumatic') a.set('armTelescope', lowTele * (seg(t, 0.3, 0.38) - seg(t, 0.64, 0.7)));
      const work = hold(t, 0.38, 0.42, 0.62, 0.66);
      a.set('armKick', work * 6 * Math.sin(((t - 0.38) / 0.28) * Math.PI * 2));
      a.set('intakeRun', (t * 14) % 1);
      a.set('cargoFlow', hold(t, 0.36, 0.4, 0.64, 0.68));
      a.set('statusBeacon', 0.5 + 0.5 * Math.sin(t * Math.PI * 40));
    };

    return a;
  },
};
