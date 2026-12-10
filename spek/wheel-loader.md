# Spesifikasi Aset: Wheel Loader Curah (`wheelLoader`)

> **Status:** Draf — siap review & pembangunan  
> Disusun dari `REF-027` (datasheet **Caterpillar 950 Next Gen / GC** & **Komatsu WA380-8** kelas 19 ton dengan *high-capacity grain / light-material bucket* `📐`) dan diselaraskan dengan aset `S` Gudang Curah, `RP` Pit Terima Truk, dan `T` Truk Curah. Semua angka dan keputusan berlabel (`📐`, `👤`, `❓`).

---

## 1. Identitas & Acuan

- **Kode aset:** `WL` · **ID di kode:** `wheelLoader` · **Label tampilan:** `Wheel loader curah`
- **Kategori folder:** `src/assets/kendaraan/wheel-loader/` (modular: `index.js`, `chassis.js`, `cab.js`, `linkage.js`, `bucket.js`)
- **Status detail (`R-DETAIL-01`):** **Hero** — kendaraan operasional utama di dalam gudang curah tertutup `S` dan area muat-bongkar apron [`❓`]
- **Kartu referensi:** `REF-027` (`referensi/kartu/wheel-loader.md`)
- **Model acuan:** **CAT 950 / Komatsu WA380-8** (*articulated wheel loader* kelas `18–19 t`, kemudi patah tengah `±40°`, mekanisme angkat *Z-bar linkage*) dengan *high-capacity grain bucket* `5,0 m³` ber-bibir rata tanpa gigi (*bolt-on cutting edge*) & pelindung tumpah atas (*spill guard*) [`📐`]

## 2. Arah Depan & Ukuran Utama (`R-SCALE-01`)

- **Sumbu:** `+X` = depan (arah bucket & lengan angkat, selaras `T` Bulk Truck); `-X` = belakang (kap mesin & pemberat *counterweight*); `+Z`/`-Z` kanan/kiri; `+Y` atas; `y = 0` = bidang sentuh keempat ban pada lantai/jalan [`👤`].
- **Titik nol (`origin`):** poros engsel artikulasi tengah pada permukaan tanah `(0, 0, 0)` — memudahkan rotasi belok tengah `±40°` [`📐`/`👤`].

| Ukuran utama / Preset | **Curah Biji 5,0 m³ (Standar)** *(default)* | **High-Lift Muat Truk (Pin 4,65 m)** | **Kompak Gudang (3,5 m³)** | Label |
|---|---|---|---|---|
| Panjang total (bucket di tanah) | `8,45 m` | `8,95 m` | `7,40 m` | `📐` CAT 950 / WA380-8 |
| Jarak sumbu roda (*wheelbase*) | `3,30 m` (`±1,65 m` dari pivot) | `3,30 m` | `2,90 m` | `📐` |
| Lebar luar ban (*over tires*) | `2,76 m` | `2,76 m` | `2,48 m` | `📐` |
| Lebar bucket curah (`bucketWidth`) | `3,00 m` (lebih lebar dari ban) | `3,00 m` | `2,65 m` | `📐` |
| Tinggi puncak kabin ROPS | `3,45 m` | `3,45 m` | `3,20 m` | `📐` |
| Tinggi pin bucket maks (*hinge pin*) | `4,18 m` | `4,65 m` | `3,75 m` | `📐` |
| Tinggi buang (*dump clearance* 45°) | `3,08 m` | `3,55 m` | `2,75 m` | `📐` high-lift muat `T` `3,35 m` |
| Ukuran ban (`23.5R25` / `20.5R25`) | `Ø 1,62 m`, lebar `0,60 m` | `Ø 1,62 m`, lebar `0,60 m` | `Ø 1,48 m`, lebar `0,52 m` | `📐` |
| Sudut artikulasi kemudi | `±40°` | `±40°` | `±40°` | `📐` |

## 3. Massa Utama, Proporsi Sub-Zona & Sudut Khas (`R-PROP-01`, `R-FORM-02`)

1. **4 Ban besar traksi tinggi (`23.5R25`)** — proporsi tinggi ban ±`47%` dari tinggi kabin (`1,62 m` vs `3,45 m`), profil `lathe` bertapak dalam + velg kuning/gelap cekung ber-baut hub, duduk persis di `y = 0` [`📐`].
2. **Sasis artikulasi 2 bagian (depan + belakang)** — dihubungkan engsel pin vertikal ganda di `(0, y, 0)` + 2 silinder kemudi kiri-kanan; rangka belakang menopang kabin & rumah mesin miring ke belakang (sudut kap mesin `±8°` untuk jarak pandang belakang) + pemberat *counterweight* melengkung di ekor `-X` [`📐`].
3. **Kabin ROPS berkaca luas** — duduk di atas rangka belakang tepat di belakang engsel tengah, pilar ramping, kaca depan-samping-belakang berkusen hitam (`R-ART-01`), tangga panjat kiri-kanan berpegangan, lampu kerja LED atap, spion, & lampu strobo kuning puncak [`📐`].
4. **Mekanisme *Z-bar linkage* & silinder hidrolik** — 2 lengan angkat (*boom arms*) dari menara rangka depan, 2 silinder angkat kiri-kanan, 1 silinder jungkit tengah atas, tuas ayun *bellcrank* (bentuk Z), dan batang dorong (*tilt link*) ke puncak bucket — semua batang silinder memanjang-memendek sinkron (`R-KIN-02`) [`📐`].
5. **Bucket curah kapasitas besar (*light-material grain bucket*)** — rongga melengkung C lebar `3,00 m`, bibir bawah rata tanpa gigi (*straight bolt-on edge*), pelat penguat samping, dan kisi *spill guard* miring di bibir atas agar biji tidak tumpah ke belakang; berisi gundukan biji gandum/jagung (`bulk-cargo.js`, `R-BULK-01`) [`📐`].

## 4. Daftar Bagian (urutan bangun `R-ORDER-01`: Kendaraan / Traktor)

| ID Kode (`camelCase`) | Label Indonesia | Bentuk dasar | Menempel / ditopang oleh (`R-MATE-01`) | Material | Bevel | Label |
|---|---|---|---|---|---|---|
| `frontWheels` / `rearWheels` *(Instanced)* | 4 Roda & Ban Besar (`23.5R25`) | Profil ban `lathe` + blok tapak + velg cekung `lathe` + hub baut | Terpasang di poros gardan depan & belakang, ban tepat `y = 0` | `M.rubber`, `M.darkSteel`, cat kuning | `rubber` | `📐` |
| `rearChassis` / `frontChassis` | Rangka Belakang & Rangka Depan | Pelat kotak struktural `extrude`/`rbox` + poros gardan + menara engsel boom | Bertumpu pada 2 gardan, tersambung di `articulationPivot` `(0, y, 0)` | `M.darkSteel` | `structural` | `📐` |
| `articulationPivot` / `steerCylinder` *(×2)* | Engsel Artikulasi & Silinder Kemudi | 2 pin vertikal atas-bawah + 2 silinder hidrolik `cyl` kiri-kanan | Menghubungkan `rearChassis` & `frontChassis` | `M.darkSteel`, krom `M.steel` | `steel` | `📐` |
| `engineHood` / `counterweight` / `exhaustPipe` | Kap Mesin, Pemberat Belakang & Knalpot | Kap miring `extrude` ber-kisi radiator belakang + pemberat melengkung + pipa knalpot tegak | Duduk di bagian belakang `rearChassis` | cat kuning `#e2a814`, `M.darkSteel` | `plate`, `steel` | `📐` |
| `loaderCab` / `cabGlass` / `cabSteps` | Kabin ROPS, Kaca Berkusen & Tangga | Rangka ROPS + kaca melingkar berkusen (`R-ART-01`) + pintu + tangga samping + lampu kerja & strobo | Duduk di atas `rearChassis` di belakang engsel tengah | `M.darkSteel`, `M.glass`, cat kuning | `plate`, `steel` | `📐` |
| `boomArms` / `liftCylinder` *(×2)* | Lengan Boom & Silinder Angkat | 2 lengan profil `extrude` + palang torsi silinder + 2 silinder hidrolik 2 bagian | Berengsel di menara `frontChassis` (`boomLift`) | cat kuning, `M.darkSteel`, krom | `structural`, `steel` | `📐` |
| `zBarBellcrank` / `tiltCylinder` / `tiltLink` | Tuas Z-Bar, Silinder Jungkit & Batang Dorong | Tuas `extrude` di poros tengah boom + silinder atas + batang dorong ke bucket | Tersambung antara menara depan, `boomArms`, dan `grainBucket` | `M.darkSteel`, krom | `steel` | `📐` |
| `grainBucket` / `spillGuard` / `bucketCargo` | Bucket Curah, Pelindung Tumpah & Muatan Biji | Profil C berongga `extrude` + pelat samping + bibir potong rata + kisi atas + gundukan biji (`R-BULK-01`) | Berengsel di pin ujung `boomArms` (`bucketTilt`) | `M.darkSteel`, biji gandum/jagung | `plate`, `steel` | `📐` |

## 5. Palet Warna & Kontras Material (`R-LOOK-01`)

| Peran warna | Kode Hex & *roughness* | Dipakai pada bagian | Label asal |
|---|---|---|---|
| Bodi alat berat (default) | `#e2a814`, `r 0,42` (opsi putih `#e5e7eb` / oranye `#d96b1c`) | `engineHood`, `boomArms`, atap/aksen kabin, `counterweight` | `📐` CAT / Komatsu |
| Rangka, gardan & bucket | `#272b30`, `r 0,58` | `rearChassis`, `frontChassis`, `grainBucket`, pilar kabin | `📐` |
| Batang silinder hidrolik | `#d6dce2`, `r 0,18`, metalness `0,92` | batang krom `liftCylinder`, `tiltCylinder`, `steerCylinder` | `📐` |
| Ban karet & tapak | `#1e2022`, `r 0,88` | `frontWheels`, `rearWheels` | `📐` |
| Kaca kabin & strobo | kaca `#8fb3c9` (`opacity 0,42`), strobo `#ffaa00` emisif | `cabGlass`, lampu atap & strobo | `📐` |

## 6. Parameter vs Konstanta vs Turunan (`R-PARAM-01`)

- **Parameter:**
  - `preset` (`Varian loader`): `curahStandar` / `highLift` / `kompakGudang` — 3 kelas nyata di terminal curah [`📐`]
  - `bodyColor` (`Warna bodi`): `Kuning Alat Berat` (`#e2a814`) / `Oranye` (`#d96b1c`) / `Putih Terminal` (`#e5e7eb`) [`❓`]
  - `cargoType` (`Jenis biji muatan`): `gandum` / `jagung` / `kedelai` — selaras `bulk-cargo.js` [`📐`]
- **Konstanta:** sudut artikulasi maks `±40°`, sudut buang bucket maks `-50°`, sudut sendok (*rack-back*) maks `+45°`, bibir bucket lurus tanpa gigi.
- **Turunan:** panjang lengan boom & silinder dari preset (`curahStandar` vs `highLift` vs `kompakGudang`), diameter ban & *wheelbase*, koordinat dinamis socket `bucketMouth`.

## 7. *Joint* & Fondasi Gerak (`R-KIN-01`)

| ID Joint | Label Indonesia | Jenis | Sumbu & letak *pivot* | Batas `min .. max` | Kecepatan nyata | Label |
|---|---|---|---|---|---|---|
| `steerAngle` | Kemudi artikulasi tengah | `rot` | Sumbu `Y` di `(0, 0, 0)` (rangka depan terhadap rangka belakang) | `-40 .. +40°` | ±2,5 detik ujung ke ujung | `📐` |
| `boomLift` | Angkat lengan boom | `rot` | Sumbu `Z` di pin menara `frontChassis` | `-8 .. +52°` | ±6 detik naik penuh | `📐` |
| `bucketTilt` | Jungkit / sendok bucket | `rot` | Sumbu `Z` di pin ujung `boomArms` | `-50 .. +45°` | ±2,5 detik buang | `📐` |
| `wheelRoll` | Putar roda | `fn` | Sumbu `Z` lokal keempat roda | `0 .. 360°` | hingga `25 km/jam` | `📐` |
| `grainLoad` | Isi muatan biji di bucket | `fn` | Ketinggian gundukan `bucketCargo` + efek tuang saat buang | `0 .. 1` | — | `📐` |

- **Siklus `demo(t)` (`8` detik):** bucket rendah rata menyendok (`grainLoad` `0 → 1`, `bucketTilt` `+35°`) → artikulasi belok `+22°` sambil mengangkat boom ke `+46°` (`t = 0,20..0,50`) → menuang biji (`bucketTilt` ke `-45°`, `grainLoad` `1 → 0`, `0,50..0,72`) → boom turun & kemudi kembali lurus `0°` (`0,72..1,00`).

## 8. *Socket* (Titik Sambung)

| Nama *socket* | Tipe | Posisi (relatif ukuran utama) | Arah keluar | Pasangannya (aset lain) |
|---|---|---|---|---|
| `wheelCenter` | `truck_lane` | `(0, 0, 0)` | `+X` | Lantai gudang `S` / apron `D` / jalan Zona 3 |
| `bucketMouth` | `grain_drop` | Dinamis di bibir depan `grainBucket` | `+X` / `-Y` | `RP` (`pitIntake`) / `T` (`cargoBedIn`) / `H` (`intakeMouth`) |

## 9. Fitur Wajib untuk QC (T3, T4 & `R-LOOK-01`)

- [ ] Keempat ban `23.5R25` menapak tepat di `y = 0` tanpa melayang atau tenggelam
- [ ] Saat `steerAngle = ±40°`, ban depan tidak menembus rangka depan, tangga kabin, atau spakbor belakang (`R-COLL-03`)
- [ ] Pada rentang penuh `boomLift` (`-8..+52°`) dan `bucketTilt` (`-50..+45°`), batang krom silinder hidrolik tetap sejajar & masuk ke tabung tanpa lepas (`R-KIN-02`)
- [ ] Bucket curah benar-benar berongga dengan bibir potong rata (tanpa gigi batu) dan *spill guard* atas (`R-MESH-01`)
- [ ] Gundukan biji `bucketCargo` terklip rapi di dalam rongga bucket dan tidak tembus keluar dinding (`R-BULK-01`)
- [ ] Pembandingan dari sudut serong ¾ depan (`+X/+Z`), samping penuh, dan belakang (`-X`) (`R-LOOK-01`)

## 10. Asumsi Terbuka (`❓`) & Pertanyaan Kemungkinan

- `❓` Warna default kuning alat berat (`#e2a814`) ala CAT/Komatsu; apakah terminal target memakai warna armada khusus?
- `❓` Kelas default 19 ton (CAT 950 / WA380) dipilih karena paling umum di gudang curah pelabuhan; preset `kompakGudang` disediakan untuk ruang sempit.

1. Apakah default perlu memakai **boom standar** (pin `4,18 m`) atau langsung **high-lift** (pin `4,65 m`) agar bisa langsung menuang ke bak truk curah `T` (`3,35 m`)?
2. Apakah perlu tambahan lampu kerja malam & kaca kabin dengan interior kursi/setir sederhana?

---

- **Persetujuan user untuk mulai bangun:** `[ ] Belum` / `[ ] Disetujui (tanggal: ...)`
