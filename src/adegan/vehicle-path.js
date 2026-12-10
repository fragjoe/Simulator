// Evaluator lintasan kendaraan deterministik berbasis segmen lurus + busur lingkaran (R).
// Menghasilkan posisi (x, z), arah (yaw), kelengkungan (κ), sudut kemudi (steerAngle),
// artikulasi trailer (articulation), dan putaran roda (wheelTravel) secara halus tanpa snap.
import { clamp01, lerp, smooth } from './timeline.js';

const RAD2DEG = 180 / Math.PI;
const DEFAULT_WHEEL_R = 0.54; // 📐 ban truk jalan raya 11.00R20 (src/assets/kendaraan/bulk-truck/cab.js)

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function wrapAnglePi(a) {
  let r = a;
  while (r > Math.PI) r -= Math.PI * 2;
  while (r < -Math.PI) r += Math.PI * 2;
  return r;
}

/**
 * Bangun lintasan 2D (XZ) terparameterisasi panjang busur `s` (meter)
 * dari urutan segmen `{ type: 'line', x0, z0, x1, z1 }` dan
 * `{ type: 'arc', cx, cz, r, startAngle, endAngle }`.
 *
 * Konvensi Three.js: objek menghadap +X lokal, rotY = yaw memetakan +X -> (cos(yaw), 0, -sin(yaw)).
 * Pada busur lingkaran: titik (cx + r*cos(a), cz + r*sin(a)), sudut `a` bertambah dari startAngle ke endAngle.
 */
export function createVehiclePath(segments, opts = {}) {
  const {
    wheelbase = 4.9,        // 📐 jarak sumbu roda traktor (m)
    trailerLength = 9.8,    // 📐 jarak kingpin ke gandar trailer (m)
    steerLag = 1.2,         // ❓ jarak transisi halus roda kemudi (m)
    articLag = 7.5,         // ❓ jarak relaksasi artikulasi trailer agar < 3° saat masuk timbangan (m)
    maxSteerDeg = 35,       // 📐 batas joint steerAngle bulk-truck
    maxArticDeg = 35,       // 📐 batas joint articulation bulk-truck
    wheelRadius = DEFAULT_WHEEL_R,
    sampleStep = 0.25,      // resolusi integrasi deterministik (m)
  } = opts;

  const built = [];
  let totalLength = 0;

  for (const seg of segments) {
    if (seg.type === 'line') {
      const dx = seg.x1 - seg.x0;
      const dz = seg.z1 - seg.z0;
      const length = Math.hypot(dx, dz);
      if (length < 1e-6) continue;
      const yaw = Math.atan2(-dz, dx);
      built.push({
        type: 'line',
        x0: seg.x0,
        z0: seg.z0,
        x1: seg.x1,
        z1: seg.z1,
        yaw,
        kappa: 0,
        s0: totalLength,
        s1: totalLength + length,
        length,
      });
      totalLength += length;
    } else if (seg.type === 'arc') {
      const r = Math.abs(seg.r);
      const da = seg.endAngle - seg.startAngle;
      const length = r * Math.abs(da);
      if (length < 1e-6) continue;
      const dir = da >= 0 ? 1 : -1;
      // Untuk x = cx + r*cos(a), z = cz + r*sin(a):
      // dx/ds = (-sin(a)) * dir, dz/ds = (cos(a)) * dir
      // yaw(a) = atan2(-dz/ds, dx/ds) -> d(yaw)/ds = -dir / r
      const kappa = -dir / r;
      built.push({
        type: 'arc',
        cx: seg.cx,
        cz: seg.cz,
        r,
        startAngle: seg.startAngle,
        endAngle: seg.endAngle,
        dir,
        kappa,
        s0: totalLength,
        s1: totalLength + length,
        length,
      });
      totalLength += length;
    }
  }

  function evalGeometry(sRaw) {
    const s = clamp(sRaw, 0, totalLength);
    if (!built.length) {
      return { x: 0, z: 0, yaw: 0, kappa: 0, s: 0 };
    }
    let seg = built[built.length - 1];
    for (let i = 0; i < built.length; i++) {
      if (s <= built[i].s1 || i === built.length - 1) {
        seg = built[i];
        break;
      }
    }
    const localS = clamp(s - seg.s0, 0, seg.length);
    const u = seg.length > 1e-6 ? localS / seg.length : 0;

    if (seg.type === 'line') {
      return {
        x: lerp(seg.x0, seg.x1, u),
        z: lerp(seg.z0, seg.z1, u),
        yaw: seg.yaw,
        kappa: 0,
        s,
      };
    }

    const a = lerp(seg.startAngle, seg.endAngle, u);
    const x = seg.cx + seg.r * Math.cos(a);
    const z = seg.cz + seg.r * Math.sin(a);
    const tx = -Math.sin(a) * seg.dir;
    const tz = Math.cos(a) * seg.dir;
    const yaw = wrapAnglePi(Math.atan2(-tz, tx));
    return { x, z, yaw, kappa: seg.kappa, s };
  }

  // Pra-hitung tabel steerAngle(s) & articulation(s) dengan integrasi lag orde-1 deterministik sepanjang s.
  const nSteps = Math.max(1, Math.ceil(totalLength / sampleStep));
  const ds = totalLength / nSteps;
  const steerTable = new Float32Array(nSteps + 1);
  const articTable = new Float32Array(nSteps + 1);

  let curSteer = 0;
  let curArtic = 0;
  const alphaSteer = steerLag > 1e-4 ? 1 - Math.exp(-ds / steerLag) : 1;
  const alphaArtic = articLag > 1e-4 ? 1 - Math.exp(-ds / articLag) : 1;

  for (let i = 0; i <= nSteps; i++) {
    const si = i * ds;
    const g = evalGeometry(si);
    const targetSteer = clamp(Math.atan(wheelbase * g.kappa) * RAD2DEG, -maxSteerDeg, maxSteerDeg);
    // Saat traktor berbelok kanan (κ < 0, yaw mengecil), trailer tertinggal di belakang (local articulation > 0).
    const targetArtic = clamp(-Math.atan(trailerLength * g.kappa) * RAD2DEG, -maxArticDeg, maxArticDeg);
    if (i === 0) {
      curSteer = targetSteer;
      curArtic = targetArtic;
    } else {
      curSteer += (targetSteer - curSteer) * alphaSteer;
      curArtic += (targetArtic - curArtic) * alphaArtic;
    }
    steerTable[i] = clamp(curSteer, -maxSteerDeg, maxSteerDeg);
    articTable[i] = clamp(curArtic, -maxArticDeg, maxArticDeg);
  }

  // Bungkus wheelTravel pada kelipatan bulat keliling roda (16 putaran = 54,287 m < 60 m rentang [-30, +30])
  // sehingga putaran ban 100% mulus tanpa loncatan visual.
  const wheelWrap = 16 * 2 * Math.PI * wheelRadius;

  function evalAtDistance(sRaw) {
    const s = clamp(sRaw, 0, totalLength);
    const g = evalGeometry(s);
    const fIdx = ds > 1e-6 ? clamp(s / ds, 0, nSteps) : 0;
    const i0 = Math.floor(fIdx);
    const i1 = Math.min(nSteps, i0 + 1);
    const frac = fIdx - i0;

    const steerAngle = lerp(steerTable[i0], steerTable[i1], frac);
    const articulation = lerp(articTable[i0], articTable[i1], frac);
    const wheelTravel = ((((s + wheelWrap * 0.5) % wheelWrap) + wheelWrap) % wheelWrap) - wheelWrap * 0.5;

    return {
      x: g.x,
      z: g.z,
      yaw: g.yaw,
      kappa: g.kappa,
      steerAngle,
      articulation,
      wheelTravel,
      s,
    };
  }

  return {
    totalLength,
    evalAtDistance,
  };
}

/**
 * Evaluasi profil jarak tempuh s(t) dari keyframe `[{ t, s, ease?: 'linear'|'smooth'|'in'|'out' }]`.
 * Mendukung percepatan awal ('in'), kecepatan konstan ('linear'), dan perlambatan berhenti ('out').
 */
export function evalDistanceProfile(keyframes, tSec) {
  if (!keyframes || !keyframes.length) return 0;
  if (tSec <= keyframes[0].t) return keyframes[0].s;
  const last = keyframes[keyframes.length - 1];
  if (tSec >= last.t) return last.s;

  for (let i = 0; i < keyframes.length - 1; i++) {
    const a = keyframes[i];
    const b = keyframes[i + 1];
    if (tSec >= a.t && tSec <= b.t) {
      const span = b.t - a.t;
      const u = span > 1e-6 ? clamp01((tSec - a.t) / span) : 1;
      let k = u;
      if (b.ease === 'smooth') {
        k = smooth(u);
      } else if (b.ease === 'in') {
        k = u * u;
      } else if (b.ease === 'out') {
        k = 1 - (1 - u) * (1 - u);
      }
      return lerp(a.s, b.s, k);
    }
  }
  return last.s;
}
