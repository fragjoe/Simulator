# Spesifikasi Aset: Tiang Lampu Sorot Pelabuhan (`highMastLight`)

> **Status:** Selesai dibangun di `src/assets/properti/high-mast-light/index.js`, menunggu QC akhir & cek visual user.
> Disusun dari `REF-024` (standar tiang lampu sorot pelabuhan kelas Valmont / Abacus `20 / 25 / 30 m` `📐` + konvensi arah proyek `👤`). Semua angka berlabel (`📐`, `👤`, `❓`).

---

## 1. Identitas & Acuan

- **Kode aset:** `M` · **ID di kode:** `highMastLight` · **Label tampilan:** `Tiang Lampu Sorot Pelabuhan`
- **Kategori folder:** `src/assets/properti/high-mast-light/` (`index.js`)
- **Kartu referensi:** `REF-024` (`referensi/kartu/high-mast-light.md`)
- **Model acuan:** tiang lampu sorot *high-mast* pelabuhan poligonal 12-sisi tirus sambungan *slip-joint* (Valmont / Abacus) dengan keranjang puncak 6–8 lampu LED & tangga pengaman [`📐`]
- **Komponen pakai ulang:** `createAnchorBolt` (`src/komponen/fasteners.js`), `createLadder` (`src/komponen/ladder.js`)

## 2. Arah Depan & Ukuran Utama (`R-SCALE-01`)

- **Arah & sumbu:** `+Z` = sisi pintu panel listrik bawah & arah sorot utama varian `Searah 180°`; `-Z` = sisi tangga panjat & ring pengaman; `+Y` atas; alas pondasi di `y = 0` [`👤`].
- **Titik nol (`origin`):** pusat pondasi beton pada permukaan tanah `(0, 0, 0)` [`👤`].

| Ukuran / Preset | **Dermaga 25m (8 LED 360°)** *(default)* | **Lapangan 30m (8 LED Aviasi)** | **Bibir Dermaga 20m (6 LED 180°)** | Label |
|---|---|---|---|---|
| Tinggi nominal (`mastHeight`) | `25 m` (`3` segmen) | `30 m` (`4` segmen) | `20 m` (`3` segmen) | `📐` |
| Diameter pangkal → puncak | `0,76 m` → `0,28 m` | `0,84 m` → `0,30 m` | `0,68 m` → `0,26 m` | `❓` |
| Jumlah lampu LED (`lampCount`) | `8` unit | `8` unit | `6` unit | `📐` |
| Susunan lampu (`headType`) | `Melingkar 360°` | `Melingkar 360°` | `Searah 180°` (`-75°..+75°`) | `📐` |
| Warna tiang (`poleColor`) | `Galvanis Abu` | `Putih-Merah` (belang aviasi) | `Galvanis Abu` | `📐` |
| Elevasi keranjang (`headY`) | `24,45 m` | `29,45 m` | `19,45 m` | `📐` turunan |

## 3. Massa Utama, Proporsi Sub-Zona & Sudut Khas (`R-PROP-01`, `R-FORM-02`)

1. **Pondasi & pelat dasar** — pondasi beton oktagonal tinggi `0,45 m` (`r = 0,74 → 0,68 m`), pelat dasar poligonal 12-sisi `r = 0,58 m` tebal `0,06 m`, `8` baut angkur & `8` sirip penguat (*gusset*) radial [`📐`].
2. **Batang tiang poligonal tirus** — `3` atau `4` segmen 12-sisi tirus dari `y = 0,51 m` sampai `headY = H - 0,55 m` dengan sambungan *slip-joint* (`slipCollar`) antar-segmen, ditambah kotak pintu panel listrik & *winch* di pangkal `+Z` berstiker bahaya tegangan tinggi [`📐`].
3. **Tangga panjat & platform servis** — tangga vertikal lebar `0,42 m` di sisi `-Z` dengan braket pengikat tiap `2,2 m`, ring pengaman (`safety cage`, `r = 0,36 m`) mulai `y = 2,60 m`, serta platform servis melingkar (`r = 0,66 m`) berpagar kuning tinggi `1,02 m` di `headY - 1,15 m` [`📐`].
4. **Keranjang puncak & lampu sorot LED** — 2 cincin keranjang radius `R = 1,05 m` ditopang `4` pasang lengan pipa, `6–8` rumah lampu LED miring `34°` ke bawah (lengkap visor, lensa emisif, kerucut sorot `1,9 m`), tudung katrol, lampu penanda aviasi merah & penangkal petir `1,35 m` [`📐`/`❓`].

## 4. Daftar Bagian (urutan bangun `R-ORDER-01`: Infrastruktur & Properti)

| ID Kode (`camelCase`) | Label Indonesia | Bentuk dasar | Menempel / ditopang oleh (`R-MATE-01`) | Material | Bevel | Label |
|---|---|---|---|---|---|---|
| `concretePlinth` / `basePlate` / `baseGusset` / `anchorBolt` | Pondasi Beton, Pelat Dasar, Sirip & Baut | `cyl` 8/12-sisi, `gussetPlate`, `createAnchorBolt` | Duduk di tanah `y = 0` | `M.concrete`, `M.darkSteel`, `M.steel` | `steel` | `📐` |
| `poleSection` / `slipCollar` / `accessDoor` | Segmen Tiang, Sambungan & Pintu Panel | `cyl` 12-sisi tirus, `rbox` + decal HV | Bertumpu pada `basePlate` | galvanis `#a2a9b0` / belang putih-merah, `M.darkSteel` | `steel` | `📐` |
| `ladder` / `cageHoop` / `cageStrap` / `servicePlatform` | Tangga, Ring Pengaman & Platform Servis | `createLadder`, `TorusGeometry`, `cyl`, `pipeBetween` | Diikat ke sisi `-Z` batang tiang | galvanis, `M.darkSteel`, `M.grating`, `M.safetyYel` | `plate` | `📐` |
| `headCrown` / `headRing` / `headStrut` / `lightningRod` | Tudung, Cincin Keranjang & Penangkal Petir | `cyl`, `TorusGeometry`, `pipeBetween` | Terpasang di puncak tiang (`headY`) | galvanis, `M.darkSteel`, `M.steel` | — | `📐` |
| `lampYoke` / `lampHousing` / `lampLens` / `lightBeam` | Braket, Rumah Lampu, Lensa & Sorotan | `rbox` miring `34°`, `PlaneGeometry`, `ConeGeometry` | Terpasang melingkar/searah di `headRing` | `#2f353c`, lensa emisif `#fff3d4`, sorot transparan | `steel`, `plate` | `📐` |
| `aviationBeacon` | Lampu Penanda Aviasi | `SphereGeometry` (`r = 0,09 m`) | Di puncak `headCrown` (`y = headY + 0,42 m`) | merah emisif `#ff3020` | — | `📐` |

## 5. Palet Warna & Kontras Material (`R-LOOK-01`)

| Peran warna | Kode Hex & *roughness* | Dipakai pada bagian | Label asal |
|---|---|---|---|
| Tiang galvanis | `#a2a9b0` (`r 0,38`) | `poleSection`, `ladder`, `cageHoop`, `headRing`, `headStrut` | `📐` |
| Belang aviasi *(opsi)* | putih `#e8eaec` & merah `#c63327` (`r 0,44`) | `poleSection` saat `poleColor = Putih-Merah` | `📐` |
| Rumah lampu & panel | `#2f353c` (`r 0,46`), `M.darkSteel` | `lampHousing`, `accessDoor`, `basePlate`, `slipCollar` | `📐` |
| Pagar keselamatan | `M.safetyYel` | pagar `servicePlatform` | `📐` |
| Emisif cahaya | lensa `#fff3d4`, sorot `#fff5db`, aviasi `#ff3020` | `lampLens`, `lightBeam`, `aviationBeacon` | `📐` |

## 6. Parameter vs Konstanta vs Turunan (`R-PARAM-01`)

- **Parameter:**
  - `mastHeight` (`Tinggi tiang`): default `25 m`, opsi `20 m` / `25 m` / `30 m` [`📐`]
  - `lampCount` (`Jumlah lampu LED`): default `8`, rentang `6..8`, langkah `2` [`📐`]
  - `headType` (`Susunan lampu`): default `Melingkar 360°`, opsi `Melingkar 360°` / `Searah 180°` [`📐`]
  - `poleColor` (`Warna tiang`): default `Galvanis Abu`, opsi `Galvanis Abu` / `Putih-Merah` [`📐`]
- **Konstanta:** tinggi pondasi `0,45 m`, tebal pelat dasar `0,06 m`, radius keranjang `1,05 m`, sudut miring lampu `34°`, panjang kerucut sorot `1,9 m`, penangkal petir `1,35 m`.
- **Turunan:** `headY = H - 0,55`, jumlah segmen (`3` atau `4`), radius pangkal/puncak (`rBot`/`rTop`), panjang tangga & ring pengaman, sudut azimuth tiap lampu.

## 7. *Joint* & Fondasi Gerak (`R-KIN-01`)

| ID Joint | Label Indonesia | Jenis | Pengaruh | Batas `min .. max` | Default | Label |
|---|---|---|---|---|---|---|
| `lampOn` | Lampu sorot menyala | `fn` | Intensitas emisif `lampLens` (`0..3,0`), `aviationBeacon` (`0,3..1,7`), opasitas & visibilitas `lightBeam` (`0..0,16`) | `0 .. 1` | `0,85` | `📐` |

- **Siklus `demo(t)` (`6` detik):** nyala naik `0 → 1` (`t = 0,05..0,35`) → bertahan terang penuh (`0,35..0,65`) → meredup halus ke `0,15` (`0,65..0,95`).

## 8. *Socket* (Titik Sambung)

| Nama *socket* | Tipe | Posisi (relatif ukuran utama) | Arah / fungsi | Pasangannya (aset lain) |
|---|---|---|---|---|
| `base` | `ground_mount` | `(0, 0, 0)` | Dudukan tanah/apron (`y = 0`) | Dermaga / lapangan terminal |
| `lampHead` | `light_source` | `(0, H - 0,55, 0)` | Titik sumber cahaya puncak | Penempatan lampu panggung / skenario malam |

## 9. Fitur Wajib untuk QC (T3, T4 & `R-LOOK-01`)

- [ ] Pondasi beton duduk rata di `y = 0`, 8 baut angkur & 8 sirip penguat menempel rapat pada pelat dasar (`R-MATE-01`)
- [ ] Sambungan *slip-joint* dan ketirusan 12-sisi terbaca bersih di semua varian `20 / 25 / 30 m`
- [ ] Varian `Searah 180°` mengarahkan seluruh lampu ke `+Z` (`-75°..+75°`) tanpa saling menembus
- [ ] Joint `lampOn = 0` memadamkan `lightBeam` (`visible = false`), dan `lampOn = 1` menyalakan lensa & sorot
- [ ] Kerucut sorot (`lightBeam`) tidak menembus tanah `y < 0` dan tidak melempar bayangan palsu (`castShadow = false`)
- [ ] Pembandingan sudut: depan `+Z`, samping `+X`, serong ¾ bawah-atas & close-up keranjang puncak (`R-LOOK-01`)

## 10. Asumsi Terbuka (`❓`)

- `❓` Diameter pangkal `0,68–0,84 m` dan radius keranjang puncak `1,05 m` adalah perkiraan proporsional katalog standar; dapat disesuaikan bila ada datasheet tiang pelabuhan spesifik.
- `❓` Sistem *winch* penurunan keranjang lampu belum dianimasikan (keranjang tetap di puncak).
