// Langkah satu agen lalu lintas (dipisah dari lalu-lintas.js, §170): layanan di titik henti (terpal, muat/bongkar, timbang),
//   slot tujuan & kantong X-198 (§169), checker hopper/RP, koridor alat, IDM + pesan simpang + menyalip, lepas agen.
import { SH_ATRET_BAYS, PATROL_SWITCH_Z } from './jaringan-lajur.js';
import { poseAt, speedCapAt } from './pengemudi.js';
import { STOP_S0, inBox } from './lalu-lintas-konflik.js';
import { SLOT_AREAS } from './slot-tujuan.js';
import { IDM_T, WEIGHT } from './lalu-lintas-aturan.js';

// zona alat = deretan titik lintasan alat + jari-jari tapak; cx/cz/ext = pusat & sebaran kasar (saring cepat)
export const zoneDist = (zn, x, z) => { let b = Infinity; for (const [px, pz] of zn.pts) { const d = Math.hypot(px - x, pz - z); if (d < b) b = d; } return b; };
export const nearZone = (zn, body, m) => body.some(([x, z]) => zoneDist(zn, x, z) < zn.r + m);

export function createAgentStep({ S, agents, wState, hopperClaim, bayBusy, doorBusy, slots, junctions, overtake, leaderGap, probe, barriers, obstacles, setCargo, holdLog, cancelLog, equipPassLog }) {
  const obstacleSource = obstacles;
  // Terpal membuka/menutup 1,5 dtk dengan ease in-out (👤 tidak patah-patah); nilai awal dipasang langsung saat spawn
  const TARP_DUR = 1.5;
  function setTarp(a, v) {
    const t = a.tarp || (a.tarp = { from: v, to: v, cur: v, p: 1 });
    if (t.to === v) return;
    t.from = t.cur; t.to = v; t.p = 0;
  }
  function stepTarp(a, dt) {
    const t = a.tarp;
    if (!t || t.p >= 1) return;
    t.p = Math.min(1, t.p + dt / TARP_DUR);
    const e = t.p * t.p * (3 - 2 * t.p);
    t.cur = t.from + (t.to - t.from) * e;
    a.veh.asset.set('tarpOpen', t.cur);
  }

  // ---------- Aksi di titik layanan ----------
  function actionProgress(a, st, k) {
    const asset = a.veh.asset;
    if (st.kind === 'load') {
      setTarp(a, 1);
      if (!st.hopper) setCargo(a, Math.max(a.cargo, 0.85 * Math.min(1, k * 1.15))); // eco-hopper: isi dari aliran hopper (aliran-sim.js)
    } else if (st.kind === 'unload') {
      setTarp(a, 1);
      if (asset.joints.hopperGate) asset.set('hopperGate', k < 0.15 ? k / 0.15 : k > 0.85 ? (1 - k) / 0.15 : 1);
      if (asset.joints.tipAngle) asset.set('tipAngle', 45 * Math.sin(Math.PI * Math.min(1, k)));
      setCargo(a, Math.min(a.cargo, 0.85 * Math.max(0, 1 - k * 1.2)));
    } else if (st.kind === 'gate') {
      if (k > 0.45) barriers.openGate(5); // palang naik sebelum kendaraan bergerak (masuk plasa diatur pesan simpang)
    } else if (st.kind === 'weigh') {
      const ws = wState.find((w) => w.id === st.wId);
      if (ws) {
        const W = WEIGHT[a.veh.type] || WEIGHT.tipper;
        ws.occupant = a;
        ws.reading = Math.min(1, k * 3) * (a.cargo > 0.1 ? W.full : W.empty);
      }
    }
  }
  // area teluk atret SH (mulut sisi jalan → dinding silo), jaga kosong untuk truk yang akan mundur
  const BAY_BOX = new Map(SH_ATRET_BAYS.map((b) => [b.id, [b.sideRoadX + 3, b.bayX + 6, b.z - b.bayWidth / 2 - 0.6, b.z + b.bayWidth / 2 + 0.6]]));
  function inBay(id, body) { const bx = BAY_BOX.get(id); return Boolean(bx) && body.some(([x, z]) => inBox(bx, x, z)); }
  function actionEnd(a, st) {
    const asset = a.veh.asset;
    if (st.slotWork) slots.release(a); // §169 layanan selesai → slot area dilepas
    if (st.alts && a.claim && hopperClaim.get(a.claim) === a) { hopperClaim.delete(a.claim); a.claim = null; }
    if (st.kind === 'load') {
      setTarp(a, 0);
      S.tons += (WEIGHT[a.veh.type] || WEIGHT.tipper).cargo;
      // teluk SH tetap dipesan sampai badan truk benar-benar keluar (👤 §162: truk antre timbang masih berdiri di teluk)
    } else if (st.kind === 'unload') {
      setTarp(a, 0.85);
      if (asset.joints.hopperGate) asset.set('hopperGate', 0);
      if (asset.joints.tipAngle) asset.set('tipAngle', 0);
      S.tons += (WEIGHT[a.veh.type] || WEIGHT.tipper).cargo;
    }
  }

  // §169 tiap putaran patroli memilih lewat apron (Z-8) atau Z-46 di Koridor X-152; ganti hanya bila posisi sama (≤ 5 cm) & tidak
  //   memegang pesanan simpang (indeks rantai beda antar-lintasan)
  function patrolRoute(a, leg) {
    if (!S.patrolTracks || a.lapPick === a.jLap + ':' + leg.track.len || a.pose.x > -140 || a.pose.z < PATROL_SWITCH_Z[0] || a.pose.z > PATROL_SWITCH_Z[1]) return;
    if (a.jHeld?.size) return;
    const want = S.patrolTracks[slots.load('R1') > 0 ? 1 : 0];
    a.lapPick = a.jLap + ':' + want.len;
    if (want === leg.track) return;
    poseAt(leg.track, a.s, swP); poseAt(want, a.s, swQ);
    if (Math.hypot(swP.x - swQ.x, swP.z - swQ.z) > 0.05) return; // lintasan X-152 kedua (Z-46 bersama) — posisi s beda, abaikan
    leg.track = want;
  }
  // §169 ganti ke lintasan kantong X-198 (awal lintasan sama sampai timbang W_in_2 — dicek posisi sekarang ≤ 5 cm)
  const swP = {}; const swQ = {};
  function switchToHold(a) {
    const leg = a.legs[a.li]; const alt = a.holdAlt;
    if (!alt || a.li !== 0) return false;
    poseAt(leg.track, a.s, swP); poseAt(alt.track, a.s, swQ);
    if (Math.hypot(swP.x - swQ.x, swP.z - swQ.z) > 0.05) { holdLog.push([a.label, 'beda-lintasan', +Math.hypot(swP.x - swQ.x, swP.z - swQ.z).toFixed(2)]); return false; }
    for (const st of alt.stops) st.done = st.s <= a.s + 0.7;
    leg.track = alt.track; leg.stops = alt.stops; a.holdAlt = null;
    junctions.forget(a);
    slots.enterHold(a);
    holdLog.push([a.label, a.proc, Math.round(S.simTime)]);
    return true;
  }
  // §171 muat hopper dibatalkan (mode bukan bongkar): truk R1 yang belum melewati titik pisah sebelum simpang e46 pindah ke
  //   lintasan Z-46 (tidak masuk apron). Syarat sama dengan kantong: posisi sekarang & ekor badan (s − 20 m) di kedua lintasan
  //   berselisih ≤ 5 cm (awal rute identik) dan tidak memegang pesanan simpang. Truk yang sudah di apron tetap di garis tengah:
  //   lajur kanan di bawah hopper hanya menyisakan ±0,3 m ke roda hopper (hopper masih di sana / sedang pulang lewat Z-8).
  const sameAt = (t1, t2, s) => { poseAt(t1, s, swP); poseAt(t2, s, swQ); return Math.hypot(swP.x - swQ.x, swP.z - swQ.z) <= 0.05; };
  function cancelReroute(a, leg) {
    if (a.li !== 0 || a.jHeld?.size) return;
    for (const alt of a.noApron) {
      if (!sameAt(leg.track, alt.track, a.s) || !sameAt(leg.track, alt.track, Math.max(0, a.s - 20))) continue;
      for (const st of alt.stops) st.done = st.s <= a.s + 0.7;
      leg.track = alt.track; leg.stops = alt.stops; leg.label = 'Keluar lewat Z-46 · muat hopper dibatalkan';
      a.noApron = null; a.holdAlt = null;
      junctions.forget(a);
      slots.release(a);
      cancelLog.push([a.label, Math.round(S.simTime)]);
      return;
    }
  }
  function stepAgent(a, dt) {
    const leg = a.legs[a.li];
    const prof = a.veh.prof;
    if (a.state === 'park') return;
    if (a.state === 'dwell') {
      junctions.tick(a);
      a.dwellT += dt;
      // §171 muat hopper dibatalkan: truk R1 yang menunggu slot (timbang / kantong) tidak menunggu lagi
      if (S.mode !== 'bongkar' && a.proc === 'R1' && !a.slotDone) slots.release(a);
      // §169 titik tunggu kantong X-198: jalan begitu slot area tujuan didapat
      if (a.stop?.hold) { if (a.slotDone || slots.tryGrant(a, S.simTime)) slots.leaveHold(a); else a.dwellT = 0; }
      // §169 timbang masuk selesai → pesan slot; penuh → kantong X-198 (lintasan alternatif) atau tunggu di atas timbangan
      if (a.stop?.kind === 'weigh' && a.stop.wId !== 'W_out' && a.dwellT >= a.dwell && slots.need(a) && !a.holding && !slots.tryGrant(a, S.simTime)) {
        if (!(a.holdAlt && slots.holdFits(a) && switchToHold(a))) { a.dwellT = a.dwell - 1e-3; a.slotWait = true; a.status = `Tunggu slot ${SLOT_AREAS[a.proc].label} · di ${a.stop.wId}`; return; }
      }
      // kapal sudah pergi (bukan mode bongkar): truk di bawah hopper tidak menunggu muatan lagi
      // di bawah eco-hopper: menunggu sampai penuh dari tuangan capit (truk siap sebelum capit bekerja, 👤 §161);
      // kapal sudah pergi (bukan mode bongkar) → tidak menunggu muatan lagi; batas aman 5 menit
      if (a.stop?.hopper) {
        a.hopWait = (a.hopWait || 0) + dt;
        if (a.hopperPour) a.dwellT = Math.min(a.dwellT, a.dwell * 0.5); // aliran dari hopper belum habis (§202)
        else if (S.mode !== 'bongkar' || a.cargo >= 0.84 || a.hopWait > 300) a.dwellT = Math.max(a.dwellT, a.dwell);
        else a.dwellT = Math.min(a.dwellT, a.dwell * 0.5);
      }
      const k = Math.min(1, a.dwellT / a.dwell);
      if (a.stop) actionProgress(a, a.stop, k);
      if (a.dwellT >= a.dwell) {
        if (a.stop) { actionEnd(a, a.stop); a.stop.done = true; }
        a.state = 'drive';
        if (a.legEndPending) {
          a.legEndPending = false;
          a.li++;
          a.s = 0;
        }
        a.stop = null;
      }
      return;
    }
    // Hambatan: titik henti berikutnya / akhir leg / kendaraan di depan
    let gStop = Infinity;
    // truk telat (kapal sudah pergi): titik muat hopper dilewati, langsung jalan keluar (dunia tetap mengalir) 👤 §160
    if (S.mode !== 'bongkar') for (const st of leg.stops) if (st.hopper && !st.done) { st.done = true; slots.release(a); if (a.claim && hopperClaim.get(a.claim) === a) { hopperClaim.delete(a.claim); a.claim = null; } }
    if (S.mode !== 'bongkar' && a.noApron) cancelReroute(a, leg);
    // §169 slot didapat sebelum tiba di titik tunggu kantong → titik tunggu dilewati
    if (a.holding) { const hs = leg.stops.find((st) => st.hold && !st.done); if (hs && slots.tryGrant(a, S.simTime)) { slots.leaveHold(a); hs.done = true; } }
    let next = leg.stops.find((st) => !st.done && st.s >= a.s - 0.6);
    // Checker hopper: ±80 m sebelum hopper pertama, truk diarahkan ke hopper TERJAUH yang kosong (truk di hopper depan tidak
    // menghalangi truk berikutnya) → kedua hopper terisi truk bergantian tanpa celah lama (👤 §161 truk selalu di bawah hopper)
    // §169 urut: tidak memesan selama truk lain di depan (lebih dekat ke titik layanan yang sama) belum mendapat titik
    //   (T-17 di belakang memesan RP1 yang baru kosong, T-15 di depannya tak bisa memilih → saling tunggu, cek-lalin muat s7)
    const dSvc = (b) => { const st = b.legs[b.li]?.stops.find((q) => q.alts && !q.done); return st && !st.fixed ? Math.min(...st.alts.map((x) => x.s)) - b.s : Infinity; };
    if (next?.alts && !next.fixed && Math.min(...next.alts.map((x) => x.s)) - a.s < 80
      && !agents.some((b) => b !== a && b.active && b.proc === a.proc && b.state !== 'dwell' && dSvc(b) < dSvc(a))) {
      // hopper jauh hanya boleh bila semua hopper yang lebih dekat di lintasan belum ditugaskan (truk yang sedang muat di hopper
      // dekat akan menghalangi jalan ke hopper jauh) → truk masuk berpasangan: jauh dulu, lalu dekat
      const mine = (x) => !hopperClaim.has(x.hid) || hopperClaim.get(x.hid) === a;
      // …dan hopper dekat tidak diambil selagi hopper yang lebih jauh masih setengah terisi (sebentar lagi penuh & keluar):
      // tunggu sebentar agar pasangan berikutnya masuk bersama, jadi truk untuk hopper jauh tidak tertahan truk di hopper dekat
      const midLoad = (y) => { const o = hopperClaim.get(y.hid); return next.hopper && o && o !== a && o.state === 'dwell' && o.cargo > 0.05; };
      const free = next.alts.filter((x) => mine(x) && next.alts.every((y) => (y.s >= x.s || mine(y)) && (y.s <= x.s || !midLoad(y)))).sort((p, q) => q.s - p.s);
      if (free.length) {
        const pick = free[0];
        if (hopperClaim.get(next.hid) === a) hopperClaim.delete(next.hid);
        next.hid = pick.hid; next.s = pick.s; next.label = next.hopper ? `Muat di bawah ${pick.hid}` : `Bongkar di ${pick.hid}`; next.fixed = true;
        hopperClaim.set(pick.hid, a); a.claim = pick.hid;
        leg.stops.sort((p, q) => p.s - q.s);
        next = leg.stops.find((st) => !st.done && st.s >= a.s - 0.6);
      }
    }
    // Koridor alat berat (bagian lintasan ±45 m di depan alat yang akan/sedang jalan, 👤 §161): kendaraan yang akan
    // memotongnya berhenti sebelum koridor; yang sudah di dalam tetap jalan keluar. Bukan lagi seluruh apron ditutup.
    a.zoneHold = false;
    const zones = obstacleSource().zones;
    if (zones.length && !a.zoneTail && !zones.some((zn) => nearZone(zn, a.body, prof.halfW + 0.5))) {
      const lead = prof.front - prof.rearX;
      const near = zones.filter((zn) => Math.abs(zn.cx - a.pose.x) + Math.abs(zn.cz - a.pose.z) < zn.ext + 70);
      if (near.length) for (let d = 0; d <= 50; d += 1) {
        const s = a.s + lead + d;
        if (s > leg.track.len && !leg.loop) break;
        poseAt(leg.track, leg.loop ? s % leg.track.len : Math.min(s, leg.track.len), probe);
        if (near.some((zn) => zoneDist(zn, probe.x, probe.z) < zn.r + prof.halfW + 1.5)) { gStop = Math.min(gStop, d - 2 + STOP_S0); a.zoneHold = true; break; }
      }
    }
    if (next) gStop = Math.min(gStop, next.s - a.s + STOP_S0);
    // §169 RP: semua lubang terpakai/dipesan (checker belum menetapkan) → tunggu di garis sebelum kotak jRpIn
    if (next?.waitS !== undefined && !next.fixed && a.s < next.waitS + 0.5) gStop = Math.min(gStop, next.waitS - a.s + STOP_S0);
    const atretStop = a.proc === 'R2' && !leg.final;
    const stopTolerance = leg.park ? 0.05 : 0.3;
    // ❓ Pertahankan margin rem 0,3 m R2 agar truk dapat merayap sampai ujung sebelum ganti arah.
    if (!leg.final && !leg.loop) gStop = Math.min(gStop, leg.track.len - a.s + STOP_S0 + (atretStop ? stopTolerance : 0));
    if (leg.park) gStop = Math.min(gStop, leg.track.len - a.s + STOP_S0);
    // §165: aturan "abaikan alat 8 dtk" dihapus (truk menembus alat). Tertahan alat > 30 dtk hanya dicatat untuk uji.
    a.equipStall = (a.blockedByEquip && a.v < 0.2) ? (a.equipStall || 0) + dt : 0;
    if (a.equipStall > 30 && !a.equipLogged) { a.equipLogged = true; equipPassLog.push([a.label, a.blockedByEquip, Math.round(a.pose.x), Math.round(a.pose.z), +S.simTime.toFixed(1)]); }
    if (!a.blockedByEquip) a.equipLogged = false;
    const L = leaderGap(a, leg);
    a.blockedBy = L.gap < 8 ? L.who : null;
    // pesan simpang (§164): berhenti di garis simpang bila belum boleh masuk (bersilang / urut datang / tak ada ruang keluar)
    const jStop = junctions.step(a, leg, L, S.simTime);
    a.junctionHold = Number.isFinite(jStop);
    if (jStop + STOP_S0 < gStop) gStop = jStop + STOP_S0;

    const vDes = speedCapAt(leg.track, leg.loop ? a.s % leg.track.len : Math.min(a.s, leg.track.len));
    // §167 patroli menyalip: geser ke lajur sebelah di ruas lurus 1 arah; batas henti bila belum bisa kembali sebelum ujung ruas
    if (a.kind === 'patrol') patrolRoute(a, leg);
    if (a.kind === 'patrol') { const g = overtake.update(a, leg, L, vDes, dt); if (g + STOP_S0 < gStop) gStop = g + STOP_S0; }
    const aMax = prof.acc;
    const bCom = prof.dec;
    const sStar = (s0, dv) => s0 + Math.max(0, a.v * IDM_T + (a.v * dv) / (2 * Math.sqrt(aMax * bCom)));
    // jalan bebas: naik halus ke vDes; di atas vDes turun mengikuti profil (bukan rem mendadak)
    let accel = a.v <= vDes ? aMax * (1 - (a.v / Math.max(0.3, vDes)) ** 4) : -Math.min(bCom, (a.v - vDes) * 1.5 + 0.2);
    if (Number.isFinite(gStop)) accel -= aMax * (sStar(STOP_S0, a.v) / Math.max(0.05, gStop)) ** 2;
    if (Number.isFinite(L.gap)) accel = Math.min(accel, aMax * (1 - (a.v / Math.max(0.3, vDes)) ** 4 - (sStar(L.s0, a.v - L.vLead) / Math.max(0.05, L.gap)) ** 2));
    accel = Math.max(-6, Math.min(aMax, accel));
    // batasi sentakan (jerk ±1,5 m/s³) agar mulai jalan & berhenti terasa mulus — kecuali pengereman darurat
    const jerk = 1.5 * dt;
    if (accel > -bCom * 1.2) accel = Math.max(a.acc - jerk * 2, Math.min(a.acc + jerk, accel));
    a.acc = accel;
    a.v = Math.max(0, a.v + accel * dt);
    if (a.v === 0 && a.acc < 0) a.acc = 0; // diam: jangan simpan perlambatan (mulai jalan lagi tanpa jeda)
    let ds = a.v * dt;
    // jangan melewati titik henti
    if (next && a.s + ds > next.s) { ds = Math.max(0, next.s - a.s); a.v = 0; }
    if (atretStop && a.s + ds >= leg.track.len) { ds = leg.track.len - a.s; a.v = 0; }
    a.s += ds;
    a.odo += ds;
    if (a.kind === 'patrol') overtake.advance(a, ds);

    if (next && a.v < 0.15 && Math.abs(next.s - a.s) < 0.7) {
      a.state = 'dwell'; a.dwell = next.dwell; a.dwellT = 0; a.stop = next; a.v = 0; a.acc = 0;
      return;
    }
    if (leg.loop && a.s >= leg.track.len) { a.s -= leg.track.len; junctions.onLoopWrap(a); return; }
    // §172 parkir staf dan §173 perubahan arah R2 memakai titik akhir yang presisi.
    if (a.s >= leg.track.len - (atretStop ? 0 : stopTolerance)) {
      if (leg.park) { a.state = 'park'; a.v = 0; a.status = 'Parkir'; return; }
      if (leg.final) { release(a); return; }
      if (a.v < 0.2) {
        a.state = 'dwell'; a.dwell = leg.endDwell ?? 1.5; a.dwellT = 0; a.v = 0;
        a.stop = leg.endKind ? { kind: leg.endKind, label: leg.endLabel, done: false } : { kind: 'gear', label: leg.endLabel, done: false };
        a.legEndPending = true;
      }
    }
  }

  function release(a) {
    slots.release(a);
    if (a.claim && hopperClaim.get(a.claim) === a) hopperClaim.delete(a.claim);
    a.active = false;
    a.veh.holder.visible = false;
    a.veh.busy = false;
    junctions.forget(a);
    if (a.bay) bayBusy.delete(a.bay);
    if (a.door) doorBusy.delete(a.door);
    const i = agents.indexOf(a);
    if (i >= 0) agents.splice(i, 1);
  }

  function updateStatus(a) {
    const leg = a.legs[a.li];
    if (a.state === 'park') { a.status = 'Parkir'; return; }
    if (a.state === 'dwell') { a.status = a.slotWait ? `Tunggu slot ${SLOT_AREAS[a.proc].label} · di ${a.stop?.wId ?? 'timbang'}` : (a.stop?.label ?? 'Berhenti'); return; }
    const next = leg.stops.find((st) => !st.done && st.s >= a.s - 0.6);
    if (a.v < 0.4 && (a.blockedBy || (next && next.s - a.s < 50))) {
      a.status = `Antre · ${next ? next.label : 'kendaraan di depan'}`;
      return;
    }
    a.status = leg.label;
  }

  return { stepAgent, stepTarp, release, updateStatus, inBay };
}
