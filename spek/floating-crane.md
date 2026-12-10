# Spesifikasi Aset: Floating Crane Ponton (`floatingCrane`)

> **Status:** Draf — menunggu persetujuan user  
> **Instruksi:** Disusun dari `REF-032` (datasheet Liebherr CBG 300 / CBG 350 four-rope grab transshipment crane & parameter ponton baja). Semua angka dan keputusan berlabel (`📐`, `👤`, `❓`). **Belum menulis kode sampai user menyetujui.**

---

## 1. Identitas & Acuan

- **Kode aset:** `FC`
- **ID di kode:** `floatingCrane`
- **Label tampilan (ID):** `Floating crane (crane terapung ponton)`
- **Kategori folder:** `src/assets/kapal/floating-crane/`
- **Kartu referensi:** `REF-032` (+ `REF-007` Kapal Curah `K` & `REF-021` Tongkang `N` sebagai pasangan transshipment)
- **Model / merek acuan:** **Liebherr CBG 300** (SWL 30 t, outreach 36 m) & **Liebherr CBG 350** (SWL 35–45 t, outreach 36 m) di atas ponton baja datar + 2 tiang spud + hopper transfer + clamshell grab 4-tali [`📐`]

---

## 2. Arah Depan & Ukuran Utama (`R-SCALE-01`)

- **Konvensi sumbu (selaras `K`, `N`, `A`, §60 [`👤`]):**
  - **`+X`:** haluan ponton (titik tarik `towPoint` untuk kapal tunda `A`).
  - **`-X`:** buritan ponton (lokasi rumah genset & akomodasi kru 2 tingkat).
  - **`+Z`:** sisi kanan (*starboard*) — menghadap **kapal induk (`K`)** saat transshipment.
  - **`-Z`:** sisi kiri (*port*) — menghadap **tongkang (`N`)**, tempat hopper transfer & conveyor pemuat menjulur.
  - **`+Y`:** ke atas; **`y = 0`** muka air rata-rata (*mean sea level* / MSL); lunas ponton di `y = -draft`.
- **Titik nol (`origin`):** pusat panjang & lebar ponton tepat pada permukaan air `y = 0` [`👤`].

| Ukuran | `Kompak Sungai (25 t)` | `CBG 300 (30 t)` *(default)* | `CBG 350 (45 t)` | Sumber |
|---|---|---|---|---|
| Panjang ponton `loa` (`X`) | `42,00 m` | `54,00 m` | `66,00 m` | [`📐` rentang 50–90 m; `❓`] |
| Lebar ponton `beam` (`Z`) | `18,00 m` | `22,00 m` | `26,00 m` | [`📐` rentang 20–30 m; `❓`] |
| Tinggi lambung `depth` | `3,60 m` | `4,20 m` | `4,80 m` | [`📐` 4,0–5,0 m] |
| Sarat air `draft` | `2,20 m` | `2,60 m` | `3,00 m` | [`📐` 2,5–3,5 m] |
| Lambung timbul `freeboard` | `1,40 m` | `1,60 m` | `1,80 m` | [`📐` turunan] |
| Tinggi pedestal + menara crane | `11,0 m` | `14,0 m` | `16,0 m` | [`❓`] |
| Panjang boom / jangkauan maks | `28,0 m` | `36,0 m` | `36,0 m` (+ kabin ext. `8 m`) | [`📐` CBG 300/350] |
| Kapasitas SWL & clamshell grab | `25 t` / `10 m³` | `30 t` / `14 m³` | `45 t` / `18 m³` | [`📐` Liebherr] |
| Tinggi 2 tiang spud (`spudLeg`) | `15,0 m` | `18,0 m` | `20,0 m` | [`❓`] |

---

## 3. Massa Utama, Proporsi Sub-Zona & Sudut Khas (`R-PROP-01`, `R-FORM-02`)

1. **Lambung ponton baja lebar** (`L/B ≈ 2,45` [`📐`/`❓`]) — dek datar luas dengan haluan & buritan miring (*raked swim ends* sudut `30°`), fender karet silinder berat di kedua sisi lambung (`+Z` & `-Z`), serta 4 winch tambat sudut untuk mengikat kapal induk & tongkang [`📐`/`❓`].
2. **Pedestal silinder & rumah mesin Liebherr CBG** — berdiri di pusat dek (`x = +2,0 m`, `z = +1,5 m` sedikit ke sisi kapal untuk jangkauan optimal [`❓`]); pedestal Ø `4,0 m` menopang cincin putar (*slew ring*) `360°`, menara segitiga/kotak khas Liebherr CBG, rumah mesin belakang (*machinery house*), dan **kabin operator berkaca tinggi/menjorok** (*extended cabin*) [`📐`].
3. **Boom luffing 4-tali & clamshell grab** — boom panjang `36 m` berbentuk kotak/kisi tirus (sudut kerja `18° .. 75°`), lengkap dengan kepala puli (*boom head sheaves*), 4 tali kawat baja (*2 holding + 2 closing*) dinamis, dan *clamshell grab* 2-rahang berkapasitas `14–18 m³` [`📐`].
4. **Hopper transfer & conveyor pemuat tongkang** — terpasang di sisi `-Z` dek (`x = +10 m`): hopper anti-debu `7 × 7 m` menerima curahan grab lalu menyalurkan lewat boom conveyor miring menjulur `±14 m` melampaui lambung kiri ke palka tongkang `N` [`📐`/`❓`].
5. **2 tiang spud & rumah genset/akomodasi buritan** — 2 tiang spud baja vertikal Ø `1,3 m` di sisi kiri-kanan buritan/haluan dalam *spud well* + gantry angkat; rumah genset & akomodasi kru 2 tingkat di buritan (`-X`) dengan cerobong knalpot & tiang navigasi [`❓`].

---

## 4. Daftar Bagian, Penopang (*Tectonics*), Material & Bevel (`R-ORDER-01`: Kapal & Aset Air)

| ID Kode (`camelCase`) | Label Indonesia | Bentuk dasar | Menempel / ditopang oleh (`R-MATE-01`) | Material | Bevel | Label |
|---|---|---|---|---|---|---|
| **(1) Garis air `y = 0` (MSL) & lambung ponton kedap air** | | | | | | |
| `pontoonHull` | Lambung ponton baja | Kotak lebar ujung miring `30°` (*raked ends*), garis air + pita *boot-top*, lunas di `-draft` | Mengapung di `y = 0` (kedap air `R-WATER-01`) | Cat lambung + merah antifouling | `0.02 m` | [`📐`/`❓`] |
| `hullFenders` | Fender karet keliling | Deretan fender silinder karet berat + rantai gantung | Menempel pada sisi `+Z` & `-Z` `pontoonHull` | `rubber` + `darkSteel` | `0.015 m` | [`📐`/`❓`] |
| **(2) Dek utama, tambat & spud well** | | | | | | |
| `mainDeck` | Dek utama & coaming tepi | Pelat dek datar anti-licin + bibir coaming `0,25 m` + garis keselamatan | Menutup rapat atas `pontoonHull` (`y = +freeboard`) | Abu dek `#565d63` | `0.01 m` | [`📐`] |
| `mooringWinches` | 4 winch tambat & bollard | 4 unit drum winch hidrolik + fairlead + 8 bollard ganda + `towPoint` haluan | Dibaut pada 4 sudut & haluan `mainDeck` | `darkSteel`, `steel` | `0.01 m` | [`📐`/`❓`] |
| `spudWells` | 2 rumah pemandu spud & gantry | Collar baja persegi/silinder menembus tepi lambung + rangka portal winch spud | Dilas ke tepi `pontoonHull` & `mainDeck` | Cat lambung + `darkSteel` | `0.015 m` | [`📐`/`❓`] |
| **(3) Engsel & mekanisme gerak** | | | | | | |
| `spudLegs` | 2 tiang spud penahan *(joint)* | 2 pipa baja berat Ø `1,3 m` berujung kerucut + lubang pin pengunci | Meluncur vertikal di dalam `spudWells` (`0..8 m` turun) | `darkSteel` + strip kuning | `0.015 m` | [`📐`/`❓`] |
| `cranePedestal` | Pedestal & slew ring | Silinder baja Ø `4,0–4,6 m` + flens gusset + cincin gigi putar (`slewRing`) | Dilas kokoh ke struktur internal `mainDeck` | Cat crane / `darkSteel` | `0.02 m` | [`📐`] |
| `craneTurret` | Menara putar & rumah mesin *(joint `craneSlew`)* | Menara A-frame/kotak Liebherr CBG + rumah mesin belakang + penyeimbang (*counterweight*) + 4 drum winch | Berputar `360°` di atas `cranePedestal` | Kuning Liebherr `#eab308` + `darkSteel` | `0.015 m` | [`📐`] |
| `operatorCabin` | Kabin operator berkaca tinggi | Lengan penyangga (*extended cabin arm*) + kabin kaca panoramik depan/bawah + wiper + AC | Terpasang di sisi kanan-depan `craneTurret` | Kuning/putih + kaca gelap | `0.015 m` | [`📐`] |
| `craneBoom` | Boom luffing 4-tali *(joint `boomLuff`)* | Boom kotak/kisi tirus `28–36 m` + silinder/tali luffing atas + kepala 4 puli (*sheaves*) | Berengsel di pangkal depan `craneTurret` | Kuning Liebherr + `darkSteel` | `0.015 m` | [`📐`] |
| `hoistRopes` | 4 tali kawat baja *(joint `hoistDrop`)* | 4 silinder kabel dinamis (`2 holding + 2 closing`) merentang vertikal dari kepala boom ke grab | Tersambung dari kepala `craneBoom` ke kepala `clamshellGrab` | `steel` | — | [`📐`] |
| `clamshellGrab` | Clamshell grab 2-rahang *(joint `grabOpen`)* | Kepala puli + 4 batang tekan (*push rods*) + 2 rahang sendok berengsel + muatan biji opsional | Menggantung di ujung `hoistRopes` | Oranye/baja gelap `#d95b16` | `0.015 m` | [`📐`] |
| **(4) Hopper transfer, conveyor & bangunan buritan** | | | | | | |
| `transferHopper` | Hopper transfer anti-debu | Corong persegi `7×7 m` + tudung angin + kaki portal | Dibaut ke `mainDeck` sisi `-Z` | Biru `#1f5fa8` + `darkSteel` | `0.015 m` | [`📐`/`❓`] |
| `loadingConveyor` | Boom conveyor pemuat *(joint `conveyorBoomLuff`)* | Galeri rangka tertutup + sabuk + corong buang ujung + tiang kabel penahan | Berengsel di dasar `transferHopper`, menjulur ke sisi `-Z` | Cat crane + `darkSteel` | `0.01 m` | [`📐`/`❓`] |
| `deckHouse` | Rumah genset & akomodasi 2 Lt. | Kotak 2 tingkat di buritan (`-X`) + pintu kedap + jendela berbingkai + 2 cerobong genset + tangga | Dilas ke dek buritan `mainDeck` | Putih `#eef0ee` + aksen biru | `0.02 m` | [`❓`] |
| **(5) Pagar, tangga, navigasi & detail kecil** | | | | | | |
| `deckRails` | Pagar pengaman & tangga menara | Pagar pipa `1,1 m` keliling dek & atap rumah + tangga akses ke kabin crane | Dilas ke tepi dek & pedestal | `safetyYel` / putih | — | [`📐`] |
| `navMastLights` | Tiang navigasi, radar & lampu kerja | Tiang di atap `deckHouse` + lampu jangkar/kerja (COLREG) + lampu sorot boom | Terpasang di atap `deckHouse` & `craneBoom` | `steel` + emisif | — | [`📐`] |

---

## 5. Palet Warna & Kontras Material (`R-LOOK-01`)

| Skema (`livery`) | Lambung ponton | Crane Liebherr CBG | Hopper & aksen | Bawah air | Label |
|---|---|---|---|---|---|
| `Liebherr Kuning` *(default)* | Biru tua `#1f3b5c` | Kuning `#eab308` + putih `#f1f3f5` | Hopper biru `#1f5fa8`, grab oranye `#d95b16` | Merah `#8e2a22` | [`📐`/`❓`] |
| `Maritim Putih-Biru` | Abu-hitam `#2f353d` | Putih `#eef0ee` + biru `#1f5fa8` | Hopper kuning `#e3b21b`, grab gelap `#34373b` | Merah `#8e2a22` | [`❓`] |
| `Oranye Lepas Pantai` | Biru tua `#1f3b5c` | Oranye `#e0601f` + putih `#eef0ee` | Hopper abu `#565d63`, grab kuning `#eab308` | Merah `#8e2a22` | [`❓`] |

Dek memakai abu anti-licin (`#565d63`, `roughness 0.85`), tali kawat baja (`#8a929a`, `metalness 0.7`), dan air laut memakai komponen bersama `sea.js` (`R-WATER-01`).

---

## 6. Parameter vs Konstanta vs Turunan (`R-PARAM-01`)

- **Parameter:**
  - `craneClass` (`Kelas floating crane`): `'Kompak 25t'` | `'CBG 300'` *(default)* | `'CBG 350'` — 3 skala nyata transshipment [`📐`].
  - `livery` (`Skema warna`): `'Liebherr Kuning'` *(default)* | `'Maritim Putih-Biru'` | `'Oranye Lepas Pantai'` — variasi armada [`👤`/`❓`].
  - `hasTransferHopper` (`Hopper & conveyor transfer`): `true` *(default)* | `false` *(mode tuang langsung grab-ke-tongkang)* — dua konfigurasi operasi nyata [`📐`].
- **Preset Nyata (`📐`):**
  - **`Liebherr CBG 300 (Transshipment)`** *(default)*: `CBG 300`, `Liebherr Kuning`, hopper transfer aktif, spud tertancap `4 m`.
  - **`Liebherr CBG 350 (Heavy Panamax)`**: `CBG 350`, `Maritim Putih-Biru`, hopper transfer aktif, kabin extended `8 m`.
  - **`Kompak Sungai (Direct Grab)`**: `Kompak 25t`, `Oranye Lepas Pantai`, tanpa hopper transfer (grab tuang langsung ke tongkang).
- **Konstanta:** sudut raked haluan/buritan `30°`, tinggi pagar `1,10 m`, jumlah tali grab `4` (`2 holding + 2 closing`), `BEVEL = 0.015 m`.
- **Turunan:** `freeboard = depth - draft`, tinggi pedestal, panjang boom & radius kerja, serta posisi *socket* dihitung otomatis dari `craneClass`.

---

## 7. *Joint* & Fondasi Gerak (`R-KIN-01`)

| ID Joint | Label Indonesia | Jenis | Sumbu & letak *pivot* | Batas `min .. max` | Kecepatan nyata | Label |
|---|---|---|---|---|---|---|
| `craneSlew` | Putar menara crane | `rot` | Sumbu `Y` di pusat `cranePedestal` | `-180° .. +180°` | `1,2 rpm` (~`7,2°/s`) | [`📐`] |
| `boomLuff` | Angkat/turun boom | `rot` | Sumbu `Z` lokal di engsel pangkal boom (`craneTurret`) | `18° .. 75°` *(dari horizontal)* | ~`1,5°/s` (radius `9..36 m`) | [`📐`] |
| `hoistDrop` | Ulur tali & grab | `fn` | Memanjangkan 4 tali vertikal ke `-Y` dari kepala boom + memutar drum winch | `4 .. 28 m` | `1,5 m/s` (`90 m/menit`) | [`📐`] |
| `grabOpen` | Buka/tutup rahang grab | `rot` | 2 engsel simetris pada rahang `clamshellGrab` | `0° .. 55°` *(0° = rapat, 55° = buka)* | ~`40°/s` | [`📐`] |
| `spudDrop` | Turun tiang spud | `pos` | Translasi vertikal `-Y` kedua tiang spud di dalam `spudWells` | `0 .. 8 m` *(0 = terangkat, 8 = tancap)* | ~`0,2 m/s` | [`❓`] |
| `conveyorBoomLuff` | Sudut boom conveyor | `rot` | Sumbu `X` di engsel pangkal conveyor sisi `-Z` | `-10° .. +25°` | ~`1,0°/s` | [`❓`] |

- **`demo(t)` (`t = 0..1`):** siklus transshipment penuh (~45 siklus/jam dipercepat):
  - `t = 0,00 .. 0,20`: crane menghadap sisi kapal (`+Z`, `craneSlew = +90°`), grab terbuka `50°` turun (`hoistDrop = 16 m`) ke palka kapal lalu menutup `0°`.
  - `t = 0,20 .. 0,50`: grab terangkat (`hoistDrop = 6 m`), menara berputar (`craneSlew = +90° → -90°`) ke atas hopper transfer (atau sisi tongkang `-Z`).
  - `t = 0,50 .. 0,70`: grab turun sedikit di atas hopper lalu membuka `55°` menuangkan muatan.
  - `t = 0,70 .. 1,00`: grab naik kembali dan menara berputar pulang ke sisi `+Z` siap siklus berikutnya.

---

## 8. *Socket* (Titik Sambung)

| Nama *socket* | Tipe *socket* | Posisi (relatif ukuran utama) | Arah keluar | Pasangannya (aset lain) |
|---|---|---|---|---|
| `grabMouth` | `grain_drop` | Posisi dinamis ujung bawah `clamshellGrab` *(mengikuti slew, luff, hoist)* | `-Y` | `K` Kapal Curah (`hold_N`) & `N` Tongkang |
| `transferOut` | `grain_drop` | Ujung corong `loadingConveyor` di sisi `-Z` *(dinamis mengikuti `conveyorBoomLuff`)* | `-Y` | `N` Tongkang (`hold_N`) |
| `portHullContact` | `hull_fender` | `(0, +0.8, -beam/2)` | `-Z` | `N` Tongkang / `D` Dermaga |
| `starboardHullContact` | `hull_fender` | `(0, +0.8, +beam/2)` | `+Z` | `K` Kapal Curah (`portHullContact`) |
| `towPoint` | `tow_line` | `(+loa/2, freeboard + 0.4, 0)` | `+X` | `A` Kapal Tunda (`towHook`) |
| `chock_bow_port`, `chock_stern_port`, `chock_bow_stbd`, `chock_stern_stbd` | `mooring_line` | 4 sudut fairlead/winch tambat di `mainDeck` | `±Z` | `K` Kapal Curah, `N` Tongkang, `B` Bollard |

---

## 9. Fitur Wajib untuk QC (T3, T4 & `R-LOOK-01`)

- [ ] Ponton baja lebar kedap air (`R-WATER-01`, air tidak tembus dek), lunas di `-draft`, fender karet keliling menempel lambung.
- [ ] Menara & rumah crane Liebherr CBG berputar `360°` mulus tanpa menabrak rumah buritan, tiang spud, atau hopper transfer (`R-COLL-02`).
- [ ] 4 tali kawat baja selalu lurus vertikal tepat dari kepala puli boom ke kepala grab pada semua kombinasi `craneSlew`, `boomLuff`, dan `hoistDrop`.
- [ ] Rahang *clamshell grab* membuka-menutup simetris (`0°..55°`) tanpa saling tembus.
- [ ] 2 tiang spud meluncur lurus di dalam *spud well* tanpa celah mengambang; hopper transfer & boom conveyor bertumpu kokoh di dek.
- [ ] Anggaran kelas **Kapal / Alat Besar** (target ≤ `120.000` segitiga, batas `200.000`, ≤ `120` mesh), 0 error konsol, 0 `Math.random()`/`Date.now()`.

---

## 10. Asumsi Terbuka (`❓`) & Pertanyaan Kemungkinan

**Daftar asumsi:**
- `❓` Dimensi ponton untuk 3 kelas (`42×18 m`, `54×22 m`, `66×26 m`) diturunkan dari rentang standar ponton CBG 300/350 (`50–90 × 20–30 m`).
- `❓` Posisi pedestal digeser sedikit ke `+Z` (`+1,5 m`) agar boom menjangkau palka kapal induk Panamax dengan leluasa.
- `❓` Sistem 2 tiang spud ditambahkan di samping 4 winch tambat untuk operasi di perairan dangkal/sungai.

**Pertanyaan untuk user:**
1. Setuju `Liebherr CBG 300 (30 t · 36 m)` di atas ponton `54 × 22 m` dengan hopper transfer sebagai preset default?
2. Untuk skenario transshipment kapal-ke-tongkang, apakah opsi hopper + conveyor sisi `-Z` (bisa dimatikan untuk mode tuang langsung) sudah sesuai kebutuhan?
3. Ada foto floating crane transshipment Indonesia (`📷`) yang ingin dijadikan acuan warna atau tata letak dek?

---

- **Persetujuan user untuk mulai bangun:** `[ ] Belum` / `[ ] Disetujui (tanggal: ...)`
