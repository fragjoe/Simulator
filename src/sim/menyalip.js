// §167 tahap 3(b): patroli menyalip kendaraan lambat (👤 ide user: patroli boleh menyalip bila lajur sebelah kosong).
//   Model: geser samping dinamis a.lat (+ = kanan arah gerak, kanan = (−fz, fx)) di atas lintasan tetap patroli.
//   Hanya di ruas LURUS jalan 1 arah ≥ 2 lajur (bukan 2 arah / gerbang / gudang / jalur bebas timbang), ≥ EDGE m dari kotak
//   simpang & zona konflik → lat selalu 0 di simpang (rantai pesanan simpang.js tetap sah).
//   Syarat mulai (gaya MOBIL, ❓ asumsi): terhalang < 30 m oleh kendaraan pelan, lajur sebelah kosong dari 25 m di belakang
//   sampai titik kembali (badan sekarang + lintasan 30 m ke depan kendaraan lain), ada celah kembali di lajur sendiri sebelum
//   ujung ruas. Kembali begitu lajur sendiri kosong di samping; bila belum kosong menjelang ujung ruas → berhenti menunggu celah.
import { poseAt, nearestS } from './pengemudi.js';
import { ROAD_NODES, ROAD_EDGES, CONFLICT_ZONES } from './peta-jalan.js';
import { LANE_OFF, W_BYPASS_ZONES } from './jaringan-lajur.js';

export const OVERTAKE = {
  edge: 20,        // ❓ m: ruas sah berhenti 20 m sebelum/sesudah kotak simpang (pesanan simpang dimulai ≤ 10–18 m sebelum kotak)
  backLen: 18,     // ❓ m: jarak cadangan untuk kembali ke lajur sendiri sebelum ujung ruas
  maxAhead: 110,   // ❓ m: tidak menyalip antrean lebih panjang dari ini
  trigGap: [5, 45],// m: jarak ke kendaraan depan saat mulai (≥ 5 m: belok penuh saat pelan, kemiringan geser 0,65)
  standoff: 6,     // ❓ m: di ruas sah patroli berhenti 6 m (bukan 2 m) di belakang kendaraan diam → masih bisa keluar menyalip
  slowFrac: 0.55,  // kendaraan depan dianggap lambat bila v < 0,55 × vDes patroli atau sedang mengerem (acc < −0,5)
  behind: 25,      // m: lajur sebelah harus kosong sejauh ini di belakang
};
const SHIFT = -2 * LANE_OFF; // lajur kiri (lintasan patroli = lajur kanan, buildLanePath)
const STEP = 0.5;            // TRACK_STEP pengemudi.js

const inB = (b, x, z, m = 0) => x > b[0] - m && x < b[1] + m && z > b[2] - m && z < b[3] + m;
function segDist(x, z, pts) {
  let best = Infinity; let dir = null;
  for (let i = 1; i < pts.length; i++) {
    const [x1, z1] = pts[i - 1]; const [x2, z2] = pts[i]; const dx = x2 - x1, dz = z2 - z1; const L = dx * dx + dz * dz || 1e-9;
    const t = Math.max(0, Math.min(1, ((x - x1) * dx + (z - z1) * dz) / L));
    const d = Math.hypot(x - x1 - t * dx, z - z1 - t * dz);
    if (d < best) { best = d; const l = Math.sqrt(L); dir = [dx / l, dz / l]; }
  }
  return { d: best, dir };
}

// Peta ruas sah menyalip untuk satu lintasan: runEnd[i] = s ujung ruas sah (−1 = titik tidak sah)
export function buildPassMap(track) {
  const n = track.n; const ok = new Uint8Array(n);
  const boxes = [...Object.values(ROAD_NODES).filter((q) => q.box).map((q) => q.box), ...Object.values(CONFLICT_ZONES).map((q) => q.box)];
  for (let i = 0; i < n; i++) {
    const x = track.x[i]; const z = track.z[i]; const h = track.heading[i];
    const lx = Math.sin(h); const lz = -Math.cos(h); // kiri = −kanan
    const cx = x + lx * LANE_OFF; const cz = z + lz * LANE_OFF; const qx = x - lx * SHIFT; const qz = z - lz * SHIFT;
    if (Math.abs(track.curv[i]) > 1 / 80) continue;
    if (W_BYPASS_ZONES.some((zn) => zn.test(x, z) || zn.test(qx, qz))) continue;
    if (boxes.some((b) => inB(b, x, z, 1) || inB(b, qx, qz, 1))) continue;
    let best = null; let bd = Infinity;
    for (const e of ROAD_EDGES) { const r = segDist(cx, cz, e.pts); if (r.d < bd) { bd = r.d; best = { e, dir: r.dir }; } }
    if (!best || bd > 1.0) continue;
    const e = best.e;
    if (e.twoWay || e.kind !== 'road' || (e.lanes ?? 2) < 2) continue;
    if (best.dir[0] * Math.cos(h) + best.dir[1] * Math.sin(h) < 0.95) continue; // searah ruas 1 arah
    ok[i] = 1;
  }
  // kikis EDGE m di kedua ujung tiap ruas sah
  const runEnd = new Float32Array(n).fill(-1);
  const E = Math.round(OVERTAKE.edge / STEP);
  for (let i = 0; i < n;) {
    if (!ok[i]) { i++; continue; }
    let j = i; while (j + 1 < n && ok[j + 1]) j++;
    const a = i + E; const b = j - E;
    if (b - a > (OVERTAKE.backLen * 2) / STEP) for (let k = a; k <= b; k++) runEnd[k] = b * STEP;
    i = j + 1;
  }
  return runEnd;
}

export function createOvertake({ agents, obstacles, log }) {
  const pp = {};
  const right = (h) => [-Math.sin(h), Math.cos(h)];
  // geser pose ke samping (lat) + arah badan mengikuti kemiringan geser
  function shiftPose(pose, lat, slope = 0) {
    if (!lat && !slope) return pose;
    const [rx, rz] = right(pose.h);
    pose.x += rx * lat; pose.z += rz * lat;
    if (slope) pose.h += Math.atan(slope);
    return pose;
  }
  // posisi (s, lat) titik dunia terhadap lintasan patroli di jendela [sLo, sHi]; null bila di luar jendela
  function project(track, x, z, sLo, sHi) {
    const r = nearestS(track, x, z, { from: Math.max(0, sLo - 2), to: Math.min(track.len, sHi + 2) });
    if (r.s < sLo || r.s > sHi) return null;
    poseAt(track, r.s, pp);
    const [rx, rz] = right(pp.h);
    return { s: r.s, lat: (x - pp.x) * rx + (z - pp.z) * rz };
  }
  // kendaraan/alat yang menempati pita lat [latC ± w] pada rentang s [sLo, sHi]; future = sertakan lintasan 30 m ke depan
  function occupied(a, track, sLo, sHi, latC, future) {
    const hwA = a.veh.prof.halfW;
    for (const b of agents) {
      if (b === a || !b.active || !b.body.length) continue;
      if (Math.abs(b.pose.x - a.pose.x) + Math.abs(b.pose.z - a.pose.z) > Math.max(sHi - a.s, a.s - sLo) + 60) continue;
      const w = hwA + b.veh.prof.halfW + 0.4;
      const hit = (x, z) => { const p = project(track, x, z, sLo, sHi); return p && Math.abs(p.lat - latC) < w; };
      for (let i = 0; i < b.body.length; i++) {
        const [x1, z1] = b.body[i];
        if (hit(x1, z1)) return b;
        if (i) { const [x0, z0] = b.body[i - 1]; const m = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 1.5); for (let k = 1; k < m; k++) if (hit(x0 + ((x1 - x0) * k) / m, z0 + ((z1 - z0) * k) / m)) return b; }
      }
      if (future && b.state !== 'park') {
        const bl = b.legs[b.li];
        if (bl && !bl.track.reverse) for (let d = 2; d <= 30; d += 2) {
          const s = bl.loop ? (b.s + d) % bl.track.len : Math.min(b.s + d, bl.track.len);
          poseAt(bl.track, s, pp);
          if (hit(pp.x, pp.z)) return b;
        }
      }
    }
    for (const o of obstacles().list) {
      for (const [x, z] of o.poly) { const p = project(track, x, z, sLo, sHi); if (p && Math.abs(p.lat - latC) < hwA + 1.2) return o; }
    }
    return null;
  }
  const zonesNear = (a) => obstacles().zones.some((zn) => Math.abs(zn.cx - a.pose.x) + Math.abs(zn.cz - a.pose.z) < zn.ext + 80);

  // dipanggil tiap langkah sebelum IDM (patroli saja). Mengembalikan batas henti tambahan (m dari moncong) atau Infinity.
  function update(a, leg, L, vDes, dt) {
    const map = leg.track.passMap;
    if (!map || leg.track.reverse) return Infinity;
    const prof = a.veh.prof; const lead = prof.front - prof.rearX; const tail = prof.rearX - (prof.rear ?? 0);
    const i = Math.min(map.length - 1, Math.max(0, Math.round(a.s / STEP)));
    const runEnd = map[i];
    a.latT ??= 0; a.lat ??= 0;
    if (!a.ot) {
      a.otTry = Math.max(0, (a.otTry || 0) - dt);
      if (runEnd >= 0 && L.who && L.who.v < 1.5 && !L.hardYield) L.s0 = Math.max(L.s0, OVERTAKE.standoff);
      if (runEnd < 0 || a.otTry > 0 || !L.who || L.hardYield) return Infinity;
      a.otWhy = `gap ${L.gap.toFixed(1)} v ${L.who.v.toFixed(1)}/${vDes.toFixed(1)}`; // jejak alasan (uji)
      if (L.gap < OVERTAKE.trigGap[0] || L.gap > OVERTAKE.trigGap[1] || (L.who.v > vDes * OVERTAKE.slowFrac && !(L.who.acc < -0.5))) return Infinity;
      a.otTry = 0.5;
      if (zonesNear(a)) { a.otWhy = 'alat'; return Infinity; }
      const sMaxBack = runEnd - OVERTAKE.backLen;
      // celah kembali pertama di lajur sendiri setelah kendaraan depan (titik acuan sm = poros belakang patroli setelah kembali)
      let sm = -1;
      for (let s = a.s + L.gap + lead + tail + 4; s <= Math.min(sMaxBack, a.s + OVERTAKE.maxAhead); s += 2) {
        if (!occupied(a, leg.track, s - tail - 5, s + lead + 8, 0, false)) { sm = s; break; }
      }
      if (sm < 0) { a.otWhy = 'tanpa celah kembali'; return Infinity; }
      const occ = occupied(a, leg.track, Math.max(0, a.s - OVERTAKE.behind), sm + lead + 10, SHIFT, true);
      if (occ) { a.otWhy = `lajur salip terisi ${occ.label ?? occ.id}${occ.pose ? ` @${Math.round(occ.pose.x)},${Math.round(occ.pose.z)} ${occ.state}` : ""}`; return Infinity; }
      a.ot = 'out'; a.latT = SHIFT; a.otWho = L.who.label;
      log?.push([a.label, L.who.label, Math.round(a.pose.x), Math.round(a.pose.z)]);
      return Infinity;
    }
    if (a.ot === 'out' || a.ot === 'pass') {
      if (a.ot === 'out' && Math.abs(a.lat - SHIFT) < 0.05) a.ot = 'pass';
      // saat keluar lajur: buritan kendaraan depan masih tersentuh probe lat sekarang (jari-jari sudah memuat jarak samping
      //   +0,3 m) → jarak diam 0,5 m agar tetap merayap & menggeser (uji cek-salip: tertahan di lat −2,1 dengan s0 2 m)
      if (a.ot === 'out') L.s0 = Math.min(L.s0, 0.5);
      // batal saat masih di awal geser bila lajur sebelah tiba-tiba terisi
      if (a.ot === 'out' && Math.abs(a.lat) < 1.0 && occupied(a, leg.track, Math.max(0, a.s - 10), a.s + lead + 20, SHIFT, false)) { a.ot = 'back'; a.latT = 0; return Infinity; }
      // kembali bila lajur sendiri kosong di samping (5 m di belakang ekor s.d. 8 m di depan moncong)
      if (a.ot === 'pass' && !occupied(a, leg.track, a.s - tail - 5, a.s + lead + 8, 0, false)) { a.ot = 'back'; a.latT = 0; return Infinity; }
      // belum bisa kembali: jangan lewati ujung ruas (berhenti menunggu celah di lajur sebelah)
      const endS = (runEnd >= 0 ? runEnd : a.s) - OVERTAKE.backLen * 0.5;
      return Math.max(0, endS - a.s);
    }
    if (a.ot === 'back' && Math.abs(a.lat) < 0.02) { a.ot = null; a.lat = 0; a.latT = 0; a.otWho = null; }
    return Infinity;
  }
  // geser lat sesuai jarak tempuh (kemiringan ≤ 0,65 saat pelan ≈ setir penuh pikap, 0,2 saat 5+ m/dtk ❓ ≈ pindah lajur 3–4 dtk)
  function advance(a, ds) {
    if (a.lat === undefined || (a.lat === a.latT && !a.ot)) { a.latSlope = 0; return; }
    const k = Math.max(0.2, Math.min(0.65, 0.65 - 0.08 * a.v));
    const d = a.latT - a.lat; const m = Math.min(Math.abs(d), k * ds);
    a.lat += Math.sign(d) * m;
    a.latSlope = ds > 1e-4 ? (Math.sign(d) * m) / ds : 0;
  }
  return { update, advance, shiftPose };
}
