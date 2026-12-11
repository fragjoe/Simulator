# Spesifikasi Aset: Forklift Pelabuhan (`forklift`)

> **Status:** Draf — menunggu persetujuan user  
> Disusun dari `REF-033` (datasheet **Toyota 8FD50N / 8FD70N** & **Hyster H5.0FT / H7.0FT** kelas 3–7 ton dengan ban pneumatik industri `📐`) dan diselaraskan dengan aset `BU` Mobile Bagging Unit, `FT` Truk Flatbed, dan gudang/apron pelabuhan. Semua angka dan keputusan berlabel (`📐`, `👤`, `❓`).

---

## 1. Identitas & Acuan

- **Kode aset:** `FL` · **ID di kode:** `forklift` · **Label tampilan:** `Forklift pelabuhan`
- **Kategori folder:** `src/assets/kendaraan/forklift/` (modular: `index.js`, `chassis.js`, `mast.js`, `cab.js`, `cargo.js`)
- **Status detail (`R-DETAIL-01`):** **Hero** — kendaraan angkat palet karung `50 kg` & *jumbo bag* `1 t` utama di apron, gudang, dan samping truk flatbed `FT` [`❓`]
- **Kartu referensi:** `REF-033` (`referensi/kartu/forklift.md`)
- **Model acuan:** **Toyota 8FD50N / Hyster H5.0FT** (*counterbalance diesel forklift* kelas `5 ton`, ban pneumatik industri, tiang mast 2-stage teleskopik, pelindung atap *OHG* / kabin pelabuhan) [`📐`]

## 2. Arah Depan & Ukuran Utama (`R-SCALE-01`)

- **Sumbu:** `+X` = depan (arah garpu & tiang mast menghadap, selaras `T` Bulk Truck & `WL` Wheel Loader); `-X` = pemberat belakang (*counterweight*); `+Z`/`-Z` kanan/kiri; `+Y` atas; `y = 0` = bidang sentuh keempat ban pada lantai/apron [`👤`].
- **Titik nol (`origin`):** titik tengah jarak sumbu roda (*wheelbase*) pada permukaan lantai `(0, 0, 0)` [`👤`].

| Ukuran utama / Preset | **5 Ton Pelabuhan (H5.0FT / 8FD50)** *(default)* | **3 Ton Kompak Gudang (8FD30)** | **7 Ton Berat Apron (8FD70 / H7.0FT)** | Label |
|---|---|---|---|---|
| Panjang ke muka garpu (*length to fork face*) | `3,28 m` | `2,70 m` | `3,60 m` | `📐` Toyota / Hyster |
| Panjang garpu (*fork length*) | `1,22 m` | `1,07 m` | `1,52 m` | `📐` |
| **Panjang total (termasuk garpu)** | **`4,50 m`** | **`3,77 m`** | **`5,12 m`** | `📐` |
| Jarak sumbu roda (*wheelbase*) | `2,15 m` | `1,70 m` | `2,30 m` | `📐` |
| Lebar total (*overall width*) | `1,48 m` | `1,24 m` | `1,96 m` *(ban depan ganda)* | `📐` |
| Tinggi pelindung atap (*OHG height*) | `2,30 m` | `2,14 m` | `2,48 m` | `📐` |
| Tinggi mast turun (*mast lowered*) | `2,45 m` | `2,18 m` | `2,70 m` | `📐` |
| Tinggi angkat garpu maks (`maxForkHeight`) | `4,50 m` | `4,00 m` | `5,00 m` | `📐` |
| Ban penggerak depan (pneumatik) | `300-15` Ø `0,84 m` × `0,30 m` | `28×9-15` Ø `0,71 m` × `0,22 m` | `8.25-15` ganda Ø `0,84 m` | `📐` |
| Ban kemudi belakang (pneumatik) | `7.00-12` Ø `0,67 m` × `0,19 m` | `6.50-10` Ø `0,58 m` × `0,17 m` | `8.25-15` Ø `0,84 m` × `0,22 m` | `📐` |
| Sudut jungkit mast (*mast tilt* maju / mundur) | `-6° .. +10°` | `-6° .. +10°` | `-6° .. +10°` | `📐` |

## 3. Massa Utama, Proporsi Sub-Zona & Sudut Khas (`R-PROP-01`, `R-FORM-02`)

1. **Sasis & *counterweight* melengkung (`-X`)** — badan baja berat membulat di ekor (`±32%` panjang ke muka garpu) dengan ceruk lubang udara radiator, kait tarik belakang (*tow pin*), dan kap mesin landai yang menopang jok operator [`📐`].
2. **Roda pneumatik industri asimetris** — roda penggerak depan lebih besar (`Ø 0,84 m`, menopang beban mast) dibanding roda kemudi belakang (`Ø 0,67 m`, berbelok tajam hingga `±75°`); preset `7 Ton` memakai ban depan ganda (*dual tires*) [`📐`].
3. **Pelindung atap *OHG* (*Overhead Guard*) / kabin operator** — 4 pilar miring (pilar depan miring `±18°` mengikuti garis kap mesin, pilar belakang tegak-melengkung menyatu ke *counterweight*) + kisi baja pelindung atas, setir miring, tuas hidrolik, lampu kerja depan, & lampu strobo kuning puncak [`📐`].
4. **Tiang mast 2-stage teleskopik & silinder tilt** — 2 rel kanal-C luar (*outer mast*) + 2 rel dalam (*inner mast*) yang memanjang ke atas saat angkat tinggi, 2 silinder angkat hidrolik + puli & rantai angkat (*leaf chain*) ganda, serta 2 silinder *tilt* horizontal di pangkal sasis yang memiringkan mast `-6°..+10°` [`📐`].
5. **Kereta garpu (*fork carriage*), sandaran beban (*load backrest*), & palet muatan** — papan baja pembawa 2 garpu L-section yang bisa digeser lebarnya, kisi pelindung belakang beban (*load backrest*), dan muatan opsional di atas garpu: palet kayu `1,20 × 1,00 m` berisi tumpukan karung biji `50 kg` atau *jumbo bag* FIBC `1 t` (selaras `BU`) [`📐`].

## 4. Daftar Bagian, Penopang (*Tectonics*), Material & Bevel (`R-ORDER-01`: Kendaraan / Traktor)

| ID Kode (`camelCase`) | Label Indonesia | Bentuk dasar | Menempel / ditopang oleh (`R-MATE-01`) | Material | Bevel | Label |
|---|---|---|---|---|---|---|
| **(1) Patokan `y = 0` & roda pneumatik** | | | | | | |
| `frontWheels` / `rearWheels` | Roda depan & roda kemudi belakang | Profil ban pneumatik `lathe` + tapak blok + velg baja cekung + baut hub | Terpasang pada gardan penggerak depan & poros kemudi belakang, ban menapak tepat `y = 0` | `M.rubber`, `M.darkSteel`, cat bodi | `rubber` | `📐` |
| **(2) Sasis utama & *counterweight*** | | | | | | |
| `mainChassis` | Sasis utama & dek pijakan | Pelat baja kotak + lengkung spakbor depan + pijakan kaki kiri-kanan | Bertumpu di atas gardan depan & belakang | `M.darkSteel`, cat bodi | `structural` | `📐` |
| `counterweight` | Pemberat belakang melengkung | Profil `extrude` melengkung berat di ekor `-X` + ceruk kisi radiator + pin tarik | Menyatu di ujung belakang `mainChassis` | Cat bodi + `M.darkSteel` | `plate` | `📐` |
| `engineHood` | Kap mesin & jok operator | Kotak landai + jok operator ber-sandaran + kolom setir + 3 tuas hidrolik | Duduk di tengah atas `mainChassis` | `M.darkSteel`, `M.rubber` | `plate` | `📐` |
| **(3) Engsel & mekanisme gerak mast** | | | | | | |
| `mastPivot` / `tiltCylinder` *(×2)* | Engsel mast & 2 silinder tilt *(joint)* | Poros engsel di ujung depan gardan + 2 silinder hidrolik 2 bagian (`cyl` + batang krom) | Menghubungkan `mainChassis` ke `outerMast` (memanjang/memendek sinkron `R-KIN-02`) | `M.darkSteel`, krom `M.steel` | `steel` | `📐` |
| `outerMast` / `innerMast` | Tiang mast luar & dalam teleskopik *(joint)* | 2 pasang profil kanal-C + palang pengikat + 2 silinder angkat + puli & rantai *leaf chain* | `outerMast` berengsel di `mastPivot`; `innerMast` meluncur naik di dalam `outerMast` | `M.darkSteel`, krom `M.steel` | `structural` | `📐` |
| **(4) Pelindung atap *OHG* / kabin** | | | | | | |
| `overheadGuard` | Rangka pelindung atap OHG | 4 pilar baja kotak + kisi atap pelindung + pegangan naik (opsi kaca depan-atap pada preset pelabuhan) | Menumpu di depan `mainChassis` dan puncak `counterweight` | `M.darkSteel`, opsional `M.glass` | `steel` | `📐` |
| **(5) Kereta garpu, garpu & muatan palet** | | | | | | |
| `forkCarriage` / `loadBackrest` | Kereta garpu & sandaran beban *(joint)* | Pelat rel geser + kisi pelindung vertikal *load backrest* + rol pemandu | Meluncur naik-turun di sepanjang rel `innerMast` | `M.darkSteel` | `steel` | `📐` |
| `steelForks` *(×2)* | Sepasang garpu baja *(joint)* | 2 bilah profil L-section meruncing ke ujung `+X` | Menggantung pada rel atas-bawah `forkCarriage`, bisa digeser lebar (`forkSpread`) | `M.darkSteel` / `M.steel` | `steel` | `📐` |
| `palletCargo` | Palet karung 50 kg / jumbo bag 1 t *(joint)* | Palet kayu `1,20 × 1,00 × 0,15 m` + tumpukan 20 karung biji `50 kg` atau 1 *jumbo bag* FIBC `1 t` 4-loop | Duduk tepat di atas permukaan atas `steelForks` | Kayu palet `#b8935c`, karung krem `#ece7da` | `plate` | `📐` |
| **(6) Akses & detail kecil** | | | | | | |
| `workLights` / `strobeBeacon` / `mirrors` | Lampu kerja, strobo kuning, spion & knalpot | 2 lampu kerja LED di pilar depan + lampu belakang + strobo kuning atap + spion cembung + pipa knalpot tegak | Terpasang pada `overheadGuard` & `counterweight` | `M.darkSteel`, emisif kuning `#ffaa00` & putih | `steel` | `📐` |

## 5. Palet Warna & Kontras Material (`R-LOOK-01`)

| Peran warna | Kode Hex & *roughness* | Dipakai pada bagian | Label asal |
|---|---|---|---|
| Bodi utama (default) | Kuning Hyster `#e5a916` *(default)* / Oranye Toyota `#df5a1e` / Merah `#c43228` (`r 0,42`) | `counterweight`, panel samping `mainChassis`, aksen velg | `📐` Hyster / Toyota |
| Rangka, mast & OHG | `#25292e`, `r 0,56` | `outerMast`, `innerMast`, `forkCarriage`, `steelForks`, `overheadGuard`, `engineHood` | `📐` |
| Batang hidrolik & rantai | `#d6dce2`, `r 0,18`, metalness `0,92` | batang krom `tiltCylinder` & silinder angkat mast | `📐` |
| Ban karet & jok | `#1c1e20`, `r 0,88` | `frontWheels`, `rearWheels`, jok & setir | `📐` |
| Palet kayu & karung | kayu `#b8935c` (`r 0,82`), karung `#ece7da` (`r 0,90`) | `palletCargo` (selaras `BU` & `FT`) | `📐` |
| Strobo & lampu kerja | strobo `#ffaa00` emisif, lampu depan `#fff8e7` emisif | `strobeBeacon`, `workLights` | `📐` |

## 6. Parameter vs Konstanta vs Turunan (`R-PARAM-01`)

- **Parameter:**
  - `preset` (`Kelas forklift`): `'5 Ton Pelabuhan'` *(default)* | `'3 Ton Kompak'` | `'7 Ton Apron'` — 3 kelas kapasitas nyata [`📐`]
  - `bodyColor` (`Warna bodi`): `'Kuning'` *(default)* | `'Oranye'` | `'Merah'` — variasi armada pelabuhan [`📐`/`❓`]
  - `cargoKind` (`Jenis muatan palet`): `'karung50kg'` *(default, tumpukan palet karung 50 kg)* | `'jumboBag1t'` *(1 FIBC 1.000 kg)* — selaras hasil `BU` [`📐`]
  - `enclosedCab` (`Kabin tertutup`): `false` *(default OHG terbuka)* | `true` *(kaca depan + atap pelindung hujan)* [`❓`]
- **Konstanta:** ukuran palet kayu `1,20 × 1,00 × 0,15 m`, tinggi karung 50 kg `0,16 m`, ukuran *jumbo bag* `0,95 × 0,95 × 1,15 m`, sudut tilt mast `-6°..+10°`, sudut kemudi belakang `±75°`, `BEVEL = 0.01 m`.
- **Turunan:** panjang sasis, wheelbase, ukuran ban depan/belakang (tunggal vs ganda pada `7 Ton`), tinggi mast turun & angkat maks, posisi dinamis socket `forkCargo`.

## 7. *Joint* & Fondasi Gerak (`R-KIN-01`)

| ID Joint | Label Indonesia | Jenis | Sumbu & letak *pivot* | Batas `min .. max` | Kecepatan nyata | Label |
|---|---|---|---|---|---|---|
| `forkLift` | Tinggi angkat garpu | `fn` | Translasi `+Y` pada `forkCarriage` (`0..maxLift`) + `innerMast` mulai naik di atas *free lift* (`> 45%`) | `0 .. 4,50 m` *(ikut preset)* | `0,45 m/detik` | `📐` |
| `mastTilt` | Jungkit tiang mast | `rot` | Sumbu `Z` di poros `mastPivot` (depan gardan) + 2 `tiltCylinder` sinkron | `-6 .. +10°` *(negatif = maju)* | `±4°/detik` | `📐` |
| `forkSpread` | Jarak bentang garpu | `fn` | Geser simetris kedua `steelForks` di sumbu `Z` sepanjang rel `forkCarriage` | `0,36 .. 1,15 m` | Manual / *fork positioner* | `📐` |
| `rearSteer` | Kemudi roda belakang | `rot` | Sumbu `Y` pada kedua poros kemudi `rearWheels` | `-75 .. +75°` | `±60°/detik` | `📐` |
| `wheelRoll` | Putar roda | `fn` | Sumbu `Z` lokal roda depan & belakang (rasio jari-jari sinkron) | `0 .. 360°` | hingga `20 km/jam` | `📐` |
| `palletLoad` | Muatan palet di garpu | `fn` | Skala/tampil `palletCargo` duduk tepat di atas `steelForks` | `0 .. 1` | — | `📐` |

- **Urutan gerak & `demo(t)` (`8` detik):** forklift mulai dengan garpu rendah membawa palet (`forkLift = 0,25 m`, `mastTilt = +5°`, `palletLoad = 1`) → melaju sambil belok halus (`rearSteer` ke `+28°`) → berhenti & mengangkat garpu ke ketinggian dek truk flatbed (`forkLift = 1,45 m`, `mastTilt = 0°`, `t = 0,25..0,55`) → sedikit memiringkan maju (`-2°`) lalu meletakkan/menurunkan kembali garpu ke posisi jalan (`0,55..1,00`).

## 8. *Socket* (Titik Sambung)

| Nama *socket* | Tipe | Posisi (relatif ukuran utama) | Arah keluar | Pasangannya (aset lain) |
|---|---|---|---|---|
| `wheelCenter` | `truck_lane` | `(0, 0, 0)` | `+X` | Lantai apron `D` / gudang `S` / jalur samping `FT` |
| `forkCargo` | `pallet_mount` | Dinamis di pusat permukaan atas `steelForks` | `+Y` | `FT` (`deckCenter` / `sideLoadLeft` / `sideLoadRight`) & `BU` (`bagOutLeft` / `bagOutRight`) |

## 9. Fitur Wajib untuk QC (T3, T4 & `R-LOOK-01`)

- [ ] Keempat ban pneumatik (6 ban pada `7 Ton`) menapak tepat di `y = 0` tanpa melayang atau tenggelam
- [ ] Pada rentang penuh `mastTilt` (`-6°..+10°`), 2 batang krom `tiltCylinder` tetap sejajar masuk tabung tanpa lepas dan tiang mast tidak menembus ban depan (`R-KIN-02`, `R-COLL-03`)
- [ ] Pada `forkLift = max`, `innerMast` memanjang teleskopik tanpa keluar dari rel `outerMast`, dan rantai angkat tetap tersambung rapi
- [ ] Saat `rearSteer = ±75°`, ban belakang tidak menembus *counterweight* atau sasis (`R-COLL-03`)
- [ ] `palletCargo` duduk rata di atas kedua bilah `steelForks` dan tidak menembus `loadBackrest`
- [ ] Pembandingan dari sudut serong ¾ depan (`+X/+Z`), samping penuh, dan belakang (`-X`) (`R-LOOK-01`)

## 10. Asumsi Terbuka (`❓`) & Pertanyaan Kemungkinan

- `❓` Warna default kuning Hyster (`#e5a916`) dipilih agar kontras dengan karung krem dan dek truk; tersedia opsi oranye Toyota & merah.
- `❓` Pelindung atap *OHG* terbuka dijadikan default (umum di pelabuhan tropis Indonesia), dengan opsi `enclosedCab: true` untuk kabin berkaca.

1. Apakah default perlu memakai **kelas 5 Ton** (mampu angkat palet karung 1–2 ton maupun *jumbo bag* ganda) atau **3 Ton**?
2. Apakah perlu tambahan *attachment* jepit khusus *jumbo bag* (*lifting boom*) atau cukup garpu standar yang masuk ke 4 tali *loop* FIBC?

---

- **Persetujuan user untuk mulai bangun:** `[ ] Belum` / `[ ] Disetujui (tanggal: ...)`
