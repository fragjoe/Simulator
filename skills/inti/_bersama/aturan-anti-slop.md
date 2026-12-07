# Aturan Anti-Slop Proyek

Kumpulan aturan inti proyek untuk mencegah bentuk "asal jadi", bagian melayang, atau gerak tembus. Setiap aturan memiliki **ID resmi** agar bisa dirujuk langsung di lembar spesifikasi dan laporan QC.

## Alur Kerja Anti-Slop

1. **Referensi:** catat masukan ke kartu `REF-0xx` di `referensi/katalog.md`.
2. **Spesifikasi:** susun `spek/<aset>.md` dengan ukuran, proporsi, joint, dan label asal (`📷 📐 👤 ❓`).
3. **Persetujuan user:** tunggu persetujuan user sebelum menulis kode aset.
4. **Bangun:** tulis kode sesuai spek; tandai semua asumsi `❓` di komentar kode.
5. **QC:** jalankan cek teknis/teks oleh agen, lalu serahkan untuk QC visual oleh user.

## Daftar Aturan Ber-ID

| ID Aturan | Ringkasan Aturan | Yang Dicek |
|---|---|---|
| **`R-SCALE-01`** | **Skala & satu sumber kebenaran.** Skala wajib `1 unit = 1 meter`. Ukuran utama ditaruh di satu tempat; semua ukuran turunan dihitung dari ukuran utama, bukan angka lepas. | Dimensi total bounding box sesuai spek. |
| **`R-BEVEL-01`** | **Bevel minimum 1 cm (`BEVEL = 0.01`).** Terapkan bevel hanya pada tepi yang terlihat agar pantulan cahaya hidup. Standar bevel per material & pengecualian pelat tipis masih berstatus ❓. | Tidak ada kotak/silinder tajam tanpa alasan; tepi tersembunyi tidak boros segmen. |
| **`R-KIN-01`** | ***Kinematic first* (gerak dirancang dulu).** Tentukan sumbu, titik putar (*pivot*), serta batas `min`/`max` sebelum membentuk detail bodi. Wajib uji pose `min`, `tengah`, dan `maks`, serta lengkapi kecepatan nyata dan `demo(t)` (`t = 0..1`). | Pivot benar di engsel (bukan di tengah objek/dalam tiang), gerak masuk akal. |
| **`R-MATE-01`** | ***Mate* & penopang (*tectonics*).** Posisi bagian dihitung menempel ke permukaan penopangnya, tidak pakai angka tebakan terpisah. Setiap bagian harus punya penopang fisik yang terlihat (bracket, *base plate*, dudukan, baut). | Tidak ada bagian melayang atau menempel "secara gaib". |
| **`R-MATE-02`** | **Uji keterhubungan ujung (anti-melayang).** Setiap ujung konsol, tangga, bordes, dan pagar wajib terhubung ke struktur/tiang penopang dengan celah ≤ 8 cm, dan diverifikasi lewat *endpoint support check* di skrip QC Playwright. | `maxAnchorGap ≤ 0,08 m` dan `maxRailPostGap ≤ 0,08 m` di seluruh varian. |
| **`R-ART-01`** | **Artikulasi permukaan.** Pintu, palka, dan bukaan dibuat berlapis (bingkai/*frame*, celah/*reveal*, ambang/*sill*). Elemen yang memang rata di dunia nyata (cat, marka, kode nomor) tetap rata. | Bukaan punya kedalaman; marka tidak dibuat menonjol berlebihan. |
| **`R-COLL-01`** | **Anti-tembus berlapis.** Cegah tabrakan lewat: (1) batas desain di joint, (2) cek overlap via teks/koordinat di QC, dan (3) *collider* sederhana (kotak/kapsul) jika dibutuhkan skenario. | Tidak ada mesh saling menembus pada pose `min`, `tengah`, `maks`. |
| **`R-COLL-02`** | **Audit *pairwise* & irisan segitiga aktual.** Skrip QC Playwright setiap aset baru wajib menguji tabrakan berpasangan (*pairwise*) antar-bagian berdekatan, serta memakai irisan segitiga aktual (bukan AABB kasar) saat mengecek ruang bebas (*clearance*) pada mesh gabungan. | `0` tembus *pairwise* di semua konfigurasi & ruang bebas bersih dari irisan segitiga. |
| **`R-PARAM-01`** | **Parameter selektif.** Buat parameter hanya jika: (1) ada varian nyata, (2) terlihat beda di referensi, atau (3) dibutuhkan skenario. Selain itu jadikan konstanta. Setiap parameter wajib mencatat satuan, rentang nyata, default, dan label asal. | Tidak ada parameter liar tanpa batas atau tanpa alasan. |
| **`R-DET-01`** | **Deterministik (pakai *seed*).** Semua variasi acak wajib memakai generator `mulberry32` berbasis *seed*. Dilarang memakai `Math.random()` atau `Date.now()` di geometri dan animasi. | Render ulang dengan *seed* sama menghasilkan bentuk identik. |
| **`R-SRC-01`** | **Label asal wajib.** Semua bentuk, ukuran, parameter, dan fakta di dokumen & kode wajib memiliki label `📷`, `📐`, `👤`, atau `❓` (lihat `label-asal.md`). | Tidak ada angka penting tanpa asal-usul atau tanda `❓`. |
| **`R-PERF-01`** | **Patuh anggaran performa.** Rancang aset agar hemat segitiga dan *draw call* (pakai ulang geometri/material, `mergeStaticByMaterial` di `src/core/helpers.js` untuk bagian statis, *instancing* untuk pengulangan) sesuai `anggaran-performa.md`. | Jumlah segitiga & mesh tidak melampaui batas wajar aset. |

## Cara Menambah Aturan Baru

Pelajaran baru dari membangun aset dicatat dulu di `catatan/temuan.md`. Setelah ditinjau dan disetujui user, temuan dipromosikan ke tabel di atas dengan **ID baru** (misalnya `R-BEVEL-02`).
