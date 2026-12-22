/* ============================================================================
 * KARTU ASET — Shiploader Dermaga (Pemuat Kapal Biji-Bijian di Rel)
 * ----------------------------------------------------------------------------
 * Kode QC   : L
 * Kategori  : alat/shiploader
 * Sumber    : 📐 REF-019 NEUERO Grain Ship Loader (800 TPH, boom 24,5 m, tinggi 34 m),
 *                Bühler Portaload (1.400 TPH, boom 28/32/36 m, tripper car),
 *                thyssenkrupp Qinhuangdao (luff kerja -12°..+15°, boom geser),
 *                Bruks Siwertell (tripper ditarik, kabin ikut slew),
 *                Cimbria Moduflex (chute kerucut 3 tali + rok debu)
 *             👤 Konvensi arah model-domain.md: jalan sepanjang X, slew 0° = laut +Z,
 *                titik nol di atas rel laut (pas ke socket seaRail dermaga)
 *             ❓ gauge 12 m, elevasi pivot 13 m, sudut conveyor penghubung 18°,
 *                luffing hidrolik (bukan tali — lihat spek §10), warna livery, kecepatan
 * Parameter : machineClass, livery, showFeed, cargoType, startPose
 * Joint     : travel, slew, luff, boomShuttle (Panamax), chuteTelescope, chuteKick, cargoFlow
 * Socket    : seaRailWheel / landRailWheel (rail_track), chuteOutlet (grain_drop),
 *             tripperIn (conveyor_link)
 * Submodul  : kit.js, portal.js, boom.js, chute.js, feed.js
 * ============================================================================ */
import * as THREE from 'three';
import { Asset } from '../../../core/asset.js';
import { M, paint, paintedPlate } from '../../../core/materials.js';
import { shadowAll, mergeStaticByMaterial } from '../../../core/helpers.js';
import { seg, smooth, lerp } from '../../../core/anim.js';
import { V3, DEG, grainMaterial, GRAIN_TYPES, lampMaterial } from './kit.js';
import { buildPortal } from './portal.js';
import { buildSuperstructure } from './boom.js';
import { buildChute } from './chute.js';
import { buildFeed, buildQuayStub } from './feed.js';

// Kelas mesin (R-SCALE-01, 📐 REF-019)
const CLASSES = {
  'Panamax 1.400 TPH': { boomL: 32, beltW: 1.2, chuteMax: 16, cones: 12, shuttle: true },
  'Supramax 800 TPH': { boomL: 24.5, beltW: 1.0, chuteMax: 14, cones: 11, shuttle: false },
};

// Skema warna (❓ semua — user minta variasi warna)
const LIVERIES = {
  'Putih–Biru': { body: '#e1e3e7', accent: '#2d3b55', cab: '#eceef1' },
  'Kuning–Abu': { body: '#d6a22c', accent: '#3b4046', cab: '#e6e7ea' },
  'Biru–Putih': { body: '#2b5e9e', accent: '#e3e5e9', cab: '#e9ebee' },
  'Hijau–Krem': { body: '#2f6b52', accent: '#e4dcc8', cab: '#ece8dc' },
  'Oranye–Abu': { body: '#d4732c', accent: '#474d54', cab: '#e6e7ea' },
};

function computeSpec(p) {
  const c = CLASSES[p.machineClass] ?? CLASSES['Panamax 1.400 TPH'];
  const girderTop = 8.0;
  const pivotAbsY = 13.0;
  const slope = 18 * DEG;
  const headX = -0.9;
  const headY = 18.4; // ❓ cukup tinggi agar boom luff 70° di slew 0° lewat di bawah kepala conveyor penghubung
  const tailY = 3.6;
  const length = (headY - tailY) / Math.sin(slope);
  const tailX = headX - length * Math.cos(slope);
  const trHeadX = tailX - 1.2;
  const trHeadY = 4.4;
  const beltY = 1.0;
  const rampX = trHeadX - (trHeadY - beltY) / Math.tan(16 * DEG);
  return {
    machineClass: p.machineClass,
    gauge: 12,                 // ❓ jarak rel laut ↔ darat
    halfBase: 6,               // ❓ jarak roda depan-belakang 12 m
    wheelR: 0.315,             // 📐 roda crane Ø630 mm
    wheelSpacing: 1.5,
    girderBot: 6.5,            // ❓ tinggi bebas bawah portal
    girderTop,
    slewZ: -2,                 // ❓ pusat putar dekat rel laut
    pivot: { y: pivotAbsY - girderTop, z: 1.2 },
    hasShuttle: c.shuttle,
    beltW: c.beltW,
    boom: {
      L: c.boomL, z0: -2.0, halfW: 1.4, yTop: 1.1, yBot: -1.1, beltY: -0.55,
      beltEnd: c.shuttle ? c.boomL - 17.8 : c.boomL - 0.4,
    },
    cab: { w: 2.2, h: 2.3, d: 2.6, x: 3.15, y: 4.25, z: 1.9 },
    cyl: { x: 1.4, baseZ: 2.6, lugD: 8.0, barrel: 5.4 },
    chute: { min: 3.0, max: c.chuteMax, n: c.cones, coneH: 1.0, coneRt: 0.36, coneRb: 0.56 },
    feedTower: { x: -6, halfZ: 2.2, topY: headY - (headX + 6) * Math.tan(slope) - 1.05 }, // puncak tepat di bawah chord bawah
    feed: {
      slope, headX, headY, tailX, tailY, length, dropBottomY: 14.0,
      stubX0: -80, stubX1: 26,
      tripper: { headX: trHeadX, headY: trHeadY, beltY, rampX, backX: rampX - 0.8, frontX: tailX + 0.6, halfZ: 1.25 },
    },
  };
}

const POSES = {
  Kerja: { slew: 0, luff: 8, chuteTelescope: 0.35, boomShuttle: 3, chuteKick: 0, cargoFlow: 0.8 },
  'Parkir hujan': { slew: 90, luff: 70, chuteTelescope: 0, boomShuttle: 0, chuteKick: 0, cargoFlow: 0 },
};

export default {
  id: 'shiploader',
  code: 'L',
  label: 'Shiploader (pemuat kapal)',
  icon: 'building-factory-2',
  presets: {
    'Panamax 1.400 TPH (Putih–Biru)': { machineClass: 'Panamax 1.400 TPH', livery: 'Putih–Biru', showFeed: true, cargoType: 'Gandum', startPose: 'Kerja' },
    'Supramax 800 TPH (Kuning–Abu)': { machineClass: 'Supramax 800 TPH', livery: 'Kuning–Abu', showFeed: true, cargoType: 'Jagung', startPose: 'Kerja' },
    'Panamax · Parkir Hujan (Biru–Putih)': { machineClass: 'Panamax 1.400 TPH', livery: 'Biru–Putih', showFeed: true, cargoType: 'Gandum', startPose: 'Parkir hujan' },
    'Supramax · Tanpa Tripper (Hijau–Krem)': { machineClass: 'Supramax 800 TPH', livery: 'Hijau–Krem', showFeed: false, cargoType: 'Gandum', startPose: 'Kerja' },
    'Panamax (Oranye–Abu)': { machineClass: 'Panamax 1.400 TPH', livery: 'Oranye–Abu', showFeed: true, cargoType: 'Jagung', startPose: 'Kerja' },
  },
  params: {
    machineClass: { label: 'Kelas mesin', value: 'Panamax 1.400 TPH', options: Object.keys(CLASSES) },
    livery: { label: 'Skema warna', value: 'Putih–Biru', options: Object.keys(LIVERIES) },
    showFeed: { label: 'Tampilkan tripper & conveyor penghubung', value: true },
    showStub: { label: 'Tampilkan sabuk conveyor dermaga (konteks)', value: true },
    cargoType: { label: 'Jenis biji', value: 'Gandum', options: GRAIN_TYPES },
    startPose: { label: 'Posisi awal', value: 'Kerja', options: Object.keys(POSES) },
  },
  labels: {
    travelBogie: 'Bogie jalan rel', travelWheel: 'Roda rel', wheelAxle: 'Poros roda', bogieSidePlate: 'Pelat sisi bogie',
    bogieEqualizer: 'Balok penyeimbang bogie', bogiePinBox: 'Kotak pin bogie', travelMotor: 'Motor jalan', travelGearbox: 'Gearbox jalan',
    bogieBumper: 'Bumper karet', railSweeper: 'Penyapu rel', railClamp: 'Penjepit rel badai', railClampJaw: 'Rahang penjepit rel',
    portalLeg: 'Kaki portal', legFootPlate: 'Pelat kaki portal', portalKneeBrace: 'Pengaku lutut portal', portalSillBeam: 'Balok ambang bawah',
    portalGirder: 'Balok atas portal', portalCrossGirder: 'Balok lintang portal', portalGusset: 'Pelat siku portal',
    portalWalkway: 'Dek jalan portal', portalHandrailPost: 'Tiang pagar portal', portalHandrailTopRail: 'Pegangan pagar portal',
    walkwayBracket: 'Konsol dek', accessStairsStringer: 'Ibu tangga', accessStairsTread: 'Anak tangga', accessStairsHandrail: 'Pegangan tangga',
    stairBracket: 'Penggantung tangga', electricHouse: 'Rumah listrik', electricHouseRoof: 'Atap rumah listrik', electricHouseDoor: 'Pintu rumah listrik',
    electricHouseLouver: 'Kisi ventilasi', acUnit: 'Unit AC', cableReel: 'Gulungan kabel listrik', cableReelCoil: 'Kabel tergulung',
    cableReelMotor: 'Motor gulungan kabel', cableReelBracket: 'Dudukan gulungan kabel', powerCable: 'Kabel daya ke parit',
    feedTowerColumn: 'Tiang menara umpan', feedTowerHead: 'Balok kepala menara umpan', feedTowerBrace: 'Pengaku menara umpan',
    travelWarningLamp: 'Lampu peringatan jalan', slewRing: 'Cincin putar', turntable: 'Meja putar', slewDriveMotor: 'Motor putar',
    slewDriveGearbox: 'Gearbox putar', boomFootPlate: 'Pelat kaki boom', pivotBoss: 'Bos pin pivot', boomPivotPin: 'Pin pivot boom',
    counterArm: 'Lengan pemberat', counterweight: 'Blok pemberat', hydraulicPowerPack: 'Rumah pompa hidrolik',
    operatorCab: 'Kabin operator', operatorCabGlass: 'Kaca kabin', operatorCabRoof: 'Atap kabin', operatorCabVisor: 'Pelindung silau kabin',
    cabSupportPost: 'Tiang kabin', cabBeacon: 'Lampu suar kabin', anemometerMast: 'Tiang anemometer', anemometerCups: 'Anemometer (pengukur angin)',
    cabLadderRail: 'Tangga kabin', luffCylinderBracket: 'Dudukan silinder luffing', luffCylinderBarrel: 'Silinder hidrolik luffing',
    luffCylinderRod: 'Batang silinder luffing', luffCylinderLug: 'Telinga silinder di boom',
    boomTrussChord: 'Chord boom', boomTrussDiagonal: 'Diagonal boom', boomTrussVertical: 'Tegak boom', boomTrussCrossBeam: 'Lintang boom',
    boomTrussLateralBrace: 'Pengaku lateral boom', boomConveyorBelt: 'Sabuk conveyor boom', boomConveyorIdler: 'Rol idler boom',
    boomConveyorHood: 'Atap tertutup conveyor boom', hoodClampBand: 'Klem atap conveyor', boomTailHopper: 'Corong terima ekor boom',
    boomWalkway: 'Jalan servis boom', boomHandrailPost: 'Pagar boom', boomFloodlightLens: 'Lampu sorot boom',
    shuttleRail: 'Rel ujung geser', shuttleTrussChord: 'Rangka ujung geser', shuttleConveyorBelt: 'Sabuk ujung geser',
    shuttleConveyorHood: 'Atap ujung geser', shuttleRoller: 'Rol ujung geser',
    headChute: 'Kotak kepala boom', headChuteNosePlate: 'Pelat ujung kuning', headPulleyShaft: 'Puli kepala boom',
    chuteWinchDrum: 'Drum winch chute (3)', chuteWinchMotor: 'Motor winch chute', headFloodlightLens: 'Lampu sorot ujung',
    chuteTopFlange: 'Flens atas chute', chuteHangPin: 'Pin gantung chute', chuteCone: 'Kerucut chute teleskopik',
    chuteSleeve: 'Selongsong kedap debu', chuteHoistWire: 'Tali winch chute', dustLoadingHead: 'Kepala muat anti-debu',
    dustHeadHousing: 'Rumah kepala muat', dustSkirt: 'Rok karet anti-debu', dustHeadCageBar: 'Sangkar pelindung rok',
    levelSensor: 'Sensor level muatan', aspirationHose: 'Selang hisap debu', grainPour: 'Aliran biji ke palka',
    gantryTrussChord: 'Rangka conveyor penghubung', gantryConveyorBelt: 'Sabuk conveyor penghubung', gantryConveyorHood: 'Atap conveyor penghubung',
    gantryWalkway: 'Jalan servis conveyor penghubung', gantryHeadHousing: 'Rumah kepala conveyor penghubung', centreFeedChute: 'Corong pusat putar',
    gantryGrainLayer: 'Biji di conveyor penghubung', boomGrainLayer: 'Biji di conveyor boom',
    tripperCar: 'Tripper car', tripperSideBeam: 'Balok sisi tripper', tripperRampBeam: 'Balok tanjakan tripper', tripperWheel: 'Roda tripper',
    tripperBelt: 'Sabuk tanjakan tripper', tripperHeadPulley: 'Puli kepala tripper', tripperDischargeChute: 'Corong buang tripper',
    towBar: 'Pin tarik tripper', tripperGrainLayer: 'Biji di tripper', quayConveyorBelt: 'Sabuk conveyor dermaga (potongan)',
    tripperRail: 'Rel tripper', quayConveyorStand: 'Kaki conveyor dermaga',
  },

  create(p = {}) {
    const a = new Asset('shiploader');
    const S = computeSpec(p);
    a.spec = S;
    const lv = LIVERIES[p.livery] ?? LIVERIES['Putih–Biru'];
    const galv = paintedPlate('#bcc4cc', 0.45);
    const galvHood = galv.clone();
    galvHood.side = THREE.DoubleSide;
    Object.assign(galvHood.userData, galv.userData);
    const mats = {
      body: paint(lv.body, 0.5),
      accent: paint(lv.accent, 0.5),
      cab: paint(lv.cab, 0.45),
      galv,
      galvHood,
      beacon: lampMaterial(0xffa000, 0xff7a00, 1.0),
      flood: lampMaterial(0xfff6e0, 0xfff1cf, 1.4),
    };
    const grainMat = grainMaterial(p.cargoType ?? 'Gandum');
    const showFeed = p.showFeed !== false;
    const showStub = p.showStub !== false;

    // mesin berjalan (semua kecuali potongan conveyor dermaga)
    const machine = new THREE.Group();
    machine.name = 'machine';
    a.root.add(machine);

    // (1) rel/bogie → (2) portal
    const portal = buildPortal(S, mats);
    machine.add(portal);
    // (3) sendi putar & luffing → (4) rumah putar & boom
    const sup = buildSuperstructure(S, mats);
    sup.slew.position.set(0, S.girderTop, S.slewZ);
    machine.add(sup.slew);
    // (5) chute & muatan
    const chute = buildChute(S, mats, p.cargoType ?? 'Gandum');
    sup.hang.add(chute.root);
    // lapisan biji di sabuk boom (tidak digabung, diskalakan oleh aliran)
    const B = S.boom;
    const boomGrain = new THREE.Mesh(new THREE.BoxGeometry(S.beltW * 0.5, 0.1, B.beltEnd - B.z0 - 1.2), grainMat);
    boomGrain.position.set(0, B.beltY + 0.06, (B.beltEnd + B.z0 + 0.8) / 2);
    boomGrain.name = 'boomGrainLayer';
    sup.boomPivot.add(boomGrain);
    const grainLayers = [boomGrain];
    // umpan: tripper + conveyor penghubung
    let feed = null;
    if (showFeed) {
      feed = buildFeed(S, mats, grainMat);
      machine.add(feed.feed);
      grainLayers.push(...feed.grain);
      if (showStub) a.root.add(buildQuayStub(S, mats));
    }

    // gabung bagian statis per material (R-PERF-01), klik QC tetap per bagian (mergedParts)
    machine.updateMatrixWorld(true);
    mergeStaticByMaterial(portal, 'portal', { recursive: true });
    mergeStaticByMaterial(sup.slewStatic, 'slewStatic', { recursive: true });
    mergeStaticByMaterial(sup.boomStatic, 'boomStatic', { recursive: true });
    sup.boomPivot.traverse((o) => {
      if (o.isGroup && (o.name === 'shuttleStatic' || o.name === 'headChuteStatic')) mergeStaticByMaterial(o, o.name, { recursive: true });
    });
    if (feed) mergeStaticByMaterial(feed.feedStatic, 'feedStatic', { recursive: true });
    for (const q of a.root.children) if (q.name === 'quayConveyorStub') mergeStaticByMaterial(q, 'quayConveyorStub', { recursive: true });
    shadowAll(a.root);

    // ---- Joint (R-KIN-01) ----
    const st = { luff: 0, kick: 0 };
    a.addJoint('travel', { label: 'Jalan di rel', obj: machine, type: 'pos', axis: 'x', min: -20, max: 20, value: 0 });
    a.addJoint('slew', { label: 'Putar boom', obj: sup.slew, type: 'rot', axis: 'y', min: 0, max: 100, value: 0 }); // ❓ 0° ke laut, 90° sejajar dermaga (parkir); sisi tripper tertutup conveyor penghubung
    a.addJoint('luff', {
      label: 'Naik-turun boom', type: 'fn', min: -12, max: 70, value: 0, unit: '°',
      pivots: [{ obj: sup.boomPivot, axis: 'x', sign: -1 }],
      apply: (v) => { st.luff = v; sup.updateLuff(v); },
    });
    if (sup.shuttle) {
      a.addJoint('boomShuttle', { label: 'Geser ujung boom', obj: sup.shuttle, type: 'pos', axis: 'z', min: 0, max: 6, value: 0 });
    }
    a.addJoint('chuteTelescope', { label: 'Panjang chute teleskopik', type: 'fn', min: 0, max: 1, value: 0, unit: '', apply: (v) => chute.setLength(v) });
    a.addJoint('chuteKick', {
      label: 'Ayun chute (kick)', type: 'fn', min: -15, max: 15, value: 0, unit: '°',
      pivots: [{ obj: sup.hang, axis: 'x', sign: -1 }],
      apply: (v) => {
        st.kick = v; sup.hang.userData.kick = v * DEG; sup.updateLuff(st.luff);
        chute.stream.set({ pushZ: 4 * Math.sin(v * DEG) }); // biji keluar searah chute yang diayun (v0 4 m/s)
      },
    });
    a.addJoint('cargoFlow', {
      label: 'Aliran biji', type: 'fn', min: 0, max: 1, value: 0, unit: '',
      apply: (v) => {
        chute.stream.set({ flow: v });
        for (const g of grainLayers) {
          g.visible = v > 0.001;
          g.scale.y = Math.max(0.05, v);
        }
      },
    });

    // ---- Socket ----
    a.addSocket('seaRailWheel', machine, 0, 0, 0, { type: 'rail_track' });
    a.addSocket('landRailWheel', machine, 0, 0, -S.gauge, { type: 'rail_track' });
    const outlet = a.addSocket('chuteOutlet', chute.root, 0, -S.chute.min, 0, { type: 'grain_drop' });
    const syncOutlet = () => outlet.position.copy(chute.outletLocal);
    const tSet = a.joints.chuteTelescope.apply;
    a.joints.chuteTelescope.apply = (v) => { tSet(v); syncOutlet(); };
    if (feed) a.addSocket('tripperIn', feed.feedStatic, S.feed.tripper.backX, S.feed.tripper.beltY, S.slewZ, { type: 'conveyor_link' });

    // Aliran biji (§202): di Studio jatuh ke tanah; di Dunia simulasi mengarahkannya ke tumpukan dalam palka.
    a.grainStreams = [chute.stream];
    a.chuteRange = { min: S.chute.min, max: S.chute.max };
    chute.stream.set({ floor: () => a.root.position.y });
    a.onUpdate((time, dt) => chute.stream.step(dt));

    // posisi awal
    const pose = POSES[p.startPose] ?? POSES.Kerja;
    for (const [k, v] of Object.entries(pose)) a.set(k, v);
    syncOutlet();

    // ---- Kamera ----
    const L = B.L;
    a.focus = new THREE.Box3(V3(showFeed ? -50 : -9, 0, -15), V3(8, 32, L + 4)); // bingkai kamera: mesin + tripper, tanpa potongan conveyor dermaga
    a.views = {
      'Samping dari laut (+Z)': { cam: [-4, 16, 70], target: [-8, 11, 0] },
      'Serong ¾ depan': { cam: [34, 26, 44], target: [0, 12, 6] },
      'Atas': { cam: [-10, 95, 8], target: [-10, 0, 0] },
      'Chute & kepala muat': { cam: [12, 10, L + 8], target: [0, 6, L - 2] },
      'Tripper & conveyor penghubung': { cam: [-30, 10, 18], target: [-40, 4, -2] },
    };

    // ---- Demo (siklus muat → parkir hujan) ----
    a.demoDuration = 26;
    a.demo = (t) => {
      const travel = lerp(-12, 0, seg(t, 0.0, 0.15)) - 12 * seg(t, 0.86, 1.0);
      const slew = lerp(90, 0, seg(t, 0.15, 0.3)) + 90 * seg(t, 0.86, 0.97);
      const luff = lerp(70, 8, seg(t, 0.28, 0.42)) + 62 * seg(t, 0.78, 0.9);
      const tele = 0.55 * seg(t, 0.42, 0.52) * (1 - seg(t, 0.7, 0.79));
      const flow = seg(t, 0.52, 0.55) * (1 - seg(t, 0.68, 0.71));
      const kick = flow * 8 * Math.sin(((t - 0.52) / 0.16) * Math.PI * 2);
      a.set('travel', travel);
      a.set('slew', slew);
      a.set('luff', luff);
      if (a.joints.boomShuttle) a.set('boomShuttle', 3 * seg(t, 0.42, 0.52) * (1 - seg(t, 0.72, 0.8)));
      a.set('chuteTelescope', tele);
      a.set('chuteKick', kick);
      a.set('cargoFlow', 0.85 * flow);
    };
    return a;
  },
};
