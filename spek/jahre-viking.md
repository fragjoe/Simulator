# Spesifikasi · Kapal Tanker Jahre Viking

**Status** · 👤 Disetujui 17 Desember 2026 · JV · REF-042.

## 1. Kapal dan batas percobaan

- 👤 Acuan **Jahre Viking (IMO 7381154)** sebagai tanker setelah rekonstruksi Keppel 1991 dan sebelum konversi menjadi Knock Nevis pada 2004. Gunakan tulisan **JAHRE VIKING** sesuai foto fase ini.
- 👤 Identitas aset `jahreViking`, label **Kapal Tanker Jahre Viking**, kategori Kapal & Aset Air. Satu kapal dan satu konfigurasi visual. Cakupan usulan adalah eksterior lengkap termasuk lambung bawah air. Denah tangki dipakai untuk memahami susunan kapal, sementara interior penuh berada di luar cakupan usulan.
- [Paket referensi dan tabel sudut](../referensi/kartu/jahre-viking.md) · [Indeks foto](../out/percobaan/seawise-giant/indeks.jpg) · [Lembar data kapal](../out/percobaan/seawise-giant/gambar/01-data-jahre-viking.jpg) · [Denah tangki](../out/percobaan/seawise-giant/gambar/02-susunan-tangki.jpg)

## 2. Arah, ukuran, dan patokan posisi

- 👤 Haluan `+X`, buritan `−X`, sisi kiri kapal `−Z`, sisi kanan kapal `+Z`, atas `+Y`. Satu unit sama dengan satu meter.
- ❓ Titik nol mendatar di tengah panjang keseluruhan dan pada garis tengah kapal. `y = 0` adalah muka air pada pasang nol.
- 📐 Panjang keseluruhan **458,45 m**, panjang antara garis tegak **440,015 m**, lebar pada garis acuan konstruksi **68,80 m**, tinggi lambung acuan **29,80 m**, sarat musim panas **24,611 m**, titik tertinggi **75,00 m dari lunas**. Pada muatan penuh dan pasang nol, lunas acuan berada di `y = −24,611` dan titik tertinggi di `y = 50,389`. Angka tinggi lambung acuan tidak diterapkan sebagai tinggi seluruh dek.
- 📐 Stasiun pusat manifold **227,55 m dari haluan**, pusat sambungan **31,50 m di atas lunas**. Stasiun anjungan **399,45 m dari haluan**. Bidang yang dimaksud oleh patokan anjungan belum jelas dan akan diperiksa terhadap siluet sebelum menetapkan tepi bangunan. [Lembar data](../out/percobaan/seawise-giant/gambar/01-data-jahre-viking.jpg)

## 3. Bentuk besar dan urutan rakit

Lambung panjang dengan bagian tengah sejajar, umbi di haluan, dek muatan memanjang, dan bangunan atas bertingkat dekat buritan. Jalur pipa tengah dan dinding penguat memanjang memberi ciri visual pada dek. Foto kapal dan stasiun dari lembar data dipakai bersama untuk menempatkan bentuk besar. [Profil samping](../out/percobaan/seawise-giant/gambar/J19.jpg) · [Foto Keppel](../out/percobaan/seawise-giant/gambar/04-keppel.jpg) · [Dek dari anjungan](../out/percobaan/seawise-giant/gambar/J15.jpg)

| Urutan dan bagian | Bentuk, penopang, dan material yang diusulkan | Bukti dan cara cek |
| --- | --- | --- |
| 1. `hull`, `bulbousBow`, `stern` | Kulit baja dengan penampang melintang menyambung mulus. Umbi menyatu dengan haluan, buritan menyempit menuju poros. Bevel diterapkan pada tepi pelat yang terlihat sesuai preset baja. | 📐 Ukuran utama. 📷 [Profil](../out/percobaan/seawise-giant/gambar/J19.jpg), [galangan](../out/percobaan/seawise-giant/gambar/J04.jpg). ❓ Penampang asli belum ditemukan. |
| 2. `mainDeck`, `deckGirders`, `tankAccessHatches` | Dek pelat menempel pada lambung. Balok penguat memanjang, tutup akses tangki, dan fondasi alat mengikuti permukaan dek. | 📷 [J11](../out/percobaan/seawise-giant/gambar/J11.jpg), [J16](../out/percobaan/seawise-giant/gambar/J16.jpg). 📐 [Denah tangki](../out/percobaan/seawise-giant/gambar/02-susunan-tangki.jpg), sebatas bagian yang tergambar. |
| 3. `propeller`, `propellerNozzle`, `rudder`, `anchorGear`, `cargoDerricks` | Baling-baling terpasang pada poros di dalam nozel. Kemudi bertumpu pada sumbu putarnya. Mesin jangkar dan lengan derek bertumpu pada fondasi dek. | 📐 Baling-baling Ø 9 m, lima daun, putar kanan. Dua derek berboom 22 m. 📷 [Dek haluan Keppel](../out/percobaan/seawise-giant/gambar/04-keppel.jpg). ❓ Geometri persis nozel, daun baling-baling, engsel derek, dan kemudi. |
| 4. `superstructure`, `bridgeWings`, `funnel` | Tingkat bangunan atas bertumpuk di buritan. Sayap anjungan mengikuti struktur penopangnya, kusen kaca mengikuti tiap bukaan. | 📷 [Buritan J08](../out/percobaan/seawise-giant/gambar/J08.jpg), [galangan Keppel](../out/percobaan/seawise-giant/gambar/04-keppel.jpg). ❓ Ukuran tiap tingkat dan sudut kaca. |
| 5. `cargoPipeRack`, `cargoManifold`, `railings`, `navigationMast` | Pipa mengikuti jalur dek dengan penyangga yang terlihat. Flens sambungan dibuat berdimensi dan pagar dipasang pada titik tumpu. | 📐 Empat jalur sambungan muatan nominal 20 inci pada lembar data. 📷 [J15](../out/percobaan/seawise-giant/gambar/J15.jpg), [J16](../out/percobaan/seawise-giant/gambar/J16.jpg), [foto dek dekat](https://www.shipspotting.com/photos/1053865). ❓ Diameter luar dan koordinat tiap flens. |

## 4. Warna, parameter, gerak, dan titik sambung

- 📷 Acuan warna adalah foto tanker Jahre Viking, dengan lambung dan dek merah oksida, bangunan atas krem muda, serta aksen cerobong dan sekoci dari foto. ❓ Nilai warna dan kekasaran permukaan dipilih setelah dibandingkan dengan foto fase yang sama, dengan material prosedural bersama SIMULATOR.
- 👤 Muatan 0–100% dapat diatur dari panel Joint. Pilihan awal di Parameter meliputi penuh, setengah, kosong dengan ballast dan inspeksi lambung tanpa air. Posisi air, badan kapal dan titik sambung mengikuti pasang surut.
- 📐 [Data kapal](https://supertankers.aukevisser.nl/12d6cdff0.jpg) mencatat sarat musim panas 24,611 m, panjang sisi sejajar 280 m saat bermuatan dan 261 m saat ballast. Angka 12,529 m adalah sarat buritan untuk merendam baling-baling. ❓ Saat kosong dengan pemberat, model memakai perkiraan sarat rata 12,8 m. Tidak ada perbedaan sarat depan dan belakang. Muatan mengubah volume air yang dipindahkan secara proporsional antara dua batas, menggunakan luas irisan lambung pada 101 ketinggian. Persentase ini tidak menunjukkan tonase atau isi tangki tertentu.
- 👤 Demo memutar baling-baling dan radar serta membelokkan kemudi. Dua derek selang dan kedua jangkar dikendalikan secara terpisah. 📐 Panjang lengan 22 m dan diameter bahan rantai 132 mm. ❓ Batas angkat 54° dari posisi parkir, ulur kait hingga batas aman model, turun jangkar 16 m untuk inspeksi, sudut kemudi ±32° dan tempo demo diperkirakan. Simulasi tidak menghitung tegangan rantai atau penjangkaran ke dasar laut.
- ❓ Usulan titik sambung `portCargoManifold` dan `starboardCargoManifold` di zona pusat manifold, keluar ke `−Z` dan `+Z`. Lokasi persis keempat mulut sambungan mengikuti pengecekan foto dan lembar teknis. `bowMooring` dan `sternMooring` mengikuti posisi pengarah tali yang terlihat pada fase ini.

## 5. Pemeriksaan dan bukti visual

- Cek panjang, lebar, garis air, dan posisi manifold. Cek lambung rapat, normal menghadap keluar, dan celah putaran baling-baling terhadap nozel serta kemudi.
- Cocokkan siluet samping, massa haluan dari foto Keppel, dek dari J11/J15/J16, dan muka buritan dari J08. Untuk percobaan img2threejs, catat detail yang tadinya mudah terlewat, misalnya **📷 J16, jalur pipa tengah → `cargoPipeRack` → cek dari atas dek**, supaya hasilnya bisa dinilai dari foto dan bagian 3D yang sama.
- [Perbandingan visual di Orca](../out/qc/visual/jv/laporan.html) dan catatan §130. Sumber yang masih terbuka adalah gambar garis lambung, ukuran bangunan atas, serta profil nozel dan kemudi. Detail yang perlu diperkirakan dicatat sebagai ❓ di spek dan di kode saat pembuatan.

**Persetujuan mulai bangun** · [x] Disetujui 17 Desember 2026.

Foto lokal berada di folder percobaan yang diabaikan Git. Tautan arsip publik tersedia di [kartu REF-042](../referensi/kartu/jahre-viking.md).
