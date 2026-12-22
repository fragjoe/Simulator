# Skill: Pencatat Referensi (*Intake*)

## 1. Kapan dipakai
- Saat user memberikan foto, PDF, brosur, datasheet pabrikan, atau catatan pengalaman lapangan untuk suatu aset/domain.
- Sebelum menyusun `spek/<aset>.md`, agar referensi cukup dicerna sekali dan tidak dibaca ulang tiap sesi.

## 2. Masukan (file hulu)
- Masukan user (gambar, tautan/datasheet pabrikan, atau cerita lapangan).
- `referensi/katalog.md` (untuk melanjutkan nomor urut kartu `REF-0xx`).
- `skills/inti/_bersama/label-asal.md` (aturan label `📷 📐 👤 ❓`).

## 3. Langkah
1. Periksa `referensi/katalog.md` agar tidak membuat kartu duplikat.
2. Ekstrak fakta konkret dari masukan:
   - **Proporsi & ukuran utama + sub-zona (`R-PROP-01`):** panjang/lebar/tinggi, kapasitas, rasio bagian dalam (kaca vs pintu, gandar/*overhang*, hidung/buritan), dan sudut kemiringan khas (`R-FORM-02`).
   - **Siluet, bukaan & lubang fisik (`R-MESH-01`):** penopang, komponen mekanis, lubang nyata vs rongga, warna & kontras material per peran (`R-LOOK-01`), serta **sudut kamera tiap foto** (depan, samping, atas, serong ¾).
   - **Tali (`R-ROPE-01`)** Catat jalur pangkal–pengarah–ujung, arah lilitan dan cara memasang atau melepas. Bedakan gambar cacat simulasi dari acuan bentuk nyata.
   - **Varian nyata** yang teramati (misal: ukuran/seri, roda ban vs rel vs statis).
3. Beri label asal pada setiap fakta: `📷` (gambar/foto), `📐` (standar/datasheet pabrikan), `👤` (pengalaman user), `❓` (asumsi/taksiran).
4. Tambahkan baris baru ke indeks `referensi/katalog.md` dan simpan isi detail kartu `REF-0xx` di `referensi/kartu/<aset>.md` dengan format ringkas (ringkasan fakta, daftar bagian, catatan ketidakpastian).
5. Ringkas hasil kartu ke user dan tanyakan apakah siap lanjut ke `spesifikasi-aset`.

## 4. Keluaran (file tujuan)
- Baris indeks baru di `referensi/katalog.md` & kartu `REF-0xx` di `referensi/kartu/<aset>.md`.
- (Opsional) File referensi mentah dicatat lokasinya di `referensi/<aset>/` bila ada.

## 5. HARUS (*MUST DO*)
- Memisahkan fakta terverifikasi (`📷`/`📐`/`👤`) dari taksiran (`❓`).
- Mencatat merek/model acuan pabrikan jika berasal dari datasheet nyata (`📐`).
- Menulis dalam bahasa Indonesia sederhana yang mudah dicek user tanpa membaca kode.

## 6. DILARANG (*MUST NOT DO*)
- Mengarang ukuran atau detail yang tidak ada di sumber tanpa menandainya `❓`.
- Langsung menulis kode aset sebelum lembar spesifikasi (`spek/<aset>.md`) disetujui user.
- Membaca ulang dokumen referensi penuh jika ringkasan kartu `REF-0xx` sudah cukup.

## 7. Pertanyaan kemungkinan
- Apakah masih ada foto dari sudut lain (belakang, samping, bawah/kolong, atau saat bergerak)?
- Varian model atau kapasitas mana yang paling sering Anda temui di lapangan?
- Ada detail di brosur pabrikan yang sengaja ingin disederhanakan atau berbeda di pelabuhan custom kita?
