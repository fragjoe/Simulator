// Bentuk lambung Kapal Tunda Pelabuhan ASD (HT): lambung sangat lebar (L/B ≈ 2,53–2,75),
// haluan dorong tumpul lebar dengan sheer naik +1,3 m, bilge membulat, transom lebar,
// dan ceruk buritan (thruster well) untuk 2 unit azimuth thruster 360°.
// Koordinat lokal hullBody: y = 0 di lunas lambung (molded keel), garis air di y = hullDraft,
// +X haluan dorong, -X buritan, -Z kiri (port), +Z kanan (starboard).
import * as THREE from 'three';
import { applyBoxUV, nm } from '../../../core/helpers.js';

export const sstep = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

const VB = 0.54; // porsi grid v untuk kurva bilge (sisanya sisi lambung) ❓

export function asdHullForm(spec) {
  const { loa: L, beam: B, depth: D, hullDraft: T } = spec;
  const hb = B / 2;
  const xS = -L / 2;
  const xB = L / 2;
  const yTr = T - 0.15; // ❓ dasar transom sedikit tercelup/dekat garis air agar kuat
  const RcStern = spec.sternCornerR;
  const RcBow = spec.bowCornerR;

  // Sheer khas Damen ASD: tinggi dan gagah di haluan dorong (+1,3 m), sedikit naik di buritan
  const sheer = (u) => {
    if (u < 0.5) return D + spec.sternRise * ((0.5 - u) / 0.5) ** 2;
    return D + spec.bowRise * ((u - 0.5) / 0.5) ** 2.0;
  };

  // Profil lunas bawah: datar di tengah, naik di buritan (ruang azimuth thruster well), naik halus di forefoot
  const yBot = (u) => {
    let y = 0;
    if (u < 0.34) {
      // Ceruk buritan naik sampai tinggi dasar thruster well agar nozzle 360° bebas benturan
      y = spec.thrusterWellY * sstep(0.34, 0.12, u);
      if (u < 0.08) y = Math.max(y, yTr * sstep(0.08, 0, u));
    }
    if (u > 0.72) {
      y = Math.max(y, spec.forefootY * ((u - 0.72) / 0.28) ** 2.2);
    }
    return y;
  };

  // Sudut buritan membulat lebar
  const sternShrink = (u) => {
    const dx = u * L;
    if (dx >= RcStern) return 0;
    const k = RcStern - dx;
    return RcStern - Math.sqrt(Math.max(0, RcStern * RcStern - k * k));
  };

  // Haluan tumpul sangat lebar khas Damen ASD (superellips pangkat tinggi) 📐
  const bowShrink = (u) => {
    const dx = (1 - u) * L;
    if (dx >= RcBow) return 0;
    const t = (RcBow - dx) / RcBow;
    return hb * (1 - Math.pow(Math.max(0, 1 - Math.pow(t, 2.8)), 1 / 2.8));
  };

  // Setengah lebar garis air (beam waterline)
  const bw = (u) => {
    let w;
    if (u <= 0.5) w = hb * (0.90 + 0.10 * sstep(0, 0.38, u));
    else w = hb * Math.pow(Math.max(0, 1 - Math.pow((u - 0.5) / 0.5, 3.6)), 0.42);
    return Math.max(0, w - sternShrink(u) * 0.75);
  };

  // Setengah lebar tepi dek (sangat lebar di haluan untuk fender silinder dorong raksasa)
  const bd = (u) => {
    let w;
    if (u <= 0.5) w = hb * (0.95 + 0.05 * sstep(0, 0.28, u));
    else w = hb * Math.pow(Math.max(0, 1 - Math.pow((u - 0.5) / 0.5, 4.4)), 0.36);
    return Math.max(0, Math.min(w, hb - bowShrink(u) * 0.35) - sternShrink(u) * 0.65);
  };

  const nExp = (u) => 3.5 - 0.8 * sstep(0.65, 1, u) + 0.3 * sstep(0.3, 0, u);

  const sec = (u) => {
    const s = sheer(u);
    const yb = yBot(u);
    const c = Math.min(spec.bilgeC, (s - yb) * 0.58);
    return { s, yb, a: bw(u), b2: bd(u), c, yc: yb + c, n: nExp(u) };
  };

  // Titik permukaan (sisi kanan, z >= 0). v: 0 = lunas tengah -> 1 = tepi dek.
  const P = (u, v) => {
    const q = sec(u);
    let y, z;
    if (v <= VB) {
      const th = (v / VB) * (Math.PI / 2);
      z = q.a * Math.pow(Math.sin(th), 2 / q.n);
      y = q.yc - q.c * Math.pow(Math.cos(th), 2 / q.n);
    } else {
      const t = (v - VB) / (1 - VB);
      const y1 = q.yc + (q.s - q.yc) * 0.55;
      z = (1 - t) ** 2 * q.a + 2 * (1 - t) * t * q.a + t * t * q.b2;
      y = (1 - t) ** 2 * q.yc + 2 * (1 - t) * t * y1 + t * t * q.s;
    }
    let x = xS + u * L;
    // Haluan dorong ASD tegak/sedikit miring (rake ~11°) agar W-fender rata menekan lambung kapal
    x -= (q.s - y) * spec.stemRake * sstep(0.72, 1, u);
    x += (q.s - y) * spec.transomRake * (1 - sstep(0, 0.06, u));
    return new THREE.Vector3(x, y, z);
  };

  const vAtY = (u, y) => {
    const lo0 = P(u, 0).y;
    const hi0 = P(u, 1).y;
    if (y < lo0 || y > hi0) return null;
    let lo = 0, hi = 1;
    for (let k = 0; k < 36; k++) {
      const m = (lo + hi) / 2;
      if (P(u, m).y < y) lo = m;
      else hi = m;
    }
    return (lo + hi) / 2;
  };

  const uAtX = (x) => THREE.MathUtils.clamp((x - xS) / L, 0, 1);

  const bottomY = (x, z) => {
    const q = sec(uAtX(x));
    const az = Math.abs(z);
    if (az >= q.a) return q.yc;
    return q.yc - q.c * Math.pow(Math.max(0, 1 - Math.pow(az / q.a, q.n)), 1 / q.n);
  };

  // Kisi memanjang + tambahan rapat di hidung (u > 0,94), karena lebar haluan melonjak di u → 1
  const uGrid = (n) => {
    const base = Array.from({ length: n + 1 }, (_, i) => {
      const t = i / n;
      return THREE.MathUtils.clamp(t - (0.55 * Math.sin(2 * Math.PI * t)) / (2 * Math.PI), 0, 1);
    }).filter((u) => u < 0.94);
    const nose = Array.from({ length: 23 }, (_, i) => 1 - 0.06 * (1 - i / 22) ** 2.8);
    return [...base, ...nose];
  };

  return { L, B, D, T, hb, xS, xB, yTr, sheer, yBot, bw, bd, sec, P, vAtY, uAtX, bottomY, uGrid, VB };
}

// Lubang bidang air mengikuti kontur garis air lambung (R-WATER-01)
export function asdWaterCutout(spec) {
  const F = asdHullForm(spec);
  const pts = [];
  const side = [];
  const n = 48;
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const v = F.vAtY(u, spec.hullDraft);
    if (v === null) continue;
    const p = F.P(u, v);
    side.push([p.x, Math.max(0, p.z - 0.14)]);
  }
  for (const [x, z] of side) pts.push([x, z]);
  for (let i = side.length - 1; i >= 0; i--) pts.push([side[i][0], -side[i][1]]);
  return pts;
}

// Pemotongan poligon segitiga pada bidang Y agar batas antifouling / boot-top / topsides tajam
export function clipPolyY(poly, yc, keepAbove) {
  const inside = (p) => (keepAbove ? p.p.y >= yc : p.p.y <= yc);
  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const A = poly[i];
    const B = poly[(i + 1) % poly.length];
    const ain = inside(A);
    const bin = inside(B);
    if (ain) out.push(A);
    if (ain !== bin) {
      const t = (yc - A.p.y) / (B.p.y - A.p.y);
      out.push({ p: A.p.clone().lerp(B.p, t), n: A.n.clone().lerp(B.n, t).normalize() });
    }
  }
  return out;
}

export function bandGeometry(tris, y0, y1) {
  const pos = [];
  const nor = [];
  for (const tri of tris) {
    let poly = tri;
    if (y0 > -Infinity) poly = clipPolyY(poly, y0, true);
    if (poly.length >= 3 && y1 < Infinity) poly = clipPolyY(poly, y1, false);
    if (poly.length < 3) continue;
    for (let k = 1; k < poly.length - 1; k++) {
      for (const v of [poly[0], poly[k], poly[k + 1]]) {
        pos.push(v.p.x, v.p.y, v.p.z);
        nor.push(v.n.x, v.n.y, v.n.z);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  applyBoxUV(g, 2.6);
  return g;
}

export function gridGeometry(rows, { flip = false, uvTile = 2.0 } = {}) {
  const nr = rows.length;
  const nc = rows[0].length;
  const pos = [];
  for (const r of rows) for (const p of r) pos.push(p.x, p.y, p.z);
  const idx = [];
  for (let i = 0; i < nr - 1; i++) {
    for (let j = 0; j < nc - 1; j++) {
      const a = i * nc + j;
      const b = (i + 1) * nc + j;
      const c = (i + 1) * nc + j + 1;
      const d = i * nc + j + 1;
      if (flip) idx.push(a, c, b, a, d, c);
      else idx.push(a, b, c, a, c, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  applyBoxUV(g, uvTile);
  return g;
}

export function meshOf(geo, mat, name) {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true;
  m.receiveShadow = true;
  return nm(name, m);
}

export function conformalDecal(pointAt, cols, rowsN, texture, name, { offset = 0.015 } = {}) {
  const pos = [], uv = [], idx = [];
  for (let j = 0; j <= rowsN; j++) {
    for (let i = 0; i <= cols; i++) {
      const s = i / cols, t = j / rowsN;
      const { p, n } = pointAt(s, t);
      pos.push(p.x + n.x * offset, p.y + n.y * offset, p.z + n.z * offset);
      uv.push(s, t);
    }
  }
  for (let j = 0; j < rowsN; j++) {
    for (let i = 0; i < cols; i++) {
      const a = j * (cols + 1) + i;
      idx.push(a, a + 1, a + cols + 2, a, a + cols + 2, a + cols + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  const m = new THREE.MeshStandardMaterial({
    map: texture, transparent: true, roughness: 0.6,
    polygonOffset: true, polygonOffsetFactor: -2, side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(g, m);
  mesh.receiveShadow = true;
  return nm(name, mesh);
}
