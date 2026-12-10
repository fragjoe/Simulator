// Fungsi bantu timeline deterministik berbasis detik (tSec) untuk sistem adegan (src/adegan/).
// Seluruh fungsi bersifat murni (pure): hasil hanya bergantung pada tSec dan parameter, tanpa state/Math.random/Date.now.
import { clamp01, lerp, smooth } from '../core/anim.js';

export { clamp01, lerp, smooth };

// Naik halus 0 -> 1 pada selang [t0, t1] detik.
export function window01(tSec, t0, t1) {
  if (t1 <= t0) return tSec >= t1 ? 1 : 0;
  return smooth((tSec - t0) / (t1 - t0));
}

// Naik halus [tIn0..tIn1], tahan di 1, turun halus [tOut0..tOut1].
export function holdSec(tSec, tIn0, tIn1, tOut0, tOut1) {
  return window01(tSec, tIn0, tIn1) * (1 - window01(tSec, tOut0, tOut1));
}

// Siklus berulang deterministik pada rentang [tStart, tEnd] dengan durasi tiap siklus cycleSec detik.
// Mengembalikan { active, cycleIndex, u (0..1) }.
export function loopCycles(tSec, tStart, tEnd, cycleSec) {
  if (tSec < tStart || tSec > tEnd || cycleSec <= 0) {
    return { active: false, cycleIndex: 0, u: 0 };
  }
  const elapsed = tSec - tStart;
  const cycleIndex = Math.floor(elapsed / cycleSec);
  const u = (elapsed % cycleSec) / cycleSec;
  return { active: true, cycleIndex, u };
}

// Evaluasi track keyframe: [{ t, v, ease?: 'smooth'|'linear' }, ...] terurut naik menurut t.
export function evalTrack(keyframes, tSec) {
  if (!keyframes || !keyframes.length) return 0;
  if (tSec <= keyframes[0].t) return keyframes[0].v;
  const last = keyframes[keyframes.length - 1];
  if (tSec >= last.t) return last.v;

  for (let i = 0; i < keyframes.length - 1; i++) {
    const a = keyframes[i];
    const b = keyframes[i + 1];
    if (tSec >= a.t && tSec <= b.t) {
      const span = b.t - a.t;
      const raw = span > 1e-6 ? clamp01((tSec - a.t) / span) : 1;
      const s = b.ease === 'linear' ? raw : smooth(raw);
      return lerp(a.v, b.v, s);
    }
  }
  return last.v;
}

// Evaluasi lintasan 2D (XZ) berbasis keyframe [{ t, x, z, yaw? }] dengan sudut yaw otomatis mengikuti arah gerak bila tidak diisi.
export function evalPathXZ(points, tSec) {
  if (!points || !points.length) return { x: 0, z: 0, yaw: 0, speed: 0 };
  const first = points[0];
  const last = points[points.length - 1];

  const computeYaw = (dx, dz, fallback = 0) => {
    if (Math.hypot(dx, dz) < 1e-5) return fallback;
    // Konvensi Three.js: objek menghadap +X lokal, rotY = yaw memetakan +X -> (cos(yaw), 0, -sin(yaw)).
    return Math.atan2(-dz, dx);
  };

  if (tSec <= first.t) {
    const nxt = points[1] ?? first;
    const yaw = first.yaw ?? computeYaw(nxt.x - first.x, nxt.z - first.z, 0);
    return { x: first.x, z: first.z, yaw, speed: 0 };
  }
  if (tSec >= last.t) {
    const prv = points[points.length - 2] ?? last;
    const yaw = last.yaw ?? computeYaw(last.x - prv.x, last.z - prv.z, 0);
    return { x: last.x, z: last.z, yaw, speed: 0 };
  }

  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i];
    const b = points[i + 1];
    if (tSec >= a.t && tSec <= b.t) {
      const span = Math.max(1e-6, b.t - a.t);
      const raw = clamp01((tSec - a.t) / span);
      const s = b.ease === 'linear' ? raw : smooth(raw);
      const x = lerp(a.x, b.x, s);
      const z = lerp(a.z, b.z, s);
      const dist = Math.hypot(b.x - a.x, b.z - a.z);
      const segYaw = dist > 1e-4 ? computeYaw(b.x - a.x, b.z - a.z, a.yaw ?? 0) : (a.yaw ?? b.yaw ?? 0);
      let yaw = segYaw;
      if (a.yaw !== undefined && b.yaw !== undefined && dist <= 1e-4) {
        let diff = b.yaw - a.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        yaw = a.yaw + diff * s;
      }
      return { x, z, yaw, speed: dist / span };
    }
  }
  return { x: last.x, z: last.z, yaw: last.yaw ?? 0, speed: 0 };
}

// Temukan babak aktif pada waktu tSec.
export function findChapter(chapters, tSec) {
  if (!chapters || !chapters.length) return null;
  for (let i = 0; i < chapters.length; i++) {
    const ch = chapters[i];
    if (tSec >= ch.start && (tSec < ch.end || i === chapters.length - 1)) return ch;
  }
  return chapters[0];
}
