# Spesifikasi Aset: Kapal Pandu (`pilotBoat`)

> **Status:** Draf — menunggu persetujuan user  
> **Instruksi:** Disusun dari `REF-036` (`referensi/kartu/pilot-boat.md`). Semua angka dan keputusan berlabel (`📐`, `👤`, `❓`). **Belum menulis kode sampai user menyetujui.**

---

## 1. Identitas & Acuan

- **Kode aset:** `PB`
- **ID di kode:** `pilotBoat`
- **Label tampilan (ID):** `Kapal pandu`
- **Kategori folder:** `src/assets/kapal/pilot-boat/`
- **Kartu referensi:** `REF-036`
- **Model / merek acuan:** **Damen Stan Pilot 1505** (15,0 × 4,8 m) dan **Safehaven Interceptor 48** (14,8 × 4,4 m) — kapal pandu cepat lambung *deep-V* segala cuaca [`📐`]

---

## 2. Arah Depan & Ukuran Utama (`R-SCALE-01`)

- **Konvensi sumbu (selaras `K`, `N`, `A`, §60 [`👤`]):** `+X` haluan, `-X` buritan, `-Z` kiri (*port*), `+Z` kanan (*starboard*), `+Y` atas.
- **Titik nol (`origin`):** tengah panjang (`x = 0`), garis tengah (`z = 0`), pada muka air laut MSL `y = 0` (`showSea: true`). Lunas bawah berada di `y = -draft` [`👤`].

| Ukuran | `Kompak 13 m` | `Standar 15 m` *(default)* | `Lepas Pantai 17 m` | Sumber |
|---|---|---|---|---|
| Panjang total `loa` (sumbu `X`) | `13,00 m` | `15,00 m` | `17,00 m` | [`📐` Damen 1505 / 1705; 13 m `❓`] |
| Lebar `beam` (sumbu `Z`, termasuk fender) | `4,30 m` | `4,80 m` | `5,30 m` | [`📐` Damen 1505 = 4,8 m] |
| Tinggi lambung `depth` (tengah) | `2,10 m` | `2,35 m` | `2,60 m` | [`📐`/`❓`] |
| Sarat air `draft` | `1,15 m` | `1,30 m` | `1,45 m` | [`📐` Damen 1505 = 1,3 m] |
| Lambung timbul (*freeboard* tengah) | `0,95 m` | `1,05 m` | `1,15 m` | [`📐` turunan `depth - draft`] |
| Tinggi total di atas air (ke puncak tiang radar) | `4,90 m` | `5,40 m` | `5,90 m` | [`❓`] |
| Mesin & kecepatan dinas | `2 × 450 hp` (~23 kn) | `2 × 550 hp` (~25 kn) | `2 × 750 hp` (~27 kn) | [`📐`] |

---

## 3. Massa Utama, Proporsi Sub-Zona & Sudut Khas (`R-PROP-01`, `R-FORM-02`)

1. **Lambung *deep-V* ramping cepat** (`L/B ≈ 3,13` [`📐`]) — sudut *deadrise* tajam `18°–20°` di haluan melandai ke `14°` di buritan, haluan miring (*raked bow*) `28°` dari tegak, lengkung dek (*sheer*) naik `0,45 m` ke haluan, dan buritan *transom* miring `8°` dengan platform penyelamat rendah [`📐`/`❓`].
2. **Fender karet tebal keliling (*heavy-duty perimeter fender*)** — sabuk fender D-profile / P-profile tebal `0,22 m` mengelilingi seluruh tepi dek & menyudut di haluan, plus pelapis pelindung bahu haluan untuk merapat keras ke lambung kapal curah `K` saat berombak [`📐`].
3. **Dek depan kerja pandu (*boarding foredeck*)** (`32% loa` dari haluan) — permukaan landai berpola anti-selip dengan **railing pegangan pandu (*pilot boarding handrail*)** bertiang kokoh di jalur tengah-samping menuju bahu haluan tempat pandu melangkah ke tangga tali kapal `K` [`📐`].
4. **Rumah kemudi aerodinamis (*streamlined wheelhouse*)** (`38% loa`, posisi tengah-belakang) — profil rendah tahan ombak, kaca depan 3 bidang **miring mundur `22°`** dari tegak (khas kapal cepat anti-hempasan), kaca samping lebar gelap, atap melengkung halus dengan *brow* peneduh [`📐`/`❓`].
5. **Tiang radar & identitas `PILOT`** — tiang belakang miring `18°` di atap rumah kemudi memuat scanner radar berputar, lampu navigasi COLREG + lampu identitas pandu **Putih di atas Merah (*White over Red*)**, dan papan/huruf **`PILOT`** kontras tinggi di lambung & atap [`📐`].

---

## 4. Daftar Bagian, Penopang (*Tectonics*), Material & Bevel (`R-ORDER-01`: Kapal & Aset Air)

| ID Kode (`camelCase`) | Label Indonesia | Bentuk dasar | Menempel / ditopang oleh (`R-MATE-01`) | Material | Bevel | Label |
|---|---|---|---|---|---|---|
| **(1) Garis air `y = 0` & lambung kedap air** | | | | | | |
| `hullBody` | Lambung deep-V | Loft penampang terindeks (`R-FORM-02`), chine tegas, sheer naik ke haluan, transom miring `8°`, garis *boot-top* | Mengapung di `y = 0` (`showSea: true`) | Cat lambung oranye/merah + antifouling gelap | `0.02 m` | [`📐`] |
| `perimeterFender` | Fender karet keliling | Profil D-fender tebal (`0,22 m`) mengikuti seluruh kontur bibir dek + bantalan bahu haluan | Dibaut/diikat pelat penjepit di bibir atas `hullBody` | Karet hitam matte (`rubber`) | `0.02 m` | [`📐`] |
| `skeg` | Sirip lunas & pelindung poros | Pelat trapesium bawah lunas tengah | Dilas di dasar `hullBody` | Antifouling gelap | `0.01 m` | [`📐`/`❓`] |
| `propeller` ×2 | Propeler 4 daun *(joint)* | Hub *lathe* + 4 daun berpuntir Ø `0,68 m` | Poros `propShaft` + braket P-bracket ke bawah lambung | Perunggu (`brass`) | `0.005 m` | [`📐`] |
| `rudder` ×2 | Daun kemudi *(joint)* | Pelat profil hidrofoil di belakang tiap propeler | Poros kemudi (*rudder stock*) masuk lambung | Antifouling gelap | `0.01 m` | [`📐`] |
| **(2) Dek utama & zona naik pandu** | | | | | | |
| `mainDeck` | Dek utama & lorong samping | Pelat mengikuti sheer, permukaan anti-selip + *coaming* tepi rendah | Menutup atas `hullBody` | Cat dek abu-hijau/abu tua matte | `0.01 m` | [`📐`] |
| `boardingPlatform` | Bordes naik pandu haluan | Pelat pijakan bertekstur + bibir penahan kaki di bahu kiri & kanan haluan | Dibaut pada `mainDeck` zona depan | Baja anti-selip abu gelap | `0.01 m` | [`📐`/`❓`] |
| `sternRescuePlatform` | Platform penyelamat buritan | Pelat rendah + tangga lipat *MOB (Man Overboard)* di transom | Dilas ke transom `hullBody` dekat garis air | Baja gelap + oranye | `0.01 m` | [`📐`] |
| **(3) Engsel & mekanisme** | | | | | | |
| `cabinDoor` | Pintu kedap buritan *(joint)* | Daun pintu aluminium sudut membulat + jendela intip + tuas pengunci | Berengsel di bukaan dinding belakang `wheelhouse` | Cat rumah + kaca gelap | `0.01 m` | [`📐`] |
| `searchlight` | Lampu sorot pandu *(joint)* | Kepala lampu silinder di dudukan garpu putar | Dibaut di atap depan `wheelhouse` | Aluminium putih + lensa emisif | `0.01 m` | [`📐`] |
| `bollard` ×4 | Bollard tambat | Silinder ganda berpalang (2 haluan, 2 buritan) | Dilas di pelat dasar `mainDeck` | Baja gelap | `0.01 m` | [`📐`] |
| **(4) Bangunan atas (rumah kemudi aerodinamis)** | | | | | | |
| `wheelhouse` | Rumah kemudi aerodinamis | Badan miring halus, bukaan fisik kaca depan miring `22°` + kaca samping (`R-MESH-01`), visor atap | Dilas/dibaut pada `mainDeck` tengah-belakang | Putih/kuning keselamatan + kaca gelap | `0.02 m` | [`📐`] |
| `wheelhouseInterior` | Konsol kemudi & kursi pandu | Dasbor kemudi depan + 2 kursi suspensi belakang (terbaca samar lewat kaca) | Duduk di lantai dalam `wheelhouse` | `darkSteel` + layar instrumen redup | `0.01 m` | [`❓`] |
| `wiper` ×3 | Wiper kaca depan | Lengan & bilah tipis | Menempel di ambang atas kaca depan `wheelhouse` | Baja hitam | — | [`📐`] |
| `radarMast` | Tiang radar miring | Tiang pipa/A-frame miring belakang `18°` + palang lampu navigasi + antena VHF/GPS | Dibaut ke atap `wheelhouse` | Putih + `steel` | `0.01 m` | [`📐`] |
| `radarScanner` | Antena radar *(joint)* | Batang radar terbuka (*open array*) `1,2 m` di atas gearbox | Bertumpu di puncak `radarMast` | Putih-abu | `0.01 m` | [`📐`] |
| **(5) Pagar pandu, navigasi & detail kecil** | | | | | | |
| `pilotHandrail` | Railing pegangan pandu | Pipa baja tebal Ø `0,045 m` melengkung tinggi `0,95 m` di dek depan & sepanjang sisi atap rumah kemudi | Kaki dilas ke `mainDeck` & atap `wheelhouse` | Baja tahan karat / kuning keselamatan | — | [`📐`] |
| `pilotSign` | Tanda tulisan `PILOT` | Pelat huruf timbul kontras tinggi di lambung kiri-kanan & atap rumah kemudi | Menempel pada `hullBody` & atap `wheelhouse` | Putih / hitam kontras | — | [`📐`] |
| `navLights` | Lampu navigasi & identitas pandu | Lampu sisi merah/hijau + lampu puncak **Putih di atas Merah** (COLREG Rule 29) + lampu buritan | Pada sisi `wheelhouse` & `radarMast` | Kaca emisif merah/hijau/putih | — | [`📐` COLREG 29] |
| `liferaft` & `lifebuoy` | Rakit & pelampung penyelamat | 1 tabung liferaft di atap belakang + 2 pelampung torus oranye di sisi rumah | Diikat rak pada atap & dinding `wheelhouse` | Putih & oranye keselamatan | `0.01 m` | [`📐`] |
| `deckExhaust` | Lubang knalpot & ventilasi | Pipa knalpot transom + kisi udara ruang mesin di sisi rumah | Menempel pada transom & `wheelhouse` | `darkSteel` | — | [`❓`] |

---

## 5. Palet Warna & Kontras Material (`R-LOOK-01`)

| Skema (`livery`) | Lambung (`roughness 0.38`) | Rumah kemudi (`roughness 0.35`) | Tanda `PILOT` | Bawah air (`roughness 0.65`) | Label |
|---|---|---|---|---|---|
| `Oranye Keselamatan` *(default)* | Oranye cerah `#e04826` | Putih `#f0f2f2` | Putih di lambung, oranye di atap | Hitam-merah tua `#3a2020` | [`📐` standar pandu] |
| `Merah-Kuning` | Merah maritim `#c82820` | Kuning pandu `#f2b705` | Putih | Hitam `#222428` | [`📐` standar UK/Eropa] |
| `Kuning-Putih` | Kuning cerah `#e6a817` | Putih `#f0f2f2` | Hitam `#1b1e22` | Merah tua `#7c241d` | [`❓`] |

Fender keliling karet hitam matte (`#1b1d20`, `roughness 0.88`), dek anti-selip abu gelap (`#495057`, `roughness 0.85`), kaca rumah kemudi biru-gelap reflektif (`#182633`, `roughness 0.10`, `opacity 0.55`) agar kursi & konsol dalam tetap terbaca.

---

## 6. Parameter vs Konstanta vs Turunan (`R-PARAM-01`)

- **Parameter:**
  - `boatClass` (`Kelas kapal pandu`): `'Kompak 13 m'` | `'Standar 15 m'` *(default)* | `'Lepas Pantai 17 m'` — varian nyata ukuran pelabuhan kecil hingga lepas pantai [`📐`/`❓`].
  - `livery` (`Skema warna`): `'Oranye Keselamatan'` *(default)* | `'Merah-Kuning'` | `'Kuning-Putih'` — standar visibilitas tinggi kapal pandu [`📐`/`❓`].
- **Preset Nyata:**
  - **`Standar 15 m (Oranye)`** *(default)*: `Standar 15 m`, `Oranye Keselamatan` (acuan Damen Stan Pilot 1505).
  - **`Pelabuhan Kompak 13 m (Merah-Kuning)`**: `Kompak 13 m`, `Merah-Kuning`.
  - **`Lepas Pantai 17 m (Kuning-Putih)`**: `Lepas Pantai 17 m`, `Kuning-Putih` (acuan Damen Stan Pilot 1705).
- **Konstanta:** sudut kaca depan `22°`, kemiringan tiang radar `18°`, tinggi railing pandu `0,95 m`, ketebalan fender keliling `0,22 m`, `BEVEL = 0.01 m`.
- **Turunan:** panjang rumah kemudi (`0,38·loa`), zona dek depan (`0,32·loa`), diameter propeler, serta letak socket boarding & tambat dihitung otomatis dari `loa`, `beam`, `depth`, dan `draft`.

---

## 7. *Joint* & Fondasi Gerak (`R-KIN-01`)

| ID Joint | Label Indonesia | Jenis | Sumbu & letak *pivot* | Batas `min .. max` | Kecepatan nyata | Label |
|---|---|---|---|---|---|---|
| `rudderAngle` | Sudut kemudi | `rot` | Sumbu `Y` di poros kedua daun kemudi (serempak) | `-35° .. +35°` | ~`12°/s` (kapal cepat) | [`📐`] |
| `propSpin` | Putaran propeler | `fn` | Sumbu `X` poros kiri & kanan (berlawanan arah) | `0 .. 1` *(siklus)* | ~`800 rpm` (diperlambat visual) | [`📐`] |
| `radarSpin` | Putaran antena radar | `fn` | Sumbu `Y` di puncak `radarMast` | `0 .. 1` *(siklus)* | `24 rpm` | [`📐`] |
| `searchlightPan` | Arah lampu sorot | `rot` | Sumbu `Y` di dudukan lampu sorot atap depan | `-120° .. +120°` | ~`30°/s` | [`❓`] |
| `cabinDoor` | Pintu kedap buritan | `rot` | Sumbu `Y` di engsel tepi kanan pintu belakang | `0° .. 100°` | Manual | [`📐`] |
| `pilotLights` | Lampu pandu & navigasi | `fn` | Emisif lampu *White over Red*, sisi merah/hijau, & lampu sorot dek | `0 .. 1` | Instan | [`📐` COLREG 29] |

- **`demo(t)` (`t = 0..1`):** propeler & antena radar berputar kontinu; kemudi menyapu `-25° → +25° → 0°` (simulasi manuver merapat ke lambung kapal `K`); lampu sorot menyapu ke bahu kiri-kanan mencari tangga pandu; pintu buritan membuka-menutup singkat.

---

## 8. *Socket* (Titik Sambung)

| Nama *socket* | Tipe *socket* | Posisi (relatif ukuran utama) | Arah keluar | Pasangannya (aset lain) |
|---|---|---|---|---|
| `pilotBoardingPort` | `boarding_contact` | `(+0.26·loa, depth - draft + 0.15, -beam/2)` | `-Z` | Tangga pandu lambung kapal curah `K` |
| `pilotBoardingStbd` | `boarding_contact` | `(+0.26·loa, depth - draft + 0.15, +beam/2)` | `+Z` | Tangga pandu lambung kapal curah `K` |
| `hullFenderPort` | `hull_fender` | `(0, depth - draft, -beam/2)` | `-Z` | `F` Fender dermaga / `D` Dermaga |
| `bowMooring` | `mooring_line` | `(+0.42·loa, depth - draft + 0.35, -beam*0.28)` | `-Z` | `B` Bollard dermaga |
| `sternMooring` | `mooring_line` | `(-0.44·loa, depth - draft + 0.20, -beam*0.38)` | `-Z` | `B` Bollard dermaga |

---

## 9. Fitur Wajib untuk QC (T3, T4 & `R-LOOK-01`)

- [ ] Ukuran tepat sesuai 3 preset (`13 m` / `15 m` / `17 m`), haluan `+X`, muka air `y = 0` (`showSea: true`), lunas di `-draft`.
- [ ] Lambung *deep-V* mulus tanpa patahan (`R-SMOOTH-01`) dan air tidak tembus ke dek atau rumah kemudi (`R-WATER-01`).
- [ ] Fender karet tebal keliling menempel rapat tanpa celah pada bibir lambung (`R-MATE-02` ≤ 5 cm).
- [ ] Railing pegangan pandu di dek depan kokoh hingga bahu haluan; tangga/platform penyelamat buritan ada di transom.
- [ ] Rumah kemudi aerodinamis dengan kaca depan miring `22°` (bukaan fisik `R-MESH-01`), wiper, konsol dalam terbaca samar, dan pintu buritan membuka `100°` tanpa tabrakan.
- [ ] Tiang radar miring `18°` dengan scanner berputar, lampu identitas pandu **Putih di atas Merah**, lampu sisi merah (kiri)/hijau (kanan), dan tulisan `PILOT` terbaca jelas.
- [ ] 2 propeler 4 daun + 2 kemudi tidak tembus lambung pada seluruh rentang `-35°..+35°` (`R-COLL-02`).
- [ ] Anggaran kelas **Sedang** (≤ `60.000` segitiga, ≤ `90` mesh), 0 error konsol, 0 `Math.random()`/`Date.now()`.

---

## 10. Asumsi Terbuka (`❓`) & Pertanyaan Kemungkinan

**Daftar asumsi:**
- `❓` Varian `Kompak 13 m` dan tinggi puncak tiang radar (`4,9–5,9 m`).
- `❓` Warna default `Oranye Keselamatan` dengan rumah kemudi putih dan 2 variasi warna lainnya.
- `❓` Bentuk detail konsol interior dan platform boarding bahu haluan.

**Pertanyaan kemungkinan untuk user:**
1. Apakah ukuran default `15,0 × 4,8 m` (Damen Stan Pilot 1505) dengan warna oranye-putih sudah sesuai dengan kapal pandu pelabuhan yang diinginkan?
2. Apakah perlu tambahan *fender* ban/bantalan tambahan di bahu haluan, atau cukup fender karet D-profile tebal keliling?

---

- **Persetujuan user untuk mulai bangun:** `[ ] Belum` / `[ ] Disetujui (tanggal: ...)`
