// Peta Jalan Navigasi (graf) — §164 tahap 1. SATU sumber untuk Blueprint 2D & (tahap 2+) simulasi lalu lintas.
//   Simpul (node) = area simpang (kotak `box` = zona konflik, dilarang berhenti di dalamnya — tahap 2)
//   Ruas (edge)   = potongan jalan antar-simpang, berarah (1 arah) kecuali `twoWay`. `lanes` = jumlah lajur searah.
//   Tujuan (slot) = titik layanan pada ruas (timbang, hopper, SH, RP, pintu gudang, teluk BU, kantong antrean).
// Koordinat dari src/dunia/jalan.js + trotoar.js (📐 geometri dunia sendiri). R-COORD-01: +X = KIRI layar.
// Tahap 1: belum dipakai simulasi (perilaku truk belum berubah) — hanya peta + uji keterhubungan.
import { buildSmoothPath, SH_ATRET_BAYS, STRUCTURES } from '../dunia/layout.js';

export const V_ROAD = 5.5;  // 📐 marka MAX 20 km/j
export const V_SHED = 2.8;  // ❓ asumsi: 10 km/j di dalam gudang (lantai kerja forklift)

// ---------- Gudang tembus (👤 §164: masuk pintu selatan, bongkar-muat di dalam, keluar lurus pintu utara) ----------
// 📐 pintu kargo transit shed: lebar 6,0 m, tinggi 5,6 m, lantai +0,34 m (transit-shed.js); X pintu = rumus dockXs index.js
const shedDoorXs = (cx, lenX, docks) => Array.from({ length: docks }, (_, i) => +(cx + ((i - (docks - 1) * 0.5) / docks) * lenX * 0.84).toFixed(2));
export const SHEDS = [
  { id: 'WHL', label: 'WH Transit Lebar', lenX: 100, cx: STRUCTURES.transitWarehouseWide.x, zS: STRUCTURES.transitWarehouseWide.z - 20, zN: STRUCTURES.transitWarehouseWide.z + 20,
    doors: shedDoorXs(STRUCTURES.transitWarehouseWide.x, 100, 4) },
  { id: 'WHS', label: 'WH Transit Sedang', lenX: 64, cx: STRUCTURES.transitWarehouse.x, zS: STRUCTURES.transitWarehouse.z - 15, zN: STRUCTURES.transitWarehouse.z + 15,
    doors: shedDoorXs(STRUCTURES.transitWarehouse.x, 64, 3) },
];
export const SHED_DOOR = { w: 6.0, h: 5.6, sill: 0.34, ramp: 3.4 }; // ramp ❓ 10 % (transit-shed.js)
// Tinggi lantai gudang tembus di atas beton halaman (pelat +0,5 m dari dinding, ramp di depan pintu) → dipakai baseY simulasi
export function shedLift(x, z) {
  for (const sh of SHEDS) {
    if (Math.abs(x - sh.cx) > sh.lenX / 2 + 0.5) continue;
    const zs = sh.zS - 0.5; const zn = sh.zN + 0.5;
    if (z >= zs && z <= zn) return SHED_DOOR.sill;
    const d = z < zs ? zs - z : z - zn;
    if (d < SHED_DOOR.ramp && sh.doors.some((dx) => Math.abs(x - dx) <= SHED_DOOR.w / 2 + 0.3)) return SHED_DOOR.sill * (1 - d / SHED_DOOR.ramp);
  }
  return 0;
}

// ---------- Simpul ----------
const node = (x, z, box, label, kind = 'junction') => ({ x, z, box, label, kind });
// kotak simpang pintu memuat seluruh busur belok (r 10 m): ke +X di Z-46 & Z-106, ke −X di Z-110 (dari arah datang)
const doorBox = (x, z, hw, side = 1) => (side > 0 ? [x - 4.0, x + 12.0, z - hw, z + hw] : [x - 12.0, x + 4.0, z - hw, z + hw]);
export const ROAD_NODES = {
  spawnIn: node(-25.4, -214, null, 'Masuk peta (antre gerbang)', 'entry'),
  despawn: node(-10.6, -214, null, 'Keluar peta', 'exit'),
  plaza:   node(-18, -162, [-31.5, -4.5, -176, -147.6], 'Plasa Gerbang'),
  jTengah: node(-17, -134, [-32.4, -1.8, -138.4, -129.6], 'Simpang Tengah (X-28 / tembus X-18 / X-6)'),
  j96:     node(96, -134, [91.6, 100.4, -138.4, -129.6], 'Simpang X+96 × Z-134'),
  j124:    node(124, -134, [119.8, 128.2, -138.4, -129.6], 'Simpang jalan SH X+124'),
  jRpIn:   node(156, -133, [146, 166, -138.4, -128.5], 'Cabang masuk RP'), // z ≤ -128,5: ekor truk muat di RP1 (X 178) di luar kotak
  jRpOut:  node(250, -132, [242, 258.4, -141, -122.4], 'Gabung keluar RP (putar balik Barat)'),
  j96R:    node(96, -152, [91.6, 100.4, -156.4, -147.6], 'Gabung X+96 → Z-152 pulang'),
  eSel:    node(-152, -159, [-156.4, -147.6, -170.4, -147.6], 'Koridor Timur × Z-152/Z-166 (habis timbang)'),
  e134:    node(-152, -134, [-156.4, -147.6, -138.4, -129.6], 'Koridor Timur × Z-134'),
  e110:    node(-152, -110, [-156.4, -147.6, -114.4, -105.6], 'Koridor Timur × Z-110'),
  e46:     node(-152, -46, [-156.4, -147.6, -50.2, -41.8], 'Koridor Timur × Z-46'),
  n46:     node(96, -46, [91.6, 100.4, -50.2, -41.8], 'Gabung X+96 × Z-46'),
  n106:    node(96, -106, [91.6, 100.4, -110.2, -101.8], 'Gabung X+96 × Z-106'),
  s124:    node(124, -46, [119.8, 128.2, -50.2, -41.8], 'Ujung SH X+124 / Dermaga Barat'),
  c28:     node(-28, -110, [-32.4, -23.6, -114.4, -105.6], 'Tikungan X-28 → Z-110 (lurus = pintu WH Lebar 3)'),
  c6:      node(-6, -106, [-10.2, -1.8, -110.2, -101.8], 'Tikungan X-6 → Z-106 (lurus = pintu WH Lebar 4)'),
  wpEnd:   node(237, 268.5, null, 'Bundaran Dermaga Barat', 'turn'),
};
// simpang pintu gudang di jalan (kecuali 2 pintu yang lurus dari tikungan c28 / c6)
const DOOR_S_NODE = {}; const DOOR_N_NODE = {};
for (const sh of SHEDS) {
  sh.doors.forEach((x, i) => {
    const k = `${sh.id}${i + 1}`;
    const zS = sh.id === 'WHL' ? -110 : -106; const hwS = sh.id === 'WHL' ? 4.4 : 4.2;
    if (Math.abs(x + 28) < 1.5) DOOR_S_NODE[k] = 'c28';
    else if (Math.abs(x + 6) < 2) DOOR_S_NODE[k] = 'c6';
    else { DOOR_S_NODE[k] = `dS_${k}`; ROAD_NODES[`dS_${k}`] = node(x, zS, doorBox(x, zS, hwS, sh.id === 'WHL' ? 1 : -1), `Simpang pintu selatan ${sh.label} ${i + 1}`, 'door'); }
    DOOR_N_NODE[k] = `dN_${k}`;
    ROAD_NODES[`dN_${k}`] = node(x, -46, doorBox(x, -46, 4.2), `Simpang pintu utara ${sh.label} ${i + 1}`, 'door');
  });
}

// ---------- Ruas ----------
// via = titik jalan [x, z, rTikungan] dari jalan.js; ruas dipotong otomatis di simpang pintu (splitAt)
const RAW_EDGES = [
  { id: 'ghIn',    from: 'spawnIn', to: 'plaza', via: [[-25.4, -214], [-25.4, -176]], lanes: 3, kind: 'gate', label: 'Lajur masuk GH (3)' },
  { id: 'ghOut',   from: 'plaza', to: 'despawn', via: [[-10.6, -176], [-10.6, -214]], lanes: 3, kind: 'gate', label: 'Lajur keluar GH (3)' },
  { id: 'inQueue', from: 'plaza', to: 'eSel', via: [[-31.5, -152], [-147.6, -152]], label: 'Z-152 antre W_in' },
  { id: 'inSouth', from: 'plaza', to: 'eSel', via: [[-31.5, -166], [-147.6, -166]], label: 'Z-166 W_in_2' },
  { id: 'tembus',  from: 'plaza', to: 'jTengah', via: [[-18, -147.6], [-18, -138.4]], twoWay: true, noTruck: true, label: 'Jalan tembus X-18 (2 arah, non-timbang)' },
  { id: 'loopTimur', from: 'eSel', to: 'e134', via: [[-156.4, -166], [-198, -166, 8], [-198, -134, 8], [-156.4, -134]], kind: 'loop', label: 'Jalan putar Timur X-198 (calon kantong antrean)' },
  { id: 'corrS',   from: 'eSel', to: 'e134', via: [[-152, -147.6], [-152, -138.4]], label: 'Koridor Timur X-152 (S)' },
  { id: 'corr1',   from: 'e134', to: 'e110', via: [[-152, -129.6], [-152, -114.4]], label: 'Koridor Timur X-152' },
  { id: 'corr2',   from: 'e110', to: 'e46', via: [[-152, -105.6], [-152, -50.2]], label: 'Koridor Timur X-152 (U)' },
  { id: 'apron',   from: 'e46', to: 'n46', via: [[-152, -41.8], [-152, -8, 9], [96, -8, 9], [96, -41.8]], label: 'Apron dermaga Z-8 (H2, H1)' },
  { id: 'dist',    from: 'e134', to: 'jTengah', via: [[-147.6, -134], [-32.4, -134]], label: 'Z-134 distribusi' },
  { id: 'trunk1',  from: 'jTengah', to: 'j96', via: [[-1.8, -134], [91.6, -134]], label: 'Z-134 trunk' },
  { id: 'trunk2',  from: 'j96', to: 'j124', via: [[100.4, -134], [119.8, -134]], label: 'Z-134 trunk' },
  { id: 'trunk3',  from: 'j124', to: 'jRpIn', via: [[128.2, -134], [148, -134]], label: 'Z-134 trunk' },
  { id: 'trunk4',  from: 'jRpIn', to: 'jRpOut', via: [[169, -134], [240, -134]], label: 'Z-134 trunk (lewati RP)' },
  { id: 'rpLane',  from: 'jRpIn', to: 'jRpOut', via: [[169, -126], [240, -126]], lanes: 1, label: 'Z-126 di atas lubang RP1/RP2' },
  { id: 'uturnW',  from: 'jRpOut', to: 'j96R', via: [[254, -141], [254, -152, 7], [100.4, -152]], label: 'Putar balik Barat → Z-152 pulang' },
  { id: 'ret',     from: 'j96R', to: 'plaza', via: [[91.6, -152], [-4.5, -152]], label: 'Z-152 pulang (W_out)' },
  { id: 'x28',     from: 'jTengah', to: 'c28', via: [[-28, -129.6], [-28, -114.4]], label: 'X-28 ke utara' },
  { id: 'z110',    from: 'c28', to: 'e110', via: [[-32.4, -110], [-147.6, -110]], label: 'Z-110 (teluk BU)' },
  { id: 'x6',      from: 'jTengah', to: 'c6', via: [[-6, -129.6], [-6, -110.2]], label: 'X-6 ke utara' },
  { id: 'z106',    from: 'c6', to: 'n106', via: [[-1.8, -106], [91.6, -106]], label: 'Z-106 Area Tengah' },
  { id: 'x96a',    from: 'n46', to: 'n106', via: [[96, -50.2], [96, -101.8]], label: 'X+96 pulang' },
  { id: 'x96b',    from: 'n106', to: 'j96', via: [[96, -110.2], [96, -129.6]], label: 'X+96 pulang' },
  { id: 'x96c',    from: 'j96', to: 'j96R', via: [[96, -138.4], [96, -147.6]], label: 'X+96 pulang' },
  { id: 'z46',     from: 'e46', to: 'n46', via: [[-147.6, -46], [91.6, -46]], label: 'Z-46 Gudang & BU' },
  { id: 'x124',    from: 'j124', to: 's124', via: [[124, -129.6], [124, -50.2]], label: 'X+124 jalan SH (atret)' },
  { id: 'link46',  from: 's124', to: 'n46', via: [[119.8, -46], [100.4, -46]], label: 'Z-46 penghubung SH → X+96' },
  { id: 'westPier', from: 's124', to: 'wpEnd', via: [[124, -41.8], [124, -33.5, 6], [234.5, -33.5, 8], [234.5, 256]], twoWay: true, label: 'Dermaga Barat (2 arah)' },
];
// Hambatan jalur tembus di dunia sekarang (📐 hasil out/qc/cek-pintu-gudang.mjs §164) — semua pintu: lantai +0,34 m perlu ramp
// Zona konflik tambahan (bukan simpul graf), dipesan seperti kotak simpang (simpang.js):
//   maneuver — pemegang yang sedang manuver (maju lalu ATRET mundur ke teluk) memakainya sendirian sampai mundurnya selesai;
//     lalu lintas biasa tetap boleh beriringan. 📐 R2 SH1–SH4: maju lewat teluk (pullPastZ = z + 8) lalu mundur → jalan
//     X+124 dari mulut SH1 sampai badan truk di SH4 (moncong ≈ −51,5); timur sampai x 130,5 = garis henti truk keluar teluk.
//   merge — titik gabung lajur bebas timbang (W_BYPASS_ZONES, mobil kecil di lajur kiri) kembali ke lajur kanan: mobil yang
//     pindah lajur & truk dari dek W bergiliran (cek-lalin §164: patroli menyerempet truk keluar W_out di x ≈ 9).
//     ❓ rentang = ujung zona bypass ± 10 m perataan offset lajur.
export const CONFLICT_ZONES = {
  shAtret: { x: 124, z: -74.5, box: [119.8, 130.5, -98.0, -51.0], label: 'Zona atret SH X+124 (satu truk manuver)', kind: 'maneuver' },
  mgWout:  { x: 5, z: -152, box: [-4.5, 14.0, -156.4, -147.6], label: 'Gabung lajur bebas W_out (Z-152)', kind: 'merge' },
  mgWin:   { x: -142, z: -152, box: [-147.6, -134.0, -156.4, -147.6], label: 'Gabung lajur bebas W_in (Z-152)', kind: 'merge' },
  mgWin2:  { x: -142, z: -166, box: [-147.6, -134.0, -170.4, -161.6], label: 'Gabung lajur bebas W_in_2 (Z-166)', kind: 'merge' },
  // teluk BU (sisi utara Z-110, zona lajur x −122…−98): truk keluar teluk menyeberang kembali ke lajur kanan di x ≈ −122…−136
  //   (cek-lalin Normal bongkar §164: patroli 11 m/s menabrak truk R4 yang baru keluar teluk). Ujung timur −116 = di depan
  //   moncong truk yang berhenti di teluk (−112) → truk keluar punya garis henti.
  mgBU:    { x: -127, z: -110, box: [-138.0, -116.0, -114.4, -105.6], label: 'Gabung keluar teluk BU (Z-110)', kind: 'merge' },
};

export const SHED_ISSUES = {
  WHL1: ['kanstin trotoar selatan Z-105,6'], WHL2: ['kanstin trotoar selatan Z-105,6'], WHL3: [], WHL4: [],
  WHS1: ['tumpukan palet material di depan pintu selatan', 'kanstin trotoar utara Z-50,2'],
  WHS2: ['truk FT parkir di depan pintu selatan', 'kanstin trotoar utara Z-50,2'],
  WHS3: ['truk FT parkir di depan pintu selatan', 'kanstin trotoar utara Z-50,2'],
};
// ruas tembus gudang (selatan → utara, lurus)
for (const sh of SHEDS) {
  sh.doors.forEach((x, i) => {
    const k = `${sh.id}${i + 1}`; const zS = sh.id === 'WHL' ? -110 : -106;
    RAW_EDGES.push({ id: `shed_${k}`, from: DOOR_S_NODE[k], to: DOOR_N_NODE[k], via: [[x, zS + 4.4], [x, -50.2]], lanes: 1, kind: 'shed', vMax: V_SHED,
      label: `Tembus ${sh.label} pintu ${i + 1} (S→U)`, shed: sh.id, doorX: x, issues: SHED_ISSUES[k] || [] });
  });
}

const polyLen = (p) => { let L = 0; for (let i = 1; i < p.length; i++) L += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return L; };
// potong ruas lurus di simpang pintu yang terletak di atasnya
function splitEdges(raw) {
  const out = [];
  const doorNodes = Object.entries(ROAD_NODES).filter(([, n]) => n.kind === 'door');
  for (const e of raw) {
    if (e.kind === 'shed' || e.via.length !== 2) { out.push(e); continue; }
    const [[x0, z0], [x1, z1]] = e.via;
    const horiz = Math.abs(z1 - z0) < 1e-6;
    const hits = doorNodes.filter(([, n]) => horiz && Math.abs(n.z - z0) < 0.5 && (n.x - x0) * (n.x - x1) < 0)
      .sort((a, b) => Math.abs(a[1].x - x0) - Math.abs(b[1].x - x0));
    if (!hits.length) { out.push(e); continue; }
    const sgn = Math.sign(x1 - x0);
    let prevNode = e.from; let prevX = x0;
    hits.forEach(([nid, n], j) => {
      const [bx0, bx1] = n.box; const near = sgn > 0 ? bx0 : bx1; const far = sgn > 0 ? bx1 : bx0;
      out.push({ ...e, id: `${e.id}_${j + 1}`, from: prevNode, to: nid, via: [[prevX, z0], [near, z0]] });
      prevNode = nid; prevX = far;
    });
    out.push({ ...e, id: `${e.id}_${hits.length + 1}`, from: prevNode, to: e.to, via: [[prevX, z0], [x1, z1]] });
  }
  return out;
}
export const ROAD_EDGES = splitEdges(RAW_EDGES).map((e) => {
  const pts = e.via.length > 2 ? buildSmoothPath(e.via, 14) : e.via.map(([x, z]) => [x, z]);
  // biaya rute memakai panjang pusat-simpul → pusat-simpul (ruas saja tidak memuat jalan di dalam kotak simpang: kotak pintu
  //   gudang yang lebar membuat Z-106 tampak lebih pendek dari trunk Z-134 → truk RP salah lewat depan pintu gudang)
  const A = ROAD_NODES[e.from]; const B = ROAD_NODES[e.to]; const p0 = pts[0]; const p1 = pts[pts.length - 1];
  const costLen = polyLen(pts) + Math.hypot(p0[0] - A.x, p0[1] - A.z) + Math.hypot(p1[0] - B.x, p1[1] - B.z);
  return { lanes: 2, twoWay: false, kind: 'road', vMax: V_ROAD, ...e, pts, len: +polyLen(pts).toFixed(1), costLen: +costLen.toFixed(1) };
});

// ---------- Tujuan / slot ----------
const W = (k) => STRUCTURES[k];
export const DESTINATIONS = [
  { id: 'W_in', kind: 'weigh', label: 'Timbang masuk W_in', edge: 'inQueue', x: W('weighbridgeIn').x, z: W('weighbridgeIn').z },
  { id: 'W_in_2', kind: 'weigh', label: 'Timbang masuk W_in_2', edge: 'inSouth', x: W('weighbridgeIn2').x, z: W('weighbridgeIn2').z },
  { id: 'W_out', kind: 'weigh', label: 'Timbang keluar W_out', edge: 'ret', x: W('weighbridgeOut').x, z: W('weighbridgeOut').z },
  { id: 'H2', kind: 'hopper', label: 'Eco-hopper H2', edge: 'apron', x: -5, z: -8 },
  { id: 'H1', kind: 'hopper', label: 'Eco-hopper H1', edge: 'apron', x: 25, z: -8 },
  { id: 'RP1', kind: 'rp', label: 'Lubang bongkar RP1', edge: 'rpLane', x: 178, z: -126 },
  { id: 'RP2', kind: 'rp', label: 'Lubang bongkar RP2', edge: 'rpLane', x: 220, z: -126 },
  ...SH_ATRET_BAYS.map((b) => ({ id: b.id, kind: 'shBay', label: `Teluk atret ${b.id}`, edge: 'x124', x: b.bayX, z: b.z })),
  { id: 'BU', kind: 'dock', label: 'Teluk Bagging Unit BU1/BU2', edge: 'z110', x: -110, z: -100.5 },
  ...SHEDS.flatMap((sh) => sh.doors.map((x, i) => ({ id: `${sh.id}${i + 1}`, kind: 'shedDoor', label: `${sh.label} pintu ${i + 1} (dalam gudang)`,
    edge: `shed_${sh.id}${i + 1}`, x, z: (sh.zS + sh.zN) / 2, cargo: 'breakbulk' }))),
  { id: 'HOLD_E', kind: 'holding', label: 'Kantong antrean jalan putar Timur', edge: 'loopTimur', x: -198, z: -150, cap: 7 }, // ❓ ±110 m lajur luar / (9,3 + 2 + jarak) ≈ 7 truk
];
// ruas yang terpotong simpang pintu → pakai potongan yang memuat X tujuan
for (const d of DESTINATIONS) {
  if (ROAD_EDGES.some((e) => e.id === d.edge)) continue;
  const part = ROAD_EDGES.find((e) => e.id.startsWith(`${d.edge}_`) && (e.via[0][0] - d.x) * (e.via[e.via.length - 1][0] - d.x) <= 0);
  if (part) d.edge = part.id;
}

// ---------- Graf & rute terpendek (waktu tempuh) ----------
export function buildGraph({ truck = true } = {}) {
  const adj = new Map(Object.keys(ROAD_NODES).map((k) => [k, []]));
  for (const e of ROAD_EDGES) {
    if (truck && e.noTruck) continue;
    const cost = e.costLen / e.vMax;
    adj.get(e.from).push({ to: e.to, edge: e.id, cost, rev: false });
    if (e.twoWay) adj.get(e.to).push({ to: e.from, edge: e.id, cost, rev: true });
  }
  return adj;
}
export function shortestPath(from, to, opts = {}) {
  const adj = buildGraph(opts);
  const dist = new Map([[from, 0]]); const prev = new Map(); const done = new Set();
  while (true) {
    let u = null; let best = Infinity;
    for (const [k, d] of dist) if (!done.has(k) && d < best) { best = d; u = k; }
    if (u === null || u === to) break;
    done.add(u);
    for (const a of adj.get(u) || []) {
      const d = best + a.cost;
      if (d < (dist.get(a.to) ?? Infinity)) { dist.set(a.to, d); prev.set(a.to, { from: u, edge: a.edge, rev: a.rev }); }
    }
  }
  if (!dist.has(to)) return null;
  const edges = []; let k = to;
  while (k !== from) { const p = prev.get(k); edges.unshift({ id: p.edge, rev: p.rev }); k = p.from; }
  return { edges, time: dist.get(to) };
}
export const edgeById = (id) => ROAD_EDGES.find((e) => e.id === id);
// rute melewati daftar ruas wajib berurutan (mis. timbang masuk → tujuan → timbang keluar)
export function routeVia(fromNode, edgeIds, toNode, opts = {}) {
  let cur = fromNode; const out = []; let time = 0;
  for (const id of edgeIds) {
    const e = edgeById(id);
    const p = shortestPath(cur, e.from, opts); if (!p) return null;
    out.push(...p.edges, { id, rev: false }); time += p.time + e.costLen / e.vMax; cur = e.to;
  }
  const p = shortestPath(cur, toNode, opts); if (!p) return null;
  out.push(...p.edges); time += p.time;
  const len = out.reduce((s, r) => s + edgeById(r.id).len, 0);
  return { edges: out, time, len };
}
