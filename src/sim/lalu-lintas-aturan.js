// Tabel aturan & angka lalu lintas (dipisah dari lalu-lintas.js, §170): langkah tetap, IDM, batas kecepatan zona,
//   bobot prosedur, kepadatan, berat, titik layanan. Ringkasan aturan bernama → TRAFFIC_RULES (diuji tools/qc/cek-lalin.mjs).
import { W_LANE_INFO } from './jaringan-lajur.js';
import { DESTINATIONS, shedLift } from './peta-jalan.js';

export const STEP = 1 / 20;                   // langkah simulasi tetap (detik)
export const IDM_T = 2.0;                     // ❓ jarak waktu aman (dtk)
const KMH = 1 / 3.6;
// Zona apron (👤 §160): saat alat berat (MHC / eco-hopper) berpindah, mulut apron ditutup — kendaraan menunggu di luar,
//   alat baru jalan setelah zona kosong. [x0, x1, z0, z1]
export const APRON_ZONE = [-215, 112, -36, 2];
export const inApron = (x, z, m = 0) => x > APRON_ZONE[0] - m && x < APRON_ZONE[1] + m && z > APRON_ZONE[2] - m && z < APRON_ZONE[3] + m;

// Batas kecepatan zona (📐 rambu dunia "MAX 10" di lajur timbang; ❓ sisanya asumsi aturan pelabuhan)
export function zoneLimit(x, z, kind) {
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
export const PROC_LABEL = {
  R1: 'Bongkar kapal via Eco-Hopper', R2: 'Ambil curah silo SH (atret)', R3: 'Antar curah ekspor ke RP',
  R4: 'Gudang Timur & Bagging', R6: 'Gudang Transit tembus (barang panjang)',
};
// ❓ berat tara/bruto (sama dengan komentar weighbridge)
export const WEIGHT = {
  hopper: { empty: 14.0, full: 38.6, cargo: 24.6 }, tipper: { empty: 10.0, full: 26.5, cargo: 16.5 },
  flatbed: { empty: 12.5, full: 32.5, cargo: 20.0 }, // ❓ FT rigid 6×4 + palet/jumbo bag
};
export const SHED_DOORS = DESTINATIONS.filter((d) => d.kind === 'shedDoor');
export const BU_EDGE = DESTINATIONS.find((d) => d.id === 'BU').edge;
export const SHED_ASSET = { WHL: 'WH_transit_wide', WHS: 'WH_transit' };
export const H_POINTS = [{ id: 'H1', x: 25, z: -8 }, { id: 'H2', x: -5, z: -8 }];
export const RP_POINTS = [{ id: 'RP1', x: 178, z: -126 }, { id: 'RP2', x: 220, z: -126 }];
export const RP_WAIT_X = 144.0; // §169 moncong truk RP menunggu lubang di x 144 (2 m sebelum kotak jRpIn x 146)
export const HOLD_NOSE = [-159.0, -131.85]; // §169 moncong truk di titik tunggu kantong X-198 (lajur kanan Z-134, 2,6 m sebelum kotak e134)
