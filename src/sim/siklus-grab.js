// Siklus grab MHC (dipecah dari alat-sim.js, §162): kalibrasi sudut putar/luff agar mulut grab tepat di atas palka &
//   corong hopper, titik kunci gali → angkat → lintas → tuang, kedalaman gali mengikuti isi palka, dan TAHAN capit penuh
//   di atas corong (detik 32) sampai ada truk di bawah hopper (👤 §161: hopper corong, bukan penampung).
import * as THREE from 'three';

export const smooth = (k) => k * k * (3 - 2 * k);
export const clamp01 = (k) => Math.max(0, Math.min(1, k));
export const wrap180 = (d) => d - 360 * Math.round(d / 360);

// ---------- Kalibrasi sudut crane (pindai putar & luff → ujung grab tepat di atas target) ----------
export function solveSlewLuff(a, sock, target, jS, jL, lmin, lmax) {
  const v = new THREE.Vector3();
  const save = [a.get(jS), a.get(jL)];
  const evalAt = (s, l) => { a.set(jS, s); a.set(jL, l); a.root.updateMatrixWorld(true); sock.getWorldPosition(v); return Math.hypot(v.x - target.x, v.z - target.z); };
  let best = { s: 0, l: lmin, d: Infinity };
  for (let s = -180; s < 180; s += 4) for (let l = lmin; l <= lmax; l += 3) { const d = evalAt(s, l); if (d < best.d) best = { s, l, d }; }
  const b0 = { ...best };
  for (let s = b0.s - 4; s <= b0.s + 4; s += 0.5) for (let l = Math.max(lmin, b0.l - 3); l <= Math.min(lmax, b0.l + 3); l += 0.5) { const d = evalAt(s, l); if (d < best.d) best = { s, l, d }; }
  a.set(jS, save[0]); a.set(jL, save[1]); a.root.updateMatrixWorld(true);
  return best;
}
export function hoistFor(a, sock, jH, y, pose) {
  const v = new THREE.Vector3(); const h0 = a.get(jH);
  const sv = [a.get(pose.jS), a.get(pose.jL)];
  a.set(pose.jS, pose.s); a.set(pose.jL, pose.l);
  a.set(jH, 10); a.root.updateMatrixWorld(true); sock.getWorldPosition(v); const y1 = v.y;
  a.set(jH, 20); a.root.updateMatrixWorld(true); sock.getWorldPosition(v); const y2 = v.y;
  a.set(jH, h0); a.set(pose.jS, sv[0]); a.set(pose.jL, sv[1]); a.root.updateMatrixWorld(true);
  return 10 + (y1 - y) * (10 / (y1 - y2));
}
export function sockPos(a, name) { const s = a?.sockets?.[name]; if (!s) return null; a.root.updateMatrixWorld(true); return s.getWorldPosition(new THREE.Vector3()); }

// ---------- Siklus grab ----------
export function makeCycle(u, keys, period, { onDump = null, delay = 0, refresh = null } = {}) {
  const a = u.a; const names = ['slew', 'luff', 'hoist', 'grabOpen', 'grabPayload'];
  for (let i = 1; i < keys.length; i++) keys[i][1] = keys[i - 1][1] + wrap180(keys[i][1] - keys[i - 1][1]);
  const lead = names.map((n) => a.get(n));
  lead[0] = keys[0][1] + wrap180(lead[0] - keys[0][1]);
  return { a, names, keys, period, t: -8 - delay, lead, onDump, refresh, dumped: false, prevTT: 0 };
}
export function stepCycle(c, dt) {
  // capit berisi menunggu di atas corong (titik kunci 32 dtk) sampai ada truk di bawah hopper — hopper bukan penampung
  if (c.needTruck && c.t >= 0) {
    const base = Math.floor(c.t / c.period) * c.period; const tt0 = c.t - base;
    if (tt0 <= 32 && tt0 + dt > 32 && !c.needTruck()) { c.t = base + 32; c.waiting = true; c.waitT = (c.waitT || 0) + dt; return; }
    c.waiting = false;
  }
  c.t += dt;
  const set = (n, i, v) => c.a.set(n, i === 0 ? wrap180(v) : v);
  if (c.t < 0) { // transisi masuk dari pose siap
    const e = smooth(clamp01((c.t + 8) / 8));
    c.names.forEach((n, i) => set(n, i, c.lead[i] + (c.keys[0][i + 1] - c.lead[i]) * e));
    return;
  }
  const tt = c.t % c.period;
  if (tt < c.prevTT) c.refresh?.(c); // satu siklus selesai → kedalaman gali mengikuti isi palka
  c.prevTT = tt;
  let i = 0;
  while (i < c.keys.length - 1 && c.keys[i + 1][0] <= tt) i++;
  const k0 = c.keys[i]; const k1 = c.keys[(i + 1) % c.keys.length];
  const t1 = i + 1 < c.keys.length ? k1[0] : c.period;
  const e = smooth(clamp01((tt - k0[0]) / Math.max(0.01, t1 - k0[0])));
  const k1v = (j) => (j === 0 && i + 1 >= c.keys.length ? k0[1] + wrap180(k1[1] - k0[1]) : k1[j + 1]);
  c.names.forEach((n, j) => set(n, j, k0[j + 1] + (k1v(j) - k0[j + 1]) * e));
  const dumping = k1[4] > 0.9 && k0[5] > 0.5 && k1[5] < 0.1;
  if (dumping && !c.dumped && e > 0.5) { c.dumped = true; c.onDump?.(); }
  if (!dumping) c.dumped = false;
}
// MHC u: palka hold → corong hopper h. ctx: ship & shipKey aktif, H = aset hopper, calib = cache kalibrasi sudut,
//   onHopperDump() = corong membuka & truk terisi, needTruck() = ada truk di bawah hopper
export function buildGrabCycle(u, hold, hopperId, period, delay, { ship, shipKey, H, calib, onHopperDump, needTruck }) {
  const G = u.a;
  const gm = G?.sockets?.grabMouth; const hp = sockPos(ship, `hold_${hold}`); const inl = sockPos(H, 'intakeMouth');
  if (!gm || !hp || !inl) return null;
  const ck = `${u.id}_${shipKey}_${hold}`;
  const kk = calib[ck] || (calib[ck] = { hold: solveSlewLuff(G, gm, hp, 'slew', 'luff', 25, 75), hop: solveSlewLuff(G, gm, inl, 'slew', 'luff', 25, 75) });
  const S = kk.hold.s; const L = kk.hold.l; const S2 = kk.hop.s; const L2 = kk.hop.l;
  const pH = { jS: 'slew', s: S, jL: 'luff', l: L }; const pP = { jS: 'slew', s: S2, jL: 'luff', l: L2 };
  // tinggi lintas: di atas ambang palka & corong, dan di atas puncak crane kapal bila ada (§198, Supramax/Handysize)
  let craneTop = -Infinity; const cb = new THREE.Box3();
  if (ship.craneStow?.length) ship.root.traverse((o) => { if (/^deckCraneHouse_/.test(o.name)) craneTop = Math.max(craneTop, cb.setFromObject(o).max.y); });
  const yT = Math.max(hp.y + 6, inl.y + 6, craneTop + 5); // ❓ +5 m: kapal naik ±2 m saat muatan berkurang
  const level = () => ship.get(`cargoHold${hold}`) ?? ship.get('cargoLevel') ?? 0.5;
  const yDig = () => hp.y - 2.5 - (0.85 - level()) * 9; // ❓ permukaan muatan turun ±9 m dari penuh ke kosong
  const hT = Math.max(hoistFor(G, gm, 'hoist', yT, pH), 4.5); const hT2 = Math.max(hoistFor(G, gm, 'hoist', yT, pP), 4.5);
  const hH = hoistFor(G, gm, 'hoist', inl.y + 2.2, pP);
  const digKeys = (hD) => [
    [0, S2, L2, hT2, 1, 0], [9, S, L, hT, 1, 0], [15, S, L, hD, 1, 0], [17.5, S, L, hD, 0, 0.85],
    [23, S, L, hT, 0, 0.85], [32, S2, L2, hT2, 0, 0.85], [35, S2, L2, hH, 0, 0.85], [37, S2, L2, hH, 1, 0], [40, S2, L2, hT2, 1, 0],
  ];
  const c = makeCycle(u, digKeys(hoistFor(G, gm, 'hoist', yDig(), pH)), period, {
    delay,
    onDump: () => {
      onHopperDump();
      const n = `cargoHold${hold}`;
      if (ship.joints?.[n]) ship.set(n, Math.max(0.12, ship.get(n) - 0.006)); // ❓ ±1 grab = 0,6 % isi palka (dipercepat)
      else if (ship.joints?.cargoLevel) ship.set('cargoLevel', Math.max(0.12, ship.get('cargoLevel') - 0.003));
    },
    refresh: (cc) => { const hD = hoistFor(G, gm, 'hoist', yDig(), pH); cc.keys[2][3] = hD; cc.keys[3][3] = hD; },
  });
  c.calib = kk;
  c.needTruck = needTruck; c.uid = u.id;
  return c;
}
