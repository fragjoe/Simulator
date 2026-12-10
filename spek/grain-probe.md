# Spesifikasi Aset: Alat Sampel Biji Truk (*Truck Grain Probe*) (`grainProbe`)

> **Status:** Draf — siap review & pembangunan  
> Disusun dari `REF-028` (datasheet **Gamet Apollo / JaHam** & **InterSystems** *hydraulic truck grain probe* `📐`) dan diselaraskan dengan aset `T` Truk Curah (`spek/bulk-truck.md`, lebar `2,50 m`, tinggi `3,45–3,52 m`) serta `W` Jembatan Timbang. Semua angka dan keputusan berlabel (`📐`, `👤`, `❓`).

---

## 1. Identitas & Acuan

- **Kode aset:** `GP` · **ID di kode:** `grainProbe` · **Label tampilan:** `Alat sampel biji truk`
- **Kategori folder:** `src/assets/alat/grain-probe/` (modular: `index.js`, `mast.js`, `boom.js`, `booth.js`)
- **Status detail (`R-DETAIL-01`):** **Hero ringan** — titik pemeriksaan kualitas (kadar air, protein, kotoran) truk curah sebelum ditimbang/dibongkar [`❓`]
- **Kartu referensi:** `REF-028` (`referensi/kartu/grain-probe.md`)
- **Model acuan:** **Gamet Apollo / InterSystems** *pedestal-mounted hydraulic truck grain probe* (tiang kolom baja + boom kantilever teleskopik berputar + tabung probe vakum baja tahan karat `Ø 65 mm` + selang hisap fleksibel ke siklon pengumpul sampel di pos grading) [`📐`]

## 2. Arah Depan & Ukuran Utama (`R-SCALE-01`)

- **Sumbu:** `+X` = arah truk melaju di jalur samping probe (selaras `T` & `W`); `+Y` atas; `+Z` = arah boom menjulur melintasi bak truk; `-Z` = sisi paket hidrolik & pos grading/siklon sampel. `y = 0` = permukaan lantai beton/jalan [`👤`].
- **Titik nol (`origin`):** pusat pondasi tiang kolom utama pada `y = 0` (`(0, 0, 0)`) [`👤`].

| Ukuran utama / Preset | **Tiang + Pos Sampel** *(default)* | **Tiang Saja (Dekat Pos Timbang)** | **Jangkauan Panjang 5,2 m** | Label |
|---|---|---|---|---|
| Tinggi kolom utama (`mastHeight`) | `4,60 m` | `4,60 m` | `5,00 m` | `📐` Gamet Apollo / InterSystems |
| Elevasi bawah boom (`boomClearY`) | `4,40 m` | `4,40 m` | `4,80 m` | `📐` lega truk `T` `3,52 m` |
| Jangkauan boom (`reachMin .. reachMax`) | `1,80 .. 4,40 m` | `1,80 .. 4,40 m` | `1,80 .. 5,20 m` | `📐` 12–16 ft (3,7–4,9 m) |
| Sudut putar boom (*slew*) | `-75° .. +75°` | `-75° .. +75°` | `-80° .. +80°` | `📐` menjangkau sepanjang bak |
| Panjang tabung probe (`probeLength`) | `2,15 m` (`Ø 0,065 m`) | `2,15 m` | `2,30 m` | `📐` standar 7 ft *core probe* |
| Langkah turun-naik probe (`plungeStroke`) | `2,40 m` | `2,40 m` | `2,60 m` | `📐` mencapai dasar bak |
| Jarak sumbu jalur truk (`laneOffsetZ`) | `+3,20 m` | `+3,20 m` | `+3,40 m` | `📐` aman dari tiang + spion |
| Pos grading & siklon (`-Z`) | `2,40 × 2,40 × 2,60 m` | — (pipa vakum keluar saja) | `2,40 × 2,40 × 2,60 m` | `❓` |

**Kecocokan dengan truk `T`:** saat truk `T` berhenti di `z = +3,20 m`, sisi bak terdekat ada di `z = +1,95 m` dan sisi terjauh di `z = +4,45 m` — tepat berada dalam jangkauan troli `1,80 .. 4,40 m`, sementara ujung probe saat parkir di `y = 3,90 m` lega di atas atap bak `3,45 m`. ✅ [`📐` dihitung]

## 3. Massa Utama, Proporsi Sub-Zona & Sudut Khas (`R-PROP-01`, `R-FORM-02`)

1. **Pondasi beton, bollard & kolom baja tegak** — tiang pipa baja tebal (`Ø 0,32 m` atau kotak `0,30 × 0,30 m`) berdiri di atas pelat dasar berbaut angkur + pondasi beton `1,0 × 0,30 × 1,0 m`, dikelilingi 4 bollard kuning pelindung benturan truk [`📐`].
2. **Kepala putar (*slew head*) & boom kantilever teleskopik** — motor putar hidrolik + rangka boom profil kotak ramping (`0,24 × 0,28 m`) menjulur mendatar ke `+Z` dengan balok dalam teleskopik + rel pemandu troli [`📐`].
3. **Kereta angkat & tabung probe vakum** — kereta penggerak vertikal (rel/tiang pemandu + silinder/rantai angkat) yang memegang **tabung probe baja tahan karat `2,15 m`** ber-ujung runcing & lubang kompartemen, serta **selang vakum fleksibel hitam melengkung** dari puncak probe menuju pipa kolektor di kolom [`📐`].
4. **Unit tenaga hidrolik & pos sampel (opsional)** — kotak pompa hidrolik + tangki oli di kaki tiang (`-Z`), serta kabin pos grading `2,4 × 2,4 m` berkaca menghadap truk, dilengkapi **siklon koleksi sampel baja** di dinding luar/dalam dan rambu lampu isyarat sopir [`📐`/`❓`].

## 4. Daftar Bagian (urutan bangun `R-ORDER-01`: Alat Berat & Mesin)

| ID Kode (`camelCase`) | Label Indonesia | Bentuk dasar | Menempel / ditopang oleh (`R-MATE-01`) | Material | Bevel | Label |
|---|---|---|---|---|---|---|
| `mastPedestal` / `basePlate` / `anchorBolt` | Pondasi Beton, Pelat Dasar & Baut Angkur | `rbox` beton `1,0 × 0,30 × 1,0 m` + pelat baja + 8 `createAnchorBolt` | Menapak tepat di `y = 0` | `M.concrete`, `M.darkSteel`, `M.steel` | `concrete`, `steel` | `📐` |
| `guardBollard` *(×4)* | Bollard Pelindung Tiang | 4 pipa `cyl` tinggi `1,00 m` belang kuning-hitam | Mengelilingi `mastPedestal` di sisi jalur truk (`+Z`) | `M.safetyYel`, `M.darkSteel` | `steel` | `📐` |
| `mastColumn` / `hydPowerPack` | Tiang Kolom Utama & Unit Hidrolik | Pipa baja tegak `Ø 0,32 m` (atau kotak) + tangki oli & motor pompa di sisi `-Z` | Berdiri pada `basePlate` | cat biru/kuning, `M.darkSteel` | `steel`, `plate` | `📐` |
| `slewTurret` / `boomOuter` *(joint)* | Kepala Putar & Boom Luar | Silinder bantalan putar + balok kotak kantilever + penyangga segitiga bawah | Berputar di puncak `mastColumn` (`boomSlew`) | cat biru/kuning, `M.darkSteel` | `structural` | `📐` |
| `boomInner` / `probeCarriage` *(joint)* | Boom Teleskopik & Kereta Probe | Balok dalam geser + rumah penggerak vertikal + pipa pemandu | Meluncur keluar-masuk di dalam `boomOuter` (`trolleyReach`) | `M.darkSteel`, `M.steel` | `steel` | `📐` |
| `probeSpear` / `vacuumHose` *(joint)* | Tabung Probe & Selang Vakum | Silinder `Ø 0,065 m × 2,15 m` berujung kerucut + garis kompartemen + selang lengkung `tube` | Turun-naik dari `probeCarriage` (`probePlunge`), selang menyambung ke `slewTurret` | baja tahan karat `#d4dade`, `M.rubber` | `steel` | `📐` |
| `vacuumPipe` / `sampleCyclone` | Pipa Hisap & Siklon Sampel | Pipa `pipeBetween` turun di belakang kolom menuju kerucut siklon sampel | Menempel pada `mastColumn` & dinding `gradingBooth` | `M.steel`, `M.darkSteel` | `steel` | `📐` |
| `gradingBooth` *(opsional)* | Pos Grading & Pengumpul Sampel | Kabin prefab `2,4 × 2,4 × 2,6 m`, jendela menghadap `+Z`, pintu, AC luar, meja kontrol | Duduk di pelat beton sisi `-Z` (`y = 0`) | panel putih `#e6e8eb`, `M.glass`, `M.darkSteel` | `plate` | `❓` |
| `signalLight` / `stopSign` | Lampu Isyarat & Rambu Sopir | Kotak lampu merah/hijau emisif + pelat rambu `AMBIL SAMPEL` | Menempel pada `mastColumn` menghadap arah datang truk (`-X`) | `M.darkSteel`, emisif, decal | `plate` | `📐`/`❓` |

## 5. Palet Warna & Kontras Material (`R-LOOK-01`)

| Peran warna | Kode Hex & *roughness* | Dipakai pada bagian | Label asal |
|---|---|---|---|
| Kolom & boom utama | `#1e5aa8`, `r 0,44` (opsi kuning `#e2b21c` / merah `#c43428`) | `mastColumn`, `boomOuter` | `📐` Gamet biru / InterSystems kuning |
| Mekanisme & rangka gelap | `#2e3338`, `r 0,55` | `basePlate`, `slewTurret`, `probeCarriage`, `hydPowerPack` | `📐` |
| Tabung probe & siklon | `#d4dade`, `r 0,24`, metalness `0,88` | `probeSpear`, `sampleCyclone`, `vacuumPipe` | `📐` stainless steel |
| Selang vakum fleksibel | `#1c1e20`, `r 0,85` | `vacuumHose` | `📐` |
| Keselamatan & lampu | `#e2b21c`, merah `#ff3b2f` / hijau `#2fe06a` emisif | `guardBollard`, `signalLight` | `📐` |

## 6. Parameter vs Konstanta vs Turunan (`R-PARAM-01`)

- **Parameter:**
  - `preset` (`Preset alat sampel`): `standar` / `tiangSaja` / `ganda` [`📐`]
  - `hasBooth` (`Pos grading sampel`): default `true`, on/off — matikan bila terhubung ke pos `W` Jembatan Timbang [`❓`]
  - `brandColor` (`Warna utama`): `Biru (Gamet)` / `Kuning (InterSystems)` / `Merah` [`📐`/`❓`]
- **Konstanta:** diameter tabung probe `0,065 m`, jarak aman sumbu jalur truk `3,20 m` (standar), tinggi bollard `1,00 m`.
- **Turunan:** elevasi parkir ujung probe (`mastHeight - 0,70 m`), panjang rentang selang vakum `tube` (dihitung ulang mengikuti `trolleyReach` & `probePlunge`), koordinat dinamis socket `samplePoint`.

## 7. *Joint* & Fondasi Gerak (`R-KIN-01`)

| ID Joint | Label Indonesia | Jenis | Sumbu & letak *pivot* | Batas `min .. max` | Kecepatan nyata | Label |
|---|---|---|---|---|---|---|
| `boomSlew` | Putar lengan boom | `rot` | Sumbu `Y` di puncak `mastColumn` `(0, mastHeight, 0)` | `-75 .. +75°` | ±20°/detik | `📐` |
| `trolleyReach` | Julur boom teleskopik | `pos` | Sumbu lokal `+Z` sepanjang boom | `1,80 .. 4,40 m` | ±0,6 m/detik | `📐` |
| `probePlunge` | Tusuk tabung probe | `pos` | Sumbu `Y` vertikal dari kereta probe | `0 .. -2,40 m` | ±0,5 m/detik | `📐` |
| `signalLight` | Lampu isyarat sopir | `fn` | Emisif merah/hijau di kolom | `0` merah, `1` hijau | instan | `📐` |

- **Siklus `demo(t)` (`8` detik):** lampu merah (truk berhenti) → boom putar ke `-35°` & julur `3,1 m`, probe menusuk turun `-1,9 m` (`t = 0,05..0,32`) → naik kembali (`0,32..0,45`) → boom putar ke `+30°` & julur `3,4 m`, probe menusuk turun `-1,9 m` (`0,45..0,75`) → naik & kembali parkir tengah `0°` (`0,75..0,90`) → lampu hijau (`0,90..1,00`).

## 8. *Socket* (Titik Sambung)

| Nama *socket* | Tipe | Posisi (relatif ukuran utama) | Arah keluar | Pasangannya (aset lain) |
|---|---|---|---|---|
| `truckLane` | `truck_lane` | `(0, 0, +laneOffsetZ)` | `+X` | `T` Truk Curah (`wheelCenter`) titik berhenti sampling |
| `samplePoint` | `grain_intake` | Dinamis di ujung bawah `probeSpear` | `+Y` | `T` Truk Curah (`cargoBedIn` / bak muatan) |

## 9. Fitur Wajib untuk QC (T3, T4 & `R-LOOK-01`)

- [ ] Pondasi kolom, 4 bollard, dan pos grading (bila aktif) menapak tepat di `y = 0` (`R-MATE-01`)
- [ ] Saat parkir (`probePlunge = 0`), ujung bawah tabung probe berada di `y ≥ 3,85 m` (aman di atas truk `T` `3,52 m`, `R-COLL-02`)
- [ ] Boom teleskopik `boomInner` meluncur mulus di dalam `boomOuter` tanpa lepas atau tembus dinding (`R-KIN-02`)
- [ ] Selang vakum `vacuumHose` tersambung kontinu antara puncak `probeSpear` dan kepala `slewTurret` di semua posisi `trolleyReach` & `probePlunge`
- [ ] Pembandingan dari sudut serong ¾ depan (`-X/+Z`), samping penuh (`+X`), dan belakang (`-Z`) (`R-LOOK-01`)

## 10. Asumsi Terbuka (`❓`) & Pertanyaan Kemungkinan

- `❓` Warna default biru (`#1e5aa8`) ala Gamet; opsi kuning (`#e2b21c`) ala InterSystems tersedia.
- `❓` Pos grading `2,4 × 2,4 m` disertakan di belakang kolom agar bisa berdiri sendiri di gerbang masuk, atau dimatikan bila digabung dengan pos `W` Jembatan Timbang.

1. Di tata letak terminal, apakah `GP` lebih sering berdiri sendiri di dekat gerbang masuk (dengan pos grading), atau menempel langsung di sisi `W` Jembatan Timbang?
2. Apakah perlu opsi tampilan truk contoh `T` di lajur `truckLane` untuk membantu cek jangkauan probe di viewer?

---

- **Persetujuan user untuk mulai bangun:** `[ ] Belum` / `[ ] Disetujui (tanggal: ...)`
