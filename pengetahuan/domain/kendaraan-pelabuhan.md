# Kendaraan pelabuhan dari bentuk sampai operasi

§214 · 23 Desember 2026 · Catatan desain simulator untuk T, FT dan kendaraan berikutnya. 📐 berarti data katalog, hasil pemeriksaan model atau QC yang dirujuk. 👤 berarti pengamatan Joe. ❓ berarti asumsi atau rancangan yang masih perlu diuji.

## Mengapa rangka bisa terlihat terlalu panjang

👤 Joe melihat ekor truk menonjol di belakang peti 20 dan 40 kaki. 📐 Di §212 peti berada di tengah dek serbaguna. Pada §213 kedua model mendapat sasis khusus. Bandingkan panjang rangka dengan panjang peti, lalu tentukan letak peti dari dudukan sudut dan arah pintu.

| Peti | Rangka CIMC | Panjang peti C | Selisih total | Sisa depan di model | Sisa belakang di model |
|---|---:|---:|---:|---:|---:|
| 20 kaki | 7.165 mm | 6.058 mm | 1.107 mm | 1.078 mm | 29 mm |
| 40 kaki | 12.250 mm | 12.192 mm | 58 mm | 29 mm | 29 mm |

📐 Dua kolom ukuran pertama berasal dari [kartu FT dan katalog CIMC](../../referensi/kartu/flatbed-truck.md) serta [aset C](../../src/assets/muatan/container/index.js). ❓ Pembagian selisih mengikuti [posisi yang dipilih di Studio](../../src/assets/kendaraan/work-trucks/goods.js). Angka 29 mm mengukur jarak ujung rangka ke bidang ujung peti. Bumper dan gagang pintu tidak masuk hitungan. Angka ini belum dikonfirmasi sebagai jarak pemasangan pabrikan.

📐 Pintu C berada di +X lokal. Bagian depan truk juga +X. Saat peti dipasang, putar peti 180° terhadap sumbu tegak dan cocokkan empat soket bawah dengan pengunci di koordinat yang sama. Empat pengunci tambahan di tengah trailer 40 kaki harus turun saat peti panjang duduk. Periksa akses membuka kedua daun pintu dari belakang.

## Cara menilai kendaraan baru

1. 👤 Utamakan acuan yang relevan untuk Indonesia. 📐 Bedakan ukuran pabrikan, contoh armada operator dan foto fungsi. [Kartu T](../../referensi/kartu/bulk-truck.md) memisahkan sistem pneumatik dan jungkit samping. ❓ Bila ukuran belum tersedia, simpan asumsi per varian.
2. 📐 [Profil sasis](../../src/assets/kendaraan/work-trucks/catalog.js) menentukan panjang dek, titik gandar, pelana dan julur. Ambil posisi komponen dari induknya. Pada dek geser, bandingkan posisi relatif lampu, bumper dan pelat terhadap ujung yang bergerak.
3. ❓ Bedakan ukuran saat jalan, ruang yang disapu saat berbelok dan ruang yang dipakai saat bekerja. Bak jungkit membutuhkan ruang atas, sayap membutuhkan ruang samping, sedangkan forklift yang turun melalui ramp membutuhkan ruang belakang. Ukur juga gerak kembali.
4. 📐 §212 mencatat selisih batas cepat dan presisi 14,6 cm akibat putaran roda forklift. §213 menemukan bak menembus tanah 13,6 cm karena arah engsel. Kasus pertama menyangkut pengukuran dan kasus kedua menyangkut gerak fisik. ❓ Periksa juga bagian tersembunyi yang masih masuk hitungan batas. Bandingkan posisi titik kontak sebelum mengubah bentuk.

## Bukti QC dan bagian yang masih terbuka

📐 Acuan pelaksanaan ada di [pemeriksa FT dan varian kerja T](../../tools/qc/aset/flatbed-truck.mjs), [pemeriksa T awal](../../tools/qc/aset/bulk-truck.mjs) dan [riwayat §212–213](../../catatan/HISTORI.md). Kolom terakhir merupakan rencana pengujian.

| Pemeriksaan | 📐 Yang telah diperiksa | ❓ Bukti yang masih diperlukan |
|---|---|---|
| Pengunci | Empat posisi sudut, jumlah kunci, arah pintu dan jarak belakang | Periksa jarak bebas daun pintu serta posisi kunci sepanjang peti naik dan turun |
| Lintasan gerak | Sampel 21 waktu demo untuk batas bawah dan selisih pengukuran | Uji benturan antarbagian pada lintasan, terutama saat arah gerak berubah |
| Komponen pengikut | Lampu, pelat dan bumper ikut bergerak 0 → 3 → 0 m pada dek teleskopik | Bandingkan posisi relatif pada panjang antara, saat belok dan saat kembali |
| Siklus kerja | Perubahan pose dan angka transformasi pada sejumlah waktu | Bandingkan semua engsel, kunci dan penopang dengan posisi awal setelah selesai, jeda atau batal |
| Ruang bebas | Batas model pada sampel pose Studio | Uji sapuan terhadap kanstin, atap, orang, alat di sebelah dan koridor kendaraan lain |
| Keseimbangan muatan | Kendali isi 0, 0,5 dan 1 diuji di tengah gerak | Untuk barang satuan periksa identitas dan jumlah. Untuk curah cocokkan massa asal, dalam perjalanan dan diterima |

📐 Kendali isi 0,5 dapat dibulatkan ke unit utuh. Kontainer dan forklift tunggal hanya memiliki kondisi ada atau tidak ada. ❓ Uji nilai ambang pada keduanya. Saat simulasi terhubung, posisi mekanis dapat kembali ke awal sementara barang tetap di penerima. Mengulang demo Studio tidak boleh dijadikan cara mengisi ulang stok Dunia.

## Bagian yang berpotensi dipakai bersama

❓ Kandidat berikut perlu pembuktian dari lebih dari satu pemakai sebelum dipisah ke komponen bersama. Belum ada pemindahan kode.

| Kandidat | Contoh pemakai | Data yang perlu disepakati |
|---|---|---|
| Silinder hidraulis | Bak jungkit, sayap, ramp | Dua titik engsel dan rentang panjang |
| Pengunci kontainer | Sasis 20 dan 40 kaki, alat angkat | Posisi sudut, arah dan status kunci |
| Pengikat dan sling | Pipa, gulungan baja, palet | Titik ikat, jalur dan pemegang beban |
| Kaki penyangga | Crane, gandengan | Urutan buka, kontak tanah dan posisi tersimpan |
| Profil sasis dan gandar | Rigid, semi, dolly | Jarak gandar, pelana, julur dan batas kemudi |
| Ruang kerja | Pintu, bak, crane, ramp | Ruang yang dipakai tiap fase dan kapan dilepas |
| Perpindahan muatan | Dek, alat, lapangan, gudang | Identitas, jumlah, pemegang dan pembatalan |
| Prasyarat gerak | Kendaraan, alat, fasilitas | Kondisi izin, alasan tertahan dan cara kembali |

Lihat [rencana pengujian lintas terminal](rencana-armada.md#uji-operasi-lintas-terminal), [analisis belokan](gerak-kendaraan.md) dan [pemetaan usulan terhadap aturan aktif](../../catatan/temuan.md#kendaraan-pelabuhan).
