# Performa Dunia dan Client

> Pelajaran dari studi Low Sun dan pengukuran 22 Desember 2026 (HISTORI §186–191). Batas segitiga per aset ada di [anggaran-performa.md](../skills/inti/_bersama/anggaran-performa.md).
> Semua angka 📐 berasal dari Mac M3 lewat Orca. ❓ PC Windows, HP dan sesi panjang belum diukur.

## 1. Apa yang memberatkan

- 📐 Awalnya penahan utama adalah **prosesor yang menyiapkan ribuan perintah gambar** (sekitar 75–90% waktu frame), bukan resolusi. Memotong piksel setengah tidak jelas mempercepat.
- 📐 Setelah bagian diam digabung, penahan kamera umum pindah ke **kartu grafis**, dengan sekitar 8 juta segitiga tergambar. Langkah penghematan berikutnya harus mengurangi segitiga.
- 📐 Biaya memperbarui seluruh bayangan tiap frame, sebelum dua peta dipasang (WebGPU, AO mati). Studio masih memakai cara ini.

| Kamera | Bayangan beku | Diperbarui tiap frame | Perintah gambar |
|---|---|---|---|
| Umum | 23,5 ms | 34,7 ms | 3.303 → 5.854 |
| Dekat gerbang | 11–13 ms | 30–37 ms | 598 → 3.149 |

- 📐 Penghematan saat satu kelompok disembunyikan, kamera umum, bayangan beku / diperbarui: gudang dan gerbang 6 / 12 ms, silo dan konveyor 4 / 7–8 ms, dermaga 2 / 5 ms, laut 2 / 3 ms. Kendaraan, kapal kecil dan dekorasi kecil pengaruhnya. Selisih beberapa milidetik tidak pasti.
- ❓ §160 mencatat pembaruan bayangan hanya menambah 0,3–1 ms. Hasil Mac jauh lebih besar, jadi manfaat di PC perlu diukur sendiri.

**Setelah segitiga dikurangi (§199).** 📐 Penghematan waktu satu frame bila satu unsur dimatikan, dari dasar 30–40 ms. Selisih di bawah 3 ms tidak pasti.

| Unsur dimatikan | Umum | Silo | Gerbang |
|---|---|---|---|
| Semua bayangan | 8 ms | 10 ms | 12 ms |
| Hanya bayangan benda bergerak | 2–5 ms | 1–4 ms | 5–6 ms |
| Semua bahan diganti PBR abu-abu, bayangan tetap | 2–5 ms | 4 ms | 3 ms |
| Piksel menjadi seperempat | 0–1 ms | 0–3 ms | tidak pasti |
| Penghalus tepi | tidak pasti | tidak pasti | tidak pasti |

- 📐 Bayangan benda bergerak digambar dari sekitar 680 bagian terpisah, terbanyak crane, kapal tunda, hopper dan kendaraan. Sisanya kemungkinan biaya membaca tiga peta bayangan di setiap permukaan (❓ belum diukur terpisah).
- ✅ §200: peta bayangan dibaca seperlunya, dan bagian bergerak digabung khusus untuk bayangan. 📐 Satu frame 8–12% lebih cepat saat kapal dibongkar.

## 2. Pelajaran dari Low Sun

📐 Dari membaca kodenya. Gamenya tidak dijalankan, jadi kelancarannya bukan hasil ukur kita. Low Sun memakai WebGPU langsung tanpa Three.js. Yang diambil tekniknya, ditulis ulang dengan TSL.

- Sekitar 72 juta segitiga adalah isi dunia bila semuanya berdetail penuh, bukan yang digambar. Penghematannya dari versi sederhana untuk jarak jauh dan pemeriksaan setiap salinan terhadap kamera.
- Contoh LOD: satu jenis pohon 12.777 → 2.658 → 6 segitiga.
- Kameranya menyusuri satu jalan. Kamera kita bebas dan bisa melihat seluruh pelabuhan, jadi hasilnya tidak akan sama.
- Model, tekstur foto dan cahaya jadi dari berkasnya **tidak dipakai**, karena aset kita prosedural murni.

| Teknik | Status di Client |
|---|---|
| Bayangan diam dan bergerak dipisah, peta tajam di dekat kamera | ✅ §186–187, diringankan §200 |
| Bagian diam digabung, detail kecil dikurangi bertingkat | ✅ §187 |
| Riak laut jauh menjadi kekasaran permukaan | ✅ §187 |
| Irama frame yang sanggup dijaga, resolusi menyesuaikan | ✅ §187, `spek/fondasi-client.md` |
| Salinan benda berulang dipilih satu per satu | Per area 100 m, §194 |
| Versi sederhana bangunan, silo dan benda berulang dari jauh | ✅ §194, kendaraan dan kapal belum |
| Pembaruan peta bayangan dicicil di beberapa frame | Belum, peta diam jarang diperbarui |
| Terang otomatis dan warna film | Belum |
| Penghalus antar-frame (TAA) | 👤 Ditunda |

**Alasan TAA ditunda.** Tidak menambah kecepatan selama piksel bukan penahan. Perlu arah gerak tiap benda, dan ❓ truk, tali, ombak serta buih berisiko tampak berekor. Client memakai MSAA. Jika dicoba nanti, pasang sebagai pilihan di **Kualitas**.

## 3. Bagian yang tidak terlihat

| Keadaan | Perlakuan di Client |
|---|---|
| Bangunan di luar kamera | Dilewati per petak 100 m |
| Terlalu kecil karena jauh | Dilewati bertahap, 13 tingkat |
| Pohon, lampu, pagar, fender, bollard dan pelampung | Dilewati per area 100 m bila kelompoknya di atas 8.000 segitiga |
| Tertutup benda lain atau di dalam bangunan | Tetap digambar |

❓ Usulan yang **belum disetujui**, berurutan:
1. Buang bagian dalam yang tidak pernah terlihat. Data dulu, dan amankan bagian dalam gudang karena pintunya terbuka.
2. Lewati benda yang tertutup bangunan. Paling akhir, karena hitungannya menambah beban dan kamera atas jarang terbantu.

## 4. Cara mengukur dan memeriksa

- Buka paling banyak dua tab Dunia. Pada Mac ini dua tab sudah memakai swap, dan tab yang baru dibuka bisa 3–10 kali lebih lambat sampai beberapa menit. Bandingkan hanya tab yang seumur, dan tukar urutannya bila hasilnya janggal (§194).
- Ukur dulu sebelum memilih perbaikan. Dugaan awal bahwa LOD paling berpengaruh ternyata keliru.
- Matikan satu kelompok, catat selisihnya, lalu nyalakan kembali.
- Bandingkan versi lama dan baru **bergantian** pada kamera, resolusi dan simulasi yang sama. Tunda bila Mac sedang berat.
- Pisahkan waktu prosesor dan waktu satu frame penuh. Prosesor bisa turun jauh sementara waktu total hampir tetap.
- Angka **AO ON** di `qc.mjs dunia` (pernah 286 sampai 5.769 fps) tidak masuk akal. ❓ Mungkin alat ukur melewatkan frame. Jangan dijadikan patokan.
- Untuk penggabungan, jumlah segitiga harus sama sebelum dan sesudah, dan bagian yang bergerak dicek sepanjang skenario A dan B.
- Bayangan diperiksa lewat loop asli halaman. Memanggil loop dengan tangan tidak menaikkan nomor frame, sehingga bayangan tampak basi.
- Riak jauh yang diubah menjadi kekasaran mudah berlebihan dan melebarkan silau matahari. Bandingkan gambarnya, bukan hanya angkanya.
