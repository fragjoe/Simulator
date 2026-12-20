# Model Domain: Terminal Curah Kering Biji-Bijian

> Peta zona dermaga, relasi antar-aset, dan daftar *socket* bertipe untuk alur **bongkar**, **muat**, dan **skenario hujan**. Semua ukuran perkiraan diberi label `❓`, standar `📐`, keputusan user `👤`.

---

## 1. Konvensi Koordinat Dunia & Arah (`👤` + kode `quay`)

- **Sumbu `X`:** membentang sepanjang bibir dermaga (`-X` ke `+X`).
- **Sumbu `Y`:** ketinggian; `y = 0` = muka air rata-rata (*mean sea level*), lantai dermaga di `y = +3,5 m` [❓], dasar laut di `y = -14 m` (menyesuaikan kelas kapal: tongkang `-5 m` s.d. Panamax `-16 m` [📐]).
- **Sumbu `Z`:**
  - **`+Z` = sisi laut** (tempat kapal bersandar).
  - **`-Z` = sisi darat** (apron, jalur truk, jembatan timbang, hingga zona silo).
- **Arah kapal bersandar (`👤`):** haluan (*bow*) di `+X`, buritan (*stern*) di `-X`, sisi kiri (*port*) di `-Z` (menempel ke fender dermaga), sisi kanan (*starboard*) di `+Z` (menghadap laut), atas di `+Y`.

---

## 2. Empat Zona Terminal (Dari Laut `+Z` ke Darat `-Z`)

| Zona | Posisi `Z` (❓ perkiraan dari bibir dermaga `z = 0`) | Aset yang berada di zona ini | Peran utama |
|---|---|---|---|
| **Zona 1 — Perairan & Tambat (*Berth*)** | `z > 0` (sisi laut) | Kapal curah (`K`) / Tongkang (`N`), *Fender* (`F`), *Bollard* (`B`), Pemecah ombak (`P`, di mulut pelabuhan) | Menambatkan kapal dengan aman dan meredam benturan lambung saat pasang surut & bongkar muat. |
| **Zona 2 — Apron Dermaga & Rel Alat** | `z = 0` s.d. `-40 m` [❓] | Dermaga (`D`), *Grab Crane* (`G`), *Eco-Hopper* (`H`), *Ship Unloader* (`U`), *Shiploader* (`L`), *Conveyor* dermaga tertutup (`V`) | Area kerja utama serah terima muatan antara palka kapal dan jalur darat. |
| **Zona 3 — Koridor Transfer & Jalur Truk** | `z = -40 m` s.d. `-75 m` [❓] | Menara transfer *conveyor* (`V`), jalur jalan truk curah, **Jembatan Timbang** (`W`), Truk Curah (`T`) | Memisahkan arus *conveyor* dan arus truk, serta menimbang truk masuk/keluar (`80–120 t` [📐]). |
| **Zona 4 — Penyimpanan Tertutup** | `z = -75 m` s.d. `-140 m` [❓] | *Bucket Elevator* (`E`), jembatan galeri atas, deretan **Silo** (`S`) & Gudang tertutup (`S`), pos muat truk darat | Menyimpan gandum/jagung kering terlindung hujan & hama, sekaligus menyalurkan kembali ke dermaga saat muat. |

### Skema Tata Letak Ringkas

```text
  +Z (LAUT)
  ┌──────────────────────────────────────────────────────────┐
  │  ZONA 1: Kapal Curah / Tongkang (K)                      │
  │          ↕ tali (bollard B)   ↕ sentuhan (fender F)      │
  ├════════════════════ BIBIR DERMAGA (z = 0) ═══════════════┤
  │  ZONA 2: Dermaga (D) + Rel Alat                          │
  │    [Grab Crane G] → [Eco-Hopper H] ──┐                   │
  │    [Ship Unloader U] ────────────────┼→ [Conveyor V]     │
  │    [Shiploader L]  ←─────────────────┘   (tertutup)      │
  ├──────────────────────────────────────────────────────────┤
  │  ZONA 3: Jalur Truk (T) ↔ [Jembatan Timbang W]           │
  │          Menara Transfer Conveyor (V)                    │
  ├──────────────────────────────────────────────────────────┤
  │  ZONA 4: [Bucket Elevator E] ↔ [Silo & Gudang Tertutup S]│
  └──────────────────────────────────────────────────────────┘
  -Z (DARAT)
```

---

## 3. Daftar *Socket* Bertipe & Relasi Antar-Aset

Setiap *socket* memiliki tipe agar aset hanya tersambung ke pasangan yang masuk akal dan **tidak ada *socket* yatim**:

| Tipe *Socket* | Pemilik (Penyedia) | Pasangan (Pemakai) | Keterangan serah terima |
|---|---|---|---|
| `mooring_line` | `B` Bollard (`neck`), `D` Dermaga (`bollard_N`) | `K` Kapal (`chock_N`) | Titik ikat tali tambat menahan posisi kapal. |
| `hull_fender` | `F` Fender (`panelFace`), `D` Dermaga (`fender_N`) | `K` Kapal, `N` Tongkang (`portHullContact`) | Bidang sentuh lambung kiri kapal saat sandar. |
| `tow_line` | `N` Tongkang (`towPoint`, pelat segitiga tali kekang di haluan) | `A` Kapal tunda (`towHook`, mata kait tunda di dek buritan) | Titik tarik tongkang oleh kapal tunda; tali tunda kawat baja dari kait ke `towPoint`. |
| `rail_track` | `D` Dermaga (`seaRail`, `landRail`) | `U` Ship Unloader, `L` Shiploader, `H` Eco-Hopper rel, `G` Grab Crane rel | Jalur gerak *traveling* menyusuri sumbu `X` sepanjang palka. |
| `hatch_opening` | `K` Kapal (`hold_1` .. `hold_N`) | `G` Grab, `U` Ship Unloader (ujung hisap/leg), `L` Shiploader (ujung *trimming chute*) | Bukaan palka tempat biji diambil atau dituang; **terkunci saat hujan**. |
| `grain_drop` | `G` Grab (`grabMouth`), `H` Eco-Hopper (`dischargeChute`), `S` Silo (`bottomOutlet`) | `H` Eco-Hopper (`intakeMouth`), `V` Conveyor (`feedIn`), `T` Truk Curah (`cargoBedIn`) | Titik jatuh muatan biji-bijian oleh gravitasi. |
| `grain_intake` | `H` Eco-Hopper (`intakeMouth`), `V` Conveyor (`feedIn`), `E` Bucket Elevator (`bootIn`), `S` Silo (`roofInlet`) | `G` Grab, `U` Ship Unloader (`outChute`), `V` Conveyor (`dischargeOut`), `E` Bucket Elevator (`headOut`) | Titik masuk muatan ke mesin/wadah berikutnya. |
| `conveyor_link` | `V` Conveyor (`inlet` / `outlet`) | `H` Eco-Hopper, `U` Ship Unloader, `L` Shiploader, `E` Bucket Elevator, `S` Silo | Sambungan tertutup tahan hujan & debu antar-segmen jalur biji. |
| `truck_lane` | `H` Eco-Hopper (`underBay`), `W` Jembatan Timbang (`deckEntry`/`deckExit`), `S` Silo (`truckLoadBay`) | `T` Truk Curah (`wheelCenter`) | Jalur lintasan dan titik berhenti truk curah. |
| `nav_aid` | `P` Pemecah ombak (`navLight`) | Lampu suar navigasi (opsional) | Titik pasang rambu di kepala pemecah ombak. |
| `shore_tie` | `P` Pemecah ombak (`root`) | Daratan / pantai | Titik sambung pangkal pemecah ombak ke darat. |

---

## 4. Peta Alur Serah Terima (3 Mode Skenario)

### Mode 1 — Bongkar (*Unloading*)
1. Kapal (`K`) bersandar ke `F` Fender & diikat ke `B` Bollard → tutup palka dibuka.
2. **Jalur Grab + Eco-Hopper:** `G` Grab Crane (atau crane kapal) menyendok biji dari `hatch_opening` → menuang ke `H` Eco-Hopper (*flex-flap* membuka & filter debu aktif) → turun ke `V` Conveyor tertutup **atau** mengisi `T` Truk Curah di kolong *hopper*.
3. **Jalur Ship Unloader:** `U` Ship Unloader menurunkan pipa penyedot / *marine leg* ke `hatch_opening` → mengalirkan biji kontinu ke `V` Conveyor dermaga tertutup.
4. **Menuju Penyimpanan:** `V` Conveyor (atau `T` Truk Curah melewati `W` Jembatan Timbang) membawa biji ke `E` Bucket Elevator → diangkat vertikal ke puncak `S` Silo / Gudang Tertutup.

### Mode 2 — Muat (*Loading*)
1. Katup bawah `S` Silo membuka ke `V` Conveyor bawah → diangkat `E` Bucket Elevator menuju `V` Conveyor dermaga tertutup.
2. `L` Shiploader bergeser di `rail_track` (`D`) menuju `hatch_opening` target, menurunkan *boom* (*luffing*) dan memanjangkan *telescopic trimming chute* mendekati dasar/tumpukan palka → biji mengalir pelan masuk palka kapal (`K`).

### Prosedur Sandar & Berangkat Kapal (dipakai simulasi `src/sim/skenario.js`, §159)
1. **Sandar:** kapal pandu (`PB`) menjemput lebih dulu. **Dua kapal tunda (`HT`)** menempel di kiri & kanan badan kapal, sekitar **±45 m dari tengah kapal** (dekat titik putar, agar dorongan efektif memutar lambung). Kapal besar **menunggu kedua tunda menempel** sebelum berputar atau mendekat ke dermaga. 📐 (praktik umum pemanduan) · jarak ±45 m ❓
2. **Berangkat:** setelah tali dilepas, tunda **menarik kapal menjauh dari dermaga** lebih dulu, lalu kapal **berputar di kolam putar**, bukan di depan dermaga. Alasannya, lingkar putar lambung Panamax ±116 m akan menyapu bibir dermaga. Setelah lurus menghadap alur, kapal melaju bertahap sampai keluar alur. 📐 · kecepatan akhir 6 m/dtk (±12 knot) ❓ dipercepat untuk tontonan, aslinya di alur pelabuhan umumnya lebih pelan.
3. **Jarak aman kapal kecil:** kapal pandu & tunda memutari haluan/buritan dengan jarak **±22 m** dari badan kapal besar, tidak pernah melintas di bawah/menembus lambung. ❓

### Urutan Siaga Alat Saat Kapal Datang & Pergi (dipakai `src/sim/alat-sim.js`, §159)
1. **Selama berlayar & menunggu:** palka tertutup, semua alat di parkir dengan boom/kaki terlipat. 📐
2. **Kapal datang:** kapal tambat → **palka dibuka** → alat **berjalan dari parkir** (eco-hopper di jalur apron, mobile crane mundur ke posisi kerja, shiploader/unloader bergeser di rel) → kaki penopang (*outrigger*) turun → boom naik → kerja. 📐
3. **Kerja (Bongkar):** mobile crane `G` mengambil dari palka 4 ke eco-hopper H2 (±42 dtk/siklus ❓); crane kapal #2 mengambil dari palka 2 ke H1 (±37 dtk/siklus ❓). Crane kapal **hanya ada di kapal ber-crane** (mis. Supramax/*geared*); Panamax di preset P1 tidak punya crane dek. Isi palka berkurang saat bongkar dan bertambah saat muat. 📐
4. **Kapal pergi (urutan terbalik):** aliran berhenti → grab dikosongkan & disimpan → **palka ditutup** → alat kembali ke parkir/pose awal → kapal berangkat. 📐
5. Kecepatan jalan shiploader/unloader di rel dipercepat (±2 m/dtk) agar tidak terlalu lama ditonton; aslinya jauh lebih pelan. ❓

### Mode 3 — Skenario Hujan (`👤`)
1. Pemicu hujan aktif → aliran biji di `G` / `U` / `L` dihentikan segera.
2. Lengan `G` / `U` / `L` ditarik mundur/naik ke posisi parkir aman di atas dermaga (keluar dari ruang `hatch_opening`).
3. Tutup palka `K` (*folding* atau *side-rolling* sesuai kelas kapal) menutup rapat.
4. Jalur `V` Conveyor tertutup, `E` Bucket Elevator, dan `S` Silo tetap aman melanjutkan pemindahan internal tanpa terkena air.

---

## 5. Pertanyaan Kemungkinan untuk Langkah 8 (Aset Pertama)

1. **Kandidat aset pertama** yang paling ideal untuk menguji alur lengkap (*referensi → spek → bangun → QC*) adalah **`H` Eco-Hopper** (ukuran sedang, siluet khas terminal biji-bijian, punya *joint* sirip karet/pintu buang, *socket* atas & bawah yang langsung menghubungkan *grab*, *conveyor*, dan truk) — atau **`S` Silo** / **`W` Jembatan Timbang**.
2. Sebelum masuk ke Langkah 8, apakah ada foto referensi milik Anda sendiri (`📷`) untuk aset pertama yang dipilih, atau kita kumpulkan dari datasheet pabrikan (`📐`) terlebih dahulu?
