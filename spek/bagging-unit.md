# Spesifikasi Aset: Mobile Bagging Unit (`baggingUnit`)

> **Status:** Draf — menunggu persetujuan user  
> **Instruksi:** Disusun dari `REF-031` (datasheet Nectar Compac M140 / XL 120 & Chronos Richardson containerized twin-line bagging unit). Semua angka dan keputusan berlabel (`📐`, `👤`, `❓`). **Belum menulis kode sampai user menyetujui.**

---

## 1. Identitas & Acuan

- **Kode aset:** `BU`
- **ID di kode:** `baggingUnit`
- **Label tampilan (ID):** `Mesin pengantongan karung (Mobile Bagging Unit)`
- **Kategori folder:** `src/assets/alat/bagging-unit/`
- **Kartu referensi:** `REF-031`
- **Model / merek acuan:** **Nectar Compac M140** (twin-line 50 kg, 140 TPH) & **Compac XL 120** (twin-line FIBC 1.000 kg, 120 TPH) / **Chronos Richardson** containerized port bagging unit [`📐`]

---

## 2. Arah Depan & Ukuran Utama (`R-SCALE-01`)

- **Konvensi sumbu (selaras dermaga & `model-domain.md` [`👤`/`❓`]):**
  - **`+X`:** arah keluar **2 jalur conveyor karung** menuju bak truk datar/palet (sejajar dermaga).
  - **`-X`:** sisi ruang kompresor udara, tangki penerima, & panel kontrol PLC.
  - **`+Z`:** sisi laut (arah pengumpanan dari *grab crane* / *eco-hopper* / *wheel loader*).
  - **`-Z`:** sisi darat (pintu akses & area kerja operator jahit karung).
  - **`+Y`:** ke atas; **`y = 0`** permukaan lantai dermaga.
- **Titik nol (`origin`):** pusat tapak kontainer ISO 20 ft pada permukaan lantai dermaga (`x = 0, y = 0, z = 0`) [`👤`].

| Ukuran | `Compac M140` *(default)* | `Compac XL 120 (Big Bag)` | `Mode Transport (Lipat)` | Sumber |
|---|---|---|---|---|
| Badan kontainer ISO 20 ft (`L × W × H`) | `6,06 × 2,44 × 2,59 m` | `6,06 × 2,44 × 2,89 m` (HC) | `6,06 × 2,44 × 2,59 m` | [`📐` ISO 20 ft] |
| Tinggi lantai kontainer di atas `y = 0` | `0,85 m` | `0,85 m` | `0,85 m` | [`❓`] |
| Mulut hopper atas (`X × Z`) | `3,80 × 2,40 m` | `3,80 × 2,40 m` | terlipat rata `0,40 m` | [`❓`] |
| Tinggi hopper di atas atap kontainer | `2,20 m` | `2,35 m` | `0,40 m` | [`❓`] |
| **Tinggi total (`totalHeight`)** | **`5,64 m`** | **`6,09 m`** | **`3,84 m`** | [`📐`/`❓`] |
| Panjang 2 conveyor keluar (`+X`) | `4,10 m` (terbentang) | `3,60 m` (meja roller) | terlipat tegak (`+0,55 m`) | [`❓`] |
| **Panjang total (`totalLength`)** | **`10,16 m`** | **`9,66 m`** | **`6,61 m`** | [`📐`/`❓`] |
| Bentang 4 kaki outrigger (`Z`) | `3,80 m` (terbentang) | `3,80 m` (terbentang) | `2,44 m` (terlipat) | [`❓`] |
| Kapasitas nyata | `140 TPH` (50 kg × 2 jalur) | `120 TPH` (1.000 kg × 2 jalur) | — | [`📐`] |

---

## 3. Massa Utama, Proporsi Sub-Zona & Sudut Khas (`R-PROP-01`, `R-FORM-02`)

1. **Sasis beroda & 4 outrigger hidrolik** (`y = 0,00 .. 0,85 m`, ~15% tinggi) — balok sasis I-beam dengan 4 roda ban industri ganda + 4 lengan outrigger sudut bertelapak pelat baja yang menekan lantai dermaga [`📐`/`❓`].
2. **Rangka kontainer ISO 20 ft dengan pintu sayap** (`y = 0,85 .. 3,44 m`, ~46% tinggi) — rangka baja kontainer lengkap dengan *corner casting*; sepertiga belakang (`-X`) tertutup dinding berombak untuk ruang kompresor & PLC, dua pertiga depan (`+X`) terbuka dengan 2 pintu sayap kiri-kanan yang naik `90°` menjadi kanopi pelindung operator [`📐`].
3. **Hopper umpan atas (*top feed hopper*)** (`y = 3,44 .. 5,64 m`, ~39% tinggi) — piramida terpancung sudut lereng `52°` duduk tepat di atas zona timbang-isi, dilengkapi kisi penyaring (*impact grill*) & pagar keselamatan keliling `1,1 m` [`📐`/`❓`].
4. **2 jalur timbang-karung kembar (*twin-line*)** — di dalam ruang kerja kontainer: 2 corong timbang *net-weigher*, 2 klem jepit karung, dan 2 tiang mesin jahit (*stitching pedestal*) [`📐`].
5. **2 conveyor karung keluar** (menjulur ke `+X`) — dua sabuk conveyor paralel (atau meja roller bermotor pada `XL 120`) dengan deretan karung 50 kg (atau 2 big bag 1 t) bergerak keluar menuju bak truk [`📐`].

---

## 4. Daftar Bagian, Penopang (*Tectonics*), Material & Bevel (`R-ORDER-01`: Alat Berat & Mesin)

| ID Kode (`camelCase`) | Label Indonesia | Bentuk dasar | Menempel / ditopang oleh (`R-MATE-01`) | Material | Bevel | Label |
|---|---|---|---|---|---|---|
| **(1) Patokan `y = 0`, roda & kaki outrigger** | | | | | | |
| `wheelChassis` | Sasis & 4 roda ban | Balok rangka bawah + 2 gardan + 4 ban industri (`cyl` + velg) + lidah tarik (`drawbar`) | Ban menyentuh tepat `y = 0` | `darkSteel`, `rubber`, `steel` | `0.015 m` | [`📐`/`❓`] |
| `outriggerLegs` | 4 kaki outrigger hidrolik *(joint)* | Lengan geser keluar + silinder hidrolik vertikal + pelat telapak (`pad`) | Terpasang pada 4 sudut `wheelChassis`, telapak turun menyentuh `y = 0` | Cat utama + `steel` + `safetyYel` | `0.01 m` | [`📐`/`❓`] |
| **(2) Rangka kontainer ISO 20 ft** | | | | | | |
| `containerFrame` | Rangka kontainer ISO 20 ft | 4 tiang sudut + 8 *corner casting* + balok atas/bawah + lantai pelat bordes | Duduk di atas `wheelChassis` (`y = 0,85 m`) | Cat utama | `0.015 m` | [`📐`] |
| `compressorBay` | Ruang kompresor & panel PLC | Dinding berombak sisi `-X` + kisi ventilasi + kotak kompresor + tangki udara + panel PLC + lampu status | Menyatu di sepertiga belakang `containerFrame` | Cat utama + `darkSteel` + `steel` | `0.01 m` | [`📐`/`❓`] |
| **(3) Sendi gerak (kanopi, hopper gate, conveyor)** | | | | | | |
| `sideCanopyDoor` | 2 pintu sayap kanopi *(joint)* | 2 daun panel baja besar berengsel atas + 2 penopang pegas gas (*gas strut*) | Berengsel di rel atas kiri (`-Z`) & kanan (`+Z`) `containerFrame` | Cat utama + `darkSteel` | `0.01 m` | [`📐`] |
| `hopperGate` | Katup dosing pneumatik *(joint)* | 2 katup sektor di dasar hopper + silinder udara kecil | Terpasang di flens bawah `topHopper` | `darkSteel` | `0.01 m` | [`📐`] |
| `outfeedConveyor` | 2 conveyor karung keluar *(joint)* | Rangka baja kembar + rol ujung + sabuk karet + rel pemandu samping + tiang penyangga lipat | Berengsel di ujung `+X` lantai `containerFrame` | `darkSteel` + `rubber` + `safetyYel` | `0.01 m` | [`📐`] |
| **(4) Hopper atas & mesin timbang-isi kembar** | | | | | | |
| `topHopper` | Hopper umpan atas | Piramida terpancung sudut `52°` + rusuk pengaku + kisi pelindung atas (`impactGrill`) | Dibaut ke rangka atap `containerFrame` (`y = 3,44..5,64 m`) | Cat utama + `darkSteel` | `0.015 m` | [`📐`/`❓`] |
| `weighingLine` | 2 unit timbang-isi kembar | 2 kotak *net-weigher* + 2 corong jepit karung + 2 tiang mesin jahit (*stitcher*) | Menggantung dari bawah `topHopper` & berdiri di lantai kontainer | `steel` + `darkSteel` | `0.01 m` | [`📐`] |
| **(5) Muatan karung** | | | | | | |
| `cargoBags` | Deretan karung 50 kg / big bag *(joint)* | Bantal melengkung (`rbox` berbevel tebal + lipatan jahit atas) atau kubus FIBC 4-loop (`XL 120`) | Duduk tepat di permukaan sabuk `outfeedConveyor` | Kain karung krem `#ece7da` | `0.02 m` | [`📐`/`❓`] |
| **(6) Akses & detail kecil** | | | | | | |
| `accessLadder` | Tangga akses & pagar hopper | Tangga vertikal (`createLadder`) di sisi `-X` + pagar `1,1 m` mengelilingi atap kontainer | Dibaut ke rangka kontainer & atap | `safetyYel` + `darkSteel` | `0.01 m` | [`📐`] |
| `beaconLights` | Lampu kerja & suar peringatan | 2 lampu kerja LED di bawah kanopi + 1 lampu suar kuning di sudut atas | Menempel pada `containerFrame` | `darkSteel` + emisif kuning/putih | `0.01 m` | [`❓`] |

---

## 5. Palet Warna & Kontras Material (`R-LOOK-01`)

| Peran warna | Kode Hex & *roughness* | Dipakai pada bagian | Label asal |
|---|---|---|---|
| Badan utama (`color`) | Biru `#1f5fa8` *(default)* / Hijau Nectar `#2a7b4f` / Kuning `#e3b21b` (`roughness 0.45`) | Rangka kontainer, pintu sayap kanopi, hopper atas, lengan outrigger | [`📐`/`❓`] |
| Sasis & mekanis gelap | `#2f3338` (`M.darkSteel`, `roughness 0.55`) | Sasis roda, rangka conveyor, kisi hopper, kompresor, panel PLC | [`📐`] |
| Karet & sabuk | `#1c1c1e` (`M.rubber`, `roughness 0.85`) | Ban roda, sabuk conveyor, rok debu corong | [`📐`] |
| Aksen keselamatan | `#f2b705` (`M.safetyYel`, `roughness 0.45`) | Pagar atas, tangga, pelat telapak outrigger, rel pemandu conveyor | [`📐`] |
| Karung curah | `#ece7da` (`roughness 0.90`) | Karung PP 50 kg / FIBC 1.000 kg | [`📐`] |

---

## 6. Parameter vs Konstanta vs Turunan (`R-PARAM-01`)

- **Parameter:**
  - `modelClass` (`Varian mesin`): `'Compac M140'` *(default, 50 kg)* | `'Compac XL 120'` *(Big Bag 1.000 kg)* — dua seri utama Nectar Compac [`📐`].
  - `color` (`Warna cat`): `'Biru'` *(default)* | `'Hijau Nectar'` | `'Kuning'` — variasi armada pelabuhan [`📐`/`❓`].
  - `showBags` (`Tampilkan karung`): `true` *(default)* | `false` — memudahkan inspeksi mekanisme kosong vs beroperasi [`❓`].
- **Preset Nyata (`📐`):**
  - **`Compac M140 (50 kg · Operasi)`** *(default)*: `Compac M140`, Biru, outrigger terbentang, kanopi buka `85°`, conveyor terbentang, karung aktif.
  - **`Compac XL 120 (Big Bag 1 t)`**: `Compac XL 120`, Hijau Nectar, meja roller & big bag FIBC aktif.
  - **`Mode Transport (Terlipat)`**: `Compac M140`, Kuning, outrigger terangkat, kanopi tutup `0°`, conveyor lipat tegak, karung nonaktif.
- **Konstanta:** panjang kontainer `6,06 m`, lebar `2,44 m`, tinggi sasis `0,85 m`, sudut lereng hopper `52°`, tinggi pagar `1,10 m`, `BEVEL = 0.01 m`.
- **Turunan:** tinggi total, jarak antar-jalur kembar (`±0,55 m` di sumbu `Z`), posisi ujung conveyor & socket `bagOutLeft`/`bagOutRight`.

---

## 7. *Joint* & Fondasi Gerak (`R-KIN-01`)

| ID Joint | Label Indonesia | Jenis | Sumbu & letak *pivot* | Batas `min .. max` | Kecepatan nyata | Label |
|---|---|---|---|---|---|---|
| `outriggerDeploy` | Kaki outrigger hidrolik | `fn` | 4 lengan menggeser keluar `±0,68 m` (`Z`) & kaki turun menyentuh `y = 0` | `0 .. 1` *(0 = lipat, 1 = menumpu)* | ~`15 detik` siklus penuh | [`📐`/`❓`] |
| `sideCanopy` | Buka pintu sayap kanopi | `rot` | Sumbu `X` di engsel atas kiri (`-Z`) & kanan (`+Z`) kontainer | `0° .. 95°` *(85° default operasi)* | Hidrolik/gas strut (~`15°/s`) | [`📐`] |
| `conveyorExtend` | Bentang conveyor karung | `fn` | Sumbu `Z` di engsel pangkal conveyor (`+X`); `0` = lipat tegak `85°`, `1` = kerja `10°` | `0 .. 1` | ~`10 detik` | [`📐`/`❓`] |
| `beltRun` | Jalan sabuk & aliran karung | `fn` | Translasi looping karung sepanjang 2 sabuk conveyor keluar ke `+X` | `0 .. 1` *(siklus)* | `0,6 m/s` (20 karung/menit/jalur) | [`📐`] |
| `hopperGate` | Bukaan katup dosing | `rot` | Sumbu `Z` di poros katup dasar hopper | `0° .. 45°` | Pneumatik cepat (~`90°/s`) | [`📐`] |
| `travel` | Geser unit di dermaga | `fn` | Translasi sepanjang `X` + putaran 4 roda sinkron (aktif saat `outriggerDeploy = 0`) | `-4 .. +4 m` | ~`1,0 m/s` (ditarik traktor) | [`❓`] |

- **`demo(t)` (`t = 0..1`):** unit dalam posisi kerja (`outriggerDeploy = 1`, `sideCanopy = 85°`, `conveyorExtend = 1`); katup `hopperGate` berdenyut mengisi timbangan tiap siklus, sementara `beltRun` menggerakkan deretan karung 50 kg (atau big bag) terus-menerus keluar di 2 jalur conveyor.

---

## 8. *Socket* (Titik Sambung)

| Nama *socket* | Tipe *socket* | Posisi (relatif ukuran utama) | Arah keluar | Pasangannya (aset lain) |
|---|---|---|---|---|
| `hopperIntake` | `grain_intake` | `(+0.4, totalHeight, 0)` | `+Y` | `G` Grab Crane / `H` Eco-Hopper (`dischargeChute`) |
| `bagOutLeft` | `bag_discharge` | `(conveyorTipX, conveyorTipY, -0.55)` *(dinamis mengikuti `conveyorExtend`)* | `+X` | Truk datar / area paletisasi |
| `bagOutRight` | `bag_discharge` | `(conveyorTipX, conveyorTipY, +0.55)` *(dinamis mengikuti `conveyorExtend`)* | `+X` | Truk datar / area paletisasi |
| `groundContact` | `ground_pad` | `(0, 0, 0)` | `-Y` | `D` Dermaga (`apron`) |

---

## 9. Fitur Wajib untuk QC (T3, T4 & `R-LOOK-01`)

- [ ] Siluet langsung dikenali sebagai unit pengantongan berbasis kontainer ISO 20 ft dengan hopper piramida atas & 2 conveyor karung keluar.
- [ ] Roda ban menyentuh tepat `y = 0`; saat `outriggerDeploy = 1`, keempat telapak outrigger juga menyentuh tepat `y = 0` tanpa tembus lantai (`R-MATE-01`).
- [ ] Pintu sayap kanopi membuka mulus `0° → 95°` tanpa menabrak hopper atas atau rangka kontainer (`R-COLL-02`).
- [ ] 2 jalur mesin timbang-isi di dalam ruang kerja terlihat jelas saat kanopi terbuka; deretan karung duduk rapat di atas sabuk conveyor.
- [ ] Perbedaan preset `M140` (karung 50 kg) vs `XL 120` (Big Bag 1.000 kg) vs `Mode Transport` (lipat rapi) terbaca jelas.
- [ ] Anggaran kelas **Sedang** (≤ `50.000` segitiga, ≤ `100` mesh), 0 error konsol, 0 `Math.random()`/`Date.now()`.

---

## 10. Asumsi Terbuka (`❓`) & Pertanyaan Kemungkinan

**Daftar asumsi:**
- `❓` Tinggi sasis roda `0,85 m`, ukuran mulut hopper `3,80 × 2,40 m`, dan panjang conveyor keluar `4,10 m`.
- `❓` Pada `Mode Transport`, hopper atas disederhanakan melipat turun rata di atap kontainer.
- `❓` Warna default Biru Industri (opsi Hijau Nectar & Kuning).

**Pertanyaan untuk user:**
1. Apakah varian `Compac M140` (karung 50 kg) cocok sebagai default, dengan `Compac XL 120` (Big Bag 1 ton) sebagai pilihan preset?
2. Apakah Anda lebih suka warna default **Hijau Nectar** (ciri khas pabrikan) atau **Biru Industri** agar seragam dengan Eco-Hopper `H`?
3. Ada foto referensi lapangan (`📷`) mesin pengantongan dermaga yang pernah Anda temui?

---

- **Persetujuan user untuk mulai bangun:** `[ ] Belum` / `[ ] Disetujui (tanggal: ...)`
