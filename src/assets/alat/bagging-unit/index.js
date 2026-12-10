/* ============================================================================
 * KARTU ASET — Mobile Bagging Unit (Mesin Pengantongan Karung Dermaga)
 * ----------------------------------------------------------------------------
 * Kode QC   : BU
 * Kategori  : alat/bagging-unit
 * Sumber    : 📐 REF-031 Nectar Compac M140 (50 kg, 140 TPH) & Compac XL 120
 *                (FIBC 1.000 kg, 120 TPH) / Chronos Richardson containerized
 *                twin-line port bagging unit (ISO 20 ft 6,06 × 2,44 × 2,59 m)
 *             👤 konvensi arah dermaga (+X arah keluar 2 conveyor karung,
 *                -X ruang kompresor & PLC, +Z laut, -Z darat, alas di y = 0)
 *             ❓ tinggi sasis roda 0,85 m, mulut hopper 3,80 × 2,40 m, panjang
 *                conveyor keluar 4,10 m (M140) / 3,60 m (XL 120), mode lipat
 * Parameter : modelClass (Compac M140 / Compac XL 120), transportMode (boolean),
 *             color (Biru / Hijau Nectar / Kuning), showBags (boolean)
 * Joint     : outriggerDeploy (0..1), sideCanopy (0..95°), conveyorExtend (0..1),
 *             beltRun (0..1), hopperGate (0..45°), travel (-4..+4 m)
 * Socket    : hopperIntake (grain_intake), bagOutLeft & bagOutRight
 *             (bag_discharge, dinamis), groundContact (ground_pad)
 * ============================================================================ */
import * as THREE from 'three';
import { Asset } from '../../../core/asset.js';
import { paint, paintedPlate } from '../../../core/materials.js';
import { shadowAll } from '../../../core/helpers.js';
import { hold } from '../../../core/anim.js';
import { buildWheelChassis, buildOutriggers } from './chassis.js';
import { buildContainerAndBay, buildTopHopper, buildAccessAndBeacons } from './structure.js';
import { buildSideCanopies, buildWeighingAndGates, buildOutfeedConveyors } from './mechanisms.js';

const UNIT_COLORS = {
  Biru: '#1f5fa8',          // 📐/❓ biru industri pelabuhan
  'Hijau Nectar': '#2a7b4f', // 📐 ciri khas Nectar Compac
  Kuning: '#e3b21b',        // 📐 warna keselamatan alat berat
};

export default {
  id: 'baggingUnit',
  code: 'BU',
  icon: 'package',
  label: 'Mobile Bagging Unit',
  presets: {
    'Compac M140 (50 kg · 140 TPH)': {
      modelClass: 'Compac M140',
      transportMode: false,
      color: 'Biru',
      showBags: true,
    },
    'Compac XL 120 (Big Bag 1 t · 120 TPH)': {
      modelClass: 'Compac XL 120',
      transportMode: false,
      color: 'Hijau Nectar',
      showBags: true,
    },
    'Mode Transport (Lipat)': {
      modelClass: 'Compac M140',
      transportMode: true,
      color: 'Kuning',
      showBags: false,
    },
  },
  params: {
    modelClass: {
      label: 'Varian mesin',
      value: 'Compac M140',
      options: ['Compac M140', 'Compac XL 120'],
    },
    transportMode: {
      label: 'Mode transport (lipat)',
      value: false,
    },
    color: {
      label: 'Warna cat',
      value: 'Biru',
      options: Object.keys(UNIT_COLORS),
    },
    showBags: {
      label: 'Tampilkan karung',
      value: true,
    },
  },
  labels: {
    wheelChassis: 'Sasis & 4 roda ban ganda',
    chassisMainBeam: 'Balok utama sasis (I-beam)',
    chassisCrossBeam: 'Balok melintang sasis',
    chassisBumper: 'Bemper sasis',
    wheelAxle: 'Gardan poros roda',
    axleHanger: 'Dudukan gardan',
    wheelMudguard: 'Spatbor ban',
    drawbarArm: 'Lidah tarik (drawbar)',
    drawbarEye: 'Cincin kait tarik',
    drawbarBracket: 'Dudukan lidah tarik',
    tyreTread: 'Ban karet industri',
    tyreSidewall: 'Dinding samping ban',
    wheelRim: 'Velg roda',
    wheelHub: 'Hub poros roda',
    wheelLug: 'Mur roda',
    wheelSpoke: 'Palang velg',
    outriggerLegs: '4 kaki outrigger hidrolik',
    outriggerBeamBox: 'Selongsong outrigger',
    outriggerSlideBeam: 'Lengan geser outrigger',
    outriggerJackCylinder: 'Silinder hidrolik outrigger',
    outriggerJackCap: 'Tutup silinder outrigger',
    outriggerJackCollar: 'Kerah penguat silinder',
    outriggerPistonRod: 'Batang piston outrigger',
    outriggerPad: 'Pelat telapak outrigger',
    outriggerPadSocket: 'Engsel telapak outrigger',
    containerFrame: 'Rangka kontainer ISO 20 ft',
    containerFloor: 'Lantai pelat kontainer',
    workDeckGrating: 'Lantai kerja kisi baja',
    cornerPost: 'Tiang sudut kontainer',
    cornerCasting: 'Corner casting ISO',
    topLongRail: 'Balok atas kontainer',
    botLongRail: 'Balok bawah kontainer',
    topEndHeader: 'Balok ujung atas',
    midDividerPost: 'Tiang sekat ruang kerja',
    containerRoofDeck: 'Pelat atap kontainer',
    roofCrossBeam: 'Balok atap penopang hopper',
    compressorBay: 'Ruang kompresor & panel PLC',
    bayRearWall: 'Dinding belakang kontainer',
    bayPartitionWall: 'Dinding sekat ruang mesin',
    baySideWall: 'Dinding samping berombak',
    corrugationRib: 'Rusuk gelombang dinding',
    bayVentFrame: 'Bingkai kisi ventilasi',
    bayVentLouver: 'Kisi ventilasi kompresor',
    plcCabinet: 'Panel kontrol PLC',
    plcScreen: 'Layar HMI PLC',
    plcEmergencyStop: 'Tombol berhenti darurat',
    plcStatusLamp: 'Lampu status PLC',
    airCompressorBox: 'Unit kompresor udara',
    airReceiverTank: 'Tangki penerima udara',
    airTankBase: 'Dudukan tangki udara',
    airSupplyPipe: 'Pipa suplai udara tekan',
    topHopper: 'Hopper umpan atas',
    hopperBaseFlange: 'Flens duduk hopper',
    hopperConeOuter: 'Dinding luar kerucut hopper',
    hopperConeInner: 'Dinding dalam kerucut hopper',
    hopperDustHoodOuter: 'Tudung debu atas (luar)',
    hopperDustHoodInner: 'Tudung debu atas (dalam)',
    hopperTopRim: 'Bibir penguat mulut hopper',
    hopperGirthRib: 'Cincin pengaku hopper',
    hopperVerticalRib: 'Rusuk vertikal tudung',
    hopperCornerProp: 'Tiang penyangga sudut hopper',
    impactGrillBar: 'Kisi penyaring benturan',
    impactGrillTie: 'Pengikat kisi hopper',
    hopperFoldedDeck: 'Dek hopper terlipat',
    hopperFoldedPanel: 'Panel hopper terlipat',
    hopperFoldedLatch: 'Kunci lipat hopper',
    sideCanopyDoor: '2 pintu sayap kanopi',
    canopyPanel: 'Daun panel kanopi',
    canopyTopFrame: 'Bingkai atas kanopi',
    canopyBotFrame: 'Bingkai pengaman bawah kanopi',
    canopyRib: 'Rusuk pengaku kanopi',
    canopyHingePin: 'Engsel kanopi',
    canopyGasStrut: 'Pegas gas penopang kanopi',
    hopperGate: 'Katup dosing pneumatik',
    dosingCollar: 'Leher katup dosing',
    dosingGateLeaf: 'Daun katup dosing',
    dosingAirCylinder: 'Silinder pneumatik katup',
    weighingLine: '2 jalur timbang-isi kembar',
    netWeigherBox: 'Unit timbangan net-weigher',
    weigherFrame: 'Rangka gantung timbangan',
    baggingSpout: 'Corong jepit karung',
    spoutDustSleeve: 'Rok karet penyegel debu',
    stitcherBase: 'Alas tiang mesin jahit',
    stitcherColumn: 'Tiang mesin jahit karung',
    stitcherHead: 'Kepala mesin jahit karung',
    stitcherThreadCone: 'Gulungan benang jahit',
    fibcFramePost: 'Tiang rangka Big Bag FIBC',
    fibcHookBar: 'Palang kait Big Bag',
    internalTransferFrame: 'Rangka transfer karung dalam',
    outfeedConveyor: '2 conveyor karung keluar',
    conveyorSideRail: 'Rangka sisi conveyor',
    conveyorGuideRail: 'Rel pemandu samping karung',
    conveyorBelt: 'Sabuk karet conveyor',
    conveyorEndRoller: 'Rol ujung conveyor',
    conveyorMotorRoller: 'Rol bermotor Big Bag',
    conveyorDriveMotor: 'Motor penggerak conveyor',
    conveyorSupportFrame: 'Penyangga ujung conveyor',
    cargoBags: 'Deretan karung curah',
    bagBody: 'Karung PP 50 kg',
    bagSeam: 'Jahitan ujung karung',
    bigBagBody: 'Big Bag FIBC 1.000 kg',
    bigBagTopSpout: 'Corong isi Big Bag',
    bigBagLiftLoop: 'Tali angkat Big Bag',
    accessLadder: 'Tangga akses & pagar atap',
    ladderRail: 'Tiang tangga akses',
    ladderRung: 'Anak tangga akses',
    ladderBracket: 'Konsol pengikat tangga',
    roofHandrail: 'Pagar atas atap',
    roofMidrail: 'Pagar tengah atap',
    roofRailPost: 'Tiang pagar atap',
    beaconLights: 'Lampu kerja & suar peringatan',
    workLightBody: 'Rumah lampu kerja LED',
    workLightLens: 'Lensa lampu kerja LED',
    beaconBase: 'Dudukan lampu suar',
    beaconAmberDome: 'Kubah lampu suar kuning',
  },

  create(p) {
    const a = new Asset('baggingUnit');
    const R = a.root;

    const bodyRoot = new THREE.Group();
    bodyRoot.name = 'baggingUnitBody';
    R.add(bodyRoot);

    // --- 1. Satu Sumber Kebenaran Dimensi (R-SCALE-01) ---
    const isBigBag = p.modelClass === 'Compac XL 120';
    const transportMode = Boolean(p.transportMode);
    const contL = 6.06;                           // 📐 ISO 20 ft
    const contW = 2.44;                           // 📐 ISO 20 ft
    const chassisH = 0.85;                        // ❓ tinggi lantai kontainer di atas y = 0
    const floorTopY = chassisH + 0.10;            // 0.95 m
    const contH = isBigBag ? 2.89 : 2.59;         // 📐 HC 2,89 m (XL 120) / standar 2,59 m (M140)
    const roofY = chassisH + contH;               // 3.44 m / 3.74 m
    const hopperH = transportMode ? 0.40 : isBigBag ? 2.35 : 2.20; // ❓ tinggi hopper di atas atap
    const totalHeight = roofY + hopperH;          // 5.64 m (M140) / 6.09 m (XL 120) / 3.84 m (Transport)
    const convLen = isBigBag ? 3.60 : 4.10;       // ❓ panjang 2 conveyor keluar
    const wheelR = 0.36;                          // ❓ jari-jari ban industri

    const dim = {
      isBigBag,
      transportMode,
      contL,
      contW,
      chassisH,
      floorTopY,
      contH,
      roofY,
      hopperH,
      totalHeight,
      convLen,
      wheelR,
      bayEndX: -1.03,   // sepertiga belakang (-3.03..-1.03 = 2.00 m ruang kompresor)
      hopperX: 0.40,    // pusat mulut hopper & socket hopperIntake
      mouthL: 3.80,     // ❓ panjang mulut hopper
      mouthW: 2.40,     // ❓ lebar mulut hopper
      lineZ: 0.55,      // jarak antar-jalur kembar (±0.55 m di sumbu Z)
    };

    const hex = UNIT_COLORS[p.color] ?? UNIT_COLORS.Biru;
    const bodyMat = paint(hex, 0.45);
    const plateMat = paintedPlate(hex, 0.45);

    // --- 2. Rakitan Bagian (R-ORDER-01) ---
    const chassis = buildWheelChassis(dim);
    bodyRoot.add(chassis.group);

    const outriggers = buildOutriggers(dim, bodyMat);
    bodyRoot.add(outriggers.group);

    const { containerGroup, bayGroup } = buildContainerAndBay(dim, bodyMat, plateMat);
    bodyRoot.add(containerGroup);
    bodyRoot.add(bayGroup);

    const hopper = buildTopHopper(dim, bodyMat, plateMat);
    bodyRoot.add(hopper);

    const { accessGroup, beaconGroup, amberMat } = buildAccessAndBeacons(dim);
    bodyRoot.add(accessGroup);
    bodyRoot.add(beaconGroup);

    const canopies = buildSideCanopies(dim, bodyMat, plateMat);
    bodyRoot.add(canopies.group);

    const weighing = buildWeighingAndGates(dim);
    bodyRoot.add(weighing.lineGroup);
    bodyRoot.add(weighing.gateGroup);

    const conveyors = buildOutfeedConveyors(dim, Boolean(p.showBags) && !transportMode);
    bodyRoot.add(conveyors.group);

    shadowAll(R);

    // --- 3. Joint & Fondasi Gerak (R-KIN-01, R-KIN-02) ---
    const initDeploy = transportMode ? 0 : 1;
    const initCanopy = transportMode ? 0 : 85;
    const initExtend = transportMode ? 0 : 1;

    a.addJoint('outriggerDeploy', {
      label: 'Kaki outrigger hidrolik',
      type: 'fn',
      min: 0,
      max: 1,
      value: initDeploy,
      apply: (v) => outriggers.applyDeploy(v),
    });

    a.addJoint('sideCanopy', {
      label: 'Buka pintu sayap kanopi',
      type: 'fn',
      min: 0,
      max: 95,
      value: initCanopy,
      unit: '°',
      pivots: canopies.panels.map((pn) => ({ obj: pn.hinge, axis: 'x', sign: -pn.sz })),
      apply: (v) => canopies.applyCanopy(v),
    });

    a.addJoint('conveyorExtend', {
      label: 'Bentang conveyor karung',
      type: 'fn',
      min: 0,
      max: 1,
      value: initExtend,
      pivots: conveyors.convPivots.map((cp) => ({ obj: cp, axis: 'z', sign: -1 })),
      apply: (v) => conveyors.applyExtend(v),
    });

    a.addJoint('beltRun', {
      label: 'Jalan sabuk & aliran karung',
      type: 'fn',
      min: 0,
      max: 1,
      value: 0,
      apply: (v) => conveyors.applyBeltRun(v),
    });

    a.addJoint('hopperGate', {
      label: 'Bukaan katup dosing',
      type: 'fn',
      min: 0,
      max: 45,
      value: 0,
      unit: '°',
      pivots: weighing.gatePivots.map((gp) => ({ obj: gp, axis: 'z', sign: 1 })),
      apply: (v) => weighing.applyGate(v),
    });

    a.addJoint('travel', {
      label: 'Geser unit di dermaga',
      type: 'fn',
      min: -4,
      max: 4,
      value: 0,
      unit: 'm',
      apply: (v) => {
        bodyRoot.position.x = v;
        const rotZ = -v / wheelR;
        for (const hub of chassis.rotatingHubs) hub.rotation.z = rotZ;
      },
    });

    // --- 4. Socket (Titik Sambung) ---
    a.addSocket('hopperIntake', bodyRoot, dim.hopperX, totalHeight, 0, { type: 'grain_intake' });
    a.addSocket('bagOutLeft', conveyors.tipSockets[0], 0, 0, 0, { type: 'bag_discharge' });
    a.addSocket('bagOutRight', conveyors.tipSockets[1], 0, 0, 0, { type: 'bag_discharge' });
    a.addSocket('groundContact', bodyRoot, 0, 0, 0, { type: 'ground_pad' });

    // --- 5. Demo Looping (t = 0..1) ---
    a.demoDuration = 8;
    a.demo = (t) => {
      amberMat.emissiveIntensity = 1.1 + 0.9 * Math.abs(Math.sin(t * Math.PI * 6));
      if (transportMode) {
        a.set('outriggerDeploy', 0);
        a.set('sideCanopy', 0);
        a.set('conveyorExtend', 0);
        a.set('hopperGate', 0);
        a.set('travel', Math.sin(t * Math.PI * 2) * 1.8);
      } else {
        a.set('outriggerDeploy', 1);
        a.set('sideCanopy', 85);
        a.set('conveyorExtend', 1);
        a.set('travel', 0);
        const gatePulse = hold(t, 0.05, 0.16, 0.34, 0.45) + hold(t, 0.55, 0.66, 0.84, 0.95);
        a.set('hopperGate', gatePulse * 40);
        a.set('beltRun', t);
      }
    };

    return a;
  },
};
