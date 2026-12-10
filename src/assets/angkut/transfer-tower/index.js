/* ============================================================================
 * KARTU ASET — Menara Transfer Conveyor (Enclosed Conveyor Transfer Tower)
 * ----------------------------------------------------------------------------
 * Kode QC   : X
 * Kategori  : angkut/transfer-tower
 * Sumber    : 📐 Standar menara transfer curah kering tertutup (rangka H-beam,
 *                selubung baja bergelombang, platform inspeksi berkisi, katup
 *                pengarah / diverter flap internal, saluran keluar bawah y=1,20 m
 *                selaras dengan V.feedIn & E.bootIn)
 *             👤 Konvensi arah proyek (+X keluar samping, -X masuk samping,
 *                +Z sisi tangga & pintu inspeksi, alas di y = 0)
 *             ❓ Ukuran denah 2,8 / 3,6 / 4,4 m dan tinggi default 9,0 m
 * Parameter : height (5..16 m), footprint (Ringkas/Sedang/Besar),
 *             cladding (Tertutup penuh / Rangka terbuka bawah),
 *             color (Abu Baja / Biru / Kuning)
 * Joint     : diverterFlap (0..1), serviceDoor (0..105°)
 * Socket    : inletTop (grain_intake), inletSide (conveyor_link),
 *             outletBottom (grain_drop), outletSide (conveyor_link)
 * Pakai ulang: createAnchorBolt (fasteners.js), createLadder (ladder.js)
 * ============================================================================ */
import * as THREE from 'three';
import { Asset } from '../../../core/asset.js';
import { M, paint, paintedPlate } from '../../../core/materials.js';
import {
  BEVEL_PRESET, rbox, cyl, ibeam, gussetPlate, pipeBetween,
  at, nm, pivot, shadowAll, canvasTexture, decal, mergeStaticByMaterial,
} from '../../../core/helpers.js';
import { seg, smooth } from '../../../core/anim.js';
import { createAnchorBolt } from '../../../komponen/fasteners.js';
import { createLadder } from '../../../komponen/ladder.js';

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
function getGlassMat() {
  if (!matCache.has('glass')) {
    const m = new THREE.MeshStandardMaterial({
      color: 0xcfe4f2,
      roughness: 0.14,
      metalness: 0.12,
      transparent: true,
      opacity: 0.38,
    });
    m.userData.noMerge = true;
    matCache.set('glass', m);
  }
  return matCache.get('glass');
}

function getBeaconMat() {
  if (!matCache.has('beacon')) {
    const m = new THREE.MeshStandardMaterial({
      color: 0xd93626,
      emissive: 0xff3b22,
      emissiveIntensity: 0.85,
      roughness: 0.28,
      metalness: 0.1,
    });
    m.userData.noMerge = true;
    matCache.set('beacon', m);
  }
  return matCache.get('beacon');
}

function makeWarningTex() {
  if (typeof document === 'undefined') return null;
  return canvasTexture(256, 128, (ctx, w, h) => {
    ctx.fillStyle = '#dfa60c';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#1b1d20';
    ctx.lineWidth = 10;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.fillStyle = '#1b1d20';
    ctx.font = 'bold 28px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('TRANSFER', w / 2, 54);
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('PERIKSA KATUP', w / 2, 92);
  });
}

// Tambah pagar pengaman standar tinggi 1,05 m (rel atas, tengah, dan toeboard) sepanjang titik 2D [x, z]
function addRailingLoop(parent, pts, yBase, mat) {
  const railH = 1.05;
  const midH = 0.54;
  for (let i = 0; i < pts.length; i++) {
    const [x, z] = pts[i];
    parent.add(nm('railPost', at(cyl(0.022, 0.022, railH, mat), x, yBase + railH / 2, z)));
    if (i < pts.length - 1) {
      const [nx, nz] = pts[i + 1];
      const aTop = new THREE.Vector3(x, yBase + railH, z);
      const bTop = new THREE.Vector3(nx, yBase + railH, nz);
      parent.add(pipeBetween(aTop, bTop, 0.022, mat, 'topRail'));
      const aMid = new THREE.Vector3(x, yBase + midH, z);
      const bMid = new THREE.Vector3(nx, yBase + midH, nz);
      parent.add(pipeBetween(aMid, bMid, 0.018, mat, 'midRail'));
      const segLen = Math.hypot(nx - x, nz - z);
      if (segLen > 0.05) {
        const toe = rbox(segLen, 0.12, 0.018, mat, BEVEL_PRESET.plate);
        toe.position.set((x + nx) / 2, yBase + 0.06, (z + nz) / 2);
        toe.rotation.y = -Math.atan2(nz - z, nx - x);
        parent.add(nm('toeBoard', toe));
      }
    }
  }
}

export default {
  id: 'transferTower',
  code: 'X',
  icon: 'layers',
  label: 'Menara Transfer Conveyor',
  presets: {
    'Standar 9m (Galeri)': { height: 9, footprint: 'Sedang (3,6×3,6 m)', cladding: 'Tertutup penuh', color: 'Abu Baja' },
    'Apron 6m (Ringkas)':  { height: 6, footprint: 'Ringkas (2,8×2,8 m)', cladding: 'Rangka terbuka bawah', color: 'Abu Baja' },
    'Tinggi 12m (Silo)':   { height: 12, footprint: 'Besar (4,4×4,4 m)', cladding: 'Tertutup penuh', color: 'Biru' },
  },
  params: {
    height: { label: 'Tinggi menara (m)', value: 9, min: 5, max: 16, step: 0.5 },
    footprint: { label: 'Ukuran denah', value: 'Sedang (3,6×3,6 m)', options: Object.keys(FOOTPRINTS) },
    cladding: { label: 'Selubung dinding', value: 'Tertutup penuh', options: ['Tertutup penuh', 'Rangka terbuka bawah'] },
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
    roofPanel: 'Atap Pelindung Hujan',
    roofRidge: 'Bubungan Atap',
    dustVent: 'Ventilasi Debu Atap',
    statusBeacon: 'Lampu Penanda Puncak',
    inletTopChute: 'Corong Masuk Atas',
    inletSideChute: 'Corong Masuk Samping',
    outletBottomChute: 'Corong Keluar Bawah',
    outletSideChute: 'Corong Keluar Samping',
    chuteFlange: 'Flens Sambungan',
    inspectionWindow: 'Kaca Intip Katup',
    platformDeck: 'Lantai Kisi Platform',
    railPost: 'Tiang Pagar',
    topRail: 'Pegangan Pagar Atas',
    midRail: 'Pegangan Pagar Tengah',
    toeBoard: 'Papan Pengaman Kaki',
    ladder: 'Tangga Panjat',
    cageHoop: 'Ring Pengaman Tangga',
    cageStrap: 'Batang Pengaman Tangga',
    serviceDoorPivot: 'Engsel Pintu Inspeksi',
    serviceDoorPanel: 'Pintu Inspeksi',
    doorHandle: 'Pegangan Pintu',
    diverterPivot: 'Poros Katup Pengarah',
    diverterBlade: 'Daun Katup Pengarah',
    diverterLever: 'Tuas Indikator Katup',
    actuatorBody: 'Silinder Aktuator Katup',
    actuatorRod: 'Batang Aktuator',
  },

  create(p) {
    const a = new Asset('transferTower');
    const R = a.root;

    const H = THREE.MathUtils.clamp(Number(p.height) || 9, 5, 16);
    const fp = FOOTPRINTS[p.footprint] ?? FOOTPRINTS['Sedang (3,6×3,6 m)'];
    const W = fp.w;
    const D = fp.d;
    const hw = W / 2;
    const hd = D / 2;
    const openLower = p.cladding === 'Rangka terbuka bawah';

    const wallHex = TOWER_COLORS[p.color] ?? TOWER_COLORS['Abu Baja'];
    const wallMat = paintedPlate(wallHex, 0.46);
    const frameMat = paint('#3f464e', 0.50);
    const chuteMat = paintedPlate('#5c646d', 0.48);
    const accentMat = M.safetyYel;

    const pedH = 0.22;
    const plateT = 0.03;
    const colBaseY = pedH + plateT;
    const eaveY = H - 0.55;
    const colH = eaveY - colBaseY;
    const colSize = 0.24;

    // Elevasi kunci corong & platform (selaras V.feedIn = 1,20 m & E.bootIn = 1,20 m)
    const outletBotY = 1.20;
    const sideInY = Math.max(3.6, eaveY - 1.35);
    const sideOutY = Math.max(1.85, Math.min(eaveY - 2.6, H * 0.38));
    const platformY = Math.max(2.6, Math.min(eaveY - 2.35, H * 0.52));
    const cladBotY = openLower ? platformY - 0.15 : pedH + 0.08;

    // 1. Rangka struktural H-beam + pondasi + pengaku
    const frameGrp = new THREE.Group();
    frameGrp.name = 'structureFrame';
    const colOffX = hw - colSize / 2;
    const colOffZ = hd - colSize / 2;

    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const cx = sx * colOffX;
        const cz = sz * colOffZ;
        // Pondasi beton di y = 0..pedH
        frameGrp.add(nm('basePedestal', at(rbox(0.56, pedH, 0.56, M.concrete, BEVEL_PRESET.concrete), cx, pedH / 2, cz)));
        frameGrp.add(nm('basePlate', at(rbox(0.44, plateT, 0.44, M.darkSteel, BEVEL_PRESET.steel), cx, pedH + plateT / 2, cz)));
        for (const bx of [-0.15, 0.15]) {
          for (const bz of [-0.15, 0.15]) {
            frameGrp.add(at(createAnchorBolt(0.018, 0.04, M.steel), cx + bx, colBaseY, cz + bz));
          }
        }
        // Tiang H-beam utama
        frameGrp.add(nm('cornerColumn', at(ibeam(colSize, colSize, colH, frameMat, { axis: 'y' }), cx, colBaseY + colH / 2, cz)));
      }
    }

    // Balok pengikat horizontal per ~3 m + eave + lantai platform
    const girtLevels = [colBaseY + 0.14, platformY - 0.09, eaveY - 0.10];
    if (eaveY - platformY > 4.2) girtLevels.push((platformY + eaveY) / 2);
    if (platformY - colBaseY > 3.8) girtLevels.push((colBaseY + platformY) / 2);

    for (const gy of girtLevels) {
      for (const sz of [-1, 1]) {
        frameGrp.add(nm('girtBeam', at(ibeam(0.16, 0.20, W - colSize, frameMat, { axis: 'x' }), 0, gy, sz * colOffZ)));
      }
      for (const sx of [-1, 1]) {
        frameGrp.add(nm('girtBeam', at(ibeam(0.16, 0.20, D - colSize, frameMat, { axis: 'z' }), sx * colOffX, gy, 0)));
      }
    }

    // Pelat siku (gusset) di sudut platform & atap
    for (const gy of [platformY - 0.18, eaveY - 0.18]) {
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          const g1 = gussetPlate(0.32, 0.32, 0.018, frameMat);
          g1.position.set(sx * (colOffX - colSize / 2), gy, sz * colOffZ);
          g1.scale.set(-sx, -1, 1);
          frameGrp.add(nm('gussetPlate', g1));
        }
      }
    }

    // Pengaku diagonal X pada ruang bawah terbuka (atau rangka bawah)
    if (openLower) {
      const yA = colBaseY + 0.22;
      const yB = platformY - 0.18;
      // Sisi belakang (-Z), kiri (-X), kanan (+X)
      const pairs = [
        [new THREE.Vector3(-colOffX, yA, -colOffZ), new THREE.Vector3(colOffX, yB, -colOffZ)],
        [new THREE.Vector3(colOffX, yA, -colOffZ), new THREE.Vector3(-colOffX, yB, -colOffZ)],
        [new THREE.Vector3(-colOffX, yA, -colOffZ), new THREE.Vector3(-colOffX, yB, colOffZ)],
        [new THREE.Vector3(-colOffX, yA, colOffZ), new THREE.Vector3(-colOffX, yB, -colOffZ)],
        [new THREE.Vector3(colOffX, yA, -colOffZ), new THREE.Vector3(colOffX, yB, colOffZ)],
        [new THREE.Vector3(colOffX, yA, colOffZ), new THREE.Vector3(colOffX, yB, -colOffZ)],
      ];
      for (const [pa, pb] of pairs) {
        frameGrp.add(pipeBetween(pa, pb, 0.042, frameMat, 'diagBrace'));
      }
    }

    // Lantai internal ruang katup di ketinggian platform
    frameGrp.add(nm('platformDeck', at(rbox(W - 0.18, 0.06, D - 0.18, M.grating, BEVEL_PRESET.plate), 0, platformY - 0.03, 0)));

    mergeStaticByMaterial(frameGrp, 'structureFrame', { recursive: true });
    R.add(frameGrp);

    // 2. Selubung dinding baja bergelombang + atap pelindung hujan
    const cladGrp = new THREE.Group();
    cladGrp.name = 'claddingShell';
    const wallH = eaveY - cladBotY;
    const wallMidY = cladBotY + wallH / 2;
    const wallT = 0.05;

    // 3 dinding penuh (-Z, -X, +X)
    cladGrp.add(nm('wallPanel', at(rbox(W - 0.06, wallH, wallT, wallMat, BEVEL_PRESET.plate), 0, wallMidY, -hd + 0.03)));
    cladGrp.add(nm('wallPanel', at(rbox(wallT, wallH, D - 0.06, wallMat, BEVEL_PRESET.plate), -hw + 0.03, wallMidY, 0)));
    cladGrp.add(nm('wallPanel', at(rbox(wallT, wallH, D - 0.06, wallMat, BEVEL_PRESET.plate), hw - 0.03, wallMidY, 0)));

    // Dinding depan (+Z) dengan bukaan pintu inspeksi (lebar 0,92 m, tinggi 2,00 m di atas platformY)
    const doorW = 0.92;
    const doorH = 2.00;
    const doorX = -0.35;
    const leftEdge = -hw + 0.03;
    const rightEdge = hw - 0.03;
    const dLeft = doorX - doorW / 2;
    const dRight = doorX + doorW / 2;
    const dBot = platformY;
    const dTop = Math.min(eaveY - 0.15, platformY + doorH);

    // Bagian kiri pintu
    const lw = dLeft - leftEdge;
    if (lw > 0.05) {
      cladGrp.add(nm('wallPanel', at(rbox(lw, wallH, wallT, wallMat, BEVEL_PRESET.plate), leftEdge + lw / 2, wallMidY, hd - 0.03)));
    }
    // Bagian kanan pintu (termasuk jendela intip kecil di kanan atas pintu)
    const rw = rightEdge - dRight;
    if (rw > 0.05) {
      cladGrp.add(nm('wallPanel', at(rbox(rw, wallH, wallT, wallMat, BEVEL_PRESET.plate), dRight + rw / 2, wallMidY, hd - 0.03)));
    }
    // Bagian bawah pintu (bila dinding penuh sampai bawah)
    if (dBot > cladBotY + 0.05) {
      const bh = dBot - cladBotY;
      cladGrp.add(nm('wallPanel', at(rbox(doorW, bh, wallT, wallMat, BEVEL_PRESET.plate), doorX, cladBotY + bh / 2, hd - 0.03)));
    }
    // Bagian atas pintu
    if (eaveY > dTop + 0.05) {
      const th = eaveY - dTop;
      cladGrp.add(nm('wallPanel', at(rbox(doorW, th, wallT, wallMat, BEVEL_PRESET.plate), doorX, dTop + th / 2, hd - 0.03)));
    }
    // Kusen pintu baja gelap
    const frameT = 0.06;
    cladGrp.add(nm('doorFrame', at(rbox(frameT, dTop - dBot, 0.09, M.darkSteel, BEVEL_PRESET.plate), dLeft, (dBot + dTop) / 2, hd - 0.02)));
    cladGrp.add(nm('doorFrame', at(rbox(frameT, dTop - dBot, 0.09, M.darkSteel, BEVEL_PRESET.plate), dRight, (dBot + dTop) / 2, hd - 0.02)));
    cladGrp.add(nm('doorFrame', at(rbox(doorW + frameT, frameT, 0.09, M.darkSteel, BEVEL_PRESET.plate), doorX, dTop, hd - 0.02)));

    // Rusuk vertikal bergelombang di keempat dinding
    const ribStep = 0.36;
    const ribCountX = Math.floor((W - 0.5) / ribStep);
    for (let i = 0; i <= ribCountX; i++) {
      const rx = -hw + 0.25 + i * ((W - 0.5) / Math.max(1, ribCountX));
      cladGrp.add(nm('wallRib', at(rbox(0.045, wallH - 0.06, 0.032, wallMat, BEVEL_PRESET.plate), rx, wallMidY, -hd - 0.004)));
      // Skip area pintu di dinding +Z
      if (rx < dLeft - 0.06 || rx > dRight + 0.06) {
        cladGrp.add(nm('wallRib', at(rbox(0.045, wallH - 0.06, 0.032, wallMat, BEVEL_PRESET.plate), rx, wallMidY, hd + 0.004)));
      }
    }
    const ribCountZ = Math.floor((D - 0.5) / ribStep);
    for (let i = 0; i <= ribCountZ; i++) {
      const rz = -hd + 0.25 + i * ((D - 0.5) / Math.max(1, ribCountZ));
      cladGrp.add(nm('wallRib', at(rbox(0.032, wallH - 0.06, 0.045, wallMat, BEVEL_PRESET.plate), -hw - 0.004, wallMidY, rz)));
      cladGrp.add(nm('wallRib', at(rbox(0.032, wallH - 0.06, 0.045, wallMat, BEVEL_PRESET.plate), hw + 0.004, wallMidY, rz)));
    }

    // Atap pelana miring ganda (pelindung hujan)
    const roofOverhang = 0.22;
    const roofRise = 0.55;
    const halfSpanZ = hd + roofOverhang;
    const slopeLen = Math.hypot(halfSpanZ, roofRise);
    const slopeAng = Math.atan2(roofRise, halfSpanZ);
    for (const sz of [-1, 1]) {
      const rp = rbox(W + roofOverhang * 2, 0.07, slopeLen, wallMat, BEVEL_PRESET.plate);
      rp.position.set(0, eaveY + roofRise / 2, sz * (halfSpanZ / 2));
      rp.rotation.x = sz * slopeAng;
      cladGrp.add(nm('roofPanel', rp));
    }
    cladGrp.add(nm('roofRidge', at(rbox(W + roofOverhang * 2 + 0.04, 0.10, 0.24, M.darkSteel, BEVEL_PRESET.plate), 0, H + 0.02, 0)));

    // Ventilasi pengumpul debu di atap (+X sisi) + tiang lampu penanda
    cladGrp.add(nm('dustVent', at(rbox(0.64, 0.42, 0.58, chuteMat, BEVEL_PRESET.steel), hw * 0.52, H + 0.14, -hd * 0.42)));
    cladGrp.add(nm('dustVent', at(rbox(0.76, 0.08, 0.70, M.darkSteel, BEVEL_PRESET.plate), hw * 0.52, H + 0.37, -hd * 0.42)));
    cladGrp.add(nm('beaconPole', at(cyl(0.022, 0.026, 0.65, M.steel), -hw + 0.25, H + 0.25, hd - 0.25)));

    mergeStaticByMaterial(cladGrp, 'claddingShell', { recursive: true });
    R.add(cladGrp);

    // Lampu penanda puncak (terpisah karena emissive)
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.08, 16, 12), getBeaconMat());
    beacon.position.set(-hw + 0.25, H + 0.60, hd - 0.25);
    R.add(nm('statusBeacon', beacon));

    // Jendela intip kaca akrilik di dinding +Z sebelah kanan pintu
    const winX = Math.min(hw - 0.42, dRight + 0.48);
    const winY = platformY + 1.25;
    R.add(nm('inspectionWindow', at(rbox(0.42, 0.42, 0.025, getGlassMat(), { bevel: 0.004, seg: 1 }), winX, winY, hd + 0.015)));
    R.add(nm('windowFrame', at(rbox(0.48, 0.04, 0.05, M.darkSteel, BEVEL_PRESET.plate), winX, winY + 0.22, hd + 0.01)));
    R.add(nm('windowFrame', at(rbox(0.48, 0.04, 0.05, M.darkSteel, BEVEL_PRESET.plate), winX, winY - 0.22, hd + 0.01)));

    // 3. Corong masuk atas, masuk samping, keluar bawah, dan keluar samping
    const chuteGrp = new THREE.Group();
    chuteGrp.name = 'chuteAssembly';

    // Corong masuk atas (puncak di y = H + 0.45)
    const topChuteH = 0.75;
    chuteGrp.add(nm('inletTopChute', at(rbox(0.92, topChuteH, 0.92, chuteMat, BEVEL_PRESET.steel), 0, H + 0.45 - topChuteH / 2, 0)));
    chuteGrp.add(nm('chuteFlange', at(rbox(1.10, 0.055, 1.10, M.darkSteel, BEVEL_PRESET.plate), 0, H + 0.422, 0)));

    // Badan kotak corong pengarah internal (di dalam menara)
    const boxTopY = eaveY - 0.35;
    const boxBotY = Math.max(outletBotY + 0.85, sideOutY + 0.25);
    const boxH = Math.max(1.2, boxTopY - boxBotY);
    chuteGrp.add(nm('transferBox', at(rbox(1.18, boxH, 1.18, chuteMat, BEVEL_PRESET.steel), 0, boxBotY + boxH / 2, 0)));

    // Corong masuk samping (-X)
    const sideInOutX = -hw - 0.55;
    const sideInLen = Math.abs(sideInOutX) - 0.35;
    const inTrunk = rbox(sideInLen, 0.68, 0.72, chuteMat, BEVEL_PRESET.steel);
    inTrunk.position.set(sideInOutX + sideInLen / 2, sideInY - 0.14, 0);
    inTrunk.rotation.z = -18 * DEG;
    chuteGrp.add(nm('inletSideChute', inTrunk));
    chuteGrp.add(nm('chuteFlange', at(rbox(0.06, 0.84, 0.88, M.darkSteel, BEVEL_PRESET.plate), sideInOutX + 0.03, sideInY, 0)));

    // Corong keluar bawah (ujung tepat di y = outletBotY = 1,20 m)
    const dropH = Math.max(0.65, boxBotY - outletBotY);
    chuteGrp.add(nm('outletBottomChute', at(cyl(0.54, 0.38, dropH, chuteMat), 0, outletBotY + dropH / 2, 0)));
    chuteGrp.add(nm('chuteFlange', at(rbox(0.86, 0.055, 0.86, M.darkSteel, BEVEL_PRESET.plate), 0, outletBotY + 0.028, 0)));

    // Corong keluar samping (+X)
    const sideOutX = hw + 0.55;
    const sideOutLen = sideOutX - 0.30;
    const outTrunk = rbox(sideOutLen, 0.62, 0.68, chuteMat, BEVEL_PRESET.steel);
    outTrunk.position.set(0.30 + sideOutLen / 2, sideOutY + 0.28, 0);
    outTrunk.rotation.z = -24 * DEG;
    chuteGrp.add(nm('outletSideChute', outTrunk));
    chuteGrp.add(nm('chuteFlange', at(rbox(0.06, 0.78, 0.84, M.darkSteel, BEVEL_PRESET.plate), sideOutX - 0.03, sideOutY, 0)));

    // Silinder aktuator eksternal untuk katup pengarah
    const actY = boxBotY + boxH * 0.42;
    chuteGrp.add(nm('actuatorBody', at(cyl(0.055, 0.055, 0.46, M.darkSteel), 0.44, actY, hd + 0.14)));

    mergeStaticByMaterial(chuteGrp, 'chuteAssembly', { recursive: true });
    R.add(chuteGrp);

    // 4. Platform inspeksi (+Z), pagar pengaman, tangga panjat + ring pengaman
    const accessGrp = new THREE.Group();
    accessGrp.name = 'accessSystem';
    const platDepth = 1.05;
    const platW = W + 0.20;
    const platZ = hd + platDepth / 2;

    accessGrp.add(nm('platformDeck', at(rbox(platW, 0.06, platDepth, M.grating, BEVEL_PRESET.plate), 0, platformY - 0.03, platZ)));
    // Penyangga siku platform
    for (const sx of [-1, 1]) {
      const bx = sx * (hw - 0.16);
      accessGrp.add(nm('girtBeam', at(rbox(0.10, 0.12, platDepth, frameMat, BEVEL_PRESET.steel), bx, platformY - 0.12, platZ)));
      accessGrp.add(pipeBetween(
        new THREE.Vector3(bx, platformY - 0.88, hd),
        new THREE.Vector3(bx, platformY - 0.10, hd + platDepth - 0.08),
        0.04, frameMat, 'diagBrace'
      ));
    }

    // Pagar pengaman di 3 sisi luar platform (sisakan celah tangga di sisi kanan +X)
    const ladderX = hw - 0.36;
    const ladderGapL = ladderX - 0.32;
    const outerZ = hd + platDepth - 0.04;
    addRailingLoop(accessGrp, [
      [-platW / 2 + 0.04, hd + 0.04],
      [-platW / 2 + 0.04, outerZ],
      [ladderGapL, outerZ],
    ], platformY, accentMat);
    addRailingLoop(accessGrp, [
      [platW / 2 - 0.04, outerZ],
      [platW / 2 - 0.04, hd + 0.04],
    ], platformY, accentMat);

    // Tangga panjat vertikal dari y = 0.08 ke platformY + 1.05
    const ladZ = hd + platDepth + 0.08;
    const ladH = platformY + 1.05;
    const ladder = createLadder(0.46, ladH, accentMat, 0.30);
    ladder.position.set(ladderX, 0.06, ladZ);
    accessGrp.add(ladder);

    // Braket pegangan tangga ke menara
    for (let y = 1.6; y < platformY - 0.4; y += 2.0) {
      accessGrp.add(pipeBetween(
        new THREE.Vector3(ladderX - 0.23, y, hd),
        new THREE.Vector3(ladderX - 0.23, y, ladZ),
        0.02, frameMat, 'ladderStandoff'
      ));
      accessGrp.add(pipeBetween(
        new THREE.Vector3(ladderX + 0.23, y, hd),
        new THREE.Vector3(ladderX + 0.23, y, ladZ),
        0.02, frameMat, 'ladderStandoff'
      ));
    }

    // Ring pengaman tangga (safety cage) mulai y = 2.4 m sampai platformY + 0.95 m
    if (platformY > 2.6) {
      const cageR = 0.36;
      const cageCz = ladZ + 0.24;
      const hoopStart = 2.40;
      const hoopEnd = platformY + 0.95;
      for (let y = hoopStart; y <= hoopEnd + 0.01; y += 1.05) {
        const hoop = new THREE.Mesh(new THREE.TorusGeometry(cageR, 0.016, 10, 32), accentMat);
        hoop.rotation.x = Math.PI / 2;
        hoop.position.set(ladderX, y, cageCz);
        accessGrp.add(nm('cageHoop', hoop));
      }
      const strapH = hoopEnd - hoopStart;
      for (const ang of [-50 * DEG, 0, 50 * DEG]) {
        const sx = ladderX + Math.sin(ang) * cageR;
        const sz = cageCz + Math.cos(ang) * cageR;
        accessGrp.add(nm('cageStrap', at(cyl(0.014, 0.014, strapH, accentMat), sx, hoopStart + strapH / 2, sz)));
      }
    }

    mergeStaticByMaterial(accessGrp, 'accessSystem', { recursive: true });
    R.add(accessGrp);

    // 5. Joint 1: Pintu inspeksi berengsel (serviceDoor, 0..105°)
    const doorPivot = pivot('serviceDoorPivot', dLeft + 0.02, dBot, hd + 0.01);
    const actualDoorH = Math.max(1.2, dTop - dBot - 0.04);
    const doorPanel = rbox(doorW - 0.04, actualDoorH, 0.045, wallMat, BEVEL_PRESET.plate);
    doorPanel.position.set(doorW / 2 - 0.02, actualDoorH / 2 + 0.02, 0);
    doorPivot.add(nm('serviceDoorPanel', doorPanel));
    doorPivot.add(nm('doorHandle', at(rbox(0.04, 0.22, 0.07, M.darkSteel, BEVEL_PRESET.plate), doorW - 0.14, actualDoorH * 0.48, 0.05)));
    const warnTex = makeWarningTex();
    if (warnTex) {
      const sign = decal(0.46, 0.23, warnTex, { transparent: false });
      sign.position.set(doorW / 2 - 0.02, actualDoorH * 0.68, 0.028);
      doorPivot.add(nm('warningSign', sign));
    }
    R.add(doorPivot);

    // 6. Joint 2: Katup pengarah internal + tuas indikator eksternal (diverterFlap, 0..1)
    const flapPivot = pivot('diverterPivot', 0, actY, 0);
    const shaft = cyl(0.032, 0.032, D + 0.28, M.steel);
    shaft.rotation.x = Math.PI / 2;
    flapPivot.add(nm('diverterShaft', shaft));
    const blade = rbox(0.04, 0.86, 0.92, accentMat, BEVEL_PRESET.plate);
    blade.position.set(0, -0.34, 0);
    flapPivot.add(nm('diverterBlade', blade));
    // Tuas indikator luar di sisi +Z
    const lever = rbox(0.06, 0.42, 0.03, accentMat, BEVEL_PRESET.plate);
    lever.position.set(0, 0.18, hd + 0.11);
    flapPivot.add(nm('diverterLever', lever));
    R.add(flapPivot);

    const actuatorRod = nm('actuatorRod', at(cyl(0.022, 0.022, 0.36, M.steel), 0.44, actY + 0.24, hd + 0.14));
    R.add(actuatorRod);

    shadowAll(R);

    // Sockets
    a.addSocket('inletTop', R, 0, H + 0.45, 0, { type: 'grain_intake' });
    a.addSocket('inletSide', R, sideInOutX, sideInY, 0, { type: 'conveyor_link' });
    a.addSocket('outletBottom', R, 0, outletBotY, 0, { type: 'grain_drop' });
    a.addSocket('outletSide', R, sideOutX, sideOutY, 0, { type: 'conveyor_link' });

    // Joints
    a.addJoint('diverterFlap', {
      label: 'Katup pengarah (diverter)',
      type: 'fn',
      min: 0,
      max: 1,
      value: 0,
      unit: '',
      pivots: [{ obj: flapPivot, axis: 'z', sign: 1 }],
      apply: (v) => {
        const ang = THREE.MathUtils.lerp(-32, 32, v) * DEG;
        flapPivot.rotation.z = ang;
        actuatorRod.position.y = actY + 0.16 + v * 0.18;
      },
    });

    a.addJoint('serviceDoor', {
      label: 'Pintu inspeksi',
      obj: doorPivot,
      type: 'rot',
      axis: 'y',
      min: 0,
      max: 105,
      value: 0,
      unit: '°',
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
