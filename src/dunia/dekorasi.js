// Lapis Penghijauan (TR) & Dekorasi/Perlengkapan Pelabuhan (PD) — seluruhnya instanced kecuali Tiang Bendera berkibar.
// Aturan penempatan (patuh arahan user & pengetahuan/standar-jalan-trotoar.md):
//   - Trotoar 100% bebas halangan: TIDAK ADA properti (pohon, halte, lampu, rambu, tong sampah, dll.) di atas dek trotoar.
//   - Seluruh properti menapak di pelat beton daratan Y_DECK (3,500 m) di belakang tepi luar trotoar (edging) / pulau median.
//   - Bebas jembatan timbang, ATRET, Receiving Pit, loading dock, rel crane, jalan aspal, & bangunan utama.
import * as THREE from 'three';
import portVegetation from '../assets/properti/port-vegetation/index.js';
import { getVegetationMaterials, LeafBatcher, taperedTube } from '../assets/properti/port-vegetation/materials.js';
import portDecor from '../assets/properti/port-decor/index.js';
import { BEVEL_PRESET, rbox, cyl, at, nm } from '../core/helpers.js';
import { createRng } from '../core/rng.js';
import { Y_DECK } from './layout.js';
import { createInstancedFromAsset } from './optimasi.js';
import { buildPortMonument } from './monumen-gerbang.js';

// Prototipe semak pangkas daun sprig alpha-cutout asli (LeafBatcher standar TR, R-FORM-01 — 0 gumpalan low-poly!).
function createSprigHedgeProto({ len = 2.2, width = 0.86, height = 0.72, tone = 'Pucuk Merah', seed = 920 } = {}) {
  const root = new THREE.Group();
  root.name = 'sprigHedgeProto';
  const rng = createRng(seed);
  const mats = getVegetationMaterials(tone);
  const hasAccent = tone === 'Pucuk Merah';
  const lb = new LeafBatcher();

  const clusters = Math.max(2, Math.round(len / 0.68));
  const rx = Math.max(0.24, Math.min(width * 0.50, (len / clusters) * 0.62));
  const rz = width * 0.44;

  for (let i = 0; i < clusters; i++) {
    const f = clusters > 1 ? i / (clusters - 1) - 0.5 : 0;
    const cx = f * Math.max(0, len - rx * 1.45);
    const localH = height * (0.92 + rng() * 0.14);

    // 3 ranting pangkal kayu menancap ke tanah
    for (let st = 0; st < 3; st++) {
      const a = (st / 3) * Math.PI * 2 + rng() * 0.6;
      const ox = cx + Math.cos(a) * rx * 0.22;
      const oz = Math.sin(a) * rz * 0.22;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(ox, 0.0, oz),
        new THREE.Vector3(ox + Math.cos(a) * 0.04, localH * 0.36, oz + Math.sin(a) * 0.04),
      ]);
      root.add(nm('hedgeStem', taperedTube(curve, 0.020, 0.011, mats.bark, { tubularSeg: 3, radialSeg: 6 })));
    }

    lb.addSprigCluster(
      mats.leafDeep, 'hedgeLeafDeep',
      new THREE.Vector3(cx, localH * 0.28, 0),
      rx * 0.96, localH * 0.36, rz * 0.96, rng,
      { cards: 7, mode: 'bush', minY: 0.03 },
    );
    lb.addSprigCluster(
      mats.leafMid, 'hedgeLeafMid',
      new THREE.Vector3(cx, localH * 0.54, 0),
      rx * 0.92, localH * 0.36, rz * 0.90, rng,
      { cards: 7, mode: 'bush', minY: 0.05 },
    );
    lb.addSprigCluster(
      hasAccent ? mats.leafBright : mats.leafMid, 'hedgeLeafTop',
      new THREE.Vector3(cx, localH * 0.78, 0),
      rx * 0.74, localH * 0.28, rz * 0.72, rng,
      { cards: 5, mode: 'bush', minY: 0.08 },
    );
    lb.addSprigCluster(
      hasAccent ? mats.leafAccent : mats.leafBright, 'hedgeLeafShoot',
      new THREE.Vector3(cx, localH * 0.92, 0),
      rx * 0.54, localH * 0.22, rz * 0.52, rng,
      { cards: 4, mode: 'bush', minY: 0.12 },
    );
  }
  lb.flushTo(root);

  return {
    root,
    dispose() {
      root.traverse((o) => { if (o.isMesh && o.geometry) o.geometry.dispose(); });
    },
  };
}

// Prototipe rambu penunjuk lajur jembatan timbang (ramping 0,90 m, pas di dalam median koral 1,36 m, 2 sisi bebas cermin).
function createWeighLaneSignProto() {
  const root = new THREE.Group();
  root.name = 'weighLaneSignProto';
  const postMat = new THREE.MeshStandardMaterial({ color: 0xbac0c7, roughness: 0.45, metalness: 0.75 });
  const baseMat = new THREE.MeshStandardMaterial({ color: 0x333a42, roughness: 0.55, metalness: 0.55 });
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x1d4f82, roughness: 0.48, metalness: 0.20 });

  root.add(nm('signFoot', at(rbox(0.28, 0.05, 0.28, baseMat, BEVEL_PRESET.plate), 0, 0.025, 0)));
  root.add(nm('signPole', at(cyl(0.036, 0.042, 2.55, postMat), 0, 1.30, 0)));
  root.add(nm('signBoard', at(rbox(0.90, 0.64, 0.045, frameMat, BEVEL_PRESET.plate), 0, 2.26, 0)));

  const disposables = [postMat, baseMat, frameMat];
  if (typeof document !== 'undefined') {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 360;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#1b4a7a';
    ctx.fillRect(0, 0, 512, 360);
    ctx.strokeStyle = '#e5b832';
    ctx.lineWidth = 14;
    ctx.strokeRect(12, 12, 488, 336);
    ctx.fillStyle = '#e5b832';
    ctx.fillRect(22, 22, 468, 76);
    ctx.fillStyle = '#14202c';
    ctx.font = '800 38px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('LAJUR TIMBANG', 256, 62);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 44px Inter, system-ui, sans-serif';
    ctx.fillText('← W2   |   W1 →', 256, 178);
    ctx.fillStyle = '#f2d06b';
    ctx.font = '700 32px Inter, system-ui, sans-serif';
    ctx.fillText('ANTRIAN TRUK · MAX 10', 256, 282);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    const faceMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.52, metalness: 0.05 });
    const faceGeo = new THREE.PlaneGeometry(0.84, 0.58);
    disposables.push(tex, faceMat, faceGeo);

    const front = new THREE.Mesh(faceGeo, faceMat);
    front.position.set(0, 2.26, 0.025);
    const back = new THREE.Mesh(faceGeo, faceMat);
    back.position.set(0, 2.26, -0.025);
    back.rotation.y = Math.PI;
    root.add(nm('signFaceF', front), nm('signFaceB', back));
  }

  return {
    root,
    dispose() {
      root.traverse((o) => { if (o.isMesh && o.geometry) o.geometry.dispose(); });
      for (const d of disposables) d.dispose?.();
    },
  };
}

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
  // 1. PENGHIJAUAN JALAN, GERBANG, PAGAR & KANTOR (TR — 6 Spesies, 100% di Y_DECK luar trotoar)
  // =========================================================================

  // A. Palem Raja — di luar trotoar boulevard masuk 6 lajur gerbang GH_main (trotoar berakhir di X=-33,52 & X=-2,48)
  const palmProto = portVegetation.create(portVegetation.presets['Palem Raja (Boulevard Gerbang)']);
  const palmTfs = [];
  for (const z of [-211, -203, -195]) {
    palmTfs.push({ x: -35.2, y: Y_DECK, z, rotY: 0.3 + z * 0.05 });
    palmTfs.push({ x: -0.8,  y: Y_DECK, z, rotY: 1.7 - z * 0.04 });
  }
  addInstancedGroup(group, assets, 'TR_palms', palmProto, palmTfs);

  // B. Tabebuya Kuning — halaman depan & selatan Kantor OB_control / CB_main / VT_main (di belakang trotoar)
  const tabeProto = portVegetation.create(portVegetation.presets['Tabebuya Kuning (Depan Kantor)']);
  const tabeTfs = [
    // Bingkai taman plasa tiang bendera antara OB_control (maxZ=-66,49) & CB_main (minZ=-55,10)
    { x: -164.5, y: Y_DECK, z: -63.5, rotY: 0.4 },
    { x: -164.5, y: Y_DECK, z: -57.5, rotY: 1.9 },
    // Sisi utara Menara VTS (VT_main maxZ=-28,06, bebas trotoar & jalan)
    { x: -160.5, y: Y_DECK, z: -26.0, rotY: 2.7 },
    // Jalur taman selatan OB_control (antara trotoar loop timur Z=-127,68 & OB_control minZ=-123,60)
    { x: -194.0, y: Y_DECK, z: -125.65, rotY: 0.8 },
    { x: -184.0, y: Y_DECK, z: -125.65, rotY: 1.1 },
    { x: -174.0, y: Y_DECK, z: -125.65, rotY: 2.4 },
    { x: -160.0, y: Y_DECK, z: -125.65, rotY: 0.2 },
    // Sisi barat plasa OB_control / CB_main
    { x: -174.0, y: Y_DECK, z: -61.0, rotY: 3.5 },
  ];
  addInstancedGroup(group, assets, 'TR_tabebuya', tabeProto, tabeTfs);

  // C. Semak Pucuk Merah (Bak Taman) — bingkai depan CB_main & sisi luar plasa dalam GH_main (bebas trotoar)
  const shrubProto = portVegetation.create(portVegetation.presets['Semak Pucuk Merah (Bak Taman)']);
  const shrubTfs = [
    { x: -159.08, y: Y_DECK, z: -52.5,  rotY: Math.PI * 0.5 },
    { x: -159.08, y: Y_DECK, z: -41.5,  rotY: Math.PI * 0.5 },
    { x: -35.2,   y: Y_DECK, z: -174.5, rotY: 0 },
    { x: -0.8,    y: Y_DECK, z: -174.5, rotY: 0 },
    // Pembatas taman antara OB_ops & OB_modular (👤 tata letak user)
    { x: 208.43,  y: 3.70,   z: -159.97, rotY: Math.PI * 0.5 },
    { x: 208.42,  y: 3.70,   z: -164.00, rotY: Math.PI * 0.5 },
    { x: 208.37,  y: 3.70,   z: -168.00, rotY: Math.PI * 0.5 },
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

  // E. Ketapang Kencana — jalur hijau di belakang trotoar selatan, pulau median Z=-143, & pulau loop timur
  const ketapangProto = portVegetation.create(portVegetation.presets['Ketapang Kencana (Trotoar)']);
  const ketapangTfs = [];
  // Belakang trotoar selatan Z=-152 (trotoar berakhir di Z=-158,32, bebas W_out @ X=+38, fasad OB_ops 167,5..204,7, & parkir OB_modular 213,8..234,2)
  for (const x of [76, 108, 140, 161, 241]) {
    ketapangTfs.push({ x, y: Y_DECK, z: -159.8, rotY: (x * 0.13) % 6.28 });
  }
  // Belakang trotoar selatan Z=-166 (trotoar berakhir di Z=-172,32, bebas W_in_2 @ X=-118)
  for (const x of [-82, -62, -42]) {
    ketapangTfs.push({ x, y: Y_DECK, z: -173.8, rotY: (x * 0.17 + 1) % 6.28 });
  }
  // Pulau median tengah antara Z=-134 & Z=-152 (Z=-143,0, bebas trotoar & W_in/W_out & jalan tembus X=-18)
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
    if (x >= 165 && x <= 238) continue; // bebas tapak & tangga luar OB_ops (167,5..204,7) + OB_modular (211,5..234,2)
    glodokanTfs.push({ x, y: Y_DECK, z: -179.5, rotY: (x * 0.09 + 1.2) % 6.28 });
  }
  addInstancedGroup(group, assets, 'TR_glodokan', glodokanProto, glodokanTfs);

  // G. Semak Pangkas Daun Sprig Asli (R-FORM-01) pada Pulau Median Rumput (Z=-143) & Pulau Loop Timur (Z=-150)
  const medianHedgeProto = createSprigHedgeProto({ len: 2.2, width: 0.86, height: 0.72, tone: 'Pucuk Merah', seed: 920 });
  const medianHedgeTfs = [
    // Pulau Median 1 (Timur — di sela pohon Ketapang & lampu 2 lengan, bebas SP_1 @ -144 & spillKit @ -118,-145,5)
    ...[-135, -118, -104, -92, -75, -62, -49, -29].map((x) => ({ x, y: Y_DECK, z: -143.0, rotY: 0 })),
    // Pulau Median 2 (Tengah — bebas Ketapang @ 6/76, lampu @ 16/68, & SP_7 @ 35,-145,5)
    ...[-4, 26, 48, 58, 82].map((x) => ({ x, y: Y_DECK, z: -143.0, rotY: 0 })),
    // Pulau Median 3 (Barat — di sela Ketapang & lampu 2 lengan, bebas SP_8 @ 245,6)
    ...[110, 126, 143, 160, 177, 194, 211, 227].map((x) => ({ x, y: Y_DECK, z: -143.0, rotY: 0 })),
    // Pulau Dalam Loop Timur
    { x: -178.0, y: Y_DECK, z: -144.5, rotY: 0 },
    { x: -178.0, y: Y_DECK, z: -155.5, rotY: 0 },
    { x: -164.0, y: Y_DECK, z: -150.0, rotY: Math.PI * 0.5 },
    { x: -186.0, y: Y_DECK, z: -144.5, rotY: 0 },
  ];
  addInstancedGroup(group, assets, 'TR_medianHedges', medianHedgeProto, medianHedgeTfs, { castShadow: false });

  // H. Semak Pangkas Daun Sprig Ramping pada Jalur Koral Pulau Pemisah Timbang (Z=-159,0, Opsi B!)
  const sepHedgeProto = createSprigHedgeProto({ len: 1.45, width: 0.52, height: 0.54, tone: 'Pucuk Merah', seed: 925 });
  const sepHedgeTfs = [-44, -56, -68, -80].map((x) => ({ x, y: Y_DECK, z: -159.0, rotY: 0 }));
  addInstancedGroup(group, assets, 'TR_sepHedges', sepHedgeProto, sepHedgeTfs, { castShadow: false });

  // =========================================================================
  // 2. DEKORASI & PERLENGKAPAN PELABUHAN (PD — 4 Kategori, 100% di Y_DECK luar trotoar)
  // =========================================================================

  // 2A. Lampu Jalan LED 1 Lengan (lengan menjorok ke arah trotoar & aspal dari tiang di belakang trotoar)
  const lamp1Proto = portDecor.create({
    itemType: '2 · Lampu Jalan LED',
    subStyle: 'Varian A (Utama)',
    count: 1,
    colorScheme: 'Standar Lapangan',
    crashGuard: false,
  });
  const lamp1Tfs = [
    // Belakang trotoar boulevard gerbang 6 lajur (X=-33,52 & X=-2,48)
    { x: -34.1, y: Y_DECK, z: -207.0, rotY: Math.PI * 0.5 },
    { x: -34.1, y: Y_DECK, z: -192.0, rotY: Math.PI * 0.5 },
    { x: -1.9,  y: Y_DECK, z: -207.0, rotY: -Math.PI * 0.5 },
    { x: -1.9,  y: Y_DECK, z: -192.0, rotY: -Math.PI * 0.5 },
    // Belakang trotoar Koridor Selatan Z=-152 (Z=-158,32, lengan ke Utara +Z; bebas fasad OB_ops & mulut parkir OB_modular)
    ...[92, 124, 156, 166, 236].map((x) => ({ x, y: Y_DECK, z: -158.9, rotY: 0 })),
    // Belakang trotoar Koridor Selatan Z=-166 (Z=-172,32, lengan ke Utara +Z)
    ...[-180, -162, -72, -52].map((x) => ({ x, y: Y_DECK, z: -172.9, rotY: 0 })),
    // Belakang trotoar Koridor Timur X=-152 sisi kanan layar (X=-158,32) & kiri layar (X=-145,68)
    { x: -158.85, y: Y_DECK, z: -119.0, rotY: Math.PI * 0.5 },
    { x: -158.9,  y: Y_DECK, z: -59.0,  rotY: Math.PI * 0.5 },
    { x: -158.9,  y: Y_DECK, z: -44.5,  rotY: Math.PI * 0.5 },
    { x: -145.1,  y: Y_DECK, z: -92.0,  rotY: -Math.PI * 0.5 },
    { x: -145.1,  y: Y_DECK, z: -64.0,  rotY: -Math.PI * 0.5 },
    // Belakang trotoar Koridor Pulang X=+96 sisi kanan layar (X=89,68) & kiri layar (X=102,32)
    { x: 89.1,  y: Y_DECK, z: -90.0,  rotY: Math.PI * 0.5 },
    { x: 89.1,  y: Y_DECK, z: -62.0,  rotY: Math.PI * 0.5 },
    { x: 102.9, y: Y_DECK, z: -120.0, rotY: -Math.PI * 0.5 },
    { x: 102.9, y: Y_DECK, z: -88.0,  rotY: -Math.PI * 0.5 },
    { x: 102.9, y: Y_DECK, z: -60.0,  rotY: -Math.PI * 0.5 },
    // Belakang trotoar Koridor Utara Z=-46 (Z=-39,88, lengan ke Selatan -Z)
    ...[-126, -86, -46, -6, 34, 74].map((x) => ({ x, y: Y_DECK, z: -39.3, rotY: Math.PI })),
    // Belakang trotoar selatan akses Dermaga Barat F_WEST_PIER (Z=-39,42, bebas S_warehouse maxX=167,56)
    ...[176, 198, 220].map((x) => ({ x, y: Y_DECK, z: -40.0, rotY: 0 })),
  ];
  addInstancedGroup(group, assets, 'PD_streetlights', lamp1Proto, lamp1Tfs, { castShadow: false });

  // 2B. Lampu Jalan LED 2 Lengan (median tengah Z=-143,0 — rotY=90° agar lengan ke ±Z)
  const lamp2Proto = portDecor.create(portDecor.presets['2. Lampu Jalan LED (2 Lengan)']);
  const lamp2Tfs = [-128, -68, -42, 16, 68, 134, 168, 202, 234].map((x) => ({
    x, y: Y_DECK, z: -143.0, rotY: Math.PI * 0.5,
  }));
  addInstancedGroup(group, assets, 'PD_streetlights_double', lamp2Proto, lamp2Tfs, { castShadow: false });

  // 2C. Plang Petunjuk Zona & Cermin Tikungan Cembung (di belakang trotoar & bebas fillet persimpangan)
  const signZoneProto = portDecor.create(portDecor.presets['2. Plang Petunjuk Zona Pelabuhan']);
  addInstancedGroup(group, assets, 'PD_zoneSigns', signZoneProto, [
    { x: -34.8, y: Y_DECK, z: -190.5, rotY: Math.PI },
    { x: -1.2,  y: Y_DECK, z: -190.5, rotY: Math.PI },
  ]);

  const mirrorProto = portDecor.create(portDecor.presets['2. Cermin Tikungan Cembung']);
  addInstancedGroup(group, assets, 'PD_convexMirrors', mirrorProto, [
    { x: -144.2, y: Y_DECK, z: -126.2, rotY: Math.PI * 0.25 },
    { x: -143.6, y: Y_DECK, z: -54.2,  rotY: -Math.PI * 0.25 },
    { x: 89.0,   y: Y_DECK, z: -127.0, rotY: -Math.PI * 0.25 },
    { x: 129.5,  y: Y_DECK, z: -40.0,  rotY: Math.PI * 0.75 },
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

  // 2F. Hidran & Lemari Selang Pemadam + Kotak Spill Kit & APAR (bebas trotoar & bangunan)
  const hydrantProto = portDecor.create({
    itemType: '3 · Hidran & Lemari Selang Pemadam',
    subStyle: 'Varian A (Utama)',
    count: 1,
    crashGuard: true,
  });
  addInstancedGroup(group, assets, 'PD_hydrants', hydrantProto, [
    { x: 88.8,   y: Y_DECK, z: -58.0,  rotY: Math.PI * 0.5 },
    { x: -92.4,  y: Y_DECK, z: -54.0,  rotY: 0 },
    { x: -144.5, y: Y_DECK, z: -66.0,  rotY: -Math.PI * 0.5 },
    { x: 133.0,  y: Y_DECK, z: -55.0,  rotY: -Math.PI * 0.5 },
    { x: 158.0,  y: Y_DECK, z: -112.0, rotY: Math.PI },
    { x: -158.0, y: Y_DECK, z: -32.0,  rotY: Math.PI * 0.5 },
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

  // 2G. Plang Titik Kumpul & Papan K3/APD (bebas trotoar)
  const safetyBoardProto = portDecor.create({
    itemType: '3 · Plang Titik Kumpul & Papan K3',
    subStyle: 'Varian A (Utama)',
    count: 1,
    crashGuard: false,
  });
  addInstancedGroup(group, assets, 'PD_safetyBoards', safetyBoardProto, [
    { x: -34.5,  y: Y_DECK, z: -177.5, rotY: 0 },
    { x: -1.5,   y: Y_DECK, z: -177.5, rotY: 0 },
    { x: -159.2, y: Y_DECK, z: -62.0,  rotY: Math.PI * 0.5 },
    { x: 103.0,  y: Y_DECK, z: -62.0,  rotY: -Math.PI * 0.5 },
  ], { castShadow: false });

  // 2H. Shelter / Halte Pekerja, Tempat Sampah Pilah, & Gardu Trafo Listrik (100% di belakang trotoar)
  const shelterProto = portDecor.create({
    itemType: '4 · Shelter / Halte Tunggu Pekerja',
    subStyle: 'Varian A (Utama)',
    count: 1,
    crashGuard: false,
  });
  addInstancedGroup(group, assets, 'PD_shelters', shelterProto, [
    // Halaman selatan OB_control menghadap trotoar loop shuttle timur (bebas Z=-127,68 & OB_control -123,60)
    { x: -168.0, y: Y_DECK, z: -125.8, rotY: Math.PI },
    // Sisi timur WH_transit di belakang trotoar X=89,68 (bebas WH_transit maxX=86,94)
    { x: 88.25,  y: Y_DECK, z: -76.0,  rotY: Math.PI * 0.5 },
  ]);

  const wasteProto = portDecor.create({
    itemType: '4 · Tempat Sampah Pilah & Dumpster',
    subStyle: 'Varian A (Utama)',
    count: 1,
    crashGuard: false,
  });
  addInstancedGroup(group, assets, 'PD_wasteBins', wasteProto, [
    { x: -159.1, y: Y_DECK, z: -46.5,  rotY: Math.PI * 0.5 },
    { x: -163.5, y: Y_DECK, z: -126.4, rotY: Math.PI },
    { x: -1.8,   y: Y_DECK, z: -171.5, rotY: -Math.PI * 0.5 },
    { x: 88.9,   y: Y_DECK, z: -80.5,  rotY: Math.PI * 0.5 },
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

  // 2I. Tiang Bendera Plasa (1 Set = 3 Tiang Berkibar di plasa terbuka antara OB_control & CB_main)
  const flagpole = portDecor.create({
    itemType: '4 · Tiang Bendera Plasa',
    subStyle: 'Varian A (Utama)',
    count: 1,
    spacing: 5.0,
    crashGuard: false,
  });
  flagpole.root.position.set(-161.2, Y_DECK, -60.5);
  flagpole.root.rotation.y = Math.PI * 0.5;
  group.add(flagpole.root);
  assets.PD_flagpole = flagpole;

  // 2J. Monumen Papan Nama Pelabuhan Arsitektural 3D di taman rumput luar pagar gerbang (👤 lingkaran merah user)
  const monument = buildPortMonument();
  monument.root.position.set(16.0, Y_DECK, -197.0);
  monument.root.rotation.y = Math.PI + 0.14; // menghadap Selatan (-Z) sedikit serong ke boulevard masuk (-X)
  group.add(monument.root);
  assets.PD_portMonument = monument;

  // 2J. Pengatur Lalu Lintas & Keselamatan Jalan di Permukaan Aspal (👤 tata letak user)
  // (Barikade A-frame, kerucut & stick cone penutup lajur kiri sebelum W_in/W_in_2 dihapus 👤 §160: timbangan khusus
  //   truk, mobil kecil lewat lajur kiri yang kini bebas — jaringan-lajur.js W_BYPASS_ZONES)

  const roadConeProto = portDecor.create(portDecor.presets['1. Traffic Cone (Baris 4)']);
  addInstancedGroup(group, assets, 'PD_roadCones', roadConeProto, [
    { x: -17.95, y: 3.56, z: -146.22, rotY: 0 },
    { x: -17.92, y: 3.56, z: -139.76, rotY: 0 },
    // 👤 dulu (124,05; rotY 0) melintang menutup jalan 2 arah X=+124 (akses Dermaga Barat patroli) → diputar jadi
    //   pemisah lajur & digeser 0,45 m ke lajur utara-bound (ayunan hidung patroli yang belok-S dari F_WEST_PIER ke J8)
    { x: 123.6, y: 3.56, z: -40.22,  rotY: Math.PI * 0.5 },
  ], { castShadow: false });

  const roadStickConeProto = portDecor.create(portDecor.presets['1. Stick Cone + Rantai (4 Tiang)']);
  addInstancedGroup(group, assets, 'PD_roadStickCones', roadStickConeProto, [
    { x: -17.97, y: 3.56, z: -166.19, rotY: -Math.PI * 0.5 },
    { x: -17.98, y: 3.56, z: -159.82, rotY: -Math.PI * 0.5 },
    { x: -17.98, y: 3.56, z: -172.77, rotY: -Math.PI * 0.5 },
    { x: 170.32, y: 3.56, z: -129.99, rotY: 0 },
    { x: 178.32, y: 3.56, z: -129.99, rotY: 0 },
    { x: 186.32, y: 3.56, z: -129.99, rotY: 0 },
    { x: 211.01, y: 3.56, z: -129.99, rotY: 0 },
    { x: 219.01, y: 3.56, z: -129.99, rotY: 0 },
    { x: 227.01, y: 3.56, z: -129.99, rotY: 0 },
  ], { castShadow: false });

  const roadDrumProto = portDecor.create(portDecor.presets['1. Tong Pembatas + Strobo (3)']);
  addInstancedGroup(group, assets, 'PD_roadDrums', roadDrumProto, [
    { x: 203.94, y: 3.56, z: -129.64, rotY: 0 },
  ], { castShadow: false });

  const roadSpeedBumpProto = portDecor.create(portDecor.presets['2. Polisi Tidur Karet (4 m)']);
  addInstancedGroup(group, assets, 'PD_roadSpeedBumps', roadSpeedBumpProto, [
    { x: 146.71, y: 3.57, z: -131.98, rotY: -Math.PI * 0.5 },
    { x: 146.70, y: 3.57, z: -136.11, rotY: -Math.PI * 0.5 },
  ], { castShadow: false });

  const roadWaterBarrierProto = portDecor.create(portDecor.presets['1. Water Barrier Merah-Putih (4)']);
  addInstancedGroup(group, assets, 'PD_roadWaterBarriers', roadWaterBarrierProto, [
    { x: -18.03, y: 3.56, z: -196.29, rotY: -Math.PI * 0.5 },
    { x: -17.98, y: 3.56, z: -207.48, rotY: -Math.PI * 0.5 },
  ], { castShadow: false });

  // 2K. Patok Pelindung Keselamatan Kuning-Hitam & Rambu Lajur Timbang di Jalur Koral Pemisah & Hidung Median (Opsi B!)
  const medianBollardProto = portDecor.create({
    itemType: '2 · Patok Besi Pelindung (U-Guard)',
    subStyle: 'Varian A (Utama)',
    count: 1,
    colorScheme: 'Kuning-Hitam K3',
    crashGuard: false,
  });
  addInstancedGroup(group, assets, 'PD_medianBollards', medianBollardProto, [
    // Selang-seling rapi dengan semak pendek di jalur koral pemisah timbang (Z=-159,0)
    ...[-34.6, -38.5, -50.0, -62.0, -74.0, -86.0].map((x) => ({ x, y: Y_DECK, z: -159.0, rotY: 0 })),
    // Patok penanda ujung hidung pulau median dekat jalan tembus X=-18
    { x: -26.2, y: Y_DECK, z: -143.0, rotY: 0 },
    { x: -9.8,  y: Y_DECK, z: -143.0, rotY: 0 },
  ], { castShadow: false });

  const weighSignProto = createWeighLaneSignProto();
  addInstancedGroup(group, assets, 'PD_weighLaneSigns', weighSignProto, [
    // Ujung pintu masuk jalur timbang dari plasa gerbang & sebelum dek W_in/W_in_2 (menghadap +X datangnya truk!)
    { x: -36.5, y: Y_DECK, z: -159.0, rotY: Math.PI * 0.5 },
    { x: -89.2, y: Y_DECK, z: -159.0, rotY: Math.PI * 0.5 },
  ], { castShadow: false });

  return {
    group,
    update(t) {
      flagpole.set?.('windPhase', (t * 0.45) % 1);
    },
    dispose() {
      // Semua dispose ditangani lewat assets[k].dispose() di createDryBulkWorld()
    },
  };
}
