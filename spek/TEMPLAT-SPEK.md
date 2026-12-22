# Spesifikasi Aset: <Nama Aset Indonesia> (`<assetIdInggris>`)

> **Status:** Draf / Menunggu cek user / Disetujui  
> **Instruksi:** Isi semua bagian dari kartu `REF-0xx` dan riset domain sebelum menulis kode. Semua angka dan keputusan wajib berlabel (`📷`, `📐`, `👤`, `❓`).

---

## 1. Identitas & Acuan

- **Kode aset (1 huruf):** `<X>`
- **ID di kode:** `<assetIdInggris>`
- **Label tampilan (ID):** `<Nama Umum Indonesia>`
- **Kategori folder:** `src/assets/<kategori>/<aset>/`
- **Kartu referensi:** `REF-0xx`
- **Model / merek acuan (jika ada):** `<misal: datasheet pabrikan ... [📐]>`

## 2. Arah Depan & Ukuran Utama (Satu Sumber Kebenaran — `R-SCALE-01`)

- **Arah depan (+sumbu):** `<+Z / +X ...>` [❓/👤]
- **Panjang (sumbu ...):** `<angka> m` [label]
- **Lebar (sumbu ...):** `<angka> m` [label]
- **Tinggi (sumbu ...):** `<angka> m` [label]
- **Titik nol (`origin`):** `<misal: tengah alas pada y = 0>` [label]

## 3. Massa Utama, Proporsi Sub-Zona & Sudut Khas (`R-PROP-01`, `R-FORM-02`)

*(Tulis 3–5 bentuk besar yang membentuk siluet aset dari jauh, **rasio/batas sub-zona dalam**, serta **sudut kemiringan khas** yang harus selaras antar-elemen.)*

1. `<Massa 1>` — proporsi `...%`, batas sub-zona `...`, sudut khas `...°` [label]
2. `<Massa 2>` — proporsi `...%`, batas sub-zona `...` [label]
3. `<Massa 3>` — proporsi `...%` [label]

## 4. Daftar Bagian, Penopang (*Tectonics*), Material & Bevel

**Urutan baku menyusun & membangun komponen (`R-ORDER-01`, pilih sesuai kategori aset — setelah spek disetujui 1×, semua urutan dibangun tuntas tanpa jeda konfirmasi per bagian):**
- **Kendaraan / Traktor:** (1) patokan jalan `y = 0` & roda/ban/track → (2) sasis/rangka utama & gardan → (3) engsel & ruang gerak (belok, jungkit, *hitch*/*fifth wheel*) → (4) kabin → (5) bak/muatan/gandengan → (6) akses & detail kecil (tangga, spion, lampu, pipa, baut).
- **Alat Berat & Mesin (*Crane*, *Hopper*, *Unloader*):** (1) patokan `y = 0`/rel & kaki/bogie/*outrigger* → (2) rangka bawah → (3) sendi gerak (*slew*, *luffing*, *hoist*, pemandu geser) → (4) menara/rumah mesin/boom → (5) wadah/alat ujung & muatan → (6) tangga/bordes/pagar & detail kecil.
- **Kapal & Aset Air:** (1) garis air `y = 0` & lambung kedap air → (2) dek utama & ruang palka → (3) engsel & mekanisme (tutup palka, crane, sekoci) → (4) bangunan atas bertingkat → (5) pagar, pipa, navigasi & detail kecil.
- **Bangunan, Silo & Jalan/Infrastruktur:** (1) patokan tanah `y = 0` & pondasi/lantai/pelat jalan → (2) tiang/rangka utama & dinding → (3) atap/penutup → (4) bukaan berbingkai (pintu, jendela, gerbang) → (5) tangga/pipa/alat penempel & detail kecil.

| ID Kode (`camelCase`) | Label Indonesia | Bentuk dasar | Menempel / ditopang oleh (`R-MATE-01`) | Material | Bevel | Label |
|---|---|---|---|---|---|---|
| `<partOne>` | `<Bagian Satu>` | `rbox` / `lathe` / ... | `<penopang + cara ikat>` | `<baja / karet / ...>` | `0.01 m` | [label] |

## 5. Palet Warna & Kontras Material (`R-LOOK-01`)

*(Pisahkan terang-gelap & kekasaran `roughness` antara karet kusen, rongga gelap, bodi cat, kaca, dan logam agar detail terbaca jelas dari foto.)*

| Peran warna | Kode Hex & *roughness* | Dipakai pada bagian | Label asal |
|---|---|---|---|
| Badan utama | `#......` | ... | [label] |
| Rangka / gelap | `#......` | ... | [label] |
| Aksen / keselamatan | `#......` | ... | [label] |

## 6. Parameter vs Konstanta vs Turunan (`R-PARAM-01`)

- **Parameter** *(hanya jika varian nyata / beda di referensi / butuh skenario)*:
  - `<paramName>` (`Label Indonesia`): default `...`, rentang `min..max`, satuan `...` — alasan: `<...>` [label]
- **Konstanta:** ukuran tetap yang tidak perlu slider.
- **Turunan:** nilai yang dihitung otomatis dari ukuran utama / parameter.

## 7. *Joint* & Fondasi Gerak (`R-KIN-01`)

| ID Joint | Label Indonesia | Jenis (`rot`/`pos`/`fn`) | Sumbu & letak *pivot* | Batas `min .. max` | Kecepatan nyata | Label |
|---|---|---|---|---|---|---|
| `<jointName>` | `<Nama Gerak>` | `rot` | `<posisi engsel tepat di ...>` | `0 .. 90°` | `<... °/detik>` | [label] |

- **Urutan gerak & `demo(t)` (`t = 0..1`):** `<jelaskan siklus gerak demo>`

## 8. *Socket* (Titik Sambung)

- Bila ada tali (`R-ROPE-01`), tulis jalur, diameter, panjang, kontak, lilitan, respons beban, fase pasang/lepas dan cara menguji tiap kondisi.

| Nama *socket* | Posisi (relatif ukuran utama) | Arah keluar | Pasangannya (aset lain) |
|---|---|---|---|
| `<socketName>` | `(..., ..., ...)` | `<+Y / +Z ...>` | `<misal: grabBucket / dumpTruck>` |

## 9. Fitur Wajib untuk QC (T3, T4 & `R-LOOK-01`)

- [ ] `<Fitur wajib 1 dari referensi>`
- [ ] `<Fitur wajib 2 dari referensi>`
- [ ] Batas sub-zona (`R-PROP-01`), keselarasan kurva/sudut & jarak aman bevel (`R-FORM-02`, `R-SURF-01`)
- [ ] Normal menghadap keluar & lubang fisik nyata (`R-MESH-01`)
- [ ] Pembandingan dari sudut foto referensi: `<depan / samping / serong ¾>` (`R-LOOK-01`)
- [ ] `<Cek khusus pose min/tengah/maks>`

## 10. Asumsi Terbuka (`❓`) & Pertanyaan Kemungkinan

**Daftar asumsi yang perlu dikonfirmasi:**
- `❓ ...`

**Pertanyaan kemungkinan untuk user:**
1. ...
2. ...

---

- **Persetujuan user untuk mulai bangun:** `[ ] Belum` / `[ ] Disetujui (tanggal: ...)`
