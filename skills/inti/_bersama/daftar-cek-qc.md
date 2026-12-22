# Daftar Cek QC Anti-Slop (T4 & T5)

> Prinsip proyek: **cek angka, 4 sensor geometri otomatis, & struktur dilakukan agen lewat teks/JS di browser Orca** (`node tools/qc/qc.mjs`), sedangkan **penilaian bentuk/estetika dilakukan lewat QC visual** (peran 50:50). Mode **QC visual multi-sudut & *zoom*** (`node tools/qc/qc.mjs visual <kode> [part...]`) bersifat **opsional/penawaran** — hanya dijalankan agen bila user meminta atau menyetujui untuk aset tertentu.

---

## Kosakata Kedetailan (dipakai di spek & laporan QC)

| Istilah | Arti | Contoh kapal curah |
|---|---|---|
| **Primer** (siluet) | Bentuk besar yang terbaca dari jauh. | Lambung, bangunan akomodasi, deretan palka. |
| **Sekunder** | Bagian besar yang menempel pada bentuk primer. | Tutup palka, crane, dek bertingkat, pagar. |
| **Tersier** | Detail kecil penanda "asli". | Baut/klem tepi palka, engsel, lampu, bingkai jendela. |
| **Hero / latar** | Tingkat detail mengikuti jarak kamera di video. | Tutup palka yang disorot = *hero* (wajib sampai tersier); ruang tak terlihat = latar (cukup primer). ❓ penentuan hero/latar per adegan oleh user. |
| **Pemisahan part** (*part breakdown*) | Bagian yang di dunia nyata terpisah/bergerak dibuat sebagai objek bernama sendiri. | Panel tutup palka terpisah per panel, bukan satu blok. |
| **Clipping / tembus** | Dua benda saling menembus. | Bidang air laut terlihat di dalam lambung/palka. |

Urutan kerja: **primer → sekunder → tersier**. Jangan menambah detail tersier bila siluet primer masih `Miss`.

---

> **Mulai dari [pilih-qc.md](pilih-qc.md):** jalankan hanya QC yang cocok dengan isi perubahan.

## Bagian A — Cek Teknis / Teks (Oleh Agen)

Jalankan pengecekan koordinat, *bounding box*, dan struktur kode sebelum menyerahkan aset ke user:

1. **Ukuran, sub-zona & proporsi (`R-SCALE-01`, `R-PROP-01`):** panjang × lebar × tinggi total dan batas sub-zona utama sesuai `spek/<aset>.md`; mesh efek `visible = false` terparkir rapi di dalam bodi (`scale ≤ 0,01`); `node tools/qc/qc.mjs box3 <kode>` (browser Orca) lulus (titik terendah `Box3` tidak semu, selisih ≤ 2 cm); pelek/drum bundar tidak diputar utuh.
2. **Tidak melayang & uji keterhubungan ujung (`R-MATE-01`, `R-MATE-02`):** setiap bagian menempel pada penopangnya (tiang di atap miring tepat di `roofY(r)`, bordes bebas tangga, braket spakbor menempel sisi dalam lengkung); ujung konsol, tangga, bordes, pagar, serta lengan/tiang/pegangan (`arm/stalk/rail/bracket`) lolos sensor `cek-rutin.mjs` & *endpoint support check* (jarak ≤ 8 cm ke struktur padat, bukan kaca/udara).
3. **Tidak tembus, *pairwise*, sensor *ray-parity*, pose ekstrem, bodi ↔ ban & jalur kabel (`R-KIN-01`, `R-KIN-02`, `R-COLL-01`, `R-COLL-02`, `R-COLL-03`):** uji pose joint pada `min`, `tengah`, `maks`, pose lipat/parkir (*stowed*), sudut kemudi ekstrem (`±35°`/`±45°`/`±75°` — sasis/lantai/*firewall*/hidung/spakbor/kap bebas ban, `tyreX = 0`), pemandu geser/gerbang geser ber-rel+*stopper*/dongkrak 2 fase, jalur kabel/puli bebas tembus, tabrakan berpasangan (*pairwise*), serta 0 peringatan sensor *ray-parity* di `cek-rutin.mjs`; pakai irisan segitiga aktual, uji grup berputar di rangka lokal, cek tapak roda lewat `pusat − jari-jari`, dan pastikan `asset.focus` berupa `Box3`/`Object3D`.
4. **Bentuk asli, *lofting*/*stitch→sweep*, kurva, normal, anti-koplanar, strobo WebGPU & material (`R-BEVEL-01`, `R-FORM-01`, `R-FORM-02`, `R-SURF-01`, `R-SURF-02`, `R-MESH-01`, `R-MESH-02`, `R-ART-01`, `R-MAT-01`, `R-LOOK-01`):** gunakan `BEVEL_PRESET`; `ibeam`/`gussetPlate`/`roundedEar`/`pipeBetween`/`tube`/`lathe`/`shear`/`extrude`, vegetasi *alpha-cutout sprig* (`LeafBatcher`, `minY >= 0`), trotoar *stitch → sweep* (`topUp > 100 && topDown === 0`); offset koplanar `1,5–4 cm`, list samping kendaraan terpotong di garis pintu (`seamX = 0`), `road_seam_seal` + *simplify collinear* jalan; 0 skala negatif, `signedVolume > 0`, bebas `lineTo` mikro sebelum `absarc`, ban `lathe` monoton mulai `rimR - 0,012 m`, UV teks 2 sisi lulus; strobo merah/biru `emissiveIntensity 0,65–0,85`.
5. **Deterministik & performa (`R-DET-01`, `R-PERF-01`):** tanpa `Math.random()` / `Date.now()`; bagian statis digabung (`mergeStaticByMaterial` di `src/core/helpers.js`, atau `mergeStaticUpright` bila induknya miring); jumlah segitiga dan mesh masuk anggaran.
6. **Label asal (`R-SRC-01`):** semua asumsi `❓` tertulis jelas di spek dan komentar kode.
7. **Kelengkapan detail, dinding 1-bagian berlubang jendela, kabin dalam & urutan komponen (`R-DETAIL-01`, `R-ORDER-01`):** setiap fitur wajib di `REF-0xx` punya bagian bernama sesuai urutan kategori; kaca samping trapesium rapat pilar A; dinding samping kendaraan dibangun 1 `THREE.Shape` berlubang jendela (`holes`) tanpa balok pilar tempelan; kabin kendaraan berongga dalam (`floorY` jauh di bawah kaca, kursi pedestal + *armrest*, kolom setir ke lantai, *wheelhouse* bebas ban).
8. **Pemisahan part (`R-PART-01`):** bagian yang punya joint atau yang di dunia nyata terpisah tidak ikut tergabung (`mergeStaticByMaterial`) dengan bodi statis.
9. **Air tidak tembus & muatan curah (`R-WATER-01`, `R-BULK-01`):** untuk aset terapung/berair, tidak ada permukaan air yang terlihat di dalam lambung/palka/ruang tertutup pada sarat (draft) minimum dan maksimum; untuk wadah curah kering, volume biji mengikuti kontur rongga dan lereng `27°` tanpa celah atau tembus dinding, kurungan panjang memakai beberapa puncak & dicek volumenya, dan aliran tuang curah memakai kurva parabolik *outward-wound* dari bibir wadah.
10. **Lengkung halus (`R-SMOOTH-01`):** jalankan `node tools/qc/qc.mjs faceting <kode>` (browser Orca); laporkan bagian "lengkung kasar" (sudut per potongan terlalu besar) dan "pita bayangan" (normal datar pada lengkung); pastikan silinder/tali dinamis diubah lewat verteks (bukan `scale`).
11. **Orientasi tangan kanan 2D ↔ 3D anti-mirror & Blueprint (`R-COORD-01`):** pada dunia/peta/aset dengan `+Z` di atas layar, verifikasi proyeksi kamera (`screenRight = normalize(cross(forward, up))`) agar kiri (`+X`) & kanan (`-X`) 3D cocok 100% dengan Blueprint 2D, dan pisahkan badan jalan 2D aktual (`WORLD_ROAD_GEOMS`) dari garis rute (`ROAD_WAYPOINTS`).
12. **Transisi tanah untuk aset bawah tanah (`R-GROUND-01`):** untuk aset dengan `minY < 0` (`RP`, timbangan, pondasi dermaga), pastikan titik struktur keluar tanah punya kerah/kerb beton di `y = 0`, pipa horizontal panjang bertiang sampai `y = 0`, dan lakukan simulasi tanam tanah `y = 0` saat QC visual.
13. **Simulasi lalu lintas (`R-SIM-02`):** setiap perubahan `src/sim/` (aturan simpang, lajur, rute, slot, alat berat) diuji `node tools/qc/qc.mjs lalin` (cepat, 2 run, saat memperbaiki) lalu `node tools/qc/qc.mjs lalin penuh` sekali di akhir (uji di `tools/qc/lalin/`: `cek-lalin` Ramai & Normal seed 7 & 11, `cek-alat` A/B 4×, `cek-sapuan`, `cek-salip`); syarat lulus semua aturan `LL-01…11` (`src/sim/tabel-aturan.js`): 0 tumpang-tindih OBB, 0 berhenti di kotak simpang, 0 lingkaran saling-tunggu, 0 lepas paksa, 0 gesekan baru. Jangan ubah file `.js` saat uji browser berjalan (live reload memutus uji).
14. **Seluruh sistem tali (`R-ROPE-01`).** Uji kedua ujung, tiap bukaan, titik singgung, puli dan pengikat dalam koordinat dunia. Periksa diameter penuh dan bedakan kontak yang benar dari penetrasi. Uji kendur, tegang, belokan ekstrem kedua arah, berhenti, pasang dan lepas sesuai fungsi. Periksa lintasan lempar, lilitan, arah putaran drum terhadap panjang tali serta redaman tanpa lompatan. Untuk tunda, uji kedua kapal tunda di kedua sisi kapal besar. Bandingkan waktu per frame dan jumlah geometri sebelum dan sesudah beberapa siklus dengan kamera serta kualitas sama. Catat bagian yang belum teruji.
15. **Tiga tanya logika bagian (`R-FUNC-01`).** Untuk bagian baru atau yang direvisi, jawab: menempel ke apa, dipakai untuk apa, dan bisakah orang mencapainya. Telusuri jalan orang, tali, rantai dan pipa dari pangkal sampai ujung, lalu periksa foto dekat dari sisi pemakainya.

---

## Bagian B — Cek Kecocokan Visual (T4, Oleh User)

User membandingkan hasil 3D di viewer dengan kartu referensi `REF-0xx`, lalu menilai tiap kategori yang relevan sebagai **`Match`** (sesuai), **`Close`** (mendekati), atau **`Miss`** (meleset):

| Kategori | Yang diperhatikan |
|---|---|
| **1. Sudut & komposisi (`R-LOOK-01`)** | Arah depan aset benar, cocok disandingkan dengan sudut kamera foto referensi (depan, samping, atas, serong ¾). |
| **2. Siluet & proporsi (`R-PROP-01`)** | Bentuk garis luar dan rasio antar-bagian dalam/sub-zona mirip referensi. |
| **3. Detail permukaan & bentuk (`R-FORM-01`, `R-FORM-02`, `R-SURF-01`, `R-SURF-02`, `R-MESH-01`, `R-MESH-02`)** | Profil baja, lengkung asli, bodi meruncing/sudut miring selaras, garis aman dari bevel, bebas kedip koplanar, 0 sisi terbalik/transparan, teks/logo 2 sisi terbaca benar, lubang tembus nyata, bukaan/kaca miring berbingkai rapat, dan bevel per material terlihat realistis bersih. |
| **4. Material, warna & kontras (`R-MAT-01`, `R-LOOK-01`)** | Kontras terang-gelap & kilap (*roughness*) memisahkan karet, rongga gelap, cat, kaca, dan logam; tekstur permukaan halus terbaca alami tanpa kesan plastik polos. |
| **5. Penopang & kegunaan (`R-FUNC-01`)** | Kaki, *bracket*, pelat dasar, dan baut sambungan terlihat masuk akal. Tiap alat bisa dipakai dan dicapai orang. |
| **6. Gerak (*joint*)** | Saat slider / `demo(t)` dijalankan, gerak terasa natural dan tidak menabrak bodi. |
| **7. Kelengkapan detail** | Primer, sekunder, dan tersier sesuai status *hero*/latar; ciri khas (mis. baut/klem palka) ada. Bila terasa "gak nyata", cocokkan dengan `penanda-nyata.md`. |
| **8. Pemisahan part & tembus** | Bagian yang seharusnya terpisah bisa dipilih sendiri; tidak ada air atau benda lain yang tembus. |

*(Kategori pencahayaan & gradasi warna video akan ditambahkan saat skill 9 Render dibuat.)*

- **Patokan awal (❓):** dianggap baik bila ≥ 80% kategori (misal 8/10 pada daftar penuh) bernilai `Match`/`Close`, dan perbaikan ditargetkan selesai dalam maks 3 putaran (fleksibel mengikuti keputusan user).
- Setiap kategori **`Miss`** menghasilkan satu perbaikan spesifik lewat kode QC.

---

## Bagian C — Tingkat Keparahan Cacat & Putusan (T5)

| Tingkat | Arti | Contoh nyata dari proyek ini |
|---|---|---|
| **`Blocker`** | Menghalangi fungsi/akurasi dasar; wajib diperbaiki dulu. | Skala salah jauh, *face* terbalik, anggaran segitiga jauh terlewati. |
| **`Major`** | Kesalahan bentuk/gerak utama yang langsung terlihat. | Pivot engsel di dalam tiang sudut; tali tidak tersambung ke mata tali; air laut tembus ke dalam palka; panel tutup palka masih tergabung sehingga tidak bisa dibuka. |
| **`Minor`** | Celah kecil atau ketidakrapian lokal. | Celah 3 cm `jalanPuncak ↔ jalanKepala`; `camKeeper` melayang 6 cm; detail tersier (baut/klem palka) hilang di aset *hero*. |
| **`Note`** | Catatan polesan atau pengecualian yang perlu didiskusikan. | Bevel dinding *corrugated* kontainer; detail tersier hilang di aset latar. |

### Putusan Akhir Aset

- **`LULUS`** — siap dipakai di rakit dunia & adegan. **(Hanya user yang boleh menetapkan status `LULUS`.)**
- **`LULUS DENGAN CATATAN`** — cukup baik untuk lanjut sementara, ada `Minor`/`Note` yang dicatat.
- **`TIDAK LULUS`** — masih ada `Blocker` atau `Major` yang harus diperbaiki.

### Format Ringkas Laporan QC Teks (Agen → User)

```text
QC <Kode> (<nama aset>)  seed <N>  <X>k segitiga / anggaran <Y>k  <Z> mesh
[<Tingkat>] <bagian> <temuan + posisi/ukuran>
            contoh: [Minor] K:hatchCover tersier: baut/klem tepi tidak ada
[OK]        <cek yang lolos, misal: 0 tembus pada pose min/tengah/maks>
Putusan sementara: LULUS DENGAN CATATAN (menunggu QC visual user)
```
