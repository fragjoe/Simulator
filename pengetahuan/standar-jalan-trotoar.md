# Standar Jalan, Trotoar & Kendaraan Pelabuhan

Dokumen acuan tunggal untuk seluruh relasi geometri, elevasi, marka, dan pergerakan kendaraan di Dunia Terminal Curah Kering (`src/dunia/layout.js`, `jalan.js`, `trotoar.js`) serta aset terkait (`SW`, `T`, `FT`, `PD`, `TR`).

---

## 1. Kontrak Elevasi 4 Lapis (Anti-Tembus & Anti-Kedip `R-SURF-02`)

| Lapisan | Elevasi `Y` (m) | Selisih dari Daratan | Aturan Penempatan | Sumber |
|---|---:|---:|---|---|
| Pelat beton daratan (`Y_DECK`) | `3,500` | `0,000` | Fondasi gedung, silo, gudang, pagar, **serta seluruh properti (`TR` pohon, `PD` halte, lampu, rambu, tong sampah, dll.) di luar trotoar** | 📐 👤 |
| Permukaan aspal jalan (`Y_ROAD`) | `3,555` | `+0,055` | **Semua ban kendaraan menapak di sini** | 📐 |
| Marka jalan & arsir (`Y_MARK`) | `3,565` | `+0,065` | `+1 cm` di atas aspal agar 0 *z-fighting* | 📐 |
| Permukaan dek trotoar | `3,700` | `+0,200` | **100% jalur bersih pejalan kaki (dilarang menaruh pohon, halte, lampu, rambu, atau properti lain di atas dek trotoar)** | 📐 👤 |
| Puncak kanstin chamfer | `3,715` | `+0,215` | Lebar kanstin `0,22 m` (`+0,16 m` dari aspal) | 📐 |

---

## 2. Arsitektur Lajur Jalan & Corong Jembatan Timbang

| Jenis Ruas | Lebar Aspal | Skema Lajur | Marka Tengah | Kendaraan & Aturan | Sumber |
|---|---:|---|---|---|---|
| Akses Luar Gerbang (`Z = -214..-188`) | `27,0 m` | 6 lajur (3 Masuk + 3 Keluar) | Kuning ganda + putih putus-putus | Sesuai 6 portal `GH_main` (`3,60 m`/portal) | 📐 |
| Jalan Tembus Non-Timbang (`X = -18`) | `9,6 m` | 2 lajur berlawanan | Kuning ganda | Mobil kantor/staf lurus tanpa timbang | 👤 |
| Dermaga Barat (`F_WEST_PIER`) | `8,4 m` | 2 lajur berlawanan (`4,2 m × 2`) | Kuning ganda | **Lajur kanan** (aturan simulasi, 👤 user: tidak mengikuti lajur kiri Indonesia); bundaran putar balik di ujung utara; akses muat/bongkar barat | 👤 📐 |
| **Koridor 1 Arah Internal** (`Z = -134`, `-152`, `-166`, `X = -152`, `+96`, `Z = -46`, `-106`, `X = +124`, U-Turn Barat) | **`8,4–8,8 m`** | **2 lajur searah (`4,2–4,4 m × 2`)** | **Putih putus-putus tengah** | Truk utama di **lajur kanan** pengemudi (offset `2,15 m`, `src/sim/jaringan-lajur.js`); lajur kiri = lajur bebas untuk patroli/mobil staf melewati antrean timbang. Jembatan timbang digeser user ke lajur kanan (lateral `2,46–2,71 m`) | 👤 📐 |
| **Zona Jembatan Timbang** (`W_in`, `W_in_2`, `W_out`, dek `3,35 m`) | `8,8 m` → `3,35 m` | 2 lajur menyatu jadi **1 lajur tengah** | **Sepasang garis kuning lurus simpel (`±2,15 m`)** | Tanpa garis silang atau arsir ramai agar menyatu rapi dengan ramp beton timbang | 📐 👤 |
| Cabang Receiving Pit (`Z = -126`) | `7,2 m` | 1 lajur truk bongkar + ruang buka pintu | Tanpa garis tengah | Truk lurus di tengah menuju kolong `RP1`/`RP2` | 📐 |
| Apron Dermaga Utama (`Z > -37,8`, loop `X = -152 → Z = -8 → X = +96`) | `7,7 m` bersih (`2 lajur @ 3,85 m`) | **2 lajur searah di atas beton dermaga (tanpa aspal!)** | **Border kuning solid + kuning putus-putus tengah + jejak ban halus + transisi gradasi & zebra cross kuning di `Z = -37,8`** | Busur sudut 90° konsentris `r = 9 m` (`r_in = 5,15 m`, `r_out = 12,85 m`), bebas rel crane | 👤 📐 |

---

## 3. Aturan Kaitan Trotoar, Belokan & Penempatan Dekorasi

1. **Lebar, Sambungan & Ujung Landai Trotoar (`trotoar.js`):**
   - Seluruh jaringan trotoar internal seragam lebar **`SW_STD = 1,70 m`** (total dengan kanstin `0,22 m` = **`1,92 m`**) dan disatukan kontinu (*stitch → sweep*, `0` dinding tutup internal, `0` sisi terbalik `R-MESH-02`), dengan alas menapak penuh hingga pelat daratan `Y_DECK`.
   - Setiap ujung putus trotoar (rantai terbuka `!closedLoop`) otomatis melandai halus ke dalam sepanjang **`1,30 m`** (4 ruas kurva lembut turun hingga bibir tipis `1,2 cm` di atas `Y_DECK`, tidak memanjang keluar agar bebas jembatan timbang/bukaan). 👤 📐
   - Panjang ruas lurus sebelum sudut siku miter 90° wajib **`> 1,92 m`** agar tepi dalam tidak terlipat.
2. **Radius Belok Standar Pelabuhan Asli (Anti-"Sirkuit Balap"):**
   - Simpang utama truk trailer (`8,4–8,8 m` 2 lajur): fillet sudut trotoar **`r = 4,5–5,0 m`** (tegas seperti pelabuhan/kawasan industri nyata, tetap aman untuk sapuan roda trailer 16 m). 📐 👤
   - Simpang area kantor / mobil staf (`OB`, `CB`, jalan tembus): **`r = 2,8–4,0 m`**; hidung pulau pemisah minimal **`r = 2,4 m`** (`> 1,92 m` lebar trotoar). 📐
   - Belokan 90° koridor utama & Apron Dermaga: **`r_sumbu = 7,5–9,0 m`** (jangan `r = 18 m` seperti lintasan balap); ujung putar balik blok memakai **2× belok 90° tegas (`r = 7,0 m` + ruas tegak `4 m`)** alih-alih *hairpin* setengah lingkaran penuh. 👤
   - **Larangan jalan buntu terpotong kotak:** setiap ujung jalan wajib berakhir dengan **loop putar balik tertutup** (seperti ujung timur `X = -198`) atau **bundaran putar balik (*cul-de-sac*)** ber-pulau tengah (seperti ujung utara Dermaga Barat `R = 8,2 m`). 👤
   - Sudut siku 90° (`X = +96 × Z = -134`) hanya untuk lalu lintas lurus atau belok kendaraan kecil/forklift.
   - **Sapuan gandengan (*off-tracking*):** saat belok, roda gandengan memotong ke **sisi dalam** tikungan lebih jauh dari roda kepala truk. Sudut tekuk gandengan terhadap kepala truk dibatasi **±70°** ❓ (batas aset `T`). Tikungan yang dilewati truk gandeng butuh lengkung trotoar dalam **`r ≈ 8 m`** (contoh tikungan `−32; −114`) 📐 (§159).
   - **Putar balik di sudut sempit:** bila roda gandengan tetap menyapu sudut, sudut trotoar **dipotong miring lalu diaspal** dengan kanstin diagonal (contoh sudut timur laut putar balik `RP`), bukan memaksa truk melambat ekstrem. 👤 (§159)
   - **Cek wajib:** setiap rute truk diuji sapuan badan terhadap kanstin (`out/qc/cek-sapuan.mjs`); target senggolan `≤ 0,1 m`.
3. **Trotoar 100% Bersih dari Properti (`PD`/`TR`):**
   - Seluruh properti (pohon `TR`, halte/shelter, lampu jalan, rambu, cermin tikungan, tong sampah, hidran, papan K3, & tiang bendera `PD`) dipasang **di luar trotoar** di atas pelat daratan `Y_DECK = 3,500 m` (di belakang tepi luar trotoar/`edging` atau di pulau median/taman) dengan jarak aman bebas trotoar, jalan aspal, dan bangunan utama (`cek-dunia.mjs`: `0` properti di atas trotoar/jalan). 👤 📐
4. **Zona Bukaan Wajib Bebas Trotoar:**
   - Jembatan timbang (`W_in`, `W_in_2`, `W_out`), zona ATRET `SH1..SH4`, mulut `RP1`/`RP2`, pintu *loading dock* gudang (`WH`), akses parkir kantor (`OB_control`), dan sisi laut Apron Dermaga.
5. **Parkir Alat Beroda yang Hanya Maju-Mundur:**
   - Eco-hopper (`H`) hanya bisa bergerak lurus searah badannya, dan memutarnya butuh lingkar **±18 m**. Parkirnya wajib di **jalur lurus yang tersambung ke posisi kerja** (sekarang ujung jalur apron `Z = −8`: H1 `X = +45,5`, H2 `X = −70`), **bukan lajur buntu berkanstin** (lajur lama lebar 14 m < 18 m). 📐 (§159)
   - Urutan lajur alat sama di semua preset (H1 selalu di sisi `+X` dari H2) agar alat tidak saling melintas saat berangkat ke dermaga.
   - Mobile crane (`G`) parkir **sejajar jalur** agar bisa mundur langsung ke posisi kerja tanpa berputar di tempat.

---

## 4. Aturan Gerak & Kecepatan Skenario Kendaraan (Siap Animasi)

- **Kecepatan maks jalan lurus (dipakai simulasi `src/sim/kendaraan-profil.js`, §159):** ❓
  | Kendaraan | Lurus | Mundur (atret) | Batas percepatan samping |
  |---|---|---|---|
  | Truk hopper gandeng ±40 t | ±30 km/jam | ±5 km/jam | `1,4 m/dtk²` (bermuatan, anti-guling) |
  | Truk tipper 6×4 | ±30 km/jam | ±5 km/jam | `1,6 m/dtk²` |
  | Pikap patroli & SUV kantor | ±40 km/jam | ±7 km/jam | `2,6 m/dtk²` |
- **Kecepatan tikungan tidak memakai satu angka tetap:** dihitung dari tajam belokan `v = √(batas samping ÷ kelengkungan)`, lalu diambil yang terkecil dengan batas zona (timbang, apron, area kantor/zebra cross tetap pelan). Makin tajam belokan, makin pelan. 📐 (rumus fisika gerak melingkar)
- **Melambat sebelum, bukan di dalam tikungan:** kendaraan mulai mengerem halus (±0,9–1,6 m/dtk²) jauh sebelum tikungan/zona pelan/titik STOP; pengereman normal ±2,2–3,5 m/dtk². Truk gandeng berat lambat mempercepat: 0 → 30 km/jam ±11 dtk. ❓
- **Jaga jarak & tanpa sentakan:** kendaraan di belakang menyesuaikan jarak dengan yang di depan (model pengemudi IDM) dan perubahan percepatan dibatasi agar gerak tidak patah-patah. 📐
- **Titik `STOP` wajib:** sebelum gerbang `GH_main`, pos sampling `GP`, sebelum naik dek `W_in`/`W_in_2`/`W_out`, mulut `RP1`/`RP2`, dan sebelum zebra cross bila ada pejalan kaki.
- **Sumber rute:** seluruh kurva sumbu jalan berada di `ROAD_WAYPOINTS` ([src/dunia/layout.js](../src/dunia/layout.js)) — dapat ditampilkan langsung di Mode Dunia lewat sakelar **Alur Truk 3D**.

---

## 5. Standar Visual Aspal, Marka & Persimpangan Bersih

1. **Aspal Halus Bersih (`src/dunia/jalan.js`):**
   - Pakai **abu-abu aspal sedang halus** (`base ≈ 104`, `color: 0xffffff`, variasi bercak tipis & `bumpScale ≈ 0,005`), **hindari hitam pekat** (menelan tekstur) dan **hindari noise/bump berlebihan** (terlihat kasar seperti kerikil). 👤
2. **Marka Jalan Lembut (*Soft Thermoplastic*, `src/dunia/jalan-marka.js`):**
   - Putih lembut **`#c5c9cd`** (`opacity 0,72`) dan kuning oker lembut **`#c8a957`** (`opacity 0,76`), `roughness 0,90`, `depthWrite: false`, agar menyatu natural dengan permukaan aspal dan tidak menyilaukan kamera. 👤
3. **Garis Tepi, Penyeberangan & Persimpangan Bersih:**
   - Garis tepi putih dekat trotoar wajib disubdivisi rapat (`≤ 0,20 m` pada ruas panjang) sebelum `skipPredicates` agar **selalu putus tepat di mulut simpang** (tidak pernah memotong tengah persimpangan) dan menyambung rapat ke setiap fillet. 📐
   - **Anti-celah 1-piksel (*T-junction hairline*):** setiap temu ruas jalan & sisi lurus fillet ditutup lapisan `road_seam_seal` (`1,2 cm` di bawah aspal) agar pelat daratan terang tidak mengintip tipis di WebGPU/MSAA. 📐
   - **Zebra cross di semua mulut simpang bertrotoar** (25 titik) dengan garis henti hanya pada sisi datang & pemotongan otomatis garis pembagi 2 lajur — tetap mengecualikan zona bahaya (timbang, ATRET, *Receiving Pit*, apron crane), tanpa garis putus-putus mulut simpang semu, dan tanpa *shortcut* diagonal tak terpakai. 👤
