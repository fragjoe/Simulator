# Spesifikasi Aset: Menara Radar VTS (`vtsTower`)

> **Status:** Draf — menunggu persetujuan user  
> **Instruksi:** Disusun dari `REF-038` (`referensi/kartu/vts-tower.md`). Semua angka dan keputusan berlabel (`📐`, `👤`, `❓`). **Belum menulis kode sampai user menyetujui.**

---

## 1. Identitas & Acuan

- **Kode aset:** `VT`
- **ID di kode:** `vtsTower`
- **Label tampilan (ID):** `Menara radar VTS`
- **Kategori folder:** `src/assets/infrastruktur/vts-tower/`
- **Kartu referensi:** `REF-038`
- **Model / merek acuan:** Standar **IALA V-128** (*Vessel Traffic Service* menara pengawas lalu lintas kapal pelabuhan modern, tinggi 22–32 m) + lampu halangan penerbangan **ICAO Annex 14** [`📐`]

---

## 2. Arah Depan & Ukuran Utama (`R-SCALE-01`)

- **Konvensi sumbu (selaras `quay`, `controlBuilding`, & §60 [`👤`]):**
  - **`+Z`:** menghadap **alur pelayaran / laut / dermaga** (arah pengawasan utama VTS).
  - **`-Z`:** sisi **darat / pintu masuk** pos bawah.
  - **`+X` / `-X`:** kanan / kiri menara (sisi `-X` utilitas panel/AC).
  - **`+Y`:** ke atas; **`y = 0`** tepat pada permukaan tanah/apron pelabuhan.
- **Titik nol (`origin`):** pusat tapak menara pada muka tanah (`x = 0, y = 0, z = 0`) [`👤`].

| Ukuran | `Pelabuhan Sedang (22 m)` | `VTS Utama (27 m)` *(default)* | `Pelabuhan Besar (32 m)` | Sumber |
|---|---|---|---|---|
| Tinggi struktur atap kabin `towerHeight` | `22,00 m` | `27,00 m` | `32,00 m` | [`📐` rentang VTS 22–32 m] |
| Tinggi tiang & puncak radar/lampu | `26,00 m` | `31,50 m` | `37,00 m` | [`📐`/`❓`] |
| Tapak pos bawah (`width × depth`) | `7,00 × 7,00 m` | `8,00 × 8,00 m` | `9,20 × 9,20 m` | [`❓`] |
| Diameter luar poros inti (`shaftDia`) | `3,80 m` | `4,40 m` | `5,00 m` | [`📐` muat lift + tangga darurat] |
| Diameter kabin kontrol 360° (`cabDia`) | `6,80 m` | `8,00 m` | `9,20 m` | [`📐`/`❓`] |
| Lebar balkon pengamatan keliling | `1,10 m` | `1,20 m` | `1,30 m` | [`📐`] |
| Lebar antena radar X-band | `3,60 m` | `4,00 m` | `4,40 m` | [`📐` X-band VTS 12–14 ft] |

---

## 3. Massa Utama, Proporsi Sub-Zona & Sudut Khas (`R-PROP-01`, `R-FORM-02`)

1. **Pos bawah / podium dasar** (`y = 0,0 .. 4,2 m`, ~15% tinggi) — plinth beton `0,40 m` + ruang lobi, ruang UPS/genset, pintu masuk berkanopi di sisi `-Z`, kisi ventilasi & 2 unit AC outdoor di sisi `-X` [`📐`/`❓`].
2. **Poros menara inti ramping (*tower shaft*)** (`y = 4,2 .. ~21,5 m`, ~64% tinggi) — badan beton/panel baja oktagonal-rusuk vertikal memuat **lift inti & tangga darurat internal**, dengan jendela pita vertikal tangga di sisi `-Z` dan sabuk pengaku struktural tiap `5–6 m` [`📐`/`❓`].
3. **Balkon pengamatan keliling & konsol penyangga** (elevasi `y ≈ 21,5 m`) — dek *catwalk* oktagonal menonjol `1,20 m` mengelilingi puncak menara, ditopang 8 **konsol penyangga baja/beton miring `45°`** ke poros inti, berpagar pengaman tinggi `1,10 m` [`📐`].
4. **Ruang kontrol kaca panoramik 360° miring keluar anti-silau** (`y = 21,5 .. 25,8 m`, ~16% tinggi) — dinding oktagonal berkaca tinggi keliling **miring keluar `14°`** dari tegak (khas menara VTS/ATC mereduksi pantulan cahaya laut & matahari), mullion tipis gelap, meja konsol operator melingkar di dalam [`📐`].
5. **Atap pelindung beroverhang & menara antena VTS puncak** (`y = 25,8 .. 31,5 m`) — atap datar beroverhang `1,10 m`, pedestal kisi baja di tengah atap untuk **antena radar X-band besar berputar**, antena **AIS/VHF** di tepi atap, kamera EO/IR PTZ di balkon, penangkal petir, serta **lampu halangan penerbangan merah berkedip** di titik tertinggi [`📐`].

---

## 4. Daftar Bagian, Penopang (*Tectonics*), Material & Bevel (`R-ORDER-01`: Bangunan & Infrastruktur)

| ID Kode (`camelCase`) | Label Indonesia | Bentuk dasar | Menempel / ditopang oleh (`R-MATE-01`) | Material | Bevel | Label |
|---|---|---|---|---|---|---|
| **(1) Patokan tanah `y = 0` & pondasi pos bawah** | | | | | | |
| `plinthBase` | Plinth pondasi beton | Pelat oktagonal/persegi melebar `+0,25 m` + anak tangga masuk sisi `-Z` | Duduk tepat di `y = 0` | `concrete` | `0.02 m` | [`📐`] |
| **(2) Pos bawah, poros inti & kabin puncak** | | | | | | |
| `basePodium` | Pos bawah & ruang genset | Dinding panel beton/baja berlubang pintu masuk (`R-MESH-01`) + kanopi kecil `-Z` + kisi ventilasi | Bertumpu di atas `plinthBase` (`y = 0,40 m`) | Cat dinding utama + aksen korporat | `0.02 m` | [`📐`/`❓`] |
| `towerShaft` | Poros menara inti (lift/tangga) | Kolom oktagonal/silindris-rusuk tinggi dengan jendela pita tangga vertikal & cincin pengaku tiap `5,5 m` | Bertumpu kokoh di atas `basePodium` | Beton arsitektural / panel putih-abu | `0.02 m` | [`📐`] |
| `galleryBrackets` ×8 | Konsol penyangga balkon | 8 sirip konsol miring `45°` melingkari kepala poros | Menempel antara `towerShaft` dan bawah `observationGallery` | Beton / `darkSteel` | `0.015 m` | [`📐`] |
| `observationGallery` | Balkon pengamatan keliling | Pelat dek oktagonal selebar `1,2 m` + pagar pengaman pipa `1,10 m` + papan tepi (*toe-board*) | Ditopang `towerShaft` & `galleryBrackets` | `concrete` + `darkSteel` | `0.015 m` | [`📐`] |
| `controlCab` | Dinding & rangka ruang kontrol 360° | Badan oktagonal berkaca penuh 360° **miring keluar `14°`** (`R-MESH-01`), 8 kolom sudut tipis + mullion gelap | Bertumpu pada `observationGallery` | `darkSteel` + kaca gelap reflektif | `0.015 m` | [`📐`] |
| `vtsConsole` | Konsol operator VTS interior | Meja melingkar + 4 layar radar VTS + 2 kursi operator (terlihat samar dari luar) | Duduk di lantai dalam `controlCab` | `darkSteel` + layar emisif redup | `0.01 m` | [`❓`] |
| **(3) Atap pelindung & perangkat sensor puncak** | | | | | | |
| `cabRoof` | Atap beroverhang anti-silau | Pelat atap oktagonal beroverhang `1,10 m` + lis fascia warna korporat + pagar servis atap | Bertumpu pada 8 kolom sudut `controlCab` | Cat aksen korporat + `steel` | `0.015 m` | [`📐`] |
| `radarPedestal` | Menara pedestal radar | Rangka kisi baja/tabung `2,6 m` + platform servis kecil + tangga vertikal dari atap | Dibaut di tengah `cabRoof` | Baja galvanis (`steel`) | `0.01 m` | [`📐`] |
| `xBandRadar` | Antena radar X-band *(joint)* | Batang *slotted waveguide* besar (`4,0 m`) di atas rumah motor pemutar | Bertumpu pada puncak `radarPedestal` | Putih-abu (`#e8eaed`) + aksen oranye ujung | `0.01 m` | [`📐`] |
| `aisVhfAntennas` | Antena AIS, VHF & GPS | 2 tiang antena vertikal ramping + 1 antena yagi + kubah satelit kecil | Dibaut di tepi `cabRoof` | Putih & `steel` | — | [`📐`] |
| `obstructionLight` | Lampu halangan penerbangan *(joint)* | Lampu kubah merah ganda di ujung tiang penangkal petir tertinggi | Dipasang di puncak tertinggi di atas `radarPedestal` | Kaca emisif merah (`#ff1e1e`) | — | [`📐` ICAO] |
| **(4) Bukaan berbingkai (pintu & tangga)** | | | | | | |
| `lobbyDoor` | Pintu masuk pos bawah *(joint)* | Kusen berlapis + daun pintu baja berkaca + gagang | Terpasang di bukaan dinding `basePodium` sisi `-Z` | `darkSteel` + kaca | `0.01 m` | [`📐`] |
| `galleryDoor` | Pintu keluar balkon *(joint)* | Daun pintu baja berkaca di sisi `-Z` ruang kontrol | Terpasang di bukaan dinding `controlCab` menuju `observationGallery` | `darkSteel` + kaca | `0.01 m` | [`📐`] |
| **(5) Kamera, utilitas & detail kecil** | | | | | | |
| `ptzCamera` | Kamera pengawas EO/IR *(joint)* | Unit kamera optik/termal ganda di dudukan putar | Dibaut pada pagar `observationGallery` sisi `+Z` | Putih + lensa gelap | `0.01 m` | [`📐`] |
| `utilityPack` | Panel listrik & 2 unit AC outdoor | Kabinet panel daya + rak 2 unit outdoor AC + tray kabel vertikal | Menempel pada dinding sisi `-X` `basePodium` | `steel` + putih-abu | `0.01 m` | [`❓`] |
| `towerSign` | Papan identitas `VTS` | Huruf timbul `VTS` besar kontras tinggi | Menempel pada sabuk atas `towerShaft` sisi `+Z` | Biru tua / merah-putih | — | [`❓`] |

---

## 5. Palet Warna & Kontras Material (`R-LOOK-01`)

| Skema (`colorScheme`) | Poros & pos bawah (`roughness 0.78`) | Lis atap & aksen (`roughness 0.45`) | Kusen, pagar & konsol (`roughness 0.50`) | Lampu & radar | Label |
|---|---|---|---|---|---|
| `Maritim Putih-Biru` *(default)* | Putih-abu `#e4e7eb` | Biru maritim `#1d5696` | Baja gelap `#2b3038` | Radar putih + ujung oranye | [`❓`] |
| `Keselamatan Merah-Putih` | Putih `#ebeef0` | Merah maritim `#c42b23` *(pita selang-seling)* | Baja gelap `#2b3038` | Radar putih + lampu merah | [`📐` visibilitas tinggi] |
| `Beton Modern` | Beton ekspos `#bcc2c9` | Kuning industri `#e3b21b` | Baja gelap `#2b3038` | Radar putih + lampu merah | [`❓`] |

Kaca panoramik 360° berwarna biru-hijau gelap reflektif (`#192b38`, `roughness 0.10`, `opacity 0.46`) agar konsol operator VTS di dalam tetap terbaca dari luar.

---

## 6. Parameter vs Konstanta vs Turunan (`R-PARAM-01`)

- **Parameter:**
  - `towerSize` (`Tinggi menara VTS`): `'Pelabuhan Sedang (22 m)'` | `'VTS Utama (27 m)'` *(default)* | `'Pelabuhan Besar (32 m)'` — rentang nyata tinggi menara VTS pelabuhan [`📐`].
  - `colorScheme` (`Skema warna`): `'Maritim Putih-Biru'` *(default)* | `'Keselamatan Merah-Putih'` | `'Beton Modern'` — variasi identitas otoritas pelabuhan [`👤`/`❓`].
- **Preset Nyata:**
  - **`VTS Utama 27 m (Putih-Biru)`** *(default)*: `VTS Utama (27 m)`, `Maritim Putih-Biru`.
  - **`VTS Sedang 22 m (Merah-Putih)`**: `Pelabuhan Sedang (22 m)`, `Keselamatan Merah-Putih`.
  - **`VTS Pelabuhan Besar 32 m (Beton)`**: `Pelabuhan Besar (32 m)`, `Beton Modern`.
- **Konstanta:** kemiringan kaca ruang kontrol `14°` keluar, tinggi pos bawah `4,20 m` (termasuk plinth `0,40 m`), tinggi pagar balkon `1,10 m`, kemiringan konsol balkon `45°`, `BEVEL = 0.01 m`.
- **Turunan:** jumlah cincin pengaku poros, tinggi poros inti (`towerHeight - 9,5 m`), lebar antena radar X-band (`3,6 / 4,0 / 4,4 m`), dan elevasi socket pandang dihitung otomatis dari `towerSize`.

---

## 7. *Joint* & Fondasi Gerak (`R-KIN-01`)

| ID Joint | Label Indonesia | Jenis | Sumbu & letak *pivot* | Batas `min .. max` | Kecepatan nyata | Label |
|---|---|---|---|---|---|---|
| `radarSpin` | Putaran radar X-band | `fn` | Sumbu `Y` di puncak `radarPedestal` | `0 .. 1` *(siklus)* | `20–24 rpm` | [`📐` IALA V-128] |
| `obstructionBeacon` | Kedip lampu halangan | `fn` | Emisif lampu merah puncak (`0` redup .. `1` terang) | `0 .. 1` | ~`40 kedip/menit` | [`📐` ICAO] |
| `ptzCameraPan` | Arah kamera EO/IR | `rot` | Sumbu `Y` pada dudukan kamera di balkon `+Z` | `-180° .. +180°` | ~`25°/s` | [`📐`] |
| `lobbyDoor` | Pintu masuk pos bawah | `rot` | Sumbu `Y` di engsel tepi kiri kusen pintu `-Z` | `0° .. 95°` | Manual | [`📐`] |
| `galleryDoor` | Pintu keluar balkon | `rot` | Sumbu `Y` di engsel pintu sisi `-Z` ruang kontrol | `0° .. 95°` | Manual | [`📐`] |
| `controlRoomLight` | Lampu ruang kontrol VTS | `fn` | Intensitas emisif plafon & 4 layar radar dalam `controlCab` | `0 .. 1` | Instan | [`❓`] |

- **`demo(t)` (`t = 0..1`):** antena radar X-band berputar kontinu; lampu halangan penerbangan merah berkedip ritmis; kamera EO/IR di balkon menyapu `-90° → +90° → -90°` mengawasi alur kapal; pintu pos bawah membuka-menutup singkat; lampu ruang kontrol menyala hangat di paruh kedua siklus.

---

## 8. *Socket* (Titik Sambung)

| Nama *socket* | Tipe *socket* | Posisi (relatif ukuran utama) | Arah keluar | Pasangannya (aset lain) |
|---|---|---|---|---|
| `groundBase` | `ground_pad` | `(0, 0, 0)` | `-Y` | `D` Dermaga / lahan terminal pelabuhan |
| `entryAccess` | `pedestrian_access` | `(0, 0, -podiumDepth/2 - 1.0)` | `-Z` | Jalan akses pelabuhan |
| `powerConduitIn` | `power_feed` | `(-podiumWidth/2, 1.2, 0)` | `-X` | Jalur daya / gardu terminal |
| `radarSightline` | `view_point` | `(0, towerHeight - 2.0, +cabDia/2)` | `+Z` | Garis pandang ke alur laut, kapal `K`, `PB`, `HT` |

---

## 9. Fitur Wajib untuk QC (T3, T4 & `R-LOOK-01`)

- [ ] Plinth pondasi duduk tepat di `y = 0` tanpa melayang/tenggelam (`R-MATE-01`, toleransi ≤ 1 cm), tinggi total tepat sesuai 3 preset (`22 / 27 / 32 m`).
- [ ] Poros inti kokoh terhubung dari pos bawah ke balkon melalui 8 konsol penyangga `45°` (tidak ada elemen melayang).
- [ ] Ruang kontrol puncak berbentuk oktagonal berkaca panoramik 360° **miring keluar `14°`** (`R-MESH-01`), interior meja konsol VTS terbaca samar, pintu balkon membuka `95°` tanpa menabrak pagar.
- [ ] Balkon pengamatan keliling berpagar `1,10 m` dengan kamera EO/IR PTZ berputar mulus.
- [ ] Antena radar X-band besar (`3,6–4,4 m`) berputar bebas di atas pedestal puncak tanpa menabrak antena AIS/VHF atau tiang penangkal petir (`R-COLL-02`).
- [ ] Lampu halangan penerbangan merah berkedip jelas di titik tertinggi menara.
- [ ] Anggaran kelas **Sedang** (≤ `60.000` segitiga, ≤ `90` mesh), 0 error konsol, 0 `Math.random()`/`Date.now()`.

---

## 10. Asumsi Terbuka (`❓`) & Pertanyaan Kemungkinan

**Daftar asumsi:**
- `❓` Bentuk denah oktagonal untuk poros & ruang kontrol serta dimensi pos bawah (`7–9,2 m`).
- `❓` Skema warna default `Maritim Putih-Biru` dan 2 pilihan warna lainnya.

**Pertanyaan kemungkinan untuk user:**
1. Apakah tinggi default `27 m` (total `31,5 m` sampai puncak radar) sudah pas sebagai penanda visual tertinggi di area pelabuhan?
2. Lebih suka poros menara beton tertutup (lift & tangga di dalam) seperti draf ini, atau rangka baja kisi terbuka (*lattice tower*)?

---

- **Persetujuan user untuk mulai bangun:** `[ ] Belum` / `[ ] Disetujui (tanggal: ...)`
