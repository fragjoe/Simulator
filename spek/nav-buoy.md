# Spesifikasi Aset: Pelampung Alur Navigasi (`navBuoy`)

> **Status:** Draf — menunggu persetujuan user  
> Disusun dari `REF-035` (standar **IALA Maritime Buoyage System Region A/B** & datasheet pelampung alur pelabuhan kelas Ø `2,6–3,0 m` acuan **Sealite SL-B2600 / Pharos Marine** `📐`) dan diselaraskan dengan aset perairan `K` Kapal Curah, `N` Tongkang, dan `A` Kapal Tunda (`showSea: true`, `y = 0` MSL). Semua angka dan keputusan berlabel (`📐`, `👤`, `❓`).

---

## 1. Identitas & Acuan

- **Kode aset:** `NB` · **ID di kode:** `navBuoy` · **Label tampilan:** `Pelampung alur navigasi`
- **Kategori folder:** `src/assets/tambat/nav-buoy/` (modular: `index.js`, `hull.js`, `tower.js`, `mooring.js`)
- **Status detail (`R-DETAIL-01`):** **Konteks / Aksesori Utama Alur** — penanda batas alur pelayaran & kolam putar pelabuhan (`showSea: true`) [`❓`]
- **Kartu referensi:** `REF-035` (`referensi/kartu/nav-buoy.md`)
- **Model acuan:** **IALA Maritime Buoyage System (Region A default Indonesia / opsi Region B)**, kelas pelampung alur pelabuhan Ø `2,60–3,00 m` (**Sealite SL-B2600 / Pharos Marine Class 2–3**) [`📐`]

## 2. Arah Depan & Ukuran Utama (`R-SCALE-01`)

- **Sumbu & Muka Air:** `y = 0` = muka air laut rata-rata (MSL) dengan **`showSea: true`** (memakai ulang `sea.js`); `+Y` = ke atas (menara kisi, panel surya, lampu suar, *topmark*); `-Y` = bawah air (tabung pemberat *counterweight skirt* & rantai jangkar bawah air); `+X`/`+Z` simetris radial [`📐`/`👤`].
- **Titik nol (`origin`):** pusat badan ponton pada garis muka air `(0, 0, 0)` [`📐`/`👤`].

| Ukuran utama / Preset | **Lateral Kanan — Hijau Kerucut (Starboard, Reg. A)** *(default)* | **Lateral Kiri — Merah Kaleng (Port, Reg. A)** | **Perairan Aman — Merah-Putih Bola (Safe Water)** | Label |
|---|---|---|---|---|
| Diameter badan ponton (`hullDiameter`) | `2,60 m` | `2,60 m` | `3,00 m` | `📐` IALA Class 2–3 |
| Tinggi lambung timbul (*freeboard*) | `1,15 m` (dari `y = 0`) | `1,15 m` | `1,35 m` | `📐` |
| Sarat bawah air (*draft* + tabung pemberat) | `1,85 m` (`y = -1,85 m`) | `1,85 m` | `2,10 m` | `📐` |
| Tinggi bidang fokus lampu suar (*focal plane*) | `4,20 m` (di atas `y = 0`) | `4,20 m` | `4,80 m` | `📐` |
| **Tinggi puncak *topmark* di atas air** | **`4,85 m`** | **`4,85 m`** | **`5,55 m`** | `📐` |
| Bentuk tanda puncak (*topmark*) | Kerucut puncak ke atas Ø `0,65 m` | Silinder/kaleng Ø `0,60 m × 0,65 m` | Bola Ø `0,75 m` | `📐` IALA |
| Warna & irama lampu suar (`beaconOn`) | Hijau (`#00e676`), `Fl.G 4s` | Merah (`#ff3b30`), `Fl.R 4s` | Putih (`#fff8e7`), `Iso.W 4s` | `📐` IALA |
| Kedalaman rantai jangkar default (`chainDepth`) | `10,0 m` (`4..18 m`) | `10,0 m` | `12,0 m` | `❓` alur pelabuhan |

## 3. Massa Utama, Proporsi Sub-Zona & Sudut Khas (`R-PROP-01`, `R-FORM-02`)

1. **Badan ponton terapung & tabung pemberat bawah air (`y = -1,85 .. +1,15 m`)** — ponton baja/polietilena silinder lebar ber-bahu tirus (*chamfered skirt*) + cincin fender karet keliling di garis air, serta tabung pemberat (*counterweight tube*) + cincin ballast baja di bawah air yang menjaga pelampung selalu tegak [`📐`].
2. **Menara kisi baja 4 kaki (*lattice tower*, `y = 1,15 .. 3,90 m`)** — 4 tiang pipa miring mengerucut ke puncak (`±10°` terhadap vertikal) dengan palang silang (*X-bracing*), pelat nomor identifikasi (*daymark*), tangga panjat vertikal sisi satu, dan platform servis melingkar berpagar rendah di puncak [`📐`].
3. **Panel surya, reflektor radar & lampu suar (`y = 3,20 .. 4,40 m`)** — 3–4 panel surya miring `30°` mengelilingi puncak menara, reflektor radar oktahedral logam mengilap di rongga menara atas, dan lentera suar LED ber-lensa Fresnel berkedip (`beaconOn`) dengan pelindung burung (*bird spike*) [`📐`].
4. **Tanda puncak (*topmark*, `y = 4,40 .. 4,85 m`)** — simbol IALA yang sangat terbaca dari jauh: **kerucut** (*conical*), **silinder/kaleng** (*can*), atau **bola** (*spherical*) terpasang pada tiang pendek di samping/atas lentera [`📐`].
5. **Mata tambat & rantai jangkar bawah air (`y = -1,85 .. -chainDepth`)** — 2 mata angkat di dek ponton, 1 mata tambat berat (*mooring eye*) di ujung bawah tabung pemberat, rantai jangkar baja berat (*stud-link chain*) melengkung catenary menuju blok pemberat beton (*concrete sinker*) di dasar laut [`📐`].

## 4. Daftar Bagian, Penopang (*Tectonics*), Material & Bevel (`R-ORDER-01`: Kapal & Aset Air)

| ID Kode (`camelCase`) | Label Indonesia | Bentuk dasar | Menempel / ditopang oleh (`R-MATE-01`) | Material | Bevel | Label |
|---|---|---|---|---|---|---|
| **(1) Garis air `y = 0` & badan ponton kedap air** | | | | | | |
| `pontoonHull` | Badan ponton terapung | Profil silinder-kerucut `lathe` + bahu atas datar + cincin fender karet keliling di garis air | Mengapung di `y = 0` (`showSea: true`) | Cat IALA (hijau/merah/belang merah-putih), `M.rubber` | `0.02 m` | `📐` |
| `submergedSkirt` | Tabung pemberat bawah air | Silinder baja ber-sirip stabilisator + cincin pemberat ballast + cat antifouling | Menyatu di bawah `pontoonHull` (`y = -0,40 .. -1,85 m`) | Antifouling `#7c2a22`, `M.darkSteel` | `0.015 m` | `📐` |
| **(2) Dek ponton & mata angkat** | | | | | | |
| `pontoonDeck` | Dek servis, palka & mata angkat | Pelat dek bundar anti-licin + 2 tutup palka baterai + 2 mata angkat (*lifting lug*) + pegangan | Dilas/dibaut di puncak `pontoonHull` (`y = 1,15 m`) | Cat IALA, `M.darkSteel` | `0.01 m` | `📐` |
| **(3) Menara kisi baja & reflektor radar** | | | | | | |
| `latticeTower` | Menara kisi baja 4 kaki | 4 kaki pipa miring + palang silang (*X-bracing*) + tangga panjat + pelat nomor alur + platform puncak berpagar | Dibaut pada flens `pontoonDeck` (`y = 1,15 .. 3,90 m`) | Cat IALA, baja galvanis `M.steel` | `0.01 m` | `📐` |
| `radarReflector` | Reflektor radar oktahedral | 3 pelat bujur sangkar saling tegak lurus membentuk 8 sudut siku (*corner reflector*) | Terpasang di tengah rongga atas `latticeTower` | Aluminium / `M.steel` mengilap | `0.005 m` | `📐` |
| **(4) Panel surya, lampu suar & tanda puncak** | | | | | | |
| `solarPanels` *(×3)* | Panel surya miring 30° | 3 modul fotovoltaik bingkai aluminium + braket sudut `30°` + kotak baterai kedap air | Dibaut mengelilingi puncak `latticeTower` | Sel surya biru-gelap `#16263d`, `M.steel` | `0.01 m` | `📐` |
| `beaconLantern` | Lampu suar LED berkedip *(joint)* | Dasar kedap air + lensa Fresnel polikarbonat berwarna + inti LED emisif + cincin *bird spike* | Terpasang di pusat platform puncak `latticeTower` (`y = 4,20 m`) | `M.darkSteel`, kaca & emisif IALA | `0.01 m` | `📐` |
| `topmark` | Tanda puncak IALA | Kerucut (*starboard* Reg. A), silinder/kaleng (*port* Reg. A), atau bola (*safe water*) | Terpasang pada tiang vertikal di puncak menara | Cat IALA solid | `0.01 m` | `📐` |
| **(5) Rantai jangkar bawah air** | | | | | | |
| `mooringChain` / `sinkerBlock` | Mata tambat, rantai jangkar & blok pemberat beton *(joint)* | Mata tambat + rantai baja berat mengikuti kurva catenary + blok beton trapesium di dasar laut | Menggantung dari dasar `submergedSkirt` hingga `y = -chainDepth` | `M.darkSteel` berkarat ringan, `M.concrete` | `0.015 m` | `📐` |

## 5. Palet Warna & Kontras Material (`R-LOOK-01`)

| Peran warna | Kode Hex & *roughness* | Dipakai pada bagian | Label asal |
|---|---|---|---|
| Hijau IALA (Starboard Reg. A) | `#1b7a3d`, `r 0,40` | `pontoonHull`, `latticeTower`, `topmark` (preset Hijau Kerucut) | `📐` standar IALA |
| Merah IALA (Port Reg. A) | `#c82828`, `r 0,40` | `pontoonHull`, `latticeTower`, `topmark` (preset Merah Kaleng & belang Safe Water) | `📐` standar IALA |
| Putih IALA (Safe Water) | `#eef1f4`, `r 0,42` | Belang vertikal `pontoonHull` & aksen `latticeTower` (preset Perairan Aman) | `📐` standar IALA |
| Antifouling bawah air | `#7c2a22`, `r 0,68` | `submergedSkirt` di bawah garis air | `📐` |
| Reflektor radar & panel surya | aluminium `#cfd6de` (`r 0,22`, metalness `0,90`), panel `#16263d` (`r 0,28`) | `radarReflector`, `solarPanels` | `📐` |
| Emisif lampu suar | hijau `#00e676` / merah `#ff3b30` / putih `#fff8e7` | `beaconLantern` saat `beaconOn = 1` | `📐` |

## 6. Parameter vs Konstanta vs Turunan (`R-PARAM-01`)

- **Parameter:**
  - `preset` (`Jenis pelampung IALA`): `'Lateral Kanan (Hijau)'` *(default)* | `'Lateral Kiri (Merah)'` | `'Perairan Aman (Merah-Putih)'` — 3 tipe paling umum di alur masuk pelabuhan [`📐`]
  - `ialaRegion` (`Wilayah IALA`): `'Region A'` *(default — Indonesia/Asia/Eropa: kanan = hijau kerucut, kiri = merah kaleng)* | `'Region B'` *(Amerika/Jepang: warna ditukar, bentuk tetap)* [`📐`]
  - `buoyCode` (`Nomor alur`): `'1'` / `'2'` / `'A'` — label pada pelat *daymark* menara [`❓`]
  - `showSinker` (`Tampilkan blok pemberat dasar`): `true` *(default)* | `false` — memudahkan inspeksi rantai bawah air [`❓`]
- **Konstanta:** `showSea = true`, sudut kemiringan panel surya `30°`, tinggi pagar platform puncak `0,55 m`, ukuran *topmark* sesuai IALA, `BEVEL = 0.01 m`.
- **Turunan:** pasangan warna + bentuk *topmark* + warna lampu dari kombinasi `preset` & `ialaRegion`, kurva rantai `mooringChain` dari `chainDepth`, tinggi *focal plane*.

## 7. *Joint* & Fondasi Gerak (`R-KIN-01`)

| ID Joint | Label Indonesia | Jenis | Sumbu & letak *pivot* | Batas `min .. max` | Kecepatan nyata | Label |
|---|---|---|---|---|---|---|
| `beaconOn` | Lampu suar berkedip | `fn` | Intensitas emisif & *point/glow* `beaconLantern` mengikuti irama kedip IALA (`Fl 4s` / `Iso 4s`) | `0 .. 1` *(0 = mati, 1 = aktif)* | Periode `4 detik` | `📐` |
| `waveBob` | Oleng & naik-turun gelombang | `fn` | Rotasi oleng `X/Z` (`±12°`) & translasi `Y` (`±0,25 m`) pada poros `(0, 0, 0)` | `0 .. 1` *(0 = tenang, 1 = bergelombang)* | Periode gelombang `4–6 detik` | `📐` |
| `buoyYaw` | Arah hadap pelampung | `rot` | Sumbu `Y` di `(0, 0, 0)` | `-180 .. +180°` | Bebas ikut arus | `📐` |
| `chainDepth` | Kedalaman rantai jangkar | `fn` | Panjang kurva `mooringChain` & posisi `sinkerBlock` di bawah air | `4 .. 18 m` | — | `📐` |

- **Urutan gerak & `demo(t)` (`4` detik):** `showSea: true` aktif, pelampung mengayun lembut mengikuti gelombang (`waveBob = 0,6`, oleng `±7°` & naik-turun `±0,15 m`), sementara `beaconOn = 1` menyalakan kedipan suar tajam sesuai irama IALA (`0,5 detik` menyala terang tiap siklus `4 detik` untuk lateral, atau `2 detik` nyala / `2 detik` padam untuk *isophase* Safe Water).

## 8. *Socket* (Titik Sambung)

| Nama *socket* | Tipe | Posisi (relatif ukuran utama) | Arah keluar | Pasangannya (aset lain) |
|---|---|---|---|---|
| `waterlineCenter` | `sea_mooring` | `(0, 0, 0)` | `+Y` | Muka air alur pelayaran (selaras `K`, `N`, `A`) |
| `mooringEye` | `anchor_chain` | `(0, -draft, 0)` | `-Y` | Sambungan rantai jangkar ke dasar laut / `sinkerBlock` |

## 9. Fitur Wajib untuk QC (T3, T4 & `R-LOOK-01`)

- [ ] Badan ponton mengapung tepat di `y = 0` MSL (`showSea: true`), dengan cincin fender di garis air dan tabung pemberat + rantai jangkar terlihat di bawah air
- [ ] Menara kisi 4 kaki, palang silang, reflektor radar oktahedral, dan 3 panel surya miring `30°` tersambung tanpa mengambang (`R-MATE-01`)
- [ ] Bentuk & warna *topmark* serta warna lampu suar berubah akurat antara 3 preset dan antara `Region A` vs `Region B`
- [ ] Saat `waveBob` aktif, rantai jangkar atas ikut bergerak menyatu dengan `mooringEye` tanpa putus
- [ ] Kedipan `beaconOn` terlihat jelas di atas lensa Fresnel pada pose nyala maupun padam
- [ ] Pembandingan dari sudut serong ¾ atas air (`+X/+Z`) dan sudut bawah air (cek `submergedSkirt` & `mooringChain`) (`R-LOOK-01`)

## 10. Asumsi Terbuka (`❓`) & Pertanyaan Kemungkinan

- `❓` Default `Region A` dipilih karena perairan Indonesia mengikuti IALA Region A (masuk pelabuhan: hijau kerucut di kanan / *starboard*, merah kaleng di kiri / *port*).
- `❓` Kedalaman alur default `10 m` selaras dengan sarat kapal curah `K` / tongkang `N` di dermaga pelabuhan.

1. Apakah preset ketiga lebih dibutuhkan **Perairan Aman (Merah-Putih Bola)** atau **Kardinal (Kuning-Hitam kerucut ganda)**?
2. Apakah perlu tambahan tanda nomor alur timbul di menara (mis. `"1"`, `"2"`) untuk memudahkan penempatan berpasangan di adegan alur masuk?

---

- **Persetujuan user untuk mulai bangun:** `[ ] Belum` / `[ ] Disetujui (tanggal: ...)`
