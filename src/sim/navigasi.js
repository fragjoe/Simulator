// Navigasi rute (§164 tahap 2): daftar ruas dari peta-jalan.js → garis tengah mulus (tikungan di titik potong ruas)
//   → lajur kanan (laneifyRoute) + zona khusus tujuan. Menggantikan rute manual R1–R6 (jaringan-lajur.js buildProcedurePath).
import { buildSmoothPath } from '../dunia/layout.js';
import { laneOkFromEdges } from './jaringan-lajur.js';
import { edgeById, routeVia, SHEDS } from './peta-jalan.js';

// Jari-jari tikungan di titik potong ruas = sama dengan rute lama ROAD_WAYPOINTS / jalan.js (📐 geometri dunia)
const CORNER_R = [
  [-21.4, -152, 9], [-21.4, -166, 9], [-152, -152, 9], [-152, -166, 9], [-152, -134, 9], [-152, -110, 9], [-152, -46, 9],
  [-28, -134, 9], [-28, -110, 7.5], [-6, -134, 8], [-6, -106, 7.5], [96, -106, 9], [96, -46, 9], [124, -134, 9], [124, -46, 9],
  [96, -134, 9], [96, -152, 9], [-10.6, -152, 12], [254, -134, 7], [254, -136, 7],
];
const DOOR_R = 10; // ❓ belok masuk/keluar pintu gudang (truk rigid 9,5 m; ruang pintu → jalur ≥ 12 m)
function cornerR(x, z) {
  for (const [cx, cz, r] of CORNER_R) if (Math.hypot(cx - x, cz - z) < 1.5) return r;
  return DOOR_R;
}

// Titik jalan tiap ruas untuk navigasi. Lajur gerbang memakai sumbu jalan akses (offset lajur fisik di gateZoneOffset),
//   jalan RP memakai serong masuk/keluar asli (PATROL_RP: 151→163 & 244→254).
const NAV_VIA = {
  ghIn: [[-21.4, -220], [-21.4, -176]],
  ghOut: [[-10.6, -176], [-10.6, -220]],
  rpLane: [[151, -134, 7], [163, -126, 7], [244, -126, 8], [254, -136]],
};
const viaOf = (ref) => {
  const e = edgeById(ref.id);
  const v = (NAV_VIA[ref.id] || e.via).map((p) => [...p]);
  return ref.rev ? v.reverse() : v;
};

// Gabung titik jalan ruas berurutan: searah segaris → sambung; sejajar bergeser → sambung lurus; menyudut → titik potong + r
export function joinVia(refs) {
  const w = [];
  for (const ref of refs) {
    const v = viaOf(ref);
    if (!w.length) { w.push(...v); continue; }
    const A0 = w[w.length - 2] || w[w.length - 1]; const A1 = w[w.length - 1]; const B0 = v[0]; const B1 = v[1] || v[0];
    const ax = A1[0] - A0[0]; const az = A1[1] - A0[1]; const la = Math.hypot(ax, az) || 1;
    const bx = B1[0] - B0[0]; const bz = B1[1] - B0[1]; const lb = Math.hypot(bx, bz) || 1;
    const cross = (ax * bz - az * bx) / (la * lb); const dot = (ax * bx + az * bz) / (la * lb);
    if (Math.abs(cross) < 0.05 && dot > 0) {
      const off = Math.abs(((B0[0] - A0[0]) * az - (B0[1] - A0[1]) * ax) / la);
      if (off < 0.3) w.pop();
      w.push(...v);
      continue;
    }
    // titik potong garis A0A1 & B0B1
    const den = ax * bz - az * bx;
    const t = ((B0[0] - A0[0]) * bz - (B0[1] - A0[1]) * bx) / den;
    const px = A0[0] + ax * t; const pz = A0[1] + az * t;
    w.pop();
    w.push([+px.toFixed(3), +pz.toFixed(3), cornerR(px, pz)], ...v.slice(1));
  }
  // buang titik ganda berurutan
  return w.filter((p, i) => i === 0 || Math.hypot(p[0] - w[i - 1][0], p[1] - w[i - 1][1]) > 0.05);
}
export const centerline = (refs) => buildSmoothPath(joinVia(refs), 14);

// Zona lajur 0 (truk tepat di sumbu pintu) untuk perjalanan tembus gudang: mulut belok + lorong dalam + keluar
export function shedZone(edgeId) {
  const e = edgeById(edgeId);
  const sh = SHEDS.find((s) => s.id === e.shed);
  const dx = e.doorX; const zRoadS = e.via[0][1] - 4.4;
  const fromLeft = sh.id === 'WHS'; // Z-106 menghadap +X → datang dari X kecil; Z-110 menghadap −X → datang dari X besar
  const straight = e.from === 'c28' || e.from === 'c6';
  const inBand = (x, lo, hi) => x > lo && x < hi;
  return {
    off: 0,
    test: (x, z) => {
      if (z <= zRoadS - 0.6 || z >= -45.4) return false;
      if (Math.abs(x - dx) < 1.6) return true;                                                  // lorong pintu-dalam-pintu
      if (z > -46 - DOOR_R - 0.5) return inBand(x, dx - 1, dx + DOOR_R + 1);                  // busur keluar ke Z-46 (+X)
      if (!straight && z < zRoadS + DOOR_R + 0.5) return fromLeft ? inBand(x, dx - DOOR_R - 1, dx + 1) : inBand(x, dx - 1, dx + DOOR_R + 1); // busur masuk
      return false;
    },
  };
}

// Rencana perjalanan: gerbang → timbang masuk → ruas tujuan → timbang keluar → gerbang keluar
//   hold = lewat kantong antrean jalan putar Timur X-198 (§169, hanya dari W_in_2 / Z-166: lurus ke barat lewat eSel)
export function planTrip({ wIn = 'inQueue', dest, truck = true, hold = false }) {
  const r = routeVia('spawnIn', hold ? [wIn, 'loopTimur', dest, 'ret'] : [wIn, dest, 'ret'], 'despawn', { truck });
  if (!r) return null;
  return { ...r, center: centerline(r.edges) };
}
// §171 muat hopper dibatalkan (Hentikan / Selesaikan): truk R1 yang belum masuk apron keluar lewat Z-46 (ruas sejajar apron,
//   simpul ujung sama e46 → n46) — awal & akhir rute identik dengan rute apron, hanya potongan e46 → n46 yang beda
export const NO_APRON_DEST = 'z46_1';
// Rute atret SH: masuk sampai ruas X+124 (dipotong di titik lewat petak), keluar dari X+124 ke gerbang
export function planAtret({ wIn = 'inQueue', pullPastZ, exitZ }) {
  const a = routeVia('spawnIn', [wIn, 'x124'], 's124');
  const b = routeVia('j124', ['x124', 'ret'], 'despawn');
  if (!a || !b) return null;
  const wa = joinVia(a.edges); wa[wa.length - 1] = [124, pullPastZ];
  const wb = joinVia(b.edges); wb[0] = [124, exitZ];
  return { approach: buildSmoothPath(wa, 14), exitTail: buildSmoothPath(wb, 14) };
}

// §166 tahap 3: titik (x, z) boleh pilih lajur (ruas 1 arah, ≥ 2 lajur, jalan biasa) — bukan ruas 2 arah / gerbang / gudang /
//   teluk / 1 lajur di rute ini (jarak < 3 m ke ruas terlarang → lajur kanan biasa)
export const laneOkFor = (edges) => laneOkFromEdges(edges.map((r) => edgeById(r.id)));
