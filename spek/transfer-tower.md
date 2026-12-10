# Spesifikasi Aset: Menara Transfer Conveyor (`transferTower`)

> **Status:** Selesai dibangun di `src/assets/angkut/transfer-tower/index.js`, menunggu QC akhir & cek visual user.
> Disusun dari `REF-023` (standar menara transfer curah kering tertutup `📐` + konvensi arah proyek `👤`) dan diselaraskan dengan socket `V` Conveyor Tertutup (`feedIn = 1,20 m`) serta `E` Bucket Elevator (`bootIn = 1,20 m`). Semua angka berlabel (`📐`, `👤`, `❓`).

---

## 1. Identitas & Acuan

- **Kode aset:** `X` · **ID di kode:** `transferTower` · **Label tampilan:** `Menara Transfer Conveyor`
- **Kategori folder:** `src/assets/angkut/transfer-tower/` (`index.js`)
- **Kartu referensi:** `REF-023` (`referensi/kartu/transfer-tower.md`)
- **Model acuan:** menara transfer curah kering tertutup berangka baja H-beam, selubung bergelombang, platform inspeksi berkisi, dan katup pengarah (*diverter flap*) internal [`📐`]
- **Komponen pakai ulang:** `createAnchorBolt` (`src/komponen/fasteners.js`), `createLadder` (`src/komponen/ladder.js`)

## 2. Arah Depan & Ukuran Utama (`R-SCALE-01`)

- **Arah & sumbu:** `-X` = corong masuk samping; `+X` = corong keluar samping; `+Z` = sisi platform inspeksi, pintu servis & tangga panjat; `+Y` atas; alas pondasi di `y = 0` [`👤`].
- **Titik nol (`origin`):** pusat denah menara pada permukaan tanah `(0, 0, 0)` [`👤`].

| Ukuran / Preset | **Standar 9m (Galeri)** *(default)* | **Apron 6m (Ringkas)** | **Tinggi 12m (Silo)** | Label |
|---|---|---|---|---|
| Tinggi menara (`height`) | `9,0 m` | `6,0 m` | `12,0 m` | `❓` |
| Denah (`footprint`, P × L) | `3,6 × 3,6 m` | `2,8 × 2,8 m` | `4,4 × 4,4 m` | `❓` |
| Selubung dinding (`cladding`) | `Tertutup penuh` | `Rangka terbuka bawah` | `Tertutup penuh` | `📐` |
| Warna (`color`) | `Abu Baja` (`#8b939c`) | `Abu Baja` (`#8b939c`) | `Biru` (`#245c94`) | `📐`/`❓` |
| Elevasi keluar bawah (`outletBotY`) | `1,20 m` | `1,20 m` | `1,20 m` | `📐` selaras `V`/`E` |
| Elevasi platform inspeksi (`platformY`) | `4,68 m` | `3,10 m` | `6,24 m` | `📐` turunan |

## 3. Massa Utama, Proporsi Sub-Zona & Sudut Khas (`R-PROP-01`, `R-FORM-02`)

1. **Rangka baja H-beam & pondasi** — 4 tiang sudut `0,24 × 0,24 m` di atas pondasi beton `0,56 × 0,22 × 0,56 m` + pelat dasar `0,03 m` & 4 baut angkur/tiang; balok pengikat horizontal tiap ±3 m, pelat siku (*gusset*) di sudut platform & atap, plus pengaku diagonal X bila `Rangka terbuka bawah` [`📐`].
2. **Selubung bergelombang & atap pelana** — dinding baja berusuk vertikal (jarak ~`0,36 m`) hingga `eaveY = H - 0,55 m`, atap pelana miring ganda (`roofRise = 0,55 m`, overhang `0,22 m`), ventilasi debu atap (`dustVent`) & lampu penanda puncak merah emisif (`statusBeacon`) di `y = H + 0,60 m` [`📐`].
3. **Rakitan 4 corong & kotak pengarah** — corong masuk atas (`y = H + 0,45 m`), masuk samping `-X` (miring `-18°`, menjorok `0,55 m`), keluar bawah (`y = 1,20 m`), keluar samping `+X` (miring `-24°`, menjorok `0,55 m`), serta kotak pengarah internal `1,18 × 1,18 m` berdaun katup *diverter* + aktuator luar [`📐`].
4. **Sistem akses `+Z`** — platform kisi menjorok `1,05 m` (lebar `W + 0,20 m`), pagar kuning tinggi `1,05 m` + papan kaki `0,12 m`, tangga panjat lebar `0,46 m` berring pengaman mulai `y = 2,40 m`, pintu inspeksi `0,92 × 2,00 m` & kaca intip `0,42 × 0,42 m` [`📐`].

## 4. Daftar Bagian (urutan bangun `R-ORDER-01`: Bangunan & Infrastruktur)

| ID Kode (`camelCase`) | Label Indonesia | Bentuk dasar | Menempel / ditopang oleh (`R-MATE-01`) | Material | Bevel | Label |
|---|---|---|---|---|---|---|
| `basePedestal` / `basePlate` / `anchorBolt` | Pondasi Beton / Pelat Dasar / Baut Angkur | `rbox` + `createAnchorBolt` (4/tiang) | Di atas tanah `y = 0` | `M.concrete`, `M.darkSteel`, `M.steel` | `concrete`, `steel` | `📐` |
| `cornerColumn` / `girtBeam` / `gussetPlate` / `diagBrace` | Tiang H-Beam / Balok Pengikat / Pelat Siku / Pengaku Diagonal | `ibeam`, `gussetPlate`, `pipeBetween` | Bertumpu pada `basePlate` | cat rangka `#3f464e` | struktural | `📐` |
| `wallPanel` / `wallRib` / `roofPanel` / `roofRidge` | Panel Dinding / Rusuk / Atap / Bubungan | `rbox` miring & vertikal | Menempel pada rangka `structureFrame` | `paintedPlate` warna menara, `M.darkSteel` | `plate` | `📐` |
| `dustVent` / `statusBeacon` / `inspectionWindow` | Ventilasi Debu / Lampu Puncak / Kaca Intip | `rbox`, `SphereGeometry`, kaca transparan | Atap & dinding `+Z` kanan pintu | `chuteMat`, emisif merah, kaca akrilik | `steel`, `plate` | `📐` |
| `inletTopChute` / `inletSideChute` / `outletBottomChute` / `outletSideChute` / `chuteFlange` | 4 Corong Masuk-Keluar & Flens | `rbox`, `cyl` kerucut, flens `rbox` | Tersambung ke `transferBox` & rangka | `paintedPlate` `#5c646d`, `M.darkSteel` | `steel`, `plate` | `📐` |
| `platformDeck` / `topRail` / `midRail` / `toeBoard` / `ladder` / `cageHoop` / `cageStrap` | Platform, Pagar & Tangga Pengaman | `rbox`, `pipeBetween`, `createLadder`, `TorusGeometry` | Disangga braket siku ke dinding `+Z` | `M.grating`, `M.safetyYel`, rangka `#3f464e` | `plate`, `steel` | `📐` |
| `serviceDoorPivot` / `serviceDoorPanel` / `doorHandle` | Engsel & Pintu Inspeksi (`serviceDoor`) | `rbox` berengsel + stiker peringatan | Kusen pintu dinding `+Z` di `platformY` | `paintedPlate`, `M.darkSteel`, kanvas decal | `plate` | `📐` |
| `diverterPivot` / `diverterBlade` / `diverterLever` / `actuatorBody` / `actuatorRod` | Katup Pengarah & Aktuator (`diverterFlap`) | poros `cyl`, daun & tuas `rbox`, silinder `cyl` | Menembus `transferBox` ke sisi `+Z` | `M.steel`, `M.safetyYel`, `M.darkSteel` | `plate` | `📐` |

## 5. Palet Warna & Kontras Material (`R-LOOK-01`)

| Peran warna | Kode Hex & *roughness* | Dipakai pada bagian | Label asal |
|---|---|---|---|
| Selubung utama | `#8b939c` (`r 0,46`), opsi `#245c94` / `#d49e15` | `wallPanel`, `wallRib`, `roofPanel`, `serviceDoorPanel` | `📐`/`❓` |
| Rangka baja | `#3f464e` (`r 0,50`) | `cornerColumn`, `girtBeam`, `diagBrace`, `gussetPlate` | `📐` |
| Corong & ventilasi | `#5c646d` (`r 0,48`) | 4 corong, `transferBox`, `dustVent` | `📐` |
| Aksen keselamatan | `M.safetyYel` | pagar, tangga + cage, daun & tuas `diverter` | `📐` |
| Kaca & penanda | kaca `#cfe4f2` (`opacity 0,38`), beacon `#ff3b22` emisif | `inspectionWindow`, `statusBeacon` | `📐` |

## 6. Parameter vs Konstanta vs Turunan (`R-PARAM-01`)

- **Parameter:**
  - `height` (`Tinggi menara (m)`): default `9`, rentang `5..16`, langkah `0,5 m` — menyesuaikan elevasi galeri/silo [`❓`]
  - `footprint` (`Ukuran denah`): default `Sedang (3,6×3,6 m)`, opsi `Ringkas (2,8×2,8 m)` / `Sedang (3,6×3,6 m)` / `Besar (4,4×4,4 m)` [`❓`]
  - `cladding` (`Selubung dinding`): default `Tertutup penuh`, opsi `Tertutup penuh` / `Rangka terbuka bawah` [`📐`]
  - `color` (`Warna`): default `Abu Baja`, opsi `Abu Baja` / `Biru` / `Kuning` [`📐`/`❓`]
- **Konstanta:** `outletBotY = 1,20 m`, pondasi `0,22 m`, tiang H-beam `0,24 m`, tinggi pagar `1,05 m`, kedalaman platform `1,05 m`, pintu `0,92 × 2,00 m`.
- **Turunan:** `eaveY = H - 0,55`, `sideInY = max(3,6, eaveY - 1,35)`, `sideOutY = max(1,85, min(eaveY - 2,6, H × 0,38))`, `platformY = max(2,6, min(eaveY - 2,35, H × 0,52))`, posisi 4 socket & jumlah rusuk dinding.

## 7. *Joint* & Fondasi Gerak (`R-KIN-01`)

| ID Joint | Label Indonesia | Jenis | Sumbu & letak *pivot* | Batas `min .. max` | Keterangan gerak | Label |
|---|---|---|---|---|---|---|
| `diverterFlap` | Katup pengarah (diverter) | `fn` | `diverterPivot` di `(0, actY, 0)`, sumbu `Z` | `0 .. 1` (`-32°..+32°`) | Daun katup & tuas luar berayun + `actuatorRod` naik-turun `0,18 m` | `📐` |
| `serviceDoor` | Pintu inspeksi | `rot` | `serviceDoorPivot` di tepi kiri kusen `+Z`, sumbu `Y` | `0 .. 105°` | Membuka keluar ke atas platform inspeksi | `📐` |

- **Siklus `demo(t)` (`8` detik):** pintu inspeksi membuka ke `95°` (`t = 0,04..0,20`) → katup pengarah berayun `0 → 1 → 0` (`0,22..0,78`) → pintu menutup kembali (`0,80..0,96`).

## 8. *Socket* (Titik Sambung)

| Nama *socket* | Tipe | Posisi (relatif ukuran utama) | Arah / fungsi | Pasangannya (aset lain) |
|---|---|---|---|---|
| `inletTop` | `grain_intake` | `(0, H + 0,45, 0)` | Masuk dari atas (`+Y`) | `E` Bucket Elevator (`headOut`) / `V` Conveyor |
| `inletSide` | `conveyor_link` | `(-W/2 - 0,55, sideInY, 0)` | Masuk samping (`-X`) | `V` Conveyor Tertutup (`dischargeOut`) |
| `outletBottom` | `grain_drop` | `(0, 1,20, 0)` | Jatuh bawah (`-Y`) | `V` Conveyor (`feedIn`) / `E` Bucket Elevator (`bootIn`) |
| `outletSide` | `conveyor_link` | `(+W/2 + 0,55, sideOutY, 0)` | Keluar samping (`+X`) | `V` Conveyor Tertutup (`feedIn`) |

## 9. Fitur Wajib untuk QC (T3, T4 & `R-LOOK-01`)

- [ ] Seluruh 4 pondasi beton duduk tepat di `y = 0` tanpa celah atau tembus tanah (`R-MATE-01`)
- [ ] Mode `Rangka terbuka bawah` menampilkan pengaku diagonal X tanpa tabrakan dengan corong keluar bawah
- [ ] Elevasi `outletBottom` tepat `y = 1,20 m` di semua preset & tinggi `5..16 m`
- [ ] Pintu inspeksi `serviceDoor` (`0..105°`) terbuka bebas di atas platform tanpa menabrak pagar/tangga (`R-COLL-02`)
- [ ] Tuas indikator & `actuatorRod` bergerak sinkron dengan `diverterFlap` (`0..1`)
- [ ] Pembandingan dari sudut serong ¾ `+Z/+X`, samping `-X`, dan atas (`R-LOOK-01`)

## 10. Asumsi Terbuka (`❓`)

- `❓` Ukuran denah `2,8 / 3,6 / 4,4 m` dan tinggi default `9,0 m` menunggu verifikasi foto/denah terminal target.
- `❓` Elevasi corong samping diturunkan otomatis dari `H` (belum dikunci ke elevasi galeri spesifik tertentu).
- `❓` Warna opsi `Biru` dan `Kuning` sebagai variasi armada; default `Abu Baja` selaras `V` & `E`.
