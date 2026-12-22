# Spesifikasi Aset: Kapal Tunda Pelabuhan ASD (`harborTug`)

> **Status:** Draf — menunggu persetujuan user  
> **Instruksi:** Disusun dari `REF-037` (`referensi/kartu/harbor-tug.md`). Semua angka dan keputusan berlabel (`📐`, `👤`, `❓`). **Belum menulis kode sampai user menyetujui.**

---

## 1. Identitas & Acuan

- **Kode aset:** `HT`
- **ID di kode:** `harborTug`
- **Label tampilan (ID):** `Kapal tunda pelabuhan (ASD)`
- **Kategori folder:** `src/assets/kapal/harbor-tug/`
- **Kartu referensi:** `REF-037`
- **Model / merek acuan:** **Damen ASD Tug 2810** (28,6 × 10,4 m, 60 t BP) & **Damen ASD Tug 2813** (28,6 × 11,3 m, 80 t BP) — kapal tunda pelabuhan *Azimuth Stern Drive* (berbeda dari aset `A` `tugboat` penarik tongkang) [`📐`]

---

## 2. Arah Depan & Ukuran Utama (`R-SCALE-01`)

- **Konvensi sumbu (selaras `K`, `N`, `A`, §60 [`👤`]):** `+X` haluan dorong (*pushing bow*), `-X` buritan (*azimuth stern*), `-Z` kiri (*port*), `+Z` kanan (*starboard*), `+Y` atas.
- **Titik nol (`origin`):** tengah panjang (`x = 0`), garis tengah (`z = 0`), pada muka air laut MSL `y = 0` (`showSea: true`). Dasar unit thruster/skeg berada di `y = -draft` [`👤`].

| Ukuran | `ASD 2411 (50 t BP)` | `ASD 2810 (60 t BP)` *(default)* | `ASD 2813 (80 t BP)` | Sumber |
|---|---|---|---|---|
| Panjang total `loa` (sumbu `X`) | `24,50 m` | `28,60 m` | `28,60 m` | [`📐` Damen ASD 2411 / 2810 / 2813] |
| Lebar `beam` (sumbu `Z`) | `10,00 m` | `10,40 m` | `11,30 m` | [`📐` 2810 = 10,4 m; 2813 = 11,3 m] |
| Tinggi lambung `depth` (tengah) | `4,20 m` | `4,60 m` | `4,80 m` | [`📐`] |
| Sarat total `draft` (hingga bawah thruster/skeg) | `4,20 m` | `4,60 m` | `5,20 m` | [`📐` Damen ASD 2810 = 4,6 m] |
| Tinggi total di atas air (puncak tiang radar) | `12,20 m` | `13,50 m` | `14,20 m` | [`📐`/`❓`] |
| Bollard pull (daya tarik/dorong) | `±50 t` | `±60 t` | `±80 t` | [`📐`] |
| Diameter nozzle thruster ASD ×2 | `2,20 m` | `2,40 m` | `2,60 m` | [`📐`] |

---

## 3. Massa Utama, Proporsi Sub-Zona & Sudut Khas (`R-PROP-01`, `R-FORM-02`)

1. **Lambung ASD sangat lebar & haluan tumpul** (`L/B ≈ 2,75`, jauh lebih gemuk dari `A` `3,29` [`📐`]) — dek haluan tinggi (*sheer* naik `1,3 m` di depan) dan lebar untuk menampung dorongan langsung ke lambung kapal Panamax (`K`), dilengkapi **skeg haluan dalam (*bow skeg*)** untuk stabilitas *escort* [`📐`].
2. **Sistem fender dorong haluan raksasa** — **fender silinder karet raksasa** (Ø `0,85 m`) melengkung di atas bibir haluan, ditambah **2 baris W-fender karet tebal** bertingkat di bawahnya + fender D-profile di sepanjang sisi lambung [`📐`].
3. **Dek haluan operasi & winch tarik depan** (`32% loa`) — berbeda dari `A` yang menaruh winch di buritan, `HT` menaruh **winch tunda/escort besar** + *towing staple* (lubang pengarah tali tarik) di dek haluan agar bisa menarik maupun mendorong langsung dari depan [`📐`].
4. **Rumah geladak miring ke dalam (*tumblehome*) & anjungan 360° panoramik** — dinding rumah akomodasi miring masuk `10°` agar aman saat bersandar miring ke lambung kapal besar; di atasnya **anjungan kaca 360°** oktagonal dengan kaca tinggi **miring keluar `12°`** anti-silau memberi pandangan penuh ke dek haluan & sisi [`📐`].
5. **2 meriam air pemadam kebakaran (*FiFi water monitor*) & 2 *azimuth thruster*** — 2 meriam air merah besar di dudukan atas anjungan (depan kiri-kanan), cerobong kembar ramping di belakang anjungan, serta **2 unit *azimuth thruster* (nozzle berputar 360°)** di bawah buritan [`📐`].

---

## 4. Daftar Bagian, Penopang (*Tectonics*), Material & Bevel (`R-ORDER-01`: Kapal & Aset Air)

| ID Kode (`camelCase`) | Label Indonesia | Bentuk dasar | Menempel / ditopang oleh (`R-MATE-01`) | Material | Bevel | Label |
|---|---|---|---|---|---|---|
| **(1) Garis air `y = 0` & lambung kedap air** | | | | | | |
| `hullBody` | Lambung ASD lebar | Loft penampang terindeks (`R-FORM-02`), haluan tumpul lebar, *sheer* tinggi depan, *transom* lebar, garis *boot-top* | Mengapung di `y = 0` (`showSea: true`) | Cat lambung + antifouling merah tua | `0.02 m` | [`📐`] |
| `bowSkeg` | Sirip skeg haluan | Pelat trapesium tebal di bawah lunas haluan-tengah | Dilas di dasar `hullBody` | Antifouling merah tua | `0.015 m` | [`📐`] |
| `bowCylinderFender` | Fender silinder haluan raksasa | Silinder karet lengkung tebal Ø `0,85 m` mengikuti haluan tumpul + rantai pengikat | Diikat rantai & braket pada bibir atas haluan `hullBody` | Karet hitam matte (`rubber`) | `0.02 m` | [`📐`] |
| `bowWFender` | W-fender dorong haluan | 2 susun profil blok karet berlubang (*W-fender*) lebar di muka haluan bawah silinder | Dibaut ke pelat penguat muka haluan `hullBody` | Karet hitam matte (`rubber`) | `0.015 m` | [`📐`] |
| `sideFender` | Fender sisi & buritan | D-fender karet tebal menerus sepanjang sisi & sudut transom | Dibaut pada sisi `hullBody` | Karet hitam matte | `0.015 m` | [`📐`] |
| `bulwark` | Dinding pagar lambung | Pelat `1,05 m` mengikuti sheer dengan pengaku dalam, lubang buang air (*freeing port*), & miring masuk di haluan | Dilas di tepi `hullBody` | Cat lambung | `0.01 m` | [`📐`] |
| `azimuthThruster` ×2 | Unit *azimuth thruster* *(joint)* | Pod vertikal + cincin *Kort nozzle* profil sayap berputar `360°` + propeler 4 daun *(joint)* | Menembus dasar buritan `hullBody` (di dalam ceruk *thruster well*) | Antifouling + propeler perunggu | `0.01 m` | [`📐`] |
| **(2) Dek utama & dek kerja haluan** | | | | | | |
| `mainDeck` | Dek utama | Pelat mengikuti sheer, area anti-selip di dek haluan & buritan | Menutup atas `hullBody` | Cat dek hijau-abu matte | `0.01 m` | [`📐`] |
| `towingStaple` | Pengarah tali haluan (*staple*) | Lengkungan pipa baja tebal berat di depan winch haluan | Dilas kokoh ke `mainDeck` haluan | Baja gelap | `0.015 m` | [`📐`] |
| **(3) Engsel & mekanisme** | | | | | | |
| `bowTowWinch` | Winch tarik haluan *(joint)* | Drum ganda lebar bertali sintetis/kawat + rem pita + motor hidrolik + rumah gigi | Dibaut pada fondasi `mainDeck` haluan | Cat mesin biru/abu + tali putih-kuning | `0.01 m` | [`📐`] |
| `aftTowHook` | Kait tunda & bollard buritan | Kait lepas cepat + H-bitt belakang untuk operasi tarik opsional | Dilas di `mainDeck` buritan | Baja gelap | `0.01 m` | [`📐`] |
| `fifiMonitor` ×2 | Meriam air FiFi *(joint)* | Pipa pasokan lengkung + dudukan putar (`fifiPan`) + laras nozel angkat (`fifiTilt`) | Bertumpu pada dudukan baja di atap anjungan depan kiri-kanan | Merah pemadam (`#d62828`) + kuningan | `0.01 m` | [`📐`] |
| `bollardPair` ×6 | Bollard ganda | 2 silinder berpalang di pelat dasar (haluan, tengah, buritan) | Dilas pada `mainDeck` | Baja gelap | `0.01 m` | [`📐`] |
| **(4) Bangunan atas (anjungan panoramik 360°)** | | | | | | |
| `deckHouse` | Rumah akomodasi (*tumblehome*) | Badan miring masuk `10°`, pintu kedap kiri-kanan, *porthole* berbingkai (3 per sisi, 4 di depan), kisi ventilasi ruang mesin | Dilas di `mainDeck` tengah | Cat rumah putih/abu muda | `0.02 m` | [`📐`] |
| `bridgeDeck` | Dek anjungan & pagar | Pelat keliling di atas `deckHouse` + pagar `1,1 m` bercelah di kepala tangga | Menutup atas `deckHouse` | Cat dek + pagar putih | `0.01 m` | [`📐`] |
| `bridgeStair` ×2 | Tangga luar dek anjungan | Ibu tangga pelat, anak tangga kisi, pegangan bertiang yang tersambung ke pagar, lebar `0,70 m`, miring `60°`, di antara kedua cerobong | Dari `mainDeck` buritan ke tepi `bridgeDeck` | Baja gelap + pagar putih | `0.008 m` | [`❓`] |
| `mooringChock` ×6 | Lubang tali tambat | Bibir baja membulat menembus bulwark, lubang `0,38 × 0,16 m` | 3 per sisi, sejajar bollard buritan dan tengah, serta di belakang fender haluan | Baja gelap | `0.025 m` | [`❓`] |
| `anchor`, `anchorPocket`, `anchorChain` ×2 | Jangkar, ceruk, rantai | Jangkar Hall ±270 kg rebah di ceruk miring `0,92 × 0,87 m`, batang masuk pipa, rantai saling mengait | Di bulwark, tepat di belakang ujung `bowCylinderFender` | Baja gelap, ceruk warna lambung | `0.01 m` | [`❓`] |
| `anchorWindlass` ×2 | Mesin jangkar | Roda rantai, tromol rem, motor, pipa bak rantai | Di dek, sisi dalam ceruk jangkar | Biru mesin | `0.01 m` | [`❓`] |
| `roofLadder` | Tangga atap anjungan | Tangga tegak lebar `0,50 m`, pegangan melengkung mendarat di atap | Belakang anjungan, kanan pintu | Putih | – | [`❓`] |
| `wheelhouse360` | Anjungan kaca 360° panoramik | Struktur oktagonal berkaca tinggi keliling **miring keluar `12°`** (`R-MESH-01`), mullion tipis, visor atap, wiper | Bertumpu pada `bridgeDeck` | Cat rumah + kaca gelap reflektif | `0.02 m` | [`📐`] |
| `bridgeConsole` | Konsol kemudi ASD interior | Meja kontrol depan-belakang + 2 kursi kapten (terlihat jelas lewat kaca 360°) | Duduk di lantai dalam `wheelhouse360` | `darkSteel` + layar redup | `0.01 m` | [`❓`] |
| `funnel` ×2 | Cerobong kembar ramping | 2 selubung knalpot ramping miring belakang di sisi belakang anjungan (tidak menghalangi pandangan belakang) | Dilas di `bridgeDeck` belakang anjungan | Warna aksen livery + pipa hitam | `0.015 m` | [`📐`] |
| `radarMast` | Tiang radar lipat/tetap | Tiang A-frame + palang lampu navigasi + antena VHF/AIS/GPS | Dibaut di atap `wheelhouse360` | Putih / kuning | `0.01 m` | [`📐`] |
| `radarScanner` | Antena radar *(joint)* | Scanner radar berputar di atas gearbox | Bertumpu di puncak `radarMast` | Putih-abu | `0.01 m` | [`📐`] |
| **(5) Pagar, keselamatan & detail kecil** | | | | | | |
| `liferaft` ×2 | Rakit penyelamat | 2 tabung putih di rak miring | Terpasang di pagar `bridgeDeck` kiri-kanan | Putih | `0.01 m` | [`📐`] |
| `lifebuoy` ×4 | Pelampung penyelamat | Torus oranye | Tergantung di pagar `bridgeDeck` | Oranye keselamatan | `0.01 m` | [`📐`] |
| `navLights` | Lampu navigasi & tunda | Lampu sisi merah/hijau + 2 lampu tiang vertikal + lampu sorot dek | Pada sisi anjungan & `radarMast` | Kaca emisif | — | [`📐` COLREG] |
| `draftMark` | Skala sarat & pelat nama | Tanda skala sarat haluan/buritan & papan nama | Menempel pada `hullBody` | Putih | — | [`📐`] |

---

## 5. Palet Warna & Kontras Material (`R-LOOK-01`)

| Skema (`livery`) | Lambung (`roughness 0.48`) | Rumah & anjungan (`roughness 0.42`) | Cerobong & aksen | Bawah air (`roughness 0.65`) | Label |
|---|---|---|---|---|---|
| `Merah Damen` *(default)* | Merah maritim `#b82924` | Putih `#eef0ee` | Hitam `#1f2328` + garis kuning | Merah tua `#70201c` | [`📐` khas Damen ASD] |
| `Biru Pelabuhan` | Biru tua `#1d3c63` | Putih `#eef0ee` | Kuning `#e8b423` | Merah tua `#70201c` | [`❓`] |
| `Hitam-Kuning` | Hitam arang `#20242a` | Krem-putih `#edeae0` | Oranye `#e04826` | Merah tua `#70201c` | [`❓`] |

Fender silinder & W-fender karet hitam matte (`#1a1c20`, `roughness 0.90`), dek kerja hijau-abu (`#4e6154`, `roughness 0.85`), 2 meriam air FiFi merah terang (`#d62828`, `roughness 0.35`), kaca anjungan 360° biru gelap reflektif (`#192836`, `roughness 0.10`, `opacity 0.50`).

---

## 6. Parameter vs Konstanta vs Turunan (`R-PARAM-01`)

- **Parameter:**
  - `tugClass` (`Kelas ASD`): `'ASD 2411 (50 t BP)'` | `'ASD 2810 (60 t BP)'` *(default)* | `'ASD 2813 (80 t BP)'` — kelas nyata Damen ASD [`📐`].
  - `livery` (`Skema warna`): `'Merah Damen'` *(default)* | `'Biru Pelabuhan'` | `'Hitam-Kuning'` — variasi operator pelabuhan [`👤`/`❓`].
- **Preset Nyata:**
  - **`ASD 2810 Pelabuhan (Merah)`** *(default)*: `ASD 2810 (60 t BP)`, `Merah Damen`.
  - **`ASD 2411 Kompak (Biru)`**: `ASD 2411 (50 t BP)`, `Biru Pelabuhan`.
  - **`ASD 2813 Escort Berat (Hitam-Kuning)`**: `ASD 2813 (80 t BP)`, `Hitam-Kuning`.
- **Konstanta:** kemiringan kaca anjungan `12°` keluar, *tumblehome* rumah `10°`, tinggi bulwark `1,05 m`, diameter fender silinder haluan `0,85 m`, `BEVEL = 0.01 m`.
- **Turunan:** diameter nozzle thruster ASD (`2,2 / 2,4 / 2,6 m`), lebar winch haluan, tinggi anjungan, serta posisi socket dorong & tarik dihitung otomatis dari `loa`, `beam`, `depth`, `draft`.

---

## 7. *Joint* & Fondasi Gerak (`R-KIN-01`)

| ID Joint | Label Indonesia | Jenis | Sumbu & letak *pivot* | Batas `min .. max` | Kecepatan nyata | Label |
|---|---|---|---|---|---|---|
| `azimuthAngle` | Arah *azimuth thruster* | `rot` | Sumbu `Y` pada poros vertikal 2 pod thruster buritan | `-180° .. +180°` | `180°` dalam ~`10 s` (`18°/s`) | [`📐`] |
| `propSpin` | Putaran propeler ASD | `fn` | Sumbu lokal `X` di dalam 2 *Kort nozzle* | `0 .. 1` *(siklus)* | ~`260 rpm` | [`📐`] |
| `bowWinchDrum` | Putaran winch haluan | `fn` | Sumbu `Z` pada drum winch tarik depan | `0 .. 1` *(siklus)* | ±`18 m/menit` | [`📐`] |
| `fifiPan` | Arah horizontal FiFi | `rot` | Sumbu `Y` pada dudukan 2 meriam air atap anjungan | `-110° .. +110°` | ~`20°/s` | [`📐`] |
| `fifiTilt` | Elevasi laras FiFi | `rot` | Sumbu `Z` lokal pada pangkal laras 2 meriam air | `-10° .. +65°` | ~`15°/s` | [`📐`] |
| `radarSpin` | Putaran antena radar | `fn` | Sumbu `Y` di puncak `radarMast` | `0 .. 1` *(siklus)* | `24 rpm` | [`📐`] |

- **`demo(t)` (`t = 0..1`):** kedua propeler ASD & radar berputar kontinu; nozzle *azimuth thruster* berputar halus `-90° → +90° → 0°` (simulasi manuver dorong menyamping ke lambung kapal Panamax `K`); kedua meriam air FiFi menyapu kiri-kanan & naik-turun; drum winch haluan berputar pelan.

---

## 8. *Socket* (Titik Sambung)

| Nama *socket* | Tipe *socket* | Posisi (relatif ukuran utama) | Arah keluar | Pasangannya (aset lain) |
|---|---|---|---|---|
| `bowPush` | `push_contact` | `(+loa/2 + 0.45, depth - draft + 0.70, 0)` | `+X` | Lambung kapal curah `K` (zona dorong tug) |
| `bowTowFairlead` | `tow_line` | `(xStaple + 0.34, yStapleDeck + stapleH - 0.24, 0)` | `+X` | Chock / bollard haluan atau buritan kapal `K` |
| `aftTowHook` | `tow_line` | `(-0.28·loa, depth - draft + 1.10, 0)` | `-X` | Tali tunda opsional (`N` / kapal lain) |
| `portHullContact` | `hull_fender` | `(0, depth - draft, -beam/2)` | `-Z` | `F` Fender dermaga / `D` Dermaga |

---

## 9. Fitur Wajib untuk QC (T3, T4 & `R-LOOK-01`)

- [ ] Ukuran tepat sesuai 3 preset (`24,5 m` / `28,6 m` default / `28,6 × 11,3 m`), haluan `+X`, muka air `y = 0` (`showSea: true`), dasar thruster di `-draft`.
- [ ] Haluan tumpul lebar dengan **fender silinder karet raksasa** + **W-fender bertingkat** menempel rapat (`R-MATE-02` ≤ 5 cm) — langsung berbeda siluet dari `A` `tugboat`.
- [ ] Winch tarik besar + *towing staple* di dek haluan terlihat menonjol dan bertumpu kokoh di dek.
- [ ] Rumah akomodasi *tumblehome* & **anjungan kaca 360° panoramik** miring keluar `12°` (`R-MESH-01`), interior konsol terlihat samar, cerobong kembar ramping tidak menutup pandangan belakang.
- [ ] **2 meriam air FiFi** merah di atas anjungan bergerak mulus pada seluruh rentang `fifiPan` & `fifiTilt` tanpa menabrak tiang radar (`R-COLL-02`).
- [ ] **2 *azimuth thruster*** di bawah buritan berputar penuh `-180°..+180°` tanpa menembus lambung atau saling bersentuhan (`R-COLL-02`).
- [ ] Air tidak tembus ke dek atau rumah (`R-WATER-01`); anggaran kelas **Kapal** (≤ `120.000` segitiga, ≤ `100` mesh), 0 error konsol, 0 `Math.random()`/`Date.now()`.

---

## 10. Asumsi Terbuka (`❓`) & Pertanyaan Kemungkinan

**Daftar asumsi:**
- `❓` Tinggi puncak tiang radar (`12,2–14,2 m`) dan warna alternatif `Biru Pelabuhan` / `Hitam-Kuning`.
- `❓` Tidak menampilkan semprotan partikel air FiFi secara default (fokus pada geometri mekanis meriam air; efek air bisa ditambah bila diminta).

**Pertanyaan kemungkinan untuk user:**
1. Apakah default `ASD 2810` (`28,6 × 10,4 m`, merah-putih khas Damen) sudah pas untuk mendampingi kapal curah Panamax `K`?
**Keputusan 👤 (§184, REF-048).** Dalam simulasi, tali keluar otomatis dari drum haluan, lewat bukaan pengarah dan chock samping kapal curah, lalu mengitari kedua tiang. Periksa kedua sisi saat lempar, tarik, kendur dan lepas sesuai `R-ROPE-01`. ❓ Diameter visual 80 mm dan posisi sambungan di atas merupakan pendekatan. Acuan posisi memakai koordinat lokal badan sebelum pengurangan sarat.

---

- **Persetujuan user untuk mulai bangun:** `[ ] Belum` / `[ ] Disetujui (tanggal: ...)`
