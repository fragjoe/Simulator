// Submodul lambung kapal curah (Revisi Besar):
// - Lambung loft terindeks (smooth G1 normals, 32 stasiun, tanpa faset segitiga kasar)
// - Buritan cutaway (stern overhang & skeg ramping) agar baling-baling perunggu 4 daun & kemudi terlihat penuh
// - Bulbous bow tumpul-membulat proporsional menyatu ke linggi haluan
// - Forecastle menyatu rapat tanpa celah, jangkar Hall realistis, windlass, & tiang haluan bertopang
// - Dek utama berlubang palka nyata + sekat melintang bergelombang (corrugated bulkheads) + ventilasi dek
// - Nama kapal & marka Plimsoll/sarat terbaca utuh tanpa terpotong
import * as THREE from 'three';
import { M } from '../../../core/materials.js';
import { rbox, cyl, lathe, extrude, pipeBetween, applyBoxUV, BEVEL_PRESET, at, nm, decal, canvasTexture, arcSeg, smoothCreased, mergeStaticByMaterial } from '../../../core/helpers.js';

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

  // Kulit dalam (inner skin) + bibir penutup atas (top coping) agar forecastleHull 100% padat dan TIDAK tembus pandang dari sisi dalam!
  const wallThick = 0.16;
  const inPos = [];
  const inIdx = [];
  const uLen = uFc.length;
  const vLen = vFracs.length;
  const fcInGrid = fcGrid.map((row, i) =>
    row.map((pt) => ({
      x: pt.x - (i === uLen - 1 ? wallThick : 0),
      y: pt.y,
      zHalf: Math.max(0, pt.zHalf - wallThick),
    }))
  );
  // Sisi dalam Starboard (normal menghadap -Z ke dalam dek)
  const stbdInOff = 0;
  for (let i = 0; i < uLen; i++) {
    for (let j = 0; j < vLen; j++) {
      const p = fcInGrid[i][j];
      inPos.push(p.x, p.y, +p.zHalf);
    }
  }
  for (let i = 0; i < uLen - 1; i++) {
    for (let j = 0; j < vLen - 1; j++) {
      const a = stbdInOff + i * vLen + j;
      const b = stbdInOff + (i + 1) * vLen + j;
      const c = stbdInOff + (i + 1) * vLen + (j + 1);
      const d = stbdInOff + i * vLen + (j + 1);
      inIdx.push(a, c, b, a, d, c);
    }
  }
  // Sisi dalam Port (normal menghadap +Z ke dalam dek)
  const portInOff = inPos.length / 3;
  for (let i = 0; i < uLen; i++) {
    for (let j = 0; j < vLen; j++) {
      const p = fcInGrid[i][j];
      inPos.push(p.x, p.y, -p.zHalf);
    }
  }
  for (let i = 0; i < uLen - 1; i++) {
    for (let j = 0; j < vLen - 1; j++) {
      const a = portInOff + i * vLen + j;
      const b = portInOff + (i + 1) * vLen + j;
      const c = portInOff + (i + 1) * vLen + (j + 1);
      const d = portInOff + i * vLen + (j + 1);
      inIdx.push(a, b, c, a, c, d);
    }
  }
  // Bibir penutup atas antara kulit luar & kulit dalam di sepanjang puncak & lengkung sheer break
  for (const s of [1, -1]) {
    const capOff = inPos.length / 3;
    for (let i = 0; i < uLen; i++) {
      const po = fcGrid[i][vLen - 1];
      const pi = fcInGrid[i][vLen - 1];
      inPos.push(po.x, po.y, s * po.zHalf);
      inPos.push(pi.x, pi.y, s * pi.zHalf);
    }
    for (let i = 0; i < uLen - 1; i++) {
      const o0 = capOff + i * 2;
      const i0 = o0 + 1;
      const o1 = capOff + (i + 1) * 2;
      const i1 = o1 + 1;
      if (s > 0) inIdx.push(o0, i0, i1, o0, i1, o1);
      else inIdx.push(o0, i1, i0, o0, o1, i1);
    }
  }
  const inGeo = new THREE.BufferGeometry();
  inGeo.setAttribute('position', new THREE.Float32BufferAttribute(inPos, 3));
  inGeo.setIndex(inIdx);
  inGeo.computeVertexNormals();
  applyBoxUV(inGeo, 7.5);
  const innerMesh = new THREE.Mesh(inGeo, mat);
  innerMesh.castShadow = true;
  innerMesh.receiveShadow = true;
  nm('forecastleHull', innerMesh);

  const fcTopOutline = uFc
    .filter((u) => u >= uFcFull - 1e-4)
    .map((u) => hullPoint(spec, u, forecastleTopV(spec)));
  return { mesh, innerMesh, fcTopOutline, uFcFull, uDropStart };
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
    fcInnerMesh: fcWall.innerMesh,
    uFcDropStart: fcWall.uDropStart,
  };
}

// Dek utama dengan lubang palka nyata + dinding ruang palka bergelombang + rak pipa dek + ventilasi/booby hatch.
function buildMainDeckAndHolds(spec, holds, deckOutline, mats, { lifeboatType = 'freefall' } = {}) {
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
  // Ujung belakang (transom): ambil posisi x sisi bawah transom (vBotDeck) + inset 0,16 m agar 0% menyembul keluar di buritan!
  const aftSafeX = hullPoint(spec, 0, vBotDeck).x + 0.16;
  const aftSafeZ = Math.min(deckPts[0].zHalf, hullPoint(spec, 0, vBotDeck).zHalf - 0.12);
  shape.moveTo(aftSafeX, -aftSafeZ);
  for (let i = 1; i < deckPts.length; i++) {
    if (deckPts[i].x <= aftSafeX + 0.05) continue;
    shape.lineTo(deckPts[i].x, -deckPts[i].zHalf);
  }
  for (let i = deckPts.length - 1; i >= 1; i--) {
    if (deckPts[i].x <= aftSafeX + 0.05) continue;
    shape.lineTo(deckPts[i].x, +deckPts[i].zHalf);
  }
  shape.lineTo(aftSafeX, +aftSafeZ);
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

  // Pagar pengaman samping dek utama (deck railing 3 tingkat + tiang stanchion tegas 9 cm + toe-board rendah, sewarna lambung atas 📷 MV MEDI SYDNEY!)
  // Semua komponen bermaterial mats.topsides di-merge ke mainDeckGroup (0 draw call tambahan!).
  const toeH = 0.20;
  const railH = 1.08;
  const pushDeckPost = (px, pz) => {
    g.add(nm('deckRailPost', at(new THREE.Mesh(new THREE.BoxGeometry(0.09, railH, 0.09), mats.topsides), px, depth + railH * 0.5, pz)));
    g.add(nm('deckRailPost', at(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 0.16), mats.topsides), px, depth + 0.03, pz)));
  };

  for (const side of [-1, 1]) {
    const pts = deckOutline.filter((pt) => pt.x <= spec.forecastleStartX - 2.6);
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i];
      const p1 = pts[i + 1];
      const z0 = side * (p0.zHalf - 0.12);
      const z1 = side * (p1.zHalf - 0.12);
      const dx = p1.x - p0.x;
      const dz = z1 - z0;
      const segLen = Math.hypot(dx, dz);
      if (segLen < 0.2) continue;
      // Pelat dasar rendah (toe-board / sheer strake 20 cm) sewarna lambung
      const toe = new THREE.Mesh(new THREE.BoxGeometry(segLen + 0.06, toeH, 0.14), mats.topsides);
      toe.position.set((p0.x + p1.x) / 2, depth + toeH / 2 - 0.02, (z0 + z1) / 2);
      toe.rotation.y = -Math.atan2(dz, dx);
      g.add(nm('deckGunwale', toe));

      // 3 susun pipa pagar horizontal tegas sewarna lambung atas (📷 MV MEDI SYDNEY, 5 segmen hemat tris!)
      for (const [ry, rad] of [[0.46, 0.032], [0.77, 0.032], [railH, 0.045]]) {
        g.add(pipeBetween(
          new THREE.Vector3(p0.x, depth + ry, z0),
          new THREE.Vector3(p1.x, depth + ry, z1),
          rad,
          mats.topsides,
          'deckGunwale',
          5
        ));
      }

      // Tiang pagar (stanchions) setiap ~2,8 m
      const nPosts = Math.max(1, Math.round(segLen / 2.8));
      for (let k = 0; k < nPosts; k++) {
        const f = k / nPosts;
        pushDeckPost(THREE.MathUtils.lerp(p0.x, p1.x, f), THREE.MathUtils.lerp(z0, z1, f));
      }
      if (i === pts.length - 2) pushDeckPost(p1.x, z1);
    }
  }

  // Pagar pipa dek paling belakang melintang sepanjang tepi transom (sewarna lambung atas):
  // menyisakan celah bukaan resmi ±2,35 m di tengah untuk lintasan luncur sekoci free-fall!
  const pAft = deckOutline[0];
  const aftRailX = pAft.x + 0.18;
  const aftRailHalfZ = Math.max(2.6, pAft.zHalf - 0.14);
  const addAftRailSeg = (zA, zB) => {
    const segLen = Math.abs(zB - zA);
    if (segLen < 0.25) return;
    const zMid = (zA + zB) * 0.5;
    g.add(nm('deckGunwale', at(new THREE.Mesh(new THREE.BoxGeometry(0.14, toeH, segLen + 0.04), mats.topsides), aftRailX, depth + toeH / 2 - 0.02, zMid)));
    for (const [ry, rad] of [[0.46, 0.032], [0.77, 0.032], [railH, 0.045]]) {
      g.add(pipeBetween(
        new THREE.Vector3(aftRailX, depth + ry, zA),
        new THREE.Vector3(aftRailX, depth + ry, zB),
        rad,
        mats.topsides,
        'deckGunwale',
        5
      ));
    }
    const nPosts = Math.max(2, Math.round(segLen / 2.2) + 1);
    for (let k = 0; k < nPosts; k++) {
      pushDeckPost(aftRailX, THREE.MathUtils.lerp(zA, zB, k / (nPosts - 1)));
    }
  };
  if (lifeboatType === 'freefall') {
    const ffGapHalf = 2.35; // celah luncur sekoci penyelamat free-fall (lebar total 4,70 m!)
    addAftRailSeg(-aftRailHalfZ, -ffGapHalf);
    addAftRailSeg(+ffGapHalf, +aftRailHalfZ);
  } else {
    addAftRailSeg(-aftRailHalfZ, +aftRailHalfZ);
  }

  // Jalur pejalan kaki keselamatan hijau bertepi kuning (green safety walkway 📷 REF-008) di KEDUA SISI dek!
  // Mengikuti kontur tepi dek dengan lembut di haluan, melintas bersih di bawah rel palka & di luar rak pipa (0 z-fighting!).
  const pipeStartX = spec.superMaxX + 0.08;
  const pipeEndX = spec.forecastleStartX + 0.05;
  const pipeLen = pipeEndX - pipeStartX;
  const pipeMidX = (pipeStartX + pipeEndX) * 0.5;
  const pipeZAbs = spec.holdStd.wid / 2 + 1.35;

  const buildDeckWalkways = () => {
    const xStart = spec.superMaxX + 0.45;
    const xEnd = spec.forecastleStartX - 2.65;
    const nSeg = 26;
    const wHalf = 0.52;
    const yWalk = depth + 0.015;
    const positions = [];
    const uvs = [];
    const indices = [];
    const nominalZ = Math.min(spec.beam / 2 - 2.65, pipeZAbs + 3.05);

    for (const side of [-1, 1]) {
      const baseV = positions.length / 3;
      for (let i = 0; i <= nSeg; i++) {
        const f = i / nSeg;
        const x = THREE.MathUtils.lerp(xStart, xEnd, f);
        const u = THREE.MathUtils.clamp((x + loa / 2) / loa, 0.01, 0.99);
        const zHull = hullPoint(spec, u, 1.0).zHalf;
        const zSafeOuter = zHull - 1.55;
        const zC = Math.max(pipeZAbs + 1.02, Math.min(nominalZ, zSafeOuter));
        const zIn = side * (zC - wHalf);
        const zOut = side * (zC + wHalf);
        positions.push(x, yWalk, zIn, x, yWalk, zOut);
        uvs.push(f * 32, 0, f * 32, 1);
      }
      for (let i = 0; i < nSeg; i++) {
        const a = baseV + i * 2;
        const b = a + 1;
        const c = a + 2;
        const d = a + 3;
        if (side > 0) {
          indices.push(a, c, b, b, c, d);
        } else {
          indices.push(a, b, c, b, d, c);
        }
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mats.walkway);
    m.receiveShadow = true;
    return nm('deckWalkway', m);
  };
  g.add(buildDeckWalkways());

  // Rak pipa dek lengkap (📷 REF-008): saluran pelindung kabel/pipa rendah + pipa hidrolik gelap + pipa pemadam merah + hidran + penopang!
  // Ujung belakang berbelok rapi masuk ke dinding depan lantai 1 rumah akomodasi (kamar mesin/panel listrik 📐) di SEMUA kelas kapal,
  // dan ujung depan menyambung masuk ber-flens ke dinding belakang forecastle (bosun store & windlass 📐) — 0 terputus di dek!
  const isHandy = loa < 190;
  const isSupra = loa >= 190 && loa < 215;
  const t1HalfW = (isHandy ? 16.4 : isSupra ? 19.0 : 19.8) * 0.5;
  const xAftWall = spec.superMaxX;
  const xFwdWall = spec.forecastleStartX + 0.12;
  const xTurnAft = xAftWall + 1.35; // di belakang palka terakhir (berjarak ~4 m dari coaming) & di depan dinding akomodasi
  const uFcBack = THREE.MathUtils.clamp((xFwdWall + loa / 2) / loa, 0.72, 0.94);
  const fcWallHalfW = Math.max(2.0, hullPoint(spec, uFcBack, forecastleTopV(spec)).zHalf - 0.14);
  const xTurnFwd = xFwdWall - 1.05;

  const pipeRunStartX = xTurnAft;
  const pipeRunEndX = xTurnFwd;
  const pipeRunLen = pipeRunEndX - pipeRunStartX;
  const pipeRunMidX = (pipeRunStartX + pipeRunEndX) * 0.5;
  const nSaddles = Math.max(10, Math.round(pipeRunLen / 10.5));

  // Helper sambungan pipa berbelok siku 90° + flens penetrasi dinding kedap cuaca (0 terputus, 0 melayang!)
  const connectPipeToBulkhead = (xFrom, xWall, zFrom, zTarget, yPipe, rad, mat, name, supportName = 'deckPipeSupport') => {
    const wallDir = xWall > xFrom ? 1 : -1;
    const xPenetrate = xWall + wallDir * 0.06; // tertanam 6 cm ke dinding
    if (Math.abs(zTarget - zFrom) < 0.08) {
      g.add(pipeBetween(new THREE.Vector3(xFrom, yPipe, zFrom), new THREE.Vector3(xPenetrate, yPipe, zFrom), rad, mat, name, 8));
    } else {
      const p0 = new THREE.Vector3(xFrom, yPipe, zFrom);
      const p1 = new THREE.Vector3(xFrom, yPipe, zTarget);
      const p2 = new THREE.Vector3(xPenetrate, yPipe, zTarget);
      g.add(pipeBetween(p0, p1, rad, mat, name, 8));
      g.add(pipeBetween(p1, p2, rad, mat, name, 8));
      // Siku penyambung bulat (elbow) di kedua belokan agar 0 celah di sudut 90°
      const elSeg = arcSeg(rad * 1.15);
      const elGeo = new THREE.SphereGeometry(rad * 1.15, elSeg, Math.max(10, Math.ceil(elSeg / 2)));
      g.add(nm(name, at(new THREE.Mesh(elGeo, mat), xFrom, yPipe, zFrom)));
      g.add(nm(name, at(new THREE.Mesh(elGeo, mat), xFrom, yPipe, zTarget)));
      // Penopang dek di tengah segmen belok
      g.add(nm(supportName, at(new THREE.Mesh(new THREE.BoxGeometry(0.14, yPipe - depth, 0.16), M.darkSteel), xFrom, depth + (yPipe - depth) * 0.5, (zFrom + zTarget) * 0.5)));
    }
    // Flens penetrasi dinding (bulkhead penetration collar) menempel rapat di permukaan dinding
    const flg = cyl(rad * 1.9, rad * 1.9, 0.10, M.darkSteel, 8);
    flg.rotation.z = Math.PI / 2;
    g.add(nm(supportName, at(flg, xWall - wallDir * 0.03, yPipe, zTarget)));
  };

  for (const side of [-1, 1]) {
    const pz = side * pipeZAbs;
    const zDuct = pz - side * 0.24;
    const zAux = pz + side * 0.08;
    const zFire = pz + side * 0.28;

    // 1. Saluran pelindung pipa/kabel kotak rendah (deckPipeDuct) + belokan masuk ke dinding akomodasi & forecastle
    g.add(nm('deckPipeDuct', at(new THREE.Mesh(new THREE.BoxGeometry(pipeRunLen, 0.16, 0.42), mats.deck), pipeRunMidX, depth + 0.08, zDuct)));
    // 2. Pipa hidrolik/udara baja gelap (deckPipeLine)
    const auxPipe = cyl(0.08, 0.08, pipeRunLen, M.darkSteel, 8);
    auxPipe.rotation.z = Math.PI / 2;
    g.add(nm('deckPipeLine', at(auxPipe, pipeRunMidX, depth + 0.265, zAux)));
    // 3. Pipa pemadam kebakaran merah marinir (firePipeLine)
    const firePipe = cyl(0.095, 0.095, pipeRunLen, mats.fireRed, 8);
    firePipe.rotation.z = Math.PI / 2;
    g.add(nm('firePipeLine', at(firePipe, pipeRunMidX, depth + 0.285, zFire)));

    // Sambungan ujung BELAKANG ke dinding depan lantai 1 rumah akomodasi (kamar mesin & panel listrik 📐)
    const aftMaxZ = t1HalfW - 0.55;
    const zFireAft = side * Math.min(Math.abs(zFire), aftMaxZ);
    const zAuxAft = side * Math.min(Math.abs(zAux), aftMaxZ - 0.24);
    const zDuctAft = side * Math.min(Math.abs(zDuct), aftMaxZ - 0.58);
    connectPipeToBulkhead(pipeRunStartX, xAftWall, zFire, zFireAft, depth + 0.285, 0.095, mats.fireRed, 'firePipeLine');
    connectPipeToBulkhead(pipeRunStartX, xAftWall, zAux, zAuxAft, depth + 0.265, 0.08, M.darkSteel, 'deckPipeLine');
    // Sambungan duct kotak ke dinding akomodasi + bulkhead penetration box
    if (Math.abs(zDuctAft - zDuct) >= 0.08) {
      const spanZ = Math.abs(zDuctAft - zDuct) + 0.42;
      g.add(nm('deckPipeDuct', at(new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, spanZ), mats.deck), pipeRunStartX + 0.18, depth + 0.08, (zDuct + zDuctAft) * 0.5)));
    }
    const aftDuctLen = Math.abs(pipeRunStartX - (xAftWall - 0.06)) + 0.22;
    g.add(nm('deckPipeDuct', at(new THREE.Mesh(new THREE.BoxGeometry(aftDuctLen, 0.16, 0.42), mats.deck), (pipeRunStartX + xAftWall) * 0.5, depth + 0.08, zDuctAft)));
    g.add(nm('deckPipeSupport', at(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.26, 0.54), M.darkSteel), xAftWall + 0.05, depth + 0.13, zDuctAft)));

    // Sambungan ujung DEPAN ke dinding belakang forecastle (bosun store & windlass 📐)
    const fwdMaxZ = fcWallHalfW - 0.48;
    const zFireFwd = side * Math.min(Math.abs(zFire), fwdMaxZ);
    const zAuxFwd = side * Math.min(Math.abs(zAux), fwdMaxZ - 0.24);
    const zDuctFwd = side * Math.min(Math.abs(zDuct), fwdMaxZ - 0.58);
    connectPipeToBulkhead(pipeRunEndX, xFwdWall, zFire, zFireFwd, depth + 0.285, 0.095, mats.fireRed, 'firePipeLine');
    connectPipeToBulkhead(pipeRunEndX, xFwdWall, zAux, zAuxFwd, depth + 0.265, 0.08, M.darkSteel, 'deckPipeLine');
    if (Math.abs(zDuctFwd - zDuct) >= 0.08) {
      const spanZ = Math.abs(zDuctFwd - zDuct) + 0.42;
      g.add(nm('deckPipeDuct', at(new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, spanZ), mats.deck), pipeRunEndX - 0.18, depth + 0.08, (zDuct + zDuctFwd) * 0.5)));
    }
    const fwdDuctLen = Math.abs((xFwdWall + 0.06) - pipeRunEndX) + 0.22;
    g.add(nm('deckPipeDuct', at(new THREE.Mesh(new THREE.BoxGeometry(fwdDuctLen, 0.16, 0.42), mats.deck), (pipeRunEndX + xFwdWall) * 0.5, depth + 0.08, zDuctFwd)));
    g.add(nm('deckPipeSupport', at(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.26, 0.54), M.darkSteel), xFwdWall - 0.05, depth + 0.13, zDuctFwd)));

    // 4. Penopang rak pipa (pipe rack saddles) menancap kokoh ke mainDeck setiap ~10 m (0 celah melayang!)
    for (let k = 0; k < nSaddles; k++) {
      const sx = pipeRunStartX + 1.4 + (k / (nSaddles - 1)) * (pipeRunLen - 2.8);
      g.add(nm('deckPipeSupport', at(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.19, 0.56), M.darkSteel), sx, depth + 0.095, pz + side * 0.16)));
      g.add(nm('deckPipeSupport', at(new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, 0.64), M.darkSteel), sx, depth + 0.20, pz + side * 0.16)));
    }
  }

  // Ruang antar-palka (cross-deck 📷 REF-008): ventilator jamur serasi warna dek/coaming, booby hatch akses berpagar putih,
  // katup hidran merah pemadam, & tangga pelintas pipa (pipe crossover steps)!
  for (let i = 0; i < holds.length - 1; i++) {
    const midX = ((holds[i].x - holds[i].len / 2) + (holds[i + 1].x + holds[i + 1].len / 2)) / 2;
    // Ventilator jamur di ruang cross-deck antar-coaming (persis foto 2 REF-008, bersih dari jalur hijau & pipa!)
    const zVent = spec.holdStd.wid * 0.34;
    for (const side of [-1, 1]) {
      const zv = side * zVent;
      // Flens dasar + pipa ventilator serasi dek merah bata + leher kisi gelap + topi jamur kubah lathe + roda pengatur 📐
      g.add(nm('deckVentStem', at(cyl(0.35, 0.38, 0.08, M.darkSteel, 8), midX, depth + 0.04, zv)));
      g.add(nm('deckVentStem', at(cyl(0.24, 0.26, 1.12, mats.deck, 8), midX, depth + 0.62, zv)));
      g.add(nm('deckVentStem', at(cyl(0.29, 0.29, 0.20, M.darkSteel, 8), midX, depth + 1.24, zv)));
      g.add(nm('deckVentCap', at(buildMushroomVentCap(mats.deck), midX, depth + 1.28, zv)));
      g.add(nm('deckVentCap', at(cyl(0.035, 0.035, 0.14, M.darkSteel, 6), midX, depth + 1.63, zv)));
      g.add(nm('deckVentCap', at(cyl(0.14, 0.14, 0.035, M.darkSteel, 8), midX, depth + 1.70, zv)));

      // Katup hidran pemadam kebakaran merah di tiap antar-palka (📷 REF-008 foto 1)
      const hyZ = side * (pipeZAbs + 0.28);
      g.add(nm('fireHydrant', at(cyl(0.055, 0.06, 0.46, mats.fireRed, 8), midX - 0.55, depth + 0.52, hyZ)));
      g.add(nm('fireHydrant', at(cyl(0.11, 0.11, 0.03, mats.fireRed, 8), midX - 0.55, depth + 0.76, hyZ)));

      // Tangga pelintas pipa (pipe crossover step 📷 REF-008) melangkahi rak pipa di ruang antar-palka!
      const coX = midX + 0.55;
      const coZ = side * (pipeZAbs + 0.02);
      g.add(nm('pipeCrossover', at(new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.06, 1.06), M.darkSteel), coX, depth + 0.48, coZ)));
      for (const dz of [-0.54, 0.54]) {
        g.add(nm('pipeCrossover', at(new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.46, 0.06), M.darkSteel), coX, depth + 0.23, coZ + dz)));
        g.add(nm('pipeCrossover', at(new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.05, 0.24), M.darkSteel), coX, depth + 0.24, coZ + dz * 1.24)));
      }
      // Pegangan pengaman putih kecil di kedua sisi jembatan pelintas pipa
      for (const ox of [-0.36, 0.36]) {
        g.add(nm('pipeCrossover', at(new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 1.12), mats.white), coX + ox, depth + 1.22, coZ)));
        for (const dz of [-0.52, 0.52]) {
          g.add(nm('pipeCrossover', at(new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.76, 0.04), mats.white), coX + ox, depth + 0.84, coZ + dz)));
        }
      }
    }
    // Booby hatch (akses tangga palka berlapis + pagar inspeksi putih 📷 REF-008 foto 2)
    const bhZ = spec.craneCount === 0 ? 0 : -3.4;
    g.add(nm('holdAccessHatch', at(new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.08, 1.28), M.darkSteel), midX, depth + 0.04, bhZ)));
    g.add(nm('holdAccessHatch', at(rbox(1.12, 0.70, 1.12, mats.deck, { bevel: 0.03, seg: 1 }), midX, depth + 0.42, bhZ)));
    g.add(nm('holdAccessHatch', at(new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.05, 1.18), M.darkSteel), midX, depth + 0.78, bhZ)));
    g.add(nm('holdAccessHatch', at(rbox(1.26, 0.13, 1.26, mats.deck, { bevel: 0.025, seg: 1 }), midX, depth + 0.87, bhZ)));
    for (const hz of [-0.36, 0.36]) {
      const hg = cyl(0.045, 0.045, 0.18, M.darkSteel, 6);
      hg.rotation.x = Math.PI / 2;
      g.add(nm('holdAccessHatch', at(hg, midX - 0.63, depth + 0.84, bhZ + hz)));
    }
    g.add(nm('holdAccessHatch', at(cyl(0.035, 0.035, 0.12, M.darkSteel, 6), midX, depth + 0.98, bhZ)));
    g.add(nm('holdAccessHatch', at(cyl(0.18, 0.18, 0.04, M.darkSteel, 8), midX, depth + 1.05, bhZ)));
    for (const sz of [-0.63, 0.63]) {
      g.add(nm('holdAccessHatch', at(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.07), M.darkSteel), midX + 0.20, depth + 0.80, bhZ + sz)));
      // Pagar pengaman putih samping booby hatch (📷 REF-008 foto 2)
      g.add(nm('holdAccessHatch', at(new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.04, 0.04), mats.white), midX, depth + 1.10, bhZ + sz * 1.28)));
      for (const px of [-0.68, 0.68]) {
        g.add(nm('holdAccessHatch', at(new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.10, 0.04), mats.white), midX + px, depth + 0.55, bhZ + sz * 1.28)));
      }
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

  // 0. Lapisan kulit dalam & bibir penutup atas forecastleHull agar 100% padat dilihat dari sisi dalam dek haluan!
  if (loft.fcInnerMesh) g.add(loft.fcInnerMesh);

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
      // Pegangan pipa tangga naik forecastle + tiang pangkal/ujung (baja serasi haluan, hemat draw call)
      g.add(pipeBetween(new THREE.Vector3(stX0, depth + 0.96, stZ + dz), new THREE.Vector3(stX1, depth + fcH + 0.96, stZ + dz), 0.025, M.darkSteel, 'forecastleStair', 6));
      g.add(nm('forecastleStair', at(new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.96, 0.05), M.darkSteel), stX0, depth + 0.48, stZ + dz)));
      g.add(nm('forecastleStair', at(new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.96, 0.05), M.darkSteel), stX1, depth + fcH + 0.48, stZ + dz)));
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
  const fcTopRaw = new THREE.ExtrudeGeometry(fcFloorShape, {
    depth: 0.10,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 3,
    curveSegments: arcSeg(spec.beam * 0.5),
  });
  fcTopRaw.translate(0, 0, 0.02);
  fcTopRaw.rotateX(-Math.PI / 2);
  const fcTop = new THREE.Mesh(smoothCreased(fcTopRaw), mats.deck);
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
    g.add(pipeBetween(new THREE.Vector3(rx, fcY + 1.02, zA), new THREE.Vector3(rx, fcY + 1.02, zB), 0.030, M.darkSteel, 'forecastleRearRail', 6));
    g.add(pipeBetween(new THREE.Vector3(rx, fcY + 0.52, zA), new THREE.Vector3(rx, fcY + 0.52, zB), 0.022, M.darkSteel, 'forecastleRearRail', 6));
    const np = Math.max(2, Math.round(len / 2.2) + 1);
    for (let i = 0; i < np; i++) {
      g.add(nm('forecastleRearRail', at(new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.02, 0.05), M.darkSteel), rx, fcY + 0.51, THREE.MathUtils.lerp(zA, zB, i / (np - 1)))));
    }
  };
  addFcRearRail(-(stairZAbs - 0.42), +(stairZAbs - 0.42));
  for (const side of [-1, 1]) {
    addFcRearRail(side * (stairZAbs + 0.42), side * (zBackHalf - 0.15));
  }

  // Helper Panama Chock oval BOLONG NYATA (tanpa pelat penambal coreGeo!) agar tali tambat dapat melintas menembus lubang bulwark (📷 REF-007 & 📐)!
  const CHOCK_IW = 0.24;
  const CHOCK_IH = 0.12;
  const CHOCK_OW = 0.36;
  const CHOCK_OH = 0.22;
  const makePanamaChock = () => {
    const depthCh = 0.28; // sedikit menonjol 3 cm di sisi luar & dalam bulwark 22 cm
    const outer = new THREE.Shape();
    outer.absellipse(0, 0, CHOCK_OW, CHOCK_OH, 0, Math.PI * 2, false, 0);
    const hole = new THREE.Path();
    hole.absellipse(0, 0, CHOCK_IW, CHOCK_IH, 0, Math.PI * 2, true, 0);
    outer.holes.push(hole);
    const ringRaw = new THREE.ExtrudeGeometry(outer, { depth: depthCh, bevelEnabled: true, bevelThickness: 0.018, bevelSize: 0.015, bevelSegments: 3, curveSegments: arcSeg(CHOCK_OW) });
    ringRaw.translate(0, 0, -depthCh / 2);
    return nm('forecastleBulwarkChock', new THREE.Mesh(smoothCreased(ringRaw), M.darkSteel));
  };

  // Helper segmen dinding bulwark: jika hasChock = true, dinding pelat dilubangi oval tembus pandang sungguhan!
  const makeBulwarkWall = (len, h, thick, hasChock, holeOffsetY) => {
    if (!hasChock) {
      return rbox(len, h, thick, mats.topsides, { bevel: 0.025, seg: 1 });
    }
    const hw = len / 2;
    const hh = h / 2;
    const wall = new THREE.Shape();
    wall.moveTo(-hw, -hh);
    wall.lineTo(+hw, -hh);
    wall.lineTo(+hw, +hh);
    wall.lineTo(-hw, +hh);
    wall.closePath();
    const hole = new THREE.Path();
    hole.absellipse(0, holeOffsetY, CHOCK_IW + 0.01, CHOCK_IH + 0.01, 0, Math.PI * 2, true, 0);
    wall.holes.push(hole);
    const m = extrude(wall, thick, mats.topsides, { bevel: 0.02, curveSegments: 10, bevelSegments: 1 });
    m.geometry.translate(0, 0, -thick / 2);
    return m;
  };

  // 3. Pagar bulwark depan forecastle SEWARNA lambung atas + rusuk pengaku dalam & 9 lubang tambat oval Panama Chock BOLONG NYATA (4 pasang kiri-kanan + 1 hidung 📷 REF-007!)
  const bulH = 1.15;
  const chockLocalY = bulH * 0.06; // pusat lubang pada fcY + bulH*0.56 - 0.06
  const bowChockSockets = []; // kumpulkan koordinat lubang chock sisi Port (-Z) untuk mooring socket!
  const pBowTip = fcPts[fcPts.length - 1];
  const noseHalfZ = 0.52;

  for (const side of [-1, 1]) {
    let chockCountSide = 0;
    for (let i = 0; i < fcPts.length - 1; i++) {
      const p0 = fcPts[i];
      const p1 = fcPts[i + 1];
      const isLast = i === fcPts.length - 2;
      const z0 = side * Math.max(0.08, p0.zHalf - 0.13);
      // Hentikan segmen terakhir di ±noseHalfZ agar ujung hidung ditutup pelat hidung berlubang nyata (bukan ditumpuk!)
      const z1 = isLast ? side * noseHalfZ : side * Math.max(noseHalfZ, p1.zHalf - 0.13);
      const x1 = isLast ? p1.x - 0.14 : p1.x;
      const dx = x1 - p0.x;
      const dz = z1 - z0;
      const segLen = Math.hypot(dx, dz);
      if (segLen < 0.18) continue;
      const yaw = -Math.atan2(dz, dx);
      const mx = (p0.x + x1) / 2;
      const mz = (z0 + z1) / 2;
      // Pasang 4 lubang Panama chock bolong nyata per sisi pada segmen bahu & sisi haluan (segLen >= 1,10 m)
      const hasChock = chockCountSide < 4 && segLen >= 1.10;
      if (hasChock) chockCountSide++;

      const bw = makeBulwarkWall(segLen + 0.10, bulH, 0.22, hasChock, chockLocalY);
      bw.position.set(mx, fcY + bulH / 2 - 0.06, mz);
      bw.rotation.y = yaw;
      g.add(nm('forecastleBulwark', bw));
      const cap = new THREE.Mesh(new THREE.BoxGeometry(segLen + 0.12, 0.07, 0.28), M.darkSteel);
      cap.position.set(mx, fcY + bulH - 0.04, mz);
      cap.rotation.y = yaw;
      g.add(nm('forecastleBulwark', cap));
      // Rusuk pengaku dalam pagar (digeser menjauhi lubang jika segmen ber-chock agar tidak menutupi lubang!)
      if (segLen >= 1.1) {
        const brkOffsets = hasChock ? [-segLen * 0.34, +segLen * 0.34] : [0];
        for (const bo of brkOffsets) {
          const brk = new THREE.Mesh(new THREE.BoxGeometry(0.10, bulH * 0.72, 0.42), mats.topsides);
          const bx = mx + Math.cos(-yaw) * bo;
          const bz = mz + Math.sin(-yaw) * bo;
          brk.position.set(bx, fcY + bulH * 0.36, bz - side * 0.24);
          brk.rotation.y = yaw;
          g.add(nm('forecastleBulwark', brk));
        }
      }
      if (hasChock) {
        const ch = makePanamaChock();
        ch.position.set(mx, fcY + bulH / 2 - 0.06 + chockLocalY, mz);
        ch.rotation.y = yaw;
        g.add(ch);
        if (side < 0) bowChockSockets.push({ x: mx, y: fcY + bulH / 2 - 0.06 + chockLocalY, z: mz });
      }
    }
  }
  // Pelat hidung haluan melintang (z = -noseHalfZ..+noseHalfZ) dengan 1 lubang Centerline Panama Chock BOLONG NYATA (📷 MV MEDI SYDNEY close-up!)
  const noseX = pBowTip.x - 0.14;
  const noseWall = makeBulwarkWall(noseHalfZ * 2 + 0.14, bulH, 0.22, true, chockLocalY);
  noseWall.position.set(noseX, fcY + bulH / 2 - 0.06, 0);
  noseWall.rotation.y = Math.PI / 2;
  g.add(nm('forecastleBulwark', noseWall));
  const noseCap = new THREE.Mesh(new THREE.BoxGeometry(noseHalfZ * 2 + 0.18, 0.07, 0.28), M.darkSteel);
  noseCap.position.set(noseX, fcY + bulH - 0.04, 0);
  noseCap.rotation.y = Math.PI / 2;
  g.add(nm('forecastleBulwark', noseCap));
  const bowChock = makePanamaChock();
  bowChock.position.set(noseX, fcY + bulH / 2 - 0.06 + chockLocalY, 0);
  bowChock.rotation.y = Math.PI / 2;
  g.add(bowChock);
  g.userData.bowChockSockets = bowChockSockets;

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
      wg.add(nm('anchorWindlass', at(cyl(0.03, 0.03, 0.32, M.darkSteel, 6), -0.45, 1.56, dz)));
      wg.add(nm('anchorWindlass', at(cyl(0.22, 0.22, 0.04, M.darkSteel, 8), -0.45, 1.73, dz)));
    }
    g.add(wg);

    // Chain stopper detail (roller bow stopper + dinding pipi ber-gusset + roller + palang pengunci guillotine & tuas 📷 REF-007!)
    const stopX = wx + 2.65;
    const stopZ = wz - side * 0.72;
    // Pelat alas lebar menancap kokoh ke dek
    g.add(nm('chainStopper', at(new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.10, 0.92), M.darkSteel), stopX, fcY + 0.05, stopZ)));
    // 2 dinding pipi samping membentuk alur tengah tempat rantai melintas + gusset luar
    for (const dz of [-0.30, 0.30]) {
      g.add(nm('chainStopper', at(rbox(1.48, 0.50, 0.16, M.castIron, { bevel: 0.025, seg: 1 }), stopX, fcY + 0.34, stopZ + dz)));
      g.add(nm('chainStopper', at(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.32, 0.16), M.darkSteel), stopX, fcY + 0.24, stopZ + dz * 1.42)));
    }
    // Roller pengarah rantai silinder di ujung depan + palang pengunci guillotine/pawl + gagang tuas samping
    const roller = cyl(0.18, 0.18, 0.46, M.darkSteel, 10);
    roller.rotation.x = Math.PI / 2;
    g.add(nm('chainStopper', at(roller, stopX + 0.44, fcY + 0.34, stopZ)));
    const pawl = rbox(0.46, 0.16, 0.56, M.darkSteel, { bevel: 0.02, seg: 1 });
    pawl.position.set(stopX - 0.16, fcY + 0.54, stopZ);
    pawl.rotation.z = -0.32;
    g.add(nm('chainStopper', pawl));
    g.add(nm('chainStopper', at(cyl(0.03, 0.03, 0.42, M.darkSteel, 6), stopX - 0.16, fcY + 0.62, stopZ + side * 0.44)));

    // Corong bibir deck hawsepipe (chainStopper#3 detail: flens dasar + corong miring bertingkat + penutup cuaca berengsel!)
    const hpDeckX = stopX + 1.24;
    g.add(nm('chainStopper', at(cyl(0.46, 0.52, 0.10, M.darkSteel, 12), hpDeckX, fcY + 0.05, stopZ)));
    const hpNeck = cyl(0.32, 0.40, 0.34, M.castIron, 12);
    hpNeck.position.set(hpDeckX + 0.04, fcY + 0.24, stopZ);
    hpNeck.rotation.z = -0.22;
    g.add(nm('chainStopper', hpNeck));
    const hpLip = cyl(0.38, 0.36, 0.09, M.darkSteel, 12);
    hpLip.position.set(hpDeckX + 0.08, fcY + 0.40, stopZ);
    hpLip.rotation.z = -0.22;
    g.add(nm('chainStopper', hpLip));
    // Penutup cuaca (chain cover) berengsel terbuka di sisi depan corong
    const hpCov = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.05, 0.48), M.darkSteel);
    hpCov.position.set(hpDeckX + 0.30, fcY + 0.48, stopZ);
    hpCov.rotation.z = 0.65;
    g.add(nm('chainStopper', hpCov));

    // Deretan mata rantai jangkar stud-link bergantian 90° (anchorChain detail 📷 REF-007: gypsy → chain stopper → mulut hawsepipe!)
    const addStudLinkChain = (pA, pB, nLinks) => {
      const dir = new THREE.Vector3().subVectors(pB, pA);
      const unit = dir.clone().normalize();
      const baseQ = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), unit);
      for (let lk = 0; lk < nLinks; lk++) {
        const f = (lk + 0.5) / nLinks;
        const pos = new THREE.Vector3().lerpVectors(pA, pB, f);
        // Sedikit lengkungan gravitasi alami pada rentang rantai
        pos.y -= Math.sin(f * Math.PI) * 0.06;
        const linkG = new THREE.Group();
        linkG.position.copy(pos);
        linkG.quaternion.copy(baseQ);
        if (lk % 2 === 1) linkG.rotateX(Math.PI / 2);
        const tor = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.036, 5, 8), M.castIron);
        tor.scale.set(1.45, 0.88, 1.0);
        linkG.add(nm('anchorChain', tor));
        linkG.add(nm('anchorChain', new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.16, 0.055), M.castIron)));
        g.add(linkG);
      }
    };
    const pGypsy = new THREE.Vector3(wx + 0.92, fcY + 0.90, stopZ);
    const pStopMid = new THREE.Vector3(stopX + 0.25, fcY + 0.44, stopZ);
    const pHawseIn = new THREE.Vector3(hpDeckX + 0.06, fcY + 0.36, stopZ);
    addStudLinkChain(pGypsy, pStopMid, 8);
    addStudLinkChain(pStopMid, pHawseIn, 5);

    // Tabung hawsepipe bolster miring keluar-bawah tertanam di permukaan bow flare + jangkar Hall menyambung lurus ke lubang mulut (📷 REF-007)!
    // Semua komponen (bolster, lip, shank) memakai 1 sumbu vektor pTop → pBot agar MUSTAHIL terbalik atau terpisah!
    const uAnc = 0.942;
    const vAnc = 0.92;
    const ptAnc = hullPoint(spec, uAnc, vAnc);
    const ptAncFwd = hullPoint(spec, Math.min(0.99, uAnc + 0.015), vAnc);
    const yaw = -Math.atan2(side * (ptAncFwd.zHalf - ptAnc.zHalf), ptAncFwd.x - ptAnc.x);

    const ancG = new THREE.Group();
    ancG.position.set(ptAnc.x, ptAnc.y, side * ptAnc.zHalf);
    ancG.rotation.y = yaw;

    // pTop tertanam 55 cm ke dalam kulit lambung di atas; pBot menonjol keluar 78 cm di bawah!
    const pTop = new THREE.Vector3(0, 1.15, -side * 0.55);
    const pBot = new THREE.Vector3(0, -0.95, side * 0.78);
    const axisDir = new THREE.Vector3().subVectors(pTop, pBot);
    const tubeLen = axisDir.length();
    const axisUnit = axisDir.clone().normalize();
    const tubeQuat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), axisUnit);
    const tubeMid = new THREE.Vector3().addVectors(pTop, pBot).multiplyScalar(0.5);

    const bolster = cyl(0.56, 0.70, tubeLen, mats.topsides, 12);
    bolster.position.copy(tubeMid);
    bolster.quaternion.copy(tubeQuat);
    ancG.add(nm('anchorPocket', bolster));

    // Bibir cincin baja gelap menempel persis di ujung mulut bawah pBot (0 celah!)
    const lip = cyl(0.76, 0.76, 0.24, M.darkSteel, 12);
    lip.position.copy(pBot);
    lip.quaternion.copy(tubeQuat);
    ancG.add(nm('anchorPocket', lip));

    // Jangkar Hall: batang shank masuk ke dalam mulut lip dan menjulur lurus keluar searah sumbu tabung!
    const shankLen = 1.65;
    const shankCenter = pBot.clone().addScaledVector(axisUnit, -0.35);
    const shank = new THREE.Mesh(new THREE.BoxGeometry(0.36, shankLen, 0.34), M.darkSteel);
    shank.position.copy(shankCenter);
    shank.quaternion.copy(tubeQuat);
    ancG.add(nm('bowAnchor', shank));

    const pTip = pBot.clone().addScaledVector(axisUnit, -1.08);
    const crown = rbox(1.75, 0.46, 0.44, M.darkSteel, { bevel: 0.045, seg: 1 });
    crown.position.copy(pTip);
    crown.quaternion.copy(tubeQuat);
    ancG.add(nm('bowAnchor', crown));

    for (const fx of [-0.62, 0.62]) {
      const fluke = buildAnchorFluke(M.darkSteel);
      const flukePos = pTip.clone().addScaledVector(axisUnit, 0.56).add(new THREE.Vector3(fx, 0, side * 0.06));
      fluke.position.copy(flukePos);
      fluke.quaternion.copy(tubeQuat);
      fluke.rotateZ(fx < 0 ? 0.16 : -0.16);
      ancG.add(nm('bowAnchor', fluke));
    }
    g.add(ancG);
  }

  // Palka akses gudang haluan (bosun store hatch, digeser ke z = -2,0 m agar jalur kabel backstay di z = 0 bersih 100%!) & 2 ventilator kecil
  const bhX = fcStartX + 3.4;
  const bhZ = -2.0;
  g.add(nm('bosunStoreHatch', at(new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.56, 1.38), mats.topsides), bhX, fcY + 0.28, bhZ)));
  g.add(nm('bosunStoreHatch', at(rbox(1.48, 0.12, 1.48, M.darkSteel, { bevel: 0.02, seg: 1 }), bhX, fcY + 0.60, bhZ)));
  for (const side of [-1, 1]) {
    g.add(nm('deckVentStem', at(cyl(0.18, 0.20, 0.95, mats.topsides, 8), bhX + 0.2, fcY + 0.47, side * 3.8)));
    g.add(nm('deckVentCap', at(cyl(0.30, 0.34, 0.18, M.darkSteel, 8), bhX + 0.2, fcY + 1.00, side * 3.8)));
  }

  // 5. Tiang haluan (foremast) bergaya MV MEDI SYDNEY (📷 REF-007: 2 forestays + 1 backstay bebas bentrok + klakson tyfon + platform berpagar!)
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
  // 2 kabel forestay miring ke bibir depan haluan kiri-kanan + 1 backstay miring ke pelat padeye di belakang (z = 0 bersih 100%!)
  const stayTopY = fcY + mastH * 0.78;
  const fwdStayX = bowX - 2.2;
  const uStayFwd = THREE.MathUtils.clamp((fwdStayX + loa / 2) / loa, 0.9, 0.99);
  const zStayFwd = Math.min(2.6, hullPoint(spec, uStayFwd, forecastleTopV(spec)).zHalf - 0.65);
  for (const side of [-1, 1]) {
    g.add(pipeBetween(new THREE.Vector3(mastX + 0.10, stayTopY, side * 0.14), new THREE.Vector3(fwdStayX, fcY + 0.35, side * zStayFwd), 0.026, M.darkSteel, 'foremastStay', 5));
  }
  const backStayX = fcStartX + 0.55;
  g.add(nm('foremastBase', at(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.18), M.darkSteel), backStayX, fcY + 0.08, 0)));
  g.add(pipeBetween(new THREE.Vector3(mastX - 0.16, stayTopY, 0), new THREE.Vector3(backStayX, fcY + 0.14, 0), 0.026, M.darkSteel, 'foremastStay', 5));

  // Platform lampu & palang bendera + pagar pengaman atas + lampu tiang haluan (📐 COLREGs)
  const platY = fcY + mastH * 0.80;
  const plat = rbox(1.05, 0.12, 1.25, M.darkSteel, { bevel: 0.015, seg: 1 });
  g.add(nm('foremastPlatform', at(plat, mastX + 0.35, platY, 0)));
  // Pagar tipis pengaman platform tiang haluan (📷)
  g.add(pipeBetween(new THREE.Vector3(mastX - 0.12, platY + 0.86, -0.58), new THREE.Vector3(mastX + 0.82, platY + 0.86, -0.58), 0.02, M.darkSteel, 'foremastPlatform', 5));
  g.add(pipeBetween(new THREE.Vector3(mastX - 0.12, platY + 0.86, +0.58), new THREE.Vector3(mastX + 0.82, platY + 0.86, +0.58), 0.02, M.darkSteel, 'foremastPlatform', 5));
  g.add(pipeBetween(new THREE.Vector3(mastX + 0.82, platY + 0.86, -0.58), new THREE.Vector3(mastX + 0.82, platY + 0.86, +0.58), 0.02, M.darkSteel, 'foremastPlatform', 5));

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

  const propY = Math.min(3.85, depth * 0.195);
  const bladeR = Math.min(2.90, propY * 0.76);
  // Hitung propX langsung dari kontur buritan hullPoint pada puncak daun teratas (propY + bladeR) agar 100% BEBAS tabrakan hullAntifouling (celah ≥ 0,6 m)!
  const xHullAtTop = hullPoint(spec, 0, (propY + bladeR) / depth).x;
  const xHullAtShaft = hullPoint(spec, 0, propY / depth).x;
  const propX = xHullAtTop - 1.15;
  const rudderX = Math.min(propX - 3.0, sternX + loa * 0.015);

  // Bossing poros & stern skeg ramping yang menghubungkan poros dari propX masuk kokoh ke perut lambung cutaway
  const bossLen = Math.max(4.5, (xHullAtShaft - propX) + 2.2);
  const boss = cyl(0.86, 1.08, bossLen, mats.antifouling, 14);
  boss.rotation.z = Math.PI / 2;
  g.add(nm('sternBossing', at(boss, propX + bossLen * 0.5 + 0.4, propY, 0)));

  // Stern skeg profil trapesium hidrodinamis (bukan balok kotak)
  const skegLen = bossLen + 1.4;
  const skegH = propY * 1.15;
  const skegShape = new THREE.Shape();
  skegShape.moveTo(-skegLen * 0.46, 0);
  skegShape.lineTo(+skegLen * 0.52, 0);
  skegShape.lineTo(+skegLen * 0.52, skegH);
  skegShape.lineTo(-skegLen * 0.50, skegH * 0.88);
  skegShape.closePath();
  const skeg = extrude(skegShape, 0.88, mats.antifouling, { bevel: 0.08, curveSegments: 4, bevelSegments: 1 });
  skeg.geometry.translate(0, 0, -0.44);
  g.add(nm('sternSkeg', at(skeg, propX + bossLen * 0.58 + 0.9, 0.04, 0)));

  // Tanduk penyangga kemudi (rudder horn) profil tirus ke bawah (0 tembus saat belok ±35° & 0 tabrak baling-baling!)
  const hornTopY = depth * 0.58;
  const hornBotY = propY + 0.85;
  const hornH = hornTopY - hornBotY;
  const hornShape = new THREE.Shape();
  hornShape.moveTo(-0.50, 0);
  hornShape.lineTo(+0.62, 0);
  hornShape.lineTo(+0.88, hornH);
  hornShape.lineTo(-0.82, hornH);
  hornShape.closePath();
  const rudderHorn = extrude(hornShape, 0.80, mats.antifouling, { bevel: 0.07, curveSegments: 4, bevelSegments: 1 });
  rudderHorn.geometry.translate(0, 0, -0.40);
  g.add(nm('rudderHorn', at(rudderHorn, rudderX + 1.10, hornBotY, 0)));

  // Poros & baling-baling 4 daun perunggu elips melengkung halus (100% di ruang terbuka antara lambung & rudder!)
  const propPivot = new THREE.Group();
  propPivot.name = 'propellerPivot';
  propPivot.position.set(propX, propY, 0);

  const hub = cyl(0.52, 0.82, 2.0, mats.bronze, 14);
  hub.rotation.z = Math.PI / 2;
  propPivot.add(nm('propellerHub', hub));
  const cap = cyl(0.16, 0.52, 0.80, mats.bronze, 12);
  cap.rotation.z = Math.PI / 2;
  propPivot.add(nm('propellerCap', at(cap, -1.35, 0, 0)));

  // Profil daun baling-baling elips melengkung (extrude halus, bukan kotak bertangga!)
  const bShape = new THREE.Shape();
  bShape.moveTo(0, 0.35);
  bShape.bezierCurveTo(0.46, bladeR * 0.25, 0.84, bladeR * 0.68, 0.18, bladeR);
  bShape.bezierCurveTo(-0.28, bladeR * 0.98, -0.68, bladeR * 0.58, -0.32, 0.35);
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

// Bollard kembar dek maritim detail (acuan ISO 13795 / DIN 82607 📐):
// pelat dasar bertingkat + pelat pengaku tengah antar-tiang + 2 tiang bitt profil lathe (kerah dasar melebar, batang silinder, bibir anti-selip jamur atas, & palang tanduk pengunci tali)!
function buildDeckBollard(mat) {
  const g = new THREE.Group();
  // Pelat dasar baja bertingkat + web pengaku tengah penghubung kedua tiang bitt
  g.add(nm('deckBollardBase', at(new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.10, 0.74), mat), 0, 0.05, 0)));
  g.add(nm('deckBollardBase', at(new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.08, 0.56), mat), 0, 0.14, 0)));
  g.add(nm('deckBollardBase', at(new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.28, 0.12), mat), 0, 0.30, 0)));

  // Profil tiang bitt lathe (kerah dasar melebar → batang silinder → bibir anti-selip atas → kubah puncak)
  const postProf = [
    [0.25, 0.16],
    [0.20, 0.28],
    [0.195, 0.74],
    [0.255, 0.82],
    [0.245, 0.89],
    [0.16, 0.93],
    [0.01, 0.95],
  ];
  for (const bx of [-0.42, 0.42]) {
    const post = lathe(postProf, mat, 8);
    g.add(nm('deckBollardPost', at(post, bx, 0, 0)));
    // Palang tanduk penahan tali (cruciform horn) di sisi luar & melintang tiang bitt
    g.add(nm('deckBollardPost', at(new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.09, 0.56), mat), bx, 0.64, 0)));
  }
  return g;
}

// Perlengkapan tambat dek (chock / fairlead pedestal di buritan & pinggir dek, bollard kembar detail di haluan/pinggir dek/buritan, winch buritan detail ganda, & tiang bendera).
// Catatan haluan: lubang tambat forecastle sudah terintegrasi bolong nyata di forecastleBulwarkChock (tanpa pedestal dobel!).
function buildMooringGear(spec, holds, mats, bowChockSockets = [], { lifeboatType = 'freefall' } = {}) {
  const g = new THREE.Group();
  g.name = 'mooringGear';
  const { loa, depth } = spec;
  // Permukaan atas aktual forecastleFloor (depth + fcH - 0,08 + 0,14 = depth + 2,41)
  const fcTopY = depth + 2.41;

  // Posisi buritan ditempatkan di area aft mooring deck (di belakang aftDeckColumn semua kelas → 0 bentrok!)
  const chockPositions = [
    { name: 'chock_bow_1', x: loa * 0.432, y: fcTopY, isBow: true, bowIdx: 2 },
    { name: 'chock_bow_2', x: loa * 0.394, y: fcTopY, isBow: true, bowIdx: 0 },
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
      // Di buritan (pagar pipa), pasang pedestal Panama chock; di haluan, tali langsung menembus forecastleBulwarkChock!
      if (!cp.isBow) {
        const zChock = side * Math.max(1.2, zEdge - 0.85);
        const chockGrp = new THREE.Group();
        chockGrp.position.set(cp.x, cp.y, zChock);
        chockGrp.rotation.y = yaw;
        chockGrp.add(nm('mooringChock', at(new THREE.Mesh(new THREE.BoxGeometry(1.40, 0.14, 0.52), M.castIron), 0, 0.07, 0)));
        const chock = buildPanamaChock(M.castIron);
        chockGrp.add(nm('mooringChock', at(chock, 0, 0.46, 0)));
        g.add(chockGrp);
      }

      // Bollard kembar detail sejajar sudut tepi lambung di sisi dalam lubang tambat
      const zBol = side * Math.max(1.0, zEdge - 2.35);
      const bolGrp = buildDeckBollard(M.castIron);
      bolGrp.position.set(cp.x, cp.y, zBol);
      bolGrp.rotation.y = yaw;
      g.add(bolGrp);
      // Socket kedua tiang bitt sisi Port (-Z) untuk lilitan angka-8 tali tambat (tali: chock → bitt), di permukaan dek
      if (side < 0) {
        const bn = cp.name.replace('chock', 'bitt');
        for (const [suf, bx] of [['a', -0.42], ['b', 0.42]]) {
          socketCoords[`${bn}_${suf}`] = { x: cp.x + bx * Math.cos(yaw), y: cp.y, z: zBol - bx * Math.sin(yaw) };
        }
      }
    }
    if (cp.isBow && bowChockSockets.length > 0) {
      const sock = bowChockSockets[Math.min(cp.bowIdx ?? 0, bowChockSockets.length - 1)];
      socketCoords[cp.name] = { x: sock.x, y: sock.y, z: sock.z };
    } else {
      socketCoords[cp.name] = { x: cp.x, y: cp.y + 0.46, z: -Math.max(1.2, zEdge - 0.35) };
    }
  }

  // Bollard kembar & chock tambat sepanjang PINGGIR DEK UTAMA (port & starboard, di sela antar-palka / cross-deck 📷 REF-008 & 📐 ISO 13795)!
  // Ditempatkan di luar jalur hijau (walkway) dan di dalam pagar pipa samping (0 bentrok trackway, pipa, maupun walkway!)
  const crossDeckXs = [];
  for (let i = 0; i < holds.length - 1; i++) {
    crossDeckXs.push(((holds[i].x - holds[i].len / 2) + (holds[i + 1].x + holds[i + 1].len / 2)) / 2);
  }
  const sideStations = crossDeckXs.length >= 6
    ? [crossDeckXs[0], crossDeckXs[2], crossDeckXs[3], crossDeckXs[5]] // Panamax: 4 stasiun simetris sepanjang pinggir dek
    : crossDeckXs; // Supramax & Handysize: semua 4 sela antar-palka
  let towStation = 0;
  for (const sx of sideStations) {
    const u = THREE.MathUtils.clamp((sx + loa / 2) / loa, 0.05, 0.95);
    const p0 = hullPoint(spec, Math.max(0.01, u - 0.008), 1.0);
    const p1 = hullPoint(spec, Math.min(0.99, u + 0.008), 1.0);
    const zEdge = hullPoint(spec, u, 1.0).zHalf;
    for (const side of [-1, 1]) {
      const yaw = -Math.atan2(side * (p1.zHalf - p0.zHalf), p1.x - p0.x);
      // Bollard kembar di pinggir dek (0,92 m dari tepi luar lambung → bersih di luar walkway & di dalam pagar samping!)
      const bolSide = buildDeckBollard(M.castIron);
      bolSide.position.set(sx, depth, side * (zEdge - 0.92));
      bolSide.rotation.y = yaw;
      g.add(bolSide);

      // Fairlead / chock tambat samping tepat di dalam bibir pinggir dek dekat bollard (0 tembus batas gunwale)
      const xCh = sx + 1.45;
      const uCh = THREE.MathUtils.clamp((xCh + loa / 2) / loa, 0.05, 0.95);
      const pCh0 = hullPoint(spec, Math.max(0.01, uCh - 0.008), 1.0);
      const pCh1 = hullPoint(spec, Math.min(0.99, uCh + 0.008), 1.0);
      const zChEdge = hullPoint(spec, uCh, 1.0).zHalf;
      const yawCh = -Math.atan2(side * (pCh1.zHalf - pCh0.zHalf), pCh1.x - pCh0.x);
      const chSide = new THREE.Group();
      chSide.position.set(xCh, depth, side * (zChEdge - 0.50));
      chSide.rotation.y = yawCh;
      chSide.add(nm('mooringChock', at(new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.12, 0.36), M.castIron), 0, 0.06, 0)));
      chSide.add(nm('mooringChock', at(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.36, 0.24), M.castIron), -0.34, 0.30, 0)));
      chSide.add(nm('mooringChock', at(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.36, 0.24), M.castIron), +0.34, 0.30, 0)));
      chSide.add(nm('mooringChock', at(new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.12, 0.24), M.castIron), 0, 0.50, 0)));
      g.add(chSide);
      // 👤 tali tunda: lewat chock samping (celah di bawah palang atas) lalu ke bollard kembar di sampingnya
      const tag = side > 0 ? 's' : 'p';
      socketCoords[`towBitt_${tag}${towStation}`] = { x: sx, y: depth + 0.45, z: side * (zEdge - 0.92), yaw };
      socketCoords[`towChock_${tag}${towStation}`] = { x: xCh, y: depth + 0.28, z: side * (zChEdge - 0.50), yaw: yawCh };
    }
    towStation += 1;
  }

  // 2 unit winch tambat buritan detail setara haluan (R-FORM-01 & R-MATE-01: 3 rangka, 2 drum gulungan tali merah-cokelat, poros menerus ke warping head, motor, panel kontrol, & 2 roda rem!)
  const aftWinchX = -loa * 0.474;
  const aftRopeMat = mats.hatchCover ?? M.castIron;
  for (const side of [-1, 1]) {
    const wz = side * 5.2;
    const wg = new THREE.Group();
    wg.position.set(aftWinchX, depth, wz);
    // Pelat dasar baja tebal duduk rata di dek
    wg.add(nm('aftMooringWinch', at(new THREE.Mesh(new THREE.BoxGeometry(2.95, 0.14, 3.15), M.darkSteel), 0, 0.07, 0)));
    // 3 rangka dinding penopang kiri, tengah, & kanan drum (side frames)
    for (const fz of [-1.28, 0.0, 1.28]) {
      wg.add(nm('aftMooringWinch', at(rbox(2.15, 1.22, 0.16, M.darkSteel, { bevel: 0.02, seg: 1 }), 0.10, 0.72, fz)));
    }
    // Boks motor hidrolik + silinder motor bersirip + gearbox + panel kontrol bertuas + roller guide & pipa hidrolik (R-FORM-01 & R-DETAIL-01!)
    wg.add(nm('aftMooringWinch', at(rbox(0.84, 0.78, 0.96, M.darkSteel, { bevel: 0.025, seg: 1 }), -0.92, 0.52, -side * 0.46)));
    const hydMotor = cyl(0.30, 0.32, 0.92, M.castIron, 10);
    hydMotor.rotation.z = Math.PI / 2;
    wg.add(nm('aftMooringWinch', at(hydMotor, -0.96, 0.88, -side * 0.46)));
    const motorCap = cyl(0.24, 0.30, 0.18, M.darkSteel, 10);
    motorCap.rotation.z = Math.PI / 2;
    wg.add(nm('aftMooringWinch', at(motorCap, -1.48, 0.88, -side * 0.46)));
    // Panel kontrol winch berdiri + 3 tuas pengatur + pipa hidrolik pendek menuju motor
    wg.add(nm('aftMooringWinch', at(new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.06, 0.60), M.darkSteel), -0.98, 0.65, side * 0.74)));
    for (const lz of [-0.16, 0, 0.16]) {
      wg.add(nm('aftMooringWinch', at(cyl(0.02, 0.02, 0.26, M.castIron, 6), -0.98, 1.30, side * 0.74 + lz)));
    }
    wg.add(pipeBetween(new THREE.Vector3(-0.98, 0.62, side * 0.44), new THREE.Vector3(-0.98, 0.62, -side * 0.10), 0.045, M.castIron, 'aftMooringWinch', 6));
    // Batang penuntun tali (roller guide) di sisi belakang/keluar drum
    const guideBar = cyl(0.075, 0.075, 2.48, M.castIron, 8);
    guideBar.rotation.x = Math.PI / 2;
    wg.add(nm('aftMooringWinch', at(guideBar, 1.08, 0.56, 0)));
    // Poros utama baja menerus menembus ke-3 rangka sampai warping head (0 melayang/terputus!)
    const shaft = cyl(0.11, 0.11, 3.55, M.castIron, 8);
    shaft.rotation.x = Math.PI / 2;
    wg.add(nm('aftMooringDrum', at(shaft, 0.18, 0.92, side * 0.22)));
    // 2 drum tali tambat utama (gulungan merah-cokelat) + 4 flens pemisah di antara ke-3 rangka
    for (const dz of [-0.64, 0.64]) {
      const coil = cyl(0.48, 0.48, 0.96, aftRopeMat, 10);
      coil.rotation.x = Math.PI / 2;
      wg.add(nm('aftMooringDrum', at(coil, 0.18, 0.92, dz)));
      for (const fl of [-0.48, 0.48]) {
        const flg = cyl(0.68, 0.68, 0.065, M.darkSteel, 10);
        flg.rotation.x = Math.PI / 2;
        wg.add(nm('aftMooringDrum', at(flg, 0.18, 0.92, dz + fl)));
      }
      // Roda tangan rem (brake handwheel) di puncak tiap drum
      wg.add(nm('aftMooringWinch', at(cyl(0.028, 0.028, 0.28, M.steel, 6), -0.35, 1.42, dz)));
      wg.add(nm('aftMooringWinch', at(cyl(0.20, 0.20, 0.035, M.steel, 8), -0.35, 1.57, dz)));
    }
    // Warping head (kepala gulung tali) bertumpu kokoh di ujung luar poros utama
    const warp = cyl(0.22, 0.28, 0.44, M.castIron, 8);
    warp.rotation.x = Math.PI / 2;
    wg.add(nm('aftMooringDrum', at(warp, 0.18, 0.92, side * 1.62)));
    g.add(wg);
  }

  // Tiang bendera buritan miring ke belakang (stern flagstaff 📐) dengan flens dasar duduk kokoh di dek!
  // Saat sekoci free-fall aktif, digeser ke sisi starboard (z = +2,85 m) di luar celah luncur ±2,35 m agar 0 bentrok ramp!
  const flagX = -loa / 2 + 0.85;
  const flagZ = lifeboatType === 'freefall' ? 2.85 : 0;
  g.add(nm('sternFlagstaff', at(cyl(0.14, 0.18, 0.14, M.darkSteel, 10), flagX + 0.48, depth + 0.07, flagZ)));
  const flagStaff = cyl(0.045, 0.075, 4.4, M.steel, 8);
  flagStaff.position.set(flagX, depth + 2.15, flagZ);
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

  // Canvas skala sarat vertikal putih terkalibrasi tepat terhadap tinggi meter dari lunas y = 0 (bow draft marks, 📷 MV MEDI SYDNEY REF-007)
  const draftMinM = 2;
  const draftMaxM = Math.min(Math.floor(depth - 1.2), Math.ceil(draftLoaded + 2.0));
  const draftPadM = 0.45;
  const draftYBot = draftMinM - draftPadM;
  const draftYTop = draftMaxM + draftPadM;
  const draftTex = canvasTexture(64, 512, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#f2f5f8';
    ctx.font = 'bold 20px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let m = draftMinM; m <= draftMaxM; m++) {
      const f = (m - draftYBot) / (draftYTop - draftYBot);
      const y = h * (1 - f); // v = 0 di bawah (draftYBot), v = 1 di atas (draftYTop)
      if (m % 2 === 0) ctx.fillText(`${m}M`, w * 0.5, y);
      else ctx.fillRect(w * 0.34, y - 2, w * 0.32, 4);
    }
  });

  // Pita skala sarat melengkung mengikuti kontur S-curve hullPoint (0 celah melayang, 0 terbenam, UV normal di Port & Starboard! 📷 REF-007)
  const buildCurvedDraftMark = (side) => {
    const uDraft = 0.875;
    const vMin = THREE.MathUtils.clamp(draftYBot / depth, 0.06, 0.30);
    const vMax = THREE.MathUtils.clamp(draftYTop / depth, 0.50, 0.90);
    const nSeg = 12;
    const duHalf = 0.55 / spec.loa;
    const offsetOut = 0.045;
    const pos = [];
    const uv = [];
    const idx = [];
    const pA = new THREE.Vector3();
    const pB = new THREE.Vector3();
    const pU = new THREE.Vector3();
    const nOut = new THREE.Vector3();

    for (let k = 0; k <= nSeg; k++) {
      const f = k / nSeg;
      const vv = THREE.MathUtils.lerp(vMin, vMax, f);
      const ptL = hullPoint(spec, uDraft - duHalf, vv);
      const ptR = hullPoint(spec, uDraft + duHalf, vv);
      const ptUp = hullPoint(spec, uDraft, Math.min(1.0, vv + 0.02));
      const ptMid = hullPoint(spec, uDraft, vv);

      // Normal luar permukaan lambung lokal di (uDraft, vv)
      pA.set(ptR.x - ptL.x, ptR.y - ptL.y, side * (ptR.zHalf - ptL.zHalf));
      pU.set(ptUp.x - ptMid.x, ptUp.y - ptMid.y, side * (ptUp.zHalf - ptMid.zHalf));
      if (side > 0) nOut.crossVectors(pA, pU).normalize();
      else nOut.crossVectors(pU, pA).normalize();

      pA.set(ptL.x, ptL.y, side * ptL.zHalf).addScaledVector(nOut, offsetOut);
      pB.set(ptR.x, ptR.y, side * ptR.zHalf).addScaledVector(nOut, offsetOut);
      pos.push(pA.x, pA.y, pA.z, pB.x, pB.y, pB.z);
      // Starboard (+Z): kamera menghadap -Z → kanan = +X (ptR → u=1), kiri = -X (ptL → u=0).
      // Port (-Z): kamera menghadap +Z → kanan = -X (ptL → u=1), kiri = +X (ptR → u=0) agar angka TIDAK terbalik cermin!
      if (side > 0) uv.push(0, f, 1, f);
      else uv.push(1, f, 0, f);
    }
    for (let k = 0; k < nSeg; k++) {
      const a = k * 2;
      const b = a + 1;
      const c = (k + 1) * 2 + 1;
      const d = (k + 1) * 2;
      if (side > 0) idx.push(a, b, c, a, c, d);
      else idx.push(a, c, b, a, d, c);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const mat = new THREE.MeshStandardMaterial({
      map: draftTex,
      transparent: true,
      roughness: 0.6,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    const m = new THREE.Mesh(geo, mat);
    m.receiveShadow = true;
    return nm('bowDraftMark', m);
  };

  for (const side of [-1, 1]) {
    const plim = decal(3.6, 3.6, plimTex);
    plim.position.set(0, draftLoaded + 0.1, side * (halfB + 0.04));
    if (side < 0) plim.rotation.y = Math.PI;
    g.add(nm('plimsollMark', plim));

    const nameSign = decal(22.0, 2.8, nameTex);
    nameSign.position.set(spec.loa * 0.22, depth - 2.0, side * (halfB + 0.04));
    if (side < 0) nameSign.rotation.y = Math.PI;
    g.add(nm('shipNameMark', nameSign));

    g.add(buildCurvedDraftMark(side));
  }

  return g;
}

export function buildHullAssembly(spec, holds, mats, opts = {}) {
  const hullGroup = new THREE.Group();
  hullGroup.name = 'hullAssembly';

  const loft = buildLoftedHull(spec, mats);
  hullGroup.add(loft.group);

  const deckAndHolds = buildMainDeckAndHolds(spec, holds, loft.deckOutline, mats, opts);
  hullGroup.add(deckAndHolds.group);

  const bow = buildBowAndForecastle(spec, loft, mats);
  hullGroup.add(bow);

  const stern = buildSternPropulsion(spec, mats);
  hullGroup.add(stern.group);

  const mooring = buildMooringGear(spec, holds, mats, bow.userData?.bowChockSockets ?? [], opts);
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
