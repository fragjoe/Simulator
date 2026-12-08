# Lingkup Proyek: Terminal Curah Kering Biji-Bijian

> File ini menjadi acuan bersama untuk **model domain**, **spesifikasi aset**, **rakit dunia**, dan **adegan video**.

## 1. Tujuan, Produk & Penonton

- **Hasil akhir:** video edukasi 3D (format landscape utama) yang dirender *offline* dari skenario [👤].
- **Target penonton:** **masyarakat umum & pemula** [👤] — alur perpindahan muatan harus mudah ditangkap sekilas secara visual, dan setiap istilah teknis pelabuhan dijelaskan dengan bahasa sederhana.
- **Pelabuhan *custom*:** tata letak terminal dirancang logis untuk edukasi, tidak meniru pelabuhan tertentu secara persis [👤].

## 2. Fokus Komoditas & Alur (*Flow*)

- **Komoditas utama:** **curah kering biji-bijian / pangan** — khususnya **gandum** (*wheat*) dan **jagung** (*corn/maize*) [👤].
  - Konsekuensi visual utama: seluruh jalur penyimpanan dan pemindahan setelah penuangan bersifat **tertutup dan terlindung dari hujan & debu**, memakai **silo** dan gudang tertutup (berbeda dari terminal batu bara yang terbuka) [📐].
- **Arah alur yang disimulasikan:** **keduanya (bongkar dan muat sekaligus)** [👤]:
  1. **Alur bongkar (*unloading*):** kapal → alat bongkar (*grab crane* + *eco-hopper* **sekaligus** *ship unloader* penyedot/mekanis) → *conveyor* tertutup (atau truk curah melewati jembatan timbang) → *bucket elevator* → silo / gudang tertutup [👤].
  2. **Alur muat (*loading*):** silo / gudang tertutup → *conveyor* tertutup → *shiploader* di rel dermaga → palka kapal [👤].

## 3. Kelas Kapal & Keadaan Khusus

- **Kelas kapal yang didukung:** **semua kelas utama** — mulai dari **tongkang (*barge*)**, **Handysize**, **Supramax/Ultramax**, hingga **Panamax** — diatur melalui parameter ukuran dermaga dan pilihan kapal di skenario [👤].
- **Keadaan khusus yang masuk cakupan:**
  - **Skenario hujan:** operasi bongkar/muat dihentikan, lengan alat ditarik keluar, dan tutup palka kapal (*hatch cover*) segera ditutup rapat untuk melindungi biji-bijian dari air; jalur *conveyor* tertutup tetap aman [👤].
  - **Pasang surut & perubahan sarat (*draft*):** ketinggian kapal naik saat dibongkar dan turun saat dimuat, sehingga lengan *shiploader/unloader* dan tali tambat harus menyesuaikan [📐].
  - **Pengendalian debu:** penyaring debu pada *eco-hopper* dan cerobong teleskopik yang turun dekat permukaan tumpukan [📐].

## 4. Batasan (Di Luar Cakupan Saat Ini)

- Bukan tiruan pelabuhan komersial tertentu [👤].
- Tidak mensimulasikan proses administrasi, bea cukai, atau transaksi bisnis [❓].
- Aset lama (`container`) tetap disimpan di proyek, tetapi **bukan** bagian dari alur utama curah kering biji-bijian [👤].

## 5. Glosarium Pemula (Untuk Narasi Video)

| Istilah | Penjelasan sederhana |
|---|---|
| **Curah kering (*dry bulk*)** | Muatan padat dalam jumlah besar yang tidak dibungkus karung/peti kemas (misalnya butiran gandum atau jagung). |
| **Palka (*cargo hold*)** | Ruang besar di dalam lambung kapal tempat menampung muatan biji-bijian, ditutup dengan *hatch cover*. |
| ***Grab crane*** | Derek dengan capit kerang (*clamshell grab*) untuk menyendok muatan dari dalam palka kapal. |
| ***Eco-hopper*** | Corong penampung di dermaga yang dilengkapi tirai karet penahan debu dan penyaring udara (*baghouse filter*). |
| ***Ship unloader*** | Alat bongkar kapal menerus (menyedot dengan udara atau mengangkat dengan rantai/sekrup) tanpa jeda capit. |
| ***Shiploader*** | Alat bermenara di rel dermaga dengan lengan panjang dan corong turun untuk mengisi palka kapal. |
| ***Conveyor* tertutup** | Jalur sabuk/rantai berjalan di dalam terowongan pelindung agar biji aman dari hujan dan debu tidak terbang. |
| ***Bucket elevator*** | Lift ember tertutup untuk mengangkat biji-bijian secara tegak lurus ke puncak silo yang tinggi. |
| **Silo** | Tabung penyimpan raksasa (baja bergelombang atau beton) dengan pengatur suhu dan sirkulasi udara. |
| ***Angle of repose*** | Sudut kemiringan alami tumpukan biji saat dituang (tidak bisa menumpuk terlalu curam). |
| ***Draft* (sarat kapal)** | Kedalaman bagian kapal yang terendam air (berubah antara saat muatan penuh dan kosong). |
| ***DWT* (*Deadweight Tonnage*)** | Total bobot maksimum yang bisa dibawa kapal (muatan, bahan bakar, air tawar, awak, dan perbekalan); menjadi patokan kelas ukuran kapal curah. |
| ***Geared*** | Kapal curah yang memiliki crane sendiri di atas dek sehingga bisa bongkar muat mandiri tanpa alat dermaga. |
| ***Gearless*** | Kapal curah tanpa crane di dek; bongkar muatnya sepenuhnya mengandalkan alat di dermaga. |
| ***Self-unloader*** | Kapal curah dengan sistem *conveyor* dan lengan penuang sendiri untuk membongkar muatan ke darat tanpa crane atau *grab*. |
