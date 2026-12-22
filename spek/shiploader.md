# Spesifikasi Aset: Shiploader Dermaga (`shiploader`)

> **Status:** Selesai teknis (`qc-shiploader.mjs` 5/5 LULUS, `cek-faceting L` 0 Major / 0 Minor, `cek-box3 L` 5/5) — menunggu QC visual user  
> **Instruksi:** Disusun dari `REF-019` (NEUERO Grain Ship Loader, Bühler Portaload, thyssenkrupp Qinhuangdao, Bruks Siwertell, Cimbria Moduflex `📐`), `pengetahuan/model-domain.md` (Mode 2 Muat & Mode 3 Hujan), `spek/bulk-carrier.md` (tinggi kapal) dan `D` Dermaga (`top = 3,5 m`, `seaRail` 2,5 m dari bibir). Semua angka berlabel. **Belum menulis kode sampai user menyetujui.**

---

## 1. Identitas & Acuan

- **Kode aset:** `L` · **ID kode:** `shiploader` · **Label:** `Shiploader (pemuat kapal)`
- **Folder:** `src/assets/alat/shiploader/` (modular: `index.js`, `portal.js`, `boom.js`, `chute.js`, `feed.js`)
- **Status detail (`R-DETAIL-01`):** **Hero** (alat utama alur muat) [`👤` lingkup]
- **Kartu referensi:** `REF-019`
- **Acuan (`📐`):** NEUERO Grain Ship Loader 800 TPH (boom 24,5 m, tinggi 34 m) & Bühler Portaload rel 1.400 TPH (boom 28/32/36 m, pilon + tali penggantung, tripper car). Bentuk detail **bukan** tiruan merek tertentu.

## 2. Arah & Ukuran Utama (`R-SCALE-01`)

- **Konvensi:** berjalan sepanjang **`X`** (sejajar kapal); slew `0°` = boom menghadap **laut `+Z`**; `-Z` darat; `+Y` atas [`👤` model-domain].
- **Titik nol:** di atas **rel sisi laut** (`z = 0`), tengah portal (`x = 0`), `y = 0` = kepala rel/lantai dermaga → langsung pas ke socket `seaRail` dermaga [`👤`].

| Ukuran | Supramax (800 TPH) | **Panamax (1.400 TPH, default)** | Label |
|---|---|---|---|
| Panjang boom (pivot → ujung) | `24,5 m` | `32 m` | `📐` Neuero / Portaload |
| Tinggi total (puncak pilon) | `34 m` | `~38 m` | `📐` Neuero / `❓` turunan |
| Elevasi pivot boom | `18 m` | `19 m` | `❓` (harus > bibir palka Panamax kosong `+10,4 m` di atas dermaga + ruang chute) |
| Gauge rel (laut ↔ darat) | `12 m` | `12 m` | `❓` lihat Asumsi #1 |
| Jarak roda depan-belakang (base) | `12 m` | `12 m` | `❓` |
| Tinggi bebas bawah portal | `6,5 m` | `6,5 m` | `❓` lewat truk/forklift |
| Pusat slew | `z = -2 m` (dekat rel laut) | sama | `❓` |
| Chute teleskopik (pendek → panjang) | `3 → 14 m` | `3 → 16 m` | `❓` (Cimbria tidak menyebut panjang) |
| Lebar sabuk boom | `1,0 m` | `1,2 m` | `❓` |

**Cek jangkauan (turunan):** ujung boom saat datar ≈ `L` m dari rel laut → `L − 2,5 m` di luar bibir dermaga. Panamax `29,5 m` (lewat sisi jauh palka, kapal `beam 32,26 m` + fender ±2 m); Supramax `22 m` (lewat garis tengah kapal `~18 m`) [`📐`/`❓`].

## 3. Massa Utama & Proporsi (`R-PROP-01`, `R-FORM-02`)

1. **Portal (`y 0 .. 8 m`, ~20% tinggi):** 4 kaki kotak meruncing + balok atas portal + pengaku diagonal; tiap kaki di atas **bogie 2 roda rel** (8 roda total) + penyangga rel/rail clamp & penyapu rel [`📐` "portal travel gears" / `❓` jumlah roda].
2. **Pilon & rumah putar (`y 8 .. 38 m`, ~80%):** cincin slew Ø ~6 m di atas portal → meja putar → pilon kotak meruncing ke puncak; di belakang (`-Z` lokal) **lengan pengimbang + blok counterweight + rumah winch luffing**; di depan **kabin operator** sejajar boom [`📐` Portaload/Siwertell / `❓` bentuk].
3. **Boom (`L` m):** rangka kisi segitiga/kotak (chord pipa + Warren) membungkus **galeri conveyor tertutup atap lengkung** + jalan servis berpagar di satu sisi; digantung **2 tali luffing** dari puncak pilon ke ~65% panjang boom [`📐` cable suspension / `❓` letak].
4. **Ujung boom & chute:** puli kepala + kotak transfer → **sendi gantung (selalu tegak)** → chute kerucut bertumpuk Ø0,6–0,8 m digantung **3 tali winch** → **kepala muat anti-debu** (rok karet, sangkar, selang aspirasi) [`📐` Cimbria/Neuero].
5. **Umpan:** **gantry conveyor miring `16°`** tertutup dari **tripper car** (di conveyor dermaga sisi darat, ditarik batang tarik) naik ke corong pusat slew [`📐` Bühler/Siwertell / `❓` sudut].

Sudut khas: boom kerja `-12°..+15°` (`📐` Qinhuangdao), parkir `+70°` (`❓`); gantry conveyor `16°` (`❓`, batas sabuk biji ≈ 18–20°).

## 4. Daftar Bagian (`R-ORDER-01` Alat Berat: rel/bogie → portal → sendi slew/luff → pilon/boom → chute & muatan → tangga/pagar/detail)

| ID kode | Label | Bentuk asli (`R-FORM-01`) | Ditopang oleh (`R-MATE-01`) | Material | Label |
|---|---|---|---|---|---|
| `travelBogie` ×4 | Bogie jalan rel | Rangka bogie + 2 roda rel ber-flens (`lathe`) + motor & gearbox + bumper + penyapu rel | Roda di kepala rel `y = 0` | `darkSteel`, `steel`, `safetyYel` | `📐`/`❓` |
| `railClamp` | Penjepit rel badai | Kotak + rahang jepit di tiap kaki laut | Bogie | `darkSteel` | `📐` |
| `portalFrame` | Portal kaki empat | Kaki kotak meruncing + balok portal + pengaku `ibeam` + `gussetPlate` | Bogie (pin) | cat badan | `📐`/`❓` |
| `slewRing` | Cincin putar | Cincin `lathe` + gigi luar + pinion motor ×2 | Balok atas portal | `steel`, `darkSteel` | `📐` |
| `turntable` | Meja putar | Pelat kotak + rangka | `slewRing` | cat badan | `❓` |
| `pylon` | Pilon/menara | Kotak meruncing berpanel + puli puncak | `turntable` | cat badan | `📐`/`❓` |
| `counterArm` + `counterweight` | Lengan & pemberat | Rangka `ibeam` + blok beton bercat berpelat | `turntable` belakang | cat badan, `concrete` | `❓` |
| `luffWinchHouse` | Rumah winch luffing | Rumah pelat ber-louver + drum + tali | `counterArm` | cat badan, `steel` | `❓` |
| `operatorCab` | Kabin operator | Kabin kaca miring depan + visor + wiper + AC | Konsol di sisi pilon, ikut slew | putih, kaca | `📐` |
| `boomTruss` | Rangka boom | Chord pipa + Warren (`pipeBetween`) + pivot pin besar | Pin pivot di `pylon` + tali luffing | cat badan | `📐`/`❓` |
| `boomConveyor` | Conveyor boom tertutup | Sabuk + roller idler (instanced) + atap lengkung galvanis + panel intip | Di dalam `boomTruss` | `rubber`, galvanis | `📐` |
| `boomWalkway` | Jalan servis boom | Grating + pagar 1,1 m kuning | Konsol sisi `boomTruss` | `grating`, `safetyYel` | `📐` |
| `luffRopes` | Tali luffing | 2 tali + soket ujung + puli | Puncak `pylon` → titik gantung boom | `steel` | `📐` |
| `boomShuttle` *(Panamax)* | Ujung boom geser | Rangka dalam yang keluar-masuk dari boom (rel + roller) | Di dalam `boomTruss` | cat badan | `📐` Qinhuangdao |
| `headChute` | Kotak transfer ujung | Kotak + puli kepala + sendi gantung | Ujung boom/shuttle | `darkSteel` | `📐` |
| `telescopicChute` | Chute teleskopik | Kerucut bertumpuk + 3 tali winch + motor winch 3 drum | `headChute` | galvanis, `steel` | `📐` Cimbria |
| `dustLoadingHead` | Kepala muat anti-debu | Rok karet + sangkar + sensor level + selang aspirasi | Ujung bawah chute | `rubber`, `darkSteel` | `📐` |
| `gantryConveyor` | Conveyor penghubung miring | Galeri tertutup rangka `16°` + kaki penyangga | Tripper ↔ corong pusat slew | cat badan, galvanis | `📐`/`❓` |
| `tripperCar` | Tripper car | Rangka beroda di rel conveyor dermaga + 2 puli lengkung S + corong | Rel conveyor dermaga; batang tarik ke portal | cat badan | `📐` |
| `towBar` | Batang tarik | Pipa + 2 pin | Portal ↔ tripper | `darkSteel` | `📐` |
| `accessStairs` | Tangga & bordes | Tangga miring kaki portal → bordes → tangga pilon berkurung → kabin & boom | Portal & pilon | `grating`, `safetyYel` | `📐` |
| `cableReel` | Gulungan kabel listrik | Drum kabel besar + kabel ke parit dermaga | Kaki darat portal | `darkSteel`, `rubber` | `📐` umum alat rel |
| `grainFlow` | Aliran biji | Kolom `grainPour` dari `src/komponen/aliran-biji.js`, bulat Ø 0,79 m di mulut dalam chute Ø 0,84 m (§202) | Ujung chute, jatuh sampai permukaan biji di palka | `grainMat` | `📐` R-BULK-01 |

## 5. Palet (`R-LOOK-01`) — `❓` semua (belum ada foto)

| Peran | Hex / roughness | Bagian |
|---|---|---|
| Badan struktur | `#e4e5ea` putih-abu, r 0,55 | portal, pilon, boom, gantry |
| Aksen | `#2d3b55` biru tua, r 0,5 | bogie, counterweight, garis pilon |
| Galeri tertutup | `#bcc4cc` galvanis, r 0,45 | atap boom & gantry, chute |
| Keselamatan | `#f2b705` + strip kuning-hitam | pagar, bumper, ujung boom |
| Karet / rongga | `#1c1c1e` | rok debu, roda bumper, bagian dalam |

## 6. Parameter (`R-PARAM-01`)

- `machineClass` (`Kelas mesin`): `'Supramax 800 TPH'` | `'Panamax 1.400 TPH'` *(default)* — boom, tinggi, chute, lebar sabuk [`📐`].
- `boomShuttle` (`Ujung boom geser`): default `true` di Panamax, `false` di Supramax (varian nyata) [`📐`].
- `showFeed` (`Tampilkan tripper & conveyor penghubung`): `true` default — bisa dimatikan untuk QC [`👤`].
- `cargoType` (`Jenis biji`): `'Gandum'` | `'Jagung'` [`👤`].
- **Konstanta:** gauge `12 m`, base `12 m`, tinggi portal, sudut gantry `16°`.
- **Turunan:** tinggi pilon dari panjang boom, panjang tali luffing dari sudut luff, panjang gantry dari elevasi corong pusat.

**Preset:** `Panamax 1.400 TPH (default)`, `Supramax 800 TPH`, `Parkir Hujan (boom naik, sejajar dermaga)`.

## 7. Joint (`R-KIN-01`)

| Joint | Label | Jenis | Pivot | Batas | Kecepatan nyata | Label |
|---|---|---|---|---|---|---|
| `travel` | Jalan di rel | `pos` X | seluruh mesin + tripper | `-20 .. +20 m` (demo) | `~25 m/menit` | `❓` |
| `slew` | Putar boom | `rot` Y | pusat `slewRing` | `-100° .. +100°` | `~0,15 rpm` | `❓` |
| `luff` | Naik-turun boom | `rot` | pin pivot boom di pilon | `-12° .. +70°` | penuh `~3 menit` | `📐` kerja / `❓` parkir |
| `boomShuttle` | Geser ujung boom | `pos` | rel dalam boom | `0 .. 6 m` | `~0,3 m/dtk` | `❓` |
| `chuteTelescope` | Panjang chute | `fn` | sendi gantung `headChute` (selalu tegak) | `0 .. 1` (3 → 16 m) | `~0,3 m/dtk` | `📐`/`❓` |
| `chuteKick` | Ayun chute (kick) | `rot` | sendi gantung | `-15° .. +15°` | lambat | `📐` Neuero |
| `cargoFlow` | Aliran biji | `fn` | sabuk + kolom biji | `0 .. 1` | — | `📐` |

**`demo(t)`:** parkir (boom naik +70°, slew 90° sejajar dermaga) → jalan ke palka → slew ke laut → luff turun ke ~0° → chute memanjang → aliran biji (sabuk & idler berputar) → berhenti → chute memendek → luff naik → slew balik parkir (= skenario hujan) [`📐` model-domain].

## 8. Socket

| Socket | Tipe | Posisi | Pasangan |
|---|---|---|---|
| `seaRailWheel` / `landRailWheel` | `rail_track` | tengah roda laut `(0,0,0)` / darat `(0,0,-12)` | `D` `seaRail` / `landRail` |
| `chuteOutlet` | `grain_drop` → `hatch_opening` | ujung bawah `dustLoadingHead` (dinamis) | `K` `hold_N` |
| `tripperIn` | `conveyor_link` | corong masuk tripper | `V` conveyor dermaga |

## 9. Fitur Wajib QC

- [ ] Roda 8 buah tepat di `y = 0` di 2 rel; portal tidak melayang.
- [ ] Boom tertutup (biji tidak terlihat dari atas), chute **selalu tegak** di semua sudut luff.
- [ ] Tali luffing tetap lurus menyambung puncak pilon ↔ boom di luff `-12° / 0° / +15° / +70°`.
- [ ] `R-COLL-02` pasangan: boom ↔ pilon/kabin (luff +70°), chute ↔ boom, counterweight ↔ gantry conveyor (slew ±100°), tripper ↔ portal.
- [ ] Jangkauan: chute masuk tengah palka `K` Panamax & Supramax (kosong & penuh) dengan bibir palka bebas.
- [ ] Normal & lubang fisik (`R-MESH-01`): ujung chute berongga, kaca kabin masuk dari bingkai.
- [ ] Sudut pembanding: samping (dari laut), ¾ depan, atas.
- [ ] Anggaran (`R-PERF-01`): `≤ 140k` segitiga, `≤ 140` mesh (idler, baut, kerucut = instanced/merge); `cek-faceting L` `0` Major.

**Detail usulan (penanda nyata, `R-DETAIL-01`) — silakan coret yang tidak perlu:** baut flens kaki portal `📐`, penyapu rel & bumper kuning `📐`, gulungan kabel listrik `📐`, lampu sorot di boom & pilon `📐`, lampu peringatan oranye saat jalan `📐`, anemometer di puncak pilon `📐` (berhenti saat angin kencang), panel intip di atap conveyor `❓`, papan nama/kapasitas `❓`, sensor level di rok debu `📐`.

## 10. Asumsi Terbuka (`❓`) & Pertanyaan

1. **`❓` Gauge rel 12 m.** Rel di aset Dermaga `D` sekarang berjarak **30,48 m** (standar crane kontainer). Shiploader biji-bijian ukuran ini jauh lebih kecil. Usul: shiploader pakai **rel laut yang sama** + rel darat sendiri di 12 m (dermaga nanti diberi opsi rel ke-3, dikerjakan terpisah).
2. **`❓` Umpan lewat tripper car + conveyor penghubung miring** (bukan titik transfer tetap) supaya mesin bisa pindah ke semua palka — membuat aset memanjang ±40 m ke arah `-X`.
3. **`❓` Luffing pakai tali dari pilon** (gaya Portaload), bukan silinder hidrolik.
4. **`❓` Warna putih-abu + biru tua** (belum ada foto acuan).
5. **`❓` Kecepatan gerak** semua taksiran.

---

## 11. Perubahan saat Bangun (dari asumsi `❓`, dicek otomatis)

1. **Luffing hidrolik 2 silinder, bukan tali dari pilon.** Pilon tinggi yang ikut berputar pasti menabrak conveyor penghubung yang datang dari samping ke pusat putar. Jadi boom diangkat 2 silinder hidrolik dari meja putar (gaya Bühler Portalink / Neuero). Tinggi total kini dicapai saat boom naik (Panamax `45 m` di luff `70°`, Supramax `~36 m` ≈ Neuero `34 m` `📐`).
2. **Pivot boom `13 m`** (bukan `18–19 m`) agar conveyor penghubung tidak terlalu panjang; bibir palka Panamax kosong (`+10,4 m`) tetap dilewati dengan luff `+8°`.
3. **Conveyor penghubung `18°`** (bukan `16°`, masih dalam batas sabuk biji 18–20° `📐`), kepala di `18,4 m`; panjang `~48 m`, tripper ±`45 m` di belakang portal.
4. **Batas putar `0° .. +100°`** (`0°` = ke laut, `90°` = parkir sejajar dermaga). Sisi tripper (`-X`) tertutup conveyor penghubung: di `-30°` + luff `70°` boom menabrak (terbukti di QC).
5. **Warna = pilihan `livery`** (permintaan user): Putih–Biru, Kuning–Abu, Biru–Putih, Hijau–Krem, Oranye–Abu (semua `❓`).
6. **Parameter `startPose`** (`Kerja` / `Parkir hujan`) untuk preset parkir hujan.

- **Persetujuan user:** `[x] Disetujui 10 Des 2026` ("lanjut, warna variasiin aja")
