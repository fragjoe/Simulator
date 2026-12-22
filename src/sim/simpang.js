// Pesan simpang (§164 tahap 2) — menggantikan kotak beri-jalan/keep-clear manual & cadangan lepas-paksa.
// Kotak simpang = ROAD_NODES.box (peta-jalan.js). Aturan:
//   1. Kendaraan baru boleh masuk kotak setelah MEMESAN-nya; pesanan dilepas saat ekor badan keluar kotak.
//   2. Tidak boleh memesan bila ada pemegang lain yang lintasannya bersilang/bergabung di kotak itu
//      (searah satu lajur = beriringan, diurus jarak IDM biasa).
//   3. Dilarang berhenti di simpang: masuk hanya bila setelah kotak ada ruang kosong sepanjang badan (+ badan pemegang
//      lain yang keluar ke lajur yang sama).
//   4. Urut datang: kendaraan yang menunggu lebih dulu dengan lintasan bersilang didahulukan (tanpa batas waktu).
//   Simpang berdekatan (jarak < panjang badan + 3 m) dipesan sekaligus sebagai satu rantai.
import { ROAD_NODES, CONFLICT_ZONES } from './peta-jalan.js';
import { poseAt } from './pengemudi.js';
import { IDM_S0_CROSS } from './lalu-lintas-konflik.js';

export const JUNCTIONS = [...Object.entries(ROAD_NODES), ...Object.entries(CONFLICT_ZONES)].filter(([, n]) => n.box)
  .map(([id, n]) => ({ id, label: n.label, box: n.box, maneuver: n.kind === 'maneuver' }));
export const JUNCTION_RULES = {
  exitGap: 2.0,      // ❓ jarak sisa di depan badan setelah keluar simpang (m) = jarak antre IDM
  followCos: 0.82,   // arah masuk mirip (≤ 35°, kendaraan bisa masih menyelesaikan belokan) & titik masuk ≤ 1,8 m → beriringan
  followDist: 1.8,
  crossGap: 0.6,
  creepV: 2.0,       // ❓ kecepatan antrean merayap (m/s) — kendaraan di depan selambat ini dianggap berhenti (ruang keluar)
  // §170 cadangan ruang keluar bila ada kendaraan di depan (sampel badan tiap 1 m, geser lajur, berhenti merayap): patroli masuk
  //   n106 di belakang T-49 yang lalu berhenti sebelum j96 → ekor patroli 1–2 m di kotak (cek-lalin Ramai suasana s7). ❓ 2 m
  exitMargin: 2.0,
};
const JUNCTIONS_BY_ID = new Map(JUNCTIONS.map((j) => [j.id, j]));
// titik henti layanan; checker (hopper/RP, alts) yang belum final bisa berpindah ke lubang terdekat → anggap yang terdekat
const stopS = (st) => (st.alts && !st.fixed ? Math.min(st.s, ...st.alts.map((x) => x.s)) : st.s);
const inB = (b, x, z, m = 0) => x > b[0] - m && x < b[1] + m && z > b[2] - m && z < b[3] + m;
const bodyLen = (prof) => (prof.kind === 'artic' ? prof.front - (prof.kingpinX - prof.trailerTail) : prof.front - prof.rear);
// ekor di belakang titik acuan (gandar belakang) & moncong di depannya, diukur sepanjang lintasan
export const tailOf = (prof) => (prof.kind === 'artic' ? prof.trailerTail - (prof.kingpinX - prof.rearX) : prof.rearX - prof.rear);
export const leadOf = (prof) => prof.front - prof.rearX;
let uidSeq = 0;

// Lintasan lewat kotak simpang untuk satu lintasan panggang + profil (cache di objek lintasan)
export function trackChains(track, prof) {
  const key = `_jc_${prof.label}`;
  if (track[key]) return track[key];
  const subs = []; const pose = {}; let cur = null;
  const m = prof.halfW * 0.6;
  for (let s = 0; s <= track.len + 1e-6; s += 0.5) {
    poseAt(track, Math.min(s, track.len), pose);
    const J = JUNCTIONS.find((j) => inB(j.box, pose.x, pose.z, m));
    if (cur && (!J || J.id !== cur.id)) { subs.push(cur); cur = null; }
    if (J && !cur) cur = { uid: ++uidSeq, id: J.id, s0: s, s1: s, pts: [], h0: pose.h, h1: pose.h, xi: pose.x, zi: pose.z, xe: pose.x, ze: pose.z };
    if (cur) { cur.pts.push([pose.x, pose.z]); cur.s1 = s; cur.h1 = pose.h; cur.xe = pose.x; cur.ze = pose.z; }
  }
  if (cur) subs.push(cur);
  const gapMax = bodyLen(prof) + 3;
  const chains = [];
  for (const p of subs) {
    const last = chains[chains.length - 1];
    if (last && p.s0 - last.s1 < gapMax) { last.subs.push(p); last.s1 = p.s1; } else chains.push({ subs: [p], s0: p.s0, s1: p.s1 });
  }
  chains.forEach((c, i) => { c.idx = i; });
  track[key] = chains;
  return chains;
}

function polyMinDist(P, Q) {
  let best = Infinity;
  for (const [x, z] of P) for (const [u, v] of Q) { const d = (x - u) * (x - u) + (z - v) * (z - v); if (d < best) best = d; }
  return Math.sqrt(best);
}

export function createJunctions({ agents }) {
  const holders = new Map(JUNCTIONS.map((j) => [j.id, new Set()])); // id → Set<{a, sub}>
  const cache = new Map();
  const probe = {};
  const R = JUNCTION_RULES;

  function conflict(p, q, rad) {
    const k = `${Math.min(p.uid, q.uid)}|${Math.max(p.uid, q.uid)}|${rad.toFixed(2)}`;
    let c = cache.get(k);
    if (c === undefined) {
      const follow = Math.cos(p.h0 - q.h0) > R.followCos && Math.hypot(p.xi - q.xi, p.zi - q.zi) < R.followDist;
      c = !follow && polyMinDist(p.pts, q.pts) < rad;
      cache.set(k, c);
    }
    return c;
  }
  const radOf = (a, b) => a.veh.prof.halfW + b.veh.prof.halfW + R.crossGap;

  function release(a, all = false) {
    if (!a.jHeld) return;
    const tail = tailOf(a.veh.prof);
    // dipesan sekaligus, dilepas per kotak: tiap kotak bebas begitu ekor keluar darinya (truk gandeng yang tertahan di kotak
    //   terakhir rantai tidak lagi mengunci kotak awal yang sudah ditinggalkan — cek-lalin bongkar seed 11: eSel 180 dtk)
    // …atau saat mundur, begitu seluruh badan sudah keluar dari zona (masuk teluk) — jalan X+124 bebas lebih cepat
    const manDone = (h, e) => a.li > h.li + 1 || (a.li === h.li + 1 && (a.state === 'dwell'
      || !a.body.some(([x, z]) => inB(JUNCTIONS_BY_ID.get(e.sub.id).box, x, z, a.veh.prof.halfW))));
    for (const [k, h] of a.jHeld) {
      h.entries = h.entries.filter((e) => {
        // pesanan manuver: dilepas setelah leg mundur selesai (truk diam di teluk), bukan menurut odometer
        const done = all || (e.man ? manDone(h, e) : a.odo - tail > e.odoOut + 0.6);
        if (done) holders.get(e.sub.id)?.delete(e);
        return !done;
      });
      if (!h.entries.length) a.jHeld.delete(k);
    }
  }
  // leg maju yang disusul leg mundur & rantainya sampai ujung leg di zona manuver = truk akan atret di sana
  const isManeuver = (a, c) => Boolean(a.legs[a.li + 1]?.track.reverse) && c.subs.some((q) => JUNCTIONS_BY_ID.get(q.id)?.maneuver);
  function commit(a, c, key, off) {
    const man = isManeuver(a, c);
    const entries = c.subs.map((sub) => ({ a, sub, man: man && JUNCTIONS_BY_ID.get(sub.id).maneuver, odoOut: a.odo + (sub.s1 + off - a.s) }));
    for (const e of entries) holders.get(e.sub.id).add(e);
    a.jHeld.set(key, { chain: c, entries, odoOut: a.odo + (c.s1 + off - a.s), man, li: a.li });
    if (a.jWait?.chain === c) a.jWait = null;
  }
  // badan kendaraan b menyentuh titik (px, pz) dalam jari-jari rad (ruas badan disampel ±1 m)
  function bodyNear(b, px, pz, rad) {
    for (let i = 0; i < b.body.length; i++) {
      const [x1, z1] = b.body[i];
      if (Math.hypot(x1 - px, z1 - pz) < rad) return true;
      if (i === 0) continue;
      const [x0, z0] = b.body[i - 1]; const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0));
      for (let k = 1; k < n; k++) if (Math.hypot(x0 + ((x1 - x0) * k) / n - px, z0 + ((z1 - z0) * k) / n - pz) < rad) return true;
    }
    return false;
  }
  // kendaraan lain yang badannya ada di lintasan sendiri pada rentang s [sA, sB] (titik acuan)
  function onPath(a, leg, sA, sB, skip) {
    const tr = leg.track; const found = new Set();
    for (let s = sA; s <= sB; s += 1) {
      if (s > tr.len && !leg.loop) break;
      poseAt(tr, leg.loop ? ((s % tr.len) + tr.len) % tr.len : Math.max(0, s), probe);
      for (const b of agents) {
        if (b === a || found.has(b) || skip?.has(b) || !b.active || !b.body.length) continue;
        if (Math.abs(b.pose.x - probe.x) + Math.abs(b.pose.z - probe.z) > 30) continue;
        if (bodyNear(b, probe.x, probe.z, a.veh.prof.halfW + b.veh.prof.halfW + 0.3)) found.add(b); // lajur sebelah (4,3 m) tidak terhitung
      }
    }
    return found;
  }
  // Dilarang berhenti di simpang: (1) rentang rantai sendiri tidak berisi kendaraan diam yang bukan pemegang;
  //   (2) setelah keluar ada ruang sepanjang badan. Bila simpang berikutnya dekat (< kebutuhan + 25 m), ruas di antaranya
  //   dihitung sebagai kantong terbatas: semua kendaraan di dalamnya (bergerak atau diam) akan antre di sana.
  function exitRoom(a, leg, c, off, chains) {
    // rentang lintasan (titik jalan, bukan titik acuan): kotak = [s0, s1]; badan sendiri muat di antara keluar kotak & kotak
    //   berikutnya bila (next.s0 − s1) ≥ panjang badan (+ jarak) — ekor lepas kotak saat moncong tiba di kotak berikutnya
    const prof = a.veh.prof;
    // kendaraan lain di rentang rantai sendiri boleh ada hanya bila ia sudah memesan kotak terakhir rantai ini (pasti lewat
    //   sampai ujung) atau keluar ke arah lain (menyimpang dari lintasan sendiri). Selain itu ia bisa berhenti di antara
    //   kotak-kotak rantai → kita tertahan di dalam simpang.
    const lastId = c.subs[c.subs.length - 1].id;
    for (const b of onPath(a, leg, c.s0 + off, c.s1 + off)) {
      let ok = [...holders.get(lastId)].some((e) => e.a === b);
      if (!ok) for (const sub of c.subs) for (const e of holders.get(sub.id)) if (e.a === b && Math.hypot(e.sub.xe - sub.xe, e.sub.ze - sub.ze) > 2.5) ok = true;
      if (!ok) return false;
    }
    const next = chains[c.idx + 1];
    const segA = c.s1 + off; const segB = next ? next.s0 + off : Infinity;
    // §170 berhenti di belakang kendaraan selagi masih menikung (keluar kotak langsung belok lagi, mis. jRpIn → jalan RP) →
    //   jarak diam IDM_S0_CROSS 4 m, bukan exitGap 2 m (patroli masuk jRpIn di belakang T-28, ekor tertinggal di kotak, muat s11)
    const trk = leg.track; const hAt = (s) => { poseAt(trk, leg.loop ? ((s % trk.len) + trk.len) % trk.len : Math.min(Math.max(0, s), trk.len), probe); return probe.h; };
    const sF = segA + bodyLen(prof);
    const mine = bodyLen(prof) + R.exitGap; // ke garis simpang berikutnya (ruas pendek tetap)
    // di belakang kendaraan yang ekornya nanti di sLead: arah sendiri saat berhenti (titik acuan = gandar belakang, moncong
    //   exitGap di belakang ekor itu) vs arah lintasan di ekor itu — beda > 20° → IDM memakai jarak diam silang (4 m)
    const needQ = (sLead) => bodyLen(prof) + (Math.cos(hAt(sLead - R.exitGap - leadOf(prof)) - hAt(sLead + 1)) < 0.94 ? IDM_S0_CROSS : R.exitGap);
    // pemegang yang keluar ke lajur yang sama akan memakai ruang keluar lebih dulu
    const last = c.subs[c.subs.length - 1]; let ahead = 0; const counted = new Set([a]); const LOOK = 90;
    for (const e of holders.get(last.id)) {
      if (e.a === a || counted.has(e.a)) continue;
      if (Math.hypot(e.sub.xe - last.xe, e.sub.ze - last.ze) < 2.5) { ahead += bodyLen(e.a.veh.prof) + R.exitGap; counted.add(e.a); }
    }
    // pemegang searah itu sendiri bisa berhenti tak jauh setelah kotak (titik layanan, mis. RP1 12 m dari jRpIn): jarak titik
    //   hentinya dari ujung kotak diukur di lintasannya sendiri → ekor di sana − badan pemegang searah lain ≥ badan sendiri
    let holdAvail = Infinity;
    for (const e of holders.get(last.id)) {
      const b = e.a; if (b === a || !counted.has(b)) continue;
      const lg = b.legs[b.li]; if (!lg || lg.loop) continue;
      const st = lg.stops.find((q) => !q.done && q.s >= b.s - 0.6);
      const sStop = st ? stopS(st) : (!lg.final ? lg.track.len : null);
      if (sStop === null || sStop < e.sub.s1 - 1) continue;
      holdAvail = Math.min(holdAvail, sStop - e.sub.s1 - tailOf(b.veh.prof) - (ahead - bodyLen(b.veh.prof) - R.exitGap));
    }
    // antrean memadat: kendaraan yang masih bergerak di depan akhirnya berhenti di belakang kendaraan diam pertama
    //   (atau di garis simpang berikutnya) → ruang tersedia = jarak ke titik henti itu − badan semua kendaraan sebelumnya
    const tr = leg.track; const seen = new Set(counted); const list = [];
    const end = Math.min(segB, segA + LOOK);
    for (let s = segA; s <= end; s += 1) {
      if (s > tr.len && !leg.loop) break;
      poseAt(tr, leg.loop ? s % tr.len : s, probe);
      for (const b of agents) {
        if (seen.has(b) || !b.active || !b.body.length) continue;
        if (Math.abs(b.pose.x - probe.x) + Math.abs(b.pose.z - probe.z) > 30) continue;
        if (bodyNear(b, probe.x, probe.z, prof.halfW + b.veh.prof.halfW + 0.3)) { seen.add(b); list.push({ b, d: s - segA }); }
      }
    }
    // titik henti tiap kendaraan di depan: diam = di tempat; bergerak menuju titik layanan (RP, hopper, timbang…) = di titik itu
    //   antrean merayap (≤ 2 m/s, mis. antre hopper) atau yang sedang mengerem dianggap diam: ia hanya maju sedikit lalu berhenti
    let used = ahead; let avail = holdAvail;
    const halt = (b) => b.state !== 'drive' || b.v < R.creepV || (b.acc ?? 0) < -0.5; // …atau sedang mengerem
    for (const { b, d } of list) {
      let head = Infinity;
      if (halt(b)) head = d;
      else {
        const lg = b.legs[b.li]; const st = lg?.stops.find((q) => !q.done && q.s >= b.s - 0.6);
        if (st) head = d + (stopS(st) - b.s);
        else if (lg && !lg.final && !lg.loop) head = d + (lg.track.len - b.s);
      }
      if (Number.isFinite(head)) avail = Math.min(avail, head - used);
      if (halt(b)) break;
      used += bodyLen(b.veh.prof) + R.exitGap;
    }
    if (Number.isFinite(avail) && avail < needQ(segA + avail) + R.exitMargin) return false;
    const need = used > 0 ? needQ(sF + 10) + R.exitMargin : mine; // ada kendaraan di depan (termasuk pemegang searah) → berhenti di belakangnya
    if (segB - segA <= LOOK) return (segB - segA) - used >= need;
    return (Math.min(LOOK, tr.len - segA) - used) >= need || used === ahead;
  }
  function canEnter(a, leg, c, off, since, chains) {
    const man = isManeuver(a, c);
    for (const sub of c.subs) {
      const zone = JUNCTIONS_BY_ID.get(sub.id).maneuver;
      for (const e of holders.get(sub.id)) {
        if (e.a === a || !e.a.active) continue;
        if ((zone && (man || e.man)) || conflict(sub, e.sub, radOf(a, e.a))) return { ok: false, why: 'held', who: e.a, at: sub.id };
      }
    }
    for (const w of agents) {
      // urut datang hanya terhadap penunggu yang siap jalan (tertahan pemegang lain); yang tertahan ruang keluar /
      //   kendaraan di jalurnya belum bisa maju → mengalah padanya hanya membuat saling tunggu
      if (w === a || !w.active || !w.jWait || w.jInfo?.why === 'exit') continue;
      // Penunggu yang sedang mengikuti kendaraan ini masih menyimpan urutan lama, tetapi belum meminta masuk.
      if (w.blockedBy === a && !w.jInfo) continue;
      const ws = w.jWait.since;
      if (ws > since || (ws === since && w.id > a.id)) continue;
      const wMan = isManeuver(w, w.jWait.chain);
      for (const sub of c.subs) for (const q of w.jWait.chain.subs) {
        const zone = q.id === sub.id && JUNCTIONS_BY_ID.get(sub.id).maneuver && (man || wMan);
        if (q.id === sub.id && (zone || conflict(sub, q, radOf(a, w)))) return { ok: false, why: 'fifo', who: w, at: sub.id };
      }
    }
    if (!exitRoom(a, leg, c, off, chains)) return { ok: false, why: 'exit', who: null, at: c.subs[c.subs.length - 1].id };
    return { ok: true };
  }

  // Dipanggil tiap langkah sebelum gerak: kembalikan jarak moncong ke garis henti simpang (Infinity = bebas)
  //   L = hasil leaderGap (kendaraan di depan); simTime = waktu sim
  function step(a, leg, L, simTime) {
    if (!a.jHeld) { a.jHeld = new Map(); a.jLap = 0; }
    release(a);
    a.jInfo = null;
    if (leg.track.reverse || a.state === 'park') { a.jWait = null; return Infinity; }
    const prof = a.veh.prof; const lead = leadOf(prof); const tail = tailOf(prof);
    // §167 kembalikan giliran: pemegang yang BELUM masuk kotak tetapi terhalang badan kendaraan yang justru menunggu
    //   pesanannya (lajur sebelah melebar sebelum kotak — truk belok kiri lajur kiri × patroli belok kanan di j96) → lepas,
    //   penunggu jalan dulu. Tanpa ini: saling tunggu permanen (cek-lalin muat seed 7, 360 dtk).
    if (L && L.who && L.gap < 6 && a.v < 0.3 && L.who.jWait && L.who.jInfo?.who === a) {
      for (const [k, h] of a.jHeld) {
        if (h.li !== a.li || h.man) continue;
        const inside = a.body.some(([x, z]) => h.entries.some((e) => inB(JUNCTIONS_BY_ID.get(e.sub.id).box, x, z)));
        if (inside || !h.entries.some((e) => L.who.jWait.chain.subs.some((q) => q.id === e.sub.id))) continue;
        for (const e of h.entries) holders.get(e.sub.id)?.delete(e);
        a.jHeld.delete(k);
      }
    }
    const chains = trackChains(leg.track, prof);
    const offs = leg.loop ? [0, leg.track.len] : [0];
    const look = Math.max(10, (a.v * a.v) / (2 * prof.decComfort) + 6);
    for (const off of offs) {
      for (const c of chains) {
        const s0 = c.s0 + off; const s1 = c.s1 + off;
        if (s1 + tail < a.s) continue;
        const key = `${a.li}:${(a.jLap || 0) + (off ? 1 : 0)}:${c.idx}`;
        if (a.jHeld.has(key)) continue;
        const dIn = s0 - (a.s + lead);
        const waiting = a.jWait?.chain === c;
        // sudah di dalam tanpa pernah menunggu (muncul di dalam kotak / awal leg) → pegang; yang sedang menunggu tetap berhenti
        if (dIn < -0.5 && !waiting) { commit(a, c, key, off); continue; }
        if (dIn > look) return Infinity;
        // kendaraan di depan masih sebelum kotak & belum memesannya → ikuti, tetapi tetap bersiap berhenti di garis
        if (L && L.who && L.gap < dIn && !(L.who.jHeld && [...L.who.jHeld.values()].some((h) => h.entries.some((e) => c.subs.some((t) => t.id === e.sub.id))))) {
          return Math.max(0, dIn - 0.3);
        }
        const since = a.jWait?.chain === c ? a.jWait.since : simTime;
        const r = canEnter(a, leg, c, off, since, chains);
        if (r.ok) { commit(a, c, key, off); continue; }
        a.jWait = { chain: c, since };
        a.jInfo = r;
        return Math.max(0, dIn - 0.3);
      }
    }
    a.jWait = null;
    return Infinity;
  }
  function onLoopWrap(a) { a.jLap = (a.jLap || 0) + 1; }
  function forget(a) { release(a, true); a.jWait = null; a.jHeld = null; }
  function reset() { for (const s of holders.values()) s.clear(); cache.clear(); }
  // dipanggil juga saat kendaraan diam (dwell): pesanan manuver dilepas begitu truk mulai mengisi di teluk (§165: patroli
  //   tertahan 31–37 dtk di X+124 karena step() hanya jalan saat kendaraan bergerak)
  function tick(a) { if (a.jHeld) release(a); }
  return { step, tick, onLoopWrap, forget, reset, holders, JUNCTIONS };
}
