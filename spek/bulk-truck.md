# Spesifikasi Aset: Truk Curah Biji-Bijian (`bulkTruck`)

> **Status:** **LULUS** QC otomatis & QC visual user (revisi §118)  
> **Instruksi:** Disusun dari `REF-014` (datasheet **Hino 500 FM 260 JD / Volvo FMX 6×4 Tipper** & **Timpte Super Hopper / Wilson Pacesetter 40 ft Grain Hopper Trailer** `📐` + adaptasi mekanik bak/silinder/tailgate `site-shared/machines.js` & inspirasi kabin `RedCabTractor` Portacaba `👤`). Semua angka dan keputusan berlabel (`📷`, `📐`, `👤`, `❓`). **Belum mulai menulis kode sampai user menyetujui.**

---

## 1. Identitas & Acuan

- **Kode aset (1 huruf):** `T`
- **ID di kode:** `bulkTruck`
- **Label tampilan (ID):** `Truk curah biji-bijian`
- **Kategori folder:** `src/assets/kendaraan/bulk-truck/` (modular: `index.js`, `cab.js`, `tipper.js`, `hopper-trailer.js`)
- **Status detail (`R-DETAIL-01`):** **Hero** (kendaraan operasional utama yang masuk langsung ke kolong `H` Eco-Hopper & melintas di atas `W` Jembatan Timbang) [`👤`]
- **Kartu referensi:** `REF-014`
- **Model / merek acuan:**
  1. **Truk Bak Curah Berterpal 6×4 (10 roda)** — acuan **Hino 500 FM 260 JD / Volvo FMX 6×4** [`📐`] + mekanik bak/silinder/tailgate Portacaba [`👤`]
  2. **Truk Hopper Biji Tertutup (18 roda)** — acuan **6×4 Tractor + Timpte Super Hopper / Wilson Pacesetter 40 ft** [`📐`] + inspirasi kabin `RedCabTractor` Portacaba [`👤`]

---

## 2. Arah Depan & Ukuran Utama (Satu Sumber Kebenaran — `R-SCALE-01`)

- **Konvensi sumbu (selaras jalur truk `underBay` pada `H` Eco-Hopper & `model-domain.md` [`👤`]):**
  - **`+X`:** depan (hidung kabin truk mengarah maju sepanjang jalur dermaga).
  - **`-X`:** belakang (pintu bak jungkit / ekor trailer).
  - **`+Z` / `-Z`:** kanan / kiri truk.
  - **`+Y`:** ke atas; **`y = 0`** tepat di bidang sentuh ban di permukaan jalan/dermaga.
- **Ukuran utama per varian (`📐`):**

| Dimensi Utama | Varian 1 (Default): **Bak Curah Berterpal 6×4** | Varian 2: **Hopper Biji Tertutup 40 ft** | Kecocokan `H` Eco-Hopper (`4,50 m` × `6,40 m`) & `W` (`18–24 m`) |
|---|---|---|---|
| Panjang total (`totalLength`) | **`9,00 m`** [`📐`] | **`16,50 m`** (traktor `6,8 m` + trailer `12,2 m` di *fifth wheel*) [`📐`] | Muat penuh di Jembatan Timbang `18–24 m` ✅ |
| Lebar bodi (`bodyWidth`, tanpa spion) | **`2,50 m`** [`📐`] | **`2,50 m`** [`📐`] | Lega di lorong Eco-Hopper `6,4 m` (`+3,9 m` ruang) ✅ |
| Tinggi total (`totalHeight`) | **`3,35 m`** (terpal tertutup `3,42 m`) [`📐`] | **`3,45 m`** (terpal tertutup `3,52 m`) [`📐`] | Lega di bawah belalai terlipat Eco-Hopper `4,50 m` (`+1,0 m` ruang) ✅ |
| Konfigurasi roda & ukuran ban | **6×4 (10 roda):** 2 depan + 8 tandem belakang, ban `11.00R20` (`R = 0,54 m`, `W = 0,29 m`) [`📐`] | **18 roda:** traktor 10 roda + trailer 8 roda tandem belakang (`R = 0,54 m`) [`📐`] | Ban tepat menapak `y = 0,000 m` ✅ |
| Volume bak / hopper | `~22 m³` (bak `5,80 × 2,46 × 1,55 m`) [`📐`] | `~48–52 m³` (`1.350–1.500 bushel`, 2 corong bawah) [`📐`] | Cocok muat curah gandum/jagung ✅ |
| Ruang bebas bawah corong | — | **`0,68 m`** (`25–28 in`) di bawah pintu geser corong [`📐`] | Cukup untuk lubang terima bawah (*receiving pit*) ✅ |

- **Titik nol (`origin`):** pusat panjang truk/rangkaian pada permukaan jalan `(0, 0, 0)` [`👤`].

---

## 3. Massa Utama & Proporsi (T3)

1. **Kabin *cab-over* depan & rangka sasis baja (`cab.js`)** — kabin jalan raya realistis ber-lengkung roda, kaca depan/samping berkusen (`R-ART-01`), gril bilah, bumper baja ber-lampu utama + kabut, spion ganda bertangkai pipa, *sun visor*, pijakan tangga pintu, knalpot tegak belakang kabin, tangki BBM silinder + kotak aki + tangki udara rem di samping balok sasis I-beam [`📐`/`👤`].
2. **Sistem 10 / 18 roda (`InstancedMesh`, `R-PERF-01`)** — ban profil `lathe` + velg cekung + hub mur roda; roda depan belok `±35°` dengan ruang lengkung roda & sasis bebas tembus (`R-COLL-03`), roda belakang ganda tandem ber-spakbor lengkung [`📐`/`👤`].
3. **Varian 1 (`tipper.js`) — Bak curah berongga + jungkit + terpal gulung** — bak baja berongga berusuk 4 batang per sisi + kanopi atas kabin, pintu belakang (*tailgate*) berengsel atas menggantung tegak otomatis saat bak miring `0..48°`, **silinder hidrolik teleskopik 4 tingkat** di bawah bak (`R-KIN-02`), busur penyangga & **terpal gulung samping anti-hujan (*roll-over tarp*)**, serta gundukan biji gandum/jagung terklip rongga bak (`bulk-cargo.js`, `R-BULK-01`) + aliran tuang saat jungkit [`📐`/`👤`].
4. **Varian 2 (`hopper-trailer.js`) — Trailer *grain hopper* 40 ft ber-corong ganda** — tersambung di *fifth wheel* (berputar `±35°`), bodi samping rata tinggi berusuk vertikal aluminium/baja, **2 corong miring bawah (*twin hoppers*)** ber-pintu geser + engkol manual + aliran tuang bawah, **kaki penyangga (*landing gear*) 2 fase** (`R-KIN-02`), tangga naik belakang + platform intip atas, terpal gulung buka-tutup, dan muatan biji di dalam hopper (`R-BULK-01`) [`📐`].

---

## 4. Daftar Bagian, Penopang (*Tectonics*), Bentuk Asli (`R-FORM-01`), Material & Bevel

| ID Kode (`camelCase`) | Label Indonesia | Bentuk asli (`R-FORM-01`) | Menempel / ditopang oleh (`R-MATE-01`) | Material (`R-MAT-01`) | Bevel (`BEVEL_PRESET`) | Label |
|---|---|---|---|---|---|---|
| `truckChassis` | Rangka sasis baja | 2 balok `ibeam` membujur + palang silang + gardan + tangki BBM `cyl` + kotak aki + knalpot `pipeBetween` + palang belakang | Bertumpu pada 3 gandar `truckWheels` | `M.darkSteel`, `M.steel` | `structural` | `📐`/`👤` |
| `truckCab` | Kabin pengemudi *cab-over* | Profil `extrude` ber-lengkung roda + bumper + gril 5 bilah + kusen kaca berlapis (`R-ART-01`) + *sun visor* + wiper + spion pipa + tangga pintu + lampu | Terpasang di depan `truckChassis` | `paintedPlate`, `M.glass`, `M.darkSteel`, `M.steel` | `plate`/`steel` | `📐`/`👤` |
| `truckWheels` *(InstancedMesh)* | Roda ban 10 / 18 unit | Ban profil `lathe` + velg cekung `lathe` + hub baut (4 `InstancedMesh`: depan tunggal belok, belakang ganda) | Terpasang di ujung poros gardan `truckChassis` & `hopperTrailer`, ban tepat `y = 0` | `M.rubber`, `M.steel`, `M.darkSteel` | `rubber` (`lathe`) | `📐`/`👤` |
| `tipperBed` *(Varian 1, joint)* | Bak curah berongga | Lantai + 2 dinding berusuk 4 batang + bibir atas + dinding depan + kanopi pelindung kabin + rel bawah | Berengsel pin di ujung belakang `truckChassis` (`tipAngle = 0..48°`) | `paintedPlate`, `M.darkSteel` | `steel` | `📐`/`👤` |
| `tipperTailgate` *(Varian 1, joint)* | Pintu belakang bak | Pelat berusuk vertikal + pin engsel atas + kait kunci bawah | Berengsel di tepi atas belakang `tipperBed`, menggantung tegak otomatis saat jungkit | `paintedPlate`, `M.darkSteel` | `steel` | `📐`/`👤` |
| `tipperHoistCyl` *(Varian 1, joint)* | Silinder hidrolik jungkit 4 tingkat | 4 tabung silinder krom/baja teleskopik bersarang eksak (`R-KIN-02`) | Dudukan bawah di palang `truckChassis`, ujung atas di bawah `tipperBed` | `M.darkSteel`, `chrome` | `steel` | `📐`/`👤` |
| `rollTarp` *(joint)* | Terpal gulung anti-hujan | Busur pipa melengkung (`tube`) + lembaran terpal lengkung mengikuti bukaan (`0..1`) + batang pipa gulung + engkol belakang | Terpasang di bibir atas `tipperBed` / `hopperBody` | `M.darkSteel`, `tarpMat` (`#2b333d`) | `plate` | `📐` |
| `bulkCargoPile` *(R-BULK-01)* | Muatan biji curah (gandum/jagung) | `createBulkCargoVolume` (`bulk-cargo.js`) terklip rapat ke rongga bak/hopper (`27°` *angle of repose*) + aliran tuang: bak jungkit `tipperCargoPour` 0,22 × 2,04 m selebar pintu belakang, gandengan `hopperCargoPour_1/2` 0,78 × 0,73 m mengikuti bukaan pintu geser (§202) | Duduk rapat di dalam `tipperBed` / `hopperBody` (bisa on/off via `showCargo`) | `grainMat` prosedural | — | `📐`/`👤` |
| `fifthWheel` *(Varian 2)* | Kopling *fifth wheel* | Pelat tapal kuda baja + dudukan di atas tandem belakang traktor | Terpasang di belakang `truckChassis`, menjadi pivot belok `hopperTrailer` | `M.castIron`, `M.darkSteel` | `steel` | `📐`/`👤` |
| `hopperTrailer` *(Varian 2, joint)* | Bodi *grain hopper trailer* 40 ft | Dinding samping tinggi rata berusuk aluminium/baja + **2 corong miring bawah** + spakbor tandem + tangga belakang + platform atas + bumper & lampu | Bertumpu di depan pada `fifthWheel` & di belakang pada 2 gandar tandem trailer | `paintedPlate` aluminium/putih, `M.darkSteel` | `steel` | `📐` |
| `hopperTrapGate` *(Varian 2, joint)* | Pintu geser corong bawah (×2) | 2 pelat pintu geser + rel pemandu + roda engkol samping (`hopperGate = 0..1`) + 2 aliran tuang biji bawah | Terpasang di dasar mulut 2 corong bawah `hopperTrailer` (`y = 0,68 m`) | `M.darkSteel`, `M.steel` | `plate` | `📐` |
| `trailerLandingGear` *(Varian 2, joint)* | Kaki penyangga trailer (2 fase `R-KIN-02`) | 2 tiang teleskopik + sepatu alas baja + engkol samping + pengaku silang | Terpasang di bawah bagian depan `hopperTrailer` (terlipat aman saat jalan, menapak `y = 0` saat diturunkan) | `M.darkSteel`, `M.steel` | `steel` | `📐` |

---

## 5. Daftar Detail Penanda Nyata Usulan (`R-DETAIL-01` — `penanda-nyata.md`)

*(Silakan coret bila ada yang tidak diinginkan; yang disetujui menjadi fitur wajib)*:
- **Kabin (`R-ART-01`):** kaca depan & samping berkusen + masuk sedikit, 2 wiper kaca depan, *sun visor*, gril 5 bilah berongga gelap di belakangnya, lampu utama + sein + lampu atap kabin (3 *marker light*), spion ganda dengan lengan pipa, celah & pegangan pintu, 2 anak tangga naik pintu di bawah pintu, knalpot tegak berpelindung panas, tangki BBM ber-sabuk pengikat [`📐`].
- **Bak / Trailer & Keselamatan:** pita reflektor samping merah-putih/kuning (standar keselamatan jalan raya), lampu belakang 3 warna (merah/amber/putih), palang pelindung bawah belakang (*under-ride bar*), penahan lumpur (*mudflap*) karet belakang ban, rusuk pengaku bak/trailer, busur terpal + pipa gulung + engkol terpal belakang, dan 2 engkol pintu corong pada trailer hopper [`📐`/`❓`].
- **Muatan & Cuaca:** muatan biji gandum/jagung nyata mengikuti sudut lereng `27°` di dalam bak berongga, aliran biji keluar saat bak jungkit (Varian 1) atau pintu corong bawah dibuka (Varian 2), serta terpal menggulung menutup rapat saat skenario hujan [`📐`/`👤`].

---

## 6. Palet Warna (Per Peran)

| Peran warna | Kode Hex | Dipakai pada bagian | Label asal |
|---|---|---|---|
| Warna kabin (pilihan) | `#2a6f44` (Hijau Hino — default) / `#e6e8ec` (Putih Armada) / `#c94128` (Merah) / `#1f5fa8` (Biru) | Bodi kabin utama | `📐`/`👤` |
| Bodi bak / hopper | `#d49e15` (Kuning Industri — tipper) / `#cfd5dc` (Aluminium Bersih — hopper) | Bak jungkit / bodi trailer hopper | `📐`/`👤` |
| Rangka & mekanis | `#2c3036` (`M.darkSteel`), `#b4bac0` (`M.steel`) | Sasis I-beam, gardan, bumper, engsel, tangga, velg | `📐` |
| Terpal anti-hujan | `#2b3440` (Abu-Biru Terpal PVC doff) | Lembaran terpal gulung | `📐`/`❓` |
| Ban & karet | `#1a1b1e` (`M.rubber`) | 10 / 18 ban profil *lathe* & *mudflap* | `📐` |
| Biji curah | `#d4a84f` (Gandum) / `#e2b63b` (Jagung) | Gundukan isi bak/hopper & aliran tuang | `📐` |

---

## 7. Parameter & Preset (`R-PARAM-01`)

### Parameter
- **`truckType`** (`Tipe truk`): `'tipper'` *(default — Bak Curah Berterpal 6×4)* | `'hopperTrailer'` *(Hopper Biji Tertutup 40 ft)* — 2 tipe resmi di [taksonomi.md](file:///Volumes/Extremez/SIMULATOR/pengetahuan/taksonomi.md#L71-L72) [`👤`/`📐`].
- **`cargoType`** (`Jenis biji curah`): `'Gandum'` *(default)* | `'Jagung'` — selaras `K` & `G` [`👤`].
- **`showCargo`** (`Tampilkan muatan biji`): `true` *(default)* | `false` — memudahkan QC dalam bak/hopper (`R-BULK-01`) [`👤`].
- **`cabColor`** (`Warna kabin`): `'Hijau'` *(default)* | `'Putih'` | `'Merah'` | `'Biru'` [`❓`].

### Preset Referensi
1. **`Bak Curah Berterpal 6×4 (Hino/Volvo · Gandum)`** *(default)* (`tipper`, `Gandum`, `Hijau`, `showCargo: true`) [`📐`]
2. **`Bak Curah Berterpal 6×4 (Kosong · QC Bak)`** (`tipper`, `Gandum`, `Putih`, `showCargo: false`) [`📐`]
3. **`Hopper Biji Tertutup 40 ft (Timpte/Wilson · Jagung)`** (`hopperTrailer`, `Jagung`, `Merah`, `showCargo: true`) [`📐`]
4. **`Hopper Biji Tertutup 40 ft (Putih · Gandum)`** (`hopperTrailer`, `Gandum`, `Putih`, `showCargo: true`) [`📐`]

---

## 8. *Joint* & Fondasi Gerak (`R-KIN-01` & `R-KIN-02`)

| ID Joint | Label Indonesia | Varian | Jenis | Sumbu & *pivot* | Batas `min .. max` | Default | Asal |
|---|---|---|---|---|---|---|---|
| `tarpOpen` | Buka terpal anti-hujan | Semua | `fn` | Gulung menyamping ke sisi kiri bak/trailer (`0` rapat hujan, `1` terbuka penuh siap isi) | `0 .. 1` | `0,85` | `📐`/`👤` |
| `cargoLevel` | Isi muatan biji | Semua | `fn` | Tinggi volume curah `createBulkCargoVolume` (`R-BULK-01`) | `0 .. 1` | `0,80` | `📐`/`👤` |
| `tipAngle` | Sudut jungkit bak | `tipper` | `fn` | Engsel belakang `tipperBed` (sumbu `Z`), otomatis menggerakkan *tailgate* tegak & silinder 4 tingkat | `0° .. 48°` | `0°` | `📐`/`👤` |
| `hopperGate` | Buka pintu corong bawah | `hopperTrailer` | `fn` | Translasi geser 2 pintu corong bawah + aliran tuang biji | `0 .. 1` | `0` | `📐` |
| `articulation` | Sudut belok trailer (*Fifth Wheel*) | `hopperTrailer` | `fn` | Rotasi `Y` di pusat *fifth wheel* | `-35° .. +35°` | `0°` | `📐` |
| `trailerPitch` | Angguk trailer (*Fifth Wheel*) | `hopperTrailer` | `fn` | Rotasi `Z` di pin trunnion *fifth wheel* (6 cm di bawah kingpin) | `-4° .. +4°` | `0°` | `❓` (§98) |
| `rearBogie` / `trailerBogie` | Ayun bogie tandem (*walking beam*) | semua / `hopperTrailer` | `fn` | Rotasi `Z` di trunnion tengah pegas tandem | `-6° .. +6°` | `0°` | `❓` (§98) |
| `landingGear` | Kaki penyangga trailer | `hopperTrailer` | `fn` | Turun 2 fase (`R-KIN-02`: `0` terlipat aman jalan, `1` sepatu menapak tepat `y = 0`) | `0 .. 1` | `0` | `📐` |
| `steerAngle` | Kemudi roda depan | Semua | `fn` | Rotasi `Y` 2 ban depan (uji bebas sasis & lengkung roda `R-COLL-03`) | `-35° .. +35°` | `0°` | `📐` |
| `wheelTravel` | Gerak jalan / gelinding roda | Semua | `fn` | Rotasi gelinding 10 / 18 ban (`-dist / 0,54 m`) | `-30 m .. +30 m` | `0 m` | `📐` |

- **Siklus `demo(t)` (`t = 0..1`, halus & aman di atas `y = 0` per `R-KIN-02`):**
  - **Varian `tipper`:** truk berhenti di bawah hopper → terpal terbuka (`tarpOpen = 1`) → biji terisi (`cargoLevel: 0 → 0,92`) → terpal menutup rapat (simulasi jalan/hujan `tarpOpen: 1 → 0`) + roda bergelinding → sampai area bongkar → terpal buka → bak menjungkit (`tipAngle: 0 → 44°`), pintu belakang mengayun tegak, biji mengalir keluar (`cargoLevel: 0,92 → 0`) → bak turun kembali ke `0°`.
  - **Varian `hopperTrailer`:** terpal atas terbuka → muatan terisi (`cargoLevel: 0 → 0,92`) → terpal menutup rapat + roda bergelinding & sedikit berbelok *articulation* → berhenti di atas lubang terima (*receiving pit*) → pintu corong bawah membuka (`hopperGate: 0 → 1`) + 2 aliran biji mengalir turun (`cargoLevel: 0,92 → 0`) → pintu corong menutup rapat.

---

## 9. *Socket* Bertipe (Selaras `model-domain.md`)

| Nama *socket* | Tipe (`model-domain.md`) | Posisi | Arah keluar | Pasangannya |
|---|---|---|---|---|
| `cargoBedIn` | `grain_intake` | Pusat atas bukaan bak (`tipper`) / tengah 2 kompartemen atas (`hopperTrailer`) | `+Y` | `H` Eco-Hopper (`dischargeChute`), `S` Silo (`truckLoadBay`) |
| `cargoDischargeOut` | `grain_drop` | Bibir belakang bawah bak (`tipper`) / tengah 2 corong bawah (`hopperTrailer`, `y = 0,68 m`) | `-Y` | Lubang terima gudang/silo (*receiving pit*) |
| `wheelCenter` | `truck_lane` | `(0, 0, 0)` pada permukaan jalan | `-Y` | `H` Eco-Hopper (`underBay`), `W` Jembatan Timbang (`deckEntry`/`deckExit`) |

---

## 10. Anggaran Performa (`R-PERF-01`) & Rencana Audit Playwright (`tools/qc/qc-bulk-truck.mjs`)

- **Target performa kelas Sedang / Kendaraan:** `≤ 50.000` segitiga (target `~18.000–32.000`), `≤ 100` mesh (target `~25–45` mesh berkat `InstancedMesh` roda & `mergeStaticByMaterial`).
- **Cek wajib QC Playwright (menerapkan `R-KIN-02` & `R-COLL-03`):**
  1. Dimensi bounding box persis (`9,0 × 2,5 × 3,35 m` tipper; `16,5 × 2,5 × 3,45 m` hopper trailer) & **uji kolong Eco-Hopper** (tinggi total `< 4,0 m`, lega di bawah `4,50 m`).
  2. Seluruh 10 / 18 ban menapak tepat `y = 0 ± 0,02 m`, `0` normal terbalik, `0` error/404.
  3. **Uji belok ban depan (`R-COLL-03`):** pada `steerAngle = -35°, 0°, +35°`, `0` tabrakan antara ban depan vs sasis & rumah roda kabin!
  4. **Uji jungkit & silinder 4 tingkat (`R-KIN-02`, `tipper`):** pada `tipAngle = 0°, 24°, 48°`, keempat tingkat silinder tetap bersarang mulus (`0` lepas), `tipperBed` bebas menabrak ban belakang & kabin, dan `tipperTailgate` tetap tegak!
  5. **Uji *articulation* & *landing gear* (`R-KIN-02` & `R-COLL-03`, `hopperTrailer`):** pada `articulation = ±35°`, sudut depan trailer bebas menabrak belakang kabin traktor; saat `landingGear = 1`, sepatu menapak `y = 0 ± 0,02 m`; saat `landingGear = 0`, kaki terlipat bersih di atas jalan (`y ≥ 0,40 m`).
  6. **Uji muatan biji (`R-BULK-01`) & `demo(t)`:** 0 celah dinding, 0 tembus keluar bak/hopper, aliran tuang sesuai fase, dan `demo(t)` mulus `loopGap = 0` di 100 langkah.

---

## 11. Asumsi Terbuka (`❓`) & Pertanyaan Kemungkinan

**Daftar asumsi `❓` yang perlu dikonfirmasi:**
1. **`❓` Arah depan truk di `+X`** (bukan `+Z`) supaya langsung searah lintasan kolong `H` Eco-Hopper (`underBay`) tanpa perlu diputar di skenario.
2. **`❓` Varian 1 (default) memakai 4 pilihan warna kabin** (`Hijau` khas Hino, `Putih`, `Merah`, `Biru`) dengan bak kuning/abu industri.
3. **`❓` Pada Varian 2 (*hopperTrailer*), sistem atap memakai terpal gulung penuh** (seperti Timpte/Wilson asli) sehingga saat dibuka penuh belalai `H` Eco-Hopper bisa mengisi kedua kompartemen hopper dari atas tanpa terhalang.

**Pertanyaan untuk user sebelum mulai bangun:**
1. Apakah ukuran kedua varian (`9,0 × 2,5 × 3,35 m` untuk **Bak Curah Berterpal 6×4** dan `16,5 × 2,5 × 3,45 m` untuk **Hopper Biji Tertutup 40 ft**) sudah sesuai bayangan Anda?
2. Apakah detail penanda nyata di Bagian 5 & 4 preset di Bagian 7 sudah pas, atau ada yang ingin diubah?

---

- **Persetujuan user untuk mulai bangun:** `[x] Disetujui (tanggal: 2026-12-08)` — selesai dibangun & lulus QC otomatis Playwright 4 preset (`tools/qc/qc-bulk-truck.mjs`).
