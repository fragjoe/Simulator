# Peta Skill & Alur Kerja (T1 & T2)

> Catatan: 4 skill inti alur aset (`pencatat-referensi`, `spesifikasi-aset`, `bangun-aset`, `qc-anti-slop`) sudah stabil pasca `H` Eco-Hopper dan hanya diperbarui saat ada aturan baru (`R-*`) yang dipromosikan dari `catatan/temuan.md`. Skill rakit dunia, adegan, dan render (7–9) akan dibuat saat tahapnya berjalan.

## 1. Pengarah (*Router*) — T1

Sebelum menjalankan pekerjaan apa pun, **Pengarah** membaca permintaan user, memeriksa file hulu mana yang sudah tersedia, lalu menyajikan **ringkasan rencana singkat (3–6 baris)** dan **berhenti menunggu persetujuan user** ("ya / lanjut / kerjakan").

### Tabel Rute Permintaan (❓ draf awal)

| Tanda permintaan user | Skill utama | Skill pendukung | Syarat file hulu |
|---|---|---|---|
| *"buat aset X"* | 4 Spesifikasi aset | Pencatat referensi, 2 Riset domain | `domain.md` ada; jika belum → tanya user / tandai ❓ |
| *"bangun / lanjut X"* | 5 Bangun aset | 6 QC anti-slop | `spek/X.md` sudah disetujui user |
| Kode QC seperti `P:jalanPuncak` | 6 QC anti-slop → 5 Bangun aset | — | Aset X sudah ada di kode |
| *"ini referensi"* + gambar/data | Pencatat referensi (*intake*) | 4 Spesifikasi aset | — |
| *"susun dermaga / zona"* | 7 Rakit dunia | 3 Model domain | `model-domain.md` ada |
| *"siapkan adegan / video"* | 8 Adegan → 9 Render | — | `dunia.md` & aset terkait lulus QC |

## 2. Peta Skill Modular (0–9 + Pencatat Referensi)

Tidak wajib berurutan kaku: setiap skill memeriksa file hulu; jika ada dipakai, jika tidak ada bertanya seperlunya atau lanjut dengan asumsi `❓` dan mencatat hal yang perlu dicek.

| # | Nama Skill | Masukan | Keluaran utama |
|---|---|---|---|
| 0 | **Profil proyek** (pengaturan bersama) | Keputusan proyek | `profil/profil-proyek.md` |
| — | **Pencatat referensi (*intake*)** | Foto, PDF, pengalaman user | `referensi/katalog.md` (kartu `REF-0xx`) |
| 1 | **Lingkup** | Tujuan edukasi & audiens | `pengetahuan/lingkup.md` |
| 2 | **Riset domain** | Sumber berlabel (📷 📐 👤 ❓) | `pengetahuan/domain/<topik>.md` |
| 3 | **Model domain** | Riset domain | `pengetahuan/model-domain.md` & `taksonomi.md` |
| 4 | **Spesifikasi aset** | Kartu REF + Model domain | `spek/<aset>.md` (menunggu cek user) |
| 5 | **Bangun aset** | `spek/<aset>.md` yang disetujui | `src/assets/<kategori>/<aset>/` |
| 6 | **QC anti-slop** | Aset + `spek/<aset>.md` | Laporan QC teks + putusan |
| 7 | **Rakit dunia** | Model domain + aset lulus QC | `src/dunia/` |
| 8 | **Adegan** | Dunia + fondasi joint aset | `src/adegan/` |
| 9 | **Render** | Adegan + kamera + cahaya | Video di `out/render/` |

## 3. Format Skill Standar — T2

Agar hemat token, setiap skill memakai format ramping:
- **`SKILL.md` pendek (maks ±100 baris):** berisi alur kerja inti, tabel ringkas, dan aturan tegas.
- **Detail panjang dipisah ke `references/*.md`:** hanya dibuka saat dibutuhkan.
- **Bagian wajib setiap `SKILL.md`:**
  1. Kapan dipakai
  2. Masukan (file hulu)
  3. Langkah
  4. Keluaran (file tujuan)
  5. HARUS (*MUST DO*)
  6. DILARANG (*MUST NOT DO*)
  7. Pertanyaan kemungkinan

> Catatan penundaan: salin skill lintas alat (**T6**) ditunda hingga skill stabil atau benar-benar dibutuhkan; skrip QC otomatis (**T7**) sudah aktif dipakai per aset di `tools/qc/`.

## 4. Pertanyaan Kemungkinan (Lintas Semua Skill)

Di akhir setiap langkah skill, ajukan **pertanyaan kemungkinan** relevan sebagai pilihan singkat untuk user (bukan hal yang wajib dijawab semua sekaligus):
1. **Pemicu sebelum/sesudah:** apa yang terjadi sebelum dan sesudah proses ini?
2. **Penopang (*tectonics*):** setiap benda berdiri/menempel di atas apa, dan bagaimana pengikatnya terlihat?
3. **Varian nyata:** ukuran, kapasitas, atau tipe model lain yang lazim di lapangan?
4. **Keadaan khusus:** perilaku saat hujan, malam, pasang surut, kosong vs penuh?
5. **Kegagalan/gangguan:** apa yang bisa macet, miring, tumpah, atau rusak?
6. **Relasi yatim:** apakah ada `socket` atau alat yang dibuat tetapi belum punya pasangan?
7. **Pengetahuan tidak terpakai:** apakah ada catatan di `domain/` atau `katalog.md` yang terlewat?
