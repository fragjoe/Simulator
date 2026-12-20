// Lapis SUASANA: lalu lintas truk, patroli & mobil staf di Dunia 3D.
// - Kedatangan truk acak TAPI ber-seed (mulberry32) → deterministik, "Acak ulang" = ganti seed.
// - Prosedur kunjungan R1–R6 (alasan truk datang) dengan bobot per mode (suasana / bongkar / muat).
// - Titik layanan (gerbang, W, hopper, SH, RP, gudang) berkapasitas 1 → antrean terbentuk sendiri.
// - Jarak antar-kendaraan: model IDM (Intelligent Driver Model) + deteksi badan kendaraan di depan.
// - §164: rute dari peta jalan (navigasi.js, rute terpendek lewat timbang) + pesan simpang (simpang.js, dilarang berhenti
//   di simpang). Gudang tembus: truk flatbed masuk pintu selatan, bongkar/muat di dalam, keluar pintu utara.
import { createRng } from '../core/rng.js';
import {
  PATROL_PTS, PATROL_PTS_NOAPRON, PATROL_SWITCH_Z, STAFF_ROUTES, TRUCK_LANE_PICK, W_LANE_INFO, SH_ATRET_BAYS, GATE_STOP_Z_IN, MAP_EDGE_Z,
  buildAtretSegments, laneifyRoute, navLaneZones,
} from './jaringan-lajur.js';
import { bakeTrack, poseAt, nearestS, bakeSpeedProfile, speedCapAt } from './pengemudi.js';
import { createVehicle, applyPose, bodyPolyline } from './kendaraan-profil.js';
import { STOP_S0, inBox, createConflictRules } from './lalu-lintas-konflik.js';
import { createBarriers } from './palang-lalu-lintas.js';
import { DESTINATIONS, SHEDS, shedLift } from './peta-jalan.js';
import { planTrip, planAtret, shedZone, laneOkFor } from './navigasi.js';
import { createJunctions } from './simpang.js';
import { buildPassMap, createOvertake } from './menyalip.js';
import { createSlots, SLOT_AREAS } from './slot-tujuan.js';

const STEP = 1 / 20;                   // langkah simulasi tetap (detik)
const IDM_T = 2.0;                     // ❓ jarak waktu aman (dtk)
const KMH = 1 / 3.6;
// Zona apron (👤 §160): saat alat berat (MHC / eco-hopper) berpindah, mulut apron ditutup — kendaraan menunggu di luar,
//   alat baru jalan setelah zona kosong. [x0, x1, z0, z1]
export const APRON_ZONE = [-215, 112, -36, 2];
const inApron = (x, z, m = 0) => x > APRON_ZONE[0] - m && x < APRON_ZONE[1] + m && z > APRON_ZONE[2] - m && z < APRON_ZONE[3] + m;

// Batas kecepatan zona (📐 rambu dunia "MAX 10" di lajur timbang; ❓ sisanya asumsi aturan pelabuhan)
function zoneLimit(x, z, kind) {
  // plasa gerbang GH + akses luar
  if (x > -36 && x < 2 && z < -140) return 15 * KMH;
  // dek & ramp jembatan timbang (hanya kendaraan yang menimbang tepat di atas W)
  for (const w of W_LANE_INFO) if (Math.abs(x - w.x) < 26 && Math.abs(z - w.z) < 2.2) return 10 * KMH;
  // lajur bebas di samping antrean timbang (patroli/staf menyalip pelan)
  if (kind !== 'truck' && ((Math.abs(z + 152) < 6 && x < -30 && x > -142) || (Math.abs(z + 166) < 6 && x < -30 && x > -142))) return 20 * KMH;
  // polisi tidur karet di trunk X≈146,7 (👤 dekorasi 2J)
  if (Math.abs(x - 146.7) < 7 && z < -129 && z > -139) return 10 * KMH;
  // apron dermaga (alat berat & pejalan kerja)
  if (z > -38) return 20 * KMH;
  // jalan RP (lubang grating)
  if (Math.abs(z + 126) < 3 && x > 160 && x < 240) return 10 * KMH;
  // teluk bongkar-muat gudang + lantai/ramp gudang tembus (§164)
  if ((z > -104 && z < -90 && x > 10 && x < 90) || (z > -108 && z < -94 && x > -145 && x < -75)) return 10 * KMH;
  if (shedLift(x, z) > 0) return 10 * KMH;
  return Infinity;
}

// Bobot prosedur per mode (❓ asumsi, tiap mode total 100) — sama dengan panel Rencana Blueprint
export const PROCEDURE_WEIGHTS = {
  suasana: { R1: 0, R2: 25, R3: 15, R4: 30, R6: 30 },
  bongkar: { R1: 60, R2: 30, R3: 0, R4: 10, R6: 0 },
  muat:    { R1: 0, R2: 0, R3: 70, R4: 15, R6: 15 },
};
export const DENSITY = {
  Sepi:   { interval: 40, maxTrucks: 4 },
  Normal: { interval: 18, maxTrucks: 8 },
  Ramai:  { interval: 9,  maxTrucks: 16 },
};
const PROC_LABEL = {
  R1: 'Bongkar kapal via Eco-Hopper', R2: 'Ambil curah silo SH (atret)', R3: 'Antar curah ekspor ke RP',
  R4: 'Gudang Timur & Bagging', R6: 'Gudang Transit tembus (barang panjang)',
};
// ❓ berat tara/bruto (sama dengan komentar weighbridge)
const WEIGHT = {
  hopper: { empty: 14.0, full: 38.6, cargo: 24.6 }, tipper: { empty: 10.0, full: 26.5, cargo: 16.5 },
  flatbed: { empty: 12.5, full: 32.5, cargo: 20.0 }, // ❓ FT rigid 6×4 + palet/jumbo bag
};
const SHED_DOORS = DESTINATIONS.filter((d) => d.kind === 'shedDoor');
const BU_EDGE = DESTINATIONS.find((d) => d.id === 'BU').edge;
const SHED_ASSET = { WHL: 'WH_transit_wide', WHS: 'WH_transit' };
const H_POINTS = [{ id: 'H1', x: 25, z: -8 }, { id: 'H2', x: -5, z: -8 }];
const RP_POINTS = [{ id: 'RP1', x: 178, z: -126 }, { id: 'RP2', x: 220, z: -126 }];
const RP_WAIT_X = 144.0; // §169 moncong truk RP menunggu lubang di x 144 (2 m sebelum kotak jRpIn x 146)
const HOLD_NOSE = [-159.0, -131.85]; // §169 moncong truk di titik tunggu kantong X-198 (lajur kanan Z-134, 2,6 m sebelum kotak e134)

export function createTraffic({ parent, assets, cargoType = 'Gandum', seed = 7, baseY, groundAt, onEvent = () => {} }) {
  let rng = createRng(seed);
  let enabled = false;
  let mode = 'suasana';
  let density = 'Normal';
  let rateBoost = 1;
  let simTime = 0;
  let acc = 0;
  let nextArrival = 4;
  let agentSeq = 0;
  let uidSeq = 0; // id unik semua agen (tie-break saling tunggu; dulu staf/patroli berbagi id → macet di titik muncul)
  let tons = 0;
  let hAlt = 0;
  const equipPassLog = []; // jejak truk tertahan alat > 30 dtk (uji)
  const overtakeLog = []; // §167 jejak patroli menyalip (uji)
  const holdLog = [];     // §169 jejak truk masuk kantong X-198 (uji)
  const hopperClaim = new Map(); // hid → truk yang ditugaskan checker (dilepas saat selesai muat / keluar)
  const agents = [];
  const pool = { hopper: [], tipper: [], flatbed: [], pickup: [], suv: [] };
  const doorBusy = new Map(); // pintu gudang tembus → truk (slot, dilepas saat badan keluar pintu utara)
  const shedDoorVal = {};     // nilai joint doorOpen tiap gudang saat lalu lintas aktif (animasi buka/tutup)
  const trackCache = new Map();
  const bayBusy = new Map();
  const wState = W_LANE_INFO.map((w) => ({ id: w.id, x: w.x, z: w.z, entry: 0, exit: 0, occupant: null, reading: 0 }));
  let obstacleSource = () => ({ list: [], closed: false, zones: [] });
  // zona = deretan titik lintasan alat + jari-jari tapak; cx/cz/ext = pusat & sebaran kasar (saring cepat)
  const zoneDist = (zn, x, z) => { let b = Infinity; for (const [px, pz] of zn.pts) { const d = Math.hypot(px - x, pz - z); if (d < b) b = d; } return b; };
  const nearZone = (zn, body, m) => body.some(([x, z]) => zoneDist(zn, x, z) < zn.r + m);
  const STATIC_HIDE = ['T_1', 'T_2', 'T_3', 'T_4', 'T_5', 'T_6', 'T_7', 'T_8', 'T_9', 'FT_2'];

  // ---------- Kendaraan & lintasan ----------
  function takeVehicle(type, pvPreset) {
    const free = pool[type].find((v) => !v.busy && (!pvPreset || v.pvPreset === pvPreset));
    if (free) { free.busy = true; return free; }
    const v = createVehicle(type, rng, { cargoType, pvPreset });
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
    let r = rng() * total;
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
    return rng() < (proc === 'R3' ? 0.7 : 0.5) ? 'inSouth' : 'inQueue';
  }
  const setCargo = (a, v) => { a.cargo = v; a.veh.asset.set('cargoLevel', v); a.veh.asset.set('cargoLoad', v / 0.85); };

  function spawnTruck() {
    let proc = pickWeighted(PROCEDURE_WEIGHTS[mode]);
    let bay = null;
    let door = null;
    if (proc === 'R2') {
      const free = SH_ATRET_BAYS.filter((b) => !bayBusy.get(b.id));
      if (!free.length) proc = 'R4';
      else bay = free[Math.floor(rng() * free.length) % free.length];
    }
    if (proc === 'R6') {
      const free = SHED_DOORS.filter((d) => !doorBusy.get(d.id));
      if (!free.length) proc = 'R4';
      else door = free[Math.floor(rng() * free.length) % free.length];
    }
    // Truk gandeng 40 ft hanya rute curah utama R1/R3 (jalan pendek ke gudang & SH terlalu sempit untuk trailer — uji sapuan)
    const type = proc === 'R6' ? 'flatbed' : ((proc === 'R1' || proc === 'R3') && rng() < 0.65 ? 'hopper' : 'tipper');
    // §169 slot area hampir penuh → truk rigid lewat W_in_2 (bisa menunggu di kantong X-198). Truk gandeng tetap W_in & menunggu
    //   di atas timbangan (uji banding: mengubah gandeng → rigid menurunkan tonase muat — muatan rigid 16,5 t vs 24,6 t)
    const wIn = type === 'tipper' && (proc === 'R1' || proc === 'R3') && !slots.wouldFit(proc, 12) ? 'inSouth' : pickWIn(type, proc);
    const veh = takeVehicle(type);
    const prof = veh.prof;
    const legs = [];
    let holdAlt = null;
    const fullAtStart = proc === 'R3' || ((proc === 'R4' || proc === 'R6') && rng() < 0.5);
    const wantFull = proc !== 'R3' && !fullAtStart;

    if (proc === 'R2') {
      bayBusy.set(bay.id, true);
      const exitZ = Math.max(bay.z + 10.5, Math.min(bay.z + 16, -56)); // = buildAtretSegments
      const seg = buildAtretSegments(bay, { spawn: true, nav: planAtret({ wIn, pullPastZ: bay.pullPastZ, exitZ }) });
      const tA = bakeCached(`R2A-${bay.id}-${wIn}`, seg.segApproach, prof);
      const tR = bakeCached(`R2R-${bay.id}`, seg.segReverse, prof, { reverse: true });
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
      const pick0 = proc === 'R1' ? H_POINTS[hAlt++ % 2] : (proc === 'R3' ? RP_POINTS[Math.floor(rng() * 2) % 2] : null);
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
    const a = makeAgent(veh, legs, { proc, kind: 'truck', label: `T-${String(++agentSeq).padStart(2, '0')}` });
    a.holdAlt = holdAlt;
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
      ...meta, id: ++uidSeq, veh, legs, li: 0, s: 0, v: 0, odo: 0, state: 'drive', dwell: 0, dwellT: 0, stop: null,
      active: true, pose: {}, body: [], blockedBy: null, born: simTime, status: legs[0].label, acc: 0, ps: 0, pli: 0, podo: 0,
    };
    poseAt(legs[0].track, 0, a.pose); // pose langsung terisi → spawnClear() melihat agen yang baru muncul
    return a;
  }

  // ---------- Patroli & staf ----------
  function spawnPatrols() {
    const veh0 = takeVehicle('pickup', 'Pikap Patroli ISPS / K3 (4×4)');
    const track = bakeCached('patrol', PATROL_PTS, veh0.prof, undefined, 'patrol');
    track.passMap ??= buildPassMap(track); // §167 ruas sah menyalip
    patrolTracks = [track, bakeCached('patrolNoApron', PATROL_PTS_NOAPRON, veh0.prof, undefined, 'patrol')];
    patrolTracks[1].passMap ??= buildPassMap(patrolTracks[1]);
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
    const track = bakeCached(`staff-${r.id}`, r.pts, veh.prof, undefined, 'staff');
    const stops = [];
    const g = gateStop(track, veh.prof);
    if (g !== null) stops.push({ s: g, dwell: 3, kind: 'gate', label: 'Palang gerbang GH' });
    const a = makeAgent(veh, [{ track, stops, label: `Menuju ${r.dest}`, final: true, park: true }], { kind: 'staff', label: r.id });
    agents.push(a);
  }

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
      if (!st.hopper) setCargo(a, Math.max(a.cargo, 0.85 * Math.min(1, k * 1.15))); // eco-hopper: isi dari tuangan capit (loadTruck)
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
      tons += (WEIGHT[a.veh.type] || WEIGHT.tipper).cargo;
      // teluk SH tetap dipesan sampai badan truk benar-benar keluar (👤 §162: truk antre timbang masih berdiri di teluk)
    } else if (st.kind === 'unload') {
      setTarp(a, 0.85);
      if (asset.joints.hopperGate) asset.set('hopperGate', 0);
      if (asset.joints.tipAngle) asset.set('tipAngle', 0);
      tons += (WEIGHT[a.veh.type] || WEIGHT.tipper).cargo;
    }
  }

  // ---------- Langkah simulasi ----------
  const probe = { x: 0, z: 0 };
  // aturan konflik (lalu-lintas-konflik.js) & palang (palang-lalu-lintas.js)
  const { leaderGap } = createConflictRules({ agents, probe, obstacles: () => obstacleSource() });
  const junctions = createJunctions({ agents });
  const overtake = createOvertake({ agents, obstacles: () => obstacleSource(), log: overtakeLog });
  const slots = createSlots({ agents });
  let patrolTracks = null;
  // §169 tiap putaran patroli memilih lewat apron (Z-8) atau Z-46 di Koridor X-152; ganti hanya bila posisi sama (≤ 5 cm) & tidak
  //   memegang pesanan simpang (indeks rantai beda antar-lintasan)
  function patrolRoute(a, leg) {
    if (!patrolTracks || a.lapPick === a.jLap + ':' + leg.track.len || a.pose.x > -140 || a.pose.z < PATROL_SWITCH_Z[0] || a.pose.z > PATROL_SWITCH_Z[1]) return;
    if (a.jHeld?.size) return;
    const want = patrolTracks[slots.load('R1') > 0 ? 1 : 0];
    a.lapPick = a.jLap + ':' + want.len;
    if (want === leg.track) return;
    poseAt(leg.track, a.s, swP); poseAt(want, a.s, swQ);
    if (Math.hypot(swP.x - swQ.x, swP.z - swQ.z) > 0.05) return; // lintasan X-152 kedua (Z-46 bersama) — posisi s beda, abaikan
    leg.track = want;
  }
  const barriers = createBarriers({ assets, agents, wState });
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
    holdLog.push([a.label, a.proc, Math.round(simTime)]);
    return true;
  }
  function stepAgent(a, dt) {
    const leg = a.legs[a.li];
    const prof = a.veh.prof;
    if (a.state === 'park') return;
    if (a.state === 'dwell') {
      junctions.tick(a);
      a.dwellT += dt;
      // §169 titik tunggu kantong X-198: jalan begitu slot area tujuan didapat
      if (a.stop?.hold) { if (slots.tryGrant(a, simTime)) slots.leaveHold(a); else a.dwellT = 0; }
      // §169 timbang masuk selesai → pesan slot; penuh → kantong X-198 (lintasan alternatif) atau tunggu di atas timbangan
      if (a.stop?.kind === 'weigh' && a.stop.wId !== 'W_out' && a.dwellT >= a.dwell && slots.need(a) && !a.holding && !slots.tryGrant(a, simTime)) {
        if (!(a.holdAlt && slots.holdFits(a) && switchToHold(a))) { a.dwellT = a.dwell - 1e-3; a.slotWait = true; a.status = `Tunggu slot ${SLOT_AREAS[a.proc].label} · di ${a.stop.wId}`; return; }
      }
      // kapal sudah pergi (bukan mode bongkar): truk di bawah hopper tidak menunggu muatan lagi
      // di bawah eco-hopper: menunggu sampai penuh dari tuangan capit (truk siap sebelum capit bekerja, 👤 §161);
      // kapal sudah pergi (bukan mode bongkar) → tidak menunggu muatan lagi; batas aman 5 menit
      if (a.stop?.hopper) {
        a.hopWait = (a.hopWait || 0) + dt;
        if (mode !== 'bongkar' || a.cargo >= 0.84 || a.hopWait > 300) a.dwellT = Math.max(a.dwellT, a.dwell);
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
    if (mode !== 'bongkar') for (const st of leg.stops) if (st.hopper && !st.done) { st.done = true; slots.release(a); if (a.claim && hopperClaim.get(a.claim) === a) { hopperClaim.delete(a.claim); a.claim = null; } }
    // §169 slot didapat sebelum tiba di titik tunggu kantong → titik tunggu dilewati
    if (a.holding) { const hs = leg.stops.find((st) => st.hold && !st.done); if (hs && slots.tryGrant(a, simTime)) { slots.leaveHold(a); hs.done = true; } }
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
    if (!leg.final && !leg.loop) gStop = Math.min(gStop, leg.track.len - a.s + STOP_S0);
    if (leg.park) gStop = Math.min(gStop, leg.track.len - a.s + STOP_S0);
    // §165: aturan "abaikan alat 8 dtk" dihapus (truk menembus alat). Tertahan alat > 30 dtk hanya dicatat untuk uji.
    a.equipStall = (a.blockedByEquip && a.v < 0.2) ? (a.equipStall || 0) + dt : 0;
    if (a.equipStall > 30 && !a.equipLogged) { a.equipLogged = true; equipPassLog.push([a.label, a.blockedByEquip, Math.round(a.pose.x), Math.round(a.pose.z), +simTime.toFixed(1)]); }
    if (!a.blockedByEquip) a.equipLogged = false;
    const L = leaderGap(a, leg);
    a.blockedBy = L.gap < 8 ? L.who : null;
    // pesan simpang (§164): berhenti di garis simpang bila belum boleh masuk (bersilang / urut datang / tak ada ruang keluar)
    const jStop = junctions.step(a, leg, L, simTime);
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
    a.s += ds;
    a.odo += ds;
    if (a.kind === 'patrol') overtake.advance(a, ds);

    if (next && a.v < 0.15 && Math.abs(next.s - a.s) < 0.7) {
      a.state = 'dwell'; a.dwell = next.dwell; a.dwellT = 0; a.stop = next; a.v = 0; a.acc = 0;
      return;
    }
    if (leg.loop && a.s >= leg.track.len) { a.s -= leg.track.len; junctions.onLoopWrap(a); return; }
    if (a.s >= leg.track.len - 0.3) {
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
    simTime += dt;
    // kedatangan truk
    const dens = DENSITY[density] || DENSITY.Normal;
    nextArrival -= dt * rateBoost;
    const trucks = agents.filter((a) => a.kind === 'truck').length;
    if (nextArrival <= 0) {
      if (trucks < Math.round(dens.maxTrucks * Math.min(2, rateBoost)) && spawnClear()) {
        spawnTruck();
        nextArrival = dens.interval * (0.5 + rng());
      } else nextArrival = 2;
    }
    for (let i = staffPending.length - 1; i >= 0; i--) {
      if (simTime >= staffPending[i].at && spawnClear()) { spawnStaff(staffPending[i]); staffPending.splice(i, 1); break; }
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
    rng = createRng(seed);
    simTime = 0;
    acc = 0;
    nextArrival = 3;
    agentSeq = 0;
    tons = 0;
    hAlt = 0; hopperClaim.clear(); slots.reset();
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
    get mode() { return mode; },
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
    setMode(m) { if (PROCEDURE_WEIGHTS[m]) mode = m; },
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
        equipPass: equipPassLog.slice(-10), equipPassN: equipPassLog.length, overtakes: overtakeLog.slice(-10), overtakeN: overtakeLog.length, slots: slots.stats(), holdSwitch: holdLog.slice(-10), holdSwitchN: holdLog.length,
        time: simTime,
        trucks: trucks.length,
        queue: trucks.filter((a) => a.state === 'drive' && a.v < 0.3).length,
        servicing: trucks.filter((a) => a.state === 'dwell').length,
        patrols: agents.filter((a) => a.kind === 'patrol').length,
        staff: agents.filter((a) => a.kind === 'staff').length,
        tons,
        mode,
        density,
      };
    },
    dispose() {
      for (const list of Object.values(pool)) for (const v of list) { parent.remove(v.holder); v.asset.dispose?.(); }
      setStaticVisible(true);
    },
  };
}
