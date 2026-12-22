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
| `src/viewer/` atau `studio/` | `qc.mjs viewer`, tambah `qc.mjs dunia` bila menyentuh mode Dunia | detik–6 mnt |
| `src/client/` atau `index.html` | Buka Client di WebGPU dan WebGL2, 0 error konsol, periksa fitur yang diubah | menit |
| Dipakai banyak aset: `src/core/`, `src/komponen/` | `qc.mjs semua` + `qc.mjs aset` untuk aset pemakainya + `qc.mjs dunia` | `semua` ±30 dtk, total 2–8 mnt |

- **`lalin penuh` hanya untuk perubahan `src/sim/`** atau bila user memintanya. Perubahan bentuk aset tidak memerlukannya.
- Jika `lalin` cepat gagal setelah aset atau jalan diubah dan perbaikannya menyentuh `src/sim/`, ikuti baris `src/sim/`.
- Bila ragu aset ikut simulasi atau tidak, cari pemakaiannya di `src/sim/`, lalu pilih baris yang lebih lengkap.
- Sebelum uji yang diperkirakan lebih dari 10 menit, beri tahu user uji apa, alasannya dan perkiraan lamanya.
- Jangan mengubah berkas `.js/.css/.html` saat uji berjalan, karena halaman memuat ulang dan uji harus diulang.
- Laporkan uji yang dijalankan, hasilnya, lamanya, dan yang sengaja tidak dijalankan beserta alasannya.
