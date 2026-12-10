# Spesifikasi Aset: Jembatan Timbang Truk (`weighbridge`)

> **Status:** Disetujui user 10 Des 2026 & selesai dibangun — lulus QC Playwright 100%, menunggu QC visual user.
> **Keputusan user [👤]:** default **dek beton 18 m** (dek baja jadi variasi), pos/palang/lampu/layar dibuat detail, truk contoh `T` ditampilkan di atas dek.
> Disusun dari `REF-020` (datasheet **Rice Lake SURVIVOR OTR** dek baja & beton, **Mettler Toledo VTS101**, panduan pembeli Mettler `📐`) + kecocokan dengan aset `T` Truk Curah (`spek/bulk-truck.md`). Semua angka berlabel (`📷`, `📐`, `👤`, `❓`).

---

## 1. Identitas & Acuan

- **Kode aset:** `W` · **ID di kode:** `weighbridge` · **Label tampilan:** `Jembatan timbang truk`
- **Kategori folder:** `src/assets/infrastruktur/weighbridge/` (modular: `index.js`, `deck.js`, `approach.js`, `control.js`)
- **Status detail (`R-DETAIL-01`):** **Hero ringan** — dilihat dekat saat truk ditimbang, tapi benda statis yang sederhana [❓]
- **Kartu referensi:** `REF-020`
- **Model acuan:** tipe *above-ground / pitless* (dek di atas tanah, ramp di kedua ujung) seperti **Rice Lake SURVIVOR OTR** & **Mettler Toledo VTS101** [`📐`]; tipe ini dipilih di `curah-kering.md` karena aman dari air pasang & mudah dicuci [`📐`]

## 2. Arah & Ukuran Utama (`R-SCALE-01`)

- **Sumbu:** `+X` = arah truk melaju (masuk dari `-X`, keluar ke `+X`), sama dengan `T` [❓ disamakan dengan truk]; `+Y` atas; `+Z`/`-Z` kanan/kiri jalur. `y = 0` = permukaan jalan di kaki ramp.
- **Titik nol:** tengah dek pada permukaan jalan `(0, 0, 0)`.

| Ukuran utama | Preset A (variasi): **Dek baja 24 m** | Preset B (**default** 👤): **Dek beton 18 m** | Label |
|---|---|---|---|
| Panjang dek | `24,40 m` (4 modul × `6,10 m`) | `18,30 m` (3 modul × `6,10 m`) | `📐` modul 20 ft |
| Lebar dek | `3,35 m` (11 ft) | `3,05 m` (10 ft) | `📐` |
| Tinggi atas dek dari jalan | `0,42 m` (profil 16,5 in) | `0,42 m` | `📐` |
| Tebal lantai dek | pelat baja `8 mm` di atas balok I | beton `0,15 m` di atas rangka baja | `📐` |
| Jumlah sel beban | 10 (4 + 2 per modul tambahan) | 8 | `📐` |
| Kapasitas (tertulis di rambu) | `100 t` | `100 t` | `📐` Rice Lake ≥ 40 ft |

**Kecocokan dengan truk `T`:** truk hopper 16,50 m muat di dek 24,40 m (sisa ±3,9 m tiap ujung) dan di dek 18,30 m (sisa ±0,9 m); lebar truk 2,50 m di dek 3,05–3,35 m menyisakan 0,28–0,43 m tiap sisi sebelum pagar pemandu. ✅ [`📐` dihitung]

## 3. Massa Utama & Proporsi (`R-PROP-01`, `R-FORM-02`)

1. **Dek timbang** — sangat pipih (0,42 m vs 24 m, ±1:57), garis sambung tiap 6,10 m, tutup akses sel beban di permukaan [`📐`].
2. **Approach datar** di tiap ujung, setinggi dek, panjang = 2 × lebar dek (`6,70 m` / `6,10 m`) [`📐` panduan Mettler].
3. **Ramp miring beton** di tiap ujung, kemiringan `5 %` (≈ `2,9°`) → panjang `8,40 m` [`📐` batas nyaman ≤ 5 %]. Total jejak Preset A ±`54,6 m`.
4. **Pagar pemandu kuning** sepanjang dek + approach, pipa ganda tinggi `0,64 m` [`📐`].
5. **Kelengkapan kendali:** pos operator, layar angka besar, 2 lampu lalu lintas, 2 palang pintu, 2 terminal sopir [`📐` aksesori pabrikan / ❓ susunan].

## 4. Daftar Bagian (urutan bangun `R-ORDER-01`: Bangunan & Jalan)

| ID Kode | Label Indonesia | Bentuk asli (`R-FORM-01`) | Menempel / ditopang oleh (`R-MATE-01`) | Material | Bevel | Label |
|---|---|---|---|---|---|---|
| `foundationSlab` | Pondasi beton | Pelat beton + balok tumpuan melintang di tiap sambungan modul, sedikit lebih lebar dari dek | Di atas tanah `y = 0` | beton prosedural | `concrete` | `📐` |
| `approachRamp` | Ramp & approach | `extrude` profil trapesium (miring 5 % lalu datar) + bibir baja siku di tepi pertemuan dek + garis kuning tepi | Duduk di tanah, ujung datar rata dengan dek (celah 2 cm) | beton, `M.darkSteel` | `concrete` | `📐` |
| `loadCell` *(Instanced)* | Sel beban | Balok baja silinder pendek + dudukan atas-bawah + kantong pelat | Di atas balok tumpuan pondasi, di bawah balok dek | `M.steel`, `M.darkSteel` | `steel` | `📐` |
| `deckModule` *(×3–4)* | Modul dek timbang | Baja: pelat atas + 4–6 balok `ibeam` memanjang + palang ujung; Beton: pelat beton di atas rangka. Celah gelap ±0,11 m di bawah | Bertumpu di sel beban | `paintedPlate`, beton | `structural` | `📐` |
| `deckSeam` | Sambungan modul | Garis celah 1 cm + pelat sambung *P-bracket* | Antar `deckModule` | `M.darkSteel` | — | `📐` |
| `loadCellCover` | Tutup akses sel beban | Pelat bordes (*tread plate*) kecil + 2 lubang angkat | Rata di permukaan dek di atas tiap sel beban | `M.steel` | `plate` | `📐` |
| `guideRail` | Pagar pemandu | 2 pipa `pipeBetween` horizontal + tiang pendek tiap ±1,5 m + pelat dasar baut | Dilas di tepi dek & approach | cat kuning | `steel` | `📐` |
| `junctionBox` | Kotak sambungan kabel | Kotak kecil berpintu + pipa *conduit* ke tiap sel beban & ke pos operator | Menempel di sisi dek dekat tengah | abu terang, `M.darkSteel` | `plate` | `📐` |
| `operatorHouse` | Pos operator | Kabin prefab `2,4 × 3,6 × 2,6 m`, jendela lebar menghadap dek (berkusen, kaca masuk), pintu, AC luar, atap kanopi | Di atas pelat beton kecil, sisi `+Z` dekat tengah dek | panel putih, `M.glass` | `plate` | `❓` |
| `weightDisplay` *(joint)* | Layar angka berat | Kotak layar dengan 5 digit 7-segmen merah menyala + satuan `t` | Tiang baja di ujung keluar, menghadap sopir | `M.darkSteel`, emisif merah | `plate` | `📐` opsi |
| `trafficLight` *(joint ×2)* | Lampu lalu lintas | Kotak 2 lampu (merah/hijau) bertudung + tiang | Tiang di sisi `+Z` tiap ujung dek | `M.darkSteel`, emisif | `plate` | `📐` opsi |
| `barrierGate` *(joint ×2)* | Palang pintu | Kotak motor + lengan palang belang merah-putih `5 m` + penyangga ujung | Kotak motor di sisi `+Z` tiap ujung approach | cat, `M.darkSteel` | `plate` | `❓` |
| `driverTerminal` *(×2)* | Terminal sopir | Tiang + kotak kartu/tombol interkom setinggi jendela kabin truk (`±2,2 m`) | Pelat beton kecil di sisi `+Z` | `paintedPlate` | `plate` | `📐` opsi |
| `capacitySign` | Rambu kapasitas | Pelat rambu `MAKS 100 t` + `5 km/jam` | Tiang di dekat ramp masuk | cat putih/merah | `plate` | `❓` |

## 5. Palet & Kontras (`R-LOOK-01`)

| Peran | Hex & roughness | Dipakai | Label |
|---|---|---|---|
| Dek baja | `#5d6670`, r 0,7 (abu baja dicat) | `deckModule` baja | `❓` |
| Beton | `#b9b6ae`, r 0,9 | pondasi, ramp, dek beton | `❓` |
| Pagar & tepi | `#e2b21c`, r 0,5 (kuning keselamatan) | `guideRail`, garis tepi ramp | `📐` |
| Rongga bawah dek | `#1d2024` (gelap) | celah sel beban | `R-LOOK-01` |
| Layar & lampu | merah `#ff3b2f` / hijau `#2fe06a`, emisif | `weightDisplay`, `trafficLight` | `📐` |

## 6. Parameter (`R-PARAM-01`)

- `deckType` (`Jenis dek`): `steel` / `concrete` — varian nyata dari datasheet [`📐`]
- `moduleCount` (`Jumlah modul`): `3` / `4` → panjang 18,30 / 24,40 m — varian nyata [`📐`]
- `deckWidth` (`Lebar dek`): `3,05 / 3,35 / 3,66 m` — varian nyata [`📐`]
- `showControls` (`Pos & palang`): on/off — skenario tanpa pos (misal jalur dalam pabrik) [❓]
- **Turunan:** panjang approach (= 2 × lebar), panjang ramp (= 0,42 / 0,05), jumlah sel beban, posisi socket.
- **Konstanta:** tinggi dek 0,42 m, kemiringan ramp 5 %, tinggi pagar 0,64 m.

## 7. *Joint* & Gerak (`R-KIN-01`)

| ID Joint | Label | Jenis | Pivot / sumbu | Batas | Kecepatan nyata | Label |
|---|---|---|---|---|---|---|
| `entryBarrier` | Palang masuk | `rot` | Poros di kotak motor, sumbu memanjang jalur (lengan naik tegak) | `0 .. 90°` | ±3 detik buka | `❓` |
| `exitBarrier` | Palang keluar | `rot` | sama | `0 .. 90°` | ±3 detik | `❓` |
| `entryLight` / `exitLight` | Lampu masuk / keluar | `fn` | — | `0` merah, `1` hijau | — | `📐` |
| `weightReading` | Angka timbangan | `fn` | — | `0 .. 100 t` (langkah 20 kg, tampil `00.00`) | angka naik ±2 detik lalu stabil | `📐` resolusi e 10–20 kg |

- **`demo(t)`:** lampu masuk hijau & palang masuk naik → (truk masuk, tidak ikut ditampilkan) angka naik dari 0 ke `38,60 t` dengan sedikit goyang lalu stabil → palang masuk turun, lampu merah → lampu keluar hijau & palang keluar naik → angka kembali 0 → palang keluar turun. Dek **tidak** bergerak (lendutan nyata hanya milimeter) [`📐`].

## 8. *Socket* (cocok `model-domain.md`)

| Socket | Posisi | Arah | Pasangan |
|---|---|---|---|
| `deckEntry` | `(-L/2, 0,42, 0)` ujung masuk dek | `+X` | `T` `wheelCenter` (`truck_lane`) |
| `deckExit` | `(+L/2, 0,42, 0)` ujung keluar dek | `+X` | `T` `wheelCenter` |
| `deckCenter` | `(0, 0,42, 0)` titik berhenti truk | `+Y` | `T` `wheelCenter` |
| `roadEntry` / `roadExit` | kaki ramp `y = 0` di tiap ujung | `-X` / `+X` | sambungan jalan Zona 3 |

## 9. Fitur Wajib QC

- [ ] Dek pipih dengan celah gelap & sel beban terlihat dari samping (bukan balok pejal menempel tanah) (`R-MESH-01`)
- [ ] Ramp 5 % tanpa anak tangga/patahan; ujung approach rata dengan dek (selisih ≤ 2 cm)
- [ ] Pagar kuning, tutup sel beban, sambungan modul, kotak sambungan + conduit
- [ ] Layar 7-segmen terbaca jelas dari kabin truk; lampu merah/hijau berganti
- [ ] Palang tidak menabrak tiang/pos/kabin truk pada `0..90°` (`R-COLL-02`)
- [ ] Uji pasangan: truk `T` kedua varian berdiri di `deckCenter` → semua ban di atas dek, tidak menembus pagar
- [ ] Pembandingan sudut: samping, serong ¾ dari ujung masuk, atas
- **Anggaran (`R-PERF-01`):** ±25k–45k segitiga, ≤ 60 mesh [❓]

## 10. Asumsi Terbuka (`❓`) & Pertanyaan

- `❓` Warna dek baja abu; letak pos operator, terminal, lampu & palang di sisi `+Z` (sisi sopir untuk truk setir kanan di Indonesia).
- `❓` Palang pintu & rambu `MAKS 100 t / 5 km/jam` ikut dibuat.
- `❓` Ukuran pos operator `2,4 × 3,6 m`.

1. Default **dek baja 24 m** atau **dek beton 18 m**? (Di lapangan Anda lebih sering lihat yang mana?)
2. Pos operator, palang pintu, lampu & layar angka ikut dibuat (default **ya**, bisa dimatikan)?
3. Perlu tombol "tampilkan truk contoh" di atas dek untuk cek ukuran, atau cukup dicek otomatis oleh QC?

---

- **Persetujuan user untuk mulai bangun:** `[ ] Belum` / `[x] Disetujui (tanggal: 10 Desember 2026)`
