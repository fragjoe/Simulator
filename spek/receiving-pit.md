# Spesifikasi Aset: Pit Terima Truk Curah (*Drive-Over Receiving Pit*) (`receivingPit`)

> **Status:** Draf — siap review & pembangunan  
> Disusun dari `REF-026` (standar *drive-over grain receiving pit* komersial GSI / Sukup / Brock `📐`) dan diselaraskan dengan aset `T` Truk Curah (`spek/bulk-truck.md`), `W` Jembatan Timbang (`spek/weighbridge.md`), serta elevasi masuk `E` Bucket Elevator (`bootIn = 1,20 m`) & `V` Conveyor Tertutup (`feedIn = 1,20 m`). Semua angka dan keputusan berlabel (`📐`, `👤`, `❓`).

---

## 1. Identitas & Acuan

- **Kode aset:** `RP` · **ID di kode:** `receivingPit` · **Label tampilan:** `Pit terima truk curah`
- **Kategori folder:** `src/assets/angkut/receiving-pit/` (modular: `index.js`, `pit.js`, `canopy.js`, `takeaway.js`)
- **Status detail (`R-DETAIL-01`):** **Hero ringan** — titik bongkar langsung truk curah `T` menuju jalur silo `E`/`V` [`❓`]
- **Kartu referensi:** `REF-026` (`referensi/kartu/receiving-pit.md`)
- **Model acuan:** *flush drive-over grain receiving pit* komersial (kisi baja tahan beban gandar `20–25 t`, corong bunker bawah tanah kemiringan `48°`, konveyor penarik *drag/belt* miring keluar ke sisi silo, serta kanopi *drive-through* anti-hujan ber-kap aspirasi debu) [`📐`]

## 2. Arah Depan & Ukuran Utama (`R-SCALE-01`)

- **Sumbu:** `+X` = arah truk melaju melintasi pit (selaras `T` & `W`); `+Y` atas; `-Z` = sisi darat/silo tempat konveyor penarik keluar (selaras `model-domain.md`); `+Z` = sisi kontrol & akses operator. `y = 0` = permukaan lantai apron/jalan [`👤`].
- **Titik nol (`origin`):** pusat lubang kisi terima pada permukaan jalan `(0, 0, 0)` [`👤`].

| Ukuran utama / Preset | **Standar + Kanopi** *(default)* | **Terbuka (Tanpa Kanopi)** | **Ringkas 4,2 m** | Label |
|---|---|---|---|---|
| Panjang pelat apron (`apronLength`, X) | `18,00 m` | `18,00 m` | `12,00 m` | `📐` muat `T` `16,5 m` / `9,0 m` |
| Lebar jalur bersih (`laneWidth`, Z) | `4,40 m` | `4,40 m` | `4,40 m` | `📐` truk `2,50 m` (+0,95 m/sisi) |
| Ukuran kisi lubang (`grateLength × grateWidth`) | `8,40 × 3,00 m` | `8,40 × 3,00 m` | `4,20 × 3,00 m` | `📐` 2 corong trailer / 1 bak |
| Kedalaman corong bunker (`pitDepth`) | `2,80 m` | `2,80 m` | `2,20 m` | `📐` kemiringan dinding `48°` |
| Lebar & tinggi bebas kanopi | `6,20 m` / `5,40 m` | — (tanpa kanopi) | `6,20 m` / `5,40 m` | `📐` lega truk `3,52 m` |
| Tinggi puncak atap kanopi (`canopyPeakY`) | `6,40 m` | — | `6,40 m` | `📐` atap pelana `15°` |
| Elevasi ujung keluar konveyor (`conveyorOut`) | `y = 1,20 m` (`z = -8,50 m`) | `y = 1,20 m` (`z = -8,50 m`) | `y = 1,20 m` (`z = -7,60 m`) | `📐` selaras `E.bootIn` & `V.feedIn` |

**Kecocokan dengan truk `T`:** trailer hopper `16,50 m` (2 corong berjarak ±4,2 m) dan truk bak 6×4 `9,00 m` muat penuh di atas apron `18,0 m`; kedua corong trailer jatuh tepat di dalam bentang kisi `8,40 m` tanpa perlu maju-mundur. ✅ [`📐` dihitung]

## 3. Massa Utama, Proporsi Sub-Zona & Sudut Khas (`R-PROP-01`, `R-FORM-02`)

1. **Pelat apron beton & kisi baja berongga** — pelat beton rata `y = 0` dengan parit keliling anti-limpasan hujan, bingkai baja siku, dan rongga gelap di bawah kisi bilah baja berat (*bar grating*) ber-balok I melintang setiap `1,20 m` [`📐`].
2. **Corong bunker bawah (`sub-grade hopper`)** — dinding miring `48°` (`📐` di atas sudut gelincir gandum/jagung `±30–35°` agar tidak macet) bermuara pada palung konveyor rantai/sabuk di `y = -2,80 m` (terlihat melalui kisi dari atas) [`📐`].
3. **Konveyor penarik keluar (`-Z`)** — saluran tertutup penampang `0,65 × 0,55 m` naik miring **`18°`** dari dasar pit ke sisi `-Z` hingga flens keluar di `y = 1,20 m`, ditopang rangka penyangga & kotak motor penggerak [`📐`].
4. **Kanopi *drive-through* anti-hujan (opsional)** — 5 portal baja H-beam membentang `6,20 m` (tinggi bebas `5,40 m`), dinding samping bergelombang sebagian (atas tertutup, bawah terbuka `1,8 m` untuk sirkulasi/akses), atap pelana `15°`, tirai strip PVC kuning-transparan di ujung masuk-keluar, serta kap aspirasi debu + pipa hisap ke sisi `-Z` [`📐`/`❓`].
5. **Kelengkapan pemandu truk** — bollard kuning pelindung tiang kanopi, trotoar pemandu roda (*wheel guide curb*) rendah `0,15 m`, lampu isyarat merah-hijau, dan kotak tombol kontrol operator di sisi `+Z` [`📐`/`❓`].

## 4. Daftar Bagian (urutan bangun `R-ORDER-01`: Bangunan & Infrastruktur)

| ID Kode (`camelCase`) | Label Indonesia | Bentuk dasar | Menempel / ditopang oleh (`R-MATE-01`) | Material | Bevel | Label |
|---|---|---|---|---|---|---|
| `apronSlab` / `wheelCurb` | Pelat Beton Apron & Pemandu Roda | `rbox` berlubang fisik (`R-MESH-01`) + 2 tanggul tepi miring `0,15 m` | Duduk rata pada `y = 0` | `M.concrete`, cat kuning tepi | `concrete` | `📐` |
| `pitBunker` / `pitFloor` | Corong Bunker Bawah Tanah | 4 dinding miring `48°` + palung dasar gelap di `-pitDepth` | Menyatu di bawah bukaan `apronSlab` | beton gelap / pelat baja `#2e3338` | `structural` | `📐` |
| `grateFrame` / `grateBeam` / `grateBar` *(Instanced)* | Bingkai, Balok I & Kisi Baja | Bingkai siku + balok `ibeam` melintang tiap `1,2 m` + bilah kisi `rbox` celah `0,09 m` | Duduk di bibir `apronSlab`, rata `y = 0` | `M.darkSteel`, `M.steel` | `steel` | `📐` |
| `pitBaffle` *(joint)* | Sirip Penutup / Anti-Debu Kisi | Deretan bilah sirip miring di bawah kisi (buka saat bongkar, tutup saat hujan/idle) | Berengsel pada balok bawah `grateFrame` | `M.rubber`, `M.darkSteel` | `plate` | `📐` |
| `takeawayHousing` / `takeawaySupport` / `takeawayMotor` | Saluran, Penopang & Motor Konveyor Keluar | Saluran `rbox` miring `18°` ke `-Z` + kaki baja + motor `cyl` + flens keluar di `y = 1,20 m` | Menyambung ke `pitFloor`, menapak `y = 0` di luar apron | `paintedPlate` `#8b939c`, `M.darkSteel` | `plate`, `steel` | `📐` |
| `canopyColumn` / `canopyRafter` / `canopyRoof` / `canopyCladding` | Portal H-Beam, Atap Pelana & Dinding Kanopi | 5 portal `ibeam` + pelat dasar berbaut + atap miring `15°` + dinding samping bergelombang | Bertumpu di pondasi samping `apronSlab` (`y = 0`) | rangka `#3f464e`, selubung `#8b939c` | `structural`, `plate` | `📐` |
| `dustHood` / `dustDuct` | Kap & Saluran Aspirasi Debu | Kap miring sepanjang sisi `-Z` lubang + 2 pipa `pipeBetween` ke kolektor sisi `-Z` | Menempel pada tiang `canopyColumn` & bibir pit | `#5c646d`, `M.darkSteel` | `plate` | `📐` |
| `stripCurtain` | Tirai Strip PVC Ujung Kanopi | Bilah strip vertikal semi-transparan di atas bibir pintu masuk/keluar | Menggantung di balok ujung `canopyRafter` | PVC transparan `#d9e6ee` + aksen kuning | — | `❓` |
| `safetyBollard` / `signalLight` / `controlBox` | Bollard Pelindung, Lampu Isyarat & Panel Kontrol | `cyl` kuning-hitam + lampu merah/hijau emisif + kotak tombol sisi `+Z` | Menapak di tepi `apronSlab` (`y = 0`) | `M.safetyYel`, `M.darkSteel`, emisif | `steel`, `plate` | `📐`/`❓` |

## 5. Palet Warna & Kontras Material (`R-LOOK-01`)

| Peran warna | Kode Hex & *roughness* | Dipakai pada bagian | Label asal |
|---|---|---|---|
| Beton apron | `#b5b2aa`, `r 0,90` | `apronSlab`, `wheelCurb` | `📐` selaras `W` |
| Kisi & baja gelap | `#383e45`, `r 0,58` | `grateFrame`, `grateBeam`, `grateBar` | `📐` |
| Rongga bunker dalam | `#1c2024`, `r 0,85` | `pitBunker`, `pitFloor` | `R-LOOK-01` |
| Selubung kanopi & konveyor | `#8b939c`, `r 0,46` | `canopyRoof`, `canopyCladding`, `takeawayHousing` | `📐` selaras `V`/`E`/`X` |
| Rangka baja kanopi | `#3f464e`, `r 0,50` | `canopyColumn`, `canopyRafter`, `takeawaySupport` | `📐` selaras `X` |
| Aksen keselamatan | `#e2b21c`, `r 0,48` | `safetyBollard`, garis tepi `wheelCurb`, penutup rantai | `📐` |

## 6. Parameter vs Konstanta vs Turunan (`R-PARAM-01`)

- **Parameter:**
  - `preset` (`Preset pit`): `standar` / `terbuka` / `ringkas` — skenario utama terminal [`📐`]
  - `grateLength` (`Panjang kisi (m)`): default `8,4`, rentang `4,2..10,0`, langkah `0,6 m` — menyesuaikan truk 6×4 vs trailer 40 ft [`📐`]
  - `hasCanopy` (`Kanopi anti-hujan`): default `true`, on/off — mode hujan/tertutup vs terbuka [`📐`/`👤`]
  - `pitDepth` (`Kedalaman bunker (m)`): default `2,8`, rentang `2,0..3,4`, langkah `0,2 m` [`📐`]
- **Konstanta:** lebar jalur bersih `4,40 m`, lebar kisi `3,00 m`, kemiringan konveyor keluar `18°`, elevasi `conveyorOut = 1,20 m`, tinggi bebas kanopi `5,40 m`.
- **Turunan:** panjang apron (`grateLength + 9,6 m`, min `12 m`), jumlah balok I kisi (`floor(grateLength / 1,2)`), jarak `Z` ujung keluar konveyor (`-3,0 - (pitDepth + 1,20) / tan(18°)` disesuaikan ke rentang praktis `-7,6..-8,8 m`), jumlah portal kanopi (`4..6`).

## 7. *Joint* & Fondasi Gerak (`R-KIN-01`)

| ID Joint | Label Indonesia | Jenis | Sumbu & letak *pivot* | Batas `min .. max` | Kecepatan nyata | Label |
|---|---|---|---|---|---|---|
| `pitGate` | Sirip penutup / anti-debu kisi | `fn` | Engsel tiap bilah di bawah `grateFrame` | `0 .. 1` (`0°` tutup .. `75°` buka) | ±2 detik | `📐` |
| `takeawaySpeed` | Aliran konveyor penarik | `fn` | Putaran puli indikator & aliran biji di `takeawayHousing` | `0 .. 1` | kontinu `1,2 m/s` | `📐` |
| `entryLight` | Lampu isyarat jalur | `fn` | Emisif merah/hijau di ujung masuk `-X` | `0` merah, `1` hijau | instan | `📐` |
| `dustHood` | Aspirasi debu aktif | `fn` | Putaran indikator kipas & efek hisap | `0 .. 1` | ±1 detik | `📐` |

- **Siklus `demo(t)` (`8` detik):** lampu hijau (`0..0,15`) → lampu merah (truk berhenti di atas kisi), `dustHood` menyala & `pitGate` membuka (`0,15..0,30`) → `takeawaySpeed` jalan aktif menyalurkan biji (`0,30..0,75`) → `pitGate` menutup & `dustHood` mati (`0,75..0,88`) → lampu hijau kembali (`0,88..1,00`).

## 8. *Socket* (Titik Sambung)

| Nama *socket* | Tipe | Posisi (relatif ukuran utama) | Arah keluar | Pasangannya (aset lain) |
|---|---|---|---|---|
| `truckEntry` | `truck_lane` | `(-apronLength/2, 0, 0)` | `+X` | `T` Truk Curah (`wheelCenter`) / jalan Zona 3 |
| `truckStop` | `truck_lane` | `(0, 0, 0)` | `+X` | `T` Truk Curah (`wheelCenter`) titik bongkar |
| `truckExit` | `truck_lane` | `(+apronLength/2, 0, 0)` | `+X` | `T` Truk Curah (`wheelCenter`) |
| `pitIntake` | `grain_intake` | `(0, 0, 0)` | `-Y` | `T` Truk Curah (jatuhan corong hopper / bak jungkit) / `WL` (`bucketMouth`) |
| `conveyorOut` | `conveyor_link` | `(0, 1.20, -takeawayOutZ)` | `-Z` | `E` Bucket Elevator (`bootIn`) / `V` Conveyor (`feedIn`) |

## 9. Fitur Wajib untuk QC (T3, T4 & `R-LOOK-01`)

- [ ] Lubang kisi benar-benar berongga fisik (rongga gelap & dinding miring bunker `48°` terlihat dari sudut atas/serong, bukan bidang datar tertutup) (`R-MESH-01`)
- [ ] Permukaan `apronSlab` dan `grateBar` rata di `y = 0` tanpa undakan yang mengganggu ban truk `T`
- [ ] Tinggi bebas kanopi `≥ 5,40 m` dan lebar bersih `≥ 4,40 m` — truk `T` (kedua varian) melintas tanpa menabrak tiang/curb (`R-COLL-02`)
- [ ] Elevasi `conveyorOut` tepat `y = 1,20 m` di semua preset untuk sambungan ke `E`/`V`
- [ ] `pitGate` membuka-menutup bersih di bawah kisi tanpa menembus `grateBar` (`R-COLL-02`)
- [ ] Pembandingan dari sudut serong ¾ masuk (`-X/+Z`), atas (cek kisi & bunker), dan sisi `-Z` (cek konveyor keluar) (`R-LOOK-01`)

## 10. Asumsi Terbuka (`❓`) & Pertanyaan Kemungkinan

- `❓` Arah keluar konveyor penarik ditetapkan ke `-Z` (menuju zona silo) agar jalur truk di sumbu `X` tetap lurus; bila diperlukan opsi `+Z`, bisa ditambah parameter arah.
- `❓` Warna selubung kanopi disamakan abu baja `#8b939c` agar serasi dengan `V`, `E`, `X`.
- `❓` Tirai strip PVC di ujung kanopi dipasang sebagai opsi visual pelindung angin/debu.

1. Apakah default memakai **kanopi *drive-through*** aktif, atau lebih sering **pit terbuka** di lapangan?
2. Untuk simulasi bongkar truk bak jungkit 6×4, apakah tinggi bebas kanopi perlu dibuat lebih tinggi (`±7,5 m`) agar bak bisa terangkat penuh di dalam kanopi, atau kanopi hanya untuk trailer hopper bawah?

---

- **Persetujuan user untuk mulai bangun:** `[ ] Belum` / `[ ] Disetujui (tanggal: ...)`
