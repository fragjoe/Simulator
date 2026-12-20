// Lambung Kapal Tunda Pelabuhan ASD (HT): loft lambung lebar + skeg haluan dalam (escort skeg),
// dek utama mengikuti sheer, bulwark 1,05 m berlubang buang air, sistem fender dorong raksasa
// (fender silinder Ø 0,85 m + 2 baris W-fender karet bertingkat + D-fender sisi), dan tanda sarat.
import * as THREE from 'three';
import { cyl, rbox, extrude, tube, at, nm, canvasTexture, smoothCreased } from '../../../core/helpers.js';
import { asdHullForm, bandGeometry, gridGeometry, meshOf, conformalDecal, sstep } from './hull-form.js';

export function buildHull(spec, mats, { name, regPort }) {
  const g = new THREE.Group();
  g.name = 'hullAssembly';
  const F = asdHullForm(spec);
  const { T, L, xS, xB, sheer, sec, P, vAtY, bottomY, uGrid, VB } = F;

  const nU = 84;
  const nV = 24;
  const nB = Math.round(nV * VB);
  const us = uGrid(nU);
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

  // 4. Bulwark (dinding pagar lambung setinggi 1,05 m, miring masuk sedikit di haluan)
  const bwH = spec.bulwarkH;
  const bwT = 0.14;
  const bwOutR = [], bwInR = [], bwCapR = [];
  const bwOutL = [], bwInL = [], bwCapL = [];
  for (let i = 0; i <= nU; i++) {
    const u = us[i];
    const p = grid[i][nV];
    // Tumblehome / miring masuk ~10° di area haluan agar aman saat bersandar ke kapal besar
    const inset = (0.04 + 0.16 * sstep(0.55, 0.92, u));
    const hLoc = bwH * (1 + 0.12 * sstep(0.75, 1.0, u));
    const outBot = p.clone().add(new THREE.Vector3(0, -0.02, 0));
    const outTop = new THREE.Vector3(
      p.x - inset * sstep(0.82, 1.0, u) * 0.8,
      p.y + hLoc,
      Math.max(0, p.z - inset * (p.z > 0.1 ? 1 : 0))
    );
    const inDir = new THREE.Vector3(p.x > xB - 1.5 ? -1 : 0, 0, p.z > 0.1 ? -1 : 0).normalize();
    const inBot = p.clone().addScaledVector(inDir, bwT);
    const inTop = outTop.clone().addScaledVector(inDir, bwT);
    bwOutR.push([outBot, outTop]);
    bwInR.push([inBot, inTop]);
    bwCapR.push([outTop, inTop]);
    bwOutL.push([mirror(outBot), mirror(outTop)]);
    bwInL.push([mirror(inBot), mirror(inTop)]);
    bwCapL.push([mirror(outTop), mirror(inTop)]);
  }
  g.add(meshOf(gridGeometry(bwOutR, { flip: false }), mats.hull, 'bulwark'));
  g.add(meshOf(gridGeometry(bwInR, { flip: true }), mats.bulwarkIn, 'bulwark'));
  g.add(meshOf(gridGeometry(bwCapR, { flip: false }), mats.bulwarkCap, 'bulwark'));
  g.add(meshOf(gridGeometry(bwOutL, { flip: true }), mats.hull, 'bulwark'));
  g.add(meshOf(gridGeometry(bwInL, { flip: false }), mats.bulwarkIn, 'bulwark'));
  g.add(meshOf(gridGeometry(bwCapL, { flip: true }), mats.bulwarkCap, 'bulwark'));

  // Bulwark transom buritan + pengaku dalam bulwark (bulwark stays)
  {
    const pR = grid[0][nV];
    const wTr = Math.max(0.5, pR.z * 2 - 0.04);
    const aftBw = rbox(bwT, bwH - 0.01, wTr, mats.hull, { bevel: 0.01, seg: 1 });
    g.add(at(nm('bulwark', aftBw), pR.x + bwT * 0.4, pR.y + bwH * 0.5, 0));

    // Pengaku vertikal di sisi dalam bulwark kiri & kanan
    for (let u = 0.08; u <= 0.88; u += 0.08) {
      const p = P(u, 1);
      if (p.z < 0.8) continue;
      for (const side of [-1, 1]) {
        const stay = rbox(0.06, bwH * 0.85, 0.22, mats.bulwarkIn, { bevel: 0.008, seg: 1 });
        g.add(at(nm('bulwark', stay), p.x, p.y + bwH * 0.44, side * (p.z - bwT - 0.10)));
      }
    }
  }

  // 5. FENDER DORONG HALUAN RAKSASA (Ciri paling ikonik ASD Harbor Tug 📐)
  // 5a. Fender silinder karet raksasa Ø 0,85 m melengkung mengikuti bibir haluan atas
  const cylR = spec.bowFenderD / 2; // 0.425 m
  {
    const pts = [];
    const uStart = 0.72;
    const steps = 20;
    for (let k = -steps; k <= steps; k++) {
      const frac = Math.abs(k) / steps;
      const u = 1.0 - frac * (1.0 - uStart);
      const p = P(u, 1);
      const side = k < 0 ? -1 : 1;
      const z = k === 0 ? 0 : side * p.z;
      const outN = new THREE.Vector3(u > 0.9 ? 1.0 : 0.45, 0, side * (u > 0.95 ? 0.35 : 0.95)).normalize();
      if (k === 0) outN.set(1, 0, 0);
      pts.push(new THREE.Vector3(
        p.x + outN.x * (cylR * 0.72),
        p.y + bwH * 0.48,
        z + outN.z * (cylR * 0.72)
      ));
    }
    const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
    g.add(nm('bowCylinderFender', tube(curve, cylR, mats.rubber, 44, 20)));

    // Sabuk rantai / pelat pengikat fender silinder ke bulwark haluan
    for (let k = -4; k <= 4; k++) {
      const t = 0.5 + k * 0.10;
      const cPt = curve.getPointAt(t);
      const strap = rbox(0.14, cylR * 2.15, 0.14, mats.darkSteel, { bevel: 0.01, seg: 1 });
      strap.position.copy(cPt);
      g.add(nm('bowCylinderFender', strap));
    }
  }

  // 5b. 2 susun W-fender karet tebal bertingkat di muka haluan bawah silinder
  {
    const rowsY = [0.22, -0.58]; // relatif terhadap tinggi sheer haluan
    const uList = [0.80, 0.85, 0.90, 0.94, 0.975, 1.0];
    for (const dy of rowsY) {
      for (const u of uList) {
        const pTop = P(u, 1);
        const yTarget = pTop.y + dy;
        const v = vAtY(u, yTarget) ?? 0.92;
        const p = P(u, v);
        const sides = u >= 0.999 ? [0] : [-1, 1];
        for (const side of sides) {
          const ang = side === 0 ? 0 : Math.atan2(side * (1 - u) * 3.8, 0.65);
          const block = new THREE.Group();
          block.position.set(p.x + (side === 0 ? 0.22 : 0.14), yTarget, side * (p.z + 0.14));
          block.rotation.y = -ang;
          // Profil W-fender: 2 kaki karet tebal + punggung datar dorong
          const base = rbox(0.32, 0.44, 0.88, mats.rubber, { bevel: 0.025, seg: 1 });
          const ribTop = rbox(0.14, 0.13, 0.86, mats.rubber, { bevel: 0.015, seg: 1 });
          const ribBot = rbox(0.14, 0.13, 0.86, mats.rubber, { bevel: 0.015, seg: 1 });
          block.add(nm('bowWFender', base));
          block.add(at(nm('bowWFender', ribTop), 0.18, 0.14, 0));
          block.add(at(nm('bowWFender', ribBot), 0.18, -0.14, 0));
          g.add(block);
        }
      }
    }
  }

  // 5c. Fender sisi D-profile menerus sepanjang lambung & sudut buritan (sideFender)
  for (const side of [-1, 1]) {
    const pts = [];
    for (let i = 0; i <= 32; i++) {
      const u = 0.01 + (i / 32) * 0.74;
      const p = P(u, 1);
      pts.push(new THREE.Vector3(p.x, p.y - 0.14, side * (p.z + 0.14)));
    }
    const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
    g.add(nm('sideFender', tube(curve, 0.18, mats.rubber, 36, 12)));

    // Pelat gesek (rubbing strake) kedua sedikit lebih rendah
    const pts2 = [];
    for (let i = 0; i <= 26; i++) {
      const u = 0.04 + (i / 26) * 0.68;
      const yR = sheer(u) - 0.72;
      const v = vAtY(u, yR) ?? 0.8;
      const p = P(u, v);
      pts2.push(new THREE.Vector3(p.x, yR, side * (p.z + 0.07)));
    }
    g.add(nm('sideFender', tube(new THREE.CatmullRomCurve3(pts2), 0.09, mats.rubber, 28, 10)));
  }

  // Fender karet transom buritan
  {
    const pR = grid[0][nV];
    const aftPts = [
      new THREE.Vector3(pR.x - 0.12, pR.y - 0.16, -pR.z + 0.2),
      new THREE.Vector3(pR.x - 0.18, pR.y - 0.16, 0),
      new THREE.Vector3(pR.x - 0.12, pR.y - 0.16, pR.z - 0.2),
    ];
    g.add(nm('sideFender', tube(new THREE.CatmullRomCurve3(aftPts), 0.17, mats.rubber, 16, 12)));
  }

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
    const dmTex = canvasTexture(128, 512, (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#f4f4f0';
      ctx.font = 'bold 50px Inter, Arial, sans-serif';
      ctx.textAlign = 'center';
      for (let k = 0; k <= 6; k++) {
        const y = h - 36 - k * 74;
        ctx.fillText(`${30 + k * 4}`, w / 2, y);
      }
    });
    for (const uu of [0.18, 0.86]) {
      const y0 = T - 0.65;
      const y1 = Math.min(T + 0.85, sheer(uu) - 0.25);
      for (const side of [-1, 1]) {
        const ptAt = (s, t) => {
          const y = y0 + t * (y1 - y0);
          const v = vAtY(uu, y) ?? 0.9;
          const p = P(uu, v);
          const n = new THREE.Vector3(uu > 0.5 ? 0.25 : -0.1, 0, side).normalize();
          return { p: new THREE.Vector3(p.x + (s - 0.5) * 0.26, y, side * p.z), n };
        };
        g.add(conformalDecal(ptAt, 1, 6, dmTex, 'draftMark', { offset: 0.035 }));
      }
    }
  }

  return { group: g, form: F };
}
