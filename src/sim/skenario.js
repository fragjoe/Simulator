// Lapis SKENARIO (sutradara): kedatangan kapal → sandar (pandu + 2 tunda + tambat) → bongkar / muat → berangkat.
//   A · Sandar + Bongkar : SHIP_main ke Dermaga Utama, 2× MHC + 2× eco-hopper → truk R1
//   B · Sandar + Muat    : SHIP_load ke Dermaga Barat sisi dalam, truk R3 → RP → conveyor → shiploader L
// Dunia mengalir (👤 §160): dermaga kosong saat suasana; kapal muncul jauh di ujung alur (tertutup kabut) dan pergi
//   sampai ujung alur lagi — tidak ada kapal/alat yang "muncul tiba-tiba". Gerak kapal besar berbasis dorongan
//   (kapal-gerak.js), kapal layanan menghindari lambung, darat, pemecah ombak & sesama kapal layanan.
// Lapis PAMERAN: diam → A → bongkar → berangkat → diam → B → … (loop otomatis untuk presentasi).
// Kompresi waktu: durasi TAMPIL pendek, jam SIMULASI di layar menunjukkan urutan waktu "asli" (❓ asumsi).
import * as THREE from 'three';
import { M } from '../core/materials.js';
import { BERTH } from '../dunia/layout.js';
import { createEquipmentSim } from './alat-sim.js';
import { createShipMotion, minJerkDur, SHIP_LIMITS } from './kapal-gerak.js';
import { PHASES, T_APPROACH, SPAWN_Z, SHIP_BEAM, angDiff, shipPlan, approachAt as refApproachAt, approachSweep as refApproachSweep,
  berthRefAt as refBerthAt, departRefAt as refDepartAt } from './skenario-rencana.js';
import { createServiceBoats, BOAT_SPEC, TOW_LEN } from './kapal-layanan.js';
import { createMooringLine, createTowRope } from './tali-tambat.js';

export { PHASES };

const EXHIBIT_HOLD = 90;   // detik fase 8 di Mode Pameran
const EXHIBIT_IDLE = 60;   // detik suasana antar-skenario
const START_CLOCK = 5 * 60 + 30;

export function createDirector({ world, traffic, onEvent = () => {}, yDeck = 3.5 }) {
  const A = world.assets;
  const equip = createEquipmentSim(world); // alat dermaga & palka: jalan parkir ↔ kerja, setup, siklus grab
  traffic.setObstacleSource?.(() => equip.obstacles());
  equip.setTraffic({ bodies: () => traffic.bodies?.() ?? [], busy: (zn) => Boolean(traffic.enabled && zn && traffic.zoneBusy?.(zn)),
    truckAt: (hid) => !traffic.enabled || Boolean(traffic.truckAt?.(hid)), loadTruck: (hid, amt) => traffic.loadTruck?.(hid, amt) });
  let motion = createShipMotion(); // kapal skenario aktif (kapal 'ekor' yang sedang keluar alur punya model sendiri)
  let pendingStart = null;          // permintaan kapal berikutnya (tombol ditekan saat kapal lain masih bekerja/keluar)
  // tambatan = pose awal kapal dari armada (disembunyikan sampai dipicu)
  const BERTHS = {};
  for (const k of ['SHIP_main', 'SHIP_load']) if (A[k]) BERTHS[k] = { x: A[k].root.position.x, z: A[k].root.position.z, ry: A[k].root.rotation.y };
  let sc = null;
  let plan = null;
  let phaseIdx = -1;
  let phaseT = 0;
  let durs = PHASES.map((p) => p.dur);
  let clock = START_CLOCK;
  let finishReq = false;
  let exhibition = false;
  let exhibitT = 0;
  let nextExhibit = 'A';
  let tugsSent = false;
  let gateDone = false;
  let waitT = 0;
  let tugsOn = false;   // kedua tunda menempel → kapal bisa digeser menyamping/diputar
  let HL = 114.5;       // setengah panjang & lebar lambung kapal aktif (diukur saat mulai)
  let HB = 16.13;
  let tail = null;      // kapal yang masih berlayar keluar alur setelah skenario selesai
  const lines = [];
  const lineGroup = new THREE.Group();
  lineGroup.name = 'sim:taliTambat';
  world.root.add(lineGroup);

  const ship = () => (plan ? A[plan.key] : null);
  const shipPose = () => { const s = ship(); return s ? { x: s.root.position.x, z: s.root.position.z, ry: s.root.rotation.y } : null; };
  function setShip(p) { const s = ship(); if (!s) return; s.root.position.x = p.x; s.root.position.z = p.z; s.root.rotation.y = p.ry; }
  function shipLocalToWorld(local, p = shipPose()) {
    const c = Math.cos(p.ry); const sn = Math.sin(p.ry);
    return { x: p.x + local.x * c + local.z * sn, z: p.z - local.x * sn + local.z * c };
  }
  function measureHull(s) {
    const r = s.root; const sv = [r.position.clone(), r.rotation.y];
    r.position.set(0, 0, 0); r.rotation.y = 0; r.updateMatrixWorld(true);
    const box = new THREE.Box3(); const t = new THREE.Box3();
    r.traverse((o) => { if (o.isMesh) { t.setFromObject(o); if (t.max.y > -30) box.union(t); } });
    r.position.copy(sv[0]); r.rotation.y = sv[1]; r.updateMatrixWorld(true);
    return Math.max(Math.abs(box.min.x), Math.abs(box.max.x));
  }

  // kapal layanan (pandu & tunda) — kapal-layanan.js
  const svc = createServiceBoats({ A, ship, shipPose, shipLocalToWorld });
  const { boats, ctlSync, ctlApply, setHold, routeTo, dispatchTugs, goHome, stepBoat, separateBoats, pushTarget, tugAttached, tugLocalZ, shipPsi } = svc;
  const tows = [boats.HT1, boats.HT2].map(() => createTowRope(lineGroup, M.mooringRope));
  // lintasan acuan kapal besar (skenario-rencana.js) untuk rencana aktif
  const approachAt = (t) => refApproachAt(plan, t);
  const approachSweep = (t0, t1) => refApproachSweep(plan, t0, t1);
  const berthRefAt = (t) => refBerthAt(plan, t);
  const departRefAt = (t) => refDepartAt(plan, t);

  // ---------- Tali tambat (👤 §161: tipis, krem, lewat chock → lilit angka-8 di bitt, mata tali di bollard nyata) ----------
  // lantai tali kendur: dek dermaga (termasuk bibir/cope 0,3 m di depan dinding) di daratan, muka air (MSL 0) di kolam
  const floorAt = (x, z) => ((z < 0.3 && x > -215 && x < 215) || (x > BERTH.westPierMinX - 0.3 && x < BERTH.westPierMaxX + 0.3 && z > 0) ? yDeck : 0);
  function clearLines() {
    for (const l of lines) l.dispose();
    lines.length = 0;
  }
  // urutan kerja nyata: tali depan & tali buritan dulu, lalu spring (❓ urutan tiap kapal bisa beda)
  const LINE_ORDER = ['chock_bow_1', 'chock_stern_1', 'chock_bow_2', 'chock_stern_2'];
  function buildLines() {
    clearLines();
    const s = ship();
    if (!s || !s.sockets?.chock_bow_1) return;
    s.root.updateMatrixWorld(true);
    const pts = A.B_bollards?.points || [];
    const ax = new THREE.Vector3(Math.cos(-s.root.rotation.y), 0, Math.sin(-s.root.rotation.y));
    const used = new Set();
    for (const name of LINE_ORDER) {
      const sock = s.sockets[name];
      if (!sock) continue;
      const a = new THREE.Vector3();
      sock.getWorldPosition(a);
      const sign = name.includes('bow') ? 1 : -1;
      const spread = name.endsWith('_1') ? 22 : -6; // tali depan/buritan menjauh ke ujung, spring ke tengah kapal ❓
      const want = plan.quay({ x: a.x + ax.x * sign * spread, z: a.z + ax.z * sign * spread });
      let best = null; let bd = Infinity;
      for (let i = 0; i < pts.length; i++) {
        if (used.has(i)) continue;
        const d = Math.hypot(pts[i].x - want.x, pts[i].z - want.z);
        if (d < bd) { bd = d; best = i; }
      }
      const bol = best != null && bd < 40 ? pts[best] : { x: want.x, y: yDeck, z: want.z };
      if (best != null && bd < 40) used.add(best);
      lines.push(createMooringLine({ ship: s, name, bollard: bol, floorAt, mat: M.mooringRope, worldParent: lineGroup }));
    }
  }
  // progres tiap tali: berurutan, tiap tali ±11 dtk (ulur → kait bollard → tarik winch)
  function lineProgress(k, i, n) { const w = 0.55; const st = n > 1 ? (i / (n - 1)) * (1 - w) : 0; return Math.max(0, Math.min(1, (k - st) / w)); }
  function setLines(k) { lines.forEach((l, i) => l.update(lineProgress(k, i, lines.length))); }
  // Tali tunda (👤 tersambung sepanjang proses): drum winch → puncak towing staple tunda → chock samping kapal → bollard dek.
  //   Dorong: winch menggulung (tali pendek & tegang) · Tarik: winch mengulur · Selesai: tali dilepas & tergulung penuh
  //   baru tunda pulang. Putaran drum = panjang tali yang keluar ÷ keliling drum.
  const ROPE_SPEED = 1 / 7;            // ❓ ±7 dtk ulur / gulung penuh
  const DRUM_R = 0.5;                  // ❓ jari-jari efektif gulungan winch HT
  const tv0 = new THREE.Vector3(); const tv1 = new THREE.Vector3();
  const tPath = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const tq = new THREE.Quaternion(); const tOut = new THREE.Vector3();
  const towTag = () => (plan.tugSide > 0 ? 's' : 'p');
  function pickTowBitt(b, s, taken) {
    const fl = A[b.key]?.sockets?.bowTowFairlead;
    if (fl) fl.getWorldPosition(tv0); else tv0.set(b.x, 0, b.z);
    let best = -1; let bd = Infinity;
    for (let i = 0; s.sockets[`towBitt_${towTag()}${i}`]; i++) {
      if (taken.has(i)) continue;
      s.sockets[`towBitt_${towTag()}${i}`].getWorldPosition(tv1);
      const d = Math.hypot(tv1.x - tv0.x, tv1.z - tv0.z);
      if (d < bd) { bd = d; best = i; }
    }
    return best;
  }
  function updateTows(dt) {
    const s = ship();
    [boats.HT1, boats.HT2].forEach((b, i) => {
      const attached = Boolean(plan && s && b.mode === 'hold' && b.hold === b.pushFn && !b.returning);
      if (!attached) { b.ropeOn = false; b.ropeRel = false; b.ropeK = 0; tows[i].set(tPath, 0, false); return; }
      if (!b.ropeOn && b.extra < 15) {
        const T = b.pushFn();
        if (Math.hypot(T.x - b.x, T.z - b.z) < 4) {
          const other = i === 0 ? boats.HT2 : boats.HT1;
          const idx = pickTowBitt(b, s, new Set(other.ropeOn ? [other.towIdx] : []));
          if (idx >= 0) { b.ropeOn = true; b.ropeRel = false; b.ropeK = 0; b.towIdx = idx; }
        }
      }
      if (!b.ropeOn) { tows[i].set(tPath, 0, false); return; }
      b.ropeK = Math.max(0, Math.min(1, b.ropeK + (b.ropeRel ? -1 : 1) * ROPE_SPEED * dt));
      const tag = towTag();
      const chock = s.sockets[`towChock_${tag}${b.towIdx}`]; const bitt = s.sockets[`towBitt_${tag}${b.towIdx}`];
      const fl = A[b.key]?.sockets?.bowTowFairlead;
      if (!chock || !bitt || !fl) { b.ropeOn = false; tows[i].set(tPath, 0, false); return; }
      fl.getWorldPosition(tPath[0]); chock.getWorldPosition(tPath[2]); bitt.getWorldPosition(tPath[3]);
      chock.parent.getWorldQuaternion(tq);
      tOut.set(0, 0, plan.tugSide * 0.75).applyQuaternion(tq);
      tPath[1].copy(tPath[2]).add(tOut);
      const slack = b.ropeK < 1;
      const tension = slack ? 0.4 : (b.towing ? Math.min(1, Math.max(0, (Math.hypot(tPath[1].x - tPath[0].x, tPath[1].z - tPath[0].z) - 2) / (TOW_LEN - 2))) : 0.85);
      const e = b.ropeK * b.ropeK * (3 - 2 * b.ropeK);
      const paid = tows[i].set(tPath, e, true, tension, floorAt);
      const drum = (paid / (2 * Math.PI * DRUM_R)) % 1;
      A[b.key]?.set?.('bowWinchDrum', (drum + 1) % 1);
      if (b.ropeRel && b.ropeK <= 0) {
        b.ropeOn = false; b.ropeRel = false; tows[i].set(tPath, 0, false);
        b.extra = 22; b.towing = false; b.returning = true;
        goHome(b, shipLocalToWorld({ x: b.local.x, z: tugLocalZ() + plan.tugSide * 30 }));
      }
    });
  }
  // Pembagian gaya ke tunda: gaya keluar (menjauhi lambung) → tarik dengan tali; ke lambung → dorong menempel
  function allocateTugs() {
    const [F1, F2] = motion.tugLoads(boats.HT1.local.x, boats.HT2.local.x, HL);
    [[boats.HT1, F1], [boats.HT2, F2]].forEach(([b, F]) => {
      if (b.mode !== 'hold' || b.hold !== b.pushFn || b.returning) return;
      const out = F * plan.tugSide; // + = menjauhi lambung
      if (!b.towing && out > 0.006) { b.towing = true; b.extra = TOW_LEN; }
      else if (b.towing && out < 0.0015) { b.towing = false; b.extra = 0; }
    });
  }

  // ---------- Fase ----------
  function enterPhase(i) {
    phaseIdx = i;
    phaseT = 0;
    waitT = 0; gateDone = false;
    const ph = PHASES[i];
    if (ph.n === 1) onEvent({ type: 'phase', text: `Skenario ${sc}: kapal mendekat di alur pelayaran` });
    else onEvent({ type: 'phase', text: `${ph.n}. ${ph.t}` });
    if (ph.n === 1) {
      // kapal pandu berangkat sejak fase 1 → bertemu di alur luar (±z 600) pada t ≈ 105 dtk, lalu menempel sambil melaju
      const PB = boats.PB;
      PB.side = plan.pbSide;
      PB.local = { x: 0, z: plan.pbSide * (HB + BOAT_SPEC.PB.halfBeam + 1.4) };
      const tm = PHASES[0].dur + 5;
      const meet = shipLocalToWorld({ x: 0, z: PB.local.z + plan.pbSide * 26 }, approachAt(tm));
      PB.replans = 0; PB.delay = 4;
      PB.pending = () => routeTo(PB, meet, () => setHold(PB, pushTargetPB), approachSweep(0, tm));
    }
    if (ph.n === 3) {
      const PB = boats.PB;
      goHome(PB, shipLocalToWorld({ x: 10, z: PB.local.z + plan.pbSide * 18 }));
      if (!plan.cancel) equip.dispatch(sc); // alat berangkat dari parkir saat kapal mendekati kolam putar
    }
    if (ph.n === 4) for (const b of [boats.HT1, boats.HT2]) { b.extra = 0; b.refPose = null; if (b.mode !== 'path') setHold(b, pushTarget(b)); }
    if (ph.n === 5 && !plan.cancel) buildLines();
    if (ph.n === 6) {
      tugsOn = false;
      equip.moored(sc); // palka yang dikerjakan dibuka bergantian
      for (const b of [boats.HT1, boats.HT2]) { b.towing = false; if (b.ropeOn) b.ropeRel = true; else b.extra = 22; if (b.mode === 'hold') setHold(b, pushTarget(b)); }
    }
    if (ph.n === 7) world.modules.jaringan.setFlow(plan.flow);
    if (ph.n === 8) {
      traffic.setMode(plan.traffic);
      traffic.setRateBoost(1.8);
      equip.startWork(sc);
      onEvent({ type: 'phase', text: plan.traffic === 'bongkar' ? 'Bongkar berjalan — truk R1 berdatangan' : 'Muat ekspor berjalan — truk R3 bongkar di RP' });
    }
    if (ph.n === 9) {
      finishReq = false;
      traffic.setMode('suasana');
      traffic.setRateBoost(1);
      world.modules.jaringan.setFlow('stop');
      equip.teardown(sc); // kerja berhenti, boom keluar dari atas kapal, palka ditutup, alat pulang ke parkir
      dispatchTugs(0);
    }
  }
  function cancelRun(why) {
    if (!plan || plan.cancel) return;
    plan.cancel = true;
    const n = PHASES[phaseIdx].n;
    if (n <= 5) equip.abort(); // alat yang sudah berangkat pulang lagi ke parkir
    onEvent({ type: 'phase', text: `${why}: ${n <= 5 ? 'kapal tetap sandar dengan aman lalu langsung berangkat' : 'kapal langsung bersiap berangkat'}` });
  }
  const pushTargetPB = () => { const q = shipLocalToWorld(boats.PB.local); return { x: q.x, z: q.z, psi: shipPsi() }; };

  // Tombol kapal kapan pun aman (👤 §161): saat kapal lain masih bekerja atau kapal yang sama masih keluar alur,
  // permintaan dicatat lalu dijalankan otomatis begitu memungkinkan — tidak ada kapal yang hilang/muncul mendadak.
  function start(which) {
    const want = which === 'B' ? 'B' : 'A';
    const key = want === 'A' ? 'SHIP_main' : 'SHIP_load';
    const s = A[key];
    if (!s || !BERTHS[key]) return false;
    if (sc || (tail && tail.ship === s)) {
      pendingStart = want;
      onEvent({ type: 'phase', text: `Permintaan kapal ${want} dicatat — mulai setelah kapal sebelumnya ${sc ? 'selesai & berangkat' : 'keluar alur'}` });
      return 'queued';
    }
    pendingStart = null;
    sc = want;
    plan = shipPlan(sc, BERTHS[key]);
    svc.setPlan(plan);
    HL = plan.hl = measureHull(s);
    HB = SHIP_BEAM[key][world.getSummary().shipClass] ?? SHIP_BEAM[key].Panamax ?? 16.13;
    svc.setHull(HL, HB);
    // durasi manuver dari kemampuan (puncak percepatan min-jerk di bawah batas → kapal tidak tertinggal acuan)
    plan.turnPose = approachAt(T_APPROACH);
    // laju putar puncak ≤ 0,015 rad/s (±0,86°/dtk ❓; putar kolam nyata dibantu tunda ±0,3–0,9°/dtk) → tunda di haluan/buritan tidak terseret menyamping
    const OMEGA_MAX = 0.015; const rotDur = (th) => Math.max(40, minJerkDur(th, SHIP_LIMITS.alphaTug * 0.8), (1.875 * Math.abs(th)) / OMEGA_MAX);
    plan.rotD = rotDur(angDiff(plan.berth.ry, plan.turnPose.ry));
    plan.latD = Math.max(40, minJerkDur(Math.hypot(plan.berth.x - plan.turnPose.x, plan.berth.z - plan.turnPose.z), SHIP_LIMITS.aLatTug * 0.75));
    plan.dLatD = Math.max(40, minJerkDur(Math.hypot(plan.berth.x - plan.p1.x, plan.berth.z - plan.p1.z), SHIP_LIMITS.aLatTug * 0.75));
    const dRot = Math.abs(angDiff(plan.departRy, plan.berth.ry));
    plan.dRotD = dRot < 0.02 ? 0 : rotDur(dRot);
    plan.gateT = 2; plan.lat0 = 20; // fase 9: gerbang (tunda menempel, alat bebas) di 2 dtk → lepas tali 2–19 dtk → kapal digeser
    durs = PHASES.map((p) => p.dur);
    durs[3] = Math.ceil(plan.rotD + plan.latD + 6);
    durs[8] = Math.ceil(plan.lat0 + plan.dLatD + plan.dRotD + 45);
    s.root.visible = true;
    const p0 = approachAt(0);
    setShip(p0);
    motion.sync(p0, plan.v0);
    tugsOn = false;
    for (const b of Object.values(boats)) if (b.home && (!b.mode || b.mode === 'idle')) ctlSync(b);
    equip.begin(sc);
    world.modules.jaringan.setFlow('stop');
    clock = START_CLOCK;
    tugsSent = false; waitT = 0;
    enterPhase(0);
    return true;
  }

  // Ekor keberangkatan: setelah fase 9 selesai kapal tetap melaju sampai ujung alur (tertutup kabut), lalu disembunyikan
  function finishTail() {
    if (!tail) return;
    tail.ship.root.visible = false;
    tail = null;
  }
  function stepTail(dt) {
    if (!tail) return;
    tail.t += dt;
    const savePlan = plan; plan = tail.plan;
    const r = departRefAt(tail.t);
    const m = tail.motion;
    m.setRef(r, dt); m.step(dt, { tugs: false, halfLen: tail.plan.hl });
    const p = m.pose();
    tail.ship.root.position.x = p.x; tail.ship.root.position.z = p.z; tail.ship.root.rotation.y = p.ry;
    plan = savePlan;
    if (r.end && p.z > SPAWN_Z - 20) finishTail();
  }
  // soft = akhir alami (kapal berlayar keluar); paksa = Hentikan / mulai ulang (kapal disembunyikan, alat & kapal
  //   layanan tetap pulang berjalan — tanpa teleport)
  function restore(soft = false) {
    clearLines();
    if (!soft) finishTail();
    const s = ship();
    if (s && soft && plan) { tail = { ship: s, plan, t: phaseT - (plan.lat0 + (plan.gateExtra || 0)), motion }; motion = createShipMotion(); }
    else if (s) s.root.visible = false;
    for (const b of Object.values(boats)) {
      if (!b.home) continue;
      b.pending = null; b.towing = false; b.ropeOn = false; b.ropeRel = false; b.ropeK = 0;
      if (b.mode === 'hold' && b.hold?.isHome) continue;
      if (b.mode && b.mode !== 'idle') goHome(b);
    }
    tows.forEach((t) => t.set(tPath, 0, false));
    if (!soft) equip.abort();
    traffic.setMode('suasana');
    traffic.setRateBoost(1);
    world.modules.jaringan.setFlow('stop');
    sc = null;
    tugsOn = false;
    plan = null;
    svc.setPlan(null);
    phaseIdx = -1;
  }

  function updateBoats(n, k, dt) {
    // tunda berangkat sejak akhir fase 1 → titik tunggu 20 m di luar titik dorong pada pose akhir kapal (fase 3)
    if (n === 1 && k >= 0.55 && !tugsSent) { tugsSent = true; dispatchTugs(20, approachSweep(phaseT + PHASES[0].dur * 0.3)); }
    for (const b of [boats.HT1, boats.HT2]) {
      if (n === 6 && k > 0.35 && b.mode === 'hold' && !b.returning && !b.ropeOn) { b.returning = true; goHome(b, shipLocalToWorld({ x: b.local.x, z: tugLocalZ() + plan.tugSide * 30 })); }
      if (n === 9 && phaseT > plan.lat0 + (plan.gateExtra || 0) + plan.dLatD + plan.dRotD && !b.returning) {
        if (b.ropeOn) b.ropeRel = true; // lepas & gulung tali dulu, tunda pulang setelah tali habis tergulung
        else { b.returning = true; if (b.mode === 'hold') goHome(b, shipLocalToWorld({ x: b.local.x, z: tugLocalZ() + plan.tugSide * 30 })); }
      }
    }
    if (tugsOn) allocateTugs();
  }

  function updateShip(n, dt) {
    if (n >= 1 && n <= 3) {
      let t = phaseT;
      for (let i = 0; i < phaseIdx; i++) t += durs[i];
      motion.setRef(approachAt(t), dt);
      motion.step(dt, { tugs: n === 3 && tugsOn, halfLen: HL });
      setShip(motion.pose());
    } else if (n === 4) {
      motion.setRef(berthRefAt(phaseT), dt);
      motion.step(dt, { tugs: tugsOn, halfLen: HL });
      setShip(motion.pose());
    } else if (n === 5 && !plan.snapped) {
      motion.setRef(plan.berth, dt);
      motion.step(dt, { tugs: true, halfLen: HL });
      setShip(motion.pose());
    } else if (n >= 5 && n <= 8) {
      setShip(plan.berth);
    } else if (n === 9) {
      const t = phaseT - plan.lat0 - (plan.gateExtra || 0);
      motion.setRef(t < 0 ? plan.berth : departRefAt(t), dt);
      motion.step(dt, { tugs: tugsOn, halfLen: HL });
      setShip(motion.pose());
    }
  }

  // Gerbang fase: kondisi yang harus terpenuhi sebelum waktu fase berlanjut (maks tunggu)
  function gate(n, dt) {
    const ph = PHASES[phaseIdx];
    const dur = durs[phaseIdx];
    if (gateDone) return;
    const T1 = boats.HT1; const T2 = boats.HT2;
    if (n === 4) { // kedua tunda menempel sebelum kapal diputar
      if (waitT < 50 && !(tugAttached(T1) && tugAttached(T2))) { phaseT = 0; waitT += dt; } else { gateDone = true; tugsOn = true; }
    } else if (n === 5) { // kapal benar-benar diam menempel fender
      const e = motion.err();
      if (waitT < 70 && !(e.d < 0.03 && e.v < 0.012 && e.a < 0.0008)) { phaseT = 0; waitT += dt; } else { gateDone = true; plan.snapped = true; setShip(plan.berth); motion.sync(plan.berth); }
    } else if (n === 7) { // semua alat siap & palka terbuka
      if (phaseT >= dur && waitT < 220 && !equip.ready(sc)) { phaseT = dur - 1e-3; waitT += dt; } else if (phaseT >= dur) gateDone = true;
    } else if (n === 9) { // palka tertutup, boom keluar dari atas kapal, kedua tunda menempel → baru lepas
      if (phaseT >= plan.gateT) {
        if (waitT < 120 && !(tugAttached(T1) && tugAttached(T2) && equip.shipClear(sc))) { phaseT = plan.gateT; waitT += dt; }
        else { gateDone = true; tugsOn = true; plan.gateExtra = 0; }
      }
    } else gateDone = true;
    void ph;
  }

  function updateInner(dt) {
    equip.update(dt);
    stepTail(dt);
    if (!sc && pendingStart) { const ps = pendingStart; const key = ps === 'A' ? 'SHIP_main' : 'SHIP_load'; if (!tail || tail.ship !== A[key]) start(ps); }
    if (exhibition && !sc && !tail && !pendingStart) {
      exhibitT += dt;
      if (exhibitT >= EXHIBIT_IDLE) { exhibitT = 0; start(nextExhibit); nextExhibit = nextExhibit === 'A' ? 'B' : 'A'; }
    }
    if (!sc) {
      for (const b of Object.values(boats)) stepBoat(b, dt);
      separateBoats();
      for (const b of Object.values(boats)) ctlApply(b);
      return;
    }
    const ph = PHASES[phaseIdx];
    phaseT += dt;
    clock += ph.loop ? dt * 2 : (ph.min / durs[phaseIdx]) * dt; // ❓ fase 8: 1 dtk tampil ≈ 2 menit operasi
    if (ph.loop) {
      if (exhibition && phaseT >= EXHIBIT_HOLD) finishReq = true;
      setShip(plan.berth);
      for (const b of Object.values(boats)) stepBoat(b, dt);
      separateBoats();
      for (const b of Object.values(boats)) ctlApply(b);
      if (finishReq) enterPhase(phaseIdx + 1);
      return;
    }
    gate(ph.n, dt);
    // Truk dipanggil lebih awal (👤 §161): A → begitu kedua eco-hopper siap di posisi kerja (kapal masih bermanuver),
    // B → saat kapal ditambat; jadi truk sudah menunggu di bawah hopper / di RP ketika capit/shiploader mulai.
    if (!plan.cancel && !plan.trucksCalled && ((sc === 'A' && ph.n >= 4 && equip.hoppersReady()) || (sc === 'B' && ph.n >= 5))) {
      plan.trucksCalled = true; traffic.setMode(plan.traffic); traffic.setRateBoost(1.8);
    }
    // dibatalkan / diminta selesai sebelum bongkar-muat: setelah tertambat langsung prosedur berangkat (fase 9)
    if (plan.cancel && (ph.n === 6 || ph.n === 7)) { enterPhase(PHASES.length - 1); return; }
    const k = Math.min(1, phaseT / durs[phaseIdx]);
    if (ph.n === 5) setLines(gateDone ? k : 0);
    else if (ph.n === 9 && lines.length) { // lepas tambat: urutan terbalik, selesai sebelum kapal digeser
      const kr = Math.max(0, Math.min(1, (phaseT - plan.gateT) / (plan.lat0 - plan.gateT - 1)));
      lines.forEach((l, i) => l.update(1 - lineProgress(kr, lines.length - 1 - i, lines.length)));
      if (kr >= 1) clearLines();
    }
    updateShip(ph.n, dt);
    updateBoats(ph.n, k, dt);
    for (const b of Object.values(boats)) stepBoat(b, dt);
    separateBoats();
    for (const b of Object.values(boats)) ctlApply(b);
    updateTows(dt);
    if (k >= 1 && (ph.n !== 7 || gateDone)) {
      if (phaseIdx >= PHASES.length - 1) {
        onEvent({ type: 'phase', text: 'Kapal berlayar keluar alur — kembali ke suasana' });
        restore(true);
        exhibitT = 0;
      } else if (plan.cancel && PHASES[phaseIdx + 1].n === 6) enterPhase(PHASES.length - 1); // batal: tanpa tali/palka/kerja
      else enterPhase(phaseIdx + 1);
    }
  }
  function update(dt) {
    let rest = dt;
    while (rest > 1e-6) { const h = Math.min(0.2, rest); rest -= h; updateInner(h); }
  }

  function fmtClock(m) {
    const mm = Math.floor(m) % (24 * 60);
    return `${String(Math.floor(mm / 60)).padStart(2, '0')}:${String(mm % 60).padStart(2, '0')}`;
  }

  // Bidikan kamera sinematik per fase (target & offset kamera relatif target, R-COORD-01: kamera dari darat -Z)
  function cameraShot(t) {
    const cyc = (arr, per = 14) => arr[Math.floor(t / per) % arr.length];
    if (!sc) {
      if (tail) { const p = tail.ship.root.position; return { target: [p.x, 12, p.z], offset: [110, 75, -170] }; }
      return cyc([
        { target: [-24, 4, -178], offset: [45, 32, -55] },
        { target: [-118, 4, -154], offset: [40, 28, -48] },
        { target: [132, 4, -80], offset: [-55, 40, -60] },
        { target: [10, 4, -8], offset: [-60, 38, -75] },
        { target: [199, 4, -126], offset: [-50, 36, -60] },
      ]);
    }
    const n = PHASES[phaseIdx].n;
    const p = shipPose();
    const sh = (off, y = 12) => ({ target: [p.x, y, p.z], offset: off });
    if (n === 1) return sh([90, 55, -150]);
    if (n === 2) return sh([75, 30, -70]);
    if (n === 3) return sh([-110, 60, -110]);
    if (n === 4) return sh([0, 170, -230]);
    if (n === 5) { const q = shipLocalToWorld({ x: 95, z: -HB }); return { target: [q.x, 8, q.z], offset: plan.key === 'SHIP_main' ? [40, 26, -45] : [45, 26, -30] }; }
    if (n === 6) return sh([-130, 70, -130]);
    if (n === 7 || n === 8) {
      if (plan.key === 'SHIP_main') return cyc([
        { target: [10, 6, -8], offset: [-60, 36, -72] },
        { target: [-118, 4, -154], offset: [40, 28, -48] },
        { target: [-24, 4, -178], offset: [45, 30, -55] },
        { target: [132, 4, -80], offset: [-55, 40, -60] },
      ]);
      return cyc([
        { target: [199, 4, -126], offset: [-50, 36, -60] },
        { target: [213, 12, 163], offset: [-85, 45, -60] },
        { target: [38, 4, -154], offset: [40, 28, -48] },
      ]);
    }
    return sh([110, 75, -170]);
  }

  return {
    start,
    // Selesaikan: saat bongkar/muat → berangkat; sebelum itu → kapal tetap sandar lalu langsung berangkat (tanpa kerja)
    finish() { if (!sc) return; if (PHASES[phaseIdx].loop) finishReq = true; else if (PHASES[phaseIdx].n < 8) cancelRun('Selesaikan'); },
    // Hentikan: tidak ada yang hilang/teleport — kapal bekerja → langsung prosedur berangkat; masih datang → sandar lalu
    //   berangkat lagi; kapal yang sedang keluar alur dibiarkan berlayar. Permintaan kapal yang tertunda dibatalkan.
    stop() {
      pendingStart = null;
      if (!sc) return;
      const n = PHASES[phaseIdx].n;
      if (n === 8) finishReq = true;
      else if (n < 8) cancelRun('Hentikan');
    },
    jumpTo(n) {
      if (!sc) return;
      const i = PHASES.findIndex((p) => p.n === n);
      if (i < 0 || i <= phaseIdx) return;
      // lompat maju: jalankan cepat fase-fase di antaranya agar keadaan konsisten
      let guard = 0;
      while (sc && phaseIdx < i && guard++ < 6000) {
        const ph = PHASES[phaseIdx];
        if (ph.loop) finishReq = true;
        update(ph.loop ? 0.2 : 1);
      }
    },
    setExhibition(v) { exhibition = Boolean(v); exhibitT = EXHIBIT_IDLE * 0.8; },
    get exhibition() { return exhibition; },
    update,
    cameraShot,
    state() {
      const ph = phaseIdx >= 0 ? PHASES[phaseIdx] : null;
      return {
        scenario: sc,
        phase: ph ? ph.n : 0,
        phaseName: ph ? ph.t : (tail ? 'Kapal berlayar keluar alur' : exhibition ? `Mode Pameran: skenario ${nextExhibit} dimulai ±${Math.max(0, Math.ceil(EXHIBIT_IDLE - exhibitT))} dtk` : 'Suasana (tanpa skenario)'),
        k: ph && !ph.loop ? Math.min(1, phaseT / durs[phaseIdx]) : 0,
        clock: fmtClock(clock),
        exhibition,
        sailing: Boolean(tail),
        phases: PHASES.map((p, i) => ({ n: p.n, t: p.t, dur: p.loop ? 70 : durs[i], loop: !!p.loop })),
      };
    },
    _boats: boats, // untuk QC (out/qc/cek-kapal)
    _equip: equip,
    get _motion() { return motion; },
    dispose() {
      if (sc) restore(false);
      clearLines();
      tows.forEach((t) => t.dispose());
      world.root.remove(lineGroup);
    },
  };
}
