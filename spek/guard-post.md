# Spesifikasi Aset: Pos Jaga & Pemeriksaan Pelabuhan (`guardPost`)

> **Status:** Disetujui (2026-12-19)  
> Disusun dari `REF-047` (`referensi/kartu/guard-post.md`). Aset tunggal berisi **5 variasi pos kecil pelabuhan** yang dapat dipilih lewat preset di Viewer maupun langsung ditaruh & diduplikat di berbagai titik lewat Mode Edit Pelabuhan (tidak diletakkan otomatis di `src/dunia/` sesuai arahan user). Semua ukuran dan keputusan berlabel (`📐`, `👤`, `❓`).

---

## 1. Identitas & Acuan

- **Kode aset (2 huruf):** `SP`
- **ID di kode:** `guardPost`
- **Label tampilan (ID):** `Pos Jaga & Pemeriksaan`
- **Kategori folder:** `src/assets/properti/guard-post/` (modular: `index.js`, `shared.js`, `booth-checkpoint.js`, `booth-traffic.js`, `booth-dock.js`)
- **Status detail (`R-DETAIL-01`):** **Hero ringan / Properti titik akses** — dilihat dari jarak dekat di tepi jalan, simpang, dermaga, jembatan timbang, dan area kantor [`👤`]
- **Kartu referensi:** `REF-047` (`referensi/kartu/guard-post.md`)
- **Model / acuan:** 5 tipologi pos jaga & pemeriksaan pelabuhan standar **ISPS Code** & kawasan industri (pos palang 1 lajur, pos lalu lintas oktagonal 360°, kabin jaga dermaga tahan cuaca laut, pos *tally/weighbridge* berkanopi lebar, dan kios pejalan kaki + *tripod turnstile*) [`📐`/`❓`]

---

## 2. Arah Depan & Ukuran Utama (Satu Sumber Kebenaran — `R-SCALE-01`)

- **Arah depan (+sumbu):** `+Z` = arah depan/jendela loket utama (menghadap jalan atau pengguna); `+Y` = atas; `+X` = kiri layar saat menghadap `+Z` (`R-COORD-01`). `y = 0` = permukaan jalan/trotoar/dermaga [`👤`].
- **Titik nol (`origin`):** pusat alas kabin utama pada permukaan `y = 0` [`👤`].

| Varian / Preset | ID `variant` | Ukuran Kabin (`X × Z × T`) | Alas / Podium (`y = 0`) | Jejak Total (`X × Z × T`) | Label |
|---|---|---|---|---|---|
| **Pos Pemeriksaan & Palang** *(default)* | `checkpointBooth` | `2,20 × 1,80 × 2,60 m` | Pulau beton `3,40 × 2,20 × 0,16 m` | `~4,10 × 4,85 × 2,86 m` *(incl. palang `3,40 m` ke `+Z`)* | `📐`/`❓` |
| **Pos Lalu Lintas 360°** | `trafficPost` | Oktagonal `Ø 1,84 m × 2,52 m` | Podium oktagonal `Ø 2,36 m × 0,32 m` + 2 tangga | `~2,36 × 2,85 × 3,18 m` *(incl. rotator atap)* | `📐`/`❓` |
| **Pos Jaga Dermaga (ISPS)** | `dockGuardPost` | `2,60 × 2,00 × 2,70 m` | Skid baja `2,70 × 2,10 × 0,12 m` + 4 *base plate* | `~3,05 × 2,95 × 2,96 m` *(incl. kanopi depan & AC)* | `📐`/`❓` |
| **Pos Loket Muatan / Timbang** | `tallyBooth` | `3,00 × 1,80 × 2,65 m` | Panggung beton `3,30 × 2,15 × 0,22 m` + 1 anak tangga | `~3,40 × 3,25 × 2,95 m` *(incl. kanopi `1,15 m` & bollard)* | `📐`/`❓` |
| **Pos Pejalan Kaki & Parkir** | `pedestrianPost` | `1,50 × 1,50 × 2,45 m` | Alas beton `1,70 × 1,70 × 0,12 m` | `~3,15 × 2,00 × 2,62 m` *(incl. turnstile & pagar di `+X`)* | `📐`/`❓` |

- **Dimensi ergonomi bersama (`📐`):** tinggi pintu ayun `2,00 × 0,80 m`, ambang jendela loket `0,98–1,05 m` dari lantai dalam, tinggi bukaan kaca `1,05–1,15 m`, tinggi meja dalam `0,75 m`, dudukan kursi `0,46 m`, lebar bersih jalur *turnstile* `0,58 m`.

---

## 3. Massa Utama, Proporsi Sub-Zona & Sudut Khas (`R-PROP-01`, `R-FORM-02`)

1. **Alas / Podium / Skid (`5–12%` tinggi total):** menapak penuh di `y = 0`, memberi batas fisik aman dari lalu lintas (pulau beton berpinggiran miring & lis kuning-hitam pada V1/V4, podium oktagonal bertangga pada V2, rangka *skid* I-beam galvanis pada V3, alas beton rendah pada V5) [`📐`].
2. **Dinding Bawah & Bukaan Kaca Berongga (`75–82%` tinggi total):**
   - Zona dinding bawah (`0..~1,0 m` dari lantai dalam): panel baja/komposit solid dengan lis/plint bawah.
   - Zona kaca (`~1,0..2,15 m`, `~45%` tinggi kabin): **lubang fisik nyata** di antara pilar sudut & ambang bawah/atas (`R-MESH-01`), berbingkai kusen gelap + jendela loket geser di depan (`+Z`). Pada V2, 8 sisi panel & kaca miring seragam **`4°` keluar ke atas** (`R-FORM-02`) untuk meredam silau lampu kendaraan.
   - Ruang dalam berongga: lantai anti-selip, meja loket, kursi kantor beroda/pedestal, monitor & panel sakelar, serta lampu plafon LED (`R-DETAIL-01`).
3. **Atap Overhang & Fasia Identitas (`10–14%` tinggi total):** lis fasia warna aksen + pelat papan nomor pos (`POS 01..09`), talang tepi, dan perlengkapan atap (atap datar overhang pada V1/V5, atap limas oktagonal `10°` + lampu rotator & 2 corong pengeras suara pada V2, atap miring `6°` + kanopi depan pada V3, kanopi lebar `1,15 m` bertopang 2 konsol baja miring pada V4) [`📐`/`❓`].
4. **Perangkat Titik Kontrol Khas:**
   - **V1:** kotak motor palang oranye di sisi `+X` pulau, lengan aluminium belang merah-putih `3,40 m` membentang ke `+Z` + tiang sandaran ujung (*tip support*), kotak pembaca kartu akses + 2 bollard kuning-hitam di sudut depan pulau [`📐`].
   - **V2:** 2 *horn speaker* menghadap `±X`, lampu rotator kuning di puncak atap, rambu rambu mini `STOP / PELAN` pada tiang podium [`❓`].
   - **V3:** unit AC outdoor di dinding belakang (`-Z`) duduk di atas 2 braket L baja, kotak APAR merah & *lifebuoy* cincin oranye dengan braket di sisi `+X`, papan `ISPS SECURITY LEVEL 1` di fasia depan [`📐`/`❓`].
   - **V4:** meja loket eksternal baja tahan karat + 2 braket penopang di bawah jendela depan, kotak lampu status merah-hijau di fasia kanopi, 2 bollard pelindung sudut depan, 2 monitor & kursi di dalam [`📐`/`❓`].
   - **V5:** unit *tripod turnstile* baja tahan karat di sisi `+X` (bodi trapezoid, pembaca kartu LED, 3 lengan pipa putar `120°`) + pagar pendek pengarah baja tahan karat membentuk koridor `0,60 m` + papan `AKSES STAF` [`📐`/`❓`].

---

## 4. Daftar Bagian, Penopang (*Tectonics*), Material & Bevel (`R-ORDER-01`: Bangunan & Infrastruktur)

| ID Kode (`camelCase`) | Label Indonesia | Bentuk dasar | Menempel / ditopang oleh (`R-MATE-01`) | Material | Bevel | Label |
|---|---|---|---|---|---|---|
| `basePlatform` / `skidFrame` | Alas Beton / Pulau / Skid Baja | `extrude` ujung bulat (V1/V4), oktagonal `cyl` `facets(8)` (V2), `ibeam` + pelat lantai + 4 *base plate* (V3), `rbox` (V5) | Duduk tepat di `y = 0` (+ anak tangga menapak `y = 0` di V2/V4) | `M.concrete`, `M.darkSteel`, lis kuning-hitam | `concrete` / `steel` | `📐` |
| `cornerPosts` / `lowerWall` / `upperHeader` | Rangka Pilar & Dinding Berongga | Pilar sudut terpisah + dinding bawah solid + balok ambang atas (membentuk bukaan fisik jendela & pintu, `R-MESH-01`); oktagonal miring `4°` via *loft* terindeks pada V2 | Menapak penuh pada permukaan atas `basePlatform` | `paintedPlate` putih-abu `#e4e7eb`, rangka `#2d333a` | `plate` | `📐`/`❓` |
| `roofCanopy` / `roofFascia` / `postSign` | Atap, Kanopi & Papan Nomor Pos | `rbox`/`extrude` miring + 2 konsol penopang `ibeam`/pipa miring (V4) + papan kanvas `POS 01..09` (`offset ≥ 0,018 m` anti *z-fighting*, `R-SURF-02`) | Bertumpu di puncak `cornerPosts` & `upperHeader` | `paintedPlate` aksen (`accentColor`), `#d8dde2`, decal kanvas | `plate` | `❓` |
| `windowFrame` / `windowGlass` / `slidingWindow` *(joint)* | Kusen, Kaca & Jendela Loket Geser | 4 batang kusen berlapis (`R-ART-01`) + kaca transparan (`noMerge`) + daun jendela geser pada rel aluminium atas-bawah | Menempel di tepi bukaan fisik dinding | `#2d333a`, kaca `#9ec4d8` (`opacity 0,38`) | `plate` | `📐` |
| `boothDoor` *(joint)* | Pintu Ayun Pos | Kusen 3 sisi + daun pintu panel + jendela atas kecil + gagang *lever* & engsel | Berengsel di pilar bukaan pintu di atas lantai dalam | `paintedPlate`, `#2d333a`, baja tahan karat | `plate` | `📐` |
| `boothInterior` | Interior Pos (Meja, Kursi, Monitor, Lampu) | Meja loket, kursi pedestal + sandaran, layar monitor + *keyboard*, kotak sakelar, lampu plafon LED | Menapak pada lantai dalam / menempel dinding dalam | kayu lapis `#b8966b`, `#2d333a`, `M.steel`, LED putih | `plate` | `❓` |
| `barrierGate` *(joint, V1)* / `cardReader` / `safetyBollard` | Palang 1 Lajur, Pembaca Kartu & Bollard | Kotak motor `rbox` + poros `cyl` + lengan belang merah-putih `3,40 m` + tiang sandaran ujung; tiang pembaca kartu; bollard `cyl` + tutup kubah `lathe` | Menapak pada `basePlatform` / `y = 0` (`tipSupport` di `y = 0`) | oranye `#d96b1c`, merah-putih, `M.safetyYel`, `M.darkSteel` | `plate` / `steel` | `📐` |
| `roofBeacon` *(joint, V2)* / `hornSpeaker` | Lampu Rotator & Pengeras Suara | Dudukan baut + rumah lensa kubah `lathe` kuning amber + reflektor putar; 2 corong `lathe` + braket U | Terbaut pada puncak atap limas V2 | amber `#f59e0b` (emisif `0,75`), `#d8dde2`, `M.darkSteel` | `steel` | `❓` |
| `acOutdoor` / `lifebuoySet` / `fireExtinguisher` *(V3)* | Unit AC Luar, Pelampung & APAR ISPS | Rumah AC berkisi kipas + 2 braket L; pelampung cincin `TorusGeometry` oranye-putih + braket dinding; kotak & tabung APAR `lathe` | Terpasang di dinding belakang (`-Z`) & samping (`+X`) V3 via braket fisik | `#dfe3e8`, oranye `#e85d1a`, merah `#c92a2a`, `M.darkSteel` | `plate` / `steel` | `📐`/`❓` |
| `outerCounter` / `statusLight` *(joint, V4)* | Meja Loket Luar & Lampu Status | Meja *stainless* menjorok `0,35 m` + 2 braket siku di bawah jendela; rumah lampu 2 lensa merah/hijau di fasia | Menempel ke dinding depan & fasia kanopi V4 | `M.steel`, `#2d333a`, emisif merah/hijau `0,75` | `plate` | `📐`/`❓` |
| `turnstileUnit` *(joint, V5)* / `guideRail` | Pintu Putar *Turnstile* & Pagar Pengarah | Bodi trapezoid *stainless* + lampu akses + hub putar 3 lengan pipa `120°`; pagar `pipeBetween` + *base plate* | Menapak di `y = 0` sisi `+X` V5 | baja tahan karat `#b8c0c8`, `#2d333a`, emisif | `steel` | `📐` |

---

## 5. Palet Warna & Kontras Material (`R-LOOK-01`)

| Peran warna | Kode Hex & *roughness* | Dipakai pada bagian | Label asal |
|---|---|---|---|
| Badan panel kabin | `#e4e7eb`, `r 0,52` (`paintedPlate`) | Dinding bawah, panel pintu, panel atap | `❓` |
| Aksen fasia (3 opsi) | Biru Maritim `#1e4d7b` / Abu `#4b5563` / Kuning `#d49e15`, `r 0,46` | Lis fasia atap, lis bawah kabin, tajuk papan pos | `❓` |
| Kusen & rangka gelap | `#2d333a`, `r 0,50` | Kusen jendela/pintu, pilar struktural, braket, rumah lampu | `📐` |
| Kaca jendela | `#9ec4d8`, `r 0,10`, `opacity 0,38` (`noMerge`) | Kaca tetap, kaca loket geser, kaca pintu | `📐` |
| Keselamatan & palang | Oranye `#d96b1c`, merah `#d62828`, putih `#f2f4f7`, kuning `#e2b21c`, lifebuoy `#e85d1a` | Motor & lengan palang, bollard, APAR, pelampung, lis pulau | `📐` |
| Beton & logam | Beton `#b5b2aa` (`r 0,90`), *stainless* `#b8c0c8` (`r 0,32`, `m 0,80`), kayu meja `#b8966b` (`r 0,68`) | Pulau/podium, *turnstile*, meja loket luar & dalam | `📐` |
| Lampu indikator WebGPU | Merah `#e63946` / Hijau `#22c55e` / Amber `#f59e0b`, `emissiveIntensity 0,75` | Lampu status, rotator, pembaca kartu (`R-LOOK-01` anti-pudar ACESFilmic) | `📐` |

---

## 6. Parameter vs Konstanta vs Turunan (`R-PARAM-01`)

- **Parameter:**
  - `variant` (`Tipe pos`): `checkpointBooth` *(default)* / `trafficPost` / `dockGuardPost` / `tallyBooth` / `pedestrianPost` — alasan: 5 variasi pos kecil sesuai permintaan user [`👤`]
  - `accentColor` (`Warna aksen`): `Biru Maritim` / `Abu Industri` / `Kuning K3` — alasan: membedakan zona/operator pelabuhan (selaras `GH`) [`❓`]
  - `postNumber` (`Nomor pos`): default `1`, rentang `1..9`, step `1` — alasan: pelabelan titik (`POS 01` .. `POS 09`) saat diletakkan di banyak lokasi pelabuhan [`❓`]
- **Konstanta:** ukuran kabin per varian (tabel §2), tinggi pintu `2,00 m`, panjang lengan palang V1 `3,40 m`, sudut kaca V2 `4°`, kemiringan atap V3 `6°`, lebar koridor *turnstile* V5 `0,58 m`.
- **Turunan:** tinggi lantai dalam (`baseHeight`), elevasi bukaan kaca & pintu (`floorY + sillH`), posisi engsel pintu, posisi papan nomor pos `POS 0N`, serta `focus` bounding box per varian.

---

## 7. *Joint* & Fondasi Gerak (`R-KIN-01`)

| ID Joint | Label Indonesia | Jenis | Sumbu & letak *pivot* | Batas `min .. max` | Kecepatan nyata | Label |
|---|---|---|---|---|---|---|
| `doorAngle` | Bukaan Pintu Pos | `rot` | Sumbu `Y`, tepat di kusen engsel pintu (buka ke luar agar tidak menabrak meja/kursi dalam) | `0 .. 95°` | manual | `📐` |
| `windowSlide` | Bukaan Jendela Loket | `pos` | Geser mendatar sepanjang rel kusen depan (`+X` lokal) | `0 .. 0,48 m` | manual | `📐` |
| `barrierAngle` | Palang / Pintu Putar | `rot` | V1: sumbu `X` di poros kotak motor (lengan naik tegak di bidang `Y–Z`); V5: sumbu rotor miring `38°` *tripod turnstile* | V1: `0 .. 86°` · V5: `0 .. 120°` *(V2–V4 diam)* | ±2,0 dtk (V1) / ±1,2 dtk (V5) | `📐` |
| `signalState` | Lampu Status / Rotator | `fn` | Emisif lampu merah↔hijau (V1/V3/V4/V5) atau putar reflektor rotator `0..360°` (V2) | `0 .. 1` | instan / 60 rpm | `📐` |

- **Urutan gerak `demo(t)` (`t = 0..1`, deterministik tanpa `Date.now`):**
  - **V1:** loket geser membuka (`0,05..0,18`) → lampu hijau & palang naik ke `86°` (`0,20..0,38`) → tahan terbuka (`0,38..0,58`) → palang turun & lampu merah (`0,58..0,75`) → loket menutup (`0,78..0,90`).
  - **V2:** reflektor rotator kuning berputar penuh 2 putaran (`t * 2`) + jendela loket & pintu membuka-menutup halus.
  - **V3:** jendela loket geser membuka-menutup (`0,10..0,60`), pintu servis membuka sesaat (`0,65..0,92`), lampu status aktif.
  - **V4:** jendela loket geser membuka (`0,08..0,22`) → lampu status hijau (`0,25..0,68`) → merah & loket menutup (`0,72..0,88`).
  - **V5:** lampu akses hijau (`0,15..0,65`) → *tripod turnstile* berputar `120°` (1 orang lewat, `0,22..0,52`) → kembali siaga + jendela loket buka-tutup.

---

## 8. *Socket* (Titik Sambung)

| Nama *socket* | Tipe | Posisi (relatif ukuran utama) | Arah keluar | Pasangannya (aset lain) |
|---|---|---|---|---|
| `groundOrigin` | `ground_anchor` | `(0, 0, 0)` | `+Y` | `D` Dermaga / `SW` Trotoar / permukaan jalan Dunia |
| `serviceFront` | `access_front` | `(0, 0, frontClearZ)` *(tepi depan loket/lajur)* | `+Z` | Lajur jalan kendaraan (`T`/`PV`) atau jalur pejalan kaki |

---

## 9. Target Performa & Fitur Wajib untuk QC (`R-PERF-01`, `R-COLL-02`, `R-LOOK-01`)

- **Anggaran target per varian:** `6.000 – 25.000` segitiga, `≤ 45` mesh setelah `mergeStaticByMaterial` (bagian ber-joint & kaca tetap terpisah per `R-PART-01`).
- **Daftar cek QC:**
  - [ ] Seluruh 5 varian menapak tepat di `y = 0` (`|minY| ≤ 0,005 m`, `box3` cepat vs presisi `≤ 0,02 m`, `R-SCALE-01`).
  - [ ] `0` peringatan melayang/lengan lepas (`maxAnchorGap ≤ 0,08 m`, `R-MATE-02`): AC berbraket, kanopi V4 berkonsol, lifebuoy & APAR menempel dinding, *tip support* palang menapak `y = 0`.
  - [ ] Semua kabin berongga nyata dengan interior (meja, kursi, monitor) terlihat melalui kaca (`R-MESH-01`, `R-DETAIL-01`).
  - [ ] V1: lengan palang (`0..86°`) naik-turun bersih tanpa menabrak fasia kanopi, kabin, atau tiang sandaran (`R-COLL-02`).
  - [ ] Semua pintu ayun (`0..95°`) membuka ke luar bebas tabrakan dengan pilar, meja dalam, bollard, AC, maupun pagar *turnstile* (`R-COLL-02`).
  - [ ] V2 oktagonal: semua 8 sisi miring `4°` *outward-wound* (`signedVolume > 0`, `0` sisi terbalik, `R-MESH-02`, `R-FORM-02`).
  - [ ] Semua papan teks (`POS 01..09`, `ISPS SECURITY`, `AKSES STAF`) lulus cek offset koplanar (`≥ 1,8 cm`, `R-SURF-02`) dan tidak terbalik cermin (`R-MESH-02`).
  - [ ] Lulus `node tools/qc/qc.mjs faceting sp` (`0` Major), `box3 sp`, dan skrip QC khusus `tools/qc/aset/guard-post.mjs` pada seluruh 5 preset.

---

## 10. Asumsi Terbuka (`❓`) & Pertanyaan Kemungkinan

**Daftar asumsi yang perlu dikonfirmasi:**
- `❓` Warna aksen default Biru Maritim (`#1e4d7b`) dengan opsi Abu Industri & Kuning K3, selaras `GH` Gerbang Terminal.
- `❓` Pelabelan papan nomor memakai format generik `POS 01` .. `POS 09` (bisa diganti lewat parameter `postNumber`).
- `❓` Pada V1 (*Pos Pemeriksaan & Palang*), lengan palang panjang `3,40 m` (cukup menutup 1 lajur jalan internal pelabuhan `3,5–4,0 m`) dipasang di sisi `+X` pulau dan membentang ke arah depan (`+Z`).
- `❓` Semua pintu pos membuka ke arah **luar** (sisi belakang `-Z` atau samping kanan `-X`) agar ruang interior sempit tetap lega untuk meja & kursi petugas.

**Pertanyaan kemungkinan untuk user:**
1. Apakah ukuran, 5 variasi, dan parameter **`Nomor pos` (`POS 01..09`)** serta **`Warna aksen`** sudah pas?
2. Untuk V1 (*Pos Pemeriksaan & Palang*), apakah panjang palang `3,40 m` (untuk 1 lajur mobil/truk ringan) sudah cukup, atau ingin lebih panjang (mis. `4,00 m`)?

---

- **Persetujuan user untuk mulai bangun:** `[x] Disetujui (tanggal: 2026-12-19)`
