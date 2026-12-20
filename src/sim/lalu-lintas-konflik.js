// Aturan jarak lalu lintas (dipecah dari lalu-lintas.js, §162): jarak ke kendaraan/alat di depan (IDM: rapat 2 m antre
//   searah, 4 m memotong/belok/alat) + giliran saling-tunggu dengan sapuan badan nyata.
//   §164: kotak beri-jalan & keep-clear manual serta cadangan lepas-paksa 30 dtk DIBUANG → diganti pesan simpang (simpang.js).
import { poseAt } from './pengemudi.js';
import { bodyPolyline } from './kendaraan-profil.js';

export const IDM_S0 = 2.0;                    // ❓ jarak diam antre searah (m) — 👤 §161 dirapatkan dari 4 m (umum 2–3 m)
export const IDM_S0_CROSS = 4.0;              // ❓ jarak diam ke kendaraan memotong/berlawanan & alat berat (ujung badan belok menyapu lebih lebar)
export const STOP_S0 = 0.5;                   // jarak diam ke garis henti
export const inBox = (b, x, z) => x > b[0] && x < b[1] && z > b[2] && z < b[3];
export const bodyLen = (prof) => (prof.kind === 'artic' ? prof.front - (prof.kingpinX - prof.trailerTail) : prof.front - prof.rear);

// agents = daftar agen bersama (referensi tetap), probe = objek pose sementara bersama, obstacles() = rintangan alat terkini
export function createConflictRules({ agents, probe, obstacles }) {
  function distToPoly(px, pz, poly, closed = false) {
    let best = Infinity;
    let inside = false;
    for (let i = 1; i < poly.length; i++) {
      const [x1, z1] = poly[i - 1];
      const [x2, z2] = poly[i];
      const dx = x2 - x1;
      const dz = z2 - z1;
      const l2 = dx * dx + dz * dz || 1e-6;
      const t = Math.max(0, Math.min(1, ((px - x1) * dx + (pz - z1) * dz) / l2));
      const d = Math.hypot(px - (x1 + dx * t), pz - (z1 + dz * t));
      if (d < best) best = d;
      if (closed && ((z1 > pz) !== (z2 > pz)) && px < x1 + ((pz - z1) * dx) / (dz || 1e-9)) inside = !inside;
    }
    return inside ? 0 : best;
  }

  // jarak terdekat dua poliline badan (sampel tiap ±1 m di kedua sisi)
  const sweepPose = {}; const sweepBody = [];
  function polyGap(P, Q) {
    let best = Infinity;
    const scan = (A, B) => {
      for (let i = 0; i + 1 < A.length; i++) {
        const n = Math.max(1, Math.ceil(Math.hypot(A[i + 1][0] - A[i][0], A[i + 1][1] - A[i][1])));
        for (let k = 0; k <= n; k++) { const t = k / n; best = Math.min(best, distToPoly(A[i][0] + (A[i + 1][0] - A[i][0]) * t, A[i][1] + (A[i + 1][1] - A[i][1]) * t, B)); }
      }
    };
    scan(P, Q); scan(Q, P);
    return best;
  }
  // §167 patroli menyalip: probe digeser ke samping (lat, + = kanan). Saat pindah lajur: lajur sekarang & lajur tujuan.
  const shiftProbe = (p, lat) => { if (lat) { p.x += -Math.sin(p.h) * lat; p.z += Math.cos(p.h) * lat; } return p; };
  function leaderGap(a, leg) {
    const prof = a.veh.prof;
    const lats = a.ot ? (Math.abs(a.lat - a.latT) > 0.05 ? [a.lat, a.latT] : [a.latT]) : [0];
    const lead = leg.track.reverse ? (prof.rearX - (prof.rear ?? prof.rearX)) : (prof.front - prof.rearX);
    const range = Math.max(24, a.v * 4 + 14);
    let gap = Infinity;
    let vLead = 0;
    let who = null;
    let s0 = IDM_S0_CROSS;
    let hardYield = false;
    for (const b of agents) {
      if (b === a || !b.active || !b.body.length) continue;
      if (Math.abs(b.pose.x - a.pose.x) + Math.abs(b.pose.z - a.pose.z) > range + 40) continue;
      // saling menunggu → yang lebih tua jalan dulu; tetapi badan yang benar-benar menghalangi ≤ 4 m tetap dihormati
      // (👤 §161: kendaraan menembus buritan yang masih di lajur). Tanpa lepas-paksa berbatas waktu (§164).
      const yieldSkip = b.blockedBy === a && a.id > b.id;
      if (b.state === 'park' && leg.park && leg.track.len - a.s < 16) continue; // masuk slot di samping mobil yang sudah parkir
      if (yieldSkip) {
        // giliran jalan: uji SAPUAN SELURUH BADAN 0,5–4 m ke depan (ekor truk belok menyapu ke dalam tikungan, §162)
        const hard = (prof.halfW + b.veh.prof.halfW) * 0.9;
        for (let d = 0.5; d <= 4; d += 0.5) {
          const s = a.s + d;
          if (s > leg.track.len && !leg.loop) break;
          poseAt(leg.track, leg.loop ? s % leg.track.len : Math.min(s, leg.track.len), sweepPose);
          shiftProbe(sweepPose, a.lat || 0);
          bodyPolyline(a.veh, sweepPose, sweepBody);
          if (polyGap(sweepBody, b.body) < hard) {
            if (d < gap) { gap = Math.max(0, d - 0.5); vLead = b.v; who = b; hardYield = true; s0 = IDM_S0_CROSS; }
            break;
          }
        }
        continue;
      }
      const rad = prof.halfW + b.veh.prof.halfW + 0.3;
      const dMax = range;
      for (let d = 0; d <= dMax; d += 1) {
        const s = a.s + lead + d;
        if (s > leg.track.len && !leg.loop) break;
        let hitLat = false;
        for (const lt of lats) {
          poseAt(leg.track, leg.loop ? s % leg.track.len : Math.min(s, leg.track.len), probe);
          if (distToPoly(shiftProbe(probe, lt).x, probe.z, b.body) < rad) { hitLat = true; break; }
        }
        if (hitLat) {
          if (d < gap) {
            gap = d; vLead = b.v; who = b; hardYield = false;
            // searah (antre) & jalur sendiri tetap lurus 12 m ke depan → rapat; memotong/berlawanan/akan belok keluar antrean
            // (sudut badan menyapu ke dalam belokan) → longgar
            const h0 = probe.h; const dh = Math.cos((b.pose.h ?? h0) - h0);
            const sA = a.s + lead + d + 12;
            poseAt(leg.track, leg.loop ? sA % leg.track.len : Math.min(sA, leg.track.len), probe);
            const hNow = a.pose.h ?? h0;
            s0 = dh > 0.82 && Math.cos(probe.h - hNow) > 0.94 && Math.cos(h0 - hNow) > 0.94 ? IDM_S0 : IDM_S0_CROSS;
          }
          break;
        }
      }
    }
    // alat berat yang sedang berpindah = rintangan diam (tidak pernah diabaikan)
    a.blockedByEquip = null;
    for (const o of obstacles().list) {
      if (Math.abs(o.poly[0][0] - a.pose.x) + Math.abs(o.poly[0][1] - a.pose.z) > range + 60) continue;
      const rad = prof.halfW + 0.8;
      for (let d = 0; d <= range; d += 1.5) {
        const s = a.s + lead + d;
        if (s > leg.track.len && !leg.loop) break;
        let hitLat = false;
        for (const lt of lats) {
          poseAt(leg.track, leg.loop ? s % leg.track.len : Math.min(s, leg.track.len), probe);
          if (distToPoly(shiftProbe(probe, lt).x, probe.z, o.poly, true) < rad) { hitLat = true; break; }
        }
        if (hitLat) {
          if (d < gap) { gap = d; vLead = 0; who = null; a.blockedByEquip = o.id; s0 = IDM_S0_CROSS; }
          break;
        }
      }
    }
    return { gap, vLead, who, s0, hardYield };
  }

  return { distToPoly, polyGap, leaderGap };
}
