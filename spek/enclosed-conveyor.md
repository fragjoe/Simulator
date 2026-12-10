# Spesifikasi Aset: Conveyor Tertutup (`enclosedConveyor`)

> **Status:** Disetujui user (2026-12-09) — siap dibangun (`R-ORDER-01`)  
> **Instruksi:** Disusun dari `REF-015` (**AGI Hi Roller 48"** & **Bruks Siwertell Air-Cushion Belt**, **Bühler RFKG / AGI Tramco Model G Enclosed Chain**, standar **NFPA 68 / ATEX** `📐`), `pengetahuan/model-domain.md`, `pengetahuan/taksonomi.md`, keselarasan elevasi `H` Eco-Hopper (`1,20 m` `👤`), serta penyesuaian user (`👤`: *catwalk* `-Z`, motor & pintu `+Z`, kaca intip di beberapa titik sepanjang selubung). Semua angka dan keputusan berlabel (`📷`, `📐`, `👤`, `❓`).

---

## 1. Identitas & Acuan

- **Kode aset (1 huruf):** `V`
- **ID di kode:** `enclosedConveyor`
- **Label tampilan (ID):** `Conveyor tertutup`
- **Kategori folder:** `src/assets/angkut/enclosed-conveyor/` (modular `< 450` baris/file: `index.js`, `trestle.js`, `housing.js`, `mechanisms.js`)
- **Status detail (`R-DETAIL-01`):** **Hero** (penghubung utama seluruh alur bongkar & muat antara `H`/`U`/`L`/`E`/`S` di Zona 2–4) [`👤`]
- **Kartu referensi:** `REF-015`
- **Model / merek acuan (`📐`):**
  1. **Sabuk Tertutup / *Air-Cushion Belt*** — acuan **AGI Hi Roller 48" (`1.200 mm`) & Bruks Siwertell *The Belt Conveyor*** (`1.000–1.500 TPH`, modul truss `6 m`) [`📐`]
  2. **Rantai Tertutup / *Drag Chain*** — acuan **Bühler RFKG / AGI Tramco Model G** (`600–1.200 TPH`, kecepatan lembut `0,4–0,8 m/s`, maks tanjakan `15°`) [`📐`]

---

## 2. Arah Depan & Ukuran Utama (Satu Sumber Kebenaran — `R-SCALE-01`)

- **Konvensi sumbu (selaras `D` Dermaga, `H` Eco-Hopper & `model-domain.md` [`👤`]):**
  - **`+X`:** arah aliran muatan maju ke **stasiun kepala / penggerak / corong buang**.
  - **`-X`:** **stasiun ekor / corong terima / pengencang sabuk** (*take-up*).
  - **`+Z`:** sisi depan pengamatan Viewer — berisi unit motor penggerak + pintu inspeksi berengsel & kaca intip agar mudah diamati [`❓`].
  - **`-Z`:** sisi darat — berisi jalur inspeksi (*catwalk*) berpagar & tangga akses berkurung, konsisten dengan posisi akses sisi darat pada `H` Eco-Hopper [`👤`/`❓`].
  - **`+Y`:** ke atas; **`y = 0`** tepat di alas tapak pondasi beton pada permukaan dermaga/tanah.
- **Ukuran utama & sub-konfigurasi (`spanLength` default = `18,00 m` [`📐` modul 3 × 6 m]):**

| Parameter / Dimensi | **Sabuk Tertutup (`belt`, default)** | **Rantai Tertutup (`chain`)** | Sumber |
|---|---|---|---|
| Panjang bentang (`spanLength`) | **`18,00 m`** (opsi `12 \| 18 \| 24 \| 30 m`, langkah `6 m`) | **`18,00 m`** (opsi `12 \| 18 \| 24 \| 30 m`) | `📐` modul truss `6 m` Bruks |
| Lebar luar selubung (`casingWidth`) | **`1,36 m`** (sabuk `1,20 m` / `48"`) | **`0,94 m`** (casing rantai `~920–1000 mm`) | `📐` Hi Roller 48" / Bühler |
| Tinggi penampang selubung (`casingHeight`) | **`0,84 m`** (palung + tudung trapesium/lengkung) | **`0,68 m`** (bak kotak berflens + tutup miring) | `📐` Hi Roller / Tramco |
| Lebar jalur *catwalk* (`walkwayWidth`) | **`0,75 m`** (+ lebar rangka & pagar = total lebar `~2,5–2,8 m`) | **`0,75 m`** | `📐` rentang `0,5–0,8 m` |
| Elevasi `apron` *(Datar Dermaga)* | Sumbu `y = 0,72 m` → bibir masuk **`feedIn` = `1,20 m`**; dasar selubung `y = 0,32 m`; ujung buang `y = 0,18 m` | Sumbu `y = 0,76 m` → bibir masuk **`feedIn` = `1,20 m`**; ujung buang `y = 0,20 m` | `👤`/`📐` selaras `H` (`1,20 m`) |
| Elevasi `inclined` *(Tanjakan `15°`, default)* | Ekor `feedIn` **`y = 1,20 m`** → menanjak **`15°`** → kepala `y ≈ 4,6–7,8 m` (tergantung panjang) | Sama (`15°` batas standar rantai curah) | `📐` maks `15°` Bühler/Tramco |
| Elevasi `gallery` *(Galeri Tinggi)* | Sumbu `y = 6,25 m` → dasar balok truss `y = 5,15 m` (ruang kolong **`≥ 5,0 m`**, lega untuk `T` Truk `3,45 m`) | Sumbu `y = 6,25 m` → dasar rangka `y ≥ 5,15 m` | `📐`/`❓` lintas truk `3,45 m` |

- **Titik nol (`origin`):** pusat panjang `(0, 0, 0)` pada permukaan lantai `y = 0` (`tailX = -L/2`, `headX = +L/2`) [`👤`].

---

## 3. Massa Utama, Proporsi Sub-Zona & Sudut Khas (`R-PROP-01`, `R-FORM-02`)

1. **Sub-zona Menara Penopang & Tapak (`trestleBents`, 0%–85% tinggi di bawah konveyor):** blok pondasi beton (`y = 0`), tiang H-beam (`ibeam`) dengan pengaku silang X + *gussetPlate*, jarak antar-menara `6,0 m` (`apron` memakai penopang *stanchion* H rendah `0,3–0,7 m`; `gallery` menyisakan ruang bebas antar-tiang `≥ 6,0 m` × tinggi `≥ 5,15 m` untuk truk) [`📐`].
2. **Sub-zona Rangka Galeri (`galleryTruss`, sepanjang bentang `100% L`):** galeri baja *Warren truss* berbatang tepi `ibeam`, diagonal bersudut sama, *gussetPlate* tiap simpul `2,0 m`, dan palang melintang (*transom*) penopang selubung; miring tepat **`15,0°`** pada mode `inclined` (`R-FORM-02`) [`📐`].
3. **Sub-zona Stasiun Ekor & Terima (`-X`, ~15% panjang):** rumah puli ekor + *pillow block bearing* luar kiri-kanan, pengencang ulir (*screw take-up*) ber-rel pemandu eksak (`R-KIN-02`), dan corong masuk atas (`inletHopper`) ber-flens baut + rok penyegel karet (`feedIn` di `y = 1,20 m`) [`📐`/`👤`].
4. **Sub-zona Selubung Utama & Akses Sisi (~70% panjang tengah):** selubung kedap hujan ber-sambungan flens baut tiap `2,0 m` (`boltFlange`), modul *air-cushion blower* keong (`belt`), **panel pelepas ledakan debu + tudung pengarah miring (`explosionVent`)** tiap `6 m`, **2 pintu inspeksi berengsel (`inspectionHatch`)** dengan kaca intip & ruang dalam berisi sabuk/pelat rantai + aliran biji (`R-MESH-01`), serta **jalur inspeksi *catwalk* kisi baja + pagar `1,1 m` + tangga vertikal berkurung (`createLadder`)** di sisi `-Z` [`📐`].
5. **Sub-zona Stasiun Kepala, Penggerak & Buang (`+X`, ~15% panjang):** tudung kepala melengkung (`headHood`) dengan *pillow block* luar, konsol baja penyangga **motor listrik bersirip + *gearbox* + pelindung penggerak kuning (`safetyYel`)**, panel listrik + lampu status menara, dan **corong buang bawah (`headDischargeChute`)** ber-gerbang pengalih geser (`dischargeGate`) + rok karet bawah [`📐`].

---

## 4. Daftar Bagian, Penopang (*Tectonics*), Bentuk, Material & Bevel (`R-ORDER-01`)

> **Urutan susun & bangun komponen (`R-ORDER-01`, Alat Berat/Infrastruktur):** (1) patokan `y = 0` & pondasi → (2) tiang/menara penopang & pengaku → (3) rangka galeri `truss` → (4) sendi gerak & pemandu (`beltRun`, `takeUpTension`, `inspectionHatch`, `dischargeGate`) → (5) selubung tertutup, corong, mekanisme dalam, motor & panel ledakan → (6) *catwalk*, tangga akses & detail tersier keselamatan. Dibangun tuntas setelah 1× persetujuan spek.

| ID Kode (`camelCase`) | Label Indonesia | Bentuk asli (`R-FORM-01`, `R-FORM-02`, `R-SMOOTH-01`) | Menempel / ditopang oleh (`R-MATE-01`, `R-MATE-02`) | Material (`R-MAT-01`) | Bevel (`BEVEL_PRESET`) | Label |
|---|---|---|---|---|---|---|
| `concreteFooting` | Tapak pondasi beton | Balok pondasi ber-bevel + pelat angkur baja + 4 baut `createAnchorBolt` | Menapak tepat `y = 0` di bawah tiap kaki menara/tiang | `M.concrete`, `M.steel` | `concrete` | `📐`/`❓` |
| `trestleBent` | Menara penopang baja | Tiang H-beam (`ibeam`) + balok melintang + pengaku silang X (`ibeam`/`pipe`) + `gussetPlate` | Dibaut di atas pelat dasar `concreteFooting`, menopang `galleryTruss` | `M.darkSteel` | `structural` | `📐` |
| `galleryTruss` | Rangka galeri baja (*truss*) | Gelagar *Warren truss* (`ibeam` atas/bawah + diagonal + `gussetPlate` + *transom* bawah, sudut `0°` / `15°`) | Duduk di atas balok kepala `trestleBent` | `M.darkSteel` | `structural` | `📐` |
| `tailTakeUpFrame` & `takeUpBlock` *(joint)* | Rangka & blok pengencang ulir ekor | Rel pemandu U + batang ulir berputar (`cyl` `arcSeg`) + blok rumah bantalan luar geser (`R-KIN-02`) | Menyatu di ujung `-X` `galleryTruss` / selubung ekor | `M.darkSteel`, `M.steel` | `steel` | `📐` |
| `conveyorHousing` | Selubung tertutup utama | Profil `extrude` tudung trapesium/lengkung + palung bawah (`belt`) / kotak flens baut tiap `2 m` (`chain`), tebal dinding fisik `0,03 m` (`R-MESH-01`) | Duduk baut di atas *transom* `galleryTruss` | `paintedPlate` (`Abu`/`Biru`/`Kuning`) | `plate` | `📐` |
| `airBlowerUnit` *(`belt`)* | Kipas *blower air-cushion* | Rumah keong (`extrude` `smoothCreased`) + motor + pipa udara masuk ke dasar selubung (`pipeBetween`) | Menempel pada konsol sisi bawah `conveyorHousing` | `paintedPlate`, `M.darkSteel`, `M.steel` | `steel` | `📐`/`❓` |
| `inletHopper` | Corong terima muatan | Piramida terpancung/kotak ber-flens atas + rok penyegel karet (`rubberSkirt`) | Dibaut di atas selubung zona ekor (`feedIn` di `y = 1,20 m` mode `apron`/`inclined`) | `M.darkSteel`, `M.rubber` | `plate` / `rubber` | `📐`/`👤` |
| `internalConveyor` *(joint `beltRun`)* | Sabuk / rantai & biji di dalam | Puli kepala & ekor `lathe` + poros luar + sabuk cekung ber-cleat / deretan *flight* rantai `InstancedMesh` + volume biji `bulkGrainStream` (`R-BULK-01`) | Berputar di bantalan luar `tailTakeUpFrame` & `headHood`, berjalan sepanjang dasar `conveyorHousing` | `M.rubber`, `M.steel`, `grainMat` | `rubber`/`steel` | `📐` |
| `inspectionHatch` *(joint)* | Pintu inspeksi berengsel (×2) | Bingkai lubang fisik nyata di dinding `+Z` (`R-MESH-01`) + daun pintu berengsel & kaca intip + engsel & kait klem (`R-ART-01`) | Berengsel di tepi atas bingkai pada `conveyorHousing` (sisi `+Z` dekat ekor & kepala) | `paintedPlate`, `M.glass`, `M.darkSteel` | `plate` | `📐`/`👤` |
| `sightWindow` | Kaca intip multi-titik (×4–6) | Lubang jendela fisik nyata di beberapa segmen dinding `+Z` & `-Z` serta sisi `headHood` + bingkai karet/baja berbaut + kaca sedikit masuk (`R-ART-01`, `R-MESH-01`) | Terpasang pada segmen dinding `conveyorHousing` & `headHood` agar sabuk/rantai & biji terlihat dari luar tanpa membuka pintu | `M.darkSteel`, `M.rubber`, `M.glass` | `plate` | `👤`/`📐` |
| `explosionVent` | Panel pelepas ledakan debu | Bingkai flens baut + panel kubah ber-garis kuning-hitam + tudung pengarah miring (`extrude`) | Dibaut di punggung atas `conveyorHousing` tiap `6 m`, mengarah keluar menjauhi `catwalk` | `M.steel`, `M.safetyYel` | `plate` | `📐` |
| `headHood` & `driveAssembly` | Tudung kepala & motor penggerak | Tudung puli kepala (`extrude` `smoothCreased`) + *pillow block* luar + konsol baja + motor bersirip + *gearbox* + **pelindung penggerak kuning** + kotak terminal & lampu status | Terpasang di ujung `+X` `galleryTruss`; motor menempel di konsol sisi poros kepala (`+Z`) | `paintedPlate`, `M.darkSteel`, `M.safetyYel`, `M.steel` | `steel` / `plate` | `📐` |
| `headDischargeChute` & `dischargeGate` *(joint)* | Corong buang bawah & gerbang | Corong miring ber-flens + plat gerbang geser + aktuator silinder + rok karet bawah + aliran tuang biji `cargoPour` (parkir `scale 0,01` saat off, `R-SCALE-01`) | Dibaut di bawah `headHood` (`+X`) | `M.darkSteel`, `M.rubber`, `M.steel` | `plate` / `rubber` | `📐` |
| `catwalk` *(opsional `walkway`)* | Jalur inspeksi & pagar | Konsol siku penopang + lantai kisi baja (`M.grating`) + *kickplate* + tiang & 2 rel pagar `1,1 m` (`pipeBetween`) + gerbang ujung | Menempel ke sisi `-Z` `galleryTruss` sepanjang bentang (`maxAnchorGap ≤ 0,08 m`, `R-MATE-02`) | `M.grating`, `M.darkSteel`, `M.safetyYel` | `structural` | `📐` |
| `accessLadder` *(mode `inclined`/`gallery`)* | Tangga akses berkurung | Tangga vertikal (`createLadder`) + ring sangkar pelindung (*safety cage*) + gerbang masuk ke `catwalk` | Kaki menapak pondasi `y = 0`, puncak tersambung rapat ke ujung `catwalk` | `M.darkSteel`, `M.safetyYel` | `steel` | `📐` |
| `pullCordSafety` | Tali darurat & sakelar | Sakelar tarik kuning-merah tiap `6 m` + kabel merah memanjang (`pipeBetween`) | Terpasang pada tiang bracket di sisi `catwalk` / rangka selubung | `M.safetyYel`, `M.rubber`/merah | — | `📐` |

---

## 5. Palet Warna & Kontras Material (`R-LOOK-01`)

| Peran warna | Kode Hex & karakter | Dipakai pada bagian | Label asal |
|---|---|---|---|
| Selubung utama (pilihan) | `#8b939c` (Abu Baja Galvanis — default, `roughness 0,48`) / `#245c94` (Biru, `0,42`) / `#d49e15` (Kuning, `0,44`) | `conveyorHousing`, `headHood`, `airBlowerUnit`, `inspectionHatch` | `📐`/`❓` |
| Rangka struktural gelap | `#34373b` (`M.darkSteel`, `roughness 0,58`) | `trestleBent`, `galleryTruss`, `inletHopper`, `headDischargeChute`, motor | `📐` |
| Baja terang & mekanis | `#b9bec4` (`M.steel`, `roughness 0,34`) | Flens baut, rumah *pillow block*, batang ulir *take-up*, poros, panel ledakan | `📐` |
| Lantai kisi & rongga gelap | `M.grating` & rongga `#17191c` | Lantai `catwalk`, bagian dalam corong & selubung di balik pintu inspeksi | `📐` |
| Karet & sabuk | `#1a1b1e` (`M.rubber`, `roughness 0,88`) | Sabuk conveyor, *rubberSkirt*, penyegel pintu | `📐` |
| Aksen keselamatan | `#f2b705` (`M.safetyYel`, `roughness 0,46`) & `#c93428` (Merah) | Pagar `catwalk`, pelindung penggerak (*drive guard*), *deflector* panel ledakan, sakelar & tali *pull-cord* | `📐` |
| Beton pondasi | `#9ca0a4` (`M.concrete`, `roughness 0,92`) | `concreteFooting` di `y = 0` | `📐` |
| Biji curah | `#d4a84f` (Gandum) / `#e2b63b` (Jagung) | Aliran biji di dalam sabuk/rantai & aliran tuang corong kepala | `📐` |

---

## 6. Daftar Detail Penanda Nyata Usulan (`R-DETAIL-01` — `penanda-nyata.md`)

*(Silakan coret bila ada yang kurang pas; yang disetujui menjadi fitur wajib QC)*:
- **Sambungan & Ketebalan (`R-ART-01`, `R-MESH-01`):** garis sambungan flens baut antar-modul selubung tiap `2 m`, pelat kaki + 4 baut angkur di setiap tapak pondasi, *gussetPlate* pada simpul *truss*, dan bingkai pintu inspeksi berketebalan nyata dengan kaca intip transparan + engsel + klem pengunci [`📐`].
- **Mekanisme & Skala Manusia:** rumah bantalan poros luar (*pillow block bearings*) di luar selubung debu, pengencang ulir *screw take-up* ekor, sirip pendingin motor + *gearbox* + pelindung rantai kuning, *catwalk* kisi baja selebar `0,75 m` ber-kickplate + pagar 2 rel `1,1 m`, serta tangga vertikal berkurung pengaman pada mode tinggi [`📐`].
- **Keselamatan Pabrik Debu:** panel pelepas ledakan (*explosion vent*) dengan tudung pengarah miring dan garis peringatan di punggung atas konveyor, serta tali darurat merah (*pull-cord*) + sakelar tiap `6 m` dan lampu status menara di kepala [`📐`].

---

## 7. Parameter vs Konstanta vs Turunan (`R-PARAM-01`)

### Parameter
1. **`conveyorType`** (`Tipe conveyor`): `'belt'` *(default — Sabuk Tertutup / Air-Cushion)* | `'chain'` *(Rantai Tertutup / Drag Chain)* — sesuai 2 tipe resmi di `taksonomi.md` §2C [`📐`/`👤`].
2. **`configuration`** (`Susunan jalur`): `'inclined'` *(default — Tanjakan `15°` dari `1,20 m`)* | `'apron'` *(Datar Dermaga `1,20 m`)* | `'gallery'` *(Galeri Tinggi `y = 6,25 m` lintas truk)* — kebutuhan 3 segmen jalur di `model-domain.md` [`📐`/`👤`].
3. **`spanLength`** (`Panjang bentang (m)`): `18` *(default)*, opsi `12 | 18 | 24 | 30` (step `6`) — kelipatan modul `6 m` Bruks [`📐`].
4. **`walkway`** (`Jalur inspeksi`): `true` *(default)* | `false` — konveyor dermaga/galeri ber-catwalk vs segmen tanpa walkway [`📐`].
5. **`cargoType`** (`Jenis biji curah`): `'Gandum'` *(default)* | `'Jagung'` — selaras `K`, `G`, `T` [`👤`].
6. **`showCargo`** (`Tampilkan aliran biji`): `true` *(default)* | `false` — memudahkan QC dalam selubung (`R-BULK-01`) [`👤`].
7. **`color`** (`Warna selubung`): `'Abu Baja'` *(default)* | `'Biru'` | `'Kuning'` [`❓`].

### Preset Referensi
1. **`Sabuk Tertutup — Tanjakan 15° (Hi Roller / Bruks · Gandum)`** *(default)* (`belt`, `inclined`, `18 m`, `walkway: true`, `Gandum`, `Abu Baja`) [`📐`]
2. **`Sabuk Tertutup — Datar Dermaga 1,20 m (Cocok Eco-Hopper)`** (`belt`, `apron`, `18 m`, `walkway: true`, `Gandum`, `Abu Baja`) [`📐`/`👤`]
3. **`Sabuk Tertutup — Galeri Tinggi 6,2 m (Lintas Truk)`** (`belt`, `gallery`, `24 m`, `walkway: true`, `Jagung`, `Biru`) [`📐`]
4. **`Rantai Tertutup — Datar Dermaga (Bühler RFKG / Tramco)`** (`chain`, `apron`, `18 m`, `walkway: true`, `Jagung`, `Abu Baja`) [`📐`]
5. **`Rantai Tertutup — Tanjakan 15° (Tanpa Catwalk · Kuning)`** (`chain`, `inclined`, `18 m`, `walkway: false`, `Gandum`, `Kuning`) [`📐`]

### Konstanta & Turunan
- **Konstanta:** sudut tanjakan = `15°` [`📐`], modul flens selubung = `2,0 m` [`❓`], jarak *trestle* / panel ledakan = `6,0 m` [`📐`], tinggi pagar = `1,10 m` [`📐`], lebar *catwalk* = `0,75 m` [`📐`].
- **Turunan:** `tailX = -spanLength / 2`, `headX = +spanLength / 2`, `inletX = tailX + 2,20 m`, `dischargeX = headX - 0,75 m`, elevasi `tailY`/`headY` & jumlah menara penopang dihitung otomatis dari `spanLength` dan `configuration`.

---

## 8. *Joint* & Fondasi Gerak (`R-KIN-01` & `R-KIN-02`)

| ID Joint | Label Indonesia | Jenis | Sumbu & *pivot* | Batas `min .. max` | Kecepatan nyata | Label |
|---|---|---|---|---|---|---|
| `beltRun` | Gerak sabuk / rantai | `fn` | Putaran puli kepala/ekor/penggerak + geser *cleat* sabuk / *flight* rantai (`InstancedMesh`) + riak aliran biji di dalam | `0 .. 1` *(siklus looping)* | Sabuk `2–5 m/s`; rantai `0,4–0,8 m/s` | `📐` |
| `inspectionHatch` | Buka pintu inspeksi | `rot` | Engsel tepi atas bingkai jendela inspeksi (sumbu sejajar kemiringan konveyor) | `0° .. 95°` *(0° rapat kedap hujan, 95° terbuka ke atas)* | Manual | `📐`/`👤` |
| `dischargeGate` | Gerbang corong buang | `fn` | Translasi geser plat katup di mulut corong buang kepala `headDischargeChute` | `0 .. 1` *(0 tutup rapat, 1 buka penuh)* | Pneumatik/elektrik ~`0,3 m/s` | `📐` |
| `cargoFlow` | Laju aliran biji | `fn` | Tinggi/volume aliran biji di dalam selubung & ukuran pancuran jatuh di bawah `headDischargeChute` | `0 .. 1` | Kontinu sesuai TPH | `📐` |
| `takeUpTension` | Pengencang ekor (*take-up*) | `fn` | Translasi blok bantalan ekor sepanjang rel pemandu (`R-KIN-02`: panjang rel = langkah maks + tumpang tindih aman) | `0 .. 0,24 m` | Setelan perawatan | `📐` |
| `statusBeacon` | Lampu status operasi | `fn` | Lampu menara di panel kepala (`0` merah/siaga, `1` hijau berjalan) | `0 .. 1` | Sakelar instan | `❓` |

- **Siklus `demo(t)` (`t = 0..1`, semua bagian tetap aman `≥ y = 0` per `R-KIN-02`):**
  - `beltRun` berputar maju kontinu dan halus (`3` putaran per loop sehingga gerak puli & *flight*/biji langsung terlihat); `statusBeacon = 1`, `dischargeGate = 1`, `cargoFlow = 0,85`.
  - Pada `t = 0,20 .. 0,70`: `inspectionHatch` membuka mulus (`0° → 92°`), menahan terbuka sejenak agar mekanisme sabuk/rantai & aliran biji di dalam terlihat jelas, lalu menutup rapat kembali ke `0°` (`loopGap = 0`).

---

## 9. *Socket* Bertipe (Selaras `pengetahuan/model-domain.md`)

| Nama *socket* | Tipe (`model-domain.md`) | Posisi | Arah keluar | Pasangannya |
|---|---|---|---|---|
| `feedIn` | `grain_intake` | Pusat bibir atas `inletHopper` (`y = 1,20 m` pada `apron` & `inclined`; `y = 6,75 m` pada `gallery`) | `+Y` | `H` Eco-Hopper (`dischargeChute`), `U` Ship Unloader (`outChute`), `S` Silo (`bottomOutlet`) |
| `dischargeOut` | `grain_drop` | Pusat bibir bawah `headDischargeChute` (`+X`) | `-Y` | `E` Bucket Elevator (`bootIn`), `L` Shiploader, `S` Silo (`roofInlet`), `V` Conveyor lain |
| `inlet` | `conveyor_link` | Ujung masuk selubung (`tailX`, sumbu selubung) | `-X` | Sambungan antar-segmen `V` / `H` / `U` / `E` / `S` |
| `outlet` | `conveyor_link` | Ujung keluar kepala (`headX`, sumbu selubung) | `+X` | Sambungan antar-segmen `V` / `L` / `E` / `S` |

---

## 10. Anggaran Performa (`R-PERF-01`) & Rencana Audit Playwright (`tools/qc/qc-enclosed-conveyor.mjs`)

- **Target performa:** masuk kelas **Sedang / Besar** (`≤ 80.000` segitiga untuk `18 m`, `≤ 120` mesh berkat `mergeStaticByMaterial` untuk rangka/flens & `InstancedMesh` untuk baut flens, anak tangga, serta *cleat/flight* bergerak).
- **Rencana cek otomatis Playwright (`R-COLL-02`, `R-COLL-03`, `R-MATE-02`, `R-SMOOTH-01`):**
  1. Seluruh pondasi tepat menapak `y = 0 ± 0,01 m`, `0` bagian di bawah `y = 0`, `0` error/404/NaN, `cek-faceting.mjs V` `0` Major.
  2. Kecocokan elevasi `feedIn` tepat `y = 1,20 ± 0,02 m` pada `apron` & `inclined` (siap sambung `H` Eco-Hopper), serta ruang bebas kolong `gallery` bersih `≥ 5,0 m` vertikal × `≥ 5,5 m` horizontal (lega untuk `T` Truk Curah `3,45 m`).
  3. *Endpoint support check (`R-MATE-02`)*: semua konsol *catwalk*, pengaku X *trestle*, ujung tangga akses, dudukan motor/blower, dan *gusset* truss terhubung dengan celah `≤ 0,08 m`.
  4. Uji gerak & *pairwise* (`R-COLL-02` / `R-KIN-02`): `inspectionHatch` pada `0°` & `95°` bebas menabrak pagar/truss/blower; `takeUpTension` pada `0` & `0,24 m` tetap bersarang di rel; `dischargeGate` pada `0` & `1` bebas menabrak corong; dan `demo(t)` `loopGap = 0`.
  5. Verifikasi normal luar & lubang fisik pintu inspeksi (`R-MESH-01`), serta cek dari sudut kamera samping/serong/dekat kepala & ekor (`R-LOOK-01`).

---

## 11. Asumsi Terbuka (`❓`) & Pertanyaan Kemungkinan

**Daftar asumsi `❓` yang perlu dikonfirmasi:**
1. **`❓` Sisi jalur inspeksi (*catwalk*) vs motor & pintu inspeksi:** *catwalk* & tangga akses ditaruh di sisi **`-Z`** (sisi darat, selaras posisi akses pada `H` Eco-Hopper), sedangkan motor penggerak + pintu inspeksi berengsel ditaruh di sisi **`+Z`** (menghadap kamera awal Viewer) sehingga kedua sisi sama-sama jelas dilihat.
2. **`❓` Konfigurasi default saat Viewer dibuka:** dipilih **`Sabuk Tertutup — Tanjakan 15°`** (`18 m`) sebagai default agar langsung memperlihatkan ekor `1,20 m`, rangka truss miring `15°`, menara tiang H-beam bersilang, unit penggerak atas, serta *catwalk* + tangga berkurung dalam satu tampilan (sementara mode `Datar Dermaga 1,20 m`, `Galeri Tinggi 6,2 m`, dan `Rantai Tertutup` tersedia langsung di Preset).
3. **`❓` Jarak antar-flens selubung `2,0 m` dan jarak antar-panel pelepas ledakan `6,0 m`** serta warna default **`Abu Baja Galvanis` (`#8b939c`)**.

**Pertanyaan kemungkinan untuk user sebelum mulai bangun:**
1. Apakah pembagian sisi (**catwalk di `-Z` darat**, **motor & pintu inspeksi di `+Z` depan**) serta konfigurasi default **Sabuk Tertutup Tanjakan `15°` (`18 m`)** sudah sesuai bayangan Anda?
2. Untuk jendela/pintu inspeksi (`inspectionHatch`), apakah sudah cukup bisa dibuka-tutup saat animasi/manual untuk mengintip sabuk/rantai + aliran biji di dalamnya, atau Anda ingin ada kaca intip memanjang juga di sepanjang selubung?
3. Apakah 5 preset dan ukuran (`12–30 m`, ruang kolong galeri `≥ 5,0 m`, dan `feedIn` `1,20 m` cocok ke `H` Eco-Hopper) sudah pas, atau ada hal yang ingin diubah sebelum dibangun?

---

- **Persetujuan user untuk mulai bangun:** `[x] Disetujui (tanggal: 2026-12-09)` — catatan user: susunan sisi & default disetujui (`👤`), serta ditambahkan kaca intip di beberapa titik selubung & tudung kepala (`👤`).
