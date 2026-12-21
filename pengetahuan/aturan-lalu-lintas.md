# Tabel Aturan Lalu Lintas Simulasi (`LL-01…11`)

Salinan baca-manusia dari `src/sim/tabel-aturan.js` (sumber utama; ubah di sana dulu). Aturan proyek induk: `R-SIM-02` (`skills/inti/_bersama/aturan-anti-slop.md`). Riwayat: HISTORI §164–§170.

**Uji:** `node tools/qc/qc.mjs lalin` (cepat ±6 menit, 2 run, dipakai saat memperbaiki) → `node tools/qc/qc.mjs lalin penuh` (±40 menit, wajib sekali di akhir). Semua uji berjalan di kecepatan **1×**. Lalu lintas dihitung dengan langkah tetap 1/20 detik, jadi uji di 4× tidak lebih cepat dan malah memeriksa lebih jarang. Pengecualian: `cek-alat` sengaja dijalankan di 4× untuk menguji langkah alat berat 0,8 detik.

| Kode | Aturan | Ditegakkan di (`src/sim/`) | Uji (`tools/qc/lalin/`) | Sumber |
|---|---|---|---|---|
| LL-01 | Badan kendaraan tidak saling tumpang-tindih (kotak badan OBB, termasuk trailer) | `lalu-lintas-konflik.js`, `simpang.js` | `cek-lalin`, `cek-alat`, `cek-salip` | 👤 §161 |
| LL-02 | Dilarang berhenti di kotak simpang: masuk hanya bila rantai simpang sudah dipesan dan ada ruang keluar | `simpang.js` | `cek-lalin` | 👤 §164 |
| LL-03 | Tanpa lingkaran saling-tunggu | `simpang.js`, `lalu-lintas-agen.js` | `cek-lalin` | 👤 §161 |
| LL-04 | Tanpa lepas paksa berbatas waktu; koridor alat berat = sisa lintasan alat penuh | `alat-sim.js`, `lalu-lintas-agen.js` | `cek-alat` (A/B Ramai 4×) | §166 |
| LL-05 | Arus tetap mengalir: diam terlama di jalan (bukan saat layanan atau tunggu slot) < 300 detik dan ada tonase | semua | `cek-lalin` | ❓ batas 300 detik |
| LL-06 | Antrean ke hopper/RP ≤ anggaran slot (170 / 110 m); truk tanpa slot menunggu di kantong X-198 (100 m) atau dek timbang | `slot-tujuan.js`, `lalu-lintas-agen.js` | `cek-lalin` | 👤 §164 · ❓ anggaran |
| LL-07 | Checker hopper/RP menetapkan titik layanan berurutan sesuai posisi antrean | `lalu-lintas-agen.js` | `cek-lalin` (lewat LL-03) | §169 |
| LL-08 | Lajur kiri hanya untuk belok kiri di kotak simpang berpengatur; semua jenis kendaraan memakai aturan lajur yang sama (`TRUCK_LANE_PICK` aktif) | `jaringan-lajur.js` | `cek-sapuan`, `cek-lalin` | 👤 §164 · §170 |
| LL-09 | Patroli menyalip hanya di ruas lurus 1 arah 2 lajur yang sah dan kembali sebelum ujung ruas | `menyalip.js` | `cek-salip` | 👤 §164 · 📐 model MOBIL |
| LL-10 | Rute dari graf jalan; sapuan badan tidak menyentuh trotoar/kanstin/bangunan (5 gesekan lama tercatat, §171 +1 positif palsu grid) | `peta-jalan.js`, `navigasi.js`, `jaringan-lajur.js` | `cek-sapuan` | §164 |
| LL-11 | Pintu gudang tembus terbuka penuh (≥ 0,9) saat truk melintas | `lalu-lintas.js` | `cek-lalin` | 👤 §165 |

**Angka pendukung** (bukan aturan, di `src/sim/lalu-lintas-aturan.js`):
- langkah tetap 1/20 detik;
- jarak waktu IDM 2 detik ❓;
- batas kecepatan zona: 📐 rambu MAX 10 di timbang; ❓ sisanya;
- bobot prosedur per mode ❓ dan kepadatan Sepi/Normal/Ramai;
- berat tara/bruto ❓;
- titik layanan H1/H2/RP1/RP2, garis tunggu RP (x 144), titik tunggu kantong.
