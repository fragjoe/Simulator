// Kemunculan agen lalu lintas (dipisah dari lalu-lintas.js, §170): kendaraan dari kolam, lintasan ber-cache, titik henti
//   (gerbang, timbang, layanan R1–R6, kantong X-198), patroli & staf. Status bersama berubah-ubah lewat S (rng, mode, simTime, …).
import {
  PATROL_PTS, PATROL_PTS_NOAPRON, STAFF_ROUTES, TRUCK_LANE_PICK, W_LANE_INFO, SH_ATRET_BAYS, GATE_STOP_Z_IN,
  buildAtretSegments, laneifyRoute, navLaneZones,
} from './jaringan-lajur.js';
import { bakeTrack, poseAt, nearestS, bakeSpeedProfile } from './pengemudi.js';
import { createVehicle } from './kendaraan-profil.js';
import { DESTINATIONS } from './peta-jalan.js';
import { planTrip, planAtret, shedZone, laneOkFor, NO_APRON_DEST } from './navigasi.js';
import { buildPassMap } from './menyalip.js';
import { SLOT_AREAS } from './slot-tujuan.js';
import { zoneLimit, PROCEDURE_WEIGHTS, PROC_LABEL, SHED_DOORS, BU_EDGE, H_POINTS, RP_POINTS, RP_WAIT_X, HOLD_NOSE } from './lalu-lintas-aturan.js';

export function createSpawner({ S, parent, cargoType, agents, pool, trackCache, bayBusy, doorBusy, slots, onEvent }) {
  // ---------- Kendaraan & lintasan ----------
  function takeVehicle(type, pvPreset) {
    const free = pool[type].find((v) => !v.busy && (!pvPreset || v.pvPreset === pvPreset));
    if (free) { free.busy = true; return free; }
    const v = createVehicle(type, S.rng, { cargoType, pvPreset });
    v.pvPreset = pvPreset;
    v.busy = true;
    parent.add(v.holder);
    pool[type].push(v);
    return v;
  }

  function bakeCached(key, pts, prof, opt, kind = 'truck') {
    const k = `${key}|${prof.label}|${opt?.reverse ? 'R' : 'F'}`;
    if (!trackCache.has(k)) {
      const tr = bakeTrack(pts, prof, opt);
      bakeSpeedProfile(tr, prof, (x, z) => zoneLimit(x, z, kind));
      trackCache.set(k, tr);
    }
    return trackCache.get(k);
  }

  // Titik henti: "tengah kendaraan di titik" → s acuan = sNear + (rearX − tengah)
  function centerStop(track, prof, x, z, from = 0) {
    const n = nearestS(track, x, z, { from });
    const center = prof.kind === 'artic' ? (prof.front + prof.kingpinX - prof.trailerTail) / 2 : (prof.front + prof.rear) / 2;
    return { s: Math.max(0, n.s + (prof.rearX - center)), dist: n.dist };
  }

  function gateStop(track, prof) {
    const lead = prof.front - prof.rearX;
    for (let i = 0; i < track.n; i++) {
      if (track.z[i] >= GATE_STOP_Z_IN) return Math.max(0, i * 0.5 - lead - 0.4);
    }
    return null;
  }

  function wStops(track, prof, isFull) {
    const out = [];
    for (const w of W_LANE_INFO) {
      const c = centerStop(track, prof, w.x, w.z);
      if (c.dist < 1.6) out.push({ s: c.s, dwell: 8, kind: 'weigh', label: `Timbang ${w.id}`, wId: w.id, full: isFull });
    }
    return out;
  }

  // ---------- Spawn truk ----------
  function pickWeighted(weights) {
    const entries = Object.entries(weights).filter(([, w]) => w > 0);
    const total = entries.reduce((a, [, w]) => a + w, 0);
    let r = S.rng() * total;
    for (const [k, w] of entries) { r -= w; if (r <= 0) return k; }
    return entries[entries.length - 1][0];
  }

  function spawnClear() {
    return !agents.some((a) => a.active && a.pose && a.pose.z < -196 && a.pose.x < -16 && a.pose.x > -33);
  }
  // Timbang masuk: truk gandeng selalu W_in (Z-152: lurus ≥ 16 m setelah pulau gerbang, uji sapuan); lainnya ke antrean
  //   yang lebih pendek (R3 ekspor condong W_in_2 = lajur sampling GP)
  function pickWIn(type, proc) {
    if (type === 'hopper') return 'inQueue';
    // §169: truk yang menunggu slot di atas timbangan menahan lajurnya → truk lain ke lajur sebelah; R1/R3 rigid saat area
    //   hampir penuh → W_in_2 (bisa masuk kantong X-198 alih-alih menunggu di timbangan)
    const deckWait = (k) => agents.some((b) => b.active && b.slotWait && b.wIn === k);
    if (deckWait('inQueue') !== deckWait('inSouth')) return deckWait('inQueue') ? 'inSouth' : 'inQueue';
    if (slots.tight(proc)) return 'inSouth';
    const n = (k) => agents.filter((a) => a.active && a.wIn === k && !a.legs[0].stops.some((st) => st.kind === 'weigh' && st.done)).length;
    const d = n('inQueue') - n('inSouth');
    if (Math.abs(d) >= 2) return d > 0 ? 'inSouth' : 'inQueue';
    return S.rng() < (proc === 'R3' ? 0.7 : 0.5) ? 'inSouth' : 'inQueue';
  }
  const setCargo = (a, v) => { a.cargo = v; a.veh.asset.set('cargoLevel', v); a.veh.asset.set('cargoLoad', v / 0.85); };

  function spawnTruck() {
    let proc = pickWeighted(PROCEDURE_WEIGHTS[S.mode]);
    let bay = null;
    let door = null;
    if (proc === 'R2') {
      const free = SH_ATRET_BAYS.filter((b) => !bayBusy.get(b.id));
      if (!free.length) proc = 'R4';
      else bay = free[Math.floor(S.rng() * free.length) % free.length];
    }
    if (proc === 'R6') {
      const free = SHED_DOORS.filter((d) => !doorBusy.get(d.id));
      if (!free.length) proc = 'R4';
      else door = free[Math.floor(S.rng() * free.length) % free.length];
    }
    // Truk gandeng 40 ft hanya rute curah utama R1/R3 (jalan pendek ke gudang & SH terlalu sempit untuk trailer — uji sapuan)
    const type = proc === 'R6' ? 'flatbed' : ((proc === 'R1' || proc === 'R3') && S.rng() < 0.65 ? 'hopper' : 'tipper');
    // §169 slot area hampir penuh → truk rigid lewat W_in_2 (bisa menunggu di kantong X-198). Truk gandeng tetap W_in & menunggu
    //   di atas timbangan (uji banding: mengubah gandeng → rigid menurunkan tonase muat — muatan rigid 16,5 t vs 24,6 t)
    const wIn = type === 'tipper' && (proc === 'R1' || proc === 'R3') && !slots.wouldFit(proc, 12) ? 'inSouth' : pickWIn(type, proc);
    const veh = takeVehicle(type);
    const prof = veh.prof;
    const legs = [];
    let holdAlt = null;
    let noApron = null;
    const fullAtStart = proc === 'R3' || ((proc === 'R4' || proc === 'R6') && S.rng() < 0.5);
    const wantFull = proc !== 'R3' && !fullAtStart;

    if (proc === 'R2') {
      bayBusy.set(bay.id, true);
      const exitZ = Math.max(bay.z + 10.5, Math.min(bay.z + 16, -56)); // = buildAtretSegments
      const seg = buildAtretSegments(bay, { spawn: true, nav: planAtret({ wIn, pullPastZ: bay.pullPastZ, exitZ }) });
      const tA = bakeCached(`R2A-${bay.id}-${wIn}`, seg.segApproach, prof, { exactEnd: true });
      const tR = bakeCached(`R2R-${bay.id}`, seg.segReverse, prof, { reverse: true, exactEnd: true });
      const tE = bakeCached(`R2E-${bay.id}`, seg.segExit, prof);
      const stopsA = [];
      const g = gateStop(tA, prof);
      if (g !== null) stopsA.push({ s: g, dwell: 5, kind: 'gate', label: 'Palang gerbang GH' });
      stopsA.push(...wStops(tA, prof, false));
      legs.push({ track: tA, stops: stopsA, endDwell: 1.6, endLabel: 'Ganti gigi mundur', label: `Menuju ${bay.id}` });
      legs.push({ track: tR, stops: [], endDwell: 40, endLabel: `Muat di ${bay.id}`, endKind: 'load', label: `ATRET mundur ke ${bay.id}`, bay: bay.id });
      legs.push({ track: tE, stops: wStops(tE, prof, true), label: 'Menuju gerbang keluar', final: true });
    } else {
      const artic = prof.kind === 'artic';
      const dest = { R1: 'apron', R3: 'rpLane', R4: BU_EDGE, R6: door ? door.edge : null }[proc];
      const trip = planTrip({ wIn, dest });
      const zones = proc === 'R6' ? [shedZone(dest)] : navLaneZones(proc, { artic });
      const tr = bakeCached(`${proc}-${wIn}-${dest}-${artic ? 'A' : 'R'}`, laneifyRoute(trip.center, { extraZones: zones, swingWide: artic, laneOk: TRUCK_LANE_PICK ? laneOkFor(trip.edges) : null }), prof);
      const stops = [];
      const g = gateStop(tr, prof);
      if (g !== null) stops.push({ s: g, dwell: 5, kind: 'gate', label: 'Palang gerbang GH' });
      const ws = wStops(tr, prof, false);
      let work = null;
      // R1/R3: titik layanan berderet (checker) — pilihan awal ditarik sekali (rng/hAlt tetap), dipakai juga lintasan kantong
      const pick0 = proc === 'R1' ? H_POINTS[S.hAlt++ % 2] : (proc === 'R3' ? RP_POINTS[Math.floor(S.rng() * 2) % 2] : null);
      const workAt = (t) => {
        if (proc === 'R1') {
          // dua hopper berderet di satu lajur → hopper tujuan ditentukan "checker" saat truk mendekat (alts), awalnya bergantian
          const alts = H_POINTS.map((h) => ({ hid: h.id, s: centerStop(t, prof, h.x, h.z).s }));
          return { s: alts.find((x) => x.hid === pick0.id).s, dwell: 45, kind: 'load', label: `Muat di bawah ${pick0.id}`, hopper: true, hid: pick0.id, alts, slotWork: true };
        }
        // §164: dua lubang RP berderet → lubang ditentukan checker saat truk mendekat (terjauh yang kosong dulu)
        const alts = RP_POINTS.map((r) => ({ hid: r.id, s: centerStop(t, prof, r.x, r.z).s }));
        // §169 garis tunggu sebelum kotak jRpIn: belum dapat lubang kosong → tunggu di sini (jalan RP 1 lajur: truk ke RP2
        //   tertahan truk di RP1 dengan badan di kotak jRpIn — cek-lalin muat s7)
        let iE = 0; while (iE < t.n - 1 && !(t.x[iE] > RP_WAIT_X && t.z[iE] < -128 && t.z[iE] > -140)) iE++;
        const waitS = iE * 0.5 - (prof.front - prof.rearX);
        return { s: alts.find((x) => x.hid === pick0.id).s, dwell: 35, kind: 'unload', label: `Bongkar di ${pick0.id}`, hid: pick0.id, alts, slotWork: true, waitS };
      };
      if (proc === 'R1' || proc === 'R3') {
        work = workAt(tr);
        // §169 lintasan kantong X-198 (truk rigid dari W_in_2): dipakai bila slot penuh saat timbang masuk selesai
        if (wIn === 'inSouth' && !artic) {
          const tripH = planTrip({ wIn, dest, hold: true });
          const trH = bakeCached(`${proc}-${wIn}-${dest}-HOLD`, laneifyRoute(tripH.center, { extraZones: zones, laneOk: TRUCK_LANE_PICK ? laneOkFor(tripH.edges) : null }), prof);
          const stH = [];
          const gH = gateStop(trH, prof);
          if (gH !== null) stH.push({ s: gH, dwell: 5, kind: 'gate', label: 'Palang gerbang GH' });
          const sW = Math.max(0, ...wStops(trH, prof, false).filter((w) => w.wId !== 'W_out').map((w) => w.s));
          // titik tunggu: moncong 2,6 m sebelum kotak e134 di lajur Z-134 jalan putar (menghadap +X)
          const sHold = nearestS(trH, HOLD_NOSE[0], HOLD_NOSE[1], { from: sW + 20 }).s - (prof.front - prof.rearX);
          stH.push({ s: sHold, dwell: 1, kind: 'hold', hold: true, label: `Kantong antrean X-198 · tunggu slot ${SLOT_AREAS[proc].label}` });
          stH.push(workAt(trH), ...wStops(trH, prof, false));
          stH.sort((p, q) => p.s - q.s);
          holdAlt = { track: trH, stops: stH };
        }
        // §171 lintasan pengganti tanpa apron (lewat Z-46) bila muat hopper dibatalkan; dipakai agen selama truk belum
        //   melewati titik pisah sebelum simpang e46 (lalu-lintas-agen.js cancelReroute)
        if (proc === 'R1') {
          const alt = (hold) => {
            const t = planTrip({ wIn, dest: NO_APRON_DEST, hold });
            if (!t) return null;
            const trN = bakeCached(`R1-${wIn}-Z46-${artic ? 'A' : 'R'}${hold ? '-H' : ''}`, laneifyRoute(t.center, { extraZones: zones, swingWide: artic, laneOk: TRUCK_LANE_PICK ? laneOkFor(t.edges) : null }), prof);
            const st = [];
            const gN = gateStop(trN, prof);
            if (gN !== null) st.push({ s: gN, dwell: 5, kind: 'gate', label: 'Palang gerbang GH' });
            st.push(...wStops(trN, prof, false));
            st.sort((p, q) => p.s - q.s);
            return { track: trN, stops: st };
          };
          noApron = [alt(false), holdAlt ? alt(true) : null].filter(Boolean);
        }
      } else if (proc === 'R4') {
        // teluk di luar lajur (jalan tetap bebas untuk kendaraan lain)
        const bu = DESTINATIONS.find((d) => d.id === 'BU');
        const c = centerStop(tr, prof, bu.x, bu.z);
        work = { s: c.s, dwell: 35, kind: wantFull ? 'load' : 'unload', label: bu.label };
      } else if (proc === 'R6') {
        doorBusy.set(door.id, true);
        const c = centerStop(tr, prof, door.x, door.z);
        work = { s: c.s, dwell: 40, kind: wantFull ? 'load' : 'unload', label: `${wantFull ? 'Muat' : 'Bongkar'} di dalam ${door.label.replace(' (dalam gudang)', '')}` };
      }
      if (work) stops.push(work);
      stops.push(...ws); // angka timbangan mengikuti isi muatan saat itu (tara / bruto)
      stops.sort((a, b) => a.s - b.s);
      legs.push({ track: tr, stops, label: PROC_LABEL[proc], final: true });
    }
    const a = makeAgent(veh, legs, { proc, kind: 'truck', label: `T-${String(++S.agentSeq).padStart(2, '0')}` });
    a.holdAlt = holdAlt;
    a.noApron = noApron;
    a.wIn = wIn;
    a.bay = bay?.id ?? null;
    a.door = door?.id ?? null;
    a.shed = door ? door.edge.replace(/^shed_(WH[LS]).*$/, '$1') : null;
    setCargo(a, fullAtStart ? 0.85 : 0);
    veh.asset.set('tarpOpen', a.cargo > 0 ? 0 : 0.85);
    a.tarp = { from: a.cargo > 0 ? 0 : 0.85, to: a.cargo > 0 ? 0 : 0.85, cur: a.cargo > 0 ? 0 : 0.85, p: 1 };
    if (veh.asset.joints.hopperGate) veh.asset.set('hopperGate', 0);
    if (veh.asset.joints.tipAngle) veh.asset.set('tipAngle', 0);
    agents.push(a);
    onEvent({ type: 'spawn', text: `${a.label} datang · ${PROC_LABEL[proc]}` });
  }

  function makeAgent(veh, legs, meta) {
    for (const leg of legs) for (const st of leg.stops) st.done = false;
    const a = {
      ...meta, id: ++S.uidSeq, veh, legs, li: 0, s: 0, v: 0, odo: 0, state: 'drive', dwell: 0, dwellT: 0, stop: null,
      active: true, pose: {}, body: [], blockedBy: null, born: S.simTime, status: legs[0].label, acc: 0, ps: 0, pli: 0, podo: 0,
    };
    poseAt(legs[0].track, 0, a.pose); // pose langsung terisi → spawnClear() melihat agen yang baru muncul
    return a;
  }

  // ---------- Patroli & staf ----------
  function spawnPatrols() {
    const veh0 = takeVehicle('pickup', 'Pikap Patroli ISPS / K3 (4×4)');
    const track = bakeCached('patrol', PATROL_PTS, veh0.prof, undefined, 'patrol');
    track.passMap ??= buildPassMap(track); // §167 ruas sah menyalip
    S.patrolTracks = [track, bakeCached('patrolNoApron', PATROL_PTS_NOAPRON, veh0.prof, undefined, 'patrol')];
    S.patrolTracks[1].passMap ??= buildPassMap(S.patrolTracks[1]);
    const veh1 = takeVehicle('pickup', 'Pikap Patroli ISPS / K3 (4×4)');
    [veh0, veh1].forEach((veh, i) => {
      const a = makeAgent(veh, [{ track, stops: [], label: 'Patroli keliling', loop: true }], { kind: 'patrol', label: `PATROLI-${i + 1}` });
      a.s = i === 0 ? 0 : track.len * 0.5;
      agents.push(a);
    });
  }

  const staffPending = [];
  function scheduleStaff() {
    staffPending.length = 0;
    for (const r of STAFF_ROUTES) staffPending.push({ ...r, at: 3 + r.t0 });
  }
  function spawnStaff(r) {
    const veh = takeVehicle('suv', r.preset);
    const track = bakeCached(`staff-${r.id}`, r.pts, veh.prof, { exactEnd: true }, 'staff'); // §171 berhenti tepat di titik akhir
    const stops = [];
    const g = gateStop(track, veh.prof);
    if (g !== null) stops.push({ s: g, dwell: 3, kind: 'gate', label: 'Palang gerbang GH' });
    // §171 parkir mundur (OB Control): maju lewat petak → ganti gigi → mundur ke petak (moncong menghadap jalan)
    const legs = r.rev
      ? [{ track, stops, label: `Menuju ${r.dest}`, endDwell: 1.2, endLabel: 'Ganti gigi mundur' },
        { track: bakeCached(`staff-${r.id}-R`, r.rev, veh.prof, { reverse: true, exactEnd: true }, 'staff'), stops: [], label: `Parkir mundur · ${r.dest}`, final: true, park: true }]
      : [{ track, stops, label: `Menuju ${r.dest}`, final: true, park: true }];
    const a = makeAgent(veh, legs, { kind: 'staff', label: r.id });
    agents.push(a);
  }

  return { takeVehicle, setCargo, spawnClear, spawnTruck, spawnPatrols, scheduleStaff, spawnStaff, staffPending };
}
