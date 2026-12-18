# Spesifikasi Aset: Gedung Kantor Staf Pelabuhan (`portOffice`)

> **Status:** Disetujui (user: "kerjakan", 17 Desember 2026)  
> **Instruksi:** Disusun dari `REF-041` (`referensi/kartu/port-office.md`). Semua angka & keputusan berlabel (`📐`, `👤`, `❓`).

---

## 1. Identitas & Acuan

- **Kode aset:** `OB`
- **ID di kode:** `portOffice`
- **Label tampilan (ID):** `Gedung Kantor Staf Pelabuhan`
- **Kategori folder:** `src/assets/infrastruktur/port-office/`
- **Kartu referensi:** `REF-041`
- **Acuan desain:** Tipologi gedung perkantoran & fasilitas staf pelabuhan (PIANC / standar bangunan kantor & modular portacabin, petak parkir mobil `2,5 × 5,0 m`) [`📐`/`👤`]

---

## 2. Arah Depan & Ukuran Utama (`R-SCALE-01`)

- **Konvensi sumbu (selaras `CB`, `WH`, & `R-COORD-01` [`👤`]):**
  - **`+Z`:** fasad depan — pintu masuk utama, lobi/selasar, dan opsi area parkir depan.
  - **`-Z`:** fasad belakang — jendela kantor belakang & kabinet panel listrik MCC.
  - **`+X`:** sisi kanan — jendela samping & opsi area parkir samping (bebas tangga luar agar tidak bertabrakan).
  - **`-X`:** sisi kiri — tangga luar baja (bila bertingkat) & rak unit AC outdoor.
  - **`+Y`:** atas; **`y = 0`** tepat pada muka tanah/apron pelabuhan.
- **Titik nol (`origin`):** pusat tapak gedung pada `y = 0` (`x = 0, y = 0, z = 0`) [`👤`].

| Tipe (`officeType`) | Default `floors` | Default `width` (X) | Default `depth` (Z) | Tinggi/lantai | Karakter Siluet & Atap | Label |
|---|---|---|---|---|---|---|
| `adminModern` (Administrasi Modern) | `3` (1–4) | `24 m` | `12 m` | Lt.1 `3,6 m`, atas `3,4 m` | Fasad komposit rapi, pita kaca + sirip louver vertikal, lobi kanopi kaca, atap datar berparapet + chiller atap | [`📐`/`❓`] |
| `opsIndustrial` (Operasional Lapangan) | `2` (1–4) | `20 m` | `10 m` | `3,4 m` | Rangka baja H-beam ekspos, panel metal berusuk, balkon & tangga luar baja, atap pelana rendah ber-overhang `1,1 m` | [`📐`/`❓`] |
| `modularOffice` (Modular Portacabin) | `2` (1–3*) | `18 m` | `9 m` | `2,85 m` | Modul portacabin bertumpuk bergelombang, dek koridor & tangga baja luar, AC split per modul, over-roof pelindung hujan | [`📐`/`❓`] |
| `crewFacility` (Staf, Loker & Kantin) | `2` (1–4) | `22 m` | `11 m` | `3,4 m` | Selasar depan teduh lebar `2,4 m` bermeja/bangku istirahat, jendela berkisi ventilasi, papan K3, atap pelana overhang `1,3 m` | [`📐`/`❓`] |

*\*Catatan: bila slider `floors = 4` dipilih pada tipe `modularOffice`, jumlah tingkat efektif dibatasi realistis ke `3` lantai [`📐`].*

---

## 3. Massa Utama, Proporsi Sub-Zona & Sudut Khas (`R-PROP-01`, `R-FORM-02`)

1. **Plinth pondasi & trotoar masuk** (`y = 0 .. 0,30 m`; `0,24 m` pada `modularOffice`) — pelat beton melebar `+0,20 m` keliling tapak + anak tangga masuk di `+Z` [`📐`].
2. **Bodi utama bertingkat** — tinggi otomatis `floors × floorH` + pelat pemisah lantai; lebar `12 .. 42 m` dibagi modul struktur (`3,0–4,0 m` per bay) sehingga kolom, jendela, dan interior selalu simetris & proporsional [`📐`/`❓`].
3. **Atap pelindung khas tiap tipe** — parapet datar `1,05 m` (`adminModern`), pelana rendah `7°` (`opsIndustrial`), rangka baja *over-roof* `5°` di atas portacabin (`modularOffice`), dan pelana industri `12°` overhang `1,3 m` (`crewFacility`) [`📐`/`❓`].
4. **Akses vertikal & utilitas (sisi `-X` & `-Z`)** — tangga luar baja miring `38°` dengan bordes & pagar `1,10 m` (`pipeBetween`), rak AC outdoor / chiller atap berkipas putar, dan kabinet panel MCC berengsel di `-Z` [`📐`].
5. **Area parkir opsional (`parkingMode`)** — terhubung ke plinth lewat trotoar beton `y = 0 .. 0,14 m`, pelat aspal `y = 0 .. 0,08 m`, kerb keliling, marka petak mobil `2,5 × 5,0 m` & petak motor `0,9 × 2,0 m`, stopper ban, bollard pelindung, rambu `P`, tiang lampu parkir, serta kanopi parkir baja miring `6°` opsional (`parkingCanopy`) [`📐`/`❓`].

---

## 4. Daftar Bagian, Penopang (*Tectonics*), Material & Bevel (`R-ORDER-01`: Bangunan)

| ID Kode (`camelCase`) | Label Indonesia | Bentuk dasar | Menempel / ditopang oleh (`R-MATE-01`) | Material | Bevel | Label |
|---|---|---|---|---|---|---|
| `plinthBase` | Pondasi & Tangga Masuk | `rbox` pelat beton + anak tangga | Duduk tepat di `y = 0` | `concrete`, `concreteDk` | `0.025 m` | [`📐`] |
| `mainStructure` | Struktur, Dinding & Kolom | Dinding berlubang pintu nyata (`R-MESH-01`), kolom `ibeam` + `gussetPlate`, pelat antar-lantai, selasar/koridor | Bertumpu pada `plinthBase` | `wall`, `accent`, `darkSteel` | `0.015 m` | [`📐`/`❓`] |
| `officeInterior` | Interior Ruang Kerja & Plafon | Meja kerja, sekat sederhana & panel lampu plafon per lantai | Duduk di atas pelat tiap lantai di balik kaca | `interiorFloor`, `consoleTop`, `lightEmissive` | `0.01 m` | [`❓`] |
| `facadeGlazing` | Fasad Jendela, Louver & Papan Nama | Kusen berlapis (`R-ART-01`), kaca transparan, sirip peneduh/rusuk modul, papan nama `canvasTexture` | Menempel pada dinding & kolom `mainStructure` | `darkSteel`, `glass`, `accent` | `0.01 m` | [`📐`/`❓`] |
| `roofAssembly` | Atap, Talang & Peralatan Atap | Atap datar/parapet/pelana/over-roof (`mergeStaticUpright`), talang, pipa hujan, chiller/ventilator | Bertumpu di atas dinding/kolom lantai teratas | `steel`, `accent`, `darkSteel` | `0.015 m` | [`📐`/`❓`] |
| `mainDoor` | Pintu Masuk Utama *(joint)* | Pintu ganda berengsel (daun kiri & kanan berkaca + gagang) | Terpasang di bukaan dinding Lt.1 `+Z` | `darkSteel`, `glass`, `steel` | `0.01 m` | [`📐`] |
| `externalStair` | Tangga Luar Baja & Balkon | Stringer, anak tangga `grating`, bordes, tiang kolom ke `y = 0`, pagar `pipeBetween` | Duduk di `y = 0` & dibaut ke pelat lantai sisi `-X` | `darkSteel`, `grating`, `safetyYel` | `0.01 m` | [`📐`] |
| `utilityZone` | Panel MCC & Unit AC/Chiller *(joint)* | Kabinet MCC berengsel (`-Z`) + unit AC outdoor (`-X`) / chiller atap berkipas putar | Dibaut ke dinding / atap dengan braket penopang | `steel`, `darkSteel`, `acWhite` | `0.01 m` | [`📐`/`❓`] |
| `parkingArea` | Area Parkir, Marka & Lampu *(opsional)* | Pelat aspal (`y = 0..0,08 m`), trotoar & kerb beton, marka putih/kuning, stopper ban, bollard, rambu `P`, tiang lampu | Duduk di `y = 0`, terhubung trotoar ke `plinthBase` | `asphalt`, `concrete`, `rubber`, `safetyYel`, `darkSteel` | `0.015 m` | [`📐`/`❓`] |
| `parkingCanopy` | Kanopi Parkir Baja *(opsional)* | Kolom `ibeam` + pelat kaki + `gussetPlate` + balok konsol + atap miring `6°` | Kolom duduk di atas pelat aspal/pulau parkir | `darkSteel`, `steel`, `accent` | `0.015 m` | [`📐`/`❓`] |

---

## 5. Palet Warna & Kontras Material (`R-LOOK-01`)

| Skema (`colorScheme`) | Dinding utama (`roughness 0.78`) | Aksen korporat (`roughness 0.45`) | Rangka & kusen (`roughness 0.46`) | Label |
|---|---|---|---|---|
| `Korporat Biru` *(default)* | `#e5e8ec` | `#1f5fa8` | `#2d3239` | [`❓`] |
| `Abu Industri` | `#cfd5dc` | `#d99b18` | `#2d3239` | [`❓`] |
| `Krem-Hijau` | `#e6dfd1` | `#28543d` | `#2e3338` | [`❓`] |

---

## 6. Parameter & Preset (`R-PARAM-01`)

- **Parameter:**
  - `officeType` (`Tipe gedung`): `'adminModern'` | `'opsIndustrial'` | `'modularOffice'` | `'crewFacility'` [`👤`]
  - `floors` (`Jumlah tingkat`): `1 .. 4`, step `1`, default `2` [`👤`]
  - `width` (`Lebar fasad (m)`): `12 .. 42`, step `2`, default `22` [`👤`/`❓`]
  - `depth` (`Kedalaman (m)`): `8 .. 20`, step `1`, default `11` [`👤`/`❓`]
  - `colorScheme` (`Skema warna`): `'Korporat Biru'` | `'Abu Industri'` | `'Krem-Hijau'` [`❓`]
  - `parkingMode` (`Area parkir`): `'Tanpa Parkir'` | `'Depan (+Z)'` | `'Samping (+X)'` | `'Depan & Samping'` [`👤`/`❓`]
  - `parkingCanopy` (`Kanopi parkir`): `false` | `true` [`❓`]
- **4 Preset Siap Pakai:**
  1. `Administrasi Utama (3 Lt + Parkir Depan)` — `adminModern`, `floors: 3`, `width: 24`, `depth: 12`, `Korporat Biru`, `Depan (+Z)`, `parkingCanopy: true`.
  2. `Operasional Lapangan (2 Lt + Parkir Samping)` — `opsIndustrial`, `floors: 2`, `width: 20`, `depth: 10`, `Abu Industri`, `Samping (+X)`, `parkingCanopy: false`.
  3. `Modular Portacabin (2 Lt + Parkir Depan)` — `modularOffice`, `floors: 2`, `width: 18`, `depth: 9`, `Korporat Biru`, `Depan (+Z)`, `parkingCanopy: false`.
  4. `Gedung Staf & Kantin (2 Lt + Parkir L)` — `crewFacility`, `floors: 2`, `width: 22`, `depth: 11`, `Krem-Hijau`, `Depan & Samping`, `parkingCanopy: true`.

---

## 7. *Joint* & Fondasi Gerak (`R-KIN-01`)

| ID Joint | Label Indonesia | Jenis | Sumbu & *pivot* | Batas | Label |
|---|---|---|---|---|---|
| `mainDoor` | Pintu masuk utama | `fn` | 2 daun pintu (`mainDoorL`, `mainDoorR`) berputar di sumbu `Y` pada engsel tepi kusen | `0 .. 95°` | [`📐`] |
| `panelDoor` | Pintu kabinet panel MCC | `rot` | Sumbu `Y` di engsel kiri kabinet MCC belakang (`-Z`) | `0 .. 110°` | [`📐`] |
| `acFanSpin` | Putaran kipas AC / chiller | `fn` | Poros kipas seluruh unit outdoor AC / chiller atap | `0 .. 1` siklus | [`📐`] |
| `lighting` | Lampu kantor & parkir | `fn` | Intensitas emisif lampu plafon interior, lampu fasad, dan lampu tiang parkir | `0 .. 1` | [`❓`] |

- **`demo(t)` (`t = 0..1`, durasi 10 dtk):** kipas AC/chiller berputar kontinu; pintu masuk membuka-menutup halus; pintu panel MCC membuka sebentar untuk inspeksi; lampu interior, fasad & parkir menyala terang di paruh kedua siklus.

---

## 8. *Socket* (Titik Sambung)

| Nama *socket* | Posisi | Tipe | Pasangan |
|---|---|---|---|
| `groundBase` | `(0, 0, 0)` | `ground_pad` | Tapak tanah Dunia |
| `mainEntrance` | `(0, 0, zDepan)` | `pedestrian_access` | Trotoar / akses staf |
| `powerIn` | `(xPanel, 1.2, -depth/2)` | `power_feed` | Jalur listrik terminal |
| `parkingAccess` | Pusat tepi luar area parkir (atau depan pintu bila tanpa parkir) | `vehicle_access` | Jalan internal pelabuhan |

---

## 9. Target Performa & Cek Wajib (`R-PERF-01`, `R-COLL-02`)

- **Anggaran:** `≤ 80.000` segitiga & `≤ 100` mesh di seluruh preset (dan skala maks `4` lantai × `42 m` tetap `≤ 150.000` segitiga & `≤ 120` mesh).
- **Cek QC:** `0` error browser/NaN/normal nol, `minY = 0` (±2 cm), `Box3` gap `≤ 0,02 m`, `0` Major faceting, `0` peringatan sensor melayang/tabrakan/tenggelam/normal, uji semua 4 tipe + rentang parameter (`floors 1..4`, `width 12..42`, `depth 8..20`, semua 4 `parkingMode` + `parkingCanopy`), dan deterministik (`R-DET-01`).

---

- **Persetujuan user untuk mulai bangun:** `[x] Disetujui (tanggal: 2026-12-17, perintah "kerjakan")`
