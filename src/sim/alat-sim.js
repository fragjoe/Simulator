// Animasi alat dermaga untuk skenario (👤 §159–160): tanpa "lompat", semua dari garis parkirnya.
//   - Tiap alat punya ANTREAN TUGAS berurutan: sendi (tween) → jalan (ikut lintasan, mengalah) → tunggu → siklus.
//   - Jalan: kecepatan dengan percepatan terbatas; berhenti bila ada truk/mobil/alat lain di depan lintasannya,
//     lalu lanjut sendiri. Lalu lintas juga melihat alat yang sedang jalan (obstacles()) dan berhenti untuknya.
//   - MHC: rig berputar & boom dilipat ke posisi jalan → jalan → kaki penopang keluar → kerja; pulang kebalikannya.
//   - Palka: hanya palka yang dikerjakan yang dibuka, bergantian dengan jeda; ditutup sebelum kapal berangkat.
//   - Siklus grab: G palka 4 → H2, G2 palka 2 → H1 (bongkar); muat: shiploader L mengisi palka 3.
import * as THREE from 'three';
import { EQUIP_POSES, buildSmoothPath } from '../dunia/layout.js';
import { resamplePolyline } from './jaringan-lajur.js';
import { APRON_ZONE } from './lalu-lintas.js';
import { smooth, clamp01, wrap180, sockPos, stepCycle, buildGrabCycle } from './siklus-grab.js';

const angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
const HOPPER_WHEEL_R = 0.46; // 📐 eco-hopper undercarriage.js (ban kembar)
const HOPPER_P = 2 * Math.PI * HOPPER_WHEEL_R;
const wrapP = (v) => v - HOPPER_P * Math.round(v / HOPPER_P);

// Tapak (persegi lokal; x = sumbu jalan) hasil ukur bounding box di Dunia (out/qc/probe-foot) 📐
const FOOT = {
  G:  { x0: -10.5, x1: 10.5, z0: -8.3, z1: 4.8 },
  G2: { x0: -10.5, x1: 10.5, z0: -8.3, z1: 4.8 },
  H1: { x0: -5.1, x1: 5.1, z0: -7.7, z1: 5.7 },
  H2: { x0: -5.1, x1: 5.1, z0: -7.7, z1: 5.7 },
  L:  { x0: -8, x1: 8, z0: -8, z1: 8 },
};
// Kemampuan jalan (❓ asumsi: MHC ±5 km/j, eco-hopper ditarik/berkemudi ±4 km/j, shiploader di rel ±7 km/j — dipercepat untuk tontonan)
const DRIVE = {
  G:  { vmax: 1.4, acc: 0.25, aLat: 0.25 },
  G2: { vmax: 1.4, acc: 0.25, aLat: 0.25 },
  H1: { vmax: 1.2, acc: 0.3, aLat: 0.3 },
  H2: { vmax: 1.2, acc: 0.3, aLat: 0.3 },
  L:  { vmax: 2.0, acc: 0.3, aLat: 1 },
};
const KEY_OF = { H1: 'H1_hopper', H2: 'H2_hopper', G: 'G_mhc', G2: 'G2_mhc', L: 'L_loader', U: 'U_unloader' };
const SETUP = { A: { ship: 'SHIP_main' }, B: { ship: 'SHIP_load', holds: [3] } };
// Rute parkir → kerja (titik [x, z, radius belok]); pulang = rute dibalik.
//   MHC: koridor Z=-18 melewati Menara VTS, geser ke Z=-22 (tapak bebas corong hopper di jalur Z=-8 ≥ 1,7 m).
//   Eco-hopper: dari kotak parkir geser (kurva S) ke jalur truk Z=-8, lalu lurus.
const P = EQUIP_POSES;
const ROUTES = {
  G:  [[P.G.park.x, P.G.park.z], [-150, -18, 20], [-120, -22, 20], [-52, -22, 16], [P.G.work.x, P.G.work.z]],
  G2: [[P.G2.park.x, P.G2.park.z], [-150, -18, 20], [-120, -22, 20], [32, -22, 16], [P.G2.work.x, P.G2.work.z]],
  H1: [[P.H1.park.x, P.H1.park.z], [106, -17.5, 18], [84, -8, 18], [P.H1.workTruck.x, P.H1.workTruck.z]],
  H2: [[P.H2.park.x, P.H2.park.z], [106, -17.5, 18], [84, -8, 18], [P.H2.workTruck.x, P.H2.workTruck.z]],
  L:  [[P.L.park.x, P.L.park.z], [P.L.work.x, P.L.work.z]],
};
const TRAVEL_LUFF = 72; // ❓ boom MHC agak tegak saat jalan (pusat berat & bebas tiang)

export function createEquipmentSim(world) {
  const A = world.assets;
  let trafficBodies = () => [];
  let apronBusy = () => false;
  const waitLog = [];
  let truckAt_ = () => true;      // lalu lintas mati → tidak menunggu truk
  let hopperDump_ = () => {};
  let pouring_ = () => false;
  const GRAB_TO_TRUCK = 0.52;     // ❓ 1 capit ±15 t gandum (grab 20 m³ × 0,78 t/m³) ÷ muatan truk 24,6 t × 0,85 → ±2 capit/truk
  const units = {};
  for (const id of ['G', 'G2', 'H1', 'H2', 'L']) {
    const a = A[KEY_OF[id]];
    if (a) units[id] = { id, a, q: [], cur: null, drive: null, v: 0, state: 'park', blockedBy: null, odo: 0 };
  }
  let shipKey = null;
  let holds = [];
  let craneHold = {}; // MHC → nomor palka (dipilih yang terdekat dengan posisi kerjanya saat kapal tertambat)
  let cycles = [];
  let fill = null; // muat: palka yang diisi shiploader
  // §202 chute turun mengikuti tumpukan (kosong → panjang, terisi → naik) seperti sensor level di kepala muat (📐 Cimbria)
  const CHUTE_GAP = 1.4;   // ❓ jarak rok debu ke tumpukan (m); palka kosong lebih dalam dari chute terpanjang → jatuh bebas lebih jauh
  const CHUTE_SPEED = 0.4; // ❓ m/s laju winch chute
  const FLOW = 0.8;        // ❓ laju tuang shiploader (0..1)
  let berthed = false; // kapal sudah tertambat (moored) dan belum bersiap berangkat
  const hatchesOpen = () => holds.every((h) => (A[shipKey]?.get(`hatchHold${h}`) ?? 1) > 0.98);
  const calib = {};
  let clock = 0;
  const shipTweens = [];

  // ---------- Antrean tugas ----------
  const push = (u, t) => { if (u) u.q.push(t); };
  const joints = (u, set, dur) => push(u, { k: 'joints', set, dur });
  const wait = (u, dur) => push(u, { k: 'wait', dur });
  const call = (u, fn) => push(u, { k: 'call', fn });
  const waitFor = (u, fn) => push(u, { k: 'waitFor', fn });
  function clearQ(u) { u.q.length = 0; u.cur = null; u.drive = null; u.v = 0; u.requesting = false; if (u.state === 'drive') u.state = 'idle'; }

  // Tween sendi kapal (palka) — terpisah dari antrean alat
  function shipJoint(name, to, at, dur) {
    const s = A[shipKey];
    if (!s?.joints?.[name]) return;
    shipTweens.push({ s, name, to, at: clock + at, dur, from: null, wrap: /Slew$/.test(name) });
  }
  // Crane milik kapal (Supramax/Handysize, §198): berlayar & sandar dengan boom di sandaran; saat alat darat bekerja boom
  //   ditegakkan lalu diputar ke sisi laut (+Z kapal) → bebas dari capit MHC. Dulu tetap terentang ke dermaga (slew 75°).
  const CRANE_AWAY = { slew: -90, luff: 65 }; // ❓ asumsi: radius boom ±14 m, tidak menyentuh crane sebelahnya (jarak ±30 m)
  const shipCranes = () => A[shipKey]?.craneStow ?? [];
  function shipCranesAway(at) { // angkat keluar dari sandaran → putar
    for (const c of shipCranes()) { shipJoint(`crane${c.idx}Luff`, CRANE_AWAY.luff, at, 8); shipJoint(`crane${c.idx}Slew`, CRANE_AWAY.slew, at + 8, 14); }
    return shipCranes().length ? at + 22 : 0;
  }
  function shipCranesStow(at) { // putar kembali selagi tegak → rebahkan ke sandaran setelah palka tertutup
    for (const c of shipCranes()) { shipJoint(`crane${c.idx}Luff`, CRANE_AWAY.luff, at, 6); shipJoint(`crane${c.idx}Slew`, c.slew, at + 6, 14); shipJoint(`crane${c.idx}Luff`, c.luff, at + 20, 8); }
  }
  const shipCranesAt = (luffOf) => shipCranes().every((c) => Math.abs((A[shipKey].get(`crane${c.idx}Luff`) ?? 0) - luffOf(c)) < 0.5);

  function startTask(u, t) {
    u.cur = t; t.t = 0;
    if (t.k === 'joints') t.from = Object.fromEntries(Object.keys(t.set).filter((n) => u.a.joints?.[n]).map((n) => [n, u.a.get(n)]));
    if (t.k === 'drive') beginDrive(u, t);
    if (t.k === 'call') t.fn();
    if (t.k === 'cycle') { cycles.push(t.cycle); }
  }
  function stepUnit(u, dt) {
    let guard = 0;
    while (guard++ < 8) {
      if (!u.cur) { if (!u.q.length) return; startTask(u, u.q.shift()); }
      const t = u.cur;
      t.t += dt;
      let done = false;
      if (t.k === 'joints') {
        const e = smooth(clamp01(t.t / t.dur));
        for (const [n, f] of Object.entries(t.from)) {
          let to = t.set[n];
          if (n === 'slew') to = f + wrap180(to - f); // putar lewat sudut terpendek
          u.a.set(n, n === 'slew' ? wrap180(f + (to - f) * e) : f + (to - f) * e);
        }
        done = t.t >= t.dur;
      } else if (t.k === 'wait') done = t.t >= t.dur;
      else if (t.k === 'call') done = true;
      else if (t.k === 'waitFor') done = t.fn();
      else if (t.k === 'drive') done = stepDrive(u, dt);
      else if (t.k === 'cycle') done = !cycles.includes(t.cycle);
      if (!done) return;
      u.cur = null; dt = 0;
    }
  }

  // ---------- Jalan mengikuti lintasan ----------
  function bodyPos(u) { // posisi badan sebenarnya (hopper: root + offset sendi travel)
    const r = u.a.root;
    const tv = u.a.joints?.travel && u.id.startsWith('H') ? u.a.get('travel') : 0;
    return { x: r.position.x + tv * Math.cos(-r.rotation.y), z: r.position.z + tv * Math.sin(-r.rotation.y) };
  }
  // Lintasan dari posisi sekarang: proyeksi ke rute, lanjut titik-titik sisa (rute bisa sedang di tengah jalan)
  function routeFrom(u, pts) {
    const p = bodyPos(u);
    let best = { d: Infinity, i: 0 };
    for (let i = 1; i < pts.length; i++) {
      const [x1, z1] = pts[i - 1]; const [x2, z2] = pts[i];
      const dx = x2 - x1; const dz = z2 - z1; const l2 = dx * dx + dz * dz || 1e-6;
      const k = clamp01(((p.x - x1) * dx + (p.z - z1) * dz) / l2);
      const d = Math.hypot(p.x - (x1 + dx * k), p.z - (z1 + dz * k));
      if (d < best.d - 1e-6) best = { d, i };
    }
    const rest = pts.slice(best.i);
    if (Math.hypot(rest[0][0] - p.x, rest[0][1] - p.z) < 1.5) rest.shift();
    return [[p.x, p.z], ...rest];
  }
  function beginDrive(u, t) {
    const wps = routeFrom(u, t.pts);
    const end = wps[wps.length - 1];
    const p0 = bodyPos(u);
    if (wps.length < 2 || Math.hypot(end[0] - p0.x, end[1] - p0.z) < 0.05) { t.skip = true; return; }
    const path = resamplePolyline(buildSmoothPath(wps.map((w, i) => (i > 0 && i < wps.length - 1 ? w : [w[0], w[1]])), 14), 0.5);
    // arah badan: maju (+x lokal) atau mundur — pilih yang paling dekat dengan haluan sekarang
    const h0 = Math.atan2(path.dense[Math.min(4, path.dense.length - 1)].z - path.dense[0].z, path.dense[Math.min(4, path.dense.length - 1)].x - path.dense[0].x);
    const yaw0 = -u.a.root.rotation.y;
    const sign = t.rail ? 1 : (Math.cos(angDiff(h0, yaw0)) >= 0 ? 1 : -1);
    const [x0, x1, z0, z1] = APRON_ZONE;
    const zone = path.dense.some((q) => q.x > x0 && q.x < x1 && q.z > z0 && q.z < z1);
    u.drive = { path, s: 0, i: 0, v: 0, sign, rail: Boolean(t.rail), ry: u.a.root.rotation.y, endRy: t.endRy, spec: DRIVE[u.id], zone, cleared: !zone };
    u.state = 'drive';
  }
  function sampleAt(path, s, from = 0) {
    const d = path.dense; let i = from;
    while (i < d.length - 2 && d[i + 1].s < s) i++;
    while (i > 0 && d[i].s > s) i--;
    const a = d[i]; const b = d[Math.min(d.length - 1, i + 1)];
    const k = b.s > a.s ? clamp01((s - a.s) / (b.s - a.s)) : 0;
    return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, i };
  }
  function headingAt(path, s) {
    const a = sampleAt(path, Math.max(0, s - 2)); const b = sampleAt(path, Math.min(path.totalLen, s + 2));
    return Math.atan2(b.z - a.z, b.x - a.x);
  }
  // Rintangan di depan (truk/mobil + alat lain): tapak alat digeser sepanjang lintasan ke depan; jarak bebas (m)
  function footAt(u, x, z, ry) {
    const f = FOOT[u.id]; const c = Math.cos(-ry); const s = Math.sin(-ry);
    return [[f.x0, f.z0], [f.x1, f.z0], [f.x1, f.z1], [f.x0, f.z1], [f.x0, f.z0]].map(([lx, lz]) => [x + lx * c - lz * s, z + lx * s + lz * c]);
  }
  function polyGap(P, Q) { // jarak terdekat dua poligon tertutup (0 bila bersinggungan/di dalam)
    let g = Infinity;
    for (const p of P) g = Math.min(g, distPoly(p[0], p[1], Q, true));
    for (const q of Q) g = Math.min(g, distPoly(q[0], q[1], P, true));
    return g;
  }
  function clearance(u) {
    const D = u.drive;
    const look = Math.min(D.path.totalLen - D.s, 8 + (D.v * D.v) / (2 * D.spec.acc));
    const here = bodyPos(u);
    const obs = [];
    for (const b of trafficBodies()) {
      if (Math.abs(b.body[0][0] - here.x) + Math.abs(b.body[0][1] - here.z) > 70) continue;
      obs.push({ poly: b.body, who: b.id, m: b.halfW + 0.6, line: true });
    }
    for (const o of Object.values(units)) {
      if (o === u || o.a.root.visible === false) continue;
      const op = bodyPos(o);
      if (Math.abs(op.x - here.x) + Math.abs(op.z - here.z) > 80) continue;
      obs.push({ poly: footPoly(o), who: o.id, m: 0.5 });
    }
    // rintangan yang SUDAH bersinggungan dengan tapak sekarang tidak menahan (mis. lepas dari sebelah alat lain)
    const nowFoot = footPoly(u);
    const live = obs.filter((o) => (o.line ? minLineGap(nowFoot, o.poly) : polyGap(nowFoot, o.poly)) >= o.m * 0.5);
    let gap = Infinity; let who = null;
    for (let d = 1; d <= look + 1e-6 && gap === Infinity; d += 1) {
      const sA = Math.min(D.path.totalLen, D.s + d);
      const p = sampleAt(D.path, sA);
      let ry = D.ry;
      if (!D.rail) { const h = headingAt(D.path, sA); ry = -(D.sign > 0 ? h : h + Math.PI); }
      const fp = footAt(u, p.x, p.z, ry);
      for (const o of live) {
        const g = o.line ? minLineGap(fp, o.poly) : polyGap(fp, o.poly);
        if (g < o.m) { gap = d - 1; who = o.who; break; }
      }
    }
    u.blockedBy = gap < 4 ? who : null;
    return gap;
  }
  function minLineGap(P, line) { // poligon alat vs polyline badan kendaraan
    let g = Infinity;
    for (const q of line) g = Math.min(g, distPoly(q[0], q[1], P, true));
    for (const p of P) g = Math.min(g, distPoly(p[0], p[1], line, false));
    return g;
  }
  function stepDrive(u, dt) {
    const t = u.cur; const D = u.drive;
    if (t.skip || !D) { finishDrive(u, t); return true; }
    // lintasan lewat apron: minta mulut apron ditutup, tunggu sampai kendaraan di dalam zona keluar semua
    // Batas tunggu 20 dtk: sesudahnya tetap berangkat pelan (jarak aman clearance() tetap menahan bila ada kendaraan
    // tepat di lintasan) → tidak pernah saling tunggu selamanya dengan lalu lintas (👤 §161: dunia tidak boleh stuck)
    // §165: tanpa batas 20 dtk lagi — koridor = seluruh sisa lintasan, kendaraan baru berhenti di tepinya, yang di dalam keluar
    //   sendiri → alat menunggu sampai benar-benar kosong (berangkat paksa dulu = alat menembus truk di kecepatan 4×)
    if (!D.cleared) { u.requesting = true; D.waitT = (D.waitT || 0) + dt; if (apronBusy(zoneOf(u))) { if (D.waitT > 60 && !D.logged) { D.logged = true; waitLog.push([u.id, 'apron', +clock.toFixed(1)]); } return false; } D.cleared = true; }
    const remain = D.path.totalLen - D.s;
    let gap = clearance(u);
    // §165: tidak ada lagi "lanjut pelan menembus" setelah 20 dtk — tertahan kendaraan di lintasan dicatat (uji) & tetap menunggu
    D.stallT = (D.v < 0.05 && gap < 2) ? (D.stallT || 0) + dt : 0;
    if (D.stallT > 20 && !D.stallLogged) { D.stallLogged = true; waitLog.push([u.id, `macet:${u.blockedBy ?? '?'}`, +clock.toFixed(1)]); }
    // batas belok: v ≤ √(aLat/κ) dari perubahan haluan 4 m ke depan
    const h1 = headingAt(D.path, D.s); const h2 = headingAt(D.path, Math.min(D.path.totalLen, D.s + 4));
    const kap = Math.abs(angDiff(h2, h1)) / 4;
    let vT = Math.min(D.spec.vmax, Math.sqrt(D.spec.aLat / Math.max(1e-4, kap)), Math.sqrt(2 * D.spec.acc * 0.8 * Math.max(0, remain)) + 0.05);
    if (gap < Infinity) vT = Math.min(vT, Math.sqrt(2 * D.spec.acc * Math.max(0, gap - 0.5)));
    D.v = THREE.MathUtils.clamp(vT, D.v - D.spec.acc * 1.5 * dt, D.v + D.spec.acc * dt);
    D.v = Math.max(0, D.v);
    D.s = Math.min(D.path.totalLen, D.s + D.v * dt);
    applyDrivePose(u);
    if (D.s >= D.path.totalLen - 1e-3) { finishDrive(u, t); return true; }
    return false;
  }
  function applyDrivePose(u) {
    const D = u.drive; const r = u.a.root;
    const p = sampleAt(D.path, D.s, D.i); D.i = p.i;
    let ry = D.ry;
    if (!D.rail) {
      const h = headingAt(D.path, D.s);
      ry = -(D.sign > 0 ? h : h + Math.PI);
      ry = D.ry + angDiff(ry, D.ry); // cabang sudut kontinu
      D.ry = ry;
    }
    const fx = Math.cos(-ry); const fz = Math.sin(-ry);
    if (u.id.startsWith('H') && u.a.joints?.travel) {
      // roda berputar lewat sendi travel (periode keliling roda), root digeser balik → badan tepat di lintasan; 0 di tujuan
      const tv = wrapP(D.sign * (D.s - D.path.totalLen));
      u.a.set('travel', tv);
      r.position.x = p.x - tv * fx; r.position.z = p.z - tv * fz;
    } else {
      r.position.x = p.x; r.position.z = p.z;
      if (u.a.joints?.wheelTravel) { u.odo = D.sign * D.s; u.a.joints.wheelTravel.apply?.(u.odo); }
      if (u.a.joints?.steerAngle) {
        const kap = angDiff(headingAt(D.path, Math.min(D.path.totalLen, D.s + 3)), headingAt(D.path, D.s)) / 3;
        u.a.set('steerAngle', THREE.MathUtils.clamp(THREE.MathUtils.radToDeg(Math.atan(kap * 8)) * D.sign, -20, 20)); // ❓ jarak roda ±8 m
      }
    }
    r.rotation.y = ry;
  }
  function finishDrive(u, t) {
    const D = u.drive;
    if (D && !t.skip) {
      const end = D.path.dense[D.path.dense.length - 1];
      if (u.id.startsWith('H') && u.a.joints?.travel) u.a.set('travel', 0);
      u.a.root.position.x = end.x; u.a.root.position.z = end.z;
      const dr = t.endRy !== undefined ? angDiff(t.endRy, D.ry) : 0;
      if (Math.abs(dr) < 0.05) u.a.root.rotation.y = D.ry + dr; // sisa sudut mungil → tepat pose tujuan
      if (u.a.joints?.steerAngle) u.a.set('steerAngle', 0);
    }
    u.drive = null; u.blockedBy = null; u.requesting = false; u.state = t.after || 'idle';
  }
  const drive = (u, pts, opt = {}) => push(u, { k: 'drive', pts, ...opt });

  // Koridor alat: lintasan dari posisi sekarang sampai ±45 m ke depan (tiap 2 m) + jari-jari sudut tapak (❓ 45 m ≈ 30 dtk jalan MHC)
  const FOOT_R = Object.fromEntries(Object.entries(FOOT).map(([k, f]) => [k, Math.max(...[[f.x0, f.z0], [f.x1, f.z0], [f.x1, f.z1], [f.x0, f.z1]].map(([x, z]) => Math.hypot(x, z)))]));
  function zoneOf(u) {
    const D = u.drive; if (!D) return null;
    const pts = [];
    // §165: seluruh SISA lintasan (menyusut dari belakang, tidak pernah tumbuh ke depan). Koridor 45 m bergulir dulu menelan
    //   truk yang sudah berhenti di tepinya → truk & alat saling tunggu → lepas paksa → alat menembus truk
    for (let s = D.s; s <= D.path.totalLen + 1e-6; s += 2) { const p = sampleAt(D.path, s); pts.push([p.x, p.z]); }
    { const e = sampleAt(D.path, D.path.totalLen); pts.push([e.x, e.z]); }
    let cx = 0; let cz = 0; for (const [x, z] of pts) { cx += x; cz += z; } cx /= pts.length; cz /= pts.length;
    const ext = Math.max(...pts.map(([x, z]) => Math.hypot(x - cx, z - cz))) + FOOT_R[u.id];
    return { id: u.id, pts, r: FOOT_R[u.id] + 0.5, cx, cz, ext };
  }
  let obsCache = { list: [], closed: false, zones: [] };
  function refreshObstacles() {
    const list = []; const zones = [];
    for (const u of Object.values(units)) {
      if (u.state !== 'drive' || !u.drive || u.drive.rail) continue;
      // hanya alat yang benar-benar bergerak jadi rintangan; yang masih menunggu = diam di tempat (truk di bawah hopper boleh keluar)
      if (u.drive.cleared) list.push({ id: u.id, poly: footPoly(u) });
      if (u.drive.zone) { const zn = zoneOf(u); if (zn) zones.push(zn); }
    }
    obsCache = { list, closed: zones.length > 0, zones };
  }
  function footPoly(u) { const p = bodyPos(u); return footAt(u, p.x, p.z, u.a.root.rotation.y); }
  function distPoly(px, pz, poly, closed) {
    let best = Infinity; let inside = false;
    for (let i = 1; i < poly.length; i++) {
      const [x1, z1] = poly[i - 1]; const [x2, z2] = poly[i];
      const dx = x2 - x1; const dz = z2 - z1; const l2 = dx * dx + dz * dz || 1e-6;
      const k = clamp01(((px - x1) * dx + (pz - z1) * dz) / l2);
      best = Math.min(best, Math.hypot(px - (x1 + dx * k), pz - (z1 + dz * k)));
      if (closed && ((z1 > pz) !== (z2 > pz)) && px < x1 + ((pz - z1) * dx) / (dz || 1e-9)) inside = !inside;
    }
    return inside ? 0 : best;
  }

  // sudut putar agar boom searah +X dunia (maju ke barat) saat jalan
  function travelSlew(u) {
    if (calib[`ts_${u.id}`] !== undefined) return calib[`ts_${u.id}`];
    const a = u.a; const gm = a.sockets?.grabMouth; const s0 = a.get('slew');
    let best = 0; let bx = -Infinity; const v = new THREE.Vector3();
    for (const s of [90, -90]) { a.set('slew', s); a.root.updateMatrixWorld(true); gm?.getWorldPosition(v); const dx = (v.x - a.root.position.x) * Math.cos(-a.root.rotation.y); if (dx > bx) { bx = dx; best = s; } }
    a.set('slew', s0); a.root.updateMatrixWorld(true);
    calib[`ts_${u.id}`] = best;
    return best;
  }

  // ---------- Urutan per alat ----------
  function craneOut(u) {
    const ts = travelSlew(u); const w = EQUIP_POSES[u.id].work;
    joints(u, { hoist: 6, grabOpen: 0.25, grabPayload: 0 }, 4);
    joints(u, { slew: ts, luff: TRAVEL_LUFF }, 10); // rig berputar, boom searah jalan
    drive(u, ROUTES[u.id], { endRy: w.rotY, after: 'arrived' });
    joints(u, { slew: 0, steerAngle: 0 }, 7);
    joints(u, { outriggerSwing: 1 }, 6);
    joints(u, { outriggerJack: 1 }, 5);
    joints(u, { luff: w.luff }, 6);
    call(u, () => { u.state = 'ready'; });
  }
  function craneHome(u) {
    const ts = travelSlew(u); const pk = EQUIP_POSES[u.id].park;
    // dipanggil dari keadaan apa pun (kerja, masih berangkat, setengah jalan): langkah simpan hanya bila kaki terpasang
    const deployed = (u.a.get?.('outriggerJack') ?? 0) > 0.01 || (u.a.get?.('outriggerSwing') ?? 0) > 0.01 || u.state === 'ready' || u.state === 'arrived';
    call(u, () => { u.state = 'stowing'; });
    joints(u, { hoist: 6, grabOpen: 0, grabPayload: 0 }, 5); // capit tetap menutup supaya biji tidak tumpah ke dermaga (§202)
    if (deployed) {
      joints(u, { slew: 0, luff: 62 }, 9); // boom keluar dari atas kapal dulu
      call(u, () => { u.clear = true; });
      joints(u, { outriggerJack: 0 }, 5);
      joints(u, { outriggerSwing: 0 }, 6);
    } else call(u, () => { u.clear = true; });
    joints(u, { slew: ts, luff: TRAVEL_LUFF }, 9);
    drive(u, [...ROUTES[u.id]].reverse(), { endRy: pk.rotY, after: 'parking' });
    joints(u, { slew: pk.slew, luff: pk.luff, steerAngle: 0, hoist: pk.hoist ?? 6, grabOpen: pk.grabOpen ?? 0.25 }, 9); // pose parkir: capit terangkat ke ujung boom & menutup
    call(u, () => { u.state = 'park'; });
  }
  function hopperOut(u) {
    joints(u, { flexFlap: 0, dischargeGate: 0 }, 3);
    drive(u, ROUTES[u.id], { endRy: 0, after: 'arrived' });
    joints(u, { flexFlap: 0.6 }, 4);
    call(u, () => { u.state = 'ready'; });
  }
  function hopperHome(u) {
    call(u, () => { u.state = 'stowing'; });
    waitFor(u, () => !pouring_(u.id)); // habiskan dulu aliran ke truk
    joints(u, { flexFlap: 0, dischargeGate: 0 }, 3);
    drive(u, [...ROUTES[u.id]].reverse(), { endRy: 0, after: 'parking' });
    call(u, () => { u.state = 'park'; });
  }
  function loaderOut(u) {
    const pk = EQUIP_POSES.L.park; const w = EQUIP_POSES.L.work;
    joints(u, { cargoFlow: 0, chuteTelescope: pk.chute, boomShuttle: pk.shuttle }, 5);
    joints(u, { slew: pk.slew ?? 0, luff: pk.luff }, 8);
    drive(u, ROUTES.L, { rail: true, after: 'arrived' });
    // §198 👤 boom menunggu TERANGKAT di titik kerja selama kapal digeser ke tambatan. Dulu chute (mulut Y 8,4) sudah turun
    //   sebelum kapal tiba → haluan & tutup palka menembusnya. Turun hanya bila tertambat & palkanya sudah terbuka.
    waitFor(u, () => berthed && hatchesOpen());
    joints(u, { slew: w.slew }, 6); // putar dulu selagi boom tinggi, baru turun tepat di atas palka
    joints(u, { luff: w.luff }, 8);
    joints(u, { boomShuttle: w.shuttle }, 5);
    joints(u, { chuteTelescope: w.chute }, 7);
    call(u, () => { u.state = 'ready'; });
  }
  function loaderHome(u) {
    const pk = EQUIP_POSES.L.park;
    call(u, () => { u.state = 'stowing'; });
    joints(u, { cargoFlow: 0 }, 3);
    joints(u, { chuteTelescope: pk.chute, boomShuttle: pk.shuttle }, 6);
    joints(u, { luff: pk.luff }, 8); // kebalikan loaderOut: naik dulu, baru putar
    joints(u, { slew: pk.slew ?? 0 }, 6);
    call(u, () => { u.clear = true; });
    drive(u, [...ROUTES.L].reverse(), { rail: true, after: 'parking' });
    call(u, () => { u.state = 'park'; });
  }
  const crew = (sc) => (sc === 'B' ? ['L'] : ['G2', 'G', 'H2', 'H1']);
  function sendHome(id) {
    const u = units[id]; if (!u) return;
    clearQ(u); u.clear = false;
    if (id === 'G' || id === 'G2') craneHome(u); else if (id === 'L') loaderHome(u); else hopperHome(u);
  }

  const mouth = new THREE.Vector3();
  function stepFill(dt) {
    const L = units.L.a; const s = A[shipKey]; const n = `cargoHold${fill.hold}`;
    const pile = s.cargoVolume(fill.hold);
    L.sockets.chuteOutlet.getWorldPosition(mouth);
    const range = L.chuteRange.max - L.chuteRange.min; const v = L.get('chuteTelescope');
    const goal = clamp01(v + (mouth.y - pile.surfaceAt(mouth) - CHUTE_GAP) / range);
    const move = CHUTE_SPEED * dt / range;
    L.set('chuteTelescope', v + Math.max(-move, Math.min(move, goal - v)));
    if (Math.abs(goal - v) < 0.02) fill.pour = true; // chute turun dulu, baru biji mengalir
    const full = s.get(n) >= 0.92;
    const f = L.get('cargoFlow');
    L.set('cargoFlow', Math.max(0, Math.min(FLOW, f + (fill.pour && !full ? 1 : -1) * FLOW * dt / 3)));
    if (!full && L.grainStreams[0].state.landed) s.set(n, Math.min(0.92, s.get(n) + fill.rate * dt)); // naik selama aliran menyentuh tumpukan
  }

  // ---------- API ----------
  return {
    // lalu lintas → sumber badan kendaraan (agar alat mengalah)
    setTraffic({ bodies, busy, truckAt, hopperDump, pouring }) { trafficBodies = bodies; apronBusy = busy; truckAt_ = truckAt || truckAt_; hopperDump_ = hopperDump || hopperDump_; pouring_ = pouring || pouring_; },
    cycleWait() { return Object.fromEntries(cycles.map((c) => [c.uid, +(c.waitT || 0).toFixed(1)])); },
    hoppersReady() { return ['H1', 'H2'].every((id) => !units[id] || units[id].state === 'ready'); },
    // alat yang sedang/akan jalan → rintangan untuk lalu lintas (alat diam di parkir/kerja tidak menghalangi jalur)
    obstacles() { return obsCache; },
    _units: units,
    waits() { return waitLog; }, // jejak alat menunggu lama (uji)
    // awal skenario: palka kapal tertutup (berlayar), isi palka sesuai jenis skenario
    begin(sc) {
      cycles = []; fill = null; shipTweens.length = 0; berthed = false;
      shipKey = SETUP[sc].ship; holds = SETUP[sc].holds ? [...SETUP[sc].holds] : []; craneHold = {};
      const ship = A[shipKey];
      if (ship?.joints?.hatchOpen) ship.set('hatchOpen', 0);
      if (ship?.joints?.tarpCover) ship.set('tarpCover', 1);
      if (ship?.joints?.cargoLevel) ship.set('cargoLevel', sc === 'B' ? 0.08 : 0.85);
      for (const c of shipCranes()) for (const [n, v] of [['Slew', c.slew], ['Luff', c.luff], ['Hoist', 2.2], ['Grab', 0], ['Payload', 0]]) if (ship.joints[`crane${c.idx}${n}`]) ship.set(`crane${c.idx}${n}`, v);
      for (const id of Object.keys(units)) if (!crew(sc).includes(id) && units[id].state !== 'park') sendHome(id);
    },
    // kapal mulai bermanuver → alat berangkat dari parkir berurutan (yang posisinya paling jauh duluan)
    dispatch(sc) {
      const ids = crew(sc);
      ids.forEach((id, i) => {
        const u = units[id]; if (!u) return;
        clearQ(u); u.clear = false;
        wait(u, [0, 14, 6, 16][i] ?? 0); // ❓ jeda berangkat antar-alat
        if (id === 'G' || id === 'G2') craneOut(u); else if (id === 'L') loaderOut(u); else hopperOut(u);
      });
    },
    // kapal sudah tertambat → palka yang dikerjakan dibuka bergantian (jeda 10 dtk ❓)
    moored(sc) {
      berthed = true;
      const ship = A[shipKey];
      if (sc === 'A' && ship) {
        // palka terdekat dari tiap MHC (tongkang 3 palka, Panamax 7, Supramax 5 …) — tidak boleh sama
        const list = Object.keys(ship.sockets || {}).filter((n) => /^hold_\d+$/.test(n)).map((n) => ({ n: +n.slice(5), p: sockPos(ship, n) }));
        for (const id of ['G', 'G2']) {
          const wx = EQUIP_POSES[id].work.x;
          const best = list.filter((h) => !Object.values(craneHold).includes(h.n)).sort((a, b) => Math.abs(a.p.x - wx) - Math.abs(b.p.x - wx))[0];
          if (best) craneHold[id] = best.n;
        }
        holds = Object.values(craneHold);
      }
      const t0 = shipCranesAway(1); // boom sandaran melintang di atas palka 2 & 4 → singkirkan sebelum tutup palka dibuka
      holds.forEach((h, i) => shipJoint(`hatchHold${h}`, 1, t0 + 2 + i * 10, 16));
      shipJoint('tarpCover', 0, 2, 20);
    },
    ready(sc) {
      const s = A[shipKey];
      const hatchOk = hatchesOpen() && (s?.get('tarpCover') ?? 0) < 0.02 && shipCranesAt(() => CRANE_AWAY.luff);
      return hatchOk && crew(sc).every((id) => !units[id] || units[id].state === 'ready');
    },
    startWork(sc) {
      if (sc === 'A') {
        const pairs = [['G', craneHold.G, 'H2', 42, 0], ['G2', craneHold.G2, 'H1', 42, 13]];
        for (const [id, hold, hop, per, dl] of pairs) {
          const u = units[id]; if (!u || !hold) continue;
          const H = units[hop]?.a;
          const c = buildGrabCycle(u, hold, hop, per, dl, {
            ship: A[shipKey], shipKey, H, calib,
            onHopperDump: () => hopperDump_(hop, GRAB_TO_TRUCK), // katup membuka & bak terisi bertahap di aliran-sim.js
            needTruck: () => Boolean(truckAt_(hop)),
          });
          if (c) push(u, { k: 'cycle', cycle: c });
        }
      } else {
        fill = { hold: holds[0], rate: 0.0025, pour: false }; // ❓ ±5 menit tampil untuk mengisi palka
      }
    },
    // fase 9: kerja berhenti, boom keluar dari atas kapal, palka ditutup bergantian, alat pulang ke parkir
    teardown(sc) {
      cycles = []; fill = null; berthed = false;
      shipTweens.length = 0; // batal saat palka masih membuka: gerak buka dihentikan, lalu ditutup dari posisi itu
      for (const id of crew(sc)) sendHome(id);
      if (!shipCranesAt((c) => c.luff)) shipCranesStow(16); // boom MHC sudah keluar pada ±14 dtk
      [...holds].reverse().forEach((h, i) => shipJoint(`hatchHold${h}`, 0, 9 + i * 10, 16));
      shipJoint('tarpCover', 1, 9, 20);
    },
    // kapal boleh lepas: semua palka tertutup & boom alat sudah keluar dari atas kapal
    shipClear(sc) {
      const s = A[shipKey];
      const hatchOk = holds.every((h) => (s?.get(`hatchHold${h}`) ?? 0) < 0.02) && (s?.get('tarpCover') ?? 1) > 0.98 && shipCranesAt((c) => c.luff);
      const booms = crew(sc).filter((id) => id !== 'H1' && id !== 'H2').every((id) => !units[id] || units[id].clear || units[id].state === 'park');
      return hatchOk && booms;
    },
    // berhenti paksa: siklus dihentikan, semua alat pulang berjalan (tanpa lompat)
    abort() {
      cycles = []; fill = null; shipTweens.length = 0; berthed = false;
      for (const [id, u] of Object.entries(units)) if (u.state !== 'park' || u.q.length || u.cur) sendHome(id);
    },
    busy() { return Object.values(units).some((u) => u.state !== 'park' || u.q.length || u.cur); },
    update(dt) {
      clock += dt;
      for (let i = shipTweens.length - 1; i >= 0; i--) {
        const t = shipTweens[i];
        if (clock < t.at) continue;
        if (t.from === null) t.from = t.s.get(t.name);
        const e = smooth(clamp01((clock - t.at) / t.dur));
        const to = t.wrap ? t.from + wrap180(t.to - t.from) : t.to; const v = t.from + (to - t.from) * e;
        t.s.set(t.name, t.wrap ? wrap180(v) : v);
        if (e >= 1) shipTweens.splice(i, 1);
      }
      for (const u of Object.values(units)) stepUnit(u, dt);
      refreshObstacles();
      for (const c of cycles) stepCycle(c, dt);
      if (fill && A[shipKey] && units.L) stepFill(dt);
    },
    units, // QC
  };
}
