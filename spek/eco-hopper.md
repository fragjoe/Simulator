# Spesifikasi Aset: Eco-Hopper Anti-Debu (`ecoHopper`)

> **Status:** Disetujui & selesai dibangun — menunggu QC visual user  
> **Instruksi:** Disusun dari `REF-001` & `REF-002` (datasheet SAMSON Eco Hopper / AUMUND Group & standar *telescopic loading spout*). Semua angka dan keputusan berlabel (`📷`, `📐`, `👤`, `❓`). **Belum mulai menulis kode sampai user menyetujui.**

---

## 1. Identitas & Acuan

- **Kode aset (1 huruf):** `H`
- **ID di kode:** `ecoHopper`
- **Label tampilan (ID):** `Eco-hopper anti-debu`
- **Kategori folder:** `src/assets/alat/eco-hopper/`
- **Kartu referensi:** `REF-001`, `REF-002`
- **Model / merek acuan:** **SAMSON Eco Hopper (AUMUND Group) — seri modular `EH 6`, `EH 7.5`, `EH 9`** [`📐`]

---

## 2. Arah Depan & Ukuran Utama (Satu Sumber Kebenaran — `R-SCALE-01`)

- **Konvensi sumbu (selaras `quay` & `model-domain.md` [`👤`]):**
  - **`+X` / `-X`:** sepanjang bibir dermaga — arah gerak geser *hopper* (rel/roda) sekaligus **arah lintasan truk** menembus kolong (*drive-through*).
  - **`+Z`:** menghadap sisi laut (kapal / *grab crane*).
  - **`-Z`:** menghadap sisi darat (sisi pemasangan tangga akses & kabin operator agar aman dari ayunan *grab* [`❓`]).
  - **`+Y`:** ke atas; **`y = 0`** tepat pada permukaan lantai dermaga / permukaan atas rel.
- **Ukuran utama preset default (`SAMSON EH 7.5 — Ban · Truk`):**
  - **Lebar bukaan leher corong (`mouthWidth`):** `7,5 m × 7,5 m` [`📐` SAMSON EH 7.5]
  - **Lebar bibir tudung angin atas (`shroudTop`):** `mouthWidth + 0,7 m` = **`8,2 m × 8,2 m`** [`📐` REF-001]
  - **Tapak portal kaki (`baseSpanX × baseSpanZ`):** `mouthWidth + 0,5 m` = **`8,0 m × 8,0 m`** (ruang bebas lorong truk antar-kolom di sumbu `Z` ≈ **`6,4 m`** — jauh di atas syarat minimum `3,5–5,0 m`) [`📐` REF-002 / `❓`]
  - **Tinggi bebas kolong truk (`truckClearance`):** **`4,5 m`** dari lantai `y = 0` sampai dasar ujung belalai terlipat [`📐` 4,0–4,5 m REF-002]
  - **Tinggi total (`totalHeight`, turunan otomatis dari susunan vertikal):**
    - `y = 0,00 .. 0,85 m`: rangka bawah (*chassis* / *bogie* ban atau rel) [`❓`]
    - `y = 0,00 .. 4,50 m`: ruang bebas kolong truk (`truckClearance`) [`📐`]
    - `y = 4,50 .. 6,30 m`: unit buang (*telescopic spout* terlipat `1,30 m` + kotak katup *clamshell* `0,50 m`) [`📐`/`❓`]
    - `y = 6,30 .. 10,17 m`: badan kerucut corong bawah (sudut lereng `50°` dari mulut buang `1,0 m` ke leher `7,5 m`) [`📐` sudut 50° EH 7.5]
    - `y = 10,17 .. 11,77 m`: seksi tengah *Flex-Flap* + modul filter *baghouse* (tinggi `1,60 m`) [`📐`/`❓`]
    - `y = 11,77 .. 13,97 m`: tudung angin atas (*top inlet shroud*, tinggi `2,20 m`) [`📐`/`❓`]
    - **Total tinggi default (`EH 7.5`):** **`≈ 14,0 m`** (`EH 6 ≈ 12,8 m`, `EH 9 ≈ 15,2 m` — berada dalam rentang realistis `10–16 m` standar SAMSON [`📐`]).
- **Titik nol (`origin`):** tepat di pusat tapak portal pada permukaan lantai dermaga (`x = 0, y = 0, z = 0`) [`👤`].

---

## 3. Massa Utama & Proporsi (T3)

1. **Rangka kaki portal & sistem mobilitas** (`y = 0 .. 5,4 m`, ~38% tinggi) — 4 tiang baja H/kotak tebal dengan pengaku diagonal (*gusset/bracing*), balok portal atas lorong truk, dan 2 balok roda (*bogie*) sejajar sumbu `X` di sisi `+Z` dan `-Z` [`📐`].
2. **Kerucut corong penampung** (`y = 6,3 .. 10,2 m`, ~28% tinggi) — piramida terpancung segi empat sudut `50°` dengan tulang pengaku rusuk (*stiffener ribs*) di permukaan luar [`📐`].
3. **Seksi *Flex-Flap* & 3 rumah filter *baghouse*** (`y = 10,2 .. 11,8 m`, ~12% tinggi) — cincin baja persegi dengan balok tekan + deretan sirip karet di dalam, serta 3 kotak filter debu *reverse-jet* menonjol di sisi `-X`, `+X`, dan `-Z` lengkap dengan manifold udara tekan & cerobong keluar udara bersih [`📐`].
4. **Tudung angin atas (*top shroud*) & kisi pelindung** (`y = 11,8 .. 14,0 m`, ~16% tinggi) — dinding melebar keluar menahan angin laut, dilengkapi kisi baja (*impact grill*) di bagian dalam mulut [`📐`].
5. **Unit buang bawah & akses samping** — kotak katup *clamshell* + belalai teleskopik (atau corong *conveyor*) menggantung di dasar kerucut; platform keliling berpagar, tangga miring, dan kabin operator menempel di sisi darat (`-Z`) [`📐`/`❓`].

---

## 4. Daftar Bagian, Penopang (*Tectonics*), Material & Bevel

| ID Kode (`camelCase`) | Label Indonesia | Bentuk dasar | Menempel / ditopang oleh (`R-MATE-01`) | Material | Bevel | Label |
|---|---|---|---|---|---|---|
| `undercarriage` | Rangka bawah & roda | `rbox` + `cyl` (ban karet 8 roda / 4 roda rel + bumper + rantai badai / *base plate* baut) | Duduk tepat di `y = 0`, menopang 4 kaki portal | `darkSteel`, `rubber`, `steel` | `0.015–0.02 m` | [`📐`/`❓`] |
| `portalColumns` | 4 tiang portal | `rbox` + pelat kaki (*base plate*) + siku pengaku (*gusset*) | Duduk di atas balok `undercarriage` | Cat utama (`paint`) | `0.015 m` | [`📐`/`❓`] |
| `portalBeams` | Balok portal & pengaku | `rbox` balok melintang & pengaku diagonal di sisi `+Z`/`-Z` (lorong `X` tetap terbuka) | Mengikat 4 `portalColumns` membentuk kerangka kaku | Cat utama + `darkSteel` | `0.015 m` | [`📐`/`❓`] |
| `hopperCone` | Badan kerucut corong | Geometri piramida terpancung tertutup + dinding dalam (`watertight`) + rusuk pengaku luar | Bertumpu pada cincin balok `portalBeams` (`y = 6,3 m` s.d. `10,17 m`) | Cat utama + `interior` / `steel` dalam | `0.015 m` | [`📐`] |
| `flexFlapFrame` | Rangka baja Flex-Flap | Deretan balok baja tekan melintang + dudukan engsel | Terpasang di dinding dalam leher `hopperCone` (`y = 10,25 m`) | `darkSteel` | `0.01 m` | [`📐`] |
| `flexFlapLeaf` | Sirip karet Flex-Flap *(joint)* | Strip panel karet vertikal/miring berengsel | Bergantung di sepanjang `flexFlapFrame` | `rubber` | `0.01 m` | [`📐`] |
| `baghouseFilter` | Unit filter debu *baghouse* (×3) | Kotak filter + pintu servis berlapis (`R-ART-01`) + tabung *pulse-jet* + cerobong atas | Ditopang konsol siku (*bracket*) pada 3 sisi (`-X`, `+X`, `-Z`) seksi tengah | Cat utama / `steel` + `darkSteel` | `0.015 m` | [`📐`/`❓`] |
| `topShroud` | Tudung angin atas | 4 pelat miring melebar + bibir penguat atas + penyangga sudut | Menyambung langsung di atas leher seksi tengah (`y = 11,77 m`) | Cat utama | `0.015 m` | [`📐`] |
| `impactGrill` | Kisi pelindung benturan grab | Kisi batang baja silang di dalam mulut | Bertumpu pada dudukan bibir dalam `topShroud` (`y = 11,85 m`) | `darkSteel` | `0.01 m` | [`📐`] |
| `dischargeBox` | Kotak leher & katup *clamshell* *(joint)* | Kotak flens + 2 daun katup lengkung berengsel + silinder hidrolik kecil | Dibaut ke flens bawah `hopperCone` (`y = 5,80 .. 6,30 m`) | `darkSteel` | `0.01 m` | [`📐`] |
| `telescopicSpout` | Belalai teleskopik *(joint)* | 6 cincin kerucut/akordeon bertingkat + rok penyegel karet bawah + 2 winch sisi | Menggantung dari bawah `dischargeBox` (`y = 4,50 .. 5,80 m`, turun hingga `2,70 m`) | `darkSteel` + `rubber` | `0.01 m` | [`📐`] |
| `conveyorChute` | Corong buang *conveyor* *(opsi mode conveyor)* | Corong transisi tertutup dengan rok karet | Menggantung dari bawah `dischargeBox` menuju elevasi *conveyor* dermaga (`y = 1,2 m` [`❓`]) | `darkSteel` + `rubber` | `0.01 m` | [`📐`/`❓`] |
| `servicePlatform` | Platform perawatan & pagar | Lantai kisi (*grating*) + tiang pagar 1,1 m + 2 rel + *kickplate* | Mengelilingi seksi filter (`y = 10,17 m`), ditopang konsol baja ke rangka utama | `darkSteel` + `safetyYel` | `0.01 m` | [`📐`] |
| `accessStair` | Tangga akses miring | Tangga miring dua tingkat + bordes + pegangan tangan (atau tangga vertikal pakai `createLadder`) | Menghubungkan lantai dermaga sisi `-Z` ke kabin & `servicePlatform` | `darkSteel` + `safetyYel` | `0.01 m` | [`📐`/`❓`] |
| `operatorCabin` | Kabin operator *(opsional)* | Kotak baja + bukaan jendela berkusen berlapis (`R-ART-01`) + kaca + unit AC kecil | Ditopang konsol baja kokoh di sudut sisi darat (`-Z`, elevasi `y = 5,4 m`) agar melihat kolong & truk | Cat utama + kaca + `darkSteel` | `0.015 m` | [`📐`/`❓`] |
| `trafficLight` | Lampu lalu lintas truk *(joint)* | Tiang bracket + kotak lampu merah/hijau dengan tudung silau | Menempel di kedua sisi tiang gerbang masuk/keluar truk (`+X` dan `-X`, `y = 4,2 m`) | `darkSteel` + lampu emisif merah/hijau | `0.01 m` | [`📐`] |

---

## 5. Palet Warna (Per Peran)

| Peran warna | Kode Hex | Dipakai pada bagian | Label asal |
|---|---|---|---|
| Badan utama (pilihan default) | `#1f5fa8` (Biru Industri) / `#e3b21b` (Kuning) / `#e07a1f` (Oranye) | Tiang portal, kerucut corong, tudung atas, bodi filter, kabin | [`📐` REF-001] |
| Rangka & mekanis gelap | `#34373b` (`M.darkSteel`) | Rangka roda/rel, kisi benturan, katup *clamshell*, tangga, pipa filter | [`📐`/`❓`] |
| Karet & penyegel | `#1c1c1e` (`M.rubber`) | Sirip *Flex-Flap*, ban karet, bumper rel, rok penyegel *telescopic spout* | [`📐`] |
| Aksen keselamatan | `#f2b705` (`M.safetyYel`) | Pagar pengaman (*handrail*), tepi tangga, garis peringatan gerbang kolong | [`📐`] |
| Baja terang / aksen | `#b9bec4` (`M.steel`) | Baut flens, batang hidrolik, pelat tapak, rel pemandu | [`❓`] |

---

## 6. Parameter vs Konstanta vs Turunan (`R-PARAM-01`)

### Parameter (hanya varian nyata dari referensi & kebutuhan skenario)
1. **`sizeClass`** (`Kelas ukuran`): `'EH 6'` | `'EH 7.5'` *(default)* | `'EH 9'` — alasan: 3 ukuran seri modular nyata SAMSON menyesuaikan ukuran *grab* (tongkang s.d. Panamax) [`📐`].
2. **`mobility`** (`Sistem kaki`): `'tyre'` *(default, ban karet)* | `'rail'` *(roda rel dermaga)* | `'static'` *(statis baut beton)* — alasan: 3 varian mobilitas nyata di brosur SAMSON [`📐`].
3. **`dischargeMode`** (`Mode buang`): `'truck'` *(default, belalai teleskopik ke truk)* | `'conveyor'` *(corong tertutup ke conveyor dermaga)* — alasan: dua alur skenario bongkar di `model-domain.md` [`📐`/`👤`].
4. **`color`** (`Warna cat`): `'Biru'` (`#1f5fa8`, default) | `'Kuning'` (`#e3b21b`) | `'Oranye'` (`#e07a1f`) — alasan: variasi cat terminal pelabuhan [`📐`].
5. **`operatorCabin`** (`Kabin operator`): `true` *(default)* | `false` — alasan: fitur opsional nyata di datasheet (beberapa hopper memakai *remote pendant* tanpa kabin) [`📐`].
6. **`cargoType`** (`Jenis biji`): `'Gandum'` *(default)* | `'Jagung'` — warna dan ukuran butir aliran `spoutGrainPour` (Ø 0,66 m di dalam belalai, hanya mode truk, §202) [`📐`].

### Preset Nyata (`📐`)
- **`SAMSON EH 7.5 (Ban · Truk)`** *(default)*: `EH 7.5`, `tyre`, `truck`, Biru, kabin aktif.
- **`SAMSON EH 7.5 (Rel · Conveyor)`**: `EH 7.5`, `rail`, `conveyor`, Biru, kabin aktif.
- **`SAMSON EH 6 (Kecil · Tongkang)`**: `EH 6`, `tyre`, `truck`, Kuning, tanpa kabin.
- **`SAMSON EH 9 (Besar · Panamax)`**: `EH 9`, `rail`, `conveyor`, Oranye, kabin aktif.

### Konstanta
- Sudut lereng kerucut corong = `50°` [`📐`], tinggi bebas kolong truk = `4,5 m` [`📐`], lubang buang bawah = `1,0 × 1,0 m` [`📐`], tinggi pagar pengaman = `1,1 m` [`📐`], tebal bevel dasar `BEVEL = 0.01 m` [`👤`].

### Turunan (dihitung otomatis dari `sizeClass` & konstanta)
- `mouthWidth`: `6,0 m` (`EH 6`), `7,5 m` (`EH 7.5`), `9,0 m` (`EH 9`).
- `shroudTopWidth = mouthWidth + 0,7 m`.
- `portalSpan = mouthWidth + 0,5 m` (minimum `6,5 m` agar lorong truk tetap ≥ `4,9 m` bersih!).
- `coneHeight = ((mouthWidth - 1,0) / 2) × tan(50°)` (`EH 6: 2,98 m`, `EH 7.5: 3,87 m`, `EH 9: 4,77 m`).
- `totalHeight` dan posisi `Y` setiap lapisan dihitung kumulatif dari `y = 0` ke atas.

---

## 7. *Joint* & Fondasi Gerak (`R-KIN-01`)

| ID Joint | Label Indonesia | Jenis | Sumbu & letak *pivot* | Batas `min .. max` | Kecepatan nyata | Label |
|---|---|---|---|---|---|---|
| `flexFlap` | Bukaan sirip Flex-Flap | `rot` | Sumbu `X` di tepi atas setiap strip karet pada balok baja (`y = flexY`) | `0° .. 55°` *(0° = tertutup rapat, 55° = terbuka ke bawah)* | Reaksi cepat ~`110°/detik` (gravitasi/tekanan udara) | [`📐`/`❓`] |
| `dischargeGate` | Bukaan katup buang | `rot` | Sumbu `X` pada 2 poros engsel kiri-kanan katup *clamshell* (berlawanan arah) | `0° .. 45°` *(0° = rapat, 45° = buka penuh)* | ~`30°/detik` (hidrolik) | [`📐`/`❓`] |
| `spoutExtend` | Turun belalai teleskopik | `fn` | Memanjang ke `-Y` dari dasar `dischargeBox`; 6 segmen akordeon ikut merenggang merata | `0 .. 1,8 m` *(0 m = terlipat di `y=4,5 m`, 1,8 m = turun ke `y=2,7 m`)* | `1,0–2,5 m/menit` (~`0,03 m/detik`, dipercepat di demo) | [`📐`] |
| `travel` | Geser sepanjang dermaga | `fn` | Translasi seluruh aset di sumbu `X` + rotasi semua roda sinkron `θ = -x / r` | `-5 .. +5 m` *(0 saat mode statis)* | ~`0,3–0,5 m/detik` | [`📐`/`❓`] |
| `trafficLight` | Lampu isyarat truk | `fn` | Mengubah warna emisif lampu merah (`0`) vs hijau (`1`) | `0 .. 1` *(0 = merah tahan, 1 = hijau jalan)* | Instan (sakelar) | [`📐`] |

- **Urutan gerak `demo(t)` (`t = 0..1`):**
  - `t = 0,00 .. 0,10`: Lampu **hijau** (truk selesai/masuk), belalai terlipat (`0 m`), katup tutup (`0°`), *Flex-Flap* tutup (`0°`).
  - `t = 0,10 .. 0,25`: Curahan *grab* masuk dari atas → `flexFlap` terdorong membuka cepat ke `50°`, lalu menutup kembali ke `0°` (menahan kepulan debu).
  - `t = 0,25 .. 0,40`: Lampu berubah **merah** → `spoutExtend` turun mulus dari `0 m` ke `1,6 m` menyegel bak truk.
  - `t = 0,40 .. 0,70`: `dischargeGate` membuka ke `42°` (biji mengalir ke truk), lalu menutup kembali ke `0°`.
  - `t = 0,70 .. 0,85`: `spoutExtend` naik terlipat kembali ke `0 m` (aman di `y = 4,5 m`).
  - `t = 0,85 .. 1,00`: Lampu berubah **hijau** → jeda siap untuk truk/siklus berikutnya.

---

## 8. *Socket* (Titik Sambung — Selaras `pengetahuan/model-domain.md`)

| Nama *socket* | Tipe *socket* | Posisi (relatif ukuran utama) | Arah keluar | Pasangannya (aset lain) |
|---|---|---|---|---|
| `intakeMouth` | `grain_intake` | `(0, totalHeight, 0)` | `+Y` | `G` Grab Crane (`grabMouth`) |
| `dischargeChute` | `grain_drop` | `(0, spoutTipY, 0)` *(dinamis mengikuti `spoutExtend`!)* atau `(0, 1.2, 0)` saat mode *conveyor* | `-Y` | `T` Truk Curah (`cargoBedIn`) atau `V` Conveyor (`feedIn`) |
| `underBay` | `truck_lane` | `(0, 0, 0)` | `+X` | `T` Truk Curah (`wheelCenter`) |
| `railContactSea` | `rail_track` | `(0, 0, +portalSpan/2)` | `-Y` | `D` Dermaga (`seaRail`) |
| `railContactLand` | `rail_track` | `(0, 0, -portalSpan/2)` | `-Y` | `D` Dermaga (`landRail`) |

---

## 9. Fitur Wajib untuk QC (T3 & T4)

- [ ] **Siluet langsung dikenali** sebagai *eco-hopper* pelabuhan (tudung lebar + corong mengerucut + 3 kotak filter menonjol + kaki portal kolong truk).
- [ ] **Sistem *Flex-Flap* terlihat jelas** saat dilihat dari atas/sudut ¾ tinggi dan sirip karet berputar rapi di engselnya tanpa menembus dinding corong pada pose `0°`, `27°`, dan `55°`.
- [ ] **Ruang kolong truk bersih** (`y = 0 .. 4,5 m`, lebar bersih ≥ `4,9 m` sepanjang sumbu `X`) tanpa pengaku diagonal menghalangi jalur lintasan truk.
- [ ] **Belalai teleskopik & katup *clamshell*** bergerak tanpa saling tembus pada pose `min`, `tengah`, dan `maks`; posisi *socket* `dischargeChute` ikut turun bersama ujung belalai.
- [ ] **Semua komponen bertumpu secara fisik (`R-MATE-01`):** kotak filter punya konsol penyangga, platform punya siku penopang, kabin punya konsol baja, roda menyentuh tepat `y = 0` (toleransi ≤ 1 cm).
- [ ] **Anggaran performa (`R-PERF-01`):** masuk kelas aset sedang (≤ 50.000 segitiga, ≤ 100 mesh).

---

## 10. Asumsi Terbuka (`❓`) & Pertanyaan Kemungkinan

**Daftar asumsi yang perlu dikonfirmasi:**
- `❓` **Posisi kabin & tangga akses:** ditaruh di sisi darat (`-Z`) agar tidak terganggu ayunan *grab crane* dari sisi laut (`+Z`), sedangkan 3 kotak filter *baghouse* dipasang di sisi `-X`, `+X`, dan `-Z` (sisi `+Z` menghadap laut dibiarkan bersih dari tonjolan kotak filter).
- `❓` **Arah lintasan truk:** sejajar bibir dermaga (sumbu `X`), sehingga kaki portal berjejer di sisi `+Z` dan `-Z` dan dapat memakai rel dermaga yang sama saat mode `rail`.
- `❓` **Mode *conveyor*:** saat `dischargeMode = 'conveyor'`, belalai teleskopik diganti corong transisi tertutup turun sampai `y = 1,2 m` (perkiraan ketinggian *belt conveyor* dermaga).
- `❓` **Tinggi total default `14,0 m` (EH 7.5):** cukup ideal untuk truk curah + *grab crane*; tidak dibuat ekstrem 22 m agar proporsi tetap enak dilihat bersama dermaga & truk di kamera edukasi.

**Pertanyaan kemungkinan untuk user:**
1. **Pilihan aset pertama:** apakah Anda setuju kita mulai dari **`H` Eco-Hopper** dengan spesifikasi di atas (acuan SAMSON EH 7.5)?
2. **Warna default & varian:** apakah warna default **Biru Industri** (dengan pilihan Kuning dan Oranye di menu) sudah cocok, atau Anda lebih suka **Kuning / Oranye** sebagai tampilan default agar mencolok di video edukasi?
3. **Bentuk corong:** SAMSON punya varian corong **persegi/piramida** dan **silinder/kerucut bulat**. Untuk gaya *toy-realistis* sekaligus memudahkan pemasangan 3 kotak filter & *Flex-Flap* datar, draf ini memilih **persegi/piramida** (seperti foto-foto *eco-hopper* pelabuhan paling umum). Apakah Anda setuju, atau mau bentuk bulat?
4. **Ada foto referensi pribadi (`📷`)** atau catatan lapangan dari pengalaman Anda (`👤`) tentang detail tertentu di *eco-hopper* yang ingin ditambahkan sebelum kita mulai menulis kodenya?

---

- **Persetujuan user untuk mulai bangun:** `[x] Disetujui (tanggal: 2026-12-08)` — QC teknis agen: **LULUS SEMENTARA** (`29,9k` segitiga / `50k`, `92` mesh / `100`, 0 error, 0 tembus; menunggu QC visual user).
