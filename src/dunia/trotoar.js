// Sistem Trotoar & Kanstin Chamfer Dunia Terminal Curah Kering (standar aset SW).
// Seluruh segmen lurus, 36 belokan fillet persimpangan, sudut siku miter 45°, & lengkung jalan
// yang bertemu otomatis disatukan (stitched) menjadi rantai kontinu tunggal agar 0 celah,
// 0 tutup internal, 0 lompatan lebar, 0 tumpang tindih sudut, dan belang kanstin mengalir mulus.
import * as THREE from 'three';

const CURB_W = 0.22;
const CURB_H = 0.16;
const SIDEWALK_H = 0.145;
const EDGING_W = 0.08;
const SW_STD = 1.70; // lebar standar seragam di seluruh jaringan internal agar 0 lompatan sambungan
const RAMP_LEN = 1.30; // panjang landai alami di setiap ujung putus trotoar (kemiringan ~1:7)
const RAMP_STEPS = 4;  // subdivisi transisi kurva lembut di pangkal atas & kaki landai
const Y_BOTTOM = -0.055; // turun menapak penuh hingga pelat beton daratan Y_DECK (Y_ROAD - 0,055)
const Y_TIP = -0.043;    // bibir tipis 1,2 cm di atas Y_DECK pada ujung landai (anti-patah & anti-degenerate)

// Profil kanstin chamfer standar SW: off=0 di muka bawah tepi aspal, off=+CURB_W di sisi trotoar
const CURB_PROFILE = [
  [0, 0],
  [0.04, CURB_H - 0.025],
  [0.062, CURB_H],
  [CURB_W, CURB_H],
  [CURB_W, 0],
  [0, 0],
];

// Samakan arah segmen & gabungkan semua segmen yang ujungnya bertemu (dist <= 0,35 m & normal searah)
// menjadi rantai poliline tunggal kontinu (otomatis mendeteksi loop tertutup 360°!).
function stitchSegmentsToChains(rawSegments) {
  // Normalisasi tiap segmen menjadi array titik {x, z, nx, nz} + properti swWidth
  const segs = rawSegments.map((s) => ({
    pts: s.pts.map((p) => ({ x: p.x, z: p.z, nx: p.nx, nz: p.nz })),
    swWidth: s.swWidth,
    withDrains: Boolean(s.withDrains),
    drainSpans: s.withDrains && s.pts.length === 2 ? [{ a: s.pts[0], b: s.pts[1] }] : [],
  }));

  const dist2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const dotN = (a, b) => a.nx * b.nx + a.nz * b.nz;
  const TOL = 0.35;
  const MITER_TOL = 0.10;
  const MIN_DOT = 0.85;

  // Hitung tangan/orientasi segmen (positif/negatif) dari 2 titik berurutan
  const handedness = (from, to, refN) => {
    const tx = to.x - from.x;
    const tz = to.z - from.z;
    return Math.sign(tx * refN.nz - tz * refN.nx);
  };

  // Hitung vektor miter eksak agar offset off * m tepat menyinggung kedua sisi tanpa celah/tumpang tindih
  const makeMiterPt = (a, b) => {
    const d = dotN(a, b);
    const denom = Math.max(0.5, 1 + d);
    return {
      x: (a.x + b.x) * 0.5,
      z: (a.z + b.z) * 0.5,
      nx: (a.nx + b.nx) / denom,
      nz: (a.nz + b.nz) / denom,
    };
  };

  // Cek apakah ujung `aEnd` (setelah `aPrev`) bisa menyambung mulus/miter ke `bStart` (menuju `bNext`)
  const canConnect = (aPrev, aEnd, bStart, bNext) => {
    const d = dist2(aEnd, bStart);
    const dn = dotN(aEnd, bStart);
    if (d <= TOL && dn >= MIN_DOT) return true;
    if (d <= MITER_TOL && Math.abs(dn) < 0.15) {
      const hA = handedness(aPrev, aEnd, aEnd);
      const hB = handedness(bStart, bNext, bStart);
      return hA !== 0 && hA === hB;
    }
    return false;
  };

  // Gabung iteratif hingga tidak ada lagi ujung yang bertemu (tangen maupun sudut siku miter)
  let merged = true;
  while (merged) {
    merged = false;
    for (let i = 0; i < segs.length && !merged; i++) {
      const A = segs[i];
      const a0 = A.pts[0], a1 = A.pts[1];
      const aPrev = A.pts[A.pts.length - 2], aEnd = A.pts[A.pts.length - 1];

      for (let j = i + 1; j < segs.length; j++) {
        const B = segs[j];
        if (Math.abs(A.swWidth - B.swWidth) > 0.05) continue;
        const b0 = B.pts[0], b1 = B.pts[1];
        const bPrev = B.pts[B.pts.length - 2], bEnd = B.pts[B.pts.length - 1];

        let joinedPts = null;
        if (canConnect(aPrev, aEnd, b0, b1)) {
          joinedPts = [...A.pts.slice(0, -1), makeMiterPt(aEnd, b0), ...B.pts.slice(1)];
        } else if (canConnect(aPrev, aEnd, bEnd, bPrev)) {
          joinedPts = [...A.pts.slice(0, -1), makeMiterPt(aEnd, bEnd), ...B.pts.slice(0, -1).reverse()];
        } else if (canConnect(bPrev, bEnd, a0, a1)) {
          joinedPts = [...B.pts.slice(0, -1), makeMiterPt(bEnd, a0), ...A.pts.slice(1)];
        } else if (canConnect(b1, b0, a0, a1)) {
          joinedPts = [...B.pts.slice(1).reverse(), makeMiterPt(b0, a0), ...A.pts.slice(1)];
        }

        if (joinedPts) {
          A.pts = joinedPts;
          A.drainSpans.push(...B.drainSpans);
          segs.splice(j, 1);
          merged = true;
          break;
        }
      }
    }
  }

  // Hitung jarak kumulatif u, deteksi loop tertutup (tangen maupun sudut siku miter), & bersihkan titik ganda
  return segs.map((s) => {
    const clean = [s.pts[0]];
    for (let i = 1; i < s.pts.length; i++) {
      const prev = clean[clean.length - 1];
      const cur = s.pts[i];
      if (dist2(prev, cur) < 0.02) {
        const m = makeMiterPt(prev, cur);
        prev.nx = m.nx;
        prev.nz = m.nz;
      } else {
        clean.push({ ...cur });
      }
    }

    const first = clean[0];
    const last = clean[clean.length - 1];
    const closedLoop = clean.length >= 4 && canConnect(clean[clean.length - 2], last, first, clean[1]);
    if (closedLoop) {
      const m = makeMiterPt(last, first);
      first.x = m.x;
      first.z = m.z;
      first.nx = m.nx;
      first.nz = m.nz;
      clean[clean.length - 1] = { x: m.x, z: m.z, nx: m.nx, nz: m.nz };
    }

    let u = 0;
    clean[0].u = 0;
    for (let i = 1; i < clean.length; i++) {
      u += dist2(clean[i - 1], clean[i]);
      clean[i].u = u;
    }

    return { pts: clean, swWidth: s.swWidth, closedLoop, drainSpans: s.drainSpans };
  });
}

// Sisipkan titik transisi landai halus di kedua ujung rantai terbuka (!closedLoop) tanpa menambah panjang keluar.
function prepareRampedPts(pts, closedLoop) {
  if (closedLoop || pts.length < 2) return pts.map((p) => ({ ...p, ramp: 1 }));
  const totalU = pts[pts.length - 1].u;
  if (totalU < 0.4) return pts.map((p) => ({ ...p, ramp: 1 }));

  const rampLen = Math.min(RAMP_LEN, totalU * 0.35);
  const targets = [];
  for (let k = 1; k <= RAMP_STEPS; k++) {
    const d = (rampLen * k) / RAMP_STEPS;
    targets.push(d, totalU - d);
  }

  const allU = pts.map((p) => p.u);
  for (const tu of targets) {
    if (tu > 0.03 && tu < totalU - 0.03 && !allU.some((u) => Math.abs(u - tu) < 0.03)) {
      allU.push(tu);
    }
  }
  allU.sort((a, b) => a - b);

  let seg = 0;
  return allU.map((u) => {
    while (seg < pts.length - 2 && pts[seg + 1].u < u - 1e-6) seg++;
    const a = pts[seg];
    const b = pts[seg + 1];
    const span = Math.max(1e-6, b.u - a.u);
    const f = Math.max(0, Math.min(1, (u - a.u) / span));
    const dEdge = Math.min(u, totalU - u);
    let ramp = 1;
    if (dEdge < rampLen) {
      const t = Math.max(0, dEdge / rampLen);
      const smooth = t * t * (3 - 2 * t);
      ramp = 0.60 * t + 0.40 * smooth;
    }
    return {
      x: a.x + (b.x - a.x) * f,
      z: a.z + (b.z - a.z) * f,
      nx: a.nx + (b.nx - a.nx) * f,
      nz: a.nz + (b.nz - a.nz) * f,
      u,
      ramp,
    };
  });
}

// Sapu profil 2D [(offOut, yRel), ...] sepanjang rantai kontinu dengan outward winding CCW.
function sweepChainGeo(rawPts, profile, yBase, { uvScaleU = 1.60, uvWorldXZ = false, closedLoop = false } = {}) {
  const pts = prepareRampedPts(rawPts, closedLoop);
  const nP = pts.length;
  const nPr = profile.length;
  if (nP < 2 || nPr < 3) return null;

  const maxProfY = Math.max(...profile.map((p) => p[1]), 1e-4);
  const evalY = (yRel, ramp) => {
    if (yRel <= 0) return Y_BOTTOM;
    const yAtTip = Y_BOTTOM + (Y_TIP - Y_BOTTOM) * (yRel / maxProfY);
    return yAtTip + (yRel - yAtTip) * ramp;
  };

  const perim = [0];
  for (let j = 1; j < nPr; j++) {
    perim.push(perim[j - 1] + Math.hypot(profile[j][0] - profile[j - 1][0], profile[j][1] - profile[j - 1][1]));
  }
  const totalPerim = Math.max(1e-4, perim[nPr - 1]);

  const rawPos = [];
  const rawUv = [];
  const rawIdx = [];
  const segPairs = nPr - 1;
  const ringVerts = segPairs * 2;

  for (let i = 0; i < nP; i++) {
    const pt = pts[i];
    const uCoord = pt.u / uvScaleU;
    const ramp = pt.ramp ?? 1;
    for (let j = 0; j < segPairs; j++) {
      for (const k of [j, j + 1]) {
        const [off, yRel] = profile[k];
        const px = pt.x + pt.nx * off;
        const pz = pt.z + pt.nz * off;
        rawPos.push(px, yBase + evalY(yRel, ramp), pz);
        if (uvWorldXZ) rawUv.push(px / uvScaleU, pz / uvScaleU);
        else rawUv.push(uCoord, perim[k] / totalPerim);
      }
    }
  }

  // Hitung orientasi rantai (t × n) agar seluruh sisi & tutup ujung 100% menghadap keluar (CCW)
  const t0x = pts[1].x - pts[0].x;
  const t0z = pts[1].z - pts[0].z;
  const flip = (t0z * pts[0].nx - t0x * pts[0].nz) > 0;

  for (let i = 0; i < nP - 1; i++) {
    const r0 = i * ringVerts;
    const r1 = (i + 1) * ringVerts;
    for (let j = 0; j < segPairs; j++) {
      const a = r0 + j * 2;
      const b = a + 1;
      const c = r1 + j * 2;
      const d = c + 1;
      if (flip) rawIdx.push(a, c, b, b, c, d);
      else rawIdx.push(a, b, c, b, d, c);
    }
  }

  // Tutup ujung HANYA pada ujung rantai yang benar-benar terbuka (0 dinding internal di sambungan!)
  if (!closedLoop) {
    const addEndCap = (atEnd) => {
      const pt = pts[atEnd ? nP - 1 : 0];
      const ramp = pt.ramp ?? 1;
      const baseIdx = rawPos.length / 3;
      let cx = 0, cy = 0;
      for (let k = 0; k < nPr - 1; k++) {
        cx += profile[k][0];
        cy += evalY(profile[k][1], ramp);
      }
      cx /= (nPr - 1);
      cy /= (nPr - 1);
      rawPos.push(pt.x + pt.nx * cx, yBase + cy, pt.z + pt.nz * cx);
      rawUv.push(0.5, 0.5);
      for (let k = 0; k < nPr - 1; k++) {
        const [off, yRel] = profile[k];
        const yr = evalY(yRel, ramp);
        rawPos.push(pt.x + pt.nx * off, yBase + yr, pt.z + pt.nz * off);
        rawUv.push(off, yr);
      }
      const m = nPr - 1;
      const rev = atEnd ? flip : !flip;
      for (let k = 0; k < m; k++) {
        const kn = (k + 1) % m;
        if (rev) rawIdx.push(baseIdx, baseIdx + 1 + kn, baseIdx + 1 + k);
        else rawIdx.push(baseIdx, baseIdx + 1 + k, baseIdx + 1 + kn);
      }
    };
    addEndCap(false);
    addEndCap(true);
  }

  const nIdx = rawIdx.length;
  const vA = new THREE.Vector3(), vB = new THREE.Vector3(), vC = new THREE.Vector3();
  const e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), fn = new THREE.Vector3();

  // Verifikasi volume bertanda (anti-inside-out R-MESH-02) agar 100% sisi menghadap keluar
  let vol = 0;
  for (let t = 0; t < nIdx; t += 3) {
    const ia = rawIdx[t], ib = rawIdx[t + 1], ic = rawIdx[t + 2];
    vA.set(rawPos[ia * 3], rawPos[ia * 3 + 1], rawPos[ia * 3 + 2]);
    vB.set(rawPos[ib * 3], rawPos[ib * 3 + 1], rawPos[ib * 3 + 2]);
    vC.set(rawPos[ic * 3], rawPos[ic * 3 + 1], rawPos[ic * 3 + 2]);
    vol += vA.dot(fn.crossVectors(vB, vC)) / 6;
  }
  if (vol < 0) {
    for (let t = 0; t < nIdx; t += 3) {
      const tmp = rawIdx[t + 1];
      rawIdx[t + 1] = rawIdx[t + 2];
      rawIdx[t + 2] = tmp;
    }
  }

  const pos = new Float32Array(nIdx * 3);
  const nor = new Float32Array(nIdx * 3);
  const uv = new Float32Array(nIdx * 2);

  for (let t = 0; t < nIdx; t += 3) {
    const ia = rawIdx[t], ib = rawIdx[t + 1], ic = rawIdx[t + 2];
    vA.set(rawPos[ia * 3], rawPos[ia * 3 + 1], rawPos[ia * 3 + 2]);
    vB.set(rawPos[ib * 3], rawPos[ib * 3 + 1], rawPos[ib * 3 + 2]);
    vC.set(rawPos[ic * 3], rawPos[ic * 3 + 1], rawPos[ic * 3 + 2]);
    e1.subVectors(vB, vA);
    e2.subVectors(vC, vA);
    fn.crossVectors(e1, e2);
    if (fn.lengthSq() > 1e-12) fn.normalize();
    else fn.set(0, 1, 0);

    const ids = [ia, ib, ic];
    for (let k = 0; k < 3; k++) {
      const dst = t + k;
      const src = ids[k];
      pos[dst * 3] = rawPos[src * 3];
      pos[dst * 3 + 1] = rawPos[src * 3 + 1];
      pos[dst * 3 + 2] = rawPos[src * 3 + 2];
      nor[dst * 3] = fn.x;
      nor[dst * 3 + 1] = fn.y;
      nor[dst * 3 + 2] = fn.z;
      uv[dst * 2] = rawUv[src * 2];
      uv[dst * 2 + 1] = rawUv[src * 2 + 1];
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return geo;
}

function makeDrainInletGeo(x, z, nx, nz, yBase) {
  const bw = 0.60, bd = 0.30, bh = 0.028;
  const g = new THREE.BoxGeometry(bw, bh, bd).toNonIndexed();
  const yaw = Math.atan2(-nx, -nz);
  const m = new THREE.Matrix4()
    .makeTranslation(x - nx * (bd * 0.5 + 0.01), yBase + bh * 0.5, z - nz * (bd * 0.5 + 0.01))
    .multiply(new THREE.Matrix4().makeRotationY(yaw));
  g.applyMatrix4(m);
  return g;
}

export function buildWorldSidewalks({ yBase, fillets }) {
  const rawSegments = [];

  const addStraight = (p0, p1, swWidth = SW_STD, outDir = [0, 1], { withDrains = true } = {}) => {
    const len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
    if (len < 0.25) return;
    const ol = Math.hypot(outDir[0], outDir[1]) || 1;
    const nx = outDir[0] / ol;
    const nz = outDir[1] / ol;
    rawSegments.push({
      pts: [
        { x: p0[0], z: p0[1], nx, nz },
        { x: p1[0], z: p1[1], nx, nz },
      ],
      swWidth,
      withDrains,
    });
  };

  const addArc = (cx, cz, radius, aStart, aEnd, swWidth = SW_STD, { outFromCenter = false, steps = 14 } = {}) => {
    const safeW = outFromCenter ? swWidth : Math.min(swWidth, Math.max(0.55, radius - CURB_W - 0.12));
    const pts = [];
    const sign = outFromCenter ? 1 : -1;
    for (let i = 0; i <= steps; i++) {
      const a = aStart + ((aEnd - aStart) * i) / steps;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      pts.push({ x: cx + ca * radius, z: cz + sa * radius, nx: ca * sign, nz: sa * sign });
    }
    rawSegments.push({ pts, swWidth: safeW, withDrains: false });
  };

  // =========================================================================
  // 1. SELURUH 31 BELOKAN FILLET PERSIMPANGAN (lebar seragam SW_STD = 1,70 m!)
  // =========================================================================
  for (const f of fillets) {
    const [kx, kz] = f.k;
    const [uAx, uAz] = f.uA;
    const [uBx, uBz] = f.uB;
    const r = f.r;
    const cx = kx + uAx * r + uBx * r;
    const cz = kz + uAz * r + uBz * r;
    const a1 = Math.atan2((kz + uAz * r) - cz, (kx + uAx * r) - cx);
    const a2 = Math.atan2((kz + uBz * r) - cz, (kx + uBx * r) - cx);
    let da = a2 - a1;
    while (da > Math.PI) da -= Math.PI * 2;
    while (da < -Math.PI) da += Math.PI * 2;
    addArc(cx, cz, r, a1, a1 + da, SW_STD, { outFromCenter: false, steps: 12 });
  }

  // =========================================================================
  // 2. ZONA GERBANG 6 LAJUR, PLASA GERBANG, JALAN TEMBUS & JALUR MASUK/KELUAR
  // =========================================================================
  addStraight([-31.5, -214.0], [-31.5, -188.4], 1.80, [-1, 0]);
  addStraight([-4.5, -214.0], [-4.5, -188.4], 1.80, [1, 0]);

  addStraight([-4.5, -176.0], [-4.5, -161.4], SW_STD, [1, 0]);
  addStraight([-31.5, -176.0], [-31.5, -173.9], SW_STD, [-1, 0], { withDrains: false });

  addStraight([-22.8, -144.8], [-22.8, -141.2], SW_STD, [-1, 0], { withDrains: false });
  addStraight([-13.2, -144.8], [-13.2, -141.2], SW_STD, [1, 0], { withDrains: false });

  addStraight([0.5, -156.4], [13.2, -156.4], SW_STD, [0, -1], { withDrains: false });
  addStraight([63.0, -156.4], [216.6, -156.4], SW_STD, [0, -1]);
  addStraight([223.2, -156.4], [247.0, -156.4], SW_STD, [0, -1]);

  addStraight([-90.0, -170.4], [-35.0, -170.4], SW_STD, [0, -1]);

  // Pulau Pemisah antara Z=-152 & Z=-166 (menyambung penuh ujung hidung 0,40 m di J0b & J2b!)
  addStraight([-92.0, -156.4], [-33.9, -156.4], SW_STD, [0, -1]);
  addStraight([-31.5, -159.2], [-31.5, -158.8], SW_STD, [-1, 0], { withDrains: false });
  addStraight([-92.0, -161.6], [-33.9, -161.6], SW_STD, [0, 1]);
  addStraight([-145.2, -156.4], [-142.5, -156.4], SW_STD, [0, -1], { withDrains: false });
  addStraight([-147.6, -159.2], [-147.6, -158.8], SW_STD, [1, 0], { withDrains: false });
  addStraight([-145.2, -161.6], [-142.5, -161.6], SW_STD, [0, 1], { withDrains: false });

  // =========================================================================
  // 3. PULAU MEDIAN ANTARA Z=-134 & Z=-152 + PUTAR BALIK BARAT (X=+254, r=7 m)
  // =========================================================================
  addStraight([-144.1, -138.4], [-25.6, -138.4], SW_STD, [0, -1]);
  addStraight([-92.0, -147.6], [-25.6, -147.6], SW_STD, [0, 1]);
  addStraight([-147.6, -144.1], [-147.6, -141.9], SW_STD, [1, 0], { withDrains: false });

  addStraight([-10.4, -138.4], [91.6, -138.4], SW_STD, [0, -1]);
  addStraight([91.6, -142.6], [91.6, -138.4], SW_STD, [-1, 0], { withDrains: false });
  addStraight([-10.4, -147.6], [13.2, -147.6], SW_STD, [0, 1], { withDrains: false });
  addStraight([63.0, -147.6], [86.6, -147.6], SW_STD, [0, 1]);

  addStraight([100.4, -138.4], [247.0, -138.4], SW_STD, [0, -1]);
  addStraight([100.4, -143.6], [100.4, -138.4], SW_STD, [1, 0], { withDrains: false });
  addStraight([104.4, -147.6], [247.0, -147.6], SW_STD, [0, 1]);
  // Putar Balik Barat (2× belok 90° tegas r_sumbu=7 m: r_in=2,6 m, r_out=11,4 m, ruas tegak 4 m!)
  addArc(247.0, -141.0, 2.6, Math.PI * 0.5, 0, SW_STD, { outFromCenter: false, steps: 10 });
  addStraight([249.6, -141.0], [249.6, -145.0], SW_STD, [-1, 0], { withDrains: false });
  addArc(247.0, -145.0, 2.6, 0, -Math.PI * 0.5, SW_STD, { outFromCenter: false, steps: 10 });
  addArc(247.0, -145.0, 11.4, -Math.PI * 0.5, 0, SW_STD, { outFromCenter: true, steps: 12 });
  addStraight([258.4, -145.0], [258.4, -141.0], SW_STD, [1, 0], { withDrains: false });
  // Sudut luar U-turn NE (busur r 11,4) diganti potongan serong beraspal: jalur keluar RP2 truk (C_RP 244,-126 → 254,-136)
  //   memotong sudut ini; kanstin baru sejajar serong, 4,2 m dari sumbu (aspal pengisi = jalan.js rpCornerCut)
  addStraight([246.4, -122.4], [258.4, -134.4], SW_STD, [0.7071, 0.7071], { withDrains: false });
  addStraight([258.4, -134.4], [258.4, -141.0], SW_STD, [1, 0], { withDrains: false });

  // =========================================================================
  // 4. ZONA TIMUR (LOOP PUTAR BALIK X=-198), KANTOR OB_control, & PULAU Z=-110/-134
  // =========================================================================
  // Loop dalam pulau timur (loop tertutup penuh di antara Z=-161,6 & Z=-138,4!)
  addStraight([-190.0, -161.6], [-160.4, -161.6], SW_STD, [0, 1]);
  addStraight([-156.4, -157.6], [-156.4, -142.4], SW_STD, [-1, 0], { withDrains: false });
  addStraight([-190.0, -138.4], [-160.4, -138.4], SW_STD, [0, -1]);
  addArc(-190.0, -142.0, 3.6, Math.PI * 0.5, Math.PI, SW_STD, { outFromCenter: false, steps: 10 });
  addStraight([-193.6, -142.0], [-193.6, -158.0], SW_STD, [1, 0], { withDrains: false });
  addArc(-190.0, -158.0, 3.6, Math.PI, Math.PI * 1.5, SW_STD, { outFromCenter: false, steps: 10 });

  // Sisi luar putar balik timur (mengitari X=-202,4 tanpa jalan buntu!)
  addStraight([-190.0, -129.6], [-160.4, -129.6], SW_STD, [0, 1]);
  addArc(-190.0, -142.0, 12.4, Math.PI * 0.5, Math.PI, SW_STD, { outFromCenter: true, steps: 12 });
  addStraight([-202.4, -142.0], [-202.4, -158.0], SW_STD, [-1, 0]);
  addArc(-190.0, -158.0, 12.4, Math.PI, Math.PI * 1.5, SW_STD, { outFromCenter: true, steps: 12 });
  addStraight([-190.0, -170.4], [-156.4, -170.4], SW_STD, [0, -1]);

  addStraight([-156.4, -125.6], [-156.4, -110.0], SW_STD, [-1, 0]);
  addStraight([-156.4, -68.0], [-156.4, -37.8], SW_STD, [-1, 0]);

  addStraight([-143.6, -129.6], [-37.4, -129.6], SW_STD, [0, 1]);
  addStraight([-147.6, -125.6], [-147.6, -118.4], SW_STD, [1, 0], { withDrains: false });
  // Pelebaran tikungan dalam (corner widening) r 3,1 → 8 m: trailer truk gandeng memotong sisi dalam saat
  //   belok kiri ke barat (uji sapuan src/sim). Aspal pengisi = fillet jalan.js k(-32,4; -114,4) r 8. 📐 off-tracking semi-trailer
  const rW2Ein = 8.0;
  addStraight([-143.6, -114.4], [-32.4 - rW2Ein, -114.4], SW_STD, [0, -1]);
  // lengkung dalam r 8 dibuat otomatis dari daftar fillet jalan.js (k −32,4; −114,4) — jangan digandakan (R-MESH-02)
  addStraight([-32.4, -124.6], [-32.4, -114.4 - rW2Ein], SW_STD, [-1, 0], { withDrains: false });

  // §164 gudang tembus: busur luar tikungan diganti sisi lurus → mulut lurus ke pintu 3 WH Lebar (X-28,5) terbuka
  addStraight([-23.6, -125.6], [-23.6, -105.6], SW_STD, [1, 0], { withDrains: false });
  // Menyambung penuh dari fillet utara J1 (-143,6) hingga lengkung Z=-110 & ke utara menuju J4 (shortcut diagonal dihapus!)
  // Celah teluk bongkar-muat Bagging Unit (X=-141..-80): truk R4 keluar lajur ke Z=-100,5 (src/sim DOCK_BAYS)
  addStraight([-143.6, -105.6], [-141.0, -105.6], SW_STD, [0, 1], { withDrains: false });
  // §164 celah mulut pintu selatan WH Lebar 1 (X-70,5) & 2 (X-49,5): truk belok kiri dari Z-110 (sapuan −4,5/+6,5 m)
  addStraight([-80.0, -105.6], [-76.0, -105.6], SW_STD, [0, 1]);
  addStraight([-64.0, -105.6], [-55.0, -105.6], SW_STD, [0, 1]);
  addStraight([-43.0, -105.6], [-33.0, -105.6], SW_STD, [0, 1]);
  addStraight([-147.6, -101.6], [-147.6, -55.2], SW_STD, [1, 0]);

  // =========================================================================
  // 5. ZONA TENGAH (E_MATERIAL, D_BAGGING Z=-46, J3..J10) & KORIDOR SILO
  // =========================================================================
  const rMat = 7.5; // sudut pelabuhan tegas (1:1 buildSmoothPath)
  const matCx = -6.0 + rMat;
  const matCz = -106.0 - rMat;
  addStraight([-19.6, -129.6], [-14.2, -129.6], SW_STD, [0, 1], { withDrains: false });
  // §164 gudang tembus: busur luar tikungan diganti sisi lurus → mulut lurus ke pintu 4 WH Lebar (X-7,5) terbuka
  addStraight([-10.2, -125.6], [-10.2, -101.8], SW_STD, [-1, 0], { withDrains: false });
  // Celah teluk bongkar-muat pintu selatan WH Transit (X=+16..+82): truk R6 ke Z=-96 (src/sim DOCK_BAYS)
  addStraight([matCx, -101.8], [16.0, -101.8], SW_STD, [0, 1], { withDrains: false });
  addStraight([82.0, -101.8], [87.6, -101.8], SW_STD, [0, 1], { withDrains: false });

  // Kantong Material & Kontainer
  addStraight([-1.8, -125.1], [-1.8, matCz], SW_STD, [1, 0], { withDrains: false });
  addArc(matCx, matCz, rMat - 4.2, Math.PI, Math.PI * 0.5, SW_STD, { outFromCenter: false, steps: 12 });
  addStraight([matCx, -110.2], [86.6, -110.2], SW_STD, [0, -1]);
  addStraight([91.6, -129.6], [91.6, -115.2], SW_STD, [-1, 0], { withDrains: false });
  addStraight([2.7, -129.6], [91.6, -129.6], SW_STD, [0, 1]);

  addStraight([91.6, -97.8], [91.6, -55.2], SW_STD, [-1, 0]);

  addStraight([-142.6, -50.2], [-110.0, -50.2], SW_STD, [0, -1]);
  // §164 celah mulut pintu utara WH Sedang (X 35,6 / 53,5 / 71,4): truk keluar belok kiri ke Z-46 (sapuan −4/+6 m)
  addStraight([20.0, -50.2], [31.5, -50.2], SW_STD, [0, -1]);
  addStraight([41.5, -50.2], [49.5, -50.2], SW_STD, [0, -1]);
  addStraight([59.5, -50.2], [67.5, -50.2], SW_STD, [0, -1]);
  addStraight([77.5, -50.2], [86.6, -50.2], SW_STD, [0, -1]);
  addStraight([-143.6, -41.8], [87.6, -41.8], SW_STD, [0, 1]);

  addStraight([100.4, -129.6], [100.4, -55.2], SW_STD, [1, 0]);
  addStraight([119.8, -124.6], [119.8, -54.2], SW_STD, [-1, 0]);
  addStraight([100.4, -129.6], [114.8, -129.6], SW_STD, [0, 1], { withDrains: false });
  addStraight([105.4, -50.2], [115.8, -50.2], SW_STD, [0, -1], { withDrains: false });
  addStraight([104.4, -41.8], [116.3, -41.8], SW_STD, [0, 1], { withDrains: false });

  addStraight([132.2, -129.6], [148.0, -129.6], SW_STD, [0, 1]);
  addStraight([128.2, -125.6], [128.2, -104.0], SW_STD, [1, 0]);

  // Sisi selatan F_WEST_PIER (r_sumbu=8 m → cx=226,5, cz=-25,5, r_out=12,2 m)
  addStraight([128.2, -37.7], [226.5, -37.7], 1.50, [0, -1]);
  addArc(226.5, -25.5, 12.2, -Math.PI * 0.5, 0, 1.50, { outFromCenter: true, steps: 14 });

  // =========================================================================
  // 6. SATUKAN SEMUA SEGMEN MENJADI RANTAI KONTINU & SAPU PROFIL 3D
  // =========================================================================
  const chains = stitchSegmentsToChains(rawSegments);
  const curbGeos = [];
  const deckGeos = [];
  const edgingGeos = [];
  const drainGeos = [];

  for (const ch of chains) {
    const w = Math.max(0.55, ch.swWidth);
    const deckEnd = CURB_W + Math.max(0.45, w - EDGING_W);
    const edgeEnd = CURB_W + w;
    const deckProf = [
      [CURB_W, 0], [CURB_W, SIDEWALK_H], [deckEnd, SIDEWALK_H], [deckEnd, 0], [CURB_W, 0],
    ];
    const edgeProf = [
      [deckEnd, 0], [deckEnd, SIDEWALK_H + 0.008], [edgeEnd, SIDEWALK_H + 0.008], [edgeEnd, 0], [deckEnd, 0],
    ];
    const cG = sweepChainGeo(ch.pts, CURB_PROFILE, yBase, { uvScaleU: 1.60, closedLoop: ch.closedLoop });
    const dG = sweepChainGeo(ch.pts, deckProf, yBase, { uvScaleU: 1.50, uvWorldXZ: true, closedLoop: ch.closedLoop });
    const eG = sweepChainGeo(ch.pts, edgeProf, yBase, { uvScaleU: 1.50, uvWorldXZ: true, closedLoop: ch.closedLoop });
    if (cG) curbGeos.push(cG);
    if (dG) deckGeos.push(dG);
    if (eG) edgingGeos.push(eG);

    for (const sp of ch.drainSpans) {
      const len = Math.hypot(sp.b.x - sp.a.x, sp.b.z - sp.a.z);
      if (len < 12) continue;
      const count = Math.min(4, Math.floor(len / 22) + 1);
      for (let i = 0; i < count; i++) {
        const f = (i + 0.5) / count;
        drainGeos.push(makeDrainInletGeo(
          THREE.MathUtils.lerp(sp.a.x, sp.b.x, f),
          THREE.MathUtils.lerp(sp.a.z, sp.b.z, f),
          sp.a.nx,
          sp.a.nz,
          yBase,
        ));
      }
    }
  }

  return { curbGeos, deckGeos, edgingGeos, drainGeos };
}
