# Standar Jalan, Trotoar & Kendaraan Pelabuhan

Dokumen acuan tunggal untuk seluruh relasi geometri, elevasi, marka, dan pergerakan kendaraan di Dunia Terminal Curah Kering (`src/dunia/layout.js`, `jalan.js`, `trotoar.js`) serta aset terkait (`SW`, `T`, `FT`, `PD`, `TR`).

---

## 1. Kontrak Elevasi 4 Lapis (Anti-Tembus & Anti-Kedip `R-SURF-02`)

| Lapisan | Elevasi `Y` (m) | Selisih dari Daratan | Aturan Penempatan | Sumber |
|---|---:|---:|---|---|
| Pelat beton daratan (`Y_DECK`) | `3,500` | `0,000` | Fondasi gedung, silo, gudang, pagar | 📐 |
| Permukaan aspal jalan (`Y_ROAD`) | `3,555` | `+0,055` | **Semua ban kendaraan menapak di sini** | 📐 |
| Marka jalan & arsir (`Y_MARK`) | `3,565` | `+0,065` | `+1 cm` di atas aspal agar 0 *z-fighting* | 📐 |
| Permukaan dek trotoar | `3,700` | `+0,200` | **Semua pohon `TR`, lampu, rambu, bangku & patok `PD` menapak di sini** | 📐 |
| Puncak kanstin chamfer | `3,715` | `+0,215` | Lebar kanstin `0,22 m` (`+0,16 m` dari aspal) | 📐 |

---

## 2. Arsitektur Lajur Jalan & Corong Jembatan Timbang

| Jenis Ruas | Lebar Aspal | Skema Lajur | Marka Tengah | Kendaraan & Aturan | Sumber |
|---|---:|---|---|---|---|
| Akses Luar Gerbang (`Z = -214..-188`) | `27,0 m` | 6 lajur (3 Masuk + 3 Keluar) | Kuning ganda + putih putus-putus | Sesuai 6 portal `GH_main` (`3,60 m`/portal) | 📐 |
| Jalan Tembus Non-Timbang (`X = -18`) | `9,6 m` | 2 lajur berlawanan | Kuning ganda | Mobil kantor/staf lurus tanpa timbang | 👤 |
| Dermaga Barat (`F_WEST_PIER`) | `8,4 m` | 2 lajur berlawanan (`4,2 m × 2`) | Kuning ganda | Lajur kiri Indonesia; akses muat/bongkar barat | 📐 |
| **Koridor 1 Arah Internal** (`Z = -134`, `-152`, `-166`, `X = -152`, `+96`, `Z = -46`, `-106`, `X = +124`, U-Turn Barat) | **`8,4–8,8 m`** | **2 lajur searah (`4,2–4,4 m × 2`)** | **Putih putus-putus tengah** | Truk utama di **lajur kiri** (offset `±2,1–2,2 m`); lajur kanan untuk menyalip, antrean cadangan, atau belok kanan | 📐 👤 |
| **Zona Jembatan Timbang** (`W_in`, `W_in_2`, `W_out`, dek `3,35 m`) | `8,8 m` → `3,35 m` | 2 lajur menyatu jadi **1 lajur tengah** | **Sepasang garis kuning lurus simpel (`±2,15 m`)** | Tanpa garis silang atau arsir ramai agar menyatu rapi dengan ramp beton timbang | 📐 👤 |
| Cabang Receiving Pit (`Z = -126`) | `7,2 m` | 1 lajur truk bongkar + ruang buka pintu | Tanpa garis tengah | Truk lurus di tengah menuju kolong `RP1`/`RP2` | 📐 |
| Apron Dermaga Utama (`Z = -8`) | `8,2 m` | 1 jalur muat bawah *Eco-Hopper* + ruang manuver | Garis tepi kuning keselamatan | Khusus bongkar `H1/H2` → truk | 📐 |

---

## 3. Aturan Kaitan Trotoar, Belokan & Penempatan Dekorasi

1. **Lebar & Sambungan Trotoar (`trotoar.js`):**
   - Seluruh jaringan trotoar internal seragam lebar **`SW_STD = 1,70 m`** (total dengan kanstin `0,22 m` = **`1,92 m`**) dan disatukan kontinu (*stitch → sweep*, `0` dinding tutup internal, `0` sisi terbalik `R-MESH-02`).
   - Panjang ruas lurus sebelum sudut siku miter 90° wajib **`> 1,92 m`** agar tepi dalam tidak terlipat.
2. **Radius Belok Standar Pelabuhan Asli (Anti-"Sirkuit Balap"):**
   - Simpang utama truk trailer (`8,4–8,8 m` 2 lajur): fillet sudut trotoar **`r = 4,5–5,0 m`** (tegas seperti pelabuhan/kawasan industri nyata, tetap aman untuk sapuan roda trailer 16 m). 📐 👤
   - Simpang area kantor / mobil staf (`OB`, `CB`, jalan tembus): **`r = 2,8–4,0 m`**; hidung pulau pemisah minimal **`r = 2,4 m`** (`> 1,92 m` lebar trotoar). 📐
   - Belokan 90° koridor utama & Apron Dermaga: **`r_sumbu = 7,5–9,0 m`** (jangan `r = 18 m` seperti lintasan balap); ujung putar balik blok memakai **2× belok 90° tegas (`r = 7,0 m` + ruas tegak `4 m`)** alih-alih *hairpin* setengah lingkaran penuh. 👤
   - **Larangan jalan buntu terpotong kotak:** setiap ujung jalan wajib berakhir dengan **loop putar balik tertutup** (seperti ujung timur `X = -198`) atau **bundaran putar balik (*cul-de-sac*)** ber-pulau tengah (seperti ujung utara Dermaga Barat `R = 8,2 m`). 👤
   - Sudut siku 90° (`X = +96 × Z = -134`) hanya untuk lalu lintas lurus atau belok kendaraan kecil/forklift.
3. **Jarak Aman Dekorasi & Pohon di Trotoar (`PD`/`TR`):**
   - Semua objek tegak (pohon, rambu, tiang lampu, patok, bangku) dipasang mundur **minimal `0,45 m` dari tepi dalam kanstin** (`≥ 0,67 m` dari bibir aspal) agar bebas dari spion & ayunan bodi truk (`2,55 m` + spion `~2,9 m`). ❓
4. **Zona Bukaan Wajib Bebas Trotoar:**
   - Jembatan timbang (`W_in`, `W_in_2`, `W_out`), zona ATRET `SH1..SH4`, mulut `RP1`/`RP2`, pintu *loading dock* gudang (`WH`), akses parkir kantor (`OB_control`), dan sisi laut Apron Dermaga.

---

## 4. Aturan Gerak & Kecepatan Skenario Kendaraan (Siap Animasi)

- **Kecepatan standar:** `20 km/jam` di koridor lurus utama, `10 km/jam` di tikungan, zona timbang, apron dermaga, dan area kantor/zebra cross. 📐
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
