// Lambung Kapal Tunda Pelabuhan ASD (HT): loft lambung lebar + skeg haluan dalam (escort skeg),
// dek utama mengikuti sheer, dan tanda sarat. Bulwark ada di bulwark.js, fender karet di fenders.js.
import * as THREE from 'three';
import { extrude, nm, canvasTexture, smoothCreased } from '../../../core/helpers.js';
import { asdHullForm, bandGeometry, gridGeometry, meshOf, conformalDecal } from './hull-form.js';
import { buildBulwark, bulwarkOuter } from './bulwark.js';
import { buildFenders } from './fenders.js';

export function buildHull(spec, mats, { name, regPort }) {
  const g = new THREE.Group();
  g.name = 'hullAssembly';
  const F = asdHullForm(spec);
  const { T, L, xS, sheer, P, vAtY, bottomY, uGrid, VB } = F;

  const nV = 24;
  const nB = Math.round(nV * VB);
  const us = uGrid(84);
  const nU = us.length - 1;
  const vs = Array.from({ length: nV + 1 }, (_, j) =>
    j <= nB ? (j / nB) * VB : VB + ((j - nB) / (nV - nB)) * (1 - VB)
  );

  // 1. Grid permukaan lambung (sisi kanan z >= 0) & normal halus
  const grid = us.map((u) => vs.map((v) => P(u, v)));
  const nrm = grid.map((col, i) =>
    col.map((_, j) => {
      const i0 = Math.max(0, i - 1), i1 = Math.min(nU, i + 1);
      const j0 = Math.max(0, j - 1), j1 = Math.min(nV, j + 1);
      const tu = grid[i1][j].clone().sub(grid[i0][j]);
      const tv = grid[i][j1].clone().sub(grid[i][j0]);
      const n = new THREE.Vector3().crossVectors(tu, tv);
      if (i === nU) n.set(1, 0, 0);
      if (j === 0) n.set(0, -1, 0);
      if (n.lengthSq() < 1e-12) n.set(0, 0, 1);
      return n.normalize();
    })
  );

  const mirror = (v) => new THREE.Vector3(v.x, v.y, -v.z);
  const tris = [];
  const pushTri = (a, b, c) => {
    if (b.p.clone().sub(a.p).cross(c.p.clone().sub(a.p)).lengthSq() > 1e-14) tris.push([a, b, c]);
  };
  for (let i = 0; i < nU; i++) {
    for (let j = 0; j < nV; j++) {
      const A = { p: grid[i][j], n: nrm[i][j] };
      const B = { p: grid[i + 1][j], n: nrm[i + 1][j] };
      const C = { p: grid[i + 1][j + 1], n: nrm[i + 1][j + 1] };
      const D = { p: grid[i][j + 1], n: nrm[i][j + 1] };
      pushTri(A, B, C);
      pushTri(A, C, D);
      const m = (o) => ({ p: mirror(o.p), n: mirror(o.n) });
      pushTri(m(A), m(C), m(B));
      pushTri(m(A), m(D), m(C));
    }
  }

  // Penutup transom buritan (u = 0)
  const trN = new THREE.Vector3(-1, -spec.transomRake, 0).normalize();
  const trRow = grid[0];
  for (let j = 0; j < nV; j++) {
    const aR = { p: trRow[j], n: trN };
    const bR = { p: trRow[j + 1], n: trN };
    const aL = { p: mirror(trRow[j]), n: trN };
    const bL = { p: mirror(trRow[j + 1]), n: trN };
    pushTri(aL, aR, bR);
    pushTri(aL, bR, bL);
  }

  // Potong pita cat tepat di garis air (antifouling / boot-top / topsides)
  const yBoot0 = T - 0.14;
  const yBoot1 = T + spec.bootH;
  g.add(meshOf(smoothCreased(bandGeometry(tris, -Infinity, yBoot0), 35), mats.antifouling, 'hullBottom'));
  g.add(meshOf(smoothCreased(bandGeometry(tris, yBoot0, yBoot1), 35), mats.boot, 'hullBootTop'));
  g.add(meshOf(smoothCreased(bandGeometry(tris, yBoot1, Infinity), 35), mats.hull, 'hullTopsides'));

  // 2. Dek utama (mainDeck) mengikuti sheer & lebar tepi dek
  const deckRows = [];
  for (let i = 0; i <= nU; i++) {
    const pR = grid[i][nV];
    const pC = new THREE.Vector3(pR.x, pR.y + 0.04, 0); // sedikit camber 4 cm di tengah
    const pL = mirror(pR);
    deckRows.push([pL, pC, pR]);
  }
  g.add(meshOf(gridGeometry(deckRows, { flip: true, uvTile: 2.2 }), mats.deck, 'mainDeck'));

  // 3. Sirip skeg haluan dalam (bowSkeg) — penstabil manuver escort khas Damen ASD 📐
  {
    const x0 = xS + L * 0.42;
    const x1 = xS + L * 0.80;
    const yTop0 = bottomY(x0, 0) + 0.28;
    const yTop1 = bottomY(x1, 0) + 0.28;
    const ySkegBot = spec.hullDraft - spec.draft + 0.10; // dalam hingga dekat dasar thruster
    const sh = new THREE.Shape();
    sh.moveTo(x0, yTop0);
    sh.lineTo(x1, yTop1);
    sh.lineTo(x1 - 0.85, ySkegBot + 0.25);
    sh.lineTo(x0 + 0.55, ySkegBot);
    sh.closePath();
    const skegT = 0.34;
    const skeg = extrude(sh, skegT, mats.antifouling, { bevel: 0.015, curveSegments: 4, bevelSegments: 1 });
    skeg.geometry.translate(0, 0, -skegT / 2);
    g.add(nm('bowSkeg', skeg));
  }

  // 4-5. Bulwark berlubang buang air & seluruh fender karet
  g.add(buildBulwark(spec, F, mats, us));
  g.add(buildFenders(spec, F, mats, bulwarkOuter(spec, F)));

  // 6. Tanda sarat (draftMark) & pelat nama di transom
  {
    const regTex = canvasTexture(1024, 280, (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#f2f2ee';
      ctx.textAlign = 'center';
      ctx.font = 'bold 110px Inter, Arial, sans-serif';
      ctx.fillText(name, w / 2, 118);
      ctx.font = 'bold 78px Inter, Arial, sans-serif';
      ctx.fillText(regPort, w / 2, 232);
    });
    const p0 = grid[0][nV];
    const wTxt = Math.min(4.8, p0.z * 1.25);
    const yC = p0.y - 0.80; // turun agar tidak tertutup fender transom (r 0,17 m)
    const ptAt = (s, t) => ({
      p: new THREE.Vector3(p0.x - 0.04, yC + (t - 0.5) * 0.78, (s - 0.5) * wTxt),
      n: new THREE.Vector3(-1, -spec.transomRake, 0).normalize(),
    });
    g.add(conformalDecal(ptAt, 1, 1, regTex, 'draftMark', { offset: 0.04 }));
  }
  {
    // Angka = sarat total (dm) tiap 20 cm pada ketinggian sebenarnya; garis air = spec.draft (termasuk thruster) 📐
    // Buritan berhenti di bawah pelat gesek kedua, haluan di bawah bantalan W
    for (const [uu, drop] of [[0.18, 0.88], [0.86, 1.0]]) {
      const y0 = T - 0.65;
      const y1 = sheer(uu) - drop;
      const span = y1 - y0;
      const dmTex = canvasTexture(128, Math.round(400 * span), (ctx, w, h) => {
        ctx.clearRect(0, 0, w, h);
        ctx.fillStyle = '#f4f4f0';
        ctx.font = 'bold 56px Inter, Arial, sans-serif';
        ctx.textAlign = 'center';
        for (let dm = Math.ceil(((y0 - T + spec.draft) * 10) / 2) * 2; ; dm += 2) {
          const yy = h * (1 - (T + dm / 10 - spec.draft - y0) / span);
          if (yy < 46) break;
          ctx.fillText(String(dm), w / 2, yy - 2); // kaki angka = garis sarat
        }
      });
      for (const side of [-1, 1]) {
        const ptAt = (s, t) => {
          const y = y0 + t * (y1 - y0);
          const v = vAtY(uu, y) ?? 0.9;
          const p = P(uu, v);
          // × side: arah baca dibalik di sisi kiri agar angka tidak tercermin (R-MESH-02)
          const n = new THREE.Vector3(uu > 0.5 ? 0.25 : -0.1, 0, side).normalize();
          return { p: new THREE.Vector3(p.x + (s - 0.5) * 0.26 * side, y, side * p.z), n };
        };
        g.add(conformalDecal(ptAt, 1, 6, dmTex, 'draftMark', { offset: 0.035 }));
      }
    }
  }

  return { group: g, form: F };
}
