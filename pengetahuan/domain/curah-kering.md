# Riset Domain: Terminal Curah Kering Biji-Bijian (Gandum & Jagung)

> Semua angka dan fakta di dokumen ini diberi label asal (`📐` standar/datasheet, `👤` keputusan/pengalaman user, `❓` asumsi).

---

## 1. Sifat Fisik Komoditas (`📐` Standar ASABE / USDA)

| Sifat | Gandum (*Wheat*) | Jagung (*Corn / Maize*) | Dampak ke desain & simulasi 3D |
|---|---|---|---|
| **Densitas curah** | `700–780 kg/m³` (desain `~770 kg/m³`) [📐] | `710–750 kg/m³` (desain `~720 kg/m³`) [📐] | Menentukan kapasitas ton per volume palka, truk, hopper, dan silo. |
| ***Angle of repose* (desain)** | `27°–30°` (lapangan `22°–25°`) [📐] | `27°–32°` (lapangan `20°–25°`) [📐] | Tumpukan biji di palka & gudang lebih landai daripada batu bara/bijih besi. |
| **Sudut gesek internal** | `~27°` [📐] | `~27°` [📐] | Acuan kemiringan corong *hopper* agar biji lancar turun oleh gravitasi. |
| **Koefisien gesek dinding** | Baja `0,25` · Beton `0,35` [📐] | Baja `0,25` · Beton `0,35` [📐] | Memengaruhi sudut corong bawah silo & kecepatan luncur di *chute*. |
| **Sensitivitas air** | Sangat tinggi (cepat berjamur/rusak) [📐] | Sangat tinggi (cepat berjamur/rusak) [📐] | Semua jalur pasca-tuang wajib **tertutup**; saat **hujan**, palka kapal harus segera ditutup [👤]. |
| **Kerapuhan & debu** | Target biji pecah `< 0,5%`; debu organik mudah terbakar/meledak [📐] | Target biji pecah `< 0,5%`; debu organik mudah terbakar/meledak [📐] | Perlu jatuh pelan (*bucket elevator* kecepatan rendah, *telescopic chute*) serta *dust filter* & *explosion vent* [📐]. |

---

## 2. Alur Operasional & Spesifikasi Alat (`📐`)

### A. Alur Bongkar (*Unloading / Discharge*)

Terminal mendukung **dua metode bongkar sekaligus** [👤]:

1. **Jalur 1 — *Grab Crane* + *Eco-Hopper*:**
   - **Pengambilan dari palka:** memakai crane milik kapal (*geared*, misal kapasitas 30–40 ton pada Supramax) atau *grab crane* dermaga dengan capit *clamshell* [📐].
   - ***Eco-Hopper*:** corong penampung di dermaga berkapasitas `30–100+ m³` dengan laju `300–1.500+ TPH` (*ton per jam*) [📐]. Dilengkapi sirip karet (*flex-flap*) yang otomatis menutup saat tidak ada tumpahan dan penyaring debu *baghouse* / siklon agar debu biji tidak menyebar [📐]. Tersedia versi statis, beroda ban, atau berjalan di atas rel dermaga [📐].
   - **Pelepasan bawah:** mengisi langsung ke *conveyor* tertutup atau ke bak truk curah di bawah rangka *hopper* [📐].
2. **Jalur 2 — *Ship Unloader* Kontinu (Penyedot Pneumatis / Mekanis):**
   - **Cara kerja:** menara bergerak di rel dermaga dengan lengan artikulasi (*boom*) dan pipa/belalai vertikal masuk ke palka, menyedot (pneumatis) atau mengangkat (rantai/sekrup mekanis/*marine leg*) biji-bijian secara menerus tanpa henti [📐].
   - **Keunggulan visual & operasional:** sangat bersih/minim debu dan cocok untuk kapal besar tanpa crane (*gearless* seperti Panamax) [📐].
3. **Pengangkutan Darat & Penimbangan:**
   - ***Conveyor* tertutup:** tipe sabuk tertutup (*enclosed/air-cushion belt*) atau rantai tertutup (*chain conveyor*), kapasitas `100–2.000+ TPH`, casing tahan hujan & debu (`IP55/IP65`) dilengkapi panel pelepas tekanan ledakan debu [📐].
   - **Jalur truk curah + Jembatan Timbang (*Weighbridge*):** jika muatan disalurkan lewat truk curah, truk ditimbang penuh dan kosong di jembatan timbang standar pelabuhan: panjang `18–24 m`, lebar `3,0–3,5 m`, kapasitas `80–120 ton` (hingga `150 ton` untuk tugas berat), tipe *above-ground* (di atas tanah dengan tanjakan/*ramp* di kedua ujung) agar aman dari air pasang dan mudah dicuci [📐].
4. **Pengangkatan & Penyimpanan:**
   - ***Bucket elevator*:** menara angkat vertikal tertutup berisi sabuk ember kecepatan rendah (untuk menjaga biji tidak pecah) menuju jembatan atas deretan silo [📐].
   - **Silo & gudang tertutup:**
     - **Silo dasar datar (*flat-bottom*):** kapasitas besar `10.000–50.000+ ton` per silo untuk penyimpanan jangka panjang, memakai *sweep auger* untuk pengosongan sisa [📐].
     - **Silo corong (*hopper-bottom*):** bagian bawah berbentuk kerucut untuk perputaran cepat dan pemisahan jenis/kualitas gandum atau jagung secara gravitasi [📐].
     - **Konstruksi & kelengkapan:** pelat baja galvanis bergelombang (*corrugated steel*) atau beton; dilengkapi kipas aerasi lantai, sensor suhu kabel gantung, ventilasi atap, dan filter debu [📐].

### B. Alur Muat (*Loading*)

1. **Pengambilan dari silo:** katup bawah silo membuka ke terowongan *conveyor* bawah tanah/bawah kerucut → diangkat *bucket elevator* / *conveyor* miring tertutup menuju dermaga [📐].
2. ***Shiploader* di rel dermaga:** laju `500–3.000+ TPH` [📐]. Memiliki 4 gerak dasar (*joint* utama untuk animasi):
   - *Traveling:* berjalan menyusuri rel sejajar dermaga untuk berpindah antar-palka kapal [📐].
   - *Slewing:* memutar menara/lengan secara horizontal [📐].
   - *Luffing:* menaik-turunkan lengan (*boom*) menyesuaikan pasang surut air dan tinggi kapal [📐].
   - *Telescopic trimming chute:* corong belalai di ujung lengan yang memanjang/memendek masuk ke palka dan mengarahkan biji dekat permukaan tumpukan agar debu dan benturan minimal [📐].

---

## 3. Kelas & Tipe Kapal Curah (`📐`)

### A. Kelas Ukuran & Dimensi Standar (`📐`)

Semua kelas kapal di bawah didukung oleh skenario proyek [👤]:

| Kelas Kapal | Bobot Mati (*DWT*) | Panjang (*LOA*) | Lebar (*Beam*) | Sarat (*Draft*) | Perlengkapan Crane |
|---|---|---|---|---|---|
| **Tongkang (*Barge* sungai/pesisir)** | `±5.000–8.000 t` *(kelas populer `270–300 ft`)* [📷 `REF-012`] | `60–90 m` (`270 ft` ≈ `82,3 m`, `300 ft` ≈ `91,4 m`) | `10,7–16,5 m` | `2,7–3,6 m` | Tanpa crane (*gearless*), ditarik *tugboat* (diukur lewat `BHP/kW` & `Bollard Pull` dalam ton) [📐/📷 `REF-012`] |
| **Tongkang laut (*Seagoing barge*)** | `±10.000–12.000+ t` *(kelas populer `330 ft`)* [📷 `REF-012`] | `76–122 m` (`330 ft` ≈ `100,6 m`) | `22–30+ m` | `4,5–6+ m` | Umumnya *gearless*, ditarik *tugboat* [📐/📷 `REF-012`] |
| ***Handysize*** | `10.000–39.999 DWT` | `130–180 m` | `22–28 m` | `8–11 m` | Umumnya punya crane sendiri (*geared*) [📐] |
| ***Supramax / Ultramax*** | `50.000–65.000 DWT` | `190–200 m` | `32–34 m` | `12–13 m` | Umumnya 4 crane (`30–40 ton`) [📐] |
| ***Panamax / Kamsarmax*** | `65.000–90.000 DWT` *(Kamsarmax s.d. `82.000 DWT`)* | `225–229 m` | Maks `32,32 m` | `12–14,5 m` | Umumnya tanpa crane (*gearless*) [📐] |

*(Catatan referensi [📐/📷 `REF-011`, `REF-012`]: di bawah Handysize terdapat ***Mini Bulk Carrier*** `< 10.000 DWT` untuk pelabuhan sungai/pesisir; di antara Handysize dan Supramax terdapat ***Handymax*** `35.000–50.000 DWT` dengan konfigurasi mirip Supramax — umumnya 5 palka + 4 crane; di atas Panamax terdapat ***Post-Panamax*** `80.000–120.000 DWT`, ***Capesize*** `120.000–200.000+ DWT` (LOA `290–300+ m`, lebar `45–50 m`, 9 palka *gearless*), hingga ***VLOC*** `200.000–400.000+ DWT` khusus bijih besi. Untuk tongkang curah regional/Indonesia lazim dikelompokkan dalam ukuran panjang kaki: **270 ft** `±5.000–6.000 t`, **300 ft** `±7.500–8.000 t`, dan **330 ft** `±10.000–12.000 t` [📷 `REF-012`]. Fokus utama dermaga biji-bijian proyek berada pada rentang Tongkang hingga Panamax/Kamsarmax [❓].)*

### B. Tipe Berdasarkan Alat Bongkar-Muat di Kapal (`📐`)

| Tipe | Ciri Utama (`📐`) | Dampak ke Operasi & Alat Dermaga | Status di Proyek |
|---|---|---|---|
| ***Geared*** *(ber-crane)* | Memiliki 3–4 crane dek sendiri (+ *grab*) di antara palka; umumnya di kelas Handysize, Handymax, Supramax, Ultramax. | Bisa bongkar muat mandiri di pelabuhan kecil atau tengah laut (*anchorage*); tetap bisa dibantu *eco-hopper* / alat dermaga. | **Masuk cakupan** (`Handysize`, `Supramax/Ultramax`) [👤] |
| ***Gearless*** *(tanpa crane)* | Dek polos tanpa crane; umumnya di kelas besar (Panamax, Kamsarmax, Capesize, VLOC) dan tongkang. | 100% bergantung pada alat dermaga (*grab crane*, *ship unloader*, *shiploader*). | **Masuk cakupan** (`Panamax/Kamsarmax`, Tongkang) [👤] |
| ***Self-Unloader / Self-Discharger*** | Punya pintu corong & *conveyor* di dasar palka yang tersambung ke lengan panjang (*boom conveyor*) pengayun ke darat. | Bongkar mandiri cepat tanpa crane/grab dermaga; kapasitas muat sedikit berkurang karena ruang mekanisme bawah. Umum untuk batu bara, batu kapur, atau rute danau (*Lakers*). | Referensi pengetahuan (di luar fokus awal) |
| ***BIBO (Bulk In, Bags Out)*** | Memuat komoditas curah (mis. gula/gandum), mengemasnya menjadi karung lewat mesin di dalam kapal, lalu membongkar dalam bentuk karung. | Cocok untuk pelabuhan tujuan tanpa fasilitas silo/curah, tetapi armada jenis ini sangat terbatas. | Referensi pengetahuan (di luar fokus awal) |

### C. Tipe Berdasarkan Desain Palka & Fungsi Khusus (`📐`)

| Tipe | Ciri Konstruksi (`📐`) | Komoditas Utama (`📐`) |
|---|---|---|
| ***Conventional Bulk Carrier*** *(curah biasa)* | Dek tunggal (*single-deck*) dengan dinding palka bersudut miring atas-bawah (*topside tank* & *hopper tank*) serta *double bottom* agar curah meluncur ke tengah dan stabil. | Biji-bijian (gandum, jagung, kedelai), batu bara, pupuk, bijih besi. **(Fokus utama proyek [👤])** |
| ***Open-Hatch Bulk Carrier (OHBC) / Box-Shaped*** | Palka berbentuk kotak lurus (tanpa sudut miring) dengan bukaan selebar palka; sering dilengkapi *gantry crane* di rel sepanjang dek. | Bubur kertas (*pulp*), kayu, gulungan baja (*steel coil*), atau sesekali petikemas. |
| ***Dedicated / Khusus Komoditas*** | Desain khusus satu muatan: ***Ore Carrier / VLOC*** (palka sempit & ekstra kuat untuk bijih besi berat), ***Cement Carrier*** (tertutup rapat pneumatis anti-lembap), ***Woodchip Carrier*** (lambung tinggi untuk serpihan kayu ringan). | Bijih besi, semen curah, atau serpihan kayu (*woodchip*). |
| ***Combined Carrier (OBO — Ore-Bulk-Oil)*** | Dirancang bergantian mengangkut curah kering atau minyak cair; kini jarang dibangun baru karena biaya perawatan & keselamatan tinggi. | Bijih/curah kering dan minyak mentah/produk. |

### D. Cara Membaca Gabungan Tipe + Kelas Ukuran

Di lapangan, **tipe kerja/desain** dan **kelas ukuran (DWT)** biasa digabung penyebutannya [📐]:
- Contoh: ***Geared Supramax*** = ukuran Supramax (`50k–60k DWT`, 5 palka) yang memiliki 4 crane dek; ***Gearless Kamsarmax*** = ukuran Kamsarmax (`~82k DWT`, 7 palka) tanpa crane.
- Untuk simulasi curah kering biji-bijian di proyek ini, aset kapal `K` berfokus pada dua kombinasi paling lazim untuk gandum & jagung: ***Conventional Geared*** (*Handysize* & *Supramax/Ultramax*) dan ***Conventional Gearless*** (*Panamax/Kamsarmax*) [👤].

---

## 4. Keadaan Khusus & Gangguan

1. **Skenario Hujan (`👤` + `📐`):**
   - Biji-bijian rusak bila terkena air hujan. Begitu hujan turun/mendekat:
     1. Aliran biji dihentikan (*grab*, *unloader*, atau *shiploader* berhenti mengisi).
     2. Lengan *unloader/shiploader* dan *grab* ditarik keluar ke posisi parkir aman di atas dermaga.
     3. Tutup palka kapal (*hatch cover* tipe lipat atau geser samping) segera ditutup rapat.
     4. Jalur darat yang sudah berada di dalam *conveyor* tertutup dan silo tetap aman melanjutkan pemindahan internal [❓].
2. **Pasang Surut & Perubahan Sarat Kapal (`📐`):**
   - Saat dibongkar, lambung kapal terangkat naik; saat dimuat, lambung turun lebih dalam ke air.
   - Lengan *boom* alat bongkar/muat harus melakukan *luffing* mengikuti perubahan ketinggian dek dan bibir palka (*hatch coaming*).
3. **Keselamatan Debu (`📐`):**
   - Pengisap debu aktif di puncak *eco-hopper* saat *grab* membuka, serta corong teleskopik diturunkan mendekati tumpukan biji.

---

## 5. Asumsi Terbuka (`❓`) & Pertanyaan untuk Langkah 7 (Model Domain)

- `❓` **Tata letak default dermaga utama:** panjang dermaga, kedalaman kolam, dan jarak aman antara rel *shiploader/unloader* dengan bibir dermaga (*bollard* & *fender*) belum ditentukan ukurannya — akan dimodelkan di Langkah 7.
- `❓` **Tipe *ship unloader* utama untuk pemula:** apakah memvisualisasikan tipe **penyedot pneumatis** (belalai besar masuk palka, sangat jelas bedanya dengan *grab*) atau tipe **mekanis** (*marine leg*/sekrup).
- `❓` **Tipe truk curah:** apakah memakai *dump truck* (bak terbuka berterpal) atau *bulk grain tanker / hopper truck* tertutup.
- `❓` **Tipe tutup palka kapal (*hatch cover*):** lipat depan-belakang (*folding*) atau geser kiri-kanan (*side-rolling*).
