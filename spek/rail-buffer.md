# Spesifikasi Aset: Bumper Ujung Rel Dermaga (`railBuffer`)

> **Status:** Selesai dibangun di `src/assets/properti/rail-buffer/index.js`, menunggu QC akhir & cek visual user.
> Disusun dari `REF-025` (standar bumper ujung rel crane dermaga Gantrex / Rawie `📐` + konvensi arah proyek `👤`). Semua angka berlabel (`📐`, `👤`, `❓`).

---

## 1. Identitas & Acuan

- **Kode aset:** `R` · **ID di kode:** `railBuffer` · **Label tampilan:** `Bumper Ujung Rel Dermaga`
- **Kategori folder:** `src/assets/properti/rail-buffer/` (`index.js`)
- **Kartu referensi:** `REF-025` (`referensi/kartu/rail-buffer.md`)
- **Model acuan:** bumper ujung rel (*rail buffer stop*) kelas Gantrex / Rawie berangka segitiga baja miring, silinder peredam tengah, blok karet elastomer, dan papan reflektor kuning-hitam [`📐`]
- **Komponen pakai ulang:** `createAnchorBolt` (`src/komponen/fasteners.js`)

## 2. Arah Depan & Ukuran Utama (`R-SCALE-01`)

- **Arah & sumbu:** sumbu rel sepanjang `X`; `+X` = muka benturan karet menghadap arah datangnya roda/bogie crane; `-X` = penopang miring memanjang ke belakang; `+Y` atas; alas di `y = 0` pada permukaan rel/apron (putar `rotY = 180°` untuk ujung `+X` rel) [`👤`].
- **Titik nol (`origin`):** titik tambat rel `(0, 0, 0)` di bawah sumbu depan (`frontX = +0,36 m`, belakang `rearX = 0,36 - len`) [`👤`].

| Ukuran / Preset | **Crane Dermaga (Berat)** *(default)* | **Shiploader (Sedang)** | **Merah Industri** | Label |
|---|---|---|---|---|
| Kelas rel (`bufferClass`) | `Crane Dermaga (Berat)` | `Shiploader (Sedang)` | `Crane Dermaga (Berat)` | `📐` |
| Warna rangka (`color`) | `Kuning Keselamatan` | `Kuning Keselamatan` | `Merah Industri` | `📐` |
| Panjang alas (`len`) × Lebar (`wid`) × Tinggi (`h`) | `1,80 × 0,62 × 1,10 m` | `1,45 × 0,54 × 0,90 m` | `1,80 × 0,62 × 1,10 m` | `❓` |
| Tinggi sumbu tumbuk (`impactY`) | `0,62 m` | `0,52 m` | `0,62 m` | `📐`/`❓` |
| Langkah kompresi (`stroke`) | `0,14 m` | `0,11 m` | `0,14 m` | `📐`/`❓` |
| Blok karet peredam (`L × T × tebal`) | `0,50 × 0,36 × 0,16 m` | `0,44 × 0,30 × 0,14 m` | `0,50 × 0,36 × 0,16 m` | `❓` |

## 3. Massa Utama, Proporsi Sub-Zona & Sudut Khas (`R-PROP-01`, `R-FORM-02`)

1. **Pelat alas & klem rel** — pelat baja `solePlate` tebal `0,045 m` duduk rata di `y = 0`, dilengkapi sepasang klem besi cor `railClamp` di sisi `±Z` dan `8` baut pengikat rel (`4` per sisi) [`📐`].
2. **Rangka segitiga miring** — sepasang tiang depan vertikal (`frontPost`), kaki tekan miring belakang (`inclinedBrace`), pengaku diagonal sekunder, pelat siku (`gussetPlate`) di pangkal, `3` balok pengikat melintang (`crossTie`) & rumah silinder peredam tengah (`damperCylinder`) [`📐`].
3. **Kepala penahan benturan bergerak (`impactCarriage`)** — 2 batang pemandu baja mengkilap (`guideRod`), piston tengah (`damperPiston`), pelat baja tumbuk (`impactPlate`), dan blok karet elastomer beralur (`rubberPad` + `rubberRib`) pada ketinggian `impactY` [`📐`].
4. **Papan reflektor keselamatan** — pelat puncak di `y = h - 0,11 m` menghadap `+X` berstiker garis diagonal kuning-hitam (`hazardDecal`) [`📐`].

## 4. Daftar Bagian (urutan bangun `R-ORDER-01`: Infrastruktur & Properti)

| ID Kode (`camelCase`) | Label Indonesia | Bentuk dasar | Menempel / ditopang oleh (`R-MATE-01`) | Material | Bevel | Label |
|---|---|---|---|---|---|---|
| `solePlate` / `railClamp` / `anchorBolt` | Pelat Alas, Klem Rel & Baut | `rbox`, `createAnchorBolt` (×8) | Duduk di permukaan rel `y = 0` | `M.darkSteel`, `M.castIron`, `M.steel` | `steel` | `📐` |
| `frontPost` / `inclinedBrace` / `crossTie` / `gussetPlate` | Rangka Segitiga & Pengikat | `rbox` tegak & miring, `gussetPlate` | Dilas di atas `solePlate` | cat rangka (kuning/merah/abu), `M.darkSteel` | `structural`, `steel` | `📐` |
| `damperCylinder` | Silinder Peredam | `cyl` horizontal (`r = 0,105 m`, `L = 0,42 m`) | Ditopang `crossTie` tengah di `y = impactY` | `M.darkSteel` | — | `📐` |
| `hazardBoard` / `hazardDecal` | Papan Reflektor Kuning-Hitam | `rbox` + kanvas decal belang diagonal | 2 tiang `boardPost` di puncak `frontPost` | `M.darkSteel`, kanvas `#f0b400`/`#1b1d20` | `plate` | `📐` |
| `impactCarriage` (`guideRod`, `damperPiston`, `impactPlate`) | Kepala Penahan Benturan | `cyl` pemandu & piston, `rbox` pelat tumbuk | Masuk ke `damperCylinder` (gerak translasi `X`) | `M.steel`, `M.darkSteel` | `steel` | `📐` |
| `rubberPad` / `rubberRib` | Karet Peredam Benturan | `rbox` karet + 2 rusuk cetak | Menempel di muka `+X` `impactPlate` | `M.rubber`, `M.castIron` | `rubber` | `📐` |

## 5. Palet Warna & Kontras Material (`R-LOOK-01`)

| Peran warna | Kode Hex & *roughness* | Dipakai pada bagian | Label asal |
|---|---|---|---|
| Rangka utama | `#dfa60c` (`r 0,44`), opsi `#c43226` / `#7c858f` | `frontPost`, `inclinedBrace`, `crossTie` atas/bawah | `📐` |
| Alas, silinder & pelat tumbuk | `M.darkSteel`, `M.castIron` | `solePlate`, `railClamp`, `damperCylinder`, `impactPlate` | `📐` |
| Batang pemandu & baut | `M.steel` (mengkilap) | `guideRod`, `damperPiston`, `anchorBolt` | `📐` |
| Karet peredam | `M.rubber` (hitam matte) | `rubberPad` | `📐` |
| Reflektor bahaya | belang `#f0b400` & `#1b1d20` | `hazardDecal` | `📐` |

## 6. Parameter vs Konstanta vs Turunan (`R-PARAM-01`)

- **Parameter:**
  - `bufferClass` (`Kelas rel`): default `Crane Dermaga (Berat)`, opsi `Crane Dermaga (Berat)` / `Shiploader (Sedang)` — menyesuaikan kelas rel `U`/`L`/crane [`📐`]
  - `color` (`Warna rangka`): default `Kuning Keselamatan`, opsi `Kuning Keselamatan` / `Merah Industri` / `Abu Baja` [`📐`]
- **Konstanta:** `frontX = +0,36 m`, tebal pelat alas `0,045 m`, 8 baut rel, rasio penyusutan karet `18 %` (`X`) & pemekaran `5 %` (`Y/Z`) saat kompresi penuh.
- **Turunan:** `rearX = frontX - len`, sudut & panjang `inclinedBrace`, posisi `hazardBoard` (`y = h - 0,11`), dan posisi dinamis socket `impactFace`.

## 7. *Joint* & Fondasi Gerak (`R-KIN-01`)

| ID Joint | Label Indonesia | Jenis | Arah gerak | Batas `min .. max` | Keterangan | Label |
|---|---|---|---|---|---|---|
| `compression` | Kompresi benturan | `fn` | Translasi `-X` pada `impactCarriage` + deformasi skala `rubberPadGroup` | `0 .. 1` | Mundur sejauh `0,14 m` (Berat) / `0,11 m` (Sedang); karet menyusut `18 %` di `X` & mekar `5 %` di `Y/Z`; memperbarui socket `impactFace` | `📐` |

- **Siklus `demo(t)` (`5` detik):** simulasi tumbukan pegas (`spring`, `t = 0,06..0,45`) lalu kembali mulus ke posisi bebas (`0,48..0,78`).

## 8. *Socket* (Titik Sambung)

| Nama *socket* | Tipe | Posisi (relatif ukuran utama) | Arah / fungsi | Pasangannya (aset lain) |
|---|---|---|---|---|
| `railMount` | `rail_track` | `(0, 0, 0)` | Dudukan pada ujung rel dermaga | Jalur rel `U` Ship Unloader / `L` Shiploader |
| `impactFace` | `wheel_stop` | `(0,42 + 0,05 + padT, impactY, 0)` *(dinamis ikut `compression`)* | Muka tumbuk `+X` | Bumper bogie `U` / `L` |

## 9. Fitur Wajib untuk QC (T3, T4 & `R-LOOK-01`)

- [ ] Pelat alas `solePlate` duduk tepat di `y = 0` dengan klem & 8 baut rel rapat (`R-MATE-01`)
- [ ] Pada `compression = 0` dan `1`, `guideRod` & `damperPiston` tetap berada di dalam rumah `damperCylinder` tanpa menembus belakang rangka (`R-COLL-02`)
- [ ] Socket `impactFace` bergeser akurat mengikuti muka depan karet saat `compression = 0..1`
- [ ] Papan reflektor belang kuning-hitam menghadap `+X` dan terbaca jelas dari sudut depan/serong ¾ (`R-LOOK-01`)

## 10. Asumsi Terbuka (`❓`)

- `❓` Dimensi `1,80 × 0,62 × 1,10 m` (Berat) dan `1,45 × 0,54 × 0,90 m` (Sedang) beserta langkah kompresi `0,14 / 0,11 m` adalah perkiraan standar katalog; dapat dikalibrasi terhadap datasheet bumper rel dermaga target.
- `❓` Klem rel dibuat generik tanpa profil kepala rel spesifik (A100/A120/QU100).
