// Gerak kapal besar berbasis dorongan (👤 §160): kapal punya kelembaman, jadi tidak lagi ditempel ke kurva.
//   - Lintasan acuan halus (min-jerk) hanya jadi "niat" pandu; kapal mengejarnya dengan percepatan terbatas:
//     maju/mundur oleh mesin sendiri, menyamping & berputar terutama oleh 2 tunda (tanpa tunda nyaris tak bisa menyamping).
//   - Kebutuhan gaya samping & momen putar dibagi ke tunda depan/belakang → tiap tunda MENDORONG (menempel lambung)
//     atau MENARIK (mundur menjauh dengan tali tunda). Berputar di tempat = satu dorong, satu tarik.
import * as THREE from 'three';

const angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
export const minJerk = (k) => { const t = Math.max(0, Math.min(1, k)); return t * t * t * (10 - 15 * t + 6 * t * t); };
// waktu min-jerk agar puncak percepatan ≤ aMax untuk jarak d (puncak = 5,77·d/D²)
export const minJerkDur = (d, aMax) => Math.sqrt((5.77 * Math.abs(d)) / Math.max(1e-6, aMax));

// ❓ asumsi kemampuan (dipercepat untuk tontonan; kapal asli ±10× lebih lamban):
//   maju 0,06 m/dtk²; samping dgn tunda 0,045 / tanpa tunda 0,004; putar dgn tunda 0,0022 rad/dtk², tanpa tunda ∝ laju.
export const SHIP_LIMITS = { aLong: 0.06, aLatTug: 0.045, aLatFree: 0.004, alphaTug: 0.0022, alphaPerSpeed: 0.00045 };
const GYR2 = 0.0625; // jari-jari girasi² ≈ (0,25·LOA)² → momen inersia per massa

export function createShipMotion() {
  const st = { x: 0, z: 0, psi: 0, vx: 0, vz: 0, r: 0, aLat: 0, alpha: 0, aLong: 0 };
  let ref = null; let prevRef = null; let refV = { vx: 0, vz: 0, r: 0 };
  return {
    st,
    sync(p, speed = 0) {
      st.x = p.x; st.z = p.z; st.psi = -p.ry;
      st.vx = Math.cos(st.psi) * speed; st.vz = Math.sin(st.psi) * speed; st.r = 0;
      st.aLat = 0; st.alpha = 0; st.aLong = 0;
      ref = { x: p.x, z: p.z, psi: st.psi }; prevRef = null; refV = { vx: st.vx, vz: st.vz, r: 0 };
    },
    // acuan pose (x, z, ry); kecepatan acuan dari selisih antar-langkah (atau diberikan)
    setRef(p, dt, v = null) {
      const nr = { x: p.x, z: p.z, psi: ref ? ref.psi + angDiff(-p.ry, ref.psi) : -p.ry };
      if (v) refV = v;
      else if (prevRef && dt > 1e-6) refV = { vx: (nr.x - prevRef.x) / dt, vz: (nr.z - prevRef.z) / dt, r: angDiff(nr.psi, prevRef.psi) / dt };
      prevRef = nr; ref = nr;
    },
    step(dt, { tugs = false, halfLen = 114.5 } = {}) {
      if (!ref) return;
      const f = { x: Math.cos(st.psi), z: Math.sin(st.psi) };
      const n = { x: -Math.sin(st.psi), z: Math.cos(st.psi) }; // lokal +z kapal di dunia
      // PD redaman kritis (ω 0,22 rad/dtk posisi, 0,30 rad/dtk haluan)
      const kp = 0.048; const kd = 0.44;
      const ax = kp * (ref.x - st.x) + kd * (refV.vx - st.vx);
      const az = kp * (ref.z - st.z) + kd * (refV.vz - st.vz);
      const L = SHIP_LIMITS;
      const speed = Math.hypot(st.vx, st.vz);
      let aLong = THREE.MathUtils.clamp(ax * f.x + az * f.z, -L.aLong, L.aLong);
      const latMax = tugs ? L.aLatTug : L.aLatFree;
      let aLat = THREE.MathUtils.clamp(ax * n.x + az * n.z, -latMax, latMax);
      const alMax = tugs ? L.alphaTug : Math.min(L.alphaTug, L.alphaPerSpeed * speed);
      const scale = halfLen / 114.5; // kapal lebih kecil berputar sedikit lebih lincah
      let alpha = THREE.MathUtils.clamp(0.09 * angDiff(ref.psi, st.psi) + 0.6 * (refV.r - st.r), -alMax / scale, alMax / scale);
      // haluan kapal tanpa tunda mengikuti arah gerak (tidak bisa "nyamping")
      st.aLong += (aLong - st.aLong) * Math.min(1, dt * 1.5); // mesin & tunda tidak instan (±0,7 dtk)
      st.aLat += (aLat - st.aLat) * Math.min(1, dt * 1.0);
      st.alpha += (alpha - st.alpha) * Math.min(1, dt * 1.0);
      st.vx += (f.x * st.aLong + n.x * st.aLat) * dt;
      st.vz += (f.z * st.aLong + n.z * st.aLat) * dt;
      // hambatan air menyamping: tanpa tunda kecepatan samping cepat hilang → arah gerak mengikuti haluan (lambung
      //   menolak "nyamping"); dengan tunda hambatan tetap ada tapi kecil (tunda sedang sengaja menggeser kapal) ❓
      const vlat = st.vx * n.x + st.vz * n.z; const dv = vlat * Math.min(1, dt / (tugs ? 60 : 6));
      st.vx -= n.x * dv; st.vz -= n.z * dv;
      st.r += st.alpha * dt;
      st.x += st.vx * dt; st.z += st.vz * dt; st.psi += st.r * dt;
    },
    pose() { return { x: st.x, z: st.z, ry: -st.psi }; },
    err() { return ref ? { d: Math.hypot(ref.x - st.x, ref.z - st.z), a: Math.abs(angDiff(ref.psi, st.psi)), v: Math.hypot(st.vx, st.vz), r: Math.abs(st.r) } : { d: 0, a: 0, v: 0, r: 0 }; },
    // pembagian gaya ke 2 tunda pada lengan x1/x2 (lokal kapal), sisi tunda +z (side 1) / −z (side −1):
    //   F1 + F2 = aLat, x1·F1 + x2·F2 = I·α  → nilai + = ke arah lokal +z
    tugLoads(x1, x2, halfLen) {
      const I = GYR2 * (2 * halfLen) ** 2;
      const det = x2 - x1;
      const F1 = (st.aLat * x2 - I * st.alpha) / det;
      const F2 = (I * st.alpha - st.aLat * x1) / det;
      return [F1, F2];
    },
  };
}
