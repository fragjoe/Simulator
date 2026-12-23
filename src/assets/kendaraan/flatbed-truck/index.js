/* ============================================================================
 * KARTU ASET — Truk Flatbed & Palet Karung (FT / flatbedTruck)
 * ----------------------------------------------------------------------------
 * Kode QC   : FT
 * Kategori  : kendaraan/flatbed-truck
 * Sumber    : 📐 spek/flatbed-truck.md (REF-034 Hino 500 Ranger FL 260 JW 6×4
 *                flatbed 9,5 m, Semi-Trailer Flatbed 40 ft 16,5 m, & Rigid 4×2
 *                CDD 7,5 m)
 *             👤 Konvensi arah: +X depan, -X belakang, +Z kanan, -Z kiri,
 *                +Y atas, y = 0 permukaan jalan, origin (0, 0, 0) di tengah
 *                panjang total kendaraan.
 * Parameter : preset (rigid6x4 / semiTrailer40ft / rigid4x2),
 *             cabColor (Hijau Hino / Putih / Biru),
 *             cargoKind (karung50kg / jumboBag1t), showSideRails (boolean)
 * Joint     : cargoLoad (0..1), sideRailFold (0..170°), steerAngle (-35..+35°),
 *             articulateYaw (-45..+45°), wheelRoll (0..360°)
 * Socket    : wheelCenter (truck_lane), deckCenter (cargo_deck),
 *             sideLoadLeft (forklift_dock), sideLoadRight (forklift_dock)
 * ============================================================================ */
import { bulk, freight, choices, variants, workSpec } from '../work-trucks/catalog.js';
import { buildWorkTruck } from '../work-trucks/rig.js';
import * as THREE from 'three';
import { Asset } from '../../../core/asset.js';
import { paintedPlate } from '../../../core/materials.js';
import { shadowAll, pivot } from '../../../core/helpers.js';
import { smooth } from '../../../core/anim.js';
import { buildTractorChassis, buildSemiTrailerChassis } from './chassis.js';
import { buildTruckCab } from './cab.js';
import { buildFlatbedDeck } from './deck.js';
import { buildPalletCargo } from './cargo.js';

const CAB_COLORS = {
  'Hijau Hino': '#2e7d32', // 📐 spek §5 hijau khas armada Hino 500
  Putih: '#e8ecef',        // 📐 spek §5 putih armada Isuzu Giga
  Biru: '#1f5fa8',         // 📐 spek §5 biru armada logistik pelabuhan
};

// Satu sumber kebenaran ukuran nyata per varian truk (R-SCALE-01, 📐 spek/flatbed-truck.md §2).
const SPECS = {
  rigid6x4: {
    label: 'Rigid 6×4 9,5 m',
    totalLength: 9.50,
    bodyW: 2.50,
    cabW: 2.46,
    cabX0: 2.58,
    cabX1: 4.66,      // bumper mencapai +4,75 m
    cabTopY: 2.68,
    wheelR: 0.525,    // 📐 ban 11R22.5 Ø 1,05 m
    tireW: 0.27,
    frontAxleX: 3.55,
    rearAxles: [-1.55, -2.87], // 6×4 tandem (10 ban)
    chassisX0: -4.66,
    chassisX1: 4.62,
    railYBot: 0.78,
    railYTop: 1.06,
    railZ: 0.44,
    isSemi: false,
    fifthX: 0,
    fifthY: 0,
    deckX0: -4.75,
    deckX1: 2.45,     // dek 7,20 × 2,48 m
    deckW: 2.48,
    deckHeight: 1.28,
    headboardTopY: 2.46,
    sideRailPanels: 4,
    sideRailH: 0.74,  // 📐 pagar drop-side industri tinggi jelas (~74 cm)
    palletRows: 6,    // 12 palet (6×2)
    jumboRows: 6,     // 12 jumbo bag (6×2)
  },
  semiTrailer40ft: {
    label: 'Semi-Trailer 40 ft',
    totalLength: 16.50,
    bodyW: 2.50,
    cabW: 2.46,
    cabX0: 6.00,
    cabX1: 8.15,      // bumper mencapai +8,25 m; celah aman > 13 cm saat articulateYaw = ±45°!
    cabTopY: 2.86,
    wheelR: 0.525,    // 📐 ban 11R22.5 Ø 1,05 m
    tireW: 0.27,
    frontAxleX: 7.02,
    rearAxles: [3.55, 2.23],   // traktor 6×4 (10 ban)
    trailerAxles: [-4.90, -6.22, -7.54], // trailer tridem 3 gandar (12 ban -> total 22 ban)
    chassisX0: 1.60,
    chassisX1: 8.12,
    railYBot: 0.78,
    railYTop: 1.06,
    railZ: 0.44,
    isSemi: true,
    fifthX: 3.00,
    fifthY: 1.22,
    deckX0: -8.25,
    deckX1: 5.35,     // dek 13,60 × 2,48 m (40 ft standar ISO)
    deckW: 2.48,
    deckHeight: 1.35,
    headboardTopY: 2.62,
    sideRailPanels: 6,
    sideRailH: 0.74,  // 📐 pagar drop-side industri tinggi jelas (~74 cm)
    palletRows: 11,   // 22 palet (11×2)
    jumboRows: 10,    // 20 jumbo bag (10×2)
  },
  rigid4x2: {
    label: 'Rigid 4×2 7,5 m',
    totalLength: 7.50,
    bodyW: 2.30,
    cabW: 2.26,
    cabX0: 1.78,
    cabX1: 3.66,      // bumper mencapai +3,75 m
    cabTopY: 2.38,
    wheelR: 0.49,     // 📐 ban 9.00R20 Ø 0,98 m
    tireW: 0.25,
    frontAxleX: 2.64,
    rearAxles: [-1.85],        // 4×2 gandar tunggal belakang (6 ban)
    chassisX0: -3.66,
    chassisX1: 3.62,
    railYBot: 0.70,
    railYTop: 0.94,
    railZ: 0.40,
    isSemi: false,
    fifthX: 0,
    fifthY: 0,
    deckX0: -3.75,
    deckX1: 1.65,     // dek 5,40 × 2,28 m
    deckW: 2.28,
    deckHeight: 1.18, // 📐 bebas spakbor ban 9.00R20 (Ø 0,98 m) & ruang lipat pagar
    headboardTopY: 2.20,
    sideRailPanels: 4,
    sideRailH: 0.68,  // 📐 pagar drop-side CDD industri (~68 cm)
    palletRows: 4,    // 8 palet (4×2)
    jumboRows: 4,     // 8 jumbo bag (4×2)
  },
};

function sampleKeys(t, keys) {
  const tt = ((t % 1) + 1) % 1;
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i], b = keys[i + 1];
    if (tt >= a[0] && tt <= b[0]) {
      const u = b[0] > a[0] ? smooth((tt - a[0]) / (b[0] - a[0])) : 0;
      return THREE.MathUtils.lerp(a[1], b[1], u);
    }
  }
  return keys[keys.length - 1][1];
}

export default {
  id: 'flatbedTruck',
  code: 'FT',
  label: 'Truk Flatbed & Palet Karung',
  icon: 'truck',
  presets: {
    'Rigid 6×4 9,5 m': {
      preset: 'rigid6x4',
      cabColor: 'Hijau Hino',
      cargoKind: 'karung50kg',
      showSideRails: true,
    },
    'Semi-Trailer 40 ft': {
      preset: 'semiTrailer40ft',
      cabColor: 'Putih',
      cargoKind: 'jumboBag1t',
      showSideRails: true,
    },
    'Rigid 4×2 7,5 m': {
      preset: 'rigid4x2',
      cabColor: 'Biru',
      cargoKind: 'karung50kg',
      showSideRails: true,
    },
    ...variants(freight),
  },
  params: {
    preset: {
      label: 'Varian truk',
      value: 'rigid6x4',
      options: {
        'Rigid 6×4 9,5 m': 'rigid6x4',
        'Semi-Trailer 40 ft': 'semiTrailer40ft',
        'Rigid 4×2 7,5 m': 'rigid4x2',
        ...choices(freight),
      },
    },
    cabColor: {
      label: 'Warna kabin',
      value: 'Hijau Hino',
      options: Object.keys(CAB_COLORS),
    },
    cargoKind: {
      label: 'Palet pada dek standar',
      value: 'karung50kg',
      options: {
        'Palet karung 50 kg': 'karung50kg',
        'Jumbo bag 1 t (FIBC)': 'jumboBag1t',
      },
    },
    showSideRails: { label: 'Pagar dek standar', value: true },
  },
  labels: {
    truckCabBody: 'Kabin COE modern',
    cabBumper: 'Bumper depan baja',
    cabGrilleFrame: 'Bingkai gril radiator',
    cabWindshieldFrame: 'Kusen karet kaca depan',
    cabWindshieldGlass: 'Kaca depan kabin',
    cabSideWinGlass: 'Kaca samping pintu',
    cabSunVisor: 'Visor matahari kabin',
    cabSafetyBeacon: 'Lampu strobo atap',
    cabMirrorHousing: 'Spion tanduk utama',
    exhaustStack: 'Cerobong knalpot tegak',
    chassisMainRail: 'Rel sasis tangga utama',
    fuelTank: 'Tangki solar samping',
    batteryBox: 'Kotak aki samping',
    airBrakeTank: 'Tabung udara rem',
    toolBox: 'Kotak perkakas samping',
    spareWheel: 'Ban serep gantung',
    rearMudguard: 'Spakbor lengkung belakang',
    fifthWheelPlate: 'Pelana fifth wheel traktor',
    landingGearLeg: 'Kaki penyangga semi-trailer',
    deckSideChannel: 'Rangka tepi baja dek',
    deckWoodPlank: 'Lantai papan kayu dek',
    twistlockHead: 'Pengunci twistlock sudut',
    headboardPost: 'Dinding pelindung headboard',
    sideRailPanel: 'Pagar samping lipat (drop-side)',
    sideRailPost: 'Tiang penyangga pagar samping',
    rearCornerPost: 'Tiang sudut belakang dek',
    rearTailgatePanel: 'Pagar belakang lipat (tailgate)',
    rearTailgateLatch: 'Kunci pagar belakang',
    palletTopBoard: 'Palet kayu muatan',
    grainSack50kg: 'Karung biji curah 50 kg',
    jumboBagBody: 'Jumbo bag FIBC 1 ton',
    tieDownStrapTop: 'Sabuk pengikat tie-down strap',
    truckWheelFrontTyre: 'Ban depan kemudi',
    truckWheelRearTyre: 'Ban ganda belakang',
    trailerWheelRearTyre: 'Ban tridem semi-trailer',
  },

  create(p) {
    const special = freight[p.preset] ?? bulk[p.preset];
    const spec = special ? workSpec(p.preset,SPECS) : SPECS[p.preset] ?? SPECS.rigid6x4;
    const cabHex = p.workCabHex ?? CAB_COLORS[p.cabColor] ?? CAB_COLORS['Hijau Hino'];
    const showSideRails = p.showSideRails !== false;

    const a = new Asset(bulk[p.preset] ? 'bulkTruck' : 'flatbedTruck');

    const mats = {
      cab: paintedPlate(cabHex, 0.38),
      cabInterior: new THREE.MeshStandardMaterial({ color: 0x11151b, roughness: 0.94, metalness: 0.05 }),
      deckWood: new THREE.MeshStandardMaterial({ color: 0x7c6348, roughness: 0.85, metalness: 0.0 }),
      deckWoodAlt: new THREE.MeshStandardMaterial({ color: 0x72593f, roughness: 0.86, metalness: 0.0 }),
      palletWood: new THREE.MeshStandardMaterial({ color: 0xb8935c, roughness: 0.82, metalness: 0.0 }),
      sack: new THREE.MeshStandardMaterial({ color: 0xece7da, roughness: 0.90, metalness: 0.0 }),
      sackAlt: new THREE.MeshStandardMaterial({ color: 0xe2dccb, roughness: 0.91, metalness: 0.0 }),
      strap: new THREE.MeshStandardMaterial({ color: 0xf29f05, roughness: 0.50, metalness: 0.08 }),
      glass: new THREE.MeshStandardMaterial({
        color: 0x9ec0d6,
        roughness: 0.10,
        metalness: 0.25,
        transparent: true,
        opacity: 0.34,
      }),
      headlamp: new THREE.MeshStandardMaterial({ color: 0xfff8e2, emissive: 0xffecc0, emissiveIntensity: 1.5, roughness: 0.25 }),
      taillamp: new THREE.MeshStandardMaterial({ color: 0xcc2820, emissive: 0xd9251b, emissiveIntensity: 1.3, roughness: 0.30 }),
      amberLight: new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xf59e0b, emissiveIntensity: 1.4, roughness: 0.25 }),
    };

    // 1. Sasis tangga + roda traktor/rigid + kabin COE modern
    const chassisRig = buildTractorChassis(a.root, spec, mats);
    buildTruckCab(a.root, spec, mats);

    // 2. Induk dek: langsung di a.root untuk rigid, atau di pivot fifth wheel untuk Semi-Trailer
    let trailerPivot = null;
    let trailerRig = null;
    let deckParent = a.root;
    if (spec.isSemi) {
      trailerPivot = pivot('trailerArticulationPivot', spec.fifthX, 0, 0);
      a.root.add(trailerPivot);
      trailerRig = buildSemiTrailerChassis(trailerPivot, spec, mats);
      if(mats.rearPlate){
        mats.rearPlate.position.x-=spec.fifthX;
        mats.rearPlate.name='trailerFleetNumber';
        trailerPivot.add(mats.rearPlate);
      }
      deckParent = trailerPivot;
    }

    if (special) return buildWorkTruck(a,p.preset,spec,deckParent,mats,chassisRig,trailerRig,p);

    // 3. Dek flatbed kayu/baja + headboard + pagar samping lipat + muatan palet & tali pengikat
    const deckRig = buildFlatbedDeck(deckParent, spec, mats, { showSideRails });
    const cargoRig = buildPalletCargo(deckParent, spec, deckRig.deckBounds, mats, { cargoKind: p.cargoKind });

    // Sinkronisasi kemudi depan & putar seluruh roda
    let curSteerRad = 0;
    let curSpinRad = 0;
    const syncWheels = () => {
      chassisRig.wheelSet.sync(curSteerRad, curSpinRad);
      if (trailerRig) trailerRig.wheelSet.sync(0, curSpinRad);
    };

    // 4. Daftarkan 5 Joint sesuai spek §7
    a.addJoint('cargoLoad', {
      label: 'Isi muatan palet di dek',
      group: 'Muatan & Pagar',
      type: 'fn',
      min: 0,
      max: 1,
      value: 1,
      unit: '',
      apply: (v) => cargoRig.applyCargoLoad(v),
    });

    a.addJoint('sideRailFold', {
      label: 'Lipat pagar samping & belakang',
      group: 'Muatan & Pagar',
      type: 'fn',
      min: 0,
      max: 170,
      value: 0,
      unit: '°',
      apply: (deg) => deckRig.applySideRailFold(deg),
      pivots: [
        { obj: deckRig.sideRailRight, axis: 'x', sign: 1 },
        { obj: deckRig.sideRailLeft, axis: 'x', sign: -1 },
        { obj: deckRig.rearTailgate, axis: 'z', sign: 1 },
      ],
    });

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

    a.addJoint('articulateYaw', {
      label: 'Belok fifth wheel',
      group: 'Sasis & Kemudi',
      type: 'fn',
      min: -45,
      max: 45,
      value: 0,
      unit: '°',
      apply: (deg) => {
        if (trailerPivot) trailerPivot.rotation.y = THREE.MathUtils.degToRad(deg);
      },
      pivots: trailerPivot ? [{ obj: trailerPivot, axis: 'y', sign: 1 }] : [],
    });

    a.addJoint('wheelRoll', {
      label: 'Putar seluruh roda',
      group: 'Sasis & Kemudi',
      type: 'fn',
      min: 0,
      max: 360,
      value: 0,
      unit: '°',
      apply: (deg) => {
        curSpinRad = -THREE.MathUtils.degToRad(deg);
        syncWheels();
      },
    });

    // 5. Daftarkan 4 Socket bertipe sesuai spek §8
    const { deckMidX, deckHeight } = deckRig.deckBounds;
    a.addSocket('wheelCenter', a.root, 0, 0, 0, { type: 'truck_lane' });
    a.addSocket('deckCenter', deckParent, deckMidX, deckHeight, 0, { type: 'cargo_deck' });
    a.addSocket('sideLoadLeft', deckParent, deckMidX, 0, -(spec.bodyW * 0.5 + 0.2), { type: 'forklift_dock' });
    a.addSocket('sideLoadRight', deckParent, deckMidX, 0, +(spec.bodyW * 0.5 + 0.2), { type: 'forklift_dock' });

    // 6. Siklus demo 8 detik sesuai spek §7
    a.demoDuration = 8;
    const loadKeys = [[0.00, 0.0], [0.45, 1.0], [1.00, 1.0]];
    const railKeys = [[0.00, 165], [0.45, 165], [0.65, 0], [1.00, 0]];
    const steerKeys = [[0.00, 0], [0.65, 0], [0.82, 18], [1.00, 0]];
    const artKeys = [[0.00, 0], [0.65, 0], [0.85, 16], [1.00, 0]];
    a.demo = (t) => {
      a.set('cargoLoad', sampleKeys(t, loadKeys));
      a.set('sideRailFold', sampleKeys(t, railKeys));
      a.set('steerAngle', sampleKeys(t, steerKeys));
      a.set('articulateYaw', spec.isSemi ? sampleKeys(t, artKeys) : 0);
      a.set('wheelRoll', t >= 0.65 ? ((t - 0.65) / 0.35) * 360 : 0);
    };

    a.info = {
      length: +spec.totalLength.toFixed(2),
      width: +spec.bodyW.toFixed(2),
      height: +(spec.isSemi ? spec.cabTopY + 0.28 : spec.cabTopY + 0.16).toFixed(2),
    };

    a.views = spec.isSemi
      ? {
          'Keseluruhan (¾ Depan)': { cam: [13, 6.0, 11.5], target: [0, 1.6, 0] },
          'Kabin & Fifth Wheel': { cam: [11, 3.0, 6.0], target: [5.5, 1.6, 0] },
          'Samping Penuh': { cam: [0, 2.8, 16.5], target: [0, 1.5, 0] },
          'Belakang ¾ & Muatan': { cam: [-13, 5.2, 8.0], target: [-2.0, 1.8, 0] },
        }
      : {
          'Keseluruhan (¾ Depan)': { cam: [8.5, 4.2, 7.8], target: [0, 1.5, 0] },
          'Kabin & Headboard': { cam: [7.0, 2.4, 4.8], target: [2.8, 1.5, 0] },
          'Samping Penuh': { cam: [0, 2.2, 10.5], target: [0, 1.3, 0] },
          'Belakang ¾ & Palet Karung': { cam: [-7.5, 4.2, 5.8], target: [-1.2, 1.6, 0] },
        };

    shadowAll(a.root);
    return a;
  },
};
