# Spesifikasi Aset: Trotoar & Kanstin Jalan Pelabuhan (`sidewalk`)

> **Status:** Selesai dibangun di `src/assets/infrastruktur/sidewalk/` (2 modul) dan diverifikasi QC browser Orca; menunggu QC visual user.
> Disusun dari `REF-045` (standar trotoar & kanstin jalan pelabuhan `📐`/`👤`/`❓`).

---

## 1. Identitas & Acuan

- **Kode aset:** `SW` · **ID di kode:** `sidewalk` · **Label tampilan:** `Trotoar & Kanstin Jalan`
- **Kategori folder:** `src/assets/infrastruktur/sidewalk/` (`index.js`, `materials.js`)
- **Kartu referensi:** `REF-045` (`referensi/kartu/sidewalk.md`)

## 2. Empat Bentuk Modul & 6 Preset (`R-FORM-01`, `R-SCALE-01`)

- **Arah & alas:** panjang di sumbu `X`, muka kanstin menghadap jalan (`+Z`), belakang trotoar (`-Z`), alas menapak tepat di `y = 0` [`👤`].
- **4 Bentuk (`shape`):**
  1. **Lurus** — kanstin chamfer `0,22 m` + dek trotoar + bibir penahan belakang + opsi lubang pohon berkisi akar (`treePit`), tali air drainase (`drainInlet`), & pagar/bollard.
  2. **Tikungan 90° (Fillet)** — kanstin, dek, bibir belakang, *guiding block*, & pagar/bollard melengkung konsentris mulus pada sudut 90° ber-fillet dengan UV belang 0,80 m yang mengikuti busur.
  3. **Pulau Median (Ujung Bulat)** — bentuk kapsul/stadium ber-kanstin keliling penuh 360° dengan opsi bak taman memanjang di tengah & bollard pelindung hidung median.
  4. **Turunan Zebra Cross (Ramp)** — kanstin melandai turun (*dropped curb*) ke `0,03 m` dengan sayap miring kiri-kanan, lantai ramp landai, panel *tactile* titik kuning, & celah otomatis pada pagar/bollard.

## 3. Parameter, *Joint* & *Socket* (`R-PARAM-01`, `R-KIN-01`)

- **Parameter:** `shape` (4 bentuk), `length` (`4–28 m`), `width` (`1,2–3,5 m`), `curbHeight` (`0,12–0,22 m`), `curbStyle` (`Belang Hitam-Putih` / `Belang Kuning-Hitam` / `Beton Polos`), `pavingStyle` (`Beton Nat` / `Paving Blok` / `Beton + Guiding Block`), `drainInlet` (`on/off`), `treePit` (`on/off`), `guardType` (`Tanpa` / `Pagar Pejalan Kaki` / `Patok Bollard`).
- **Joint:** `drainGrateOpen` (`0–75°`) membuka tutup kisi besi drainase pertama untuk inspeksi servis.
- **Demo (`5,0` dtk):** membuka dan menutup kisi besi drainase secara mulus.
- **Socket:** `groundBase`, `endLeft`, `endRight` (`ground_mount`) di `y = 0`.
