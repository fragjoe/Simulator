# Rencana armada, parameter dan animasi di terminal

23 Desember 2026 · §209–211 · 👤 Joe meminta rancangan yang bisa digunakan di berbagai area pelabuhan. ❓ Seluruh pilihan dan tahapan di bawah adalah usulan simulator, kecuali yang diberi tanda 📐. Angka operasi alat masih perlu verifikasi.

## Pelaksanaan di Studio (§212)

👤 Joe meminta semua varian truk baru dan animasi kerjanya. 📐 [Daftar pilihan](../../src/assets/kendaraan/work-trucks/catalog.js) menambah 6 varian T dan 14 FT. Crane dan dek rendah berada di FT. Pilih preset, tekan ▶ atau geser kendali operasi. Setiap preset punya muatan bawaan. Pemilih jenis palet dan pagar FT berlaku pada dek standar.

❓ Mekanisme dan durasi merupakan peragaan. Beberapa gerak memakai penyederhanaan seperti muatan berkurang, terangkat tanpa alat eksternal atau pengikat disembunyikan. Matrik di bawah tetap menjadi rencana untuk pilihan dimensi dan muatan lebih luas, transfer antaraset, rute, kendali pembatalan dan sinkronisasi dengan fasilitas. Belokan dan antrean belum berubah.

## Penyesuaian Indonesia (§213)

📐 [Kartu T](../../referensi/kartu/bulk-truck.md) dan [kartu FT](../../referensi/kartu/flatbed-truck.md) memisahkan sumber produsen, contoh armada dan asumsi. T memiliki 7 pilihan kerja tambahan. FT memiliki 21. Empat T dan tiga FT awal masih tersedia. Gunakan preset di Studio dan putar animasi atau geser siklus kerja.

| Kelompok | Gerak dan pilihan di Studio |
|---|---|
| Kontainer | Pintu belakang dibuka bergantian, kembali terkunci sebelum peti diangkat. Atur sudut pintu dan tinggi angkat. Pengunci tengah 40 kaki ditarik sebelum peti turun. |
| Baja | Pengikat dan tiang dilepas, satu unit terangkat lalu kembali. Tinggi angkat dapat diatur. Termasuk jaring, gulungan kawat, turap, siku, kanal C dan pipa kotak. |
| Distribusi | Pilih kiri, kanan atau kedua sisi untuk sayap dan tirai. Platform belakang turun naik bersama baris palet. |
| Crane dan alat | Pilih arah crane. Palet tetap terangkat bila belum bebas dari dek. Forklift turun dan naik lewat ramp. Dolly membawa tiang pancang. Panjang tambahan dek teleskopik dapat diatur. |
| Curah | Sesuaikan arah selang, elevasi ulir, jumlah langkah bilah, bukaan pintu terpal atau sudut jungkit sesuai jenis. Bongkar samping dan belakang memiliki engsel berbeda. |

❓ Tiap demo mengulang siklus sendiri. Aliran, gerak pengikat dan pemindahan dengan alat di luar kendaraan merupakan ilustrasi. Belum ada perpindahan inventaris MS, perpipaan ke penerima, validasi benturan semua posisi, simulasi beban atau perubahan perilaku di jalan.

## Dasar yang dapat dipakai

📐 [T](../../src/assets/kendaraan/bulk-truck/index.js) sudah memiliki tipper dan hopper, gandum atau jagung, warna kabin, tampilan serta tingkat isi, terpal, kemudi dan putaran roda. Tipper memiliki sudut jungkit. Hopper memiliki kendali pintu, sudut gandengan, angguk trailer, kaki dan bogie. Titik sambung tersedia untuk jalur, masuk dan keluar biji.

📐 [FT](../../src/assets/kendaraan/flatbed-truck/index.js) memiliki rigid 4×2, rigid 6×4 dan semi 40 kaki, palet karung 50 kg atau jumbo bag 1 t, warna, pagar, tingkat muatan, kemudi, putaran roda dan kendali trailer. Pagar kiri, kanan dan belakang masih satu kendali. Ada titik tengah dek dan dua sisi forklift. [Profil jalan](../../src/sim/kendaraan-profil.js) baru membuat FT rigid 6×4 untuk lalu lintas. Memilih model di Studio belum membuatnya bisa menempuh semua rute.

📐 R1 mengangkut hasil bongkar kapal via H, R2 mundur ke silo SH, R3 mengantar biji ke RP, R4 melayani gudang timur dan pengantongan, R6 menembus gudang transit. Lihat [aturan rute](../../src/sim/lalu-lintas-aturan.js) dan [analisis belokan](gerak-kendaraan.md). Saat ini pemetaan isi T dan FT memakai faktor 0,85 dalam setCargo. Perlu dibedakan antara tampilan penuh, volume nyata, jumlah barang dan berat.

## Tiga tingkat pengaturan

| Panel | Yang dipilih pengguna | Yang diturunkan sistem |
|---|---|---|
| Preset cepat | Jenis pekerjaan, kendaraan, asal, tujuan, kosong atau isi, identitas armada | Kombinasi yang pernah diuji serta alasan bila fasilitas tidak cocok |
| Kustomisasi | Rigid atau kepala traktor, kabin standar/sleeper/tinggi, setir kanan/kiri, pilihan 4×2, 6×2, 6×4, 8×4, gandar trailer, bak, ukuran, warna, nomor unit, aksesori, tingkat debu | Ukuran roda, posisi gandar dan sambungan, batas kemudi, panjang menjulur, tinggi saat terlipat dan bekerja, daya angkut menurut spesifikasi yang tersedia |
| Simulasi | Pekerjaan, lajur yang diizinkan, titik antre dan layanan, sisi bongkar, parkir maju/mundur, manual atau otomatis, cuaca, jam, kepadatan dan seed | Rute layak, ancang-ancang, kecepatan per zona, jarak antre, giliran, lokasi roda berhenti, urutan kerja dan pelepasan fasilitas |

Tampilkan hanya pilihan yang berlaku. Susunan 6×4 tidak menentukan sendiri radius belok. Setiap konfigurasi memerlukan jarak gandar, lebar, julur, batas setir, posisi sambungan, jarak ke gandar trailer dan ukuran muatan. Kunci cache lintasan perlu membedakan geometri, arah, posisi awal gandengan dan muatan yang menjorok. Profil kecepatan perlu membedakan kosong, sebagian dan penuh. Bila spesifikasi belum ada, tandai belum teruji. Jangan mengarang batas tonase atau diagram beban.

## Siklus bersama di jalan dan saat berhenti

1. **Persiapan.** Pilih kendaraan dan muatan, periksa kecocokan rute, fasilitas dan ruang kerja. Untuk trailer lepas, kepala mendekat mundur, sejajarkan sambungan, tampilkan penguncian, sambungan selang dan kaki terangkat. Pisahkan status kepala, trailer dan penugasannya.
2. **Berangkat.** Animasi pintu, kaca, mesin mati/langsam/aktif, rem parkir, lampu utama, strobo, sein dan wiper sesuai keadaan. Sebelum bergerak, periksa bahwa bak, pintu, ramp, crane, kaki, selang dan pengikat berada dalam posisi perjalanan. Lampu rem mengikuti perlambatan dan lampu mundur mengikuti gigi.
3. **Di jalan.** Roda berputar dari jarak tempuh, arah putaran berbalik saat mundur. Setir mengikuti kelengkungan jalur. Gandengan mengikuti titik sambung, bogie mengikuti kemiringan dan suspensi merespons beban. Berhenti sebelum berganti arah. Hindari roda berputar saat diam dan lompatan pose saat pindah tahap.
4. **Masuk area kerja.** Pesan lokasi yang sesuai, antre tanpa menutup simpang, sejajarkan lubang, palet atau ramp dengan alat tujuan. Acuan berhenti adalah titik layanan pada badan, bukan selalu tengah kendaraan. Perhitungkan ruang sayap, bak terangkat, ekor, crane, forklift dan kendaraan yang lewat.
5. **Layani.** Diamkan kendaraan, aktifkan rem parkir dan amankan area kerja dalam simulasi. Buka perangkat yang diperlukan, pindahkan muatan, perbarui asal dan tujuan, rapikan alat, lalu lepas reservasi setelah ruang benar-benar bebas. Tampilkan waktu tunggu terpisah dari waktu kerja.
6. **Keluar atau batal.** Bila tujuan penuh, tunggu di kantong yang sesuai. Jika proses terputus, hentikan aliran, simpan posisi, jumlah dan pemegang muatan. Lanjutkan dari keadaan yang sama atau kembalikan alat ke posisi perjalanan. Saat melepas trailer, pastikan tempat parkir tersedia dan model trailer tetap berdiri saat kepala pergi.

## Matriks truk curah T

| Varian dan parameter | Jalan serta tujuan | Animasi kerja dan syarat selesai |
|---|---|---|
| Dump Truck / Tipper · bentuk bak, dinding, pintu, terpal, isi | Rigid, uji mundur SH dan posisi belakang di penerima | Gulung terpal, naikkan bak dengan silinder mengikuti engsel, buka pintu sesuai model, ubah lereng dan jumlah material, turunkan dan tutup. Periksa ruang atas. |
| End Dump Semi Trailer · panjang, gandar, pintu | Uji sapuan trailer dan kesejajaran di area bongkar | Tampilkan teleskop silinder bertahap dan putaran bak relatif terhadap rangka trailer. Batasi ke lokasi jungkit yang sesuai. |
| Hopper Trailer · kompartemen, isi dan pintu independen | R1 atau R3 setelah verifikasi. Hitung titik jatuh tiap corong terhadap RP | Buka corong terpilih, kurangi isi kompartemen itu, tutup. Bila lubang tidak menampung keduanya, maju ke titik kedua setelah pintu tertutup. |
| Walking Floor · kelompok lantai, arah, kecepatan, isi | Trailer panjang, uji pintu gudang dan ruang belakang | Buka belakang, gerakkan bilah bersama lalu kembali bergantian, majukan permukaan muatan sesuai siklus, hentikan sebelum menutup. |
| Bak tinggi berterpal · material dinding, tali, pintu samping/belakang | Pilih rigid sesuai panjang dan tinggi. Pisahkan pekerjaan karung dan biji | Lepas tali, singkap terpal, buka sisi yang dilayani. Karung dipindah per unit. Biji perlu mekanisme penerima yang cocok, jangan otomatis menjungkit bak tetap. |
| Silo Tanker · horizontal, V atau tipping, kompartemen, tutup dan sambungan | Rute ke fasilitas pneumatik yang perlu dirancang. Usulan tepung/pati, tidak otomatis cocok untuk biji utuh | Animasi pengisian atas dan pagar, sambung selang ke titik penerima, tampilkan kompresor, katup dan aliran di mode potongan. Lepas selang setelah siklus simulasi selesai. Hanya tipe tipping memiliki gerak angkat. |
| Auger Bulk Feed Truck · kompartemen dan lengan ulir | Cocokkan jangkauan dengan silo pakan tujuan | Buka lengan, putar dan naikkan, sejajarkan ujung, aktifkan ulir dan aliran dari kompartemen terpilih, kosongkan pipa lalu lipat. |
| Scrap Metal Truck · dinding tinggi, pintu, jungkit atau angkat bak | Area besi tua tersendiri bila komoditas ditambahkan | Pilih gerak sesuai konstruksi. Bak lepas berpindah dari rangka ke tanah. Scrap turun sebagai benda padat berbeda dari aliran gandum. |

## Matriks FT dan angkutan khusus

| Varian dan parameter | Batas jalan atau lokasi | Animasi kerja |
|---|---|---|
| Flatbed 4×2, 6×4, semi · panjang dek, pagar terpisah | Uji masing-masing pada gudang dan BU. Semi perlu uji pintu dan sapuan tersendiri | Lipat sisi yang dipakai, forklift mendekat, masukkan garpu, angkat satu palet, mundur dan kosongkan zona sebelum pagar naik. |
| Stake Flatbed · tiang lepas, dudukan dan pembatas depan | Besi beton, pipa dan balok MS. Hitung julur aktual | Tampilkan pengikat dan tiang sisi layanan berpindah ke tempat simpan. Angkat bundel dari bantalan, sisakan tiang sisi lain sesuai model. |
| Pipe Carrier · diameter dan susunan | Periksa lebar dan tinggi beserta dudukan | Perlihatkan pipa berlapis, dudukan dan pengganjal. Pindahkan unit terpilih bersama alat angkat yang cocok. |
| Long Flatbed dan Heavy Duty Flatbed · dek panjang atau diperkuat | Balok H atau pelat. Bedakan kebutuhan panjang dari kapasitas berat | Susun bantalan dan muatan per lapisan. Angkat pelat atau balok tanpa ikut mengangkat rak lapangan. |
| Steel Coil Carrier · cekungan, arah sumbu dan jumlah coil | Periksa posisi massa serta ruang alat di samping/atas | Tempatkan coil ke dudukan, tampilkan pengganjal dan pengikat. Saat bongkar, alat khusus mengambil satu gulungan. |
| Wing Box · sayap kiri/kanan dan pintu belakang | Periksa ruang atas dan samping gudang | Buka satu atau dua sayap dengan silinder, izinkan forklift setelah bukaan cukup, tutup setelah forklift keluar. |
| Curtain Side · arah tirai, tiang geser dan gesper | Pilih sisi aman menuju gudang | Lepas gesper, lipat tirai bertahap, geser tiang, layani palet, kembalikan tiang dan kencangkan tirai. |
| Box Truck · pintu, platform angkat opsional | Cocokkan tinggi dek dan akses belakang | Ayun pintu, buka platform, naik-turunkan palet bersama platform, lipat setelah kosong. |
| Container Chassis · 20/40 kaki, pengunci dan kontainer C | Verifikasi pola pengunci, fasilitas angkat dan posisi kontainer | Sejajarkan sudut kontainer, turunkan, ubah status pengunci. Saat bongkar, buka pengunci sebelum kontainer diangkat. |
| CT · crane lipat/teleskopik depan atau belakang, kait, sling, grab atau spreader | Pesan jangkauan kaki dan lintasan beban, cocokkan alat serta diagram beban yang tersedia | Kaki keluar dan turun, menara berputar, lengan menekuk atau memanjang, kait turun, beban berpindah, alat dilipat. Blokir kombinasi belum diverifikasi. |
| LB · lowbed standar, ramp atau leher lepas | Ukur bagian bawah di ramp dan tinggi total bersama WL, FL atau mesin | Turunkan ramp atau lepas leher sesuai tipe. Alat naik dengan roda ikut berputar, berhenti di dudukan, ikat, kembalikan akses ke pose jalan. |
| Extendable Trailer · panjang dan posisi kunci | Hitung ulang sapuan serta rute setelah perubahan panjang untuk pipa dan balok | Tampilkan pemanjangan rangka saat diam, penguncian, pemuatan dan pengikatan. Jangan mengubah panjang saat sedang berkendara. |

## Perpindahan material dan kendali animasi

- Gunakan bentuk satuan MS bersama untuk besi beton, pipa, balok H, pelat, coil, batako, kardus, kotak plastik, palet terbungkus dan palet kosong. Tambahkan karung, jumbo bag, mesin dan kontainer. Bedakan jumlah unit, bundel, baris, kolom, tingkat, jarak, orientasi, posisi, bantalan, tali, rantai dan pelindung sudut.
- Satu benda hanya memiliki satu pemegang pada suatu waktu. Saat forklift mengangkat, pindahkan dari dek ke garpu dengan mempertahankan posisi dunia. Contoh 10 coil di lapangan → 8 di lapangan + 1 di kait + 1 di truk → 8 di lapangan + 2 di truk → 8 di lapangan + 2 di gudang. Jangan menggandakan benda atau menghilangkannya saat batal.
- Untuk curah, catat berat asal, jumlah dalam perjalanan di pipa atau udara, isi kendaraan per kompartemen dan berat diterima. Perubahan tinggi visual mengikuti bentuk bak dan sifat material. Hentikan aliran jika penerima penuh. Cocokkan total sebelum dan sesudah. Jangan menyamakan persentase volume dengan tonase.
- Studio memerlukan pratinjau gerak per bagian, urutan lengkap, jeda, ulang dan penggeser waktu. Dunia menggerakkan bagian yang sama dari status kendaraan dan fasilitas. Gunakan waktu simulasi dan seed. Uji saat dijeda, dilanjutkan, dipercepat, dibatalkan dan dipakai ulang agar pose lama tidak tertinggal.

## Urutan usulan dan bukti kelulusan

1. Ukur [perilaku jalan](gerak-kendaraan.md) pada profil saat ini. Pisahkan SUV dan pikap dari rigid panjang, lalu uji Profil FT 4×2 dan semi tanpa menyamakan jalurnya.
2. Bangun pilihan muatan MS, pengikat dan perpindahan per unit pada FT yang ada. Uji dari lapangan ke dek, alat dan gudang termasuk pembatalan saat benda diangkat.
3. Prioritas lapangan §210 ialah Stake Flatbed, Coil Carrier, CT dan LB. Kerjakan percontohan satu siklus utuh per jenis. Kembangkan cabang gudang melalui Wing Box, Curtain Side, Box Truck dan sasis kontainer.
4. Kembangkan cabang curah §209 melalui Walking Floor, End Dump, bak tinggi dan tanker sesuai kesiapan fasilitas. Tambah lengan ulir, trailer khusus dan scrap berdasarkan kebutuhan komoditas.
5. Untuk tiap varian, uji kosong, sebagian, penuh dan kombinasi yang ditolak. Periksa dimensi, sudut ekstrem, ruang kerja, pengikat, kesinambungan gerak, keseimbangan jumlah dan kinerja armada ramai. Terapkan QC sesuai berkas yang berubah. Model lulus di Studio masih memerlukan uji jalan dan fasilitas sebelum dijadwalkan di Dunia.

## Uji operasi lintas terminal

§214 · ❓ Rencana pengujian setelah demo Studio. [Catatan kendaraan pelabuhan](kendaraan-pelabuhan.md) memuat bukti QC saat ini dan delapan calon komponen bersama. Tabel ini menguraikan cara menguji integrasi di Dunia.

| Tahap | Contoh uji | Hasil yang diharapkan |
|---|---|---|
| Belok per profil | Jalankan SUV, pikap, tronton, semi dan dolly pada tikungan yang sama. Ukur awal ancang-ancang, sudut kemudi, sapuan roda belakang dan waktu tunggu. | Jalur terpendek yang bebas benturan dipilih per profil. Alasan berhenti tercatat. Bandingkan rute terpisah dengan rute yang bergabung seperti [kasus eSel](gerak-kendaraan.md). |
| Perubahan dimensi | Panjangkan dek teleskopik sebelum memilih rute, lalu pendekkan lagi. | Sistem menghitung ulang julur dan ruang belok, lalu menguji kembali kelayakan rute. |
| Kecocokan fasilitas | Coba kirim tanker ke penerima pneumatik dan ke fasilitas tanpa sambungan. Uji juga jungkit samping di lokasi yang hanya menerima bongkar belakang. | Hanya pasangan kendaraan, muatan dan penerima yang sesuai dapat memulai transfer. Alasan penolakan jelas. |
| Ruang kerja | Parkir kendaraan di samping wingbox atau di belakang ramp. Coba buka, kosongkan area, buka lagi lalu tutup. | Pergerakan yang terhalang ditahan. Ruang dipakai sampai alat selesai dilipat. |
| Perpindahan barang | Hentikan pemindahan saat satu gulungan baja masih di kait. Untuk curah, hentikan saat penerima penuh. | Tiap unit berada pada satu pemegang. Jumlah unit dan massa curah tetap sesuai setelah lanjut atau batal. |
| Siap jalan | Beri perintah berangkat saat bak terangkat, pintu terbuka, ramp turun, kaki keluar atau pengikat belum terkunci. | Kendaraan tetap berhenti dengan alasan yang sesuai. Uji ulang setelah perlengkapan dan muatan siap. |
| Pemakaian lintas terminal | Pakai sasis dan peti yang sama pada terminal peti kemas, general cargo dan multipurpose. Coba curah dalam kemasan bila fasilitas mendukung. | Profil fisik tetap sama. Perubahan fasilitas, alat angkat dan rute mengikuti skenario. Stok tidak bertambah karena pergantian terminal. |

❓ Urutan percontohan yang disarankan dimulai dari satu sasis peti dan satu titik angkat. Uji penolakan perintah serta pemulihan sebelum memperbanyak kendaraan. Lanjutkan dengan satu gulungan baja dan satu aliran curah untuk membedakan pencatatan unit dan massa.
