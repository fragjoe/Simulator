/* ============================================================================
 * KARTU ASET — Gedung Kontrol Terminal 2 Lantai (Terminal Control Building)
 * ----------------------------------------------------------------------------
 * Kode QC   : CB
 * Kategori  : infrastruktur/control-building
 * Sumber    : 📐 Standar bangunan operasi & ruang kontrol SCADA terminal curah
 *                kering 2 lantai (PIANC / BS 6349, REF-030): tapak default
 *                12,0 × 8,0 × 8,2 m, plinth 0,30 m, Lt.1 3,40 m, pelat 0,30 m,
 *                Lt.2 3,20 m dengan kaca panoramik miring 8° (+Z dermaga &
 *                -Z silo), atap overhang 1,20 m miring 4° ke belakang, tangga
 *                luar baja 38° + bordes 1,40 m + pagar 1,10 m.
 *             👤 Konvensi arah proyek (+Z fasad dermaga, -Z fasad silo, +X
 *                tangga luar default, -X zona utilitas MCC/AC, y = 0 apron).
 *             ❓ 3 ukuran (Kompak/Standar/Besar), 3 skema warna, konsol SCADA
 *                interior & tirai anti-silau.
 * Parameter : buildingSize (Kompak / Standar / Besar),
 *             colorScheme (Korporat Biru / Industri Abu / Krem-Hijau),
 *             stairSide (Kanan (+X) / Kiri (-X))
 * Joint     : mainDoor (0..95°), balconyDoor (0..95°), panelDoor (0..110°),
 *             acFanSpin (0..1), windowBlinds (0..1), interiorLight (0..1)
 * Socket    : groundBase (ground_pad), powerConduitIn (power_feed),
 *             sightlineQuay (view_point), sightlineSilo (view_point),
 *             stairEntry (pedestrian_access)
 * ============================================================================ */
import * as THREE from 'three';
import { Asset } from '../../../core/asset.js';
import { M, paint, paintedPlate } from '../../../core/materials.js';
import { shadowAll } from '../../../core/helpers.js';
import { hold, pingpong } from '../../../core/anim.js';
import { buildPlinthAndGroundFloor, buildFloorSlabAndUpperCore } from './structure.js';
import { buildPanoramicGlazing, buildControlConsole } from './glazing-interior.js';
import { buildRoofCanopy, buildRoofEquipment, buildFacadeLighting } from './roof.js';
import { buildExternalStair, buildUtilityZone } from './stair-utility.js';

// 📐/❓ Dimensi 3 ukuran gedung sesuai spek §2
const SIZE_SPECS = {
  Kompak:  { width: 9.0,  depth: 6.5, plinthH: 0.30, floor1H: 3.20, slabH: 0.30, floor2H: 3.00, roofH: 0.80, overhangZ: 1.00 },
  Standar: { width: 12.0, depth: 8.0, plinthH: 0.30, floor1H: 3.40, slabH: 0.30, floor2H: 3.20, roofH: 1.00, overhangZ: 1.20 },
  Besar:   { width: 16.0, depth: 9.5, plinthH: 0.30, floor1H: 3.50, slabH: 0.30, floor2H: 3.40, roofH: 1.10, overhangZ: 1.30 },
};

// ❓ Palet warna fasad sesuai spek §5
const COLOR_SCHEMES = {
  'Korporat Biru': { wall: '#e4e6e8', wallTrim: '#d4d8dd', accent: '#1f5fa8' },
  'Industri Abu':  { wall: '#cfd4da', wallTrim: '#bcc2c9', accent: '#e3b21b' },
  'Krem-Hijau':    { wall: '#e6dfd0', wallTrim: '#d6cebd', accent: '#264a36' },
};

function buildMaterials(scheme) {
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0x1e2f3d,
    roughness: 0.12,
    metalness: 0.18,
    transparent: true,
    opacity: 0.48,
  });
  glass.userData.noMerge = true;

  const blindCloth = new THREE.MeshStandardMaterial({
    color: 0x9aa2ab,
    roughness: 0.90,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });
  blindCloth.userData.noMerge = true;

  const screenEmissive = new THREE.MeshStandardMaterial({
    color: 0x142636,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.35,
    roughness: 0.22,
    metalness: 0.10,
  });
  screenEmissive.userData.noMerge = true;

  const interiorLightEmissive = new THREE.MeshStandardMaterial({
    color: 0xf4f6f8,
    emissive: 0xfff3d6,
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

  const beaconRed = new THREE.MeshStandardMaterial({
    color: 0xaa1a1a,
    emissive: 0xff2b2b,
    emissiveIntensity: 1.4,
    roughness: 0.22,
    metalness: 0.1,
  });
  beaconRed.userData.noMerge = true;

  const copper = new THREE.MeshStandardMaterial({
    color: 0xb87333,
    roughness: 0.36,
    metalness: 0.82,
  });

  return {
    concrete: M.concrete,
    concreteDk: M.concreteDk,
    steel: M.steel,
    darkSteel: M.darkSteel,
    grating: M.grating,
    safetyYel: M.safetyYel,
    wall: paint(scheme.wall, 0.78),
    wallTrim: paint(scheme.wallTrim, 0.74),
    accent: paintedPlate(scheme.accent, 0.45),
    acWhite: paint('#dcdfe3', 0.46),
    interiorWall: paint('#d8dde2', 0.85),
    interiorFloor: paint('#4b525c', 0.75),
    consoleTop: paint('#353b44', 0.48),
    chairMat: paint('#262b33', 0.80),
    glass,
    blindCloth,
    screenEmissive,
    interiorLightEmissive,
    facadeLightEmissive,
    beaconRed,
    copper,
  };
}

export default {
  id: 'controlBuilding',
  code: 'CB',
  icon: 'building',
  label: 'Gedung Kontrol Terminal 2 Lantai',
  presets: {
    'Standar Dermaga (Biru)': { buildingSize: 'Standar', colorScheme: 'Korporat Biru', stairSide: 'Kanan (+X)' },
    'Pos Dermaga Kompak': { buildingSize: 'Kompak', colorScheme: 'Industri Abu', stairSide: 'Kanan (+X)' },
    'Pusat Kendali Utama': { buildingSize: 'Besar', colorScheme: 'Korporat Biru', stairSide: 'Kanan (+X)' },
  },
  params: {
    buildingSize: { label: 'Ukuran gedung', value: 'Standar', options: Object.keys(SIZE_SPECS) },
    colorScheme: { label: 'Skema warna', value: 'Korporat Biru', options: Object.keys(COLOR_SCHEMES) },
    stairSide: { label: 'Sisi tangga luar', value: 'Kanan (+X)', options: ['Kanan (+X)', 'Kiri (-X)'] },
  },
  labels: {
    controlBuilding: 'Gedung Kontrol Terminal 2 Lantai',
    plinthBase: 'Plinth Pondasi Beton',
    groundFloorWalls: 'Dinding & Kolom Lt.1',
    floorSlab: 'Pelat Lantai 2 & Lis Tengah',
    upperFloorCore: 'Dinding & Kolom Lt.2',
    controlConsole: 'Meja Konsol SCADA Interior',
    roofCanopy: 'Atap Pelindung Beroverhang',
    roofEquipment: 'Antena VHF, CCTV & Penangkal Petir',
    mainDoor: 'Pintu Masuk Utama Lt.1',
    panoramicGlazing: 'Kaca Panoramik Lt.2',
    windowBlinds: 'Tirai Anti-Silau Lt.2',
    balconyDoor: 'Pintu Keluar Dek Lt.2',
    externalStair: 'Tangga Luar Baja & Bordes',
    mccPanelCabinet: 'Kabinet Panel MCC Luar',
    panelDoor: 'Pintu Kabinet Panel MCC',
    acOutdoorRack: 'Rak & 3 Unit Outdoor AC',
    facadeLighting: 'Lampu Fasad & Penanda Terminal',
  },

  create(p) {
    const a = new Asset('controlBuilding');
    const R = a.root;

    const spec = SIZE_SPECS[p.buildingSize] ?? SIZE_SPECS.Standar;
    const scheme = COLOR_SCHEMES[p.colorScheme] ?? COLOR_SCHEMES['Korporat Biru'];
    const sideSign = p.stairSide === 'Kiri (-X)' ? -1 : 1;
    const mats = buildMaterials(scheme);

    const floor1Y = spec.plinthH;
    const slabY = floor1Y + spec.floor1H;
    const floor2Y = slabY + spec.slabH;
    const roofBaseY = floor2Y + spec.floor2H;
    const sillH = 0.85;
    const headerH = 0.25;
    const winH = spec.floor2H - sillH - headerH;
    const winW = spec.width * 0.85;
    const zEntry = spec.depth * 0.25;
    const balconyDoorZ = zEntry + 1.45 * 0.5;

    const cfg = {
      ...spec,
      floor1Y,
      slabY,
      floor2Y,
      roofBaseY,
      sillH,
      headerH,
      winH,
      winW,
      sideSign,
      balconyDoorZ,
    };

    // 1. Plinth & Lantai 1 + pintu masuk utama
    const { plinthGrp, wallGrp, mainDoorPivot } = buildPlinthAndGroundFloor(cfg, mats);
    R.add(plinthGrp, wallGrp, mainDoorPivot);

    // 2. Pelat Lantai 2 & dinding/kolom Lt.2 + pintu balkon
    const { slabGrp, upperGrp, balconyDoorPivot } = buildFloorSlabAndUpperCore(cfg, mats);
    R.add(slabGrp, upperGrp, balconyDoorPivot);

    // 3. Kaca panoramik miring 8°, tirai anti-silau & meja konsol SCADA interior
    const { glazingGrp, blindsGrp, setWindowBlinds } = buildPanoramicGlazing(cfg, mats);
    const { consoleGrp } = buildControlConsole(cfg, mats);
    R.add(glazingGrp, blindsGrp, consoleGrp);

    // 4. Atap pelindung beroverhang miring 4°, peralatan atap & lampu fasad
    R.add(buildRoofCanopy(cfg, mats));
    R.add(buildRoofEquipment(cfg, mats));
    R.add(buildFacadeLighting(cfg, mats));

    // 5. Tangga luar baja 2 ruas + bordes & zona utilitas (panel MCC + 3 unit AC outdoor)
    const { stairRoot } = buildExternalStair(cfg, mats);
    const { mccGrp, acGrp, panelDoorPivot, fanPivots } = buildUtilityZone(cfg, mats);
    R.add(stairRoot, mccGrp, acGrp);

    // --- Sockets (📐 spek §8) ---
    const halfW = spec.width / 2;
    const halfD = spec.depth / 2;
    const utilSign = -sideSign;
    a.addSocket('groundBase', R, 0, 0, 0, { type: 'ground_pad' });
    a.addSocket('powerConduitIn', R, utilSign * halfW, 1.20, -spec.depth * 0.20, { type: 'power_feed' });
    a.addSocket('sightlineQuay', R, 0, floor2Y + 1.50, halfD, { type: 'view_point' });
    a.addSocket('sightlineSilo', R, 0, floor2Y + 1.50, -halfD, { type: 'view_point' });
    a.addSocket('stairEntry', R, sideSign * (halfW + 1.50), 0, spec.depth * 0.25, { type: 'pedestrian_access' });

    // --- Joints (📐 spek §7) ---
    a.addJoint('mainDoor', {
      label: 'Pintu masuk Lt.1',
      group: 'Pintu & Akses',
      obj: mainDoorPivot,
      type: 'rot',
      axis: 'y',
      min: 0,
      max: 95,
      value: 0,
    });
    a.addJoint('balconyDoor', {
      label: 'Pintu balkon Lt.2',
      group: 'Pintu & Akses',
      obj: balconyDoorPivot,
      type: 'rot',
      axis: 'y',
      min: 0,
      max: 95,
      value: 0,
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
      label: 'Putaran kipas AC outdoor',
      group: 'Utilitas',
      type: 'fn',
      min: 0,
      max: 1,
      value: 0,
      unit: 'siklus',
      pivots: fanPivots.map((fp) => ({ obj: fp, axis: 'x', sign: 1 })),
      apply: (v) => {
        const rad = v * Math.PI * 2;
        for (const fp of fanPivots) fp.rotation.x = rad;
      },
    });
    a.addJoint('windowBlinds', {
      label: 'Tirai anti-silau kaca',
      group: 'Ruang Kontrol',
      type: 'fn',
      min: 0,
      max: 1,
      value: 0.15,
      unit: '',
      apply: setWindowBlinds,
    });
    a.addJoint('interiorLight', {
      label: 'Lampu ruang kontrol',
      group: 'Ruang Kontrol',
      type: 'fn',
      min: 0,
      max: 1,
      value: 0.35,
      unit: '',
      apply: (v) => {
        mats.interiorLightEmissive.emissiveIntensity = 0.15 + v * 2.25;
        mats.screenEmissive.emissiveIntensity = 0.20 + v * 1.45;
        mats.facadeLightEmissive.emissiveIntensity = 0.15 + v * 2.10;
      },
    });

    // --- Siklus demo 10 detik (📐 spek §7) ---
    a.demoDuration = 10;
    a.demo = (t) => {
      // Kipas AC berputar terus-menerus (4 putaran penuh per siklus)
      a.set('acFanSpin', (t * 4) % 1);
      // Pintu masuk Lt.1 & pintu balkon Lt.2 membuka lalu menutup halus
      a.set('mainDoor', hold(t, 0.08, 0.20, 0.34, 0.46) * 80);
      a.set('balconyDoor', hold(t, 0.38, 0.50, 0.64, 0.76) * 85);
      // Pintu kabinet panel MCC membuka sebentar untuk inspeksi
      a.set('panelDoor', hold(t, 0.62, 0.72, 0.82, 0.92) * 95);
      // Tirai anti-silau turun-naik pelan
      a.set('windowBlinds', 0.10 + 0.75 * pingpong(t));
      // Lampu interior & fasad menyala lembut pada paruh kedua siklus
      a.set('interiorLight', 0.25 + 0.75 * hold(t, 0.42, 0.56, 0.84, 0.96));
    };

    shadowAll(R);
    a.focus = R;
    return a;
  },
};
