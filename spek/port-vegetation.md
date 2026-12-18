# Spesifikasi Aset: Tumbuhan Jalan & Kantor Pelabuhan (`portVegetation`)

> **Status:** Selesai dibangun di `src/assets/properti/port-vegetation/` (4 modul) dan lulus QC browser Orca; menunggu QC visual user.
> Disusun dari `REF-043` (6 jenis vegetasi lanskap jalan & perkantoran tropis `📐`/`👤`/`❓`).

---

## 1. Identitas & Acuan

- **Kode aset:** `TR` · **ID di kode:** `portVegetation` · **Label tampilan:** `Tumbuhan Jalan & Kantor`
- **Kategori folder:** `src/assets/properti/port-vegetation/` (`index.js`, `materials.js`, `planter.js`, `species.js`)
- **Kartu referensi:** `REF-043` (`referensi/kartu/port-vegetation.md`)
- **Lingkup:** khusus dekorasi jalan akses, median, area parkir, gerbang (`GH`), dan sekitar gedung kantor (`OB`/`CB`) — bukan vegetasi pantai/laut [`👤`].

## 2. Arah Depan, Alas & Preset (`R-SCALE-01`)

- **Arah & titik nol:** `+Y` atas, alas planter/gundukan tanah tepat di `y = 0` pada `(0, 0, 0)`; pada `Bak Taman`, sumbu panjang memanjang di sumbu `X` [`👤`].

| Preset | Spesies | Tinggi | Nuansa Warna | Alas Tanam |
|---|---|---|---|---|
| **Ketapang Kencana (Trotoar)** *(default)* | `Ketapang Kencana` | `7,6 m` | `Hijau Segar` | `Ring Beton Trotoar` |
| **Palem Raja (Boulevard Gerbang)** | `Palem Raja` | `9,6 m` | `Hijau Segar` | `Ring Beton Trotoar` |
| **Glodokan Tiang (Pagar & Jalan)** | `Glodokan Tiang` | `8,4 m` | `Hijau Tua` | `Tanah / Bebas` |
| **Tabebuya Kuning (Depan Kantor)** | `Tabebuya` | `6,8 m` | `Bunga Kuning` | `Ring Beton Trotoar` |
| **Trembesi Peneduh (Parkiran)** | `Trembesi Parkir` | `9,2 m` | `Hijau Segar` | `Tanah / Bebas` |
| **Semak Pucuk Merah (Bak Taman)** | `Semak & Pot Kantor` | `1,4 m` | `Pucuk Merah` | `Bak Taman` |

## 3. Struktur & Urutan Bangun (`R-ORDER-01`, `R-MATE-01`, `R-SMOOTH-01`)

1. **Alas / planter (`planterBase`):** `Tanah / Bebas` (gundukan tanah `lathe`), `Pot Beton Kotak` (4 kaki + badan ber-chamfer + bibir berongga + tanah), `Ring Beton Trotoar` (kerb bundar `lathe` + tanah), atau `Bak Taman` (bak memanjang + plinth + tanah) [`📐`/`❓`].
2. **Pangkal batang & akar statis (`trunkBase` / `shrubBase`):** menancap ke media tanah hingga ketinggian pivot ayun (`0,14–0,62 m`), termasuk 5 banir akar pada Trembesi dan 3 batang kayu pendek pada Semak [`📐`].
3. **Batang, cabang & tajuk berayun (`treeCanopy` / `shrubCanopy`):**
   - Tabung tirus lengkung (`taperedTube`) dengan normal jahitan disamakan (`0` pita bayangan).
   - Rumpun organik bergelombang halus (`organicCluster`, bukan bola polos atau low-poly) dan pelepah 3D menyirip (`buildPalmFrond`) untuk Palem Raja.
   - Seluruh mesh digabung per material lewat `mergeStaticByMaterial` (5–8 mesh per preset, 2,5k–14,1k segitiga) [`R-PERF-01`].

## 4. Parameter, *Joint* & *Socket* (`R-PARAM-01`, `R-KIN-01`)

- **Parameter:** `species` (6 jenis), `height` (`0,6–14,0 m`), `canopySpread` (`0,6–1,5`), `trunkLean` (`0–0,35`), `leafDensity` (`0,5–1,5`), `foliageTone` (`Hijau Segar` / `Hijau Tua` / `Bunga Kuning` / `Bunga Pink` / `Pucuk Merah`), `baseType` (4 tipe), `seed` (`1–999`).
- **Joint:** `windSway` (`-1..1`, sudut maksimum `±3,2° × swayScale`) dan `windDir` (`0..360°`).
- **Demo (`5,5` dtk):** goyangan angin dua harmonik looping mulus tanpa menggeser `minY = 0`.
- **Socket:** `groundBase` (`ground_mount`) di `(0, 0, 0)`.
