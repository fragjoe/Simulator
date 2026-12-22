# Fondasi tampilan Client

22 Desember 2026 · Tayang di [GitHub Pages](https://fragjoe.github.io/Simulator/) · HISTORI §176–182, §185–191

👤 Tujuannya agar klien bisa membuka pelabuhan, memanggil kapal, dan mengikuti operasi dengan lancar dari berbagai perangkat. Studio tetap tersedia untuk mengembangkan dan menguji aset. Client dan Studio sudah tayang untuk umum (§191). Sasaran performa tetap usulan. Hasil ukur dan teknik ada di [performa-dunia.md](../pengetahuan/performa-dunia.md).

## Yang tersedia sekarang (§177–182)

📐 Buka [Client](../index.html) lewat server proyek di [localhost:5173](http://localhost:5173). [Studio](../studio/index.html) ada di `/studio/`. Alamat lama `client.html` dialihkan. Keduanya menggunakan sumber Dunia yang sama. Three.js masih dimuat dari CDN sehingga kunjungan pertama memerlukan koneksi internet.

- **Kapal** memanggil kapal bongkar atau muat dengan preset Dunia. Kamera mengikuti operasi. Tombol keberangkatan mengirim permintaan ke simulasi. Jika masih mendekat, kapal akan sandar dahulu.
- **Kamera** menawarkan tampak umum, ikuti operasi, dua dermaga, silo, gerbang, **Cakrawala laut** dan **Pesisir**. Jalan akses, pohon jarang dan tiga pulau di luar pelabuhan adalah latar visual (§188). Geser dengan tetikus atau sentuhan untuk melepaskan kamera dari mode ikuti.
- **Kualitas** tersedia dalam mode Otomatis, Hemat, Seimbang dan Tinggi. ❓ Client mulai dengan lalu lintas Sepi, dengan penghalusan tepi, pantulan langit prosedural, bayangan tiga peta (§186–187, §200) dan tanpa AO. Kualitas menyesuaikan resolusi dan detail kecil. Layar sentuh dengan penunjuk kasar mulai di Hemat. ❓ Batas piksel Hemat, Seimbang dan Tinggi masing-masing 1,5, 2,4 dan 4,2 juta. Sudut kamera 35° mengikuti Studio.
- **Kualitas → Gerak dan jejak kapal** mengaktifkan atau mematikan goyangan, buih di garis air, efek cat basah, air yang terangkat di lambung dan jejak armada simulasi (§203–204). Buih mengikuti bentuk lambung, sarat, tinggi ombak, arah belok dan kecepatan (§185). Saat dimatikan, riwayat jejak dihapus. Setelah dinyalakan, jejak baru terbentuk selama kapal bergerak.
- ❓ Percikan di haluan dan buritan mengikuti kecepatan serta bentuk bagian lambung yang terendam. Gelombang menyebar dalam tiga lapis di tiap sisi. Kontras buih ditambah dekat permukaan. Tongkang yang ditarik tidak menghasilkan pusaran baling-baling sendiri (§204).
- **Kualitas → Bayangan benda bergerak** mengaktifkan atau mematikan bayangan kapal, kendaraan, alat dermaga, palang dan pintu gudang. Bayangan bangunan tetap tampil (§186). Saat kamera dekat, Seimbang dan Tinggi menambah peta bayangan tajam di sekitar titik pandang (§187).
- **Kualitas → Ombak** mengatur kekuatan gelombang 0–100% (👤 awal 70% di Client dan Studio). Di 0% air tetap bisa terangkat oleh kapal. Hemat memantulkan langit dan cahaya. Seimbang menambah pantulan bentuk besar kapal dan dermaga setiap empat frame, Tinggi menambah detail setiap dua frame. Mode Otomatis mengikuti tingkat aktif.
- ❓ Di dekat kamera, delapan gelombang sepanjang 1,25–42 m mengubah bentuk air. Riak 22 cm dan 59 cm memperhalus pantulan. Detail bentuk berkurang bertahap ke arah cakrawala. Saat kapal mundur, air terangkat di buritan (§203).
- 📐 Saat memuat, `src/client/gabung.js` menggabungkan 4.848 bagian diam atau kaku. Aset baru yang bergerak tanpa sendi, atau lampu yang berganti warna, harus ditambahkan ke `MOVING` atau `LAMPS` di file itu (§187). Benda berulang dipecah per area 100 m, dan `jarak-jauh.js` membuat bentuk sederhana untuk jarak jauh (§194).
- **Jeda** menghentikan waktu lingkungan dan simulasi. Kamera tetap dapat digerakkan. Memanggil kapal atau meminta keberangkatan melanjutkan simulasi.
- 📐 Pemuatan dilakukan per modul. Client melewati sepuluh kendaraan pajangan yang akan disembunyikan, menjalankan 3,4 detik awal simulasi untuk menyiapkan kendaraan dan menggambar kapal di balik layar muat. Detail bagian gabungan berkurang saat jauh melalui rentang indeks khusus Client. Belum ada cache geometri lintas truk atau pemuatan terpisah per zona.

Bagian berikut menyimpan rancangan lengkap, termasuk pilihan yang belum tersedia seperti pemilihan kelas kapal, mode Sinematik dan publikasi dengan akses terbatas.

## 1. Dua halaman dengan satu sumber simulasi

| Aspek | Studio | Client |
|---|---|---|
| Halaman | 📐 Viewer dan Edit di `studio/index.html` | 👤 Halaman utama `index.html` |
| Pengguna | 👤 Pengembang, pengujian di dua Mac dan PC | 👤 Klien, termasuk pengguna layar sentuh |
| Kontrol | Editor, katalog, parameter, QC dan simulasi | ❓ Aksi simulasi dan kamera, tanpa panel teknis |
| Detail | Bagian tetap bisa dipilih dan diperiksa | ❓ Detail mengikuti jarak kamera dan kemampuan perangkat |

❓ Kedua halaman memakai sumber aset prosedural, tata letak, aturan lalu lintas, dan skenario yang sama. Pisahkan perintah simulasi dari panel Studio agar tombol Client dapat menjalankannya tanpa memuat editor, katalog, atau alat QC. Simpan preferensi kedua halaman secara terpisah. Untuk akses terbatas, pisahkan publikasi Client dan pengaturan hak akses. Menyembunyikan tombol saja tidak membatasi akses ke Studio.

## 2. Pengalaman klien

❓ Usulan alur awal

1. Tampilkan kemajuan pemuatan. Buka pemandangan seluruh pelabuhan setelah kamera dan kontrol siap.
2. Sediakan tombol **Kapal**, **Operasi**, dan **Kamera** di tepi bawah. Panel pilihan hanya terbuka saat diperlukan. Sediakan kontrol kembali ke tampilan awal dan layar penuh.
3. Contoh alur **Kapal → Panggil kapal bongkar → pilih jenis kapal**. Setelah dipilih, tutup panel dan tampilkan status singkat seperti *Menunggu alur kosong* atau *Kapal menuju dermaga*. Cegah perintah ganda. Sediakan juga kapal muat dan keberangkatan sesuai kondisi simulasi.
4. Gunakan kontrol sentuh dan tetikus. Pastikan tombol tidak menutupi objek utama, termasuk pada layar kecil. Kamera dapat mengikuti kapal atau kembali ke tampilan umum.

❓ Cuaca dan jeda seluruh simulasi merupakan opsi lanjutan. 📐 Tombol Ombak & Radar saat ini hanya mengendalikan animasi lingkungan. Lalu lintas dan kapal berjalan terpisah (§175).

## 3. Patokan awal sebelum optimasi

📐 Data lokal dari QC Dunia dan uji pembuatan kendaraan di Orca pada satu Mac, 21 Desember 2026.

| Pengamatan | Hasil | Batas pengukuran |
|---|---|---|
| Dunia WebGPU | 9.895.126 segitiga, 7.565 mesh | Hitungan seluruh pohon objek, termasuk yang tersembunyi. Jumlah yang digambar per frame perlu diukur. |
| Dunia dengan AO aktif | 10,3 fps selama 30 frame (§175) | Sampel singkat tanpa pembanding sebelum revisi air |
| 10 Tipper identik | 157,3 ms pertama, 54,4–67,3 ms per truk berikutnya, total 695,6 ms | Panggilan pembuatan kendaraan berurutan, tanpa render atau pengukuran GPU |
| Geometri dan material | 58 geometri dan 20 material per truk. Total 580 geometri dan 128 material unik | Antartruk ada 8 material bersama dan 0 geometri bersama |
| Buffer geometri CPU | 3.148.424 byte untuk satu truk, 31.484.240 byte untuk sepuluh | Hanya buffer atribut dan indeks, bukan seluruh RAM atau memori GPU |

📐 Cara mengulang uji kendaraan di tab QC Orca terpisah. Panggil `createVehicle('tipper', () => 0.1)` sepuluh kali dari `src/sim/kendaraan-profil.js`. Ukur tiap panggilan, hitung identitas unik geometri, material, dan buffer. Warna dan muatan sengaja disamakan. Kolam asli memakai ulang kendaraan bebas dan membuat unit baru saat persediaan habis.

❓ Pembangunan di tengah simulasi berisiko menyebabkan jeda. Dampak terhadap waktu frame saat kendaraan muncul, tingkat penghematan, dan dugaan kebocoran memori belum terukur.

## 4. Prioritas teknis

Urutan berikut merupakan usulan ❓. Hasil pengukuran menentukan pilihan implementasi.

| Tahap | Lingkup | Pekerjaan dan cara memeriksa hasil |
|---|---|---|
| P0 | Bersama | Ukur waktu buka sampai bisa dikendalikan, waktu pembangunan per zona, jumlah perintah gambar, segitiga yang benar-benar digambar, memori, dan waktu frame. Pisahkan biaya CPU dan GPU sejauh tersedia. |
| P1 | Bersama | Mulai dari Tipper. Pakai satu prototipe per varian, bagikan geometri tetap dan material yang sesuai. Pisahkan pose, muatan, dan bagian yang berubah bentuk. Ulangi uji sepuluh unit. |
| P1 | Bersama | Siapkan prototipe dan cadangan minimum saat memuat. Tambah cadangan bertahap sesuai kebutuhan. Ukur juga jeda render pertama, termasuk persiapan shader dan pengiriman data GPU. |
| P1 | Client | Muat aset bertahap per zona. Siapkan kapal sebelum dibutuhkan. Terapkan tingkat detail (LOD) berdasarkan ukuran di layar, termasuk kendaraan bergerak. Pertahankan gerak dan keputusan simulasi saat model jauh disederhanakan. |
| P2 | Bersama dan Client | Uji warna per titik atau per salinan, penggabungan mesh, instancing, dan geometri berindeks. Bandingkan biaya memori dan perintah gambar. Periksa perhitungan berulang pada kendaraan diam dan alokasi objek sementara. |
| P3 | Client | Jika waktu buka masih dominan, uji Web Worker untuk perhitungan geometri dan IndexedDB untuk cache lokal berdasarkan versi aset serta parameter. Pertahankan sumber prosedural. |

### Batas yang perlu dijaga

- 📐 `src/core/helpers.js` mengelompokkan mesh berdasarkan identitas material, menghapus atribut warna dalam proses gabung dan dapat mengubah geometri menjadi tanpa indeks. ❓ Uji `vertexColors` untuk bagian statis dan `instanceColor` untuk variasi antarsalinan hanya bila sifat permukaan lain sama. Pertahankan kaca, cat, krom, karet dan lampu sesuai sifatnya.
- 📐 `src/assets/kendaraan/bulk-truck/cab.js` mengubah titik terpal saat bergerak. ❓ Uji dua truk bersamaan dengan posisi terpal, bak, kemudi dan muatan berbeda. Pastikan perubahan satu truk tidak memengaruhi truk lain.
- 📐 `src/core/asset.js` melepas geometri per aset. ❓ Tetapkan pemilik sumber daya bersama agar pelepasan satu unit tidak mengganggu unit lain. Periksa pertumbuhan memori setelah beberapa siklus masuk dan keluar Dunia.
- 📐 Pemilihan warna dan keputusan lalu lintas menggunakan sumber angka acak yang sama di `src/sim/lalu-lintas-spawn.js` dan `kendaraan-profil.js`. ❓ Jaga urutan keputusan untuk seed yang sama saat menyiapkan kendaraan lebih awal. Bandingkan rute, antrean dan hasil bongkar muat.
- 📐 `src/dunia/optimasi.js` mengecualikan kelompok simulasi dari penyembunyian detail kecil. ❓ Uji LOD bergerak secara terpisah. Jaga titik sambung, penanda navigasi, dan kemampuan memilih bagian di Studio.

## 5. Kualitas dan uji penerimaan

❓ Mode awal **Otomatis**, dengan pilihan **Hemat**, **Seimbang**, **Tinggi**, dan **Sinematik** untuk render. Sesuaikan resolusi, detail, bayangan, vegetasi dan pantulan secara bertahap. Tunggu performa stabil sebelum menaikkan kualitas kembali. Pantulan kapal selektif tersedia sejak §179. Uji dampaknya pada perangkat sasaran.

❓ Sasaran awal untuk pengujian, belum menjadi aturan proyek. Coba 30 fps di HP dan Mac, 30–45 fps di tablet atau laptop, serta 60 fps di PC RTX 5060 Ti. Uji kisaran 1–2 juta segitiga tergambar saat melihat seluruh pelabuhan dan 2–4 juta saat fokus dekat. Utamakan hasil pengukuran waktu frame dan keterbacaan objek.

❓ Bandingkan sebelum dan sesudah pada kamera, resolusi, seed, kepadatan lalu lintas, dan skenario yang sama. Uji pembukaan pertama dan kunjungan ulang, kemunculan truk, pemanggilan kapal, perpindahan kamera, serta sesi panjang. Catat waktu frame median, persentil ke-95 dan ke-99, jeda terlama, serta tren memori. Catat perangkat, browser dan backend. Uji WebGPU dan WebGL2 di Orca, lalu verifikasi langsung di dua Mac, PC, HP dan tablet yang tersedia. Laporkan perangkat yang belum diuji.
