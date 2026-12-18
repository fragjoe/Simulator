/* ============================================================================
 * KARTU ASET — Gedung Kantor Staf Pelabuhan (Port Staff Office Building)
 * ----------------------------------------------------------------------------
 * Kode QC   : OB
 * Kategori  : infrastruktur/port-office
 * Sumber    : 📐 Tipologi gedung perkantoran & staf pelabuhan (REF-041):
 *                4 tipe (Administrasi Modern, Operasional Lapangan, Modular
 *                Portacabin, Gedung Staf & Kantin), tinggi lantai 3,4 m
 *                (modular 2,85 m), petak parkir mobil 2,5 × 5,0 m & motor 0,9 × 2,0 m.
 *             👤 Konvensi arah proyek: +Z fasad masuk & parkir depan, +X sisi
 *                kanan & parkir samping, -X tangga luar, -Z panel MCC & AC, y = 0.
 *             ❓ Parameter fleksibel tingkat (1..4), lebar (12..42 m), kedalaman
 *                (8..20 m), 3 skema warna, 4 mode area parkir + kanopi parkir.
 * Parameter : officeType, floors (1..4), width (12..42 m), depth (8..20 m),
 *             colorScheme, parkingMode, parkingCanopy
 * Joint     : mainDoor (0..95°), panelDoor (0..110°), acFanSpin (0..1),
 *             lighting (0..1)
 * Socket    : groundBase (ground_pad), mainEntrance (pedestrian_access),
 *             powerIn (power_feed), parkingAccess (vehicle_access)
 * ============================================================================ */
import * as THREE from 'three';
import { Asset } from '../../../core/asset.js';
import { M, paint, paintedPlate } from '../../../core/materials.js';
import { shadowAll } from '../../../core/helpers.js';
import { hold } from '../../../core/anim.js';
import { buildStructureAndInterior } from './structure.js';
import { buildFacadeAndRoof } from './facade-roof.js';
import { buildMainEntranceDoor, buildExternalStair, buildUtilityZone } from './access-utility.js';
import { buildParkingArea } from './parking.js';

const OFFICE_TYPES = {
  adminModern:   'Administrasi Modern',
  opsIndustrial: 'Operasional Lapangan',
  modularOffice: 'Modular Portacabin',
  crewFacility:  'Gedung Staf & Kantin',
  controlCenter: 'Pusat Kontrol Pelabuhan',
};

const COLOR_SCHEMES = {
  'Korporat Biru': { wall: '#e5e8ec', wallTrim: '#cfd5dd', modular: '#dbe2ea', accent: '#1f5fa8', roof: '#42566e' },
  'Abu Industri':  { wall: '#cfd5dc', wallTrim: '#b9c0c9', modular: '#c6cdd6', accent: '#d99b18', roof: '#3f4852' },
  'Krem-Hijau':    { wall: '#e6dfd1', wallTrim: '#d2c9b7', modular: '#dcd6c8', accent: '#28543d', roof: '#3e4f46' },
};

const PARKING_MODES = ['Tanpa Parkir', 'Depan (+Z)', 'Samping (+X)', 'Depan & Samping'];

function buildMaterials(scheme) {
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0x1c3144,
    roughness: 0.12,
    metalness: 0.22,
    transparent: true,
    opacity: 0.56,
  });
  glass.userData.noMerge = true;

  const interiorLightEmissive = new THREE.MeshStandardMaterial({
    color: 0xf4f6f8,
    emissive: 0xfff1d0,
    emissiveIntensity: 0.25,
    roughness: 0.30,
    metalness: 0.0,
  });
  interiorLightEmissive.userData.noMerge = true;

  const facadeLightEmissive = new THREE.MeshStandardMaterial({
    color: 0xfef9ec,
    emissive: 0xffdfa0,
    emissiveIntensity: 0.25,
    roughness: 0.28,
    metalness: 0.05,
  });
  facadeLightEmissive.userData.noMerge = true;

  const parkingLightEmissive = new THREE.MeshStandardMaterial({
    color: 0xf7fbff,
    emissive: 0xdbeeff,
    emissiveIntensity: 0.20,
    roughness: 0.25,
    metalness: 0.05,
  });
  parkingLightEmissive.userData.noMerge = true;

  const beaconRed = new THREE.MeshStandardMaterial({
    color: 0xaa1a1a,
    emissive: 0xff2b2b,
    emissiveIntensity: 1.4,
    roughness: 0.22,
    metalness: 0.1,
  });
  beaconRed.userData.noMerge = true;

  return {
    concrete: M.concrete,
    concreteDk: M.concreteDk,
    asphalt: M.asphalt,
    steel: M.steel,
    darkSteel: M.darkSteel,
    grating: M.grating,
    rubber: M.rubber,
    safetyYel: M.safetyYel,
    wood: M.wood,
    wall: paint(scheme.wall, 0.78),
    wallTrim: paint(scheme.wallTrim, 0.72),
    modularWall: paintedPlate(scheme.modular, 0.56),
    accent: paintedPlate(scheme.accent, 0.45),
    roofMetal: paintedPlate(scheme.roof, 0.52),
    acWhite: paint('#dcdfe3', 0.46),
    verandaFloor: paint('#c8c3b8', 0.84),
    interiorWall: paint('#d9dfe5', 0.85),
    interiorFloor: paint('#4e555f', 0.76),
    deskTop: paint('#7b6248', 0.62),
    windowCavity: paint('#16202a', 0.92),
    markWhite: paint('#eef1f4', 0.86),
    glass,
    interiorLightEmissive,
    facadeLightEmissive,
    parkingLightEmissive,
    beaconRed,
  };
}

export default {
  id: 'portOffice',
  code: 'OB',
  icon: 'building',
  label: 'Gedung Kantor Staf Pelabuhan',
  presets: {
    'Administrasi Utama (3 Lt + Parkir Depan)': {
      officeType: 'adminModern',
      floors: 3,
      width: 24,
      depth: 12,
      colorScheme: 'Korporat Biru',
      parkingMode: 'Depan (+Z)',
      parkingCanopy: true,
    },
    'Operasional Lapangan (2 Lt + Parkir Samping)': {
      officeType: 'opsIndustrial',
      floors: 2,
      width: 20,
      depth: 10,
      colorScheme: 'Abu Industri',
      parkingMode: 'Samping (+X)',
      parkingCanopy: false,
    },
    'Modular Portacabin (2 Lt + Parkir Depan)': {
      officeType: 'modularOffice',
      floors: 2,
      width: 18,
      depth: 9,
      colorScheme: 'Korporat Biru',
      parkingMode: 'Depan (+Z)',
      parkingCanopy: false,
    },
    'Gedung Staf & Kantin (2 Lt + Parkir L)': {
      officeType: 'crewFacility',
      floors: 2,
      width: 22,
      depth: 11,
      colorScheme: 'Krem-Hijau',
      parkingMode: 'Depan & Samping',
      parkingCanopy: true,
    },
    'Pusat Kontrol Utama (7 Lt · Dek Panoramik)': {
      officeType: 'controlCenter',
      floors: 7,
      width: 20,
      depth: 12,
      colorScheme: 'Korporat Biru',
      parkingMode: 'Depan (+Z)',
      parkingCanopy: true,
    },
  },
  params: {
    officeType:    { label: 'Tipe gedung', value: 'adminModern', options: Object.keys(OFFICE_TYPES) },
    floors:        { label: 'Jumlah tingkat', value: 3, min: 1, max: 8, step: 1 },
    width:         { label: 'Lebar fasad (m)', value: 24, min: 12, max: 42, step: 2 },
    depth:         { label: 'Kedalaman (m)', value: 12, min: 8, max: 20, step: 1 },
    colorScheme:   { label: 'Skema warna', value: 'Korporat Biru', options: Object.keys(COLOR_SCHEMES) },
    parkingMode:   { label: 'Area parkir', value: 'Depan (+Z)', options: PARKING_MODES },
    parkingCanopy: { label: 'Kanopi parkir', value: true },
  },
  labels: {
    portOffice: 'Gedung Kantor Staf Pelabuhan',
    plinthBase: 'Pondasi & Tangga Masuk',
    mainStructure: 'Struktur, Dinding & Kolom',
    officeInterior: 'Interior Ruang Kerja & Plafon',
    facadeGlazing: 'Fasad Jendela, Louver & Papan Nama',
    roofAssembly: 'Atap, Talang & Peralatan Atap',
    mainDoor: 'Pintu Masuk Utama',
    externalStair: 'Tangga Luar Baja & Bordes',
    mccPanelCabinet: 'Kabinet Panel MCC Luar',
    acOutdoorUnits: 'Unit Outdoor AC',
    parkingArea: 'Area Parkir, Marka & Kanopi',
  },

  create(p) {
    const a = new Asset('portOffice');
    const R = a.root;

    const type = OFFICE_TYPES[p.officeType] ? p.officeType : 'adminModern';
    const rawFloors = Math.min(8, Math.max(1, Math.round(Number(p.floors) || 2)));
    // 📐 Modular portacabin dibatasi realistis maks 3 tingkat
    const floors = type === 'modularOffice' ? Math.min(3, rawFloors) : rawFloors;
    const width = Math.min(42, Math.max(12, Number(p.width) || 22));
    const depth = Math.min(20, Math.max(8, Number(p.depth) || 11));
    const scheme = COLOR_SCHEMES[p.colorScheme] ?? COLOR_SCHEMES['Korporat Biru'];
    const parkingMode = PARKING_MODES.includes(p.parkingMode) ? p.parkingMode : 'Tanpa Parkir';
    const parkingCanopy = Boolean(p.parkingCanopy);

    const mats = buildMaterials(scheme);

    // --- Satu sumber kebenaran dimensi (R-SCALE-01) ---
    const plinthH = type === 'modularOffice' ? 0.24 : 0.30;
    const plinthPad = 0.20;
    const slabH = type === 'modularOffice' ? 0.22 : 0.26;
    const floorHeights = [];
    const floorYs = [];
    let curY = plinthH;
    for (let f = 0; f < floors; f++) {
      const fh = type === 'modularOffice'
        ? 2.65
        : ((type === 'adminModern' || type === 'controlCenter') && f === 0 ? 3.60 : 3.40);
      floorYs.push(curY);
      floorHeights.push(fh);
      curY += fh + slabH;
    }
    const roofBaseY = curY;
    const verandaD = type === 'crewFacility' ? 2.40 : (type === 'modularOffice' && floors > 1 ? 1.50 : 0);
    const frontFootprintZ = depth / 2 + verandaD + plinthPad;
    const rightFootprintX = width / 2 + plinthPad;
    const baysX = type === 'modularOffice'
      ? Math.max(3, Math.round(width / 3.0))
      : Math.max(3, Math.round(width / 4.0));
    const baysZ = Math.max(2, Math.round(depth / 4.0));

    // Satu sumber kebenaran posisi MCC & zona tangga luar (-X) agar 0 benturan jendela/pilaster
    const bayW = width / baysX;
    const bayD = depth / baysZ;
    const halfW = width / 2;
    const halfD = depth / 2;
    const mccBay = baysX >= 4 ? 1 : 0;
    const mccX = -halfW + (mccBay + 0.5) * bayW;

    let stairZRange = null;
    const stairMaxFloor = (type === 'controlCenter' && floors >= 2) ? (floors - 2) : (floors - 1);
    if (floors >= 2 && stairMaxFloor >= 1) {
      const landD = type === 'modularOffice' ? verandaD : 1.40;
      const zFrontLand = type === 'modularOffice' ? (halfD + verandaD * 0.5) : (halfD - bayD * 0.5);
      let runZ = Math.min(3.9, Math.max(2.6, depth * 0.36));
      let zBackLand = zFrontLand - landD - runZ;
      // Pastikan bordes belakang tidak menabrak pilaster samping (-halfD + j * bayD)
      for (let j = 1; j < baysZ; j++) {
        const pz = -halfD + j * bayD;
        if (Math.abs(zBackLand - pz) < 0.72) {
          const shift = zBackLand >= pz ? 0.52 : -0.52;
          zBackLand += shift;
          runZ = zFrontLand - landD - zBackLand;
        }
      }
      zBackLand = Math.max(-halfD + landD * 0.5 + 0.25, zBackLand);
      stairZRange = {
        zFrontLand,
        zBackLand,
        landD,
        maxFloor: stairMaxFloor,
        zMin: zBackLand - landD * 0.5,
        zMax: zFrontLand + landD * 0.5,
      };
    }

    const cfg = {
      type,
      floors,
      width,
      depth,
      scheme,
      parkingMode,
      parkingCanopy,
      plinthH,
      plinthPad,
      slabH,
      floorHeights,
      floorYs,
      roofBaseY,
      verandaD,
      frontFootprintZ,
      rightFootprintX,
      doorW: 2.20,
      doorH: 2.35,
      baysX,
      baysZ,
      mccBay,
      mccX,
      stairZRange,
    };

    // 1. Plinth, struktur utama & interior ruang kerja
    const { plinthGrp, structGrp, interiorGrp } = buildStructureAndInterior(cfg, mats);
    R.add(plinthGrp, structGrp, interiorGrp);

    // 2. Fasad jendela, louver, papan nama & atap khas per tipe
    const { facadeGrp, roofGrp, roofFanPivots } = buildFacadeAndRoof(cfg, mats);
    R.add(facadeGrp, roofGrp);

    // 3. Pintu masuk utama ganda, tangga luar baja & utilitas MCC/AC
    const { doorRoot, mainDoorPivotL, mainDoorPivotR } = buildMainEntranceDoor(cfg, mats);
    const { stairRoot } = buildExternalStair(cfg, mats);
    const { mccGrp, acGrp, panelDoorPivot, fanPivots } = buildUtilityZone(cfg, mats);
    R.add(doorRoot, stairRoot, mccGrp, acGrp);

    // 4. Area parkir opsional (+ kanopi parkir opsional)
    const { parkingGrp, parkingAccessPos } = buildParkingArea(cfg, mats);
    if (parkingGrp.children.length > 0) R.add(parkingGrp);

    // --- Sockets (📐 spek §8) ---
    a.addSocket('groundBase', R, 0, 0, 0, { type: 'ground_pad' });
    a.addSocket('mainEntrance', R, 0, 0, frontFootprintZ + 0.80, { type: 'pedestrian_access' });
    a.addSocket('powerIn', R, mccX, 1.20, -depth / 2, { type: 'power_feed' });
    a.addSocket('parkingAccess', R, parkingAccessPos[0], parkingAccessPos[1], parkingAccessPos[2], { type: 'vehicle_access' });

    // --- Joints (📐 spek §7) ---
    const allFans = [...fanPivots, ...roofFanPivots];

    a.addJoint('mainDoor', {
      label: 'Pintu masuk utama',
      group: 'Pintu & Akses',
      type: 'fn',
      min: 0,
      max: 95,
      value: 0,
      unit: '°',
      pivots: [
        { obj: mainDoorPivotL, axis: 'y', sign: -1 },
        { obj: mainDoorPivotR, axis: 'y', sign: 1 },
      ],
      apply: (deg) => {
        const rad = (deg * Math.PI) / 180;
        mainDoorPivotL.rotation.y = -rad;
        mainDoorPivotR.rotation.y = rad;
      },
    });
    a.addJoint('panelDoor', {
      label: 'Pintu kabinet panel MCC',
      group: 'Utilitas',
      obj: panelDoorPivot,
      type: 'rot',
      axis: 'y',
      min: 0,
      max: 110,
      value: 0,
    });
    a.addJoint('acFanSpin', {
      label: 'Putaran kipas AC / chiller',
      group: 'Utilitas',
      type: 'fn',
      min: 0,
      max: 1,
      value: 0,
      unit: 'siklus',
      pivots: allFans.map((f) => ({ obj: f.piv, axis: f.axis, sign: 1 })),
      apply: (v) => {
        const rad = v * Math.PI * 2;
        for (const f of allFans) f.piv.rotation[f.axis] = rad;
      },
    });
    a.addJoint('lighting', {
      label: 'Lampu kantor & parkir',
      group: 'Pencahayaan',
      type: 'fn',
      min: 0,
      max: 1,
      value: 0.30,
      unit: '',
      apply: (v) => {
        mats.interiorLightEmissive.emissiveIntensity = 0.15 + v * 2.25;
        mats.facadeLightEmissive.emissiveIntensity = 0.15 + v * 2.00;
        mats.parkingLightEmissive.emissiveIntensity = 0.10 + v * 2.40;
      },
    });

    // --- Siklus demo 10 detik ---
    a.demoDuration = 10;
    a.demo = (t) => {
      a.set('acFanSpin', (t * 4) % 1);
      a.set('mainDoor', hold(t, 0.10, 0.24, 0.44, 0.58) * 82);
      a.set('panelDoor', hold(t, 0.62, 0.72, 0.82, 0.92) * 95);
      a.set('lighting', 0.25 + 0.75 * hold(t, 0.45, 0.60, 0.86, 0.96));
    };

    shadowAll(R);
    a.focus = R;
    return a;
  },
};
