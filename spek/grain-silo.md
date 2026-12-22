# Spesifikasi Aset: Silo & Gudang Biji-Bijian (`grainSilo`)

> **Status:** Disetujui, selesai dibangun & revisi QC visual (§118) — **LULUS QC visual user**  
> **Instruksi:** Disusun dari `REF-016` (**GSI Commercial 40-Series / Z-Tek Flat-Bottom Silo**, **GSI / CESCO Drive-Through Hopper Silo** `📐`, serta **Gudang Curah Datar Tertutup** `❓`), `pengetahuan/model-domain.md`, dan `pengetahuan/taksonomi.md` §2D. Semua angka dan keputusan berlabel (`📷`, `📐`, `👤`, `❓`). **Belum mulai menulis kode sampai user menyetujui.**

---

## 1. Identitas & Acuan

- **Kode aset (1 huruf):** `S`
- **ID di kode:** `grainSilo`
- **Label tampilan (ID):** `Silo & gudang biji-bijian`
- **Kategori folder:** `src/assets/simpan/grain-silo/` (modular `< 450` baris/file: `index.js`, `flat-silo.js`, `hopper-silo.js`, `warehouse.js`)
- **Status detail (`R-DETAIL-01`):** **Hero** (bangunan penyimpanan utama Zona 4, tujuan akhir jalur bongkar & sumber awal jalur muat) [`👤`]
- **Kartu referensi:** `REF-016`
- **Model / merek acuan:**
  1. **Silo Dasar Datar (`flatBottom`, default)** — acuan **GSI Commercial 40-Series / Z-Tek** (`Ø 18 m`, kapasitas ~`4.000–5.000 ton` gandum, atap `30°` berusuk, kipas aerasi) [`📐`]
  2. **Silo Corong *Drive-Through* (`hopperBottom`)** — acuan **GSI / CESCO Commercial Hopper Loadout** (`Ø 7,3 m`, sudut kerucut `45°`, kolong truk bersih `4,50 × 4,40 m`) [`📐`]
  3. **Gudang Curah Datar Tertutup (`warehouse`)** — gudang terminal biji-bijian `24 × 16 m`, dinding beton bawah `3,2 m` ber-buttress + atap pelana `22°` + gerbang truk *roll-up* [`❓`]

---

## 2. Arah Depan & Ukuran Utama (Satu Sumber Kebenaran — `R-SCALE-01`)

- **Konvensi sumbu (selaras `T` Truk Curah, `H` Eco-Hopper & `model-domain.md` [`👤`]):**
  - **`+X` / `-X`:** arah lintasan truk *drive-through* (pada `hopperBottom`) & arah panjang gudang (`warehouse`).
  - **`+Z`:** sisi depan pengamatan Viewer (pintu akses bawah, kipas aerasi, tangga berkurung, atau pintu gerbang truk gudang) [`❓`].
  - **`+Y`:** ke atas; **`y = 0`** tepat di alas pondasi beton pada permukaan tanah/lantai terminal.
- **Ukuran utama per varian (`R-PROP-01`):**

| Dimensi Utama | **Silo Dasar Datar (`flatBottom`, default)** | **Silo Corong Truk (`hopperBottom`)** | **Gudang Curah Datar (`warehouse`)** | Sumber |
|---|---|---|---|---|
| Tapak (Diameter / P × L) | **`Ø 18,0 m`** (pilihan `12 \| 18 \| 24 m`) | **`Ø 7,3 m`** (tapak kaki `7,6 × 7,6 m`) | **`24,0 × 16,0 m`** | `📐` GSI / `❓` |
| Tinggi dinding (*eave*) | **`15,0 m`** (`~14` cincin pelat) | **`13,8 m`** (kolong `4,5 m` + kerucut `3,3 m` + silinder `6,0 m`) | **`7,0 m`** (beton `3,2 m` + baja `3,8 m`) | `📐`/`❓` |
| Sudut atap / kerucut | Atap kerucut **`30°`** | Atap **`30°`** & corong bawah **`45°`** | Atap pelana **`22°`** | `📐` GSI / `❓` |
| Tinggi total (`totalHeight`) | **`~20,8 m`** (termasuk cincin puncak & pagar) | **`~16,8 m`** | **`~11,2 m`** (termasuk monitor atap) | Turunan |
| Ruang kolong / gerbang truk | — *(buang via terowongan bawah `bottomOutlet`)* | Kolong **`4,50 m` (T) × `4,40 m` (L)** bersih | Gerbang **`4,60 m` (T) × `4,40 m` (L)** | `📐` lega truk `T` (`3,45 × 2,50 m`) |

- **Titik nol (`origin`):** pusat tapak pada permukaan lantai `(0, 0, 0)` [`👤`].

---

## 3. Massa Utama, Proporsi Sub-Zona & Sudut Khas (`R-PROP-01`, `R-FORM-02`)

1. **Varian `flatBottom` (Silo Dasar Datar):**
   - Pondasi cincin beton bertingkat (`y = 0 .. 0,45 m`) + saluran terowongan buang (`bottomOutlet`).
   - Silinder dinding baja galvanis bergelombang (`15 m`) lengkap **24 tulang pengaku vertikal luar (*external stiffeners*)**, **2 *wind rings*** melingkar, **pintu akses servis bawah berengsel (`serviceDoor`)**, dan **2 kipas aerasi sentrifugal** + kotak saluran plenum.
   - Atap kerucut **`30°`** berusuk 24 jalur (`Z-Tek`), **cincin puncak datar (`peakRing`)** + palka masuk puncak (`roofInlet`), **6 ventilator atap**, pagar keliling tepi atap (`1,1 m`), **tangga vertikal berkurung (`createLadder`)** + bordes istirahat, serta **tangga miring atap `30°`** dengan pegangan naik ke puncak.
   - Di dalam (terlihat saat `serviceDoor` / `roofHatch` dibuka atau mode `cutaway` aktif): gundukan biji gandum/jagung (`27°`, `R-BULK-01`) + batang *sweep auger* dasar berputar!
2. **Varian `hopperBottom` (Silo Corong *Drive-Through*):**
   - **Menara 4/8 tiang baja H-beam (`ibeam`)** di atas tapak beton (`y = 0`) + balok ring + *K/X-bracing* di sisi `±Z` (lorong `±X` 100% terbuka bersih `4,50 × 4,40 m` untuk truk `T`!).
   - **Corong kerucut bawah `45°`** (`lathe` berusuk pengaku) + **gerbang geser buang (`dischargeGate`)** + belalai pendek ber-rok karet + aliran tuang biji `dischargeGrainPour` (`R-SCALE-01`).
   - Silinder atas bergelombang + tulang pengaku + atap kerucut `30°` berusuk + ventilator + tangga berkurung + tangga miring atap `30°`.
3. **Varian `warehouse` (Gudang Curah Datar Tertutup):**
   - Lantai beton + **dinding beton penahan curah bawah (`3,2 m`)** ber-tiang penyangga luar (*concrete buttress*) tiap `4 m`.
   - Dinding atas pelat baja bergelombang (`3,8 m`) + **2 pintu gerbang truk *roll-up* (`bayDoor`, joint `0..1`)** berbingkai & ber-kanopi hujan di sisi `+Z` (dan pintu personel + 4 kipas ventilasi dinding).
   - Atap pelana **`22°`** berusuk + **galeri/monitor puncak (*ridge inlet monitor*)** di sepanjang bubungan dengan titik masuk `roofInlet` untuk `V` Conveyor.
   - Gundukan besar biji gandum/jagung (`createBulkCargoVolume`, `27°`, `R-BULK-01`) di dalam gudang yang langsung terlihat jelas saat pintu gerbang *roll-up* dibuka!

---

## 4. Daftar Bagian, Penopang (*Tectonics*), Bentuk, Material & Bevel (`R-ORDER-01`)

> **Urutan susun & bangun komponen (`R-ORDER-01`, Bangunan & Silo):** (1) patokan tanah `y = 0` & pondasi/lantai/kaki menara → (2) dinding/silinder/kerucut & pengaku utama → (3) atap kerucut/pelana & monitor puncak → (4) bukaan berbingkai & gerak (`serviceDoor`, `bayDoor`, `dischargeGate`, `cargoLevel`, `sweepAuger`) → (5) kipas aerasi, tangga berkurung, tangga atap, pagar, & detail kecil. Dibangun tuntas setelah 1× persetujuan spek.

| ID Kode (`camelCase`) | Label Indonesia | Bentuk asli (`R-FORM-01`, `R-SMOOTH-01`) | Menempel / ditopang oleh (`R-MATE-01`, `R-MATE-02`) | Material (`R-MAT-01`) | Bevel (`BEVEL_PRESET`) | Label |
|---|---|---|---|---|---|---|
| `siloFoundation` / `warehouseFloor` | Pondasi cincin / lantai beton | Silinder beton (`cyl` `arcSeg`) / pelat beton + *buttress* + pelat angkur & baut (`createAnchorBolt`) | Menapak tepat `y = 0` | `M.concrete`, `M.steel` | `concrete` | `📐` |
| `loadoutTower` *(`hopperBottom`)* | Menara kaki *drive-through* | Tiang H-beam (`ibeam`) + balok ring + *K/X-bracing* (`pipeBetween`) + `gussetPlate` | Duduk di atas `siloFoundation`, menyisakan lorong `+X` bersih `4,50 × 4,40 m` | `M.darkSteel` | `structural` | `📐` |
| `hopperCone` *(`hopperBottom`)* | Corong kerucut bawah `45°` | Profil `lathe` kerucut `45°` (`arcSeg`) + cincin flens & rusuk vertikal | Duduk di atas balok ring `loadoutTower` | `paintedPlate`, `M.steel` | `steel` | `📐` |
| `siloWall` / `warehouseWall` | Dinding silinder / dinding gudang | Silinder `cyl` / segmen bercincin bergelombang + `InstancedMesh` tulang pengaku vertikal (`stiffener`) + *wind rings* (`TorusGeometry` `arcSeg`); pada gudang: beton bawah + cladding atas | Duduk rapat di atas `siloFoundation` / `hopperCone` | Galvanis `paintedPlate` (`#b8c0c8`), `M.concrete` | `plate` | `📐` |
| `siloRoof` / `warehouseRoof` | Atap kerucut `30°` / pelana `22°` | Kerucut `lathe` + 24 rusuk atap (`InstancedMesh`) + cincin puncak datar + ventilator jamur (`lathe`) / atap pelana + monitor puncak | Menutup rapat puncak `siloWall` / `warehouseWall` | Galvanis `paintedPlate`, `M.steel` | `plate` | `📐` |
| `aerationFan` *(`flatBottom`)* | Kipas aerasi sentrifugal (×2) | Rumah keong (`extrude` `smoothCreased`) + motor (`cyl`) + saluran transisi masuk pondasi | Duduk di atas pad beton samping `siloFoundation` | `paintedPlate` biru, `M.darkSteel` | `steel` | `📐` |
| `serviceDoor` / `bayDoor` *(joint)* | Pintu akses / gerbang truk | Bukaan fisik nyata (`R-MESH-01`) + kusen berlapis (`R-ART-01`) + daun pintu berengsel (`0°..105°`) / bilah *roll-up* (`0..1`) + kanopi hujan | Terpasang di sisi `+Z` `siloWall` / `warehouseWall` | `M.darkSteel`, `M.steel` | `plate` | `📐`/`❓` |
| `dischargeUnit` & `dischargeGate` *(joint)* | Corong & gerbang buang bawah | Kotak/corong buang + plat gerbang geser + aktuator + belalai karet pendek + aliran tuang `dischargeGrainPour` (disembunyikan saat tidak mengalir; corong bulat Ø 0,73 m, silo datar persegi 0,55 m, §202) | Di dasar `hopperCone` (`y = 4,50 m`) atau saluran terowongan samping `flatBottom` (`y = 1,20 m` cocok ke `V` Conveyor!) | `M.darkSteel`, `M.rubber`, `M.steel` | `plate`/`rubber` | `📐`/`👤` |
| `grainCargoPile` & `sweepAuger` *(joint)* | Tumpukan biji & *sweep auger* | `createBulkCargoVolume` / kerucut `27°` (`R-BULK-01`) + ulir penyapu dasar (`flatBottom`) | Duduk rapat di dalam ruang silo / gudang (`showCargo` on/off) | `grainMat`, `M.steel` | — | `📐`/`👤` |
| `siloLadder` & `roofStair` | Tangga berkurung, pagar & tangga atap `30°` | `createLadder` + sangkar pengaman (`TorusGeometry` `arcSeg`) + bordes istirahat + pagar tepi atap `1,1 m` (`pipeBetween`) + tangga miring `30°` ke puncak | Menapak pondasi `y = 0`, terikat braket ke `siloWall` & `siloRoof` (`gap ≤ 0,08 m`, `R-MATE-02`) | `M.safetyYel`, `M.darkSteel`, `M.grating` | `steel` | `📐` |

---

## 5. Palet Warna & Kontras Material (`R-LOOK-01`)

| Peran warna | Kode Hex & karakter | Dipakai pada bagian | Label asal |
|---|---|---|---|
| Baja galvanis utama | `#bcc4cc` (Galvanis Perak — default, `roughness 0,38`) / `#d9dde2` (Putih Gudang) / `#9aa5af` (Abu Baja) | Dinding silinder/gudang, atap kerucut/pelana | `📐` |
| Rangka & pengaku | `#34373b` (`M.darkSteel`) & `#b4bac0` (`M.steel`) | Menara kaki `hopperBottom`, tulang pengaku, *wind rings*, pintu, gerbang buang | `📐` |
| Beton pondasi & dinding bawah | `#b6b1a6` (`M.concrete`, `roughness 0,94`) | Pondasi cincin, *buttress* & dinding penahan curah gudang | `📐` |
| Aksen mekanis & keselamatan | `#245c94` (Biru kipas aerasi), `#dfa60c` (`M.safetyYel` tangga & pagar), `#1a1b1e` (`M.rubber` rok buang) | Kipas aerasi, tangga berkurung, pagar atap, rok karet | `📐`/`❓` |
| Biji curah | `#d4a84f` (Gandum) / `#e2b63b` (Jagung) | Gundukan isi silo/gudang & aliran tuang | `📐` |

---

## 6. Parameter & Preset (`R-PARAM-01`)

### Parameter
1. **`siloType`** (`Tipe penyimpanan`): `'flatBottom'` *(default — Silo Dasar Datar GSI)* | `'hopperBottom'` *(Silo Corong Drive-Through Truk)* | `'warehouse'` *(Gudang Curah Datar Tertutup)* — sesuai 3 tipe di `taksonomi.md` §2D [`📐`/`👤`].
2. **`sizeClass`** (`Ukuran`): `'Sedang'` *(default: `Ø 18 m` flat / `Ø 7,3 m` hopper / `24×16 m` gudang)* | `'Kecil'` (`Ø 12 m` / `Ø 5,5 m` / `18×12 m`) | `'Besar'` (`Ø 24 m` / `Ø 8,5 m` / `30×18 m`) [`📐`/`❓`].
3. **`cargoType`** (`Jenis biji curah`): `'Gandum'` *(default)* | `'Jagung'` [`👤`].
4. **`showCargo`** (`Tampilkan muatan biji`): `true` *(default)* | `false` [`👤`].
5. **`cutaway`** (`Potong dinding intip isi`): `false` *(default — tertutup penuh)* | `true` *(memotong 90° sisi depan dinding silo agar tumpukan biji & sweep auger di dalam terlihat jelas untuk edukasi/QC!)* [`❓`].

### Preset Referensi
1. **`Silo Dasar Datar 18 m (GSI 40-Series · Gandum)`** *(default)* (`flatBottom`, `Sedang`, `Gandum`, `cutaway: false`) [`📐`]
2. **`Silo Dasar Datar 18 m (Mode Potong Edukasi)`** (`flatBottom`, `Sedang`, `Gandum`, `cutaway: true`) [`📐`/`❓`]
3. **`Silo Corong Drive-Through Truk (GSI/CESCO · Jagung)`** (`hopperBottom`, `Sedang`, `Jagung`, `cutaway: false`) [`📐`]
4. **`Silo Dasar Datar Besar 24 m (Terminal Utama)`** (`flatBottom`, `Besar`, `Gandum`, `cutaway: false`) [`📐`]
5. **`Gudang Curah Datar Tertutup 24×16 m (Jagung)`** (`warehouse`, `Sedang`, `Jagung`, `cutaway: false`) [`❓`]

---

## 7. *Joint* & Fondasi Gerak (`R-KIN-01` & `R-KIN-02`)

| ID Joint | Label Indonesia | Varian | Jenis | Sumbu & *pivot* | Batas `min .. max` | Default | Label |
|---|---|---|---|---|---|---|---|
| `cargoLevel` | Tinggi isi biji curah | Semua | `fn` | Tinggi tumpukan biji (`27°`, `R-BULK-01`) di dalam silo / gudang | `0 .. 1` | `0,78` | `📐`/`👤` |
| `dischargeGate` | Gerbang buang bawah | `flatBottom`, `hopperBottom` | `fn` | Geser pelat katup buang bawah + aktifkan aliran tuang biji `dischargeGrainPour` | `0 .. 1` | `0` | `📐` |
| `serviceDoor` | Buka pintu akses / gerbang | `flatBottom`, `warehouse` | `fn` | Engsel pintu servis (`0°..105°` pada `flatBottom`) / bukaan *roll-up* gerbang truk (`0..1` pada `warehouse`) | `0 .. 1` | `0` | `📐`/`❓` |
| `roofHatch` | Buka palka isi puncak | `flatBottom`, `hopperBottom` | `rot` | Engsel tutup lubang masuk puncak atap (`roofInlet`) | `0° .. 95°` | `0°` | `📐` |
| `sweepAuger` | Putar *sweep auger* | `flatBottom` | `rot` | Rotasi `Y` lengan penyapu dasar di pusat lantai silo (`0°..360°`) | `0° .. 360°` | `0°` | `📐` |

- **Siklus `demo(t)` (`t = 0..1`):**
  - **`flatBottom`:** palka puncak membuka (`roofHatch`) → isi naik (`cargoLevel`), lalu gerbang terowongan buang membuka (`dischargeGate`), pintu servis sedikit membuka & *sweep auger* berputar pelan menyapu sisa biji.
  - **`hopperBottom`:** gerbang bawah membuka (`dischargeGate: 0 → 1`) → biji mengalir turun dari belalai ke area kolong truk (`cargoLevel` turun pelan, aliran tetap aman di atas `y = 0`) → gerbang menutup rapat.
  - **`warehouse`:** gerbang truk *roll-up* terbuka penuh (`serviceDoor: 0 → 1`) memperlihatkan gundukan besar biji gandum/jagung di dalam gudang → isi naik-turun pelan → gerbang menutup kembali rapat tahan hujan.

---

## 8. *Socket* Bertipe (Selaras `pengetahuan/model-domain.md`)

| Nama *socket* | Tipe (`model-domain.md`) | Posisi | Arah keluar | Pasangannya |
|---|---|---|---|---|
| `roofInlet` | `grain_intake` | Pusat lubang masuk puncak atap (`peakRing` / *ridge monitor*) | `+Y` | `V` Conveyor (`dischargeOut`), `E` Bucket Elevator (`headOut`) |
| `bottomOutlet` | `grain_drop` | Ujung corong buang bawah (`y = 4,50 m` pada `hopperBottom`; `y = 1,20 m` pada terowongan samping `flatBottom` cocok ke `V` Conveyor!) | `-Y` | `V` Conveyor (`feedIn`), `T` Truk Curah (`cargoBedIn`) |
| `truckLoadBay` | `truck_lane` | `(0, 0, 0)` di kolong `hopperBottom` / depan pintu gerbang `warehouse` | `+X` | `T` Truk Curah (`wheelCenter`) |

---

## 9. Anggaran Performa (`R-PERF-01`) & Rencana Audit Playwright (`tools/qc/qc-grain-silo.mjs`)

- **Target performa kelas Besar / Mesin Utama:** `≤ 150.000` segitiga (target `~35k–85k`), `≤ 150` mesh (target `~40–90` mesh berkat `InstancedMesh` untuk 24+ tulang pengaku vertikal, rusuk atap, & baut, plus `mergeStaticByMaterial`).
- **Cek wajib QC Playwright:**
  1. Pondasi tepat `y = 0 ± 0,015 m`, `0` error/404/NaN/normal nol, `cek-faceting.mjs S` `0` Major.
  2. **Kolong truk `hopperBottom` (uji segitiga aktual `R-COLL-02`):** lorong `x ∈ [-4, +4], z ∈ [-2,0, +2,0], y ∈ [0,05, 4,45]` bebas **0** irisan segitiga (lega untuk `T` Truk Curah `3,45 × 2,50 m`).
  3. **Bukaan gerbang `warehouse`:** saat `serviceDoor = 1`, koridor masuk `4,2 × 4,5 m` bebas **0** halangan & *raycast* langsung melihat `grainCargoPile` di dalam.
  4. **Keterhubungan ujung (`R-MATE-02`):** tangga berkurung, bordes, tangga atap `30°`, pagar keliling atap, kipas aerasi, dan rangka menara `hopperBottom` semua `gap ≤ 0,08 m`.
  5. **Keselarasan `bottomOutlet` `flatBottom` (`y = 1,20 m`):** cocok dengan `V` Conveyor `feedIn` (`1,20 m`), serta aliran tuang tidak tampak sama sekali saat nonaktif (`node tools/qc/aset/aliran-biji.mjs S-corong S-datar`).

---

## 10. Asumsi Terbuka (`❓`) & Pertanyaan Kemungkinan

**Daftar asumsi `❓` yang perlu dikonfirmasi:**
1. **`❓` Mode potong edukasi (`cutaway`):** disediakan parameter boolean `cutaway` (`false` default) khusus untuk melihat isi tumpukan biji `27°` dan *sweep auger* berputar di dalam silo silinder (cocok untuk tujuan video edukasi proyek!).
2. **`❓` Ukuran default 3 varian:** Silo Dasar Datar `Ø 18 m × T 20,8 m`, Silo Corong Truk `Ø 7,3 m × T 16,8 m` (kolong truk `4,5 m`), dan Gudang Curah Datar `24 × 16 m × T 11,2 m`.
3. **`❓` Lokasi corong buang `flatBottom`:** saluran reklamasi keluar ke sisi `-X` pada `y = 1,20 m` agar bisa langsung menyambung ke `V` Conveyor mode *apron*/*inclined*.

**Pertanyaan untuk user sebelum mulai bangun:**
1. Apakah 3 varian (**Silo Dasar Datar GSI**, **Silo Corong *Drive-Through* Truk**, dan **Gudang Curah Datar Tertutup**) + fitur **`cutaway`** edukasi sudah sesuai bayangan Anda?
2. Apakah ukuran default & 5 preset di atas sudah pas, atau ada yang ingin disesuaikan sebelum saya bangun?

---

- **Persetujuan user untuk mulai bangun:** `[x] Disetujui (tanggal: 2026-12-09)` — membangun 3 varian lengkap (`flatBottom`, `hopperBottom`, `warehouse`) + mode `cutaway`.
