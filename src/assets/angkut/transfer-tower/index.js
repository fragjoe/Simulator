/* ============================================================================
 * KARTU ASET — Menara Transfer Conveyor (Enclosed Conveyor Transfer Tower)
 * ----------------------------------------------------------------------------
 * Kode QC   : X
 * Kategori  : angkut/transfer-tower
 * Sumber    : 📐 Standar menara transfer curah kering tertutup (rangka H-beam,
 *                selubung baja bergelombang, platform inspeksi berkisi, katup
 *                pengarah / diverter flap internal + aktuator berbraket, corong
 *                keluar bawah y=1,20 m selaras V.feedIn & E.bootIn)
 *             👤 Konvensi arah proyek (+X keluar samping, -X masuk samping,
 *                +Z sisi tangga & pintu inspeksi, alas di y = 0)
 *             ❓ Ukuran denah 2,8 / 3,6 / 4,4 m dan tinggi default 9,0 m
 * Parameter : height (5..16 m), footprint (Ringkas/Sedang/Besar),
 *             cladding (Tertutup penuh / Rangka terbuka bawah),
 *             portMode, sideOutLevel, color (Abu Baja / Biru / Kuning)
 * Joint     : diverterFlap (0..1), serviceDoor (0..105°)
 * Socket    : inletTop (grain_intake), inletSide (conveyor_link),
 *             outletBottom (grain_drop), outletSide (conveyor_link), branchSide
 * Pakai ulang: createAnchorBolt (fasteners.js), createLadder (ladder.js),
 *              roundedEar & gussetPlate (helpers.js)
 * ============================================================================ */
import * as THREE from 'three';
import { Asset } from '../../../core/asset.js';
import { M, paint, paintedPlate } from '../../../core/materials.js';
import { shadowAll } from '../../../core/helpers.js';
import { seg, smooth } from '../../../core/anim.js';
import { buildStructureAndCladding } from './structure.js';
import { buildChutesAndDiverter } from './chutes.js';
import { buildAccessAndDoor } from './access.js';

const DEG = Math.PI / 180;

const FOOTPRINTS = {
  'Ringkas (2,8×2,8 m)': { w: 2.8, d: 2.8 }, // ❓ perkiraan menara transfer apron
  'Sedang (3,6×3,6 m)':  { w: 3.6, d: 3.6 }, // ❓ perkiraan menara transfer galeri standar
  'Besar (4,4×4,4 m)':   { w: 4.4, d: 4.4 }, // ❓ perkiraan menara transfer utama silo
};

const TOWER_COLORS = {
  'Abu Baja': '#8b939c', // 📐 selaras V Enclosed Conveyor & E Bucket Elevator
  Biru: '#245c94',       // ❓ selaras armada H Eco-Hopper
  Kuning: '#d49e15',     // ❓ aksen industri curah
};

const matCache = new Map();
function getSharedMat(key, factory) {
  if (!matCache.has(key)) matCache.set(key, factory());
  return matCache.get(key);
}

export default {
  id: 'transferTower',
  code: 'X',
  icon: 'layers',
  label: 'Menara Transfer Conveyor',
  presets: {
    'Standar 9m (Galeri)': { height: 9, footprint: 'Sedang (3,6×3,6 m)', cladding: 'Tertutup penuh', color: 'Abu Baja', portMode: '2 Arah (Lurus)', sideOutLevel: 'Standar' },
    '3 Arah Galeri 9m (T-Junction)': { height: 9, footprint: 'Sedang (3,6×3,6 m)', cladding: 'Tertutup penuh', color: 'Abu Baja', portMode: '3 Arah (T)', sideOutLevel: 'Galeri (6,5 m)' },
    'Apron 6m (Ringkas)':  { height: 6, footprint: 'Ringkas (2,8×2,8 m)', cladding: 'Rangka terbuka bawah', color: 'Abu Baja', portMode: '2 Arah (Lurus)', sideOutLevel: 'Standar' },
    'Tinggi 12m (Silo)':   { height: 12, footprint: 'Besar (4,4×4,4 m)', cladding: 'Tertutup penuh', color: 'Biru', portMode: '3 Arah (T)', sideOutLevel: 'Bawah (1,2 m)' },
  },
  params: {
    height: { label: 'Tinggi menara (m)', value: 9, min: 5, max: 16, step: 0.5 },
    footprint: { label: 'Ukuran denah', value: 'Sedang (3,6×3,6 m)', options: Object.keys(FOOTPRINTS) },
    cladding: { label: 'Selubung dinding', value: 'Tertutup penuh', options: ['Tertutup penuh', 'Rangka terbuka bawah'] },
    portMode: { label: 'Arah saluran', value: '2 Arah (Lurus)', options: ['2 Arah (Lurus)', 'Belok 90° (L)', '3 Arah (T)', 'Belok 90° (R)', 'Gabung 2→1 (R)'] },
    sideInLevel: { label: 'Elevasi masuk samping', value: 'Standar', options: ['Standar', 'Rendah (2,0 m)'] },
    sideOutLevel: { label: 'Elevasi keluar samping', value: 'Standar', options: ['Standar', 'Bawah (1,2 m)', 'Galeri (6,5 m)'] },
    color: { label: 'Warna', value: 'Abu Baja', options: Object.keys(TOWER_COLORS) },
  },
  labels: {
    transferTower: 'Menara Transfer',
    structureFrame: 'Rangka Baja H-Beam',
    claddingShell: 'Selubung Baja Bergelombang',
    chuteAssembly: 'Corong Masuk & Keluar',
    accessSystem: 'Tangga & Platform Akses',
    basePedestal: 'Pondasi Beton',
    basePlate: 'Pelat Dasar Baja',
    anchorBolt: 'Baut Angkur',
    cornerColumn: 'Tiang H-Beam Sudut',
    girtBeam: 'Balok Pengikat',
    diagBrace: 'Pengaku Diagonal',
    gussetPlate: 'Pelat Siku',
    wallPanel: 'Panel Dinding Baja',
    wallRib: 'Rusuk Bergelombang',
    gableWall: 'Dinding Segitiga Atap',
    roofPanel: 'Atap Pelindung Hujan',
    roofRidge: 'Bubungan Atap',
    dustVent: 'Ventilasi Debu Atap',
    statusBeacon: 'Lampu Penanda Puncak',
    inletTopChute: 'Corong Masuk Atas',
    inletSideChute: 'Corong Masuk Samping',
    inletBranchChute: 'Corong Masuk Cabang (+X)',
    outletBottomChute: 'Corong Keluar Bawah',
    outletSideChute: 'Corong Keluar Samping',
    branchSideChute: 'Corong Cabang Belakang (-Z)',
    chuteFlange: 'Flens Sambungan Berongga',
    chuteSupport: 'Penyangga Corong',
    inspectionWindow: 'Kaca Intip Katup',
    platformDeck: 'Lantai Kisi Platform',
    railPost: 'Tiang Pagar',
    topRail: 'Pegangan Pagar Atas',
    midRail: 'Pegangan Pagar Tengah',
    toeBoard: 'Papan Pengaman Kaki',
    ladder: 'Tangga Panjat',
    ladderSupportPost: 'Tiang Penopang Tangga',
    cageHoop: 'Ring Pengaman Tangga (C)',
    cageStrap: 'Batang Pengaman Tangga',
    serviceDoorPivot: 'Engsel Pintu Inspeksi',
    serviceDoorPanel: 'Pintu Inspeksi',
    doorHandle: 'Pegangan Pintu',
    diverterPivot: 'Poros Katup Pengarah',
    diverterBlade: 'Daun Katup Pengarah',
    diverterLever: 'Tuas Indikator Katup',
    actuatorBracket: 'Braket Aktuator Katup',
    actuatorBody: 'Silinder Aktuator Katup',
    actuatorRod: 'Batang Aktuator',
    actuatorLink: 'Tautan Aktuator ke Tuas',
  },

  create(p) {
    const a = new Asset('transferTower');
    const R = a.root;

    const H = THREE.MathUtils.clamp(Number(p.height) || 9, 5, 16);
    const fp = FOOTPRINTS[p.footprint] ?? FOOTPRINTS['Sedang (3,6×3,6 m)'];
    const W = fp.w, D = fp.d, hw = W / 2, hd = D / 2;
    const openLower = p.cladding === 'Rangka terbuka bawah';
    const portMode = p.portMode || '2 Arah (Lurus)';
    const sideInLevel = p.sideInLevel || 'Standar';
    const sideOutLevel = p.sideOutLevel || 'Standar';
    const isRightTurn = portMode === 'Belok 90° (R)' || portMode === 'Gabung 2→1 (R)';
    const hasBranchIn = portMode === 'Gabung 2→1 (R)';
    const hasOutPlusX = !isRightTurn && portMode !== 'Belok 90° (L)';
    const hasOutMinusZ = !isRightTurn && portMode !== '2 Arah (Lurus)';
    const throughWall = Boolean(p.throughWall);
    const portals = Array.isArray(p.portals) ? p.portals : [];
    const hasTopInlet = p.hasTopInlet !== undefined ? Boolean(p.hasTopInlet) : !throughWall;
    const keepBranchStub = Boolean(p.keepBranchStub);
    const topInletX = Array.isArray(p.topInletOffset) ? (Number(p.topInletOffset[0]) || 0) : 0;
    const topInletZ = Array.isArray(p.topInletOffset) ? (Number(p.topInletOffset[1]) || 0) : 0;
    const topInletY = Number(p.topInletY) > 0 ? Number(p.topInletY) : H + 0.45;

    const pedH = 0.22, plateT = 0.03, colBaseY = pedH + plateT;
    const roofOverhang = 0.22, roofRise = 0.55;
    const eaveY = H - roofRise;
    const halfSpanZ = hd + roofOverhang;
    const colH = eaveY - colBaseY, colSize = 0.24;
    const roofYAt = (z) => H - (Math.abs(z) / halfSpanZ) * roofRise;

    const outletBotY = 1.20;
    const sideInHighY = Math.max(3.6, eaveY - 1.35);
    const sideInY = sideInLevel === 'Rendah (2,0 m)' ? 2.00 : sideInHighY;
    const sideOutY = sideOutLevel === 'Bawah (1,2 m)' ? 1.20
      : sideOutLevel === 'Galeri (6,5 m)' ? Math.min(eaveY - 1.35, 6.45)
        : Math.max(1.85, Math.min(eaveY - 2.6, H * 0.38));
    const platformY = Number(p.platformY) > 1.5
      ? Number(p.platformY)
      : Math.max(2.6, Math.min(eaveY - 2.35, H * 0.52));
    const cladBotY = openLower ? platformY - 0.15 : pedH + 0.08;

    // Pembagian zona dinding depan (+Z) bebas tabrakan: pintu di kiri (-X), katup di x=0..+0,35, jendela intip di kanan (+X)
    const doorW = Math.min(0.84, W * 0.27);
    const dLeft = -hw + colSize + 0.14;
    const dRight = dLeft + doorW;
    const dBot = platformY;
    const dTop = Math.min(eaveY - 0.15, platformY + 2.00);
    const winSize = 0.44;
    const winX = Math.min(hw - colSize - 0.34, Math.max(0.76, W * 0.24));
    const winY = Math.min(eaveY - 0.42, platformY + 1.25);

    const boxTopY = eaveY - 0.35;
    const baseBoxBotY = Math.max(outletBotY + 0.85, sideOutY + 0.25);
    const boxBotY = sideInLevel === 'Rendah (2,0 m)' ? Math.min(baseBoxBotY, sideInY - 0.40) : baseBoxBotY;
    const boxH = Math.max(1.2, boxTopY - boxBotY);
    const actY = (isRightTurn || sideInLevel !== 'Standar')
      ? Math.max(platformY + 0.85, boxBotY + boxH * 0.42)
      : boxBotY + boxH * 0.42;

    const sideInOutX = -hw - 0.55;
    const sideOutX = hw + 0.55;
    const branchOutZ = -hd - 0.55;

    const ctx = {
      H, W, D, hw, hd, openLower, pedH, plateT, colBaseY, eaveY, colH, colSize,
      roofOverhang, roofRise, halfSpanZ, roofYAt, outletBotY, sideInY, sideInHighY, sideOutY,
      platformY, cladBotY, dLeft, dRight, dBot, dTop, winX, winY, winSize,
      boxBotY, boxH, actY, sideInOutX, sideOutX, branchOutZ, hasOutPlusX, hasOutMinusZ,
      isRightTurn, hasBranchIn, throughWall, portals, hasTopInlet, keepBranchStub,
      topInletX, topInletZ, topInletY,
    };

    const mats = {
      wallMat: paintedPlate(TOWER_COLORS[p.color] ?? TOWER_COLORS['Abu Baja'], 0.46),
      frameMat: paint('#3f464e', 0.50),
      chuteMat: paintedPlate('#5c646d', 0.48),
      accentMat: M.safetyYel,
      throatMat: getSharedMat('throat', () => new THREE.MeshStandardMaterial({ color: 0x0f1216, roughness: 0.95, metalness: 0.05 })),
      glassMat: getSharedMat('glass', () => {
        const m = new THREE.MeshStandardMaterial({ color: 0xcfe4f2, roughness: 0.14, metalness: 0.12, transparent: true, opacity: 0.38 });
        m.userData.noMerge = true;
        return m;
      }),
      beaconMat: getSharedMat('beacon', () => {
        const m = new THREE.MeshStandardMaterial({ color: 0xd93626, emissive: 0xff3b22, emissiveIntensity: 0.85, roughness: 0.28, metalness: 0.1 });
        m.userData.noMerge = true;
        return m;
      }),
    };

    buildStructureAndCladding(R, ctx, mats);
    const { flapPivot, applyDiverter } = buildChutesAndDiverter(R, ctx, mats);
    const { doorPivot } = buildAccessAndDoor(R, ctx, mats);

    shadowAll(R);

    // Sockets
    a.addSocket('inletTop', R, topInletX, topInletY, topInletZ, { type: 'grain_intake' });
    a.addSocket('outletBottom', R, 0, outletBotY, 0, { type: 'grain_drop' });
    if (isRightTurn) {
      a.addSocket('inletSide', R, 0, sideInY, branchOutZ, { type: 'conveyor_link' });
      a.addSocket('outletSide', R, sideInOutX, sideOutY, 0, { type: 'conveyor_link' });
      if (hasBranchIn) a.addSocket('inletBranch', R, sideOutX, sideInHighY, 0, { type: 'conveyor_link' });
    } else {
      a.addSocket('inletSide', R, sideInOutX, sideInY, 0, { type: 'conveyor_link' });
      if (hasOutPlusX) a.addSocket('outletSide', R, sideOutX, sideOutY, 0, { type: 'conveyor_link' });
      if (hasOutMinusZ) a.addSocket('branchSide', R, 0, sideOutY, branchOutZ, { type: 'conveyor_link' });
    }

    // Joints
    a.addJoint('diverterFlap', {
      label: 'Katup pengarah (diverter)',
      type: 'fn',
      min: 0,
      max: 1,
      value: 0,
      unit: '',
      pivots: [{ obj: flapPivot, axis: 'z', sign: 1 }],
      apply: applyDiverter,
    });

    a.addJoint('serviceDoor', {
      label: 'Pintu inspeksi',
      type: 'fn',
      min: 0,
      max: 105,
      value: 0,
      unit: '°',
      pivots: [{ obj: doorPivot, axis: 'y', sign: -1 }],
      apply: (deg) => { doorPivot.rotation.y = -THREE.MathUtils.clamp(deg, 0, 105) * DEG; },
    });

    a.demoDuration = 8;
    a.demo = (t) => {
      const doorV = t < 0.20 ? smooth(seg(t, 0.04, 0.20))
        : t > 0.80 ? 1 - smooth(seg(t, 0.80, 0.96))
        : 1;
      const flapV = t < 0.22 ? 0
        : t < 0.50 ? smooth(seg(t, 0.22, 0.46))
        : t < 0.78 ? 1 - smooth(seg(t, 0.54, 0.78))
        : 0;
      a.set('serviceDoor', doorV * 95);
      a.set('diverterFlap', flapV);
    };

    a.focus = R;
    return a;
  },
};
