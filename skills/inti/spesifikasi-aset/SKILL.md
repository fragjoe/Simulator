# Skill 4: Spesifikasi Aset

## 1. Kapan dipakai
- Saat user meminta membuat aset baru atau sebelum menulis kode aset di `src/assets/`.
- Saat aset lama membutuhkan perancangan ulang menyeluruh.

## 2. Masukan (file hulu)
- `spek/TEMPLAT-SPEK.md` (struktur wajib lembar spek).
- `referensi/katalog.md` (kartu `REF-0xx` terkait; jika belum ada, jalankan `pencatat-referensi` dulu atau tandai `❓`).
- `pengetahuan/model-domain.md` & `pengetahuan/taksonomi.md` (kode aset, arah, *socket* bertipe, pasangan aset).
- `profil/profil-proyek.md`, `skills/inti/_bersama/aturan-anti-slop.md`, `anggaran-performa.md`.

## 3. Langkah
1. Periksa posisi aset di `pengetahuan/model-domain.md` (zona, konvensi arah `+X/-X/+Y/+Z/-Z`, dan *socket* bertipe agar tidak ada *socket* yatim).
2. Isi `spek/<aset>.md` mengikuti `spek/TEMPLAT-SPEK.md`:
   - Identitas, kode 1 huruf, model acuan `📐`, dan rujukan `REF-0xx`.
   - Dimensi utama (*single source of truth*, `R-SCALE-01`), dimensi turunan, **rasio & batas sub-zona** (`R-PROP-01`), serta sudut kemiringan khas (`R-FORM-02`).
   - Daftar bagian disusun berurut sesuai kategori (`R-ORDER-01` di `spek/TEMPLAT-SPEK.md` §4), mencantumkan bentuk struktural asli (`R-FORM-01`, `R-FORM-02` *lofting* terindeks), keselarasan kurva & jarak aman bevel (`R-SURF-01`, `BEVEL_PRESET`, `R-BEVEL-01`), lubang fisik & ketebalan dinding (`R-MESH-01`), material bertekstur & kontras (`R-MAT-01`, `R-LOOK-01`), penopang fisiknya (*tectonics*, `R-MATE-01`), serta daftar cek pasangan berdekatan untuk audit *pairwise* (`R-COLL-02`).
   - Parameter selektif (`R-PARAM-01`) & Preset referensi nyata.
   - *Kinematic first* (`R-KIN-01`): daftar *joint* (sumbu, pivot, min/maks, kecepatan nyata, gerak `demo(t)`).
   - Daftar *socket* bertipe & pasangannya.
   - Target anggaran segitiga & mesh (`R-PERF-01`).
   - Daftar detail usulan per part dari `skills/inti/_bersama/penanda-nyata.md` (tabel A & B), berlabel `📐`/`❓`, untuk dicoret/disetujui user (`R-DETAIL-01`).
   - Daftar semua asumsi `❓` yang perlu dicek user.
3. Sajikan ringkasan spek (maks 8–10 poin) ke user dan **berhenti menunggu persetujuan** ("ya / lanjut / kerjakan").

## 4. Keluaran (file tujuan)
- `spek/<aset>.md` lengkap dengan label asal `📷 📐 👤 ❓`.

## 5. HARUS (*MUST DO*)
- Merancang gerak (*joint*, pivot, batas aman) sebelum detail bodi (`R-KIN-01`).
- Untuk tali (`R-ROPE-01`), jelaskan diameter, panjang tersedia, jalur kontak, titik ikat, gulungan, transisi kendur–tegang serta urutan pasang dan lepas sesuai fungsi.
- Menuliskan penopang fisik setiap bagian (`R-MATE-01`) dan daftar cek tabrakan *pairwise* (`R-COLL-02`).
- Menuliskan fitur wajib per tingkat primer/sekunder/tersier + status *hero*/latar (`R-DETAIL-01`), bagian yang harus terpisah (`R-PART-01`), dan untuk aset berair: cek air tidak tembus (`R-WATER-01`).
- Menunggu persetujuan user sebelum masuk ke `bangun-aset`.

## 6. DILARANG (*MUST NOT DO*)
- Membuat parameter tanpa alasan nyata/skenario (`R-PARAM-01`).
- Menyembunyikan asumsi `❓` di dalam prosa tanpa tanda jelas (`R-SRC-01`).
- Langsung menulis kode aset sebelum spek disetujui.

## 7. Pertanyaan kemungkinan
- Apakah ukuran utama, varian *preset*, dan batas gerak *joint* sudah sesuai bayangan Anda?
- Bagaimana perilaku aset ini pada kondisi khusus (hujan, kosong vs penuh, parkir)?
- Ada *socket* atau pasangan aset di `model-domain.md` yang perlu disesuaikan?
