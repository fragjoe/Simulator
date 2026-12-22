// Simulasi Dunia: lapis Suasana (lalu lintas) + lapis Skenario/Pameran (sutradara).
// Dipasang oleh createDryBulkWorld(); di-update dari world.update() dengan pengali kecepatan sendiri.
import * as THREE from 'three';
import { Y_DECK } from '../dunia/layout.js';
import { createTraffic } from './lalu-lintas.js';
import { createDirector } from './skenario.js';
import { createGrainFlow } from './aliran-sim.js';
import { W_LANE_INFO } from './jaringan-lajur.js';
import { shedLift } from './peta-jalan.js';

const Y_ROAD = Y_DECK + 0.055; // = src/dunia/jalan.js

// 📐 jembatan timbang default 'Dek Beton 18 m': 3 modul × 6,1 m, lebar 3,05 m, dek 0,42 m, ramp 5 %
const WB = (() => {
  const deckLen = 3 * 6.1;
  const deckWidth = 3.05;
  const deckTop = 0.42;
  const aEnd = deckLen / 2 + 0.02 + 2 * deckWidth;
  const rampLen = deckTop / 0.05;
  return { deckTop, aEnd, foot: aEnd + rampLen, halfW: (deckWidth + 0.6) / 2 + 0.25, rampLen };
})();

// Tinggi tambahan ramp/dek jembatan timbang di titik dunia (x, z)
export function weighbridgeHeight(x, z) {
  for (const w of W_LANE_INFO) {
    const c = Math.cos(w.rotY ?? Math.PI);
    const s = Math.sin(w.rotY ?? Math.PI);
    const dx = x - w.x;
    const dz = z - w.z;
    const lx = dx * c - dz * s;
    const lz = dx * s + dz * c;
    if (Math.abs(lz) > WB.halfW) continue;
    const ax = Math.abs(lx);
    if (ax <= WB.aEnd) return WB.deckTop;
    if (ax <= WB.foot) return WB.deckTop * (WB.foot - ax) / WB.rampLen;
  }
  return 0;
}

// Tinggi tambahan per roda: jembatan timbang + lantai/ramp gudang tembus (§164, relatif aspal Y_ROAD)
function groundLift(x, z) {
  const sh = shedLift(x, z);
  return Math.max(weighbridgeHeight(x, z), sh > 0 ? Math.max(0, Y_DECK + sh - Y_ROAD) : 0);
}

// Tinggi dasar permukaan: aspal jalan, beton apron dermaga, atau pelat parkir kantor
function baseY(x, z) {
  if (z > -36.0) return Y_DECK;                           // apron beton dermaga (aspal berhenti di Z=-37,8)
  if (z > -39.8) return Y_ROAD + (Y_DECK - Y_ROAD) * ((z + 39.8) / 3.8);
  if ((x < -157.5 && z > -120 && z < -70) || (x > 213 && x < 235 && z < -158.5 && z > -175)) return Y_DECK + 0.08; // parkir OB ❓
  return Y_ROAD;
}

export function createSimulation(world, { cargoType = 'Gandum', seed = 7 } = {}) {
  const group = new THREE.Group();
  group.name = 'sim:kendaraan';
  world.root.add(group);
  const events = [];
  const onEvent = (e) => {
    events.push({ ...e, at: performance.now() });
    if (events.length > 30) events.shift();
  };
  const traffic = createTraffic({
    parent: group,
    assets: world.assets,
    cargoType,
    seed,
    baseY,
    groundAt: groundLift,
    onEvent,
  });
  const grain = createGrainFlow({ world, traffic, yGround: Y_DECK });
  const director = createDirector({ world, traffic, grain, onEvent, yDeck: Y_DECK });
  let speed = 2; // "1×" tampilan = laju internal 2 (👤 §160)
  let simClock = 0;

  return {
    traffic,
    director,
    events,
    get speed() { return speed; },
    setSpeed(v) { const n = Number(v); speed = Math.max(0, Math.min(8, Number.isFinite(n) ? n : 2)); }, // 0 = jeda
    get time() { return simClock; },
    update(dt) {
      const d = Math.min(0.1, dt) * speed;
      simClock += d;
      traffic.update(d);
      director.update(d);
      grain.update(d, Math.min(0.1, dt));
      world.modules.perairan.updateWakes(simClock);
    },
    dispose() {
      director.dispose();
      traffic.dispose();
      world.root.remove(group);
    },
  };
}
