// Bentuk matematis lambung deep-V kapal pandu (PB) — satu sumber kebenaran
// untuk hull.js, deck.js, wheelhouse.js, dan lubang potong permukaan air (R-WATER-01).
// Koordinat lokal boatBody: y = 0 di lunas terendah, garis air di y = draft,
// +X haluan, -X buritan, -Z kiri (port), +Z kanan (starboard).
import * as THREE from 'three';

const DEG = Math.PI / 180;

export const sstep = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

// Porsi parameter penampang v untuk dasar V (lunas → chine); sisanya chine → tepi dek.
export const VC = 0.52;

export function hullForm(spec) {
  const { loa: L, beam: B, depth: D, draft: T, fenderT } = spec;
  // Lebar lambung bersih di bibir dek (tanpa ketebalan fender karet keliling 0,22 m)
  const hb = B / 2 - fenderT;
  const xS = -L / 2;
  const xB = L / 2;
  const stemRake = Math.tan(28 * DEG); // 📐 haluan miring 28° (spek §3)
  const transomRake = Math.tan(8 * DEG); // 📐 buritan transom miring 8° (spek §3)

  // Lengkung dek (sheer): naik 0,45 m (skala k) ke haluan, sedikit melandai di buritan
  const sheer = (u) => {
    const bowLift = spec.bowRise * Math.pow(Math.max(0, (u - 0.35) / 0.65), 1.9);
    const sternDrop = 0.06 * spec.k * Math.pow(Math.max(0, (0.35 - u) / 0.35), 1.6);
    return D + bowLift - sternDrop;
  };

  // Garis lunas: menyentuh y = 0 di tengah-depan (u ≈ 0,52..0,72), naik di buritan (ruang propeler
  // & karakteristik lambung planing deep-V) dan melengkung naik tajam di haluan (forefoot).
  const yKeel = (u) => {
    const aftLift = 0.78 * T * sstep(0.50, 0, u);
    const bowLift = (sheer(1) - 0.15) * Math.pow(Math.max(0, (u - 0.72) / 0.28), 2.4);
    return Math.min(sheer(u) - 0.04, Math.max(aftLift, bowLift));
  };

  // Setengah lebar dek pada u (0 = transom, 1 = ujung haluan)
  const zDeck = (u) => {
    if (u <= 0.45) {
      // Buritan sedikit menyempit dari tengah kapal (0,84 → 1,00 hb)
      return hb * (0.84 + 0.16 * sstep(0, 0.45, u));
    }
    // Haluan melengkung penuh di bahu (boarding zone) lalu meruncing ke ujung haluan
    const t = (u - 0.45) / 0.55;
    return hb * Math.pow(Math.max(0, 1 - Math.pow(t, 2.35)), 0.58);
  };

  // Setengah lebar chine (sedikit lebih sempit dari dek → dinding sisi ber-flare keluar)
  const zChine = (u) => {
    const flareRatio = 0.87 - 0.14 * sstep(0.55, 0.96, u);
    return zDeck(u) * flareRatio;
  };

  // Sudut deadrise deep-V: 14° di buritan → 19° di bahu haluan → 24° di dekat ujung haluan (📐 spek §3)
  const deadriseRad = (u) => (14 + 5.5 * sstep(0.15, 0.78, u) + 4.5 * sstep(0.78, 0.98, u)) * DEG;

  // Tinggi chine di atas lunas
  const yChine = (u) => {
    const yk = yKeel(u);
    const zc = zChine(u);
    const raw = yk + zc * Math.tan(deadriseRad(u));
    return Math.min(sheer(u) - 0.12, raw);
  };

  const sec = (u) => ({
    s: sheer(u),
    yk: yKeel(u),
    yc: yChine(u),
    zc: zChine(u),
    zd: zDeck(u),
  });

  // Titik permukaan sisi kanan (z >= 0). v: 0 = lunas, VC = chine, 1 = tepi dek.
  const P = (u, v) => {
    const q = sec(u);
    let y, z;
    if (v <= VC) {
      const t = v / VC;
      // Dasar deep-V halus dengan sedikit cembung dekat chine agar tampak alami
      z = q.zc * t;
      const bowConvex = 0.03 * q.zc * Math.sin(Math.PI * t) * sstep(0.6, 1, u);
      y = q.yk + (q.yc - q.yk) * Math.pow(t, 1.04) - bowConvex;
    } else {
      const t = (v - VC) / (1 - VC);
      // Dinding sisi lambung ber-flare ke luar dengan lengkung halus
      const flareBulge = 0.045 * (q.zd - q.zc + 0.12) * Math.sin(Math.PI * t);
      z = q.zc + (q.zd - q.zc) * Math.pow(t, 0.85) + flareBulge;
      y = q.yc + (q.s - q.yc) * t;
    }

    let x = xS + u * L;
    // Haluan miring 28° (bagian bawah mundur dari tepi dek)
    x -= (q.s - y) * stemRake * sstep(0.64, 1, u);
    // Transom miring 8° (bagian bawah maju ke dalam)
    x += (q.s - y) * transomRake * (1 - sstep(0, 0.08, u));
    return new THREE.Vector3(x, y, z);
  };

  // Cari v untuk ketinggian y tertentu pada u (bisection)
  const vAtY = (u, y) => {
    const lo0 = P(u, 0).y;
    const hi0 = P(u, 1).y;
    if (y < lo0 || y > hi0) return null;
    let lo = 0;
    let hi = 1;
    for (let k = 0; k < 36; k++) {
      const m = (lo + hi) / 2;
      if (P(u, m).y < y) lo = m;
      else hi = m;
    }
    return (lo + hi) / 2;
  };

  const uAtX = (x) => THREE.MathUtils.clamp((x - xS) / L, 0, 1);

  // Tinggi dasar lambung pada (x, z) — untuk posisi poros, P-bracket, skeg, kemudi
  const bottomY = (x, z) => {
    const u = uAtX(x);
    const q = sec(u);
    const az = Math.abs(z);
    if (q.zc < 1e-4) return q.yk;
    if (az <= q.zc) {
      const t = az / q.zc;
      return q.yk + (q.yc - q.yk) * Math.pow(t, 1.04);
    }
    const span = Math.max(1e-4, q.zd - q.zc);
    const t = Math.min(1, (az - q.zc) / span);
    return q.yc + (q.s - q.yc) * t;
  };

  // Grid u lebih rapat di dekat transom dan haluan agar lengkung mulus
  const uGrid = (n) => Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n;
    return THREE.MathUtils.clamp(t - (0.55 * Math.sin(2 * Math.PI * t)) / (2 * Math.PI), 0, 1);
  });

  return {
    L, B, D, T, hb, xS, xB, stemRake, transomRake,
    sheer, yKeel, zDeck, zChine, yChine, sec, P, vAtY, uAtX, bottomY, uGrid,
  };
}

// Elevasi & kemiringan permukaan dek tengah pada koordinat x (dalam lokal boatBody)
export function deckAt(F, x) {
  const u = F.uAtX(x);
  const y = F.sheer(u) + 0.05; // camber dek tengah +5 cm
  const du = 0.005;
  const u0 = Math.max(0, u - du);
  const u1 = Math.min(1, u + du);
  const slope = (F.sheer(u1) - F.sheer(u0)) / ((u1 - u0) * F.L);
  return { y, slope, u, halfW: F.zDeck(u) };
}

// Kontur lubang air (R-WATER-01) pada ketinggian garis air y = T, sedikit masuk 0,04 m
// agar permukaan air merapat ke kulit lambung tanpa menembus dek/kabin.
export function pilotWaterCutout(spec) {
  const F = hullForm(spec);
  const N = 40;
  const inset = 0.04;
  const stbd = [];
  for (let i = 0; i <= N; i++) {
    const u = i / N;
    const v = F.vAtY(u, F.T);
    if (v === null) continue;
    const pt = F.P(u, v);
    if (pt.z < 0.03) continue;
    stbd.push([pt.x, Math.max(0.01, pt.z - inset)]);
  }
  const hole = [];
  for (const [x, z] of stbd) hole.push([x, z]);
  // Ujung haluan pada garis air (tetap di dalam lambung agar tanpa celah air di depan haluan)
  const last = stbd[stbd.length - 1];
  if (last) hole.push([last[0] - 0.02, 0]);
  for (let i = stbd.length - 1; i >= 0; i--) hole.push([stbd[i][0], -stbd[i][1]]);
  return hole;
}
