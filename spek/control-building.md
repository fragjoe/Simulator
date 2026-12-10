# Spesifikasi Aset: Gedung Kontrol Terminal 2 Lantai (`controlBuilding`)

> **Status:** Draf — menunggu persetujuan user  
> **Instruksi:** Disusun dari `REF-030` (`referensi/kartu/control-building.md`). Semua angka dan keputusan berlabel (`📐`, `👤`, `❓`). **Belum menulis kode sampai user menyetujui.**

---

## 1. Identitas & Acuan

- **Kode aset:** `CB`
- **ID di kode:** `controlBuilding`
- **Label tampilan (ID):** `Gedung kontrol terminal 2 lantai`
- **Kategori folder:** `src/assets/infrastruktur/control-building/`
- **Kartu referensi:** `REF-030`
- **Model / merek acuan:** Standar bangunan operasi & ruang kontrol SCADA terminal curah kering 2 lantai (PIANC / BS 6349, tinggi antar-lantai 3,2–3,6 m) [`📐`]

---

## 2. Arah Depan & Ukuran Utama (`R-SCALE-01`)

- **Konvensi sumbu (selaras `quay` & `model-domain.md` [`👤`]):**
  - **`+Z`:** fasad depan — kaca panoramik lantai 2 menghadap langsung ke **dermaga & kapal** (`D`, `G`, `H`, `K`).
  - **`-Z`:** fasad belakang — kaca pengawas menghadap **zona silo & jembatan timbang** (`S`, `W`).
  - **`+X`:** sisi kanan — lokasi **tangga luar baja** 2 tingkat menuju balkon/pintu lantai 2.
  - **`-X`:** sisi kiri — zona utilitas (**kabinet panel listrik MCC luar & rak 3 unit outdoor AC**).
  - **`+Y`:** ke atas; **`y = 0`** tepat pada permukaan aspal/beton apron.
- **Titik nol (`origin`):** pusat tapak bangunan pada muka tanah (`x = 0, y = 0, z = 0`) [`👤`].

| Ukuran | `Kompak` | `Standar` *(default)* | `Besar` | Sumber |
|---|---|---|---|---|
| Panjang fasad `width` (sumbu `X`) | `9,00 m` | `12,00 m` | `16,00 m` | [`❓`] |
| Kedalaman `depth` (sumbu `Z`) | `6,50 m` | `8,00 m` | `9,50 m` | [`❓`] |
| Tinggi plinth pondasi | `0,30 m` | `0,30 m` | `0,30 m` | [`📐`] |
| Tinggi lantai 1 (ruang panel/lobi) | `3,20 m` | `3,40 m` | `3,50 m` | [`📐` 3,2–3,6 m] |
| Tebal pelat lantai 2 | `0,30 m` | `0,30 m` | `0,30 m` | [`📐`] |
| Tinggi lantai 2 (ruang kontrol) | `3,00 m` | `3,20 m` | `3,40 m` | [`📐`] |
| Atap + overhang & parapet | `0,80 m` | `1,00 m` | `1,10 m` | [`❓`] |
| **Tinggi total `totalHeight`** | **`7,60 m`** | **`8,20 m`** | **`8,60 m`** | [`📐`/`❓`] |
| Overhang atap depan/belakang (`±Z`) | `1,00 m` | `1,20 m` | `1,30 m` | [`📐`/`❓`] |

---

## 3. Massa Utama, Proporsi Sub-Zona & Sudut Khas (`R-PROP-01`, `R-FORM-02`)

1. **Plinth beton & lantai 1 solid** (`y = 0,00 .. 3,70 m`, ~45% tinggi) — dinding panel beton/komposit pejal dengan kolom struktural tegas, pintu masuk berkanopi kecil di sisi `+Z`, dan kisi ventilasi ruang panel MCC [`📐`/`❓`].
2. **Lantai 2 ruang kontrol panoramik** (`y = 4,00 .. 7,20 m`, ~39% tinggi) — jendela pita kaca lebar membentang ~85% lebar fasad `+Z` dan `-Z` serta sudut samping; **kaca miring keluar `8°`** dari tegak untuk mereduksi silau matahari & lampu dermaga [`📐`].
3. **Atap pelindung beroverhang lebar** (`y = 7,20 .. 8,20 m`, ~16% tinggi) — atap miring rendah `4°` ke belakang (`-Z`) dengan lis fasad (*fascia*) warna korporat dan talang hujan; menonjol `1,20 m` melindungi kaca panoramik [`📐`/`❓`].
4. **Tangga luar baja & balkon pandang** (sisi `+X`) — tangga miring `38°` dengan bordes tengah & bordes atas selebar `1,40 m` di elevasi lantai 2 (`y = 4,00 m`), berpagar pengaman tinggi `1,10 m` [`📐`].
5. **Zona utilitas ruang panel & AC** (sisi `-X`) — 2 kabinet panel listrik/MCC tahan cuaca + rak baja bertingkat berisi 3 unit outdoor AC kondensor berkipas + tray kabel menuju tanah [`📐`/`❓`].

---

## 4. Daftar Bagian, Penopang (*Tectonics*), Material & Bevel (`R-ORDER-01`: Bangunan)

| ID Kode (`camelCase`) | Label Indonesia | Bentuk dasar | Menempel / ditopang oleh (`R-MATE-01`) | Material | Bevel | Label |
|---|---|---|---|---|---|---|
| **(1) Patokan tanah `y = 0` & pondasi** | | | | | | |
| `plinthBase` | Plinth pondasi beton | `rbox` melebar `+0,15 m` sekeliling tapak + 2 anak tangga masuk | Duduk tepat di `y = 0` | `concrete` | `0.015 m` | [`📐`] |
| **(2) Tiang/rangka utama & dinding 2 lantai** | | | | | | |
| `groundFloorWalls` | Dinding & kolom Lt.1 | Dinding berlubang nyata (bukan stiker, `R-MESH-01`) + kolom sudut menonjol | Bertumpu di atas `plinthBase` (`y = 0,30 m`) | Cat dinding utama | `0.015 m` | [`📐`/`❓`] |
| `floorSlab` | Pelat lantai 2 & lis tengah | `rbox` pelat pemisah + sabuk lis fasad keliling | Bertumpu pada kolom & `groundFloorWalls` (`y = 3,70..4,00 m`) | Cat aksen korporat | `0.015 m` | [`📐`] |
| `upperFloorCore` | Dinding & kolom Lt.2 | Dinding samping berlubang kaca panoramik + kolom baja tipis sudut | Bertumpu di atas `floorSlab` (`y = 4,00 m`) | Cat dinding utama | `0.015 m` | [`📐`] |
| `controlConsole` | Meja konsol SCADA interior | Meja lengkung/panjang + 3 monitor layar gelap + kursi operator sederhana | Duduk di lantai Lt.2 di balik kaca depan (terlihat dari luar) | `darkSteel` + layar emisif redup | `0.01 m` | [`❓`] |
| **(3) Atap pelindung beroverhang** | | | | | | |
| `roofCanopy` | Atap pelindung beroverhang | Pelat atap miring `4°` + lis fascia + balok konsol penopang overhang di bawah | Bertumpu pada kolom & dinding Lt.2 (`y = 7,20..8,20 m`) | Cat aksen korporat + `steel` | `0.015 m` | [`📐`/`❓`] |
| `roofEquipment` | Antena VHF, CCTV & penangkal petir | Tiang pipa + antena + kubah kamera + penangkal petir + lampu puncak | Dibaut ke pelat atap `roofCanopy` | `steel`, `darkSteel` | `0.01 m` | [`❓`] |
| **(4) Bukaan berbingkai (pintu & kaca panoramik)** | | | | | | |
| `mainDoor` | Pintu masuk utama Lt.1 *(joint)* | Kusen berlapis (`R-ART-01`) + daun pintu baja berkaca kecil + gagang + kanopi kecil | Terpasang di bukaan dinding Lt.1 sisi `+Z` | `darkSteel` + kaca | `0.01 m` | [`📐`] |
| `panoramicGlazing` | Kaca panoramik Lt.2 | Kusen aluminium gelap + mullion vertikal + kaca miring `8°` (sisi `+Z` & `-Z`) | Terpasang pada rangka bukaan `upperFloorCore` | `darkSteel` + kaca reflektif | `0.01 m` | [`📐`] |
| `windowBlinds` | Tirai anti-silau Lt.2 *(joint)* | Panel tirai gulung tipis di sisi dalam kaca | Menggantung di ambang atas `panoramicGlazing` | Kain/abu matte | — | [`❓`] |
| `balconyDoor` | Pintu keluar dek Lt.2 *(joint)* | Kusen & daun pintu baja berkaca | Terpasang di dinding Lt.2 sisi `+X` menuju bordes tangga | `darkSteel` + kaca | `0.01 m` | [`📐`] |
| **(5) Tangga luar, ruang panel/AC & detail kecil** | | | | | | |
| `externalStair` | Tangga luar baja & bordes | 2 ruas tangga miring `38°` (stringer kanal C + anak tangga) + bordes Lt.2 + tiang penopang ke tanah + pagar `1,1 m` | Tiang duduk di `y = 0`, bordes dibaut ke `floorSlab` sisi `+X` | `darkSteel` + `safetyYel` | `0.01 m` | [`📐`] |
| `mccPanelCabinet` | Kabinet panel MCC luar *(joint)* | 2 kotak panel baja berengsel + kisi ventilasi + simbol petir + tray kabel ke bawah | Dibaut pada dinding Lt.1 & pondasi kecil sisi `-X` | `steel` + `darkSteel` | `0.01 m` | [`📐`/`❓`] |
| `acOutdoorRack` | Rak & 3 unit outdoor AC *(joint)* | Rangka siku baja + 3 kotak kondensor AC + kisi + kipas berputar + pipa tembaga ke dinding | Dibaut ke dinding sisi `-X` (elevasi `y = 1,4..2,6 m`) | Putih-abu `#dcdfe3` + `darkSteel` | `0.01 m` | [`📐`/`❓`] |
| `facadeLighting` | Lampu fasad & penanda terminal | 4 lampu dinding LED + papan nama `CONTROL ROOM` | Menempel pada `floorSlab` & kanopi pintu | `darkSteel` + emisif hangat | `0.01 m` | [`❓`] |

---

## 5. Palet Warna & Kontras Material (`R-LOOK-01`)

| Skema (`colorScheme`) | Dinding utama (`roughness 0.78`) | Lis & fascia korporat (`roughness 0.45`) | Kusen, tangga & rangka (`roughness 0.50`) | Aksen keselamatan | Label |
|---|---|---|---|---|---|
| `Korporat Biru` *(default)* | Putih-abu `#e4e6e8` | Biru pelabuhan `#1f5fa8` | Baja gelap `#2d3138` | Kuning `#f2b705` | [`❓`] |
| `Industri Abu` | Beton muda `#cfd4da` | Kuning industri `#e3b21b` | Baja gelap `#2d3138` | Kuning `#f2b705` | [`❓`] |
| `Krem-Hijau` | Krem terang `#e6dfd0` | Hijau tua `#264a36` | Baja gelap `#2d3138` | Kuning `#f2b705` | [`❓`] |

Kaca panoramik memakai warna biru-abu gelap transparan (`#1e2f3d`, `roughness 0.12`, `opacity ~0.48`) agar meja konsol & monitor ruang kontrol di dalam tetap terbaca jelas.

---

## 6. Parameter vs Konstanta vs Turunan (`R-PARAM-01`)

- **Parameter:**
  - `buildingSize` (`Ukuran gedung`): `'Kompak'` | `'Standar'` *(default)* | `'Besar'` — menyesuaikan skala terminal kecil hingga utama [`❓`].
  - `colorScheme` (`Skema warna`): `'Korporat Biru'` *(default)* | `'Industri Abu'` | `'Krem-Hijau'` — variasi identitas terminal [`👤`/`❓`].
  - `stairSide` (`Sisi tangga luar`): `'Kanan (+X)'` *(default)* | `'Kiri (-X)'` — menyesuaikan tata letak jalan/apron di samping gedung (rak AC/panel otomatis pindah ke sisi berlawanan) [`❓`].
- **Preset Nyata:**
  - **`Standar Dermaga (Biru)`** *(default)*: `Standar`, `Korporat Biru`, tangga `+X`.
  - **`Pos Dermaga Kompak (Abu-Kuning)`**: `Kompak`, `Industri Abu`, tangga `+X`.
  - **`Pusat Kendali Utama (Besar)`**: `Besar`, `Korporat Biru`, tangga `+X`.
- **Konstanta:** tinggi plinth `0,30 m`, tebal pelat `0,30 m`, kemiringan kaca `8°`, kemiringan atap `4°`, sudut tangga `38°`, tinggi pagar `1,10 m`, `BEVEL = 0.01 m`.
- **Turunan:** jumlah kolom mullion kaca, panjang meja konsol SCADA, dan letak bordes/socket dihitung otomatis dari `width` & `depth`.

---

## 7. *Joint* & Fondasi Gerak (`R-KIN-01`)

| ID Joint | Label Indonesia | Jenis | Sumbu & letak *pivot* | Batas `min .. max` | Kecepatan nyata | Label |
|---|---|---|---|---|---|---|
| `mainDoor` | Pintu masuk Lt.1 | `rot` | Sumbu `Y` di engsel tepi kiri kusen pintu `+Z` | `0° .. 95°` | Manual (~`60°/s`) | [`📐`] |
| `balconyDoor` | Pintu balkon Lt.2 | `rot` | Sumbu `Y` di engsel pintu menuju bordes tangga | `0° .. 95°` | Manual (~`60°/s`) | [`📐`] |
| `panelDoor` | Pintu kabinet panel MCC | `rot` | Sumbu `Y` di engsel pintu kabinet sisi utilitas | `0° .. 110°` | Manual (inspeksi) | [`📐`] |
| `acFanSpin` | Putaran kipas AC outdoor | `fn` | Sumbu `X` lokal di poros 3 kipas unit kondensor AC | `0 .. 1` *(siklus)* | ~`900 rpm` (diperlambat visual) | [`📐`] |
| `windowBlinds` | Tirai anti-silau kaca | `fn` | Skala/translasi turun tirai di dalam kaca Lt.2 | `0 .. 1` *(0 = buka, 1 = turun 65%)* | ~`0,2 m/s` | [`❓`] |
| `interiorLight` | Lampu ruang kontrol | `fn` | Intensitas emisif lampu plafon Lt.2, layar SCADA, & lampu fasad | `0 .. 1` | Instan | [`❓`] |

- **`demo(t)` (`t = 0..1`):** kipas AC berputar terus-menerus; pintu masuk & pintu balkon membuka mulus lalu menutup; tirai anti-silau turun-naik pelan; lampu interior menyala lembut di paruh kedua siklus untuk memperlihatkan konsol SCADA di dalam ruang kontrol.

---

## 8. *Socket* (Titik Sambung)

| Nama *socket* | Tipe *socket* | Posisi (relatif ukuran utama) | Arah keluar | Pasangannya (aset lain) |
|---|---|---|---|---|
| `groundBase` | `ground_pad` | `(0, 0, 0)` | `-Y` | `D` Dermaga / apron terminal |
| `powerConduitIn` | `power_feed` | `(-width/2, 1.2, -depth*0.2)` *(mengikuti sisi utilitas)* | `-X` | Jalur daya `V` Conveyor, `X` Transfer Tower, `M` High-Mast |
| `sightlineQuay` | `view_point` | `(0, floor2Y + 1.5, +depth/2)` | `+Z` | Garis pandang ke `D`, `G`, `H`, `K` |
| `sightlineSilo` | `view_point` | `(0, floor2Y + 1.5, -depth/2)` | `-Z` | Garis pandang ke `S` Silo & `W` Jembatan Timbang |
| `stairEntry` | `pedestrian_access` | `(+width/2 + 1.5, 0, +depth*0.25)` | `+Z` | Jalur akses pejalan kaki apron |

---

## 9. Fitur Wajib untuk QC (T3, T4 & `R-LOOK-01`)

- [ ] Plinth pondasi & tiang kaki tangga luar duduk tepat di `y = 0` tanpa melayang/tenggelam (`R-MATE-01`, toleransi ≤ 1 cm).
- [ ] Lubang kaca panoramik & pintu adalah bukaan fisik nyata (`R-MESH-01`), kaca miring `8°` dengan mullion & tirai, interior konsol SCADA terbaca dari luar.
- [ ] Overhang atap menonjol jelas `1,0–1,3 m` dengan balok konsol penopang fisik.
- [ ] Tangga luar baja terhubung kokoh ke bordes Lt.2 dengan pagar `1,1 m`; pintu balkon tidak menabrak pagar saat terbuka `95°`.
- [ ] Kabinet panel MCC & rak 3 unit AC outdoor menempel kokoh di sisi utilitas dengan kipas berputar mulus.
- [ ] Anggaran kelas **Sedang** (≤ `50.000` segitiga, ≤ `100` mesh), 0 error konsol, 0 `Math.random()`/`Date.now()`.

---

## 10. Asumsi Terbuka (`❓`) & Pertanyaan Kemungkinan

**Daftar asumsi:**
- `❓` Dimensi tapak 3 varian (`9×6,5 m`, `12×8 m`, `16×9,5 m`) dan kemiringan atap `4°` ke belakang.
- `❓` Kaca panoramik dipasang dua arah (`+Z` dermaga dan `-Z` silo) agar satu gedung bisa mengawasi seluruh alur terminal.
- `❓` 3 skema warna fasad dan posisi rak AC/panel di sisi berlawanan dari tangga luar.

**Pertanyaan untuk user:**
1. Apakah ukuran default `12 × 8 × 8,2 m` dengan kaca panoramik depan-belakang sudah sesuai kebutuhan adegan terminal?
2. Lebih suka bentuk atap datar beroverhang miring rendah (`4°`) seperti draf ini, atau atap limas/pelana?
3. Apakah ada foto gedung kontrol pelabuhan (`📷`) untuk acuan warna atau bentuk jendela?

---

- **Persetujuan user untuk mulai bangun:** `[ ] Belum` / `[ ] Disetujui (tanggal: ...)`
