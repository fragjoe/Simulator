// Rencana & lintasan acuan kapal besar per skenario (fungsi murni, tanpa keadaan) — dipecah dari skenario.js (§162).
//   Fase, konstanta alur, rencana kapal A/B, lintasan datang (fase 1–3), putar + geser ke tambatan (fase 4), berangkat (fase 9).
import * as THREE from 'three';
import { Z_FENDER, buildSmoothPath } from '../dunia/layout.js';
import { resamplePolyline } from './jaringan-lajur.js';
import { minJerk } from './kapal-gerak.js';

export const PHASES = [
  { n: 1, t: 'Kapal mendekat di alur', dur: 100, min: 40 },
  { n: 2, t: 'Kapal pandu merapat, pandu naik', dur: 70, min: 20 },
  { n: 3, t: '2 kapal tunda bergabung', dur: 110, min: 25 },
  { n: 4, t: 'Manuver & didorong ke fender', dur: 230, min: 40 }, // durasi sebenarnya dihitung per kapal
  { n: 5, t: 'Tali tambat ke bollard', dur: 20, min: 15 },
  { n: 6, t: 'Tunda & pandu lepas', dur: 30, min: 10 },
  { n: 7, t: 'Alat ke posisi kerja', dur: 40, min: 30 }, // ditahan sampai semua alat siap (alat berangkat sejak fase 3)
  { n: 8, t: 'Bongkar / muat berjalan', dur: Infinity, min: 0, loop: true },
  { n: 9, t: 'Lepas tambat & berangkat', dur: 260, min: 45 },
];
export const T_APPROACH = PHASES[0].dur + PHASES[1].dur + PHASES[2].dur; // fase 1–3 = satu lintasan, kecepatan menyambung
export const SPAWN_Z = 1150;   // ujung alur di tepi laut dunia (kabut tebal dari kamera dermaga) → kapal tidak "muncul"
export const CHANNEL_X = 10;   // tengah celah pemecah ombak (x −60..83 di z 325)
export const V_SEA = 5.0;      // ❓ ±10 kn di alur luar
export const SHIP_BEAM = { SHIP_main: { Panamax: 16.13, Supramax: 16.13, Handysize: 14.2, Barge: 12.19 }, SHIP_load: { Panamax: 16.13 } };
export const angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
export const lerp = (a, b, k) => a + (b - a) * k;

// Rencana kapal per skenario (titik alur, titik putar, tambatan, keberangkatan)
export function shipPlan(sc, berth) {
  if (sc === 'A') {
    return {
      key: 'SHIP_main', berth,
      // alur lurus x=10 → titik putar (10, 150): lingkar putar lambung ±116 m bebas bibir dermaga (z 1,35)
      arrive: [[CHANNEL_X, SPAWN_Z], [CHANNEL_X, 700], [CHANNEL_X, 330], [CHANNEL_X, 150]],
      // tunda menarik lateral ke (x tambatan, 150) → putar ke utara → melaju keluar alur
      p1: { x: berth.x, z: 150 }, departRy: -Math.PI / 2,
      depart: [[berth.x, 150], [berth.x, 240, 60], [CHANNEL_X, 420, 80], [CHANNEL_X, SPAWN_Z]],
      quay: (p) => new THREE.Vector3(p.x, 0, Z_FENDER - 2.2), // bibir Dermaga Utama
      // pandu merapat di sisi berlawanan dengan tunda (👤 §161: pandu sempat terjepit di antara dua tunda)
      tugSide: 1, pbSide: -1, flow: 'unload', traffic: 'bongkar',
    };
  }
  return {
    key: 'SHIP_load', berth,
    arrive: [[CHANNEL_X, SPAWN_Z], [CHANNEL_X, 700], [CHANNEL_X, 400], [40, 280, 90], [80, 190]],
    // haluan sudah menghadap laut → cukup ditarik ±92 m ke timur menjauhi Peron Timur, lalu melaju (tanpa putar)
    p1: { x: 100, z: berth.z }, departRy: -Math.PI / 2,
    depart: [[100, berth.z], [100, 215, 70], [16, 300, 90], [CHANNEL_X + 2, 420, 60], [CHANNEL_X, SPAWN_Z]],
    quay: (p) => new THREE.Vector3(212.2, 0, p.z), // bibir Peron Timur Dermaga Barat (+210)
    tugSide: 1, pbSide: -1, flow: 'load', traffic: 'muat',
  };
}

// Pose-pose kapal dari waktu t0 sampai t1 (default akhir fase 3) → rintangan rute kapal layanan (pose[0] = pose akhir)
export function approachSweep(plan, t0, t1 = T_APPROACH) {
  const out = [approachAt(plan, t1)];
  for (let t = t0; t < t1; t += 8) out.push(approachAt(plan, t));
  return out;
}
// Lintasan fase 1–3: laju jelajah V lalu melambat halus (kosinus) sampai 0 di titik putar
export function approachAt(plan, t) {
  if (!plan.approach) {
    plan.approach = resamplePolyline(buildSmoothPath(plan.arrive, 12), 1.0);
    const Lp = plan.approach.totalLen; const Td = 0.6 * T_APPROACH;
    plan.v0 = Lp / (T_APPROACH - Td / 2); plan.Td = Td; plan.Tc = T_APPROACH - Td;
  }
  const { dense, totalLen } = plan.approach;
  const tc = Math.min(t, plan.Tc); const td = Math.max(0, Math.min(plan.Td, t - plan.Tc)); const u = td / plan.Td;
  const sA = Math.min(totalLen, plan.v0 * tc + plan.v0 * plan.Td * (u + Math.sin(Math.PI * u) / Math.PI) / 2);
  return poseOnPath(plan.approach, sA, dense[dense.length - 1]);
}
export function poseOnPath(path, sA) {
  const { dense } = path;
  let i = Math.min(dense.length - 2, Math.max(0, Math.floor(sA)));
  while (i < dense.length - 2 && dense[i + 1].s < sA) i++;
  while (i > 0 && dense[i].s > sA) i--;
  const a = dense[i]; const bb = dense[i + 1];
  const k = bb.s > a.s ? (sA - a.s) / (bb.s - a.s) : 0;
  const j0 = dense[Math.max(0, i - 6)]; const j1 = dense[Math.min(dense.length - 1, i + 6)];
  return { x: a.x + (bb.x - a.x) * k, z: a.z + (bb.z - a.z) * k, ry: -Math.atan2(j1.z - j0.z, j1.x - j0.x) };
}
// Fase 4: putar di titik putar (min-jerk) → digeser tunda menyamping ke tambatan (min-jerk)
export function berthRefAt(plan, t) {
  const end = plan.turnPose; const B = plan.berth;
  if (t < plan.rotD) { const e = minJerk(t / plan.rotD); return { x: end.x, z: end.z, ry: end.ry + angDiff(B.ry, end.ry) * e }; }
  const e = minJerk((t - plan.rotD) / plan.latD);
  return { x: lerp(end.x, B.x, e), z: lerp(end.z, B.z, e), ry: B.ry };
}
// Fase 9 (t sejak gerbang lolos): ditarik menyamping → putar → melaju dengan percepatan tetap sampai V_SEA
export function departRefAt(plan, t) {
  const B = plan.berth; const p1 = { x: plan.p1.x, z: plan.p1.z, ry: B.ry };
  if (t < plan.dLatD) { const e = minJerk(t / plan.dLatD); return { x: lerp(B.x, p1.x, e), z: lerp(B.z, p1.z, e), ry: B.ry }; }
  t -= plan.dLatD;
  if (t < plan.dRotD) { const e = minJerk(t / plan.dRotD); return { x: p1.x, z: p1.z, ry: B.ry + angDiff(plan.departRy, B.ry) * e }; }
  t -= plan.dRotD;
  if (!plan.departPath) plan.departPath = resamplePolyline(buildSmoothPath(plan.depart, 12), 1.0);
  const aS = 0.05; const tA = V_SEA / aS; // ❓ 0 → 10 kn dalam ±100 dtk
  const sA = t < tA ? 0.5 * aS * t * t : 0.5 * aS * tA * tA + V_SEA * (t - tA);
  const p = poseOnPath(plan.departPath, Math.min(sA, plan.departPath.totalLen));
  if (sA < 4) p.ry = plan.departRy;
  p.end = sA >= plan.departPath.totalLen;
  return p;
}
