/* ============================================================================
 * KARTU ASET — Gudang Logistik, Cross-Dock & Cold Store (Logistics Warehouse)
 * ----------------------------------------------------------------------------
 * Kode QC   : WH
 * Kategori  : simpan/logistics-warehouse
 * Sumber    : 📐 Adaptasi Portacaba (airport-shared/airside.js buildToyCargoTerminal
 *                & warehouse-shared/world.js Harbor Hub / Cross-Dock / Cold Store)
 *                ke skala asli 1:1 m & gaya realistis industri bersih SIMULATOR
 *             📐 Standar gudang logistik: lantai dock +1,20 m, pintu sektional
 *                3,0 × 3,2 m ber-shelter karet & bumper, atap sawtooth clerestory,
 *                unit pendingin atap (chiller) untuk varian Cold Store (-18 °C)
 *             👤 Konvensi arah: panjang gedung di X, deretan loading dock & apron
 *                menghadap +Z, alas di y = 0
 * Parameter : variant (hub / crossDock / coldStore), docks (2..8), accentColor
 * Joint     : doorOpen (0..1), dockSignal (0..1), chillerFan (0..360°, coldStore)
 * Socket    : groundBase (ground_pad), dockBay1 (truck_lane),
 *             dockBayCenter (truck_lane), powerIn (power_feed)
 * ============================================================================ */
import * as THREE from 'three';
import { Asset } from '../../../core/asset.js';
import { paint, paintedPlate } from '../../../core/materials.js';
import { shadowAll } from '../../../core/helpers.js';
import { smooth } from '../../../core/anim.js';
import { buildWarehouseStructure } from './structure.js';
import { buildWarehouseDocks } from './docks.js';
import { buildTransitShed } from './transit-shed.js';

const ACCENT_COLORS = {
  'Biru Maritim': '#245282',
  'Abu Baja': '#475463',
  'Hijau Industri': '#2c6b54',
  'Biru Dingin': '#2e6a9c',
};

const VARIANT_SPECS = {
  hub: {
    widZ: 20.0,
    pitch: 6.5,
    margin: 4.5,
    hLow: 8.4,
    hHigh: 10.6,
    roofHex: '#43556b',
    wallHex: '#d5dbe2',
    signTitle: 'GUDANG LOGISTIK · WH-01',
    signSub: 'HARBOR HUB · DISTRIBUSI & PALET',
  },
  crossDock: {
    widZ: 24.0,
    pitch: 6.5,
    margin: 4.5,
    hLow: 8.4,
    hHigh: 10.6,
    roofHex: '#3f546d',
    wallHex: '#d8dde3',
    signTitle: 'CROSS-DOCK · WH-04',
    signSub: 'TRANSIT CEPAT · BONGKAR MUAT LANGSUNG',
  },
  coldStore: {
    widZ: 22.0,
    pitch: 6.5,
    margin: 4.5,
    hLow: 9.0,
    hHigh: 11.2,
    roofHex: '#e6ebf0', // 📐 atap putih reflektif panas standar cold storage
    wallHex: '#e4e8ed',
    signTitle: 'COLD STORAGE · WH-03',
    signSub: 'GUDANG BERPENDINGIN · -18 °C',
  },
  transitShed: {
    widZ: 40.0, // 📐 Multipurpose Transit Shed 100×40 m (Portacaba refactor/port-standalone v6)
    wallH: 15.0,
    pitch: 21.0,
    margin: 18.5,
    roofHex: '#2f486d',
    wallHex: '#dcdad2',
    signTitle: 'GUDANG TRANSIT · MULTIPURPOSE',
    signSub: 'GENERAL CARGO & BREAKBULK · 2 SISI',
  },
  transitShedMed: {
    widZ: 30.0, // 📐 varian Transit Shed skala sedang 64×30 m untuk lahan pelabuhan lebih ringkas
    wallH: 12.0,
    pitch: 18.0,
    margin: 14.0,
    roofHex: '#2f486d',
    wallHex: '#dcdad2',
    signTitle: 'GUDANG TRANSIT · WH-T2',
    signSub: 'GENERAL CARGO & BREAKBULK · 2 SISI',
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
  id: 'logisticsWarehouse',
  code: 'WH',
  icon: 'building-warehouse',
  label: 'Gudang logistik & cold store',
  presets: {
    'Hub Logistik (3 Loading Dock)': { variant: 'hub', docks: 3, accentColor: 'Biru Maritim' },
    'Cross-Dock (6 Loading Dock)': { variant: 'crossDock', docks: 6, accentColor: 'Abu Baja' },
    'Cold Store (-18 °C · 3 Dock + Chiller)': { variant: 'coldStore', docks: 3, accentColor: 'Biru Dingin' },
    'Transit Shed Lebar (100×40 m · 8 Pintu)': { variant: 'transitShed', docks: 4, accentColor: 'Biru Maritim' },
    'Transit Shed Sedang (64×30 m · 6 Pintu)': { variant: 'transitShedMed', docks: 3, accentColor: 'Abu Baja' },
  },
  params: {
    variant: {
      label: 'Tipe gudang',
      value: 'hub',
      options: {
        'Hub Logistik (Sawtooth)': 'hub',
        'Cross-Dock (Transit Cepat)': 'crossDock',
        'Cold Store (Pendingin)': 'coldStore',
        'Transit Shed Lebar (100×40 m)': 'transitShed',
        'Transit Shed Sedang (64×30 m)': 'transitShedMed',
      },
    },
    docks: { label: 'Jumlah loading dock', value: 3, min: 2, max: 8, step: 1 },
    accentColor: { label: 'Warna aksen', value: 'Biru Maritim', options: Object.keys(ACCENT_COLORS) },
  },
  labels: {
    logisticsWarehouse: 'Gudang Logistik & Cold Store',
    truckApron: 'Apron Beton Truk',
    buildingFootSlab: 'Pelat Pondasi Gedung',
    dockLaneMark: 'Marka Jalur Parkir Dock',
    wheelGuideBase: 'Tapak Pemandu Roda',
    wheelGuidePipe: 'Pipa Pemandu Roda Truk',
    dockFoundationWall: 'Dinding Pondasi Dock 1,2 m',
    frontWallPier: 'Dinding Pilar Antar Dock',
    frontSawtoothWall: 'Dinding Muka Atap Sawtooth',
    backSawtoothWall: 'Dinding Belakang Sawtooth',
    westEndWall: 'Dinding Ujung Barat',
    eastEndWall: 'Dinding Ujung Timur',
    wallCladdingRib: 'Rusuk Panel Dinding Baja',
    cornerPilaster: 'Pilaster Baja Sudut',
    waistTrim: 'Lis Aksen Dinding',
    sawtoothRoofPanel: 'Panel Atap Gigi Gergaji',
    roofFasciaTrim: 'Lisplang Tepi Atap',
    roofGutter: 'Talang Lembah Atap',
    rainDownpipe: 'Pipa Air Hujan',
    downpipeClamp: 'Klem Pipa Air Hujan',
    clerestoryFrame: 'Rangka Kaca Clerestory',
    clerestoryMullion: 'Tiang Kaca Clerestory',
    clerestoryGlass: 'Kaca Skylight Clerestory',
    insulatedClerestoryPanel: 'Panel Insulasi Clerestory',
    serviceLanding: 'Bordes Pintu Personel',
    serviceStairStep: 'Anak Tangga Akses',
    serviceStairFootPad: 'Tapak Beton Kaki Tangga',
    serviceRailBasePlate: 'Pelat Dasar Tiang Pagar',
    serviceStairRail: 'Pagar Tangga Keselamatan',
    serviceDoorFrame: 'Kusen Pintu Personel',
    serviceDoorSill: 'Pelat Ambang Pintu Personel',
    serviceDoorLeaf: 'Daun Pintu Personel',
    serviceDoorKickPlate: 'Pelat Tendang Baja Pintu',
    serviceDoorWindowFrame: 'Bingkai Kaca Pintu Personel',
    serviceDoorGlass: 'Kaca Intip Pintu Personel',
    serviceDoorEscutcheon: 'Pelat Gagang Pintu Personel',
    serviceDoorHandle: 'Gagang Pintu Personel',
    serviceDoorPushBar: 'Palang Dorong Darurat',
    serviceDoorHinge: 'Engsel Pintu Personel',
    serviceDoorCanopy: 'Kanopi Pintu Personel',
    serviceCanopyBrace: 'Penopang Kanopi Pintu',
    serviceDoorLampHousing: 'Rumah Lampu Pintu Personel',
    serviceDoorLamp: 'Lampu Pintu Personel',
    serviceDoorSignPlate: 'Pelat Tanda AKSES',
    serviceDoorExitSign: 'Tanda Hijau AKSES',
    interiorWarehouseFloor: 'Lantai Beton Dalam Gudang',
    interiorSafetyLine: 'Garis Keselamatan Dalam Gudang',
    interiorWallDado: 'Dinding Beton Bawah Dalam',
    interiorSteelColumn: 'Kolom H-Beam Dalam Gudang',
    interiorRoofBeam: 'Balok Atap Dalam Gudang',
    interiorRoofRafter: 'Kuda-Kuda Atap Dalam Gudang',
    interiorRoofPurlin: 'Gording Atap Dalam Gudang',
    interiorRoofTrussPost: 'Tiang Tengah Kuda-Kuda',
    interiorCeilingLiner: 'Plafon Terang Dalam Gudang',
    highBayHousing: 'Rumah Lampu High-Bay',
    interiorHighBayLamp: 'Lampu LED High-Bay Gudang',
    dockDoorPanel: 'Panel Pintu Sektional 3D',
    doorSlatRib: 'Rusuk Horizontal Pintu 3D',
    doorBottomBar: 'Balok Bawah Kuning Pintu Transit',
    doorBottomSeal: 'Karet Penyegel Bawah Pintu',
    doorLiftHandle: 'Gagang Angkat Pintu Dock',
    doorWindowFrame: 'Bingkai 3D Jendela Pintu',
    doorVisionGlass: 'Kaca Jendela Pintu Dock',
    coldDoorThermalBand: 'Pita Insulasi Termal Cold Store',
    shedEndWall: 'Dinding Ujung Gudang Transit',
    mainElectricalCabinet: 'Panel Listrik Utama',
    electricalPad: 'Pondasi Panel Listrik',
    dockBayFloor: 'Lantai Dalam Bay Dock',
    dockInteriorBack: 'Dinding Dalam Bay',
    dockInteriorSide: 'Sekat Samping Bay',
    dockInteriorCeiling: 'Plafon Dalam Bay',
    dockInteriorLight: 'Lampu LED Ruang Bay',
    stagedPallet: 'Palet Muatan Dalam Bay',
    stagedCargo: 'Muatan Siap Muat',
    dockLevelerPlate: 'Pelat Dock Leveler Baja',
    dockBumperPlate: 'Pelat Dudukan Bumper',
    dockRubberBumper: 'Bumper Karet Dock',
    dockShelterSide: 'Bantalan Dock Shelter Samping',
    dockShelterTop: 'Bantalan Dock Shelter Atas',
    dockGuideStripe: 'Strip Pemandu Parkir',
    dockShutterDrumBox: 'Kotak Gulung Pintu Roll-Up',
    dockDoorLeaf: 'Pintu Roll-Up Loading Dock',
    coldStripCurtain: 'Tirai Strip PVC Cold Store',
    dockSignalHousing: 'Rumah Lampu Sinyal Dock',
    dockSignalLamp: 'Lampu Sinyal Merah/Hijau',
    dockNumberPlate: 'Pelat Nomor Bay Dock',
    dockNumberDecal: 'Nomor Bay Dock',
    safetyBollardBase: 'Pelat Dasar Bollard',
    safetyBollard: 'Bollard Pengaman Dock',
    warehouseSignFrame: 'Rangka Papan Nama Gudang',
    warehouseSignDecal: 'Papan Nama Gudang',
    chillerLeg: 'Kaki Penyangga Chiller',
    chillerIsolatorPad: 'Bantalan Karet Anti-Getar Chiller',
    chillerSkid: 'Rangka Dasar Chiller Atap',
    chillerBody: 'Unit Pendingin Cold Store',
    chillerCornerTrim: 'Bingkai Sudut Unit Chiller',
    chillerAccentBand: 'Pita Aksen Biru Cold Store',
    chillerLouverFrame: 'Bingkai Kisi Kondensor',
    chillerLouver: 'Kisi Kondensor Chiller',
    chillerLouverSlat: 'Bilah Kisi Aluminium Kondensor',
    chillerAccessDoor: 'Pintu Servis Unit Chiller',
    chillerDoorHandle: 'Gagang Pintu Servis Chiller',
    chillerControlBox: 'Kotak Kontrol Listrik Chiller',
    chillerStatusLed: 'Lampu Indikator Status Chiller',
    chillerPipeCurb: 'Curb Pipa Atap Cold Store',
    chillerRefrigerantPipe: 'Pipa Refrigeran Berinsulasi',
    chillerFanShroud: 'Rumah Kipas Chiller',
    chillerFanGuard: 'Kawat Pelindung Kipas Chiller',
    chillerFanHub: 'Hub Kipas Chiller',
    chillerFanBlade: 'Baling Kipas Kondensor',
    shedMainWall: 'Dinding Baja Gudang Transit',
    shedGableWall: 'Dinding Pelana Segitiga',
    gableRoofSlope: 'Atap Pelana Standing Seam',
    skylightRecess: 'Relung Skylight Atap',
    roofSkylightPanel: 'Panel Skylight Tembus Cahaya',
    skylightCurb: 'Bingkai Skylight Atap',
    ridgeCap: 'Tutup Bubungan Atap',
    ridgeMonitorBody: 'Monitor Ventilasi Bubungan',
    ridgeMonitorGable: 'Ujung Pelana Monitor Bubungan',
    ridgeMonitorLouver: 'Kisi Ventilasi Monitor',
    ridgeMonitorRoof: 'Atap Monitor Bubungan',
    ridgeMonitorSaddle: 'Pelana Dudukan Turbin',
    lightningRodBase: 'Dudukan Penangkal Petir',
    lightningRodMast: 'Tiang Penangkal Petir',
    lightningRodTip: 'Ujung Penangkal Petir',
    turbineCurb: 'Dudukan Turbin Ventilator',
    turbineNeck: 'Leher Turbin Ventilator',
    roofTurbineHead: 'Turbin Angin Atap Berputar',
    turbineDrum: 'Tabung Turbin Ventilator',
    turbineCap: 'Tudung Turbin Ventilator',
    turbineFin: 'Sudu Kisi Turbin Angin',
    upperWallLouver: 'Kisi Ventilasi Dinding Atas',
    shedDoorRecess: 'Relung Dalam Pintu Kargo',
    shedDoorFrame: 'Kusen Pintu Kargo Lebar',
    shedDoorCanopy: 'Kanopi Hujan Pintu Kargo',
    canopyTieRod: 'Batang Tarik Kanopi',
    shedDoorLamp: 'Lampu Sorot Pintu Kargo',
  },

  create(p) {
    const a = new Asset('logisticsWarehouse');
    const R = a.root;
    const variant = VARIANT_SPECS[p.variant] ? p.variant : 'hub';
    const base = VARIANT_SPECS[variant];
    const isTransit = variant === 'transitShed' || variant === 'transitShedMed';
    const docks = THREE.MathUtils.clamp(Math.round(Number(p.docks ?? (isTransit ? 4 : 3))), 2, isTransit ? 6 : 8);
    const lenX = isTransit
      ? (variant === 'transitShed' ? Math.max(64, docks * base.pitch + 16) : Math.max(46, docks * base.pitch + 10))
      : docks * base.pitch + base.margin * 2;
    const nMod = Math.max(2, Math.round(lenX / 15));
    const x0 = -lenX * 0.5;
    const dockXs = isTransit
      ? Array.from({ length: docks }, (_, i) => ((i - (docks - 1) * 0.5) / docks) * lenX * 0.84)
      : Array.from({ length: docks }, (_, i) => x0 + base.margin + base.pitch * (i + 0.5));
    const accentHex = ACCENT_COLORS[p.accentColor] ?? ACCENT_COLORS['Biru Maritim'];

    const spec = {
      variant,
      docks,
      lenX,
      widZ: base.widZ,
      wallH: base.wallH ?? base.hLow,
      nMod,
      hLow: base.hLow ?? base.wallH,
      hHigh: base.hHigh ?? (base.wallH + 3.4),
      roofHex: base.roofHex,
      dockFloorH: 1.20, // 📐 standar lantai loading dock truk 1,20 m
      doorW: 3.00,      // 📐 lebar pintu dock truk 3,0 m
      doorH: 3.20,      // 📐 tinggi bukaan pintu dock 3,2 m
      dockXs,
      accentHex,
      signTitle: base.signTitle,
      signSub: base.signSub,
    };

    const mats = {
      wall: paintedPlate(base.wallHex, 0.46),
      wallRib: paintedPlate('#c5ccd4', 0.48),
      roof: paintedPlate(base.roofHex, variant === 'coldStore' ? 0.40 : 0.48),
      trim: paint('#2f3b49', 0.46),
      accent: paint(accentHex, 0.44),
      coldSeal: paint('#1d3550', 0.62),
      chillerWhite: paintedPlate('#edf1f5', 0.40),
      interiorFloor: new THREE.MeshStandardMaterial({ color: 0xc2c6ca, roughness: 0.78, metalness: 0.04 }),
      interiorWall: new THREE.MeshStandardMaterial({ color: 0xdfe4ea, roughness: 0.72, metalness: 0.08 }),
      interiorSteel: paint('#495564', 0.48),
      doorGlass: new THREE.MeshStandardMaterial({
        color: 0x2a4459, roughness: 0.14, metalness: 0.25, transparent: true, opacity: 0.76,
      }),
      glass: new THREE.MeshStandardMaterial({
        color: 0x3b5870, roughness: 0.16, metalness: 0.25, transparent: true, opacity: 0.72,
      }),
      coldCurtain: new THREE.MeshStandardMaterial({
        color: 0xaad4f5, roughness: 0.28, metalness: 0.05, transparent: true, opacity: 0.46,
      }),
    };

    let dockCtrl;
    let personDoors = [];
    if (isTransit) {
      dockCtrl = buildTransitShed(spec, mats, R);
      personDoors = dockCtrl.personDoors;
    } else {
      const st = buildWarehouseStructure(spec, mats, R);
      personDoors = st.personDoors;
      dockCtrl = buildWarehouseDocks(spec, mats, R);
    }
    shadowAll(R);

    // --- Joint ---
    a.addJoint('doorOpen', {
      label: isTransit ? 'Buka pintu kargo (2 sisi)' : 'Buka pintu loading dock',
      type: 'fn',
      min: 0,
      max: 1,
      value: 0,
      unit: '',
      apply: dockCtrl.applyDoorOpen,
    });
    a.addJoint('serviceDoor', {
      label: 'Buka pintu personel',
      type: 'fn',
      min: 0,
      max: 95,
      value: 0,
      unit: '°',
      pivots: personDoors.map((d) => ({ obj: d.pivot, axis: 'y', sign: d.sign })),
      apply: (deg) => {
        const rad = (deg * Math.PI) / 180;
        for (const d of personDoors) d.pivot.rotation.y = d.sign * rad;
      },
    });
    a.addJoint('dockSignal', {
      label: isTransit ? 'Lampu sorot & ruang dalam' : 'Sinyal siap & lampu gudang',
      type: 'fn',
      min: 0,
      max: 1,
      value: 0,
      unit: '',
      apply: (k) => {
        dockCtrl.applyDockSignal(k);
        for (const d of personDoors) d.lampMat.emissiveIntensity = 0.6 + k * 1.4;
      },
    });
    if (variant === 'coldStore') {
      a.addJoint('chillerFan', {
        label: 'Putar kipas chiller atap',
        type: 'fn',
        min: 0,
        max: 360,
        value: 0,
        unit: '°',
        pivots: dockCtrl.fanPivots,
        apply: dockCtrl.applyChillerFan,
      });
    } else if (isTransit) {
      a.addJoint('turbineSpin', {
        label: 'Putar turbin ventilator atap',
        type: 'fn',
        min: 0,
        max: 360,
        value: 0,
        unit: '°',
        pivots: dockCtrl.turbinePivots,
        apply: dockCtrl.applyTurbineSpin,
      });
    }

    // --- Socket bertipe ---
    const halfZ = spec.widZ * 0.5;
    a.addSocket('groundBase', R, 0, 0, 0, { type: 'ground_pad' });
    a.addSocket('dockBay1', R, dockXs[0], 0, halfZ + 4.2, { type: 'truck_lane' });
    const midDock = dockXs[Math.floor(dockXs.length / 2)];
    a.addSocket('dockBayCenter', R, midDock, 0, halfZ + 4.2, { type: 'truck_lane' });
    a.addSocket('powerIn', R, -lenX * 0.5 - 0.42, 0.85, isTransit ? 0 : -halfZ + 3.2, { type: 'power_feed' });

    // --- Sudut kamera close-up QC ---
    if (isTransit) {
      a.views = {
        'Deretan pintu kargo (+Z)': { cam: [lenX * 0.42, 12, halfZ + 36], target: [0, 6.5, halfZ] },
        'Atap skylight & turbin angin': { cam: [lenX * 0.48, dockCtrl.ridgeY + 14, halfZ + 22], target: [0, dockCtrl.ridgeY, 0] },
        'Sisi belakang & pintu ujung': { cam: [-lenX * 0.55, 11, -halfZ - 26], target: [0, 6.0, 0] },
      };
    } else {
      a.views = {
        'Deretan loading dock (+Z)': { cam: [lenX * 0.35, 5.5, halfZ + 16], target: [0, 3.0, halfZ] },
        'Atap sawtooth & clerestory': { cam: [lenX * 0.55, spec.hHigh + 8, halfZ + 12], target: [0, spec.hLow, 0] },
        'Pintu personel & tangga (+X)': { cam: [lenX * 0.5 + 10, 4.2, halfZ - 1.5], target: [lenX * 0.5, 2.2, halfZ - 3.6] },
      };
    }

    // --- Siklus demo (seluruh animasi gudang berjalan jelas) ---
    a.demoDuration = 8;
    a.demo = (t) => {
      const openVal = sampleKeyframes(t, [[0, 0], [0.22, 1], [0.72, 1], [0.92, 0], [1, 0]]);
      const pDoorDeg = sampleKeyframes(t, [[0, 0], [0.15, 0], [0.35, 85], [0.70, 85], [0.88, 0], [1, 0]]);
      a.set('doorOpen', openVal);
      a.set('serviceDoor', pDoorDeg);
      a.set('dockSignal', openVal > 0.25 ? 1 : 0);
      if (variant === 'coldStore') a.set('chillerFan', (t * 1080) % 360);
      else if (isTransit) a.set('turbineSpin', (t * 1080) % 360);
    };

    return a;
  },
};
