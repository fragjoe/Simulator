/* ============================================================================
 * KARTU ASET — Bumper Ujung Rel Dermaga (Quay Crane / Shiploader Rail Buffer)
 * ----------------------------------------------------------------------------
 * Kode QC   : R
 * Kategori  : properti/rail-buffer
 * Sumber    : 📐 Standar bumper ujung rel crane dermaga (Gantrex / Rawie rail
 *                buffer stop: rangka baja miring penahan gaya longitudinal,
 *                pelat karet peredam elastomer, papan reflektor kuning-hitam,
 *                alas baut penjepit rel)
 *             👤 Konvensi arah proyek (alas di y = 0 pada permukaan rel/apron,
 *                sumbu rel sepanjang X, muka benturan menghadap +X, penopang
 *                miring memanjang ke -X; putar rotY = 180° untuk ujung +X rel)
 *             ❓ Dimensi kelas Berat 1,80×0,62×1,10 m & Sedang 1,45×0,54×0,90 m
 * Parameter : bufferClass (Crane Dermaga (Berat) / Shiploader (Sedang)),
 *             color (Kuning Keselamatan / Merah Industri / Abu Baja)
 * Joint     : compression (0..1)
 * Socket    : railMount (rail_track), impactFace (wheel_stop)
 * Pakai ulang: createAnchorBolt (fasteners.js)
 * ============================================================================ */
import * as THREE from 'three';
import { Asset } from '../../../core/asset.js';
import { M, paint } from '../../../core/materials.js';
import {
  BEVEL_PRESET, rbox, cyl, gussetPlate,
  at, nm, shadowAll, canvasTexture, decal, mergeStaticByMaterial,
} from '../../../core/helpers.js';
import { seg, spring } from '../../../core/anim.js';
import { createAnchorBolt } from '../../../komponen/fasteners.js';

const SPECS = {
  'Crane Dermaga (Berat)': { len: 1.80, wid: 0.62, h: 1.10, impactY: 0.62, stroke: 0.14, padW: 0.50, padH: 0.36, padT: 0.16 }, // 📐 kelas STS / ship-unloader
  'Shiploader (Sedang)':   { len: 1.45, wid: 0.54, h: 0.90, impactY: 0.52, stroke: 0.11, padW: 0.44, padH: 0.30, padT: 0.14 }, // 📐 kelas shiploader 12 m
};

const BUFFER_COLORS = {
  'Kuning Keselamatan': '#dfa60c',
  'Merah Industri': '#c43226',
  'Abu Baja': '#7c858f',
};

function makeHazardTex() {
  if (typeof document === 'undefined') return null;
  return canvasTexture(256, 96, (ctx, w, h) => {
    ctx.fillStyle = '#f0b400';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#1b1d20';
    const stripe = 28;
    for (let x = -h; x < w + h; x += stripe * 2) {
      ctx.beginPath();
      ctx.moveTo(x, h);
      ctx.lineTo(x + stripe, h);
      ctx.lineTo(x + stripe + h, 0);
      ctx.lineTo(x + h, 0);
      ctx.closePath();
      ctx.fill();
    }
    ctx.strokeStyle = '#1b1d20';
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, w - 6, h - 6);
  });
}

export default {
  id: 'railBuffer',
  code: 'R',
  icon: 'shield',
  label: 'Bumper Ujung Rel Dermaga',
  presets: {
    'Crane Dermaga (Berat)': { bufferClass: 'Crane Dermaga (Berat)', color: 'Kuning Keselamatan' },
    'Shiploader (Sedang)':   { bufferClass: 'Shiploader (Sedang)', color: 'Kuning Keselamatan' },
    'Merah Industri':        { bufferClass: 'Crane Dermaga (Berat)', color: 'Merah Industri' },
  },
  params: {
    bufferClass: { label: 'Kelas rel', value: 'Crane Dermaga (Berat)', options: Object.keys(SPECS) },
    color: { label: 'Warna rangka', value: 'Kuning Keselamatan', options: Object.keys(BUFFER_COLORS) },
  },
  labels: {
    railBuffer: 'Bumper Ujung Rel',
    staticFrame: 'Rangka Baja Penahan',
    solePlate: 'Pelat Alas Rel',
    railClamp: 'Klem Penjepit Rel',
    anchorBolt: 'Baut Pengikat Rel',
    frontPost: 'Tiang Penahan Depan',
    inclinedBrace: 'Penopang Miring Belakang',
    crossTie: 'Balok Pengikat Melintang',
    gussetPlate: 'Pelat Siku Penguat',
    damperCylinder: 'Silinder Peredam',
    guideRod: 'Batang Pemandu',
    impactCarriage: 'Kepala Penahan Benturan',
    impactPlate: 'Pelat Baja Tumbuk',
    rubberPad: 'Karet Peredam Benturan',
    hazardBoard: 'Papan Reflektor Kuning-Hitam',
  },

  create(p) {
    const a = new Asset('railBuffer');
    const R = a.root;

    const s = SPECS[p.bufferClass] ?? SPECS['Crane Dermaga (Berat)'];
    const frameMat = paint(BUFFER_COLORS[p.color] ?? BUFFER_COLORS['Kuning Keselamatan'], 0.44);

    // Koordinat X: ujung depan alas di +0,38 m, memanjang ke belakang (-X) sejauh s.len
    const frontX = 0.36;
    const rearX = frontX - s.len;
    const midX = (frontX + rearX) / 2;
    const baseT = 0.045;
    const sideZ = s.wid / 2 - 0.08;

    // 1. Rangka baja statis + alas klem baut rel (seluruhnya di grup tegak → Box3 akurat 0 celah)
    const frameGrp = new THREE.Group();
    frameGrp.name = 'staticFrame';

    // Pelat alas utama + penjepit rel di sisi ±Z
    frameGrp.add(nm('solePlate', at(rbox(s.len, baseT, s.wid, M.darkSteel, BEVEL_PRESET.steel), midX, baseT / 2, 0)));
    for (const sz of [-1, 1]) {
      frameGrp.add(nm('railClamp', at(rbox(s.len * 0.92, 0.055, 0.09, M.castIron, BEVEL_PRESET.steel), midX, baseT + 0.025, sz * (s.wid / 2 - 0.06))));
    }
    // 8 baut penjepit rel sepanjang X
    for (let i = 0; i < 4; i++) {
      const bx = THREE.MathUtils.lerp(rearX + 0.14, frontX - 0.14, i / 3);
      for (const sz of [-1, 1]) {
        frameGrp.add(at(createAnchorBolt(0.020, 0.055, M.steel), bx, baseT + 0.05, sz * (s.wid / 2 - 0.06)));
      }
    }

    // Sepasang rangka segitiga miring kiri & kanan
    const topFrontX = frontX - 0.18;
    const topY = s.impactY + 0.18;
    const braceBaseY = baseT + 0.045;
    const dx = topFrontX - (rearX + 0.16);
    const dy = topY - braceBaseY;
    const braceLen = Math.hypot(dx, dy);
    const braceAng = Math.atan2(dy, dx);

    for (const sz of [-1, 1]) {
      const z = sz * sideZ;
      // Tiang vertikal depan
      frameGrp.add(nm('frontPost', at(rbox(0.14, topY - baseT, 0.11, frameMat, BEVEL_PRESET.structural), topFrontX, baseT + (topY - baseT) / 2, z)));
      // Penopang miring belakang (compression leg)
      const brace = rbox(braceLen, 0.14, 0.11, frameMat, BEVEL_PRESET.structural);
      brace.position.set((rearX + 0.16 + topFrontX) / 2, braceBaseY + dy / 2, z);
      brace.rotation.z = braceAng;
      frameGrp.add(nm('inclinedBrace', brace));

      // Penopang tengah melintang (secondary diagonal)
      const midBraceX = THREE.MathUtils.lerp(rearX + 0.16, topFrontX, 0.52);
      const midBraceY = braceBaseY + dy * 0.52;
      const secLen = Math.hypot(topFrontX - midBraceX, midBraceY - braceBaseY);
      const secAng = Math.atan2(midBraceY - braceBaseY, midBraceX - topFrontX);
      const sec = rbox(secLen, 0.08, 0.08, frameMat, BEVEL_PRESET.steel);
      sec.position.set((topFrontX + midBraceX) / 2, braceBaseY + (midBraceY - braceBaseY) / 2, z);
      sec.rotation.z = secAng;
      frameGrp.add(nm('inclinedBrace', sec));

      // Pelat siku penguat di pangkal depan & belakang
      const gFront = gussetPlate(0.22, 0.24, 0.022, M.darkSteel);
      gFront.position.set(topFrontX - 0.07, baseT, z);
      gFront.scale.set(-1, 1, 1);
      frameGrp.add(nm('gussetPlate', gFront));
    }

    // Balok pengikat melintang & rumah silinder peredam
    frameGrp.add(nm('crossTie', at(rbox(0.14, 0.16, s.wid - 0.10, frameMat, BEVEL_PRESET.steel), topFrontX, topY - 0.08, 0)));
    frameGrp.add(nm('crossTie', at(rbox(0.12, 0.12, s.wid - 0.12, frameMat, BEVEL_PRESET.steel), topFrontX, baseT + 0.16, 0)));
    frameGrp.add(nm('crossTie', at(rbox(0.16, 0.34, s.wid - 0.12, M.darkSteel, BEVEL_PRESET.steel), topFrontX - 0.04, s.impactY, 0)));

    // Rumah silinder peredam hidrolik/elastomer di tengah
    const cylHousing = cyl(0.105, 0.105, 0.42, M.darkSteel);
    cylHousing.rotation.z = Math.PI / 2;
    frameGrp.add(nm('damperCylinder', at(cylHousing, topFrontX - 0.18, s.impactY, 0)));

    // Tiang braket papan reflektor di atas rangka
    const boardY = s.h - 0.11;
    for (const sz of [-0.18, 0.18]) {
      frameGrp.add(nm('boardPost', at(rbox(0.04, boardY - topY + 0.08, 0.04, M.darkSteel, BEVEL_PRESET.plate), topFrontX, (topY + boardY) / 2, sz)));
    }
    frameGrp.add(nm('hazardBoard', at(rbox(0.035, 0.22, s.wid + 0.04, M.darkSteel, BEVEL_PRESET.plate), topFrontX + 0.02, boardY, 0)));

    mergeStaticByMaterial(frameGrp, 'staticFrame', { recursive: true });
    R.add(frameGrp);

    // Papan reflektor garis kuning-hitam di sisi depan (+X)
    const hazTex = makeHazardTex();
    if (hazTex) {
      const sign = decal(s.wid + 0.02, 0.20, hazTex, { transparent: false });
      sign.rotation.y = Math.PI / 2;
      sign.position.set(topFrontX + 0.042, boardY, 0);
      R.add(nm('hazardDecal', sign));
    }

    // 2. Kepala penahan benturan + pelat karet peredam (bergerak saat joint compression)
    const impactHead = new THREE.Group();
    impactHead.name = 'impactCarriage';
    const restHeadX = frontX + 0.06;
    impactHead.position.set(restHeadX, s.impactY, 0);

    // Batang pemandu baja mengkilap (masuk ke rumah silinder saat terkompresi)
    for (const sz of [-0.14, 0.14]) {
      const rod = cyl(0.032, 0.032, 0.34, M.steel);
      rod.rotation.z = Math.PI / 2;
      impactHead.add(nm('guideRod', at(rod, -0.17, 0, sz)));
    }
    const piston = cyl(0.065, 0.065, 0.30, M.steel);
    piston.rotation.z = Math.PI / 2;
    impactHead.add(nm('damperPiston', at(piston, -0.15, 0, 0)));

    // Pelat baja penahan karet
    impactHead.add(nm('impactPlate', at(rbox(0.05, s.padH + 0.04, s.padW + 0.04, M.darkSteel, BEVEL_PRESET.steel), 0.025, 0, 0)));

    // Blok karet peredam elastomer (skala X menyusut saat terkompresi)
    const rubberGrp = new THREE.Group();
    rubberGrp.name = 'rubberPadGroup';
    rubberGrp.position.x = 0.05;
    const pad = rbox(s.padT, s.padH, s.padW, M.rubber, BEVEL_PRESET.rubber);
    pad.position.x = s.padT / 2;
    rubberGrp.add(nm('rubberPad', pad));
    // Alur horisontal karet cetak
    for (const gy of [-0.08, 0.08]) {
      rubberGrp.add(nm('rubberRib', at(rbox(0.018, 0.022, s.padW - 0.06, M.castIron, { bevel: 0.004, seg: 1 }), s.padT, gy, 0)));
    }
    impactHead.add(rubberGrp);
    R.add(impactHead);

    shadowAll(R);

    // Sockets
    a.addSocket('railMount', R, 0, 0, 0, { type: 'rail_track' });
    const impactSocket = a.addSocket('impactFace', impactHead, 0.05 + s.padT, 0, 0, { type: 'wheel_stop' });

    // Joint: compression (0..1)
    a.addJoint('compression', {
      label: 'Kompresi benturan',
      type: 'fn',
      min: 0,
      max: 1,
      value: 0,
      unit: '',
      apply: (v) => {
        impactHead.position.x = restHeadX - v * s.stroke;
        const sx = 1 - v * 0.18;
        const syz = 1 + v * 0.05;
        rubberGrp.scale.set(sx, syz, syz);
        impactSocket.position.x = 0.05 + s.padT * sx;
      },
    });

    a.demoDuration = 5;
    a.demo = (t) => {
      let v = 0;
      if (t < 0.45) v = spring(seg(t, 0.06, 0.45), 3.0, 5.0);
      else if (t < 0.78) v = 1 - seg(t, 0.48, 0.78);
      a.set('compression', THREE.MathUtils.clamp(v, 0, 1));
    };

    a.focus = R;
    return a;
  },
};
