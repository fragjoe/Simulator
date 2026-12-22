// Bangunan atas kapal tunda (A): rumah geladak (akomodasi) berpintu kedap + porthole, dek anjungan berpagar,
// tangga miring, anjungan berjendela keliling miring keluar (gaya ASD) + visor + wiper + pintu belakang,
// cerobong ganda, tiang radar + lampu navigasi (2 lampu tiang = menunda, COLREG 24), antena radar berputar,
// lampu sorot, klakson, monitor pemadam, rakit penyelamat, pelampung, lubang udara mesin.
import * as THREE from 'three';
import { cyl, lathe, extrude, rbox, nm, tube, pipeBetween } from '../../../core/helpers.js';
import { gridGeometry, ringLathe } from './hull.js';
import { deckAt } from './deck.js';

// Keliling persegi bersudut bulat (searah: kanan ke depan → depan → kiri ke belakang → belakang)
// mengembalikan [{p: Vector2(x, z), n: Vector2 normal keluar}]
function roundedPerimeter(x0, x1, hw, rA, rF, d = 0, segs = 8) {
  const X0 = x0 - d;
  const X1 = x1 + d;
  const W = hw + d;
  const RA = rA + d;
  const RF = rF + d;
  const out = [];
  const arc = (cx, cz, r, a0, a1) => {
    for (let k = 0; k <= segs; k++) {
      const a = a0 + ((a1 - a0) * k) / segs;
      out.push({ p: new THREE.Vector2(cx + r * Math.cos(a), cz + r * Math.sin(a)), n: new THREE.Vector2(Math.cos(a), Math.sin(a)) });
    }
  };
  const line = (ax, az, bx, bz, nx, nz, n = 3) => {
    for (let k = 1; k < n; k++) {
      const t = k / n;
      out.push({ p: new THREE.Vector2(ax + (bx - ax) * t, az + (bz - az) * t), n: new THREE.Vector2(nx, nz) });
    }
  };
  const H = Math.PI / 2;
  line(X0 + RA, W, X1 - RF, W, 0, 1, 6);
  arc(X1 - RF, W - RF, RF, H, 0);
  line(X1, W - RF, X1, -W + RF, 1, 0, 6);
  arc(X1 - RF, -W + RF, RF, 0, -H);
  line(X1 - RF, -W, X0 + RA, -W, 0, -1, 6);
  arc(X0 + RA, -W + RA, RA, -H, -2 * H);
  line(X0, -W + RA, X0, W - RA, -1, 0, 6);
  arc(X0 + RA, W - RA, RA, -2 * H, -3 * H);
  return out;
}

const v3 = (p2, y) => new THREE.Vector3(p2.x, y, p2.y);

// Lempeng datar dari keliling (atap/dek) setebal t, alas di y
function capFromPerimeter(per, y, t, mat, name) {
  const s = new THREE.Shape(per.map((q) => new THREE.Vector2(q.p.x, -q.p.y)));
  const m = extrude(s, t, mat, { bevel: Math.min(0.02, t / 3) });
  m.rotation.x = -Math.PI / 2;
  m.position.y = y;
  return nm(name, m);
}

// Dinding tegak/miring dari dua keliling (jumlah titik sama)
function wallStrip(perLo, yLo, perHi, yHi, mat, name, offLo = 0, offHi = 0) {
  perLo = perLo.concat([perLo[0]]);
  perHi = perHi.concat([perHi[0]]);
  const rows = perLo.map((q, i) => [
    v3(q.p.clone().addScaledVector(q.n, offLo), yLo),
    v3(perHi[i].p.clone().addScaledVector(perHi[i].n, offHi), yHi),
  ]);
  return nm(name, new THREE.Mesh(gridGeometry(rows, { uvTile: 2.4 }), mat));
}

// Batang tipis dari a ke b dengan muka menghadap `out`
function barBetween(a, b, w, d, mat, out, name) {
  const len = a.distanceTo(b);
  const m = rbox(w, len, d, mat, { bevel: Math.min(0.008, w / 3), seg: 1 });
  const yAx = b.clone().sub(a).normalize();
  const zAx = out.clone().addScaledVector(yAx, -out.dot(yAx)).normalize();
  const xAx = new THREE.Vector3().crossVectors(yAx, zAx).normalize();
  m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(xAx, yAx, zAx));
  m.position.copy(a).add(b).multiplyScalar(0.5);
  return nm(name, m);
}

// Pintu kedap cuaca: kusen + daun + engsel + tuas pengunci (dog); lokal +Z keluar, alas di y = 0 (ambang)
function weathertightDoor(mats, w = 0.7, h = 1.8, { glass = false } = {}) {
  const g = new THREE.Group();
  g.name = 'weathertightDoor';
  const fw = w + 0.16;
  const fh = h + 0.16;
  const r = 0.16;
  const rr = (W, Hh, R) => {
    const s = new THREE.Shape();
    s.moveTo(-W / 2 + R, 0);
    s.lineTo(W / 2 - R, 0);
    s.absarc(W / 2 - R, R, R, -Math.PI / 2, 0, false);
    s.lineTo(W / 2, Hh - R);
    s.absarc(W / 2 - R, Hh - R, R, 0, Math.PI / 2, false);
    s.lineTo(-W / 2 + R, Hh);
    s.absarc(-W / 2 + R, Hh - R, R, Math.PI / 2, Math.PI, false);
    s.lineTo(-W / 2, R);
    s.absarc(-W / 2 + R, R, R, Math.PI, 1.5 * Math.PI, false);
    return s;
  };
  const frameS = rr(fw, fh, r + 0.06);
  frameS.holes.push(new THREE.Path(rr(w, h, r).getPoints(6).map((p) => p.clone().add(new THREE.Vector2(0, 0.08))).reverse()));
  // sudut dicontoh lebih dulu: extrude() membagi tiap sudut kecil 36 bagian bila daunnya berlubang bundar
  const flat = (sh, n) => {
    const f = new THREE.Shape(sh.getPoints(n));
    f.holes = sh.holes.map((q) => new THREE.Path(q.curves.length === 1 && q.curves[0].isEllipseCurve ? q.getPoints(20) : q.getPoints(n)));
    return f;
  };
  const frame = extrude(flat(frameS, 5), 0.07, mats.house, { bevel: 0.006, bevelSegments: 1 });
  frame.position.set(0, -0.08, 0);
  g.add(nm('doorFrame', frame));
  const leafS = rr(w - 0.02, h - 0.02, r - 0.01);
  if (glass) {
    const win = new THREE.Path();
    win.absarc(0, h * 0.72, 0.13, 0, Math.PI * 2, true);
    leafS.holes.push(win);
  }
  const leaf = extrude(flat(leafS, 5), 0.045, mats.house, { bevel: 0.006, bevelSegments: 1 });
  leaf.position.set(0, 0.01, 0.035);
  g.add(nm('doorLeaf', leaf));
  if (glass) {
    const gl = cyl(0.135, 0.135, 0.02, mats.glass);
    gl.rotation.x = Math.PI / 2;
    gl.position.set(0, h * 0.72 + 0.01, 0.05);
    g.add(nm('doorWindowGlass', gl));
  }
  for (const yy of [0.3, h - 0.3]) {
    const hg = cyl(0.03, 0.03, 0.16, mats.darkSteel);
    hg.position.set(-w / 2 - 0.02, yy, 0.09);
    g.add(nm('doorHinge', hg));
  }
  for (const yy of [0.25, h / 2, h - 0.25]) {
    const dog = rbox(0.12, 0.03, 0.03, mats.darkSteel, { bevel: 0.006, seg: 1 });
    dog.position.set(w / 2 - 0.08, yy, 0.1);
    dog.rotation.z = 0.5;
    g.add(nm('doorDog', dog));
  }
  const handle = rbox(0.04, 0.16, 0.04, mats.darkSteel, { bevel: 0.008, seg: 1 });
  handle.position.set(w / 2 - 0.16, h * 0.5, 0.1);
  g.add(nm('doorHandle', handle));
  return g;
}

function porthole(mats, r = 0.19) {
  const g = new THREE.Group();
  g.name = 'porthole';
  const ring = ringLathe(r + 0.02, 0.035, mats.house, 8);
  ring.rotation.x = Math.PI / 2;
  ring.position.z = 0.02;
  g.add(nm('portholeFrame', ring));
  const gl = cyl(r, r, 0.02, mats.glass);
  gl.rotation.x = Math.PI / 2;
  gl.position.z = 0.0;
  g.add(nm('portholeGlass', gl));
  return g;
}

// Pagar pipa sepanjang polyline (2 rel + tiang), tiap tiang ±1,2 m
function railAlong(pts, h, mats, name, { spacing = 1.2, posts = true } = {}) {
  const g = new THREE.Group();
  g.name = name;
  if (pts.length < 2) return g;
  for (const frac of [1, 0.5]) {
    const c = new THREE.CatmullRomCurve3(pts.map((p) => p.clone().add(new THREE.Vector3(0, h * frac, 0))), false, 'centripetal');
    g.add(nm(frac === 1 ? 'railTop' : 'railMid', tube(c, frac === 1 ? 0.025 : 0.018, mats.houseTrim, Math.max(4, Math.round(c.getLength() / 0.6)))));
  }
  if (posts) {
    let acc = spacing;
    for (let i = 0; i < pts.length; i++) {
      if (i > 0) acc += pts[i].distanceTo(pts[i - 1]);
      if (acc >= spacing || i === pts.length - 1) {
        acc = 0;
        g.add(pipeBetween(pts[i], pts[i].clone().add(new THREE.Vector3(0, h, 0)), 0.022, mats.houseTrim, 'railPost'));
      }
    }
  }
  return g;
}

// Tangga miring dek: ibu tangga pelat tegak, anak tangga kisi selebar ibu tangga, pegangan 2 rel bertiang.
// a = kaki di dek utama, b = bibir dek atas, xRail = garis pagar dek atas (ujung pegangan)
const HANDRAIL_H = 1.0;
function inclinedStair(a, b, width, mats, xRail) {
  const g = new THREE.Group();
  g.name = 'inclinedStair';
  const up = new THREE.Vector3(0, 1, 0);
  const lift = (p, h) => p.clone().add(new THREE.Vector3(0, h, 0));
  for (const s of [-1, 1]) {
    const o = new THREE.Vector3(0, 0, (s * width) / 2);
    const [fa, fb] = [a.clone().add(o), b.clone().add(o)];
    g.add(barBetween(lift(fa, 0.03), lift(fb, -0.07), 0.05, 0.18, mats.houseTrim, up, 'stairStringer'));
    const shoe = rbox(0.3, 0.03, 0.14, mats.houseTrim, { bevel: 0.006, seg: 1 });
    shoe.position.copy(lift(fa, 0.015));
    g.add(nm('stairStringer', shoe));
    const post = lift(b, 0).setX(xRail).add(o);
    for (const [h, r] of [[HANDRAIL_H, 0.025], [HANDRAIL_H / 2, 0.018]]) {
      g.add(pipeBetween(lift(fa, h), lift(fb, h), r, mats.houseTrim, 'stairHandrail'));
      g.add(pipeBetween(lift(fb, h), lift(post, h), r, mats.houseTrim, 'stairHandrail'));
    }
    for (const f of [0, 0.5]) {
      const p = fa.clone().lerp(fb, f);
      g.add(pipeBetween(p, lift(p, HANDRAIL_H), 0.022, mats.houseTrim, 'stairHandrailPost'));
    }
    g.add(pipeBetween(post, lift(post, HANDRAIL_H), 0.022, mats.houseTrim, 'stairHandrailPost'));
  }
  const n = Math.max(3, Math.round((b.y - a.y) / 0.24));
  for (let k = 1; k < n; k++) {
    const tr = rbox(0.24, 0.035, width - 0.03, mats.grating, { bevel: 0 }); // kisi tipis: tepi tajam cukup
    tr.position.copy(a).lerp(b, k / n);
    g.add(nm('stairTread', tr));
  }
  return g;
}

export function buildHouse(spec, hull, mats) {
  const g = new THREE.Group();
  g.name = 'superstructure';
  const F = hull.form;
  const moving = {};
  const k = spec.k;

  // ===================== Rumah geladak (akomodasi) =====================
  const { xH0, xH1, hwH } = spec;
  const yFront = deckAt(F, xH1).y;
  const yAft = deckAt(F, xH0).y;
  const yRoof = Math.max(yFront, yAft) + spec.houseH;
  const yLo = Math.min(yFront, yAft) - 0.08;
  const per = roundedPerimeter(xH0, xH1, hwH, spec.houseRA, spec.houseRF, 0, 8);
  g.add(wallStrip(per, yLo, per, yRoof, mats.house, 'deckHouseWall'));
  const yBD = yRoof + 0.12; // permukaan dek anjungan
  const perBD = roundedPerimeter(xH0, xH1, hwH, spec.houseRA, spec.houseRF, 0.07, 8);
  g.add(capFromPerimeter(perBD, yRoof, 0.12, mats.bridgeDeck, 'bridgeDeck'));
  // lis bawah dinding (sambungan las ke dek) — pita tipis gelap di kaki dinding
  // pintu samping (kiri-kanan)
  const xDoor = xH0 + spec.houseDoorDx;
  for (const s of [-1, 1]) {
    const d = weathertightDoor(mats, 0.68, 1.75);
    const yD = deckAt(F, xDoor).y + 0.32; // ambang kedap ❓ 30 cm
    d.position.set(xDoor, yD, s * hwH);
    d.rotation.y = s > 0 ? 0 : Math.PI;
    g.add(d);
    // porthole sisi
    for (const dx of spec.portholeDx) {
      const x = xDoor + dx;
      if (x > xH1 - spec.houseRF - 0.3) continue;
      const ph = porthole(mats);
      ph.position.set(x, deckAt(F, x).y + 1.45, s * (hwH + 0.005));
      ph.rotation.y = s > 0 ? 0 : Math.PI;
      g.add(ph);
    }
    // porthole muka depan
    const phf = porthole(mats);
    phf.position.set(xH1 + 0.005, yFront + 1.45, s * Math.min(0.85, hwH - spec.houseRF - 0.25));
    phf.rotation.y = Math.PI / 2;
    g.add(phf);
  }
  // lubang udara ruang mesin (louvre) di dinding belakang
  for (const s of [-1, 1]) {
    const lv = new THREE.Group();
    lv.name = 'engineAirIntake';
    const box = rbox(0.8, 1.0, 0.22, mats.house, { bevel: 0.015, seg: 1 });
    lv.add(nm('airIntakeBox', box));
    for (let j = 0; j < 6; j++) {
      const sl = rbox(0.7, 0.03, 0.09, mats.recess, { bevel: 0.004, seg: 1 });
      sl.position.set(0, -0.38 + j * 0.15, 0.11);
      sl.rotation.x = -0.6;
      lv.add(nm('airIntakeLouvre', sl));
    }
    lv.position.set(xH0 - 0.11, yAft + 1.45, s * Math.min(hwH - 1.25, 1.7));
    lv.rotation.y = -Math.PI / 2;
    g.add(lv);
  }

  // tangga miring belakang (kiri-kanan) dari dek utama ke dek anjungan
  const zSt = hwH - 0.45;
  const run = (yBD - yAft) / Math.tan(56 * (Math.PI / 180));
  const stairGaps = [];
  for (const s of [-1, 1]) {
    const top = new THREE.Vector3(xH0 - 0.1, yBD, s * zSt); // menempel di tepi luar dek anjungan
    const bx = top.x - run;
    const bot = new THREE.Vector3(bx, deckAt(F, bx).y, s * zSt);
    g.add(inclinedStair(bot, top, 0.62, mats, xH0 - 0.02));
    stairGaps.push(new THREE.Vector2(xH0, s * zSt));
  }

  // pagar dek anjungan (celah di kepala tangga)
  {
    const pr = roundedPerimeter(xH0, xH1, hwH, spec.houseRA, spec.houseRF, 0.02, 6);
    const pts = pr.map((q) => v3(q.p, yBD));
    // putar agar mulai di tengah belakang (celah tidak memotong rel di tengah ruas)
    const segsOut = [];
    let cur = [];
    const startIdx = pr.findIndex((q) => q.n.x < -0.9 && Math.abs(q.p.y) < 0.6);
    const n = pts.length;
    for (let i = 0; i <= n; i++) {
      const idx = (startIdx + i) % n;
      const p2 = pr[idx].p;
      const inGap = stairGaps.some((gp) => Math.abs(gp.y - p2.y) < 0.42 && Math.abs(gp.x - p2.x) < 0.5);
      if (inGap) {
        if (cur.length > 1) segsOut.push(cur);
        cur = [];
      } else cur.push(pts[idx]);
    }
    if (cur.length > 1) segsOut.push(cur);
    for (const sgm of segsOut) g.add(railAlong(sgm, 1.0, mats, 'bridgeDeckRail'));
    // Sambungkan tiang ujung pegangan tangga ke ujung pagar terdekat di sisi yang sama
    const ends = segsOut.flatMap((sgm) => [sgm[0], sgm[sgm.length - 1]]);
    for (const s of [-1, 1]) {
      for (const e of [-1, 1]) {
        const z = s * zSt + e * 0.31;
        const foot = new THREE.Vector3(xH0 - 0.02, yBD, z);
        const near = ends.filter((q) => Math.sign(q.z - s * zSt) === e)
          .sort((a, b) => a.distanceTo(foot) - b.distanceTo(foot))[0];
        if (!near) continue;
        for (const [h0, h1] of [[1.0, 1.0], [0.5, 0.5]]) {
          g.add(pipeBetween(foot.clone().setY(yBD + h0), near.clone().setY(yBD + h1), 0.02, mats.houseTrim, 'stairHandrail'));
        }
      }
    }
  }

  // ===================== Anjungan (wheelhouse) =====================
  const whL = spec.whL;
  const hwW = spec.hwW;
  const xW1 = xH1 - spec.whSetback;
  const xW0 = xW1 - whL;
  const yW = yBD;
  const ySill = yW + spec.whSill;
  const yWinTop = yW + spec.whWinTop;
  const yWRoof = yW + spec.whH;
  const slant = spec.whSlant;
  const pw = roundedPerimeter(xW0, xW1, hwW, 0.35, 0.6, 0, 6);
  const slantW = (q) => Math.min(1, Math.max(0, (q.n.x + 0.75) / 0.5));
  const off = pw.map((q) => slant * slantW(q));
  const doorHalf = 0.45;
  const isDoor = (q) => q.n.x < -0.9 && Math.abs(q.p.y) < doorHalf;
  const at = (q, i, y, extra = 0) => v3(q.p.clone().addScaledVector(q.n, extra), y);
  // dinding bawah
  g.add(wallStrip(pw, yW - 0.04, pw, ySill, mats.house, 'wheelhouseLowerWall'));
  const fb = 0.07; // lebar bingkai
  const rec = 0.04; // kaca masuk dari bingkai
  const yG0 = ySill + fb;
  const yG1 = yWinTop - fb;
  const offAt = (i, y) => off[i] * ((y - ySill) / (yWinTop - ySill));
  // pita bingkai bawah & atas (penuh keliling)
  {
    const close = (rows) => rows.concat([rows[0]]);
    const rowsB = close(pw.map((q, i) => [at(q, i, ySill, offAt(i, ySill)), at(q, i, yG0, offAt(i, yG0)), at(q, i, yG0, offAt(i, yG0) - rec)]));
    g.add(nm('wheelhouseWindowSill', new THREE.Mesh(gridGeometry(rowsB, { uvTile: 1 }), mats.houseTrim)));
    const rowsT = close(pw.map((q, i) => [at(q, i, yG1, offAt(i, yG1) - rec), at(q, i, yG1, offAt(i, yG1)), at(q, i, yWinTop, offAt(i, yWinTop))]));
    g.add(nm('wheelhouseWindowHead', new THREE.Mesh(gridGeometry(rowsT, { uvTile: 1 }), mats.houseTrim)));
    // kepala dinding di atas jendela sampai atap
    const rowsH = close(pw.map((q, i) => [at(q, i, yWinTop, off[i]), at(q, i, yWRoof, off[i])]));
    g.add(nm('wheelhouseHeader', new THREE.Mesh(gridGeometry(rowsH, { uvTile: 1 }), mats.house)));
  }
  // kaca (dipecah di pintu belakang) + panel dinding di daerah pintu
  {
    const runs = [];
    let curR = [];
    const order = [...pw.keys()];
    const n = pw.length;
    const start = pw.findIndex((q, i) => isDoor(q) && !isDoor(pw[(i + 1) % n]));
    for (let t = 1; t <= n + 1; t++) {
      const i = (start + t) % n;
      if (isDoor(pw[i])) {
        if (curR.length > 1) runs.push(curR);
        curR = [];
      } else curR.push(i);
    }
    if (curR.length > 1) runs.push(curR);
    void order;
    for (const r of runs) {
      const rows = r.map((i) => [at(pw[i], i, yG0, offAt(i, yG0) - rec), at(pw[i], i, yG1, offAt(i, yG1) - rec)]);
      g.add(nm('wheelhouseGlass', new THREE.Mesh(gridGeometry(rows, { uvTile: 1 }), mats.glass)));
    }
    // panel penutup di belakang (daerah pintu): datar, tanpa miring
    const doorPts = pw.map((q, i) => i).filter((i) => isDoor(pw[i]));
    const xa = xW0;
    const zGlass = Math.min(...pw.filter((q) => q.n.x < -0.9 && !isDoor(q)).map((q) => Math.abs(q.p.y))); // tepi kaca di kiri-kanan pintu
    const panel = rbox(0.12, yG1 - yG0 + 0.02, 2 * zGlass + 0.06, mats.house, { bevel: 0.01, seg: 1 }); // menutup rapat sampai kaca
    panel.position.set(xa - 0.0, (yG0 + yG1) / 2, 0);
    g.add(nm('wheelhouseAftPanel', panel));
    void doorPts;
    // tiang pembagi kaca (mullion) tiap ±0,9 m + di setiap sudut
    let acc = 0.9;
    for (let i = 0; i < n; i++) {
      const q = pw[i];
      if (i > 0) acc += q.p.distanceTo(pw[i - 1].p);
      const corner = i > 0 && q.n.dot(pw[i - 1].n) < 0.97 && pw[(i + 1) % n].n.dot(q.n) > 0.99;
      if ((acc >= 0.9 || corner) && !isDoor(q)) {
        acc = 0;
        const a = at(q, i, yG0 - 0.01, offAt(i, yG0) - rec * 0.5);
        const b = at(q, i, yG1 + 0.01, offAt(i, yG1) - rec * 0.5);
        g.add(barBetween(a, b, 0.07, 0.07, mats.houseTrim, v3(q.n, 0), 'wheelhouseMullion'));
      }
    }
    // pintu belakang anjungan
    const dr = weathertightDoor(mats, 0.66, yWRoof - yW - 0.55, { glass: true });
    dr.position.set(xW0 - 0.03, yW + 0.15, 0);
    dr.rotation.y = -Math.PI / 2;
    g.add(dr);
    // wiper di 3 kaca depan
    for (const z of [-hwW * 0.45, 0, hwW * 0.45]) {
      const q = pw.reduce((best, qq) => (qq.n.x > 0.99 && Math.abs(qq.p.y - z) < Math.abs(best.p.y - z) ? qq : best), pw[0]);
      const i = pw.indexOf(q);
      const base = at(q, i, yG1 - 0.02, offAt(i, yG1 - 0.02) - rec + 0.015);
      const tip = at(q, i, yG0 + 0.35, offAt(i, yG0 + 0.35) - rec + 0.015).add(new THREE.Vector3(0, 0, 0.32));
      g.add(barBetween(base, tip, 0.025, 0.015, mats.darkSteel, new THREE.Vector3(1, 0, 0), 'windowWiper'));
    }
  }
  // atap anjungan + visor (menjorok di depan & samping)
  const pr = roundedPerimeter(xW0, xW1, hwW, 0.35, 0.6, slant + 0.22, 6);
  g.add(capFromPerimeter(pr, yWRoof, 0.14, mats.house, 'wheelhouseRoof'));
  const yTopRoof = yWRoof + 0.14;
  const zRoofLadder = Math.min(hwW - 0.5, 1.1);
  // pagar atap (monkey island)
  {
    const pr2 = roundedPerimeter(xW0, xW1, hwW, 0.35, 0.6, slant + 0.12, 6);
    // celah masuk di kepala tangga atap; ujung pagar tepat di pipa tangga
    const xAft = Math.min(...pr2.map((q) => q.p.x));
    const n = pr2.length;
    const isAft = (q) => q.p.x < xAft + 1e-6;
    const start = pr2.findIndex((q, i) => isAft(q) && q.p.y > zRoofLadder + 0.25);
    const pts = [v3(new THREE.Vector2(xAft, zRoofLadder + 0.25), yTopRoof)];
    for (let k = 0; k < n; k++) {
      const q = pr2[(start + k) % n];
      if (isAft(q) && Math.abs(q.p.y - zRoofLadder) < 0.25) continue;
      pts.push(v3(q.p, yTopRoof));
    }
    pts.push(v3(new THREE.Vector2(xAft, zRoofLadder - 0.25), yTopRoof));
    g.add(railAlong(pts, 0.85, mats, 'wheelhouseRoofRail'));
  }
  // lampu sisi (merah kiri, hijau kanan) di sisi anjungan
  for (const s of [-1, 1]) {
    const lg = new THREE.Group();
    lg.name = s < 0 ? 'sidelightPort' : 'sidelightStbd';
    const screen = rbox(0.6, 0.36, 0.04, mats.black, { bevel: 0.006, seg: 1 });
    screen.position.z = -s * 0.12;
    lg.add(nm('sidelightScreen', screen));
    const shelf = rbox(0.6, 0.03, 0.2, mats.black, { bevel: 0.006, seg: 1 });
    shelf.position.set(0, -0.18, -s * 0.02);
    lg.add(nm('sidelightShelf', shelf));
    const lens = cyl(0.08, 0.08, 0.2, s < 0 ? mats.lensRed : mats.lensGreen);
    lens.position.set(0.12, -0.06, 0.0);
    lg.add(nm('sidelightLens', lens));
    lg.position.set(xW1 - 0.9, ySill - 0.3, s * (hwW + 0.16));
    g.add(lg);
  }
  // tangga naik atap (tangga tegak di dinding belakang)
  {
    const zL = zRoofLadder;
    const xL = xW0 - slant - 0.22 - 0.09; // di luar bibir atap, tidak menembusnya
    for (const s of [-1, 1]) {
      g.add(pipeBetween(new THREE.Vector3(xL, yW, zL + s * 0.2), new THREE.Vector3(xL, yTopRoof + 0.9, zL + s * 0.2), 0.022, mats.houseTrim, 'roofLadderRail'));
    }
    for (let y = yW + 0.3; y < yTopRoof; y += 0.3) {
      const rung = cyl(0.016, 0.016, 0.4, mats.houseTrim);
      rung.rotation.x = Math.PI / 2;
      rung.position.set(xL, y, zL);
      g.add(nm('roofLadderRung', rung));
    }
    for (const y of [yW + 0.6, yWRoof - 0.3]) {
      g.add(pipeBetween(new THREE.Vector3(xL, y, zL), new THREE.Vector3(xW0 - 0.02, y, zL), 0.02, mats.houseTrim, 'roofLadderBracket'));
    }
  }

  // ===================== Cerobong ganda =====================
  for (const s of [-1, 1]) {
    const fg = new THREE.Group();
    fg.name = 'funnel';
    const a = spec.funnelA;
    const b = spec.funnelB;
    const fh = spec.funnelH;
    const band = 0.42;
    const ell = (da) => {
      const sh = new THREE.Shape();
      sh.absellipse(0, 0, a + da, b + da, 0, Math.PI * 2, false, 0);
      return sh;
    };
    // cerobong miring ke belakang dengan geser (shear), alas tetap rata di dudukan ❓ 8°
    const tk = Math.tan(spec.funnelRake);
    const shear = new THREE.Matrix4().set(1, -tk, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1);
    const bake = (m, y0) => {
      m.geometry.rotateX(-Math.PI / 2);
      m.geometry.translate(0, y0, 0);
      m.geometry.applyMatrix4(shear);
      m.geometry.computeBoundingBox();
      return m;
    };
    const y0 = 0.1;
    fg.add(nm('funnelCasing', bake(extrude(ell(0), fh - band, mats.funnel, { bevel: 0.008, bevelSegments: 1 }), y0)));
    fg.add(nm('funnelTopBand', bake(extrude(ell(0), band, mats.funnelTop, { bevel: 0.008, bevelSegments: 1 }), y0 + fh - band)));
    const rimS = ell(0.03);
    rimS.holes.push(new THREE.Path(ell(-0.04).getPoints(36).reverse()));
    fg.add(nm('funnelRim', bake(extrude(rimS, 0.05, mats.funnelTop, { bevel: 0.004, bevelSegments: 1 }), y0 + fh)));
    const yTopF = y0 + fh;
    for (const dx of [-a * 0.35, a * 0.35]) {
      // pipa knalpot berongga + tutup hujan bundar: engsel di bibir depan, terbuka 50° ke belakang, bandul penyeimbang ❓
      const ex = lathe([[0.001, 0], [0.1, 0], [0.1, 0.5], [0.084, 0.5], [0.084, 0.3], [0.001, 0.3]], mats.darkSteel);
      const px = dx - tk * (yTopF + 0.2);
      ex.position.set(px, yTopF - 0.05, 0);
      fg.add(nm('exhaustPipe', ex));
      const lug = rbox(0.05, 0.09, 0.07, mats.darkSteel, { bevel: 0.006, seg: 1 });
      lug.position.set(px + 0.115, yTopF + 0.425, 0);
      fg.add(nm('exhaustRainFlap', lug));
      const flap = new THREE.Group();
      flap.position.set(px + 0.12, yTopF + 0.475, 0);
      flap.rotation.z = -50 * (Math.PI / 180);
      const lid = cyl(0.115, 0.115, 0.012, mats.darkSteel);
      lid.position.set(-0.125, 0.01, 0);
      flap.add(nm('exhaustRainFlap', lid));
      const strap = rbox(0.28, 0.014, 0.035, mats.darkSteel, { bevel: 0.003, seg: 1 });
      strap.position.set(-0.04, 0.02, 0);
      flap.add(nm('exhaustRainFlap', strap));
      for (const [r, len, x] of [[0.014, 0.1, 0], [0.03, 0.05, 0.1]]) {
        const pin = cyl(r, r, len, mats.darkSteel); // poros engsel & bandul
        pin.rotation.x = Math.PI / 2;
        pin.position.set(x, 0.015, 0);
        flap.add(nm('exhaustRainFlap', pin));
      }
      fg.add(flap);
    }
    const base = rbox(2 * a + 0.2, 0.1, 2 * b + 0.2, mats.house, { bevel: 0.02, seg: 1 });
    base.position.y = 0.05;
    fg.add(nm('funnelFoundation', base));
    fg.position.set(xW0 - spec.funnelDx, yBD, s * spec.funnelZ);
    g.add(fg);
  }

  // ===================== Tiang radar, lampu navigasi, radar, sorot, klakson, monitor =====================
  const xMast = xW0 + 0.75 * k;
  const mastH = spec.mastH;
  {
    const mb = rbox(0.4, 0.06, 0.4, mats.house, { bevel: 0.01, seg: 1 });
    mb.position.set(xMast, yTopRoof + 0.03, 0);
    g.add(nm('mastBasePlate', mb));
    const mast = cyl(0.07, 0.1, mastH, mats.mast);
    mast.position.set(xMast, yTopRoof + mastH / 2, 0);
    g.add(nm('radarMast', mast));
    for (const s of [-1, 1]) {
      g.add(pipeBetween(new THREE.Vector3(xMast - 0.02, yTopRoof + mastH * 0.62, 0), new THREE.Vector3(xMast - 0.9, yTopRoof + 0.02, s * 0.75), 0.03, mats.mast, 'mastBackstay'));
    }
    const yard = cyl(0.045, 0.045, 1.8, mats.mast);
    yard.rotation.x = Math.PI / 2;
    yard.position.set(xMast, yTopRoof + mastH * 0.55, 0);
    g.add(nm('mastYard', yard));
    // 2 lampu tiang putih (menunda, panjang tunda ≤ 200 m) + lampu tiang atas
    for (const hy of [mastH - 0.15, mastH - 0.95]) {
      const lb = rbox(0.12, 0.04, 0.16, mats.mast, { bevel: 0.006, seg: 1 });
      lb.position.set(xMast + 0.13, yTopRoof + hy - 0.13, 0);
      g.add(nm('mastheadLightBracket', lb));
      const ln = cyl(0.07, 0.07, 0.2, mats.lensWhite);
      ln.position.set(xMast + 0.16, yTopRoof + hy, 0);
      g.add(nm('mastheadLight', ln));
      const lc = cyl(0.09, 0.09, 0.03, mats.black);
      lc.position.set(xMast + 0.16, yTopRoof + hy + 0.115, 0);
      g.add(nm('mastheadLightCap', lc));
    }
    // klakson & antena VHF di ujung yard
    const horn = lathe([[0.001, 0], [0.05, 0], [0.07, 0.25], [0.15, 0.36], [0.001, 0.36]], mats.mast);
    horn.rotation.z = -Math.PI / 2;
    horn.position.set(xMast + 0.05, yTopRoof + mastH * 0.55 + 0.1, 0.45);
    g.add(nm('shipHorn', horn));
    for (const s of [-1, 1]) {
      const ant = cyl(0.012, 0.02, 1.6, mats.antenna);
      ant.position.set(xMast, yTopRoof + mastH * 0.55 + 0.8, s * 0.88);
      g.add(nm('vhfAntenna', ant));
    }
    // kubah GPS
    const gpsPost = cyl(0.025, 0.025, 0.35, mats.mast);
    gpsPost.position.set(xMast - 0.4, yTopRoof + 0.175, -1.25);
    g.add(nm('gpsPost', gpsPost));
    const dome = lathe([[0.001, 0], [0.09, 0], [0.09, 0.05], [0.06, 0.12], [0.001, 0.14]], mats.antenna);
    dome.position.set(xMast - 0.4, yTopRoof + 0.35, -1.25);
    g.add(nm('gpsDome', dome));
  }
  // radar (antena berputar)
  {
    const xR = xMast + spec.radarDx;
    const ped = rbox(0.42, 0.42, 0.36, mats.antenna, { bevel: 0.03, seg: 1 });
    ped.position.set(xR, yTopRoof + 0.21, 0);
    g.add(nm('radarPedestal', ped));
    const rs = new THREE.Group();
    rs.name = 'radarScanner';
    rs.position.set(xR, yTopRoof + 0.47, 0);
    const arr = rbox(0.2, 0.14, spec.radarLen, mats.antenna, { bevel: 0.03, seg: 1 });
    arr.position.y = 0.06;
    rs.add(nm('radarArray', arr));
    const hubR = cyl(0.08, 0.1, 0.08, mats.antenna);
    rs.add(nm('radarRotorHub', hubR));
    moving.radar = rs;
  }
  // lampu sorot (kiri depan) & monitor pemadam (tengah depan)
  {
    const sl = new THREE.Group();
    sl.name = 'searchlight';
    const ped = cyl(0.05, 0.07, 0.4, mats.mast);
    ped.position.y = 0.2;
    sl.add(nm('searchlightPedestal', ped));
    const yoke = rbox(0.06, 0.24, 0.42, mats.mast, { bevel: 0.01, seg: 1 });
    yoke.position.y = 0.46;
    sl.add(nm('searchlightYoke', yoke));
    const lamp = cyl(0.17, 0.15, 0.34, mats.mast);
    lamp.rotation.z = Math.PI / 2;
    lamp.position.y = 0.56;
    sl.add(nm('searchlightHousing', lamp));
    const lens = cyl(0.15, 0.15, 0.02, mats.lensWhite);
    lens.rotation.z = Math.PI / 2;
    lens.position.set(0.18, 0.56, 0);
    sl.add(nm('searchlightLens', lens));
    sl.position.set(xW1 - 0.25, yTopRoof, -Math.min(0.95, hwW - 0.5));
    g.add(sl);
    const fm = new THREE.Group();
    fm.name = 'fireMonitor';
    const fp = cyl(0.09, 0.12, 0.55, mats.fire);
    fp.position.y = 0.275;
    fm.add(nm('fireMonitorPedestal', fp));
    const el = cyl(0.11, 0.11, 0.18, mats.fire);
    el.position.y = 0.6;
    fm.add(nm('fireMonitorSwivel', el));
    const barrel = lathe([[0.001, 0], [0.07, 0], [0.065, 0.8], [0.045, 0.95], [0.001, 0.95]], mats.fire);
    barrel.rotation.z = -Math.PI / 2 + 0.26;
    barrel.position.y = 0.66;
    fm.add(nm('fireMonitorBarrel', barrel));
    fm.position.set(xW1 - 0.25, yTopRoof, 0.25);
    g.add(fm);
  }
  // lampu buritan putih + lampu tunda kuning di atasnya (COLREG 24) di tepi belakang dek anjungan
  {
    const xp = xH0 + 0.25;
    const pole = cyl(0.045, 0.05, 1.5, mats.mast);
    pole.position.set(xp, yBD + 0.75, 0);
    g.add(nm('sternLightPost', pole));
    for (const [hy, mat, nmn] of [[1.05, mats.lensWhite, 'sternLight'], [1.4, mats.lensYellow, 'towingLight']]) {
      const ln = cyl(0.07, 0.07, 0.2, mat);
      ln.position.set(xp - 0.12, yBD + hy, 0);
      g.add(nm(nmn, ln));
      const br = rbox(0.12, 0.04, 0.12, mats.mast, { bevel: 0.006, seg: 1 });
      br.position.set(xp - 0.06, yBD + hy - 0.12, 0);
      g.add(nm('navLightBracket', br));
    }
  }

  // ===================== Rakit penyelamat & pelampung =====================
  for (const s of [-1, 1]) {
    const lr = new THREE.Group();
    lr.name = 'liferaft';
    const cr = rbox(1.3, 0.12, 0.7, mats.houseTrim, { bevel: 0.015, seg: 1 });
    cr.position.y = 0.3;
    lr.add(nm('liferaftCradle', cr));
    for (const dx of [-0.5, 0.5]) {
      const leg = rbox(0.06, 0.3, 0.6, mats.houseTrim, { bevel: 0.01, seg: 1 });
      leg.position.set(dx, 0.15, 0);
      lr.add(nm('liferaftCradleLeg', leg));
    }
    const can = cyl(0.3, 0.3, 1.15, mats.liferaft);
    can.rotation.z = Math.PI / 2;
    can.position.y = 0.66;
    lr.add(nm('liferaftCanister', can));
    for (const dx of [-0.3, 0.3]) {
      const strap = cyl(0.308, 0.308, 0.035, mats.black);
      strap.rotation.z = Math.PI / 2;
      strap.position.set(dx, 0.66, 0);
      lr.add(nm('liferaftStrap', strap));
    }
    lr.position.set(xH0 + spec.liferaftDx, yBD, s * (hwH - 0.5));
    g.add(lr);
  }
  for (const s of [-1, 1]) {
    const lb = ringLathe(0.3, 0.06, mats.lifebuoy, 12);
    lb.rotation.z = Math.PI / 2;
    lb.position.set(xH0 - 0.02 - 0.06, yBD + 0.72, s * 1.15);
    g.add(nm('lifebuoy', lb));
  }

  // kotak batas atas untuk fokus kamera
  const yTop = yTopRoof + mastH + 0.2;
  return { group: g, moving, yBD, yRoof, yTopRoof, yTop, xW0, xW1 };
}
