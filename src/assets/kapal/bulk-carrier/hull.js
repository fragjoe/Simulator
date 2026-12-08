// Submodul lambung kapal curah (Revisi Besar):
// - Lambung loft terindeks (smooth G1 normals, 32 stasiun, tanpa faset segitiga kasar)
// - Buritan cutaway (stern overhang & skeg ramping) agar baling-baling perunggu 4 daun & kemudi terlihat penuh
// - Bulbous bow tumpul-membulat proporsional menyatu ke linggi haluan
// - Forecastle menyatu rapat tanpa celah, jangkar Hall realistis, windlass, & tiang haluan bertopang
// - Dek utama berlubang palka nyata + sekat melintang bergelombang (corrugated bulkheads) + ventilasi dek
// - Nama kapal & marka Plimsoll/sarat terbaca utuh tanpa terpotong
import * as THREE from 'three';
import { M } from '../../../core/materials.js';
import { rbox, cyl, lathe, extrude, pipeBetween, applyBoxUV, BEVEL_PRESET, at, nm, decal, canvasTexture, mergeStaticByMaterial } from '../../../core/helpers.js';

// Lubang tali tambat besi cor oval berlubang nyata (Panama chock, 📐 standar tambat kapal curah).
function buildPanamaChock(mat) {
  const s = new THREE.Shape();
  s.absellipse(0, 0, 0.64, 0.36, 0, Math.PI * 2, false, 0);
  const hole = new THREE.Path();
  hole.absellipse(0, 0, 0.36, 0.17, 0, Math.PI * 2, true, 0);
  s.holes.push(hole);
  const m = extrude(s, 0.44, mat, { bevel: 0.035, curveSegments: 8, bevelSegments: 1 });
  m.geometry.translate(0, 0, -0.22);
  return m;
}

// Kubah topi ventilator jamur melengkung (mushroom vent cowl, 📐 R-FORM-01, hemat segitiga dengan smooth normals).
function buildMushroomVentCap(mat) {
  const prof = [
    [0.44, -0.04], // bibir bawah sedikit masuk (drip lip penahan air hujan)
    [0.48, 0.00],  // tepi luar bawah terlebar
    [0.43, 0.13],
    [0.27, 0.25],
    [0.01, 0.31],  // puncak kubah cembung
  ];
  return lathe(prof, mat, 10);
}

// Prisma trapesium padat untuk Lower Bulkhead Stool (📐 REF-006):
// Lebar di bawah (menjorok stoolRun ke lantai palka), rapat ke dinding sekat di atas,
// dan sisi kiri-kanannya melebar mengikuti lereng holdHopperSlope (0 celah, 0 rongga, normal keluar presisi!).
function buildLowerStoolMesh(sx, wallX, floorY, stoolH, stoolRun, halfWidBot, halfWidTop, mat) {
  const xToe = wallX - sx * stoolRun;
  const bWL = [wallX, floorY, -halfWidBot];
  const bWR = [wallX, floorY, +halfWidBot];
  const bTL = [xToe, floorY, -halfWidBot];
  const bTR = [xToe, floorY, +halfWidBot];
  const tWL = [wallX, floorY + stoolH, -halfWidTop];
  const tWR = [wallX, floorY + stoolH, +halfWidTop];

  const pos = [];
  const pushTri = (a, b, c) => pos.push(...a, ...b, ...c);
  const pushQuad = (a, b, c, d) => {
    pushTri(a, b, c);
    pushTri(a, c, d);
  };

  if (sx < 0) {
    // Sekat belakang (-X): lereng menghadap (+X, +Y)
    pushQuad(bTL, tWL, tWR, bTR); // muka lereng utama
    pushQuad(bWR, tWR, tWL, bWL); // punggung menempel sekat (-X)
    pushQuad(bWL, bTL, bTR, bWR); // alas bawah (-Y)
    pushTri(bWL, tWL, bTL);       // tutup samping kiri (-Z)
    pushTri(bWR, bTR, tWR);       // tutup samping kanan (+Z)
  } else {
    // Sekat depan (+X): lereng menghadap (-X, +Y)
    pushQuad(bTR, tWR, tWL, bTL); // muka lereng utama
    pushQuad(bWL, tWL, tWR, bWR); // punggung menempel sekat (+X)
    pushQuad(bTL, bWL, bWR, bTR); // alas bawah (-Y)
    pushTri(bTL, tWL, bWL);       // tutup samping kiri (-Z)
    pushTri(bTR, bWR, tWR);       // tutup samping kanan (+Z)
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  applyBoxUV(geo, 3.0);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

// Profil daun jangkar Hall meruncing (extrude, bukan balok kotak).
function buildAnchorFluke(mat) {
  const s = new THREE.Shape();
  s.moveTo(-0.22, -0.76);
  s.lineTo(+0.22, -0.76);
  s.lineTo(+0.18, +0.42);
  s.lineTo(0, +0.82);
  s.lineTo(-0.18, +0.42);
  s.closePath();
  const m = extrude(s, 0.34, mat, { bevel: 0.03, curveSegments: 4, bevelSegments: 1 });
  m.geometry.translate(0, 0, -0.17);
  return m;
}

// Profil foil hidrodinamis daun kemudi (rudder blade): tebal di depan poros, meruncing ke belakang.
function buildRudderFoil(chord, height, thickness, mat) {
  const ht = thickness / 2;
  const s = new THREE.Shape();
  s.moveTo(chord * 0.36, 0);
  s.quadraticCurveTo(chord * 0.34, ht, 0, ht);
  s.lineTo(-chord * 0.64, ht * 0.24);
  s.lineTo(-chord * 0.64, -ht * 0.24);
  s.lineTo(0, -ht);
  s.quadraticCurveTo(chord * 0.34, -ht, chord * 0.36, 0);
  s.closePath();
  const m = extrude(s, height, mat, { bevel: 0.07, curveSegments: 8, bevelSegments: 1 });
  m.geometry.translate(0, 0, -height / 2);
  m.rotation.x = -Math.PI / 2; // tinggi extrude Z → +Y, foil chord tetap di bidang XZ
  return m;
}

function smoothstep(a, b, x) {
  const t = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}

function gauss(x, mu, sig) {
  const d = (x - mu) / sig;
  return Math.exp(-0.5 * d * d);
}

// Tinggi geladak haluan (forecastle) & vFcTop — satu sumber kebenaran untuk loft, lantai, bulwark, & mooring (R-SCALE-01).
const FC_HEIGHT = 2.35;
export function forecastleTopV(spec) {
  return 1.0 + FC_HEIGHT / spec.depth;
}

// Profil setengah-lebar (zHalf) dan posisi X stasiun pada (u ∈ [0..1], v ∈ [0..vFcTop]).
// Mengikuti profil nyata MV MEDI SYDNEY (📷 REF-007):
// - Haluan bawah air (v <= vWL): U-bulat tumpul penuh menyatu mulus (integrated blunt bulbous bow, tanpa kapsul tempelan!)
// - Pinggang cekung di batas garis air (v ≈ vWL)
// - Haluan atas & forecastle (v > vWL hingga vFcTop): bow flare cekung kuat (~18-20°), raked stem maju, ujung depan membulat lebar!
export function hullPoint(spec, u, v) {
  const { loa, beam, depth } = spec;
  const draftLoaded = spec.draftLoaded ?? depth * 0.72;
  const halfB = beam / 2;
  const bilgeR = Math.min(2.6, beam * 0.080); // ❓ radius lengkung bilge
  const bilgeV = bilgeR / depth;
  const vWL = THREE.MathUtils.clamp(draftLoaded / depth, 0.56, 0.74);
  const vFcTop = 1.0 + FC_HEIGHT / depth;
  const vClamped = THREE.MathUtils.clamp(v, 0, vFcTop);

  // 1. Profil lebar memanjang (lonFactor):
  let lonFactor = 1;
  if (u < 0.20) {
    const tLon = smoothstep(0, 0.20, u);
    const fineLower = smoothstep(0.10, 0.20, u); // bagian bawah menyempit awal untuk ruang baling-baling
    const sternHeightBlend = smoothstep(0.45, 0.78, Math.min(1, vClamped));
    const transomW = THREE.MathUtils.lerp(0.035, 0.66, sternHeightBlend);
    const effectiveT = THREE.MathUtils.lerp(fineLower, tLon, sternHeightBlend);
    lonFactor = THREE.MathUtils.lerp(transomW, 1, effectiveT);
  } else if (u > 0.78) {
    const t = (u - 0.78) / 0.22;
    const bulbFill = gauss(vClamped, vWL * 0.48, vWL * 0.34);
    const pinch = gauss(vClamped, vWL + 0.03, 0.13);
    const flare = Math.pow(Math.max(0, (vClamped - (vWL - 0.02)) / Math.max(0.25, vFcTop - (vWL - 0.02))), 1.55);

    // Superellipse bundar: ujung depan membulat tumpul penuh di bawah air & membulat lebar di puncak haluan (📷 REF-007)
    const p = 1.95 + 0.55 * bulbFill - 0.28 * pinch + 0.65 * flare;
    const baseCurve = Math.pow(Math.max(0, 1 - Math.pow(t, p)), 0.54);
    const flareWidthBoost = 1 + 0.14 * flare * Math.sin(Math.pow(t, 0.85) * Math.PI);
    lonFactor = Math.min(1.0, baseCurve * flareWidthBoost);
  }

  // 2. Lengkungan bilge melintang (dasar datar + lengkung bilge halus)
  let secFactor = 1;
  if (vClamped < bilgeV) {
    const a = (vClamped / bilgeV) * (Math.PI / 2);
    const flatHalf = halfB - bilgeR;
    secFactor = (flatHalf + bilgeR * Math.sin(a)) / halfB;
  }

  const zHalf = Math.max(0, halfB * lonFactor * secFactor);

  // 3. Profil memanjang X: S-curve haluan (forefoot melengkung → gembung bulat bulb → pinggang cekung → raked flared stem ke +loa/2!)
  let x = (u - 0.5) * loa;
  if (u > 0.78) {
    const tBow = (u - 0.78) / 0.22;
    const wBow = tBow * tBow;

    const evalStemOffset = (vv) => {
      const rakeFromTop = Math.max(0, vFcTop - vv);
      const baseRake = -rakeFromTop * (loa * 0.042);
      const bulbPush = gauss(vv, vWL * 0.44, vWL * 0.26) * (loa * 0.022);
      const waistPull = gauss(vv, vWL + 0.04, 0.14) * (loa * 0.006);
      const forefootCut = Math.pow(Math.max(0, 1 - vv / 0.18), 2.2) * (loa * 0.024);
      return baseRake + bulbPush - waistPull - forefootCut;
    };
    // Normalisasi agar puncak forecastle (v = vFcTop) tepat menyentuh +loa/2 (LOA presisi R-SCALE-01!)
    const stemOffset = evalStemOffset(vClamped) - evalStemOffset(vFcTop);
    x += stemOffset * wBow;
  } else if (u < 0.14) {
    // Cutaway stern overhang: di bawah v < 0,58 buritan mundur maju (+X) memberi ruang terbuka penuh bagi propeller & rudder!
    const tStern = (0.14 - u) / 0.14;
    const cutDepth = (1 - smoothstep(0.08, 0.64, Math.min(1, vClamped))) * (loa * 0.048);
    const transomRake = (1 - Math.min(1, vClamped)) * (loa * 0.010);
    x += (cutDepth + transomRake) * tStern * tStern;
  }

  const y = vClamped * depth;
  return { x, y, zHalf };
}

// Kontur poligon potongan bidang air laut di dalam kulit lambung pada rentang sarat ballast..loaded (R-WATER-01).
// Menjamin 0 celah antara air dan lambung luar sekaligus 0 air menembus ke dalam ruang palka pada seluruh sarat & pasang surut.
export function buildWaterlineCutout(spec) {
  const { depth, draftBallast, draftLoaded } = spec;
  const vLow = THREE.MathUtils.clamp((draftBallast - 1.25) / depth, 0.18, 0.85);
  const vHigh = THREE.MathUtils.clamp((draftLoaded + 1.25) / depth, 0.22, 0.96);
  const inset = 0.24;
  const uSamples = [
    0.06, 0.08, 0.10, 0.125, 0.15, 0.175, 0.20,
    0.30, 0.50, 0.70, 0.80,
    0.83, 0.86, 0.89, 0.92, 0.945, 0.965,
  ];
  const stbdPts = [];
  const portPts = [];
  for (const u of uSamples) {
    const pLo = hullPoint(spec, u, vLow);
    const pHi = hullPoint(spec, u, vHigh);
    const zMin = Math.min(pLo.zHalf, pHi.zHalf) - inset;
    if (zMin <= 0.22) continue;
    // Ambil x yang paling aman berada di dalam kedua garis air (haluan lebih mundur di vLow, buritan lebih maju di vLow)
    const xSafe = u >= 0.5 ? Math.min(pLo.x, pHi.x) - 0.15 : Math.max(pLo.x, pHi.x) + 0.15;
    stbdPts.push([xSafe, +zMin]);
    portPts.unshift([xSafe, -zMin]);
  }
  return [...stbdPts, ...portPts];
}

// Hitung normal halus G1 di seluruh grid permukaan lambung (termasuk batas antar-pita warna & simetri haluan z = 0!)
// agar batas bulbousBow ↔ hullAntifouling ↔ hullBootTop ↔ hullTopsides ↔ forecastleHull 100% mulus tanpa garis lipatan shading!
function computeSmoothGridNormals(grid, sideSign) {
  const uCount = grid.length;
  const vCount = grid[0].length;
  const normals = Array.from({ length: uCount }, () => new Array(vCount));
  const tu = new THREE.Vector3();
  const tv = new THREE.Vector3();
  const n = new THREE.Vector3();

  for (let i = 0; i < uCount; i++) {
    const i0 = Math.max(0, i - 1);
    const i1 = Math.min(uCount - 1, i + 1);
    for (let j = 0; j < vCount; j++) {
      const j0 = Math.max(0, j - 1);
      const j1 = Math.min(vCount - 1, j + 1);
      const pu0 = grid[i0][j];
      const pu1 = grid[i1][j];
      const pv0 = grid[i][j0];
      const pv1 = grid[i][j1];

      tu.set(pu1.x - pu0.x, pu1.y - pu0.y, sideSign * (pu1.zHalf - pu0.zHalf));
      tv.set(pv1.x - pv0.x, pv1.y - pv0.y, sideSign * (pv1.zHalf - pv0.zHalf));

      // Starboard (+Z): tu × tv → keluar (+Z/+X); Port (-Z): tv × tu → keluar (-Z/+X)
      if (sideSign > 0) n.crossVectors(tu, tv);
      else n.crossVectors(tv, tu);

      // Pada garis tengah ujung haluan (i === uCount - 1, zHalf ≈ 0), simetris tepat di bidang XY (nz = 0) agar 0 seam di hidung!
      if (i === uCount - 1 && grid[i][j].zHalf < 0.02) {
        n.set(tv.y, -tv.x, 0);
      }
      if (n.lengthSq() < 1e-10) n.set(i === uCount - 1 ? 1 : 0, 0, sideSign);
      else n.normalize();
      normals[i][j] = [n.x, n.y, n.z];
    }
  }
  return normals;
}

// Bangun pita lambung terindeks dengan normal G1 terpadu antar-pita warna (mendukung potongan rentang iStart..iEnd & jStart..jEnd!).
function buildIndexedBand(grid, nStbd, nPort, iStart, iEnd, jStart, jEnd, mat, name, { includeTransom = false, includeBottom = false } = {}) {
  const positions = [];
  const normals = [];
  const indices = [];

  const nCols = iEnd - iStart + 1;
  const nRows = jEnd - jStart + 1;

  // Sisi Starboard (+Z)
  const stbdOffset = 0;
  for (let i = iStart; i <= iEnd; i++) {
    for (let j = jStart; j <= jEnd; j++) {
      const p = grid[i][j];
      positions.push(p.x, p.y, +p.zHalf);
      normals.push(...nStbd[i][j]);
    }
  }
  for (let c = 0; c < nCols - 1; c++) {
    for (let r = 0; r < nRows - 1; r++) {
      const a = stbdOffset + c * nRows + r;
      const b = stbdOffset + (c + 1) * nRows + r;
      const cc = stbdOffset + (c + 1) * nRows + (r + 1);
      const d = stbdOffset + c * nRows + (r + 1);
      indices.push(a, b, cc, a, cc, d);
    }
  }

  // Sisi Port (-Z)
  const portOffset = positions.length / 3;
  for (let i = iStart; i <= iEnd; i++) {
    for (let j = jStart; j <= jEnd; j++) {
      const p = grid[i][j];
      positions.push(p.x, p.y, -p.zHalf);
      normals.push(...nPort[i][j]);
    }
  }
  for (let c = 0; c < nCols - 1; c++) {
    for (let r = 0; r < nRows - 1; r++) {
      const a = portOffset + c * nRows + r;
      const b = portOffset + (c + 1) * nRows + r;
      const cc = portOffset + (c + 1) * nRows + (r + 1);
      const d = portOffset + c * nRows + (r + 1);
      indices.push(a, d, cc, a, cc, b);
    }
  }

  // Tutup buritan transom (u = 0, normal -X)
  if (includeTransom && iStart === 0) {
    const transomOffset = positions.length / 3;
    for (let j = jStart; j <= jEnd; j++) {
      const p = grid[0][j];
      positions.push(p.x, p.y, -p.zHalf);
      normals.push(-1, 0, 0);
      positions.push(p.x, p.y, +p.zHalf);
      normals.push(-1, 0, 0);
    }
    for (let r = 0; r < nRows - 1; r++) {
      const pLo = transomOffset + r * 2;
      const sLo = pLo + 1;
      const pHi = transomOffset + (r + 1) * 2;
      const sHi = pHi + 1;
      indices.push(pLo, sLo, sHi, pLo, sHi, pHi);
    }
  }

  // Pelat dasar lunas datar (normal -Y)
  if (includeBottom && jStart === 0) {
    const botOffset = positions.length / 3;
    for (let i = iStart; i <= iEnd; i++) {
      const p = grid[i][0];
      positions.push(p.x, 0, -p.zHalf);
      normals.push(0, -1, 0);
      positions.push(p.x, 0, +p.zHalf);
      normals.push(0, -1, 0);
    }
    for (let c = 0; c < nCols - 1; c++) {
      const p0 = botOffset + c * 2;
      const s0 = p0 + 1;
      const p1 = botOffset + (c + 1) * 2;
      const s1 = p1 + 1;
      indices.push(p0, p1, s1, p0, s1, s0);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setIndex(indices);
  applyBoxUV(geo, 7.5);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return nm(name, mesh);
}

// Bangun dinding geladak haluan (forecastleHull) sebagai KELANJUTAN LOFT MULUS dari hullTopsides (📷 REF-007):
// 0 patahan 90°! Transisi belakang melandai halus (curved sheer break) ke mainDeck & menerus raked flare hingga +loa/2!
function buildFairedForecastleWall(spec, uList, mat) {
  const { loa, depth, forecastleStartX } = spec;
  const uFcFull = THREE.MathUtils.clamp((forecastleStartX + loa / 2) / loa, 0.72, 0.94);
  const uDropStart = Math.max(0.70, uFcFull - 5.5 / loa);

  // Kumpulkan stasiun u dari awal lengkung sheer break hingga ujung haluan (u = 1.0)
  const uFc = [
    uDropStart,
    THREE.MathUtils.lerp(uDropStart, uFcFull, 0.35),
    THREE.MathUtils.lerp(uDropStart, uFcFull, 0.70),
    uFcFull,
    ...uList.filter((u) => u > uFcFull + 0.002),
  ];

  // 4 baris vertikal halus (frac 0..1) di atas y = depth (pada u <= uDropStart tinggi 0 → menyatu mulus ke mainDeck!)
  const vFracs = [0, 0.33, 0.67, 1.0];
  const fcGrid = uFc.map((u) => {
    const sheer = smoothstep(uDropStart, uFcFull, u);
    const localH = FC_HEIGHT * sheer;
    return vFracs.map((f) => hullPoint(spec, u, 1.0 + (localH * f) / depth));
  });

  // Hitung normal dari turunan langsung hullPoint di setiap titik (u, v) sehingga 100% menyambung mulus dengan hullTopsides di f = 0!
  const nStbd = Array.from({ length: uFc.length }, () => new Array(vFracs.length));
  const nPort = Array.from({ length: uFc.length }, () => new Array(vFracs.length));
  const tu = new THREE.Vector3();
  const tv = new THREE.Vector3();
  const n = new THREE.Vector3();
  const du = 0.003;
  const dv = 0.012;

  for (let i = 0; i < uFc.length; i++) {
    const u = uFc[i];
    const sheer = smoothstep(uDropStart, uFcFull, u);
    const localH = FC_HEIGHT * sheer;
    for (let j = 0; j < vFracs.length; j++) {
      const v = 1.0 + (localH * vFracs[j]) / depth;
      const pu0 = hullPoint(spec, Math.max(0, u - du), v);
      const pu1 = hullPoint(spec, Math.min(1, u + du), v);
      const pv0 = hullPoint(spec, u, Math.max(0, v - dv));
      const pv1 = hullPoint(spec, u, v + dv);
      for (const s of [1, -1]) {
        tu.set(pu1.x - pu0.x, pu1.y - pu0.y, s * (pu1.zHalf - pu0.zHalf));
        tv.set(pv1.x - pv0.x, pv1.y - pv0.y, s * (pv1.zHalf - pv0.zHalf));
        if (s > 0) n.crossVectors(tu, tv);
        else n.crossVectors(tv, tu);
        if (i === uFc.length - 1 && fcGrid[i][j].zHalf < 0.02) n.set(tv.y, -tv.x, 0);
        if (n.lengthSq() < 1e-10) n.set(1, 0, s);
        else n.normalize();
        if (s > 0) nStbd[i][j] = [n.x, n.y, n.z];
        else nPort[i][j] = [n.x, n.y, n.z];
      }
    }
  }

  const mesh = buildIndexedBand(fcGrid, nStbd, nPort, 0, uFc.length - 1, 0, vFracs.length - 1, mat, 'forecastleHull');
  const fcTopOutline = uFc
    .filter((u) => u >= uFcFull - 1e-4)
    .map((u) => hullPoint(spec, u, forecastleTopV(spec)));
  return { mesh, fcTopOutline, uFcFull, uDropStart };
}

function buildLoftedHull(spec, mats) {
  const g = new THREE.Group();
  g.name = 'hullBody';

  const { depth, draftLoaded } = spec;
  // 34 stasiun rapat di buritan & haluan (termasuk u = 0.88 batas bulbousBow & 0.998 ujung bulat tumpul 📷 REF-007!)
  const uList = [
    0.0, 0.015, 0.03, 0.05, 0.075, 0.10, 0.125, 0.15, 0.175, 0.20,
    0.26, 0.34, 0.42, 0.50, 0.58, 0.66, 0.74, 0.78,
    0.81, 0.84, 0.88, 0.905, 0.93, 0.952, 0.970, 0.983, 0.992, 0.997, 1.0,
  ];
  const iBulbStart = uList.indexOf(0.88);
  const vBootBot = THREE.MathUtils.clamp(draftLoaded / depth, 0.56, 0.74);
  // Pita boot-top ramping & bersih di batas garis air (📷 MV MEDI SYDNEY: pertemuan merah-atas tajam & elegan)
  const vBootTop = Math.min(0.84, vBootBot + 0.024);
  const vList = [
    0.0, 0.025, 0.06, 0.11, 0.17, 0.25, 0.34, 0.44, 0.54,
    vBootBot, vBootTop, 0.80, 0.88, 0.94, 1.0,
  ];
  const jBootBot = vList.indexOf(vBootBot);
  const jBootTop = vList.indexOf(vBootTop);

  const grid = uList.map((u) => vList.map((v) => hullPoint(spec, u, v)));
  const nStbd = computeSmoothGridNormals(grid, +1);
  const nPort = computeSmoothGridNormals(grid, -1);

  // Lambung bawah air: hullAntifouling (buritan–bahu haluan) + bulbousBow terpadu di hidung depan (u >= 0,88, 0 seam shading!)
  g.add(buildIndexedBand(grid, nStbd, nPort, 0, iBulbStart, 0, jBootBot, mats.antifouling, 'hullAntifouling', { includeTransom: true, includeBottom: true }));
  g.add(buildIndexedBand(grid, nStbd, nPort, iBulbStart, uList.length - 1, 0, jBootBot, mats.antifouling, 'bulbousBow', { includeBottom: true }));
  g.add(buildIndexedBand(grid, nStbd, nPort, 0, uList.length - 1, jBootBot, jBootTop, mats.boottop, 'hullBootTop', { includeTransom: true }));
  g.add(buildIndexedBand(grid, nStbd, nPort, 0, uList.length - 1, jBootTop, vList.length - 1, mats.topsides, 'hullTopsides', { includeTransom: true }));

  // Dinding forecastleHull menyatu 100% mulus di atas hullTopsides (dimasukkan ke hullBody agar LOA & siluet 1 kesatuan!)
  const fcWall = buildFairedForecastleWall(spec, uList, mats.topsides);
  g.add(fcWall.mesh);

  return {
    group: g,
    uList,
    deckOutline: uList.map((u) => hullPoint(spec, u, 1.0)),
    fcTopOutline: fcWall.fcTopOutline,
    uFcDropStart: fcWall.uDropStart,
  };
}

// Dek utama dengan lubang palka nyata + dinding ruang palka bergelombang + rak pipa dek + ventilasi/booby hatch.
function buildMainDeckAndHolds(spec, holds, deckOutline, mats) {
  const g = new THREE.Group();
  g.name = 'mainDeckGroup';
  const { loa, depth, forecastleStartX } = spec;
  const deckT = 0.26;

  // Kontur dek berhenti tepat di belakang dinding belakang forecastle (forecastleStartX + 0,15 m) agar 0% menembus kulit bow flare depan!
  // Lebar tiap stasiun memakai minimum dari v = 1,0 & sisi bawah plat (depth - deckT) dikurangi inset 0,10 m (0 vertex tembus lambung!).
  const maxDeckX = forecastleStartX + 0.15;
  const vBotDeck = (depth - deckT) / depth;
  const deckPts = [];
  for (const pt of deckOutline) {
    if (pt.x > maxDeckX - 0.15) continue;
    const u = THREE.MathUtils.clamp((pt.x + loa / 2) / loa, 0, 1);
    const zSafe = Math.min(pt.zHalf, hullPoint(spec, u, vBotDeck).zHalf) - 0.10;
    deckPts.push({ x: pt.x, zHalf: Math.max(0.2, zSafe) });
  }
  const uEndDeck = THREE.MathUtils.clamp((maxDeckX + loa / 2) / loa, 0, 1);
  const zEndSafe = Math.min(hullPoint(spec, uEndDeck, 1.0).zHalf, hullPoint(spec, uEndDeck, vBotDeck).zHalf) - 0.12;
  deckPts.push({ x: maxDeckX, zHalf: Math.max(0.2, zEndSafe) });

  const shape = new THREE.Shape();
  shape.moveTo(deckPts[0].x + 0.10, -deckPts[0].zHalf);
  for (let i = 1; i < deckPts.length; i++) shape.lineTo(deckPts[i].x, -deckPts[i].zHalf);
  for (let i = deckPts.length - 1; i >= 0; i--) shape.lineTo(deckPts[i].x, +deckPts[i].zHalf);
  shape.closePath();

  // Lubangi dek untuk setiap palka
  for (const h of holds) {
    const hole = new THREE.Path();
    const x0 = h.x - h.len / 2;
    const x1 = h.x + h.len / 2;
    const y0 = -h.wid / 2;
    const y1 = +h.wid / 2;
    hole.moveTo(x0, y0);
    hole.lineTo(x0, y1);
    hole.lineTo(x1, y1);
    hole.lineTo(x1, y0);
    hole.closePath();
    shape.holes.push(hole);
  }

  const deckBevel = 0.035;
  const deckGeo = new THREE.ExtrudeGeometry(shape, {
    depth: deckT - deckBevel * 2,
    bevelEnabled: true,
    bevelThickness: deckBevel,
    bevelSize: 0.025,
    bevelSegments: 1,
  });
  deckGeo.translate(0, 0, deckBevel);
  deckGeo.rotateX(-Math.PI / 2);
  applyBoxUV(deckGeo, 6.0);
  const deckMesh = new THREE.Mesh(deckGeo, mats.deck);
  deckMesh.position.y = depth - deckT;
  deckMesh.castShadow = true;
  deckMesh.receiveShadow = true;
  g.add(nm('mainDeck', deckMesh));

  // Tepi pengaman dek (bulwark / gunwale) sepanjang sisi kiri-kanan dari buritan sampai pangkal transisi melandai forecastle
  const gunwaleH = 0.92;
  const gunwaleT = 0.22;
  for (const side of [-1, 1]) {
    const pts = deckOutline.filter((pt) => pt.x <= spec.forecastleStartX - 2.6);
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i];
      const p1 = pts[i + 1];
      const z0 = side * (p0.zHalf - gunwaleT * 0.5);
      const z1 = side * (p1.zHalf - gunwaleT * 0.5);
      const dx = p1.x - p0.x;
      const dz = z1 - z0;
      const segLen = Math.hypot(dx, dz);
      if (segLen < 0.2) continue;
      const rail = rbox(segLen + 0.08, gunwaleH, gunwaleT, mats.topsides, { bevel: 0.03, seg: 1 });
      rail.position.set((p0.x + p1.x) / 2, depth + gunwaleH / 2 - 0.03, (z0 + z1) / 2);
      rail.rotation.y = -Math.atan2(dz, dx);
      g.add(nm('deckGunwale', rail));
      // Bibir atas putih membulat di tepi bulwark (khas kapal curah modern)
      const cap = rbox(segLen + 0.08, 0.12, gunwaleT + 0.06, mats.white, { bevel: 0.025, seg: 1 });
      cap.position.set((p0.x + p1.x) / 2, depth + gunwaleH - 0.02, (z0 + z1) / 2);
      cap.rotation.y = -Math.atan2(dz, dx);
      g.add(nm('gunwaleCap', cap));
    }
  }

  // Jalur pipa hidrolik & pemadam dek ganda (deckPipeLine) + penopang rak pipa (deckPipeSupport, R-MATE-01 & R-COLL-02)!
  // Ditempatkan di koridor aman antara stiffener coaming & kaki rel trackway Palka #1 (z = holdStd.wid/2 + 1,35 m) → 0 melayang, 0 tembus rel, 0 keluar lambung!
  const pipeStartX = spec.superMaxX + 0.08;
  const pipeEndX = spec.forecastleStartX + 0.05;
  const pipeLen = pipeEndX - pipeStartX;
  const pipeMidX = (pipeStartX + pipeEndX) * 0.5;
  const pipeZ = spec.holdStd.wid / 2 + 1.35;

  const mainPipe = cyl(0.10, 0.10, pipeLen, M.steel, 8);
  mainPipe.rotation.z = Math.PI / 2;
  g.add(nm('deckPipeLine', at(mainPipe, pipeMidX, depth + 0.285, pipeZ - 0.14)));

  const auxPipe = cyl(0.08, 0.08, pipeLen, M.darkSteel, 8);
  auxPipe.rotation.z = Math.PI / 2;
  g.add(nm('deckPipeLine', at(auxPipe, pipeMidX, depth + 0.265, pipeZ + 0.14)));

  // Penopang rak pipa (pipe rack saddles) menancap kokoh ke mainDeck setiap ~10 m (0 celah melayang!)
  const nSaddles = Math.max(10, Math.round(pipeLen / 10.5));
  for (let k = 0; k < nSaddles; k++) {
    const sx = pipeStartX + 1.4 + (k / (nSaddles - 1)) * (pipeLen - 2.8);
    g.add(nm('deckPipeSupport', at(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.19, 0.58), M.darkSteel), sx, depth + 0.095, pipeZ)));
    g.add(nm('deckPipeSupport', at(new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, 0.66), M.darkSteel), sx, depth + 0.20, pipeZ)));
  }

  // Ventilator jamur (mushroom vents) & booby hatch akses tangga palka di cross-deck (R-FORM-01 & R-DETAIL-01)
  for (let i = 0; i < holds.length - 1; i++) {
    const midX = ((holds[i].x - holds[i].len / 2) + (holds[i + 1].x + holds[i + 1].len / 2)) / 2;
    const zVent = spec.beam / 2 - 2.3;
    for (const side of [-1, 1]) {
      const zv = side * zVent;
      // Flens dasar di dek + pipa ventilator + leher kisi gelap + topi jamur kubah lathe + roda pengatur puncak 📐
      g.add(nm('deckVentStem', at(cyl(0.35, 0.38, 0.08, M.darkSteel, 8), midX, depth + 0.04, zv)));
      g.add(nm('deckVentStem', at(cyl(0.24, 0.26, 1.12, mats.white, 8), midX, depth + 0.62, zv)));
      g.add(nm('deckVentStem', at(cyl(0.29, 0.29, 0.20, M.darkSteel, 8), midX, depth + 1.24, zv)));
      g.add(nm('deckVentCap', at(buildMushroomVentCap(mats.white), midX, depth + 1.28, zv)));
      g.add(nm('deckVentCap', at(cyl(0.035, 0.035, 0.14, M.darkSteel, 6), midX, depth + 1.63, zv)));
      g.add(nm('deckVentCap', at(cyl(0.14, 0.14, 0.035, M.darkSteel, 8), midX, depth + 1.70, zv)));
    }
    // Booby hatch (akses tangga palka berlapis: flens dasar + coaming + seal + tutup berengsel + roda kunci + klip) 📐
    // Pada Panamax (tanpa crane) di tengah (z = 0); pada Supramax/Handysize digeser ke sisi kiri pedestal crane (z = -3,4 m)!
    const bhZ = spec.craneCount === 0 ? 0 : -3.4;
    g.add(nm('holdAccessHatch', at(new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.08, 1.28), M.darkSteel), midX, depth + 0.04, bhZ)));
    g.add(nm('holdAccessHatch', at(rbox(1.12, 0.70, 1.12, mats.white, { bevel: 0.03, seg: 1 }), midX, depth + 0.42, bhZ)));
    g.add(nm('holdAccessHatch', at(new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.05, 1.18), M.darkSteel), midX, depth + 0.78, bhZ)));
    g.add(nm('holdAccessHatch', at(rbox(1.26, 0.13, 1.26, mats.white, { bevel: 0.025, seg: 1 }), midX, depth + 0.87, bhZ)));
    // 2 engsel silinder di sisi belakang (-X) + roda kunci sentral di puncak tutup + 2 klip pengunci samping
    for (const hz of [-0.36, 0.36]) {
      const hg = cyl(0.045, 0.045, 0.18, M.darkSteel, 6);
      hg.rotation.x = Math.PI / 2;
      g.add(nm('holdAccessHatch', at(hg, midX - 0.63, depth + 0.84, bhZ + hz)));
    }
    g.add(nm('holdAccessHatch', at(cyl(0.035, 0.035, 0.12, M.darkSteel, 6), midX, depth + 0.98, bhZ)));
    g.add(nm('holdAccessHatch', at(cyl(0.18, 0.18, 0.04, M.darkSteel, 8), midX, depth + 1.05, bhZ)));
    for (const sz of [-0.63, 0.63]) {
      g.add(nm('holdAccessHatch', at(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.07), M.darkSteel), midX + 0.20, depth + 0.80, bhZ + sz)));
    }
  }

  // Interior palka OKTAGONAL (segi delapan) nyata (📷 Midship Section of a Bulk Carrier):
  // Lubang dek h.wid melebar ke luar di bawah Topside Wing Tanks (Upper Wing Tanks) → dinding samping ber-frame →
  // menyempit kembali lewat Hopper Tanks bawah → alas datar Inner Bottom + Lower Bulkhead Stool padat + tangga & bilge well!
  const holdsGroup = new THREE.Group();
  holdsGroup.name = 'cargoHoldInterior';
  const holdFloorY = 2.4;
  const holdTopY = depth - 0.04;
  const holdH = holdTopY - holdFloorY;
  const wallT = 0.35;
  const slopeBotH = 2.55;
  const slopeTopH = 2.45;
  const stoolH = 1.65;
  const stoolRun = 1.15;
  const floorMat = mats.holdFloor ?? mats.holdInterior;

  for (const h of holds) {
    const hg = new THREE.Group();
    hg.name = `cargoHold_${h.index}`;

    // Lebar ruang dalam palka di bagian tengah (lebih lebar dari lubang palka h.wid untuk membentuk profil oktagonal!)
    const wingOut = Math.min(2.3, (spec.beam - h.wid) * 0.28);
    const holdInnerW = h.wid + wingOut * 2;
    const sideVertH = Math.max(2.0, holdH - slopeBotH - slopeTopH);

    // Alas datar (Inner Bottom / Tank Top Plating — warna baja lebih gelap agar kedalaman palka kosong tegas terbaca)
    const floor = new THREE.Mesh(new THREE.BoxGeometry(h.len + wallT * 2, 0.35, holdInnerW + wallT * 2), floorMat);
    hg.add(nm('holdFloor', at(floor, h.x, holdFloorY - 0.175, 0)));

    // 2 penutup sumur bilga (bilge well grating covers 📐) di sudut belakang kiri & kanan lantai palka (terlihat saat palka kosong!)
    for (const sz of [-1, 1]) {
      const bw = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.05, 1.05), M.grating);
      hg.add(nm('bilgeWellCover', at(bw, h.x - h.len / 2 + stoolRun + 0.85, holdFloorY + 0.025, sz * (h.wid / 2 - 0.85))));
    }

    // Sekat melintang depan & belakang + rusuk corrugated vertikal + Lower Bulkhead Stool PADAT arah benar (0 celah ke hopper!)
    const stoolHalfBot = h.wid / 2 + 0.06;
    const stoolHalfTop = h.wid / 2 + wingOut * (stoolH / slopeBotH) + 0.06;
    for (const sx of [-1, 1]) {
      const wallFaceX = h.x + sx * (h.len / 2);
      const bhX = wallFaceX + sx * (wallT / 2);
      const bh = new THREE.Mesh(new THREE.BoxGeometry(wallT, holdH, holdInnerW + wallT * 2), mats.holdInterior);
      hg.add(nm('holdBulkhead', at(bh, bhX, holdFloorY + holdH / 2, 0)));

      // Lower bulkhead stool miring PADAT di pangkal bawah sekat (lebar di bawah menjorok ke tengah palka, rapat ke sekat di atas!)
      const stool = buildLowerStoolMesh(sx, wallFaceX, holdFloorY, stoolH, stoolRun, stoolHalfBot, stoolHalfTop, mats.holdSlope);
      hg.add(nm('bulkheadLowerStool', stool));

      // Rusuk corrugated vertikal di atas lower stool (BoxGeometry hemat segitiga, tegas di dalam palka!)
      const nCorr = 5;
      for (let k = 0; k < nCorr; k++) {
        const cz = -h.wid * 0.38 + (k / (nCorr - 1)) * (h.wid * 0.76);
        const rib = new THREE.Mesh(new THREE.BoxGeometry(0.32, holdH - stoolH - 0.25, 0.56), mats.holdSlope);
        hg.add(nm('bulkheadCorrugation', at(rib, wallFaceX - sx * 0.10, holdFloorY + stoolH + (holdH - stoolH) / 2, cz)));
      }
    }

    // Tangga akses dalam palka (hold vertical ladder 📐) di dinding sekat belakang (terlihat jelas saat palka kosong!)
    const ladX = h.x - h.len / 2 + 0.34;
    const ladBotY = holdFloorY + stoolH;
    const ladH = holdTopY - ladBotY;
    for (const sz of [-0.22, 0.22]) {
      hg.add(nm('holdLadder', at(new THREE.Mesh(new THREE.BoxGeometry(0.06, ladH, 0.06), M.darkSteel), ladX, ladBotY + ladH / 2, sz)));
      // Bagian miring tangga menuruni permukaan lower bulkhead stool sampai lantai tank top
      const sLen = Math.hypot(stoolH, stoolRun);
      const sRail = new THREE.Mesh(new THREE.BoxGeometry(0.06, sLen, 0.06), M.darkSteel);
      sRail.position.set(h.x - h.len / 2 + stoolRun * 0.5 + 0.12, holdFloorY + stoolH * 0.5 + 0.08, sz);
      sRail.rotation.z = Math.atan2(stoolRun, stoolH);
      hg.add(nm('holdLadder', sRail));
    }
    const nRungs = Math.max(12, Math.round(ladH / 0.85));
    for (let r = 0; r < nRungs; r++) {
      const ry = ladBotY + 0.4 + (r / (nRungs - 1)) * (ladH - 0.8);
      hg.add(nm('holdLadder', at(new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, 0.44), M.darkSteel), ladX, ry, 0)));
    }

    // Dinding samping luar (Side Shell) + Tulang Rangka Samping (Side Frames 📷) + Hopper Tank Bawah + Topside Wing Tank Atas!
    const diagBotLen = Math.hypot(slopeBotH, wingOut);
    const diagBotAng = Math.atan2(wingOut, slopeBotH);
    const diagTopLen = Math.hypot(slopeTopH, wingOut);
    const diagTopAng = Math.atan2(wingOut, slopeTopH);

    for (const sz of [-1, 1]) {
      // Dinding samping vertikal (bagian luar oktagon)
      const sw = new THREE.Mesh(new THREE.BoxGeometry(h.len, holdH, wallT), mats.holdInterior);
      hg.add(nm('holdSideWall', at(sw, h.x, holdFloorY + holdH / 2, sz * (holdInnerW / 2 + wallT / 2))));

      // 5 tulang vertikal samping (side shell frames) antara hopper tank & topside wing tank
      const nFrames = 5;
      for (let f = 0; f < nFrames; f++) {
        const fx = h.x - h.len * 0.40 + (f / (nFrames - 1)) * (h.len * 0.80);
        const fr = new THREE.Mesh(new THREE.BoxGeometry(0.24, sideVertH, 0.34), mats.holdSlope);
        hg.add(nm('holdSideFrame', at(fr, fx, holdFloorY + slopeBotH + sideVertH / 2, sz * (holdInnerW / 2 - 0.16))));
      }

      // Lereng bawah: Hopper Ballast Tank (miring masuk ke lantai datar palka)
      const hopperSlope = new THREE.Mesh(new THREE.BoxGeometry(h.len - 0.04, diagBotLen, 0.28), mats.holdSlope);
      hopperSlope.position.set(h.x, holdFloorY + slopeBotH * 0.5, sz * (h.wid / 2 + wingOut * 0.5));
      hopperSlope.rotation.x = sz * diagBotAng;
      hg.add(nm('holdHopperSlope', hopperSlope));

      // Lereng atas: Topside / Upper Wing Ballast Tank (miring keluar dari bibir lubang palka ke dinding samping 📷!)
      const topTankSlope = new THREE.Mesh(new THREE.BoxGeometry(h.len - 0.04, diagTopLen, 0.28), mats.holdSlope);
      topTankSlope.position.set(h.x, holdTopY - slopeTopH * 0.5, sz * (h.wid / 2 + wingOut * 0.5));
      topTankSlope.rotation.x = -sz * diagTopAng;
      hg.add(nm('holdTopsideTank', topTankSlope));
    }

    holdsGroup.add(hg);
  }
  mergeStaticByMaterial(holdsGroup, 'cargoHoldInterior', { recursive: true });
  g.add(holdsGroup);
  mergeStaticByMaterial(g, 'mainDeckGroup');

  return {
    group: g,
    holdFloorY,
    holdCavitySpec: { holdFloorY, holdTopY, slopeBotH, slopeTopH, stoolH, stoolRun },
  };
}

// Perlengkapan dek haluan (forecastle floor, breakwater belakang + tangga naik, bulwark sewarna lambung 📷 REF-007,
// windlass, tabung hawsepipe jangkar miring di lengkung bow flare, & tiang haluan).
// Catatan: kulit luar forecastleHull & bulbousBow sudah ter-loft menyatu 100% mulus di dalam hullBody!
function buildBowAndForecastle(spec, loft, mats) {
  const g = new THREE.Group();
  g.name = 'forecastleDeck';
  const { loa, depth } = spec;
  const bowX = loa / 2;
  const fcStartX = spec.forecastleStartX;
  const fcH = FC_HEIGHT;
  const fcPts = loft.fcTopOutline;

  // 1. Dinding belakang forecastle (breakwater melintang) + 2 tangga akses (forecastleStair) berpegangan & pagar belakang!
  const zBackHalf = Math.max(2.0, fcPts[0].zHalf - 0.14);
  const aftWall = rbox(0.28, fcH + 0.10, zBackHalf * 2, mats.topsides, { bevel: 0.03, seg: 1 });
  g.add(nm('forecastleBreakwater', at(aftWall, fcStartX + 0.12, depth + fcH * 0.5 - 0.04, 0)));
  const stairZAbs = Math.min(zBackHalf - 2.2, spec.holdStd.wid * 0.44);
  for (const side of [-1, 1]) {
    const stX0 = fcStartX - 2.15;
    const stX1 = fcStartX + 0.06;
    const stZ = side * stairZAbs;
    const sLen = Math.hypot(stX1 - stX0, fcH);
    const ang = Math.atan2(fcH, stX1 - stX0);
    for (const dz of [-0.34, 0.34]) {
      const str = new THREE.Mesh(new THREE.BoxGeometry(sLen, 0.09, 0.06), M.darkSteel);
      str.position.set((stX0 + stX1) * 0.5, depth + fcH * 0.5, stZ + dz);
      str.rotation.z = ang;
      g.add(nm('forecastleStair', str));
      // Pegangan pipa tangga naik forecastle + tiang pangkal/ujung
      g.add(pipeBetween(new THREE.Vector3(stX0, depth + 0.96, stZ + dz), new THREE.Vector3(stX1, depth + fcH + 0.96, stZ + dz), 0.025, mats.white, 'forecastleStair', 6));
      g.add(nm('forecastleStair', at(new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.96, 0.05), mats.white), stX0, depth + 0.48, stZ + dz)));
      g.add(nm('forecastleStair', at(new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.96, 0.05), mats.white), stX1, depth + fcH + 0.48, stZ + dz)));
    }
    const nSt = 7;
    for (let k = 1; k < nSt; k++) {
      const f = k / nSt;
      g.add(nm('forecastleStair', at(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 0.64), M.grating), THREE.MathUtils.lerp(stX0, stX1, f), depth + fcH * f, stZ)));
    }
  }

  // 2. Lantai dek forecastle mengikuti kontur sisi bawah pelat di bow flare (0 mengintip/tembus keluar!)
  const fcFloorY = depth + fcH - 0.08;
  const vFcFloorBot = fcFloorY / depth;
  const fcFloorShape = new THREE.Shape();
  const fcFloorPts = fcPts.map((pt, i) => {
    const u = THREE.MathUtils.clamp((pt.x + loa / 2) / loa, 0, 1);
    const zBot = hullPoint(spec, u, vFcFloorBot).zHalf;
    const z = Math.max(0, Math.min(pt.zHalf, zBot) - 0.14);
    const x = pt.x - (i === fcPts.length - 1 ? 0.22 : 0);
    return { x, z };
  });
  fcFloorShape.moveTo(fcFloorPts[0].x + 0.06, -fcFloorPts[0].z);
  for (let i = 1; i < fcFloorPts.length; i++) fcFloorShape.lineTo(fcFloorPts[i].x, -fcFloorPts[i].z);
  for (let i = fcFloorPts.length - 1; i >= 0; i--) {
    if (i === fcFloorPts.length - 1 && fcFloorPts[i].z < 0.02) continue;
    fcFloorShape.lineTo(fcFloorPts[i].x, +fcFloorPts[i].z);
  }
  fcFloorShape.closePath();
  const fcTopGeo = new THREE.ExtrudeGeometry(fcFloorShape, {
    depth: 0.10,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 1,
  });
  fcTopGeo.translate(0, 0, 0.02);
  fcTopGeo.rotateX(-Math.PI / 2);
  const fcTop = new THREE.Mesh(fcTopGeo, mats.deck);
  fcTop.position.y = fcFloorY;
  fcTop.castShadow = true;
  fcTop.receiveShadow = true;
  g.add(nm('forecastleFloor', fcTop));

  const fcY = depth + fcH + 0.04;

  // Pagar pengaman tepi belakang forecastle (forecastleRearRail) dengan bukaan resmi di kedua tangga!
  const addFcRearRail = (zA, zB) => {
    const len = Math.abs(zB - zA);
    if (len < 0.2) return;
    const rx = fcStartX + 0.18;
    g.add(pipeBetween(new THREE.Vector3(rx, fcY + 1.02, zA), new THREE.Vector3(rx, fcY + 1.02, zB), 0.030, mats.white, 'forecastleRearRail', 6));
    g.add(pipeBetween(new THREE.Vector3(rx, fcY + 0.52, zA), new THREE.Vector3(rx, fcY + 0.52, zB), 0.022, mats.white, 'forecastleRearRail', 6));
    const np = Math.max(2, Math.round(len / 2.2) + 1);
    for (let i = 0; i < np; i++) {
      g.add(nm('forecastleRearRail', at(new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.02, 0.05), mats.white), rx, fcY + 0.51, THREE.MathUtils.lerp(zA, zB, i / (np - 1)))));
    }
  };
  addFcRearRail(-(stairZAbs - 0.42), +(stairZAbs - 0.42));
  for (const side of [-1, 1]) {
    addFcRearRail(side * (stairZAbs + 0.42), side * (zBackHalf - 0.15));
  }

  // 3. Pagar bulwark depan forecastle SEWARNA lambung atas + rusuk pengaku dalam & bingkai lubang tambat (📷 MV MEDI SYDNEY REF-007!)
  const bulH = 1.15;
  for (const side of [-1, 1]) {
    for (let i = 0; i < fcPts.length - 1; i++) {
      const p0 = fcPts[i];
      const p1 = fcPts[i + 1];
      const z0 = side * Math.max(0.08, p0.zHalf - 0.13);
      const z1 = side * Math.max(0.08, p1.zHalf - 0.13);
      const dx = p1.x - p0.x;
      const dz = z1 - z0;
      const segLen = Math.hypot(dx, dz);
      if (segLen < 0.18) continue;
      const yaw = -Math.atan2(dz, dx);
      const mx = (p0.x + p1.x) / 2;
      const mz = (z0 + z1) / 2;
      const bw = rbox(segLen + 0.12, bulH, 0.22, mats.topsides, { bevel: 0.025, seg: 1 });
      bw.position.set(mx, fcY + bulH / 2 - 0.06, mz);
      bw.rotation.y = yaw;
      g.add(nm('forecastleBulwark', bw));
      const cap = new THREE.Mesh(new THREE.BoxGeometry(segLen + 0.12, 0.07, 0.28), M.darkSteel);
      cap.position.set(mx, fcY + bulH - 0.04, mz);
      cap.rotation.y = yaw;
      g.add(nm('forecastleBulwark', cap));
      // Rusuk pengaku dalam pagar (bulwark stay brackets) & bingkai chock bulwark (📷 MV MEDI SYDNEY close-up!)
      if (segLen >= 1.1) {
        const brk = new THREE.Mesh(new THREE.BoxGeometry(0.10, bulH * 0.72, 0.42), mats.topsides);
        brk.position.set(mx, fcY + bulH * 0.36, mz - side * 0.24);
        brk.rotation.y = yaw;
        g.add(nm('forecastleBulwark', brk));
      }
      if (i % 2 === 1 && segLen >= 1.35) {
        const chFrame = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.56, 0.32), M.darkSteel);
        chFrame.position.set(mx, fcY + bulH * 0.62, mz);
        chFrame.rotation.y = yaw;
        g.add(nm('forecastleBulwarkChock', chFrame));
      }
    }
  }

  // 4. Dua unit Combined Anchor Windlass & Mooring Winch lengkap (📷 MV MEDI SYDNEY REF-007: 2 drum tali merah-cokelat + gypsy + rantai + stopper + spurling pipe!)
  const ropeMat = mats.hatchCover ?? M.castIron;
  for (const side of [-1, 1]) {
    const wx = fcStartX + (bowX - fcStartX) * 0.44;
    const wz = side * 3.7;
    const wg = new THREE.Group();
    wg.position.set(wx, fcY, wz);

    // Pelat dasar & 3 dinding rangka penopang samping (side frames, 0 melayang!)
    wg.add(nm('anchorWindlass', at(new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.14, 3.6), M.darkSteel), 0, 0.07, 0)));
    for (const fz of [-1.52, -0.08, 1.48]) {
      wg.add(nm('anchorWindlass', at(rbox(2.6, 1.38, 0.18, M.darkSteel, { bevel: 0.025, seg: 1 }), -0.15, 0.78, fz)));
    }
    // Boks motor hidrolik & gearbox di belakang rangka
    wg.add(nm('anchorWindlassMotor', at(rbox(1.15, 0.96, 1.35, M.darkSteel, { bevel: 0.03, seg: 1 }), -1.25, 0.62, -side * 0.45)));
    // 2 drum tali tambat besar warna merah-cokelat ber-flens besi gelap (📷 MV MEDI SYDNEY!)
    for (const dz of [-0.78, 0.70]) {
      const coil = cyl(0.62, 0.62, 1.12, ropeMat, 12);
      coil.rotation.x = Math.PI / 2;
      wg.add(nm('anchorWindlassDrum', at(coil, 0.10, 1.02, dz)));
      for (const fl of [-0.56, 0.56]) {
        const flg = cyl(0.84, 0.84, 0.07, M.darkSteel, 12);
        flg.rotation.x = Math.PI / 2;
        wg.add(nm('anchorWindlassDrum', at(flg, 0.10, 1.02, dz + fl)));
      }
    }
    // Roda rantai jangkar (chain gypsy wheel) + warping head di sisi luar + 2 roda tangan rem (brake handwheel)
    const gypsy = cyl(0.56, 0.56, 0.36, M.castIron, 10);
    gypsy.rotation.x = Math.PI / 2;
    wg.add(nm('anchorWindlassDrum', at(gypsy, 0.85, 0.92, -side * 0.72)));
    const warp = cyl(0.24, 0.30, 0.52, M.castIron, 8);
    warp.rotation.x = Math.PI / 2;
    wg.add(nm('anchorWindlassDrum', at(warp, 0.10, 1.02, side * 1.82)));
    for (const dz of [-0.78, 0.70]) {
      wg.add(nm('anchorWindlass', at(cyl(0.03, 0.03, 0.32, M.steel, 6), -0.45, 1.56, dz)));
      wg.add(nm('anchorWindlass', at(cyl(0.22, 0.22, 0.04, M.steel, 8), -0.45, 1.73, dz)));
    }
    g.add(wg);

    // Chain stopper ber-roller + pipa rantai (spurling pipe) di dek + rantai jangkar miring turun ke hawsepipe!
    const stopX = wx + 2.65;
    const stopZ = wz - side * 0.72;
    g.add(nm('chainStopper', at(rbox(1.55, 0.54, 0.78, M.castIron, { bevel: 0.035, seg: 1 }), stopX, fcY + 0.27, stopZ)));
    g.add(nm('chainStopper', at(cyl(0.32, 0.38, 0.36, M.darkSteel, 10), stopX + 1.15, fcY + 0.18, stopZ)));
    g.add(pipeBetween(new THREE.Vector3(wx + 0.95, fcY + 0.92, stopZ), new THREE.Vector3(stopX + 1.12, fcY + 0.28, stopZ), 0.11, M.castIron, 'anchorChain', 6));

    // Tabung hawsepipe bolster miring keluar-bawah tertanam di permukaan bow flare + jangkar Hall di mulut bawahnya (📷 REF-007)!
    const uAnc = 0.942;
    const vAnc = 0.92;
    const ptAnc = hullPoint(spec, uAnc, vAnc);
    const ptAncFwd = hullPoint(spec, Math.min(0.99, uAnc + 0.015), vAnc);
    const ptAncUp = hullPoint(spec, uAnc, vAnc + 0.08);
    const yaw = -Math.atan2(side * (ptAncFwd.zHalf - ptAnc.zHalf), ptAncFwd.x - ptAnc.x);
    const flareTilt = Math.atan2(ptAncUp.zHalf - ptAnc.zHalf, ptAncUp.y - ptAnc.y);

    const ancG = new THREE.Group();
    ancG.position.set(ptAnc.x, ptAnc.y, side * (ptAnc.zHalf - 0.10));
    ancG.rotation.y = yaw;
    ancG.rotation.x = side * -flareTilt;

    const bolster = cyl(0.62, 0.72, 2.55, mats.topsides, 12);
    bolster.position.set(0, 0.35, side * 0.38);
    bolster.rotation.x = side * 0.52;
    ancG.add(nm('anchorPocket', bolster));
    const lip = cyl(0.76, 0.76, 0.22, M.darkSteel, 12);
    lip.position.set(0, -0.78, side * 0.98);
    lip.rotation.x = side * 0.52;
    ancG.add(nm('anchorPocket', lip));

    const shank = new THREE.Mesh(new THREE.BoxGeometry(0.36, 1.9, 0.32), M.darkSteel);
    shank.position.set(0, -0.82, side * 1.04);
    shank.rotation.x = side * 0.45;
    ancG.add(nm('bowAnchor', shank));
    const crown = rbox(1.75, 0.48, 0.44, M.darkSteel, { bevel: 0.05, seg: 1 });
    ancG.add(nm('bowAnchor', at(crown, 0, -1.62, side * 1.38)));
    for (const fx of [-0.62, 0.62]) {
      const fluke = buildAnchorFluke(M.darkSteel);
      fluke.position.set(fx, -1.02, side * 1.34);
      fluke.rotation.z = fx < 0 ? 0.18 : -0.18;
      fluke.rotation.x = side * 0.28;
      ancG.add(nm('bowAnchor', fluke));
    }
    g.add(ancG);
  }

  // Palka akses gudang haluan (bosun store hatch) & 2 ventilator jamur kecil di belakang area windlass (📷 REF-007)
  const bhX = fcStartX + 3.4;
  g.add(nm('bosunStoreHatch', at(new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.56, 1.45), mats.topsides), bhX, fcY + 0.28, 0)));
  g.add(nm('bosunStoreHatch', at(rbox(1.56, 0.12, 1.56, M.darkSteel, { bevel: 0.02, seg: 1 }), bhX, fcY + 0.60, 0)));
  for (const side of [-1, 1]) {
    g.add(nm('deckVentStem', at(cyl(0.18, 0.20, 0.95, mats.topsides, 8), bhX + 0.2, fcY + 0.47, side * 2.4)));
    g.add(nm('deckVentCap', at(cyl(0.30, 0.34, 0.18, M.darkSteel, 8), bhX + 0.2, fcY + 1.00, side * 2.4)));
  }

  // 5. Tiang haluan (foremast) bergaya MV MEDI SYDNEY (📷 REF-007: 2 forestays + 1 backstay + klakson tyfon + platform berpagar!)
  const mastX = bowX - 6.0;
  const mastH = 11.6;
  const mastBase = cyl(0.34, 0.46, 0.35, M.darkSteel, 10);
  g.add(nm('foremastBase', at(mastBase, mastX, fcY + 0.14, 0)));
  const mast = cyl(0.14, 0.28, mastH, M.darkSteel, 10);
  g.add(nm('foremast', at(mast, mastX, fcY + mastH / 2, 0)));
  // Corong klakson kapal (ship horn / tyfon 📷) di depan tengah tiang haluan
  const hornY = fcY + mastH * 0.56;
  g.add(nm('foremast', at(new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.10, 0.22), M.darkSteel), mastX + 0.26, hornY, 0)));
  const horn = cyl(0.18, 0.06, 0.52, M.darkSteel, 8);
  horn.rotation.z = -Math.PI / 2;
  g.add(nm('foremast', at(horn, mastX + 0.52, hornY + 0.12, 0)));
  // 2 kabel forestay miring ke bibir depan haluan kiri-kanan + 1 backstay miring ke belakang (📷 MV MEDI SYDNEY!)
  const stayTopY = fcY + mastH * 0.78;
  const fwdStayX = bowX - 2.2;
  const uStayFwd = THREE.MathUtils.clamp((fwdStayX + loa / 2) / loa, 0.9, 0.99);
  const zStayFwd = Math.min(2.6, hullPoint(spec, uStayFwd, forecastleTopV(spec)).zHalf - 0.65);
  for (const side of [-1, 1]) {
    g.add(pipeBetween(new THREE.Vector3(mastX + 0.10, stayTopY, side * 0.14), new THREE.Vector3(fwdStayX, fcY + 0.35, side * zStayFwd), 0.026, M.darkSteel, 'foremastStay', 5));
  }
  g.add(pipeBetween(new THREE.Vector3(mastX - 0.14, stayTopY, 0), new THREE.Vector3(fcStartX + 1.6, fcY + 0.12, 0), 0.026, M.darkSteel, 'foremastStay', 5));

  // Platform lampu & palang bendera + pagar pengaman atas + lampu tiang haluan (📐 COLREGs)
  const platY = fcY + mastH * 0.80;
  const plat = rbox(1.05, 0.12, 1.25, M.darkSteel, { bevel: 0.015, seg: 1 });
  g.add(nm('foremastPlatform', at(plat, mastX + 0.35, platY, 0)));
  // Pagar tipis pengaman platform tiang haluan (📷)
  g.add(pipeBetween(new THREE.Vector3(mastX - 0.12, platY + 0.86, -0.58), new THREE.Vector3(mastX + 0.82, platY + 0.86, -0.58), 0.02, M.steel, 'foremastPlatform', 5));
  g.add(pipeBetween(new THREE.Vector3(mastX - 0.12, platY + 0.86, +0.58), new THREE.Vector3(mastX + 0.82, platY + 0.86, +0.58), 0.02, M.steel, 'foremastPlatform', 5));
  g.add(pipeBetween(new THREE.Vector3(mastX + 0.82, platY + 0.86, -0.58), new THREE.Vector3(mastX + 0.82, platY + 0.86, +0.58), 0.02, M.steel, 'foremastPlatform', 5));

  const lightMat = mats.lightWhite ?? new THREE.MeshStandardMaterial({ color: 0xfff7e0, emissive: 0xffe4a0, emissiveIntensity: 1.1, roughness: 0.2 });
  g.add(nm('mastheadLightHousing', at(cyl(0.14, 0.16, 0.16, M.darkSteel, 8), mastX + 0.52, platY + 0.15, 0)));
  g.add(nm('mastheadLight', at(cyl(0.12, 0.12, 0.26, lightMat, 8), mastX + 0.52, platY + 0.36, 0)));
  g.add(nm('mastheadLightHousing', at(cyl(0.16, 0.16, 0.08, M.darkSteel, 8), mastX + 0.52, platY + 0.52, 0)));
  g.add(nm('mastheadLightHousing', at(cyl(0.11, 0.13, 0.12, M.darkSteel, 8), mastX, fcY + mastH + 0.06, 0)));
  g.add(nm('mastheadLight', at(cyl(0.10, 0.10, 0.22, lightMat, 8), mastX, fcY + mastH + 0.22, 0)));
  g.add(nm('mastheadLightHousing', at(cyl(0.13, 0.13, 0.06, M.darkSteel, 8), mastX, fcY + mastH + 0.35, 0)));
  const yard = cyl(0.065, 0.065, 3.6, M.darkSteel, 8);
  yard.rotation.x = Math.PI / 2;
  g.add(nm('foremastYard', at(yard, mastX, fcY + mastH * 0.86, 0)));

  mergeStaticByMaterial(g, 'forecastleDeck', { recursive: true });
  return g;
}

// Baling-baling perunggu 4 daun & daun kemudi di celah stern aperture (100% terlihat di luar lambung!).
function buildSternPropulsion(spec, mats) {
  const g = new THREE.Group();
  g.name = 'sternPropulsion';
  const { loa, depth } = spec;
  const sternX = -loa / 2;

  const propY = Math.min(4.6, depth * 0.23);
  // Karena stern cutaway mendorong buritan bawah maju ~0,048*loa (~11 m di Panamax),
  // tempatkan baling-baling di sternX + 0,034*loa dan rudder di sternX + 0,012*loa → 100% di ruang terbuka!
  const propX = sternX + loa * 0.034;
  const rudderX = sternX + loa * 0.012;

  // Bossing poros & stern skeg ramping yang menghubungkan poros ke lambung cutaway
  const bossLen = loa * 0.038;
  const boss = cyl(0.95, 1.15, bossLen, mats.antifouling, 14);
  boss.rotation.z = Math.PI / 2;
  g.add(nm('sternBossing', at(boss, propX + bossLen * 0.5 + 0.3, propY, 0)));

  // Stern skeg profil trapesium hidrodinamis (bukan balok kotak)
  const skegLen = bossLen + 2.0;
  const skegH = propY * 1.15;
  const skegShape = new THREE.Shape();
  skegShape.moveTo(-skegLen * 0.46, 0);
  skegShape.lineTo(+skegLen * 0.52, 0);
  skegShape.lineTo(+skegLen * 0.52, skegH);
  skegShape.lineTo(-skegLen * 0.50, skegH * 0.88);
  skegShape.closePath();
  const skeg = extrude(skegShape, 0.95, mats.antifouling, { bevel: 0.09, curveSegments: 4, bevelSegments: 1 });
  skeg.geometry.translate(0, 0, -0.475);
  g.add(nm('sternSkeg', at(skeg, propX + bossLen * 0.58 + 1.0, 0.04, 0)));

  // Tanduk penyangga kemudi (rudder horn) profil tirus ke bawah (0 tembus saat belok ±35°!)
  const hornTopY = depth * 0.60;
  const hornBotY = propY + 0.9;
  const hornH = hornTopY - hornBotY;
  const hornShape = new THREE.Shape();
  hornShape.moveTo(-0.55, 0);
  hornShape.lineTo(+0.72, 0);
  hornShape.lineTo(+1.10, hornH);
  hornShape.lineTo(-0.92, hornH);
  hornShape.closePath();
  const rudderHorn = extrude(hornShape, 0.84, mats.antifouling, { bevel: 0.08, curveSegments: 4, bevelSegments: 1 });
  rudderHorn.geometry.translate(0, 0, -0.42);
  g.add(nm('rudderHorn', at(rudderHorn, rudderX + 1.35, hornBotY, 0)));

  // Poros & baling-baling 4 daun perunggu elips melengkung halus (di ruang terbuka depan rudder!)
  const propPivot = new THREE.Group();
  propPivot.name = 'propellerPivot';
  propPivot.position.set(propX, propY, 0);

  const hub = cyl(0.55, 0.88, 2.2, mats.bronze, 16);
  hub.rotation.z = Math.PI / 2;
  propPivot.add(nm('propellerHub', hub));
  const cap = cyl(0.18, 0.55, 0.85, mats.bronze, 14);
  cap.rotation.z = Math.PI / 2;
  propPivot.add(nm('propellerCap', at(cap, -1.45, 0, 0)));

  const bladeR = Math.min(3.6, propY * 0.78);
  // Profil daun baling-baling elips melengkung (extrude halus, bukan kotak bertangga!)
  const bShape = new THREE.Shape();
  bShape.moveTo(0, 0.35);
  bShape.bezierCurveTo(0.52, bladeR * 0.25, 0.96, bladeR * 0.68, 0.22, bladeR);
  bShape.bezierCurveTo(-0.32, bladeR * 0.98, -0.78, bladeR * 0.58, -0.35, 0.35);
  bShape.closePath();

  for (let i = 0; i < 4; i++) {
    const ang = (i / 4) * Math.PI * 2;
    const bg = new THREE.Group();
    bg.rotation.x = ang;
    const bladeMesh = extrude(bShape, 0.18, mats.bronze, { bevel: 0.03, curveSegments: 10 });
    bladeMesh.position.z = -0.09;
    bladeMesh.rotation.y = Math.PI / 2 + 0.45; // pitch baling-baling realistis
    bg.add(nm('propellerBlade', bladeMesh));
    propPivot.add(bg);
  }
  mergeStaticByMaterial(propPivot, 'propellerPivot', { recursive: true });
  g.add(propPivot);

  // Daun kemudi (rudder) berengsel bersih di belakang rudderHorn
  const rudderH = Math.min(7.4, propY * 1.62);
  const rudderPivot = new THREE.Group();
  rudderPivot.name = 'rudderPivot';
  rudderPivot.position.set(rudderX, propY, 0);

  const stock = cyl(0.32, 0.32, hornTopY - propY + 2.4, M.darkSteel, 12);
  rudderPivot.add(nm('rudderStock', at(stock, 0, (hornTopY - propY) * 0.5 + 0.8, 0)));
  // Daun kemudi berprofil foil hidrodinamis (tebal di depan poros, meruncing ke belakang)
  const blade = buildRudderFoil(3.2, rudderH, 0.68, mats.antifouling);
  rudderPivot.add(nm('rudderBlade', at(blade, -0.82, 0, 0)));
  mergeStaticByMaterial(rudderPivot, 'rudderPivot');
  g.add(rudderPivot);

  return { group: g, propPivot, rudderPivot };
}

// Perlengkapan tambat dek (chock / fairlead pedestal sejajar lengkung lambung, bollard, winch buritan ber-rangka, & tiang bendera).
function buildMooringGear(spec) {
  const g = new THREE.Group();
  g.name = 'mooringGear';
  const { loa, depth } = spec;
  // Permukaan atas aktual forecastleFloor (depth + fcH - 0,08 + 0,14 = depth + 2,41)
  const fcTopY = depth + 2.41;

  // Posisi buritan ditempatkan di area aft mooring deck (di belakang aftDeckColumn semua kelas → 0 bentrok!)
  const chockPositions = [
    { name: 'chock_bow_1', x: loa * 0.432, y: fcTopY, isBow: true },
    { name: 'chock_bow_2', x: loa * 0.394, y: fcTopY, isBow: true },
    { name: 'chock_stern_1', x: -loa * 0.464, y: depth, isBow: false },
    { name: 'chock_stern_2', x: -loa * 0.486, y: depth, isBow: false },
  ];

  const socketCoords = {};

  for (const cp of chockPositions) {
    const vRef = cp.isBow ? forecastleTopV(spec) : 1.0;
    const u = THREE.MathUtils.clamp((cp.x + loa / 2) / loa, 0.015, 0.985);
    const p0 = hullPoint(spec, Math.max(0.005, u - 0.008), vRef);
    const p1 = hullPoint(spec, Math.min(0.995, u + 0.008), vRef);
    const zEdge = hullPoint(spec, u, vRef).zHalf;

    for (const side of [-1, 1]) {
      // Arah tangen tepi dek mengikuti lengkung haluan/buritan (0 tembus bulwark/gunwale!)
      const yaw = -Math.atan2(side * (p1.zHalf - p0.zHalf), p1.x - p0.x);
      // Tempatkan pedestal Panama chock bersih di sisi dalam bulwark/gunwale (inset 0,95 m haluan / 0,85 m buritan!)
      const zChock = side * Math.max(1.2, zEdge - (cp.isBow ? 0.95 : 0.85));
      const chockGrp = new THREE.Group();
      chockGrp.position.set(cp.x, cp.y, zChock);
      chockGrp.rotation.y = yaw;
      // Pelat dasar & dudukan pedestal chock menempel rapat ke dek (R-MATE-01)
      chockGrp.add(nm('mooringChock', at(new THREE.Mesh(new THREE.BoxGeometry(1.40, 0.14, 0.52), M.castIron), 0, 0.07, 0)));
      const chock = buildPanamaChock(M.castIron);
      chockGrp.add(nm('mooringChock', at(chock, 0, 0.46, 0)));
      g.add(chockGrp);

      // Bollard kembar sejajar sudut tepi lambung di sisi dalam chock
      const zBol = side * Math.max(1.0, zEdge - 2.35);
      const bolGrp = new THREE.Group();
      bolGrp.position.set(cp.x, cp.y, zBol);
      bolGrp.rotation.y = yaw;
      bolGrp.add(nm('deckBollardBase', at(new THREE.Mesh(new THREE.BoxGeometry(1.50, 0.16, 0.72), M.castIron), 0, 0.08, 0)));
      for (const bx of [-0.42, 0.42]) {
        bolGrp.add(nm('deckBollardPost', at(cyl(0.20, 0.22, 0.78, M.castIron, 8), bx, 0.48, 0)));
        bolGrp.add(nm('deckBollardPost', at(cyl(0.24, 0.22, 0.08, M.castIron, 8), bx, 0.88, 0)));
      }
      g.add(bolGrp);
    }
    socketCoords[cp.name] = { x: cp.x, y: cp.y + 0.46, z: -Math.max(1.2, zEdge - 0.35) };
  }

  // 2 unit winch tambat buritan ber-rangka penopang samping, motor, drum ber-flens, & warping head (R-FORM-01, bersih dari free-fall lifeboat!)
  const aftWinchX = -loa * 0.474;
  for (const side of [-1, 1]) {
    const wz = side * 5.2;
    const wg = new THREE.Group();
    wg.position.set(aftWinchX, depth, wz);
    // Pelat dasar baja di dek
    wg.add(nm('aftMooringWinch', at(new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.14, 1.95), M.darkSteel), 0, 0.07, 0)));
    // 2 rangka dinding penopang kiri-kanan drum (side frames)
    for (const fz of [-0.74, 0.74]) {
      wg.add(nm('aftMooringWinch', at(rbox(1.95, 1.12, 0.18, M.darkSteel, { bevel: 0.025, seg: 1 }), 0.15, 0.68, fz)));
    }
    // Boks motor hidrolik di sisi depan rangka
    wg.add(nm('aftMooringWinch', at(rbox(0.86, 0.84, 1.10, M.steel, { bevel: 0.025, seg: 1 }), -0.82, 0.56, 0)));
    // Drum tali utama & 2 flens pemisah di antara rangka samping (tidak menancap kotak!)
    const drum = cyl(0.46, 0.46, 1.24, M.castIron, 10);
    drum.rotation.x = Math.PI / 2;
    wg.add(nm('aftMooringDrum', at(drum, 0.22, 0.88, 0)));
    for (const dz of [-0.58, 0.58]) {
      const flg = cyl(0.64, 0.64, 0.07, M.darkSteel, 10);
      flg.rotation.x = Math.PI / 2;
      wg.add(nm('aftMooringDrum', at(flg, 0.22, 0.88, dz)));
    }
    // Warping head (kepala gulung tali) di ujung luar poros
    const warp = cyl(0.24, 0.30, 0.42, M.castIron, 8);
    warp.rotation.x = Math.PI / 2;
    wg.add(nm('aftMooringDrum', at(warp, 0.22, 0.88, side * 1.04)));
    g.add(wg);
  }

  // Tiang bendera buritan miring ke belakang (stern flagstaff 📐) dengan flens dasar duduk kokoh di dek!
  const flagX = -loa / 2 + 0.85;
  g.add(nm('sternFlagstaff', at(cyl(0.14, 0.18, 0.14, M.darkSteel, 10), flagX + 0.48, depth + 0.07, 0)));
  const flagStaff = cyl(0.045, 0.075, 4.4, M.steel, 8);
  flagStaff.position.set(flagX, depth + 2.15, 0);
  flagStaff.rotation.z = 0.24;
  g.add(nm('sternFlagstaff', flagStaff));

  mergeStaticByMaterial(g, 'mooringGear', { recursive: true });
  return { group: g, socketCoords };
}

// Marka lambung datar (Plimsoll mark, skala draft, nama kapal utuh tanpa terpotong!) — R-ART-01.
function buildHullMarkings(spec) {
  const g = new THREE.Group();
  g.name = 'hullMarkings';
  const { beam, depth, draftLoaded, classLabel } = spec;
  const halfB = beam / 2;

  const plimTex = canvasTexture(256, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = '#f0f4f8';
    ctx.fillStyle = '#f0f4f8';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(96, h / 2, 42, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(32, h / 2);
    ctx.lineTo(160, h / 2);
    ctx.stroke();
    ctx.font = 'bold 28px Inter, sans-serif';
    ctx.fillText('L', 38, h / 2 - 14);
    ctx.fillText('R', 136, h / 2 - 14);
    ctx.beginPath();
    ctx.moveTo(192, h / 2 - 55);
    ctx.lineTo(192, h / 2 + 55);
    ctx.stroke();
    for (const dy of [-45, -22, 0, 22, 45]) {
      ctx.beginPath();
      ctx.moveTo(192, h / 2 + dy);
      ctx.lineTo(232, h / 2 + dy);
      ctx.stroke();
    }
  });

  // Canvas lebar 1024×128 dengan auto-fit maxWidth agar tulisan TIDAK PERNAH terpotong!
  const nameTex = canvasTexture(1024, 128, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#f4f6f8';
    ctx.font = 'bold 58px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`MV NUSANTARA ${classLabel.toUpperCase()}`, w / 2, h / 2, w - 64);
  });

  // Canvas skala sarat vertikal putih (bow draft marks, 📷 MV MEDI SYDNEY REF-007) di bahu haluan
  const draftTex = canvasTexture(64, 512, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#f2f5f8';
    ctx.font = 'bold 18px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const steps = 16;
    for (let i = 0; i < steps; i++) {
      const y = h - 20 - (i / (steps - 1)) * (h - 40);
      const meters = 2 + i;
      if (meters % 2 === 0) ctx.fillText(`${meters}M`, w * 0.5, y);
      else ctx.fillRect(w * 0.35, y - 2, w * 0.30, 4);
    }
  });

  const uDraft = 0.875;
  const ptDLo = hullPoint(spec, uDraft, 0.12);
  const ptDHi = hullPoint(spec, uDraft, Math.min(0.86, (draftLoaded + 2.0) / depth));
  const ptDFwd = hullPoint(spec, uDraft + 0.015, 0.50);
  const ptDMid = hullPoint(spec, uDraft, 0.50);
  const draftH = Math.max(4.0, ptDHi.y - ptDLo.y);
  const draftTiltX = Math.atan2(ptDHi.zHalf - ptDLo.zHalf, ptDHi.y - ptDLo.y);

  for (const side of [-1, 1]) {
    const plim = decal(3.6, 3.6, plimTex);
    plim.position.set(0, draftLoaded + 0.1, side * (halfB + 0.04));
    if (side < 0) plim.rotation.y = Math.PI;
    g.add(nm('plimsollMark', plim));

    const nameSign = decal(22.0, 2.8, nameTex);
    nameSign.position.set(spec.loa * 0.22, depth - 2.0, side * (halfB + 0.04));
    if (side < 0) nameSign.rotation.y = Math.PI;
    g.add(nm('shipNameMark', nameSign));

    // Skala sarat vertikal di bahu haluan menempel sejajar lengkung kulit lambung (📷 REF-007)
    const dMark = decal(1.1, draftH, draftTex);
    const yawD = -Math.atan2(side * (ptDFwd.zHalf - ptDMid.zHalf), ptDFwd.x - ptDMid.x);
    dMark.position.set(ptDMid.x, (ptDLo.y + ptDHi.y) * 0.5, side * (ptDMid.zHalf + 0.09));
    dMark.rotation.y = side > 0 ? yawD : yawD + Math.PI;
    dMark.rotation.x = side > 0 ? -draftTiltX : draftTiltX;
    g.add(nm('bowDraftMark', dMark));
  }

  return g;
}

export function buildHullAssembly(spec, holds, mats) {
  const hullGroup = new THREE.Group();
  hullGroup.name = 'hullAssembly';

  const loft = buildLoftedHull(spec, mats);
  hullGroup.add(loft.group);

  const deckAndHolds = buildMainDeckAndHolds(spec, holds, loft.deckOutline, mats);
  hullGroup.add(deckAndHolds.group);

  const bow = buildBowAndForecastle(spec, loft, mats);
  hullGroup.add(bow);

  const stern = buildSternPropulsion(spec, mats);
  hullGroup.add(stern.group);

  const mooring = buildMooringGear(spec);
  hullGroup.add(mooring.group);

  const markings = buildHullMarkings(spec);
  hullGroup.add(markings);

  return {
    group: hullGroup,
    holdFloorY: deckAndHolds.holdFloorY,
    holdCavitySpec: deckAndHolds.holdCavitySpec,
    propPivot: stern.propPivot,
    rudderPivot: stern.rudderPivot,
    mooringSockets: mooring.socketCoords,
  };
}
