// Lambung kapal pandu (PB): loft penampang deep-V terindeks (antifouling, boot-top, topsides),
// dek utama ber-camber, fender karet D-profile keliling rapat, tulisan PILOT di lambung,
// serta merakit propulsi & platform penyelamat buritan dari propulsion.js.
import * as THREE from 'three';
import { rbox, at, nm, pipeBetween, applyBoxUV, canvasTexture, smoothCreased } from '../../../core/helpers.js';
import { hullForm, VC } from './hull-form.js';
import { buildPropulsion, buildSternRescuePlatform } from './propulsion.js';

const DEG = Math.PI / 180;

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
  applyBoxUV(g, 2.2);
  return g;
}

function meshOf(geo, mat, name) {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true;
  m.receiveShadow = true;
  return nm(name, m);
}

// Bangun segitiga lambung deep-V (kiri & kanan) + penutup transom dengan chine tegas
function buildHullTriangles(F) {
  const NU = 44;
  const NV1 = 8;
  const NV2 = 8;
  const us = F.uGrid(NU);
  const vs1 = Array.from({ length: NV1 + 1 }, (_, j) => (j / NV1) * VC);
  const vs2 = Array.from({ length: NV2 + 1 }, (_, j) => VC + (j / NV2) * (1 - VC));

  const tris = [];
  const addStrip = (vs) => {
    const NV = vs.length - 1;
    const grid = us.map((u) => vs.map((v) => F.P(u, v)));
    const norms = us.map((_, i) => vs.map((__, j) => {
      const i0 = Math.max(0, i - 1), i1 = Math.min(NU, i + 1);
      const j0 = Math.max(0, j - 1), j1 = Math.min(NV, j + 1);
      const du = grid[i1][j].clone().sub(grid[i0][j]);
      const dv = grid[i][j1].clone().sub(grid[i][j0]);
      const n = du.cross(dv);
      if (n.lengthSq() < 1e-12) n.set(i === NU ? 1 : 0, i === NU ? 0 : -1, i === NU ? 0 : 1);
      return n.normalize();
    }));

    for (let i = 0; i < NU; i++) {
      for (let j = 0; j < NV; j++) {
        const a = { p: grid[i][j], n: norms[i][j] };
        const b = { p: grid[i + 1][j], n: norms[i + 1][j] };
        const c = { p: grid[i + 1][j + 1], n: norms[i + 1][j + 1] };
        const d = { p: grid[i][j + 1], n: norms[i][j + 1] };
        tris.push([a, b, c], [a, c, d]);
        const mir = (v) => ({ p: new THREE.Vector3(v.p.x, v.p.y, -v.p.z), n: new THREE.Vector3(v.n.x, v.n.y, -v.n.z) });
        tris.push([mir(a), mir(c), mir(b)], [mir(a), mir(d), mir(c)]);
      }
    }
  };

  addStrip(vs1);
  addStrip(vs2);

  // Penutup transom (u = 0)
  const vAll = [...vs1, ...vs2.slice(1)];
  const nTr = new THREE.Vector3(-Math.cos(8 * DEG), -Math.sin(8 * DEG), 0).normalize();
  const topCenter = new THREE.Vector3(F.P(0, 1).x, F.P(0, 1).y, 0);
  for (let j = 0; j < vAll.length - 1; j++) {
    const p0 = F.P(0, vAll[j]);
    const p1 = F.P(0, vAll[j + 1]);
    tris.push([{ p: topCenter, n: nTr }, { p: p0, n: nTr }, { p: p1, n: nTr }]);
    tris.push([
      { p: topCenter, n: nTr },
      { p: new THREE.Vector3(p1.x, p1.y, -p1.z), n: nTr },
      { p: new THREE.Vector3(p0.x, p0.y, -p0.z), n: nTr },
    ]);
  }

  return tris;
}

// Dek utama ber-camber +5 cm di tengah
function buildMainDeck(F, mats) {
  const NU = 36;
  const us = F.uGrid(NU);
  const camber = 0.05;
  const pos = [];
  const pushTri = (a, b, c) => {
    pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
  };

  for (let i = 0; i < NU; i++) {
    const u0 = us[i], u1 = us[i + 1];
    const e0 = F.P(u0, 1), e1 = F.P(u1, 1);
    const c0 = new THREE.Vector3(e0.x, e0.y + camber, 0);
    const c1 = new THREE.Vector3(e1.x, e1.y + camber, 0);
    const l0 = new THREE.Vector3(e0.x, e0.y, -e0.z);
    const l1 = new THREE.Vector3(e1.x, e1.y, -e1.z);
    pushTri(c0, e0, e1);
    pushTri(c0, e1, c1);
    pushTri(c0, l1, l0);
    pushTri(c0, c1, l1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  applyBoxUV(g, 1.5);
  return meshOf(g, mats.deck, 'mainDeck');
}

// Fender karet D-profile tebal keliling (0,22 m) rapat pada bibir dek + transom
function buildPerimeterFender(F, spec, mats) {
  const group = new THREE.Group();
  group.name = 'perimeterFenderGroup';
  const fT = spec.fenderT;
  const fIn = 0.035;
  const fH = 0.25;

  const prof = [
    [-fIn, -fH * 0.48],
    [fT * 0.45, -fH * 0.46],
    [fT * 0.88, -fH * 0.28],
    [fT, 0],
    [fT * 0.88, fH * 0.28],
    [fT * 0.45, fH * 0.46],
    [-fIn, fH * 0.48],
  ];

  const NU = 36;
  const us = F.uGrid(NU);
  const ring = [];
  for (let i = 0; i <= NU; i++) {
    const p = F.P(us[i], 1);
    ring.push(new THREE.Vector3(p.x, p.y - 0.03, p.z));
  }
  for (let i = NU - 1; i >= 0; i--) {
    const p = F.P(us[i], 1);
    ring.push(new THREE.Vector3(p.x, p.y - 0.03, -p.z));
  }
  const nTr = 6;
  const trL = ring[ring.length - 1];
  const trR = ring[0];
  for (let k = 1; k < nTr; k++) {
    ring.push(trL.clone().lerp(trR, k / nTr));
  }

  const M = ring.length;
  const K = prof.length;
  const verts = [];
  for (let i = 0; i < M; i++) {
    const prev = ring[(i - 1 + M) % M];
    const curr = ring[i];
    const next = ring[(i + 1) % M];
    const tx = next.x - prev.x;
    const tz = next.z - prev.z;
    const len = Math.hypot(tx, tz) || 1;
    const nx = -tz / len;
    const nz = tx / len;
    const uApprox = F.uAtX(curr.x);
    const shoulderBoost = (uApprox > 0.65 && uApprox < 0.96) ? 1.12 : 1.0;

    const row = [];
    for (let j = 0; j < K; j++) {
      const [s, dy] = prof[j];
      const sc = s > 0 ? s * shoulderBoost : s;
      row.push(new THREE.Vector3(curr.x + nx * sc, curr.y + dy, curr.z + nz * sc));
    }
    verts.push(row);
  }

  const pos = [];
  for (let i = 0; i < M; i++) {
    const i1 = (i + 1) % M;
    for (let j = 0; j < K; j++) {
      const j1 = (j + 1) % K;
      const a = verts[i][j], b = verts[i1][j], c = verts[i1][j1], d = verts[i][j1];
      pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
      pos.push(a.x, a.y, a.z, c.x, c.y, c.z, d.x, d.y, d.z);
    }
  }
  const gRaw = new THREE.BufferGeometry();
  gRaw.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const g = smoothCreased(gRaw, 50);
  applyBoxUV(g, 0.8);
  group.add(meshOf(g, mats.rubber, 'perimeterFender'));

  const clampUs = [0.10, 0.25, 0.40, 0.55, 0.70, 0.84];
  for (const u of clampUs) {
    const p = F.P(u, 1);
    for (const sgn of [-1, 1]) {
      const strap = nm('fenderClamp', rbox(0.08, fH + 0.03, 0.05, mats.darkSteel, { bevel: 0.006, seg: 1 }));
      at(strap, p.x, p.y - 0.03, sgn * (p.z + fT * 0.42));
      group.add(strap);
    }
  }

  return group;
}

// Fender dorong haluan (bow push pad), fender diagonal bahu boarding, & strake karet chine
function buildPushFenders(F, spec, mats) {
  const g = new THREE.Group();
  g.name = 'pushFenders';
  const rDiag = 0.055 * Math.min(1.1, spec.k);
  const rStrake = 0.048 * Math.min(1.1, spec.k);

  // 1. 5 fender dorong karet diagonal di bahu kiri & kanan (zona tempel kapal besar)
  const uTops = [0.60, 0.66, 0.72, 0.78, 0.84];
  for (const sgn of [-1, 1]) {
    for (const uT of uTops) {
      const segs = 4;
      const pts = [];
      for (let i = 0; i <= segs; i++) {
        const f = i / segs;
        const u = Math.min(0.96, uT + f * 0.055);
        const v = 0.94 - f * 0.36;
        const p = F.P(u, v);
        pts.push(new THREE.Vector3(p.x, p.y, sgn * (p.z + 0.025)));
      }
      for (let i = 0; i < segs; i++) {
        g.add(pipeBetween(pts[i], pts[i + 1], rDiag, mats.rubber, 'diagonalFender', 10));
      }
    }

    // 2. Strake karet pelindung bawah sepanjang chine (u = 0.08..0.88)
    const NS = 16;
    const sPts = [];
    for (let i = 0; i <= NS; i++) {
      const u = 0.08 + (0.80 * i) / NS;
      const p = F.P(u, VC + 0.05);
      sPts.push(new THREE.Vector3(p.x, p.y, sgn * (p.z + 0.02)));
    }
    for (let i = 0; i < NS; i++) {
      g.add(pipeBetween(sPts[i], sPts[i + 1], rStrake, mats.rubber, 'lowerRubbingStrake', 10));
    }
  }

  // 3. Bantalan dorong karet tebal di ujung haluan (bow push fender)
  const bowPts = [];
  for (let i = 0; i <= 4; i++) {
    const v = 0.95 - (0.38 * i) / 4;
    const p = F.P(0.992, v);
    bowPts.push(new THREE.Vector3(p.x + 0.06, p.y, 0));
  }
  for (let i = 0; i < 4; i++) {
    g.add(pipeBetween(bowPts[i], bowPts[i + 1], 0.11 * Math.min(1.1, spec.k), mats.rubber, 'bowPushFender', 12));
  }

  return g;
}

// Tulisan PILOT kontras tinggi di lambung kiri & kanan (mengikuti lengkung lambung)
function buildHullPilotSign(F, spec, col) {
  if (typeof document === 'undefined') return null;
  const tex = canvasTexture(512, 160, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = col.signHull;
    ctx.font = '900 124px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('PILOT', w / 2, h / 2 + 4);
  });
  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    transparent: true,
    roughness: 0.45,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    depthWrite: false,
  });

  const group = new THREE.Group();
  group.name = 'pilotSignHull';
  const uStart = 0.34;
  const uEnd = 0.60;
  const N = 12;
  const yBot = F.T + 0.24 * spec.k;
  const yTop = yBot + 0.54 * spec.k;

  for (const sgn of [-1, 1]) {
    const pos = [];
    const uvs = [];
    const idx = [];
    for (let i = 0; i <= N; i++) {
      const t = i / N;
      const u = uStart + (uEnd - uStart) * t;
      const v0 = F.vAtY(u, yBot) ?? 0.6;
      const v1 = F.vAtY(u, yTop) ?? 0.9;
      const p0 = F.P(u, v0);
      const p1 = F.P(u, v1);
      const off = 0.018;
      pos.push(p0.x, p0.y, sgn * (p0.z + off));
      pos.push(p1.x, p1.y, sgn * (p1.z + off));
      // Kanan (+Z, dilihat ke -Z): kiri→kanan adalah -X→+X (t naik → ut = t).
      // Kiri (-Z, dilihat ke +Z): kiri→kanan adalah +X→-X (t naik → ut = 1 - t).
      const ut = sgn > 0 ? t : 1 - t;
      uvs.push(ut, 0, ut, 1);
      if (i < N) {
        const k = i * 2;
        if (sgn > 0) idx.push(k, k + 3, k + 1, k, k + 2, k + 3);
        else idx.push(k, k + 1, k + 3, k, k + 3, k + 2);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    const m = nm(sgn < 0 ? 'pilotSignPort' : 'pilotSignStbd', new THREE.Mesh(g, mat));
    m.receiveShadow = true;
    group.add(m);
  }
  return group;
}

export function buildHull(spec, mats, col) {
  const F = hullForm(spec);
  const group = new THREE.Group();
  group.name = 'hullAssembly';

  const tris = buildHullTriangles(F);
  const yBoot0 = F.T - 0.08;
  const yBoot1 = F.T + 0.14;
  group.add(meshOf(bandGeometry(tris, -Infinity, yBoot0), mats.antifouling, 'hullBottom'));
  group.add(meshOf(bandGeometry(tris, yBoot0, yBoot1), mats.boot, 'hullBootTop'));
  group.add(meshOf(bandGeometry(tris, yBoot1, Infinity), mats.hull, 'hullTopsides'));

  group.add(buildMainDeck(F, mats));
  group.add(buildPerimeterFender(F, spec, mats));
  group.add(buildPushFenders(F, spec, mats));

  const prop = buildPropulsion(F, spec, mats);
  group.add(prop.staticGroup);
  group.add(buildSternRescuePlatform(F, spec, mats));

  const pilotSign = buildHullPilotSign(F, spec, col);

  return {
    form: F,
    group,
    pilotSign,
    moving: { propellers: prop.propellers, rudders: prop.rudders },
    propPos: prop.propPos,
  };
}
