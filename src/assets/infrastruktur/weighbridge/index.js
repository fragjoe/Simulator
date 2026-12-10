/* ============================================================================
 * KARTU ASET — Jembatan Timbang Truk (Above-Ground / Pitless Truck Scale)
 * ----------------------------------------------------------------------------
 * Kode QC   : W
 * Kategori  : infrastruktur/weighbridge
 * Sumber    : 📐 REF-020 Rice Lake SURVIVOR OTR (dek baja & beton) & Mettler Toledo VTS101:
 *                modul 6,10 m (20 ft), lebar 3,05 / 3,35 / 3,66 m, profil 0,42 m (16,5 in),
 *                ruang bebas ±0,11 m, pelat 8 mm, dek beton 0,15 m, sel beban 4 + 2/modul,
 *                pagar pipa 4 in ganda 0,64 m, approach = 2 × lebar, ramp ≤ 5 %
 *             👤 Joe: default dek beton 18 m; dek baja sebagai variasi; pos & palang detail;
 *                tampilkan truk contoh (T) di atas dek
 *             ❓ letak pos/palang/lampu/terminal di sisi +Z (sopir setir kanan), warna dek baja,
 *                ukuran pos 3,6 × 2,4 m, tinggi lampu & layar
 * Orientasi : +X arah truk melaju (masuk dari -X), +Y atas, y = 0 jalan di kaki ramp,
 *             titik nol di tengah dek
 * Parameter : deckType (concrete / steel), moduleCount (3 / 4), deckWidth (3,05 / 3,35 / 3,66),
 *             showControls, sampleTruck (none / tipper / hopperTrailer)
 * Joint     : entryBarrier, exitBarrier (0..90°), entryLight, exitLight (0 merah / 1 hijau),
 *             weightReading (0..100 t), truckPosition (m, hanya bila truk contoh tampil)
 * Socket    : deckEntry, deckExit, deckCenter (truck_lane), roadEntry, roadExit (truck_lane)
 * Pakai ulang: bulkTruck (T) sebagai truk contoh
 * ============================================================================ */
import * as THREE from 'three';
import { Asset } from '../../../core/asset.js';
import { M, paint, paintedPlate } from '../../../core/materials.js';
import { shadowAll, mergeStaticByMaterial } from '../../../core/helpers.js';
import { seg, clamp01 } from '../../../core/anim.js';
import { buildDeck } from './deck.js';
import { buildApproaches, surfaceHeightAt } from './approach.js';
import { buildControls } from './control.js';
import bulkTruck from '../../kendaraan/bulk-truck/index.js';

// Gandar depan & belakang truk contoh (x relatif titik nol truk) untuk menapakkan truk di ramp.
// 📐 dari TRUCK_SPECS bulk-truck: tipper depan 3,05 / tandem -1,45..-2,77;
//    hopper: traktor depan 6,82, gandar trailer -9,25/-10,57 di trailer (pivot fifth wheel 2,75) → -6,50/-7,82
const TRUCK_AXLES = {
  tipper: { front: 3.05, rear: -2.77, loadedT: 26.48 }, // ❓ berat kotor: tara ±10 t + gandum ±16,5 t
  hopperTrailer: { front: 6.82, rear: -7.82, loadedT: 38.6 }, // ❓ berat kotor: tara ±14 t + jagung ±24,6 t
};

function makeSpec(p) {
  const moduleLen = 6.1; // 📐 modul 20 ft
  const moduleCount = Number(p.moduleCount);
  const deckWidth = Number(p.deckWidth);
  const deckLen = moduleCount * moduleLen;
  const deckTop = 0.42; // 📐 profil 16,5 in
  const approachLen = 2 * deckWidth; // 📐 approach = 2 × lebar dek
  const rampLen = deckTop / 0.05; // 📐 kemiringan 5 % → 8,40 m
  const approachWidth = deckWidth + 0.6; // ❓ approach sedikit lebih lebar dari dek
  const approachGap = 0.02;
  const cellZ = deckWidth / 2 - 0.35;
  const spec = {
    deckType: p.deckType,
    moduleLen,
    moduleCount,
    deckLen,
    deckWidth,
    deckTop,
    foundationTop: 0.03, // ❓ plinth pondasi 3 cm di atas jalan
    deckDepth: 0.27, // dasar balok dek di y = 0,15 → ruang sel beban ±0,105 m (📐 ±0,11 m)
    plateT: 0.008, // 📐 5/16 in
    concreteT: 0.15, // 📐 6 in
    seamGap: 0.012,
    cellEndInset: 0.35, // ❓ sel beban ujung 0,35 m dari tepi dek
    cellSideInset: 0.35,
    beamZs: [-cellZ, -cellZ / 3, cellZ / 3, cellZ],
    railInset: 0.06,
    railPostStep: 1.5, // ❓ jarak tiang pagar
    railR: 0.057, // 📐 pipa 4 in (OD 114 mm)
    railH: 0.64, // 📐 pagar ganda 25 in
    railApproachStop: 1.2,
    approachGap,
    approachLen,
    rampLen,
    approachWidth,
    capacityT: 100, // 📐 Rice Lake ≥ 40 ft
    junctionX: -1.2,
  };
  const aEnd = deckLen / 2 + approachGap + approachLen; // ujung luar approach (puncak ramp)
  const footX = aEnd + rampLen; // kaki ramp
  Object.assign(spec, {
    approachEndX: aEnd,
    rampFootX: footX,
    houseX: deckLen / 2 - 4.0,
    houseZ: deckWidth / 2 + 3.6,
    displayX: deckLen / 2 + 2.2,
    displayZ: approachWidth / 2 + 1.0,
    lightZ: deckWidth / 2 + 0.9,
    entryLightX: -deckLen / 2 + 0.6,
    exitLightX: deckLen / 2 + 0.6,
    barrierArmY: deckTop + 0.83, // ❓ lengan palang 0,83 m di atas approach
    barrierZ: approachWidth / 2 + 0.45,
    entryBarrierX: -(aEnd - 0.5),
    exitBarrierX: aEnd - 0.5,
    deckTerminalX: Math.min(6.8, deckLen / 2 - 0.8), // ❓ di samping jendela kabin truk hopper saat berhenti di tengah
    terminalZDeck: deckWidth / 2 + 0.9,
    terminalZEntry: approachWidth / 2 + 0.6,
    signX: -(footX + 2.5),
  });
  spec.barrierRestZ = spec.barrierZ + approachWidth / 2 + 0.35;
  spec.barrierArmLen = spec.barrierRestZ - 0.08;
  spec.entryTerminalX = spec.entryBarrierX - 2.2;
  spec.entryTerminalGround = surfaceHeightAt(spec, spec.entryTerminalX);
  return spec;
}

export default {
  id: 'weighbridge',
  code: 'W',
  label: 'Jembatan timbang truk',
  icon: 'scale',
  presets: {
    'Dek Beton 18 m (Default · Truk Hopper)': {
      deckType: 'concrete', moduleCount: 3, deckWidth: 3.05, showControls: true, sampleTruck: 'hopperTrailer',
    },
    'Dek Baja 24 m (Rice Lake / Mettler)': {
      deckType: 'steel', moduleCount: 4, deckWidth: 3.35, showControls: true, sampleTruck: 'hopperTrailer',
    },
    'Dek Baja 18 m (Truk Tipper)': {
      deckType: 'steel', moduleCount: 3, deckWidth: 3.05, showControls: true, sampleTruck: 'tipper',
    },
    'Dek Beton 18 m (Polos · QC Dek)': {
      deckType: 'concrete', moduleCount: 3, deckWidth: 3.05, showControls: false, sampleTruck: 'none',
    },
  },
  params: {
    deckType: { label: 'Jenis dek', value: 'concrete', options: { 'Beton (di atas rangka baja)': 'concrete', 'Baja berusuk': 'steel' } },
    moduleCount: { label: 'Panjang dek', value: 3, options: { '18,3 m (3 modul)': 3, '24,4 m (4 modul)': 4 } },
    deckWidth: { label: 'Lebar dek', value: 3.05, options: { '3,05 m (10 ft)': 3.05, '3,35 m (11 ft)': 3.35, '3,66 m (12 ft)': 3.66 } },
    showControls: { label: 'Pos, palang & lampu', value: true },
    sampleTruck: { label: 'Truk contoh', value: 'hopperTrailer', options: { 'Tidak ada': 'none', 'Tipper 6×4': 'tipper', 'Hopper 40 ft': 'hopperTrailer' } },
  },
  labels: {
    weighDeck: 'Dek timbang',
    foundationSlab: 'Pondasi beton',
    foundationGroutPad: 'Pelat grout dudukan sel beban',
    loadCell: 'Sel beban (sensor timbang)',
    loadCellBasePlate: 'Pelat dasar sel beban',
    loadCellAnchorBolt: 'Baut angkur sel beban',
    loadCellCradle: 'Dudukan ujung sel beban',
    loadCellBody: 'Batang sel beban',
    loadCellLink: 'Tiang beban sel',
    loadCellTopPlate: 'Pelat atas sel beban',
    deckModule: 'Modul dek',
    deckTopPlate: 'Pelat atas dek baja',
    deckLongBeam: 'Balok I memanjang dek',
    deckCrossBeam: 'Balok melintang dek',
    deckSideChannel: 'Pelat sisi dek',
    deckConcreteSlab: 'Lantai beton dek',
    deckEdgeAngle: 'Siku baja tepi dek beton',
    deckSeam: 'Celah sambungan modul',
    deckSeamBracket: 'Pelat sambung modul (P-bracket)',
    deckSeamBolt: 'Baut pelat sambung',
    loadCellCover: 'Tutup akses sel beban',
    loadCellCoverLiftHole: 'Lubang angkat tutup',
    guideRail: 'Pagar pemandu dek',
    approachGuideRail: 'Pagar pemandu approach',
    guideRailPost: 'Tiang pagar pemandu',
    guideRailPipe: 'Pipa pagar pemandu',
    guideRailBasePlate: 'Pelat dasar tiang pagar',
    guideRailEndCap: 'Tutup ujung pipa pagar',
    junctionBox: 'Kotak sambungan kabel',
    junctionBoxBody: 'Badan kotak sambungan',
    junctionBoxLid: 'Tutup kotak sambungan',
    junctionBoxPost: 'Tiang kotak sambungan',
    junctionBoxScrew: 'Sekrup tutup kotak',
    cableConduit: 'Pipa pelindung kabel',
    cableConduitBranch: 'Cabang pipa kabel ke sel beban',
    approachSet: 'Approach & ramp',
    approachEntry: 'Approach & ramp masuk',
    approachExit: 'Approach & ramp keluar',
    approachRamp: 'Approach datar & ramp beton',
    approachCoping: 'Siku baja tepi approach',
    endCleanoutPlate: 'Pelat bordes ujung approach',
    approachEdgeLine: 'Garis tepi kuning approach',
    rampEdgeLine: 'Garis tepi kuning ramp',
    rampStopLine: 'Garis henti antre',
    controlSet: 'Kelengkapan kendali',
    operatorHouse: 'Pos operator',
    operatorHousePad: 'Pelat beton pos',
    operatorHouseFloor: 'Lantai pos',
    operatorHouseFrontWall: 'Dinding depan berjendela',
    operatorHouseBackWall: 'Dinding belakang pos',
    operatorHouseSideWall: 'Dinding samping pos',
    operatorHouseDoorWall: 'Dinding berpintu',
    operatorHouseDoor: 'Daun pintu pos',
    operatorHouseDoorFrame: 'Kusen pintu pos',
    operatorHouseDoorHandle: 'Pegangan pintu',
    operatorHouseStep: 'Anak tangga pintu',
    operatorWindowFrame: 'Kusen jendela operator',
    operatorWindowSill: 'Ambang jendela',
    operatorWindowMullion: 'Tiang kusen jendela',
    operatorWindowGlass: 'Kaca jendela operator',
    operatorWindowHood: 'Lis atas jendela',
    operatorDesk: 'Meja operator',
    operatorDeskBody: 'Badan meja',
    operatorMonitor: 'Monitor timbangan',
    operatorMonitorStand: 'Kaki monitor',
    operatorChair: 'Kursi operator',
    operatorShelf: 'Rak arsip',
    operatorCeiling: 'Plafon pos',
    operatorHouseRoof: 'Atap pos',
    operatorHouseGutter: 'Talang atap',
    operatorHouseDownpipe: 'Pipa talang',
    operatorHouseNameSign: 'Papan nama pos',
    acOutdoorUnit: 'Unit AC luar',
    acFanGrille: 'Kipas AC',
    acBracket: 'Braket AC',
    acRefrigerantPipe: 'Pipa AC',
    weightDisplay: 'Layar angka berat',
    weightDisplayBase: 'Pelat dasar tiang layar',
    weightDisplayPost: 'Tiang layar',
    weightDisplayHousing: 'Rumah layar',
    weightDisplayHood: 'Tudung layar',
    weightDisplayScreen: 'Angka 7-segmen',
    weightDisplayLabel: 'Tulisan BERAT KOTOR',
    weightDisplayLabelPlate: 'Pelat tulisan layar',
    entryTrafficLight: 'Lampu lalu lintas masuk',
    exitTrafficLight: 'Lampu lalu lintas keluar',
    trafficLightBase: 'Pelat dasar tiang lampu',
    trafficLightPole: 'Tiang lampu',
    trafficLightHousing: 'Rumah lampu',
    trafficLightBackplate: 'Pelat latar lampu',
    trafficLightRed: 'Lampu merah',
    trafficLightGreen: 'Lampu hijau',
    trafficLightVisor: 'Tudung silau lampu',
    entryBarrier: 'Palang pintu masuk',
    exitBarrier: 'Palang pintu keluar',
    barrierPlinth: 'Alas beton palang',
    barrierCabinet: 'Kotak motor palang',
    barrierCabinetCap: 'Tutup atas kotak palang',
    barrierCabinetDoor: 'Pintu servis kotak palang',
    barrierHub: 'Poros lengan palang',
    barrierCounterweight: 'Pemberat lengan palang',
    barrierArm: 'Lengan palang belang',
    barrierRest: 'Tiang penyangga ujung palang',
    barrierRestBase: 'Pelat dasar penyangga',
    barrierRestPost: 'Tiang penyangga',
    barrierRestFork: 'Garpu penyangga lengan',
    entryDriverTerminal: 'Terminal sopir (masuk)',
    deckDriverTerminal: 'Terminal sopir (di dek)',
    driverTerminalIsland: 'Pulau beton terminal',
    driverTerminalBollard: 'Tiang pelindung terminal',
    driverTerminalPost: 'Tiang terminal',
    driverTerminalBody: 'Badan terminal',
    driverTerminalHood: 'Tudung terminal',
    driverTerminalScreen: 'Layar terminal',
    driverTerminalCardSlot: 'Celah kartu',
    driverTerminalIntercom: 'Tombol interkom',
    capacitySign: 'Rambu kapasitas',
    capacitySignPost: 'Tiang rambu',
    capacitySignFace: 'Rambu MAKS 100 t',
    capacitySignPlate: 'Pelat rambu kapasitas',
    speedSignFace: 'Rambu 5 km/jam',
    speedSignPlate: 'Pelat rambu kecepatan',
    signClamp: 'Klem rambu',
    houseCableConduit: 'Pipa kabel ke pos',
    sampleTruck: 'Truk contoh (aset T)',
  },

  create(p) {
    const spec = makeSpec(p);
    const a = new Asset('weighbridge');
    const R = a.root;

    const mats = {
      deck: paintedPlate('#5d6670', 0.7), // ❓ abu baja dicat
      deckFrame: paint('#4a5159', 0.6),
      tread: M.steel,
      dark: new THREE.MeshStandardMaterial({ color: 0x1d2024, roughness: 0.7, metalness: 0.3 }),
      rail: paint('#e2b21c', 0.5), // 📐 kuning keselamatan
      jbox: paint('#c9ccd0', 0.5),
      conduit: paint('#3b3f44', 0.6),
      lineYellow: new THREE.MeshStandardMaterial({ color: 0xe2b21c, roughness: 0.7 }),
      lineWhite: new THREE.MeshStandardMaterial({ color: 0xeeeeea, roughness: 0.7 }),
      housePanel: paintedPlate('#e6e8ea', 0.5),
      houseTrim: paint('#8d949b', 0.5),
      houseInterior: new THREE.MeshStandardMaterial({ color: 0x9aa0a6, roughness: 0.9 }),
      glass: new THREE.MeshStandardMaterial({ color: 0x263e52, roughness: 0.08, metalness: 0.4, transparent: true, opacity: 0.55 }),
      pole: paint('#6b7178', 0.5),
      barrierBody: paint('#e0a516', 0.45),
      barrierMoving: new THREE.MeshStandardMaterial({ color: 0x2e3237, roughness: 0.5, metalness: 0.6 }),
      terminal: paint('#d8dbde', 0.45),
      screen: new THREE.MeshStandardMaterial({ color: 0x0f2a3a, emissive: 0x2a7fb0, emissiveIntensity: 0.6, roughness: 0.2 }),
      buttonGreen: new THREE.MeshStandardMaterial({ color: 0x1f8a3f, emissive: 0x1f8a3f, emissiveIntensity: 0.4, roughness: 0.3 }),
      signBack: paint('#9aa0a6', 0.5),
    };
    mats.barrierMoving.userData.noMerge = true;
    // marka cat rata permukaan: jangan digabung agar tetap terpisah untuk QC
    mats.lineYellow.polygonOffset = true;
    mats.lineYellow.polygonOffsetFactor = -2;
    mats.lineWhite.polygonOffset = true;
    mats.lineWhite.polygonOffsetFactor = -2;

    // 1–2. Pondasi, sel beban, dek, pagar & kotak sambungan
    const deck = buildDeck(R, spec, mats);
    // 3. Approach & ramp kedua ujung (+ pagar approach)
    const approach = buildApproaches(R, spec, mats, deck.addRailRun);
    // 4. Kelengkapan kendali
    const ctl = p.showControls ? buildControls(R, spec, mats) : null;

    // Hemat draw call: gabung bagian statis per material (identitas bagian tetap di mergedParts)
    mergeStaticByMaterial(deck.group, 'weighDeck', { recursive: true });
    mergeStaticByMaterial(approach, 'approachSet', { recursive: true });
    if (ctl) mergeStaticByMaterial(ctl.group, 'controlSet', { recursive: true });

    // 5. Truk contoh (aset T) di atas dek
    let truck = null;
    let truckHolder = null;
    const axles = TRUCK_AXLES[p.sampleTruck] ?? TRUCK_AXLES.hopperTrailer;
    if (p.sampleTruck && p.sampleTruck !== 'none') {
      truck = bulkTruck.create({
        truckType: p.sampleTruck,
        cargoType: p.sampleTruck === 'tipper' ? 'Gandum' : 'Jagung',
        showCargo: true,
        cabColor: p.sampleTruck === 'tipper' ? 'Hijau' : 'Merah',
      });
      truck.set('tarpOpen', 0); // terpal tertutup saat menimbang
      truckHolder = new THREE.Group();
      truckHolder.name = 'sampleTruck';
      truckHolder.add(truck.root);
      R.add(truckHolder);
    }

    // Letakkan truk pada posisi x: tinggi & kemiringan dari permukaan di bawah gandar depan & belakang
    const placeTruck = (x) => {
      if (!truckHolder) return;
      // Semua ban menapak: sasis + bogie tandem + angguk trailer di fifth wheel diatur oleh aset T (groundFit)
      const pose = truck.groundFit.place(x, (gx) => surfaceHeightAt(spec, gx));
      truckHolder.position.set(x, pose.y, 0);
      truckHolder.rotation.z = pose.pitch;
      // putaran roda periodik: modulo 8 keliling ban (±27 m) agar tetap dalam batas joint ±30 m tanpa lompatan
      const C = 2 * Math.PI * 0.54 * 8; // 📐 R ban 11.00R20 = 0,54 m
      truck.set('wheelTravel', ((x % C) + C) % C);
    };

    // ---------- Joint (R-KIN-01) ----------
    const targetW = truck ? axles.loadedT : 38.6;
    if (ctl) {
      a.addJoint('entryBarrier', { label: 'Palang masuk', group: 'Palang & Lampu', obj: ctl.entryBarrierPivot, type: 'rot', axis: 'x', min: 0, max: 90, value: 0 });
      a.addJoint('exitBarrier', { label: 'Palang keluar', group: 'Palang & Lampu', obj: ctl.exitBarrierPivot, type: 'rot', axis: 'x', min: 0, max: 90, value: 0 });
      a.addJoint('entryLight', { label: 'Lampu masuk (0 merah, 1 hijau)', group: 'Palang & Lampu', type: 'fn', min: 0, max: 1, value: 0, unit: '', apply: (v) => ctl.setEntryLight(v) });
      a.addJoint('exitLight', { label: 'Lampu keluar (0 merah, 1 hijau)', group: 'Palang & Lampu', type: 'fn', min: 0, max: 1, value: 0, unit: '', apply: (v) => ctl.setExitLight(v) });
      a.addJoint('weightReading', { label: 'Angka timbangan', group: 'Timbangan', type: 'fn', min: 0, max: 100, value: truck ? targetW : 0, unit: 't', apply: (v) => ctl.setReading(v) });
    }
    const xStart = -(spec.rampFootX + axles.front + 3);
    const xEnd = spec.rampFootX - axles.rear + 3;
    if (truck) {
      a.addJoint('truckPosition', {
        label: 'Posisi truk contoh', group: 'Truk contoh', type: 'fn',
        min: Math.floor(xStart), max: Math.ceil(xEnd), value: 0, unit: 'm',
        apply: (x) => placeTruck(x),
      });
    }

    // ---------- Socket (model-domain.md: truck_lane) ----------
    a.addSocket('deckEntry', R, -spec.deckLen / 2, spec.deckTop, 0, { type: 'truck_lane' });
    a.addSocket('deckExit', R, spec.deckLen / 2, spec.deckTop, 0, { type: 'truck_lane' });
    a.addSocket('deckCenter', R, 0, spec.deckTop, 0, { type: 'truck_lane' });
    a.addSocket('roadEntry', R, -spec.rampFootX, 0, 0, { type: 'truck_lane' });
    a.addSocket('roadExit', R, spec.rampFootX, 0, 0, { type: 'truck_lane' });

    // ---------- demo(t): masuk → timbang → keluar ----------
    a.demoDuration = 26;
    const span = axles.front - axles.rear;
    const weightAt = (x) => {
      // proporsi gandar yang sudah berada di atas dek (naik saat masuk, turun saat keluar)
      const on = clamp01((x + axles.front + spec.deckLen / 2) / span);
      const off = clamp01((spec.deckLen / 2 - (x + axles.rear)) / span);
      return targetW * Math.min(on, off);
    };
    a.demo = (t) => {
      const inMove = seg(t, 0.06, 0.32);
      const outMove = seg(t, 0.6, 0.9);
      const x = t < 0.5 ? THREE.MathUtils.lerp(xStart, 0, inMove) : THREE.MathUtils.lerp(0, xEnd, outMove);
      if (truck) a.set('truckPosition', x);
      if (!ctl) return;
      a.set('entryLight', t >= 0.02 && t < 0.3 ? 1 : 0);
      a.set('entryBarrier', 90 * (seg(t, 0.02, 0.07) - seg(t, 0.33, 0.38)));
      a.set('exitLight', t >= 0.52 && t < 0.88 ? 1 : 0);
      a.set('exitBarrier', 90 * (seg(t, 0.53, 0.58) - seg(t, 0.9, 0.95)));
      // angka: ikut beban gandar + goyang teredam sesaat setelah truk berhenti (📐 indikator stabil ±2 detik)
      let w = truck ? weightAt(x) : targetW * (seg(t, 0.2, 0.32) - seg(t, 0.62, 0.7));
      if (t > 0.32 && t < 0.42) {
        const u = (t - 0.32) / 0.1;
        w += targetW * 0.012 * Math.exp(-5 * u) * Math.sin(u * Math.PI * 6);
      }
      a.set('weightReading', w);
    };

    a.qcMetrics = { spec, surfaceHeightAt: (x) => surfaceHeightAt(spec, x), truck, axles, cellXs: deck.cellXs, targetW };
    a.info = {
      length: +(2 * spec.rampFootX).toFixed(2),
      width: +spec.deckWidth.toFixed(2),
      height: 3.6,
    };
    const L2 = spec.deckLen / 2;
    a.views = {
      'Keseluruhan ¾ (dari ramp masuk)': { cam: [-(L2 + 22), 10, 20], target: [0, 0.8, 0] },
      'Samping dek & sel beban': { cam: [1.5, 0.45, spec.deckWidth / 2 + 3.2], target: [1.5, 0.2, 0] },
      'Pos operator & layar angka': { cam: [L2 - 6, 3.2, -6], target: [L2, 2.2, spec.deckWidth / 2 + 2] },
      'Ramp & palang masuk': { cam: [-(spec.rampFootX + 5), 3, spec.approachWidth / 2 + 7], target: [-spec.approachEndX, 0.9, 0] },
      'Tampak atas': { cam: [0, 55, 0.01], target: [0, 0, 0] },
    };

    shadowAll(R);
    return a;
  },
};
