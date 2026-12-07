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

## 3. Massa Utama & Proporsi (T3)

*(Tulis 3–5 bentuk besar yang membentuk siluet aset dari jauh.)*

1. `<Massa 1>` — proporsi `...%` [label]
2. `<Massa 2>` — proporsi `...%` [label]
3. `<Massa 3>` — proporsi `...%` [label]

## 4. Daftar Bagian, Penopang (*Tectonics*), Material & Bevel

| ID Kode (`camelCase`) | Label Indonesia | Bentuk dasar | Menempel / ditopang oleh (`R-MATE-01`) | Material | Bevel | Label |
|---|---|---|---|---|---|---|
| `<partOne>` | `<Bagian Satu>` | `rbox` / `lathe` / ... | `<penopang + cara ikat>` | `<baja / karet / ...>` | `0.01 m` | [label] |

## 5. Palet Warna (Per Peran)

| Peran warna | Kode Hex | Dipakai pada bagian | Label asal |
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

| Nama *socket* | Posisi (relatif ukuran utama) | Arah keluar | Pasangannya (aset lain) |
|---|---|---|---|
| `<socketName>` | `(..., ..., ...)` | `<+Y / +Z ...>` | `<misal: grabBucket / dumpTruck>` |

## 9. Fitur Wajib untuk QC (T3 & T4)

- [ ] `<Fitur wajib 1 dari referensi>`
- [ ] `<Fitur wajib 2 dari referensi>`
- [ ] `<Cek khusus pose min/tengah/maks>`

## 10. Asumsi Terbuka (`❓`) & Pertanyaan Kemungkinan

**Daftar asumsi yang perlu dikonfirmasi:**
- `❓ ...`

**Pertanyaan kemungkinan untuk user:**
1. ...
2. ...

---

- **Persetujuan user untuk mulai bangun:** `[ ] Belum` / `[ ] Disetujui (tanggal: ...)`
