# Spesifikasi Aset: Kapal Curah Kering (`bulkCarrier`)

> **Status:** Selesai dibangun & lulus QC Playwright 100% — menunggu QC visual user  
> **Instruksi:** Disusun dari `REF-003` (datasheet Kamsarmax 82k, Ultramax/Supramax 63k, Handysize 38k) & `REF-004` (tutup palka MacGregor *side-rolling*/*folding* & crane dek GLB 30t). Semua angka dan keputusan berlabel (`📷`, `📐`, `👤`, `❓`). **Belum mulai menulis kode sampai user menyetujui.**

---

## 1. Identitas & Acuan

- **Kode aset (1 huruf):** `K`
- **ID di kode:** `bulkCarrier`
- **Label tampilan (ID):** `Kapal curah kering`
- **Kategori folder:** `src/assets/kapal/bulk-carrier/` *(pecah submodul: `index.js`, `hull.js`, `hatches.js`, `superstructure.js`, `deck-crane.js`)*
- **Kartu referensi:** `REF-003`, `REF-004`
- **Model / merek acuan:**
  - Default: **Kamsarmax / Panamax 82.000 DWT** (acuan Tsuneishi / desain standar 82k DWT, 7 palka, *gearless*, tutup palka *side-rolling*) [`📐` REF-003]
  - Preset varian: **Ultramax / Supramax 63.000 DWT** (5 palka, 4 crane dek 30t, tutup palka *folding*) & **Handysize 38.000 DWT** (5 palka, 4 crane dek 30t, tutup palka *folding*) [`📐` REF-003]
  - *(Catatan: Tongkang / Barge ditunda ke aset/tahap berikutnya sesuai arahan user [`👤`].)*

---

## 2. Arah Depan & Ukuran Utama (Satu Sumber Kebenaran — `R-SCALE-01`)

- **Konvensi sumbu (selaras `model-domain.md` & §60 [`👤`]):**
  - **`+X`:** Haluan (*bow*, depan kapal).
  - **`-X`:** Buritan (*stern*, belakang kapal).
  - **`-Z`:** Sisi kiri (*port side*, sisi yang menempel ke fender dermaga).
  - **`+Z`:** Sisi kanan (*starboard side*, sisi menghadap laut).
  - **`+Y`:** Atas; **`y = 0`** tepat di **permukaan air rata-rata (*mean sea level*)**.
- **Titik nol (`origin`):** tengah panjang kapal (`x = 0`), garis tengah lebar kapal (`z = 0`), pada muka air (`y = 0`) [`👤`]. Lambung bagian bawah memanjang ke `y = -draft`, sedangkan dek utama berada di `y = depth - draft` (*freeboard*).
- **Tabel Ukuran Utama per Kelas (`📐` REF-003):**

| Parameter kelas | `Panamax` *(default)* | `Supramax` | `Handysize` | Sumber |
|---|---|---|---|---|
| **Panjang total (`loa`)** | `229,0 m` | `199,9 m` | `180,0 m` | [`📐`] |
| **Lebar (`beam`)** | `32,26 m` | `32,26 m` | `28,40 m` | [`📐`] |
| **Tinggi lambung (`depth`)** | `20,15 m` | `18,50 m` | `15,20 m` | [`📐`] |
| **Sarat penuh (`draftLoaded`)** | `14,50 m` | `13,30 m` | `10,40 m` | [`📐`] |
| **Sarat kosong (`draftBallast`)** | `7,50 m` | `6,80 m` | `5,50 m` | [`📐`] |
| **Jumlah palka (`holdCount`)** | `7` | `5` | `5` | [`📐`] |
| **Tipe tutup palka (`hatchType`)** | *Side-rolling* (2 panel kiri-kanan) | *Folding* (2+2 lipat depan-belakang) | *Folding* (2+2 lipat depan-belakang) | [`📐`/`👤`] |
| **Crane dek (`craneCount`)** | `0` (*gearless*) | `4` (`30 t`, boom `26 m`) | `4` (`30 t`, boom `26 m`) | [`📐`] |
| **Ukuran palka standar (P × L)** | `#1: 14,5×12,8 m`; `#2–7: 17,0×15,0 m` | `#1: 15,0×13,0 m`; `#2–5: 19,0×16,0 m` | `#1: 13,5×12,0 m`; `#2–5: 17,5×14,5 m` | [`📐`/`❓`] |
| **Tinggi *coaming* (`coamingH`)** | `1,25 m` | `1,25 m` | `1,20 m` | [`📐`] |
| **Tinggi total dari lunas (`keelToMast`)** | `~45,5 m` (`20,15` lambung + `14,5` anjungan + `10,8` tiang radar) | `~42,5 m` | `~37,5 m` | [`📐`/`❓`] |

---

## 3. Massa Utama & Proporsi (T3)

1. **Lambung baja (*hull*)** (`100%` LOA, tinggi `depth`) — bagian tengah sejajar (*parallel midbody* ~58% panjang) dengan sisi tegak rata untuk menempel fender, haluan meruncing + *bulbous bow* bawah air + dek haluan (*forecastle* ~11% panjang), serta buritan menyempit ke *transom stern* + baling-baling & kemudi [`📐`/`❓`].
2. **Zona palka & tutup palka** (~73% panjang tengah di atas dek utama) — deretan 7 (Panamax) atau 5 (Supramax/Handysize) *hatch coaming* setinggi `1,25 m` yang mengelilingi ruang palka berongga nyata berisi tumpukan biji, lengkap dengan tutup palka bergerak (*side-rolling* atau *folding*) [`📐`].
3. **Rumah anjungan (*superstructure*) & cerobong (*funnel*)** (~14% panjang di sisi buritan `-X`) — blok akomodasi putih 5 tingkat bertingkat mundur, anjungan navigasi dengan sayap (*bridge wings*) selebar ~92% `beam`, cerobong asap miring, tiang radar, dan sekoci [`📐`/`❓`].
4. **Crane dek (khusus Supramax & Handysize)** — 4 pedestal silinder tinggi (`~7,8 m`) di sela antar-palka dengan rumah mesin berputar, kabin kaca, boom `26 m`, sandaran boom (*crutch*), dan kabel [`📐`].

---

## 4. Daftar Bagian, Penopang (*Tectonics*), Material & Bevel

| ID Kode (`camelCase`) | Label Indonesia | Bentuk dasar | Menempel / ditopang oleh (`R-MATE-01`) | Material | Bevel | Label |
|---|---|---|---|---|---|---|
| `hullBody` | Lambung kapal | Loft kurva stasiun halus (`watertight`), terpisah warna bawah air (*antifouling*) & atas (*topsides*) | Mengapung di `y = 0` dengan lunas di `y = -draft` | Cat lambung + merah antifouling | Sudut transisi halus | [`📐`/`❓`] |
| `bulbousBow` | Haluan gembung bawah air | Elipsoid / *lathe* tumpul menyatu ke linggi haluan | Tertanam mulus ke ujung `+X` bawah `hullBody` | Merah antifouling | Halus (lathe) | [`📐`] |
| `forecastleDeck` | Geladak haluan (*forecastle*) | Dek naik `+2,2 m` + pagar *bulwark* + 2 jangkar di kantong + *windlass* + tiang haluan | Duduk menyatu di atas ujung haluan `+X` `hullBody` | Dek kapal + `darkSteel` | `0.02 m` | [`📐`/`❓`] |
| `rudderAndPropeller` | Kemudi & baling-baling | Daun kemudi profil airfoil + poros + hub + 4 daun baling-baling perunggu | Terpasang di *skeg* & buritan bawah air `-X` `hullBody` | `darkSteel` + perunggu (`#b88a3e`) | `0.02 m` | [`📐`/`❓`] |
| `mainDeck` | Dek utama berlubang palka | Pelat dek mengelilingi bukaan palka nyata + tepi *bulwark*/pagar samping | Menutup puncak `hullBody` pada `y_local = depth` | Hijau-abu dek kapal | `0.02 m` | [`📐`] |
| `cargoHoldInterior` | Ruang dalam palka (×5 / ×7) | Dinding kotak + *hopper side tanks* miring + sekat melintang bergelombang | Turun dari lubang `mainDeck` hingga dasar dalam (`double bottom` +`2,2 m` dari lunas) | Abu baja dalam (`#586069`) | `0.01 m` | [`📐`/`❓`] |
| `grainCargoPile` | Tumpukan biji palka *(joint)* | Gundukan piramida tumpul bersudut lereng `27°` (*angle of repose*) | Bertumpu di dasar tiap `cargoHoldInterior`, naik-turun mengikuti `cargoLevel` | Gandum (`#d4a84f`) / Jagung (`#e2b63b`) | Halus | [`📐`/`👤`] |
| `hatchCoaming` | Dinding bibir palka (*coaming*) | 4 dinding baja tebal setinggi `1,25 m` + *stiffener* miring luar + bibir rel atas | Berdiri mengelilingi tiap lubang palka di atas `mainDeck` | Merah bata / abu tua | `0.015 m` | [`📐`] |
| `hatchTrackway` | Rel geser samping *(Panamax)* | Pasangan balok rel melintang + kaki penyangga vertikal di sisi `-Z` & `+Z` coaming | Kaki menancap ke `mainDeck`, ujung dalam menempel ke `hatchCoaming` | `darkSteel` | `0.01 m` | [`📐`] |
| `hatchCoverPanel` | Tutup palka *(joint)* | Panel baja berbingkai (`side-rolling` 2 panel atau `folding` 2+2 panel berengsel) | Bertumpu tepat di bibir atas `hatchCoaming` / rel `hatchTrackway` | Merah bata / abu tua | `0.015 m` | [`📐`] |
| `superstructure` | Rumah anjungan 5 tingkat | 5 tingkat kotak bertingkat mundur + sayap anjungan + bukaan jendela berkusen (`R-ART-01`) + tangga luar | Duduk kokoh di atas dek buritan `-X` (`mainDeck`) | Putih anjungan (`#eceff1`) + kaca gelap | `0.02 m` | [`📐`/`❓`] |
| `funnel` | Cerobong asap (*funnel*) | Silinder/trapesium miring aerodinamis + pipa knalpot atas + pita warna pelayaran | Duduk di atas dek belakang `superstructure` | Warna lambung + aksen + `darkSteel` | `0.02 m` | [`📐`/`❓`] |
| `radarMast` | Tiang radar & navigasi | Tiang miring + palang antena + 2 batang radar berputar + lampu tiang | Berdiri di atas atap anjungan (*compass deck*) | Putih + `darkSteel` | `0.01 m` | [`📐`/`❓`] |
| `lifeboat` | Sekoci penyelamat | 1 pasang sekoci oranye keselamatan di rangka *davit* sisi kiri-kanan (atau buritan) | Menempel lewat rangka *davit* kokoh ke dek sisi `superstructure` | Oranye keselamatan (`#e05a1f`) + putih | `0.015 m` | [`📐`/`❓`] |
| `deckCrane` | Crane dek 30t *(×4, Supramax/Handysize)* | Rumah pedestal silinder + menara putar + kabin kaca + boom `26 m` + kabel + *boom rest* | Pedestal tertanam di atas `mainDeck` di sela antar-palka; *boom rest* di dek dekat coaming | Kuning/putih crane + `darkSteel` | `0.015 m` | [`📐`] |
| `mooringGear` | Perlengkapan tambat dek | *Chock* / *fairlead* lubang tali di bibir lambung + *bollard* ganda + *winch* tambat haluan/buritan | Terpasang di `forecastleDeck` & dek buritan sejajar *socket* `chock_N` | `darkSteel` | `0.01 m` | [`📐`/`❓`] |
| `hullMarkings` | Marka lambung & Plimsoll | `canvasTexture` decal datar (`R-ART-01`): skala sarat (haluan/tengah/buritan), marka Plimsoll, nama kapal | Menempel datar (`polygonOffset`) pada sisi kiri & kanan `hullBody` | Decal datar putih | — | [`📐`] |

---

## 5. Palet Warna (Per Peran)

| Peran warna | Kode Hex | Dipakai pada bagian | Label asal |
|---|---|---|---|
| Lambung atas (pilihan) | `#1d3557` (Biru Navy, default) / `#22262b` (Hitam) / `#1f4e46` (Hijau Laut) | Lambung di atas garis air, pita cerobong | [`📐`/`❓`] |
| Lambung bawah air | `#8c2d24` (Merah Antifouling) | Lambung bawah garis air, *bulbous bow* | [`📐`] |
| Dek utama | `#4b6156` (Hijau-Abu Dek Kapal) | Dek utama, dek *forecastle*, atap anjungan | [`📐`/`❓`] |
| Tutup palka & *coaming* | `#7c3029` (Merah Oksida) / `#464c52` (Abu Baja) | Dinding *coaming* dan panel tutup palka | [`📐`/`❓`] |
| Rumah anjungan | `#eceff1` (Putih Kapal) | 5 tingkat akomodasi, sayap anjungan, tiang radar | [`📐`] |
| Crane & keselamatan | `#e3b21b` (Kuning Crane), `#e05a1f` (Oranye Sekoci) | 4 crane dek, sekoci, pelampung | [`📐`] |
| Biji-bijian palka | `#d4a84f` (Gandum) / `#e2b63b` (Jagung) | Tumpukan curah di dalam palka | [`📐`/`👤`] |

---

## 6. Parameter vs Konstanta vs Turunan (`R-PARAM-01`)

### Parameter
1. `shipClass` (`Kelas kapal`): `'Panamax'` *(default)* · `'Supramax'` · `'Handysize'` — alasan: varian nyata di `taksonomi.md` & `REF-003` [`📐`/`👤`].
2. `hullColor` (`Warna lambung`): `'Biru Navy'` *(default)* · `'Hitam'` · `'Hijau Laut'` — alasan: variasi armada di skenario pelabuhan [`❓`].
3. `grainType` (`Jenis biji-bijian`): `'Gandum'` *(default)* · `'Jagung'` — alasan: dua komoditas utama flow proyek (`curah-kering.md`) [`👤`].
4. `showSea` (`Tampilkan permukaan air`): `true` *(default)* / `false` — alasan: memudahkan QC visual lambung bawah air (*bulbous bow*, baling-baling, kemudi) sekaligus menampilkan garis air nyata saat demo [`❓`].

### Preset Siap Pakai (`presets`)
- **`Kamsarmax 82k DWT (Panamax · Penuh)`** *(default)*: `Panamax`, `Biru Navy`, `Gandum`, `cargoLevel = 0.85`, `hatchOpen = 0.35`.
- **`Kamsarmax 82k DWT (Panamax · Kosong/Ballast)`**: `Panamax`, `Biru Navy`, `Gandum`, `cargoLevel = 0.0`, `hatchOpen = 1.0`.
- **`Ultramax 63k DWT (Supramax · 4 Crane)`**: `Supramax`, `Hijau Laut`, `Jagung`, `cargoLevel = 0.75`, `hatchOpen = 1.0`.
- **`Handysize 38k DWT (Pelabuhan Dangkal)`**: `Handysize`, `Hitam`, `Gandum`, `cargoLevel = 0.60`, `hatchOpen = 0.80`.

### Konstanta & Turunan
- **Konstanta:** tinggi *coaming* `1,25 m`, tebal dinding lambung/coaming, sudut *angle of repose* biji `27°`, tinggi antar-lantai anjungan `2,85 m`, lebar sayap anjungan `0,92 × beam`.
- **Turunan:** `draft` (interpolasi linier dari `draftBallast` ke `draftLoaded` mengikuti `cargoLevel`!), `freeboard = depth - draft`, posisi `X` tiap palka & pedestal crane (dihitung otomatis merata dari zona palka sehingga nol tumpang tindih), panjang & lebar panel tutup palka.

---

## 7. *Joint* & Fondasi Gerak (`R-KIN-01`)

| ID Joint | Label Indonesia | Jenis | Sumbu & letak *pivot* | Batas `min .. max` | Kecepatan nyata | Label |
|---|---|---|---|---|---|---|
| `hatchOpen` | Buka tutup palka | `fn` | **Panamax:** angkat `+0,08 m` lalu geser melintang `±(hatchW/2 + 0,35 m)` di atas `hatchTrackway`. **Supramax/Handysize:** engsel ganda lipat `θ = 0..88°` & `-2θ` di ujung depan-belakang `hatchCoaming`. | `0 .. 1` (`0` = tutup rapat hujan, `1` = terbuka penuh) | `~2,5 menit` penuh (`~0,0067 /dtk`) | [`📐` REF-004] |
| `cargoLevel` | Isi muatan biji & sarat | `fn` | Mengatur elevasi tumpukan `grainCargoPile` di dalam semua palka sekaligus menggeser `Y` kapal dari `draftBallast` (`0`) ke `draftLoaded` (`1`) terhadap air `y = 0`. | `0 .. 1` (`0` = kosong/ballast, `1` = penuh) | Sesuai laju bongkar/muat (`300–2.000 TPH`) | [`📐`/`👤`] |
| `craneSlew` | Putar crane dek *(Supramax/Handysize)* | `rot` | Sumbu `Y` tepat di pusat puncak tiap `cranePedestal` (berputar ke arah dermaga `-Z` atau palka). | `-180° .. +180°` | `0,2–0,4 rpm` (`~1,8°/dtk`) | [`📐` REF-004] |
| `craneLuff` | Sudut lengan crane *(Supramax/Handysize)* | `rot` | Sumbu lokal di pangkal boom pada rumah crane (`15°` mendekati datar/parkir, `75°` terangkat tinggi). | `15° .. 75°` | `60–90 dtk` penuh (`~0,8°/dtk`) | [`📐` REF-004] |
| `rudderAngle` | Sudut daun kemudi | `rot` | Sumbu `Y` tepat pada poros kemudi di buritan bawah air (`-X`). | `-35° .. +35°` | `~2,3°/dtk` (standar SOLAS 35° ke 30° dalam 28 dtk) | [`📐`] |

- **Siklus `demo(t)` (`t = 0..1`):**
  1. `0,00–0,25`: Tutup palka membuka (`0 → 1`) dari kondisi tertutup hujan; (pada kelas ber-crane) boom crane terangkat (`20° → 58°`) dan berputar ke arah dermaga (`-Z`).
  2. `0,25–0,65`: Simulasi bongkar muatan — `cargoLevel` turun bertahap (`0,85 → 0,15`), tumpukan biji di palka menyusut dan lambung kapal terangkat naik perlahan di atas air (`y = 0`); crane berayun bolak-balik antara palka dan sisi dermaga `-Z`.
  3. `0,65–0,85`: Skenario hujan datang — crane kembali ke posisi parkir, lalu tutup palka menutup rapat (`1 → 0`).
  4. `0,85–1,00`: Muatan pulih halus ke posisi awal (`0,15 → 0,85`) agar loop mulus.

---

## 8. *Socket* (Titik Sambung — Selaras `model-domain.md`)

| Nama *socket* | Tipe | Posisi (relatif ukuran utama & elevasi dinamis `freeboard`) | Arah keluar | Pasangan (`model-domain.md`) |
|---|---|---|---|---|
| `hold_1` .. `hold_N` | `hatch_opening` | Pusat bibir atas tiap `hatchCoaming` (`y = freeboard + coamingH`) | `+Y` | `G` Grab, `U` Ship Unloader, `L` Shiploader |
| `portHullContact` | `hull_fender` | Tengah sisi kiri rata lambung (`x = 0, y = 1,8 m, z = -beam/2`) | `-Z` | `F` Fender (`panelFace`), `D` Dermaga |
| `chock_bow_1`, `chock_bow_2` | `mooring_line` | Bibir kiri `forecastleDeck` (`x ≈ +0,43·loa, z = -beam/2`) | `-Z` | `B` Bollard (`neck`), `D` Dermaga |
| `chock_stern_1`, `chock_stern_2` | `mooring_line` | Bibir kiri dek buritan (`x ≈ -0,44·loa, z = -beam/2`) | `-Z` | `B` Bollard (`neck`), `D` Dermaga |

---

## 9. Fitur Wajib & Rencana Audit QC Playwright (`R-PERF-01`, `R-COLL-02`, `R-MATE-02`)

- [ ] **Anggaran performa (`R-PERF-01`):** kelas *Besar* → target **≤ 80.000 segitiga** (batas `120.000`) dan **≤ 110 mesh** (batas `150`), memakai `mergeStaticByMaterial` dari `src/core/helpers.js` dan `InstancedMesh` untuk detail berulang.
- [ ] **Orientasi & skala (`R-SCALE-01`):** panjang total `X` tepat sesuai `loa` (`229 / 199,9 / 180 m`), lebar `Z` tepat `beam` (`32,26 / 28,40 m`), arah haluan `+X`, sisi datar dermaga `-Z`.
- [ ] **Sarat & apung dinamis:** pada `cargoLevel = 0`, `min.y` lunas = `-draftBallast`; pada `cargoLevel = 1`, `min.y` lunas = `-draftLoaded`.
- [ ] **Audit *pairwise* tutup palka (`R-COLL-02`):**
  - *Side-rolling* (Panamax): pada `hatchOpen = 0 / 0,5 / 1`, panel `0` tembus *coaming*, `0` tembus panel lawan, dan tetap berada di dalam batas lebar `±beam/2` (tidak menjorok ke dermaga!).
  - *Folding* (Supramax/Handysize): pada `hatchOpen = 0 / 0,5 / 1`, pasangan 2+2 panel melipat rapi tanpa menembus palka tetangga dan tanpa menembus pedestal `deckCrane`!
- [ ] **Audit *pairwise* crane dek (`R-COLL-02`):** pada `craneLuff = 15° / 45° / 75°` dan `craneSlew = 0° / -90° / +90°`, boom tidak menembus rumah crane, *coaming*, maupun rumah anjungan.
- [ ] **Uji keterhubungan ujung (`R-MATE-02`):** kaki rel `hatchTrackway`, pedestal `deckCrane`, rangka *davit* `lifeboat`, dasar `superstructure`, `funnel`, `radarMast`, dan ujung kabel crane menempel ke penopangnya dengan celah `≤ 0,08 m`.
- [ ] **Uji *winding* & deterministik (`R-DET-01`):** 0 *face* terbalik, 0 `Math.random()`/`Date.now()`, 0 error konsol/404 di viewer & galeri.

---

## 10. Asumsi Terbuka (`❓`) & Pertanyaan Kemungkinan

**Daftar asumsi yang perlu dikonfirmasi:**
- `❓` **Bentuk lambung prosedural:** memakai kurva stasiun halus koefisien balok `Cb ≈ 0,84` (bagian tengah sejajar rata untuk fender, haluan meruncing + *bulbous bow*, buritan *transom*), bukan gambar galangan *lines plan* paten tertentu.
- `❓` **Tampilan air default di viewer:** parameter `showSea = true` menampilkan bidang air di `y = 0` (pakai ulang `src/komponen/sea.js`) agar perubahan sarat kapal (*ballast* vs penuh) langsung terlihat jelas, dan bisa dimatikan lewat checkbox untuk memeriksa lunas, *bulbous bow*, kemudi, dan baling-baling.
- `❓` **Detail bukaan palka:** semua palka bergerak serempak lewat satu slider `hatchOpen` (pada fase adegan nanti tiap palka tetap bisa dikontrol individual lewat *sub-pivot* bernama).
- `❓` **Posisi sekoci:** dipasang 1 pasang sekoci oranye di rangka *davit* kiri-kanan rumah anjungan (umum pada kapal curah), atau bisa juga tipe *free-fall* di buritan.

**Pertanyaan kemungkinan untuk user:**
1. Apakah **4 preset kelas** (Kamsarmax/Panamax penuh, Kamsarmax ballast/kosong, Ultramax/Supramax 4 crane, Handysize 4 crane) sudah pas untuk Anda?
2. Untuk warna default **Kamsarmax/Panamax**, apakah **Biru Navy** (`#1d3557`) dengan lambung bawah merah antifouling & dek hijau-abu sudah cocok, atau Anda punya preferensi warna tertentu?
3. Apakah semua asumsi di atas oke untuk langsung kita bangun kode 3D-nya?

---

- **Persetujuan user untuk mulai bangun:** `[x] Disetujui (tanggal: 2026-12-08 — 4 warna lambung & 2 tipe sekoci)`
