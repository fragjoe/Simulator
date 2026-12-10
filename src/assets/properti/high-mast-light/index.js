/* ============================================================================
 * KARTU ASET — Tiang Lampu Sorot Pelabuhan (High-Mast Floodlight Tower)
 * ----------------------------------------------------------------------------
 * Kode QC   : M
 * Kategori  : properti/high-mast-light
 * Sumber    : 📐 Standar tiang lampu sorot pelabuhan (Valmont / Abacus high-mast
 *                20/25/30 m, penampang poligonal 12-sisi tirus sambungan slip-joint,
 *                tangga panjat + ring pengaman, keranjang puncak 6–8 lampu LED)
 *             👤 Konvensi arah proyek (alas di y = 0, arah sorot 180° ke +Z,
 *                tangga panjat di sisi -Z)
 *             ❓ Diameter pangkal 0,68–0,84 m dan keranjang puncak R = 1,05 m
 * Parameter : mastHeight (20 m / 25 m / 30 m), lampCount (6..8),
 *             headType (Melingkar 360° / Searah 180°),
 *             poleColor (Galvanis Abu / Putih-Merah)
 * Joint     : lampOn (0..1)
 * Socket    : base (ground_mount), lampHead (light_source)
 * Pakai ulang: createAnchorBolt (fasteners.js), createLadder (ladder.js)
 * ============================================================================ */
import * as THREE from 'three';
import { Asset } from '../../../core/asset.js';
import { M, paint } from '../../../core/materials.js';
import {
  BEVEL_PRESET, facets, rbox, cyl, gussetPlate, pipeBetween,
  at, nm, shadowAll, canvasTexture, decal, mergeStaticByMaterial,
} from '../../../core/helpers.js';
import { seg, smooth } from '../../../core/anim.js';
import { createAnchorBolt } from '../../../komponen/fasteners.js';
import { createLadder } from '../../../komponen/ladder.js';

const DEG = Math.PI / 180;

const HEIGHTS = {
  '20 m': { h: 20, rBot: 0.34, rTop: 0.13, sections: 3 }, // 📐 tiang lampu dermaga menengah
  '25 m': { h: 25, rBot: 0.38, rTop: 0.14, sections: 3 }, // 📐 standar apron pelabuhan curah
  '30 m': { h: 30, rBot: 0.42, rTop: 0.15, sections: 4 }, // 📐 standar lapangan penumpukan/silo
};

function makeHvSignTex() {
  if (typeof document === 'undefined') return null;
  return canvasTexture(128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#dfa60c';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#1b1d20';
    ctx.lineWidth = 8;
    ctx.strokeRect(6, 6, w - 12, h - 12);
    ctx.fillStyle = '#1b1d20';
    ctx.beginPath();
    ctx.moveTo(w * 0.56, 22);
    ctx.lineTo(w * 0.34, 66);
    ctx.lineTo(w * 0.52, 66);
    ctx.lineTo(w * 0.44, 106);
    ctx.lineTo(w * 0.72, 56);
    ctx.lineTo(w * 0.54, 56);
    ctx.closePath();
    ctx.fill();
  });
}

export default {
  id: 'highMastLight',
  code: 'M',
  icon: 'sun',
  label: 'Tiang Lampu Sorot Pelabuhan',
  presets: {
    'Dermaga 25m (8 LED 360°)':       { mastHeight: '25 m', lampCount: 8, headType: 'Melingkar 360°', poleColor: 'Galvanis Abu' },
    'Lapangan 30m (8 LED Aviasi)':    { mastHeight: '30 m', lampCount: 8, headType: 'Melingkar 360°', poleColor: 'Putih-Merah' },
    'Bibir Dermaga 20m (6 LED 180°)': { mastHeight: '20 m', lampCount: 6, headType: 'Searah 180°', poleColor: 'Galvanis Abu' },
  },
  params: {
    mastHeight: { label: 'Tinggi tiang', value: '25 m', options: Object.keys(HEIGHTS) },
    lampCount: { label: 'Jumlah lampu LED', value: 8, min: 6, max: 8, step: 2 },
    headType: { label: 'Susunan lampu', value: 'Melingkar 360°', options: ['Melingkar 360°', 'Searah 180°'] },
    poleColor: { label: 'Warna tiang', value: 'Galvanis Abu', options: ['Galvanis Abu', 'Putih-Merah'] },
  },
  labels: {
    highMastLight: 'Tiang Lampu Sorot',
    baseFoundation: 'Pondasi & Pelat Dasar',
    mastShaft: 'Batang Tiang Poligonal',
    ladderCage: 'Tangga Panjat & Ring Pengaman',
    headFrame: 'Keranjang Puncak & Lampu',
    concretePlinth: 'Pondasi Beton',
    basePlate: 'Pelat Dasar Berbaut',
    baseGusset: 'Sirip Penguat Dasar',
    anchorBolt: 'Baut Angkur',
    poleSection: 'Segmen Tiang Poligonal',
    slipCollar: 'Sambungan Slip-Joint',
    accessDoor: 'Pintu Panel Listrik',
    ladder: 'Tangga Panjat',
    cageHoop: 'Ring Pengaman Tangga',
    cageStrap: 'Batang Pengaman Tangga',
    servicePlatform: 'Platform Servis Puncak',
    headRing: 'Cincin Dudukan Lampu',
    headStrut: 'Penyangga Keranjang',
    lightningRod: 'Penangkal Petir',
    aviationBeacon: 'Lampu Penanda Aviasi',
    lampHousing: 'Rumah Lampu LED',
    lampYoke: 'Braket Lampu',
    lampLens: 'Lensa Sorot LED',
    lightBeam: 'Sorotan Cahaya',
  },

  create(p) {
    const a = new Asset('highMastLight');
    const R = a.root;

    const spec = HEIGHTS[p.mastHeight] ?? HEIGHTS['25 m'];
    const H = spec.h;
    const lampCount = Math.max(6, Math.min(8, Number(p.lampCount) || 8));
    const isDirectional = p.headType === 'Searah 180°';
    const isAviation = p.poleColor === 'Putih-Merah';

    const galvMat = paint('#a2a9b0', 0.38);
    const whiteMat = paint('#e8eaec', 0.44);
    const redMat = paint('#c63327', 0.44);
    const housingMat = paint('#2f353c', 0.46);

    const plinthH = 0.45;
    const basePlateT = 0.06;
    const shaftStartY = plinthH + basePlateT;
    const headY = H - 0.55;
    const shaftH = headY - shaftStartY;

    // 1. Pondasi beton + pelat dasar berbaut + 8 sirip penguat + 8 baut angkur
    const baseGrp = new THREE.Group();
    baseGrp.name = 'baseFoundation';
    baseGrp.add(nm('concretePlinth', at(cyl(0.68, 0.74, plinthH, M.concrete, facets(8)), 0, plinthH / 2, 0)));
    baseGrp.add(nm('basePlate', at(cyl(0.58, 0.58, basePlateT, M.darkSteel, facets(12)), 0, plinthH + basePlateT / 2, 0)));

    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      const cos = Math.cos(ang);
      const sin = Math.sin(ang);
      // Baut angkur
      baseGrp.add(at(createAnchorBolt(0.026, 0.065, M.steel), cos * 0.49, shaftStartY, sin * 0.49));
      // Sirip penguat (gusset) dari pelat dasar ke batang tiang
      const gus = gussetPlate(0.18, 0.34, 0.02, M.darkSteel);
      gus.position.set(cos * spec.rBot, shaftStartY, sin * spec.rBot);
      gus.rotation.y = -ang;
      baseGrp.add(nm('baseGusset', gus));
    }
    mergeStaticByMaterial(baseGrp, 'baseFoundation', { recursive: true });
    R.add(baseGrp);

    // 2. Batang tiang poligonal 12-sisi tirus (sambungan slip-joint) + pintu panel bawah
    const shaftGrp = new THREE.Group();
    shaftGrp.name = 'mastShaft';
    const nSec = spec.sections;
    const secH = shaftH / nSec;

    for (let i = 0; i < nSec; i++) {
      const t0 = i / nSec;
      const t1 = (i + 1) / nSec;
      const r0 = THREE.MathUtils.lerp(spec.rBot, spec.rTop, t0);
      const r1 = THREE.MathUtils.lerp(spec.rBot, spec.rTop, t1);
      const y0 = shaftStartY + i * secH;
      const secMat = isAviation ? (i % 2 === 0 ? whiteMat : redMat) : galvMat;
      shaftGrp.add(nm('poleSection', at(cyl(r1, r0, secH + 0.02, secMat, facets(12)), 0, y0 + secH / 2, 0)));
      if (i > 0) {
        shaftGrp.add(nm('slipCollar', at(cyl(r0 + 0.018, r0 + 0.022, 0.14, M.darkSteel, facets(12)), 0, y0 + 0.04, 0)));
      }
    }

    // Kotak pintu akses listrik & winch di pangkal (+Z)
    const doorY = shaftStartY + 0.95;
    shaftGrp.add(nm('accessDoor', at(rbox(0.28, 0.78, 0.12, M.darkSteel, BEVEL_PRESET.steel), 0, doorY, spec.rBot - 0.02)));
    shaftGrp.add(nm('doorLatch', at(rbox(0.05, 0.10, 0.04, M.steel, BEVEL_PRESET.plate), 0.09, doorY, spec.rBot + 0.05)));

    mergeStaticByMaterial(shaftGrp, 'mastShaft', { recursive: true });
    R.add(shaftGrp);

    const hvTex = makeHvSignTex();
    if (hvTex) {
      const sign = decal(0.18, 0.18, hvTex, { transparent: false });
      sign.position.set(0, doorY + 0.12, spec.rBot + 0.045);
      R.add(nm('hvWarningSign', sign));
    }

    // 3. Tangga panjat vertikal + ring pengaman di sisi -Z
    const ladGrp = new THREE.Group();
    ladGrp.name = 'ladderCage';
    const ladStartY = shaftStartY + 0.05;
    const ladEndY = headY - 0.85;
    const ladH = ladEndY - ladStartY;
    const ladZ = -(spec.rBot + 0.22);

    const ladder = createLadder(0.42, ladH, galvMat, 0.30);
    ladder.position.set(0, ladStartY, ladZ);
    ladGrp.add(ladder);

    // Braket pengikat tangga ke batang tiang tirus
    for (let y = ladStartY + 1.2; y < ladEndY; y += 2.2) {
      const t = (y - shaftStartY) / shaftH;
      const rAtY = THREE.MathUtils.lerp(spec.rBot, spec.rTop, t);
      for (const sx of [-0.21, 0.21]) {
        ladGrp.add(pipeBetween(
          new THREE.Vector3(sx, y, -rAtY + 0.02),
          new THREE.Vector3(sx, y, ladZ),
          0.018, M.darkSteel, 'ladderStandoff'
        ));
      }
    }

    // Ring pengaman (safety cage) mulai y = 2,6 m sampai puncak tangga
    const cageStartY = 2.60;
    const cageEndY = ladEndY - 0.10;
    const cageR = 0.36;
    const cageCz = ladZ - 0.24;
    for (let y = cageStartY; y <= cageEndY + 0.05; y += 1.25) {
      const hoop = new THREE.Mesh(new THREE.TorusGeometry(cageR, 0.015, 10, 32), galvMat);
      hoop.rotation.x = Math.PI / 2;
      hoop.position.set(0, y, cageCz);
      ladGrp.add(nm('cageHoop', hoop));
    }
    const strapH = cageEndY - cageStartY;
    for (const ang of [-55 * DEG, 0, 55 * DEG]) {
      const sx = Math.sin(ang) * cageR;
      const sz = cageCz - Math.cos(ang) * cageR;
      ladGrp.add(nm('cageStrap', at(cyl(0.013, 0.013, strapH, galvMat), sx, cageStartY + strapH / 2, sz)));
    }

    // Platform servis kecil di bawah keranjang lampu
    const platY = headY - 1.15;
    ladGrp.add(nm('servicePlatform', at(cyl(0.66, 0.66, 0.05, M.grating, facets(12)), 0, platY, 0)));
    const platRail = new THREE.Mesh(new THREE.TorusGeometry(0.64, 0.02, 10, 36), M.safetyYel);
    platRail.rotation.x = Math.PI / 2;
    platRail.position.y = platY + 1.02;
    ladGrp.add(nm('platformRail', platRail));
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      ladGrp.add(nm('railPost', at(cyl(0.018, 0.018, 1.02, M.safetyYel), Math.cos(ang) * 0.64, platY + 0.51, Math.sin(ang) * 0.64)));
    }

    mergeStaticByMaterial(ladGrp, 'ladderCage', { recursive: true });
    R.add(ladGrp);

    // 4. Keranjang puncak + 6–8 rumah lampu sorot LED + penangkal petir
    const headGrp = new THREE.Group();
    headGrp.name = 'headFrame';
    const ringR = 1.05;

    // Tudung katrol puncak & penangkal petir
    headGrp.add(nm('headCrown', at(cyl(spec.rTop + 0.14, spec.rTop + 0.06, 0.36, M.darkSteel, facets(12)), 0, headY + 0.18, 0)));
    headGrp.add(nm('lightningRod', at(cyl(0.01, 0.022, 1.35, M.steel), 0, headY + 0.36 + 0.675, 0)));

    // Cincin keranjang dudukan lampu (2 ring atas-bawah + 4 lengan penyangga)
    for (const dy of [-0.14, 0.14]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(ringR, 0.032, 12, 36), galvMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = headY + dy;
      headGrp.add(nm('headRing', ring));
    }
    for (let i = 0; i < 4; i++) {
      const ang = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const cos = Math.cos(ang);
      const sin = Math.sin(ang);
      headGrp.add(pipeBetween(
        new THREE.Vector3(cos * spec.rTop, headY - 0.55, sin * spec.rTop),
        new THREE.Vector3(cos * ringR, headY - 0.14, sin * ringR),
        0.028, galvMat, 'headStrut'
      ));
      headGrp.add(pipeBetween(
        new THREE.Vector3(cos * spec.rTop, headY + 0.14, sin * spec.rTop),
        new THREE.Vector3(cos * ringR, headY + 0.14, sin * ringR),
        0.024, galvMat, 'headStrut'
      ));
    }

    // Material lensa LED & berkas sorot (dikendalikan oleh joint lampOn)
    const lensMat = new THREE.MeshStandardMaterial({
      color: 0xf4f7fb,
      emissive: 0xfff3d4,
      emissiveIntensity: 2.6,
      roughness: 0.22,
      metalness: 0.1,
    });
    lensMat.userData.noMerge = true;

    const beamMat = new THREE.MeshBasicMaterial({
      color: 0xfff5db,
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    beamMat.userData.noMerge = true;

    const beaconMat = new THREE.MeshStandardMaterial({
      color: 0xd93626,
      emissive: 0xff3020,
      emissiveIntensity: 1.2,
      roughness: 0.25,
      metalness: 0.1,
    });
    beaconMat.userData.noMerge = true;

    const beams = [];

    for (let i = 0; i < lampCount; i++) {
      // Sudut azimuth: 360° merata atau 180° menghadap +Z (-75°..+75°)
      const az = isDirectional
        ? THREE.MathUtils.lerp(-75 * DEG, 75 * DEG, lampCount > 1 ? i / (lampCount - 1) : 0.5)
        : (i / lampCount) * Math.PI * 2;

      const fx = Math.sin(az) * (ringR + 0.16);
      const fz = Math.cos(az) * (ringR + 0.16);

      // Braket yoke & rumah lampu LED dimiringkan 34° ke bawah menuju lapangan
      const lampNode = new THREE.Group();
      lampNode.position.set(fx, headY + 0.02, fz);
      lampNode.rotation.y = az;

      const yoke = rbox(0.56, 0.04, 0.26, M.darkSteel, BEVEL_PRESET.plate);
      yoke.position.set(0, -0.14, -0.10);
      lampNode.add(nm('lampYoke', yoke));

      const bodyPivot = new THREE.Group();
      bodyPivot.rotation.x = 34 * DEG; // sorot miring ke bawah (+Z dan -Y)
      // Bodi sirip pendingin LED
      bodyPivot.add(nm('lampHousing', rbox(0.54, 0.34, 0.16, housingMat, BEVEL_PRESET.steel)));
      // Visor anti-silau atas
      bodyPivot.add(nm('lampVisor', at(rbox(0.56, 0.025, 0.18, housingMat, BEVEL_PRESET.plate), 0, 0.17, 0.08)));
      // Lensa LED menyala (terpisah, tidak digabung)
      const lens = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.26), lensMat);
      lens.position.set(0, 0, 0.084);
      lens.name = 'lampLens';
      bodyPivot.add(lens);

      // Kerucut sorotan cahaya pendek (1,9 m) tepat di depan lensa (aman dari y < 0)
      const coneLen = 1.9;
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.88, coneLen, 20, 1, true), beamMat);
      cone.rotation.x = -Math.PI / 2;
      cone.position.set(0, 0, 0.09 + coneLen / 2);
      cone.castShadow = false;
      cone.receiveShadow = false;
      cone.name = 'lightBeam';
      bodyPivot.add(cone);
      beams.push(cone);

      lampNode.add(bodyPivot);
      headGrp.add(lampNode);
    }

    // Gabungkan hanya bagian statis keranjang & bodi lampu (lensa & beam tetap terpisah via noMerge/transparent)
    mergeStaticByMaterial(headGrp, 'headFrame', { recursive: true });
    R.add(headGrp);

    // Lampu penanda aviasi di puncak
    const avBeacon = new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 12), beaconMat);
    avBeacon.position.set(0, headY + 0.42, 0);
    R.add(nm('aviationBeacon', avBeacon));

    shadowAll(R);
    for (const c of beams) {
      c.castShadow = false;
      c.receiveShadow = false;
    }

    // Sockets
    a.addSocket('base', R, 0, 0, 0, { type: 'ground_mount' });
    a.addSocket('lampHead', R, 0, headY, 0, { type: 'light_source' });

    // Joint: lampOn (0..1)
    a.addJoint('lampOn', {
      label: 'Lampu sorot menyala',
      type: 'fn',
      min: 0,
      max: 1,
      value: 0.85,
      unit: '',
      apply: (v) => {
        lensMat.emissiveIntensity = v * 3.0;
        beaconMat.emissiveIntensity = 0.3 + v * 1.4;
        beamMat.opacity = v * 0.16;
        for (const c of beams) c.visible = v > 0.02;
      },
    });

    a.demoDuration = 6;
    a.demo = (t) => {
      const v = t < 0.35 ? smooth(seg(t, 0.05, 0.35))
        : t < 0.65 ? 1
        : 1 - 0.85 * smooth(seg(t, 0.65, 0.95));
      a.set('lampOn', v);
    };

    a.focus = R;
    return a;
  },
};
