// Perlengkapan dek kapal pandu (PB): bordes naik pandu haluan (boardingPlatform),
// railing pegangan pandu kokoh Ø 45 mm tinggi 0,95 m (pilotHandrail), 4 bollard tambat,
// knalpot transom & ventilasi, serta palka jangkar haluan.
import * as THREE from 'three';
import { cyl, rbox, at, nm, pipeBetween, applyBoxUV } from '../../../core/helpers.js';
import { deckAt } from './hull-form.js';

// Hitung ketinggian permukaan dek pada (x, z) dengan mempertimbangkan camber +5 cm di tengah
export function deckSurfaceY(F, x, z) {
  const u = F.uAtX(x);
  const hw = Math.max(0.05, F.zDeck(u));
  const frac = Math.min(1, Math.abs(z) / hw);
  return F.sheer(u) + 0.05 * (1 - frac);
}

// Bangun satu bollard ganda berpalang (base plate + 2 tiang + palang atas)
function buildBollard(x, z, F, mats, name) {
  const g = new THREE.Group();
  g.name = name;
  const y0 = deckSurfaceY(F, x, z);

  const base = nm('bollardBase', rbox(0.36, 0.035, 0.20, mats.darkSteel, { bevel: 0.006, seg: 1 }));
  at(base, x, y0 + 0.015, z);
  g.add(base);

  for (const dx of [-0.095, 0.095]) {
    const post = nm('bollardPost', cyl(0.042, 0.046, 0.24, mats.darkSteel, 12));
    at(post, x + dx, y0 + 0.14, z);
    g.add(post);

    const cap = nm('bollardCap', cyl(0.052, 0.048, 0.028, mats.darkSteel, 12));
    at(cap, x + dx, y0 + 0.265, z);
    g.add(cap);
  }

  const bar = nm('bollardCrossbar', cyl(0.022, 0.022, 0.34, mats.darkSteel, 10));
  bar.rotation.z = Math.PI / 2;
  at(bar, x, y0 + 0.21, z);
  g.add(bar);

  return g;
}

// Helper strip pelat padat mengikuti lengkung dek & sheer (normal 100% keluar, 0 overhang/floating)
function buildConformalStrip(F, u0, u1, N, zPairFn, hBot, hTop, mat, name) {
  const bl = [], bh = [], tl = [], th = [];
  for (let i = 0; i <= N; i++) {
    const u = u0 + ((u1 - u0) * i) / N;
    const x = F.xS + u * F.L;
    const [za, zb] = zPairFn(u);
    const zL = Math.min(za, zb);
    const zH = Math.max(za, zb);
    const yL = deckSurfaceY(F, x, zL);
    const yH = deckSurfaceY(F, x, zH);
    bl.push(new THREE.Vector3(x, yL + hBot, zL));
    bh.push(new THREE.Vector3(x, yH + hBot, zH));
    tl.push(new THREE.Vector3(x, yL + hTop, zL));
    th.push(new THREE.Vector3(x, yH + hTop, zH));
  }
  const pos = [];
  const pushQuad = (a, b, c, d) => {
    pos.push(
      a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z,
      a.x, a.y, a.z, c.x, c.y, c.z, d.x, d.y, d.z,
    );
  };
  for (let i = 0; i < N; i++) {
    pushQuad(tl[i], th[i], th[i + 1], tl[i + 1]); // atas (+Y)
    pushQuad(bl[i], bl[i + 1], bh[i + 1], bh[i]); // bawah (-Y)
    pushQuad(bh[i], bh[i + 1], th[i + 1], th[i]); // sisi +Z
    pushQuad(bl[i], tl[i], tl[i + 1], bl[i + 1]); // sisi -Z
  }
  pushQuad(bl[0], bh[0], th[0], tl[0]); // tutup belakang (-X)
  pushQuad(bl[N], tl[N], th[N], bh[N]); // tutup depan (+X)

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  applyBoxUV(geo, 1.0);
  const m = nm(name, new THREE.Mesh(geo, mat));
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

// Bangun bordes naik pandu (boarding platform) konformal mengikuti lengkung bahu kiri & kanan dek depan
function buildBoardingPlatforms(F, spec, mats) {
  const g = new THREE.Group();
  g.name = 'boardingPlatform';
  const uStart = 0.62;
  const uEnd = 0.81;
  const platW = 0.50 * spec.k;

  for (const sgn of [-1, 1]) {
    const zOuter = (u) => sgn * (F.zDeck(u) - 0.10);
    const zInner = (u) => sgn * Math.max(0.26, F.zDeck(u) - 0.10 - platW);
    const zToeIn = (u) => sgn * (F.zDeck(u) - 0.145);

    // Pelat pijakan anti-selip menyatu rapat dengan dek (masuk 1,2 cm ke dek, naik 3,2 cm)
    g.add(buildConformalStrip(F, uStart, uEnd, 8, (u) => [zInner(u), zOuter(u)], -0.012, 0.032, mats.grating, 'boardingPlate'));
    // Bibir penahan kaki kuning keselamatan di sisi luar bahu
    g.add(buildConformalStrip(F, uStart, uEnd, 8, (u) => [zToeIn(u), zOuter(u)], 0.024, 0.088, mats.safety, 'boardingToeRail'));

    // 2 pelat pijakan bantu (step-plate) anti-selip di dekat titik naik pandu
    for (const uStep of [0.68, 0.75]) {
      const xs = F.xS + uStep * F.L;
      const zs = sgn * (F.zDeck(uStep) - 0.10 - platW * 0.5);
      const ys = deckSurfaceY(F, xs, zs);
      const step = nm('boardingStepPlate', rbox(0.28 * spec.k, 0.014, platW * 0.74, mats.darkSteel, { bevel: 0.003, seg: 1 }));
      at(step, xs, ys + 0.036, zs);
      step.rotation.z = Math.atan(deckAt(F, xs).slope);
      g.add(step);
    }
  }
  return g;
}

// Bangun cleat tambat (tanduk ganda) & fairlead pengarah tali di bibir dek
function buildCleat(x, z, F, mats, name) {
  const g = new THREE.Group();
  g.name = name;
  const y0 = deckSurfaceY(F, x, z);
  const base = nm('cleatBase', rbox(0.24, 0.025, 0.09, mats.steel, { bevel: 0.004, seg: 1 }));
  at(base, x, y0 + 0.01, z);
  g.add(base);
  for (const dx of [-0.055, 0.055]) {
    const leg = nm('cleatLeg', cyl(0.016, 0.020, 0.075, mats.steel, 8));
    at(leg, x + dx, y0 + 0.055, z);
    g.add(leg);
  }
  const horn = nm('cleatHorn', cyl(0.018, 0.018, 0.30, mats.steel, 10));
  horn.rotation.z = Math.PI / 2;
  at(horn, x, y0 + 0.092, z);
  g.add(horn);
  return g;
}

function buildFairlead(x, z, F, mats, name) {
  const g = new THREE.Group();
  g.name = name;
  const y0 = deckSurfaceY(F, x, z);
  const base = nm('fairleadBase', rbox(0.28, 0.03, 0.11, mats.darkSteel, { bevel: 0.004, seg: 1 }));
  at(base, x, y0 + 0.012, z);
  g.add(base);
  for (const dx of [-0.09, 0.09]) {
    const cheek = nm('fairleadCheek', rbox(0.045, 0.095, 0.09, mats.darkSteel, { bevel: 0.008, seg: 1 }));
    at(cheek, x + dx, y0 + 0.068, z);
    g.add(cheek);
  }
  const roller = nm('fairleadRoller', cyl(0.026, 0.026, 0.09, mats.steel, 10));
  at(roller, x, y0 + 0.065, z);
  g.add(roller);
  return g;
}

// Railing pegangan pandu khas kapal pandu:
// Jalur pegangan tengah-samping kokoh (Ø 45 mm, tinggi 0,95 m) di dek depan dari depan rumah kemudi
// ke bahu haluan tempat pandu melangkah ke tangga tali kapal K, plus pagar buritan rendah.
function buildPilotHandrails(F, spec, mats) {
  const g = new THREE.Group();
  g.name = 'pilotHandrail';
  const rPipe = 0.0225; // 📐 Ø 0,045 m (spek §4)
  const rMid = 0.017;
  const hRail = 0.95; // 📐 tinggi 0,95 m (spek §6)
  const railMat = mats.handrail;

  // 1. Railing pegangan pandu dek depan (inboard double grab rail kiri & kanan)
  const xStart = spec.whX1 + 0.15;
  const uEnd = 0.87;
  const xEnd = F.xS + uEnd * F.L;
  const N = 5;

  for (const sgn of [-1, 1]) {
    const topPts = [];
    const midPts = [];
    for (let i = 0; i <= N; i++) {
      const t = i / N;
      const x = xStart + (xEnd - xStart) * t;
      const u = F.uAtX(x);
      // Mengikuti tepi lorong bagian dalam (meninggalkan ruang bordes boarding di sisi luar)
      const hw = F.zDeck(u);
      const z = sgn * Math.min(hw - 0.62 * spec.k, (0.72 - 0.34 * t) * spec.k + 0.18);
      const yDeck = deckSurfaceY(F, x, z);
      const top = new THREE.Vector3(x, yDeck + hRail, z);
      const mid = new THREE.Vector3(x, yDeck + hRail * 0.52, z);
      topPts.push(top);
      midPts.push(mid);

      // Tiang vertikal dilas ke dek dengan pelat kaki
      g.add(pipeBetween(new THREE.Vector3(x, yDeck - 0.01, z), top, rPipe, railMat, 'handrailPost', 10));
      const foot = nm('handrailFoot', cyl(0.048, 0.052, 0.02, mats.darkSteel, 10));
      at(foot, x, yDeck + 0.008, z);
      g.add(foot);
    }

    for (let i = 0; i < N; i++) {
      g.add(pipeBetween(topPts[i], topPts[i + 1], rPipe, railMat, 'handrailTop', 10));
      g.add(pipeBetween(midPts[i], midPts[i + 1], rMid, railMat, 'handrailMid', 10));
    }

    // Lengkung penguat ujung depan ke dek (haluan)
    const lastTop = topPts[N];
    const noseX = Math.min(F.xB - 0.35, lastTop.x + 0.42);
    const noseZ = sgn * 0.14;
    const noseY = deckSurfaceY(F, noseX, noseZ);
    g.add(pipeBetween(lastTop, new THREE.Vector3(noseX, noseY + 0.52, noseZ), rPipe, railMat, 'handrailBowReturn', 10));
    g.add(pipeBetween(new THREE.Vector3(noseX, noseY + 0.52, noseZ), new THREE.Vector3(noseX, noseY - 0.01, noseZ), rPipe, railMat, 'handrailBowPost', 10));
  }

  // Palang melintang penghubung di ujung depan (bow cross-bar)
  const xCross = xEnd;
  const uCross = F.uAtX(xCross);
  const zCross = Math.min(F.zDeck(uCross) - 0.62 * spec.k, 0.38 * spec.k + 0.18);
  const yCross = deckSurfaceY(F, xCross, zCross) + hRail;
  g.add(pipeBetween(
    new THREE.Vector3(xCross, yCross, -zCross),
    new THREE.Vector3(xCross, yCross, zCross),
    rPipe, railMat, 'handrailBowCross', 10,
  ));

  // 2. Pagar pengaman dek buritan (kiri & kanan dari belakang rumah kemudi ke sudut transom)
  const xAft0 = spec.whX0 - 0.15;
  const xAft1 = F.xS + 0.35;
  const hAft = 0.88;
  for (const sgn of [-1, 1]) {
    const pts = [];
    for (let i = 0; i <= 3; i++) {
      const t = i / 3;
      const x = xAft0 + (xAft1 - xAft0) * t;
      const u = F.uAtX(x);
      const z = sgn * (F.zDeck(u) - 0.14);
      const yDeck = deckSurfaceY(F, x, z);
      const top = new THREE.Vector3(x, yDeck + hAft, z);
      pts.push({ yDeck, top });
      g.add(pipeBetween(new THREE.Vector3(x, yDeck - 0.01, z), top, rMid, railMat, 'aftRailPost', 10));
    }
    for (let i = 0; i < 3; i++) {
      g.add(pipeBetween(pts[i].top, pts[i + 1].top, rMid, railMat, 'aftRailTop', 10));
      g.add(pipeBetween(
        new THREE.Vector3(pts[i].top.x, pts[i].yDeck + hAft * 0.5, pts[i].top.z),
        new THREE.Vector3(pts[i + 1].top.x, pts[i + 1].yDeck + hAft * 0.5, pts[i + 1].top.z),
        rMid * 0.85, railMat, 'aftRailMid', 10,
      ));
    }
  }

  return g;
}

export function buildDeck(spec, hull, mats) {
  const F = hull.form;
  const g = new THREE.Group();
  g.name = 'deckGear';

  // 1. Bordes naik pandu haluan
  g.add(buildBoardingPlatforms(F, spec, mats));

  // 2. Railing pegangan pandu & pagar buritan
  g.add(buildPilotHandrails(F, spec, mats));

  // 3. 4 Bollard tambat (2 haluan, 2 buritan) + 4 cleat + 4 fairlead pengarah tali
  const xBowBol = F.xS + 0.86 * F.L;
  const zBowBol = F.zDeck(0.86) - 0.36 * spec.k;
  const xAftBol = F.xS + 0.07 * F.L;
  const zAftBol = F.zDeck(0.07) - 0.34 * spec.k;
  g.add(buildBollard(xBowBol, -zBowBol, F, mats, 'bollardBowPort'));
  g.add(buildBollard(xBowBol, zBowBol, F, mats, 'bollardBowStbd'));
  g.add(buildBollard(xAftBol, -zAftBol, F, mats, 'bollardSternPort'));
  g.add(buildBollard(xAftBol, zAftBol, F, mats, 'bollardSternStbd'));

  for (const sgn of [-1, 1]) {
    const xMidC = F.xS + 0.46 * F.L;
    g.add(buildCleat(xMidC, sgn * (F.zDeck(0.46) - 0.14), F, mats, sgn < 0 ? 'cleatMidPort' : 'cleatMidStbd'));
    const xAftC = F.xS + 0.15 * F.L;
    g.add(buildCleat(xAftC, sgn * (F.zDeck(0.15) - 0.16), F, mats, sgn < 0 ? 'cleatAftPort' : 'cleatAftStbd'));
    const xBowF = F.xS + 0.90 * F.L;
    g.add(buildFairlead(xBowF, sgn * (F.zDeck(0.90) - 0.13), F, mats, sgn < 0 ? 'fairleadBowPort' : 'fairleadBowStbd'));
    const xAftF = F.xS + 0.04 * F.L;
    g.add(buildFairlead(xAftF, sgn * (F.zDeck(0.04) - 0.14), F, mats, sgn < 0 ? 'fairleadSternPort' : 'fairleadSternStbd'));
  }

  // 4. Palka ruang rantai jangkar di haluan depan & palka mesin dek buritan
  const xHatch = F.xS + 0.89 * F.L;
  const dkH = deckAt(F, xHatch);
  const hatch = nm('anchorLockerHatch', rbox(0.56 * spec.k, 0.07, 0.56 * spec.k, mats.darkSteel, { bevel: 0.01, seg: 1 }));
  at(hatch, xHatch, dkH.y + 0.03, 0);
  hatch.rotation.z = Math.atan(dkH.slope);
  g.add(hatch);

  const xEngH = (F.xS + spec.whX0) * 0.52;
  const dkE = deckAt(F, xEngH);
  const engFrame = nm('engineHatchFrame', rbox(1.15 * spec.k, 0.05, 1.32 * spec.k, mats.darkSteel, { bevel: 0.008, seg: 1 }));
  at(engFrame, xEngH, dkE.y + 0.015, 0);
  g.add(engFrame);
  const engLid = nm('engineRoomHatch', rbox(1.04 * spec.k, 0.032, 1.20 * spec.k, mats.grating, { bevel: 0.005, seg: 1 }));
  at(engLid, xEngH, dkE.y + 0.045, 0);
  g.add(engLid);

  // 5. Pipa knalpot kembar di transom (di atas garis air, kiri & kanan platform MOB)
  const yExh = F.T + 0.42;
  const vExh = F.vAtY(0, yExh) ?? 0.72;
  const pExh = F.P(0, vExh);
  for (const sgn of [-1, 1]) {
    const zExh = sgn * (pExh.z * 0.72);
    const pipe = nm('deckExhaust', cyl(0.078 * spec.k, 0.078 * spec.k, 0.22, mats.darkSteel, 14));
    pipe.rotation.z = Math.PI / 2;
    at(pipe, pExh.x - 0.04, yExh, zExh);
    g.add(pipe);
    const bore = nm('exhaustBore', cyl(0.058 * spec.k, 0.058 * spec.k, 0.04, mats.black, 14));
    bore.rotation.z = Math.PI / 2;
    at(bore, pExh.x - 0.14, yExh, zExh);
    g.add(bore);
    const rim = nm('exhaustRim', cyl(0.098 * spec.k, 0.098 * spec.k, 0.042, mats.steel, 14));
    rim.rotation.z = Math.PI / 2;
    at(rim, pExh.x - 0.01, yExh, zExh);
    g.add(rim);
  }

  return { group: g };
}
