# Skill 6: QC Anti-Slop

## 1. Kapan dipakai
- Wajib setelah `bangun-aset` selesai (baik aset baru maupun revisi).
- Saat user mengirim kode QC (misal `H:stairStringer`) untuk memverifikasi perbaikan sebelum diserahkan kembali.

## 2. Masukan (file hulu)
- Kode aset di `src/assets/<kategori>/<aset>/` dan `spek/<aset>.md`.
- `skills/inti/_bersama/aturan-anti-slop.md` & `daftar-cek-qc.md`.
- Skrip QC terpadu di `tools/qc/` (pintu tunggal `qc.mjs` di browser bawaan Orca, `lib/`, `aset/<slug>.mjs`, dan `cek-dokumen.mjs`).

## 3. Langkah
1. Pilih QC dari tabel `skills/inti/_bersama/pilih-qc.md` sesuai isi perubahan, lalu jalankan lewat **browser bawaan Orca** (tanpa Chromium/Playwright terpisah, otomatis membuka & menutup tab latar belakang tanpa mengganggu tab viewer milik user):
   - QC rutin aset (geometri, Box3, faceting, joint, demo, socket, deterministik, error konsol + 4 sensor otomatis: anti-melayang, tabrakan zona terlarang, detail tenggelam, *outward loft*): `node tools/qc/qc.mjs <kode>` (atau `box3` / `faceting`).
   - QC mendalam khusus aset (pairwise, kolong, pose ekstrem, UI — wajib cek jarak/posisi nyata, **dilarang** sekadar cek nama part ada): `node tools/qc/qc.mjs aset <slug>` (`tools/qc/aset/<slug>.mjs`).
   - QC Dunia / UI Viewer (WebGPU + WebGL2, `R-COORD-01`, FPS): `node tools/qc/qc.mjs dunia` atau `node tools/qc/qc.mjs viewer`.
   - **QC Visual Multi-Sudut & *Zoom* (opsional/penawaran):** `node tools/qc/qc.mjs visual <kode>` memotret 6 sudut + *close-up* ke `out/qc/visual/<kode>/` untuk diperiksa langsung oleh agen — **hanya dijalankan bila user meminta/menyetujui** pada aset tertentu.
2. Cek seluruh syarat teknis lewat teks/angka pada **semua varian/konfigurasi utama**:
   - **0 error & 0 HTTP 404** (error eksekusi di Node; ditambah error konsol/HTTP bila uji browser dijalankan).
   - **Dimensi, sub-zona & alas (`R-SCALE-01`, `R-PROP-01`):** bounding box total & batas sub-zona cocok dengan `spek/<aset>.md`, alas tepat di `y = 0` (atau elevasi spek), 0 mesh `visible = false` merusak `Box3`, dan `node tools/qc/qc.mjs box3 <kode>` lulus (0 titik terendah semu dari mesh gabungan di grup miring atau pelek bundar yang diputar utuh).
   - **Performa (`R-PERF-01`):** jumlah segitiga & mesh masuk batas longgar `anggaran-performa.md` tanpa mengorbankan kehalusan lengkung.
   - **Gerak & batas (`R-KIN-01`, `R-KIN-02`, `R-COLL-01`):** uji pose joint pada `min`, `tengah`, `maks`, pemandu geser/gerbang geser ber-rel+*stopper*/dongkrak 2 fase, serta `demo(t)` (`t = 0..1`, bebas tembus lantai `y = 0`).
   - **Audit *pairwise*, segitiga aktual & pose ekstrem (`R-COLL-02`, `R-COLL-03`):** cek tabrakan berpasangan antar-bagian berdekatan (di rangka lokal grup bila berputar/miring), irisan segitiga aktual pada mesh gabungan, tapak roda berputar via `pusat − jari-jari` (bukan AABB), `asset.focus` berupa `Box3`/`Object3D`, pose terlipat/belok ekstrem (`±35°`/`±45°`/`±75°`, sasis/spakbor/kap bebas benturan ban), serta keselarasan & ruang bebas jalur kabel/puli.
   - **Tali (`R-ROPE-01`)** Jalankan butir 14 daftar cek teknis sesuai mekanisme. Laporkan jalur dan ikatan, gerak saat perubahan tegangan, sinkronisasi drum, pelepasan dan beban render.
   - **Logika bagian (`R-FUNC-01`)** Jalankan butir 15 daftar cek teknis. Laporkan alat tanpa akses, jalan terhalang dan jalur yang terputus.
   - **Uji keterhubungan ujung / anti-melayang (`R-MATE-01`, `R-MATE-02`):** pastikan ujung konsol, tangga, bordes (bebas lintasan tangga), pagar (tiang di atap miring tepat di `roofY(r)`), dan braket spakbor (menempel sisi dalam lengkung) berjarak ≤ 8 cm ke permukaan struktur/tiang penopang.
   - **Kelengkapan detail, kaca miring, kabin/kokpit, urutan & pemisahan part (`R-DETAIL-01`, `R-ORDER-01`, `R-PART-01`):** setiap fitur wajib REF punya bagian bernama sesuai urutan kategori; kaca samping trapesium rapat pilar A + balok *header*/gasket (`0` celah) bila kaca depan miring; kabin/kokpit berkaca dibangun berongga dengan kursi & kendali proporsional; bagian ber-joint/terpisah tidak tergabung ke bodi statis.
   - **Bentuk, kurva, koplanar, normal, UV teks, anti-mirror & lengkung halus (`R-FORM-01`, `R-FORM-02`, `R-SURF-01`, `R-SURF-02`, `R-MESH-01`, `R-MESH-02`, `R-COORD-01`, `R-SMOOTH-01`):** sudut elemen selaras (*shear* untuk benda miring di bidang datar), garis/trim aman dari bevel, `0` permukaan koplanar (*z-fighting*, offset `1,5–4 cm`), `0` skala negatif / *inverted normal* (`signedVolume > 0`, `extrude` CCW bebas potong-diri, kutub `lathe` `r ≥ 0,001 m`), vektor UV pelat teks/logo 2 sisi lulus (`dP/du · (up × N) > 0`, `dP/dv · up > 0`), orientasi kiri/kanan 2D ↔ 3D tangan kanan tidak *mirror*, lubang fisik nyata (termasuk flens/corong sambungan & bukaan platform, `cutaway` memotong ring + `cutEdge`), panjang silinder/tali via verteks bukan `scale`, dan `node tools/qc/qc.mjs faceting <kode>` → 0 `Major`.
   - **Air tidak tembus & muatan curah (`R-WATER-01`, `R-BULK-01`):** 0 permukaan air terlihat di ruang tertutup pada sarat min & maks; muatan curah terklip rapat ke rongga wadah, volume penuh wajar pada kurungan panjang, & aliran tuang parabolik bebas tabrakan.
   - **Deterministik & label (`R-DET-01`, `R-SRC-01`):** 0 `Math.random()` / `Date.now()`, asumsi `❓` bertanda.
   - **Kesehatan dokumen & proyek:** jalankan `node tools/qc/cek-dokumen.mjs` untuk memastikan tidak ada dokumen `.md` bengkak, `R-*` tak tersinkron, atau *socket* menyimpang.
3. Jika ada `Blocker` atau `Major`, perbaiki langsung lalu ulangi langkah 2 hingga lulus 100%.
4. Laporkan ringkasan hasil QC dalam format teks singkat (`daftar-cek-qc.md`), lalu serahkan ke user untuk **QC visual** (mencakup cek sudut kamera referensi `R-LOOK-01`) — dan **tawarkan opsi** menjalankan `qc.mjs visual <kode>` (6 sudut + *zoom*) bila user ingin agen ikut memeriksa visualnya lebih teliti.
5. Jika muncul pelajaran/celah baru saat QC, catat ke `catatan/temuan.md`, jalankan perawatan dokumen (`AGENTS.md`), dan tawarkan ekstraksi ke `src/komponen/` bila ada bagian pakai-ulang.

## 4. Keluaran (file tujuan)
- Laporan QC teks ringkas (termasuk angka segitiga, mesh, hasil *pairwise* & *endpoint support*).
- Skrip uji mendalam aset di `tools/qc/aset/<slug>.mjs` (memakai `../lib/orca-browser.mjs`).
- Entri baru di `catatan/temuan.md` (bila ada temuan).

## 5. HARUS (*MUST DO*)
- Verifikasi lewat angka/teks di browser bawaan Orca (`node tools/qc/qc.mjs`), **bukan** menebak dan tanpa meluncurkan Chromium/Playwright terpisah.
- Jujur melaporkan apa yang gagal atau belum dicek.
- Membiarkan user menetapkan putusan akhir `LULUS` setelah QC visual.

## 6. DILARANG (*MUST NOT DO*)
- Menjalankan `qc.mjs lalin penuh` untuk revisi yang tidak menyentuh `src/sim/`, kecuali user memintanya.
- Mengambil screenshot / menjalankan `qc.mjs visual` secara otomatis tanpa persetujuan user.
- Membuat cek QC yang hanya memeriksa keberadaan nama part tanpa memeriksa jarak, kemiringan, atau tabrakannya.
- Mengganggu atau menutup tab viewer milik user.
- Hanya mengecek bounding box luar tanpa cek *pairwise* dan *endpoint support*.

## 7. Pertanyaan kemungkinan
- Dari sudut ¾, samping, belakang, dan kolong di viewer, apakah proporsi dan penopangnya sudah terlihat masuk akal?
- Apakah gerak slider & tombol `demo` sudah terasa natural?
- Ada bagian yang ingin direvisi lewat kode QC, atau sudah cukup untuk lanjut ke aset berikutnya?
