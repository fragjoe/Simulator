# Spesifikasi Aset: Gerbang Terminal, Pos & Pagar Modular (`gatehouse`)

> **Status:** Draf — siap review & pembangunan  
> Disusun dari `REF-029` (standar gerbang truk pelabuhan ISPS Code: 2 lajur kendaraan berat, pos sekuriti pulau tengah, kanopi portal tinggi, palang otomatis, dan pagar pengaman perimeter `≥ 2,4 m` + kawat duri Y-arm `📐`) serta diselaraskan dengan aset `T` Truk Curah (`2,50 × 3,52 m`) dan `W` Jembatan Timbang. Semua angka dan keputusan berlabel (`📐`, `👤`, `❓`).

---

## 1. Identitas & Acuan

- **Kode aset:** `GH` · **ID di kode:** `gatehouse` · **Label tampilan:** `Gerbang terminal & pagar`
- **Kategori folder:** `src/assets/properti/gatehouse/` (modular: `index.js`, `booth.js`, `canopy.js`, `barrier.js`, `fence.js`)
- **Status detail (`R-DETAIL-01`):** **Hero ringan / Properti perimeter** — wajah gerbang masuk terminal curah kering dan elemen modular pembatas kawasan [`❓`]
- **Kartu referensi:** `REF-029` (`referensi/kartu/gatehouse.md`)
- **Model acuan:** Gerbang masuk terminal pelabuhan / kawasan industri standar **ISPS Code** — 2 lajur truk (`Masuk` & `Keluar`), pulau tengah dengan pos sekuriti, kanopi portal baja tinggi bebas `5,20 m`, 2 palang otomatis + kamera ANPR/CCTV, dan pagar perimeter modular tinggi `2,90 m` [`📐`]

## 2. Arah Depan & Ukuran Utama (`R-SCALE-01`)

- **Sumbu:** `+X` = arah melintasi gerbang (lajur masuk `-Z` bergerak ke `+X`, lajur keluar `+Z` bergerak ke `-X`, selaras jalan Zona 3); `+Y` atas; `+Z`/`-Z` arah melintang lebar gerbang & garis pagar perimeter. `y = 0` = permukaan jalan aspal/beton [`👤`].
- **Titik nol (`origin`):** pusat pulau tengah pos sekuriti pada permukaan jalan `(0, 0, 0)` [`👤`].

| Ukuran utama / Preset | **Gerbang 2 Lajur + Pagar** *(default)* | **Gerbang Saja (Tanpa Pagar)** | **Pagar Perimeter Modular** | Label |
|---|---|---|---|---|
| Lebar per lajur truk (`laneWidth`) | `4,20 m` (×2 lajur) | `4,20 m` (×2 lajur) | — | `📐` truk `2,50 m` (+0,85 m/sisi) |
| Ukuran pulau tengah (`island`) | `9,00 × 2,60 × 0,18 m` | `9,00 × 2,60 × 0,18 m` | — | `📐` |
| Ukuran pos sekuriti (`booth`) | `4,80 × 2,20 × 2,65 m` | `4,80 × 2,20 × 2,65 m` | — | `❓` |
| Bentang & panjang kanopi (`Z × X`) | `12,40 × 5,60 m` | `12,40 × 5,60 m` | — | `📐` menutup 2 lajur + pulau |
| Tinggi bebas / puncak kanopi | `5,20 m` / `6,40 m` | `5,20 m` / `6,40 m` | — | `📐` lega truk `3,52 m` & kontainer |
| Panjang lengan palang (`barrierLen`) | `4,00 m` (×2 lajur) | `4,00 m` (×2 lajur) | — | `📐` |
| Segmen pagar modular (`fenceSegs`) | `2` segmen/sisi (`±6,0 m` tiap sisi) | `0` segmen | `4` segmen (`12,0 m` lurus) | `📐` modul `3,00 m` |
| Tinggi pagar ISPS (+ lengan Y duri) | `2,40 m` (+ `0,50 m` = `2,90 m`) | — | `2,40 m` (+ `0,50 m` = `2,90 m`) | `📐` standar ISPS ≥ 2,4 m |

## 3. Massa Utama, Proporsi Sub-Zona & Sudut Khas (`R-PROP-01`, `R-FORM-02`)

1. **Pulau tengah & pos sekuriti** — trotoar beton `0,18 m` berujung membulat + garis hitam-kuning & 4 bollard pelindung; di atasnya berdiri kabin pos sekuriti `4,80 × 2,20 × 2,65 m` dengan jendela loket geser di kedua sisi (`+Z` & `-Z`), kaca depan-belakang sudut lebar, pintu servis belakang, dan unit AC luar [`📐`/`❓`].
2. **Kanopi portal gerbang** — 2 pasang tiang baja H-beam/kolom lapis panel di tepi luar (`z = ±5,90 m`) + tiang penopang pulau tengah, menopang balok atap fasia tebal `1,20 m` (tepi bawah `y = 5,20 m`, puncak `6,40 m`) dengan papan nama terminal, rambu `MAKS 5,0 m`, dan lampu plafon LED [`📐`].
3. **2 Palang otomatis & perangkat kendali** — 2 kotak motor palang oranye/kuning di pulau tengah menghadap masing-masing lajur, lengan aluminium belang merah-putih `4,00 m` + penyangga ujung, 2 lampu lalu lintas merah-hijau, 2 tiang interkom/kartu sopir (tinggi `2,20 m` setara jendela truk `T`), dan 2 kamera ANPR/CCTV di tiang kanopi [`📐`].
4. **Pagar perimeter modular ISPS** — tanggul beton bawah `0,25 m`, tiang baja pipa/kotak tiap `3,00 m`, panel kisi vertikal/BRC tinggi `2,40 m`, serta lengan Y miring `±45°` di puncak tiang dengan 3 baris kawat duri (`y = 2,90 m`) [`📐`].

## 4. Daftar Bagian (urutan bangun `R-ORDER-01`: Bangunan & Infrastruktur)

| ID Kode (`camelCase`) | Label Indonesia | Bentuk dasar | Menempel / ditopang oleh (`R-MATE-01`) | Material | Bevel | Label |
|---|---|---|---|---|---|---|
| `roadPad` / `centerIsland` | Landasan Jalan & Pulau Tengah | Pelat jalan tipis + trotoar `extrude` ujung setengah lingkaran `0,18 m` + marka panah lajur | Duduk rata pada `y = 0` | aspal gelap, `M.concrete`, marka putih/kuning | `concrete` | `📐` |
| `islandBollard` *(×4)* | Bollard Pelindung Pulau | 4 `cyl` kuning-hitam tinggi `0,95 m` di kedua ujung pulau | Menapak di ujung `centerIsland` | `M.safetyYel`, `M.darkSteel` | `steel` | `📐` |
| `securityBooth` / `boothWindow` / `boothDoor` *(joint)* | Pos Sekuriti, Jendela Loket & Pintu | Kabin panel `rbox` + kaca berkusen 4 sisi (`R-ART-01`) + pintu berengsel + unit AC luar | Duduk di atas `centerIsland` (`y = 0,18 m`) | panel putih `#e6e8eb`, lis biru/abu, `M.glass` | `plate` | `❓` |
| `canopyPillar` / `canopyFascia` / `canopySign` | Tiang, Atap Fasia & Papan Nama Kanopi | 4 tiang baja + atap fasia `12,4 × 5,6 × 1,2 m` + papan teks terminal + rambu `5,0 m` + lampu plafon | Tiang menapak di pelat pondasi `y = 0` di luar lajur | `#2f455c` / putih `#e6e8eb`, `M.darkSteel`, decal | `structural`, `plate` | `📐`/`❓` |
| `inBarrier` / `outBarrier` *(joint ×2)* | Palang Otomatis Masuk & Keluar | Kotak motor + poros + lengan belang merah-putih `4,00 m` + tiang sandaran ujung | Duduk di `centerIsland` menghadap lajur `-Z` & `+Z` | cat oranye `#d96b1c`, merah-putih, `M.darkSteel` | `plate`, `steel` | `📐` |
| `laneLight` / `accessTerminal` / `cctvCamera` | Lampu Lajur, Terminal Kartu & CCTV | Lampu merah/hijau emisif + tiang pembaca kartu sopir (`2,2 m`) + 2 kamera di tiang kanopi | Menempel pada `centerIsland` & `canopyPillar` | `M.darkSteel`, emisif, `paintedPlate` | `plate` | `📐` |
| `fencePlinth` / `fencePost` / `fencePanel` / `barbWireY` *(modular)* | Tanggul, Tiang, Panel Pagar & Kawat Duri Y | Tanggul beton `0,25 m` + tiang tiap `3,0 m` + kisi batang vertikal (`Instanced`) + lengan Y `±45°` + 3 garis kawat | Menapak di `y = 0`, memanjang ke `-Z` dan `+Z` dari tiang luar kanopi | `M.concrete`, baja galvanis `#78828c`, `M.darkSteel` | `concrete`, `steel` | `📐` |

## 5. Palet Warna & Kontras Material (`R-LOOK-01`)

| Peran warna | Kode Hex & *roughness* | Dipakai pada bagian | Label asal |
|---|---|---|---|
| Pos & fasia kanopi | `#e6e8eb`, `r 0,52` + aksen biru maritim `#1e4d7b` (`r 0,46`) | `securityBooth`, `canopyFascia` | `❓` |
| Rangka & kusen | `#2f353b`, `r 0,55` | `canopyPillar`, kusen kaca, `cctvCamera` | `📐` |
| Palang & keselamatan | oranye `#d96b1c`, belang `#d62828`/`#f2f4f7`, kuning `#e2b21c` | `inBarrier`, `outBarrier`, `islandBollard`, tepi pulau | `📐` |
| Pagar galvanis | `#78828c`, `r 0,48`, metalness `0,55` | `fencePost`, `fencePanel`, `barbWireY` | `📐` |
| Jalan & beton | aspal `#3a3d42` (`r 0,92`), beton `#b5b2aa` (`r 0,90`) | `roadPad`, `centerIsland`, `fencePlinth` | `📐` |

## 6. Parameter vs Konstanta vs Turunan (`R-PARAM-01`)

- **Parameter:**
  - `preset` (`Mode gerbang`): `gerbangLengkap` / `gerbangSaja` / `pagarModular` [`📐`]
  - `fenceSegments` (`Jumlah segmen pagar per sisi`): default `2`, rentang `0..6` (saat `pagarModular`: total segmen `1..8`, @ `3,0 m`) [`📐`]
  - `accentColor` (`Warna aksen fasia`): `Biru Maritim` (`#1e4d7b`) / `Abu Industri` (`#4b5563`) / `Kuning` (`#d49e15`) [`❓`]
- **Konstanta:** lebar lajur `4,20 m`, lebar pulau `2,60 m`, tinggi bebas kanopi `5,20 m`, tinggi pagar `2,40 m` + lengan Y `0,50 m`, panjang modul pagar `3,00 m`, tinggi terminal kartu `2,20 m`.
- **Turunan:** bentang total sumbu Z (`12,40 + 2 × fenceSegments × 3,00 m` pada mode gerbang, atau `fenceSegments × 3,00 m` pada mode pagar), posisi socket `fenceLeft` & `fenceRight`.

## 7. *Joint* & Fondasi Gerak (`R-KIN-01`)

| ID Joint | Label Indonesia | Jenis | Sumbu & letak *pivot* | Batas `min .. max` | Kecepatan nyata | Label |
|---|---|---|---|---|---|---|
| `inBarrier` | Palang lajur masuk (`-Z`) | `rot` | Poros di kotak motor `-Z`, sumbu `X` (lengan naik tegak) | `0 .. 88°` | ±2,5 detik | `📐` |
| `outBarrier` | Palang lajur keluar (`+Z`) | `rot` | Poros di kotak motor `+Z`, sumbu `X` | `0 .. 88°` | ±2,5 detik | `📐` |
| `inLight` / `outLight` | Lampu lajur masuk / keluar | `fn` | Emisif merah/hijau di atas lajur | `0` merah, `1` hijau | instan | `📐` |
| `boothDoor` | Pintu pos sekuriti | `rot` | Kusen belakang pos, sumbu `Y` | `0 .. 100°` | manual | `📐` |

- **Siklus `demo(t)` (`8` detik):** `inLight` hijau & `inBarrier` naik ke `88°` (`0,05..0,25`) → tahan terbuka (`0,25..0,42`) → `inBarrier` turun & merah (`0,42..0,55`) → `outLight` hijau & `outBarrier` naik (`0,55..0,75`) → `outBarrier` turun & merah (`0,82..0,96`); pintu pos terbuka sesaat saat pergantian jaga.

## 8. *Socket* (Titik Sambung)

| Nama *socket* | Tipe | Posisi (relatif ukuran utama) | Arah keluar | Pasangannya (aset lain) |
|---|---|---|---|---|
| `laneIn` | `truck_lane` | `(0, 0, -3.40)` | `+X` | `T` Truk Curah (`wheelCenter`) / sambungan ke `GP` & `W` |
| `laneOut` | `truck_lane` | `(0, 0, +3.40)` | `-X` | `T` Truk Curah (`wheelCenter`) / jalan keluar terminal |
| `fenceLeft` | `perimeter_link`* | `(0, 0, -totalHalfZ)` | `-Z` | `GH` mode `pagarModular` (sambungan pagar perimeter) |
| `fenceRight` | `perimeter_link`* | `(0, 0, +totalHalfZ)` | `+Z` | `GH` mode `pagarModular` (sambungan pagar perimeter) |

*\*Catatan: tipe `perimeter_link` belum terdaftar di tabel curah-kering `pengetahuan/model-domain.md` (menghasilkan `[INFO]` wajar di `cek-dokumen.mjs`, bukan error; dapat ditambahkan ke `model-domain.md` saat integrasi tata letak).*

## 9. Fitur Wajib untuk QC (T3, T4 & `R-LOOK-01`)

- [ ] Seluruh tiang kanopi, pulau tengah, bollard, dan tanggul pagar menapak tepat di `y = 0` (`R-MATE-01`)
- [ ] Tinggi bebas bawah kanopi `≥ 5,20 m` dan lebar bersih tiap lajur `≥ 4,20 m` — truk `T` lewat bersih tanpa menyentuh tiang/pulau (`R-COLL-02`)
- [ ] Kedua palang (`0..88°`) terbuka tegak tanpa menabrak fasia kanopi (`y = 5,20 m`; puncak lengan saat tegak ±`4,95 m < 5,20 m`) (`R-COLL-02`)
- [ ] Mode `pagarModular` menyambung mulus ujung ke ujung pada `fenceLeft` / `fenceRight` tanpa celah atau tumpang tindih
- [ ] Pembandingan dari sudut serong ¾ depan (`-X/+Z`), depan penuh (`-X`), dan atas (`R-LOOK-01`)

## 10. Asumsi Terbuka (`❓`) & Pertanyaan Kemungkinan

- `❓` Warna aksen fasia default biru maritim (`#1e4d7b`); teks papan nama default `TERMINAL CURAH KERING`.
- `❓` Lajur masuk diletakkan di `-Z` (arah `+X`) dan lajur keluar di `+Z` (arah `-X`), mengikuti lajur kiri Indonesia.

1. Apakah papan nama kanopi gerbang ingin memakai teks khusus atau cukup `TERMINAL CURAH KERING`?
2. Untuk mode pagar modular, apakah lebih cocok pagar kisi batang vertikal (BRC/besi tempa industri) atau pagar panel beton pracetak?

---

- **Persetujuan user untuk mulai bangun:** `[ ] Belum` / `[ ] Disetujui (tanggal: ...)`
