// Lambung ponton tongkang (N): pelat sisi, chine miring 45° + round bar, dasar, rake haluan/buritan,
// twin skeg, flat plate fender, ban bekas, anoda, tangga lambung, fender karet sudut, tug push pad, marka.
// Koordinat lokal bargeBody: y = 0 di dasar (lunas), dek di y = depth, +X haluan, -Z sisi kiri (dermaga).
import * as THREE from 'three';
import { rbox, cyl, lathe, extrude, at, nm, pipeBetween, canvasTexture, decal } from '../../../core/helpers.js';
import { createLadder } from '../../../komponen/ladder.js';

// Titik-titik kunci profil samping (satu sumber kebenaran untuk hull.js & deck.js).
export function hullFrame(spec) {
  const { loa, beam, depth } = spec;
  const xS = -loa / 2;
  const xB = loa / 2;
  const xSK = xS + spec.sternRakeLen; // tekuk rake buritan (dasar mulai naik)
  const xBK = xB - spec.bowRakeLen; // tekuk rake haluan
  const yH = depth - spec.headlogH; // tepi bawah dinding ujung (headlog)
  const c = spec.chine; // lebar chine miring 45° ❓ (diagram foto-5 & foto-7: chine plate + round bar)
  const yBot = (x) => {
    if (x < xSK) return ((xSK - x) / (xSK - xS)) * yH;
    if (x > xBK) return ((x - xBK) / (xB - xBK)) * yH;
    return 0;
  };
  return { xS, xB, xSK, xBK, yH, c, yBot, hb: beam / 2, depth };
}

// Poligon datar 3D → BufferGeometry (segitiga dari ShapeUtils), normal dipaksa searah `normal`.
function polyGeo(pts3, normal) {
  const n = normal.clone().normalize();
  // basis 2D pada bidang poligon
  const u = Math.abs(n.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
  const e1 = new THREE.Vector3().crossVectors(u, n).normalize();
  const e2 = new THREE.Vector3().crossVectors(n, e1).normalize();
  const p2 = pts3.map((p) => new THREE.Vector2(p.dot(e1), p.dot(e2)));
  const tris = THREE.ShapeUtils.triangulateShape(p2, []);
  const pos = [];
  const nor = [];
  for (const [a, b, cI] of tris) {
    const A = pts3[a], B = pts3[b], C = pts3[cI];
    const fn = new THREE.Vector3().subVectors(B, A).cross(new THREE.Vector3().subVectors(C, A));
    const tri = fn.dot(n) >= 0 ? [A, B, C] : [A, C, B];
    for (const v of tri) {
      pos.push(v.x, v.y, v.z);
      nor.push(n.x, n.y, n.z);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return g;
}

// Potong poligon 2D (x, y) oleh bidang y ≥ yc (keepAbove) atau y ≤ yc (Sutherland–Hodgman).
function clipY(poly, yc, keepAbove) {
  const inside = (p) => (keepAbove ? p[1] >= yc : p[1] <= yc);
  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const P = poly[i];
    const Q = poly[(i + 1) % poly.length];
    const pin = inside(P);
    const qin = inside(Q);
    if (pin) out.push(P);
    if (pin !== qin) {
      const t = (yc - P[1]) / (Q[1] - P[1]);
      out.push([P[0] + (Q[0] - P[0]) * t, yc]);
    }
  }
  return out;
}

function meshOf(geo, mat, name) {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true;
  m.receiveShadow = true;
  return nm(name, m);
}

// Profil lingkaran → lathe cincin (ban bekas / mata rantai) dengan segmen otomatis R-SMOOTH-01.
function ringLathe(R, r, mat, n = 14, seg) {
  const prof = [];
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2;
    prof.push([R + Math.cos(a) * r, Math.sin(a) * r]);
  }
  return lathe(prof, mat, seg);
}

export function buildHull(spec, mats, { name }) {
  const g = new THREE.Group();
  g.name = 'hullAssembly';
  const F = hullFrame(spec);
  const { xS, xB, xSK, xBK, yH, c, yBot, hb, depth } = F;
  const yBoot = spec.bootLine; // batas warna bawah (pita gelap/antifouling) ❓ foto-1

  // --- (1) Pelat sisi kiri & kanan (dibelah di garis boot-top) ---
  const sideProfile = [
    [xS, depth],
    [xS, yH + c],
    [xSK, c],
    [xBK, c],
    [xB, yH + c],
    [xB, depth],
  ];
  const upper = clipY(sideProfile, yBoot, true);
  const lower = clipY(sideProfile, yBoot, false);
  for (const s of [-1, 1]) {
    const z = s * hb;
    const nrm = new THREE.Vector3(0, 0, s);
    const to3 = (poly) => poly.map(([x, y]) => new THREE.Vector3(x, y, z));
    if (upper.length >= 3) g.add(meshOf(polyGeo(to3(upper), nrm), mats.hullTop, 'hullSideShell'));
    if (lower.length >= 3) g.add(meshOf(polyGeo(to3(lower), nrm), mats.hullBoot, 'hullBootTop'));
  }

  // --- Chine miring 45° (kiri & kanan) + dasar, per stasiun (rake ikut naik) ---
  const stations = [xS, xSK, xBK, xB];
  const chinePos = [];
  const chineNor = [];
  const bottomPos = [];
  const bottomNor = [];
  const pushQuad = (arrP, arrN, a, b, cc, d, desired) => {
    // a-b-c-d berurutan; pilih winding sesuai normal yang diinginkan
    const fn = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(cc, a));
    const order = fn.dot(desired) >= 0 ? [a, b, cc, a, cc, d] : [a, cc, b, a, d, cc];
    const nn = fn.lengthSq() > 0 ? fn.normalize().multiplyScalar(fn.dot(desired) >= 0 ? 1 : -1) : desired;
    for (const v of order) {
      arrP.push(v.x, v.y, v.z);
      arrN.push(nn.x, nn.y, nn.z);
    }
  };
  for (let i = 0; i < stations.length - 1; i++) {
    const x0 = stations[i];
    const x1 = stations[i + 1];
    const y0 = yBot(x0);
    const y1 = yBot(x1);
    for (const s of [-1, 1]) {
      const a = new THREE.Vector3(x0, y0 + c, s * hb);
      const b = new THREE.Vector3(x1, y1 + c, s * hb);
      const cc = new THREE.Vector3(x1, y1, s * (hb - c));
      const d = new THREE.Vector3(x0, y0, s * (hb - c));
      // normal chine menghadap keluar-bawah (miring 45°), sedikit condong mengikuti rake
      pushQuad(chinePos, chineNor, a, b, cc, d, new THREE.Vector3(0, -1, s));
    }
    const a = new THREE.Vector3(x0, y0, -(hb - c));
    const b = new THREE.Vector3(x1, y1, -(hb - c));
    const cc = new THREE.Vector3(x1, y1, hb - c);
    const d = new THREE.Vector3(x0, y0, hb - c);
    pushQuad(bottomPos, bottomNor, a, b, cc, d, new THREE.Vector3(0, -1, 0));
  }
  const mk = (p, n) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
    return geo;
  };
  g.add(meshOf(mk(chinePos, chineNor), mats.antifouling, 'chinePlate'));
  g.add(meshOf(mk(bottomPos, bottomNor), mats.antifouling, 'bottomShell'));

  // --- Dinding ujung (headlog) haluan & buritan ---
  const headlog = (x, sgn) => {
    const pts = [
      [-hb, depth], [-hb, yH + c], [-(hb - c), yH], [hb - c, yH], [hb, yH + c], [hb, depth],
    ].map(([z, y]) => new THREE.Vector3(x, y, z));
    const geoTop = polyGeo(pts, new THREE.Vector3(sgn, 0, 0));
    return geoTop;
  };
  g.add(meshOf(headlog(xB, 1), mats.hullTop, 'bowHeadlog'));
  g.add(meshOf(headlog(xS, -1), mats.hullTop, 'sternHeadlog'));

  // --- Round bar chine atas & bawah (📷 diagram no. 4 & 6) ---
  const rb = 0.035;
  for (let i = 0; i < stations.length - 1; i++) {
    const x0 = stations[i];
    const x1 = stations[i + 1];
    for (const s of [-1, 1]) {
      g.add(pipeBetween(new THREE.Vector3(x0, yBot(x0) + c, s * hb), new THREE.Vector3(x1, yBot(x1) + c, s * hb), rb, mats.hullBootBar, 'chineRoundBarUpper'));
      // round bar bawah duduk di atas garis lunas (tidak menonjol di bawah dasar)
      g.add(pipeBetween(new THREE.Vector3(x0, yBot(x0) + rb, s * (hb - c - rb * 0.4)), new THREE.Vector3(x1, yBot(x1) + rb, s * (hb - c - rb * 0.4)), rb, mats.antifouling, 'chineRoundBarLower'));
    }
  }
  // Round bar tepi dek (sheer) sepanjang sisi & ujung
  for (const s of [-1, 1]) {
    g.add(pipeBetween(new THREE.Vector3(xS, depth, s * hb), new THREE.Vector3(xB, depth, s * hb), 0.03, mats.hullTop, 'sheerRoundBar'));
  }
  for (const x of [xS, xB]) {
    g.add(pipeBetween(new THREE.Vector3(x, depth, -hb), new THREE.Vector3(x, depth, hb), 0.03, mats.hullTop, 'sheerRoundBar'));
  }

  // --- Twin skeg buritan (📐 spek 180 ft: two skegs) — sirip pelat, dasar rata y = 0 ---
  const skegT = 0.03;
  const skegLen = (xSK - xS) * 0.82;
  const skegX0 = xSK + 0.4; // sedikit masuk ke dasar rata agar kaki skeg menempel
  const skegX1 = xSK - skegLen;
  for (const s of [-1, 1]) {
    // tinggi bawah skeg rata y = 0; tepi atas mengikuti dasar rake (tertanam 2 cm)
    const shp = new THREE.Shape([
      new THREE.Vector2(skegX0, -0.0),
      new THREE.Vector2(skegX1 + 0.8, -0.0),
      new THREE.Vector2(skegX1, yBot(skegX1) + 0.03),
      new THREE.Vector2(xSK, 0.03),
    ]);
    const m = extrude(shp, skegT, mats.antifouling, { bevel: 0.006 });
    m.position.z = s * spec.skegZ - skegT / 2;
    g.add(nm('twinSkeg', m));
  }

  // --- Flat plate fender (jalur pelat gesek, 📷 diagram no. 34) ---
  for (const s of [-1, 1]) {
    for (const yy of spec.rubBandY) {
      const len = xBK - xSK + 2.0;
      const strip = rbox(len, 0.28, 0.05, mats.hullTop, { bevel: 0.012, seg: 1 });
      g.add(nm('flatPlateFender', at(strip, (xBK + xSK) / 2, yy, s * (hb + 0.025))));
    }
  }

  // --- Fender karet sudut (📐 300×300×1.500 lurus) di 4 sudut, sisi & ujung ---
  for (const x of [xS, xB]) {
    const sx = Math.sign(x);
    for (const s of [-1, 1]) {
      const fy = depth - 0.85;
      g.add(nm('cornerRubberFender', at(rbox(1.5, 0.3, 0.3, mats.rubber, { bevel: 0.03, seg: 2 }), x - sx * 1.2, fy, s * (hb + 0.15))));
      g.add(nm('cornerRubberFender', at(rbox(0.3, 0.3, 1.5, mats.rubber, { bevel: 0.03, seg: 2 }), x + sx * 0.15, fy, s * (hb - 1.2))));
    }
  }

  // --- Tug push pad di dinding buritan (📷 diagram no. 28, letak ❓) ---
  for (const s of [-1, 1]) {
    const pz = s * spec.pushPadZ;
    const padH = spec.headlogH - 0.15;
    const py = depth - padH / 2 - 0.02;
    g.add(nm('tugPushPad', at(rbox(0.35, padH, 1.6, mats.hullTop, { bevel: 0.015, seg: 1 }), xS - 0.175, py, pz)));
    g.add(nm('tugPushPadRubber', at(rbox(0.16, padH - 0.1, 1.3, mats.rubber, { bevel: 0.03, seg: 2 }), xS - 0.35 - 0.08, py, pz)));
  }

  // --- Ban bekas Ø0,9 m tergantung rata di lambung (📷 foto-1, foto-8: jarak ±6 m) ---
  const tyreGeo = ringLathe(0.31, 0.13, mats.rubber, 10).geometry;
  const tyreXs = [];
  const tyreSpacing = 6.0;
  const nT = Math.floor((xBK - xSK - 4) / tyreSpacing);
  const t0 = (xBK + xSK) / 2 - (nT * tyreSpacing) / 2;
  for (let i = 0; i <= nT; i++) tyreXs.push(t0 + i * tyreSpacing);
  const tyreY = depth - 1.05;
  const tyres = new THREE.InstancedMesh(tyreGeo, mats.rubber, tyreXs.length * 2);
  tyres.name = 'tyreFender';
  const chainGeo = new THREE.CylinderGeometry(0.018, 0.018, 1, 8);
  const hangers = new THREE.InstancedMesh(chainGeo, mats.darkSteel, tyreXs.length * 2);
  hangers.name = 'tyreFenderChain';
  const tmp = new THREE.Object3D();
  let k = 0;
  for (const s of [-1, 1]) {
    for (const x of tyreXs) {
      tmp.position.set(x, tyreY, s * (hb + 0.05 + 0.13));
      tmp.rotation.set(Math.PI / 2, 0, 0);
      tmp.scale.set(1, 1, 1);
      tmp.updateMatrix();
      tyres.setMatrixAt(k, tmp.matrix);
      const top = depth;
      const bot = tyreY + 0.44;
      tmp.position.set(x, (top + bot) / 2, s * (hb + 0.06));
      tmp.rotation.set(0, 0, 0);
      tmp.scale.set(1, top - bot, 1);
      tmp.updateMatrix();
      hangers.setMatrixAt(k, tmp.matrix);
      k++;
    }
  }
  tyres.castShadow = hangers.castShadow = true;
  g.add(tyres, hangers);

  // --- Anoda seng bawah air (📐 40 × 15 kg) ---
  const anodeGeo = new THREE.BoxGeometry(0.5, 0.12, 0.1);
  const anodeXs = [];
  for (let x = xSK + 3; x < xBK - 2; x += 8) anodeXs.push(x);
  const anodes = new THREE.InstancedMesh(anodeGeo, mats.zinc, anodeXs.length * 2);
  anodes.name = 'zincAnode';
  k = 0;
  for (const s of [-1, 1]) {
    for (const x of anodeXs) {
      tmp.position.set(x, c + 0.25, s * (hb + 0.05));
      tmp.rotation.set(0, 0, 0);
      tmp.scale.set(1, 1, 1);
      tmp.updateMatrix();
      anodes.setMatrixAt(k++, tmp.matrix);
    }
  }
  g.add(anodes);

  // --- Tangga lambung (📷 foto-8: anak tangga di sisi lambung) ---
  for (const s of [-1, 1]) {
    for (const x of [xBK - 3.0, xSK + 3.0]) {
      const h = depth - 0.3;
      const lad = createLadder(0.45, h, mats.safety, 0.3);
      lad.name = 'hullSideLadder';
      lad.position.set(x, 0.3, s * (hb + 0.05));
      g.add(lad);
      // kupingan penahan tangga ke pelat lambung
      for (const yy of [0.6, h * 0.5, h - 0.2]) {
        for (const sx of [-1, 1]) {
          g.add(nm('ladderBracket', at(rbox(0.04, 0.06, 0.07, mats.safety, { bevel: 0 }), x + sx * 0.225, 0.3 + yy, s * (hb + 0.035))));
        }
      }
    }
  }

  // --- Marka lambung: nama, skala sarat, load line (decal datar) ---
  const nameTex = canvasTexture(1024, 128, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#f2f2ee';
    ctx.font = 'bold 92px Inter, Arial, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillText(name, 10, h / 2 + 4);
  });
  const draftTex = canvasTexture(128, 1024, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#f2f2ee';
    ctx.font = 'bold 44px Arial, sans-serif';
    const metres = Math.floor(depth);
    for (let m = 1; m <= metres; m++) {
      const y = h - (m / depth) * h;
      ctx.fillText(`${m}M`, 8, y + 18);
      for (let d = 2; d <= 8; d += 2) {
        const yy = h - ((m - 1 + d / 10) / depth) * h;
        ctx.fillRect(8, yy - 4, 40, 8);
      }
    }
  });
  const loadTex = canvasTexture(256, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = '#f2f2ee';
    ctx.fillStyle = '#f2f2ee';
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.arc(110, 128, 70, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillRect(20, 122, 180, 12);
    ctx.fillRect(30, 30, 160, 12);
    ctx.font = 'bold 40px Arial';
    ctx.fillText('B', 66, 116);
    ctx.fillText('K', 128, 116);
    ctx.fillText('I', 104, 190);
  });
  const nameW = Math.min(14, spec.loa * 0.13);
  for (const s of [-1, 1]) {
    const rotY = s > 0 ? 0 : Math.PI;
    const z = s * (hb + 0.006);
    const nmesh = decal(nameW, nameW / 8, nameTex);
    nmesh.position.set(xBK - nameW * 0.55 - 1.5, depth - 0.55, z);
    nmesh.rotation.y = rotY;
    g.add(nm('bargeNameMark', nmesh));
    for (const x of [xBK - 0.8, xSK + 0.8, 0.6]) {
      const dm = decal(0.45, depth, draftTex);
      dm.position.set(x, depth / 2, z);
      dm.rotation.y = rotY;
      g.add(nm('draftMark', dm));
    }
    const lm = decal(1.4, 1.4, loadTex);
    lm.position.set(-3.0, spec.draftLoaded + 0.05, z);
    lm.rotation.y = rotY;
    g.add(nm('loadLineMark', lm));
  }

  return { group: g, frame: F, tyreCount: tyreXs.length * 2 };
}

// Lubang air (R-WATER-01): persegi di dalam garis air tersempit (sarat kosong) agar bidang laut tak terlihat di dalam ponton.
export function bargeWaterCutout(spec) {
  const F = hullFrame(spec);
  const x0 = F.xSK + 0.3;
  const x1 = F.xBK - 0.3;
  const z = F.hb - F.c - 0.15;
  return [[x0, -z], [x1, -z], [x1, z], [x0, z]];
}

export { ringLathe };
