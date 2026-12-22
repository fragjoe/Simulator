# Pilih QC sesuai isi perubahan

👤 Jalankan hanya baris yang cocok (§192). Jika perubahan masuk beberapa baris, gabungkan ujinya. `cek-dokumen.mjs` selalu dijalankan di akhir.

| Yang diubah | QC wajib | Lama 📐 |
|---|---|---|
| Hanya dokumen | `cek-dokumen.mjs` | < 1 dtk |
| Bentuk, detail atau warna satu aset | `qc.mjs <kode>` + `qc.mjs aset <slug>` bila skripnya ada | detik |
| Ukuran, joint, socket atau nama bagian aset yang ada di Dunia | Baris aset + `qc.mjs dunia` | 1–6 mnt |
| Ukuran, titik roda, joint atau socket aset yang ikut simulasi: `T`, `PV`, `FT`, kapal, `HT`, `PB`, `U`, `L`, `G`, `H`, palang `GH`/`SP`, pintu gudang `WH`/`S`, `W`, `RP`, `B` | Baris di atas + `qc.mjs lalin` | 7–12 mnt |
| Tata letak atau pemandangan `src/dunia/` | `qc.mjs dunia` | 1–6 mnt |
| Jalan, marka henti, parkir atau posisi alat yang dilalui kendaraan simulasi | `qc.mjs dunia` + `qc.mjs lalin` | 7–12 mnt |
| `src/sim/` | `qc.mjs lalin` selama memperbaiki, lalu `qc.mjs lalin penuh` **sekali** di akhir | 6 mnt, lalu ±40 mnt |
| Urutan kerja alat (`src/sim/alat-sim.js`, `siklus-grab.js`), pose atau ukuran `L`, `G`, `H`, `K`, `N`, atau posisi sandar kapal (§198) | Baris di atas + `tools/qc/lalin/cek-alat-kapal.mjs`: `SC=B`, lalu `SC=A` dengan `SHIP=Panamax`, `Supramax`, `Handysize`, `Barge`. Tambah `BATAL=4` dan `BATAL=6` bila urutan berubah | ±20–60 dtk per run |
| `src/viewer/` atau `studio/` | `qc.mjs viewer`, tambah `qc.mjs dunia` bila menyentuh mode Dunia | detik–6 mnt |
| `orca-browser.mjs`, `perekam-error.js` atau `buka.html` di `tools/qc/lib/` (§201) | `node tools/qc/uji-perekam.mjs` + `qc.mjs viewer` | ±1 mnt |
| `src/client/` atau `index.html` | Buka Client di WebGPU dan WebGL2, 0 error konsol, periksa fitur yang diubah | menit |
| Dipakai banyak aset: `src/core/`, `src/komponen/` | `qc.mjs semua` + `qc.mjs aset` untuk aset pemakainya + `qc.mjs dunia` | `semua` ±30 dtk, total 2–8 mnt |

- **`lalin penuh` hanya untuk perubahan `src/sim/`** atau bila user memintanya. Perubahan bentuk aset tidak memerlukannya.
- Jika `lalin` cepat gagal setelah aset atau jalan diubah dan perbaikannya menyentuh `src/sim/`, ikuti baris `src/sim/`.
- Bila ragu aset ikut simulasi atau tidak, cari pemakaiannya di `src/sim/`, lalu pilih baris yang lebih lengkap.
- Sebelum uji yang diperkirakan lebih dari 10 menit, beri tahu user uji apa, alasannya dan perkiraan lamanya.
- Paling banyak **2** uji Dunia/lalin sekaligus di Mac 8 GB, dan `qc.mjs dunia` sendirian. Empat sekaligus menjatuhkan GPU Orca (§198).
- Jangan mengubah berkas `.js/.css/.html` saat uji berjalan, karena halaman memuat ulang dan uji harus diulang.
- Laporkan uji yang dijalankan, hasilnya, lamanya, dan yang sengaja tidak dijalankan beserta alasannya.
