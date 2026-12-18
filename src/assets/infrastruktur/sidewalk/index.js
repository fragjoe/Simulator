/* ============================================================================
 * KARTU ASET — Trotoar & Kanstin Jalan Pelabuhan (Port Sidewalk & Curb)
 * ----------------------------------------------------------------------------
 * Kode QC   : SW
 * Kategori  : infrastruktur/sidewalk
 * Sumber    : 📐 Standar trotoar & kanstin jalan industri/pelabuhan (lebar 1,2–3,5 m,
 *                kanstin chamfer 0,22 m × 0,12–0,22 m belang 0,80 m per warna,
 *                guiding block kuning 0,30 m, kisi tali air drainase, & turunan ramp)
 *             👤 Konvensi arah: panjang sepanjang X, sisi kanstin menghadap jalan (+Z),
 *                belakang trotoar (-Z), alas tepat di y = 0
 *             ❓ Detail dimensi kisi pelindung akar (tree grate) & profil chamfer kanstin
 * Parameter : shape (Lurus / Tikungan 90° / Pulau Median / Turunan Zebra Cross),
 *             length, width, curbHeight, curbStyle, pavingStyle,
 *             drainInlet, treePit, guardType
 * Joint     : drainGrateOpen (0..75° — buka/tutup kisi besi drainase untuk servis)
 * Socket    : groundBase, endLeft, endRight (ground_mount)
 * ============================================================================ */
import * as THREE from 'three';
import { Asset } from '../../../core/asset.js';
import {
  BEVEL_PRESET, arcSeg, rbox, cyl, pipeBetween, smoothCreased,
  at, nm, shadowAll, mergeStaticByMaterial,
} from '../../../core/helpers.js';
import { seg, smooth } from '../../../core/anim.js';
import { getSidewalkMaterials } from './materials.js';

const DEG = Math.PI / 180;
const CURB_W = 0.22; // 📐 lebar kanstin standar (selaras src/dunia/jalan.js)

const SHAPES = [
  'Lurus',
  'Tikungan 90° (Fillet)',
  'Pulau Median (Ujung Bulat)',
  'Turunan Zebra Cross (Ramp)',
];
const CURB_STYLES = ['Belang Hitam-Putih', 'Belang Kuning-Hitam', 'Beton Polos'];
const PAVING_STYLES = ['Beton Nat', 'Paving Blok', 'Beton + Guiding Block'];
const GUARD_TYPES = ['Tanpa', 'Pagar Pejalan Kaki', 'Patok Bollard'];

// Sapu profil 2D [(offsetOut, y), ...] di sepanjang lintasan poliline 2D (pts: [{x,z,nx,nz,u}, ...])
// dengan outward winding CCW & UV u mengikuti jarak meter (agar belang 0,80 m akurat di lurus & tikungan!).
function sweepProfileAlongPath(pts, profile, mat, name, { closedLoop = false, uvScaleU = 1.60 } = {}) {
  const nP = pts.length;
  const nPr = profile.length;
  if (nP < 2 || nPr < 3) return null;

  // Hitung perimeter profil untuk koordinat V
  const perim = [0];
  for (let j = 1; j < nPr; j++) {
    perim.push(perim[j - 1] + Math.hypot(profile[j][0] - profile[j - 1][0], profile[j][1] - profile[j - 1][1]));
  }
  const totalPerim = Math.max(1e-4, perim[nPr - 1]);

  const positions = [];
  const uvs = [];
  const indices = [];

  // Setiap sisi segmen profil (j -> j+1) punya pasangan vertex sendiri agar sudut chamfer tajam tapi lengkung halus
  const segPairs = nPr - 1;
  const ringVerts = segPairs * 2;

  for (let i = 0; i < nP; i++) {
    const pt = pts[i];
    const uCoord = pt.u / uvScaleU;
    for (let j = 0; j < segPairs; j++) {
      for (const k of [j, j + 1]) {
        const [off, y] = profile[k];
        positions.push(pt.x + pt.nx * off, y, pt.z + pt.nz * off);
        uvs.push(uCoord, perim[k] / totalPerim);
      }
    }
  }

  // Periksa orientasi belok terhadap +Y untuk memastikan winding keluar (CCW)
  for (let i = 0; i < nP - 1; i++) {
    const r0 = i * ringVerts;
    const r1 = (i + 1) * ringVerts;
    for (let j = 0; j < segPairs; j++) {
      const a = r0 + j * 2;
      const b = a + 1;
      const c = r1 + j * 2;
      const d = c + 1;
      // (c - a) = arah lintasan T; (b - a) = arah profil (luar → atas → dalam); T × profil mengarah keluar
      indices.push(a, c, b, b, c, d);
    }
  }

  // Tutup ujung awal & akhir bila bukan loop tertutup
  if (!closedLoop) {
    const addEndCap = (atEnd) => {
      const pt = pts[atEnd ? nP - 1 : 0];
      const baseIdx = positions.length / 3;
      let cx = 0, cy = 0;
      for (let k = 0; k < nPr - 1; k++) {
        cx += profile[k][0];
        cy += profile[k][1];
      }
      cx /= (nPr - 1);
      cy /= (nPr - 1);
      positions.push(pt.x + pt.nx * cx, cy, pt.z + pt.nz * cx);
      uvs.push(0.5, 0.5);
      for (let k = 0; k < nPr - 1; k++) {
        const [off, y] = profile[k];
        positions.push(pt.x + pt.nx * off, y, pt.z + pt.nz * off);
        uvs.push(off, y);
      }
      const m = nPr - 1;
      for (let k = 0; k < m; k++) {
        const kNext = (k + 1) % m;
        if (atEnd) indices.push(baseIdx, baseIdx + 1 + k, baseIdx + 1 + kNext);
        else indices.push(baseIdx, baseIdx + 1 + kNext, baseIdx + 1 + k);
      }
    };
    addEndCap(false);
    addEndCap(true);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);

  // Verifikasi volume bertanda bila loop tertutup / balik indeks bila terbalik (anti-inside-out R-MESH-02)
  const v0 = new THREE.Vector3(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), cr = new THREE.Vector3();
  let vol = 0;
  const posAttr = geo.attributes.position;
  for (let t = 0; t < indices.length; t += 3) {
    v0.fromBufferAttribute(posAttr, indices[t]);
    v1.fromBufferAttribute(posAttr, indices[t + 1]);
    v2.fromBufferAttribute(posAttr, indices[t + 2]);
    vol += v0.dot(cr.crossVectors(v1, v2)) / 6;
  }
  if (vol < 0) {
    for (let t = 0; t < indices.length; t += 3) {
      const tmp = indices[t + 1];
      indices[t + 1] = indices[t + 2];
      indices[t + 2] = tmp;
    }
    geo.setIndex(indices);
  }

  const sg = smoothCreased(geo, 38);
  const mesh = new THREE.Mesh(sg, mat);
  mesh.name = name;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

// Profil kanstin chamfer pelabuhan: off=0 di muka bawah menghadap jalan, off=-CURB_W di tepi dalam trotoar
function makeCurbProfile(h) {
  const batter = Math.min(0.045, h * 0.25);
  return [
    [0, 0],
    [-batter, h - 0.025],
    [-batter - 0.022, h],
    [-CURB_W, h],
    [-CURB_W, 0],
    [0, 0],
  ];
}

// Bangun 1 unit kisi tali air / saluran drainase di kaki kanstin (+Z) dengan engsel tutup buka-tutup (joint)
function buildDrainInlet(mats, curbH, isAnimatedGrate) {
  const g = new THREE.Group();
  g.name = 'drainInlet';
  const gw = 0.62;
  const gd = 0.34;
  // Bingkai besi cor dudukan kisi tepat di y = 0..0.032 m di depan muka kanstin
  g.add(nm('drainFrame', at(rbox(gw + 0.08, 0.032, gd + 0.08, mats.darkMetal, BEVEL_PRESET.castIron), 0, 0.016, gd * 0.5)));
  // Kotak saluran cekung di muka kanstin (curb throat)
  g.add(nm('drainCurbMouth', at(rbox(gw - 0.04, Math.min(0.10, curbH * 0.65), 0.08, mats.darkMetal, BEVEL_PRESET.plate), 0, Math.min(0.06, curbH * 0.36), -0.02)));

  // Kisi tutup berengsel di sisi tepi kanstin (z = 0.02) agar bisa dibuka ke atas (0..75°) saat servis!
  const gratePivot = new THREE.Group();
  gratePivot.name = 'drainGratePivot';
  gratePivot.position.set(0, 0.030, 0.02);

  const grateMat = isAnimatedGrate ? mats.darkMetal.clone() : mats.darkMetal;
  if (isAnimatedGrate) grateMat.userData = { noMerge: true };
  // Bingkai keliling kisi + 9 batang kisi baja sejajar
  gratePivot.add(nm('drainGrateRim', at(rbox(gw, 0.018, 0.03, grateMat, { bevel: 0.003, seg: 1 }), 0, 0.009, 0.015)));
  gratePivot.add(nm('drainGrateRim', at(rbox(gw, 0.018, 0.03, grateMat, { bevel: 0.003, seg: 1 }), 0, 0.009, gd - 0.035)));
  for (let i = 0; i < 9; i++) {
    const bx = -gw * 0.45 + (i / 8) * (gw * 0.90);
    gratePivot.add(nm('drainGrateBar', at(rbox(0.026, 0.018, gd - 0.04, grateMat, { bevel: 0.003, seg: 1 }), bx, 0.009, (gd - 0.02) * 0.5)));
  }
  g.add(gratePivot);
  return { group: g, gratePivot: isAnimatedGrate ? gratePivot : null };
}

// Bangun 1 unit lubang tanam pohon (tree pit) berbingkai beton & kisi baja pelindung akar (tree grate)
function buildTreePitUnit(mats, deckH, pitSize = 1.15) {
  const g = new THREE.Group();
  g.name = 'treePit';
  const rimW = 0.08;
  const inner = pitSize - rimW * 2;
  const yTop = deckH + 0.014;
  // 4 sisi bingkai kerb pengeliling lubang pohon
  g.add(nm('treePitRim', at(rbox(pitSize, 0.04, rimW, mats.edging, BEVEL_PRESET.concrete), 0, yTop - 0.01, (pitSize - rimW) * 0.5)));
  g.add(nm('treePitRim', at(rbox(pitSize, 0.04, rimW, mats.edging, BEVEL_PRESET.concrete), 0, yTop - 0.01, -(pitSize - rimW) * 0.5)));
  g.add(nm('treePitRim', at(rbox(rimW, 0.04, inner, mats.edging, BEVEL_PRESET.concrete), (pitSize - rimW) * 0.5, yTop - 0.01, 0)));
  g.add(nm('treePitRim', at(rbox(rimW, 0.04, inner, mats.edging, BEVEL_PRESET.concrete), -(pitSize - rimW) * 0.5, yTop - 0.01, 0)));
  // Media tanah gelap di dalam lubang
  g.add(nm('treePitSoil', at(rbox(inner, 0.02, inner, mats.soil, { bevel: 0.004, seg: 1 }), 0, deckH + 0.004, 0)));
  // Kisi baja pelindung akar (tree grate) menyisakan lubang batang tengah 0,46×0,46 m
  const holeR = 0.24;
  for (const sx of [-1, 1]) {
    g.add(nm('treeGrateRing', at(rbox(0.035, 0.018, holeR * 2 + 0.04, mats.darkMetal, { bevel: 0.003, seg: 1 }), sx * holeR, yTop, 0)));
    g.add(nm('treeGrateRing', at(rbox(holeR * 2 + 0.04, 0.018, 0.035, mats.darkMetal, { bevel: 0.003, seg: 1 }), 0, yTop, sx * holeR)));
  }
  const bars = 4;
  for (let i = 0; i < bars; i++) {
    const off = holeR + 0.06 + (i / (bars - 1)) * (inner * 0.5 - holeR - 0.09);
    for (const s of [-1, 1]) {
      g.add(nm('treeGrateBar', at(rbox(inner - 0.02, 0.014, 0.022, mats.darkMetal, { bevel: 0.002, seg: 1 }), 0, yTop, s * off)));
      g.add(nm('treeGrateBar', at(rbox(0.022, 0.014, inner - 0.02, mats.darkMetal, { bevel: 0.002, seg: 1 }), s * off, yTop, 0)));
    }
  }
  return g;
}

// Bangun 1 unit patok bollard pengaman pejalan kaki (duduk di atas dek trotoar)
function buildPedBollard(mats, yBase) {
  const g = new THREE.Group();
  g.name = 'pedestrianBollard';
  g.add(nm('bollardBase', at(cyl(0.095, 0.10, 0.020, mats.darkMetal), 0, yBase + 0.010, 0)));
  g.add(nm('bollardPost', at(cyl(0.056, 0.058, 0.86, mats.yellow), 0, yBase + 0.44, 0)));
  g.add(nm('bollardStripe', at(cyl(0.059, 0.059, 0.11, mats.darkMetal), 0, yBase + 0.68, 0)));
  g.add(nm('bollardReflect', at(cyl(0.060, 0.060, 0.055, mats.white), 0, yBase + 0.78, 0)));
  g.add(nm('bollardCap', at(cyl(0.046, 0.056, 0.035, mats.darkMetal), 0, yBase + 0.885, 0)));
  return g;
}

// Bangun segmen pagar pengaman pejalan kaki di sepanjang deret titik 2D [{x,z}, ...]
function buildGuardRailAlong(parent, pts, yBase, mats) {
  if (pts.length < 2) return;
  const g = new THREE.Group();
  g.name = 'pedestrianGuardRail';
  const railH = 1.00;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    g.add(nm('guardBase', at(rbox(0.14, 0.020, 0.14, mats.darkMetal, BEVEL_PRESET.plate), p.x, yBase + 0.010, p.z)));
    g.add(nm('guardPost', at(cyl(0.028, 0.028, railH, mats.galv), p.x, yBase + railH * 0.5, p.z)));
    g.add(nm('guardPostCap', at(cyl(0.032, 0.030, 0.024, mats.yellow), p.x, yBase + railH + 0.012, p.z)));
    if (i < pts.length - 1) {
      const q = pts[i + 1];
      g.add(pipeBetween(new THREE.Vector3(p.x, yBase + railH - 0.04, p.z), new THREE.Vector3(q.x, yBase + railH - 0.04, q.z), 0.024, mats.yellow, 'guardTopRail'));
      g.add(pipeBetween(new THREE.Vector3(p.x, yBase + 0.52, p.z), new THREE.Vector3(q.x, yBase + 0.52, q.z), 0.018, mats.galv, 'guardMidRail'));
      g.add(pipeBetween(new THREE.Vector3(p.x, yBase + 0.16, p.z), new THREE.Vector3(q.x, yBase + 0.16, q.z), 0.016, mats.galv, 'guardBotRail'));
      // 3 batang pengisi vertikal antar-tiang
      for (const f of [0.25, 0.50, 0.75]) {
        const bx = THREE.MathUtils.lerp(p.x, q.x, f);
        const bz = THREE.MathUtils.lerp(p.z, q.z, f);
        g.add(nm('guardPicket', at(cyl(0.010, 0.010, 0.78, mats.galv), bx, yBase + 0.55, bz)));
      }
    }
  }
  parent.add(g);
}

// ============================================================================
// BUILDER 4 BENTUK MODUL TROTOAR
// ============================================================================

function buildStraightOrRamp(p, mats, isRamp) {
  const g = new THREE.Group();
  g.name = isRamp ? 'zebraRampSidewalk' : 'straightSidewalk';
  const L = p.length;
  const W = p.width;
  const H = p.curbHeight;
  const deckH = Math.max(0.08, H - 0.012);
  const hw = W * 0.5;
  const hl = L * 0.5;
  const curbZ = hw; // muka depan kanstin menghadap jalan (+Z)
  const deckW = Math.max(0.6, W - CURB_W - 0.08);
  const deckCenterZ = curbZ - CURB_W - deckW * 0.5;
  const backEdgeZ = -hw + 0.04;
  const hasGuiding = p.pavingStyle === 'Beton + Guiding Block';
  let firstGratePivot = null;

  const rampOpenW = isRamp ? Math.min(3.0, L * 0.34) : 0;
  const flareW = isRamp ? Math.min(0.85, (L - rampOpenW) * 0.22) : 0;
  const rampHalf = rampOpenW * 0.5;
  const fullHalf = rampHalf + flareW;

  const addStraightCurbSeg = (x0, x1) => {
    if (x1 - x0 < 0.05) return;
    const pts = [
      { x: x0, z: curbZ, nx: 0, nz: 1, u: 0 },
      { x: x1, z: curbZ, nx: 0, nz: 1, u: x1 - x0 },
    ];
    g.add(sweepProfileAlongPath(pts, makeCurbProfile(H), mats.curb, 'curbBlock'));
  };

  if (!isRamp) {
    addStraightCurbSeg(-hl, hl);
    g.add(nm('sidewalkDeck', at(rbox(L, deckH, deckW, mats.deck, { bevel: 0.008, seg: 1 }), 0, deckH * 0.5, deckCenterZ)));
  } else {
    // Segmen kiri & kanan penuh, + turunan kanstin & dek miring di tengah (dropped curb)
    addStraightCurbSeg(-hl, -fullHalf);
    addStraightCurbSeg(fullHalf, hl);
    // Bibir rendah (0,025 m) di mulut turunan zebra cross
    const lowPts = [
      { x: -rampHalf, z: curbZ, nx: 0, nz: 1, u: 0 },
      { x: rampHalf, z: curbZ, nx: 0, nz: 1, u: rampOpenW },
    ];
    g.add(sweepProfileAlongPath(lowPts, makeCurbProfile(0.030), mats.curb, 'droppedCurb'));
    // Sayap transisi kanstin kiri & kanan (melandai dari H ke 0,030 m)
    for (const sx of [-1, 1]) {
      const xa = sx < 0 ? -fullHalf : rampHalf;
      const xb = sx < 0 ? -rampHalf : fullHalf;
      const ha = sx < 0 ? H : 0.030;
      const hb = sx < 0 ? 0.030 : H;
      const shape = new THREE.Shape();
      shape.moveTo(xa, 0);
      shape.lineTo(xb, 0);
      shape.lineTo(xb, hb);
      shape.lineTo(xa, ha);
      shape.closePath();
      const geo = smoothCreased(new THREE.ExtrudeGeometry(shape, { depth: CURB_W, bevelEnabled: false }));
      geo.translate(0, 0, curbZ - CURB_W);
      const wing = nm('curbRampFlare', new THREE.Mesh(geo, mats.curb));
      wing.castShadow = true;
      wing.receiveShadow = true;
      g.add(wing);
    }
    // Dek trotoar penuh kiri & kanan + jalur belakang menerus + lantai ramp landai di tengah!
    const sideLen = hl - fullHalf;
    if (sideLen > 0.05) {
      for (const sx of [-1, 1]) {
        g.add(nm('sidewalkDeck', at(rbox(sideLen, deckH, deckW, mats.deck, { bevel: 0.008, seg: 1 }), sx * (fullHalf + sideLen * 0.5), deckH * 0.5, deckCenterZ)));
      }
    }
    const rampDepth = Math.min(1.15, deckW * 0.62);
    const backStripW = Math.max(0.35, deckW - rampDepth);
    g.add(nm('sidewalkDeck', at(rbox(fullHalf * 2 + 0.04, deckH, backStripW, mats.deck, { bevel: 0.006, seg: 1 }), 0, deckH * 0.5, backEdgeZ + 0.04 + backStripW * 0.5)));

    // Baji ramp landai dari deckH (belakang) turun ke 0,028 m (bibir kanstin)
    const rShape = new THREE.Shape();
    const zBack = curbZ - CURB_W - rampDepth;
    const zFront = curbZ - CURB_W;
    rShape.moveTo(zBack, 0);
    rShape.lineTo(zFront, 0);
    rShape.lineTo(zFront, 0.028);
    rShape.lineTo(zBack, deckH);
    rShape.closePath();
    const rGeo = smoothCreased(new THREE.ExtrudeGeometry(rShape, { depth: fullHalf * 2, bevelEnabled: false }));
    rGeo.translate(0, 0, -fullHalf);
    rGeo.rotateY(Math.PI * 0.5); // sumbu shape X → -Z, extrude Z → +X; balik agar zFront di +Z
    const rGeoFix = smoothCreased(new THREE.ExtrudeGeometry(rShape, { depth: fullHalf * 2, bevelEnabled: false }));
    rGeoFix.translate(0, 0, -fullHalf);
    rGeoFix.rotateY(-Math.PI * 0.5); // (x, y, z) -> (-z, y, x): shape X -> +Z, extrude Z -> -X!
    rGeo.dispose();
    const rampMesh = nm('zebraRampSlope', new THREE.Mesh(rGeoFix, mats.deck));
    rampMesh.castShadow = true;
    rampMesh.receiveShadow = true;
    g.add(rampMesh);

    // Panel ubin kuning peringatan (tactile dot warning pad) miring mengikuti ramp di mulut zebra cross!
    const slopeAng = Math.atan2(deckH - 0.028, rampDepth);
    const padD = Math.min(0.56, rampDepth * 0.52);
    const padZ = zFront - padD * 0.55;
    const padY = 0.028 + ((zFront - padZ) / rampDepth) * (deckH - 0.028) + 0.006;
    const dotPad = nm('tactileWarningPad', at(rbox(rampOpenW - 0.16, 0.010, padD, mats.tactileDot, { bevel: 0.002, seg: 1 }), 0, padY, padZ));
    dotPad.rotation.x = slopeAng;
    g.add(dotPad);
  }

  // Bibir penahan beton belakang (-Z)
  g.add(nm('backEdging', at(rbox(L, deckH + 0.006, 0.08, mats.edging, BEVEL_PRESET.concrete), 0, (deckH + 0.006) * 0.5, backEdgeZ)));

  // Guiding block kuning sepanjang trotoar (geser ke jalur bebas -Z saat ada lubang pohon atau ramp!)
  if (hasGuiding) {
    const gz = (isRamp || (p.treePit && deckW >= 1.25)) ? backEdgeZ + 0.36 : deckCenterZ;
    g.add(nm('guidingBlock', at(rbox(L - 0.24, 0.010, 0.30, mats.tactileLine, { bevel: 0.002, seg: 1 }), 0, deckH + 0.005, gz)));
  }

  // Lubang tanam pohon (tree pit) bila aktif & lebar cukup
  if (p.treePit && deckW >= 1.25) {
    const pitSize = Math.min(1.15, deckW * 0.62);
    const pitZ = curbZ - CURB_W - pitSize * 0.5 - 0.14;
    const xs = isRamp
      ? (hl - fullHalf > pitSize + 0.6 ? [-(fullHalf + hl) * 0.5, (fullHalf + hl) * 0.5] : [])
      : (L >= 11 ? [-L * 0.28, L * 0.28] : [0]);
    for (const px of xs) {
      const pit = buildTreePitUnit(mats, deckH, pitSize);
      pit.position.set(px, 0, pitZ);
      g.add(pit);
    }
  }

  // Kisi tali air drainase di kaki kanstin sisi jalan (+Z)
  if (p.drainInlet) {
    const drainXs = isRamp
      ? (hl - fullHalf > 1.2 ? [-(fullHalf + 0.85), fullHalf + 0.85] : [])
      : (L >= 10 ? [-L * 0.30, L * 0.30] : [0]);
    for (let i = 0; i < drainXs.length; i++) {
      const d = buildDrainInlet(mats, H, i === 0);
      d.group.position.set(drainXs[i], 0, curbZ);
      g.add(d.group);
      if (d.gratePivot) firstGratePivot = d.gratePivot;
    }
  }

  // Pagar pejalan kaki / Patok Bollard di tepi dalam kanstin (terputus otomatis di area ramp!)
  if (p.guardType !== 'Tanpa') {
    const gz = curbZ - CURB_W - 0.16;
    const spans = isRamp
      ? [[-hl + 0.35, -fullHalf - 0.15], [fullHalf + 0.15, hl - 0.35]]
      : [[-hl + 0.35, hl - 0.35]];
    for (const [x0, x1] of spans) {
      if (x1 - x0 < 0.4) continue;
      const steps = Math.max(1, Math.round((x1 - x0) / 1.9));
      const pts = [];
      for (let i = 0; i <= steps; i++) {
        pts.push({ x: THREE.MathUtils.lerp(x0, x1, i / steps), z: gz });
      }
      if (p.guardType === 'Pagar Pejalan Kaki') {
        buildGuardRailAlong(g, pts, deckH, mats);
      } else {
        for (const pt of pts) g.add(at(buildPedBollard(mats, deckH), pt.x, 0, pt.z));
      }
    }
  }

  return { group: g, firstGratePivot, endLeft: [-hl, 0, 0], endRight: [hl, 0, 0] };
}

function buildCorner90(p, mats) {
  const g = new THREE.Group();
  g.name = 'corner90Sidewalk';
  const W = p.width;
  const H = p.curbHeight;
  const deckH = Math.max(0.08, H - 0.012);
  const R = Math.max(2.2, Math.min(4.8, p.length * 0.28)); // jari-jari dalam kanstin di sudut tikungan
  const tail = Math.max(1.8, (p.length - R * 1.57) * 0.42);
  const arcN = Math.max(16, Math.ceil(arcSeg(R + W) / 4));
  let firstGratePivot = null;

  // Bangun lintasan tepi kanstin (sisi jalan): ekor horizontal → busur 90° → ekor tegak
  // Pusat busur di (0, 0), jalan di sisi kuadran (+X, +Z), trotoar di luar busur
  const pts = [];
  let uAcc = 0;
  const pushPt = (x, z, nx, nz) => {
    if (pts.length > 0) {
      const prev = pts[pts.length - 1];
      uAcc += Math.hypot(x - prev.x, z - prev.z);
    }
    pts.push({ x, z, nx, nz, u: uAcc });
  };

  // Ekor 1: sepanjang X dari x = -tail ke x = 0, menghadap +Z (jalan di +Z)
  pushPt(-tail, R, 0, 1);
  for (let i = 0; i <= arcN; i++) {
    const a = Math.PI * 0.5 - (i / arcN) * (Math.PI * 0.5); // 90° → 0°
    pushPt(Math.cos(a) * R, Math.sin(a) * R, Math.cos(a), Math.sin(a));
  }
  // Ekor 2: sepanjang Z dari z = 0 ke z = -tail, menghadap +X (jalan di +X)
  pushPt(R, -tail, 1, 0);

  // Offset posisi agar pusat aset dekat (0, 0)
  const offX = -R * 0.32;
  const offZ = -R * 0.32;
  for (const pt of pts) { pt.x += offX; pt.z += offZ; }

  // 1. Kanstin melengkung 90° + ekor lurus (belang hitam-putih mulus mengikuti busur!)
  g.add(sweepProfileAlongPath(pts, makeCurbProfile(H), mats.curb, 'curbCorner'));

  // 2. Dek trotoar melengkung konsentris di belakang kanstin (off dari -CURB_W sampai -W)
  const deckProf = [
    [-CURB_W, 0], [-CURB_W, deckH], [-W + 0.08, deckH], [-W + 0.08, 0], [-CURB_W, 0],
  ];
  g.add(sweepProfileAlongPath(pts, deckProf, mats.deck, 'sidewalkDeckCorner', { uvScaleU: 1.4 }));

  // 3. Bibir belakang beton melengkung konsentris
  const backProf = [
    [-W + 0.08, 0], [-W + 0.08, deckH + 0.006], [-W, deckH + 0.006], [-W, 0], [-W + 0.08, 0],
  ];
  g.add(sweepProfileAlongPath(pts, backProf, mats.edging, 'backEdgingCorner', { uvScaleU: 1.4 }));

  // 4. Guiding block melengkung mengikuti tikungan
  if (p.pavingStyle === 'Beton + Guiding Block') {
    const midOff = -(CURB_W + (W - CURB_W) * 0.5);
    const gProf = [
      [midOff + 0.15, deckH], [midOff + 0.15, deckH + 0.010],
      [midOff - 0.15, deckH + 0.010], [midOff - 0.15, deckH], [midOff + 0.15, deckH],
    ];
    g.add(sweepProfileAlongPath(pts, gProf, mats.tactileLine, 'guidingBlockCorner', { uvScaleU: 0.35 }));
  }

  // 5. Kisi tali air di kedua ekor lurus
  if (p.drainInlet) {
    const d1 = buildDrainInlet(mats, H, true);
    d1.group.position.set(offX - tail * 0.5, 0, offZ + R);
    g.add(d1.group);
    firstGratePivot = d1.gratePivot;

    const d2 = buildDrainInlet(mats, H, false);
    d2.group.position.set(offX + R, 0, offZ - tail * 0.5);
    d2.group.rotation.y = Math.PI * 0.5;
    g.add(d2.group);
  }

  // 6. Pagar / Bollard mengikuti lengkung sudut
  if (p.guardType !== 'Tanpa') {
    const gPts = [];
    const totalU = pts[pts.length - 1].u;
    const count = Math.max(4, Math.round(totalU / 1.8));
    const gOff = -(CURB_W + 0.16);
    for (let k = 0; k <= count; k++) {
      const targetU = (k / count) * totalU;
      let chosen = pts[0];
      for (let i = 0; i < pts.length - 1; i++) {
        if (targetU >= pts[i].u && targetU <= pts[i + 1].u + 1e-5) {
          const f = (targetU - pts[i].u) / Math.max(1e-5, pts[i + 1].u - pts[i].u);
          const nx = THREE.MathUtils.lerp(pts[i].nx, pts[i + 1].nx, f);
          const nz = THREE.MathUtils.lerp(pts[i].nz, pts[i + 1].nz, f);
          const nl = Math.hypot(nx, nz) || 1;
          chosen = {
            x: THREE.MathUtils.lerp(pts[i].x, pts[i + 1].x, f) + (nx / nl) * gOff,
            z: THREE.MathUtils.lerp(pts[i].z, pts[i + 1].z, f) + (nz / nl) * gOff,
          };
          break;
        }
      }
      gPts.push(chosen);
    }
    if (p.guardType === 'Pagar Pejalan Kaki') buildGuardRailAlong(g, gPts, deckH, mats);
    else for (const gp of gPts) g.add(at(buildPedBollard(mats, deckH), gp.x, 0, gp.z));
  }

  return {
    group: g,
    firstGratePivot,
    endLeft: [offX - tail, 0, offZ + R - W * 0.5],
    endRight: [offX + R - W * 0.5, 0, offZ - tail],
  };
}

function buildMedianIsland(p, mats) {
  const g = new THREE.Group();
  g.name = 'medianIslandSidewalk';
  const W = Math.max(1.4, p.width);
  const L = Math.max(W + 2.0, p.length);
  const H = p.curbHeight;
  const deckH = Math.max(0.08, H - 0.012);
  const R = W * 0.5;
  const straightHalf = (L - W) * 0.5;
  const segHalf = Math.max(16, Math.ceil(arcSeg(R) / 2));
  let firstGratePivot = null;

  // Lintasan tertutup kapsul (stadium) keliling 360° dengan normal menunjuk keluar ke jalan
  const pts = [];
  let uAcc = 0;
  const pushPt = (x, z, nx, nz) => {
    if (pts.length > 0) uAcc += Math.hypot(x - pts[pts.length - 1].x, z - pts[pts.length - 1].z);
    pts.push({ x, z, nx, nz, u: uAcc });
  };
  // Busur kanan (+X): dari -90° (-Z) ke +90° (+Z)
  for (let i = 0; i <= segHalf; i++) {
    const a = -Math.PI * 0.5 + (i / segHalf) * Math.PI;
    pushPt(straightHalf + Math.cos(a) * R, Math.sin(a) * R, Math.cos(a), Math.sin(a));
  }
  // Busur kiri (-X): dari +90° (+Z) ke +270° (-Z)
  for (let i = 0; i <= segHalf; i++) {
    const a = Math.PI * 0.5 + (i / segHalf) * Math.PI;
    pushPt(-straightHalf + Math.cos(a) * R, Math.sin(a) * R, Math.cos(a), Math.sin(a));
  }
  // Tutup kembali ke titik awal
  pushPt(pts[0].x, pts[0].z, pts[0].nx, pts[0].nz);

  // 1. Kanstin keliling penuh 360°
  g.add(sweepProfileAlongPath(pts, makeCurbProfile(H), mats.curb, 'medianCurbRing', { closedLoop: true }));

  // 2. Dek isi pulau median (extrude bentuk stadium dalam kanstin)
  const innerR = Math.max(0.25, R - CURB_W + 0.01);
  const s = new THREE.Shape();
  s.absarc(straightHalf, 0, innerR, -Math.PI * 0.5, Math.PI * 0.5, false);
  s.absarc(-straightHalf, 0, innerR, Math.PI * 0.5, Math.PI * 1.5, false);
  s.closePath();
  const deckGeo = smoothCreased(new THREE.ExtrudeGeometry(s, { depth: deckH, bevelEnabled: false, curveSegments: segHalf }));
  deckGeo.rotateX(-Math.PI * 0.5);
  const deckMesh = nm('medianDeck', new THREE.Mesh(deckGeo, mats.deck));
  deckMesh.castShadow = true;
  deckMesh.receiveShadow = true;
  g.add(deckMesh);

  // 3. Bak taman median memanjang di tengah bila treePit aktif
  if (p.treePit && L - W > 1.8 && innerR >= 0.48) {
    const boxL = Math.max(1.4, (L - W) * 0.78);
    const boxW = Math.min(innerR * 1.35, 1.20);
    const wallT = 0.09;
    const rimH = 0.08;
    g.add(nm('medianPlanterRim', at(rbox(boxL, rimH, wallT, mats.edging, BEVEL_PRESET.concrete), 0, deckH + rimH * 0.5, (boxW - wallT) * 0.5)));
    g.add(nm('medianPlanterRim', at(rbox(boxL, rimH, wallT, mats.edging, BEVEL_PRESET.concrete), 0, deckH + rimH * 0.5, -(boxW - wallT) * 0.5)));
    g.add(nm('medianPlanterRim', at(rbox(wallT, rimH, boxW - wallT * 2, mats.edging, BEVEL_PRESET.concrete), (boxL - wallT) * 0.5, deckH + rimH * 0.5, 0)));
    g.add(nm('medianPlanterRim', at(rbox(wallT, rimH, boxW - wallT * 2, mats.edging, BEVEL_PRESET.concrete), -(boxL - wallT) * 0.5, deckH + rimH * 0.5, 0)));
    g.add(nm('medianSoilBed', at(rbox(boxL - wallT * 1.8, 0.04, boxW - wallT * 1.8, mats.soil, { bevel: 0.005, seg: 1 }), 0, deckH + 0.025, 0)));
  }

  // 4. Guiding block memanjang di tengah bila diminta (saat tidak ada bak taman tengah)
  if (p.pavingStyle === 'Beton + Guiding Block' && !p.treePit) {
    g.add(nm('guidingBlock', at(rbox(L - W * 0.7, 0.010, 0.30, mats.tactileLine, { bevel: 0.002, seg: 1 }), 0, deckH + 0.005, 0)));
  }

  // 5. Kisi tali air di sisi depan (+Z) & belakang (-Z) bagian lurus
  if (p.drainInlet && straightHalf > 0.8) {
    const d1 = buildDrainInlet(mats, H, true);
    d1.group.position.set(0, 0, R);
    g.add(d1.group);
    firstGratePivot = d1.gratePivot;

    const d2 = buildDrainInlet(mats, H, false);
    d2.group.position.set(0, 0, -R);
    d2.group.rotation.y = Math.PI;
    g.add(d2.group);
  }

  // 6. Bollard / Pagar di ujung hidung median (melindungi lampu/pohon dari serempetan truk)
  if (p.guardType !== 'Tanpa') {
    for (const sx of [-1, 1]) {
      g.add(at(buildPedBollard(mats, deckH), sx * (straightHalf + innerR * 0.45), 0, 0));
    }
    if (p.guardType === 'Pagar Pejalan Kaki' && straightHalf > 1.0) {
      const steps = Math.max(2, Math.round((straightHalf * 2) / 2.0));
      for (const sz of [-1, 1]) {
        const rPts = [];
        for (let i = 0; i <= steps; i++) {
          rPts.push({ x: THREE.MathUtils.lerp(-straightHalf, straightHalf, i / steps), z: sz * (R - CURB_W - 0.14) });
        }
        buildGuardRailAlong(g, rPts, deckH, mats);
      }
    }
  }

  return { group: g, firstGratePivot, endLeft: [-L * 0.5, 0, 0], endRight: [L * 0.5, 0, 0] };
}

// Potongan jalan aspal + marka 2 lajur searah (standar 8,8 m = 2 × 4,4 m) + zebra cross opsional di Viewer SW
function buildRoadContext(p) {
  const g = new THREE.Group();
  g.name = 'roadContext';
  const asphaltMat = new THREE.MeshStandardMaterial({ color: 0x5b6067, roughness: 0.90, metalness: 0.0 });
  const markMat = new THREE.MeshStandardMaterial({ color: 0xc5c9cd, roughness: 0.90, metalness: 0.0, transparent: true, opacity: 0.74, depthWrite: false });
  const L = p.length;
  const W = p.width;
  const laneW = 4.4;
  const roadW = laneW * 2; // 8,8 m = 2 lajur searah pelabuhan
  const addStrip = (name, w, d, x, z, mat, y = 0.004) => {
    const m = nm(name, new THREE.Mesh(new THREE.BoxGeometry(w, 0.006, d), mat));
    m.position.set(x, y, z);
    m.receiveShadow = true;
    g.add(m);
  };

  if (p.shape === 'Pulau Median (Ujung Bulat)') {
    const spanX = L + 4.0;
    const spanZ = W + laneW * 2;
    addStrip('roadAsphalt', spanX, spanZ, 0, 0, asphaltMat, 0.003);
    for (const sz of [-1, 1]) {
      addStrip('roadEdgeLine', spanX - 0.6, 0.16, 0, sz * (W * 0.5 + 0.34), markMat, 0.008);
      addStrip('roadEdgeLine', spanX - 0.6, 0.16, 0, sz * (W * 0.5 + laneW - 0.34), markMat, 0.008);
    }
  } else if (p.shape === 'Tikungan 90° (Fillet)') {
    const R = Math.max(2.2, Math.min(4.8, L * 0.28));
    const tail = Math.max(1.8, (L - R * 1.57) * 0.42);
    const offX = -R * 0.32;
    const offZ = -R * 0.32;
    const span = R + tail + laneW + 1.5;
    addStrip('roadAsphalt', span, span, offX + (R + laneW - tail) * 0.5, offZ + (R + laneW - tail) * 0.5, asphaltMat, 0.003);
    addStrip('roadEdgeLine', tail + 0.6, 0.16, offX - tail * 0.5, offZ + R + 0.34, markMat, 0.008);
    addStrip('roadEdgeLine', 0.16, tail + 0.6, offX + R + 0.34, offZ - tail * 0.5, markMat, 0.008);
  } else {
    const curbZ = W * 0.5;
    const roadZ = curbZ + roadW * 0.5;
    addStrip('roadAsphalt', L + 1.2, roadW, 0, roadZ, asphaltMat, 0.003);
    // Garis tepi putih kiri (+0,34 m dari kanstin) & kanan (+8,46 m)
    addStrip('roadEdgeLine', L + 0.8, 0.16, 0, curbZ + 0.34, markMat, 0.008);
    addStrip('roadEdgeLine', L + 0.8, 0.16, 0, curbZ + roadW - 0.34, markMat, 0.008);
    // Garis putih putus-putus pembagi 2 lajur searah di tengah (+4,4 m)
    const dashStep = 5.0;
    const nDash = Math.max(1, Math.floor(L / dashStep));
    for (let i = 0; i < nDash; i++) {
      const dx = -L * 0.5 + (i + 0.5) * (L / nDash);
      if (p.shape === 'Turunan Zebra Cross (Ramp)' && Math.abs(dx) < 2.2) continue;
      addStrip('roadLaneDivider', 2.4, 0.14, dx, curbZ + laneW, markMat, 0.008);
    }
    // Zebra cross di depan turunan ramp!
    if (p.shape === 'Turunan Zebra Cross (Ramp)') {
      const nBar = 8;
      for (let i = 0; i < nBar; i++) {
        const bz = curbZ + 0.75 + i * ((roadW - 1.5) / (nBar - 1));
        addStrip('roadZebraStripe', 2.8, 0.48, 0, bz, markMat, 0.009);
      }
    }
  }
  return g;
}

export default {
  id: 'sidewalk',
  code: 'SW',
  icon: 'walk',
  label: 'Trotoar & Kanstin Jalan',
  presets: {
    'Trotoar Lurus Pelabuhan (Belang H-P)': {
      shape: 'Lurus', length: 12, width: 1.8, curbHeight: 0.16,
      curbStyle: 'Belang Hitam-Putih', pavingStyle: 'Beton Nat',
      drainInlet: true, treePit: false, guardType: 'Patok Bollard',
    },
    'Trotoar Kantor + Guiding Block & Pohon': {
      shape: 'Lurus', length: 14, width: 2.5, curbHeight: 0.16,
      curbStyle: 'Belang Hitam-Putih', pavingStyle: 'Beton + Guiding Block',
      drainInlet: true, treePit: true, guardType: 'Tanpa',
    },
    'Tikungan 90° + Pagar Pejalan Kaki': {
      shape: 'Tikungan 90° (Fillet)', length: 10, width: 2.0, curbHeight: 0.16,
      curbStyle: 'Belang Kuning-Hitam', pavingStyle: 'Paving Blok',
      drainInlet: true, treePit: false, guardType: 'Pagar Pejalan Kaki',
    },
    'Pulau Median Boulevard + Taman': {
      shape: 'Pulau Median (Ujung Bulat)', length: 14, width: 2.2, curbHeight: 0.17,
      curbStyle: 'Belang Hitam-Putih', pavingStyle: 'Paving Blok',
      drainInlet: true, treePit: true, guardType: 'Patok Bollard',
    },
    'Turunan Zebra Cross (Ramp + Tactile)': {
      shape: 'Turunan Zebra Cross (Ramp)', length: 12, width: 2.2, curbHeight: 0.16,
      curbStyle: 'Belang Hitam-Putih', pavingStyle: 'Beton + Guiding Block',
      drainInlet: true, treePit: false, guardType: 'Patok Bollard',
    },
    'Trotoar Polos Ringkas': {
      shape: 'Lurus', length: 8, width: 1.6, curbHeight: 0.15,
      curbStyle: 'Beton Polos', pavingStyle: 'Beton Nat',
      drainInlet: false, treePit: false, guardType: 'Tanpa',
    },
  },
  params: {
    shape:       { label: 'Bentuk modul', value: 'Lurus', options: SHAPES },
    length:      { label: 'Panjang (m)', value: 12, min: 4, max: 28, step: 1 },
    width:       { label: 'Lebar trotoar (m)', value: 1.8, min: 1.2, max: 3.5, step: 0.1 },
    curbHeight:  { label: 'Tinggi kanstin (m)', value: 0.16, min: 0.12, max: 0.22, step: 0.01 },
    curbStyle:   { label: 'Gaya kanstin', value: 'Belang Hitam-Putih', options: CURB_STYLES },
    pavingStyle: { label: 'Permukaan dek', value: 'Beton Nat', options: PAVING_STYLES },
    drainInlet:  { label: 'Kisi tali air drainase', value: true },
    treePit:         { label: 'Lubang pohon / taman', value: false },
    guardType:       { label: 'Pengaman pejalan kaki', value: 'Patok Bollard', options: GUARD_TYPES },
    showRoadContext: { label: 'Potongan jalan + marka', value: false },
  },
  labels: {
    sidewalk: 'Trotoar & Kanstin Jalan',
    curbBlock: 'Kanstin Chamfer',
    curbCorner: 'Kanstin Tikungan 90°',
    medianCurbRing: 'Kanstin Keliling Median',
    droppedCurb: 'Bibir Kanstin Turunan',
    curbRampFlare: 'Sayap Transisi Kanstin',
    sidewalkDeck: 'Dek Permukaan Trotoar',
    sidewalkDeckCorner: 'Dek Trotoar Tikungan',
    medianDeck: 'Dek Pulau Median',
    zebraRampSlope: 'Bidang Landai Zebra Cross',
    backEdging: 'Bibir Beton Belakang',
    guidingBlock: 'Ubin Pemandu Kuning',
    tactileWarningPad: 'Ubin Peringatan Ramp',
    drainInlet: 'Kisi Tali Air Drainase',
    drainGratePivot: 'Tutup Kisi Drainase',
    treePit: 'Lubang Tanam Pohon',
    treeGrateBar: 'Kisi Pelindung Akar',
    medianPlanterRim: 'Bibir Bak Taman Median',
    medianSoilBed: 'Media Tanah Taman',
    pedestrianBollard: 'Patok Bollard Trotoar',
    pedestrianGuardRail: 'Pagar Pejalan Kaki',
    roadAsphalt: 'Potongan Aspal 2 Lajur',
    roadEdgeLine: 'Garis Tepi Jalan',
    roadLaneDivider: 'Marka Pembagi 2 Lajur',
    roadZebraStripe: 'Marka Zebra Cross',
  },

  create(p) {
    const a = new Asset('sidewalk');
    const R = a.root;

    const clean = {
      shape: SHAPES.includes(p.shape) ? p.shape : 'Lurus',
      length: THREE.MathUtils.clamp(Number(p.length) || 12, 4, 28),
      width: THREE.MathUtils.clamp(Number(p.width) || 1.8, 1.2, 3.5),
      curbHeight: THREE.MathUtils.clamp(Number(p.curbHeight) || 0.16, 0.12, 0.22),
      curbStyle: CURB_STYLES.includes(p.curbStyle) ? p.curbStyle : 'Belang Hitam-Putih',
      pavingStyle: PAVING_STYLES.includes(p.pavingStyle) ? p.pavingStyle : 'Beton Nat',
      drainInlet: Boolean(p.drainInlet),
      treePit: Boolean(p.treePit),
      guardType: GUARD_TYPES.includes(p.guardType) ? p.guardType : 'Tanpa',
      showRoadContext: Boolean(p.showRoadContext),
    };

    const mats = getSidewalkMaterials(clean.curbStyle, clean.pavingStyle);
    let built;
    if (clean.shape === 'Tikungan 90° (Fillet)') built = buildCorner90(clean, mats);
    else if (clean.shape === 'Pulau Median (Ujung Bulat)') built = buildMedianIsland(clean, mats);
    else built = buildStraightOrRamp(clean, mats, clean.shape === 'Turunan Zebra Cross (Ramp)');

    R.add(built.group);
    if (clean.showRoadContext) R.add(buildRoadContext(clean));
    mergeStaticByMaterial(built.group, 'sidewalk', { recursive: true });
    shadowAll(R);

    const grate = built.firstGratePivot;
    a.addJoint('drainGrateOpen', {
      label: 'Buka kisi drainase',
      type: 'fn',
      min: 0,
      max: 75,
      value: 0,
      unit: '°',
      apply: (v) => {
        if (grate) grate.rotation.x = -v * DEG;
      },
      pivots: grate ? [{ obj: grate, axis: 'x', sign: -1 }] : [],
    });

    a.addSocket('groundBase', R, 0, 0, 0, { type: 'ground_mount' });
    a.addSocket('endLeft', R, built.endLeft[0], built.endLeft[1], built.endLeft[2], { type: 'ground_mount' });
    a.addSocket('endRight', R, built.endRight[0], built.endRight[1], built.endRight[2], { type: 'ground_mount' });

    a.demoDuration = 5.0;
    a.demo = (t) => {
      const open = smooth(seg(t, 0.15, 0.45)) - smooth(seg(t, 0.65, 0.90));
      a.set('drainGrateOpen', open * 70);
    };

    return a;
  },
};
