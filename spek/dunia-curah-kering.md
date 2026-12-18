# Spesifikasi Blueprint: Dunia Terminal Curah Kering (Baru · WebGPU)

> Dokumen rancangan tata letak spasial **Area Curah Kering** (`👤`) yang tersinkron 1:1 dengan sumber kebenaran `src/dunia/layout.js` & `src/dunia/jaringan-curah.js` (`📐`/`👤`/`❓`), dilengkapi **Blueprint 2D Interaktif Cek Alur Jalan** di `blueprint.html` (`http://localhost:5173/blueprint.html`).
>
> **Status:** Terbangun & lulus `node tools/qc/qc.mjs dunia` (`0` error, `0` warning, `0` overlap di WebGPU & WebGL2, `0` konflik jalan).

---

## 1. Keputusan Utama & Konvensi Koordinat (`👤`)

| Item | Ketetapan Aktual (`src/dunia/layout.js`) | Sumber |
|---|---|---|
| **Blueprint Interaktif 2D** | `blueprint.html` (`http://localhost:5173/blueprint.html`) mengimpor koordinat, `ROAD_WAYPOINTS`, & `SH_ATRET_BAYS` langsung dari `src/dunia/layout.js`. Mendukung 6 rute Cek Alur Jalan, simulasi truk gandeng `16 m` & truk pendek Tipper 6×4 `9,3 m` (manuver **ATRET** mundur masuk `SH1..SH4`), serta audit geometri jalan *live* (`0` konflik) | 👤 / 📐 |
| **Koordinat dunia & `R-COORD-01`** | `1 unit = 1 m`; `Y = 0` = MSL; `Y_DECK = +3,50 m`; `SEA_DEPTH = -20,0 m`; `Z_FENDER = +1,35 m`. Tangan kanan Three.js (`+Y` atas): **`+Z` = Laut (Atas)**, **`-Z` = Darat (Bawah)**, **`+X` = Barat (Kiri: Dermaga Barat & Silo)**, **`-X` = Timur (Kanan: Gudang & Antrian)**. Peta 2D memakai `sx = -x` (anti-*mirror*) | 👤 / 📐 |
| **Dermaga Utama (`Z = 0`, 420 m)** | **Khusus Eco-Hopper → Truk Langsung (`0` conveyor di Dermaga Utama).** Rel 12 m (`Z = -3,5` & `-15,5 m`, `X = -198..+198`); `H1/H2` melayani bongkar crane dek Supramax (`P2`) & `G+H1` melayani bongkar Tongkang (`P3`) langsung ke bak truk di lajur `Z = -8,0 m` | 👤 |
| **Dermaga Beton Barat 2 Sisi (`+X`)** | **`X = +210..+265 m, Z = 0..+290 m`** (pusat seluruh jaringan conveyor pelabuhan):<br>• **Sisi Luar / Barat (`+265`):** Rel `WEST_UNLOAD_RAIL` (`+261,5/+249,5`) untuk **Ship Unloader `U`** → *open traveling hopper* → `V_west_pier_unload` → tanjakan 15° `V_west_pier_lift` → galeri masuk ke Silo.<br>• **Peron Timur / Sisi Dalam (`+210`):** Rel `WEST_RAIL` (`+213,5/+225,5`) untuk **Shiploader `L`** (`slew 45°, luff 8°, shuttle 0, chute 0.62` → `chuteOutlet (191,1, 8,4, 187,9)` tepat di tengah palka #3 `SHIP_load`) | 👤 / 📐 |
| **Alur Curah Silo Datar (`S1..S4` & `SE1..SE4`)** | • **ALUR MASUK (Conveyor ATAS):** disuplai dari **2 sumber** — (a) Bongkar Kapal `U` Dermaga Barat (`X_pier_unload → X_west_unload → E_west` ke atap `SE4..SE1` + `X_inbound_sw → V_inbound_south → V_rp_to_ein → E_in`), dan (b) **Receiving Pit `RP_pit` & `RP_pit_2`** (rata aspal `Z = -126`, kolektor `V_rp_collector → V_rp_to_ein → E_in`). Kepala `E_in` (2-arah) mengisi atap `S4..S1` (`V_silo_roof_old`) **dan** atap `SH1..SH4` (`V_ein_to_sh → V_sh_roof` + 4 corong jatuh vertikal 90°).<br>• **ALUR KELUAR (Corong BAWAH 1 bentang penuh → Muat Kapal `L`):** **seluruh 8 silo datar** (`V_reclaim_south` 77,8 m 1 bentang lurus masuk ke dalam **`X_reclaim_south`** + `E_reclaim_south` 14 m → galeri tinggi atas `V_reclaim_cross` 11,65 m → bergabung di **`X_reclaim_north`** bersama `V_reclaim_north` 77,8 m + `E_reclaim_north` 14 m) menuju galeri atas `V_reclaim_to_load` (9,85 m) masuk penuh ke dalam **`X_load (+243,30, -25,80)`** → `V_load_to_west` (8,15 m) → **`X_west (+215,5, -25,80)`** → `V_pier_approach` (6,45 m) → **`X_pier`** → corong vertikal dalam menara → `V_west_pier_load → L_loader`. Seluruh 8 menara memakai mode *through-wall* (kepala/motor/ekor conveyor masuk di dalam menara) | 👤 / 📐 |
| **Silo Corong `SH1..SH4` (Atret)** | **1 jalan pinggir 1-arah** (`X = +124`, Utara `+Z`) + pelataran beton lebar `17,5 m` (`X = +124..+141,5`) dengan 4 petak manuver **ATRET** khusus **Truk Pendek Tipper 6×4 (`9,3 m`)**: maju lewat petak → mundur (*atret*) masuk kolong `SH1..SH4` → isi → maju keluar kembali ke `X = +124 → Z = -46 → X = +96` | 👤 |
| **Sirkulasi Kendaraan 1 Arah** | **0 lawan arus:** Koridor pulang Selatan di `X = +96` terpisah `28 m` dari jalan pinggir `SH` (`X = +124`); `GP (-114,8)` selaras `IN_GP (-118)`; Bypass di `X = -104`; Staging Yard di `Z = -156,5` (bebas `Z = -166`); `W_in (-72,-134)` & `W_out (+38,-152)` 0,00 m selisih aspal; `GH (-18,-182)` sejajar pagar | 👤 / 📐 |

---

## 2. Denah Tata Letak Master (`R-COORD-01`: `+X` Kiri/Barat · `-X` Kanan/Timur · `+Z` Atas/Laut)

```text
                                 +Z (LAUT / ALUR PELAYARAN)
          =========[P Breakwater Barat]=== (Alur NB Merah +75 | Hijau -55) ===[P Breakwater Timur]=========
   (SHIP_unload) │                 │ (SHIP_load)
   X=+282,Z=+160 │ DERMAGA BARAT   │ X=+192,Z=+160         KAPAL UTAMA (Panamax/Supramax/Barge)
    [U + Hopper] │ +265       +210 │  [L Muat → Palka #3]   Sandar Z=+1,35 m (X=0)
    V_pier_unl ▼ │  V_pier_lift ▼  │ ▲ V_west_pier_load     (PB/HT1/HT2/FC parkir di timur -X)
                 │ [X_pier_unload] │ [X_pier +215.5,+6]
  ═══════════════╧══════╪══════════╪══ BIBIR DERMAGA UTAMA (Z = 0, 420 m · 0 CONVEYOR!) ══════════════════
  LAPIS 1 APRON  │      │ [VT VTS] │ [Parkir G/H1/H2 +134]  ◄═ Lajur H1(+25)/H2(-5) Z=-8,0 ═◄  [Lingkar
  (Z=0..-48)     │      │ +235,-10 │     (0 conveyor!)       Rel Utama 12m (Z=-3.5 & -15.5)     Timur
                 │      ▼ [X_load]─►[X_west +215.5,-25.8]  (KELUAR: 8 Silo → X_reclaim → Muat L)
  ═══════════════╪══════╪══════▲═══╪══════════════════════════════════════════════════════════════════════
  LAPIS 2        │      │ V_reclaim_to_load (15°, X=+243.3)
  SIMPAN & OLAH  │      │      ▲
  (Z=-48..-126)  │ [X_west_un]─►[E_west]──── SE4..SE1 (Z=-73) ───┐    [SH4..SH1] ◄─ ATRET ◄─ Jalan Pinggir
                 │  +255.5,-73  +247.5   [X_rec_N +243.3,-61.4]──┤    +141.5 (V_sh_roof)     X=+124 (↑)
                 │      ▼                     ▲ (V_reclaim_cross)│       ▲                   Koridor Pulang
                 │      │       ┌────────── S1..S4 (Z=-102) ◄──[E_in]───┘                   X=+96 (↓)
                 │      │       │        [X_rec_S +243.3,-90.4] +154,-101.45                [CB -61.5]
                 │ [X_inb_sw]───┴── V_inbound_south (-114.5) ───►▲                           [Gudang -92]
                 │  +255.5,-114.5   V_rp_collector (-117.5) ────►┘                           [BU1/2 · FL]
                 │               ◄══ [RP2 +220] ◄══ [RP1 +178] ══◄ (C_RP RATA ASPAL Z=-126)
  ═══════════════╪════════════════════════════════════════════════════════════════════════════════════════
  LAPIS 3        │   ──► Koridor Keluar OUT (Z=-152) ──► [W_out +38,-152]    [W_in -72,-134] ◄── [GP -114.8]
  GERBANG &      │                                              │           [Staging 6 Slot Z=-156.5]
  TIMBANG        │                                              ▼             (Jalan Masuk Z=-166 bebas!)
  (Z=-126..-206) │                                    [GH -18,-182: Keluar -14.6 | Masuk -21.4]
                 └──────────────────────────────────────────────┴─────────────────────────────────────────
                                         -Z (JALAN AKSES LUAR / DARAT)
```

---

## 3. Penempatan Terukur Aset (Sinkron dengan `src/dunia/layout.js` & `jaringan-curah.js`)

### A. Perairan, Dermaga, & Alat Dermaga (`+Z` & `Z = 0`)

| Kode | Aset (Jumlah) | Posisi Aktual `(X, Z)` | Keterangan |
|---|---|---|---|
| `D` | **Dermaga Utama + Dermaga Barat** | Utama `X = -210..+265, Z = 0..-48` (`420 m` kerja); Dermaga Barat `X = +210..+265, Z = 0..+290` (`290 m`) | Dermaga Utama 0 conveyor; Dermaga Barat 2 sisi untuk Bongkar `U` (`+265`) & Muat `L` (`+210`) |
| `VT` | **Menara Radar VTS (27 m)** | `(+235,50, -10,00)` (`Y = 3,50 m`) | Headland pangkal Dermaga Barat — pandangan 360° & 0 tumpang tindih dengan `X_load`/`CB`/`S_warehouse` |
| `U` | **Ship Unloader** | Kerja `(+255,5, +160)` · Parkir `(+255,5, +250)` | Bongkar `SHIP_unload` ke *open traveling receiving hopper* (`V_uTravelingHopper`) di atas `V_west_pier_unload` |
| `L` | **Shiploader** | Kerja `(+213,5, +163,5, slew 45°, luff 8°, chute 0.62)` · Parkir `(+213,5, +250)` | `chuteOutlet (191,13, 8,44, 187,87)` tepat di tengah palka #3 `SHIP_load` |
| `G` / `H` | **Grab Crane (1) & Eco-Hopper (2)** | Parkir `G (+148,-18)`, `H1 (+119,-17)`, `H2 (+132,-17)`; Kerja Truk `H1 (+25,-8)`, `H2 (-5,-8)`; Kerja Tongkang `P3`: `H1 (-45,-8)` | Seluruh mode Dermaga Utama (`P2`, `P3`) khusus Eco-Hopper → Truk Langsung di `Z = -8,0 m` |

### B. Jaringan Silo, Elevator, Menara Transfer, & Receiving Pit (`src/dunia/jaringan-curah.js`)

| Kode | Aset (Jumlah) | Posisi Aktual `(X, Z)` (`Y = 3,50 m`) | Peran Alur Masuk (Biru) / Keluar (Oranye) |
|---|---|---|---|
| `S` | **8× Silo Datar Ø 18 m** | `S1..S4`: `X = +228/+208/+188/+168, Z = -102`; `SE1..SE4`: `X = +168/+188/+208/+228, Z = -73` | Masuk dari atap (`V_silo_roof_old` / `V_silo_roof_west`); Keluar dari corong bawah → `X_reclaim_south`/`X_reclaim_north` → `V_reclaim_to_load` → `X_load` → Muat `L` |
| `SH` | **4× Silo Corong Atret** | `SH1..SH4`: `X = +141,5, Z = -94,0 / -84,5 / -75,0 / -65,5` | Diisi dari atap via `V_sh_roof` (4 corong jatuh vertikal 90°); muat Truk Pendek Tipper 6×4 (`9,3 m`) atret dari `X = +124` |
| `E` | **4× Bucket Elevator** | `E_in (+154,-101,45, 24 m)` · `E_west (+249,2,-73, 24 m)` · `E_reclaim_south (+246,8,-90,4, 14 m)` · `E_reclaim_north (+246,8,-61,4, 14 m)` | `E_in` & `E_west` (Masuk atap silo); `E_reclaim_south`/`north` menempel di `X_reclaim_*` mengangkat reclaim ke galeri tinggi atas |
| `X` | **9× Transfer Tower** | **Masuk:** `X_pier_unload (+255,5,+6)`, `X_west_unload (+255,5,-73)`, `X_inbound_sw (+255,5,-115,6)`, `X_rp_junction (+150,9,-116,6)`<br>**Keluar:** `X_reclaim_south (+243,3,-90,4)`, `X_reclaim_north (+243,3,-61,4)`, `X_load (+243,3,-25,8)`, `X_west (+215,5,-25,8)`, `X_pier (+215,5,+6)` | Semua galeri menapak di `Y_DECK = 3,50 m` (`0` tapak melayang), mode *through-wall* berportal dinding (seluruh proses transfer & motor/ekor ada di dalam menara) |
| `RP` | **2× Receiving Pit Rata Aspal** | `RP_pit (+178, -126)` & `RP_pit_2 (+220, -126)` (`rotY = 180°`) | Menempel rata aspal `C_RP (Z = -126)`, bebas `S1..S4` (`+5,66 m`), disedot `V_rp_collector → V_rp_to_ein → E_in` |

### C. Area Tengah Multipurpose, Gudang Timur, Pengemasan, Gerbang, & Timbang (`src/dunia/gudang-gerbang.js`, `dermaga.js`)

| Kode | Aset | Posisi Aktual `(X, Z)` (`Y = 3,50 m`) | Keterangan |
|---|---|---|---|
| `WH` | **Transit Shed Tengah (`64×30 m`)** | `WH_transit (+53,50, -75,00, rotY = 0°)` | 6 pintu tembus 2 sisi (`±Z`): 3 pintu Utara hadap Dermaga Utama (`Z = -46`), 3 pintu Selatan hadap jalan internal `E_MATERIAL (Z = -106)` |
| `MS` / `C` | **Open Material Yard & Petikemas** | Yard Utara `X = -31..+12, Z = -60..-91` · Selatan `X = +14..+42, Z = -124` · Blok `C_40` `(+72,-123,5/-120,2)` & `C_20` `(+55,5,-123,5/-120,2)` | 20 tumpukan material non-bubuk (rak H-beam, rak pipa, pelat baja, koil, pipa, rebar, batako, palet) + 6 petikemas 2-lapis (`InstancedMesh`) |
| `G2` | **MHC Blok Kait 144 t (`hook`)** | `G2_hook (+62,00, -22,50, Biru)` | Crane mobile blok kait di Apron Utama tepat di depan Transit Shed & Open Yard untuk bongkar-muat baja/pipa/koil |
| `S` / `WL` | **Gudang Curah Datar Besar & Wheel Loader** | `S_warehouse (-88,00, -65,50, 30×18 m, rotY = 180°)` · `WL_1 (-88,00, -90,00, High-Lift)` | Zona Timur khusus curah kasar non-bubuk (biji kasar/pupuk/agregat), pintu hadap Selatan (`-Z`) ke pelataran `WL_1` |
| `WH` / `BU` | **Hub Logistik Timur & 2× Bagging** | `WH_hub (-126,50, -66,50, 3 dock, rotY = 180°)` · `BU1 (-120,-92)`, `BU2 (-110,-92)` | Pengemasan karung `50 kg` & *Big Bag* `1 t` + simpan palet siap kirim; plat beton Timur bebas jalan `Z = -110` |
| `FL` / `FT` | **4× Forklift & 3× Truk Flatbed** | `FL1/2` Timur (`5 t`), `FL3` Open Yard (`7 t`), `FL4` Transit (`5 t`); `FT_1` Timur, `FT_2` Staging, `FT_3` Semi-Trailer `40 ft (+24,-117,5)` | Melayani pemuatan material baja/pipa/palet di Area Tengah & karung di Zona Timur |
| `CB` / `VT` | **Pulau Kendali (`CB + VT`)** | `CB (-61,49, -71,82)` · `VT (-44,00, -72,00)` | Pulau komando di atas `controlPlazaConcretePad` di antara Zona Timur & Zona Tengah |
| `GH` / `GP` / `W` | **Gerbang, Grain Probe, & Timbangan** | `GH (-18,00, -182,00)` · `GP (-114,80, -146)` · `W_in (-72, -134)` · `W_out (+38, -152)` | `GH` 6 lajur sejajar pagar ISPS `Z = -182`; `GP` tepat di `IN_GP (-118)`; dek `W_in`/`W_out` 0,00 m segaris aspal |
| — | **Staging Yard (6 Slot)** | `X = -43..-98, Z = -156,5` | Di utara jalan masuk `Z = -166` (celah aman `9,5 m`, 0 halangan) |

---

## 4. Jaringan Jalan Satu Arah (`ROAD_WAYPOINTS` & `SH_ATRET_BAYS`)

Seluruh ruas jalan dan petak atret diverifikasi di `blueprint.html` dengan hasil **`0` konflik lawan arus & `0` benturan objek**:

1. **`IN_GP` & `IN_BYPASS` (lebar `8,8 m`):** Masuk `GH (-21,4)` → `Z = -166` (selatan Staging Yard) → naik Utara lewat kolong boom `GP (X = -118)` atau Bypass (`X = -104`) → `W_in (-72, -134)` → `(-42, -134)`.
2. **Cabang `A_APRON` (lebar `8,2 m`):** `(-42,-134) → (-28,-110) → (-152,-110) → (-152,-8,0) → (+96,-8,0)` (kolong Eco-Hopper `H2`/`H1`) `→ (+96,-152)`.
3. **Cabang `B_HOPPER` + `SH_ATRET_BAYS` (lebar `8,8 m`):** 1 jalan pinggir 1-arah `(-42,-134) → (+124,-134) → (+124,-46) → (+96,-46) → (+96,-152)`. Truk pendek **Tipper 6×4 (`9,3 m`)** melaju di `X = +124` melewati petak (`pullPastZ`), **ATRET (mundur)** masuk kolong `SH1..SH4 (+141,5)` di atas pelataran beton `17,5 m`, mengisi curah, lalu maju keluar kembali ke `X = +124`.
4. **Cabang `C_RP` (lebar `8,8 m`):** `(-42,-134) → (+160,-134) → (+174,-152) → (+248,-152) → (+248,-126) → (+148,-126)` (melintas rata aspal tepat di atas kisi bawah truk `RP_pit_2` & `RP_pit`) `→ (+148,-152)`.
5. **Cabang `D_BAGGING` (lebar `8,8 m`):** `(-42,-134) → (-28,-110) → (-134,-110) → (-152,-98) → (-152,-46) → (+96,-46) → (+96,-152)`.
6. **Cabang `E_MATERIAL` (lebar `8,4 m`, Rute 6 Area Tengah):** `(-42,-134) → (-6,-134) → (-6,-106) → (+96,-106)` (menyusuri sisi selatan Open Material Yard & pintu selatan Transit Shed `WH_transit` serta kantong Flatbed/Petikemas) `→ (+96,-152)`.
7. **Koridor `OUT` (lebar `8,8 m`):** `(+148,-152) → (+2,-152)` (melewati `W_out +38,-152`) `→ (-14,6,-168) → (-14,6,-206)` (`GH laneOut`).

---

## 5. Struktur Modular & Status QC

- **Kode:** `src/dunia/` (`index.js`, `layout.js`, `perairan.js`, `dermaga.js`, `daratan.js`, `jaringan-curah.js`, `gudang-gerbang.js`, `armada-kapal.js`, `optimasi.js`) + `blueprint.html`.
- **QC Lulus:** `node tools/qc/qc.mjs dunia` (`100% PASS` WebGPU & WebGL2, `0` overlap, `0` tapak melayang), `node tools/qc/cek-dokumen.mjs` (`0` error), dan verifikasi visual `http://localhost:5173/blueprint.html` di browser Orca (`0` error konsol, `0` konflik jalan, patuh `R-COORD-01`).
