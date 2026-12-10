# Spesifikasi Sistem Adegan (`src/adegan/`) & Render Video Offline (`tools/render/`)

> **Status:** `src/adegan/` **Disetujui** (10 Desember 2026) · `tools/render/` **Ditunda** ke tahap berikutnya (`👤`)
> **Ruang lingkup:** Sistem pemutar skenario berbasis waktu (*timeline*) di browser (`src/adegan/`) untuk **Terminal Curah Kering Biji-Bijian**. Modul perekam video *offline* (`tools/render/`) disimpan sebagai rancangan untuk tahap berikutnya.
> **Aturan sumber:** `👤` keputusan/arahan user · `📐` standar/domain/kode eksisting · `❓` asumsi yang perlu dikonfirmasi.

---

## 1. Tujuan & Prinsip Utama

Hasil akhir proyek ini adalah **video edukasi 3D berformat landscape (16:9)** yang menjelaskan alur bongkar muat biji-bijian (gandum & jagung) untuk masyarakat umum dan pemula [`👤`].

Agar video selalu mulus, tidak acak, dan mudah diperbaiki bagian per bagian, sistem adegan dan render mengikuti 4 prinsip baku proyek [`📐` `KONTEKS.md` §8]:

1. **Gerak digerakkan oleh angka waktu (`t` dalam detik):** Skenario tidak memakai *physics engine* dan **dilarang** memakai `Date.now()` atau `Math.random()`. Semua posisi alat, butiran biji, ombak air, hingga tetes hujan dihitung murni dari detik ke-`t` dan `seed` tetap (`src/core/rng.js`).
2. **Bisa maju-mundur (*scrubbing*) tanpa rusak:** Jika user menggeser garis waktu dari detik ke-45 mundur ke detik ke-12, seluruh pose alat, isi palka, posisi truk, cuaca, dan kamera langsung akurat seperti saat diputar normal.
3. **Sama persis di Mac & Windows 11:** Frame ke-300 yang dirender di Mac kantor dan di PC Windows 11 (RTX) rumah menghasilkan gambar yang identik [`👤`].
4. **Menggerakkan aset yang sudah ada tanpa merusak mode aset tunggal:** Semua 16 aset di `src/assets/` sudah punya `joints` dan `sockets` (`src/core/asset.js`). Adegan cukup memanggil `asset.set(namaJoint, nilai)` secara terkoordinasi.

---

## 2. Arsitektur Sistem Adegan (`src/adegan/`)

### 2.1. Peta Alur Kerja (Dari Data Skenario ke Layar)

```mermaid
flowchart LR
  S["Definisi Skenario<br/>(bongkar / muat / hujan)"] --> P["Pemutar Adegan<br/>(ScenarioPlayer)"]
  W["Dunia Terminal<br/>(src/dunia/)"] --> P
  P --> J["Penggerak Joint Aset<br/>(K, N, G, H, U, L, V, E, S, T, W)"]
  P --> F["Aliran Muatan Visual<br/>(curahan, partikel, tumpukan)"]
  P --> C["Sutradara Kamera<br/>(jalur shot & transisi)"]
  P --> R["Efek Cuaca Hujan<br/>(langit, kabut, tetes hujan)"]
  J & F & C & R --> V["Viewer WebGL /<br/>Render Offline (tools/render/)"]
```

### 2.2. Format Definisi Skenario (Berbasis Timeline Detik)

Berbeda dari `demo(t)` pada satu aset yang memakai `t = 0..1` (berulang cepat 6–26 detik), sebuah skenario penuh memakai **waktu nyata dalam detik** (`tSec = 0 .. duration`) agar mudah diselaraskan dengan durasi narasi video edukasi [`❓`].

Setiap skenario adalah modul JS murni yang mengekspor objek berstruktur seragam:

| Properti | Tipe | Fungsi |
|---|---|---|
| `id` | `string` | ID kode bahasa Inggris (`'unloading'`, `'loading'`, `'rainStop'`) [`📐`] |
| `label` | `string` | Nama tampilan bahasa Indonesia (mis. `'Mode 1 — Bongkar Muatan'`) [`📐`] |
| `duration` | `number` | Total durasi skenario dalam detik (mis. `75` detik) [`❓`] |
| `defaults` | `object` | Pengaturan bawaan: `shipClass` (`'Panamax'`/`'Supramax'`/`'Handysize'`/`'Barge'`), `cargoType` (`'Gandum'`/`'Jagung'`), `seed` |
| `chapters` | `Array` | Daftar babak berurutan: `{ id, label, start, end, caption }` — muncul sebagai penanda di *timeline* dan teks keterangan edukasi opsional [`❓`] |
| `shots` | `Array` | Daftar bidikan kamera edukasi (lihat §2.5) |
| `evaluate(tSec, ctx)` | `function` | Fungsi deterministik murni yang menghitung dan menerapkan seluruh pose *joint*, posisi kendaraan, aliran biji, dan cuaca tepat pada detik `tSec` |

**Kunci determinisme untuk `asset.update()` (`📐` temuan kode `src/viewer/viewer.js` & `src/komponen/sea.js`):**
Saat ini `sea.js` (ombak) dan `bulk-carrier/index.js` (radar & baling-baling) memakai `asset.onUpdate((time) => ...)` yang disuplai `clock.elapsedTime`. Di mode Adegan & Render Offline, pemutar **tidak** memakai `clock.elapsedTime`, melainkan memanggil `asset.update(tSec, dtFixed)` sehingga ombak dan radar ikut berhenti saat dijeda dan identik saat dirender frame demi frame.

### 2.3. Penggerak Joint Aset & Fungsi Bantu Timeline

`src/adegan/timeline.js` memperluas fungsi bantu dari `src/core/anim.js` (`seg`, `hold`, `smooth`, `lerp`, `clamp01`) agar bekerja langsung dalam satuan **detik**:

- **`window01(tSec, t0, t1)`**: menghasilkan nilai `0` sebelum `t0`, naik mulus (`smooth`) ke `1` antara `t0..t1`, lalu tetap `1`.
- **`holdSec(tSec, tIn0, tIn1, tOut0, tOut1)`**: naik di `[tIn0, tIn1]`, bertahan di `1`, turun di `[tOut0, tOut1]`.
- **`loopCycles(tSec, tStart, tEnd, cycleSec)`**: mengulang siklus kerja mesin (misalnya satu siklus sendok *grab crane* tiap 14 detik) secara deterministik tanpa perlu menyimpan status frame sebelumnya.
- **`evalTrack(keyframes, tSec)`**: mengevaluasi daftar titik kunci `[{ t, v, ease }]` untuk menggerakkan *joint* atau posisi truk sepanjang jalur.

Dengan cara ini, `evaluate(tSec, ctx)` cukup memanggil `ctx.set(assetKey, jointName, value)` ke aset-aset yang sudah terdaftar di dunia (`src/dunia/`).

### 2.4. Aliran Muatan Visual (Tumpukan, Curahan & Partikel Deterministik)

Agar penonton awam langsung paham ke mana biji-bijian mengalir di setiap tahap [`👤`], aliran muatan dibagi menjadi **3 lapisan visual ringan** (tanpa *physics engine*, 100% deterministik):

1. **Tumpukan di dalam wadah (sudah tersedia di kode):**
   - Palka kapal `K` (`cargoHold1..N`), tongkang `N` (`cargoLevel`), bak truk `T` (`cargoLevel`), dan silo `S` (`cargoLevel`) sudah memakai `createBulkCargoVolume` (`src/komponen/bulk-cargo.js`) dengan *angle of repose* `27°` [`📐`].
   - **Bonus fitur siap pakai:** `createBulkCargoVolume` sudah mendukung parameter `dimples` (lekukan kawah kerukan) untuk menampilkan bekas sendokan *grab* atau hisapan *ship unloader* pada permukaan biji di palka [`📐` `bulk-cargo.js` baris 7 & 143].
2. **Aliran di dalam mesin & *conveyor* (sudah tersedia di kode):**
   - `V` Conveyor tertutup (`beltRun`, `cargoFlow`), `E` Bucket Elevator (`beltRun`, `cargoFlow`, `diverterValve`), `U` Ship Unloader (`intakeRun`, `cargoFlow`), dan `L` Shiploader (`cargoFlow`) sudah memiliki visual sabuk/ember/biji internal. Skenario cukup menyalakan `cargoFlow` dan memajukan fase `beltRun = (tSec * speed) % 1`.
3. **Curahan jatuh & debu halus (komponen baru di `src/adegan/cargo-flow.js`):**
   - Dipasang secara dinamis di antara *socket* pasangan (`G.grabMouth → H.intakeMouth`, `H.dischargeChute → T.cargoBedIn` / `V.feedIn`, `L.chuteOutlet → K.hold_N`).
   - Terdiri dari **inti curahan** (silinder/kerucut melengkung tipis bertekstur biji yang tergulir berdasarkan `tSec`) + **butiran jatuh** (`InstancedMesh` berisi ~80–150 butir per titik curah [`❓`]) yang posisi vertikalnya dihitung langsung dengan rumus jatuh bebas deterministik `y(i, tSec)` memakai `seed`.
   - **Kepulan debu halus** (opsional saat *grab* menuang ke `H` Eco-Hopper, lalu langsung tersedot ke filter *baghouse* untuk menunjukkan fungsi anti-debu `H` [`📐` `lingkup.md` §3]).

### 2.5. Sutradara Kamera (`src/adegan/camera.js`)

Untuk video edukasi, kamera tidak boleh bergerak pusing atau berputar acak. Setiap skenario memiliki daftar **`shots`** (bidikan terencana):

- **Tipe transisi:**
  - `'cut'` — potong langsung ke sudut berikutnya (cocok saat berpindah zona, mis. dari dermaga ke jembatan timbang).
  - `'glide'` — meluncur halus dari posisi & target A ke B memakai kurva halus (`smooth` / `CatmullRomCurve3`).
- **Tipe bidikan:**
  - **Statis / Geser lambat (*establishing shot*):** menunjukkan gambaran luas 4 zona terminal.
  - **Ikut objek (*follow shot*):** target kamera menempel ke posisi dunia sebuah aset/socket (mis. mengikuti truk `T` naik ke `W` Jembatan Timbang, atau mengikuti capit `G` menuang ke `H` Eco-Hopper).
  - **Close-up edukasi:** menyorot detail penting (mis. sirip *Flex-Flap* membuka, tutup palka `K` merapat saat hujan, atau kaca intip `V` Conveyor tetap mengalir).
- **Kunci di Viewer:** User bisa memilih mode **Kamera Otomatis (Sutradara)** atau mengambil alih ke **Kamera Bebas (Orbit)** kapan saja di browser.

### 2.6. Efek Cuaca Hujan (`src/adegan/weather.js`)

Dikendalikan oleh satu angka utama `rainIntensity` (`0` = cerah, `1` = hujan deras) yang berubah mulus di timeline:

| Elemen | Cerah (`rainIntensity = 0`) | Hujan (`rainIntensity = 1`) | Sumber |
|---|---|---|---|
| Langit & kabut (`scene.background`, `scene.fog`) | Biru maritim cerah (`#cfe1ec`), kabut jauh | Abu-abu mendung (`#7d8a96`), kabut lebih dekat | `📐` `viewer.js` / `❓` |
| Cahaya matahari (`sun.intensity`) | `2.75` hangat (`#fff4e4`) | Meredup ke `~0.95` dingin (`#cdd9e5`), `hemi` abu-abu sejuk | `📐` `viewer.js` / `❓` |
| Tetes hujan 3D | Tersembunyi (`visible = false`) | `InstancedMesh` ~1.500–2.500 garis hujan miring (arah angin ringan) yang mengelilingi posisi kamera aktif; posisi dihitung deterministik dari `(tSec, seed)` | `❓` |
| Efek permukaan basah | `roughness` normal (beton `0.94`) | `roughness` lantai dermaga & aspal turun tipis (`~0.45`) agar tampak basah mengilap terkena hujan | `❓` |

---

## 3. Rancangan 3 Skenario Utama

Ketiga skenario disusun langsung dari peta alur `pengetahuan/model-domain.md` §4 dan memakai **nama *joint* eksisting** yang sudah diverifikasi di kode `src/assets/`.

> **Catatan kelas kapal:** Secara bawaan (`default`), ketiga skenario menggunakan **Panamax (7 palka, *gearless*)** agar seluruh alat dermaga (`G`, `U`, `L`) tampil maksimal [`❓`]. User tetap dapat mengganti pilihan kapal ke **Supramax / Handysize** (crane dek ikut bekerja) atau **Tongkang (`N`)** (dengan terpal gulung `tarpCover`) dari menu skenario [`👤`].

### 3.1. Mode 1 — Skenario Bongkar (*Unloading*) (`id: 'unloading'`)

**Tujuan edukasi:** Memperlihatkan 2 jalur bongkar utama (Jalur *Grab + Eco-Hopper* & Jalur *Ship Unloader* kontinu) dari palka kapal hingga masuk ke Silo, termasuk peran Truk Curah & Jembatan Timbang [`👤`].
**Estimasi durasi:** `72 detik` [`❓`]

| Babak | Waktu (`tSec`) | Aksi Aset & Joint Utama (Kode Nyata) | Bidikan Kamera & Pesan Edukasi |
|---|---|---|---|
| **1. Pembuka & Buka Palka** | `0 – 10 dtk` | Kapal `K` bersandar penuh (`cargoLevel: 0.85`). Tutup palka `K.hatchHold2`, `K.hatchHold3`, `K.hatchHold4` membuka `0 → 1`. | *Glide* luas dari laut (`+Z`) memperlihatkan 4 zona terminal & palka kapal mulai terbuka. |
| **2. Jalur Grab + Eco-Hopper** | `10 – 28 dtk` | `G` Grab Crane menjalankan 2 siklus penuh (`slew`, `luff`, `hoist`, `grabOpen`, `grabPayload`): sendok dari palka `K` → ayun ke atas `H` Eco-Hopper → tuang biji (`H.flexFlap` buka `0 → 50°` lalu tutup, debu tersedot filter). `K.cargoHold2` turun bertahap. | *Medium shot* fokus pada `G` → `H`, lalu *close-up* mulut `H` memperlihatkan tirai karet *Flex-Flap* menahan debu. |
| **3. Muat Truk & Jembatan Timbang** | `28 – 44 dtk` | Di kolong `H`: `H.trafficLight = 0` (merah), `H.spoutExtend` turun (`0 → 1.5 m`), `H.dischargeGate` buka (`0 → 42°`), bak truk `T` (`tarpOpen = 1`, `cargoLevel: 0 → 0.9`). Setelah penuh, `H.trafficLight = 1`, terpal `T.tarpOpen → 0` menutup, truk melaju ke `W` Jembatan Timbang (`W.entryBarrier`, `W.entryLight`, berhenti di dek, `W.weightReading` naik ke `42 t`, `W.exitBarrier` buka). | *Follow shot* mengikuti truk `T` keluar dari kolong `H` menuju dek `W` Jembatan Timbang. |
| **4. Jalur Ship Unloader Kontinu** | `44 – 58 dtk` | Di palka lain: `U` Ship Unloader menurunkan lengan (`travel`, `slew`, `luff`, `armKick`, `armTelescope`) masuk ke palka `K` → `U.intakeRun = 1`, `U.cargoFlow = 1`. Aliran kontinu masuk ke `V` Conveyor dermaga tertutup (`V.beltRun`, `V.cargoFlow = 1`). Sarat kapal `K` perlahan naik karena beban berkurang. | *Cut* ke `U` Ship Unloader, lalu *glide* menyusuri terowongan `V` Conveyor tertutup (kaca intip memperlihatkan biji berjalan). |
| **5. Naik ke Silo Penyimpanan** | `58 – 72 dtk` | Biji dari `V` (dan pit bongkar truk `T`) masuk ke `E` Bucket Elevator (`E.beltRun`, `E.cargoFlow = 1`, `E.diverterValve` mengarah ke Silo target) → diangkat vertikal ke puncak `S` Silo (`S.cargoLevel` naik `0.25 → 0.75`; opsi mode `cutaway` untuk memperlihatkan tumpukan naik di dalam silo [`❓`]). | *Tilt-up* mengikuti menara `E` Bucket Elevator hingga puncak `S` Silo, ditutup *wide shot* terminal. |

---

### 3.2. Mode 2 — Skenario Muat (*Loading*) (`id: 'loading'`)

**Tujuan edukasi:** Memperlihatkan arah sebaliknya — bagaimana biji kering diambil dari Silo tertutup, dinaikkan ke jalur *conveyor*, lalu dimuat perlahan oleh *Shiploader* ke dalam palka kapal tanpa menerbangkan debu [`👤`].
**Estimasi durasi:** `56 detik` [`❓`]

| Babak | Waktu (`tSec`) | Aksi Aset & Joint Utama (Kode Nyata) | Bidikan Kamera & Pesan Edukasi |
|---|---|---|---|
| **1. Pengeluaran dari Silo** | `0 – 14 dtk` | Di Zona 4: `S` Silo penuh (`S.cargoLevel: 0.85 → 0.55`), `S.dischargeGate = 1`, `S.sweepAuger` berputar halus. Biji mengalir ke `V` Conveyor bawah → naik lewat `E` Bucket Elevator (`E.beltRun`, `E.cargoFlow = 1`). | *Cut* di Zona 4 (Silo & menara `E`), menyorot jalur bawah yang sepenuhnya tertutup. |
| **2. Koridor Conveyor ke Dermaga** | `14 – 24 dtk` | Jalur `V` Conveyor galeri/apron (`V.beltRun`, `V.cargoFlow = 1`) menyalurkan biji menuju *tripper car* pada `L` Shiploader di Zona 2. | *Glide* cepat mengikuti terowongan `V` dari Zona 4 melewati Zona 3 menuju dermaga (Zona 2). |
| **3. Penempatan Shiploader** | `24 – 36 dtk` | Kapal `K` dalam kondisi sarat ringan (*ballast*, `cargoLevel = 0.10`), `K.hatchHold3` terbuka penuh (`1`). `L` Shiploader keluar dari pose parkir: `L.travel` sejajar palka #3, `L.slew: 90° → 0°`, `L.luff: 70° → 8°`, `L.boomShuttle` (Panamax) `0 → 3 m`, lalu `L.chuteTelescope: 0 → 0.65` turun mendekati dasar palka. | *Medium shot* serong ¾ dermaga memperlihatkan lengan panjang `L` berputar dan corong teleskopik memanjang ke dalam palka. |
| **4. Pengisian Palka & Sarat Turun** | `36 – 56 dtk` | `L.cargoFlow = 0.85`, curahan biji mengalir dari `L.chuteOutlet` ke palka #3. `L.chuteKick` mengayun pelan (`-8° .. +8°`) meratakan tumpukan (*trimming*), sementara `L.chuteTelescope` sedikit memendek mengikuti tingginya tumpukan. `K.cargoHold3` naik `0.10 → 0.85` dan lambung kapal `K` perlahan turun (sarat bertambah). | *Close-up* ujung corong anti-debu `L` di atas tumpukan biji, lalu tarik mundur ke *wide shot* kapal yang semakin dalam saratnya. |

---

### 3.3. Mode 3 — Skenario Hujan (*Rain Stop*) (`id: 'rainStop'`)

**Tujuan edukasi:** Menunjukkan prosedur darurat khas terminal pangan/biji-bijian saat hujan turun: hentikan bongkar/muat segera, tarik alat ke parkir aman, tutup rapat palka kapal agar biji tidak rusak/busuk, sementara jalur tertutup tetap aman beroperasi [`👤`].
**Estimasi durasi:** `50 detik` [`❓`]

| Babak | Waktu (`tSec`) | Aksi Aset & Joint Utama (Kode Nyata) | Bidikan Kamera & Pesan Edukasi |
|---|---|---|---|
| **1. Operasi Normal & Awan Datang** | `0 – 10 dtk` | Cuaca mulai mendung (`rainIntensity: 0 → 0.35`). `L` Shiploader / `U` Ship Unloader sedang aktif memuat/membongkar (`cargoFlow = 0.85`), palka `K.hatchHold2..4 = 1` terbuka. | *Wide shot* dermaga memperlihatkan operasi berjalan normal sementara langit mulai gelap. |
| **2. Hujan Turun & Hentikan Aliran** | `10 – 18 dtk` | Hujan turun (`rainIntensity: 0.35 → 1.0`), tetes hujan 3D aktif, dek dermaga tampak basah. Sinyal stop aktif: `L.cargoFlow → 0`, `U.cargoFlow → 0`, `G.grabPayload → 0`, `U.statusBeacon = 1`. | *Medium shot* pada ujung alat & palka memperlihatkan aliran biji langsung berhenti saat hujan turun. |
| **3. Tarik Alat ke Parkir Aman** | `18 – 30 dtk` | Lengan seluruh alat dermaga ditarik keluar dari atas palka agar tutup palka tidak terbentur: `L.chuteTelescope → 0`, `L.boomShuttle → 0`, `L.luff: 8° → 70°`, `L.slew: 0° → 90°` (sejajar dermaga); `U.armTelescope → 0`, `U.luff` naik & `U.slew` parkir; `G` angkat boom & putar ke darat. | *Glide* di atas dek kapal memperlihatkan lengan-lengan raksasa ditarik mundur serempak ke atas dermaga. |
| **4. Tutup Palka Kapal Rapat** | `30 – 40 dtk` | Semua tutup palka `K.hatchHold1..N` menutup rapat (`1 → 0`; *side-rolling* di Panamax / *folding* di Supramax–Handysize; atau terpal `N.tarpCover: 0 → 1` bila memakai Tongkang). Terpal truk `T.tarpOpen → 0` juga tertutup. | *Close-up* panel tutup palka `K` bergeser/melipat menutup rapat di tengah hujan deras. |
| **5. Jalur Tertutup Tetap Aman** | `40 – 50 dtk` | Hujan masih deras (`rainIntensity = 1.0`). Kamera menyorot `V` Conveyor tertutup, `E` Bucket Elevator, dan `S` Silo yang **tetap berjalan** (`beltRun` berputar, `cargoFlow = 0.7`, `statusBeacon` normal) menyelesaikan pemindahan sisa biji di dalam terowongan kedap air. | *Cut* ke Zona 3–4 (kaca intip `V` Conveyor & `S` Silo) menegaskan mengapa terminal biji-bijian memakai jalur tertutup. |

---

## 4. Integrasi dengan Viewer (`src/viewer/viewer.js`)

Agar user bisa menonton, memeriksa detail, dan melakukan QC skenario langsung di browser tanpa mengubah kode [`👤`], `src/viewer/viewer.js` akan diperluas secara ringan dan non-destruktif:

1. **Mode baru di sidebar kiri: `Adegan` (di samping `Satu aset` & `Galeri`):**
   - Tombol baru **`Adegan Terminal`** di bagian bawah sidebar kiri (sejajar tombol `Galeri`) yang memuat rakitan dunia (`src/dunia/`) beserta pemutar skenario (`src/adegan/`).
   - Mode `Satu aset`, `Galeri`, dan `Mode Edit` tetap berjalan seperti semula tanpa perubahan perilaku.
2. **Kontrol Skenario di Panel Kanan (lil-gui):**
   - **Folder `Skenario`:**
     - Pilihan skenario: *Mode 1 — Bongkar*, *Mode 2 — Muat*, *Mode 3 — Hujan*.
     - Pilihan varian: *Kelas kapal* (Panamax / Supramax / Handysize / Tongkang), *Jenis biji* (Gandum / Jagung), *Tampilkan teks babak* (on/off).
   - **Pemutar Timeline (perluasan `buildAnimPlayer`):**
     - Tombol `Reset`, `Perlambat`, `Play/Pause`, `Percepat` (`0,25× .. 2×`) yang sudah ada tetap dipakai.
     - *Scrubber* menampilkan waktu **`MM:SS / MM:SS`** (bukan `0..1`) dan **tombol/penanda loncat babak** (klik langsung ke Babak 1, 2, 3, 4, 5).
   - **Folder `Kamera`:**
     - Sakelar **Kamera Sutradara (Otomatis)** — bila dimatikan (atau saat user mulai menggeser mouse/orbit), kamera berpindah mulus ke **Kamera Bebas (Orbit)** agar user bisa memeriksa bagian mana pun saat animasi jalan atau dijeda.
     - Daftar tombol **Sudut Cepat** (Tampak Udara 4 Zona, Palka & Alat Dermaga, Kolong Eco-Hopper, Jembatan Timbang, Menara Elevator & Silo).
3. **Mode Bersih & API Render Headless (`window.__viewer`):**
   - Parameter URL `?render=1&scenario=unloading&ship=Panamax&cargo=Gandum&caption=0` otomatis:
     - Menyembunyikan seluruh panel UI, tombol, breadcrumb QC, dan overlay *loading*.
     - Mengunci rasio tampilan dan menonaktifkan *loop* `requestAnimationFrame` otomatis.
   - Menambahkan 2 fungsi kontrol di `window.__viewer`:
     - `loadScenario(id, opts)` — membangun dunia + skenario tertentu dan menunggu siap.
     - `renderScenarioFrame(tSec)` — mengevaluasi skenario tepat pada detik `tSec`, memanggil `asset.update(tSec, dtFixed)`, memperbarui kamera sutradara, dan menjalankan `renderFrame()` satu kali secara sinkron.

---

## 5. Rancangan Render Video Offline (`tools/render/`) — *Ditunda ke Tahap Berikutnya* (`👤`)

> **Catatan status:** Atas keputusan user, pembangunan `tools/render/` dilewati terlebih dahulu agar fokus menyelesaikan dunia terminal (`src/dunia/`) dan pemutar skenario interaktif (`src/adegan/`) di Viewer. Rancangan di bawah dipertahankan sebagai acuan tahap berikutnya.

### 5.1. Arsitektur Perekaman Frame-by-Frame

```mermaid
flowchart LR
  CLI["CLI Node.js<br/>(render-video.mjs)"] --> SRV["serve.py lokal<br/>(port terpisah)"]
  CLI --> PW["Playwright Headless<br/>(index.html?render=1)"]
  SRV --> PW
  PW -->|"Loop i = 0..N-1<br/>renderScenarioFrame(i / fps)"| PNG["Gambar Frame PNG<br/>(piped / buffer)"]
  PNG -->|"stdin pipe"| FF["ffmpeg<br/>(H.264, yuv420p)"]
  FF --> OUT["out/<nama>.mp4<br/>(Landscape 16:9)"]
```

**Mengapa *pipe* langsung ke `stdin` `ffmpeg`?** [`❓`]
Untuk video 72 detik pada 30 fps (`2.160` frame Full HD), menyimpan ribuan file PNG sementara bisa memakan 4–8 GB ruang disk. Dengan mengalirkan *buffer* PNG langsung ke `ffmpeg` (`-f image2pipe -vcodec png -i -`), tidak ada tumpukan file sementara, proses lebih cepat, dan ruang disk aman (tetap tersedia opsi `--keep-frames` bila user ingin memeriksa frame mentah).

### 5.2. Spesifikasi Video & Perintah CLI

| Pengaturan | Nilai Default | Opsi yang Didukung | Sumber |
|---|---|---|---|
| **Rasio & Resolusi** | `1920×1080` (Full HD 16:9) | `--res 720p` (draf cepat), `1080p`, `4k` (`3840×2160`) | `👤` landscape utama, `❓` resolusi |
| **Frame rate (`fps`)** | `30 fps` | `--fps 15` (draf), `30`, `60` | `❓` |
| **Codec & Format** | `.mp4` (`libx264`, `-pix_fmt yuv420p`, `-crf 18`, `-movflags +faststart`) | Kompatibel penuh di macOS QuickTime, Windows Media Player, YouTube, WhatsApp, & HP | `📐` standar video web |
| **Antialiasing / AO** | WebGL AA aktif + GTAO (`--ao`, default aktif di 1080p) | `--no-ao` untuk render draf lebih cepat | `📐` `viewer.js` |
| **Potong rentang uji** | Penuh (`0 .. duration`) | `--start 10 --end 25` untuk uji sebagian babak saja | `❓` |
| **Folder hasil** | `out/<scenario>-<ship>-<res>-<fps>fps.mp4` | Sudah terdaftar di `.gitignore` (tidak ikut ter-commit) | `📐` `AGENTS.md` §4 |

**Contoh pemakaian singkat (identik di Mac & Windows 11):**
```bash
# Render draf cepat untuk QC (720p, 15 fps)
node tools/render/render-video.mjs --scenario unloading --res 720p --fps 15

# Render final edukasi (1080p, 30 fps, dengan GTAO)
node tools/render/render-video.mjs --scenario rainStop --ship Panamax --cargo Gandum
```

### 5.3. Kompatibilitas Mac (Kantor) & Windows 11 + RTX (Rumah)

1. **Server Python otomatis:** Sama seperti `tools/qc/qc-playwright.mjs` [`📐`], skrip memilih `python` di Windows (`win32`) dan `python3` di Mac/Linux, serta memakai port acak/bebas (mis. `5190`) agar tidak bentrok dengan tab Viewer user di port `5173`.
2. **Akselerasi GPU vs Software Fallback:**
   - Secara bawaan, Playwright diluncurkan dengan akselerasi GPU perangkat keras (`--use-gl=angle` tanpa memaksa `swiftshader`) agar PC Windows 11 (RTX 5060 Ti) dan Mac Apple Silicon dapat merender 1080p + GTAO dengan cepat [`❓`].
   - Jika lingkungan tidak mendukung GPU headless, skrip otomatis *fallback* (atau lewat flag `--software`) ke SwiftShader (`--use-angle=swiftshader`) agar tetap jalan tanpa error.
3. **Pemeriksaan `ffmpeg` ramah pemula:** Sebelum mulai merender, skrip mengecek ketersediaan `ffmpeg`. Bila belum terpasang, skrip langsung berhenti dengan pesan bahasa Indonesia sederhana beserta 1 baris perintah pasang (`brew install ffmpeg` di Mac / `winget install Gyan.FFmpeg` di Windows 11).
4. **Progres & estimasi waktu (ETA):** Menampilkan bar progres sederhana di terminal (mis. `[420/2160] 19% · 2,4 fps · sisa ±12 menit`) dan ringkasan ukuran file akhir.

---

## 6. Rencana Struktur File Modular

```text
src/adegan/
├── index.js                 daftar skenario (SCENARIOS) & helper muat skenario
├── player.js                ScenarioPlayer: kontrol waktu tSec, babak, reset, update deterministik
├── timeline.js              fungsi bantu timeline berbasis detik (window01, holdSec, loopCycles, evalTrack)
├── camera.js                CameraDirector: interpolasi shot (cut / glide / follow) & preset sudut cepat
├── cargo-flow.js            visual curahan jatuh, partikel biji InstancedMesh deterministik, & kepulan debu
├── weather.js               efek hujan deterministik (langit mendung, kabut, cahaya, tetes hujan, efek basah)
└── skenario/
    ├── unloading.js         Mode 1 — Bongkar (Grab+Eco-Hopper, Truk+Timbang, Ship Unloader → Conveyor → Silo)
    ├── loading.js           Mode 2 — Muat (Silo → Elevator → Conveyor → Shiploader → Kapal)
    └── rain-stop.js         Mode 3 — Skenario Hujan (stop aliran, parkir lengan, tutup palka, jalur tertutup jalan)

tools/render/
├── render-video.mjs         CLI utama: parsing argumen, cek ffmpeg, jalankan serve.py + Playwright + ffmpeg
└── presets.mjs              konfigurasi resolusi (720p/1080p/4k), codec ffmpeg, & profil draf vs final
```

---

## 7. Asumsi Terbuka (`❓`) & Keputusan untuk User

Sebelum mulai menulis kode `src/adegan/` dan `tools/render/`, mohon konfirmasi singkat (cukup jawab setuju / ubah poin yang diinginkan):

**Asumsi yang perlu dikonfirmasi:**
- `❓` **Durasi bawaan video:** Mode 1 Bongkar ±`72 dtk`, Mode 2 Muat ±`56 dtk`, Mode 3 Hujan ±`50 dtk` (bisa diperpanjang/dipendekkan nanti per babak).
- `❓` **Spesifikasi render final:** Default `1920×1080` (1080p) pada `30 fps`, format `.mp4` (`H.264`), dengan GTAO aktif dan *stream* langsung ke `ffmpeg` tanpa menyimpan file PNG sementara.
- `❓` **Teks keterangan babak (*caption*):** Tersedia sebagai lapisan opsional (bisa dinyalakan untuk video edukasi langsung pakai, atau dimatikan bila user ingin menambahkan teks/sulih suara sendiri di aplikasi editor video seperti CapCut/DaVinci Resolve).
- `👤` **Mode `cutaway` Silo 2 di Mode 1 & 2:** Disetujui sebagai **opsi yang bisa diaktifkan/matikan**, dengan **default aktif (`true`)** pada Silo 2 (`S_flat_2`) untuk memperlihatkan naik-turunnya tumpukan biji secara edukatif.
- `👤` **Tahap bangun:** `src/adegan/` dibangun sekarang; `tools/render/` ditunda ke tahap berikutnya.

---

- **Persetujuan user untuk mulai bangun `src/adegan/`:** `[x] Disetujui (10 Desember 2026)` · `tools/render/`: `[ ] Ditunda`
