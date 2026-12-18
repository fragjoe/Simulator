// Lapis Penghijauan (TR) & Dekorasi/Perlengkapan Pelabuhan (PD) — seluruhnya instanced kecuali Tiang Bendera berkibar.
// Patuh pengetahuan/standar-jalan-trotoar.md:
//   - Dek trotoar = Y_SW (3,700 m), mundur >= 0,45 m dari kanstin (tengah dek ~1,05 m dari tepi aspal).
//   - Pelat beton / plasa / apron dermaga = Y_DECK (3,500 m).
//   - Bebas jembatan timbang, ATRET, Receiving Pit, loading dock, & rel crane.
import * as THREE from 'three';
import portVegetation from '../assets/properti/port-vegetation/index.js';
import portDecor from '../assets/properti/port-decor/index.js';
import { Y_DECK } from './layout.js';
import { createInstancedFromAsset } from './optimasi.js';

const Y_SW = Y_DECK + 0.20; // 3,700 m — permukaan dek trotoar

function addInstancedGroup(group, assets, key, proto, transforms, { castShadow = true } = {}) {
  if (!transforms.length) return;
  const batch = createInstancedFromAsset(proto, transforms, `inst:${key}`, { castShadow });
  group.add(batch.group);
  assets[key] = { root: batch.group, instanceCount: transforms.length, dispose: () => batch.dispose() };
}

export function buildDekorasi(assets) {
  const group = new THREE.Group();
  group.name = 'dunia:dekorasi';

  // =========================================================================
  // 1. PENGHIJAUAN JALAN, GERBANG, PAGAR & KANTOR (TR — 6 Spesies)
  // =========================================================================

  // A. Palem Raja — Boulevard masuk 6 lajur gerbang GH_main (X=-32,6 & X=-3,4)
  const palmProto = portVegetation.create(portVegetation.presets['Palem Raja (Boulevard Gerbang)']);
  const palmTfs = [];
  for (const z of [-211, -203, -195]) {
    palmTfs.push({ x: -32.6, y: Y_SW, z, rotY: 0.3 + z * 0.05 });
    palmTfs.push({ x: -3.4,  y: Y_SW, z, rotY: 1.7 - z * 0.04 });
  }
  addInstancedGroup(group, assets, 'TR_palms', palmProto, palmTfs);

  // B. Tabebuya Kuning — Area Kantor & Pulau Kendali (OB_control, CB_main, VT_main, loop timur)
  const tabeProto = portVegetation.create(portVegetation.presets['Tabebuya Kuning (Depan Kantor)']);
  const tabeTfs = [
    // Trotoar sisi barat koridor X=-152 (X=-157,45), bebas bukaan parkir OB_control (-110..-68)
    { x: -157.45, y: Y_SW, z: -123.0, rotY: 0.4 },
    { x: -157.45, y: Y_SW, z: -115.0, rotY: 1.9 },
    { x: -157.45, y: Y_SW, z: -63.0,  rotY: 2.7 },
    { x: -157.45, y: Y_SW, z: -55.0,  rotY: 0.8 },
    { x: -157.45, y: Y_SW, z: -39.0,  rotY: 3.5 },
    // Trotoar utara loop putar balik timur (Z=-128,55)
    { x: -186.0,  y: Y_SW, z: -128.55, rotY: 1.1 },
    { x: -174.0,  y: Y_SW, z: -128.55, rotY: 2.4 },
    { x: -163.0,  y: Y_SW, z: -128.55, rotY: 0.2 },
  ];
  addInstancedGroup(group, assets, 'TR_tabebuya', tabeProto, tabeTfs);

  // C. Semak Pucuk Merah (Bak Taman) — bingkai depan CB_main & plasa dalam GH_main
  const shrubProto = portVegetation.create(portVegetation.presets['Semak Pucuk Merah (Bak Taman)']);
  const shrubTfs = [
    { x: -158.8, y: Y_DECK, z: -52.5,  rotY: Math.PI * 0.5 },
    { x: -158.8, y: Y_DECK, z: -41.5,  rotY: Math.PI * 0.5 },
    { x: -34.2,  y: Y_DECK, z: -174.5, rotY: 0 },
    { x: -1.8,   y: Y_DECK, z: -174.5, rotY: 0 },
  ];
  addInstancedGroup(group, assets, 'TR_shrubs', shrubProto, shrubTfs);

  // D. Trembesi Peneduh — sabuk hijau tepi timur di belakang OB_control & CB_main
  const rainTreeProto = portVegetation.create(portVegetation.presets['Trembesi Peneduh (Parkiran)']);
  const rainTreeTfs = [
    { x: -204.5, y: Y_DECK, z: -118.0, rotY: 0.5 },
    { x: -204.5, y: Y_DECK, z: -96.0,  rotY: 2.1 },
    { x: -204.5, y: Y_DECK, z: -74.0,  rotY: 3.8 },
    { x: -204.5, y: Y_DECK, z: -52.0,  rotY: 1.4 },
  ];
  addInstancedGroup(group, assets, 'TR_trembesi', rainTreeProto, rainTreeTfs);

  // E. Ketapang Kencana — koridor trotoar selatan, pulau median Z=-143, & pulau loop timur
  const ketapangProto = portVegetation.create(portVegetation.presets['Ketapang Kencana (Trotoar)']);
  const ketapangTfs = [];
  // Trotoar selatan Z=-152 (Z=-157,45, bebas W_out @ X=+38)
  for (const x of [76, 108, 140, 172, 204, 236]) {
    ketapangTfs.push({ x, y: Y_SW, z: -157.45, rotY: (x * 0.13) % 6.28 });
  }
  // Trotoar selatan Z=-166 (Z=-171,45, bebas W_in_2 @ X=-118)
  for (const x of [-82, -62, -42]) {
    ketapangTfs.push({ x, y: Y_SW, z: -171.45, rotY: (x * 0.17 + 1) % 6.28 });
  }
  // Pulau median tengah antara Z=-134 & Z=-152 (Z=-143,0, bebas W_in/W_out & jalan tembus X=-18)
  for (const x of [-82, -56, -34, 6, 76, 118, 152, 186, 220]) {
    ketapangTfs.push({ x, y: Y_DECK, z: -143.0, rotY: (x * 0.11 + 0.7) % 6.28 });
  }
  // Pulau dalam loop timur (Z=-150,0)
  ketapangTfs.push({ x: -186.0, y: Y_DECK, z: -150.0, rotY: 0.9 });
  ketapangTfs.push({ x: -170.0, y: Y_DECK, z: -150.0, rotY: 2.6 });
  addInstancedGroup(group, assets, 'TR_ketapang', ketapangProto, ketapangTfs);

  // F. Glodokan Tiang — barisan rapi di sepanjang pagar keliling selatan Z=-182 (di dalam pagar Z=-179,5)
  const glodokanProto = portVegetation.create(portVegetation.presets['Glodokan Tiang (Pagar & Jalan)']);
  const glodokanTfs = [];
  for (let x = -200; x <= -42; x += 16) {
    glodokanTfs.push({ x, y: Y_DECK, z: -179.5, rotY: (x * 0.09) % 6.28 });
  }
  for (let x = 10; x <= 250; x += 16) {
    glodokanTfs.push({ x, y: Y_DECK, z: -179.5, rotY: (x * 0.09 + 1.2) % 6.28 });
  }
  addInstancedGroup(group, assets, 'TR_glodokan', glodokanProto, glodokanTfs);

  // =========================================================================
  // 2. DEKORASI & PERLENGKAPAN PELABUHAN (PD — 4 Kategori)
  // =========================================================================

  // 2A. Lampu Jalan LED 1 Lengan (lengan ke +Z lokal) di trotoar koridor utama
  const lamp1Proto = portDecor.create({
    itemType: '2 · Lampu Jalan LED',
    subStyle: 'Varian A (Utama)',
    count: 1,
    colorScheme: 'Standar Lapangan',
    crashGuard: false,
  });
  const lamp1Tfs = [
    // Boulevard gerbang 6 lajur
    { x: -32.6, y: Y_SW, z: -207.0, rotY: Math.PI * 0.5 },
    { x: -32.6, y: Y_SW, z: -192.0, rotY: Math.PI * 0.5 },
    { x: -3.4,  y: Y_SW, z: -207.0, rotY: -Math.PI * 0.5 },
    { x: -3.4,  y: Y_SW, z: -192.0, rotY: -Math.PI * 0.5 },
    // Koridor Selatan Z=-157,45 (lengan ke Utara +Z)
    ...[92, 124, 156, 188, 220].map((x) => ({ x, y: Y_SW, z: -157.45, rotY: 0 })),
    // Koridor Selatan Z=-171,45 (lengan ke Utara +Z)
    ...[-180, -162, -72, -52].map((x) => ({ x, y: Y_SW, z: -171.45, rotY: 0 })),
    // Koridor Timur X=-157,45 (lengan ke +X) & X=-146,55 (lengan ke -X)
    { x: -157.45, y: Y_SW, z: -119.0, rotY: Math.PI * 0.5 },
    { x: -157.45, y: Y_SW, z: -59.0,  rotY: Math.PI * 0.5 },
    { x: -157.45, y: Y_SW, z: -36.0,  rotY: Math.PI * 0.5 },
    { x: -146.55, y: Y_SW, z: -92.0,  rotY: -Math.PI * 0.5 },
    { x: -146.55, y: Y_SW, z: -64.0,  rotY: -Math.PI * 0.5 },
    // Koridor Pulang X=+90,55 (lengan ke +X) & X=+101,45 (lengan ke -X)
    { x: 90.55,  y: Y_SW, z: -90.0,  rotY: Math.PI * 0.5 },
    { x: 90.55,  y: Y_SW, z: -62.0,  rotY: Math.PI * 0.5 },
    { x: 101.45, y: Y_SW, z: -120.0, rotY: -Math.PI * 0.5 },
    { x: 101.45, y: Y_SW, z: -88.0,  rotY: -Math.PI * 0.5 },
    { x: 101.45, y: Y_SW, z: -60.0,  rotY: -Math.PI * 0.5 },
    // Koridor Utara Z=-40,75 menghadap Selatan (-Z)
    ...[-126, -86, -46, -6, 34, 74].map((x) => ({ x, y: Y_SW, z: -40.75, rotY: Math.PI })),
    // Sisi selatan akses Dermaga Barat F_WEST_PIER (Z=-38,7, lengan ke +Z)
    ...[146, 182, 214].map((x) => ({ x, y: Y_SW, z: -38.7, rotY: 0 })),
  ];
  addInstancedGroup(group, assets, 'PD_streetlights', lamp1Proto, lamp1Tfs, { castShadow: false });

  // 2B. Lampu Jalan LED 2 Lengan (median tengah Z=-143,0 — rotY=90° agar lengan ke ±Z)
  const lamp2Proto = portDecor.create(portDecor.presets['2. Lampu Jalan LED (2 Lengan)']);
  const lamp2Tfs = [-128, -68, -42, 16, 68, 134, 168, 202, 234].map((x) => ({
    x, y: Y_DECK, z: -143.0, rotY: Math.PI * 0.5,
  }));
  addInstancedGroup(group, assets, 'PD_streetlights_double', lamp2Proto, lamp2Tfs, { castShadow: false });

  // 2C. Plang Petunjuk Zona & Cermin Tikungan Cembung
  const signZoneProto = portDecor.create(portDecor.presets['2. Plang Petunjuk Zona Pelabuhan']);
  addInstancedGroup(group, assets, 'PD_zoneSigns', signZoneProto, [
    { x: -33.6, y: Y_SW, z: -190.5, rotY: Math.PI },
    { x: -2.4,  y: Y_SW, z: -190.5, rotY: Math.PI },
  ]);

  const mirrorProto = portDecor.create(portDecor.presets['2. Cermin Tikungan Cembung']);
  addInstancedGroup(group, assets, 'PD_convexMirrors', mirrorProto, [
    { x: -146.5, y: Y_SW, z: -128.5, rotY: Math.PI * 0.25 },
    { x: -146.5, y: Y_SW, z: -51.3,  rotY: -Math.PI * 0.25 },
    { x: 90.5,   y: Y_SW, z: -128.5, rotY: -Math.PI * 0.25 },
    { x: 129.2,  y: Y_SW, z: -38.7,  rotY: Math.PI * 0.75 },
  ], { castShadow: false });

  // 2D. Water Barrier Merah-Putih di sisi luar gerbang
  const barrierProto = portDecor.create({
    itemType: '1 · Water / Jersey Barrier',
    subStyle: 'Varian A (Utama)',
    count: 3,
    spacing: 1.4,
    crashGuard: false,
  });
  addInstancedGroup(group, assets, 'PD_barriers', barrierProto, [
    { x: -34.0, y: Y_DECK, z: -186.0, rotY: Math.PI * 0.5 },
    { x: -2.0,  y: Y_DECK, z: -186.0, rotY: Math.PI * 0.5 },
  ], { castShadow: false });

  // 2E. Pos Pelampung Dermaga (Lifebuoy) sepanjang tepi Dermaga Utama & Dermaga Barat
  const lifebuoyProto = portDecor.create({
    itemType: '3 · Pos Pelampung Dermaga (Lifebuoy)',
    subStyle: 'Varian A (Utama)',
    count: 1,
    crashGuard: false,
  });
  const lifebuoyTfs = [
    // Dermaga Utama (Z=-1,35, antara coping Z=0 & rel laut Z=-3,5)
    ...[-180, -135, -90, -45, 0, 45, 90, 135, 180].map((x) => ({ x, y: Y_DECK, z: -1.35, rotY: Math.PI })),
    // Dermaga Barat Peron Timur (X=+211,2, antara coping 210 & rel 213,5)
    ...[40, 100, 160, 220, 270].map((z) => ({ x: 211.2, y: Y_DECK, z, rotY: Math.PI * 0.5 })),
    // Dermaga Barat Sisi Luar (X=+263,8, antara coping 265 & rel 261,5)
    ...[40, 100, 160, 220, 270].map((z) => ({ x: 263.8, y: Y_DECK, z, rotY: -Math.PI * 0.5 })),
  ];
  addInstancedGroup(group, assets, 'PD_lifebuoys', lifebuoyProto, lifebuoyTfs, { castShadow: false });

  // 2F. Hidran & Lemari Selang Pemadam + Kotak Spill Kit & APAR
  const hydrantProto = portDecor.create({
    itemType: '3 · Hidran & Lemari Selang Pemadam',
    subStyle: 'Varian A (Utama)',
    count: 1,
    crashGuard: true,
  });
  addInstancedGroup(group, assets, 'PD_hydrants', hydrantProto, [
    { x: 89.2,   y: Y_DECK, z: -58.0,  rotY: Math.PI * 0.5 },
    { x: -91.5,  y: Y_DECK, z: -54.0,  rotY: 0 },
    { x: -144.5, y: Y_DECK, z: -66.0,  rotY: -Math.PI * 0.5 },
    { x: 133.0,  y: Y_DECK, z: -55.0,  rotY: -Math.PI * 0.5 },
    { x: 158.0,  y: Y_DECK, z: -112.0, rotY: Math.PI },
    { x: -158.5, y: Y_DECK, z: -38.0,  rotY: Math.PI * 0.5 },
  ], { castShadow: false });

  const spillProto = portDecor.create({
    itemType: '3 · Kotak Spill Kit & Tiang APAR',
    subStyle: 'Varian A (Utama)',
    count: 1,
    crashGuard: false,
  });
  addInstancedGroup(group, assets, 'PD_spillKits', spillProto, [
    { x: -118.0, y: Y_DECK, z: -145.5, rotY: Math.PI },
    { x: 38.0,   y: Y_DECK, z: -145.5, rotY: Math.PI },
    { x: 165.0,  y: Y_DECK, z: -120.5, rotY: Math.PI },
    { x: -129.0, y: Y_DECK, z: -92.0,  rotY: 0 },
  ], { castShadow: false });

  // 2G. Plang Titik Kumpul & Papan K3/APD
  const safetyBoardProto = portDecor.create({
    itemType: '3 · Plang Titik Kumpul & Papan K3',
    subStyle: 'Varian A (Utama)',
    count: 1,
    crashGuard: false,
  });
  addInstancedGroup(group, assets, 'PD_safetyBoards', safetyBoardProto, [
    { x: -34.5,  y: Y_DECK, z: -177.5, rotY: 0 },
    { x: -1.5,   y: Y_DECK, z: -177.5, rotY: 0 },
    { x: -158.8, y: Y_DECK, z: -62.0,  rotY: Math.PI * 0.5 },
    { x: 101.8,  y: Y_DECK, z: -62.0,  rotY: -Math.PI * 0.5 },
  ], { castShadow: false });

  // 2H. Shelter Pekerja, Tempat Sampah Pilah, & Gardu Trafo Listrik
  const shelterProto = portDecor.create({
    itemType: '4 · Shelter / Halte Tunggu Pekerja',
    subStyle: 'Varian A (Utama)',
    count: 1,
    crashGuard: false,
  });
  addInstancedGroup(group, assets, 'PD_shelters', shelterProto, [
    { x: -158.0, y: Y_SW, z: -119.5, rotY: Math.PI * 0.5 },
    { x: 90.3,   y: Y_SW, z: -76.0,  rotY: Math.PI * 0.5 },
  ]);

  const wasteProto = portDecor.create({
    itemType: '4 · Tempat Sampah Pilah & Dumpster',
    subStyle: 'Varian A (Utama)',
    count: 1,
    crashGuard: false,
  });
  addInstancedGroup(group, assets, 'PD_wasteBins', wasteProto, [
    { x: -157.8, y: Y_SW, z: -46.5,  rotY: Math.PI * 0.5 },
    { x: -157.8, y: Y_SW, z: -113.0, rotY: Math.PI * 0.5 },
    { x: -3.2,   y: Y_SW, z: -172.0, rotY: -Math.PI * 0.5 },
    { x: 90.4,   y: Y_SW, z: -80.5,  rotY: Math.PI * 0.5 },
  ], { castShadow: false });

  const powerBoxProto = portDecor.create({
    itemType: '4 · Gardu / Panel Listrik Luar',
    subStyle: 'Varian A (Utama)',
    count: 1,
    crashGuard: true,
  });
  addInstancedGroup(group, assets, 'PD_powerBoxes', powerBoxProto, [
    { x: -176.0, y: Y_DECK, z: -55.0,  rotY: Math.PI * 0.5 },
    { x: 104.5,  y: Y_DECK, z: -125.0, rotY: -Math.PI * 0.5 },
    { x: -141.0, y: Y_DECK, z: -122.0, rotY: 0 },
  ]);

  // 2I. Tiang Bendera Plasa (3 Tiang Berkibar — live asset agar animasi bendera halus di update())
  const flagpole = portDecor.create({
    itemType: '4 · Tiang Bendera Plasa',
    subStyle: 'Varian A (Utama)',
    count: 3,
    spacing: 2.2,
    crashGuard: false,
  });
  flagpole.root.position.set(-159.0, Y_DECK, -58.0);
  flagpole.root.rotation.y = Math.PI * 0.5;
  group.add(flagpole.root);
  assets.PD_flagpole = flagpole;

  return {
    group,
    update(t) {
      flagpole.set?.('windPhase', (t * 0.35) % 1);
    },
    dispose() {
      // Semua dispose ditangani lewat assets[k].dispose() di createDryBulkWorld()
    },
  };
}
