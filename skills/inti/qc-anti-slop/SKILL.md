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
   - **Dimensi, sub-zona & alas (`R-SCALE-01`, `R-PROP-01`):** bounding box total & batas sub-zona cocok dengan `spek/<aset>.md`, alas tepat di `y = 0` (atau elevasi spek), 0 mesh `visible = false` merusak `Box3`, dan `node tools/qc/cek-box3.mjs <port> <kode>` lulus (0 titik terendah semu dari mesh gabungan di grup miring atau pelek bundar yang diputar utuh).
   - **Performa (`R-PERF-01`):** jumlah segitiga & mesh masuk batas longgar `anggaran-performa.md` tanpa mengorbankan kehalusan lengkung.
   - **Gerak & batas (`R-KIN-01`, `R-KIN-02`, `R-COLL-01`):** uji pose joint pada `min`, `tengah`, `maks`, pemandu geser/dongkrak 2 fase, serta `demo(t)` (`t = 0..1`, bebas tembus lantai `y = 0`).
   - **Audit *pairwise*, segitiga aktual & pose ekstrem (`R-COLL-02`, `R-COLL-03`):** cek tabrakan berpasangan antar-bagian berdekatan (di rangka lokal grup bila berputar/miring), irisan segitiga aktual pada mesh gabungan, pose terlipat/belok ekstrem (`±35°`/`±45°`/`±75°`, sasis/spakbor/kap bebas benturan ban), serta keselarasan & ruang bebas jalur kabel/puli.
   - **Uji keterhubungan ujung / anti-melayang (`R-MATE-02`):** pastikan ujung konsol, tangga, bordes, dan pagar berjarak ≤ 8 cm ke permukaan struktur/tiang penopang.
   - **Kelengkapan detail, kaca miring, kokpit, urutan & pemisahan part (`R-DETAIL-01`, `R-ORDER-01`, `R-PART-01`):** setiap fitur wajib REF punya bagian bernama sesuai urutan kategori; kaca samping trapesium rapat pilar A + balok *header*/gasket (`0` celah) bila kaca depan miring; kursi & kendali proporsional pada kokpit berkaca; bagian ber-joint/terpisah tidak tergabung ke bodi statis.
   - **Bentuk, kurva, koplanar, normal, UV teks & lengkung halus (`R-FORM-02`, `R-SURF-01`, `R-SURF-02`, `R-MESH-01`, `R-MESH-02`, `R-SMOOTH-01`):** sudut elemen selaras, garis/trim aman dari bevel, `0` permukaan koplanar (*z-fighting*, offset `1,5–4 cm`), `0` skala negatif / *inverted normal* (`signedVolume > 0` pada *loft*/*lathe*/*extrude*), vektor UV pelat teks/logo 2 sisi lulus (`dP/du · (up × N) > 0`, `dP/dv · up > 0`), lubang fisik nyata, dan `node tools/qc/cek-faceting.mjs <kode>` → 0 `Major`.
   - **Air tidak tembus & muatan curah (`R-WATER-01`, `R-BULK-01`):** 0 permukaan air terlihat di ruang tertutup pada sarat min & maks; muatan curah terklip rapat ke rongga wadah dan volume penuh wajar pada kurungan panjang.
   - **Deterministik & label (`R-DET-01`, `R-SRC-01`):** 0 `Math.random()` / `Date.now()`, asumsi `❓` bertanda.
   - **Kesehatan dokumen & proyek:** jalankan `node tools/qc/cek-dokumen.mjs` untuk memastikan tidak ada dokumen `.md` bengkak, `R-*` tak tersinkron, atau *socket* menyimpang.
3. Jika ada `Blocker` atau `Major`, perbaiki langsung lalu ulangi langkah 2 hingga lulus 100%.
4. Laporkan ringkasan hasil QC dalam format teks singkat (`daftar-cek-qc.md`), lalu serahkan ke user untuk **QC visual** (mencakup cek sudut kamera referensi `R-LOOK-01`).
5. Jika muncul pelajaran/celah baru saat QC, catat ke `catatan/temuan.md`, jalankan perawatan dokumen (`AGENTS.md`), dan tawarkan ekstraksi ke `src/komponen/` bila ada bagian pakai-ulang.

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
