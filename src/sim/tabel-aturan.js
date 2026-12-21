// §170 tahap 5 — TABEL ATURAN lalu lintas simulasi (satu sumber): setiap aturan bernama, modul penegaknya, dan uji yang
//   membuktikannya. Dibaca oleh tools/qc/lib/cek-lalin.mjs (laporan per aturan) & disalin ke pengetahuan/aturan-lalu-lintas.md.
//   File ini sengaja tanpa import (bisa dibaca Node tanpa browser).
// check = kunci hasil uji di cek-lalin.mjs (null = dibuktikan uji pendukung lain, lihat test)
export const TRAFFIC_RULES = [
  { id: 'LL-01', key: 'noOverlap', label: 'Badan kendaraan tidak saling tumpang-tindih (kotak badan OBB, termasuk trailer)',
    module: 'lalu-lintas-konflik.js (jarak IDM + probe badan), simpang.js', test: 'cek-lalin · cek-alat · cek-salip', src: '👤 §161' },
  { id: 'LL-02', key: 'noBoxStop', label: 'Dilarang berhenti di kotak simpang — masuk hanya bila rantai simpang dipesan & ada ruang keluar',
    module: 'simpang.js (pesan sekaligus, lepas per kotak, kembalikan giliran)', test: 'cek-lalin', src: '👤 §164' },
  { id: 'LL-03', key: 'noWaitCycle', label: 'Tanpa lingkaran saling-tunggu (rantai tunggu kembali ke diri sendiri, semua diam > 5 dtk)',
    module: 'simpang.js, lalu-lintas-agen.js', test: 'cek-lalin', src: '👤 §161 · R-SIM-02' },
  { id: 'LL-04', key: 'noForcedPass', label: 'Tanpa lepas paksa berbatas waktu; koridor alat berat = sisa lintasan alat penuh',
    module: 'alat-sim.js, lalu-lintas-agen.js', test: 'cek-alat (A/B Ramai 4×)', src: '§166 · R-SIM-02' },
  { id: 'LL-05', key: 'flowAlive', label: 'Arus tetap mengalir: diam terlama di jalan (bukan layanan/tunggu slot) < 300 dtk & ada tonase',
    module: 'semua', test: 'cek-lalin', src: '❓ batas 300 dtk (patroli mengalah di gabungan ±105 dtk)' },
  { id: 'LL-06', key: 'slotBudget', label: 'Antrean ke hopper/RP ≤ anggaran slot; truk tanpa slot menunggu di kantong X-198 atau dek timbang',
    module: 'slot-tujuan.js, lalu-lintas-agen.js', test: 'cek-lalin', src: '👤 §164 · ❓ anggaran 170/110/100 m' },
  { id: 'LL-07', key: 'serviceInOrder', label: 'Checker hopper/RP menetapkan titik layanan berurutan sesuai posisi antrean',
    module: 'lalu-lintas-agen.js (dSvc)', test: 'cek-lalin (lewat LL-03)', src: '§169' },
  { id: 'LL-08', key: 'laneByTurn', label: 'Lajur kiri hanya untuk belok kiri di kotak simpang berpengatur; semua jenis kendaraan aturan lajur sama',
    module: 'jaringan-lajur.js (lanePicker, TRUCK_LANE_PICK, PATROL_LANE_OK)', test: 'cek-sapuan · cek-lalin', src: '👤 §164 · §167' },
  { id: 'LL-09', key: 'overtakeLegal', label: 'Patroli menyalip hanya di ruas lurus 1 arah 2 lajur yang sah, kembali sebelum ujung ruas',
    module: 'menyalip.js', test: 'cek-salip (truk dihentikan paksa)', src: '👤 §164 · 📐 model MOBIL' },
  { id: 'LL-10', key: 'routeClear', label: 'Rute dari graf jalan; sapuan badan tidak menyentuh trotoar/kanstin/bangunan (selain gesekan lama yang tercatat)',
    module: 'peta-jalan.js, navigasi.js, jaringan-lajur.js', test: 'cek-sapuan', src: '§164' },
  { id: 'LL-11', key: 'shedDoorOpen', label: 'Pintu gudang tembus terbuka penuh saat truk melintas',
    module: 'lalu-lintas.js (updateShedDoors)', test: 'cek-lalin', src: '👤 §165' },
];

// Batas lulus uji (dipakai tools/qc/lib/cek-lalin.mjs)
export const TRAFFIC_LIMITS = {
  maxStill: 300,   // ❓ dtk diam di jalan (LL-05)
  sweepBase: 5,    // gesekan sapuan lama yang sudah tercatat (§167: 4; §171 👤 ya: +1 positif palsu grid R1-Z46 truk gandeng × pulau GH, tepat 6,3 cm) — lebih dari ini = gesekan baru (LL-10)
  doorMin: 0.9,    // bukaan pintu gudang minimum saat truk melintas (LL-11)
};
