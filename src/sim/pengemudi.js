// Pengemudi kinematik: lintasan "dipanggang" sekali per rute (bentuk, setir, sudut gandengan bergantung
// JARAK tempuh, bukan kecepatan) → kecepatan dihitung langsung saat animasi (antre/berhenti tetap mulus).
// Titik acuan = pusat gandar belakang (traktor untuk truk gandeng) berjalan di garis lajur.
// Konvensi aset: +X lokal = depan; rotation.y = ψ = −h (h = sudut arah di bidang XZ = atan2(dz, dx)).
import { resamplePolyline } from './jaringan-lajur.js';

export const TRACK_STEP = 0.5; // m per sampel (lintasan seragam → pencarian O(1))

function movingAverage(arr, hw) {
  const n = arr.length;
  const pref = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) pref[i + 1] = pref[i] + arr[i];
  const out = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const a = Math.max(0, i - hw);
    const b = Math.min(n - 1, i + hw);
    out[i] = (pref[b + 1] - pref[a]) / (b - a + 1);
  }
  return out;
}

// rata-rata bergerak simetris: jendela ±min(hw, jarak ke ujung) → garis lurus tetap persis, ujung = titik asli
function movingAverageSym(arr, hw) {
  const n = arr.length;
  const pref = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) pref[i + 1] = pref[i] + arr[i];
  const out = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const h = Math.min(hw, i, n - 1 - i);
    out[i] = (pref[i + h + 1] - pref[i - h]) / (2 * h + 1);
  }
  return out;
}

/**
 * Panggang lintasan.
 * @param {Array<[number,number]>} pts  garis lajur (posisi gandar belakang)
 * @param {object} prof  profil kendaraan (wheelbase, maxSteer, trailerL?)
 * @param {object} opt   { reverse:false, trailerH0:null, smoothM:3 }
 */
export function bakeTrack(pts, prof, { reverse = false, trailerH0 = null, smoothM = 3, exactEnd = false } = {}) {
  const { dense, totalLen } = resamplePolyline(pts, TRACK_STEP);
  // resample seragam tepat TRACK_STEP
  // §171 exactEnd (mobil staf parkir): sampel terakhir = titik akhir asli. Bawaan (floor) membuang sisa < 0,5 m dan rata-rata
  //   terpotong sepihak menarik ±3 m terakhir ke belakang → kendaraan berhenti ±1 m sebelum titik & meloncat saat ganti leg.
  //   ❓ Bawaan TIDAK diubah untuk truk: uji §171 (semua lintasan exactEnd) menurunkan Ramai bongkar s7 420 → 387 t (alur ATRET SH
  //   berubah, diam terlama 237 dtk) → perbaikan menyeluruh perlu penyetelan ATRET tersendiri.
  const n = Math.max(2, (exactEnd ? Math.ceil(totalLen / TRACK_STEP - 1e-6) : Math.floor(totalLen / TRACK_STEP)) + 1);
  const rx = new Float64Array(n);
  const rz = new Float64Array(n);
  let j = 0;
  for (let i = 0; i < n; i++) {
    const s = Math.min(totalLen, i * TRACK_STEP);
    while (j < dense.length - 2 && dense[j + 1].s < s) j++;
    const a = dense[j];
    const b = dense[Math.min(dense.length - 1, j + 1)];
    const k = b.s > a.s ? (s - a.s) / (b.s - a.s) : 0;
    rx[i] = a.x + (b.x - a.x) * k;
    rz[i] = a.z + (b.z - a.z) * k;
  }
  // Haluskan posisi (mendekati lengkung transisi/spiral di ujung busur) — ujung tetap. exactEnd: jendela SIMETRIS menyempit di
  //   dekat ujung (garis lurus tetap persis, tanpa lompatan di sampel terakhir)
  const hw = Math.max(1, Math.round(smoothM / TRACK_STEP));
  const sx = exactEnd ? movingAverageSym(rx, hw) : movingAverage(rx, hw);
  const sz = exactEnd ? movingAverageSym(rz, hw) : movingAverage(rz, hw);
  if (!exactEnd) { sx[0] = rx[0]; sz[0] = rz[0]; sx[n - 1] = rx[n - 1]; sz[n - 1] = rz[n - 1]; }

  // Arah gerak (sudut garis), di-unwrap
  const hMove = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const a = Math.max(0, i - 2);
    const b = Math.min(n - 1, i + 2);
    let h = Math.atan2(sz[b] - sz[a], sx[b] - sx[a]);
    if (i > 0) {
      while (h - hMove[i - 1] > Math.PI) h -= Math.PI * 2;
      while (h - hMove[i - 1] < -Math.PI) h += Math.PI * 2;
    }
    hMove[i] = h;
  }
  // Kelengkungan dihaluskan sepanjang ±½ jarak sumbu (setir tidak loncat)
  const kRaw = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const a = Math.max(0, i - 1);
    const b = Math.min(n - 1, i + 1);
    kRaw[i] = (hMove[b] - hMove[a]) / Math.max(1e-6, (b - a) * TRACK_STEP);
  }
  const kSm = movingAverage(kRaw, Math.max(1, Math.round((prof.wheelbase * 0.5) / TRACK_STEP)));

  const L = prof.wheelbase;
  const maxSteer = prof.maxSteer ?? 35;
  const heading = new Float64Array(n);  // arah HIDUNG kendaraan
  const steer = new Float64Array(n);    // derajat (+ = kiri, sesuai joint steerAngle)
  const artic = new Float64Array(n);    // derajat (rotasi.y trailer relatif traktor)
  const curv = new Float64Array(n);
  let steerClamp = 0;
  let articClamp = 0;
  let ht = trailerH0;
  for (let i = 0; i < n; i++) {
    const h = reverse ? hMove[i] + Math.PI : hMove[i];
    heading[i] = h;
    curv[i] = kSm[i];
    // maju: tanδ = −Lκ ; mundur: tanδ = +Lκ (lihat penurunan di catatan HISTORI)
    let d = (Math.atan(L * kSm[i]) * 180) / Math.PI * (reverse ? 1 : -1);
    if (Math.abs(d) > maxSteer) { steerClamp++; d = Math.sign(d) * maxSteer; }
    steer[i] = d;
    if (prof.trailerL) {
      if (ht === null) ht = h;
      if (i > 0) {
        // kingpin ≈ di atas gandar belakang traktor → arah gerak kingpin = arah gerak titik acuan
        const dirK = reverse ? hMove[i] + Math.PI : hMove[i];
        let diff = dirK - ht;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        ht += (Math.sin(diff) / prof.trailerL) * TRACK_STEP * (reverse ? -1 : 1);
      }
      let a = -(ht - h);
      while (a > Math.PI) a -= Math.PI * 2;
      while (a < -Math.PI) a += Math.PI * 2;
      let deg = (a * 180) / Math.PI;
      const lim = prof.maxArtic ?? 35;
      if (Math.abs(deg) > lim) { articClamp++; deg = Math.sign(deg) * lim; }
      artic[i] = deg;
    }
  }
  return {
    n,
    len: (n - 1) * TRACK_STEP,
    x: sx,
    z: sz,
    heading,
    steer,
    artic,
    curv,
    reverse,
    trailerEndH: ht,
    steerClamp,
    articClamp,
  };
}

// Pose di jarak s (interpolasi linear antar-sampel seragam)
export function poseAt(track, s, out = {}) {
  const f = Math.max(0, Math.min(track.n - 1, s / TRACK_STEP));
  const i = Math.min(track.n - 2, Math.floor(f));
  const k = f - i;
  out.x = track.x[i] + (track.x[i + 1] - track.x[i]) * k;
  out.z = track.z[i] + (track.z[i + 1] - track.z[i]) * k;
  out.h = track.heading[i] + (track.heading[i + 1] - track.heading[i]) * k;
  out.steer = track.steer[i] + (track.steer[i + 1] - track.steer[i]) * k;
  out.artic = track.artic[i] + (track.artic[i + 1] - track.artic[i]) * k;
  out.curv = track.curv[i] + (track.curv[i + 1] - track.curv[i]) * k;
  return out;
}

// Jarak s titik lintasan terdekat ke (x, z)
export function nearestS(track, x, z, { from = 0, to = Infinity } = {}) {
  let best = Infinity;
  let bi = 0;
  const i0 = Math.max(0, Math.floor(from / TRACK_STEP));
  const i1 = Math.min(track.n - 1, Math.floor(to / TRACK_STEP));
  for (let i = i0; i <= i1; i++) {
    const d = (track.x[i] - x) ** 2 + (track.z[i] - z) ** 2;
    if (d < best) { best = d; bi = i; }
  }
  return { s: bi * TRACK_STEP, dist: Math.sqrt(best) };
}

/**
 * Profil batas kecepatan sepanjang lintasan (dipanggang sekali per rute × profil):
 *   vCap = min(vMax, batas zona, √(aLat/|κ|)), lalu lintasan mundur (backward pass) agar kendaraan
 *   sudah melambat BERTAHAP sebelum tikungan / zona pelan: v_i ≤ √(v_{i+1}² + 2·b·Δs).
 * @param {(x:number,z:number)=>number} zoneFn  batas zona (m/dtk) di titik (x, z)
 */
export function bakeSpeedProfile(track, prof, zoneFn = () => Infinity) {
  const n = track.n;
  const v = new Float32Array(n);
  const vMax = track.reverse ? (prof.vReverse ?? 1.4) : prof.vMax;
  for (let i = 0; i < n; i++) {
    const k = Math.abs(track.curv[i]);
    let c = vMax;
    if (!track.reverse && k > 1e-4) c = Math.min(c, Math.sqrt(prof.aLat / k));
    c = Math.min(c, zoneFn(track.x[i], track.z[i]));
    v[i] = Math.max(0.8, c);
  }
  const b = prof.decComfort ?? prof.dec * 0.6;
  for (let i = n - 2; i >= 0; i--) {
    const lim = Math.sqrt(v[i + 1] * v[i + 1] + 2 * b * TRACK_STEP);
    if (v[i] > lim) v[i] = lim;
  }
  track.vCap = v;
  return v;
}

export function speedCapAt(track, s) {
  const f = Math.max(0, Math.min(track.n - 1, s / TRACK_STEP));
  const i = Math.min(track.n - 2, Math.floor(f));
  const k = f - i;
  return track.vCap[i] + (track.vCap[i + 1] - track.vCap[i]) * k;
}

// Batas kecepatan dari kelengkungan: v = √(aLat / |κ|)
export function curveSpeedLimit(track, s, aLat, vMax, lookAhead = 18) {
  let v = vMax;
  for (let d = 0; d <= lookAhead; d += 3) {
    const f = Math.min(track.n - 1, Math.floor((s + d) / TRACK_STEP));
    const k = Math.abs(track.curv[f]);
    if (k > 1e-4) {
      const vc = Math.sqrt(aLat / k);
      // izinkan perlambatan bertahap sebelum tikungan (b ≈ 1,2 m/s²)
      const vAllowed = Math.sqrt(vc * vc + 2 * 1.2 * d);
      if (vAllowed < v) v = vAllowed;
    }
  }
  return v;
}
