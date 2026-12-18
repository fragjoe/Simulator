# Spesifikasi Aset: Kendaraan Staf, Patroli & Servis Pelabuhan (`portVehicle`)

> **Status:** Disetujui (user meminta 1 tab aset kendaraan operasional, staf, penyapu jalan & pemadam ringan tanpa motor, 18 Desember 2026)

---

## 1. Identitas & Acuan

- **Kode aset:** `PV`
- **ID di kode:** `portVehicle`
- **Label tampilan (ID):** Kendaraan Staf, Patroli & Servis
- **Kategori folder:** `src/assets/kendaraan/port-vehicle/`
- **Kartu referensi:** `REF-046` (`referensi/kartu/port-vehicle.md`)
- **Model / merek acuan (`📐`):**
  1. `pickupPatrol` — Toyota Hilux / Mitsubishi Triton Double Cabin 4×4 (`5,32 × 1,86 × 1,86 m`)
  2. `officeSuv` — Toyota Kijang Innova / Fortuner (`4,76 × 1,84 × 1,80 m`, pas petak parkir `OB` `2,5 × 5,0 m`)
  3. `crewVan` — Toyota HiAce Commuter (`5,40 × 1,92 × 2,26 m`, pas halte pekerja `PD`)
  4. `roadSweeper` — Dulevo 5000 / Bucher CityCat 5006 (`5,10 × 1,90 × 2,42 m`, penyapu ceceran biji & debu dermaga)
  5. `fireRescue` — Hino 300 / Isuzu Elf Fire Truck `3.500 L` (`6,25 × 2,12 × 2,78 m`, pengaman silo NFPA 61)

## 2. Arah Depan & Ukuran Utama (`R-SCALE-01`, `R-COORD-01`)

- **Arah depan (+sumbu):** `+X` depan, `-X` belakang, `+Z` kanan, `-Z` kiri, `+Y` atas [👤]
- **Titik nol (`origin`):** tengah panjang total di permukaan jalan `y = 0` [👤]
- **Ukuran utama per tipe (`P × L × T`, jarak sumbu roda, `wheelR`) [📐]:**
  - `pickupPatrol`: `5,32 × 1,86 × 1,86 m` (+ *buggy whip* opsional s.d. `3,05 m`), gandar `x = +1,62 / -1,46 m`, `wheelR = 0,38 m`
  - `officeSuv`: `4,76 × 1,84 × 1,80 m`, gandar `x = +1,44 / -1,34 m`, `wheelR = 0,36 m`
  - `crewVan`: `5,40 × 1,92 × 2,26 m`, gandar `x = +1,68 / -1,44 m`, `wheelR = 0,36 m`
  - `roadSweeper`: `5,10 × 1,90 × 2,42 m`, gandar `x = +1,36 / -1,18 m`, `wheelR = 0,38 m`
  - `fireRescue`: `6,25 × 2,12 × 2,78 m`, gandar `x = +1,98 / -1,52 m`, `wheelR = 0,42 m` (ban belakang ganda)

## 3. Massa Utama, Proporsi Sub-Zona & Sudut Khas (`R-PROP-01`, `R-FORM-02`)

1. **Sasis & Roda (`y = 0 .. 0,76 m`)** — 4 roda (6 ban pada `fireRescue` ban ganda belakang), rel sasis `railZ` aman ≥ 7 cm dari ban belok `±35°` (`R-COLL-03`) [📐].
2. **Kabin Berongga & Kaca Miring** — kap mesin miring 24–30° (`pickupPatrol`/`officeSuv`), hidung semi-maju 20° (`crewVan`), atau COE panoramik 9–12° (`roadSweeper`/`fireRescue`); kaca samping trapesium sejajar pilar A (`R-DETAIL-01`) [📐].
3. **Bodi Belakang / Modul Kerja** — bak pikap + *rollbar*/*toolbox* (`pickupPatrol`), ruang kabin 3 jendela (`officeSuv`), bodi van + pintu geser ber-rel + AC atap (`crewVan`), *hopper* penyapu jungkit + 2 sikat piringan + pipa hisap lengkung (`roadSweeper`), dan bodi kompartemen pemadam ber-*roller shutter* + meriam air atap (`fireRescue`) [📐/❓].

## 4. Daftar Bagian, Penopang (*Tectonics*), Material & Bevel (`R-ORDER-01`)

Urutan bangun kategori **Kendaraan**: (1) `y = 0` & roda/ban → (2) sasis & gardan → (3) engsel & ruang gerak → (4) kabin berongga & interior → (5) bodi/bak/modul kerja → (6) akses & detail kecil (spion, wiper, lampu, strobo, *buggy whip*, tangga).

| ID Kode (`camelCase`) | Label Indonesia | Bentuk dasar | Menempel / ditopang oleh (`R-MATE-01`) | Material | Bevel | Label |
|---|---|---|---|---|---|---|
| `pvWheelFrontTyre` / `RearTyre` | Ban & velg kendaraan | `lathe` + `InstancedMesh` | Gandar `y = wheelR`, tapak `y = 0` | `M.rubber`, `M.steel` | profil lengkung | 📐 |
| `chassisRail` / `axleHousing` | Sasis tangga & gardan | `ibeam` / `cyl` | Menopang bodi & suspensi | `M.darkSteel` | `steel` | 📐 |
| `bodyLower` / `bodyRoof` | Bodi bawah & atap | `extrude` lengkung + `absarc` | Duduk di sasis, bebas roda | `paintedPlate` | `0.04–0.05 m` | 📐 |
| `cabPillarA/B/C` & `cabInterior` | Pilar, dasbor, setir & kursi | `rbox`, `TorusGeometry`, `pipeBetween` | Antara lantai kabin & atap | `paintedPlate`, `M.rubber` | `plate` | 📐 |
| `windshieldGlass` / `sideWinGlass` | Kaca depan & samping berkusen | `extrude` berbingkai karet | Terikat rapat pilar & *header* | kaca transparan + `M.rubber` | `0.008 m` | 📐 |
| `tailgatePivot` / `slidingDoorPivot` | Pintu bak / pintu geser van | `rbox` + engsel/rel pemandu | Bodi belakang / rel sisi kanan | `paintedPlate`, `M.darkSteel` | `plate` | 📐 |
| `sweeperBroomPivot` / `sweeperHopperPivot` | Sikat putar & *hopper* jungkit | `cyl` + lengan + `extrude` + silinder hidrolik | Sasis depan & engsel belakang | `M.safetyYel`, `M.darkSteel`, `paintedPlate` | `steel` | 📐 |
| `fireShutterPanel` / `fireMonitorHead` | Pintu *roller shutter* & meriam air atap | `rbox` beralur + `lathe` + pipa kurva | Rangka kompartemen & dek atap | `M.steel`, `paintedPlate`, `M.darkSteel` | `plate` | 📐 |
| `roofLightbar` / `buggyWhipPole` | Lampu strobo & tiang bendera K3 | `rbox`/`cyl` + tiang + bendera | Dudukan atap / *rollbar* padat | kaca emissive, `M.darkSteel` | `plate` | 📐 |

## 5. Palet Warna & Kontras Material (`R-LOOK-01`)

| Peran warna | Kode Hex & *roughness* | Dipakai pada bagian | Label asal |
|---|---|---|---|
| Putih Operasional | `#e6eaef`, `roughness 0.36` | Patroli ISPS, Shuttle, Ambulans, Sweeper | 📐 |
| Kuning K3 / Sweeper | `#e3a712`, `roughness 0.38` | Patroli K3, Road Sweeper, strip keselamatan | 📐 |
| Perak / Abu Kantor | `#adb6c0` / `#3b434e`, `roughness 0.34` | SUV Kantor & Tamu `OB` | ❓ |
| Merah Pemadam | `#c92a22`, `roughness 0.36` | Mobil Pemadam Ringan, aksen Ambulans | 📐 |
| Biru Pelabuhan | `#1f5fa8`, `roughness 0.38` | Pikap Teknisi, strip Shuttle, *lightbar* patroli | 📐 |
| Gelap Karet & Rongga | `#1a1b1e` (`M.rubber`), `#12161c` | Ban, kusen kaca, gril, interior, bumper | 📐 |

## 6. Parameter vs Konstanta vs Turunan (`R-PARAM-01`)

- **Parameter:**
  - `vehicleType` (`Jenis kendaraan`): `pickupPatrol` / `officeSuv` / `crewVan` / `roadSweeper` / `fireRescue` (default `pickupPatrol`) [👤]
  - `bodyColor` (`Warna bodi`): `Putih` / `Kuning K3` / `Perak Kantor` / `Abu Gelap` / `Biru Pelabuhan` / `Merah Pemadam` [❓]
  - `roleKit` (`Paket perlengkapan`): `standar` / `patroli` / `teknisi` / `ambulans` (mengatur *lightbar*, *buggy whip*, *toolbox*, *rollbar*, strip samping sesuai peran nyata) [👤/❓]
  - `beaconOn` (`Lampu strobo aktif`): boolean, default `true` [❓]
- **Konstanta:** lebar lintasan roda aman belok, tebal bingkai karet kaca (`0,045 m`), posisi setir kanan RHD Indonesia.
- **Turunan:** posisi gandar, panjang sasis, tinggi lantai kabin, batas lengkung spakbor `archR`, dan posisi *socket* `wheelCenter`.

## 7. *Joint* & Fondasi Gerak (`R-KIN-01`, `R-KIN-02`)

| ID Joint | Label Indonesia | Jenis | Sumbu & letak *pivot* | Batas `min .. max` | Kecepatan nyata | Label |
|---|---|---|---|---|---|---|
| `steerAngle` | Sudut kemudi roda depan | `fn` | Pusat roda depan (`sumbu Y`) | `-35 .. +35°` | `45 °/dtk` | 📐 |
| `wheelRoll` | Putar roda jalan | `fn` | Poros tiap roda (`sumbu Z`) | `0 .. 360°` | `360 °/dtk` | 📐 |
| `accessOpen` | Buka pintu bak / geser / shutter | `fn` | Engsel tailgate (`pickup`/`suv`), rel geser (`van`), rel vertikal (`fire`), pintu belakang (`sweeper`) | `0 .. 1` | `0,5 /dtk` | 📐 |
| `workAction` | Aksi kerja (sikat/jungkit/meriam) | `fn` | Sikat & *hopper* jungkit (`roadSweeper`), sudut dongak meriam air (`fireRescue`), sorot lampu/flag (`lainnya`) | `0 .. 1` | `0,4 /dtk` | 📐/❓ |
| `turretYaw` | Putar arah meriam / kerja atap | `fn` | Poros vertikal meriam air pemadam / rotasi sikat sweeper | `-120 .. +120°` | `60 °/dtk` | 📐 |

- **`demo(t)` (`t = 0..1`):** Kemudi berbelok halus kiri-kanan sambil roda berputar, lalu mengeksekusi aksi khas tiap tipe (buka-tutup *tailgate* pikap/SUV, buka-tutup pintu geser van di rel, memekarkan+memutar sikat & menjungkitkan *hopper* sweeper, membuka *roller shutter* & menyapu meriam air pemadam), selalu aman di atas lantai `y = 0` (`R-KIN-02`).

## 8. *Socket* (Titik Sambung)

| Nama *socket* | Posisi | Arah keluar | Pasangannya (aset lain) |
|---|---|---|---|
| `wheelCenter` | `(0, 0, 0)` | `+X` | Jalur jalan, jembatan timbang `W`, area parkir `OB`, halte `PD` (`type: 'truck_lane'`) |

## 9. Fitur Wajib untuk QC

- [ ] 5 tipe kendaraan berbeda siluet & proporsi dalam 1 tab `PV` (8 preset siap pilih)
- [ ] Kabin berongga berkaca miring + interior kursi, dasbor & setir kanan (`R-DETAIL-01`)
- [ ] Belok `±35°` & putar roda `0..360°` bebas tabrak sasis/spakbor (`R-COLL-03`), `Box3` gap `≤ 0,02 m` (`R-SCALE-01`)
- [ ] Aksi gerak khas (pintu bak, pintu geser di rel, sikat putar + *hopper* jungkit, *roller shutter* + meriam air) bebas tembus & bebas melayang (`R-KIN-02`, `R-MATE-02`)
- [ ] 0 `Major` faceting (`R-SMOOTH-01`), 0 skala negatif (`R-MESH-02`), 0 *z-fighting* koplanar (`R-SURF-02`), 0 peringatan sensor rutin

## 10. Asumsi Terbuka (`❓`)

- `❓` Warna default tiap preset (Putih Patroli, Biru Teknisi, Perak SUV, Putih-Biru Shuttle, Putih-Merah Ambulans, Kuning Road Sweeper, Merah Pemadam) bisa diganti langsung lewat parameter `bodyColor`.
- `❓` Penempatan massal kendaraan `PV` di area parkir `OB`, halte `PD`, dan jalan Dunia Curah Kering akan dilakukan setelah Anda memeriksa visual aset `PV` terlebih dahulu.

---

- **Persetujuan user untuk mulai bangun:** `[x] Disetujui (2026-12-18: "kerjakan 1 tab aset kendaraan")`
