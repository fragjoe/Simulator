// Komponen bersama: solver kurva catenary 3D (panjang tetap, deterministik, analitik).
// Dipakai untuk tali tambat (Bollard) dan rantai (Fender) agar panjang tali/rantai
// tidak berubah seperti karet saat jarak kedua ujung berubah (§21).
import * as THREE from 'three';

/**
 * Hitung parameter catenary eksak antara titik A dan B dengan panjang busur tetap `length`.
 * Mengembalikan fungsi `pointAt(u)` (u ∈ [0, 1] berdasarkan panjang busur seragam)
 * dan `tangentAt(u)` (vektor satuan arah kurva).
 */
export function solveCatenary(A, B, length, { minY = null } = {}) {
  const ax = A.x, ay = A.y, az = A.z;
  const dx = B.x - ax;
  const dy = B.y - ay;
  const dz = B.z - az;
  const H = Math.hypot(dx, dz);
  const dist = Math.hypot(H, dy);
  const L = Math.max(length, dist);

  // Kasus 1: tegang penuh (panjang ≈ jarak lurus) → segmen garis lurus
  if (L <= dist * 1.00015 || dist < 1e-6) {
    const dir = new THREE.Vector3(dx, dy, dz);
    if (dir.lengthSq() > 1e-12) dir.normalize();
    else dir.set(0, -1, 0);
    return {
      isStraight: true,
      length: Math.max(dist, 1e-6),
      pointAt(u, target = new THREE.Vector3()) {
        const t = THREE.MathUtils.clamp(u, 0, 1);
        target.set(ax + dx * t, ay + dy * t, az + dz * t);
        if (minY !== null && target.y < minY) target.y = minY;
        return target;
      },
      tangentAt(_u, target = new THREE.Vector3()) {
        return target.copy(dir);
      },
    };
  }

  // Kasus 2: hampir vertikal (H ≈ 0) → turun ke bawah lalu naik
  if (H < 1e-4) {
    const lowY = Math.min(ay, B.y) - (L - Math.abs(dy)) / 2;
    const d1 = ay - lowY;
    const d2 = B.y - lowY;
    const total = Math.max(d1 + d2, 1e-6);
    return {
      isStraight: false,
      length: total,
      pointAt(u, target = new THREE.Vector3()) {
        const s = THREE.MathUtils.clamp(u, 0, 1) * total;
        const y = s <= d1 ? ay - s : lowY + (s - d1);
        target.set(ax + dx * u, minY !== null ? Math.max(y, minY) : y, az + dz * u);
        return target;
      },
      tangentAt(u, target = new THREE.Vector3()) {
        const s = THREE.MathUtils.clamp(u, 0, 1) * total;
        return target.set(0, s <= d1 ? -1 : 1, 0);
      },
    };
  }

  // Kasus umum: selesaikan sinh(u)/u = sqrt(L^2 - dy^2) / H dengan bisection stabil
  const R = Math.sqrt(Math.max(1e-12, L * L - dy * dy));
  const ratio = R / H;

  let lo = 1e-7;
  let hi = 1.0;
  while (hi < 40 && Math.sinh(hi) / hi < ratio) hi *= 2;
  for (let i = 0; i < 52; i++) {
    const mid = 0.5 * (lo + hi);
    if (Math.sinh(mid) / mid < ratio) lo = mid;
    else hi = mid;
  }
  const uRoot = 0.5 * (lo + hi);
  const a = H / (2 * uRoot);
  const s0 = 0.5 * H - a * Math.asinh(dy / R);
  const sinhStart = Math.sinh(s0 / a);
  const coshStart = Math.cosh(s0 / a);
  const ux = dx / H;
  const uz = dz / H;

  function pointAt(u, target = new THREE.Vector3()) {
    const t = THREE.MathUtils.clamp(u, 0, 1);
    const arc = t * L;
    const sinhVal = arc / a - sinhStart;
    const s = s0 + a * Math.asinh(sinhVal);
    const y = ay + a * (Math.sqrt(1 + sinhVal * sinhVal) - coshStart);
    target.set(ax + ux * s, minY !== null ? Math.max(y, minY) : y, az + uz * s);
    return target;
  }

  function tangentAt(u, target = new THREE.Vector3()) {
    const t = THREE.MathUtils.clamp(u, 0, 1);
    const eps = 1e-4;
    const p1 = pointAt(Math.max(0, t - eps), new THREE.Vector3());
    const p2 = pointAt(Math.min(1, t + eps), new THREE.Vector3());
    target.subVectors(p2, p1);
    if (target.lengthSq() > 1e-12) target.normalize();
    else target.set(ux, 0, uz);
    return target;
  }

  return { isStraight: false, length: L, a, s0, pointAt, tangentAt };
}

/**
 * Kurva Three.js berbasis catenary berpanjang tetap (langsung bisa dipakai oleh TubeGeometry).
 */
export class CatenaryCurve extends THREE.Curve {
  constructor(A, B, length, opts = {}) {
    super();
    this.solver = solveCatenary(A, B, length, opts);
  }
  getPoint(t, optionalTarget = new THREE.Vector3()) {
    return this.solver.pointAt(t, optionalTarget);
  }
  getTangent(t, optionalTarget = new THREE.Vector3()) {
    return this.solver.tangentAt(t, optionalTarget);
  }
}

/**
 * Susun mata rantai (Group berisi mesh link) sepanjang kurva catenary berpanjang tetap.
 * Jarak antar mata rantai seragam sepanjang busur dan tiap mata diputar 90° bergantian.
 */
export function layChainCatenary(linksGroup, A, B, length, { minY = null } = {}) {
  const n = linksGroup.children.length;
  if (!n) return;
  const solver = solveCatenary(A, B, length, { minY });
  const xAxis = new THREE.Vector3(1, 0, 0);
  const pt = new THREE.Vector3();
  const dir = new THREE.Vector3();
  const q = new THREE.Quaternion();
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n;
    solver.pointAt(u, pt);
    solver.tangentAt(u, dir);
    q.setFromUnitVectors(xAxis, dir);
    const link = linksGroup.children[i];
    link.position.copy(pt);
    link.quaternion.copy(q);
    if (i % 2) link.rotateX(Math.PI / 2);
  }
}
