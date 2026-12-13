# Spesifikasi Blueprint: Sistem Adegan, Parkir Alat, & Konfigurator Curah Kering

> Dokumen rancangan animasi deterministik, mekanisme parkir & tukar alat dermaga otomatis, sirkulasi armada kendaraan satu arah, alur perairan penuh, serta **Konfigurator Kombinasi Bebas + Preset Cepat** di Viewer WebGPU (`👤`).
>
> **Status:** Menunggu persetujuan user (**1× persetujuan di spek**) sebelum masuk Tahap 2 & Tahap 3.

---

## 1. Prinsip Kerja Deterministik (`📐` + `👤`)

- **Seluruh simulasi digerakkan oleh 1 angka waktu `t` (detik):** menggeser *scrubber* ke `t = 45,0 s` atau loncat babak selalu menghasilkan posisi kapal, tugboat, alat dermaga, truk, palang timbang, dan tumpukan biji yang **100% identik** (tanpa `Math.random()` / `Date.now()`, siap untuk render video offline nanti).
- **Tombol Lompat Babak:** walaupun alur penuh dimulai dari kapal masuk alur laut hingga lepas sandar, user bisa langsung mengklik babak **"Bongkar / Muat Aktif"** kapan saja bila ingin langsung melihat aksi kerja alat & sirkulasi truk.

---

## 2. Konfigurator Kombinasi Bebas (`Operasi × Kapal × Alat × Alur Darat × Cuaca`)

Di panel kontrol Viewer (mode **Terminal Curah Kering**), user dapat mengatur 5 tuas independen — sistem otomatis memvalidasi pasangan yang masuk akal, memarkir alat yang tidak terpakai, dan mengarahkan kapal pandu/tunda serta truk ke jalur yang benar:

| Tuas Konfigurator | Opsi yang Tersedia | Perilaku Otomatis Sistem |
|---|---|---|
| **1. Operasi** | `Bongkar (Impor)` · `Muat (Ekspor)` · `Transshipment (Laut)` · `Darurat Hujan` · `Jelajah Bebas` | Menentukan arah aliran `V`/`E`/`S`, membuka/menutup palka, dan memilih rute truk darat (`IN`/`OUT`) |
| **2. Tipe Kapal** | `Panamax 82k (Gearless)` · `Supramax 63k (Geared)` · `Handysize 38k (Geared)` · `Tongkang 300 ft (Gearless)` | Memilih armada sandar (`PB + 2× HT` untuk `K`, `A` Tugboat untuk `N`), menyaring metode alat valid (mis. *Crane Kapal* hanya aktif bila kapal *Geared*), dan menyesuaikan posisi `Z` & tinggi *luff* alat |
| **3. Metode Alat** | **Bongkar:** `U Ship Unloader` · `G MHC + H Hopper` · `Crane Kapal + H` *(Geared)* · `U + G + H Paralel` · `FC Floating Crane`<br>**Muat:** `L Shiploader`<br>**Transshipment:** `FC (Kapal ↔ Tongkang)` *(+ opsi paralel `U`/`G` di dermaga)* | **Alat aktif** bergerak dari *parking bay* menuju palka target; **semua alat lain otomatis mundur & parkir aman** di ujung rel / *apron parking bay* / *Service Berth* |
| **4. Alur Darat** | **Bongkar:** `Ke Silo (Conveyor)` · `Langsung ke Truk (Kolong H)` · `Silo + Distribusi Truk & Karung (BU/FL/FT)`<br>**Muat:** `Stok Silo + Suplai Truk Ekspor (GP → RP → Silo)` | Mengatur rute 5–6 truk curah `T` (Cabang `A`/`B`/`C`), 2 truk flatbed `FT` + `FL` (Cabang `D`), dan `WL` Wheel Loader di Gudang Datar |
| **5. Cuaca & Komoditas** | Komoditas: `Gandum` / `Jagung` · Cuaca: `Cerah` / `Hujan Mendadak` (atau slider manual saat Jelajah Bebas) · `Belah Silo 3 (Cutaway)` | Mengubah warna/karakter biji, mengaktifkan tetesan hujan + prosedur tutup palka & *stow* boom otomatis |

---

## 3. Matriks Otomatis Parkir & Penyesuaian Alat Dermaga

Setiap kombinasi menghasilkan posisi alat yang **100% bebas tabrakan** di sepanjang dermaga `420 m`:

| Metode Aktif | `L` Shiploader (Rel) | `U` Ship Unloader (Rel) | `G` Grab Crane MHC (Ban) | `H` Eco-Hopper (2 Unit) | `FC` Floating Crane (Laut) |
|---|---|---|---|---|---|
| **Bongkar: `U` Unloader** | **Parkir Barat** (`X=-158`, *stowed*) | **Aktif** di palka `#2/#4` (`X=+4..+52`) | **Parkir Mobile** (`-118,-30`) | **Parkir Mobile** (`-98/-82,-30`) | **Parkir Service Berth** |
| **Bongkar: `G` MHC + `H`** | **Parkir Barat** (`X=-158`) | **Parkir Timur** (`X=+165`) | **Aktif** di apron belakang (`+32,-24`) | **`H1` Aktif** di `+54` (`-8,0` kolong truk / `-14,5` conv); `H2` parkir | **Parkir Service Berth** |
| **Bongkar: Crane Kapal + `H`** *(Supramax / Handysize)* | **Parkir Barat** (`X=-158`) | **Parkir Timur** (`X=+165`) | **Parkir Mobile** (`-118,-30`) | **`H1` & `H2` Aktif di tepi dermaga `Z = -8,0 m`** (`X=+25 & -5`, masuk penuh busur boom crane kapal `25–28 m`!) & truk curah melintas langsung di bawah kolongnya (`flush-rail`) | **Parkir Service Berth** |
| **Bongkar: `U + G + H` Paralel** *(Kapasitas Maks)* | **Parkir Barat** (`X=-158`) | **Aktif** di palka belakang (`X=-19`) | **Aktif** di palka depan (`X=+52`) | **`H1` Aktif** samping `G` (`X=+74`) — jarak `U↔G > 65 m` bebas benturan! | **Parkir Service Berth** |
| **Bongkar: `FC` Floating Crane** *(Tongkang / Bantu Laut)* | **Parkir Barat** (`X=-158`) | **Parkir Timur** (`X=+165`) | **Parkir Mobile** (atau paralel) | **`H1` Aktif** bila tuang ke dermaga | **Aktif** di sisi laut tongkang/kapal (`Z=+46`, spud turun!) |
| **Muat: `L` Shiploader** | **Aktif** menyisir palka (`X=-67..+74`) | **Parkir Timur** (`X=+165`, *stowed*) | **Parkir Mobile** (`-118,-30`) | **Parkir Mobile** (`-98/-82,-30`) | **Parkir Service Berth** |
| **Transshipment (`FC`)** | **Parkir Barat** | **Parkir Timur** *(atau aktif bongkar sisi dermaga)* | **Parkir Mobile** | **Parkir Mobile** | **Aktif** di antara lambung kanan `K` (`Z=+34`) & Tongkang `N` (`Z=+62`) |
| **Darurat Hujan** | **Stow & Parkir** (boom naik `45°`, aliran `0`) | **Stow & Parkir** (boom tarik & putar sejajar) | **Stow** (grab tutup & ayun ke darat) | **Flex-flap tutup** (`0`) | **Boom tarik aman**; terpal tongkang menutup `100%` |

---

## 4. Alur Babak Penuh Laut-ke-Darat (6 Babak Deterministik, Total `~120 detik`)

Setiap skenario mengikuti struktur 6 babak standar (dengan *chapter button* untuk lompat instan ke babak mana saja):

1. **Babak 1 — Pendekatan & Pandu (`00:00 – 00:18`):**
   - Radar `VT` berputar memantau alur; kapal (`K` atau `A + N`) melaju masuk melewati pasangan pelampung `NB` dan mulut `P` Breakwater.
   - Untuk `K`: `PB` (Kapal Pandu) berangkat dari *Service Berth*, merapat di sisi lambung kanan kapal (`pilotBoardingStbd`), lalu kembali parkir ke *Service Berth*.
2. **Babak 2 — Tunda & Sandar (`00:18 – 00:36`):**
   - Untuk `K`: `2× HT` (Harbor Tug ASD) keluar dari *Service Berth*, menempelkan haluan dorong (`bowPush`) ke sisi laut haluan & buritan kapal, mendorong kapal merapat mulus ke `F` Fender (`Z = +1,35 m`), tali tambat terikat ke `B` Bollard, lalu `2× HT` kembali parkir ke *Service Berth*.
   - Untuk `N` Tongkang: `A` Tugboat menarik tongkang hingga merapat fender, melepas tali tunda, lalu parkir ke *Service Berth*.
3. **Babak 3 — Penyesuaian & Keluar Parkir Alat (`00:36 – 00:50`):**
   - Alat dermaga yang tidak dipakai dipastikan berada di zona parkirnya; **alat yang terpilih bergerak keluar dari posisi parkir** menuju palka target (`U`/`L` meluncur di rel 12 m; `G` melaju & membuka *outrigger*; `H` menempati posisi kerja; `FC` merapat & menurunkan *spud*).
   - Tutup palka kapal (`K` *folding/side-rolling* atau terpal `N`) membuka penuh.
4. **Babak 4 — Operasi Utama & Sirkulasi Kendaraan Penuh (`00:50 – 01:32`):**
   - **Sisi Laut/Dermaga:** alat aktif menyedot/menyendok/menuang biji dengan aliran partikel curah deterministik (mulus di WebGPU & fallback WebGL2), *conveyor* `V` + `E` Bucket Elevator + Silo berputar sinkron.
   - **Sisi Darat (Armada 5–6 Truk Curah `T` + 2 Flatbed `FT` + `2× FL` + `WL`):**
     - Truk masuk `GH` (palang angkat, lampu hijau) → antre rapi di 6 slot *Staging Yard* → melaju satu per satu lewat **`GP` Grain Probe** (khusus truk ekspor isi biji; truk kosong lewat lajur *bypass*) → naik ramp 5% ke **`W_in`** (berhenti timbang, palang buka) → masuk cabang kerja (`H_truck` / `SH1-2` / `RP` / bay `BU`) → menerima/menuang biji atau dimuat palet oleh `FL` → melaju ke **`W_out`** (timbang kedua) → keluar `GH`.
     - `WL` Wheel Loader aktif maju-mundur mengumpan curah di Gudang Datar.
   - *(Pada skenario **Darurat Hujan**, hujan turun di tengah babak ini → alarm prosedur: aliran nol → boom ditarik aman → palka menutup rapat sementara jalur darat tertutup tetap berjalan.)*
5. **Babak 5 — Parkir Ulang Alat & Tutup Palka (`01:32 – 01:44`):**
   - Aliran berhenti → palka kapal menutup rapat → alat dermaga mundur rapi kembali ke *parking bay* masing-masing (dan `FC` mengangkat *spud* kembali ke *Service Berth*).
6. **Babak 6 — Lepas Sandar & Keluar Alur (`01:44 – 02:00`):**
   - Tali tambat dilepas → `2× HT` (atau `A` untuk tongkang) keluar dari *Service Berth* membantu kapal mundur & berputar keluar melewati alur `NB`, lalu kapal tunda kembali parkir ke *Service Berth*.

---

## 5. Daftar 6 Preset Skenario Siap Putar (Sekali Klik)

Selain konfigurasi bebas, disediakan 6 preset cepat di sidebar/panel:

1. **`P1` Bongkar Panamax — Ship Unloader (`U`) + Silo & Karung:** alur impor penuh kapal *gearless* terbesar (`PB + 2× HT` sandar, `U` keluar dari parkir timur sementara `L/G/H` parkir, biji ke Silo + truk distribusi dari Hopper Silo + `BU/FL/FT`).
2. **`P2` Bongkar Supramax (*Geared*) — Crane Kapal + `2× Eco-Hopper` (`Z = -8,0 m`) Langsung Truk:** menunjukkan ciri khas kapal ber-crane (`U, L, G` semua parkir, `H1` & `H2` berdiri dekat bibir dermaga di **`Z = -8,0 m`** tepat di dalam jangkauan boom `28 m` crane kapal, dan 6 truk curah `T` melaju satu arah di jalur *flush-rail* tepat di bawah kolong `H1`/`H2` → `W_out` → `GH`).
3. **`P3` Bongkar Tongkang (`N`) — `A` Tugboat + `G` Grab Crane MHC + `H`:** tongkang ditarik `A`, dibongkar `G` (keluar dari *apron parking bay*) + `H`, `U` & `L` parkir di ujung rel.
4. **`P4` Muat Ekspor Panamax — `L` Shiploader + Suplai Truk (`GP → W_in → RP → Silo`):** alur ekspor lengkap dari darat ke laut (truk isi masuk `GH`, antre, diambil sampel di **`GP`**, timbang isi di `W_in`, bongkar di **`RP`**, naik `E` ke Silo, dikirim lewat galeri layang ke **`L`** mengisi palka; `U/G/H` parkir).
5. **`P5` Transshipment Laut — `FC` Floating Crane (`Panamax ↔ Tongkang`):** `FC` keluar dari *Service Berth* bersama `A + N` ke sisi laut Panamax, menurunkan *spud*, dan memindahkan biji langsung dari palka kapal besar ke tongkang.
6. **`P6` Prosedur Darurat Hujan:** hujan turun di tengah bongkar muat → seluruh alat dermaga berhenti & *stow* aman, tutup palka menutup rapat, sementara *conveyor* tertutup, silo, `RP` berkanopi, dan gudang `BU`/`WL`/`FL` tetap beroperasi aman.

---

## 6. Kamera Sutradara & Sudut Cepat

- **Kamera Sutradara Otomatis:** mengikuti fokus babak aktif (mulut alur `NB` → proses dorong `HT` → gerak keluar parkir alat → aksi palka/corong → gerbang `GH`/antrian/`GP`/timbang `W` → potongan `Silo 3`), langsung beralih mulus ke **Orbit Bebas** begitu user menggeser mouse/sentuh.
- **8 Sudut Cepat (*Quick Views*):** (1) Tampak Udara Master, (2) Alur Laut & *Service Berth*, (3) Apron & Rel Alat, (4) Sisi Palka & Kapal, (5) Kompleks Silo & *Cutaway*, (6) Gudang Datar & *Bagging* (`WL/BU/FL/FT`), (7) Gerbang `GH` & Antrian Truk, (8) Sampling `GP`, `W_in`/`W_out`, & `CB`.

---

## 7. Struktur Modular Kode `src/adegan/` (Untuk Tahap 3)

```text
src/adegan/
  index.js              # ScenarioEngine + validasi Konfigurator Kombinasi + 6 Preset + Quick Views
  timeline.js           # Utilitas interpolasi deterministik (keyframe, smoothstep, babak)
  alur-laut.js          # Animasi masuk/keluar alur NB, PB Pandu, 2× HT dorong, A+N tunda, FC spud
  parkir-alat.js        # Mesin status & lintasan parkir ↔ kerja untuk U, L, G, H, FC (anti-bentrok)
  lalu-lintas.js        # Kurva spline 1 arah (IN, Cabang A/B/C/D, OUT), antrian 6 slot, GP, W_in/W_out, FL, WL
  aliran-curah.js       # Sinkronisasi conveyor V/E/Silo/RP/BU + partikel aliran biji deterministik (WebGPU/WebGL2)
  cuaca-kamera.js       # Hujan/langit dinamis + Kamera Sutradara multi-babak
```

---

## 8. Kriteria Lulus QC Otomatis Tahap 3 (Adegan & Konfigurator)

1. **Determinisme 100%:** `setTime(t)` berulang dari dua arah menghasilkan `detDiffs = 0` untuk seluruh joint kapal, alat, dan posisi kendaraan.
2. **Bebas Tabrakan Alat & Parkir:** jarak aman `U ↔ L`, `U ↔ G`, `G ↔ H` selalu positif di seluruh kombinasi Konfigurator.
3. **Sirkulasi Kendaraan Anti-Macet:** seluruh 5–6 truk curah `T` & 2 truk `FT` memiliki jarak antar-kendaraan positif (`gap > 2,0 m`), roda menapak tepat di `Y_DECK = 3,50 m` & mengikuti profil ramp 5% `W_in`/`W_out` (`3,50 → 3,92 → 3,50 m`), sudut belok/artikulasi trailer wajar (`|artic| < 40°`), dan tidak ada jalur yang saling berlawanan arah.
4. **Prosedur Hujan Ketat:** saat hujan aktif di `P6`, `cargoFlow = 0` di alat dermaga, boom tertarik keluar dari ruang palka, dan seluruh `hatchOpen = 0` / `tarpCover = 1`.
5. **Performa WebGPU RTX 5060 Ti:** `0` error / `0` warning di WebGPU maupun fallback WebGL2 (`?forceWebGL=1`), frame rate nyaman di seluruh 6 preset.
