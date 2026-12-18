# Spesifikasi Aset: Dekorasi & Perlengkapan Pelabuhan (`portDecor`)

> **Status:** Selesai dibangun di `src/assets/properti/port-decor/` (6 modul) dan lulus QC browser Orca; menunggu QC visual user.
> Disusun dari `REF-044` (4 kategori pilihan user = 17 jenis perlengkapan jalan, K3, & halaman kantor `📐`/`👤`/`❓`).

---

## 1. Identitas & Acuan

- **Kode aset:** `PD` · **ID di kode:** `portDecor` · **Label tampilan:** `Dekorasi & Perlengkapan Pelabuhan`
- **Kategori folder:** `src/assets/properti/port-decor/` (`index.js`, `shared.js`, `cat1-traffic.js`, `cat2-road.js`, `cat3-safety.js`, `cat4-office.js`)
- **Kartu referensi:** `REF-044` (`referensi/kartu/port-decor.md`)
- **Komponen pakai ulang:** `CatenaryCurve` (`src/komponen/catenary.js`) untuk rantai plastik Stick Cone & Traffic Drum.

## 2. Empat Kategori & 17 Variasi

1. **Cone, Patok & Barikade Jalur (`cat1-traffic.js`):** Traffic Cone (baris/tumpuk/zig-zag), Stick Cone T-Top + Rantai, Tong Pembatas + Strobo, Water/Jersey Barrier modular, Barikade Lipat A-Frame [`📐`].
2. **Jalan, Rambu & Pelindung Tabrak (`cat2-road.js`):** Lampu Jalan LED (1/2 lengan + tag PJU), Rambu Petunjuk Zona / Batas `20 km/jam` / Cermin Tikungan Cembung, Polisi Tidur Karet (`Speed Bump`), Patok Besi Pelindung (`Crash Bollard` / `U-Guard` / `Corner L-Guard`) [`📐`].
3. **Keselamatan Kerja (K3) & Darurat (`cat3-safety.js`):** Pilar Hidran + Lemari Selang Pemadam, Pos Pelampung Dermaga (`Lifebuoy`), Plang Titik Kumpul & Papan K3/APD, Kotak Spill Kit Beroda & Lemari APAR [`📐`].
4. **Halaman Kantor, Staf & Utilitas (`cat4-office.js`):** Tiang Bendera Plasa (`1–3` tiang berkibar), Shelter / Halte Tunggu Pekerja, Tempat Sampah Pilah (`2–3` warna) & Bak Dumpster Baja, Gardu Trafo / Panel Listrik Luar [`📐`].

## 3. Arah, Alas, Parameter & *Joint* (`R-SCALE-01`, `R-PARAM-01`, `R-KIN-01`)

- **Arah & alas:** `+Z` sisi depan papan/pintu/lampu; deretan banyak unit (`count 1..6`) berbaris sepanjang sumbu `X`; alas menapak tepat di `y = 0` [`👤`].
- **Parameter:** `itemType` (17 jenis berlabel 4 kategori), `subStyle` (`Varian A / B / C`), `count` (`1..6`), `spacing` (`0,8–6,0 m`), `scale` (`0,75–1,35`), `colorScheme` (4 palet), `crashGuard` (pelindung tabrak `U-guard` keliling).
- **Joint:** `activeFx` (`0..1`, intensitas lampu LED/strobo/indikator) & `windPhase` (`0..1`, kibaran bendera halus tanpa menggeser `minY = 0`).
- **Demo (`5,0` dtk):** kedipan lampu strobo/lampu jalan & kibaran bendera looping mulus.
- **Socket:** `groundBase` (`ground_mount`) di `(0, 0, 0)`.
