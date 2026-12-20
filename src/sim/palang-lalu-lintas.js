// Palang lalu lintas (dipecah dari lalu-lintas.js, §162): palang gerbang GH per lajur (hanya lajur yang dipakai membuka),
//   palang & angka jembatan timbang (khusus truk), palang pos jaga parkir staf. Gerak halus smoothstep ±2,4 dtk.
import * as THREE from 'three';
import { STAFF_BARRIERS, GATE_IN_LANE, GATE_OUT_LANE } from './jaringan-lajur.js';

// Gerak palang halus pelan–cepat–pelan: fase u 0..1 (±2,4 dtk penuh) → sudut = maks · smoothstep(u)
const easeBar = (st, key, want, dt, max = 88, dur = 2.4) => {
  st[key] = Math.max(0, Math.min(1, (st[key] ?? 0) + (want ? dt : -dt) / dur));
  const u = st[key];
  return max * u * u * (3 - 2 * u);
};

// wState = keadaan lajur timbang bersama (penghuni & angka timbang diisi lalu-lintas.js)
export function createBarriers({ assets, agents, wState }) {
  const staffBarrierState = STAFF_BARRIERS.map((b) => ({ ...b, angle: 0 }));
  const bar = {}; // fase palang (easeBar)
  let gateOpenT = 0;
  let ghLanes = null; // palang gerbang per lajur: { in: [{name, x}], out: [...] }
  function initGhLanes(asset) {
    if (ghLanes || !asset) return;
    ghLanes = { in: [], out: [] };
    const b = new THREE.Box3(); const c = new THREE.Vector3();
    asset.root.updateMatrixWorld(true);
    for (const side of ['in', 'out']) {
      for (let i = 1; asset.joints[`${side}BarrierLane${i}`]; i++) {
        const j = asset.joints[`${side}BarrierLane${i}`];
        b.setFromObject(j.obj); b.getCenter(c);
        ghLanes[side].push({ name: `${side}BarrierLane${i}`, x: c.x });
      }
    }
  }
  function updateBarriers(dt) {
    const asset = assets.GH_main;
    gateOpenT = Math.max(0, gateOpenT - dt);
    const outWanted = agents.some((a) => a.active && a.pose.x > -18 && a.pose.x < -3 && a.pose.z < -168 && a.pose.z > -200 && a.legs[a.li]?.final);
    if (asset) {
      initGhLanes(asset);
      let inA = 0; let outA = 0;
      if (ghLanes.in.length) {
        // hanya lajur yang dipakai kendaraan (lajur masuk/keluar tengah) yang membuka; lajur kosong tetap tertutup 👤 §160
        const near = (list, x) => list.reduce((m, l) => (Math.abs(l.x - x) < Math.abs(m.x - x) ? l : m), list[0]);
        const li = near(ghLanes.in, GATE_IN_LANE); const lo = near(ghLanes.out, GATE_OUT_LANE);
        for (const l of ghLanes.in) { const v = easeBar(bar, l.name, l === li && gateOpenT > 0, dt); asset.set(l.name, v); if (l === li) inA = v; }
        for (const l of ghLanes.out) { const v = easeBar(bar, l.name, l === lo && outWanted, dt); asset.set(l.name, v); if (l === lo) outA = v; }
      } else {
        inA = easeBar(bar, 'ghIn', gateOpenT > 0, dt); outA = easeBar(bar, 'ghOut', outWanted, dt);
        asset.set('inBarrier', inA); asset.set('outBarrier', outA);
      }
      asset.set('inLight', inA > 60 ? 1 : 0);
      asset.set('outLight', outA > 60 ? 1 : 0);
    }
    // Palang & angka jembatan timbang (khusus truk; mobil kecil lewat lajur bebas di sampingnya)
    for (const ws of wState) {
      const asset2 = assets[ws.id];
      const occ = ws.occupant && ws.occupant.active && ws.occupant.state === 'dwell' && ws.occupant.stop?.wId === ws.id ? ws.occupant : null;
      if (!occ) ws.occupant = null;
      const near = agents.some((a) => a.active && a.legs[a.li]?.stops.some((st) => st.wId === ws.id && !st.done && st.s - a.s < 30 && st.s - a.s > 2));
      const leaving = agents.some((a) => a.active && a.legs[a.li]?.stops.some((st) => st.wId === ws.id && st.done) && Math.hypot(a.pose.x - ws.x, a.pose.z - ws.z) < 26);
      ws.entry = easeBar(bar, `${ws.id}:in`, near && !occ, dt, 90);
      ws.exit = easeBar(bar, `${ws.id}:out`, leaving || Boolean(occ && occ.dwellT > occ.dwell * 0.7), dt, 90);
      if (!occ) ws.reading = Math.max(0, ws.reading - 30 * dt);
      if (asset2?.joints?.entryBarrier) {
        asset2.set('entryBarrier', ws.entry);
        asset2.set('exitBarrier', ws.exit);
        asset2.set('entryLight', ws.entry > 60 ? 1 : 0);
        asset2.set('exitLight', ws.exit > 60 ? 1 : 0);
        asset2.set('weightReading', ws.reading);
      }
    }
    // Palang pos jaga parkir (dibuka saat mobil staf yang belum parkir mendekat)
    for (const b of staffBarrierState) {
      const want = agents.some((a) => a.active && a.kind === 'staff' && a.state !== 'park' && Math.hypot(a.pose.x - b.x, a.pose.z - b.z) < b.r);
      b.angle = easeBar(bar, `staff:${b.id}`, want, dt, 86);
      const asset3 = assets[b.id];
      if (asset3?.joints?.barrierAngle) asset3.set('barrierAngle', b.angle);
    }
  }

  return { update: updateBarriers, openGate(t) { gateOpenT = Math.max(gateOpenT, t); } };
}
