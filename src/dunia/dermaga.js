// Lapis 1 — Tambatan Utama 420 m, Dermaga Beton Barat 2 Sisi (290 m, Kiri layar +X), Fender (F), Bollard (B),
// Rel 12 m + Rail Buffer (R), & Alat Dermaga (U, L, G, H1, H2).
import * as THREE from 'three';
import { M } from '../core/materials.js';
import { at, nm } from '../core/helpers.js';
import { createRng } from '../core/rng.js';
import fender from '../assets/tambat/fender/index.js';
import bollard from '../assets/tambat/bollard/index.js';
import railBuffer from '../assets/properti/rail-buffer/index.js';
import shipUnloader from '../assets/alat/ship-unloader/index.js';
import shiploader from '../assets/alat/shiploader/index.js';
import grabCrane from '../assets/alat/grab-crane/index.js';
import ecoHopper from '../assets/alat/eco-hopper/index.js';
import { Y_DECK, SEA_DEPTH, RAIL, WEST_RAIL, WEST_UNLOAD_RAIL, BERTH, EQUIP_POSES } from './layout.js';
import { createInstancedFromAsset } from './optimasi.js';

const box = (w, h, d, mat) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);

// Skala UV tiap sisi BoxGeometry ke ukuran meter nyata agar tekstur beton tidak melar ratusan meter.
function applyBoxWorldUV(geo, w, h, d, tileU, tileV = tileU, { clampSideV = false } = {}) {
  const uv = geo.attributes.uv;
  const scales = [
    [d / tileU, clampSideV ? 1 : h / tileV], // +X
    [d / tileU, clampSideV ? 1 : h / tileV], // -X
    [w / tileU, d / tileV],                  // +Y
    [w / tileU, d / tileV],                  // -Y
    [w / tileU, clampSideV ? 1 : h / tileV], // +Z
    [w / tileU, clampSideV ? 1 : h / tileV], // -Z
  ];
  for (let f = 0; f < 6; f++) {
    const [su, sv] = scales[f];
    for (let k = 0; k < 4; k++) {
      const idx = f * 4 + k;
      uv.setXY(idx, uv.getX(idx) * su, uv.getY(idx) * sv);
    }
  }
  uv.needsUpdate = true;
  return geo;
}

// Helper grid noise deterministik untuk pelapukan lembut beton tanpa pola berulang kaku.
function makeNoiseSampler(seed, gridN) {
  const rng = createRng(seed);
  const g = Array.from({ length: gridN * gridN }, () => rng() - 0.5);
  return (u, v) => {
    const fx = u * gridN;
    const fy = v * gridN;
    const x0 = Math.floor(fx) % gridN;
    const y0 = Math.floor(fy) % gridN;
    const x1 = (x0 + 1) % gridN;
    const y1 = (y0 + 1) % gridN;
    const tx = fx - Math.floor(fx);
    const ty = fy - Math.floor(fy);
    const a = g[y0 * gridN + x0] * (1 - tx) + g[y0 * gridN + x1] * tx;
    const b = g[y1 * gridN + x0] * (1 - tx) + g[y1 * gridN + x1] * tx;
    return a * (1 - ty) + b * ty;
  };
}

// Tekstur apron beton cor maritim organik menerus (28×28 m, 0 garis kotak, variasi cuaca multi-skala & agregat halus).
function createQuayDeckTex({ asBump = false } = {}) {
  if (typeof document === 'undefined') return null;
  const rng = createRng(asBump ? 811 : 810);
  const size = 512;
  const cloud4 = makeNoiseSampler(812, 4);
  const cloud8 = makeNoiseSampler(813, 8);
  const cloud16 = makeNoiseSampler(814, 16);
  const cloud32 = makeNoiseSampler(815, 32);

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const macro = cloud4(u, v) * 9 + cloud8(u, v) * 6;
      const micro = cloud16(u, v) * 5 + cloud32(u, v) * 3.2;
      const grain = (rng() - 0.5) * 8;
      let speck = 0;
      const rSp = rng();
      if (rSp > 0.968) speck = 7 + rng() * 5;
      else if (rSp < 0.032) speck = -(6 + rng() * 4);

      const val = asBump
        ? 128 + micro * 1.4 + grain * 1.0 + speck * 0.65
        : 170 + macro + micro + grain * 0.55 + speck * 0.5;
      const g = Math.max(60, Math.min(236, Math.round(val)));
      const i = (y * size + x) * 4;
      // Rona abu-abu beton maritim dingin-netral
      img.data[i]     = asBump ? g : Math.max(48, g - 3);
      img.data[i + 1] = g;
      img.data[i + 2] = asBump ? g : Math.min(242, g + 4);
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = asBump ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// Tekstur dinding laut dermaga (U=40 m = 4 panel caisson 10 m; V=tinggi penuh -20..+3,15 m dgn zona basah pasang-surut).
function createQuayWallTex({ asRoughness = false } = {}) {
  if (typeof document === 'undefined') return null;
  const rng = createRng(asRoughness ? 821 : 820);
  const w = 512;
  const h = 512;
  const panels = 4; // 10 m per panel caisson pracetak
  const panelPx = w / panels;
  const panelShift = Array.from({ length: panels }, () => (rng() - 0.5) * 10);
  const cloud16 = makeNoiseSampler(822, 16);
  const yTop = Y_DECK - 0.35; // +3,15 m
  const totalH = yTop - SEA_DEPTH; // 23,15 m

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(w, h);

  for (let y = 0; y < h; y++) {
    const vNorm = y / (h - 1);
    const worldY = yTop - vNorm * totalH; // +3,15 di atas -> -20,0 di bawah
    // Faktor zona basah pasang-surut: 1 di bawah Y=+0,25 m, melandai halus ke 0 di Y=+1,35 m
    const wet = Math.max(0, Math.min(1, (1.35 - worldY) / 1.10));
    // Pita lumut/patina garis air tipis tepat di sekitar Y = -0,25..+0,55 m
    const waterline = Math.exp(-Math.pow((worldY - 0.15) / 0.38, 2));

    for (let x = 0; x < w; x++) {
      const u = x / w;
      const px = Math.floor(x / panelPx);
      const lx = x % panelPx;
      const onJoint = lx < 2 || lx === panelPx - 1;
      const n = cloud16(u, vNorm) * 11 + (rng() - 0.5) * 8;
      const i = (y * w + x) * 4;

      if (asRoughness) {
        // Beton kering di atas matte (~0,92 = 235), zona basah pasang-surut lebih licin (~0,44 = 112)
        const rVal = Math.max(85, Math.min(248, Math.round(235 - wet * 120 + n * 0.9)));
        img.data[i] = rVal;
        img.data[i + 1] = rVal;
        img.data[i + 2] = rVal;
        img.data[i + 3] = 255;
      } else {
        let base = 132 + panelShift[px] + n;
        if (onJoint) base -= 26;
        // Penggelapan alami beton basah di zona pasang-surut + sedikit patina maritim tipis di garis air
        const darkWet = wet * 36;
        const r = Math.max(32, Math.min(220, Math.round(base - 2 - darkWet - waterline * 10)));
        const g = Math.max(36, Math.min(222, Math.round(base - darkWet + waterline * 3)));
        const b = Math.max(38, Math.min(228, Math.round(base + 3 - darkWet - waterline * 6)));
        img.data[i] = r;
        img.data[i + 1] = g;
        img.data[i + 2] = b;
        img.data[i + 3] = 255;
      }
    }
  }
  ctx.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = asRoughness ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// Buat decal stensil angka meteran tambatan (berth chainage) anti-z-fighting & terbaca tegak (R-COORD-01).
function createChainageMark(label, disposables) {
  if (typeof document === 'undefined') return null;
  const cw = 256;
  const ch = 128;
  const canvas = document.createElement('canvas');
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, cw, ch);
  // Pelat latar abu gelap lembut + bingkai tipis + teks stensil putih lembut
  ctx.fillStyle = 'rgba(54, 60, 68, 0.72)';
  ctx.fillRect(10, 14, cw - 20, ch - 28);
  ctx.strokeStyle = 'rgba(216, 174, 46, 0.82)';
  ctx.lineWidth = 4;
  ctx.strokeRect(12, 16, cw - 24, ch - 32);
  ctx.fillStyle = '#e8ecf0';
  ctx.font = 'bold 54px Inter, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, cw / 2, ch / 2 + 2);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    transparent: true,
    roughness: 0.88,
    metalness: 0.0,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  });
  const geo = new THREE.PlaneGeometry(1.75, 0.85);
  disposables.push(tex, mat, geo);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.order = 'YXZ';
  mesh.rotation.x = -Math.PI / 2;
  mesh.receiveShadow = true;
  return mesh;
}

export function buildDermaga(assets, { cargoType = 'Gandum' } = {}) {
  const group = new THREE.Group();
  group.name = 'dunia:dermaga';
  const disposables = [];

  // Material beton dermaga bertekstur prosedural skala meter nyata (anti-melar & zona basah pasang-surut)
  const deckTex = createQuayDeckTex({ asBump: false });
  const deckBump = createQuayDeckTex({ asBump: true });
  const wallTex = createQuayWallTex({ asRoughness: false });
  const wallRough = createQuayWallTex({ asRoughness: true });
  for (const t of [deckTex, deckBump, wallTex, wallRough]) if (t) disposables.push(t);

  const quayDeckMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: deckTex,
    bumpMap: deckBump,
    bumpScale: 0.0045,
    roughness: 0.91,
    metalness: 0.0,
  });
  const quayWallMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: wallTex,
    roughnessMap: wallRough,
    roughness: 1.0,
    metalness: 0.0,
  });
  // Pita balok tepi (coping beam) beton lebih cerah sepanjang 1,45 m bibir laut
  const copingBeamMat = new THREE.MeshStandardMaterial({
    color: 0xc2c6ca,
    map: deckTex,
    roughness: 0.88,
    metalness: 0.0,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  // Garis kuning keselamatan lembut (tidak neon) di tepi bibir dermaga
  const safetyEdgeMat = new THREE.MeshStandardMaterial({
    color: 0xd9ae2b,
    roughness: 0.84,
    metalness: 0.0,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  disposables.push(quayDeckMat, quayWallMat, copingBeamMat, safetyEdgeMat);

  function createQuaySlab(w, d, cx, cz, name) {
    const g = new THREE.Group();
    g.name = name;
    const h = Y_DECK - SEA_DEPTH;
    const wallH = h - 0.35;
    const wallGeo = applyBoxWorldUV(new THREE.BoxGeometry(w, wallH, d), w, wallH, d, 40, 40, { clampSideV: true });
    const capGeo = applyBoxWorldUV(new THREE.BoxGeometry(w + 0.12, 0.35, d + 0.12), w + 0.12, 0.35, d + 0.12, 28);
    disposables.push(wallGeo, capGeo);
    const body = at(new THREE.Mesh(wallGeo, quayWallMat), cx, SEA_DEPTH + wallH / 2, cz);
    const cap = at(new THREE.Mesh(capGeo, quayDeckMat), cx, Y_DECK - 0.175, cz);
    body.receiveShadow = true;
    cap.receiveShadow = true;
    g.add(nm(`${name}_wall`, body), nm(`${name}_cap`, cap));
    return g;
  }

  // 1. Tambatan Utama (X = -210..+265, Z = 0..-48 m) — 420 m tambatan kerja + 55 m pangkal Dermaga Barat (+X)
  group.add(createQuaySlab(475, 48, 27.5, -24, 'mainQuayDeck'));

  // 2. Dermaga Beton Barat 2 Sisi Terpadu (X = +210..+265, Z = +0,06..+290 m, Kiri layar — bebas koplanar cap Z=+0,06!)
  // Sisi dalam (X = +210, menghadap -X): Service Berth PB/HT/A/FC; sisi luar (X = +265, menghadap +X): Lay-by Parkir Kapal 260 m
  group.add(createQuaySlab(55, 289.88, 237.5, 145.06, 'westIntegratedPier'));

  // 2B. Balok tepi beton cerah (coping beam 1,45 m) + lis kuning keselamatan di bibir dermaga
  const addCopingBand = (name, w, d, cx, cz) => {
    const geo = applyBoxWorldUV(new THREE.BoxGeometry(w, 0.016, d), w, 0.016, d, 24);
    disposables.push(geo);
    const m = at(new THREE.Mesh(geo, copingBeamMat), cx, Y_DECK + 0.008, cz);
    m.receiveShadow = true;
    group.add(nm(name, m));
  };
  addCopingBand('mainCopingBeam', 420, 1.45, 0, -0.725);
  addCopingBand('westInCopingBeam', 1.45, 290, 210.725, 145);
  addCopingBand('westOutCopingBeam', 1.45, 290, 264.275, 145);

  const mainCoping = at(box(420, 0.024, 0.38, safetyEdgeMat), 0, Y_DECK + 0.020, -0.22);
  const westInCoping = at(box(0.38, 0.024, 290, safetyEdgeMat), 210.22, Y_DECK + 0.020, 145);
  const westOutCoping = at(box(0.38, 0.024, 290, safetyEdgeMat), 264.78, Y_DECK + 0.020, 145);
  mainCoping.receiveShadow = true;
  westInCoping.receiveShadow = true;
  westOutCoping.receiveShadow = true;
  group.add(nm('mainQuayCoping', mainCoping), nm('westPierInCoping', westInCoping), nm('westPierOutCoping', westOutCoping));

  // 2C. Penanda Meteran Tambatan (Berth Chainage) tiap 50 m — bebas bollard & rel crane
  const chainageGroup = new THREE.Group();
  chainageGroup.name = 'berthChainageMarks';
  // Tambatan Utama: 0 m (X=+200) .. 400 m (X=-200), Z = -2,05 m (terbaca tegak saat menghadap +Z Laut)
  for (let m = 0; m <= 400; m += 50) {
    const mk = createChainageMark(`${m} m`, disposables);
    if (!mk) continue;
    mk.position.set(200 - m, Y_DECK + 0.022, -2.05);
    mk.rotation.y = Math.PI;
    chainageGroup.add(nm(`chainage_main_${m}`, mk));
  }
  // Dermaga Barat Peron Timur (X=+212,15) & Sisi Luar (X=+262,85), Z = 50..250 m
  for (let z = 50; z <= 250; z += 50) {
    const mkIn = createChainageMark(`B-${z}`, disposables);
    if (mkIn) {
      mkIn.position.set(212.15, Y_DECK + 0.022, z);
      mkIn.rotation.y = -Math.PI / 2;
      chainageGroup.add(nm(`chainage_westIn_${z}`, mkIn));
    }
    const mkOut = createChainageMark(`U-${z}`, disposables);
    if (mkOut) {
      mkOut.position.set(262.85, Y_DECK + 0.022, z);
      mkOut.rotation.y = Math.PI / 2;
      chainageGroup.add(nm(`chainage_westOut_${z}`, mkOut));
    }
  }
  group.add(chainageGroup);

  // 3. Rel Utama 12 m (Z = -3,50 & -15,50 m) + Rel Shiploader/Unloader 12 m di Dermaga Barat
  // Batang rel dipanjangkan sampai ke bawah klem bumper ujung rel agar railClamp benar-benar menjepit rel.
  const railSpanMinX = RAIL.bufferEastX - 1.45;
  const railSpanMaxX = RAIL.bufferWestX + 1.45;
  const railLen = railSpanMaxX - railSpanMinX;
  const railMidX = (railSpanMinX + railSpanMaxX) / 2;
  for (const [rName, rz] of [['seaRailTrack', RAIL.seaZ], ['landRailTrack', RAIL.landZ]]) {
    const channel = at(box(railLen, 0.05, 0.55, M.darkSteel), railMidX, Y_DECK + 0.005, rz);
    const bar = at(box(railLen, 0.09, 0.12, M.steel), railMidX, Y_DECK + 0.045, rz);
    group.add(nm(`${rName}_channel`, channel), nm(rName, bar));
  }
  const westRailMinZ = WEST_RAIL.bufferSouthZ - 1.45;
  const westRailMaxZ = WEST_RAIL.bufferNorthZ + 1.45;
  const westRailLen = westRailMaxZ - westRailMinZ;
  const westRailMidZ = (westRailMinZ + westRailMaxZ) / 2;
  for (const [rName, rx] of [
    ['westSeaRailTrack', WEST_RAIL.seaX],
    ['westLandRailTrack', WEST_RAIL.landX],
    ['westUnloadSeaRailTrack', WEST_UNLOAD_RAIL.seaX],
    ['westUnloadLandRailTrack', WEST_UNLOAD_RAIL.landX],
  ]) {
    const channel = at(box(0.55, 0.05, westRailLen, M.darkSteel), rx, Y_DECK + 0.005, westRailMidZ);
    const bar = at(box(0.12, 0.09, westRailLen, M.steel), rx, Y_DECK + 0.045, westRailMidZ);
    group.add(nm(`${rName}_channel`, channel), nm(rName, bar));
  }

  const instancedBatches = [];

  // 4. 12× Rail Buffer (R) via 1 prototipe + InstancedMesh (muka benturan +X lokal menghadap ke arah datangnya crane di rel)
  const rbProto = railBuffer.create(railBuffer.presets['Crane Dermaga (Berat)'] || {});
  const rbTransforms = [
    { x: RAIL.bufferWestX, y: Y_DECK, z: RAIL.seaZ,  rotY: Math.PI },
    { x: RAIL.bufferWestX, y: Y_DECK, z: RAIL.landZ, rotY: Math.PI },
    { x: RAIL.bufferEastX, y: Y_DECK, z: RAIL.seaZ,  rotY: 0 },
    { x: RAIL.bufferEastX, y: Y_DECK, z: RAIL.landZ, rotY: 0 },
    { x: WEST_RAIL.seaX,   y: Y_DECK, z: WEST_RAIL.bufferNorthZ, rotY:  Math.PI / 2 },
    { x: WEST_RAIL.landX,  y: Y_DECK, z: WEST_RAIL.bufferNorthZ, rotY:  Math.PI / 2 },
    { x: WEST_RAIL.seaX,   y: Y_DECK, z: WEST_RAIL.bufferSouthZ, rotY: -Math.PI / 2 },
    { x: WEST_RAIL.landX,  y: Y_DECK, z: WEST_RAIL.bufferSouthZ, rotY: -Math.PI / 2 },
    { x: WEST_UNLOAD_RAIL.seaX,  y: Y_DECK, z: WEST_UNLOAD_RAIL.bufferNorthZ, rotY:  Math.PI / 2 },
    { x: WEST_UNLOAD_RAIL.landX, y: Y_DECK, z: WEST_UNLOAD_RAIL.bufferNorthZ, rotY:  Math.PI / 2 },
    { x: WEST_UNLOAD_RAIL.seaX,  y: Y_DECK, z: WEST_UNLOAD_RAIL.bufferSouthZ, rotY: -Math.PI / 2 },
    { x: WEST_UNLOAD_RAIL.landX, y: Y_DECK, z: WEST_UNLOAD_RAIL.bufferSouthZ, rotY: -Math.PI / 2 },
  ];
  const rbBatch = createInstancedFromAsset(rbProto, rbTransforms, 'inst:railBuffers', { castShadow: false });
  group.add(rbBatch.group);
  instancedBatches.push(rbBatch);
  assets.R_buffers = { root: rbBatch.group, instanceCount: rbTransforms.length, dispose: () => rbBatch.dispose() };

  // 5. 26× Fender (F) & 25× Bollard (B) via 1 prototipe + InstancedMesh (buang mesh konteks viewer agar 0 z-fighting / overhang!)
  const fenderTransforms = [];
  const bollardTransforms = [];
  const FENDER_Y = -0.50; // pusat fender di Y=1,50 m (panel 0,40..2,60 m), angkur rantai atas di Y=3,05 m menempel dinding di bawah cap 3,15 m
  for (let x = -195; x <= 195; x += 30) {
    fenderTransforms.push({ x, y: FENDER_Y, z: 0, rotY: 0 });
  }
  for (let x = -180; x <= 180; x += 30) {
    bollardTransforms.push({ x, y: Y_DECK, z: -1.2, rotY: 0 });
  }
  for (let z = 25; z <= 275; z += 50) {
    fenderTransforms.push({ x: BERTH.westPierMinX, y: FENDER_Y, z, rotY: -Math.PI / 2 });
    bollardTransforms.push({ x: BERTH.westPierMinX + 1.2, y: Y_DECK, z: z + 10, rotY: -Math.PI / 2 });
    fenderTransforms.push({ x: BERTH.westPierMaxX, y: FENDER_Y, z, rotY: Math.PI / 2 });
    bollardTransforms.push({ x: BERTH.westPierMaxX - 1.2, y: Y_DECK, z: z + 10, rotY: Math.PI / 2 });
  }
  const fProto = fender.create(fender.presets['Standar 1.0x Kuning'] || {});
  const fBatch = createInstancedFromAsset(fProto, fenderTransforms, 'inst:fenders', {
    castShadow: false,
    skipNames: new Set(['quayWallContext', 'safetyStripeContext']),
  });
  group.add(fBatch.group);
  instancedBatches.push(fBatch);
  assets.F_fenders = { root: fBatch.group, instanceCount: fenderTransforms.length, dispose: () => fBatch.dispose() };

  const bProto = bollard.create({ ...(bollard.presets['Tee 100t Pelabuhan'] || {}), showRope: false });
  const bBatch = createInstancedFromAsset(bProto, bollardTransforms, 'inst:bollards', {
    castShadow: false,
    skipNames: new Set(['concretePad']),
  });
  group.add(bBatch.group);
  instancedBatches.push(bBatch);
  // points: posisi bollard nyata untuk mata tali tambat simulasi (src/sim/tali-tambat.js)
  assets.B_bollards = { root: bBatch.group, instanceCount: bollardTransforms.length, points: bollardTransforms.map(({ x, y, z }) => ({ x, y, z })), dispose: () => bBatch.dispose() };

  // 6. Marka Zona Parkir Alat di Apron (Parkir L Barat +158, Parkir U Timur -165, Parkir Mobile +100)
  const bayMat = new THREE.MeshStandardMaterial({ color: 0xf5c42e, roughness: 0.85, metalness: 0.0 });
  const addParkingBay = (name, cx, cz, w, d) => {
    const t = 0.22;
    const y = Y_DECK + 0.025;
    const g = new THREE.Group();
    g.name = name;
    g.add(
      at(box(w, 0.02, t, bayMat), cx, y, cz + d / 2),
      at(box(w, 0.02, t, bayMat), cx, y, cz - d / 2),
      at(box(t, 0.02, d, bayMat), cx - w / 2, y, cz),
      at(box(t, 0.02, d, bayMat), cx + w / 2, y, cz)
    );
    group.add(g);
  };
  addParkingBay('bayParkirL',       219.5, 250, 16, 36);
  addParkingBay('bayParkirU',       255.5, 250, 16, 36);
  addParkingBay('bayParkirMobile',  134,   -17.5, 44, 16); // parkir 2× eco-hopper H1/H2 👤
  addParkingBay('bayParkirMhc',     -187.9, -19.7, 44, 15.5); // parkir 2× MHC G/G2 depan Menara VTS 👤

  // 7. Alat Bongkar-Muat Dermaga: U, L, G, H1, H2
  const uAsset = shipUnloader.create({
    ...(shipUnloader.presets['Vigan NIV 600 · Pneumatis (Gandum)'] || {}),
    cargoType,
  });
  group.add(uAsset.root);
  assets.U_unloader = uAsset;

  const lAsset = shiploader.create({
    ...(shiploader.presets['Panamax 1.400 TPH (Putih–Biru)'] || {}),
    showFeed: true,
    showStub: false, // conveyor tertutup tanah sudah memakai V_west_pier_load (tanpa sabuk ganda!)
    cargoType,
  });
  group.add(lAsset.root);
  assets.L_loader = lAsset;

  const gAsset = grabCrane.create({
    ...(grabCrane.presets['Liebherr LHM 550 — Capit Curah (Grab)'] || {}),
    cargoType,
  });
  group.add(gAsset.root);
  assets.G_mhc = gAsset;

  // MHC ke-2: dulu blok kait biru → kini capit curah kuning seperti G (👤 §160), ikut bongkar palka 2 → H1
  const g2Asset = grabCrane.create({
    ...(grabCrane.presets['Liebherr LHM 550 — Capit Curah (Grab)'] || {}),
    cargoType,
  });
  group.add(g2Asset.root);
  assets.G2_mhc = g2Asset;

  const h1Asset = ecoHopper.create({
    ...(ecoHopper.presets['SAMSON EH 7.5 (Ban · Truk)'] || {}),
    cargoType,
  });
  group.add(h1Asset.root);
  assets.H1_hopper = h1Asset;

  const h2Asset = ecoHopper.create({
    ...(ecoHopper.presets['SAMSON EH 7.5 (Ban · Truk)'] || {}),
    cargoType,
  });
  group.add(h2Asset.root);
  assets.H2_hopper = h2Asset;

  function applyEquipmentMode(preset) {
    const act = new Set(preset?.activeEquip || []);

    const lPose = act.has('L') ? EQUIP_POSES.L.work : EQUIP_POSES.L.park;
    lAsset.root.position.set(lPose.x, Y_DECK, lPose.z);
    lAsset.root.rotation.y = lPose.rotY;
    lAsset.set?.('slew', lPose.slew ?? 0);
    lAsset.set?.('luff', lPose.luff);
    lAsset.set?.('boomShuttle', lPose.shuttle);
    lAsset.set?.('chuteTelescope', lPose.chute);
    lAsset.set?.('cargoFlow', act.has('L') && !preset.rain ? 0.8 : 0);

    const uPose = act.has('U') ? EQUIP_POSES.U.work : EQUIP_POSES.U.park;
    uAsset.root.position.set(uPose.x, Y_DECK, uPose.z);
    uAsset.root.rotation.y = uPose.rotY;
    uAsset.set?.('slew', uPose.slew);
    uAsset.set?.('luff', uPose.luff);
    uAsset.set?.('armKick', uPose.kick);
    uAsset.set?.('armTelescope', uPose.tele);
    uAsset.set?.('cargoFlow', act.has('U') && !preset.rain ? 0.85 : 0);

    const gPose = act.has('G') ? EQUIP_POSES.G.work : EQUIP_POSES.G.park;
    gAsset.root.position.set(gPose.x, Y_DECK, gPose.z);
    gAsset.root.rotation.y = gPose.rotY;
    gAsset.set?.('slew', gPose.slew);
    gAsset.set?.('luff', gPose.luff);
    if (gPose.hoist !== undefined) { gAsset.set?.('hoist', gPose.hoist); gAsset.set?.('grabOpen', gPose.grabOpen); }
    gAsset.set?.('grabPayload', 0); // capit parkir kosong; siklus grab yang mengisinya (§202)
    gAsset.set?.('outriggerSwing', gPose.outrigger);
    gAsset.set?.('outriggerJack', gPose.outrigger);

    const g2Pose = act.has('G2') ? EQUIP_POSES.G2.work : EQUIP_POSES.G2.park;
    g2Asset.root.position.set(g2Pose.x, Y_DECK, g2Pose.z);
    g2Asset.root.rotation.y = g2Pose.rotY;
    g2Asset.set?.('slew', g2Pose.slew);
    g2Asset.set?.('luff', g2Pose.luff);
    if (g2Pose.hoist !== undefined) { g2Asset.set?.('hoist', g2Pose.hoist); g2Asset.set?.('grabOpen', g2Pose.grabOpen); }
    g2Asset.set?.('grabPayload', 0);
    g2Asset.set?.('outriggerSwing', g2Pose.outrigger);
    g2Asset.set?.('outriggerJack', g2Pose.outrigger);

    const h1Pose = act.has('H1')
      ? (preset.hopperMode === 'barge' ? EQUIP_POSES.H1.workBarge : EQUIP_POSES.H1.workTruck)
      : EQUIP_POSES.H1.park;
    h1Asset.root.position.set(h1Pose.x, Y_DECK, h1Pose.z);
    h1Asset.root.rotation.y = h1Pose.rotY;
    h1Asset.set?.('flexFlap', act.has('H1') && !preset.rain ? 0.6 : 0);

    const h2Pose = act.has('H2') ? EQUIP_POSES.H2.workTruck : EQUIP_POSES.H2.park;
    h2Asset.root.position.set(h2Pose.x, Y_DECK, h2Pose.z);
    h2Asset.root.rotation.y = h2Pose.rotY;
    h2Asset.set?.('flexFlap', act.has('H2') && !preset.rain ? 0.6 : 0);
  }

  return {
    group,
    equipment: { U: uAsset, L: lAsset, G: gAsset, G2: g2Asset, H1: h1Asset, H2: h2Asset },
    applyEquipmentMode,
    dispose() {
      bayMat.dispose();
      for (const d of disposables) d.dispose?.();
    },
  };
}
