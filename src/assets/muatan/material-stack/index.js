/* ============================================================================
 * KARTU ASET — Tumpukan Material & Palet Muatan (Material Stack & Pallet Load)
 * ----------------------------------------------------------------------------
 * Kode QC   : MS
 * Kategori  : muatan/material-stack
 * Sumber    : 📐 Adaptasi Portacaba (site.js buildToyMaterialStack, plant.js
 *                buildToyPallet, gc-vehicles.js Mafi steel coils) ke skala
 *                asli 1:1 m & gaya realistis industri bersih SIMULATOR
 *             📐 Palet Euro/ISO 1,20 × 1,00 × 0,15 m (selaras FL & FT),
 *                batako 36×19×19 cm, rebar & pipa baja 6,0 m, steel coil Ø 1,36 m
 *             👤 Konvensi arah: sumbu panjang di X, akses garpu dari +Z/-Z,
 *                alas tepat di y = 0
 * Parameter : kind (rebar / pipes / steelCoils / blocks / palletBoxes /
 *             palletTotes / palletWrap / emptyPallets), layers (2..4), seed
 * Joint     : liftHeight (0..1,8 m — tinggi angkat forklift/crane)
 * Socket    : groundBase (ground_pad), forkEntry (pallet_mount),
 *             liftPoint (pallet_mount)
 * ============================================================================ */
import * as THREE from 'three';
import { Asset } from '../../../core/asset.js';
import { M, paint, paintedPlate } from '../../../core/materials.js';
import { shadowAll, canvasTexture } from '../../../core/helpers.js';
import { smooth } from '../../../core/anim.js';
import { createRng } from '../../../core/rng.js';
import {
  buildBlocksStack, buildPalletBoxes, buildPalletTotes, buildPalletWrap, buildEmptyPallets,
} from './pallet-loads.js';
import { buildRebarStack, buildPipesStack, buildSteelCoilsStack } from './industrial-stacks.js';
import { buildSteelPlatesStack, buildHBeamRack, buildPipeRack } from './pier-c-racks.js';

let wrapLabelCache = null;
function getWrapLabelTex() {
  if (wrapLabelCache) return wrapLabelCache;
  wrapLabelCache = canvasTexture(512, 288, (ctx, w, h) => {
    ctx.fillStyle = '#f4f2ec';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#1f4f8a';
    ctx.lineWidth = 10;
    ctx.strokeRect(12, 12, w - 24, h - 24);
    ctx.fillStyle = '#1f4f8a';
    ctx.fillRect(24, 24, w - 48, 72);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 44px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('MUATAN GUDANG', w / 2, 62);
    ctx.fillStyle = '#1d242e';
    ctx.font = 'bold 34px Inter, system-ui, sans-serif';
    ctx.fillText('LOT #PS-048  ·  1.2 TON', w / 2, 152);
    // Garis barcode sederhana
    ctx.fillStyle = '#1d242e';
    for (let x = 64; x < w - 64; x += 14) {
      const bw = ((x * 7) % 9) < 4 ? 7 : 3;
      ctx.fillRect(x, 198, bw, 56);
    }
  });
  return wrapLabelCache;
}

function makeStackMaterials() {
  return {
    palletWood: new THREE.MeshStandardMaterial({ color: 0xb68b56, roughness: 0.88, metalness: 0.0 }),
    dunnageWood: new THREE.MeshStandardMaterial({ color: 0x8f6b40, roughness: 0.90, metalness: 0.0 }),
    cardboard: new THREE.MeshStandardMaterial({ color: 0xc29564, roughness: 0.88, metalness: 0.0 }),
    tape: new THREE.MeshStandardMaterial({ color: 0x9b7245, roughness: 0.62, metalness: 0.0 }),
    toteBlue: paint('#2d5c8c', 0.44),
    toteAlt: paint('#3c786e', 0.44),
    toteTrim: paint('#466f9a', 0.48),
    wrapFilm: new THREE.MeshStandardMaterial({ color: 0xe6eaf0, roughness: 0.34, metalness: 0.04 }),
    wrapBand: new THREE.MeshStandardMaterial({ color: 0xd4dbe4, roughness: 0.42, metalness: 0.04 }),
    wrapCap: paint('#cfd6df', 0.48),
    strap: paint('#1f4e82', 0.44),
    safetyBlue: paint('#265b94', 0.46),
    rebarSteel: new THREE.MeshStandardMaterial({ color: 0x3b4048, roughness: 0.64, metalness: 0.72 }),
    pipeCoat: paintedPlate('#3a5c7c', 0.46),
    pipeCoatAlt: paintedPlate('#526e88', 0.46),
    coilSteel: M.steel,
    coilSteelBright: paintedPlate('#9ea8b2', 0.32),
    plateMill: paintedPlate('#464e58', 0.50),
    plateDark: paintedPlate('#3b414a', 0.52),
    plateOxide: paintedPlate('#6b5246', 0.66),
    beamSteel: paintedPlate('#505a67', 0.46),
    rackPipe: paintedPlate('#77818d', 0.44),
    pipeCapBlue: paint('#2d62a3', 0.44),
    stanchion: paint('#343c47', 0.52),
    tagWhite: new THREE.MeshStandardMaterial({ color: 0xebeef2, roughness: 0.55, metalness: 0.0 }),
    wrapLabelTex: getWrapLabelTex(),
  };
}

export default {
  id: 'materialStack',
  code: 'MS',
  icon: 'stack-2',
  label: 'Tumpukan material & palet',
  presets: {
    'Tumpukan Besi Beton (Rebar 6 m)': { kind: 'rebar', layers: 3, seed: 1 },
    'Tumpukan Pipa Baja (6 m)': { kind: 'pipes', layers: 3, seed: 1 },
    'Gulungan Pelat Baja (3× Steel Coils)': { kind: 'steelCoils', layers: 3, seed: 1 },
    'Tumpukan Pelat Baja Lembaran (Pier C)': { kind: 'steelPlates', layers: 4, seed: 1 },
    'Rak Balok Baja H-Beam (Pier C)': { kind: 'hBeamRack', layers: 4, seed: 1 },
    'Rak Pipa Baja Bertingkat (Pier C)': { kind: 'pipeRack', layers: 4, seed: 1 },
    'Batako Beton di Palet': { kind: 'blocks', layers: 4, seed: 1 },
    'Palet Kardus Ekspor': { kind: 'palletBoxes', layers: 3, seed: 1 },
    'Palet Kotak Plastik (Totes)': { kind: 'palletTotes', layers: 3, seed: 1 },
    'Palet Stretch Wrap': { kind: 'palletWrap', layers: 3, seed: 1 },
    'Tumpukan Palet Kayu Kosong': { kind: 'emptyPallets', layers: 3, seed: 1 },
  },
  params: {
    kind: {
      label: 'Jenis tumpukan',
      value: 'rebar',
      options: {
        'Besi Beton (Rebar)': 'rebar',
        'Pipa Baja Berongga': 'pipes',
        'Gulungan Baja (Coils)': 'steelCoils',
        'Pelat Baja Lembaran (Pier C)': 'steelPlates',
        'Rak Balok H-Beam (Pier C)': 'hBeamRack',
        'Rak Pipa Bertingkat (Pier C)': 'pipeRack',
        'Batako Beton di Palet': 'blocks',
        'Palet Kardus': 'palletBoxes',
        'Palet Kotak Plastik': 'palletTotes',
        'Palet Stretch Wrap': 'palletWrap',
        'Palet Kayu Kosong': 'emptyPallets',
      },
    },
    layers: { label: 'Jumlah lapis (palet)', value: 3, min: 2, max: 4, step: 1 },
    seed: { label: 'Variasi acak (seed)', value: 1, min: 1, max: 20, step: 1 },
  },
  labels: {
    materialStack: 'Tumpukan Material & Palet',
    loadHolder: 'Badan Muatan',
    palletStringer: 'Balok Pemikul Palet',
    palletTopBoard: 'Papan Atas Palet',
    palletBotBoard: 'Papan Bawah Palet',
    dunnageTimber: 'Balok Kayu Dunnage',
    spacerTimber: 'Balok Pemisah Lapis',
    timberChock: 'Ganjal Kayu Pengaman',
    rebarRod: 'Batang Besi Beton',
    bundleStrap: 'Cincin Pengikat Bundel',
    bundleTag: 'Label Identitas Bundel',
    steelPipe: 'Pipa Baja Berongga',
    pipeWeldBevel: 'Tepi Las Ujung Pipa',
    pipeLashingStrap: 'Sabuk Pengikat Pipa',
    coilCradleBase: 'Alas Cradle Kayu',
    coilCradleChock: 'Penyangga Cradle Gulungan',
    steelCoilBody: 'Gulungan Pelat Baja',
    coilStrap: 'Pita Baja Pengikat Coil',
    coilEdgeGuard: 'Pelindung Tepi Inti Coil',
    steelPlateSheet: 'Lembar Pelat Baja',
    plateStrap: 'Sabuk Pengikat Pelat Baja',
    shippingTag: 'Tag Identitas Pelat Baja',
    stanchionBase: 'Pelat Dasar Tiang Rak',
    stanchionPost: 'Tiang Rak Stanchion Baja',
    stanchionCap: 'Tutup Kuning Tiang Rak',
    stanchionTie: 'Balok Pengikat Dasar Rak',
    hBeamSteel: 'Balok Baja Struktural H-Beam',
    beamStrap: 'Sabuk Pengikat Balok H-Beam',
    rackSteelPipe: 'Pipa Baja Rak Bertingkat',
    pipeEndCapBlue: 'Tutup Biru Pelindung Ujung Pipa',
    pipeStrap: 'Sabuk Pengikat Rak Pipa',
    concreteBlock: 'Blok Batako Beton',
    strappingBand: 'Pita Strapping Pengikat',
    edgeProtector: 'Pelindung Sudut Tumpukan',
    cardboardBox: 'Kotak Kardus Ekspor',
    boxTape: 'Lakban Penutup Kardus',
    plasticTote: 'Kotak Plastik Industri',
    toteRim: 'Bibir Penguat Kotak',
    toteHandle: 'Pegangan Kotak Plastik',
    stretchWrapBody: 'Bungkusan Stretch Wrap',
    stretchWrapBand: 'Lapisan Pita Stretch Wrap',
    wrapTopCap: 'Tutup Pelindung Atas',
    shippingLabel: 'Label Pengiriman Depan',
    shippingLabelBack: 'Label Pengiriman Belakang',
  },

  create(p) {
    const a = new Asset('materialStack');
    const R = a.root;
    const kind = p.kind || 'rebar';
    const layers = Number(p.layers ?? 3);
    const seed = Number(p.seed ?? 1);
    const rng = createRng(seed * 7919 + 41);
    const mats = makeStackMaterials();

    const holder = new THREE.Group();
    holder.name = 'loadHolder';
    R.add(holder);

    let info;
    if (kind === 'rebar') info = buildRebarStack(holder, mats);
    else if (kind === 'pipes') info = buildPipesStack(holder, mats);
    else if (kind === 'steelCoils') info = buildSteelCoilsStack(holder, mats);
    else if (kind === 'steelPlates') info = buildSteelPlatesStack(holder, mats, layers);
    else if (kind === 'hBeamRack') info = buildHBeamRack(holder, mats, layers);
    else if (kind === 'pipeRack') info = buildPipeRack(holder, mats, layers);
    else if (kind === 'blocks') info = buildBlocksStack(holder, mats, rng, layers);
    else if (kind === 'palletBoxes') info = buildPalletBoxes(holder, mats, rng, layers);
    else if (kind === 'palletTotes') info = buildPalletTotes(holder, mats, rng, layers);
    else if (kind === 'palletWrap') info = buildPalletWrap(holder, mats, rng, layers);
    else info = buildEmptyPallets(holder, mats, rng, layers);

    shadowAll(R);

    // Joint tinggi angkat (untuk skenario forklift / crane memindahkan tumpukan)
    a.addJoint('liftHeight', {
      label: 'Tinggi angkat muatan',
      obj: holder,
      type: 'pos',
      axis: 'y',
      min: 0,
      max: 1.8,
      value: 0,
      unit: 'm',
    });

    // Socket bertipe (selaras pengetahuan/model-domain.md)
    a.addSocket('groundBase', R, 0, 0, 0, { type: 'ground_pad' });
    a.addSocket('forkEntry', holder, 0, 0.075, info.depthZ * 0.5, { type: 'pallet_mount' });
    a.addSocket('liftPoint', holder, 0, info.totalH, 0, { type: 'pallet_mount' });

    const span = Math.max(info.widthX, info.depthZ, info.totalH);
    a.views = {
      'Tiga-perempat depan': { cam: [span * 0.85, Math.max(1.4, info.totalH * 1.15), span * 0.95], target: [0, info.totalH * 0.45, 0] },
      'Tampak ujung & detail': { cam: [info.widthX * 0.72 + 1.1, info.totalH * 0.6, 0.9], target: [0, info.totalH * 0.45, 0] },
      'Tampak atas': { cam: [0, span * 1.25 + 1.0, 0.01], target: [0, 0, 0] },
    };

    // Siklus demo: angkat halus lalu turunkan kembali tepat ke y = 0
    a.demoDuration = 6;
    a.demo = (t) => {
      const u = ((t % 1) + 1) % 1;
      let h = 0;
      if (u < 0.25) h = smooth(u / 0.25) * 0.45;
      else if (u < 0.65) h = 0.45;
      else if (u < 0.90) h = (1 - smooth((u - 0.65) / 0.25)) * 0.45;
      a.set('liftHeight', h);
    };

    return a;
  },
};
