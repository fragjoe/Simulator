# Spesifikasi Dunia Terminal: Terminal Curah Kering Biji-Bijian (`src/dunia/`)

> **Status:** Disetujui (10 Desember 2026) — Pembangunan `src/dunia/` dengan arsitektur 2 lapis modular (`inti/` + `terminal/curah-kering/`)
> **Ruang lingkup:** Rakitan dunia 3D **Terminal Curah Kering Biji-Bijian (Gandum & Jagung)** yang menggabungkan seluruh **16 aset** eksisting (`D, F, B, P, K, N, A, G, H, U, L, V, E, S, T, W`) ditambah 3 aset properti/transfer pakai-ulang (`transfer-tower`, `high-mast-light`, `rail-buffer`) beserta elemen lingkungan bersama di `src/dunia/`.
> **Aturan sumber:** `👤` keputusan/arahan user · `📐` standar/domain/audit kode eksisting · `❓` asumsi yang perlu dikonfirmasi.

---

## 1. Tujuan & Konsep Umum

Dunia terminal ini adalah **pelabuhan *custom* untuk video edukasi** (tidak meniru satu pelabuhan tertentu) yang dirancang agar masyarakat umum dapat melihat seluruh alur bongkar muat biji-bijian dari laut ke darat dalam satu pandangan logis [`👤` `lingkup.md` §1].

Seluruh ukuran, ketinggian, dan titik sambung (*socket*) di dokumen ini diambil langsung dari **audit kode 16 aset eksisting** (`src/assets/`) sehingga tidak ada tebakan ukuran, tidak ada alat melayang, dan tidak ada benturan antar-aset [`📐`].

---

## 2. Sistem Koordinat Dunia & Patokan Ketinggian (`R-SCALE-01`)

- **Skala:** `1 unit = 1 meter` [`📐`].
- **Sumbu `X` (sepanjang bibir dermaga):** `-X` arah barat (buritan kapal) → `+X` arah timur (haluan kapal) [`👤` `model-domain.md` §1].
  - **Dermaga Utama (Tambatan 1):** `x = -150 m` s.d. `+150 m` (panjang total `300 m` [`❓`], cukup untuk kapal terbesar `K` Panamax sepanjang `229 m` [`📐`] beserta ruang tali tambat ±`35 m` di haluan & buritan).
  - **Dermaga Samping / Tambatan Tongkang (Tambatan 2, opsional):** `x = -260 m` s.d. `-150 m` (panjang `110 m` [`❓`], cukup untuk Tongkang `N` `300 ft = 91,44 m` [`📐`] dan manuver Kapal Tunda `A`).
- **Sumbu `Z` (dari laut ke darat):**
  - `z = 0,00 m` = **bibir dermaga (*quay coping line*)** [`📐` `model-domain.md` §2].
  - **`+Z`** = sisi **laut** (fender, kapal bersandar, kapal tunda, pemecah ombak).
  - **`-Z`** = sisi **darat** (apron dermaga, rel alat, jalan truk & jembatan timbang, hingga zona silo).
- **Sumbu `Y` (ketinggian / datum vertikal):**

| Patokan Elevasi | Nilai `Y` Dunia | Dipakai Oleh | Sumber |
|---|---|---|---|
| **Dasar laut dunia (*seabed*)** | **`y = -17,00 m`** | Dasar kolam pelabuhan (diperdalam dari `-14,0 m` bawaan `D` agar Panamax penuh `draft = 14,5 m` + surut `-1,2 m` tetap aman `1,3 m`) | `📐` + `❓` |
| **Muka air laut rata-rata (MSL)** | **`y = 0,00 m`** | Permukaan laut tunggal, `D`, `P`, `K`, `N`, `A` (berubah sesuai pasang surut `-1,2 .. +1,2 m`) | `📐` |
| **Tengah panel fender** | **`y = +2,00 m`** | `F` Fender di dinding dermaga (panel tinggi `2,20 m` → rentang `+0,90 .. +3,10 m`) | `📐` |
| **Lantai apron dermaga & daratan** | **`y = +3,50 m`** | Lantai beton Zona 2, jalan aspal Zona 3, pelataran Zona 4, dan alas semua aset darat (`B, G, H, V, E, S, W, T`) | `📐` (`D.top`) |
| **Puncak rel alat dermaga** | **`y = +3,60 m`** | Puncak rel `seaRail`, `midRail`, `landRail` (tinggi rel `0,10 m` di atas apron `3,50 m`); alas roda `L` di `3,60 m`, alas `U` di `3,535 m` (`3,60 - 0,065`) | `📐` |

---

## 3. Tata Letak 4 Zona Terminal

| Zona | Rentang `Z` Dunia | Rentang `X` Dunia | Elevasi Lantai `Y` | Aset di Dalam Zona | Fungsi Utama |
|---|---|---|---|---|---|
| **Zona 1 — Perairan & Tambat** | `z = 0` s.d. `+220 m` [`❓`] | `-260 .. +280 m` | `y = 0,00 m` (air), `-17,0 m` (dasar) | `K` Kapal Curah, `N` Tongkang, `A` Kapal Tunda, `F` Fender, `B` Bollard, `P` Pemecah Ombak | Menyandarkan kapal/tongkang, meredam benturan lambung, dan melindungi kolam pelabuhan dari ombak. |
| **Zona 2 — Apron Dermaga & Rel Alat** | `z = 0` s.d. `-40 m` [`📐`] | `-260 .. +150 m` | `y = +3,50 m` (apron), `+3,60 m` (rel) | `D` Dermaga, `G` Grab Crane, `H` Eco-Hopper, `U` Ship Unloader, `L` Shiploader, `V` Conveyor dermaga | Area serah terima muatan antara palka kapal dan jalur darat (bongkar & muat). |
| **Zona 3 — Koridor Transfer & Jalur Truk** | `z = -40` s.d. `-75 m` [`❓`] | `-150 .. +150 m` | `y = +3,50 m` (jalan aspal) | `V` Conveyor galeri melayang (`y = +9,95 m`), `W` Jembatan Timbang, `T` Truk Curah, jalan 2 lajur | Memisahkan arus truk curah (bawah) dan jalur *conveyor* tertutup (atas), serta penimbangan truk. |
| **Zona 4 — Penyimpanan Tertutup** | `z = -75` s.d. `-135 m` [`❓`] | `-150 .. +150 m` | `y = +3,50 m` (pelataran beton) | `E` Bucket Elevator (2 menara), `S` Silo Flat-Bottom (3), `S` Silo Hopper-Bottom (2), `S` Gudang Datar (1) | Menyimpan gandum/jagung terlindung hujan & hama, sekaligus menyalurkan balik ke dermaga saat muat. |

### Skema Tampak Atas (Denah Koordinat Dunia)

```text
                       +Z (LAUT / KOLAM PELABUHAN)
   -X (BARAT) ◄───────────────────────────────────────────────────► +X (TIMUR)

                                                       [P] Pemecah Ombak
                                                       (x:+160..+260, z:+90)
   [A] Kapal Tunda (x:-145, z:+38)
       └─ tali tunda ─► [N] Tongkang 300ft (x:-205, z:+13.52)
                                [K] Kapal Curah Panamax (x:0, z:+17.46, LOA 229m)
                                     ↕ tali (B)   ↕ panel fender (z:+1.33)
  ═══ ZONA 1 / 2 ══════════════ BIBIR DERMAGA (z = 0.00) ═════════════════════
  [Tambatan 2: x:-260..-150]    [Tambatan 1: D Dermaga 300m, z: 0..-40, y:+3.50]
                                ─── rel laut (z:-2.50, y:+3.60) ──────────────
         [L] Shiploader (x:-45)     [U] Ship Unloader (x:+4.25) [G] Grab (x:+62)
                                ─── rel tengah 12m (z:-14.50) ────────────────
        [TT_load_3](x:-56) ◄──┐        └─► [V_unload_apron]     [H] Eco-Hopper
                              │            (x:-5.8, z:-8.5)         (x:+82, z:-18)
                                ─── rel darat 30.48m (z:-32.98) ──────────────
  ═══ ZONA 2 / 3 ═════════════════════ z = -40.00 ════════════════════════════
             ▲ [V_load_gal]             ▼ [V_unload_gal]            │ Belok R=12m
             │ (x:-56, y:+9.95)         │ (x:-19, y:+9.95)          │ (x:66)
             │                          │                           ▼
             │  Jalan Truk Zona 3 (z:-56) ──────────► [W] Jembatan Timbang (x:+124, rotY:0°) ─► Gerbang Timur
             │                                        (roadEntry +100.33 ─► roadExit +147.67)
  ═══ ZONA 3 / 4 ═════════════════════ z = -75.00 ════════════════════════════
     [S_wh] Gudang       [E1] (x:-19)    [E2] (x:+3)     [S_hop1]    [S_hop2]
     (x:-72, z:-102)      │ (galeri atap datar y:+24.55) (x:+48)     (x:+60)
                      [S1]   [S2]        [S3]            (z:-96, drive-through)
                   (x:-30)  (x:-8)     (x:+14)           ◄── jalur truk [T2]
                  ◄════ Reclaim Conveyor (z:-100) ════►  (Silo Flat-Bottom, z:-100)
                       -Z (DARAT / BELAKANG TERMINAL)
```

---

## 4. Peta Penempatan 16 Aset & Preset Bawaan

Semua angka posisi `(X, Y, Z)` di bawah ini adalah posisi `root` aset di ruang dunia, dihitung dari titik nol (*origin*) aktual tiap aset [`📐` audit kode].

### 4.1. Infrastruktur & Tambat (`D, F, B, P, W`)

| Kode & ID Instance | Aset & Preset / Parameter Dunia | Posisi Dunia `(X, Y, Z)` | Rotasi `rotY` | Catatan Integrasi (`📐` Audit) |
|---|---|---|---|---|
| `D_main_1..3` | **`D` quay** — `length: 100`, `width: 40`, `bollardSpacing: 15`, `craneRail: true`, `ladder: true` | `(-100, 0, -20)`, `(0, 0, -20)`, `(+100, 0, -20)` | `0°` | 3 modul disambung rapat membentuk dermaga utama `300 m` (`x: -150..+150`, bibir `z = 0`, tepi darat `z = -40`). **Filter/sembunyikan** mesh `seaWater`, `seaBed`, `landContext`, `asphaltContext` bawaan `D`. |
| `D_barge` | **`D` quay** (Tambatan 2 opsional) — `length: 110`, `width: 40`, `craneRail: false` | `(-205, 0, -20)` | `0°` | Tambatan khusus Tongkang `N` di sisi barat (`x: -260..-150`). Filter konteks lokal seperti `D_main`. |
| `F_quay_*` | **`F` fender** — bawaan di dalam `D` (`scale: 1`, `panelColor: 'Kuning'`) | Sepanjang `z = 0`, `y = +2,00` (panel di `z = +1,33`) | `0°` | Sudah terpasang otomatis di dinding `D` (jarak tiap `15 m`). |
| `B_quay_*` | **`B` bollard** — bawaan di dalam `D` (`type: 'Tee'`, `capacity: '100 t'`, `showRope: false`) | Sepanjang `z = -0,90`, `y = +3,50` (`neck` di `y = +3,82`) | `0°` | Di `D` sudah terpasang otomatis. Tali tambat nyata digambar dari `B.neck` ke `K.chock_*` memakai `CatenaryCurve` (`src/komponen/catenary.js`). |
| `P_east` | **`P` breakwater** — `length: 110`, `depth: 10`, `crestHeight: 4.5`, `armourType: 'tetrapod'`, `roundHead: true`, `seed: 7` | `(+195, 0, +85)` [`❓`] | `+155°` (mengarah ke mulut pelabuhan) | Melindungi kolam pelabuhan dari sisi laut timur. **Filter/sembunyikan** mesh `seaWater`, `seaBed`, `landContext` bawaan `P` agar menyatu dengan laut tunggal dunia. |
| `W_main` | **`W` weighbridge** — `deckType: 'concrete'`, `moduleCount: 3` (`18,3 m`, total `47,34 m`), `deckWidth: 3.05`, `showControls: true`, **`sampleTruck: 'none'`** | `(+124.0, +3.50, -56.0)` | `0°` | Dipindah ke gerbang timur jalan Zona 3 (di luar koridor transfer). Truk dari kolong `H` berbelok halus (`R = 12 m`) lalu melaju ke timur masuk `roadEntry` (`x = +100,33`) → timbang di dek (`y = +3,92`) → keluar `roadExit` (`x = +147,67`) menuju gerbang timur (`x = +166`). |

### 4.2. Kapal & Aset Perairan (`K, N, A`)

| Kode & ID Instance | Aset & Preset / Parameter Dunia | Posisi Dunia `(X, Y, Z)` | Rotasi `rotY` | Catatan Integrasi (`📐` Audit) |
|---|---|---|---|---|
| `K_main` | **`K` bulk-carrier** — default `shipClass: 'Panamax'` (opsi skenario: `'Supramax'` / `'Handysize'`), `grainType: 'Gandum'`, `showCargo: true`, **`showSea: false`** | `(0.0, 0.0, +17.46)` *(Panamax/Supramax)* atau `(0.0, 0.0, +15.53)` *(Handysize)* | `0°` | Rumus eksak `Z = 1,33 + beam/2` agar `portHullContact` (`-beam/2`) tepat menempel panel fender di `z = +1,33 m`. Posisi `Y` lambung bergerak otomatis mengikuti `cargoLevel` dan `tide` dunia. |
| `N_barge` | **`N` barge** (Tambatan 2 / opsi `shipClass: 'Barge'`) — `bargeSize: '300 ft'` (`91,44 × 24,38 m`), `grainType: 'Jagung'`, `tarpOn: true`, **`showSea: false`** | `(-205.0, 0.0, +13.52)` *(di Tambatan 2)* atau `(0.0, 0.0, +13.52)` *(jika ganti `K` di Tambatan 1)* | `0°` | `Z = 1,33 + 24,38/2 = +13,52 m`. Saat `shipClass = 'Barge'` dipilih di skenario, `K_main` disembunyikan dan `N_barge` dipindah ke `x = 0` Tambatan 1. |
| `A_tug` | **`A` tugboat** — `tugClass: '2.000 HP'` (`27,0 × 8,2 m`), **`showSea: false`** | `(-132.0, 0.0, +38.0)` [`❓`] | `-20°` (siaga di haluan tongkang) | Diletakkan di perairan bebas dekat haluan `N_barge` (menghindari selisih tinggi fender `0,70 m vs 0,90 m` pada sandar dermaga besar), siap menautkan tali tunda `A.towHook ↔ N.towPoint`. |

### 4.3. Alat Bongkar-Muat Dermaga (`G, H, U, L`)

| Kode & ID Instance | Aset & Preset / Parameter Dunia | Posisi Dunia `(X, Y, Z)` | Rotasi `rotY` | Catatan Integrasi (`📐` Audit) |
|---|---|---|---|---|
| `G_mhc` | **`G` grab-crane** — `craneClass: 'lhm550'`, `attachment: 'clamshell'`, `cargoType: 'Gandum'`, `showCargo: true` | `(+62.0, +3.50, -12.0)` | `0°` | Outrigger `13,5 × 13,5 m` menempati `z = -5,25 .. -18,75 m` (aman di belakang rel laut `-2,50 m`). Boom `54 m` mudah menjangkau palka haluan `K` (`z = +17,46 m`) dan mulut `H_eco` (`x = +82, z = -18`). |
| `H_eco` | **`H` eco-hopper** — `sizeClass: 'EH 7.5'`, **`mobility: 'tyre'`**, `dischargeMode: 'truck'`, `operatorCabin: true` | `(+82.0, +3.50, -18.0)` | `0°` | Pakai `mobility: 'tyre'` agar duduk langsung di apron `y = +3,50 m` (menghindari mismatch gauge rel `8,0 m`). Kolong `underBay` sejajar jalur truk `z = -18,0 m`. |
| `U_unloader` | **`U` ship-unloader** — `unloaderType: 'pneumatic'` (opsi: `'chainLeg'`/`'screw'`), **`railGauge: 30.48`**, `cargoType: 'Gandum'`, `showCargo: true` | `(+4.25, +3.535, -17.74)` | `0°` | **Koreksi elevasi & posisi palka eksak:** `x = +4,25 m` tepat di pusat `hold_4` Panamax; `y = 3,60 - 0,065 = +3,535 m` agar telapak roda menapak puncak rel `3,60 m`; `z = -2,50 - 15,24 = -17,74 m`. `outChute` jatuh di `(+4.25, +5.785, -8.50)` tepat ke `V_unload_apron.feedIn`. |
| `L_loader` | **`L` shiploader** — `machineClass: 'Panamax 1.400 TPH'` (atau `'Supramax 800 TPH'`), `showFeed: true`, `cargoType: 'Gandum'`, `startPose: 'Kerja'` | `(-45.0, +3.60, -2.50)` | `0°` | Roda laut tepat di `D.seaRail` (`z = -2,50 m`, `y = +3,60 m`). Roda darat (`gauge = 12 m` hardcoded) tepat di **rel tengah tambahan `midRail`** (`z = -14,50 m`, `y = +3,60 m`). `tripperIn` di dunia ≈ `(-104,5, +4,60, -4,50)`. |

### 4.4. Angkut, Simpan & Kendaraan (`V, E, S, T`)

| Kode & ID Instance | Aset & Preset / Parameter Dunia | Posisi Dunia `(X, Y, Z)` | Rotasi `rotY` | Catatan Integrasi (`📐` Audit) |
|---|---|---|---|---|
| `V_unload_apron` | **`V` enclosed-conveyor** — `conveyorType: 'belt'`, `configuration: 'apron'`, `spanLength: 24` | `(-5.80, +3.50, -8.50)` | `180°` (aliran `+X → -X` ke `TT_unload_1`) | `feedIn` tepat di `(+4.25, +4.70, -8.50)` langsung di bawah `U.outChute` (`+5,785 m`, dihubungkan selubung vertikal); `dischargeOut` di `(-17.15, +3.68, -8.50)` masuk bersih ke `TT_unload_1` (`x = -19.0`). |
| `V_unload_rise` | **`V` enclosed-conveyor** — `conveyorType: 'belt'`, `configuration: 'inclined'` (`15°`), `spanLength: 30` | `(-19.0, +3.50, -23.50)` | `+90°` (aliran dari `-8,5` ke `-40,0` arah `-Z`) | Lurus sepanjang `x = -19,0` (sejajar `E_1`), mengangkat biji dari `TT_unload_1` (`inletTopY = 4,70 m`) ke `TT_unload_2` (`dischargeOut = 10,81 m`). |
| `V_unload_gal` | **`V` enclosed-conveyor** — `conveyorType: 'belt'`, `configuration: 'gallery'`, `spanLength: 30` | `(-19.0, +3.50, -56.0)` | `+90°` (melintas Zona 3 arah `-Z`) | Melintas tinggi (`y = +9,95 m`, kolong bersih `> 5,5 m` di atas jalan truk) lurus di `x = -19,0`, disambung jembatan galeri datar (`z = -70,35 .. -83,50`) & corong curam `53,9°` langsung ke `E_1.bootIn` (`-20,35, 4,70, -86,0`). |
| `V_load_rise` | **`V` enclosed-conveyor** — `conveyorType: 'chain'`, `configuration: 'inclined'` (`15°`), `spanLength: 30` | `(-56.0, +3.50, -88.0)` | `-90°` (aliran dari Zona 4 ke Zona 3 arah `+Z`) | Menerima dari *reclaim conveyor* datar bawah silo (`z = -100, x = +4..-56`) dan mengangkat biji ke `TT_load_1` (`-56, -72`). |
| `V_load_gal` | **`V` enclosed-conveyor** — `conveyorType: 'belt'`, `configuration: 'gallery'`, `spanLength: 30` | `(-56.0, +3.50, -56.0)` | `-90°` (melintas Zona 3 arah `+Z`) | Melintas tinggi di atas jalan truk Zona 3 sepanjang `x = -56,0` (terpisah `37 m` dari jalur bongkar, nol persilangan) dari `TT_load_1` ke `TT_load_2` (`-56, -40`). |
| `V_load_apron` | **`V` enclosed-conveyor** — `conveyorType: 'belt'`, `configuration: 'gallery'`, `spanLength: 30` | `(-56.0, +3.50, -24.25)` | `-90°` (melintas apron ke `TT_load_3`) | Menghubungkan `TT_load_2` (`-56, -40`) ke menara transfer dermaga `TT_load_3` (`-56, -8,50`) yang mencurahkan lewat corong curam `63°` tepat ke atas `L.quayConveyorStub` (`z = -4,50, y = +4,61`) tanpa benturan mesh. |
| `E_1`, `E_2` | **`E` bucket-elevator** — **`heightClass: '24 m'`**, `supportTower: true`, `diverterMode: 'twoWay'` | `E_1: (-19.0, +3.50, -86.0)`, `E_2: (+3.0, +3.50, -86.0)` | `0°` | Memakai `24 m` (`headOut` `worldY = +25,70 m`) yang terhubung lewat **galeri conveyor atap datar tertutup (`y = +24,55 m`, `ΔY = 0 m`)** dan **spout jatuh vertikal (`90°`)** langsung ke semua `S_flat_1..3` & `S_hop_1..2`. |
| `S_flat_1..3` | **`S` grain-silo** — `siloType: 'flatBottom'`, `sizeClass: 'Sedang'` (`R = 9 m`, `roofInlet = 20,36 m`), `showCargo: true` | `(-30, +3.50, -100)`, `(-8, +3.50, -100)`, `(+14, +3.50, -100)` | `0°` | 3 silo utama berjajar dengan jarak pusat `22 m` (celah dinding `4 m`). `S_flat_2` default **`cutaway: true`** (`cutawaySilo2: true`, bisa dimatikan dari opsi dunia/viewer) untuk edukasi isi silo [`👤`]. |
| `S_hop_1..2` | **`S` grain-silo** — `siloType: 'hopperBottom'`, `sizeClass: 'Sedang'` (`R = 3,65 m`, `roofInlet = 16,46 m`) | `(+48, +3.50, -96)`, `(+60, +3.50, -96)` | `0°` | Silo muat truk *drive-through*; `truckLoadBay` di `y = +3,50 m` dengan kolong bersih `4,50 m`. |
| `S_wh_1` | **`S` grain-silo** — `siloType: 'warehouse'`, `sizeClass: 'Sedang'` (`24 × 16 m`, `roofInlet = 11,81 m`) | `(-72.0, +3.50, -102.0)` | `0°` | Gudang curah datar tertutup di sisi barat Zona 4, lengkap dengan akses truk di sisi depannya. |
| `T_1`, `T_2` | **`T` bulk-truck** — `T_1: 'hopperTrailer'` (`16,5 m`), `T_2: 'tipper'` (`9,0 m`), `showCargo: true` | `T_1: (+82.0, +3.50, -18.0)` *(kolong `H`)*; `T_2: (+48.0, +3.50, -96.0)` *(kolong `S_hop_1`)* | `180°` (`T_1`), `0°` (`T_2`) | Menggunakan `T.groundFit.place(x, groundAt)` saat melintasi ramp 5% Jembatan Timbang `W` sehingga semua ban menapak sempurna [`📐` §98]. |

---

## 5. Peta Sambungan *Socket* & Solusi Selisih Audit (`📐`)

Berdasarkan audit `@audit-aset`, terdapat **6 jebakan/selisih integrasi** antar-aset. Tabel di bawah merangkum pasangan *socket* dan solusi pasti yang diterapkan di `src/dunia/`:

| No | Pasangan *Socket* | Temuan Audit Kode (`📐`) | Solusi Pasti di `src/dunia/` |
|---|---|---|---|
| **1** | Semua aset darat vs laut (`y=0` MSL vs `y=3,50 m`) | `D/P/K/N/A` memakai `y=0` = permukaan air, sedangkan `B/G/H/U/L/V/E/S/W/T` memakai `y=0` = lantai apron/rel. | Semua aset darat ditempatkan pada `worldY = +3,50 m` (apron), `L` pada `+3,60 m` (puncak rel), dan `U` pada `+3,535 m` (`3,60 - 0,065` kompensasi flens roda). |
| **2** | Duplikasi laut & konteks (`D`, `P`, `K`, `N`, `A`, `W`, `B`) | `D` & `P` selalu membuat `seaWater`, `seaBed`, `landContext` sendiri (belum punya param `showSea`). | Set `showSea: false` pada `K/N/A`, `sampleTruck: 'none'` pada `W`, `showRope: false` pada `B`. Untuk `D` & `P`, `src/dunia/` otomatis menyembunyikan mesh bernama `seaWater`, `seaBed`, `landContext`, `asphaltContext` lalu menggantinya dengan **1 laut & daratan dunia bersama**. |
| **3** | Mismatch gauge rel (`D 30,48 m` vs `L 12 m` vs `H 6,5–9,5 m`) | `U` cocok dengan `D` (`30,48 m`), tetapi `L` hardcoded `12 m` dan `H` versi rel `6,5–9,5 m`. | (a) Terapkan sistem **3 rel** di apron Zona 2: `seaRail` (`z = -2,50 m`), `midRail` baru di `src/dunia/rails.js` (`z = -14,50 m`, untuk roda darat `L`), dan `landRail` (`z = -32,98 m`, untuk roda darat `U`). (b) `H` memakai `mobility: 'tyre'` di apron `y = +3,50 m`. |
| **4** | Draft Panamax (`14,5 m`) vs dasar laut `D` (`-14,0 m`) & fender `A` | Panamax penuh (`cargoLevel = 1,0`) menembus dasar laut `-14,0 m` sedalam `0,5 m`; lambung tunda `A` (`+0,70 m`) sedikit di bawah panel fender `D` (`+0,90 m`). | (a) Dasar laut dunia diturunkan ke **`y = -17,0 m`**. (b) Kapal Tunda `A` ditempatkan di perairan bebas dekat haluan `N` (`z = +38 m`) untuk formasi tali tunda `tow_line`, bukan sandar di fender kapal besar. |
| **5** | Selisih elevasi rantai curah (`V apron → E`, `V → L`, `E → S`) | `V apron dischargeOut (0,18 m) < E.bootIn (1,20 m)`; pipa miring `E → S` terlalu landai (`5–7°`); `V_load_feed` bertabrakan dengan `L.quayConveyorStub`. | (a) Bongkar lurus di `x = -19 m`: `V_unload_apron` → `TT_unload_1` → `V_unload_rise` → `TT_unload_2` → `V_unload_gal` → jembatan datar + corong curam `53,9°` ke `E_1.bootIn`. (b) `E → S` memakai **galeri conveyor atap datar tertutup (`y = 24,55 m`) + spout vertikal `90°`**. (c) Muat lurus di `x = -56 m`: *reclaim conveyor* (`z = -100`) → `V_load_rise` → `TT_load_1` → `V_load_gal` → `TT_load_2` → `V_load_apron` → `TT_load_3` (`-56, -8,50`) + corong curam `63°` bersih di atas `L.quayConveyorStub` (`z = -4,50, y = +4,61`). |
| **6** | Jalur truk `H ↔ W ↔ T` | `W` di tengah koridor Zona 3 (`x = +20`) menghalangi arus; jalur lurus lama memotong kanstin & tiang lampu. | `W` dipindah ke gerbang timur (`x = +124, z = -56, rotY = 0°`, `roadEntry = +100,33`, `roadExit = +147,67`), dihubungkan dari kolong `H` lewat simpang lengkung aspal mulus `R = 12 m` di `x = 66` dengan bukaan kanstin `x = 58..90`, memakai `T.groundFit.place()` di ramp `W`. |

---

## 6. Elemen Lingkungan Dunia yang Dibangun di `src/dunia/`

Di luar 16 aset eksisting, `src/dunia/` membangun elemen lingkungan pemersatu dengan gaya **"realistis industri bersih"** (prosedural murni, memakai material & tekstur dari `src/core/materials.js`, deterministik dengan `seed`):

1. **Lautan Tunggal & Dasar Laut (`src/dunia/sea-world.js`):**
   - Bidang air lingkaran luas (`radius = 1.200 m`, `y = 0` MSL [`❓`]) dan dasar laut (`y = -17,0 m` [`❓`]).
   - Mendukung **lubang potongan lambung ganda (*multi-cutout*)** untuk `K`, `N`, dan `A` sekaligus (`R-WATER-01`, perluasan dari `src/komponen/sea.js`) agar permukaan air tidak pernah menembus ruang palka kapal/tongkang.
   - Satu *joint* `tide` (`-1,2 .. +1,2 m`) yang menggerakkan air dan seluruh kapal (`K, N, A`) secara serempak, serta fungsi `update(tSec)` deterministik (tanpa `Date.now()`).
2. **Hamparan Daratan, Jalan Aspal & Marka (`src/dunia/ground.js`):**
   - Pelat beton apron lanjutan & pelataran Zona 4 (`y = +3,50 m`, `z = -40 .. -155 m`, `x = -260 .. +170 m` [`❓`]).
   - Jalan aspal 2 lajur di Zona 3 (`z = -48 .. -64 m`, lebar total `16 m`), jalur cabang menuju kolong `H` Eco-Hopper (`x = +82 m`), jalur masuk/keluar ramp `W` Jembatan Timbang, dan jalur *drive-through* kolong `S_hop_1..2`.
   - Marka jalan prosedural (garis tepi kuning, garis putus-putus putih, panah arah arus truk, zona berhenti kuning-hitam di kolong `H` & `W`) yang tipis datar menempel di atas aspal (`y = +3,51 m`, sesuai prinsip *articulation*).
   - Pagar pembatas keliling terminal di sisi darat (`z = -140 m`) & trotoar/kanstin pemisah zona agar batas terminal terasa nyata.
3. **Sistem Rel 3-Jalur & Sambungan Transfer (`src/dunia/rails.js` & `src/dunia/transfer.js`):**
   - Menambahkan **rel tengah (`midRail`)** profil baja di `z = -14,50 m`, `y = +3,50 .. +3,60 m` (sepanjang segmen dermaga muat `x = -120 .. +10 m`) untuk menopang roda darat `L` Shiploader (`gauge = 12 m`), lengkap dengan baut klip & *rail bumper* ujung rel.
   - **Menara transfer & pipa jatuh miring (*spouting*):** rumah transfer baja tertutup di pertemuan `U.outChute → V`, `V_rise → V_gal`, `V_gal → E.bootIn`, serta pipa miring tertutup & jembatan jalan kaki (*catwalk*) dari `E.headOut` (`25,70 m`) ke `S.roofInlet` (`23,86 m` / `19,96 m`) agar **tidak ada sambungan melayang atau putus** (`R-MATE-01`).
   - **Tali tambat & tali tunda dinamis:** kurva *catenary* (`CatenaryCurve` dari `src/komponen/catenary.js`) yang menghubungkan `B.neck ↔ K.chock_*` (4–6 tali tambat) dan `A.towHook ↔ N.towPoint`, otomatis ikut melendut/menegang saat sarat kapal atau pasang surut berubah.
4. **Langit, Pencahayaan & Pengaturan Performa (`src/dunia/lighting.js`):**
   - Memakai palet maritim cerah konsisten dengan `src/viewer/viewer.js` (langit biru lembut `#cfe1ec`, kabut jarak jauh `fog` mulai `350 m` hingga `1.150 m` [`❓`] agar tepi laut menyatu mulus ke cakrawala).
   - Memperluas *shadow camera* matahari agar bayangan kapal, menara crane, dan silo di area `300 × 200 m` tetap tajam tanpa terpotong.
   - Menyediakan **opsi mode kepadatan (`worldPreset`)**:
     - `'penuh'` (default): seluruh 16 aset tampil (termasuk Tambatan 2 Tongkang `N`, Kapal Tunda `A`, dan Pemecah Ombak `P`).
     - `'fokusDermaga'`: hanya Tambatan 1 + Zona 2–4 (tanpa `N`, `A`, `P`) untuk preview super ringan di laptop.

---

## 7. Rencana Struktur File Modular 2 Lapis (`src/dunia/`)

Arsitektur 2 lapis memisahkan **inti pelabuhan bersama** (`inti/`) dari **blok terminal spesifik** (`terminal/<nama>/`) agar nanti Terminal Petikemas/Kargo bisa langsung ditempel di sebelah Terminal Curah Kering dalam satu pelabuhan [`👤`]:

```text
src/dunia/
├── index.js                         pintu masuk utama: ekspor composePort, createBulkGrainTerminal, createTerminalWorld(opts)
├── inti/
│   ├── sea-world.js                 lautan tunggal 1.200 m + dasar laut -17 m + lubang multi-cutout lambung + joint pasang surut sinkron
│   ├── lighting.js                  konfigurasi langit/kabut cakrawala, bayangan matahari dunia luas, & hook cuaca hujan (setWeather)
│   └── pelabuhan.js                 composePort(opts): menjejerkan blok terminal sepanjang z = 0, y = +3,50 m & mengekspos antarmuka World terpadu
└── terminal/
    └── curah-kering/
        ├── index.js                 createBulkGrainTerminal(opts): merakit 16 aset + 3 aset properti/transfer, metadata sambungan barat/timur (quayWest/quayEast/roadWest/roadEast), opsi cutawaySilo2 (default true)
        ├── layout.js                satu sumber kebenaran koordinat 4 zona, posisi/rotasi/preset aset, & helper hitung Z kapal dari beam
        ├── ground.js                pelat beton Zona 2–4, jalan aspal 2 lajur, marka jalur truk, kanstin, & pagar batas terminal
        ├── rails.js                 rel tengah 12 m (midRail) untuk Shiploader L + aset rail-buffer di ujung rel
        └── transfer.js              aset transfer-tower & high-mast-light, corong tutup U/V/E/L, pipa spout & catwalk puncak E → S, serta tali tambat/tunda CatenaryCurve
```

**Antarmuka `World` yang diekspos untuk `src/adegan/` & `src/viewer/`:**
- `world.root` — `THREE.Group` utama untuk ditambahkan ke `scene`.
- `world.assets` — peta semua instance aset (`world.assets.K_main`, `world.assets.G_mhc`, `world.assets.H_eco`, dst.).
- `world.terminals` — daftar blok terminal yang terpasang (beserta metadata sambungan `quayWest`/`quayEast`/`roadWest`/`roadEast`).
- `world.set(assetKey, jointName, value)` & `world.get(assetKey, jointName)` — mengatur/membaca nilai *joint* dengan aman (termasuk sinkronisasi pasang surut `tide` & tali tambat *catenary*).
- `world.getSocketWorldPos(assetKey, socketName, targetVec)` — mengembalikan posisi dunia `(x, y, z)` *socket* mana pun secara akurat (dipakai `src/adegan/cargo-flow.js` & `camera.js`).
- `world.getGroundY(x, z)` — mengembalikan ketinggian permukaan jalan/ramp (termasuk profil ramp 5% Jembatan Timbang `W`) untuk `T.groundFit.place()`.
- `world.setWeather({ rainIntensity, ... })` — hook cuaca untuk `src/adegan/weather.js` (ubah kekasaran permukaan basah & pencahayaan/kabut dunia).
- `world.update(tSec, dtFixed)` — pembaruan deterministik untuk ombak, radar, dan tali tambat.
- `world.dispose()` — membersihkan memori geometri saat ganti mode di Viewer.

---

## 8. Daftar Asumsi (`❓`) & Keputusan Singkat untuk User

Sebelum mulai membangun kode `src/dunia/`, mohon konfirmasi **4 keputusan singkat** berikut (cukup jawab setuju atau pilih opsi lain):

1. **Tata letak 2 Tambatan (Utama + Samping):** Apakah setuju menggunakan **Dermaga Utama `300 m`** (untuk `K` Kapal Curah + `G/H/U/L`) **ditambah Tambatan Samping `110 m` di sisi barat** (untuk `N` Tongkang + `A` Kapal Tunda) agar seluruh 16 aset bisa terlihat dalam satu dunia terminal? *(Atau lebih suka 1 dermaga saja dan Tongkang hanya muncul saat menggantikan Kapal Curah?)* [`❓`]
2. **Jumlah bangunan penyimpanan di Zona 4:** Usulan default adalah **3 Silo Flat-Bottom Sedang + 2 Silo Hopper-Bottom (drive-through) + 1 Gudang Datar** dilayani 2 menara `E` Bucket Elevator `24 m`. Apakah komposisi ini sudah terasa pas dan representatif untuk video edukasi? [`❓`]
3. **Pemecah ombak (`P`):** Usulan default dipasang di sisi timur mulut pelabuhan (`+X, +Z`) sebagai latar visual pelabuhan yang lengkap. Apakah setuju ditampilkan di mode `'penuh'`? [`❓`]
4. **Posisi Jembatan Timbang (`W`):** Diputar menghadap barat (`180°`) di Zona 3 agar truk dari kolong `H` Eco-Hopper langsung melaju lurus ke jembatan timbang lalu ke Zona 4 tanpa putar balik. Setuju? [`❓`]

---

- **Persetujuan user untuk mulai bangun `src/dunia/`:** `[x] Disetujui (tanggal: 10 Desember 2026)` — arsitektur 2 lapis + `cutawaySilo2: true` default + 3 aset properti pakai-ulang (`transfer-tower`, `high-mast-light`, `rail-buffer`).
