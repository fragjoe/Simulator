// Tali tambat & tali tunda prosedural (👤 §161): tali putih krem ±7 cm 📐 (tali Panamax nilon/poliester 64–72 mm,
// OCIMF MEG), jalur logis:
//   dek kapal: gulungan kecil (flake) di samping bitt → lilitan angka-8 di dua tiang bitt → lewat lubang chock
//   bentang: melengkung (catenary ≈ parabola) — kendur saat diulur, makin lurus saat ditarik winch
//   dermaga: mata tali (eye) melingkari leher bollard.
// Progres p (0..1) satu tali: 0–0,35 ujung diulur ke bibir dermaga · 0,35–0,5 diangkat ke bollard · 0,5–0,6 eye
//   dijatuhkan ke leher · 0,6–1 ditarik kencang (lendutan 12 % → 1,2 % bentang) · ≥ 0,85 diikat angka-8 di bitt.
//   Lepas tambat = p berjalan mundur 1 → 0 (tali kendur, eye diangkat, ditarik kembali ke kapal).
import * as THREE from 'three';

const ROPE_R = 0.035;      // 📐 Ø 70 mm
const TOW_R = 0.05;        // 📐 tali tunda HMPE/poliester Ø ±80 mm
const NECK_R = 0.185;      // leher bollard Tee 100 t (src/assets/tambat/bollard) — eye melingkar pas
const NECK_Y = 0.32;
const ss = (x) => { const k = Math.max(0, Math.min(1, x)); return k * k * (3 - 2 * k); };
const seg = (p, a, b) => ss((p - a) / (b - a));

function tubeGeo(pts, r, radial = 6, step = 0.25, maxSeg = 240) {
  const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  let len = 0;
  for (let i = 1; i < pts.length; i++) len += pts[i].distanceTo(pts[i - 1]);
  const n = Math.max(8, Math.min(maxSeg, Math.round(len / step)));
  return new THREE.TubeGeometry(curve, n, r, radial, false);
}

// Bentang tali A→B melendut `sag` (m) ke bawah, dijepit di atas lantai (air/dermaga) — tali tergeletak bila sangat kendur
function spanPoints(A, B, sag, floorAt, n = 26, out = []) {
  out.length = 0;
  for (let i = 0; i <= n; i++) {
    const s = i / n;
    const p = new THREE.Vector3().lerpVectors(A, B, s);
    p.y -= 4 * sag * s * (1 - s);
    const f = floorAt(p.x, p.z) + ROPE_R;
    if (p.y < f) p.y = f;
    out.push(p);
  }
  return out;
}

// Spiral gulungan datar padat (flake) di dek: dari tepi luar ke dalam, jarak antar-putaran = tebal tali (rapat)
function coilPoints(c, rOut, rIn, startAng) {
  const pts = [];
  const pitch = ROPE_R * 2.05;
  const turns = Math.max(1, (rOut - rIn) / pitch);
  const n = Math.round(turns * 36);
  for (let i = 0; i <= n; i++) {
    const t = i / n; const a = startAng + t * turns * Math.PI * 2;
    pts.push(new THREE.Vector3(c.x + Math.cos(a) * (rOut - t * (rOut - rIn)), c.y + ROPE_R, c.z + Math.sin(a) * (rOut - t * (rOut - rIn))));
  }
  return pts;
}
// titik-titik rapat sepanjang garis lurus (agar kurva Catmull tidak menggembung)
function linePts(a, b, step = 0.08) {
  const n = Math.max(1, Math.ceil(a.distanceTo(b) / step));
  return Array.from({ length: n }, (_, i) => a.clone().lerp(b, (i + 1) / n));
}

/**
 * Satu tali tambat kapal → bollard.
 * ship: aset kapal (sockets chock_* & bitt_*_a/b), name: 'chock_bow_1' dst., bollard: {x, y(dek), z},
 * floorAt(x,z) → tinggi lantai dunia (dek dermaga / muka air) untuk tali yang tergeletak.
 */
export function createMooringLine({ ship, name, bollard, floorAt, mat, worldParent }) {
  const chock = ship.sockets[name];
  const bn = name.replace('chock', 'bitt');
  const pa = ship.sockets[`${bn}_a`]; const pb = ship.sockets[`${bn}_b`];
  const body = chock.parent;
  // ---- bagian dek (kerangka lokal badan kapal, ikut bergerak bersama kapal) ----
  const C = chock.position.clone();
  const A = pa ? pa.position.clone() : C.clone().add(new THREE.Vector3(-0.42, -0.5, 2.3));
  const Bp = pb ? pb.position.clone() : C.clone().add(new THREE.Vector3(0.42, -0.5, 2.3));
  const deckY = A.y;
  const mid = A.clone().add(Bp).multiplyScalar(0.5);
  // sumbu bitt: +u menuju tiang yang lebih dekat ke chock
  let u = Bp.clone().sub(A).setY(0).normalize();
  if (A.distanceTo(C) < Bp.distanceTo(C)) u.negate();
  const v = new THREE.Vector3(-u.z, 0, u.x);
  const inboard = new THREE.Vector3(0, 0, Math.sign(-mid.z || -1)); // bitt sisi Port (z<0) → ke dalam = +z
  const coilC = mid.clone().addScaledVector(inboard, 1.15).setY(deckY);
  const toChock = C.clone().sub(mid).setY(0).normalize();
  // (a) sebelum diikat: gulungan padat di dek → langsung ke chock
  const coilBig = coilPoints(coilC, 0.6, 0.16, Math.atan2(toChock.z, toChock.x)).reverse();
  const cEnd = coilBig[coilBig.length - 1];
  const lift = C.clone().lerp(cEnd, 0.3).setY(deckY + 0.15);
  const preLead = [...coilBig, ...linePts(cEnd, lift, 0.15), ...linePts(lift, C, 0.15)];
  // (b) sudah diikat: chock → lilitan angka-8 MENEMPEL tiang bitt (📐 batang Ø 0,39 m, jarak tiang 0,84 m) dengan garis
  //   singgung silang yang tepat (cos θ = −R/c), 3 lilitan bertumpuk rapat y 0,31 → 0,55 (di bawah palang tanduk 0,595,
  //   di atas kerah 0,28); persilangan naik melewati pelat pengaku tengah (puncak 0,44) → ekor turun → gulungan padat
  const Pn = mid.clone().addScaledVector(u, A.distanceTo(Bp) / 2); // tiang dekat chock
  const Pf = mid.clone().addScaledVector(u, -A.distanceTo(Bp) / 2);
  const cHalf = A.distanceTo(Bp) / 2;
  const Rw = 0.195 + ROPE_R + 0.006;
  const th = Math.acos(-Rw / cHalf); // sudut titik singgung silang diukur dari pusat tiang (> 90°)
  const ring = (P, sgn, ang) => P.clone().addScaledVector(u, sgn * Math.cos(ang) * Rw).addScaledVector(v, Math.sin(ang) * Rw);
  const raw = []; // [Vector3 (tanpa y), progres lilitan]
  const TURNS = 3; const nArc = 40;
  // titik singgung dari chock ke tiang dekat dengan arah putar sama dengan lilitan (berlawanan jarum jam di bidang u-v)
  const cu = C.clone().sub(Pn).dot(u); const cv = C.clone().sub(Pn).dot(v);
  const alpha = Math.atan2(cv, cu) + Math.acos(Math.min(1, Rw / Math.max(Rw + 1e-3, Math.hypot(cu, cv))));
  // sudut di tiang jauh yang menghadap gulungan (bidang u-v, dibuat dalam rentang lilitan π−θ..π+θ)
  // ekor lepas di titik terluar tiang jauh (sudut π) → arah putar searah jarum jam di sana = +v; gulungan diletakkan di
  // arah itu, sedikit ke luar dari tiang jauh (tali tidak menyilang kembali melewati bitt)
  const faceCoil = Math.PI;
  const coilT = Pf.clone().addScaledVector(u, -0.42).addScaledVector(v, 1.05).setY(deckY);
  for (let k = 0; k < TURNS; k++) {
    // lingkar luar tiang dekat (k=0: dari titik singgung masuk; berikutnya −θ → +θ lewat sisi luar +u), silang ke tiang
    // jauh, lingkar luar tiang jauh (π+θ → π−θ lewat −u), silang kembali
    let a0 = k === 0 ? alpha : -th; let a1 = th;
    while (a1 < a0) a1 += Math.PI * 2;
    const nA = Math.max(8, Math.round((nArc * (a1 - a0)) / (2 * th)));
    for (let i = 0; i <= nA; i++) raw.push([ring(Pn, 1, a0 + ((a1 - a0) * i) / nA), k + 0.4 * (i / nA)]);
    // lilitan terakhir di tiang jauh berhenti di sisi yang menghadap gulungan → ekor keluar menyinggung ke dek
    const last = k === TURNS - 1;
    const aEnd = last ? Math.max(Math.PI - th, Math.min(Math.PI + th, faceCoil)) : Math.PI - th;
    const nB = Math.max(6, Math.round((nArc * (Math.PI + th - aEnd)) / (2 * th)));
    for (let i = 0; i <= nB; i++) raw.push([ring(Pf, 1, Math.PI + th - ((Math.PI + th - aEnd) * i) / nB), k + 0.5 + 0.4 * (i / nB)]);
  }
  const yAt = (prog) => deckY + 0.31 + (0.24 * prog) / TURNS;
  const fig = [];
  for (let i = 0; i < raw.length; i++) {
    const [p, prog] = raw[i];
    if (i > 0) { // ruas silang lurus di antara dua lingkar (titik rapat, naik di atas pelat pengaku)
      const q = raw[i - 1][0];
      if (q.distanceTo(p) > 0.2) {
        const n = Math.ceil(q.distanceTo(p) / 0.06);
        const y0 = yAt(raw[i - 1][1]); const y1 = yAt(prog);
        for (let j = 1; j < n; j++) {
          const t = j / n; const m = q.clone().lerp(p, t);
          const overWeb = Math.max(0, 1 - Math.abs(t - 0.5) / 0.32);
          m.y = Math.max(y0 + (y1 - y0) * t, deckY + 0.44 + ROPE_R + 0.01 - (1 - overWeb) * 0.2);
          fig.push(m);
        }
      }
    }
    fig.push(p.clone().setY(yAt(prog)));
  }
  // masuk: chock → garis singgung ke sisi tiang dekat yang menghadap chock (tegang, lurus)
  const f0 = fig[0];
  const lead = linePts(C, f0, 0.1).slice(0, -1); // tanpa titik ganda (kurva Catmull sobek pada ruas nol)
  // ekor: dari lilitan terakhir turun ke dek & masuk gulungan padat
  const coilSmall = coilPoints(coilT, 0.38, 0.14, Math.atan2(-v.z, -v.x));
  const fl = fig[fig.length - 1];
  // ekor: lengkung Bezier dari titik singgung (arah putar searah jarum jam di tiang jauh) turun ke tepi gulungan
  const tang = u.clone().multiplyScalar(Math.sin(faceCoil)).addScaledVector(v, -Math.cos(faceCoil));
  const c1 = fl.clone().addScaledVector(tang, 0.25); c1.y = deckY + 0.2;
  const c2 = coilSmall[0].clone();
  const tail = [];
  for (let i = 1; i <= 16; i++) { const t = i / 16; const a = fl.clone().lerp(c1, t); const b = c1.clone().lerp(c2, t); tail.push(a.lerp(b, t)); }
  const belayed = [C.clone(), ...lead, ...fig, ...tail, ...coilSmall.slice(1)];
  const meshPre = new THREE.Mesh(tubeGeo(preLead, ROPE_R, 8, 0.05, 900), mat); meshPre.name = `sim:taliDek_${name}`;
  const meshBel = new THREE.Mesh(tubeGeo(belayed, ROPE_R, 8, 0.03, 1400), mat); meshBel.name = `sim:taliBitt_${name}`;
  for (const m of [meshPre, meshBel]) { m.visible = false; m.castShadow = false; body.add(m); }
  // ---- bentang & mata tali (koordinat dunia) ----
  const span = new THREE.Mesh(new THREE.BufferGeometry(), mat); span.name = `sim:taliBentang_${name}`; span.visible = false; span.castShadow = false;
  const eyeR = NECK_R + ROPE_R + 0.004;
  const eye = new THREE.Mesh(new THREE.TorusGeometry(eyeR, ROPE_R, 8, 28), mat); eye.name = `sim:taliMata_${name}`; eye.visible = false;
  worldParent.add(span); worldParent.add(eye);
  const neck = new THREE.Vector3(bollard.x, bollard.y + NECK_Y, bollard.z);
  const cw = new THREE.Vector3(); const outW = new THREE.Vector3(); const q = new THREE.Quaternion();
  const pts = []; let lastKey = '';
  return {
    name,
    update(p) {
      const on = p > 0.001;
      meshPre.visible = on && p < 0.85; meshBel.visible = on && p >= 0.85;
      span.visible = on; eye.visible = on;
      if (!on) return;
      chock.getWorldPosition(cw);
      body.getWorldQuaternion(q);
      outW.set(0, 0, -1).applyQuaternion(q).setY(0).normalize(); // keluar lambung sisi Port
      const Cout = cw.clone().addScaledVector(outW, 0.55); Cout.y -= 0.25;
      // titik ujung tali (eye) menurut progres
      const toShip = new THREE.Vector3(cw.x - neck.x, 0, cw.z - neck.z).normalize();
      const edge = neck.clone().addScaledVector(toShip, 0.9); edge.y = bollard.y + ROPE_R; // tergeletak di dek, di depan bollard
      const top = neck.clone(); top.y = bollard.y + 1.15;                                     // diangkat di atas kepala bollard
      let T; let sagK; let onNeck = false;
      if (p < 0.35) { T = Cout.clone().lerp(edge, seg(p, 0, 0.35)); sagK = 0.18; }
      else if (p < 0.5) { T = edge.clone().lerp(top, seg(p, 0.35, 0.5)); sagK = 0.16; }
      else if (p < 0.6) { T = top.clone().lerp(neck, seg(p, 0.5, 0.6)); sagK = 0.14; onNeck = p > 0.56; }
      else { T = neck.clone(); onNeck = true; sagK = 0.12 + (0.012 - 0.12) * seg(p, 0.6, 1); }
      const exit = onNeck ? neck.clone().addScaledVector(toShip, eyeR) : T.clone();
      const L = Cout.distanceTo(exit);
      const key = `${p.toFixed(3)}|${cw.x.toFixed(2)},${cw.y.toFixed(2)},${cw.z.toFixed(2)}`;
      if (key !== lastKey) {
        lastKey = key;
        spanPoints(Cout, exit, L * sagK, floorAt, 26, pts);
        pts.unshift(cw.clone());
        span.geometry.dispose();
        span.geometry = tubeGeo(pts, ROPE_R);
      }
      // eye: melingkar mendatar di leher bollard, atau terbawa tegak di ujung tali saat diulur
      eye.position.copy(onNeck ? neck : T);
      if (onNeck) eye.rotation.set(Math.PI / 2, 0, 0);
      else eye.rotation.set(0, Math.atan2(toShip.x, toShip.z), 0);
    },
    dispose() {
      for (const m of [meshPre, meshBel]) { body.remove(m); m.geometry.dispose(); }
      worldParent.remove(span); worldParent.remove(eye); span.geometry.dispose(); eye.geometry.dispose();
    },
  };
}

// Tali tunda: dari puncak towing staple tunda → (hampir tegak menempel lambung) → chock samping kapal → bollard dek.
//   path = [staple, tepi luar chock, chock, bollard]; reach 0..1 = ujung bebas bergerak dari staple ke bollard
//   (0 = tergulung di winch, 1 = terpasang penuh). Mengembalikan panjang tali yang keluar dari drum (m).
export function createTowRope(parent, mat) {
  const mesh = new THREE.Mesh(new THREE.BufferGeometry(), mat);
  mesh.name = 'sim:taliTunda'; mesh.visible = false; mesh.castShadow = false;
  parent.add(mesh);
  let lastKey = '';
  const pts = [];
  return {
    set(path, reach, show, tension = 0.6, floorAt = () => 0) {
      if (!show || reach <= 0.002) { mesh.visible = false; return 0; }
      const [a, b, c, d] = path;
      const key = path.map((p) => `${p.x.toFixed(2)},${p.y.toFixed(2)},${p.z.toFixed(2)}`).join('|') + `|${tension.toFixed(2)}|${reach.toFixed(3)}`;
      let total = 0;
      if (key !== lastKey) {
        lastKey = key;
        const L1 = a.distanceTo(b);
        const horiz = Math.hypot(b.x - a.x, b.z - a.z);
        const sag = L1 * (0.09 - 0.075 * Math.max(0, Math.min(1, tension))) * (L1 > 1e-3 ? horiz / L1 : 0);
        const span = spanPoints(a, b, sag, floorAt, 24, []);
        const full = [...span, c.clone(), ...linePts(c, d, 0.2)];
        let len = 0;
        const cum = [0];
        for (let i = 1; i < full.length; i++) { len += full[i].distanceTo(full[i - 1]); cum.push(len); }
        total = len;
        const want = len * Math.min(1, reach);
        pts.length = 0;
        for (let i = 0; i < full.length; i++) {
          if (cum[i] <= want) pts.push(full[i]);
          else { const f = (want - cum[i - 1]) / (cum[i] - cum[i - 1]); pts.push(full[i - 1].clone().lerp(full[i], f)); break; }
        }
        if (pts.length >= 2) { mesh.geometry.dispose(); mesh.geometry = tubeGeo(pts, TOW_R); mesh.visible = true; }
        else mesh.visible = false;
      } else mesh.visible = true;
      let out = 0;
      for (let i = 1; i < pts.length; i++) out += pts[i].distanceTo(pts[i - 1]);
      return out;
    },
    dispose() { parent.remove(mesh); mesh.geometry.dispose(); },
  };
}
