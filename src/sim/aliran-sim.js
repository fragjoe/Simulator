// Aliran biji di Dunia (§202): mengarahkan ujung tiap aliran ke permukaan yang benar-benar ada di bawahnya
//   (tumpukan di palka, sirip hopper, bak truk, tanah), membuka katup eco-hopper & silo corong saat ada truk,
//   lalu menjalankan semua aliran. Isi bak truk naik HANYA selama aliran sudah menyentuh bak.
import * as THREE from 'three';
import { clamp01 } from './siklus-grab.js';

const HOPPERS = { H1: 'H1_hopper', H2: 'H2_hopper' };
const FILL_RATE = 0.1;   // ❓ isi bak per detik simulasi: 1 capit (0,52) habis ±5 detik
const FALL_LAG = 0.12;   // isi yang masih lewat setelah katup mulai menutup (±1,2 dtk × FILL_RATE)
const IN_HOPPER = 0.8;   // ❓ detik biji melewati corong sebelum katup membuka
const GATE_DEG = 42;     // katup clamshell terbuka penuh (sendi 0..45°)
const GATE_TIME = 0.7;   // ❓ detik katup membuka / menutup penuh

export function createGrainFlow({ world, traffic, yGround }) {
  const A = world.assets;
  const machines = ['L_loader', 'G_mhc', 'G2_mhc', ...Object.values(HOPPERS), 'SH1', 'SH2', 'SH3', 'SH4'].map((k) => A[k]).filter((a) => a?.grainStreams);
  const ships = ['SHIP_main', 'SHIP_load'].map((k) => A[k]).filter(Boolean);
  const p = new THREE.Vector3(); const q = new THREE.Vector3();
  const at = (stream) => stream.group.getWorldPosition(p);

  // Tumpukan palka tepat di bawah titik w; null bila w tidak di atas palka kapal curah
  function holdSurface(w) {
    for (const s of ships) {
      if (!s.root.visible || !s.cargoVolume) continue;
      let best = null; let bd = 9; // ❓ setengah panjang palka terbesar ±9 m
      for (const [n, sock] of Object.entries(s.sockets)) {
        const m = /^hold_(\d+)$/.exec(n); if (!m) continue;
        sock.getWorldPosition(q);
        const d = Math.hypot(q.x - w.x, q.z - w.z);
        if (d < bd) { bd = d; best = +m[1]; }
      }
      const vol = best && s.cargoVolume(best);
      if (vol) return vol.surfaceAt(w);
    }
    return null;
  }
  function flapUnder(w) {
    for (const k of Object.values(HOPPERS)) {
      const h = A[k]; if (!h) continue;
      h.sockets.intakeMouth.getWorldPosition(q);
      if (Math.hypot(q.x - w.x, q.z - w.z) < 4) return h.root.position.y + h.flapY;
    }
    return null;
  }
  // Tumpukan di bak truk di bawah titik w (gandengan punya dua ruang: pilih yang terdekat)
  function truckSurface(agent, w) {
    let best = null; let bd = Infinity;
    for (const v of agent.veh.asset.cargoVolumes) {
      v.mesh.getWorldPosition(q);
      const d = Math.hypot(q.x - w.x, q.z - w.z);
      if (d < bd) { bd = d; best = v; }
    }
    return best.surfaceAt(w);
  }

  for (const k of ['G_mhc', 'G2_mhc']) A[k]?.setGrainFloor?.((digY) => { const w = at(A[k].grainStreams[0]); return digY ?? flapUnder(w) ?? holdSurface(w) ?? yGround; });
  if (A.L_loader) A.L_loader.grainStreams[0].set({ floor: () => holdSurface(at(A.L_loader.grainStreams[0])) ?? yGround });

  // ---------- Eco-hopper → truk ----------
  const jobs = new Map(); // id hopper → { truck, left, wait, gate }
  function hopperDump(hid, amount) {
    const truck = traffic.hopperTruck(hid); const H = A[HOPPERS[hid]];
    if (!truck || !H) return;
    const old = jobs.get(hid);
    if (old?.truck === truck) { old.left = Math.min(old.left + amount, 0.85 - truck.cargo); return; } // tuangan berikut sebelum hopper habis
    if (old) { traffic.fillTruck(old.truck, old.left); old.truck.hopperPour = false; } // truk sudah berganti
    truck.hopperPour = true; // truk menunggu sampai aliran habis (lalu-lintas-agen.js)
    jobs.set(hid, { truck, left: Math.min(amount, 0.85 - truck.cargo), wait: IN_HOPPER, gate: 0 });
    const s = H.grainStreams[0];
    s?.set({ floor: () => truckSurface(truck, at(s)) });
  }
  function stepHopper(hid, job, dt) {
    const H = A[HOPPERS[hid]]; const s = H.grainStreams[0]; const { truck } = job;
    if (!truck.active) job.left = 0;
    if ((job.wait -= dt) > 0) return;
    job.gate = clamp01(job.gate + (job.left > FALL_LAG ? dt : -dt) / GATE_TIME);
    H.set('dischargeGate', GATE_DEG * job.gate);
    if (job.left > 0 && s.state.landed) {
      const add = Math.min(job.left, FILL_RATE * dt);
      job.left -= add;
      traffic.fillTruck(truck, add);
    }
    if (job.gate > 0 || s.state.active) return;
    if (job.left > 0) traffic.fillTruck(truck, job.left);
    truck.hopperPour = false;
    jobs.delete(hid);
  }

  // ---------- Silo corong SH1..SH4 → truk atret ----------
  const siloGate = new Map();
  function stepSilos(dt) {
    for (const a of traffic.agents) {
      if (!a.bay || !A[a.bay] || siloGate.has(a.bay)) continue;
      if (a.active && a.state === 'dwell' && a.stop?.kind === 'load') siloGate.set(a.bay, { truck: a, v: 0 });
    }
    for (const [id, g] of siloGate) {
      const silo = A[id]; const s = silo.grainStreams[0]; const { truck } = g;
      // bak penuh pada 87% waktu layanan (actionProgress) → gerbang menutup sedikit sebelumnya
      const open = truck.active && truck.state === 'dwell' && truck.stop?.kind === 'load' && truck.dwellT / truck.dwell < 0.84;
      if (g.v === 0) s.set({ floor: () => truckSurface(truck, at(s)) });
      g.v = clamp01(g.v + (open ? dt : -dt) / GATE_TIME);
      silo.set('dischargeGate', g.v);
      if (!open && g.v === 0 && !s.state.active) siloGate.delete(id);
    }
  }

  return {
    hopperDump,
    pouring: (hid) => jobs.has(hid),
    /** dt = waktu simulasi, dtView = waktu layar (butiran tidak ikut dipercepat) */
    update(dt, dtView) {
      if (!(dt > 0)) return;
      for (const [hid, job] of jobs) stepHopper(hid, job, dt);
      stepSilos(dt);
      for (const m of machines) for (const s of m.grainStreams) s.step(dt, dtView);
      for (const a of traffic.agents) for (const s of a.veh.asset.grainStreams ?? []) s.step(dt, dtView);
    },
  };
}
