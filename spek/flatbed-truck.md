# Spesifikasi Aset: Truk Flatbed & Palet Karung Curah (`flatbedTruck`)

> **Status:** Draf — menunggu persetujuan user  
> Disusun dari `REF-034` (datasheet **Hino 500 Ranger FL 260 JW / Isuzu Giga FVM** 6×4 flatbed `9,5 m` & **Semi-Trailer Flatbed 40 ft `13,6 m`** `📐`) dan diselaraskan dengan aset `BU` Mobile Bagging Unit, `FL` Forklift Pelabuhan, `T` Bulk Truck, dan `W` Jembatan Timbang. Semua angka dan keputusan berlabel (`📐`, `👤`, `❓`).

---

## 1. Identitas & Acuan

- **Kode aset:** `FT` · **ID di kode:** `flatbedTruck` · **Label tampilan:** `Truk flatbed palet karung`
- **Kategori folder:** `src/assets/kendaraan/flatbed-truck/` (modular: `index.js`, `chassis.js`, `cab.js`, `deck.js`, `cargo.js`)
- **Status detail (`R-DETAIL-01`):** **Hero** — truk pengangkut palet karung `50 kg` & *jumbo bag* `1 t` dari `BU` Mobile Bagging Unit menuju gudang & gerbang keluar terminal [`❓`]
- **Kartu referensi:** `REF-034` (`referensi/kartu/flatbed-truck.md`)
- **Model acuan:** **Hino 500 Ranger FL 260 JW / Isuzu Giga FVM** (truk rigid 6×4 flatbed `9,5 m`) & **Semi-Trailer Flatbed 40 ft** (`13,6 m` dek datar dengan traktor 6×4) [`📐`]

## 2. Arah Depan & Ukuran Utama (`R-SCALE-01`)

- **Sumbu:** `+X` = depan (arah kabin menghadap, selaras `T` Bulk Truck, `WL`, & `FL`); `-X` = ujung belakang dek flatbed; `+Z`/`-Z` kanan/kiri; `+Y` atas; `y = 0` = permukaan jalan [`👤`].
- **Titik nol (`origin`):** titik tengah panjang total kendaraan pada permukaan jalan `(0, 0, 0)` [`👤`].

| Ukuran utama / Preset | **Rigid 6×4 Flatbed 9,5 m (Hino 500)** *(default)* | **Semi-Trailer Flatbed 13,6 m (40 ft)** | **Rigid 4×2 Ringan 7,5 m (CDD)** | Label |
|---|---|---|---|---|
| **Panjang total** | **`9,50 m`** | **`16,50 m`** *(traktor + trailer)* | **`7,50 m`** | `📐` Hino / Isuzu / ISO |
| Lebar total | `2,50 m` | `2,50 m` | `2,30 m` | `📐` batas jalan raya |
| Tinggi puncak kabin | `2,95 m` | `3,15 m` | `2,65 m` | `📐` |
| Dimensi dek flatbed (`P × L`) | `7,20 × 2,48 m` | `13,60 × 2,48 m` | `5,40 × 2,28 m` | `📐` |
| Tinggi lantai dek dari `y = 0` | `1,25 m` | `1,35 m` | `1,10 m` | `📐` |
| Tinggi *headboard* pelindung kabin | `2,55 m` (dari `y = 0`) | `2,75 m` (dari `y = 0`) | `2,30 m` (dari `y = 0`) | `📐` |
| Konfigurasi gandar & ban | 6×4 (3 gandar, 10 ban `11R22.5` Ø `1,05 m`) | Traktor 6×4 + trailer 3 gandar tridem (22 ban `11R22.5`) | 4×2 (2 gandar, 6 ban `9.00R20` Ø `0,98 m`) | `📐` |
| Kapasitas muatan dek (maks `cargoLoad = 1`) | `12 palet` (`6×2`) karung `50 kg` / `12 jumbo bag 1 t` | `22 palet` (`11×2`) karung `50 kg` / `20 jumbo bag 1 t` | `8 palet` (`4×2`) karung `50 kg` / `8 jumbo bag 1 t` | `📐` |

## 3. Massa Utama, Proporsi Sub-Zona & Sudut Khas (`R-PROP-01`, `R-FORM-02`)

1. **Kabin *cab-over-engine* (COE) modern (`+X`)** — proporsi `±22%` panjang pada rigid `9,5 m` (`2,15 m` panjang kabin), muka depan tegak-miring `±6°` dengan kaca depan lebar berkusen karet hitam, kisi radiator horizontal bertingkat, bumper baja + lampu utama, spion tanduk kiri-kanan, visor matahari, & strobo kuning atap [`📐`].
2. **Sasis tangga baja (*ladder chassis*) & kelompok roda** — 2 balok rel-C memanjang menopang tangki solar silinder/kotak, tangki udara rem, kotak aki, kotak perkakas, ban serep gantung, pelindung samping (*side underrun*), serta gandar depan kemudi & tandem/tridem belakang ber-ban ganda [`📐`].
3. **Dek datar kayu/baja + *headboard* + *side rail* lipat** — lantai papan kayu keras (*hardwood plank*) berbingkai pelat baja keliling, dinding pengaman depan (*headboard*) berkisi di belakang kabin, 4–6 panel *side rail* samping kiri-kanan berengsel bawah yang bisa dilipat turun `170°` untuk akses forklift `FL`, serta `4–8 twistlock` sudut [`📐`].
4. **Muatan palet karung `50 kg` / *jumbo bag* `1 t` + *tie-down strap*** — barisan rapi palet kayu `1,20 × 1,00 m` bertumpuk karung PP `50 kg` (atau *jumbo bag* FIBC `1 t` 4-loop hasil `BU`), diikat sabuk *ratchet tie-down strap* kuning/oranye melintang dari rel samping kiri ke kanan [`📐`].

## 4. Daftar Bagian, Penopang (*Tectonics*), Material & Bevel (`R-ORDER-01`: Kendaraan / Traktor)

| ID Kode (`camelCase`) | Label Indonesia | Bentuk dasar | Menempel / ditopang oleh (`R-MATE-01`) | Material | Bevel | Label |
|---|---|---|---|---|---|---|
| **(1) Patokan `y = 0` & seluruh roda** | | | | | | |
| `frontWheels` / `rearWheels` *(Instanced)* | Roda kemudi depan & roda belakang ganda | Ban `11R22.5` profil `lathe` + tapak + velg baja berlubang ventilasi + baut hub | Terpasang di poros gardan depan & tandem/tridem belakang, menapak tepat `y = 0` | `M.rubber`, `M.steel`, `M.darkSteel` | `rubber` | `📐` |
| **(2) Sasis utama, gardan & perlengkapan bawah** | | | | | | |
| `ladderChassis` | Rangka sasis tangga & gardan | 2 rel profil-C + palang silang + pegas daun/suspensi + bumper belakang (*underrun bar*) | Bertumpu pada gardan depan & belakang | `M.darkSteel` | `structural` | `📐` |
| `chassisAncillaries` | Tangki solar, tangki rem, kotak perkakas & ban serep | Tangki aluminium/baja + tabung udara + kotak perkakas + pelindung samping + spakbor | Dibaut ke sisi luar rel `ladderChassis` | `M.steel`, `M.darkSteel`, `M.rubber` | `plate` | `📐` |
| **(3) Engsel & ruang gerak** | | | | | | |
| `fifthWheel` / `landingGear` | Pelana *fifth wheel* & kaki penyangga *(khusus Semi-Trailer)* | Pelat pelana miring + *kingpin* + 2 kaki penyangga teleskopik depan trailer | `fifthWheel` di atas sasis traktor; `landingGear` di bawah dek depan semi-trailer | `M.darkSteel` | `steel` | `📐` |
| `sideRails` *(×2 sisi)* | Pagar samping lipat (*drop-side rail*) *(joint)* | Panel baja/kisi berbingkai per segmen kiri (`-Z`) & kanan (`+Z`) + engsel bawah + pengunci tiang | Berengsel pada tepi samping rangka `flatbedDeck` | Cat bodi / `M.darkSteel` | `steel` | `📐` |
| **(4) Kabin COE modern** | | | | | | |
| `truckCab` / `cabGlass` | Kabin COE & kaca berkusen | Bodi kabin `extrude` bersudut halus + kisi gril depan + kaca depan/samping berkusen (`R-ART-01`) + pintu + tangga pijakan | Duduk di ujung depan `+X` `ladderChassis` | Cat kabin, `M.glass`, `M.darkSteel` | `plate` | `📐` |
| **(5) Dek datar & muatan karung** | | | | | | |
| `flatbedDeck` / `headboard` | Dek kayu/baja datar, *headboard* & *twistlock* | Balok rangka tepi baja + papan dek kayu + dinding pelindung depan berkisi + `4–8 twistlock` sudut + kait *winch* tali | Dibaut di atas `ladderChassis` (atau rangka semi-trailer) pada `y = deckHeight` | Kayu `#7c6348`, `M.darkSteel`, `M.safetyYel` | `structural`, `plate` | `📐` |
| `palletCargo` / `tieDownStraps` | Tumpukan palet karung 50 kg / jumbo bag 1 t & tali pengikat *(joint)* | Barisan palet kayu + karung `50 kg` atau *jumbo bag* FIBC `1 t` + sabuk *tie-down* melintang + *ratchet* | Duduk tepat di permukaan atas `flatbedDeck`; sabuk melingkari muatan ke rel tepi dek | Kayu `#b8935c`, karung `#ece7da`, sabuk `#f29f05` | `plate` | `📐` |
| **(6) Akses & detail kecil** | | | | | | |
| `cabDetails` / `rearLights` | Spion tanduk, visor, strobo atap & lampu belakang | Spion cembung kiri-kanan + visor + lampu kerja/strobo kuning + lampu rem/sein belakang + pelat reflektor merah-kuning | Terpasang pada `truckCab` & bumper belakang `flatbedDeck` | `M.darkSteel`, emisif kuning/merah/putih | `steel` | `📐` |

## 5. Palet Warna & Kontras Material (`R-LOOK-01`)

| Peran warna | Kode Hex & *roughness* | Dipakai pada bagian | Label asal |
|---|---|---|---|
| Cat kabin (default) | Hijau Hino `#2e7d32` *(default)* / Putih Isuzu `#e8ecef` / Biru `#1f5fa8` (`r 0,38`) | `truckCab`, aksen `sideRails` | `📐` Hino 500 / Isuzu Giga |
| Sasis, rangka dek & *headboard* | `#262a2f`, `r 0,58` | `ladderChassis`, tepi `flatbedDeck`, `headboard`, bumper | `📐` |
| Lantai papan kayu dek | `#7c6348`, `r 0,85` | Papan lantai `flatbedDeck` | `📐` |
| Karung curah & palet | karung `#ece7da` (`r 0,90`), palet `#b8935c` (`r 0,82`) | `palletCargo` (selaras `BU` & `FL`) | `📐` |
| Sabuk *tie-down* & *twistlock* | `#f29f05`, `r 0,50` | `tieDownStraps`, kepala *twistlock*, reflektor | `📐` |
| Ban karet & kaca | ban `#1c1e20` (`r 0,88`), kaca `#8fb3c9` (`opacity 0,42`) | `frontWheels`, `rearWheels`, `cabGlass` | `📐` |

## 6. Parameter vs Konstanta vs Turunan (`R-PARAM-01`)

- **Parameter:**
  - `preset` (`Varian truk`): `'Rigid 6x4 (9,5 m)'` *(default)* | `'Semi-Trailer 40 ft (13,6 m)'` | `'Rigid 4x2 (7,5 m)'` — 3 kelas truk flatbed pelabuhan nyata [`📐`]
  - `cabColor` (`Warna kabin`): `'Hijau Hino'` *(default)* | `'Putih'` | `'Biru'` [`📐`/`❓`]
  - `cargoKind` (`Jenis muatan`): `'karung50kg'` *(default, palet karung biji 50 kg)* | `'jumboBag1t'` *(FIBC 1.000 kg 4-loop)* — selaras hasil `BU` [`📐`]
  - `showSideRails` (`Pagar samping lipat`): `true` *(default)* | `false` *(dek terbuka penuh untuk kontainer/oversize)* [`📐`]
- **Konstanta:** lebar maksimum jalan `2,50 m`, ukuran palet `1,20 × 1,00 m`, ukuran *jumbo bag* `0,95 × 0,95 × 1,15 m`, diameter ban `11R22.5` = `1,05 m`, sudut kemudi depan `±35°`, `BEVEL = 0.01 m`.
- **Turunan:** panjang dek, jumlah baris palet (`4 / 6 / 11` baris × `2` kolom), jumlah panel *side rail* & tali *tie-down*, posisi gandar & socket `deckCenter`/`sideLoadLeft`/`sideLoadRight`.

## 7. *Joint* & Fondasi Gerak (`R-KIN-01`)

| ID Joint | Label Indonesia | Jenis | Sumbu & letak *pivot* | Batas `min .. max` | Kecepatan nyata | Label |
|---|---|---|---|---|---|---|
| `cargoLoad` | Isi muatan palet di dek | `fn` | Memunculkan baris palet karung / *jumbo bag* secara progresif dari depan ke belakang + `tieDownStraps` | `0 .. 1` *(0 = kosong, 1 = penuh)* | — | `📐` |
| `sideRailFold` | Lipat pagar samping (*drop-side*) | `rot` | Sumbu `X` di engsel tepi kiri (`-Z`) & kanan (`+Z`) dek | `0 .. 170°` *(0° = tegak, 170° = terlipat turun)* | Manual (~`45°/detik`) | `📐` |
| `steerAngle` | Kemudi roda depan | `rot` | Sumbu `Y` di poros roda depan kiri-kanan | `-35 .. +35°` | `±30°/detik` | `📐` |
| `articulateYaw` | Belok *fifth wheel* *(Semi-Trailer)* | `rot` | Sumbu `Y` di *kingpin* `fifthWheel` (terkunci `0°` pada varian rigid) | `-45 .. +45°` | Mengikuti lintasan traktor | `📐` |
| `wheelRoll` | Putar seluruh roda | `fn` | Sumbu `Z` lokal seluruh roda | `0 .. 360°` | hingga `60 km/jam` | `📐` |

- **Urutan gerak & `demo(t)` (`8` detik):** truk berhenti di area muat dengan *side rail* terbuka (`sideRailFold = 165°`) → muatan palet karung bertambah progresif dari kosong hingga penuh (`cargoLoad` `0 → 1`, `t = 0,00..0,45`) → *side rail* menutup tegak & mengunci muatan (`sideRailFold` `165° → 0°`, `t = 0,45..0,65`) → roda kemudi berbelok halus & berputar meninggalkan dermaga (`steerAngle` `+18°`, `wheelRoll`, `t = 0,65..1,00`).

## 8. *Socket* (Titik Sambung)

| Nama *socket* | Tipe | Posisi (relatif ukuran utama) | Arah keluar | Pasangannya (aset lain) |
|---|---|---|---|---|
| `wheelCenter` | `truck_lane` | `(0, 0, 0)` | `+X` | Jalan Zona 3 / jembatan timbang `W` / apron `D` |
| `deckCenter` | `cargo_deck` | Tengah permukaan atas `flatbedDeck` `(xDeck, deckHeight, 0)` | `+Y` | `BU` (`bagOutLeft` / `bagOutRight`) & `FL` (`forkCargo`) |
| `sideLoadLeft` / `sideLoadRight` | `forklift_dock` | Tepi samping dek `(xDeck, 0, ±(W/2 + 0,2))` | `±Z` | `FL` (`wheelCenter`) saat bongkar-muat palet dari samping |

## 9. Fitur Wajib untuk QC (T3, T4 & `R-LOOK-01`)

- [ ] Seluruh ban (6 / 10 / 22 ban sesuai preset) menapak tepat di `y = 0` tanpa melayang atau tenggelam
- [ ] Saat `sideRailFold = 170°`, panel pagar samping terlipat rapi ke bawah tanpa menembus roda, tangki solar, atau kotak perkakas (`R-COLL-03`)
- [ ] Saat `cargoLoad` berubah `0..1`, palet duduk tepat di permukaan dek kayu (`y = deckHeight`) dan `tieDownStraps` memeluk sisi luar muatan tanpa menembus karung
- [ ] Pada preset `Semi-Trailer`, saat `articulateYaw = ±45°`, sudut depan dek trailer tidak menembus belakang kabin traktor (`R-COLL-03`)
- [ ] Kaca kabin berkusen gelap (`R-ART-01`) dengan gril depan, bumper, spion tanduk, dan *headboard* pelindung terbaca jelas
- [ ] Pembandingan dari sudut serong ¾ depan (`+X/+Z`), samping penuh, dan serong ¾ belakang (`-X/+Z`) (`R-LOOK-01`)

## 10. Asumsi Terbuka (`❓`) & Pertanyaan Kemungkinan

- `❓` Warna kabin default hijau Hino (`#2e7d32`) sangat ikonik untuk armada truk logistik pelabuhan Indonesia; tersedia opsi putih & biru.
- `❓` Pada `cargoLoad = 1`, muatan tersusun 1 lapis palet (2–4 tumpuk karung per palet, tinggi total `±1,15 m` di atas dek) agar tetap di bawah puncak *headboard*.

1. Apakah default perlu memakai **Rigid 6×4 (`9,5 m`)** atau langsung **Semi-Trailer 40 ft (`13,6 m`)**?
2. Apakah perlu opsi penutup terpal (*tarpaulin*) di atas muatan karung, atau cukup terbuka dengan *tie-down strap* agar palet karung terlihat jelas?

---

- **Persetujuan user untuk mulai bangun:** `[ ] Belum` / `[ ] Disetujui (tanggal: ...)`
