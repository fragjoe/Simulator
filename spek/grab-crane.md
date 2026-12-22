# Spesifikasi Aset: Grab Crane Pelabuhan / Mobile Harbor Crane (`grabCrane`)

> **Status:** Disetujui & selesai dibangun — lulus QC Playwright 100%, menunggu QC visual user  
> **Instruksi:** Disusun dari `REF-013` (datasheet resmi **Liebherr LHM 550 & LHM 420** `📐` + adaptasi rancangan MHC milik user di `/Volumes/Extremez/Portacaba` `👤`). Semua angka dan keputusan berlabel (`📷`, `📐`, `👤`, `❓`). **Belum mulai menulis kode sampai user menyetujui.**

---

## 1. Identitas & Acuan

- **Kode aset (1 huruf):** `G`
- **ID di kode:** `grabCrane`
- **Label tampilan (ID):** `Grab crane pelabuhan (MHC)`
- **Kategori folder:** `src/assets/alat/grab-crane/` (rencana pecah modular: `index.js`, `undercarriage.js`, `boom.js`, `attachments.js`)
- **Status detail (`R-DETAIL-01`):** **Hero** (mesin bongkar utama dermaga di sorotan dekat, detail lengkap primer → sekunder → tersier) [`👤`]
- **Kartu referensi:** `REF-013`
- **Model / merek acuan:** **Liebherr LHM 550** (default, `154 t` / `54 m`) & **Liebherr LHM 420** (`124 t` / `48 m`), adaptasi rancangan MHC Portacaba [`📐`/`👤`]

---

## 2. Arah Depan & Ukuran Utama (Satu Sumber Kebenaran — `R-SCALE-01`)

- **Konvensi sumbu (selaras `quay`, `ecoHopper`, & `model-domain.md` [`👤`]):**
  - **`+X` / `-X`:** sepanjang bibir dermaga — **sumbu membujur sasis** & arah berjalan (*traveling*) crane menyusuri deretan palka kapal.
  - **`+Z`:** menghadap **sisi laut** (kapal bersandar). Saat **`slew = 0°`**, boom crane langsung mengarah ke **`+Z` (palka kapal)** [`👤`/`❓`].
  - **`-Z`:** menghadap **sisi darat** (apron / jalur *eco-hopper* & truk).
  - **`+Y`:** ke atas; **`y = 0`** tepat pada permukaan lantai dermaga.
- **Ukuran utama per kelas acuan (`📐` Liebherr LHM 550 & LHM 420, diselaraskan dengan Portacaba `👤`):**

| Dimensi Utama | Preset Default: **LHM 550** | Preset Kedua: **LHM 420** | Asal |
|---|---|---|---|
| Panjang total sasis (`totalLength`) | `20,7 m` (badan `19,8 m`) | `20,0 m` (badan `19,1 m`) | `📐` |
| Lebar sasis (`chassisWidth`) | `6,4 m` (`stowedW ≈ 7,8 m`) | `6,0 m` (`stowedW ≈ 7,4 m`) | `👤`/`❓` |
| Jumlah baris gandar (`axleLines`) | `8` baris (`16` bogie / `32` ban) | `7` baris (`14` bogie / `28` ban) | `📐`/`❓` |
| Tapak kaki *outrigger* (`outriggerSpan`) | `13,5 m × 13,5 m` | `12,5 m × 12,5 m` | `📐` |
| Tinggi dek sasis (`deckY`) & cincin putar (`slewY`) | `2,60 m` / `3,60 m` | `2,50 m` / `3,50 m` | `👤` |
| Tinggi puncak menara (`towerTopY`) | `35,9 m` | `32,8 m` | `📐` |
| Elevasi kabin operator atas (`upperCabY`) | `24,3 m` (lantai `23,0 m`) | `24,0 m` (lantai `22,7 m`) | `📐` |
| Radius ayun belakang (*tail swing*) | `8,2 m` | `7,6 m` | `👤`/`❓` |
| Pangkal engsel boom (`boomFootY`) | `18,0 m` | `16,8 m` | `👤`/`❓` |
| Panjang boom (*center-to-center*, `boomLength`) | `54,0 m` | `48,0 m` | `📐` |
| Kapasitas maks / curah kering | `154 t` / `1.500–2.000 TPH` | `124 t` / `1.500–2.000 TPH` | `📐` |

- **Titik nol (`origin`):** pusat cincin putar (*slewing ring*) pada permukaan lantai dermaga `(0, 0, 0)` [`👤`].

---

## 3. Massa Utama & Proporsi (T3)

1. **Rangka bawah (*undercarriage*), 14–16 bogie ban ganda & 4 kaki *outrigger* X** (`y = 0 .. 3,6 m`, ~10% tinggi menara) — tulang punggung baja gelap + dek kerja bertangga kiri-kanan, 4 lengan *outrigger* mengayun keluar membentuk tapak bujur sangkar `12,5–13,5 m` dengan dongkrak hidrolik dan pelat alas menapak rata di lantai [`📐`/`👤`].
2. **Rumah mesin (*machinery house*), *counterweight* & kabin bawah** (`y = 3,6 .. 7,8 m`, ~11% tinggi menara) — bodi putih-kuning di atas cincin putar dengan kisi pendingin, radiator atap, knalpot, drum *winch* terlihat di ceruk atas, kabin pengemudi bawah di sisi kanan depan, dan beban penyeimbang belakang ber-strip kuning-hitam [`📐`/`👤`].
3. **Menara meruncing 4 sisi & kabin operator atas** (`y = 3,6 .. 35,9 m`, ~79% tinggi menara) — kolom baja meruncing berpelat las dengan tangga belakang bersangkar & 5 bordes istirahat yang terhubung langsung ke pintu kabin atas panoramik (berkaca depan, samping, dan lantai pandang bawah) di elevasi ~24 m [`📐`/`👤`].
4. **Boom kisi (*lattice boom*) & 2 silinder hidrolik *luffing*** (panjang `48–54 m`) — 4 pipa chord utama + *Warren bracing* meruncing di pangkal & ujung, *catwalk* kisi baja di dalam, puli beralur di puncak menara & ujung boom, serta sepasang silinder hidrolik besar menopang dari sisi depan menara ke rusuk boom [`📐`/`👤`].
5. **Sistem *hoist* 2/4-tali, *headblock*, *rotator* & 4 alat ujung cepat-ganti** — default **`clamshell`** (*4-rope grab* curah `38 m³` bermuatan biji gandum/jagung + aliran tuang `R-BULK-01`), plus opsi **`hook`** (Ramshorn 144 t), **`spreader`** (20/40/45 ft), dan **`orangePeel`** (6 cakar) [`📐`/`👤`].

---

## 4. Daftar Bagian, Penopang (*Tectonics*), Bentuk Asli (`R-FORM-01`), Material & Bevel

| ID Kode (`camelCase`) | Label Indonesia | Bentuk asli (`R-FORM-01`) | Menempel / ditopang oleh (`R-MATE-01`) | Material (`R-MAT-01`) | Bevel (`BEVEL_PRESET`) | Label |
|---|---|---|---|---|---|---|
| `chassisFrame` | Rangka sasis & bumper | Pelat rangka utama + balok *I-beam* + bumper + lampu + stiker bahaya & chevron | Ditopang oleh `bogieUnit` (saat *travel*) & `outriggerArm` (saat kerja) | `paintedPlate` (`#2d3b55`), `M.darkSteel` | `structural` (`0.015 m`) | `📐`/`👤` |
| `chassisStair` | Tangga akses sasis & pagar | Anak tangga `M.grating` + stringer miring + pagar `pipeBetween` di sisi `-Z` & `+Z` | Terikat ke pinggir dek `chassisFrame` (`y = 0,45 .. 2,60 m`) | `M.grating`, `M.steel`, `M.safetyYel` | `steel` (`0.01 m`) | `👤` |
| `bogieUnit` *(terpisah, `R-PART-01`)* | Bogie ban ganda (`14–16` unit) | Ban profil `lathe` ber-tapak + pelek ber-hub baut + garpu suspensi `extrude` | Pivot kemudi terikat ke bawah tulang `chassisFrame`, ban menapak `y = 0` | `M.rubber`, `M.steel`, `M.darkSteel` | `rubber` (`lathe`) | `📐`/`👤` |
| `outriggerArm` *(joint, `R-PART-01`)* | Lengan *outrigger* X (×4) | Balok kotak pengaku + *gusset* engsel + rumah dongkrak silinder ber-flens | Berengsel vertikal di 4 sudut `chassisFrame` | `paintedPlate`, `M.darkSteel` | `structural` (`0.015 m`) | `📐`/`👤` |
| `outriggerPad` *(joint, `R-PART-01`)* | Dongkrak & alas *outrigger* (×4) | Batang krom + sendi bola + pelat alas baja `2,6 × 2,4 m` (`❓`) ber-bibir bevel | Bergerak vertikal dari dalam rumah dongkrak `outriggerArm` menuju `y = 0` | `M.safetyYel`, `M.chrome`, `M.darkSteel` | `structural` (`0.015 m`) | `📐`/`❓` |
| `slewingPedestal` | Cincin putar (*slewing ring*) | Silinder bergigi flens + baut keliling (`fasteners.js`) | Duduk di atas pusat `chassisFrame` (`y = 2,60 .. 3,60 m`), menopang `superstructure` | `M.darkSteel`, `M.steel` | `steel` (`0.01 m`) | `📐`/`👤` |
| `machineryHouse` | Rumah mesin & *counterweight* | Bodi ber-panel + kisi pendingin masuk (`R-ART-01`) + radiator atap + knalpot + drum *winch* + *counterweight* ber-lug angkat + pagar atap `pipeBetween` | Duduk di atas `slewingPedestal` | `paintedPlate` (`#e4e5ea`, `#d6a22c`), `M.darkSteel` | `plate` / `structural` | `📐`/`👤` |
| `lowerCabin` | Kabin pengemudi bawah | Bodi ber-kusen jendela masuk (`R-ART-01`) + kaca reflektif + pintu & pegangan | Menempel di sudut kanan-depan `machineryHouse` | `paintedPlate`, `M.glass`, `M.darkSteel` | `plate` (`0.012 m`) | `👤` |
| `craneTower` | Menara utama 4 sisi | Kolom piramida terpancung 4 sisi + *crosshead* puncak + pipi puli + braket pangkal boom ber-gusset & pin + braket bawah silinder *luffing* + lampu suar merah | Tumbuh tegak dari rangka utama di atas `slewingPedestal` hingga `towerTopY` | `paintedPlate` (`#d6a22c`), `M.darkSteel` | `structural` (`0.015 m`) | `📐`/`👤` |
| `towerLadder` | Tangga menara bersangkar & bordes | Tangga ber-sangkar mengikuti kemiringan menara (`pipeBetween`) + 5 bordes kisi (`M.grating`) berkonsol siku terhubung langsung ke pintu `upperCabin` | Terikat konsol ke sisi belakang & samping `craneTower` (`maxAnchorGap ≤ 0,08 m`) | `M.steel`, `M.grating`, `M.safetyYel` | `steel` (`0.01 m`) | `👤` |
| `upperCabin` | Kabin operator atas panoramik | Bodi miring depan + kusen jendela berlapis depan/samping/**lantai bawah** + *visor* + wiper + pintu belakang + AC + 2 lampu sorot ber-tudung | Ditopang konsol kantilever baja ke sisi kanan `craneTower` (`y ≈ 23,0 m`) | `paintedPlate` (`#e4e5ea`), `M.glass`, `M.darkSteel` | `plate` (`0.012 m`) | `📐`/`👤` |
| `luffingCylinder` *(joint, `R-PART-01`)* | Silinder hidrolik *luffing* (×2) | Tabung silinder ber-flens & mata clevis + batang piston krom aktif (`lookAt` timbal balik) | Ujung bawah di braket depan `craneTower`, ujung atas di braket bawah `latticeBoom` | `M.darkSteel`, `M.chrome` | `steel` (`0.01 m`) | `📐`/`👤` |
| `latticeBoom` *(joint, `R-PART-01`)* | Boom kisi baja (`48–54 m`) | 4 chord pipa utama + *Warren bracing* + *catwalk* kisi (`M.grating`) + rol pemandu tengah + pipi puli ujung + lampu sorot + lampu suar + papan SWL | Berengsel di pin pangkal boom pada sisi depan `craneTower` (`y = 18,0 / 16,8 m`) | `paintedPlate` (`#d6a22c`), `M.grating`, `M.darkSteel` | `steel` (`0.01 m`) | `📐`/`👤` |
| `apexSheave` & `tipSheave` *(joint)* | Puli puncak & puli ujung (2+2) | Roda puli beralur `lathe` + poros + hub | Terpasang di pipi puncak `craneTower` & ujung `latticeBoom`, berputar sinkron dengan `hoist` | `M.steel`, `M.darkSteel` | `steel` (`lathe`) | `📐`/`👤` |
| `hoistWireRopes` *(joint)* | Kabel baja *winch → apex → tip → headblock* | Pipa kabel dinamis (2 tali di boom, 2 tali jatuh utk hook/spreader, **4 tali** utk grab: 2 *holding* + 2 *closing*) | Tersambung eksak pada titik singgung keliling puli puncak, puli ujung, dan `headblock` | `M.wireRope` (`#2a2d32`) | — | `📐`/`👤` |
| `headblockRotator` *(joint, `R-PART-01`)* | *Headblock*, *rotator* & *quick-coupling* | Blok puli + LED status (hijau/kuning/merah) + rotator silinder + pelat kopel cepat 4 pin + 4 *twistlock* | Menggantung di ujung `hoistWireRopes` (berayun lewat `pendulum` opsional) | `M.darkSteel`, `M.steel`, `M.safetyYel` | `steel` (`0.01 m`) | `👤` |
| `attClamshellGrab` *(default, joint)* | Capit curah *4-Rope Clamshell* (`38 m³`) | Kepala atas + balok engsel bawah geser (*slider-crank*) + 2 daun lengkung `extrude` ber-bibir potong & *spill-guard* + 4 batang tarik panjang konstan + **gundukan biji curah & aliran tuang** (`R-BULK-01`): `grabPour`, 2,36 m × celah bibir saat itu, lalu tetesan ±5 dtk setelah menutup `❓` (§202) | Terkopel di bawah `headblockRotator` (`ropeMode = 4`) | `paintedPlate`, `M.darkSteel`, `bulk-cargo` | `steel` (`0.01 m`) | `📐`/`👤` |
| `attHookBlock` *(opsi)* | Blok kait ganda *Ramshorn* (`144 t`) | Rumah puli ber-chevron + poros putar (*swivel*) + kait ganda `tube` + kait pengaman merah | Terkopel di bawah `headblockRotator` (`ropeMode = 2`) | `M.darkSteel`, `M.steel`, `M.signalRed` | `steel` (`0.01 m`) | `📐`/`👤` |
| `attSpreader` *(opsi)* | *Spreader* petikemas teleskopik (`20/40/45 ft`) | Rangka tengah + 2 lengan ujung geser + 4 *twistlock* + *flipper* sudut | Terkopel di bawah `headblockRotator` (`ropeMode = 2`) | `paintedPlate`, `M.safetyYel`, `M.darkSteel` | `steel` (`0.01 m`) | `📐`/`👤` |
| `attOrangePeel` *(opsi)* | Capit cakar 6 (*Orange Peel / Polyp*) | Silinder kepala hidrolik + 6 bilah cakar lengkung `extrude` berengsel radial | Terkopel di bawah `headblockRotator` (`ropeMode = 4`) | `paintedPlate`, `M.darkSteel` | `steel` (`0.01 m`) | `📐`/`👤` |

---

## 5. Daftar Detail Penanda Nyata Usulan (`R-DETAIL-01` — `penanda-nyata.md`)

*(Silakan coret bila ada yang tidak diinginkan; yang disetujui menjadi fitur wajib)*:
- **Sambungan & ketebalan:** flens baut pada cincin putar & pangkal boom [`📐`], *gusset* pada braket boom & engsel *outrigger* [`📐`], garis panel pada rumah mesin & menara lewat `paintedPlate` [`❓`].
- **Bukaan (`R-ART-01`):** jendela kabin atas & bawah memakai kusen menonjol + kaca masuk reflektif + jendela lantai bawah di kabin atas + *sun visor* & wiper [`📐`]; kisi ventilasi samping rumah mesin berongga gelap [`❓`]; pintu akses rumah mesin & kabin berkusen + pegangan [`❓`].
- **Skala manusia & keselamatan:** tangga akses sasis kiri-kanan ber-anak tangga kisi, pagar keliling atap rumah mesin, tangga menara bersangkar penuh + 5 bordes istirahat, rambu `SWL` di pangkal boom, rambu `DANGER: TAIL SWING` di sasis, strip chevron kuning-hitam di bumper & *counterweight*, lampu suar merah di puncak menara & ujung boom, serta lampu sorot kerja di kabin atas & boom [`📐`/`👤`].
- **Bagian gerak realistis:** puli puncak & ujung beralur berputar aktif, 4 batang tarik *clamshell* ber-kinematika *slider-crank* panjang konstan, muatan biji curah muncul saat capit menutup & mengalir turun saat capit membuka [`📐`/`👤`].

---

## 6. Palet Warna (Per Peran)

| Peran warna | Kode Hex | Dipakai pada bagian | Label asal |
|---|---|---|---|
| Cat utama crane (pilihan) | `#d6a22c` (Kuning Okre MHC — default) / `#1f5fa8` (Biru Pelabuhan) / `#d94b2b` (Merah-Oranye) | Menara, boom kisi, lis rumah mesin, capit grab / spreader | `👤`/`📐` |
| Rumah mesin & kabin | `#e4e5ea` (Putih Industri) | Bodi rumah mesin, kabin atas, kabin bawah | `👤`/`📐` |
| Rangka sasis | `#2d3b55` (Biru-Abu Gelap) | Tulang & dek *undercarriage* | `👤` |
| Baja gelap & mekanis | `#34373b` (`M.darkSteel`) | Cincin putar, *counterweight*, silinder, *headblock*, kisi, bibir capit | `📐` |
| Baja terang & krom | `#b9bec4` / `#cfd6e3` (`M.steel` / krom) | Tangga, puli, batang piston hidrolik, pelek roda | `📐` |
| Karet | `#1c1c1e` (`M.rubber`) | 28–32 ban bogie profil *lathe* | `📐` |
| Keselamatan & lampu | `#f2b705` (`M.safetyYel`), `#d6362c` (suar) | Pelat alas *outrigger*, strip chevron, pagar/aksen, lampu suar | `📐` |

---

## 7. Parameter vs Konstanta vs Turunan (`R-PARAM-01`)

### Parameter
- **`craneClass`** (`Kelas crane`): pilihan `'lhm550'` *(default)* | `'lhm420'` — alasan: 2 model acuan utama di [taksonomi.md](file:///Volumes/Extremez/SIMULATOR/pengetahuan/taksonomi.md#L45) untuk Panamax/Capesize vs Handysize/Supramax [`📐`].
- **`attachment`** (`Alat ujung`): pilihan `'clamshell'` *(default — curah kering)* | `'hook'` | `'spreader'` | `'orangePeel'` — alasan: adaptasi 4 alat ujung cepat-ganti Portacaba & kebutuhan skenario bongkar curah vs serbaguna [`📐`/`👤`].
- **`spreaderSize`** (`Ukuran spreader`): `20` | `40` *(default)* | `45` ft — aktif khusus saat `attachment = 'spreader'` [`📐`/`👤`].
- **`cargoType`** (`Jenis biji curah`): `'wheat'` (Gandum — default) | `'corn'` (Jagung) — selaras `bulk-cargo.js` & `K` Kapal Curah [`👤`].
- **`showCargo`** (`Tampilkan muatan biji`): `true` *(default)* | `false` — memudahkan QC dalam capit (`R-BULK-01`) [`👤`].
- **`bodyColor`** (`Warna bodi`): `'ochre'` (`#d6a22c` — default) | `'blue'` (`#1f5fa8`) | `'red'` (`#d94b2b`) — variasi armada terminal [`❓`].

### Preset Referensi
1. **`Liebherr LHM 550 — Capit Curah`** *(default)* (`lhm550`, `clamshell`, `ochre`, `wheat`) [`📐`]
2. **`Liebherr LHM 420 — Capit Curah`** (`lhm420`, `clamshell`, `blue`, `corn`) [`📐`]
3. **`Liebherr LHM 550 — Blok Kait 144 t`** (`lhm550`, `hook`, `ochre`) [`📐`]
4. **`Liebherr LHM 550 — Spreader 40 ft`** (`lhm550`, `spreader`, `spreaderSize: 40`, `red`) [`📐`]

### Konstanta & Turunan
- **Konstanta:** radius ban `0,76 m`, lebar ban `0,42 m`, celah ban ganda `0,12 m`, radius puli `0,60 m`, jarak tali 2-rope `1,40 m` & 4-rope `1,80 / 0,60 m`, batas sudut ayun *pendulum* `±12°` [`👤`/`📐`].
- **Turunan otomatis:** posisi 7–8 baris gandar, sudut ayun *outrigger* tepat menuju `outriggerSpan / 2`, langkah dongkrak tepat menapak `y = 0`, panjang & sudut silinder *luffing* via jarak titik engsel aktual, panjang semua tali *hoist*, serta putaran puli dari panjang `hoist`.

---

## 8. *Joint* & Fondasi Gerak (`R-KIN-01`)

| ID Joint | Label Indonesia | Jenis | Sumbu & *pivot* | Batas `min .. max` | Default | Kecepatan nyata | Asal |
|---|---|---|---|---|---|---|---|
| `slew` | Putar menara (*Slew*) | `fn` | Rotasi `Y` di pusat cincin putar `(0, slewY, 0)`; **`0° = +Z` (laut)** | `-180° .. +180°` | `0°` | `1,6 rpm` (`~9,6°/dtk`) | `📐`/`👤` |
| `luff` | Sudut *boom* (*Luff*) | `fn` | Rotasi engsel pangkal boom `(footX, footY)` | `13° .. 81°` | `42°` | `~2,2°/dtk` | `📐`/`👤` |
| `hoist` | Panjang tali *hoist* | `fn` | Vertikal dari ujung boom ke `headblock` (otomatis dibatasi agar ujung alat tidak menembus `y = 0` di Viewer, atau boleh turun di bawah dermaga hingga `-14 m` utk masuk palka kapal!) | `4,5 m .. 65,0 m` | `18,0 m` | `1,5–2,0 m/dtk` | `📐`/`👤` |
| `rotator` | Putar alat ujung | `fn` | Rotasi `Y` pada *master rotator* di bawah `headblock` | `-180° .. +180°` | `0°` | `~10,8°/dtk` | `👤` |
| `grabOpen` | Buka capit *grab* | `fn` | Engsel 2 daun *clamshell* (*slider-crank*) & 6 cakar *orange peel* | `0 .. 1` (`0` rapat, `1` buka `45°`) | `0,25` | `~5–8 dtk` penuh | `📐`/`👤` |
| `grabPayload` | Isi biji di capit | `fn` | Volume gundukan biji (`0..1`) & aliran tuang saat capit membuka (`R-BULK-01`) | `0 .. 1` | `0,85` | Mengikuti siklus sendok/tuang | `👤` |
| `outriggerSwing` | Ayun lengan *outrigger* | `fn` | Rotasi `Y` di 4 engsel sudut sasis | `0 .. 1` (`0` terlipat, `1` terbuka penuh) | `1` | `~25 dtk` | `📐`/`👤` |
| `outriggerJack` | Turun dongkrak *outrigger* | `fn` | Translasi `Y` vertikal 4 kaki dongkrak + sedikit angkat sasis `0,10 m` di akhir | `0 .. 1` (`1` pad menapak `y = 0`) | `1` | `~20 dtk` | `📐`/`👤` |
| `steerMode` | Kemudi roda bogie | `fn` | Rotasi `Y` 14–16 bogie (`0`: lurus, `1`: *crab* 30°, `2`: *carousel* putar tempat) | `-45° .. +45°` (atau sudut kemudi langsung) | `0°` | — | `📐`/`👤` |
| `wheelTravel` | Gerak putar roda | `fn` | Rotasi gelinding 28–32 ban (`dist / wheelR`) | `-20 m .. +20 m` | `0 m` | `1,39 m/dtk` (`5 km/jam`) | `📐`/`👤` |

- **Siklus `demo(t)` (`t = 0..1`, halus berulang tanpa *teleport*):**
  1. `0,00–0,18`: Boom menghadap laut (`slew = 0°`, `luff = 36°`), capit terbuka turun ke posisi palka kapal (`hoist` memanjang), lalu menutup (`grabOpen: 1 → 0`) menyendok biji (`grabPayload: 0 → 1`).
  2. `0,18–0,35`: Angkat capit penuh keluar palka (`hoist` memendek) + sedikit naikkan boom (`luff: 36° → 50°`).
  3. `0,35–0,55`: Putar menara mulus ke samping dermaga (`slew: 0° → +62°`) menuju posisi mulut *Eco-Hopper* (`H`), sejajarkan `rotator`.
  4. `0,55–0,72`: Turunkan capit tepat di atas mulut corong → buka capit (`grabOpen: 0 → 1`) → aliran biji curah (`grabPour`) mengalir turun sementara `grabPayload: 1 → 0`.
  5. `0,72–1,00`: Angkat capit kosong, putar balik mulus (`slew: +62° → 0°`, `luff: 50° → 36°`) kembali siap menyendok siklus berikutnya.

---

## 9. *Socket* Bertipe (Selaras `model-domain.md`)

| Nama *socket* | Tipe (`model-domain.md`) | Posisi dinamis / statis | Arah keluar | Pasangannya |
|---|---|---|---|---|
| `grabMouth` | `grain_drop` | Dinamis mengikuti pusat bawah alat ujung aktif (`attClamshellGrab` / `attHookBlock`) | `-Y` | `H` Eco-Hopper (`intakeMouth`), `K` Kapal Curah (`hold_1..N`) |
| `quaysideBase` | `rail_track` / apron | `(0, 0, 0)` pada permukaan lantai dermaga | `-Y` | `D` Dermaga (`apron`) |
| `upperCabinEye` | kamera FPV | Di dalam `upperCabin` (`y ≈ 24,3 m`, dinamis ikut `slew`) | Depan boom | Kamera skenario edukasi |
| `boomTipCam` | kamera *down-look* | Di ujung bawah `latticeBoom` (dinamis ikut `slew` + `luff`) | `-Y` | Kamera skenario edukasi |

*(API integrasi tambahan: `getGrabDropState()` — sama seperti `K` Kapal Curah, mengembalikan posisi dunia mulut capit, status `pouring`, `payload`, dan `cargoType` untuk skenario gabungan `K → G → H`!)*

---

## 10. Anggaran Performa (`R-PERF-01`) & Audit *Pairwise* (`R-COLL-02`)

- **Target performa kelas Besar / Mesin Utama:** `≤ 120.000` segitiga (target realisasi `~55.000–85.000`), `≤ 150` mesh (target `~65–110` mesh lewat `mergeStaticByMaterial` per grup statis/gerak).
- **Daftar cek QC Playwright (`tools/qc/qc-grab-crane.mjs`):**
  1. Dimensi bounding box sesuai `LHM 550` & `LHM 420` (`R-SCALE-01`).
  2. `0` normal terbalik (`badWinding: 0`) dan `0` error/404 konsol.
  3. **Cek tapak *outrigger*:** saat `outriggerJack = 1` & `outriggerSwing = 1`, keempat alas `outriggerPad` menapak tepat `y = 0 ± 0,02 m`; saat `outriggerJack = 0` & `outriggerSwing = 0`, seluruh bagian *outrigger* bersih di atas puncak ban (`≥ 1,52 m`) dan `0` tabrakan *pairwise* dengan bogie/sasis (`R-COLL-02`).
  4. **Cek *endpoint* penopang (`R-MATE-02`):** tangga sasis, tangga menara, 5 bordes, konsol kabin atas, dan pagar memiliki `maxAnchorGap ≤ 0,08 m`.
  5. **Cek kinematika boom & silinder *luffing* (`R-KIN-01`):** pada sudut `luff` min (`13°`), tengah (`45°`), dan maks (`81°`), batang piston tetap sejajar dan bersarang di dalam tabung silinder (`0` lepas / `0` tembus menara).
  6. **Cek tali & puli:** kabel `winch → apex → tip → headblock` bersinggungan rapi di puli pada seluruh sudut `luff` & `hoist`, dan 4 batang tarik *clamshell* berpanjang konstan saat `grabOpen = 0 .. 1`.
  7. **Cek siklus `demo(t)`:** halus tanpa lompatan di 100 langkah, gundukan & aliran biji muncul sesuai fase `grabOpen`/`grabPayload` & `showCargo`.

---

## 11. Asumsi Terbuka (`❓`) & Pertanyaan Kemungkinan

**Daftar asumsi `❓` yang perlu dikonfirmasi:**
1. **`❓` Arah `slew = 0°` menghadap `+Z` (ke laut / palka kapal)** sementara sasis tetap membujur sepanjang sumbu `X` (sejajar bibir dermaga) — supaya selaras dengan `D` Dermaga & `H` Eco-Hopper saat digabung di skenario.
2. **`❓` Dimensi pelat alas *outrigger* (`pad`) dibuat `2,6 × 2,4 m`** (sedikit lebih besar dari Portacaba `2,4 × 2,4 m`) agar terlihat gagah tanpa saling menabrak saat lengan terlipat. (Di datasheet asli Liebherr, alas baja penyebar beban tambahan berukuran sampai `5,5 × 1,8 m` dipasang manual di atas dermaga.)
3. **`❓` Jumlah baris gandar `LHM 420` ditetapkan `7` baris (`14` bogie)** dibanding `8` baris (`16` bogie) pada `LHM 550`.
4. **`❓` Batas bawah `hoist` diizinkan turun di bawah `y = 0` (hingga `hoist = 65 m`)** saat boom terjulur ke laut agar capit bisa masuk sampai ke dasar palka kapal curah (sesuai kerja nyata di dermaga). Di dalam `demo(t)` Viewer, saat capit berada di atas lantai dermaga (posisi tuang *hopper*), capit berhenti aman di atas `y = 0`.
5. **`❓` Rak parkir alat ujung (*Quay Cradle* seperti di Portacaba)** tidak digabung ke dalam satu aset `G` agar *bounding box* crane tetap rapi; nanti bila dibutuhkan di adegan dermaga bisa dibuat sebagai properti dermaga tersendiri.

**Pertanyaan untuk user sebelum mulai bangun:**
1. Apakah **4 preset** (`LHM 550 Grab`, `LHM 420 Grab`, `LHM 550 Hook`, `LHM 550 Spreader`) dan **4 pilihan alat ujung** (`Clamshell`, `Hook`, `Spreader`, `Orange Peel`) sudah sesuai keinginan Anda?
2. Untuk arah default `slew = 0°` menghadap **laut (`+Z`)** dengan sasis sejajar dermaga (`X`), apakah sudah oke?
3. Ada detail penanda nyata di Bagian 5 yang ingin ditambah atau dicoret?

---

- **Persetujuan user untuk mulai bangun:** `[x] Disetujui (tanggal: 2026-12-08)` — selesai dibangun & lulus QC otomatis Playwright 5 konfigurasi (`tools/qc/qc-grab-crane.mjs`).
