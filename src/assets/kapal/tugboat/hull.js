// Lambung kapal tunda (A): loft penampang terindeks (sheer naik ke haluan, round bilge, transom miring),
// pita warna di garis air (dipotong tepat per bidang y), dek utama, bulwark berlubang buang air,
// pelat gesek (rubbing strake), skeg, 2 propeler + poros + braket, Kort nozzle (opsional), 2 kemudi,
// anoda, ban fender & fender haluan, nama & skala sarat (tempelan mengikuti lengkung).
// Koordinat lokal tugBody: y = 0 di lunas, garis air di y = draft, +X haluan, -Z kiri (port).
import * as THREE from 'three';
import { cyl, lathe, extrude, rbox, at, nm, tube, tubeAdaptive, facets, applyBoxUV, canvasTexture, pipeBetween } from '../../../core/helpers.js';

export const sstep = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

// ---------------------------------------------------------------------------
// Bentuk lambung (satu sumber kebenaran untuk hull.js, deck.js, house.js)
// ---------------------------------------------------------------------------
const VB = 0.56; // porsi grid v untuk kurva bilge (sisanya sisi lambung) ❓

export function hullForm(spec) {
  const { loa: L, beam: B, depth: D, draft: T } = spec;
  const hb = B / 2;
  const xS = -L / 2;
  const xB = L / 2;
  const yTr = T + 0.1; // ❓ dasar transom sedikit di atas air
  const Rc = spec.sternCornerR; // ❓ sudut buritan membulat (denah)

  const sheer = (u) => D + (u < 0.5 ? spec.sternRise * ((0.5 - u) / 0.5) ** 2 : spec.bowRise * ((u - 0.5) / 0.5) ** 2.2);
  const yBot = (u) => {
    let y = 0;
    if (u < 0.36) y = yTr * sstep(0.36, 0, u); // buritan naik (ruang propeler) ❓
    if (u > 0.74) y = Math.max(y, spec.forefootY * ((u - 0.74) / 0.26) ** 2); // forefoot membulat ❓
    return y;
  };
  const cornerShrink = (u) => {
    const dx = u * L;
    if (dx >= Rc) return 0;
    const k = Rc - dx;
    return Rc - Math.sqrt(Math.max(0, Rc * Rc - k * k));
  };
  const bw = (u) => {
    let w;
    if (u <= 0.5) w = hb * (0.86 + 0.14 * sstep(0, 0.42, u));
    else w = hb * Math.sqrt(Math.max(0, 1 - ((u - 0.5) / 0.5) ** 2.3));
    return Math.max(0, w - cornerShrink(u));
  };
  const bd = (u) => {
    let w;
    if (u <= 0.5) w = hb * (0.93 + 0.07 * sstep(0, 0.3, u));
    else w = hb * Math.max(0, 1 - ((u - 0.5) / 0.5) ** 3.2) ** 0.5;
    return Math.max(0, w - cornerShrink(u));
  };
  const nExp = (u) => 3.2 - 1.0 * sstep(0.6, 1, u) + 0.4 * sstep(0.3, 0, u);

  const sec = (u) => {
    const s = sheer(u);
    const yb = yBot(u);
    const c = Math.min(spec.bilgeC, (s - yb) * 0.6);
    return { s, yb, a: bw(u), b2: bd(u), c, yc: yb + c, n: nExp(u) };
  };

  // Titik permukaan (sisi kanan, z ≥ 0). v: 0 = lunas tengah → 1 = tepi dek.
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
    x -= (q.s - y) * spec.stemRake * sstep(0.62, 1, u); // haluan miring ❓ ±25°
    x += (q.s - y) * spec.transomRake * (1 - sstep(0, 0.05, u)); // transom miring ❓
    return new THREE.Vector3(x, y, z);
  };

  // v pada sisi lambung untuk ketinggian y tertentu (bisection; null bila di luar)
  const vAtY = (u, y) => {
    const lo0 = P(u, 0).y;
    const hi0 = P(u, 1).y;
    if (y < lo0 || y > hi0) return null;
    let lo = 0;
    let hi = 1;
    for (let k = 0; k < 40; k++) {
      const m = (lo + hi) / 2;
      if (P(u, m).y < y) lo = m;
      else hi = m;
    }
    return (lo + hi) / 2;
  };

  // u dari x di daerah buritan/tengah (tanpa pengaruh rake haluan)
  const uAtX = (x) => THREE.MathUtils.clamp((x - xS) / L, 0, 1);

  // Tinggi permukaan bawah lambung pada (x, z) — untuk poros, braket, kemudi, skeg.
  const bottomY = (x, z) => {
    const q = sec(uAtX(x));
    const az = Math.abs(z);
    if (az >= q.a) return q.yc;
    return q.yc - q.c * Math.pow(Math.max(0, 1 - Math.pow(az / q.a, q.n)), 1 / q.n);
  };

  // u terdistribusi rapat di ujung (stem & sudut transom)
  const uGrid = (n) => Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n;
    return THREE.MathUtils.clamp(t - (0.6 * Math.sin(2 * Math.PI * t)) / (2 * Math.PI), 0, 1);
  });

  return { L, B, D, T, hb, xS, xB, yTr, sheer, yBot, bw, bd, sec, P, vAtY, uAtX, bottomY, uGrid };
}

// ---------------------------------------------------------------------------
// Utilitas segitiga: pita warna dipotong tepat pada bidang y
// ---------------------------------------------------------------------------
function clipPolyY(poly, yc, keepAbove) {
  const inside = (p) => (keepAbove ? p.p.y >= yc : p.p.y <= yc);
  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const A = poly[i];
    const Bp = poly[(i + 1) % poly.length];
    const ain = inside(A);
    const bin = inside(Bp);
    if (ain) out.push(A);
    if (ain !== bin) {
      const t = (yc - A.p.y) / (Bp.p.y - A.p.y);
      out.push({ p: A.p.clone().lerp(Bp.p, t), n: A.n.clone().lerp(Bp.n, t).normalize() });
    }
  }
  return out;
}

function bandGeometry(tris, y0, y1) {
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

function meshOf(geo, mat, name) {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true;
  m.receiveShadow = true;
  return nm(name, m);
}

// Lembar quad sederhana (grid titik) → geometri berindeks dengan normal halus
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

// Cincin torus via lathe (ban bekas) — R-SMOOTH-01 otomatis
export function ringLathe(R, r, mat, n = 14) {
  const prof = [];
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2;
    prof.push([R + Math.cos(a) * r, Math.sin(a) * r]);
  }
  return lathe(prof, mat);
}

// Profil kubah pipih (seperempat elips, tinggi 0,5 r) untuk menutup ujung tabung karet
const CAP = Array.from({ length: 11 }, (_, i) => {
  const a = (i / 10) * Math.PI / 2;
  return [Math.max(0.003, Math.cos(a)), 0.5 * Math.sin(a)];
});

// Menutup kedua ujung tabung karet dengan kubah pipih agar tidak terlihat berongga
export function capTubeEnds(g, curve, r, mat, name) {
  for (const t of [0, 1]) {
    const cap = lathe(CAP.map(([a, y]) => [a * r, y * r]), mat);
    cap.position.copy(curve.getPointAt(t));
    cap.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), curve.getTangentAt(t).multiplyScalar(t ? 1 : -1));
    g.add(nm(name, cap));
  }
}

// Profil foil daun kemudi (tebal di depan poros, meruncing ke belakang)
function rudderFoil(chord, height, thick, mat) {
  const ht = thick / 2;
  const s = new THREE.Shape();
  s.moveTo(chord * 0.36, 0);
  s.quadraticCurveTo(chord * 0.34, ht, 0, ht);
  s.lineTo(-chord * 0.64, ht * 0.22);
  s.lineTo(-chord * 0.64, -ht * 0.22);
  s.lineTo(0, -ht);
  s.quadraticCurveTo(chord * 0.34, -ht, chord * 0.36, 0);
  s.closePath();
  const m = extrude(s, height, mat, { bevel: 0.03, curveSegments: 8, bevelSegments: 1 });
  m.geometry.translate(0, 0, -height / 2);
  m.rotation.x = -Math.PI / 2;
  return m;
}

// Tempelan teks yang mengikuti permukaan (grid titik pada kulit lambung/bulwark)
export function conformalDecal(pointAt, cols, rowsN, texture, name, { offset = 0.012 } = {}) {
  const pos = [];
  const uv = [];
  const idx = [];
  for (let j = 0; j <= rowsN; j++) {
    for (let i = 0; i <= cols; i++) {
      const s = i / cols;
      const t = j / rowsN;
      const { p, n } = pointAt(s, t);
      pos.push(p.x + n.x * offset, p.y + n.y * offset, p.z + n.z * offset);
      uv.push(s, t);
    }
  }
  for (let j = 0; j < rowsN; j++) {
    for (let i = 0; i < cols; i++) {
      const a = j * (cols + 1) + i;
      const b = a + 1;
      const c = a + cols + 2;
      const d = a + cols + 1;
      idx.push(a, b, c, a, c, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  const m = new THREE.MeshStandardMaterial({ map: texture, transparent: true, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(g, m);
  mesh.receiveShadow = true;
  return nm(name, mesh);
}

// Fairlead: lubang tali tambat menembus pelat bulwark (setengah lebar/tinggi lubang pelat, tinggi relatif bulwark) ❓
export const CHOCK = { hw: 0.23, hh: 0.12, h: 0.6 };
const TYRE_Z = 0.74; // letak ban transom terhadap setengah lebar transom ❓

// Sisipkan titik tepi lubang fairlead ke jalur bulwark → jalur baru + indeks awal/akhir tiap lubang
function cutChocks(BW, spec) {
  const cum = [0];
  for (let k = 1; k < BW.length; k++) cum.push(cum[k - 1] + BW[k].p.distanceTo(BW[k - 1].p));
  const lerpAt = (s) => {
    const k = Math.max(1, cum.findIndex((c) => c >= s));
    const f = (s - cum[k - 1]) / (cum[k] - cum[k - 1]);
    const [a, b] = [BW[k - 1], BW[k]];
    return { p: a.p.clone().lerp(b.p, f), u: a.u + (b.u - a.u) * f, side: a.side || b.side, out: a.out.clone().lerp(b.out, f).normalize() };
  };
  const list = [];
  for (const uT of [spec.fairleadUFwd, spec.fairleadUAft]) {
    for (const side of [1, -1]) {
      const k = BW.findIndex((pt, i) => i > 0 && pt.side === side && BW[i - 1].side === side && (pt.u - uT) * (BW[i - 1].u - uT) <= 0);
      const f = (uT - BW[k - 1].u) / (BW[k].u - BW[k - 1].u);
      const s = cum[k - 1] + f * (cum[k] - cum[k - 1]);
      list.push({ s, side, fwd: uT === spec.fairleadUFwd, pt: lerpAt(s) });
    }
  }
  list.sort((a, b) => a.s - b.s);
  const path = [];
  let k = 0;
  for (const c of list) {
    while (cum[k] < c.s - CHOCK.hw - 0.01) path.push(BW[k++]);
    c.i0 = path.push(lerpAt(c.s - CHOCK.hw)) - 1;
    while (cum[k] <= c.s + CHOCK.hw + 0.01) {
      if (Math.abs(cum[k] - c.s) < CHOCK.hw - 0.01) path.push(BW[k]);
      k++;
    }
    c.i1 = path.push(lerpAt(c.s + CHOCK.hw)) - 1;
  }
  path.push(...BW.slice(k));
  return { path, chocks: list };
}

// ---------------------------------------------------------------------------
// Bangun lambung
// ---------------------------------------------------------------------------
const R0 = (prop) => prop.R;

export function buildHull(spec, mats, { name, regPort }) {
  const g = new THREE.Group();
  g.name = 'hullAssembly';
  const F = hullForm(spec);
  const { T, xS, sheer, sec, P, vAtY, bottomY, uGrid } = F;
  const nU = 84;
  const nV = 26;
  const nB = Math.round(nV * VB);
  const us = uGrid(nU);
  const vs = Array.from({ length: nV + 1 }, (_, j) => (j <= nB ? (j / nB) * VB : VB + ((j - nB) / (nV - nB)) * (1 - VB)));

  // grid titik sisi kanan
  const grid = us.map((u) => vs.map((v) => P(u, v)));
  // normal halus dari beda hingga (tu × tv), sisi kanan
  const nrm = grid.map((col, i) =>
    col.map((p, j) => {
      const i0 = Math.max(0, i - 1);
      const i1 = Math.min(nU, i + 1);
      const j0 = Math.max(0, j - 1);
      const j1 = Math.min(nV, j + 1);
      const tu = grid[i1][j].clone().sub(grid[i0][j]);
      const tv = grid[i][j1].clone().sub(grid[i][j0]);
      const n = new THREE.Vector3().crossVectors(tu, tv);
      if (i === nU) n.set(1, 0, 0); // ujung stem: tepat +X (tanpa celah kiri-kanan)
      if (j === 0) n.set(0, -1, 0); // lunas tengah
      if (n.lengthSq() < 1e-12) n.set(0, 0, 1);
      return n.normalize();
    })
  );
  const mirror = (v) => new THREE.Vector3(v.x, v.y, -v.z);
  const tris = [];
  const pushTri = (a, b, c) => {
    const area = b.p.clone().sub(a.p).cross(c.p.clone().sub(a.p)).lengthSq();
    if (area > 1e-14) tris.push([a, b, c]);
  };
  for (let i = 0; i < nU; i++) {
    for (let j = 0; j < nV; j++) {
      const A = { p: grid[i][j], n: nrm[i][j] };
      const Bq = { p: grid[i + 1][j], n: nrm[i + 1][j] };
      const C = { p: grid[i + 1][j + 1], n: nrm[i + 1][j + 1] };
      const Dq = { p: grid[i][j + 1], n: nrm[i][j + 1] };
      pushTri(A, Bq, C);
      pushTri(A, C, Dq);
      const m = (o) => ({ p: mirror(o.p), n: mirror(o.n) });
      pushTri(m(A), m(C), m(Bq));
      pushTri(m(A), m(Dq), m(C));
    }
  }
  // tutup transom (u = 0)
  const trTris = [];
  {
    const tn = new THREE.Vector3(-1, -spec.transomRake, 0).normalize(); // muka transom menghadap belakang-bawah
    for (let j = 0; j < nV; j++) {
      const s0 = grid[0][j];
      const s1 = grid[0][j + 1];
      const p0 = mirror(s0);
      const p1 = mirror(s1);
      const v = (p) => ({ p, n: tn.clone() });
      const ar = (a, b, c) => b.p.clone().sub(a.p).cross(c.p.clone().sub(a.p)).lengthSq() > 1e-14;
      const t1 = [v(p0), v(s0), v(s1)];
      const t2 = [v(p0), v(s1), v(p1)];
      if (ar(...t1)) trTris.push(t1);
      if (ar(...t2)) trTris.push(t2);
    }
  }
  const allTris = tris.concat(trTris);
  const yAF = T - 0.05; // batas antifouling ❓
  const yBoot = T + spec.bootH; // pita gelap boot-top ❓
  g.add(meshOf(bandGeometry(allTris, -Infinity, yAF), mats.antifouling, 'hullBottom'));
  g.add(meshOf(bandGeometry(allTris, yAF, yBoot), mats.boot, 'hullBootTop'));
  g.add(meshOf(bandGeometry(allTris, yBoot, Infinity), mats.hull, 'hullTopsides'));

  // garis tepi dek (sisi kanan) dari stem → transom → sisi kiri → stem
  const topS = us.map((u, i) => ({ p: grid[i][nV].clone(), u }));
  const trW = topS[0].p.z;
  const deckPath = [];
  for (let i = nU; i >= 0; i--) deckPath.push({ p: topS[i].p.clone(), u: us[i], side: 1 });
  const nTrans = 10;
  for (let k = 1; k < nTrans; k++) {
    const z = trW - (2 * trW * k) / nTrans;
    deckPath.push({ p: new THREE.Vector3(topS[0].p.x, topS[0].p.y, z), u: 0, side: 0 });
  }
  for (let i = 0; i <= nU; i++) deckPath.push({ p: mirror(topS[i].p), u: us[i], side: -1 });
  // normal keluar horizontal per titik jalur
  for (let k = 0; k < deckPath.length; k++) {
    const a = deckPath[Math.max(0, k - 1)].p;
    const b = deckPath[Math.min(deckPath.length - 1, k + 1)].p;
    const t = b.clone().sub(a).setY(0).normalize();
    // jalur berjalan searah jarum jam dilihat dari atas (kanan → buritan → kiri): keluar = (t.z, 0, -t.x)·(-1)
    const out = new THREE.Vector3(t.z, 0, -t.x);
    if (k === 0 || k === deckPath.length - 1) out.set(1, 0, 0);
    deckPath[k].out = out.normalize();
  }

  // --- Dek utama (mengikuti sheer, dari kiri ke kanan) ---
  const deckRows = [];
  const nZ = 6;
  for (let i = 0; i <= nU; i++) {
    const p = topS[i].p;
    const row = [];
    for (let k = 0; k <= nZ; k++) {
      const hz = Math.max(p.z, 0.003);
      const z = -hz + (2 * hz * k) / nZ;
      row.push(new THREE.Vector3(p.x, p.y, z));
    }
    deckRows.push(row);
  }
  g.add(meshOf(gridGeometry(deckRows, { flip: true, uvTile: 1.2 }), mats.deck, 'mainDeck'));

  // --- Bulwark: pelat luar + pelat dalam + bibir atas; lubang buang air (freeing port) nyata ---
  const H = spec.bulwarkH;
  const tW = 0.025; // tebal pelat bulwark (dibesarkan agar terbaca) ❓
  const hg = 0.24; // tinggi lubang buang air ❓
  const flareOf = (pt) => (pt.side === 0 ? 0.04 : 0.05 + 0.14 * sstep(0.6, 1, pt.u)) * H;
  const portGaps = spec.freeingPortsU; // daftar [u0, u1] di dek buritan (kedua sisi)
  const inGap = (pt) => pt.side !== 0 && portGaps.some(([a, b]) => pt.u >= a && pt.u <= b);
  const bwOuterAt = (pt, h) => pt.p.clone().addScaledVector(pt.out, flareOf(pt) * (h / H)).add(new THREE.Vector3(0, h, 0));
  const bwInnerAt = (pt, h) => bwOuterAt(pt, h).addScaledVector(pt.out, -tW);
  const bOuterLow = [];
  const bInnerLow = [];
  const bCap = [];
  const BW = deckPath;
  for (const pt of BW) {
    bOuterLow.push([bwOuterAt(pt, -0.002), bwOuterAt(pt, hg)]);
    bInnerLow.push([bwInnerAt(pt, hg), bwInnerAt(pt, -0.04)]); // tertanam di dek agar tidak bercelah
    bCap.push([bwOuterAt(pt, H), bwInnerAt(pt, H)]);
  }
  // pita atas penuh
  // jalur dek berjalan searah jarum jam dari atas → semua lembar bulwark dibalik agar normal keluar
  // pita atas dibagi tiga; pita tengah berlubang nyata untuk fairlead (lubang tali tambat)
  const { path: bwCut, chocks } = cutChocks(BW, spec);
  const band = (list, h0, h1) => {
    g.add(meshOf(gridGeometry(list.map((pt) => [bwOuterAt(pt, h0), bwOuterAt(pt, h1)]), { flip: true, uvTile: 1.6 }), mats.hull, 'bulwarkOuter'));
    g.add(meshOf(gridGeometry(list.map((pt) => [bwInnerAt(pt, h1), bwInnerAt(pt, h0)]), { flip: true, uvTile: 1.6 }), mats.bulwarkIn, 'bulwarkInner'));
  };
  const [hc0, hc1] = [H * CHOCK.h - CHOCK.hh, H * CHOCK.h + CHOCK.hh];
  band(bwCut, hg, hc0);
  band(bwCut, hc1, H);
  let from = 0;
  for (const c of chocks) {
    band(bwCut.slice(from, c.i0 + 1), hc0, hc1);
    from = c.i1;
    const n0 = bwOuterAt(c.pt, H).sub(bwOuterAt(c.pt, 0)).normalize();
    c.pos = bwOuterAt(c.pt, H * CHOCK.h).addScaledVector(c.pt.out, -tW / 2);
    c.up = n0;
  }
  band(bwCut.slice(from), hc0, hc1);
  g.add(meshOf(gridGeometry(bCap, { flip: true, uvTile: 1.6 }), mats.bulwarkIn, 'bulwarkCap'));
  // pita bawah dengan celah lubang buang air
  const segs = [];
  let cur = [];
  for (let k = 0; k < BW.length; k++) {
    if (inGap(BW[k])) {
      if (cur.length > 1) segs.push(cur);
      cur = [];
    } else cur.push(k);
  }
  if (cur.length > 1) segs.push(cur);
  const portEdges = [];
  for (const s of segs) {
    g.add(meshOf(gridGeometry(s.map((k) => bOuterLow[k]), { flip: true, uvTile: 1.6 }), mats.hull, 'bulwarkOuter'));
    g.add(meshOf(gridGeometry(s.map((k) => bInnerLow[k]), { flip: true, uvTile: 1.6 }), mats.bulwarkIn, 'bulwarkInner'));
    portEdges.push(s[0], s[s.length - 1]);
  }
  // pipi & ambang atas lubang buang air
  for (let k = 0; k < BW.length - 1; k++) {
    const a = inGap(BW[k]);
    const b = inGap(BW[k + 1]);
    if (a !== b) {
      const kk = a ? k + 1 : k; // titik pinggir yang padat
      const pt = BW[kk];
      const toGap = BW[a ? k : k + 1].p.clone().sub(pt.p).normalize(); // pipi menghadap ke dalam lubang
      const cg = gridGeometry([[bwOuterAt(pt, 0), bwOuterAt(pt, hg)], [bwInnerAt(pt, 0), bwInnerAt(pt, hg)]], { uvTile: 1 });
      const nz = new THREE.Vector3().fromBufferAttribute(cg.attributes.normal, 0);
      g.add(meshOf(nz.dot(toGap) >= 0 ? cg : gridGeometry([[bwOuterAt(pt, 0), bwOuterAt(pt, hg)], [bwInnerAt(pt, 0), bwInnerAt(pt, hg)]], { flip: true, uvTile: 1 }), mats.bulwarkIn, 'freeingPortCheek'));
    }
    if (a && b) {
      const p0 = BW[k];
      const p1 = BW[k + 1];
      g.add(meshOf(gridGeometry([[bwOuterAt(p0, hg), bwInnerAt(p0, hg)], [bwOuterAt(p1, hg), bwInnerAt(p1, hg)]], { uvTile: 1 }), mats.bulwarkIn, 'freeingPortSoffit'));
    }
  }
  void portEdges;

  // rel atas bulwark (pipa setengah bulat)
  const loop = BW.slice(0, -1); // titik awal & akhir sama di stem → kurva tertutup tanpa takik
  const railPts = loop.map((pt) => bwOuterAt(pt, H).addScaledVector(pt.out, -tW / 2).add(new THREE.Vector3(0, 0.035, 0)));
  const railCurve = new THREE.CatmullRomCurve3(railPts, true, 'centripetal');
  g.add(nm('bulwarkTopRail', tubeAdaptive(railCurve, 0.05, mats.bulwarkIn)));

  // penyangga bulwark (stay) di sisi dalam tiap ±1,2 m
  const stayGeo = (() => {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.lineTo(0.38, 0);
    s.lineTo(0.06, H - 0.12);
    s.lineTo(0, H - 0.12);
    s.closePath();
    return s;
  })();
  let acc = 0;
  for (let k = 1; k < BW.length; k++) {
    acc += BW[k].p.distanceTo(BW[k - 1].p);
    if (acc < 1.2) continue;
    acc = 0;
    const pt = BW[k];
    if (inGap(pt) || pt.u > 0.93 || chocks.some((c) => c.pt.p.distanceTo(pt.p) < 0.5)) continue;
    const st = extrude(stayGeo, 0.014, mats.bulwarkIn, { bevel: 0.003 });
    st.geometry.translate(0, 0, -0.007);
    const base = bwInnerAt(pt, 0);
    st.position.copy(base);
    // sumbu lokal x = ke dalam (−out), y = atas, z = tangen
    const inward = pt.out.clone().negate();
    const tang = new THREE.Vector3().crossVectors(inward, new THREE.Vector3(0, 1, 0)).normalize();
    st.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(inward, new THREE.Vector3(0, 1, 0), tang));
    g.add(nm('bulwarkStay', st));
  }

  // --- Rubbing strake (pelat gesek) atas & bawah ---
  // titiknya diambil dari kulit lambung 12 cm di bawah tepi dek, jadi tetap menempel di sudut buritan
  const rubTop = loop.map((pt) => {
    const y = pt.p.y - 0.12;
    const s = P(pt.u, vAtY(pt.u, y) ?? 1);
    const z = pt.side === 0 ? (pt.p.z * s.z) / trW : pt.side * s.z;
    return new THREE.Vector3(s.x, y, z).addScaledVector(pt.out, 0.07);
  });
  const rubCurve = new THREE.CatmullRomCurve3(rubTop, true, 'centripetal');
  g.add(nm('rubbingStrake', tubeAdaptive(rubCurve, 0.1, mats.rubBar)));
  for (const side of [1, -1]) {
    const pts = [];
    for (let i = 0; i <= nU; i++) {
      const u = us[i];
      if (u < 0.04 || u > 0.86) continue;
      const y = sheer(u) - spec.rub2Drop;
      const v = vAtY(u, y);
      if (v === null) continue;
      const p = P(u, v);
      const nn = nrm[i][Math.min(nV, Math.round(v * nV))].clone();
      const out = new THREE.Vector3(nn.x, 0, nn.z).normalize();
      p.addScaledVector(out, 0.06);
      if (side < 0) {
        p.z = -p.z;
      }
      pts.push(p);
    }
    const c = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
    g.add(nm('rubbingStrakeLower', tubeAdaptive(c, 0.085, mats.rubBar)));
    capTubeEnds(g, c, 0.085, mats.rubBar, 'rubbingStrakeLower');
  }

  // --- Stem bar (batang haluan) menutup sambungan kiri-kanan ---
  {
    const pts = [];
    for (let j = 0; j <= nV; j++) pts.push(grid[nU][j].clone().add(new THREE.Vector3(0.02, 0, 0)));
    const c = new THREE.CatmullRomCurve3(pts);
    g.add(nm('stemBar', tube(c, 0.06, mats.hull, 40)));
  }

  // --- Skeg tengah ---
  {
    const uF = 0.4;
    const uA = 0.17;
    const uT = 0.125;
    const s = new THREE.Shape();
    s.moveTo(xS + uF * F.L, 0);
    s.lineTo(xS + uA * F.L, 0);
    s.lineTo(xS + uT * F.L, F.yBot(uT) + 0.25);
    for (let k = 0; k <= 12; k++) {
      const u = uT + ((uF - uT) * k) / 12;
      s.lineTo(xS + u * F.L, F.yBot(u) + 0.25);
    }
    s.closePath();
    const sk = extrude(s, spec.skegT, mats.antifouling, { bevel: 0.02 });
    sk.geometry.translate(0, 0, -spec.skegT / 2);
    g.add(nm('skeg', sk));
  }

  // --- Propulsi: poros, braket, propeler, nozzle, kemudi ---
  const prop = spec.prop;
  const moving = { propellers: [], rudders: [] };
  for (const side of [1, -1]) {
    const z = side * prop.z;
    const y = prop.y;
    // titik keluar poros dari lambung
    let lo = prop.x;
    let hi = prop.x + F.L * 0.4;
    for (let k = 0; k < 40; k++) {
      const m = (lo + hi) / 2;
      if (bottomY(m, z) > y) lo = m;
      else hi = m;
    }
    const xExit = hi;
    const shaftR = 0.085 * prop.R + 0.02;
    g.add(pipeBetween(new THREE.Vector3(prop.x - 0.05, y, z), new THREE.Vector3(xExit + 0.4, y, z), shaftR, mats.steel, 'propShaft'));
    // boss tabung buritan (stern tube) mengikuti lambung
    const boss = lathe([[0.001, 0], [shaftR * 2.6, 0], [shaftR * 2.2, 0.6], [shaftR * 1.5, 1.1], [0.001, 1.1]], mats.antifouling);
    boss.rotation.z = Math.PI / 2;
    boss.position.set(xExit + 0.45, y, z);
    g.add(nm('sternTubeBoss', boss));
    // braket A (A-bracket): bossing + 2 lengan ke lambung
    const xb = prop.x + 0.42 * prop.R + 0.35;
    const bs = cyl(shaftR * 2.0, shaftR * 2.0, 0.5, mats.antifouling);
    bs.rotation.z = Math.PI / 2;
    bs.position.set(xb, y, z);
    g.add(nm('shaftBracketBoss', bs));
    const yUp = bottomY(xb, z);
    const zIn = z - side * 0.9;
    const yIn = bottomY(xb, zIn);
    const legUp = pipeBetween(new THREE.Vector3(xb, y, z), new THREE.Vector3(xb, yUp + 0.15, z), 0.07, mats.antifouling, 'shaftBracketLeg', 24);
    legUp.scale.set(0.55, 1, 1.6);
    g.add(legUp);
    g.add(pipeBetween(new THREE.Vector3(xb, y, z), new THREE.Vector3(xb, yIn + 0.15, zIn), 0.07, mats.antifouling, 'shaftBracketLeg', 24));

    // propeler (bergerak)
    const pp = new THREE.Group();
    pp.name = side > 0 ? 'propellerStbd' : 'propellerPort';
    pp.position.set(prop.x, y, z);
    const hubR = 0.19 * prop.R;
    const hub = lathe([[0.001, -0.32 * prop.R], [hubR * 0.6, -0.3 * prop.R], [hubR, -0.15 * prop.R], [hubR, 0.18 * prop.R], [hubR * 0.85, 0.24 * prop.R], [0.001, 0.26 * prop.R]], mats.bronze, 36);
    hub.rotation.z = -Math.PI / 2; // sumbu lathe Y → +X, ujung runcing ke belakang (-X)
    pp.add(nm('propellerHub', hub));
    const R = prop.R;
    const bS = new THREE.Shape();
    bS.moveTo(-0.16 * R, hubR * 0.6);
    bS.bezierCurveTo(0.2 * R, 0.25 * R, 0.36 * R, 0.66 * R, 0.08 * R, 0.985 * R);
    bS.bezierCurveTo(-0.14 * R, 0.99 * R, -0.34 * R, 0.6 * R, -0.18 * R, hubR * 0.6);
    for (let b = 0; b < 4; b++) {
      const bm = extrude(bS, 0.05 * R, mats.bronze, { bevel: 0.012, curveSegments: 10 });
      bm.geometry.translate(0, 0, -0.025 * R);
      const holder = new THREE.Group();
      holder.rotation.x = (b * Math.PI) / 2 + (side > 0 ? 0.3 : -0.3);
      bm.rotation.y = Math.PI / 2 + side * 0.5; // pitch daun ❓
      holder.add(bm);
      pp.add(holder);
      bm.name = 'propellerBlade';
    }
    moving.propellers.push({ obj: pp, dir: side });

    // Kort nozzle (preset 3.200 HP)
    if (spec.nozzle) {
      const ri = R + 0.03;
      const len = R * 1.0;
      const th = 0.17 * R;
      const prof = [];
      const N = 12;
      // permukaan luar dari belakang → depan (normal lathe keluar), lalu dalam dari depan → belakang
      for (let k = N; k >= 0; k--) {
        const t = k / N; // 0 = depan (masuk), 1 = belakang
        prof.push([ri + 0.012 + th * Math.pow(Math.sin((Math.PI / 2) * (1 - t)), 0.7), len / 2 - t * len]);
      }
      for (let k = 0; k <= N; k++) {
        const t = k / N;
        prof.push([ri + 0.06 * R * Math.max(0, 0.22 - t) / 0.22, len / 2 - t * len]);
      }
      prof.push(prof[0]);
      const nz = lathe(prof, mats.antifouling);
      nz.rotation.z = -Math.PI / 2; // sumbu Y lathe → +X: mulut masuk di depan
      nz.position.set(prop.x, y, z);
      g.add(nm('kortNozzle', nz));
      // pelat penopang nozzle ke lambung
      const top = y + ri + th + 0.12 * R;
      const yH = bottomY(prop.x, z);
      if (yH > top - 0.05) {
        const plate = rbox(len * 0.7, yH - top + 0.25, 0.09, mats.antifouling, { bevel: 0.01, seg: 1 });
        plate.position.set(prop.x, (yH + top) / 2 + 0.05, z);
        g.add(nm('nozzleHeadbox', plate));
      }
    }

    // kemudi (bergerak) — pivot di poros kemudi
    const rx = prop.rudderX;
    // puncak daun di bawah titik lambung terendah dalam area sapuan kemudi ±35° (celah ≥ 0,1 m)
    let yTopHull = Infinity;
    for (let dx = -0.85 * R0(prop); dx <= 0.5 * R0(prop); dx += 0.1) for (let dz = -0.85 * R0(prop); dz <= 0.85 * R0(prop); dz += 0.1) yTopHull = Math.min(yTopHull, bottomY(rx + dx, z + dz));
    const yStock = bottomY(rx, z);
    const yBotR = y - R * 0.92;
    const hR = yTopHull - 0.1 - yBotR;
    const chord = 1.3 * R;
    const rp = new THREE.Group();
    rp.name = side > 0 ? 'rudderStbd' : 'rudderPort';
    rp.position.set(rx, yBotR, z);
    const blade = rudderFoil(chord, hR, 0.17 * chord, mats.antifouling);
    blade.position.y = hR / 2;
    rp.add(nm('rudderBlade', blade));
    const stockLen = yStock - yBotR - hR + 0.3;
    const stock = cyl(0.07 * R + 0.03, 0.07 * R + 0.03, stockLen, mats.steel);
    stock.position.y = hR + stockLen / 2;
    rp.add(nm('rudderStock', stock));
    const capR = cyl(0.13 * R, 0.13 * R, 0.08, mats.antifouling);
    capR.position.y = hR + 0.02;
    rp.add(nm('rudderTopPlate', capR));
    moving.rudders.push(rp);
    // dudukan poros kemudi di lambung (rudder trunk)
    const trunk = cyl(0.12 * R + 0.04, 0.16 * R + 0.06, 0.35, mats.antifouling);
    trunk.position.set(rx, yStock + 0.05, z);
    g.add(nm('rudderTrunk', trunk));
    // anoda di lambung dekat kemudi
    const an = rbox(0.5, 0.08, 0.2, mats.zinc, { bevel: 0.01, seg: 1 });
    an.position.set(rx + 1.0, bottomY(rx + 1.0, z * 0.55) - 0.035, z * 0.55);
    g.add(nm('zincAnode', an));
  }
  // anoda di skeg kiri-kanan
  for (const side of [1, -1]) {
    const x = xS + 0.3 * F.L;
    const an = rbox(0.55, 0.22, 0.07, mats.zinc, { bevel: 0.01, seg: 1 });
    an.position.set(x, 0.35, side * (spec.skegT / 2 + 0.03));
    g.add(nm('zincAnode', an));
  }

  // --- Ban fender di lambung + tali gantung ---
  // Ban bertumpu di kedua pelat gesek, digantung 2 tali yang melilit ban, naik lewat bibir bulwark,
  // lalu terikat di mata pelat sisi dalam. ❓ asumsi: 2 tali per ban, letak mata pelat
  const tyreR = spec.tyreR;
  const tyreT = 0.13;
  const tyreGeo = ringLathe(tyreR, tyreT, mats.rubber, 10).geometry;
  const yTyre = -(0.12 + spec.rub2Drop) / 2;
  const tyreOut = 0.07 + 0.1 + tyreT - 0.01;
  const tyres = [];
  const pathAt = (side, key, val) => { // titik garis dek pada u (sisi) atau z (transom)
    for (let k = 1; k < BW.length; k++) {
      const [a, b] = [BW[k - 1], BW[k]];
      if (side ? a.side !== side || b.side !== side : a.side !== 0 && b.side !== 0) continue;
      const [va, vb] = key === 'u' ? [a.u, b.u] : [a.p.z, b.p.z];
      if ((va - val) * (vb - val) > 0) continue;
      const f = (val - va) / (vb - va || 1);
      return { p: a.p.clone().lerp(b.p, f), u: a.u + (b.u - a.u) * f, side, out: a.side === 0 || b.side === 0 ? new THREE.Vector3(-1, 0, 0) : a.out.clone().lerp(b.out, f).normalize() };
    }
    return null;
  };
  for (const u of spec.tyreU) for (const side of [1, -1]) tyres.push(pathAt(side, 'u', u));
  for (const s of [1, -1]) tyres.push(pathAt(0, 'z', s * TYRE_Z * trW)); // 2 ban sudut transom; tengahnya untuk nama kapal
  const tyreMesh = new THREE.InstancedMesh(tyreGeo, mats.rubber, tyres.length);
  const q = new THREE.Quaternion();
  const mtx = new THREE.Matrix4();
  tyres.forEach((pt, i) => {
    const o = pt.out;
    const c = pt.p.clone().addScaledVector(o, tyreOut).add(new THREE.Vector3(0, yTyre, 0));
    q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), o);
    mtx.compose(c, q, new THREE.Vector3(1, 1, 1));
    tyreMesh.setMatrixAt(i, mtx);
    const tang = new THREE.Vector3(-o.z, 0, o.x);
    const rr = 0.018;
    for (const s of [-1, 1]) {
      const a = s * 0.5; // sudut titik ikat dari puncak ban (rad)
      const rad = new THREE.Vector3(0, Math.cos(a), 0).addScaledVector(tang, Math.sin(a));
      const ring = c.clone().addScaledVector(rad, tyreR);
      const loop = [];
      for (let k = 0; k < 10; k++) {
        const t = (k / 10) * Math.PI * 2;
        loop.push(ring.clone().addScaledVector(rad, Math.cos(t) * (tyreT + rr * 0.7)).addScaledVector(o, Math.sin(t) * (tyreT + rr * 0.7)));
      }
      g.add(nm('tyreFenderRope', tube(new THREE.CatmullRomCurve3(loop, true), rr, mats.rope, 10, facets(5))));
      const at = (h, d) => bwOuterAt(pt, h).addScaledVector(o, d).addScaledVector(tang, s * tyreR * Math.sin(0.5));
      const isAft = pt.side === 0;
      const rO = isAft ? 0.155 : 0.062; // jari-jari pipa yang dilewati tali + setengah tali
      const yR = isAft ? H + 0.12 : H + 0.035;
      const rope = [
        ring.clone().addScaledVector(rad, tyreT + rr),
        at(yR - 0.06, rO), at(yR, rO), at(yR + rO + 0.016, -0.012), at(yR, -rO - 0.025), at(H - 0.2, -0.085), at(H - 0.34, -0.08),
      ];
      g.add(nm('tyreFenderRope', tube(new THREE.CatmullRomCurve3(rope, false, 'centripetal'), rr, mats.rope, 16, facets(5))));
      const eye = rbox(0.09, 0.09, 0.09, mats.bulwarkIn, { bevel: 0 });
      eye.position.copy(at(H - 0.36, -0.075));
      eye.rotation.y = Math.atan2(o.x, o.z);
      g.add(nm('tyreFenderEye', eye));
    }
  });
  tyreMesh.name = 'tyreFender';
  tyreMesh.castShadow = true;
  tyreMesh.receiveShadow = true;
  g.userData.instanced = [tyreMesh];

  // --- Fender haluan: silinder karet tegak di stem + sabuk lengkung di bibir haluan ---
  {
    const pts = [];
    const yLo = T + 0.45;
    const yHi = sheer(1) + spec.bulwarkH * 0.85;
    for (let k = 0; k <= 14; k++) {
      const y = yLo + ((yHi - yLo) * k) / 14;
      let x;
      if (y <= sheer(1)) {
        const v = vAtY(1, y) ?? 1;
        x = P(1, v).x;
      } else {
        x = deckPath[0].p.x + flareOf(deckPath[0]) * ((y - sheer(1)) / spec.bulwarkH);
      }
      pts.push(new THREE.Vector3(x + 0.3, y, 0));
    }
    const c = new THREE.CatmullRomCurve3(pts);
    g.add(nm('bowFender', tubeAdaptive(c, 0.32, mats.rubber, { maxErr: 0.012 })));
    capTubeEnds(g, c, 0.32, mats.rubber, 'bowFender');
    // sabuk fender lengkung di sekitar haluan (setinggi tepi dek)
    const belt = [];
    for (let k = 0; k < BW.length; k++) {
      const pt = BW[k];
      if (pt.side === 0 || pt.u < 0.86) continue;
      belt.push({ k, p: pt.p.clone().addScaledVector(pt.out, 0.2).add(new THREE.Vector3(0, -0.3, 0)) });
    }
    belt.sort((a, b) => a.k - b.k);
    const bc = new THREE.CatmullRomCurve3(belt.map((b) => b.p), false, 'centripetal');
    g.add(nm('bowFenderBelt', tubeAdaptive(bc, 0.2, mats.rubber, { maxDeg: 8, maxErr: 0.012 })));
    capTubeEnds(g, bc, 0.2, mats.rubber, 'bowFenderBelt');
  }

  // --- Nama kapal (haluan kiri-kanan & transom) + skala sarat ---
  const nameTex = canvasTexture(1024, 160, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#f2f2ee';
    ctx.font = 'bold 118px Inter, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(name, w / 2, h / 2 + 6);
  });
  const nameW = 0.9 * spec.bulwarkH * 4.4;
  for (const side of [1, -1]) {
    const pts = BW.filter((pt) => pt.side === side && pt.u > 0.74 && pt.u < 0.93);
    if (pts.length < 2) continue;
    // ruas sepanjang nameW mulai ±u 0,77
    const curve = new THREE.CatmullRomCurve3(pts.map((pt) => bwOuterAt(pt, spec.bulwarkH * 0.5)));
    const outs = pts.map((pt) => pt.out);
    const total = curve.getLength();
    const s0 = Math.max(0, total * 0.5 - nameW / 2);
    const s1 = Math.min(total, s0 + nameW);
    const pointAt = (s, t) => {
      const sl = 1 - s; // teks terbaca dari luar di kedua sisi
      const uu = (s0 + (s1 - s0) * sl) / total;
      const p = curve.getPointAt(uu);
      const n = outs[Math.min(outs.length - 1, Math.round(uu * (outs.length - 1)))];
      const h = (t - 0.5) * spec.bulwarkH * 0.55;
      return { p: p.clone().add(new THREE.Vector3(0, h, 0)).addScaledVector(n, (flareOf({ side, u: 0.85 }) / H) * h), n };
    };
    g.add(conformalDecal(pointAt, 12, 1, nameTex, 'tugNameBow'));
  }
  {
    const regTex = canvasTexture(1024, 300, (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#f2f2ee';
      ctx.textAlign = 'center';
      ctx.font = 'bold 120px Inter, Arial, sans-serif';
      ctx.fillText(name, w / 2, 125);
      ctx.font = 'bold 86px Inter, Arial, sans-serif';
      ctx.fillText(regPort, w / 2, 250);
    });
    const yC = sheer(0) - 0.62;
    const w = Math.min(3.0, 2 * (TYRE_Z * trW - spec.tyreR - 0.2)); // di antara dua ban sudut
    const pointAt = (s, t) => {
      const y = yC + (t - 0.5) * w * 0.27;
      const z = (s - 0.5) * w; // dilihat dari belakang: kanan = +Z
      const v = vAtY(0, y) ?? 1;
      const x = P(0, v).x;
      const n = new THREE.Vector3(-1, -spec.transomRake, 0).normalize();
      return { p: new THREE.Vector3(x, y, z), n };
    };
    g.add(conformalDecal(pointAt, 1, 1, regTex, 'tugNameTransom'));
  }
  // skala sarat (angka dm, tiap 20 cm) di haluan & buritan kedua sisi
  const draftTex = (span) =>
    canvasTexture(128, Math.round(512 * span), (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#f2f2ee';
      ctx.font = 'bold 54px Inter, Arial, sans-serif';
      ctx.textAlign = 'center';
      for (let dm = 0; dm <= span * 10 + 1e-6; dm += 2) {
        const yy = h - (dm / 10 / span) * h;
        if (yy < 52) continue; // angka teratas yang tidak muat dilewati, bukan digeser menumpuk
        ctx.fillText(String(Math.round((T - 1.0) * 10 + dm)), w / 2, yy - 4);
      }
    });
  // haluan: di belakang kantong jangkar dan berhenti di bawah sabuk fender ❓
  const uBow = spec.anchorU - 1.35 / spec.loa;
  for (const uu of [0.2, uBow]) {
    const y0 = T - 1.0;
    const y1 = Math.min(T + 1.0, sheer(uu) - (uu === uBow ? 0.6 : spec.rub2Drop + 0.12)); // berhenti di bawah pelat gesek
    const span = Math.max(0.4, y1 - y0);
    const tex = draftTex(span);
    for (const side of [1, -1]) {
      const pointAt = (s, t) => {
        const y = y0 + t * span;
        const v = vAtY(uu, y);
        const p = v === null ? P(uu, 1) : P(uu, v);
        const i = us.findIndex((u) => u >= uu);
        const nn = nrm[Math.max(0, i)][Math.min(nV, Math.round((v ?? 1) * nV))].clone();
        const n = new THREE.Vector3(nn.x, nn.y * 0.2, nn.z).normalize();
        const tang = new THREE.Vector3(-n.z, 0, n.x).normalize();
        p.addScaledVector(tang, -(s - 0.5) * 0.24 * side); // kanan pembaca = +X di sisi kanan, -X di sisi kiri (tidak tercermin)
        if (side < 0) {
          p.z = -p.z;
          n.z = -n.z;
        }
        return { p, n };
      };
      g.add(conformalDecal(pointAt, 1, 8, tex, 'draftMark', { offset: 0.03 }));
    }
  }

  return { group: g, form: F, deckPath, chocks, bwOuterAt, bwInnerAt, moving, tyreMesh, nrm, us, grid };
}

// Lubang bidang air mengikuti garis air (R-WATER-01): air tidak tampak di dalam lambung
export function tugWaterCutout(spec) {
  const F = hullForm(spec);
  const pts = [];
  const n = 48;
  const side = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const v = F.vAtY(u, spec.draft);
    if (v === null) continue;
    const p = F.P(u, v);
    side.push([p.x, Math.max(0, p.z - 0.12)]);
  }
  for (const [x, z] of side) pts.push([x, z]);
  for (let i = side.length - 1; i >= 0; i--) pts.push([side[i][0], -side[i][1]]);
  return pts;
}

export { meshOf, at };
