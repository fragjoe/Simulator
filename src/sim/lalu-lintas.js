// Lapis SUASANA: lalu lintas truk, patroli & mobil staf di Dunia 3D.
// - Kedatangan truk acak TAPI ber-seed (mulberry32) → deterministik, "Acak ulang" = ganti seed.
// - Prosedur kunjungan R1–R6 (alasan truk datang) dengan bobot per mode (suasana / bongkar / muat).
// - Titik layanan (gerbang, W, hopper, SH, RP, gudang) berkapasitas 1 → antrean terbentuk sendiri.
// - Jarak antar-kendaraan: model IDM (Intelligent Driver Model) + deteksi badan kendaraan di depan.
// - §164: rute dari peta jalan (navigasi.js, rute terpendek lewat timbang) + pesan simpang (simpang.js, dilarang berhenti
//   di simpang). Gudang tembus: truk flatbed masuk pintu selatan, bongkar/muat di dalam, keluar pintu utara.
// - §170: dipecah — tabel aturan (lalu-lintas-aturan.js), kemunculan agen (lalu-lintas-spawn.js), langkah agen (lalu-lintas-agen.js).
import { createRng } from '../core/rng.js';
import { W_LANE_INFO, MAP_EDGE_Z } from './jaringan-lajur.js';
import { poseAt } from './pengemudi.js';
import { applyPose, bodyPolyline } from './kendaraan-profil.js';
import { createConflictRules } from './lalu-lintas-konflik.js';
import { createBarriers } from './palang-lalu-lintas.js';
import { SHEDS } from './peta-jalan.js';
import { createJunctions } from './simpang.js';
import { createOvertake } from './menyalip.js';
import { createSlots } from './slot-tujuan.js';
import { STEP, APRON_ZONE, inApron, PROCEDURE_WEIGHTS, DENSITY, PROC_LABEL, WEIGHT, SHED_ASSET } from './lalu-lintas-aturan.js';
import { createSpawner } from './lalu-lintas-spawn.js';
import { createAgentStep, nearZone } from './lalu-lintas-agen.js';

export { APRON_ZONE, PROCEDURE_WEIGHTS, DENSITY };

export function createTraffic({ parent, assets, cargoType = 'Gandum', seed = 7, baseY, groundAt, onEvent = () => {} }) {
  // status bersama yang berubah (dipakai modul spawn & agen)
  const S = { rng: createRng(seed), mode: 'suasana', simTime: 0, agentSeq: 0, uidSeq: 0, hAlt: 0, tons: 0, patrolTracks: null };
  let enabled = false;
  let density = 'Normal';
  let rateBoost = 1;
  let acc = 0;
  let nextArrival = 4;
  const equipPassLog = []; // jejak truk tertahan alat > 30 dtk (uji)
  const overtakeLog = []; // §167 jejak patroli menyalip (uji)
  const holdLog = [];     // §169 jejak truk masuk kantong X-198 (uji)
  const cancelLog = [];   // §171 jejak truk R1 dialihkan ke Z-46 saat muat hopper dibatalkan (uji)
  const hopperClaim = new Map(); // hid → truk yang ditugaskan checker (dilepas saat selesai muat / keluar)
  const agents = [];
  const pool = { hopper: [], tipper: [], flatbed: [], pickup: [], suv: [] };
  const doorBusy = new Map(); // pintu gudang tembus → truk (slot, dilepas saat badan keluar pintu utara)
  const shedDoorVal = {};     // nilai joint doorOpen tiap gudang saat lalu lintas aktif (animasi buka/tutup)
  const trackCache = new Map();
  const bayBusy = new Map();
  const wState = W_LANE_INFO.map((w) => ({ id: w.id, x: w.x, z: w.z, entry: 0, exit: 0, occupant: null, reading: 0 }));
  let obstacleSource = () => ({ list: [], closed: false, zones: [] });
  const STATIC_HIDE = ['T_1', 'T_2', 'T_3', 'T_4', 'T_5', 'T_6', 'T_7', 'T_8', 'T_9', 'FT_2'];

  const probe = { x: 0, z: 0 };
  // aturan konflik (lalu-lintas-konflik.js) & palang (palang-lalu-lintas.js)
  const obstacles = () => obstacleSource();
  const { leaderGap } = createConflictRules({ agents, probe, obstacles });
  const junctions = createJunctions({ agents });
  const overtake = createOvertake({ agents, obstacles, log: overtakeLog });
  const slots = createSlots({ agents });
  const barriers = createBarriers({ assets, agents, wState });
  const { setCargo, spawnClear, spawnTruck, spawnPatrols, scheduleStaff, spawnStaff, staffPending } =
    createSpawner({ S, parent, cargoType, agents, pool, trackCache, bayBusy, doorBusy, slots, onEvent });
  const { stepAgent, stepTarp, release, updateStatus, inBay } = createAgentStep({
    S, agents, wState, hopperClaim, bayBusy, doorBusy, slots, junctions, overtake, leaderGap, probe, barriers, obstacles, setCargo, holdLog, cancelLog, equipPassLog,
  });

  // Tampilan: interpolasi antara 2 langkah tetap (alpha = sisa akumulator / STEP) → gerak mulus di 60+ fps
  const rpose = {};
  function syncVisuals(alpha = 1) {
    for (const a of agents) {
      const leg = a.legs[a.li];
      if (!leg) continue;
      let s = a.s;
      let odo = a.odo;
      if (a.pli === a.li && alpha < 1) {
        let ds = a.s - a.ps;
        if (leg.loop && ds < 0) ds += leg.track.len;
        if (ds >= 0 && ds < 5) { s = a.ps + ds * alpha; odo = a.podo + (a.odo - a.podo) * alpha; }
      }
      if (leg.loop) s = ((s % leg.track.len) + leg.track.len) % leg.track.len;
      poseAt(leg.track, Math.min(s, leg.track.len), rpose);
      if (a.lat || a.plat) overtake.shiftPose(rpose, (a.plat ?? 0) + ((a.lat ?? 0) - (a.plat ?? 0)) * alpha, a.latSlope);
      a.veh.holder.visible = rpose.z > MAP_EDGE_Z;
      applyPose(a.veh, rpose, odo, baseY(rpose.x, rpose.z), groundAt);
    }
  }

  // Pintu kargo gudang tembus (joint doorOpen, semua pintu satu gudang bergerak bersama): buka penuh saat truk tembus
  //   ≤ 40 m dari pintu / di dalam / belum lewat dinding utara; tutup saat kosong. ❓ laju 0,25/dtk (4 dtk buka penuh)
  function updateShedDoors(dt) {
    for (const sh of SHEDS) {
      const asset = assets[SHED_ASSET[sh.id]];
      if (!asset?.joints?.doorOpen) continue;
      if (shedDoorVal[sh.id] === undefined) shedDoorVal[sh.id] = asset.get?.('doorOpen') ?? 0;
      const want = agents.some((a) => a.active && a.shed === sh.id && a.door
        && a.pose.x > sh.cx - sh.lenX / 2 - 40 && a.pose.x < sh.cx + sh.lenX / 2 + 40 && a.pose.z > sh.zS - 40) ? 1 : 0;
      const v = shedDoorVal[sh.id];
      const nv = want > v ? Math.min(want, v + 0.25 * dt) : Math.max(want, v - 0.25 * dt);
      if (nv !== v) { shedDoorVal[sh.id] = nv; asset.set('doorOpen', nv); }
    }
  }

  function step(dt) {
    S.simTime += dt;
    // kedatangan truk
    const dens = DENSITY[density] || DENSITY.Normal;
    nextArrival -= dt * rateBoost;
    const trucks = agents.filter((a) => a.kind === 'truck').length;
    if (nextArrival <= 0) {
      if (trucks < Math.round(dens.maxTrucks * Math.min(2, rateBoost)) && spawnClear()) {
        spawnTruck();
        nextArrival = dens.interval * (0.5 + S.rng());
      } else nextArrival = 2;
    }
    for (let i = staffPending.length - 1; i >= 0; i--) {
      if (S.simTime >= staffPending[i].at && spawnClear()) { spawnStaff(staffPending[i]); staffPending.splice(i, 1); break; }
    }
    for (const a of agents) { a.ps = a.s; a.pli = a.li; a.podo = a.odo; a.plat = a.lat; }
    for (const a of agents) stepTarp(a, dt);
    // §165: antrean yang ekornya masih di dalam koridor alat → kendaraan di depannya tidak boleh berhenti di tepi koridor
    //   (lintasan alat berkelok memotong lajur 2×: T-27 berhenti di tepi, T-30 di belakangnya tertahan di dalam koridor,
    //   alat menunggu T-30 → saling tunggu yang dulu "diselesaikan" dengan alat/truk menembus setelah 8–20 dtk)
    const zns = obstacleSource().zones;
    for (const a of agents) a.zoneTail = zns.length > 0 && a.active && a.body.length > 0 && zns.some((zn) => nearZone(zn, a.body, a.veh.prof.halfW));
    if (zns.length) for (let k = 0; k < 12; k++) {
      let ch = false;
      for (const b of agents) if (b.zoneTail && b.blockedBy && !b.blockedBy.zoneTail) { b.blockedBy.zoneTail = true; ch = true; }
      if (!ch) break;
    }
    for (const a of [...agents]) stepAgent(a, dt);
    for (const a of agents) {
      const leg = a.legs[a.li];
      if (!leg) continue;
      poseAt(leg.track, Math.min(a.s, leg.track.len), a.pose);
      if (a.lat) overtake.shiftPose(a.pose, a.lat, a.latSlope);
      bodyPolyline(a.veh, a.pose, a.body);
      if (a.bay && leg.final && !inBay(a.bay, a.body)) { bayBusy.delete(a.bay); a.bay = null; }
      // pintu gudang tembus dilepas setelah seluruh badan lewat dinding utara (+1 m)
      if (a.door) { const sh = SHEDS.find((q) => q.id === a.shed); if (a.body.every(([, z]) => z > sh.zN + 1)) { doorBusy.delete(a.door); a.door = null; } }
    }
    barriers.update(dt);
    updateShedDoors(dt);
  }

  const SHED_DOOR_DEFAULT = {};
  function setStaticVisible(v) {
    for (const k of STATIC_HIDE) if (assets[k]) assets[k].root.visible = v;
    // pintu gudang: simpan bukaan bawaan dunia saat lalu lintas aktif, kembalikan saat mati
    for (const sh of SHEDS) {
      const asset = assets[SHED_ASSET[sh.id]];
      if (!asset?.joints?.doorOpen) continue;
      if (!v) { SHED_DOOR_DEFAULT[sh.id] ??= asset.get?.('doorOpen') ?? asset.joints.doorOpen.value; shedDoorVal[sh.id] = SHED_DOOR_DEFAULT[sh.id]; } else if (SHED_DOOR_DEFAULT[sh.id] !== undefined) asset.set('doorOpen', SHED_DOOR_DEFAULT[sh.id]);
    }
  }

  function reset() {
    for (const a of [...agents]) release(a);
    S.rng = createRng(seed);
    S.simTime = 0;
    acc = 0;
    nextArrival = 3;
    S.agentSeq = 0;
    S.tons = 0;
    S.hAlt = 0; hopperClaim.clear(); slots.reset();
    bayBusy.clear();
    doorBusy.clear();
    junctions.reset();
    if (enabled) {
      spawnPatrols();
      scheduleStaff();
      // isi awal: beberapa langkah agar jalan tidak kosong saat dibuka
      for (let i = 0; i < 20 * 25; i++) step(STEP);
      syncVisuals();
    }
  }

  return {
    get enabled() { return enabled; },
    get mode() { return S.mode; },
    get density() { return density; },
    get seed() { return seed; },
    get agents() { return agents; },
    setEnabled(v) {
      if (enabled === Boolean(v)) return;
      enabled = Boolean(v);
      setStaticVisible(!enabled);
      reset();
    },
    setDensity(d) { if (DENSITY[d]) density = d; },
    setMode(m) { if (PROCEDURE_WEIGHTS[m]) S.mode = m; },
    setRateBoost(b) { rateBoost = b; },
    setSeed(s) { seed = Math.floor(Number(s)) || 1; reset(); },
    // alat berat → rintangan & penutupan mulut apron (src/sim/alat-sim.js)
    setObstacleSource(fn) { obstacleSource = () => { const o = fn(); return { list: o?.list ?? [], closed: Boolean(o?.closed), zones: o?.zones ?? [] }; }; },
    bodies() { return agents.filter((a) => a.active && a.body.length).map((a) => ({ id: a.id, label: a.label, body: a.body, halfW: a.veh.prof.halfW, v: a.v })); },
    // kendaraan yang sedang ditahan di mulut apron / menunggu alat tidak dihitung (kalau dihitung → saling tunggu selamanya)
    apronBusy() { return agents.some((a) => a.active && a.state !== 'park' && !a.zoneHold && !(a.blockedByEquip && a.v < 0.05) && a.body.length && a.body.some(([x, z]) => inApron(x, z, 1.5))); },
    // ada kendaraan (yang tidak sedang ditahan/menunggu alat) di dalam koridor zona → alat menunggu sebentar
    // truk kosong yang sedang menunggu di bawah hopper hid (untuk MHC: jangan tuang ke hopper tanpa truk)
    truckAt(hid) { return agents.some((a) => a.active && a.state === 'dwell' && a.stop?.hopper && a.stop.hid === hid && a.cargo < 0.84); },
    loadTruck(hid, amt) {
      const a = agents.find((b) => b.active && b.state === 'dwell' && b.stop?.hopper && b.stop.hid === hid && b.cargo < 0.84);
      if (!a) return false;
      setCargo(a, Math.min(0.85, a.cargo + amt));
      return true;
    },
    zoneBusy(zn) { return agents.some((a) => a.active && a.state !== 'park' && !a.zoneHold && a.body.length && nearZone(zn, a.body, a.veh.prof.halfW)); },
    update(dt) {
      if (!enabled) return;
      acc += dt;
      let n = 0;
      while (acc >= STEP && n < 60) { step(STEP); acc -= STEP; n++; }
      if (n >= 60) acc = 0;
      syncVisuals(Math.min(1, acc / STEP));
    },
    pick(object) {
      for (const a of agents) {
        let o = object;
        while (o) { if (o === a.veh.holder) return a; o = o.parent; }
      }
      return null;
    },
    info(a) {
      updateStatus(a);
      const W = WEIGHT[a.veh.type];
      return {
        label: a.label,
        kind: a.kind,
        vehicle: a.veh.prof.label,
        procedure: a.proc ? `${a.proc} · ${PROC_LABEL[a.proc]}` : (a.kind === 'patrol' ? 'Patroli keliling' : 'Mobil staf'),
        status: a.status,
        speedKmh: a.v * 3.6,
        cargoT: W ? (a.cargo / 0.85) * W.cargo : 0,
        steer: a.pose.steer,
        artic: a.pose.artic,
      };
    },
    stats() {
      const trucks = agents.filter((a) => a.kind === 'truck');
      return {
        equipPass: equipPassLog.slice(-10), equipPassN: equipPassLog.length, overtakes: overtakeLog.slice(-10), overtakeN: overtakeLog.length, slots: slots.stats(), holdSwitch: holdLog.slice(-10), holdSwitchN: holdLog.length, cancelN: cancelLog.length,
        time: S.simTime,
        trucks: trucks.length,
        queue: trucks.filter((a) => a.state === 'drive' && a.v < 0.3).length,
        servicing: trucks.filter((a) => a.state === 'dwell').length,
        patrols: agents.filter((a) => a.kind === 'patrol').length,
        staff: agents.filter((a) => a.kind === 'staff').length,
        tons: S.tons,
        mode: S.mode,
        density,
      };
    },
    dispose() {
      for (const list of Object.values(pool)) for (const v of list) { parent.remove(v.holder); v.asset.dispose?.(); }
      setStaticVisible(true);
    },
  };
}
