/* ============================================================================
 * KARTU ASET — Silo & Gudang Biji-Bijian (Grain Silo & Flat Storage Warehouse)
 * ----------------------------------------------------------------------------
 * Kode QC   : S
 * Kategori  : simpan/grain-silo
 * Sumber    : 📐 REF-016 GSI Commercial 40-Series / Z-Tek Flat-Bottom Silo
 *                (Ø 12–24 m, atap kerucut 30° berusuk, stiffeners, wind rings,
 *                kipas aerasi sentrifugal, tangga berkurung & tangga atap 30°)
 *             📐 GSI / CESCO Commercial Hopper-Bottom Drive-Through Loadout
 *                (Ø 5,6–8,6 m, kerucut 45°, kolong truk bersih 4,50 × 4,60+ m)
 *             ❓ Gudang Curah Datar Tertutup (18–30 m × 12–18 m, dinding beton
 *                penahan curah 3,2 m ber-buttress + atap pelana 22° + gerbang truk)
 *             👤 Konvensi arah model-domain.md (+X lintasan truk, +Z depan Viewer,
 *                y = 0 pondasi) & socket roofInlet / bottomOutlet / truckLoadBay
 * Parameter : siloType (flatBottom / hopperBottom / warehouse),
 *             sizeClass (Kecil / Sedang / Besar), cargoType (Gandum / Jagung),
 *             showCargo (boolean), cutaway (boolean)
 * Joint     : cargoLevel (0..1), dischargeGate (0..1), serviceDoor (0..1),
 *             roofHatch (0..95°), sweepAuger (0..360°)
 * Socket    : roofInlet (grain_intake), bottomOutlet (grain_drop),
 *             truckLoadBay (truck_lane)
 * Pakai ulang: createLadder (ladder.js), createAnchorBolt (fasteners.js),
 *              createBulkCargoVolume (bulk-cargo.js), flat-silo.js,
 *              hopper-silo.js, warehouse.js
 * ============================================================================ */
import * as THREE from 'three';
import { Asset } from '../../../core/asset.js';
import { paintedPlate } from '../../../core/materials.js';
import { shadowAll, canvasTexture } from '../../../core/helpers.js';
import { smooth } from '../../../core/anim.js';
import { createRng } from '../../../core/rng.js';
import { buildFlatSilo } from './flat-silo.js';
import { buildHopperSilo } from './hopper-silo.js';
import { buildGrainWarehouse } from './warehouse.js';
import enclosedConveyor from '../../angkut/enclosed-conveyor/index.js';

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
  mat.userData.uvScale = 1.5;
  grainMatCache.set(grainType, mat);
  return mat;
}

// Satu sumber kebenaran ukuran per tipe & kelas (R-SCALE-01, 📐 REF-016)
const SILO_SPECS = {
  flatBottom: {
    Kecil:  { R: 6.0, eaveH: 11.5, nStiff: 18 },
    Sedang: { R: 9.0, eaveH: 15.0, nStiff: 24 },
    Besar:  { R: 12.0, eaveH: 18.0, nStiff: 32 },
  },
  hopperBottom: {
    Kecil:  { R: 2.80, cylH: 5.2, nStiff: 12 },
    Sedang: { R: 3.65, cylH: 6.2, nStiff: 16 },
    Besar:  { R: 4.30, cylH: 7.4, nStiff: 20 },
  },
  warehouse: {
    Kecil:  { lenX: 18.0, widZ: 12.0, wallH: 6.2 },
    Sedang: { lenX: 24.0, widZ: 16.0, wallH: 7.0 },
    Besar:  { lenX: 30.0, widZ: 18.0, wallH: 7.6 },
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
  id: 'grainSilo',
  code: 'S',
  label: 'Silo & gudang biji-bijian',
  icon: 'building-warehouse',
  presets: {
    'Silo Dasar Datar 18 m (GSI 40-Series · Gandum)': {
      siloType: 'flatBottom',
      sizeClass: 'Sedang',
      cargoType: 'Gandum',
      showCargo: true,
      cutaway: false,
    },
    'Silo Dasar Datar 18 m (Mode Potong Edukasi)': {
      siloType: 'flatBottom',
      sizeClass: 'Sedang',
      cargoType: 'Gandum',
      showCargo: true,
      cutaway: true,
    },
    'Silo Corong Drive-Through Truk (GSI/CESCO · Jagung)': {
      siloType: 'hopperBottom',
      sizeClass: 'Sedang',
      cargoType: 'Jagung',
      showCargo: true,
      cutaway: false,
    },
    'Silo Dasar Datar Besar 24 m (Terminal Utama)': {
      siloType: 'flatBottom',
      sizeClass: 'Besar',
      cargoType: 'Gandum',
      showCargo: true,
      cutaway: false,
    },
    'Gudang Curah Datar Tertutup 24×16 m (Jagung)': {
      siloType: 'warehouse',
      sizeClass: 'Sedang',
      cargoType: 'Jagung',
      showCargo: true,
      cutaway: false,
    },
  },
  params: {
    siloType: {
      label: 'Tipe penyimpanan',
      value: 'flatBottom',
      options: {
        'Silo Dasar Datar (Flat-Bottom)': 'flatBottom',
        'Silo Corong Truk (Hopper-Bottom)': 'hopperBottom',
        'Gudang Curah Datar (Warehouse)': 'warehouse',
      },
    },
    sizeClass: {
      label: 'Ukuran',
      value: 'Sedang',
      options: ['Kecil', 'Sedang', 'Besar'],
    },
    cargoType: { label: 'Jenis biji curah', value: 'Gandum', options: Object.keys(GRAIN_COLORS) },
    showCargo: { label: 'Tampilkan muatan biji', value: true },
    cutaway: { label: 'Potong dinding intip isi', value: false },
    sampleConveyor: {
      label: 'Sampel conveyor (konteks)',
      value: 'none',
      options: {
        'Tidak tampil': 'none',
        'Datar — menjauh (-X)': 'apronOut',
        'Datar — melintang (-Z)': 'apronCross',
        'Miring 15° — menjauh (-X)': 'inclinedOut',
      },
    },
  },
  labels: {
    siloFoundation: 'Pondasi cincin beton',
    siloBaseRing: 'Cincin angkur dasar',
    siloWall: 'Dinding baja galvanis',
    siloWallInner: 'Dinding dalam silo',
    siloWallCutEdge: 'Tepi potongan dinding',
    siloWallRingSeam: 'Sambungan cincin pelat',
    siloWindRing: 'Cincin pengaku angin',
    siloVerticalStiffeners: 'Tulang pengaku vertikal',
    siloRoofCone: 'Atap kerucut 30°',
    siloRoofInner: 'Lapisan bawah atap',
    siloRoofRibs: 'Rusuk atap Z-Tek',
    siloPeakRing: 'Cincin puncak datar',
    siloInletCollar: 'Dinding lubang masuk puncak',
    siloInletFlange: 'Flens lubang masuk puncak',
    siloInletWell: 'Rongga dalam lubang masuk',
    siloRoofVent: 'Ventilator atap',
    siloRoofVentCap: 'Tudung ventilator atap',
    roofGuardPost: 'Tiang pagar tepi atap',
    roofGuardRail: 'Pagar keselamatan atap',
    roofStairStep: 'Anak tangga atap 30°',
    roofStairStringer: 'Rangka miring tangga atap',
    roofStairSupport: 'Dudukan tangga atap',
    roofStairHandrail: 'Pegangan tangga atap',
    roofStairPost: 'Tiang tangga atap',
    ladderFooting: 'Tapak tangga beton',
    ladder: 'Tangga berkurung silo',
    ladderWallBracket: 'Braket tangga ke dinding',
    ladderTowerBracket: 'Braket tangga ke menara',
    ladderTopLanding: 'Bordes puncak tangga',
    ladderSafetyCage: 'Cincin kurung pengaman tangga',
    ladderSafetyCageBar: 'Batang kurung pengaman tangga',
    aerationFanPad: 'Pondasi kipas aerasi',
    aerationPlenumDuct: 'Saluran plenum aerasi',
    aerationFanVolute: 'Rumah keong kipas aerasi',
    aerationFanInlet: 'Cincin hisap kipas aerasi',
    aerationFanMotor: 'Motor kipas aerasi',
    aerationFanMount: 'Dudukan kipas aerasi',
    reclaimTunnelPad: 'Pondasi terowongan buang',
    reclaimBasePlate: 'Pelat dasar kaki reclaim',
    reclaimWallBracket: 'Braket dinding reclaim',
    reclaimTunnelBody: 'Saluran reclaim bawah silo',
    reclaimTunnelFlange: 'Flens dinding reclaim',
    reclaimHeadBox: 'Kepala buang reclaim',
    reclaimGearbox: 'Gearbox penggerak reclaim',
    reclaimDriveMotor: 'Motor penggerak reclaim',
    reclaimSupportCap: 'Balok kepala kaki reclaim',
    reclaimDischargeChute: 'Corong buang terowongan',
    reclaimDischargeFlange: 'Flens corong buang',
    reclaimDischargeSkirt: 'Karet corong buang',
    reclaimGateFrame: 'Rel rangka gerbang buang',
    reclaimGateActuator: 'Aktuator gerbang buang',
    reclaimSupportLeg: 'Kaki penopang terowongan',
    reclaimSupportArm: 'Lengan kantilever reclaim',
    reclaimSupportBrace: 'Batang tarik penopang reclaim',
    sampleConveyorContext: 'Sampel conveyor tertutup (konteks)',
    serviceDoorFrame: 'Kusen pintu servis',
    serviceDoorLeaf: 'Daun pintu servis',
    roofHatchLid: 'Tutup palka puncak',
    roofHatchHinge: 'Engsel palka puncak',
    dischargeGateBlade: 'Gerbang katup buang',
    dischargeGateFrame: 'Rangka gerbang buang',
    dischargeGrainPour: 'Curahan aliran biji',
    grainCargoPile: 'Tumpukan biji curah',
    sweepAugerShaft: 'Poros sweep auger',
    sweepAugerFlight: 'Ulir penyapu sweep auger',
    sweepAugerWheel: 'Roda ujung sweep auger',
    towerBasePlate: 'Pelat dasar menara',
    loadoutTowerColumn: 'Tiang H-beam menara truk',
    loadoutTowerGusset: 'Pelat siku menara',
    loadoutRingBeam: 'Balok ring menara',
    loadoutCornerBeam: 'Balok sudut diagonal menara',
    loadoutSideTie: 'Palang samping menara',
    loadoutSideBrace: 'Pengaku silang menara',
    hopperSupportRing: 'Cincin dudukan corong',
    hopperCone: 'Corong kerucut bawah 45°',
    hopperConeCutEdge: 'Tepi potongan corong',
    hopperDischargeCollar: 'Leher buang corong',
    hopperDischargeSkirt: 'Belalai karet muat truk',
    warehouseFloor: 'Lantai beton gudang',
    warehouseTruckApron: 'Apron truk depan gudang',
    warehouseStemWall: 'Dinding beton penahan curah',
    concreteButtress: 'Tiang penopang beton luar',
    warehouseUpperWall: 'Dinding baja atas gudang',
    warehouseGableWall: 'Dinding pelana ujung',
    warehouseRoofPanel: 'Atap pelana 22°',
    warehouseRidgeMonitor: 'Monitor masuk puncak atap',
    warehouseRidgeCap: 'Tudung monitor puncak',
    warehouseInletCollar: 'Corong masuk atap gudang',
    warehouseInletFlange: 'Flens corong masuk atap',
    warehouseInletWell: 'Rongga lubang masuk atap',
    warehouseInletHoodPost: 'Tiang tudung corong atap',
    warehouseInletHood: 'Tudung hujan corong atap',
    warehouseWallFan: 'Bingkai kipas ventilasi',
    warehouseWallFanCavity: 'Rongga dalam kipas',
    warehouseWallFanHub: 'Hub motor kipas dinding',
    warehouseWallFanGuard: 'Kawat pelindung kipas',
    warehouseWallFanLouver: 'Kisi louver kipas dinding',
    warehouseWallFanHood: 'Tudung hujan kipas dinding',
    bayDoorFrame: 'Kusen gerbang truk',
    bayDoorDrumBox: 'Kotak gulung pintu roll-up',
    bayBollardBasePlate: 'Pelat dasar bollard gerbang',
    baySafetyBollard: 'Bollard pengaman gerbang',
    bayRainCanopy: 'Kanopi hujan gerbang',
    bayCanopyBracket: 'Braket dinding kanopi',
    bayCanopyTie: 'Batang tarik kanopi',
    bayDoorLeaf: 'Pintu gerbang roll-up truk',
  },

  create(p) {
    const a = new Asset('grainSilo');
    const R = a.root;
    const siloType = p.siloType || 'flatBottom';
    const sizeClass = p.sizeClass || 'Sedang';
    const baseSpec = SILO_SPECS[siloType]?.[sizeClass] ?? SILO_SPECS.flatBottom.Sedang;
    const spec = {
      ...baseSpec,
      siloType,
      sizeClass,
      showCargo: Boolean(p.showCargo),
      cutaway: Boolean(p.cutaway),
      grain: p.cargoType,
    };

    const mats = {
      galvanized: paintedPlate('#bcc4cc', 0.36), // 📐 baja galvanis G-90 bersih
      warehouseWall: paintedPlate('#d5dbe0', 0.44),
      fanBlue: paintedPlate('#245c94', 0.42),
      interiorDark: new THREE.MeshStandardMaterial({ color: 0x22262b, roughness: 0.82, metalness: 0.25 }),
      grain: getGrainMaterial(p.cargoType),
    };

    let built;
    if (siloType === 'flatBottom') built = buildFlatSilo(spec, mats, R);
    else if (siloType === 'hopperBottom') built = buildHopperSilo(spec, mats, R);
    else built = buildGrainWarehouse(spec, mats, R);

    shadowAll(R);

    // Aliran biji (§202): di Studio jatuh ke tanah / sabuk penerima; di Dunia simulasi mengarahkannya ke bak truk
    a.grainStreams = built.stream ? [built.stream] : [];
    for (const s of a.grainStreams) {
      s.set({ floor: () => R.position.y + built.streamFloor });
      a.onUpdate((time, dt) => s.step(dt));
    }

    // --- Joint (R-KIN-01 & R-KIN-02) ---
    a.addJoint('cargoLevel', {
      label: 'Tinggi isi biji curah',
      type: 'fn', min: 0, max: 1, value: 0.78, unit: '',
      apply: built.applyCargoLevel,
    });
    if (siloType !== 'warehouse') {
      a.addJoint('dischargeGate', {
        label: 'Gerbang buang bawah',
        type: 'fn', min: 0, max: 1, value: 0, unit: '',
        apply: built.applyDischargeGate,
      });
      a.addJoint('roofHatch', {
        label: 'Buka palka puncak',
        type: 'fn', min: 0, max: 95, value: 0, unit: '°',
        apply: built.applyRoofHatch,
      });
    }
    if (siloType === 'flatBottom' || siloType === 'warehouse') {
      a.addJoint('serviceDoor', {
        label: siloType === 'warehouse' ? 'Buka gerbang truk' : 'Buka pintu servis',
        type: 'fn', min: 0, max: 1, value: 0, unit: '',
        apply: built.applyServiceDoor,
      });
    }
    if (siloType === 'flatBottom') {
      a.addJoint('sweepAuger', {
        label: 'Putar sweep auger',
        type: 'fn', min: 0, max: 360, value: 0, unit: '°',
        apply: built.applySweepAuger,
      });
    }

    // --- Socket bertipe (selaras pengetahuan/model-domain.md) ---
    const inP = built.roofInletPos;
    const outP = built.bottomOutletPos;
    const bayP = built.truckLoadBayPos;
    a.addSocket('roofInlet', R, inP.x, inP.y, inP.z, { type: 'grain_intake' });
    a.addSocket('bottomOutlet', R, outP.x, outP.y, outP.z, { type: 'grain_drop' });
    a.addSocket('truckLoadBay', R, bayP.x, bayP.y, bayP.z, { type: 'truck_lane' });

    // --- Sampel V Conveyor Tertutup opsional (konteks revisi posisi reclaimHeadBox, default 'none') ---
    let sampleConv = null;
    if (siloType === 'flatBottom' && p.sampleConveyor && p.sampleConveyor !== 'none') {
      const cfg = p.sampleConveyor === 'inclinedOut' ? 'inclined' : 'apron';
      const rotY = p.sampleConveyor === 'apronCross' ? Math.PI / 2 : Math.PI;
      sampleConv = enclosedConveyor.create({
        conveyorType: 'belt',
        configuration: cfg,
        spanLength: 14,
        walkway: true,
        cargoType: p.cargoType || 'Gandum',
        showCargo: Boolean(p.showCargo),
        color: 'Abu Baja',
      });
      sampleConv.root.updateMatrixWorld(true);
      const feedLocal = new THREE.Vector3();
      sampleConv.sockets.feedIn.getWorldPosition(feedLocal);
      const feedRot = feedLocal.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), rotY);
      const sampleG = new THREE.Group();
      sampleG.name = 'sampleConveyorContext';
      sampleConv.root.rotation.y = rotY;
      sampleConv.root.position.set(
        outP.x - feedRot.x,
        outP.y - feedRot.y,
        outP.z - feedRot.z,
      );
      sampleG.add(sampleConv.root);
      R.add(sampleG);
    }

    // --- Sudut kamera close-up QC ---
    if (siloType === 'flatBottom') {
      const r = spec.R;
      a.views = {
        'Puncak atap & palka masuk': { cam: [r * 0.9, built.peakY + 4.5, r * 0.9], target: [0, built.peakY, 0] },
        'Pintu servis & tangga berkurung': { cam: [-r * 0.9, 4.0, r * 1.4], target: [-r * 0.3, 2.2, r * 0.8] },
        'Terowongan buang bawah (-X)': { cam: [-r - 6.5, 3.2, 4.5], target: [-r - 1.0, 1.4, 0] },
        'Kipas aerasi (-Z)': { cam: [4.0, 3.5, -r - 7.0], target: [0, 1.2, -r - 0.5] },
      };
    } else if (siloType === 'hopperBottom') {
      a.views = {
        'Kolong drive-through truk': { cam: [9.5, 2.4, 2.2], target: [0, 2.4, 0] },
        'Corong kerucut 45° & gerbang': { cam: [5.5, 5.8, 6.2], target: [0, 5.2, 0] },
        'Puncak atap & tangga': { cam: [-6.5, built.peakY + 3.0, -7.5], target: [0, built.peakY - 1.0, 0] },
      };
    } else {
      a.views = {
        'Gerbang truk & isi gudang (+Z)': { cam: [5.0, 4.5, spec.widZ / 2 + 12], target: [0, 3.0, spec.widZ / 2 - 2] },
        'Atap pelana & monitor puncak': { cam: [16, built.peakY + 5, 14], target: [0, built.peakY - 2, 0] },
        'Dinding beton & buttress (-Z)': { cam: [-14, 5.0, -spec.widZ / 2 - 12], target: [0, 3.0, -spec.widZ / 2] },
      };
    }

    // --- Siklus Demo (t = 0..1) ---
    a.demoDuration = 9;
    a.demo = (t) => {
      if (siloType === 'flatBottom') {
        a.set('roofHatch', sampleKeyframes(t, [[0, 0], [0.15, 85], [0.40, 85], [0.55, 0], [1, 0]]));
        a.set('cargoLevel', sampleKeyframes(t, [[0, 0.55], [0.45, 0.90], [0.85, 0.55], [1, 0.55]]));
        a.set('dischargeGate', sampleKeyframes(t, [[0, 0], [0.48, 0], [0.56, 1], [0.82, 1], [0.90, 0], [1, 0]]));
        a.set('serviceDoor', sampleKeyframes(t, [[0, 0], [0.20, 0.85], [0.75, 0.85], [0.92, 0], [1, 0]]));
        a.set('sweepAuger', (t * 360) % 360);
        if (sampleConv) {
          sampleConv.set('beltRun', t);
          sampleConv.set('cargoFlow', sampleKeyframes(t, [[0, 0], [0.48, 0], [0.56, 1], [0.82, 1], [0.90, 0], [1, 0]]));
        }
      } else if (siloType === 'hopperBottom') {
        a.set('roofHatch', sampleKeyframes(t, [[0, 0], [0.15, 80], [0.35, 80], [0.48, 0], [1, 0]]));
        a.set('dischargeGate', sampleKeyframes(t, [[0, 0], [0.42, 0], [0.52, 1], [0.80, 1], [0.90, 0], [1, 0]]));
        a.set('cargoLevel', sampleKeyframes(t, [[0, 0.72], [0.40, 0.92], [0.85, 0.60], [1, 0.72]]));
      } else {
        a.set('serviceDoor', sampleKeyframes(t, [[0, 0], [0.18, 1], [0.76, 1], [0.92, 0], [1, 0]]));
        a.set('cargoLevel', sampleKeyframes(t, [[0, 0.65], [0.50, 0.92], [1, 0.65]]));
      }
    };

    return a;
  },
};
