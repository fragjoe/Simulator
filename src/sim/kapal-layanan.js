// Kapal layanan (pandu & 2 tunda): kemudi kinematik tanpa teleport (laju & percepatan putar terbatas, geser samping
//   dibatasi), rute memutari lambung kapal besar, darat, pemecah ombak & sesama kapal layanan, pemisahan lambung —
//   dipecah dari skenario.js (§162). Sutradara (skenario.js) memberi rencana aktif lewat setPlan() & ukuran lambung lewat setHull().
import { buildSmoothPath } from '../dunia/layout.js';
import { resamplePolyline } from './jaringan-lajur.js';
import { CHANNEL_X, angDiff } from './skenario-rencana.js';

// Kemampuan manuver kapal layanan (❓ asumsi: pandu ±18 kn, tunda ASD ±12 kn; laju putar dibatasi → tanpa "patah")
export const BOAT_SPEC = {
  // yawAcc = percepatan putar (rad/s²), sway = laju menyamping maks, rev = laju mundur maks ❓ (kapal tidak bisa
  //   langsung berbelok penuh atau jalan miring cepat → gerak tidak patah / tidak "bingung", 👤 §161)
  PB: { vmax: 9.0, acc: 1.2, yawRate: 0.30, yawAcc: 0.12, sway: 0.6, rev: 1.5, halfLen: 7.5, halfBeam: 2.4 },  // 📐 Damen 1505: LOA 15 m, B 4,8 m
  HT: { vmax: 6.0, acc: 0.7, yawRate: 0.20, yawAcc: 0.07, sway: 1.2, rev: 3.0, halfLen: 14.3, halfBeam: 5.2 }, // 📐 ASD 2810: LOA 28,6 m, B 10,4 m
};
export const TOW_LEN = 26;    // ❓ panjang tali tunda saat menarik
export const CORRIDOR_Z = 52; // lintasan aman kapal layanan: utara bibir Dermaga Utama
// Daratan & pemecah ombak (larangan kapal layanan): [x0, x1, z0, z1]
export const LAND = [
  [-260, 212, -400, 0.4],     // Dermaga Utama + daratan
  [209.6, 266, -400, 290.4],  // Dermaga Beton Barat
  [83, 340, 316, 334], [213, 345, 316, 334], [-182, -58, 316, 334], [-296, -176, 316, 334], // batas alur pelampung z 325 (pemecah ombaknya sudah dihapus §189)
];

export function createServiceBoats({ A, ship, shipPose, shipLocalToWorld }) {
  let plan = null;      // rencana skenario aktif (null = suasana)
  let HL = 114.5;       // setengah panjang & lebar lambung kapal aktif
  let HB = 16.13;
  const boats = {
    PB: { key: 'PB_1', home: null, spec: BOAT_SPEC.PB, prio: 1, local: { x: 0, z: 0 } },
    HT1: { key: 'HT_1', home: null, spec: BOAT_SPEC.HT, prio: 2, side: 1, local: { x: 45, z: 0 } },
    HT2: { key: 'HT_2', home: null, spec: BOAT_SPEC.HT, prio: 3, side: 1, local: { x: -45, z: 0 } },
  };
  for (const b of Object.values(boats)) {
    const a = A[b.key];
    if (a) { b.home = { x: a.root.position.x, z: a.root.position.z, ry: a.root.rotation.y }; ctlSync(b); }
  }
  // kapal diam lain = rintangan kapal layanan (tunda A di tambatan barat)
  const staticBoats = ['A_tug'].filter((k) => A[k]).map((k) => ({ x: A[k].root.position.x, z: A[k].root.position.z, psi: -A[k].root.rotation.y, spec: { halfLen: 13, halfBeam: 4.5 } }));

  // ---------- Kendali kapal layanan (kemudi kinematik, tanpa teleport) ----------
  function ctlSync(b) {
    const a = A[b.key];
    if (!a) return;
    b.x = a.root.position.x; b.z = a.root.position.z; b.psi = -a.root.rotation.y;
    b.vx = 0; b.vz = 0; b.r = 0; b.mode = 'idle'; b.path = null; b.hold = null; b.prevT = null;
  }
  function ctlApply(b) {
    const a = A[b.key];
    if (!a) return;
    a.root.position.x = b.x; a.root.position.z = b.z; a.root.rotation.y = -b.psi;
  }
  // Segmen a→b memotong persegi (pose p, setengah ukuran hx/hz + margin m)? (klip Liang–Barsky di koordinat lokal)
  function segHitsBox(a, b, p, hx, hz, m) {
    const c = Math.cos(p.ry); const sn = Math.sin(p.ry);
    const loc = (q) => { const dx = q.x - p.x; const dz = q.z - p.z; return [dx * c - dz * sn, dx * sn + dz * c]; };
    const [ax, az] = loc(a); const [bx, bz] = loc(b);
    const X = hx + m; const Z = hz + m;
    let t0 = 0; let t1 = 1; const dx = bx - ax; const dz = bz - az;
    for (const [pp, qq] of [[-dx, ax + X], [dx, X - ax], [-dz, az + Z], [dz, Z - az]]) {
      if (Math.abs(pp) < 1e-9) { if (qq < 0) return false; continue; }
      const r = qq / pp;
      if (pp < 0) { if (r > t1) return false; if (r > t0) t0 = r; } else { if (r < t0) return false; if (r < t1) t1 = r; }
    }
    return t1 - t0 > 1e-4;
  }
  const insideShip = (q, p, m) => {
    const c = Math.cos(p.ry); const sn = Math.sin(p.ry); const dx = q.x - p.x; const dz = q.z - p.z;
    return Math.abs(dx * c - dz * sn) < HL + m && Math.abs(dx * sn + dz * c) < HB + m;
  };
  // Rute terpendek a→b memutari lambung kapal (graf visibilitas: titik sudut persegi lambung + jarak aman 22 m)
  const SHIP_CLEAR = 22;
  // boxes = kapal layanan lain yang diam/menunggu atau titik tujuannya (dihindari, bukan ditunggui di belakangnya)
  const inBoxR = (q, r, m) => {
    const c = Math.cos(r.p.ry); const sn = Math.sin(r.p.ry); const dx = q.x - r.p.x; const dz = q.z - r.p.z;
    return Math.abs(dx * c - dz * sn) < r.hl + m && Math.abs(dx * sn + dz * c) < r.hb + m;
  };
  function routeAround(a, b, poses, boxes = []) {
    const rects = [...poses.filter(Boolean).map((p) => ({ p, hl: HL, hb: HB, c: SHIP_CLEAR })), ...boxes]
      .filter((r) => !inBoxR(a, r, r.c - 4) && !inBoxR(b, r, r.c - 4));
    const nodes = [a, b];
    for (const r of rects) for (const [ux, uz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const q = shipLocalToWorld({ x: ux * (r.hl + r.c), z: uz * (r.hb + r.c) }, r.p);
      if (!rects.some((o) => inBoxR(q, o, o.c - 5)) && !inLand(q, 6)) nodes.push(q);
    }
    const free = (u, v) => !rects.some((r) => segHitsBox(u, v, r.p, r.hl, r.hb, r.c - 4));
    const n = nodes.length; const dist = new Array(n).fill(Infinity); const prev = new Array(n).fill(-1); const done = new Array(n).fill(false);
    dist[0] = 0;
    for (let it = 0; it < n; it++) {
      let u = -1;
      for (let i = 0; i < n; i++) if (!done[i] && (u < 0 || dist[i] < dist[u])) u = i;
      if (u < 0 || dist[u] === Infinity) break;
      done[u] = true;
      if (u === 1) break;
      for (let v = 0; v < n; v++) {
        if (done[v] || !free(nodes[u], nodes[v])) continue;
        const d = dist[u] + Math.hypot(nodes[u].x - nodes[v].x, nodes[u].z - nodes[v].z);
        if (d < dist[v]) { dist[v] = d; prev[v] = u; }
      }
    }
    if (prev[1] < 0) return [b];
    const out = [];
    for (let v = 1; v > 0; v = prev[v]) out.unshift(nodes[v]);
    return out;
  }
  const inLand = (q, m = 0) => LAND.some(([x0, x1, z0, z1]) => q.x > x0 - m && q.x < x1 + m && q.z > z0 - m && q.z < z1 + m);
  // Lintasan kapal layanan: keluar dari bibir dermaga lewat koridor z = CORRIDOR_Z, lewati celah pemecah ombak bila
  //   tujuan di luar, rute memutari lambung kapal (pose sekarang + pose rencana), masuk tegak lurus bibir dermaga
  function corridorPath(from, to, out = null, poses = [], boxes = []) {
    const wps = [[from.x, from.z]];
    if (out) wps.push([out.x, out.z, 14]);
    let st = out || from;
    if (st.z < CORRIDOR_Z - 4) { st = { x: st.x, z: CORRIDOR_Z }; wps.push([st.x, st.z, 18]); }
    const en = to.z < CORRIDOR_Z - 4 ? { x: to.x, z: CORRIDOR_Z } : to;
    const legs = [];
    const outside = (q) => q.z > 325;
    if (outside(st) !== outside(en)) {
      const g1 = { x: CHANNEL_X + (outside(st) ? -18 : 18), z: outside(st) ? 352 : 298 };
      const g2 = { x: CHANNEL_X + (outside(st) ? -18 : 18), z: outside(st) ? 298 : 352 };
      legs.push([st, g1], [g2, en]);
    } else legs.push([st, en]);
    const ps = [shipPose(), ...poses];
    for (const [a, b] of legs) {
      if (a !== st) wps.push([a.x, a.z, 30]);
      for (const q of routeAround(a, b, ps, boxes)) wps.push([q.x, q.z, 18]);
    }
    if (en !== to) wps.push([to.x, to.z]);
    wps[wps.length - 1] = [wps[wps.length - 1][0], wps[wps.length - 1][1]];
    return buildSmoothPath(wps, 10);
  }
  function setPath(b, pts, then = null) {
    const r = resamplePolyline(pts, 1.0);
    b.mode = 'path'; b.path = r; b.ps = 0; b.pi = 0; b.then = then; b.stuck = 0; b.holdThen = null;
  }
  function setHold(b, fn) {
    if (b.mode === 'path') { const sp = Math.hypot(b.vx, b.vz); b.vx = Math.cos(b.psi) * sp; b.vz = Math.sin(b.psi) * sp; }
    b.mode = 'hold'; b.hold = fn; b.prevT = null; b.holdThen = null;
  }
  const shipPsi = () => -shipPose().ry;
  // titik tahan tunda = titik dorong lambung + jarak b.extra (20 = menunggu, 0 = menempel, TOW_LEN = menarik dgn tali)
  const tugLocalZ = () => plan.tugSide * (HB + BOAT_SPEC.HT.halfLen + 0.9);
  const pushTarget = (b) => {
    if (!b.pushFn) b.pushFn = () => {
      const q = shipLocalToWorld({ x: b.local.x, z: tugLocalZ() + plan.tugSide * b.extra }, b.refPose || shipPose());
      return { x: q.x, z: q.z, psi: -(b.refPose ? b.refPose.ry : shipPose().ry) - (Math.PI / 2) * plan.tugSide };
    };
    return b.pushFn;
  };
  const tugAttached = (b) => b.mode === 'hold' && b.hold === b.pushFn && b.extra === 0
    && (() => { const T = b.pushFn(); return Math.hypot(T.x - b.x, T.z - b.z) < 2.5; })();
  // Kapal layanan lain sebagai rintangan rute: yang diam/menahan posisi di tempatnya, yang sedang berlayar di titik tujuannya
  function boatBoxes(b) {
    const out = [];
    for (const o of [...Object.values(boats), ...staticBoats]) {
      if (o === b || o.x === undefined || !o.spec) continue;
      const box = (x, z, psi) => out.push({ p: { x, z, ry: -psi }, hl: o.spec.halfLen, hb: o.spec.halfBeam, c: 9 });
      if (o.mode === 'path' && o.path) { const e = o.path.dense[o.path.dense.length - 1]; const e0 = o.path.dense[Math.max(0, o.path.dense.length - 4)]; box(e.x, e.z, Math.atan2(e.z - e0.z, e.x - e0.x)); }
      else if (o.mode === 'hold' && o.hold && !o.hold.isHome) { const T = o.hold(); box(T.x, T.z, T.psi); }
      else box(o.x, o.z, o.psi);
    }
    return out;
  }
  function routeTo(b, to, then, poses = [], out = null) {
    // berangkat dari tambatan: geser menyamping ±10 m menjauhi dermaga dulu (ASD/pandu bisa), baru berlayar —
    //   kalau langsung berbelok, buritan menyapu bibir dermaga (terdorong keluar = tampak "meluncur")
    if (b.home && Math.hypot(b.x - b.home.x, b.z - b.home.z) < 4 && b.mode !== 'path') {
      const tgt = { x: b.x, z: b.z + 10, psi: b.psi }; // ❓ laut di +Z dermaga utama
      setHold(b, () => tgt);
      b.holdThen = () => routeTo(b, to, then, poses, out);
      b.replan = null;
      return;
    }
    setPath(b, corridorPath({ x: b.x, z: b.z }, to, out, poses, boatBoxes(b)), then);
    b.replan = () => { const r = b.replans; routeTo(b, to, then, poses); b.replans = r; };
  }
  function dispatchTugs(extra, poses = []) {
    [boats.HT1, boats.HT2].forEach((b, i) => {
      b.extra = extra; b.returning = false; b.towing = false;
      const ref = poses[0] || shipPose();
      b.refPose = poses.length ? poses[0] : null;
      const wait = shipLocalToWorld({ x: b.local.x, z: tugLocalZ() + plan.tugSide * 20 }, ref);
      b.replans = 0;
      b.delay = i * 30; // ❓ tunda ke-2 berangkat 30 dtk kemudian (👤 §161: tidak berbarengan keluar dari tambatan)
      b.pending = () => routeTo(b, wait, () => setHold(b, pushTarget(b)), poses);
    });
  }
  const homeTarget = (b) => { const f = () => ({ x: b.home.x, z: b.home.z, psi: -b.home.ry }); f.isHome = true; return f; };
  function goHome(b, out = null) {
    b.replans = 0; b.towing = false;
    if (Math.hypot(b.x - b.home.x, b.z - b.home.z) < 3 && b.mode !== 'path') { setHold(b, homeTarget(b)); return; }
    routeTo(b, { x: b.home.x, z: b.home.z }, () => setHold(b, homeTarget(b)), [], out);
  }
  function aheadSlow(b) {
    // mengalah: kapal layanan lain / diam dalam kerucut depan ±35° → kurangi laju (prioritas lebih rendah mengalah)
    let lim = Infinity; b.blocker = null;
    const fx = Math.cos(b.psi); const fz = Math.sin(b.psi);
    for (const o of [...Object.values(boats), ...staticBoats]) {
      if (o === b || o.x === undefined) continue;
      const dx = o.x - b.x; const dz = o.z - b.z; const d = Math.hypot(dx, dz);
      if (d > 45 || d < 1e-3) continue;
      const cos = (dx * fx + dz * fz) / d;
      if (cos < 0.8) continue;
      if (o.prio && o.mode === 'path' && o.prio > b.prio && cos < 0.95) continue; // yang prioritasnya lebih rendah minggir
      const clear = d - b.spec.halfLen - (o.spec?.halfLen ?? 10) - 4;
      const l = Math.max(0, clear * 0.35);
      if (l < lim) { lim = l; b.blocker = o; }
    }
    return lim;
  }
  function stepPath(b, dt) {
    const { dense, totalLen } = b.path;
    let bi = b.pi; let bd = Infinity;
    for (let i = Math.max(0, b.pi - 4); i < Math.min(dense.length, b.pi + 60); i++) {
      const d = Math.hypot(dense[i].x - b.x, dense[i].z - b.z);
      if (d < bd) { bd = d; bi = i; }
    }
    if (bd > 25) for (let i = b.pi; i < dense.length; i++) { const d = Math.hypot(dense[i].x - b.x, dense[i].z - b.z); if (d < bd) { bd = d; bi = i; } }
    if (dense[bi].s > b.ps + 0.3) { b.pi = bi; b.ps = dense[bi].s; b.stuck = 0; } else { b.pi = Math.max(b.pi, bi); b.stuck = (b.stuck || 0) + dt; }
    const sp = Math.hypot(b.vx, b.vz);
    const la = Math.max(6, sp * 2.5);
    let li = b.pi;
    while (li < dense.length - 1 && dense[li].s < b.ps + la) li++;
    const L = dense[li];
    const want = Math.atan2(L.z - b.z, L.x - b.x);
    const err = angDiff(want, b.psi);
    turnToward(b, want, dt);
    const remain = totalLen - b.ps;
    const slow = aheadSlow(b);
    // menunggu kapal lain yang sedang berlayar ≠ macet; tapi yang diam/menahan posisi di jalur → susun rute memutarinya (4 dtk)
    const bk = b.blocker; const bkStatic = bk && (!bk.mode || bk.mode === 'idle' || bk.mode === 'hold' || Math.hypot(bk.vx || 0, bk.vz || 0) < 0.4);
    if (slow < 0.3 && bkStatic) { b.blockT = (b.blockT || 0) + dt; if (b.blockT > 4 && b.replan && (b.replans || 0) < 6) { b.blockT = 0; b.replans = (b.replans || 0) + 1; const f = b.replan; f(); return; } }
    else { b.blockT = 0; if (slow < 0.3) b.stuck = Math.max(0, (b.stuck || 0) - dt); }
    const vT = Math.min(slow, b.spec.vmax * Math.max(0.25, Math.cos(Math.min(Math.PI / 2, Math.abs(err)))), Math.sqrt(2 * b.spec.acc * 0.8 * Math.max(0, remain - 2)) + 0.6);
    const v = Math.max(0, sp + Math.max(-b.spec.acc * 1.5 * dt, Math.min(b.spec.acc * dt, vT - sp)));
    b.vx = Math.cos(b.psi) * v; b.vz = Math.sin(b.psi) * v;
    b.x += b.vx * dt; b.z += b.vz * dt;
    const endP = dense[dense.length - 1];
    const far = remain >= 4 && Math.hypot(endP.x - b.x, endP.z - b.z) >= 15;
    if (b.stuck > 20 && b.replan && (b.replans || 0) < 3) { b.replans = (b.replans || 0) + 1; const f = b.replan; f(); return; }
    if (b.stuck > 20 && far && b.replan) {
      // rute buntu (mis. kapal besar sedang berputar menghalangi): diam di tempat 8 dtk lalu susun rute baru, jangan menerobos lurus
      const x0 = b.x; const z0 = b.z; const psi0 = b.psi; const f = b.replan;
      setHold(b, () => ({ x: x0, z: z0, psi: psi0 }));
      b.delay = 8; b.pending = () => { b.replans = 0; f(); };
      return;
    }
    if (!far || b.stuck > 20) {
      const fn = b.then; b.then = null;
      if (fn) fn(); else setHold(b, () => ({ x: endP.x, z: endP.z, psi: b.psi }));
    }
  }
  function stepHold(b, dt) {
    const T = b.hold();
    const tvx = b.prevT ? (T.x - b.prevT.x) / dt : 0;
    const tvz = b.prevT ? (T.z - b.prevT.z) / dt : 0;
    b.prevT = { x: T.x, z: T.z };
    const ex = T.x - b.x; const ez = T.z - b.z; const dist = Math.hypot(ex, ez);
    const kp = 0.35;
    let dvx = tvx + ex * kp; let dvz = tvz + ez * kp;
    const dm = Math.hypot(dvx, dvz);
    const vmax = Math.min(b.spec.vmax, 0.6 + dist * 0.45 + Math.hypot(tvx, tvz));
    if (dm > vmax) { dvx *= vmax / dm; dvz *= vmax / dm; }
    // haluan: jauh & cepat → menghadap arah jalan; dekat → haluan tugas (berbaur halus, tanpa ambang yang bolak-balik)
    const spd = Math.hypot(dvx, dvz);
    const ss = (x, a, b2) => { const k = Math.max(0, Math.min(1, (x - a) / (b2 - a))); return k * k * (3 - 2 * k); };
    const f = ss(dist, 8, 24) * ss(spd, 0.8, 2.2);
    turnToward(b, T.psi + angDiff(Math.atan2(dvz, dvx), T.psi) * f, dt);
    // badan kapal: maju/mundur bebas, menyamping dibatasi (ASD/pandu tidak bisa jalan miring cepat)
    const c = Math.cos(b.psi); const sn = Math.sin(b.psi);
    const u = Math.max(-b.spec.rev, Math.min(b.spec.vmax, dvx * c + dvz * sn));
    const w = Math.max(-b.spec.sway - Math.hypot(tvx, tvz) * 0.3, Math.min(b.spec.sway + Math.hypot(tvx, tvz) * 0.3, -dvx * sn + dvz * c));
    dvx = u * c - w * sn; dvz = u * sn + w * c;
    const ax = dvx - b.vx; const az = dvz - b.vz; const am = Math.hypot(ax, az); const amax = b.spec.acc * dt;
    if (am > amax) { b.vx += ax * amax / am; b.vz += az * amax / am; } else { b.vx = dvx; b.vz = dvz; }
    b.x += b.vx * dt; b.z += b.vz * dt;
    if (b.holdThen && dist < 1.2 && Math.hypot(b.vx, b.vz) < 0.5) { const f = b.holdThen; b.holdThen = null; f(); }
  }
  // Putar haluan dengan laju & percepatan putar terbatas (mulai/berhenti berbelok halus, tidak patah)
  function turnToward(b, want, dt) {
    const err = angDiff(want, b.psi);
    const aY = b.spec.yawAcc; const rMax = b.spec.yawRate;
    const rDes = Math.sign(err) * Math.min(rMax, Math.sqrt(2 * aY * Math.abs(err) * 0.8), Math.abs(err) / dt);
    b.r = (b.r || 0) + Math.max(-aY * dt, Math.min(aY * dt, rDes - (b.r || 0)));
    b.psi += b.r * dt;
  }
  const hullPts = (b) => {
    const fx = Math.cos(b.psi); const fz = Math.sin(b.psi); const hl = b.spec.halfLen; const hb = b.spec.halfBeam;
    return [[hl + 0.45, 0], [-hl, 0], [0, hb], [0, -hb], [hl * 0.6, hb * 0.75], [hl * 0.6, -hb * 0.75], [-hl * 0.85, hb], [-hl * 0.85, -hb]]
      .map(([a, w]) => ({ x: b.x + fx * a - fz * w, z: b.z + fz * a + fx * w }));
  };
  // Lambung kapal besar: lunak 4 m (mode lintasan) + keras; kapal layanan yang menempel didorong ke sisi tugasnya
  function keepOut(b) {
    const p = shipPose();
    if (!p || !ship()?.root.visible) return;
    const c = Math.cos(p.ry); const sn = Math.sin(p.ry);
    const toLocal = (x, z) => { const dx = x - p.x; const dz = z - p.z; return { x: dx * c - dz * sn, z: dx * sn + dz * c }; };
    const soft = b.mode === 'path' ? 4 : 0;
    let px = 0; let pz = 0;
    for (const w of hullPts(b)) {
      const l = toLocal(w.x, w.z);
      const ox = HL + soft - Math.abs(l.x); const oz = HB + soft - Math.abs(l.z);
      if (ox <= 0 || oz <= 0) continue;
      const hard = Math.abs(l.x) < HL && Math.abs(l.z) < HB;
      // zona lunak hanya mendorong kapal yang sedang mendekati lambung (yang sudah menjauh tidak disentak keluar)
      if (!hard) { const lv = { x: b.vx * c - b.vz * sn, z: b.vx * sn + b.vz * c }; const away = (ox < oz ? Math.sign(l.x || 1) * lv.x : Math.sign(l.z || 1) * lv.z); if (away > 0.2) continue; }
      const k = hard ? 1 : Math.min(0.3, 0.25 / Math.max(0.01, Math.min(ox, oz)));
      if (b.mode === 'hold' && b.side && Math.abs(toLocal(b.x, b.z).x) < HL - 4) {
        const side = b.side * plan.tugSide;
        const need = (side > 0 ? HB + soft - l.z : HB + soft + l.z);
        if (need > 0 && Math.abs(need) > Math.abs(pz)) pz = side * need * k;
      } else if (ox < oz) {
        const v = Math.sign(l.x || 1) * (hard ? HL - Math.abs(l.x) : ox) * k;
        if (Math.abs(v) > Math.abs(px)) px = v;
      } else {
        const v = Math.sign(l.z || 1) * (hard ? HB - Math.abs(l.z) : oz) * k;
        if (Math.abs(v) > Math.abs(pz)) pz = v;
      }
    }
    if (px !== 0 || pz !== 0) { const dx = px * c + pz * sn; const dz = -px * sn + pz * c; b.x += dx; b.z += dz; damp(b, dx, dz); }
  }
  // Setelah didorong keluar dari rintangan: buang komponen kecepatan yang menekan rintangan (tidak menumpuk lalu 'meloncat' saat lepas)
  function damp(b, nx, nz) {
    const n = Math.hypot(nx, nz); if (n < 1e-6) return;
    const dot = (b.vx * nx + b.vz * nz) / n;
    if (dot < 0) { b.vx -= (nx / n) * dot; b.vz -= (nz / n) * dot; }
  }
  // Darat & pemecah ombak: titik lambung di dalam persegi didorong keluar lewat sisi terdekat
  function keepOffLand(b) {
    for (let it = 0; it < 2; it++) {
      let best = null;
      for (const w of hullPts(b)) for (const [x0, x1, z0, z1] of LAND) {
        if (w.x <= x0 || w.x >= x1 || w.z <= z0 || w.z >= z1) continue;
        const opts = [[x0 - w.x, 0], [x1 - w.x, 0], [0, z0 - w.z], [0, z1 - w.z]].sort((u, v) => Math.hypot(...u) - Math.hypot(...v));
        const o = opts[0];
        if (!best || Math.hypot(...o) > Math.hypot(...best)) best = o;
      }
      if (!best) return;
      b.x += best[0] * 1.02; b.z += best[1] * 1.02;
      const vn = Math.hypot(...best) || 1; const dot = (b.vx * best[0] + b.vz * best[1]) / vn;
      if (dot < 0) { b.vx -= (best[0] / vn) * dot; b.vz -= (best[1] / vn) * dot; }
    }
  }
  // Sesama kapal layanan & tunda diam: 3 lingkaran per lambung, tumpang tindih didorong terpisah
  const circles = (o) => {
    const fx = Math.cos(o.psi); const fz = Math.sin(o.psi); const r = o.spec.halfBeam + 0.6; const e = Math.max(0, o.spec.halfLen - o.spec.halfBeam);
    return [-e, 0, e].map((a) => ({ x: o.x + fx * a, z: o.z + fz * a, r }));
  };
  function separateBoats() {
    const list = Object.values(boats).filter((b) => b.x !== undefined && A[b.key]);
    const all = [...list, ...staticBoats];
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < all.length; j++) {
      const a = list[i]; const o = all[j];
      let px = 0; let pz = 0; let worst = 0;
      for (const c1 of circles(a)) for (const c2 of circles(o)) {
        const dx = c1.x - c2.x; const dz = c1.z - c2.z; const d = Math.hypot(dx, dz); const ov = c1.r + c2.r - d;
        if (ov > worst) { worst = ov; px = d > 1e-6 ? dx / d : 1; pz = d > 1e-6 ? dz / d : 0; }
      }
      if (worst <= 0) continue;
      const oMoves = o.mode !== undefined && list.includes(o) && o.mode !== 'idle';
      const share = oMoves ? (a.prio > o.prio ? 0.7 : 0.3) : 1; // prioritas lebih rendah (angka besar) yang minggir
      a.x += px * worst * share; a.z += pz * worst * share; damp(a, px, pz);
      if (oMoves) { o.x -= px * worst * (1 - share); o.z -= pz * worst * (1 - share); damp(o, -px, -pz); }
    }
  }
  function stepBoat(b, dt) {
    if (b.pending) { b.delay -= dt; if (b.delay <= 0) { const f = b.pending; b.pending = null; f(); } }
    if (!b.mode || b.mode === 'idle') return;
    if (b.mode === 'path') stepPath(b, dt); else if (b.mode === 'hold') stepHold(b, dt);
    if (plan && (b.mode === 'path' || b.mode === 'hold')) keepOut(b);
    keepOffLand(b);
  }

  return {
    boats, staticBoats,
    setPlan(p) { plan = p; },
    setHull(hl, hb) { HL = hl; HB = hb; },
    ctlSync, ctlApply, setHold, routeTo, dispatchTugs, goHome, stepBoat, separateBoats,
    pushTarget, tugAttached, tugLocalZ, shipPsi,
  };
}
