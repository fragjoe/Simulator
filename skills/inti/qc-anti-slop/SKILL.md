# Skill 6: QC Anti-Slop

## 1. Kapan dipakai
- Wajib setelah `bangun-aset` selesai (baik aset baru maupun revisi).
- Saat user mengirim kode QC (misal `H:stairStringer`) untuk memverifikasi perbaikan sebelum diserahkan kembali.

## 2. Masukan (file hulu)
- Kode aset di `src/assets/<kategori>/<aset>/` dan `spek/<aset>.md`.
- `skills/inti/_bersama/aturan-anti-slop.md` & `daftar-cek-qc.md`.
- Skrip QC Playwright di `tools/qc/` (acuan pola: `tools/qc/qc-playwright.mjs`).

## 3. Langkah
1. Jalankan server lokal (`python3 serve.py <port>`) dan skrip QC Playwright tanpa membuka tab viewer milik user.
2. Cek seluruh syarat teknis lewat teks/angka pada **semua varian/konfigurasi utama**:
   - **0 error konsol & 0 HTTP 404.**
   - **Dimensi & alas (`R-SCALE-01`):** bounding box cocok dengan `spek/<aset>.md`, alas tepat di `y = 0` (atau elevasi spek).
   - **Performa (`R-PERF-01`):** jumlah segitiga & mesh masuk anggaran.
   - **Gerak & batas (`R-KIN-01`, `R-COLL-01`):** uji pose joint pada `min`, `tengah`, `maks` serta `demo(t)` (`t = 0..1`).
   - **Audit *pairwise* & irisan segitiga aktual (`R-COLL-02`):** cek tabrakan berpasangan antar-bagian berdekatan, dan gunakan irisan segitiga aktual (bukan AABB kasar) untuk ruang bebas (*clearance*) pada mesh hasil `mergeStaticByMaterial`.
   - **Uji keterhubungan ujung / anti-melayang (`R-MATE-02`):** pastikan ujung konsol, tangga, bordes, dan pagar berjarak ≤ 8 cm ke permukaan struktur/tiang penopang.
   - **Kelengkapan detail & pemisahan part (`R-DETAIL-01`, `R-PART-01`):** setiap fitur wajib REF punya bagian bernama; bagian ber-joint/terpisah tidak tergabung ke bodi statis.
   - **Air tidak tembus (`R-WATER-01`, aset berair):** 0 permukaan air terlihat di ruang tertutup pada sarat min & maks.
   - **Deterministik & label (`R-DET-01`, `R-SRC-01`):** 0 `Math.random()` / `Date.now()`, asumsi `❓` bertanda.
3. Jika ada `Blocker` atau `Major`, perbaiki langsung lalu ulangi langkah 2 hingga lulus 100%.
4. Laporkan ringkasan hasil QC dalam format teks singkat (`daftar-cek-qc.md`), lalu serahkan ke user untuk **QC visual**.
5. Jika muncul pelajaran/celah baru saat QC, catat ke `catatan/temuan.md`.

## 4. Keluaran (file tujuan)
- Laporan QC teks ringkas (termasuk angka segitiga, mesh, hasil *pairwise* & *endpoint support*).
- Skrip/blok uji aset di `tools/qc/`.
- Entri baru di `catatan/temuan.md` (bila ada temuan).

## 5. HARUS (*MUST DO*)
- Verifikasi lewat angka/teks di Playwright atau Node, **bukan** menebak.
- Jujur melaporkan apa yang gagal atau belum dicek.
- Membiarkan user menetapkan putusan akhir `LULUS` setelah QC visual.

## 6. DILARANG (*MUST NOT DO*)
- Mengambil screenshot kecuali user meminta secara eksplisit.
- Mengganggu atau menutup tab viewer milik user.
- Hanya mengecek bounding box luar tanpa cek *pairwise* dan *endpoint support*.

## 7. Pertanyaan kemungkinan
- Dari sudut ¾, samping, belakang, dan kolong di viewer, apakah proporsi dan penopangnya sudah terlihat masuk akal?
- Apakah gerak slider & tombol `demo` sudah terasa natural?
- Ada bagian yang ingin direvisi lewat kode QC, atau sudah cukup untuk lanjut ke aset berikutnya?
