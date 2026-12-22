// Lapis 2 & 3 Permukaan Daratan, Jaringan Jalan Aspal + Persimpangan + Trotoar + Marka & Simbol, & Pagar Keliling.
// R-COORD-01: +X = Barat (Kiri layar), -X = Timur (Kanan layar).
import * as THREE from 'three';
import { M } from '../core/materials.js';
import { at, nm } from '../core/helpers.js';
import { createRng } from '../core/rng.js';
import { Y_DECK, ZONES, ROAD_WAYPOINTS, buildSmoothPath } from './layout.js';
import { flattenStaticGroup } from './optimasi.js';
import { buildRoadNetwork } from './jalan.js';

const box = (w, h, d, mat) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);

function applyBoxWorldUV(geo, w, h, d, tile) {
  const uv = geo.attributes.uv;
  const scales = [
    [d / tile, h / tile], [d / tile, h / tile],
    [w / tile, d / tile], [w / tile, d / tile],
    [w / tile, h / tile], [w / tile, h / tile],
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

// Tekstur beton cor organik menerus (0 garis kotak, awan cuaca multi-skala & agregat mineral halus).
function createOrganicConcreteTex({ seed, base, tintR, tintB, asBump = false }) {
  if (typeof document === 'undefined') return null;
  const rng = createRng(asBump ? seed + 1 : seed);
  const size = 512;
  const cloud4 = makeNoiseSampler(seed + 2, 4);
  const cloud8 = makeNoiseSampler(seed + 3, 8);
  const cloud16 = makeNoiseSampler(seed + 4, 16);
  const cloud32 = makeNoiseSampler(seed + 5, 32);

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const macro = cloud4(u, v) * 8.5 + cloud8(u, v) * 5.5;
      const micro = cloud16(u, v) * 4.5 + cloud32(u, v) * 3.0;
      const grain = (rng() - 0.5) * 7.5;
      let speck = 0;
      const rSp = rng();
      if (rSp > 0.968) speck = 6.5 + rng() * 4.5;
      else if (rSp < 0.032) speck = -(5.5 + rng() * 4);

      const val = asBump
        ? 128 + micro * 1.35 + grain * 0.95 + speck * 0.6
        : base + macro + micro + grain * 0.55 + speck * 0.45;
      const g = Math.max(60, Math.min(238, Math.round(val)));
      const i = (y * size + x) * 4;
      img.data[i]     = asBump ? g : Math.max(50, Math.min(242, g + tintR));
      img.data[i + 1] = g;
      img.data[i + 2] = asBump ? g : Math.max(50, Math.min(242, g + tintB));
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

// Tekstur rerumputan taman industri organik (18×18 m, hijau zaitun natural anti-neon, variasi multi-skala & helai halus).
function createGrassTex({ asBump = false } = {}) {
  if (typeof document === 'undefined') return null;
  const rng = createRng(asBump ? 851 : 850);
  const size = 512;
  const cloud4 = makeNoiseSampler(852, 4);
  const cloud8 = makeNoiseSampler(853, 8);
  const cloud16 = makeNoiseSampler(854, 16);
  const cloud32 = makeNoiseSampler(855, 32);

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const macro = cloud4(u, v) * 18 + cloud8(u, v) * 12;
      const micro = cloud16(u, v) * 10 + cloud32(u, v) * 7;
      const blade = (rng() - 0.5) * 18;
      // Sedikit rona rumput hangat (kering tipis kena matahari) pada patch tertentu
      const warm = Math.max(0, cloud8((u + 0.37) % 1, (v + 0.61) % 1)) * 18;

      const i = (y * size + x) * 4;
      if (asBump) {
        const b = Math.max(40, Math.min(220, Math.round(128 + micro * 1.6 + blade * 1.4)));
        img.data[i] = b;
        img.data[i + 1] = b;
        img.data[i + 2] = b;
        img.data[i + 3] = 255;
      } else {
        const shift = macro + micro + blade * 0.55;
        img.data[i]     = Math.max(46, Math.min(165, Math.round(104 + shift * 0.65 + warm * 0.85)));
        img.data[i + 1] = Math.max(66, Math.min(188, Math.round(134 + shift * 0.80 + warm * 0.30)));
        img.data[i + 2] = Math.max(36, Math.min(120, Math.round(72  + shift * 0.45 - warm * 0.20)));
        img.data[i + 3] = 255;
      }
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

// Tekstur batu koral taman industri bersih (10×10 m, abu-abu terang-sedang untuk median sempit Opsi B).
function createGravelTex({ asBump = false } = {}) {
  if (typeof document === 'undefined') return null;
  const rng = createRng(asBump ? 861 : 860);
  const size = 512;
  const cloud16 = makeNoiseSampler(862, 16);
  const cloud32 = makeNoiseSampler(863, 32);

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(size, size);

  // Lapisan dasar kerikil berbutir alami + bintik batu terang/gelap deterministik
  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const cl = cloud16(u, v) * 10 + cloud32(u, v) * 8;
      const rPeb = rng();
      let pebble = (rng() - 0.5) * 26;
      if (rPeb > 0.88) pebble += 18;
      else if (rPeb < 0.12) pebble -= 18;
      const val = asBump
        ? 128 + cl * 1.4 + pebble * 1.6
        : 184 + cl + pebble * 0.72;
      const g = Math.max(85, Math.min(242, Math.round(val)));
      const i = (y * size + x) * 4;
      img.data[i]     = asBump ? g : Math.min(245, g + 2);
      img.data[i + 1] = g;
      img.data[i + 2] = asBump ? g : Math.max(80, g - 3);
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

// Bangun poligon datar horizontal (normal +Y, UV skala meter nyata) dari kontur titik [x, z].
function buildFlatXZPolyGeo(ringXZ, y, tile = 18) {
  const contour = ringXZ.map(([x, z]) => new THREE.Vector2(x, z));
  const tris = THREE.ShapeUtils.triangulateShape(contour, []);
  const pos = [];
  const nor = [];
  const uv = [];
  for (const [ia, ib, ic] of tris) {
    const a = ringXZ[ia];
    const b = ringXZ[ib];
    const c = ringXZ[ic];
    const yCross = (b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1]);
    const ordered = yCross >= 0 ? [a, b, c] : [a, c, b];
    for (const [px, pz] of ordered) {
      pos.push(px, y, pz);
      nor.push(0, 1, 0);
      uv.push(px / tile, pz / tile);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return geo;
}

function sampleArcXZ(cx, cz, r, a0, a1, steps = 14) {
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const a = a0 + ((a1 - a0) * i) / steps;
    pts.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]);
  }
  return pts;
}

export function buildDaratan() {
  const group = new THREE.Group();
  group.name = 'dunia:daratan';

  const disposables = [];

  // 1. Lahan Daratan Utama Lapis 2 & 3 (X = -210..+265, Z = -48,06..-214 m — bebas koplanar cap dermaga Z=-48,06!)
  const landW = ZONES.landMaxX - ZONES.landMinX; // 475 m
  const landD = 165.94;
  const landCx = (ZONES.landMinX + ZONES.landMaxX) / 2; // +27.5
  const landCz = -48.06 - landD / 2; // -131.03
  const landTex = createOrganicConcreteTex({ seed: 830, base: 180, tintR: 3, tintB: -5, asBump: false });
  const landBump = createOrganicConcreteTex({ seed: 830, base: 180, tintR: 0, tintB: 0, asBump: true });
  const padTex = createOrganicConcreteTex({ seed: 840, base: 158, tintR: -2, tintB: 3, asBump: false });
  const padBump = createOrganicConcreteTex({ seed: 840, base: 158, tintR: 0, tintB: 0, asBump: true });
  for (const t of [landTex, landBump, padTex, padBump]) if (t) disposables.push(t);

  const landMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: landTex,
    bumpMap: landBump,
    bumpScale: 0.004,
    roughness: 0.93,
    metalness: 0.0,
  });
  const padMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: padTex,
    bumpMap: padBump,
    bumpScale: 0.004,
    roughness: 0.91,
    metalness: 0.0,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  disposables.push(landMat, padMat);

  const mainLandGeo = applyBoxWorldUV(new THREE.BoxGeometry(landW, 4.0, landD), landW, 4.0, landD, 36);
  disposables.push(mainLandGeo);
  const mainLand = at(new THREE.Mesh(mainLandGeo, landMat), landCx, Y_DECK - 2.0, landCz);
  mainLand.receiveShadow = true;
  group.add(nm('landBaseSlab', mainLand));

  // Lapangan beton berat (heavy-duty yard) zona Silo, Area Tengah Multipurpose, Pulau Kendali, & Gudang Timur
  // Ketinggian plat yard (+0,026 m) < Jalan Aspal (+0,055 m) < Marka (+0,063 m)
  const makePad = (w, d, cx, cz, name) => {
    const geo = applyBoxWorldUV(new THREE.BoxGeometry(w, 0.026, d), w, 0.026, d, 24);
    disposables.push(geo);
    const m = at(new THREE.Mesh(geo, padMat), cx, Y_DECK + 0.013, cz);
    m.receiveShadow = true;
    return nm(name, m);
  };
  group.add(
    makePad(136, 84, 190, -88, 'siloConcretePad'),
    makePad(125, 78, 28.5, -90, 'centralCargoConcretePad'),
    makePad(36, 54, -52.0, -78, 'controlPlazaConcretePad'),
    makePad(77, 54, -108.5, -78, 'warehouseConcretePad'),
  );

  // 1B. Sabuk Rerumputan Selatan (luar pagar & bahu hijau dalam pagar, bebas trotoar, timbang, & OB_ops/OB_modular)
  const grassTex = createGrassTex({ asBump: false });
  const grassBump = createGrassTex({ asBump: true });
  for (const t of [grassTex, grassBump]) if (t) disposables.push(t);
  const grassMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: grassTex,
    bumpMap: grassBump,
    bumpScale: 0.018,
    roughness: 0.94,
    metalness: 0.0,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  disposables.push(grassMat);

  const Y_GRASS = Y_DECK + 0.018;
  const addGrassPatch = (name, ringXZ) => {
    const geo = buildFlatXZPolyGeo(ringXZ, Y_GRASS, 18);
    disposables.push(geo);
    const m = new THREE.Mesh(geo, grassMat);
    m.receiveShadow = true;
    group.add(nm(name, m));
  };

  // Sisi Barat (+X): sabuk selatan gerbang → sekeliling luar OB_ops & OB_modular → lengkung luar U-turn Barat
  addGrassPatch('southGrassWestOuter', [
    [-2.42, -214.0], [265.0, -214.0], [265.0, -182.0], [-2.42, -182.0],
  ]);
  addGrassPatch('southGrassWestInnerEast', [
    [-2.58, -182.0],
    ...sampleArcXZ(0.5, -161.4, 3.08, Math.PI, Math.PI * 0.5, 10),
    [12.2, -158.32],
    [12.2, -161.5],
    [64.6, -161.5],
    [64.6, -158.32],
    [169.8, -158.32],
    [169.8, -176.5],
    [207.0, -176.5],
    [207.0, -182.0],
  ]);
  addGrassPatch('southGrassWestInnerCorner', [
    [231.0, -182.0],
    [231.0, -158.32],
    ...sampleArcXZ(247.0, -145.0, 13.32, -Math.PI * 0.5, 0, 14),
    [265.0, -145.0],
    [265.0, -182.0],
  ]);

  // Sisi Timur (-X): luar pagar gerbang kanan & sabuk selatan koridor Z=-166 / W_in_2 / lengkung luar loop Timur
  addGrassPatch('southGrassEastOuter', [
    [-210.0, -214.0], [-33.58, -214.0], [-33.58, -182.0], [-210.0, -182.0],
  ]);
  addGrassPatch('southGrassEastInner', [
    [-210.0, -182.0],
    [-210.0, -158.0],
    ...sampleArcXZ(-190.0, -158.0, 14.32, Math.PI, Math.PI * 1.5, 14),
    [-143.8, -172.32],
    [-143.8, -175.6],
    [-91.2, -175.6],
    [-91.2, -172.32],
    ...sampleArcXZ(-35.0, -173.9, 1.58, Math.PI * 0.5, 0, 8),
    [-33.42, -182.0],
  ]);

  // 1C. Pulau Median Lebar & Pulau Loop Timur (rumput organik) + Pulau Pemisah Sempit Timbang (batu koral Opsi B)
  // Pulau Median 1 (Timur, antara SP_1 @ -144 dan jalan tembus J0c @ -24,72)
  addGrassPatch('medianGrassEast', [
    [-141.2, -145.68],
    [-141.2, -140.32],
    ...sampleArcXZ(-25.6, -141.2, 0.88, Math.PI * 0.5, 0, 8),
    ...sampleArcXZ(-25.6, -144.8, 0.88, 0, -Math.PI * 0.5, 8),
  ]);
  // Pulau Median 2 (Tengah, antara jalan tembus J0c @ -11,28 dan koridor pulang X=+91,6; bebas SP_7 @ 35,-145,5)
  addGrassPatch('medianGrassMid', [
    ...sampleArcXZ(-10.4, -144.8, 0.88, -Math.PI * 0.5, -Math.PI, 8),
    ...sampleArcXZ(-10.4, -141.2, 0.88, Math.PI, Math.PI * 0.5, 8),
    [89.68, -140.32],
    ...sampleArcXZ(86.6, -142.6, 3.08, 0, -Math.PI * 0.5, 10),
    [40.0, -145.68],
    [40.0, -144.1],
    [31.5, -144.1],
    [31.5, -145.68],
  ]);
  // Pulau Median 3 (Barat, antara J6 barat @ +102,32 dan SP_8 @ +245,6)
  addGrassPatch('medianGrassWest', [
    ...sampleArcXZ(104.4, -143.6, 2.08, -Math.PI * 0.5, -Math.PI, 10),
    [102.32, -140.32],
    [242.8, -140.32],
    [242.8, -145.68],
  ]);
  // Pulau Dalam Loop Timur (antara X=-191,68..-158,32, Z=-159,68..-140,32)
  addGrassPatch('medianGrassEastLoop', [
    ...sampleArcXZ(-190.0, -158.0, 1.68, Math.PI * 1.5, Math.PI, 10),
    ...sampleArcXZ(-190.0, -142.0, 1.68, Math.PI, Math.PI * 0.5, 10),
    ...sampleArcXZ(-160.4, -142.4, 2.08, Math.PI * 0.5, 0, 10),
    ...sampleArcXZ(-160.4, -157.6, 2.08, 0, -Math.PI * 0.5, 10),
  ]);

  // Hamparan Batu Koral Bersih pada Pulau Pemisah Sempit antara 2 Jalur Timbang (Z=-159,68..-158,32, Opsi B!)
  const gravelTex = createGravelTex({ asBump: false });
  const gravelBump = createGravelTex({ asBump: true });
  for (const t of [gravelTex, gravelBump]) if (t) disposables.push(t);
  const gravelMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: gravelTex,
    bumpMap: gravelBump,
    bumpScale: 0.016,
    roughness: 0.95,
    metalness: 0.0,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  disposables.push(gravelMat);
  const addGravelPatch = (name, ringXZ) => {
    const geo = buildFlatXZPolyGeo(ringXZ, Y_GRASS, 10);
    disposables.push(geo);
    const m = new THREE.Mesh(geo, gravelMat);
    m.receiveShadow = true;
    group.add(nm(name, m));
  };
  addGravelPatch('medianGravelSepEast', [
    [-92.0, -159.68],
    [-92.0, -158.32],
    ...sampleArcXZ(-33.9, -158.8, 0.48, Math.PI * 0.5, 0, 6),
    ...sampleArcXZ(-33.9, -159.2, 0.48, 0, -Math.PI * 0.5, 6),
  ]);
  addGravelPatch('medianGravelSepWest', [
    ...sampleArcXZ(-145.2, -159.2, 0.48, -Math.PI * 0.5, -Math.PI, 6),
    ...sampleArcXZ(-145.2, -158.8, 0.48, Math.PI, Math.PI * 0.5, 6),
    [-142.5, -158.32],
    [-142.5, -159.68],
  ]);

  // 2. Sistem Jaringan Jalan Aspal Terpadu, Persimpangan mulus, 2 Arah Luar Gerbang, Trotoar & Marka
  const roadNet = buildRoadNetwork();
  group.add(roadNet.group);
  disposables.push(roadNet);

  // Simpan jalur lengkung halus untuk kompatibilitas modul simulasi kendaraan
  const smoothRoads = {};
  for (const [key, wps] of Object.entries(ROAD_WAYPOINTS)) {
    smoothRoads[key] = buildSmoothPath(wps, 14);
  }

  // 4. Pagar Besi Keamanan Pelabuhan (ISPS Palisade) sepanjang Z = -182 m (kiri & kanan Gatehouse GH di X = -18)
  const fenceSrc = new THREE.Group();
  fenceSrc.name = 'perimeterFenceSrc';
  const addFenceSpan = (x1, x2, z) => {
    const minX = Math.min(x1, x2);
    const maxX = Math.max(x1, x2);
    const len = maxX - minX;
    const cx = (minX + maxX) / 2;

    // Pondasi plin beton rendah (0,28 m)
    fenceSrc.add(at(box(len, 0.28, 0.26, M.concrete), cx, Y_DECK + 0.14, z));

    // 3 rel horizontal rangka pagar + 2 batang kawat pengaman atas pada lengan miring
    for (const ry of [0.42, 1.35, 2.28]) {
      fenceSrc.add(at(box(len, 0.06, 0.06, M.darkSteel), cx, Y_DECK + ry, z));
    }
    fenceSrc.add(at(box(len, 0.03, 0.03, M.steel), cx, Y_DECK + 2.52, z - 0.16));
    fenceSrc.add(at(box(len, 0.03, 0.03, M.steel), cx, Y_DECK + 2.70, z - 0.32));

    // Tiang baja utama tiap 3,5 m + lengan miring 45° pengaman puncak
    const postCount = Math.max(2, Math.round(len / 3.5));
    for (let i = 0; i <= postCount; i++) {
      const px = minX + (len * i) / postCount;
      fenceSrc.add(at(box(0.11, 2.42, 0.11, M.darkSteel), px, Y_DECK + 1.21, z));
      const arm = at(box(0.06, 0.52, 0.06, M.darkSteel), px, Y_DECK + 2.55, z - 0.17);
      arm.rotation.x = -Math.PI / 4;
      fenceSrc.add(arm);
    }

    // Jeruji vertikal pagar besi (jarak 0,42 m, tembus pandang & bebas moiré)
    const barStep = 0.42;
    for (let bx = minX + barStep * 0.5; bx < maxX - 0.15; bx += barStep) {
      fenceSrc.add(at(box(0.034, 1.98, 0.034, M.steel), bx, Y_DECK + 1.35, z));
    }
  };
  addFenceSpan(265, -3.5, -182);
  addFenceSpan(-32.5, -210, -182);
  // Gabungkan seluruh tiang, rel & jeruji pagar jadi 3 mesh statis (hemat draw call!)
  const fenceFlat = flattenStaticGroup(fenceSrc, 'perimeterFence', { castShadow: true, receiveShadow: true });
  fenceSrc.traverse((o) => { if (o.isMesh) o.geometry?.dispose(); });
  disposables.push(fenceFlat);
  group.add(fenceFlat.group);

  return {
    group, grassMat,
    smoothRoads,
    dispose() {
      for (const d of disposables) d.dispose?.();
    },
  };
}
