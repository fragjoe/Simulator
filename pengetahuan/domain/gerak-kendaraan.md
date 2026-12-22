# Gerak kendaraan dan giliran di jalan pelabuhan

23 Desember 2026 · §211 · Analisis untuk simulator. Belum mengubah aturan LL atau kode simulasi.

👤 Joe melihat SUV staf mengambil ancang-ancang seperti truk panjang dan menduga kendaraan lain tertahan tanpa perlu. Ada tiga hal yang perlu diukur terpisah. Kapan mobil mulai menggeser jalur, seberapa lebar badan menyapu jalan, dan siapa yang disuruh menunggu oleh pengatur simpang. Mobil yang tampak berbelok lebar belum membuktikan bahwa mobil itu menyebabkan antrean.

## Apa yang sudah berbeda

📐 Angka berikut berasal dari [profil simulasi](../../src/sim/kendaraan-profil.js), bukan ukuran pabrikan. Kolom terakhir dihitung dari jarak gandar dibagi tangen 35° sesuai rumus kemudi di [pengemudi](../../src/sim/pengemudi.js). Ini perkiraan radius lintasan pusat gandar belakang pada batas kemudi. Angka ini tidak mencakup sudut bumper, spion atau sapuan trailer.

| Kendaraan | Jarak gandar (m) | Lebar profil (m) | Radius model (m) |
|---|---:|---:|---:|
| SUV staf | 2,78 | 1,90 | 3,97 |
| Pikap patroli | 3,08 | 2,00 | 4,40 |
| Tipper | 5,16 | 2,60 | 7,37 |
| FT rigid 6×4 | 5,76 | 2,60 | 8,23 |
| Kepala hopper | 4,13 | 2,60 | 5,90 untuk kepala saja |

Hopper juga memiliki jarak sambungan ke pusat tandem trailer 9,91 m dan batas artikulasi 70°. Kepala yang bisa berbelok rapat tetap dapat menarik roda trailer ke bagian dalam tikungan. Berat muatan perlu memengaruhi kecepatan dan pengereman. Berat saja tidak memperpanjang jarak gandar. Muatan yang menjorok memang mengubah ruang yang dibutuhkan.

## Mengapa ancang-ancang bisa terlihat sama

- 📐 [Jaringan lajur](../../src/sim/jaringan-lajur.js), bagian TURN_OFF, laneTargets, buildLanePath dan laneifyRoute. Saat belok kanan biasa dari pusat lajur kanan +2,15 m, SUV, pikap dan truk rigid sama-sama menargetkan −0,60 m relatif terhadap sumbu jalan. Selisih target 2,75 m. Gandeng menargetkan −2,20 m, selisih 4,35 m. Target hanya masukan sebelum penghalusan. Angka tersebut bukan jarak geser aktual.
- Belok kiri berbeda. Mobil dari kanan tetap menargetkan +2,15 m, dari kiri tetap −2,15 m. Ada pengecualian untuk gerbang, jalur bebas timbang, putar balik dan tikungan tertentu. Jangan menerapkan koreksi kanan pada semua belokan.
- Pencarian lengkungan sekitar ±6 sampel dan dua perataan masing-masing ±10 sampel memakai titik berjarak sekitar 1 m. Perubahan dapat mulai terasa jauh sebelum busur. Sesudah itu posisi diratakan lagi sekitar ±3 m, lalu kemudi dihaluskan menurut jarak gandar. Mengurangi animasi sudut ban saja akan membuat arah ban berbeda dari jalur badan.
- [Rute staf](../../src/sim/jaringan-lajur.js) masuk lewat buildLanePath tanpa pemilih lajur khusus. Angka 70 m untuk melihat belokan berikutnya pada ruas yang memakai lanePicker tidak otomatis berlaku untuk staf. Angka 14 pada buildSmoothPath adalah jumlah langkah per sudut. Banyak titik rute staf memakai radius 9 m. Parkir mundur OB Control memakai busur tersendiri 4,2 m (§172).
- Di sekitar timbang, jalur bebas ditargetkan ke kiri antara X −142 dan −40 di ruas Z −152 dan −166. Uji transisi ujung jalur ke belokan berikutnya secara terpisah. Geser untuk melewati W, pindah lajur dan membuka belokan harus dapat dibedakan dalam catatan perjalanan.

## Mengapa kendaraan lain berhenti

📐 [Simpang](../../src/sim/simpang.js), [konflik](../../src/sim/lalu-lintas-konflik.js), [langkah agen](../../src/sim/lalu-lintas-agen.js) dan [pemunculan kendaraan](../../src/sim/lalu-lintas-spawn.js).

| Petunjuk | Arti dan pemeriksaan |
|---|---|
| held | Kendaraan lain sudah memegang giliran pada lintasan yang dianggap bersilangan atau area manuver khusus. Catat siapa pemegangnya, kapan masuk dan kapan ekornya keluar. |
| fifo | Ada penunggu lebih dahulu dengan arah yang dianggap berkonflik. Periksa apakah ia masih bisa maju. |
| exit | Jalan keluar belum cukup menampung kendaraan. Telusuri antrean setelah simpang dan slot tujuan. |
| blockedBy | Ada kendaraan dalam jarak kurang dari 8 m menurut pemeriksa depan. Ini petunjuk, belum tentu pembatas kecepatan yang menang. |
| zoneHold atau blockedByEquip | Ada koridor kerja atau alat bergerak. Periksa waktunya terhadap posisi alat. |
| Pelayanan, palang, parkir | Staf dijadwalkan berhenti 3 detik di GH jika titik henti ditemukan. Pisahkan dari jeda pindah gigi, antre timbang, pesanan lokasi dan berhenti terpaksa. |

Pemeriksa depan memeriksa lintasan hingga maksimum antara 24 m dan 4 × kecepatan dalam m/dtk + 14 m. Ia membandingkan jalur masa depan dengan posisi badan lain saat ini. Menemukan hambatan di depan tidak berarti langsung berhenti. Pengatur simpang mulai meminta giliran pada jarak maksimum antara 10 m dan v²/(2 × perlambatan nyaman) + 6 m. Keduanya dapat aktif bersamaan.

Simpang mengambil sampel tiap 0,5 m, membandingkan jarak jalur dengan jumlah setengah lebar + 0,60 m, dengan pengecualian iring-iringan dan manuver. Ambangnya 2,50 m untuk SUV–SUV dan 2,85 m untuk SUV–truk. Kotak berdekatan bisa dipesan bersama bila sela kurang dari panjang badan + 3 m. Kotak biasa dilepas per kotak setelah ekor melewati batas ditambah 0,60 m. Pengaturan ini sudah memperhitungkan sebagian perbedaan ukuran. Jarak dua garis lintasan belum menjelaskan seluruh sapuan atau waktu dua badan berada di titik yang sama.

## Pengukuran Orca 23 Desember 2026

📐 Uji terisolasi satu belokan kanan 90°. Titik pusat jalan (0,50) → (80,50) radius 9 m → (80,130), tanpa kerucut, kendaraan atau kanstin. Gunakan buildLanePath untuk mobil, buildSmoothPath dengan 14 langkah lalu laneifyRoute untuk truk, swingWide hanya untuk hopper. Jalankan bakeTrack bawaan. Ukur pusat gandar belakang tiap 0,5 m. Awal ancang-ancang didefinisikan untuk perbandingan ini saja sebagai titik pertama Z di bawah 52,05 m, yaitu bergeser lebih dari 10 cm dari posisi awal Z 52,15. Busur garis tengah mulai X 71 m.

| Profil | Mulai bergeser sebelum busur | Geser maksimum ke luar dari garis lurus awal | Puncak kemudi absolut | Sampel dibatasi |
|---|---:|---:|---:|---:|
| SUV | 21 m | 1,96 m | 20,27° | 0 |
| Pikap | 21 m | 1,96 m | 22,26° | 0 |
| Tipper | 21 m | 1,96 m | 34,44° | 0 |
| FT rigid 6×4 | 21 m | 1,96 m | 35° | 11 |
| Hopper gandeng | 22 m | 3,24 m | 26,98° | 0 |

**Kesimpulan:** pada contoh ini SUV mengambil ruang selebar truk rigid diukur dari perpindahan gandar, meski setir berbeda. FT mencapai batas kemudi. Model saat ini tetap mengikuti jalur yang sudah dihitung walau setir dibatasi. Angka 11 adalah sampel pada tikungan buatan, bukan 11 pelanggaran di Dunia.

📐 Percobaan pembanding dalam memori tab uji, nilai awal dikembalikan. Dengan setTurnOffsets untuk car −1,50 (target kanan +1,50 m), SUV bergeser 0,42 m dan setir mencapai 21,81°. Dengan car −2,15 (target tetap di pusat lajur), pergeseran keluar praktis nol dan puncak 22,01°. Tidak ada sampel SUV mencapai batas. Ini menunjukkan potensi mengurangi ancang-ancang. Belum membuktikan bebas kanstin atau memperpendek antrean. Jalur staf yang sudah dibuat saat modul dimuat tidak otomatis berubah oleh percobaan tersebut.

### Antrean di Dunia

📐 Metode mengikuti bagian inisialisasi [cek-lalin](../../tools/qc/lalin/cek-lalin.mjs) dalam tab Orca terpisah. Ramai, suasana, seed 7, 160 detik awal, sim.update(0.1). Catat sampel kendaraan aktif dengan v < 0,1 m/dtk di luar park dan dwell, bila staf terlibat sebagai penunggu atau pihak yang disebut jInfo.who atau blockedBy. Waktu di bawah adalah akumulasi sampel, bukan durasi yang pasti dapat dihemat.

- STAF-1 di plaza sekitar (−25,−181) tercatat held oleh PATROLI-2 selama 2,6 detik. STAF-3 di belakang mencatat STAF-1 selama 2,6 detik. Ini contoh antrean yang bisa merambat.
- STAF-3 sekitar (−130,−150) tercatat held oleh STAF-2 di eSel selama 54 sampel mulai detik 37,2, lalu exit selama 6 sampel. Di lintasan bawaan, STAF-2 masuk dari Z sekitar −166 dan STAF-3 dari −152. Titik keluar kotak menurut trackChains sekitar (−154,15,−147,06) dan (−153,00,−147,39), hanya 1,20 m terpisah. Kedua lintasan mendekat saat bergabung. Pemeriksa konflik punya alasan menahan salah satunya. Kedua titik itu bukan posisi pada waktu bersamaan.
- Ketiga staf terpantau parkir pada akhir uji. Tidak ditemukan bukti cukup bahwa truk berhenti sia-sia karena staf. Satu seed, tanpa pembanding waktu kedatangan, tidak mengukur semua keadaan. Pemeriksaan ini bukan QC lalin penuh.

## Rencana pembuktian sebelum revisi

❓ Mulai dari geometri, kemudian nilai keputusan berhenti. Jangan mengecilkan semua jarak aman atau membebaskan mobil kecil dari aturan simpang.

1. Buat lintasan paling rapat di lajur sendiri untuk SUV dan pikap. Uji posisi badan, roda, ujung depan, ekor dan muatan sepanjang busur. Bila kurang ruang, tambah bukaan sedikit demi sedikit. Pada ruas sempit yang tetap gagal, pilih rute lain. Buat profil tersendiri untuk van, ambulans, pemadam, penyapu dan rigid 4×2 sebelum mengikutkannya ke Dunia.
2. Untuk rigid panjang, periksa radius dan laju perubahan setir sebelum menerima jalur. Untuk gandeng, periksa roda dalam trailer, sapuan ekor keluar, sudut sambungan dan posisi trailer saat mulai mundur. Uji pada kedua arah. Bedakan ancang-ancang dari pindah lajur dan aksi menyalip. Pertahankan aturan lajur kanan serta pengecualian eSel, e134 dan j96R sampai terbukti aman (§167, §170).
3. Pisahkan jarak mulai merencanakan, saat benar-benar menggeser badan, saat meminta giliran dan saat mulai mengerem. Periksa apakah dua kendaraan benar-benar memakai ruang yang sama pada waktu yang bertumpang tindih. Uji lewat bersamaan hanya pada jalur terpisah dengan jalan keluar tersedia. Saat antrean berhenti, pertahankan prioritas, ruang ekor dan larangan menutup kotak.
4. Rekam per kejadian ID, waktu masuk dan keluar, lajur, kecepatan, sudut roda dan sambungan, batas kemudi terlampaui, jarak ke tepi dan kendaraan, giliran, penghalang, ruang keluar, semua batas perlambatan dan pembatas akhir. Bedakan berhenti wajib, mengikuti antrean, konflik nyata dan dugaan menunggu berlebih. Putar ulang kejadian tanpa satu penghalang untuk menguji penyebab. Jangan menghitung semua held sebagai pemborosan.
5. Bandingkan kondisi awal, profil mobil saja, lalu profil ditambah aturan giliran percobaan, dengan urutan kedatangan sama. Ukur detik tunggu per kendaraan, persentil 95, jumlah berhenti, waktu menguasai simpang, panjang antrean dan tonase. Periksa juga kendaraan yang paling lama tertahan. Hindari perbaikan rata-rata yang membuat truk kehilangan giliran.
6. Uji gerbang GH, bypass W, eSel, e134, j96R, putar balik, SP_9 dan SP_10, parkir mundur staf, SH1–SH4, antre RP, pintu gudang, patroli menyalip dan koridor alat. Sertakan mobil lurus sebelah mobil belok, dua mobil bergabung, SUV di samping trailer, dan trailer bermuatan panjang. Cek sumbu +X kiri layar bila +Z ke atas.
7. Sesudah perubahan kode simulasi kelak, jalankan QC lalin cepat selama iterasi dan penuh di akhir sesuai [pemilihan QC](../../skills/inti/_bersama/pilih-qc.md). Semua LL-01–11 tetap berlaku. Tambahkan laporan sapuan dan batas kemudi per profil tanpa mengubah anggaran atau aturan sekarang.

Lanjutan → [Rencana parameter dan animasi armada](rencana-armada.md).
