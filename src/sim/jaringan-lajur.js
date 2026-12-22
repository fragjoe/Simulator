// Jaringan lajur kendaraan — SATU SUMBER untuk Blueprint 2D & Dunia 3D (simulasi lalu lintas).
// Aturan LAJUR KANAN (👤 user S147: "gunakan lajur kanan, tidak harus seperti Indonesia"):
//   kanan pengemudi dari arah gerak (fx, fz) menurut R-COORD-01 = (-fz, +fx)
//   (menghadap +Z → kanan = -X; menghadap -X → kanan = -Z).
// Lajur kanan = lajur utama truk (melewati jembatan timbang W); lajur kiri = lajur bebas/menyalip.
import { STRUCTURES, SH_ATRET_BAYS, ROAD_WAYPOINTS, buildSmoothPath } from '../dunia/layout.js';
import { ROAD_EDGES, ROAD_NODES } from './peta-jalan.js';

export const LANE_OFF = 2.15;   // ❓ asumsi: pusat lajur = ±¼ lebar jalan 8,4–8,8 m (lajur 4,2–4,4 m)
export const LANE_SPEED = 5.5;  // 📐 marka MAX 20 km/j ≈ 5,5 m/dtk

// ---------- Utilitas poliline ----------
export function resamplePolyline(pts, stepM = 0.8) {
  const dense = [];
  let totalLen = 0;
  for (let i = 0; i < pts.length; i++) {
    if (i === 0) {
      dense.push({ x: pts[0][0], z: pts[0][1], s: 0 });
      continue;
    }
    const [x0, z0] = pts[i - 1];
    const [x1, z1] = pts[i];
    const segLen = Math.hypot(x1 - x0, z1 - z0);
    const steps = Math.max(1, Math.ceil(segLen / stepM));
    for (let k = 1; k <= steps; k++) {
      const t = k / steps;
      totalLen += segLen / steps;
      dense.push({ x: x0 + (x1 - x0) * t, z: z0 + (z1 - z0) * t, s: totalLen });
    }
  }
  return { dense, totalLen };
}

export const densePts = (pts, step = 1.0) => resamplePolyline(pts, step).dense.map((p) => [p.x, p.z]);

export function joinPolylines(...lists) {
  const out = [];
  for (const pts of lists) {
    for (const p of pts) {
      if (out.length === 0) out.push([p[0], p[1]]);
      else {
        const prev = out[out.length - 1];
        if (Math.hypot(p[0] - prev[0], p[1] - prev[1]) > 0.15) out.push([p[0], p[1]]);
      }
    }
  }
  return out;
}

// Geser poliline ke kanan (+) / kiri (−) arah gerak (R-COORD-01)
export function offsetPts(pts, off) {
  return pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)];
    const b = pts[Math.min(pts.length - 1, i + 1)];
    let fx = b[0] - a[0];
    let fz = b[1] - a[1];
    const l = Math.hypot(fx, fz) || 1;
    fx /= l;
    fz /= l;
    const o = typeof off === 'function' ? off(i) : off;
    return [p[0] - fz * o, p[1] + fx * o];
  });
}

// Rata-rata bergerak ±hw sampel; dipakai 2× → perpindahan lajur menjadi lengkung S halus (turunan kontinu)
function smoothOffsets(target, hw = 15) {
  const pref = [0];
  for (const t of target) pref.push(pref[pref.length - 1] + t);
  return target.map((_, i) => {
    const a = Math.max(0, i - hw);
    const b = Math.min(target.length - 1, i + hw);
    return (pref[b + 1] - pref[a]) / (b - a + 1);
  });
}

// ---------- Data ruas (arah = urutan titik, sama dengan src/dunia/jalan.js) ----------
export const LANE_ROADS = [
  { id: 'inQueue', label: 'Z=-152 antre W_in', pts: [[-31.5, -152.0], [-147.6, -152.0]] },
  { id: 'inSouth', label: 'Z=-166 masuk W_in_2', pts: [[-31.5, -166.0], [-147.6, -166.0]] },
  { id: 'distEast', label: 'Z=-134 distribusi', pts: [[-147.6, -134.0], [-42.0, -134.0]] },
  { id: 'eastLoop', label: 'Putar balik Timur X=-198', pts: buildSmoothPath([[-156.4, -166.0], [-198.0, -166.0, 8.0], [-198.0, -134.0, 8.0], [-156.4, -134.0]], 14) },
  { id: 'trunk', label: 'Trunk Z=-134 → U-turn Barat → Z=-152 pulang', pts: buildSmoothPath([[-42.0, -134.0], [254.0, -134.0, 7.0], [254.0, -152.0, 7.0], [-4.5, -152.0]], 14) },
  { id: 'rp', label: 'Z=-126 di atas lubang RP1/RP2', pts: [[169.0, -126.0], [229.0, -126.0]], single: true },
  { id: 'z110', label: 'X=-28 → Z=-110', pts: buildSmoothPath([[-28.0, -129.6], [-28.0, -110.0, 7.5], [-147.6, -110.0]], 14) },
  { id: 'apron', label: 'X=-152 → Apron → X=+96', pts: buildSmoothPath([[-152.0, -170.4], [-152.0, -8.0, 9.0], [96.0, -8.0, 9.0], [96.0, -147.6]], 14) },
  { id: 'z46', label: 'Z=-46 Gudang & BU', pts: [[-147.6, -46.0], [91.6, -46.0]] },
  { id: 'x124', label: 'X=+124 jalan pinggir SH', pts: [[124.0, -129.6], [124.0, -41.8]] },
  { id: 'link46', label: 'Z=-46 penghubung J8 → X=+96', pts: [[119.8, -46.0], [100.4, -46.0]] },
  { id: 'material', label: 'X=-6 → Z=-106 Area Tengah', pts: buildSmoothPath([[-6.0, -129.6], [-6.0, -106.0, 7.5], [91.6, -106.0]], 14) },
  { id: 'westPier', label: 'Dermaga Barat (2 arah)', pts: buildSmoothPath([[124.0, -41.8], [124.0, -33.5, 6.0], [234.5, -33.5, 8.0], [234.5, 256.0]], 14), twoWay: true },
  { id: 'tembus', label: 'Jalan tembus X=-18 (2 arah, tanpa timbang)', pts: [[-18.0, -147.6], [-18.0, -138.4]], twoWay: true },
];
// 6 lajur gerbang GH: 3 masuk di sisi -X (kanan pengemudi yang masuk +Z) & 3 keluar di sisi +X
// 📐 dari gatehouse 'gerbang6Lajur' (laneOffsets 3,10/7,40/11,70 m, pusat X=-18, rotY=-90° → x = -18 − z_lokal)
export const GATE_LANES_IN = [-29.7, -25.4, -21.1];
export const GATE_LANES_OUT = [-14.9, -10.6, -6.3];
export const GATE_IN_LANE = -25.4;   // lajur masuk tengah (bebas pulau pemisah ±0,9 m)
export const GATE_OUT_LANE = -10.6;  // lajur keluar tengah
export const GATE_STOP_Z_IN = -183.65;   // garis henti lajur masuk (jalan.js)
export const GATE_STOP_Z_OUT = -180.35;  // garis henti lajur keluar (jalan.js)
export const MAP_EDGE_Z = -213.0;        // di luar ini kendaraan disembunyikan (muncul/hilang)

// Zona antre timbang: kendaraan non-timbang (patroli/staf) pindah ke lajur KIRI (lajur bebas) di sini.
// 👤 §160: timbangan khusus truk → kerucut/rantai/barikade penutup lajur kiri dihapus; mobil kecil lewat lajur kiri
//   jalan Z=-152 & Z=-166 (truk tetap di lajur kanan = dek W_in / W_in_2), lalu kembali ke lajur kanan setelah W.
export const W_BYPASS_ZONES = [
  { off: -LANE_OFF, test: (x, z) => Math.abs(z + 152) < 3 && x < -40 && x > -142 },
  { off: -LANE_OFF, test: (x, z) => Math.abs(z + 166) < 3 && x < -40 && x > -142 },
  // jembatan keluar W_out (X=+38, Z=-152 jalur pulang): mobil kecil juga lewat lajur kiri, jangan numpang di dek W
  { off: -LANE_OFF, test: (x, z) => Math.abs(z + 152) < 3 && x > 0 && x < 76 },
];

// Deteksi otomatis W berada di lajur kanan / kiri arah gerak (dari posisi W aktual di layout.js)
export const W_LANE_INFO = [
  { id: 'W_in', ...STRUCTURES.weighbridgeIn },
  { id: 'W_in_2', ...STRUCTURES.weighbridgeIn2 },
  { id: 'W_out', ...STRUCTURES.weighbridgeOut },
].filter((w) => Number.isFinite(w.x)).map((w) => {
  let best = null;
  for (const road of LANE_ROADS) {
    const d = densePts(road.pts, 1.0);
    for (let i = 0; i < d.length; i++) {
      const dist = Math.hypot(d[i][0] - w.x, d[i][1] - w.z);
      if (!best || dist < best.dist) {
        const a = d[Math.max(0, i - 1)];
        const b = d[Math.min(d.length - 1, i + 1)];
        let fx = b[0] - a[0];
        let fz = b[1] - a[1];
        const l = Math.hypot(fx, fz) || 1;
        fx /= l;
        fz /= l;
        best = { dist, road, lateral: (w.x - d[i][0]) * (-fz) + (w.z - d[i][1]) * fx };
      }
    }
  }
  return { ...w, road: best.road.label, lateral: best.lateral, side: best.lateral >= 0 ? 'KANAN' : 'KIRI' };
});

// ---------- Pembentuk jalur lajur ----------
// §166/§167: titik (x, z) boleh pilih lajur bila tidak di jalur bebas timbang & ≥ 3 m dari ruas terlarang (2 arah / bukan jalan
//   biasa / 1 lajur). edges = objek ruas (truk: ruas rutenya sendiri, navigasi.laneOkFor; patroli: semua ruas kecuali gudang)
export function laneOkFromEdges(edges) {
  const bad = edges.filter((e) => e.twoWay || (e.kind && e.kind !== 'road') || (e.lanes ?? 2) < 2);
  return (x, z) => !W_BYPASS_ZONES.some((zn) => zn.test(x, z)) && !bad.some((e) => {
    for (let i = 1; i < e.pts.length; i++) {
      const [x1, z1] = e.pts[i - 1]; const [x2, z2] = e.pts[i]; const dx = x2 - x1, dz = z2 - z1; const L = dx * dx + dz * dz || 1e-9;
      const t = Math.max(0, Math.min(1, ((x - x1) * dx + (z - z1) * dz) / L));
      if (Math.hypot(x - x1 - t * dx, z - z1 - t * dz) < 3) return true;
    }
    return false;
  });
}
// patroli memakai lajur kiri sebelum belok kiri juga (§167: patroli belok kiri dari lajur kanan memotong truk di lajur kiri
//   → saling tunggu di e110 / dN_WHS3). Ruas gudang tidak dihitung (patroli tidak masuk gudang).
//   X+124 (zona atret SH & kerucut pemisah X=124 di mulut Dermaga Barat): patroli tetap di lajur kanan (cek-sapuan §167:
//   patroli lajur kiri lalu kembali ke kanan menyapu kerucut @125,-40)
const PATROL_LANE_OK_ALL = laneOkFromEdges(ROAD_EDGES.filter((e) => e.kind !== 'shed'));
//   RP (x > 140): truk gandeng R3 (tanpa pilih lajur) belok kiri dari lajur kanan di jRpOut / X254 → patroli tetap kanan
//   §169: hanya bila truk juga pilih lajur (TRUCK_LANE_PICK) — patroli lajur kiri + truk belok kiri dari lajur kanan di e134
//   (rute patroli baru lewat Koridor X-152) → saling sapu & tumpang-tindih (cek-lalin muat s11). Aturan lajur harus sama.
const PATROL_LANE_OK = (x, z) => TRUCK_LANE_PICK && !(x > 118 && x < 132 && z > -100 && z < -30) && x < 140 && PATROL_LANE_OK_ALL(x, z);

// Truk: garis tengah → lajur kanan; tepat di atas W memakai offset W aktual; 1 lajur di tengah RP (Z=-126)
// Kelengkungan bertanda garis tengah (+ = belok KANAN pengemudi, R-COORD-01: kanan = (−fz, +fx))
function signedCurv(dense) {
  const n = dense.length;
  const h = dense.map((_, i) => {
    const a = dense[Math.max(0, i - 2)];
    const b = dense[Math.min(n - 1, i + 2)];
    return Math.atan2(b[1] - a[1], b[0] - a[0]);
  });
  return h.map((_, i) => {
    let d = h[Math.min(n - 1, i + 2)] - h[Math.max(0, i - 2)];
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return d / 4;
  });
}

// Plasa gerbang: lajur fisik GH (bebas pulau); offset relatif garis tengah jalan akses
function gateZoneOffset(x, z, fx, fz) {
  if (z < -250) return null;
  if (z <= -160 && fz > 0.7 && x < -18 && x > -32) return -(GATE_IN_LANE - x);   // menghadap +Z: x = x0 − o
  if (z <= -168 && fz < -0.7 && x > -18 && x < -2) return GATE_OUT_LANE - x;     // menghadap −Z: x = x0 + o
  return null;
}

// Offset saat menikung (relatif garis tengah, + = kanan): kendaraan "membuka" ke sisi LUAR tikungan agar
// bagian dalam (roda belakang / trailer yang memotong) bebas kanstin dalam, depan tidak menyapu kanstin luar.
//   belok kanan (κ>0) → geser kiri ; belok kiri (κ<0) → geser kanan.  ❓ besaran dari uji sapuan badan (cek-sapuan)
//   mobil belok kiri tetap di lajur kanan (2,15): tidak menyerempet pemisah/kerucut di sumbu jalan
export const TURN_OFF = { artic: 2.2, articLeft: 1.8, rigid: 0.6, car: 0.6, carLeft: 2.15, articUturn: 2.05 };
export function setTurnOffsets(o) { Object.assign(TURN_OFF, o); } // untuk uji sapuan (cek-sapuan)

function laneTargets(dense, { extraZones = [], vehicle = 'rigid', exactW = true, pickLane = null } = {}) {
  const wRoadZ = (w) => (Math.abs(w.z + 152) < 4 ? -152 : (Math.abs(w.z + 166) < 4 ? -166 : w.z));
  const curv = signedCurv(dense);
  const turnOff = TURN_OFF[vehicle] ?? 0.6;
  const turnOffLeft = TURN_OFF[`${vehicle}Left`] ?? turnOff;
  let last = LANE_OFF;
  return dense.map(([x, z], i) => {
    for (const zn of extraZones) if (zn.test(x, z)) return zn.off;
    const a = dense[Math.max(0, i - 1)];
    const b = dense[Math.min(dense.length - 1, i + 1)];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const g = gateZoneOffset(x, z, (b[0] - a[0]) / l, (b[1] - a[1]) / l);
    if (g !== null) return g;
    if (exactW) for (const w of W_LANE_INFO) if (Math.abs(z - wRoadZ(w)) < 0.6 && Math.abs(x - w.x) <= 30) return w.lateral;
    let k = 0;
    for (let j = Math.max(0, i - 6); j <= Math.min(dense.length - 1, i + 6); j++) if (Math.abs(curv[j]) > Math.abs(k)) k = curv[j];
    // §167: belok kiri dari LAJUR KIRI (lanePicker) = cermin belok kanan dari lajur kanan: rigid +turnOff, mobil tetap di
    //   lajurnya (−2,15). Tanpa ini mobil di lajur kiri kembali ke lajur kanan (carLeft 2,15) saat menikung.
    if (Math.abs(k) > 1 / 25) return k > 0 ? -turnOff : (last < 0 ? (vehicle === 'car' ? -LANE_OFF : turnOff) : turnOffLeft);
    last = pickLane ? pickLane(i) : LANE_OFF;
    return last;
  });
}

// §166 tahap 3 — lajur sesuai belokan (👤 "kedua lajur jalan 1 arah dipakai"): di ruas 1 arah 2 lajur (laneOk), truk rigid
//   yang belokan berikutnya (≤ LANE_LOOK m, sudut ≥ 45°) ke KIRI memakai lajur KIRI → antre belok kiri & lurus/kanan terpisah,
//   lintasan belok kiri tidak memotong lajur kanan di simpang. Offset belok rigid simetris (±0,6) → cermin tetap benar.
// §167 sakelar: truk rigid pakai lajur kiri sebelum belok kiri. Uji banding cek-lalin (Ramai muat s7 / bongkar s11): aktif
//   1056 t · 95 & 445 t · 402 sampel berhenti di kotak; mati 1094 t · 24 & 461 t · 153 → bawaan MATI sampai diputuskan user.
//   Patroli tetap memakai lajur kiri sebelum belok kiri di simpang (PATROL_LANE_OK).
// §170 👤 user: "boleh" → AKTIF (diuji ulang bersama slot tujuan §169).
export const TRUCK_LANE_PICK = true;
const JUNCTION_LIST = Object.entries(ROAD_NODES).filter(([, q]) => q.box).map(([id, q]) => ({ id, box: q.box }));
export const LANE_GAP = 45;  // ❓ m: ruas minimum antara belok kiri & belok kanan berikutnya agar lajur kiri dipakai
export const LANE_LOOK = 70; // ❓ m: pindah lajur selesai jauh sebelum simpang (perataan offset ±20 m)
// §170 simpang tempat truk gandeng (swingWide, tidak pernah pilih lajur) belok KIRI dari lajur kanan: trailernya menyapu lajur
//   kiri sebelum kotak → tidak ada kendaraan yang antre belok kiri di lajur kiri di simpang ini (aturan lajur sama untuk semua;
//   cek-lalin muat s11: patroli lajur kiri berhenti miring di X-152 menunggu e134, trailer T-18 menyapunya → 602 sampel
//   tumpang-tindih). Daftar dicocokkan otomatis dengan rute truk gandeng di tools/qc/lalin/cek-lalin.mjs (articLeft).
export const ARTIC_LEFT_JUNCTIONS = new Set(['eSel', 'e134', 'j96R']);
// daftar tikungan lintasan rapat: j = indeks awal |κ| > 1/25, q = akhir (|κ| ≤ 1/60), sign = arah jumlah sudut (≥ 0,8 rad),
//   atJ = id kotak simpang di tengah tikungan (null = tikungan biasa tanpa pengatur giliran: sudut apron, X254)
export function junctionTurns(dense) {
  const curv = signedCurv(dense);
  const n = dense.length;
  const turns = [];
  for (let i = 0; i < n; i++) {
    if (Math.abs(curv[i]) <= 1 / 25) continue;
    let a = i; while (a > 0 && Math.abs(curv[a - 1]) > 1 / 60) a--;
    let q = i; let sum = 0; for (let k = a; k < n && Math.abs(curv[k]) > 1 / 60; k++) { sum += curv[k]; q = k; }
    const near = (m, b) => m[0] > b[0] - 2 && m[0] < b[1] + 2 && m[1] > b[2] - 2 && m[1] < b[3] + 2;
    const m = dense[Math.round((i + q) / 2)];
    const jn = JUNCTION_LIST.find(({ box }) => near(m, box));
    // ids = semua kotak yang disentuh busur tikungan (dua simpang rapat bisa menyatu jadi satu busur: eSel → e134)
    const ids = JUNCTION_LIST.filter(({ box }) => dense.slice(a, q + 1).some((p) => near(p, box))).map(({ id }) => id);
    if (Math.abs(sum) >= 0.8) turns.push({ j: i, q, sign: Math.sign(sum), atJ: jn ? jn.id : null, ids });
    i = q;
  }
  return turns;
}
function lanePicker(dense, laneOk) {
  const n = dense.length;
  const turns = junctionTurns(dense);
  // §167: belok kiri yang disusul belok KANAN < LANE_GAP m → tetap lajur kanan (pindah lajur di ruas pendek tepat sebelum
  //   simpang berikutnya memotong antrean & memicu saling tunggu di j96: Z-106 → X96 → Z-134)
  //   …dan hanya di kotak simpang: di sudut tanpa pesanan giliran, belok kiri dari lajur kiri (melebar +0,6) bersebelahan
  //   dengan kendaraan lajur kanan saling menyapu (§167 cek-lalin: patroli × truk gandeng @251,-140). Belokan berikutnya < LANE_GAP
  //   m harus juga lajur kiri (tidak pindah lajur di ruas pendek).
  const left = new Array(turns.length).fill(false);
  for (let k = turns.length - 1; k >= 0; k--) {
    const t = turns[k]; const nx = turns[k + 1];
    left[k] = t.sign < 0 && t.atJ && !t.ids.some((id) => ARTIC_LEFT_JUNCTIONS.has(id)) && (!nx || nx.j - t.q >= LANE_GAP || left[k + 1]);
  }
  const nextTurn = new Array(n).fill(-1);
  for (let i = n - 1, k = turns.length; i >= 0; i--) { // tikungan pertama dengan j ≥ i
    while (k > 0 && turns[k - 1].j >= i) k--;
    nextTurn[i] = k < turns.length ? k : -1;
  }
  return (i) => {
    const k = nextTurn[i];
    if (k < 0 || turns[k].j - i > LANE_LOOK || !laneOk(dense[i][0], dense[i][1])) return LANE_OFF;
    return left[k] ? -LANE_OFF : LANE_OFF;
  };
}

// Truk: garis tengah → lajur kanan; tepat di atas W memakai offset W aktual; gerbang = lajur fisik GH
export function laneifyRoute(centerPts, { extraZones = [], swingWide = false, laneOk = null } = {}) {
  const dense = densePts(centerPts, 1.0);
  const pickLane = laneOk && !swingWide ? lanePicker(dense, laneOk) : null;
  const off = smoothOffsets(smoothOffsets(laneTargets(dense, { extraZones, vehicle: swingWide ? 'artic' : 'rigid', pickLane }), 10), 10);
  return offsetPts(dense, (i) => off[i]);
}

// Mobil (patroli/staf): waypoint garis tengah → lajur kanan (ikut lajur timbang & gerbang)
export function buildLanePath(centerWps, { extraZones = [], laneOk = null } = {}) {
  const dense = densePts(buildSmoothPath(centerWps, 14), 1.0);
  const pickLane = laneOk ? lanePicker(dense, laneOk) : null;
  const off = smoothOffsets(smoothOffsets(laneTargets(dense, { extraZones: [...extraZones, ...W_BYPASS_ZONES], vehicle: 'car', pickLane }), 10), 10);
  return offsetPts(dense, (i) => off[i]);
}

// Belok ke 3 lajur keluar GH di dalam plasa (lajur kanan → lajur keluar tengah X≈-11,3)
// 1 busur R 12 m langsung ke lajur keluar tengah (X=-10,6) → lurus ≥ 13 m sebelum pulau GH (trailer sudah lurus)
export function sliceOutFromX(startX) {
  return buildSmoothPath([
    [startX, -152],
    [GATE_OUT_LANE, -152, 12],
    [GATE_OUT_LANE, -206],
  ], 14);
}

// ---------- Patroli (2 mobil, ½ putaran) ----------
// Seluruh jalan internal kecuali keluar gerbang, termasuk Dermaga Barat + bundaran.
// §169: patroli tidak lagi lewat jalan putar Timur X-198 (kantong antrean HOLD_E — truk menunggu slot di sana) → Koridor X-152
export const PATROL_SEG_A = [
  [-42, -166], [-152, -166, 9], [-152, -134, 9], [-28, -134, 9], [-28, -110, 7.5], [-152, -110, 9],
  [-152, -8, 9], [96, -8, 9], [96, -134, 9], [124, -134, 9], [124, -33.5, 6], [234.5, -33.5, 8], [234.5, 250],
];
// Bundaran putar balik utara (pusat 237, 268,5 · R 8,2 · pulau r 2,4) — langsung di koordinat lajur ❓
export const PATROL_BULB = [
  [234.5 - LANE_OFF, 250], [234.5 - LANE_OFF, 273.8, 4.4], [241.6, 273.8, 4.4], [240.8, 264.5, 3.5],
  [234.5 + LANE_OFF, 259, 3], [234.5 + LANE_OFF, 250],
];
export const PATROL_SEG_B = [
  [234.5, 250], [234.5, -33.5, 8], [124, -33.5, 6], [124, -46, 6], [96, -46, 9], [96, -134, 9], [148, -134],
];
// Cabang RP: garis tengah jalan C_RP (1 lajur, diagonal masuk 151→163 & keluar 244→254) → U-turn Barat
export const PATROL_RP = [
  // serong masuk dimajukan (156→151 / 169→163, masih di dalam aspal transisi mulut RP1 X 148..169) agar truk gandeng
  //   sudah lurus ±6 m sebelum kanopi RP1 (unit pengumpul debu X ≥ 170,8)
  //   keluar: serong 244,-126 → 254,-136 di atas potongan sudut beraspal U-turn NE (jalan.js / trotoar.js)
  [148, -134], [151, -134, 7], [163, -126, 7], [244, -126, 8], [254, -136, 7], [254, -152, 7], [236, -152],
];
// Jalan RP 1 lajur: kendaraan tepat di garis tengah (offset 0) sepanjang diagonal & lurus di atas grating
export const RP_ZONE = { off: 0, test: (x, z) => x >= 158 && x <= 252 && z > -133.2 && z < -124 };
// Masuk kanopi RP1: geser 0,5 m ke selatan agar hidung truk yang masih menyerong usai belok tidak menyapu tudung debu (z ≥ -123,6)
export const RP_IN_ZONE = { off: -0.5, test: (x, z) => x >= 158 && x <= 192 && z > -133.2 && z < -124 };
//   truk gandeng: trailer yang masih menyerong usai belok memotong ke selatan → tetap di sumbu (+0,1) agar ekor trailer
//   tidak menyapu sudut unit pengumpul debu kanopi (Z ≥ -129, X ≥ 170,8)
const RP_IN_ZONE_ARTIC = { off: 0.1, test: RP_IN_ZONE.test };
export const PATROL_SEG_C = [
  [236, -152], [-152, -152, 9], [-152, -134, 9], [-6, -134, 9], [-6, -106, 7.5], [96, -106, 9], [96, -134, 9],
  [254, -134, 7], [254, -152, 7],
  [-152, -152, 9], [-152, -46, 9], [96, -46, 9], [96, -134, 9],
  // kembali ke awal (Z=-166): lewat celah pembatas stick cone X=-18 di utara Z=-158, lalu serong di plasa
  //   (timur hidung pulau pemisah X=-31,5) ke lajur Z=-166
  [254, -134, 7], [254, -152, 7], [-19, -152, 6], [-29, -166, 5], [-42, -166],
];
// Ruas X=+124 di antara J8 & F_WEST_PIER (Z -44..-36): tetap di lajur kanan, jangan memotong sumbu (kerucut pemisah 👤 X=124)
const CONE_DIVIDER_ZONE = { off: LANE_OFF, test: (x, z) => Math.abs(x - 124) < 3.2 && z > -44 && z < -36 };
//   arah pulang (belok kanan dari F_WEST_PIER ke selatan): belok kanan tetap di lajurnya (tidak melebar ke sumbu)
const CONE_DIVIDER_ZONE_S = { off: 2.6, test: (x, z) => Math.abs(x - 124) < 9 && z > -44 && z < -30 };
const patrolLoop = (segA) => joinPolylines(
  buildLanePath(segA, { extraZones: [CONE_DIVIDER_ZONE], laneOk: PATROL_LANE_OK }),
  densePts(buildSmoothPath(PATROL_BULB, 14), 1.0),
  buildLanePath(PATROL_SEG_B, { extraZones: [CONE_DIVIDER_ZONE_S], laneOk: PATROL_LANE_OK }),
  buildLanePath(PATROL_RP, { extraZones: [RP_IN_ZONE, RP_ZONE] }),
  buildLanePath(PATROL_SEG_C, { laneOk: PATROL_LANE_OK }),
);
export const PATROL_PTS = patrolLoop(PATROL_SEG_A);
// §169 putaran tanpa apron: X-152 → Z-46 (bukan Z-8 hopper) — dipakai selama ada truk hopper memegang slot (patroli tidak ikut
//   antre di belakang truk yang mengisi ±150 dtk & tidak memperpanjang antrean apron sampai kotak e46). Sama sampai Koridor X-152.
export const PATROL_PTS_NOAPRON = patrolLoop(PATROL_SEG_A.map((p) => (p[1] === -8 ? [p[0], -46, p[2]] : p)));
export const PATROL_SWITCH_Z = [-100, -60]; // ❓ jendela keputusan di X-152 ke utara (di antara kotak e110 & e46)

// ---------- Mobil staf (sekali datang lalu parkir; slot parkir kosong ❓) ----------
// Parkir: ruas jalan = lajur kanan (buildLanePath), lalu ekor parkir dalam koordinat PERSIS (tanpa offset lajur).
//   Mulut parkir diapit pulau pos jaga (tinggi ±0,16 m) & ujung kerb/tiang sandaran palang → lajur ±3 m. Agar ayunan
//   hidung (sudut depan luar) tidak menyapu pulau: pindah ke lajur kiri jalan 1 arah dulu, belok r 4,2 m (≥ r min SUV
//   3,97 m), lalu kurva-S kosinus ke slot. Titik akhir = poros belakang (root = +1,34 m ke depan).
//   OB Control: mulut kerb Z -99..-93, pulau SP_9 Z -95,92..-93,72 → lajur Z -99..-95,92 (tengah -97,46).
//   OB Modular: mulut X 217..223, pulau SP_10 X 217,37..219,57, tiang sandaran palang X 222,35 → lajur tengah X 220,95.
//   Slot = pitch 2,53 m dari PV yang parkir (OB Control root X -167,8; OB Modular root Z -166,7). ❓ slot kosong
function sCurve(p0, p1, step = 0.5) {
  const dx = p1[0] - p0[0];
  const dz = p1[1] - p0[1];
  const alongX = Math.abs(dx) >= Math.abs(dz);
  const n = Math.max(2, Math.ceil(Math.hypot(dx, dz) / step));
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n;
    const c = (1 - Math.cos(Math.PI * t)) / 2;
    return alongX ? [p0[0] + dx * t, p0[1] + dz * c] : [p0[0] + dx * c, p0[1] + dz * t];
  });
}
// pre (m): geser lajur → baris slot selesai `pre` m sebelum slot, lalu lurus masuk (badan tidak miring di samping mobil
//   yang sudah parkir di slot sebelah — §165: STAF-2 menyerempet STAF-1 di OB Control karena masih miring di x ≈ −165)
function parkPath(roadWps, tailWps, slot, pre = 0) {
  const road = buildLanePath(roadWps);
  const e = road[road.length - 1];
  const tail = densePts(buildSmoothPath([[e[0], e[1]], ...tailWps], 14), 1.0);
  const t1 = tail[tail.length - 1];
  if (!pre) return joinPolylines(road, tail, sCurve(t1, slot));
  const ux = Math.sign(slot[0] - t1[0]); const mid = [slot[0] - ux * pre, slot[1]];
  return joinPolylines(road, tail, sCurve(t1, mid), [mid, slot]);
}
// §171 👤 parkir OB Control MUNDUR (moncong menghadap jalan seperti PV, ban belakang di stopper — garis merah user):
//   masuk mulut lajur Z -97,46 → belok kanan r 4,2 ke lorong X -162,4 (lorong X -165,45..-159,4 📐 parking.js) → maju ke
//   selatan melewati petak → ganti gigi → mundur busur r 4,2 (≥ r min SUV 3,97 m) ke sumbu petak → lurus sampai poros belakang
//   X -169,27 (muka stopper -169,68 📐 + jari ban 0,36 + celah 0,05 ❓) → root X -167,93 (PV parkir -167,8..-167,9).
//   Petak 2,5 m: sumbu Z -95,70 (utara) & -98,20 (selatan) dari garis petak -94,45/-96,95/-99,45 📐.
const OBC_AISLE_X = -162.4;
const OBC_REV_R = 4.2;
const OBC_AXLE_X = -169.27;
function obcReversePark(roadWps, z0, slotZ) {
  const road = buildLanePath(roadWps);
  const e = road[road.length - 1];
  const zF = Math.min(slotZ - OBC_REV_R, -97.46 - 4.2) - 1.0; // maju sampai lewat titik awal busur mundur (+1 m)
  const tail = densePts(buildSmoothPath([[e[0], e[1]], [-154.15, z0 + 4, 6], [-148.7, z0 + 8, 6], [-148.7, -97.46, 4.2], [OBC_AISLE_X, -97.46, 4.2], [OBC_AISLE_X, zF]], 14), 1.0);
  const rev = densePts(buildSmoothPath([[OBC_AISLE_X, zF], [OBC_AISLE_X, slotZ, OBC_REV_R], [OBC_AXLE_X, slotZ]], 14), 0.5);
  return { pts: joinPolylines(road, tail), rev };
}
const obcRoot = (slotZ) => [OBC_AXLE_X + 1.34, slotZ];
export const STAFF_ROUTES = [
  // mobil pertama ke petak utara, kedua ke petak selatan (busur mundur petak selatan tidak menyapu petak utara yang terisi)
  { id: 'STAF-1', dest: 'Parkir OB Control', t0: 0, preset: 'SUV Kantor & Tamu (Parkir OB)', park: obcRoot(-95.70),
    ...obcReversePark([[-21.4, -226], [-21.4, -152, 9], [-152, -152, 9], [-152, -120]], -120, -95.70) },
  { id: 'STAF-2', dest: 'Parkir OB Control', t0: 22, preset: 'SUV Kantor & Tamu (Parkir OB)', park: obcRoot(-98.20),
    ...obcReversePark([[-21.4, -226], [-21.4, -166, 9], [-152, -166, 9], [-152, -120]], -120, -98.20) },
  // OB Modular: dari U-turn X=+254 (menghadap −X) → lajur kiri Z -148,7 → belok kanan r 4,2 ke X 220,95 → slot 220,57
  { id: 'STAF-3', dest: 'Parkir OB Modular (dekat tower)', t0: 11, preset: 'SUV Inspeksi Karantina / Surveyor', park: [220.57, -166.7], pts: parkPath(
    [[-21.4, -226], [-21.4, -152, 9], [-152, -152, 9], [-152, -134, 9], [254, -134, 9.2], [254, -152, 9.2], [242, -152]],
    [[239, -154.15, 8], [229, -148.7, 8], [220.95, -148.7, 4.2], [220.95, -159.0]], [220.57, -165.36]) },
];
// Palang pos jaga yang dilewati mobil staf (dibuka saat mobil staf mendekat): SP_10 menutup lajur masuk OB Modular;
//   §171 👤 SP_9 (pos palang parkir OB Control, digeser user) ikut membuka saat mobil staf lewat / manuver di lorong parkir
export const STAFF_BARRIERS = [{ id: 'SP_10', x: 220.9, z: -159.5, r: 11 }, { id: 'SP_9', x: -158.4, z: -94.8, r: 11 }];

// ---------- Rute prosedur truk (R1–R6) ----------
const SMOOTH_ROADS = Object.fromEntries(Object.entries(ROAD_WAYPOINTS).map(([k, wps]) => [k, buildSmoothPath(wps, 14)]));
export { SMOOTH_ROADS };
// Perpanjang awal rute masuk ke luar peta (titik muncul) & akhir rute keluar (titik hilang)
const SPAWN_TAIL = 14;
const withSpawn = (pts) => [[pts[0][0], pts[0][1] - SPAWN_TAIL], ...pts];
const withDespawn = (pts) => { const l = pts[pts.length - 1]; return [...pts, [l[0], l[1] - SPAWN_TAIL]]; };
const inRoad = (inKey) => withSpawn(SMOOTH_ROADS[inKey === 'IN_GP' ? 'IN_GP' : 'IN_BYPASS']);

// ATRET SH: maju lajur kanan → pindah lajur kiri (sisi petak SH) → mundur → muat → maju keluar
//   nav = { approach, exitTail } garis tengah dari peta jalan (§164 navigasi); tanpa nav = rute lama (Blueprint)
export function buildAtretSegments(bay, { inKey = 'IN_BYPASS', spawn = false, nav = null } = {}) {
  const approachWps = [[-42, -134], [bay.sideRoadX, -134, 9], [bay.sideRoadX, bay.pullPastZ]];
  const inPts = spawn ? inRoad(inKey) : SMOOTH_ROADS[inKey];
  const segApproach = laneifyRoute(nav ? nav.approach : joinPolylines(inPts, buildSmoothPath(approachWps, 14)), {
    extraZones: [{ off: -LANE_OFF, test: (x, z) => Math.abs(x - bay.sideRoadX) < 0.6 && z >= bay.z - 18 }],
  });
  const laneX = bay.sideRoadX + LANE_OFF;
  const reverseRadius = 7.5; // ❓ pas di ruang tarik 8 m, di atas radius minimum Tipper ≈ 7,37 m
  const segReverse = [[laneX, bay.pullPastZ]];
  for (let i = 0; i <= 24; i++) {
    const t = (Math.PI / 2) * i / 24;
    segReverse.push([laneX + reverseRadius * (1 - Math.cos(t)), bay.z + reverseRadius * (1 - Math.sin(t))]);
  }
  segReverse.push([bay.bayX, bay.z]);
  // keluar bay: belok kiri lebar ke lajur kanan tapi tetap ±1 m dari garis tengah (ujung belakang tidak menyapu kanstin X=+119,8)
  //   ujung kurva = titik awal ekor keluar (tanpa loncatan lateral; offset 0,5 m lalu melandai ke lajur kanan)
  //   ujung belok lebih jauh ke utara (radius besar) agar hidung tidak menyapu kanstin luar X=+119,8
  const exitZ = Math.max(bay.z + 10.5, Math.min(bay.z + 16, -56));
  const northExitWps = [[bay.sideRoadX, exitZ], [bay.sideRoadX, -46, 9], [96, -46, 9], [96, -152]];
  let exitTail = laneifyRoute(nav ? nav.exitTail : joinPolylines(buildSmoothPath(northExitWps, 14), sliceOutFromX(96)), {
    extraZones: [{ off: 0.5, test: (x, z) => Math.abs(x - bay.sideRoadX) < 0.6 && z < exitZ + 8 }],
  });
  if (spawn && !nav) exitTail = withDespawn(exitTail);
  // kurva keluar = lurus + busur lingkaran R ≤ 14 m (Bezier kuadrat terlalu tajam di tengah → setir mentok, hidung menyapu)
  const e0 = exitTail[0];
  const R = Math.min(14, e0[1] - bay.z - 0.5, bay.bayX - e0[0] - 0.5);
  const exitCurve = [];
  for (let x = bay.bayX; x > e0[0] + R; x -= 1) exitCurve.push([x, bay.z]);
  for (let i = 0; i <= 16; i++) { const t = -Math.PI / 2 - (Math.PI / 2) * (i / 16); exitCurve.push([e0[0] + R + R * Math.cos(t), bay.z + R + R * Math.sin(t)]); }
  exitCurve.push([e0[0], e0[1]]);
  const segExit = joinPolylines(exitCurve, exitTail);
  return { segApproach, segReverse, segExit };
}

// Rute 1 kali kunjungan (tanpa ATRET): titik dalam koordinat lajur
// Teluk bongkar-muat (keluar dari lajur, jalan tetap bebas): offset relatif garis tengah ruas
//   R4 Bagging Unit: ruas Z=-110 (menghadap −X → z = −110 − o), teluk Z=-100,5 di depan BU1/BU2
//   R6 Transit Shed : ruas Z=-106 (menghadap +X → z = −106 + o), teluk Z=-96 di pintu selatan WH Transit
export const DOCK_BAYS = {
  R4: { x: -110, z: -100.5, label: 'Teluk Bagging Unit BU1/BU2', zone: { off: -9.5, test: (x, z) => Math.abs(z + 110) < 0.6 && x > -122 && x < -98 } },
  R6: { x: 53.5, z: -96.0, label: 'Teluk pintu selatan WH Transit', zone: { off: 10.0, test: (x, z) => Math.abs(z + 106) < 0.6 && x > 36 && x < 64 } },
};

// Truk gandeng: dua belok kiri beruntun mengitari hidung pulau median X=-147,6 (Z=-152 → X=-152 → Z=-134) di jalan
//   1 arah → pakai hampir seluruh lebar jalan (sisi luar) agar trailer tidak memotong hidung pulau. ❓ dari uji sapuan
// Belok kanan J3 (-28,-134) ke utara: hidung traktor menyapu kanstin luar X=-23,6 bila terlalu ke kiri → offset belok -1,7
const ARTIC_J3_ZONE = { off: -1.0, test: (x, z) => x > -36 && x < -21 && z > -138 && z < -122 };
const ARTIC_UTURN_ZONE = { get off() { return TURN_OFF.articUturn; }, test: (x, z) => x < -146 && x > -160 && z > -157 && z < -129 };

// Belok kiri R6 (-6,-106) ke barat: hidung tipper menyapu kanstin luar Z=-101,8 → rapat ke dalam (offset 0,3) ❓ uji sapuan
const R6_BEND_ZONE = { off: 0.0, test: (x, z) => x > -9 && x < 6 && z > -113 && z < -103 };

export function buildProcedurePath(id, { inKey = 'IN_BYPASS', spawn = false, artic = false } = {}) {
  const IN = spawn ? inRoad(inKey) : SMOOTH_ROADS[inKey];
  const out96 = spawn ? withDespawn(sliceOutFromX(96)) : sliceOutFromX(96);
  const o = { swingWide: artic };
  const az = artic ? [ARTIC_UTURN_ZONE, ARTIC_J3_ZONE] : [];
  // R1: tepat di garis tengah lorong bawah Eco-Hopper H1 (+25) / H2 (-5) di Z=-8 (bukan lajur kanan)
  if (id === 'R1') return laneifyRoute(joinPolylines(IN, SMOOTH_ROADS.A_APRON, out96), {
    ...o, extraZones: [...az, { off: 0, test: (x, z) => Math.abs(z + 8) < 0.6 && x > -25 && x < 45 }],
  });
  if (id === 'R4') return laneifyRoute(joinPolylines(IN, SMOOTH_ROADS.D_BAGGING, out96), { ...o, extraZones: [...az, DOCK_BAYS.R4.zone] });
  if (id === 'R6') return laneifyRoute(joinPolylines(IN, SMOOTH_ROADS.E_MATERIAL, out96), { ...o, extraZones: [...az, R6_BEND_ZONE, DOCK_BAYS.R6.zone] });
  if (id === 'R3') {
    const out236 = spawn ? withDespawn(sliceOutFromX(236)) : sliceOutFromX(236);
    return laneifyRoute(joinPolylines(IN, buildSmoothPath(PATROL_RP, 14), out236), { ...o, extraZones: [...az, artic ? RP_IN_ZONE_ARTIC : RP_IN_ZONE, RP_ZONE] });
  }
  if (id === 'R5') return laneifyRoute(joinPolylines(IN), o);
  return laneifyRoute(joinPolylines(IN, SMOOTH_ROADS.A_APRON, out96), o);
}

// Zona lajur khusus per prosedur untuk rute navigasi (§164): garis tengah dari peta jalan → lajur kanan + zona ini
export function navLaneZones(proc, { artic = false } = {}) {
  const z = artic ? [ARTIC_UTURN_ZONE, ARTIC_J3_ZONE] : [];
  if (proc === 'R1') z.push({ off: 0, test: (x, zz) => Math.abs(zz + 8) < 0.6 && x > -25 && x < 45 });
  if (proc === 'R3') z.push(artic ? RP_IN_ZONE_ARTIC : RP_IN_ZONE, RP_ZONE);
  if (proc === 'R4') z.push(DOCK_BAYS.R4.zone);
  return z;
}

export { SH_ATRET_BAYS };
