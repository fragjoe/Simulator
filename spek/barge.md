# Spesifikasi Aset: Tongkang Curah (`barge`)

> **Status:** Disetujui user 2026-12-10 (jawaban 1–7 "ya", terpal = opsi, tug aset terpisah) — dibangun  
> **Instruksi:** Disusun dari `REF-021` (deck barge 270 / 300 / 330 ft, `referensi/kartu/barge.md`) dan `REF-012` (kelas muatan tongkang, `lintas-domain.md`). Semua angka berlabel (`📷`, `📐`, `👤`, `❓`). **Belum menulis kode sampai user menyetujui.**

---

## 0. Keputusan: aset terpisah, bukan varian `K` (disetujui user 2026-12-10 [👤])

- **Keputusan:** tongkang dibuat sebagai **aset terpisah** dengan kode huruf baru **`N`** (dari "toNgkang/poNton"), folder `src/assets/kapal/barge/` [👤].
- **Alasan:**
  1. Bentuknya beda total dari kapal curah: ponton kotak dengan ujung miring (*rake*), **tanpa mesin, anjungan, cerobong, baling-baling, dan tutup palka**. Muatan ditaruh **di atas dek**, dikurung dinding samping [📐 `REF-021`].
  2. File kapal `K` sudah sangat besar (`hull.js` 92 KB, `superstructure.js` 95 KB). Menambah tongkang di sana membuat setiap revisi `K` atau tongkang saling berisiko merusak.
  3. Yang bisa dipakai ulang tetap dipakai: permukaan laut (`sea.js`), tumpukan curah (`bulk-cargo.js`), material, dan helper.
- **Akibat:** tabel kode di `konvensi-penamaan.md` dan `taksonomi.md` diubah: `K` = kapal curah saja, `N` = tongkang.
- **Alternatif (tidak disarankan):** preset `Tongkang` di dalam `K`, satu tombol kelas kapal untuk semuanya.

## 1. Identitas & Acuan

- **Kode aset (1 huruf):** `N` [👤]
- **ID di kode:** `barge`
- **Label tampilan (ID):** `Tongkang curah`
- **Kategori folder:** `src/assets/kapal/barge/` *(pecah: `index.js`, `hull.js` ponton + rake + skeg + fender, `deck.js` dinding muatan + penutup terpal + perlengkapan dek)*
- **Kartu referensi:** `REF-021`, `REF-012`
- **Model acuan:** *deck cargo barge* galangan Indonesia, contoh **Blackpink 331** (KTU Shipyard Batam, kelas BKI, 2025) untuk 330 ft; dimensi 300 ft & 270 ft dari iklan broker berkelas ABS/BKI [📐].

## 2. Arah Depan & Ukuran Utama (`R-SCALE-01`)

- **Sumbu (sama dengan `K`, §60 [👤]):** `+X` haluan (ujung yang ditarik tug), `-X` buritan, `-Z` sisi kiri (menempel fender dermaga), `+Z` sisi kanan, `+Y` atas.
- **Titik nol:** tengah panjang, garis tengah lebar, di muka air `y = 0`. Dasar ponton di `y = -draft`, dek di `y = depth - draft`.

| Ukuran | `270 ft` | `300 ft` *(default)* | `330 ft` | Sumber |
|---|---|---|---|---|
| Panjang total `loa` | `82,30 m` | `91,44 m` | `100,58 m` | [📐] |
| Lebar `beam` | `21,34 m` | `24,38 m` | `27,43 m` | [📐] |
| Tinggi ponton `depth` | `4,88 m` | `5,49 m` | `6,10 m` | [📐] |
| Muatan maks (DWT, batu bara/berat) | `±5.500 t` | `±7.500–8.000 t` | `±10.000–12.000 t` | [📐 `REF-012`, `REF-021`] |
| Sarat penuh `draftLoaded` | `3,90 m` | `4,30 m` | `5,00 m` | [`300 ft` 📐 (varian 90 ft); lain ❓ hitung dari DWT] |
| Sarat kosong `draftLight` | `0,55 m` | `0,55 m` | `0,65 m` | [❓ turunan: berat kosong ±1.300 t `📐` ÷ luas bidang air] |
| Tinggi dinding muatan `sideBoardH` | `2,40 m` | `3,00 m` | `3,66 m` | [`330 ft` 📐; lain ❓] |
| Jarak tiang dinding | `1,83 m` | `1,83 m` | `1,83 m` | [📐 6 ft] |

## 3. Massa Utama, Proporsi & Sudut Khas (`R-PROP-01`, `R-FORM-02`)

1. **Ponton kotak** — bagian tengah lurus ±80% panjang, sisi tegak rata, sudut bawah sedikit membulat (*bilge* radius `0,3 m` ❓) [📐/❓].
2. **Rake haluan** — ±10% panjang, dasar naik miring ±`22°` ke dek; **rake buritan** — ±8% panjang, ±`25°`, dengan **2 sirip (*twin skeg*)** sejajar di bawahnya [📐 ada skeg; panjang & sudut ❓].
3. **Kurungan muatan** — dinding samping kiri-kanan + dinding ujung depan-belakang mengurung lantai muatan dari `x ≈ -0,40·loa` sampai `x ≈ +0,38·loa`, menyisakan **dek kerja** haluan (braket tunda, jangkar, winch) dan buritan [📐 dinding samping; ❓ dinding ujung].
4. **Penutup hujan** — rangka lengkung pipa baja tiap ±`3,7 m` (2 jarak tiang) bertumpu di rel atas dinding, ditutup terpal; puncak lengkung ±`3,5 m` di atas bibir dinding [❓ lihat §10].
5. **Perlengkapan dek** — 8 bollard ganda, 4 braket tunda + fairlead, jangkar + winch tangan, tiang lampu navigasi surya [📐].

**Catatan penting soal biji-bijian (jujur):** tongkang dek dirancang untuk muatan berat seperti batu bara. Biji-bijian lebih ringan (`0,72–0,78 t/m³`), jadi **ruang habis sebelum berat maksimum tercapai**. Contoh 300 ft: ruang di dalam dinding + gundukan di bawah lengkung ±`10.000 m³` ≈ `±7.500 t` gandum. Karena itu **sarat dihitung dari berat muatan nyata** (volume × massa jenis), bukan disamakan dengan sarat batu bara [❓ hitungan agen].

## 4. Daftar Bagian, Penopang, Material & Bevel (`R-ORDER-01`: kapal & aset air)

| ID Kode | Label Indonesia | Bentuk dasar | Ditopang oleh (`R-MATE-01`) | Material | Bevel | Label |
|---|---|---|---|---|---|---|
| **(1) Garis air & lambung kedap air** | | | | | | |
| `hullBody` | Lambung ponton | `extrude` profil samping (rake + tengah lurus) dipotong penampang ber-*bilge*; batas warna di garis air | Mengapung di `y = 0` | Cat lambung + merah antifouling | `0.02 m` | [📐/❓] |
| `bowRake` / `sternRake` | Ujung miring haluan / buritan | Bagian dari `hullBody`, garis sambung pelat melintang | Menyatu ke ponton | sama | — | [📐] |
| `twinSkeg` | Sirip buritan (×2) | Pelat tebal trapesium `0,6 m`, tinggi `1,2 m` | Dilas ke dasar `sternRake` | Merah antifouling | `0.015 m` | [📐 ada; ukuran ❓] |
| `zincAnode` | Anoda seng | Balok kecil `InstancedMesh` | Menempel di lambung bawah air | Seng abu terang | `0.005 m` | [📐] |
| **(2) Dek & lantai muatan** | | | | | | |
| `mainDeck` | Dek utama | Pelat rata + garis las panel + `deckManhole` rata dek 600×400 mm per tangki | Menutup puncak `hullBody` | Merah oksida dek | `0.01 m` | [📐] |
| `deckEdgeGuard` | Siku pelindung tepi dek | Profil L150×90 sepanjang tepi dek | Dilas ke tepi `mainDeck` | Baja gelap | `0.005 m` | [📐] |
| `sideBoard` | Dinding muatan samping | Pelat 9 mm sisi dalam + tiang `ibeam` H250 tiap `1,83 m` di sisi luar + siku diagonal L160 ke dek | Tiang & siku berdiri di `mainDeck` | Warna lambung | `0.01 m` | [📐] |
| `endBoard` | Dinding muatan depan/belakang | Sama dengan `sideBoard`, tiang di sisi dek kerja | Berdiri di `mainDeck` | Warna lambung | `0.01 m` | [❓] |
| `boardTopRail` | Rel atas dinding | Profil kanal di puncak dinding (jalur rangka penutup) | Puncak `sideBoard` | Baja gelap | `0.005 m` | [❓] |
| `grainCargoPile` | Tumpukan biji *(joint)* | `bulk-cargo.js` terklip ke rongga kurungan, lereng `27°` | Lantai `mainDeck` di dalam kurungan | Gandum / Jagung | halus | [📐/👤] |
| **(3) Mekanisme** | | | | | | |
| `coverHoop` | Rangka lengkung penutup *(joint)* | `tube` pipa lengkung Ø `0,114 m` + sepatu geser di ujung | Duduk di `boardTopRail` | Baja galvanis | — | [❓] |
| `coverTarp` | Terpal penutup *(joint)* | Lembar lengkung per segmen, melipat bergelombang saat ditumpuk | Diikat ke `coverHoop` | Terpal abu tua/biru | — | [❓] |
| **(4) Bangunan atas** | — | Tongkang tidak punya anjungan [📐] | — | — | — | [📐] |
| **(5) Pagar, tambat, navigasi & detail** | | | | | | |
| `towBracket` | Braket tunda (Smit) ×4 | Pelat tebal bermata + `towFairlead` (fairlead) di depannya | Dilas di dek kerja, depan & belakang, kiri & kanan | Baja gelap | `0.01 m` | [📐] |
| `towBridle` | Tali kekang tunda | Rantai + tali kawat berbentuk segitiga, tergeletak di dek haluan saat tidak ditarik | `towBracket` haluan kiri & kanan | Baja gelap | — | [❓] |
| `mooringBollard` | Bollard ganda ×8 | `lathe` pipa 12" ganda + pelat dasar | Dek kerja & tepi dek di luar dinding | Baja gelap/hitam | `0.01 m` | [📐] |
| `anchorAndWinch` | Jangkar & winch tangan | Jangkar stockless ±0,7 t di kantong haluan + winch drum 5 t + rantai ke dek | Dek kerja haluan | Baja gelap | `0.01 m` | [📐] |
| `navLightPost` | Tiang lampu navigasi surya ×3 | Tiang pipa + panel surya kecil + lampu (hijau kanan, merah kiri, putih buritan) | Soket di dek kerja haluan kiri/kanan & buritan | Kuning/putih + lampu | `0.005 m` | [📐] |
| `sideFender` | Fender lambung | Karet lurus 300×300×1.500 mm + karet lengkung di sudut + ban bekas Ø0,9 m tergantung rantai | Sisi lambung kiri & kanan, di bawah tepi dek | Karet hitam | `0.03 m` | [📐] |
| `accessLadder` | Tangga akses ×4 | `ladder.js` dari dek kerja ke puncak dinding | Dek + `sideBoard` | Baja kuning | — | [📐] |
| `handrail` | Pagar lepas pasang | Tiang + 2 pipa di tepi dek kerja | Soket di tepi dek | Kuning | — | [📐] |
| `hullMarkings` | Marka sarat & nama | Decal datar: skala sarat haluan/tengah/buritan, nama tongkang | Sisi lambung | Cat putih | — | [❓] |

## 5. Palet Warna & Kontras (`R-LOOK-01`)

| Peran | Hex & *roughness* | Bagian | Label |
|---|---|---|---|
| Lambung atas & dinding | `#23262b` hitam (default) / `#4a5058` abu tua / `#1d3557` biru navy, r `0,6` | `hullBody`, `sideBoard` | [❓ perlu foto user] |
| Bawah air | `#8c2d24` merah antifouling, r `0,7` | lambung bawah garis air, skeg | [📐 umum] |
| Dek | `#7a3a2c` merah oksida, r `0,75` | `mainDeck` | [❓] |
| Logam gelap | `#2c3036`, r `0,5` | bollard, braket, siku | [❓] |
| Keselamatan | `#e3b21b` kuning | tangga, pagar, tiang lampu | [❓] |
| Terpal | `#2b333d` abu tua / `#1f4e79` biru | `coverTarp` | [❓] |
| Biji | `#d4a84f` gandum / `#e2b63b` jagung | `grainCargoPile` | [📐/👤 sama dengan `K`] |

## 6. Parameter vs Konstanta vs Turunan (`R-PARAM-01`)

- **Parameter:**
  - `bargeSize` (`Ukuran tongkang`): `270 ft` · `300 ft` *(default)* · `330 ft` — kelas nyata `REF-012` [📐].
  - `hullColor` (`Warna lambung`): `Hitam` *(default)* · `Abu tua` · `Biru navy` — variasi armada [❓].
  - `grainType` (`Jenis biji-bijian`): `Gandum` *(default)* · `Jagung` — sama dengan `K` [👤].
  - `showSea` (`Tampilkan permukaan air`): `true` — sama dengan `K` [❓].
- **Preset:**
  - `Tongkang 300 ft (Penuh · Terbuka)` *(default)*: `cargoLevel 0,85`, `coverOpen 1`.
  - `Tongkang 300 ft (Kosong)`: `cargoLevel 0`, `coverOpen 1`.
  - `Tongkang 270 ft (Hujan · Tertutup)`: `cargoLevel 0,7`, `coverOpen 0`.
  - `Tongkang 330 ft (Penuh · Terbuka)`: `Biru navy`, `Jagung`, `cargoLevel 0,85`, `coverOpen 1`.
- **Konstanta:** jarak tiang `1,83 m`, tebal pelat dinding, sudut lereng biji `27°`, ukuran bollard/braket/fender.
- **Turunan:** posisi `X` tiap tiang, lengkung, bollard; batas kurungan dari `loa`; volume muatan → berat (massa jenis gandum `0,78`, jagung `0,72 t/m³` 📐) → **sarat** = `draftLight` + berat ÷ (luas bidang air × `1,025`).

## 7. *Joint* & Gerak (`R-KIN-01`)

| ID Joint | Label | Jenis | Sumbu & pivot | Batas | Kecepatan nyata | Label |
|---|---|---|---|---|---|---|
| `cargoLevel` | Isi muatan & sarat | `fn` | Tinggi gundukan biji di kurungan + menurunkan seluruh tongkang sesuai berat | `0 .. 1` | mengikuti laju bongkar/muat `300–1.000 TPH` | [📐/👤] |
| `coverOpen` | Buka penutup terpal | `fn` | Lengkung + terpal bergeser di `boardTopRail` dan bertumpuk rapat di dua ujung kurungan (separuh ke depan, separuh ke belakang) | `0` tertutup .. `1` terbuka | ±`5 menit` penuh [❓] | [❓] |

- **`demo(t)`:** `0–0,2` penutup membuka → `0,2–0,65` biji berkurang (bongkar), tongkang naik → `0,65–0,85` hujan, penutup menutup → `0,85–1` muatan pulih agar loop mulus.

## 8. *Socket*

| Nama | Tipe | Posisi | Arah | Pasangan |
|---|---|---|---|---|
| `hold_1` .. `hold_3` | `hatch_opening` | Titik kerja depan/tengah/belakang di puncak kurungan (`y = dek + sideBoardH`) | `+Y` | `G` Grab, `U` Ship Unloader, `L` Shiploader |
| `portHullContact` | `hull_fender` | Tengah sisi kiri (`z = -beam/2`) | `-Z` | `F`, `D` |
| `chock_bow_1/2`, `chock_stern_1/2` | `mooring_line` | Bollard sisi kiri depan & belakang | `-Z` | `B`, `D` |
| `towPoint` | `tow_line` *(tipe baru)* | Puncak segitiga `towBridle` di depan haluan | `+X` | Kapal tunda (belum ada asetnya) |

> `tow_line` adalah tipe *socket* baru dan sementara belum punya pasangan. Akan ditambahkan ke `model-domain.md` dengan catatan "pasangan: kapal tunda (aset menyusul)" agar tidak dianggap *socket* yatim [❓].

## 9. Fitur Wajib & Rencana QC

- [ ] Ukuran per kelas tepat (`loa`, `beam`, `depth`), haluan `+X`, sisi rata `-Z`.
- [ ] Sarat: `cargoLevel 0` → dasar di `-draftLight`; `cargoLevel 1` → sesuai berat biji (tidak melebihi `draftLoaded`).
- [ ] Rake haluan/buritan + twin skeg; anoda di bawah air.
- [ ] Dinding bertiang H-beam tiap `1,83 m` + siku diagonal; tiang & siku menempel dek (`R-MATE-02` ≤ 8 cm).
- [ ] 8 bollard, 4 braket tunda + fairlead, jangkar + winch, 3 tiang lampu, fender, 4 tangga, pagar, manhole.
- [ ] Biji terklip di dalam kurungan & di bawah lengkung pada `cargoLevel 1` (`R-BULK-01`).
- [ ] `coverOpen 0 / 0,5 / 1`: lengkung tidak tembus dinding, tidak keluar kurungan, tumpukan rapi di ujung; terpal tertutup rapat saat `0` (`R-COLL-02`).
- [ ] Air tidak tembus ke dek atau ke dalam kurungan pada sarat min & maks (`R-WATER-01`).
- [ ] `cek-faceting` 0 Major; 0 error konsol / 404; 0 `Math.random()`/`Date.now()`.
- [x] Anggaran: awalnya kelas **Sedang** (≤ `80.000`), dipindah ke kelas **kapal** (target ≤ `120.000`, batas `220.000`) karena ban & lengkung mengikuti `R-SMOOTH-01`. Hasil `97,4k–115,2k` tris (≤ 120k saat terpal setengah tergulung), `42` mesh.
- [ ] Sudut cek visual: serong ¾ depan, samping kiri (sisi dermaga), atas (lihat isi biji), kolong buritan (skeg).

## 10. Asumsi Terbuka (`❓`) & Pertanyaan

**Asumsi:**
- `❓` **Penutup hujan berupa terpal di rangka lengkung yang bisa digeser.** Belum ada sumber yang menunjukkan bentuk penutup tongkang biji di Indonesia. Alternatifnya tongkang palka (muatan di bawah dek + tutup palka baja/fiberglass) gaya tongkang sungai Amerika, tapi ukurannya jauh lebih kecil (±`60 × 10,7 m`) dan bukan kelas 270–330 ft.
- `❓` Dinding ujung depan/belakang (sumber hanya menyebut dinding samping). Tanpa dinding ujung, biji akan tumpah, jadi dinding ujung dianggap perlu.
- `❓` Tinggi dinding 270 & 300 ft, sarat penuh 270 & 330 ft, panjang & sudut rake, warna.
- `❓` Kapal tunda **tidak** termasuk aset ini; hanya disiapkan titik sambung `towPoint`.

**Pertanyaan untuk user:**
1. Apakah Anda pernah melihat tongkang biji-bijian di lapangan? Penutupnya seperti apa (terpal di rangka lengkung, terpal ditebar langsung di atas gundukan, atau tutup palka)?
2. Warna lambung yang biasa Anda lihat? Kalau ada foto (samping atau serong), itu sangat membantu.
3. Perlu kapal tunda (tug) sebagai aset berikutnya?

---

- **Persetujuan user untuk mulai bangun:** `[x] Disetujui (tanggal: 2026-12-10)`

## 11. Revisi setelah tinjauan user (2026-12-10) [👤/📷 `REF-021b`]

- **Semua ukuran** 270 / 300 / 330 ft tersedia sebagai pilihan.
- **Penutup = terpal biasa** (bukan rangka lengkung): terpal biru ditebar langsung di atas gundukan, ditindih titik-titik pemberat putih, tepi dilipat di bibir dinding. Joint `tarpCover` (`0` = tanpa terpal, `1` = menutup penuh, ditarik dari ujung haluan ke buritan). **Bawaan terbuka** karena user biasa melihat tongkang terbuka. `coverHoop`, `coverTarp`, `boardTopRail` lama diganti `tarpSheet` + `tarpWeight`.
- **Bentuk lambung** mengikuti diagram: sudut bawah **chine miring 45°** dengan **round bar** atas & bawah (bukan bilge bulat).
- **Dinding muatan:** pelat bawah + pita atas warna aksen, penguat horizontal di sisi luar, tiang H-beam di sisi luar dengan **doubling plate**, tiang miring penopang tiap 2 tiang, **gerbang buang air** (lubang nyata + daun penutup) di kaki dinding. Dinding ujung depan & belakang juga ada (foto-8).
- **Detail tambahan:** **tug push pad** di buritan, **flat plate fender** (jalur pelat gesek) di lambung, ban bekas tiap ±6 m, tangga di lambung, pelat nama di rake, papan tanda di dinding ujung.
- **Warna lambung (`hullColor`):** `Hitam-Oranye` *(bawaan, foto-8)* · `Oranye` *(foto-1)* · `Abu tua`.
- **Kapal tunda** = aset terpisah berikutnya (tidak dibangun di sini).

