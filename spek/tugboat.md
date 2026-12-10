# Spesifikasi Aset: Kapal Tunda (`tugboat`)

> **Status:** Disetujui user 2026-12-10 ("kita buat dulu tipe towing ini") — dibangun (§100)
> **Instruksi:** Disusun dari `REF-022` (tug penarik tongkang Indonesia, `referensi/kartu/tugboat.md`) dan `REF-021` (tongkang `N`). Semua angka berlabel (`📷`, `📐`, `👤`, `❓`). **Belum menulis kode sampai user menyetujui.**

---

## 0. Keputusan: aset terpisah (sudah diputuskan user [👤])

- Kapal tunda dibuat sebagai **aset terpisah** dari `N` Tongkang [👤 "kapal tug di aset berbeda"].
- **Kode huruf baru `A`** (dari "k**A**pal tund**A**"), sebab `T` (truk), `U` (unloader), `G` (grab), `K` (kapal curah) sudah terpakai [❓ usulan agen].
- Folder `src/assets/kapal/tugboat/`, dipecah: `index.js` (rakit, joint, socket, preset), `hull.js` (lambung, propeler, kemudi, fender), `deck.js` (perlengkapan dek: kait & winch tunda, jangkar, bollard, pagar), `house.js` (rumah geladak, anjungan, cerobong, tiang & alat navigasi).
- Dipakai ulang: `sea.js` (laut), `catenary.js` (lengkung tali tunda), material & helper bersama.

## 1. Identitas & Acuan

- **Kode aset:** `A` · **ID di kode:** `tugboat` · **Label tampilan:** `Kapal tunda`
- **Kartu referensi:** `REF-022` (+ `REF-021` untuk pasangan tongkang)
- **Model acuan:** tug penarik tongkang galangan Indonesia kelas BKI, contoh **Cavalo Marinho 18** (KTU Batam, 2025, 27 m, 2 × 1.020 hp) dan **Karya Pacific 2232** (desain Robert Allan TRAder 2700, KTU) untuk kelas 2.000 HP [📐].

## 2. Arah Depan & Ukuran Utama (`R-SCALE-01`)

- **Sumbu (sama dengan `K` & `N`, §60 [👤]):** `+X` haluan, `-X` buritan (tempat tali tunda keluar), `-Z` kiri, `+Z` kanan, `+Y` atas.
- **Titik nol:** tengah panjang, garis tengah, di muka air `y = 0`. Lunas di `y = -draft`.

| Ukuran | `1.200 HP` | `2.000 HP` *(default)* | `3.200 HP` | Sumber |
|---|---|---|---|---|
| Panjang total `loa` | `23,50 m` | `27,00 m` | `29,00 m` | [📐] |
| Lebar `beam` | `7,32 m` | `8,20 m` | `9,00 m` | [📐] |
| Tinggi lambung `depth` (di tengah) | `3,20 m` | `4,00 m` | `4,25 m` | [📐] |
| Sarat `draft` | `2,70 m` | `3,00 m` | `3,50 m` | [📐] |
| Mesin | 2 × 600 PS | 2 × 759 kW (1.020 hp) | 2 × 1.600 BHP | [📐] |
| Bollard pull (tarikan diam) | `±15 t` | `25,7 t` | `±40 t` | [1.200 HP ❓ dari kait 15 t; lain 📐] |
| Propeler | 2 × terbuka Ø `1,60 m` | 2 × terbuka 4 daun Ø `2,00 m` | 2 × dalam **Kort nozzle** Ø `2,10 m` | [2.000 HP & nozzle 📐; Ø lain ❓] |
| Kait tunda | 15 t | 30 t + winch 30 t | 40 t lepas pneumatik + winch | [📐] |
| Jangkar | 2 × 240–360 kg | 2 × 420 kg | 2 × 480 kg | [📐] |
| Pasangan tongkang `N` | `270 ft` | `300 ft` | `330 ft` | [❓ dari tenaga & REF-021] |

## 3. Massa Utama, Proporsi & Sudut Khas (`R-PROP-01`, `R-FORM-02`)

1. **Lambung** — pendek & lebar (`L/B ≈ 3,2–3,3` 📐 dari angka). Garis dek (**sheer**) naik dari ±`1,0 m` di atas air di buritan ke ±`2,4 m` di haluan; haluan miring (*raked stem*) ±`25°` dari tegak; lambung bawah membulat (*round bilge*); buritan **transom** tegak dengan sudut tumpul; lunas dangkal + **skeg** di depan propeler [❓ bentuk, tanpa gambar GA].
2. **Rumah geladak (akomodasi)** — panjang ±`40% loa`, dari ±`0,32·loa` di depan tengah sampai ±`0,08·loa` di belakang tengah; tinggi `2,40 m`; dinding samping mundur ±`0,9 m` dari sisi lambung agar ada lorong [❓].
3. **Anjungan (wheelhouse)** — di atas rumah geladak bagian depan, panjang ±`5,5 m`, jendela keliling miring keluar ±`10°` (gaya ASD 📐), tinggi `2,50 m`; atap dengan **tiang radar** (mast) + lampu navigasi [📐 ada; bentuk ❓].
4. **Cerobong ganda** — 2 pipa knalpot berselubung di kiri-kanan belakang anjungan [❓].
5. **Dek buritan tunda** — ±`38% loa` lapang: **kait tunda** di belakang rumah, **winch tunda** menempel dinding belakang rumah, **pelengkung tali (towing arch)** 2 buah melintang di atas dek, **H-bitt** & pelat gesek di transom [kait & winch 📐; arch ❓].
6. **Fender** — ban bekas berderet di bibir lambung + fender karet silinder tebal di haluan untuk mendorong tongkang [❓ perlu foto].

## 4. Daftar Bagian, Penopang, Material & Bevel (`R-ORDER-01`: kapal & aset air)

| ID Kode | Label Indonesia | Bentuk dasar | Ditopang oleh (`R-MATE-01`) | Material | Bevel | Label |
|---|---|---|---|---|---|---|
| **(1) Garis air & lambung kedap air** | | | | | | |
| `hullBody` | Lambung | Loft penampang terindeks (`R-FORM-02`), sheer naik ke haluan, round bilge, transom; batas warna di garis air + pita *boot-top* | Mengapung di `y = 0` | Cat lambung + merah antifouling | `0.02 m` | [❓] |
| `bulwark` | Dinding pagar lambung | Pelat `1,0 m` mengikuti sheer, rel atas pipa, penyangga (*stay*) tiap `0,6 m` di dalam, lubang buang air (*freeing port*) di kaki | Dilas di tepi dek | Cat lambung | `0.01 m` | [❓] |
| `rubbingStrake` | Pelat gesek lambung | Setengah pipa baja memanjang di garis dek + 1 di bawahnya | Dilas di sisi lambung | Baja gelap | — | [❓] |
| `skeg` | Sirip lunas | Pelat tebal trapesium di bawah buritan | Dilas di dasar | Antifouling | `0.015 m` | [❓] |
| `propeller` ×2 | Propeler | 4 daun berpuntir (*lathe* hub + daun loft) | Poros `propShaft` + braket `shaftBracket` (A-bracket) ke lambung | Perunggu | `0.005 m` | [📐 4 daun] |
| `kortNozzle` ×2 | Selubung propeler | Cincin *lathe* profil sayap, hanya preset `3.200 HP` | Ditopang lambung + skeg | Antifouling | `0.01 m` | [📐] |
| `rudder` ×2 | Kemudi | Daun pelat profil tebal, di belakang tiap propeler | Poros kemudi (*rudder stock*) masuk lambung | Antifouling | `0.01 m` | [📐 2 poros; bentuk ❓] |
| `anode` | Anoda seng | Blok kecil di lambung & kemudi | Dibaut | Seng | — | [❓] |
| **(2) Dek utama** | | | | | | |
| `mainDeck` | Dek utama | Pelat mengikuti sheer, pola anti-licin di dek buritan | Di atas lambung | Cat dek abu/hijau | — | [❓] |
| `towDeckGuard` | Pelindung dek buritan | Rel pipa melengkung di tepi transom (*stern rail*) + pelat gesek tali | Dilas di bulwark buritan | Baja gelap | — | [❓] |
| **(3) Mekanisme** | | | | | | |
| `towHook` | Kait tunda | Kait lepas cepat + tuas pelepas, berayun di **busur rel (*towing quadrant*)** | Tiang pivot `towHookPost` dilas ke dek + rel busur di atas penyangga | Baja | `0.01 m` | [📐 kait; busur ❓] |
| `towWinch` | Winch tunda | Drum + flens + rem pita + motor hidrolik di rangka | Dibaut di dek, menempel dinding belakang rumah | Cat mesin | `0.01 m` | [📐 kelas 2.000 & 3.200 HP] |
| `towArch` ×2 | Pelengkung tali tunda | Pipa/profil busur melintang di atas dek buritan | Kaki dilas ke bulwark kiri & kanan | Baja gelap | — | [❓ perlu foto] |
| `hBitt` | Tonggak tunda H | 2 tiang pipa + palang | Dilas ke dek buritan | Baja | — | [❓] |
| `windlass` | Mesin jangkar | 2 gipsi + 2 drum gulung + motor | Dibaut di dek haluan | Cat mesin | `0.01 m` | [📐] |
| `anchor` ×2 | Jangkar stockless | Bentuk jangkar Hall | Duduk di **kantong jangkar (*hawse pocket*)** lambung haluan, rantai lewat pipa ke windlass | Baja hitam | — | [📐] |
| `bollardPair` ×6 | Bollard ganda | 2 silinder pada pelat dasar | Dilas di dek (haluan 2, tengah 2, buritan 2) | Baja | — | [❓] |
| `fairlead` | Lubang tali tambat | Pelat berbibir di bulwark | Dilas di bulwark | Baja | — | [❓] |
| **(4) Bangunan atas** | | | | | | |
| `deckHouse` | Rumah geladak | Kotak bersudut membulat; **pintu kedap** kiri, kanan, belakang; **jendela bulat (*porthole*)** berbingkai | Dilas di dek | Cat rumah | `0.02 m` | [📐 ada; bentuk ❓] |
| `bridgeDeck` | Dek anjungan | Atap rumah geladak + pagar keliling + 2 tangga dari dek utama | `deckHouse` | Cat rumah | — | [❓] |
| `wheelhouse` | Anjungan | Kotak berjendela keliling miring keluar, tiang jendela tipis, **visor** atas, **wiper** | `bridgeDeck` | Cat rumah + kaca | `0.02 m` | [📐 gaya ASD] |
| `funnel` ×2 | Cerobong | Selubung oval + pipa knalpot + topi hujan | Dilas di `bridgeDeck` belakang anjungan | Warna aksen | `0.02 m` | [❓] |
| `radarMast` | Tiang radar | Tiang kisi / pipa + palang lampu + antena VHF | Atap anjungan | Cat rumah | — | [❓] |
| `radarScanner` | Antena radar | Batang antena berputar di atas dudukan | `radarMast` | Abu muda | — | [📐 radar ada] |
| `searchlight`, `horn` | Lampu sorot & klakson | Silinder kecil | Atap anjungan | Abu | — | [❓] |
| `fireMonitor` | Monitor pemadam | Laras di dudukan putar | Atap anjungan depan | Merah | — | [📐 water cannon] |
| `liferaft` ×2 | Rakit penyelamat | Tabung putih di rak miring | Pagar `bridgeDeck` | Putih/oranye | — | [📐 2 × 10 orang] |
| **(5) Pagar, pipa, navigasi & detail kecil** | | | | | | |
| `rail` | Pagar | Pipa + tiang tiap `1,2 m` | Dek & atap | Cat rumah | — | [❓] |
| `vent` | Ventilasi | Leher angsa & jamur | Dek & rumah | Cat rumah | — | [❓] |
| `lifebuoy` | Pelampung | Torus oranye | Pagar | Oranye | — | [❓] |
| `navLights` | Lampu navigasi | Lampu sisi merah/hijau + lampu tiang (2 lampu tiang = sedang menunda) | Sayap anjungan & tiang | Kaca warna | — | [📐 aturan COLREG] |
| `namePlate`, `draftMark` | Nama & skala sarat | Huruf timbul di haluan & transom, skala sarat | Lambung | Putih | — | [❓] |
| `tyreFender` | Ban bekas | Torus hitam digantung tali | Bulwark | Karet | `0.02 m` | [❓] |
| `bowFender` | Fender haluan | Silinder karet tebal melengkung mengikuti haluan | Rantai/baut di haluan | Karet | — | [❓] |

## 5. Palet Warna (`livery`, pilihan beberapa skema — user suka variasi [👤])

| Skema | Lambung | Rumah & anjungan | Cerobong | Bawah air | Label |
|---|---|---|---|---|---|
| `Biru-Putih` *(default)* | Biru tua `#1f3b5c` | Putih `#eef0ee` | Kuning `#e3b23c` | Merah `#8e2a22` | [❓] |
| `Hitam-Putih` | Hitam `#1d1f21` | Putih | Oranye `#e0482a` | Merah | [❓] |
| `Hijau-Krem` | Hijau tua `#264a36` | Krem `#e8e0c8` | Hijau | Merah | [❓] |
| `Oranye` | Oranye `#d9502e` (selaras tongkang) | Putih | Hitam | Merah | [❓] |
| `Abu` | Abu tua `#4a5058` | Putih | Biru | Merah | [❓] |

Dek: abu-hijau `#5f6e60` (roughness tinggi), mesin & winch hijau mesin, ban & fender karet hitam matte, kaca gelap bertingkat (bukan pekat).

## 6. Parameter vs Konstanta vs Turunan (`R-PARAM-01`)

- **Parameter:**
  - `tugClass` (`Kelas tug`): `1.200 HP` / `2.000 HP` / `3.200 HP` — varian nyata [📐].
  - `livery` (`Skema warna`): 5 pilihan di §5 — permintaan user [👤].
  - `towLineLength` (`Panjang tali tunda terlihat`): `0` (tergulung) .. `120 m`, default `0` — dibutuhkan skenario penarikan [❓].
- **Konstanta:** tinggi rumah `2,40 m`, anjungan `2,50 m`, bulwark `1,0 m`, sheer.
- **Turunan:** semua letak dari `loa`/`beam`/`depth`/`draft`; Kort nozzle aktif otomatis di kelas `3.200 HP`; winch hilang di kelas `1.200 HP`.

## 7. *Joint* & Fondasi Gerak (`R-KIN-01`)

| ID Joint | Label | Jenis | Sumbu & pivot | Batas | Kecepatan nyata | Label |
|---|---|---|---|---|---|---|
| `rudderAngle` | Sudut kemudi | `rot` | Sumbu `Y` di poros kemudi, kedua daun bersama | `-35° .. +35°` | ±`2,3°/s` (35° → 30° sisi lain ≤ 28 s) | [📐 SOLAS] |
| `propSpin` | Putaran propeler | `fn` | Sumbu `X` poros, kiri & kanan berlawanan arah | `0 .. 290 rpm` | `290 rpm` | [📐 1.450 rpm ÷ 4,96] |
| `towHookSwing` | Ayun kait tunda | `rot` | Sumbu `Y` di tiang pivot kait, ujung kait di busur rel | `-80° .. +80°` | bebas mengikuti tali | [❓] |
| `winchDrum` | Putaran drum winch | `fn` | Sumbu `Z` drum | ulur/gulung | ±`15 m/menit` | [❓] |
| `radarSpin` | Putaran radar | `fn` | Sumbu `Y` | — | `24 rpm` | [📐 radar kapal umum] |
| `anchorDrop` | Jangkar turun | `pos` | Kiri & kanan, rantai memanjang dari kantong | `0 .. 4 m` (demo) | `10 m/menit` | [📐 windlass 10 m/menit] |

- **`demo(t)`:** propeler berputar, kemudi menyapu `-20° → +20° → 0`, kait tunda berayun `±30°` mengikuti arah tali, radar berputar, drum winch mengulur bila `towLineLength > 0`.

## 8. *Socket* (Titik Sambung)

| Nama | Tipe | Posisi | Arah | Pasangan |
|---|---|---|---|---|
| `towHook` | `tow_line` | Mata kait tunda (`x ≈ -0,10·loa`, `y` ±`1,2 m` di atas dek) | `-X` | `N` Tongkang `towPoint` (socket yang sudah ada, kini berpasangan) |
| `bowPush` | `push_contact` *(tipe baru)* | Muka fender haluan | `+X` | `N` Tongkang — **perlu socket `pushPad` baru di push pad buritan tongkang** (perubahan kecil di `N`) [❓] |
| `portHullContact` | `hull_fender` | Tengah sisi kiri | `-Z` | `F`, `D` |
| `chock_bow`, `chock_stern` | `mooring_line` | Fairlead kiri haluan & buritan | `-Z` | `B`, `D` |

Tali tunda (bila `towLineLength > 0`) digambar dengan lengkung `catenary.js` dari `towHook` ke belakang, melendut ke dekat air; di adegan dermaga nanti ujungnya menempel `towPoint` tongkang.

## 9. Fitur Wajib untuk QC

- [ ] Ukuran per kelas tepat (`loa`, `beam`, `depth`, `draft`), haluan `+X`, lunas di `-draft`.
- [ ] Sheer naik ke haluan, round bilge, transom; loft mulus tanpa patahan (`R-SMOOTH-01`, `cek-faceting` 0 Major).
- [ ] 2 propeler 4 daun di braket + 2 kemudi di belakangnya; Kort nozzle hanya `3.200 HP`; propeler tidak tembus nozzle/lambung pada semua sudut kemudi (`R-COLL-02`).
- [ ] Kait tunda di busur rel, winch, 2 pelengkung tali, H-bitt; kait berayun ±80° tanpa menabrak rumah atau winch.
- [ ] Windlass + 2 jangkar di kantong haluan, rantai ke windlass.
- [ ] Rumah geladak berpintu kedap & porthole berbingkai; anjungan berjendela keliling dengan visor & wiper; kaca tidak pekat.
- [ ] Cerobong ganda, tiang radar + antena berputar, lampu navigasi sisi merah (kiri) / hijau (kanan), 2 lampu tiang tunda.
- [ ] Ban fender & fender haluan menempel lambung (bukan melayang, `R-MATE-02` ≤ 8 cm).
- [ ] Air tidak tembus ke dek atau rumah (`R-WATER-01`); lunas tidak terlihat di atas air.
- [ ] 5 skema warna terbaca berbeda; 0 error konsol / 404; 0 `Math.random()`/`Date.now()`.
- [ ] Anggaran kelas **Sedang** (≤ `80.000` segitiga, ≤ `100` mesh) [❓].
- [ ] Sudut cek: serong ¾ depan, samping kiri, ¾ buritan (dek tunda), kolong buritan (propeler/kemudi), dan berdampingan dengan tongkang `N` 300 ft (perbandingan skala).

## 10. Asumsi Terbuka (`❓`) & Pertanyaan

**Asumsi:**
- `❓` Kode huruf `A`.
- `❓` Bentuk lambung, tinggi sheer, tata letak rumah 2 tingkat (rumah + anjungan), cerobong ganda. Sumber hanya memberi angka, tanpa foto atau gambar GA.
- `❓` Pelengkung tali (towing arch) dan busur rel kait tunda di dek buritan. Umum di tug Asia, tetapi belum ada sumber foto.
- `❓` Fender: ban bekas di lambung + silinder karet di haluan.
- `❓` Semua skema warna.
- `❓` Pasangan kelas tug ↔ ukuran tongkang.

**Pertanyaan untuk user:**
1. Setuju kode `A` dan 3 kelas (1.200 / 2.000 / 3.200 HP), default 2.000 HP pasangan tongkang 300 ft?
2. Ada foto tug penarik tongkang yang biasa Anda lihat (samping atau serong)? Paling membantu untuk bentuk rumah, pelengkung tali di buritan, fender, dan warna.
3. Skema warna di §5 sudah cukup, atau ada warna lain yang sering Anda lihat?
4. Perlu dibuat juga titik dorong (`bowPush` ↔ socket baru di push pad tongkang)? Ini sedikit mengubah aset `N`.
5. Tali tunda: cukup terlihat terjulur dari kait (panjang bisa diatur), lalu disambung ke tongkang di adegan dermaga nanti?

---

- **Persetujuan user untuk mulai bangun:** `[x] Disetujui (tanggal: 2026-12-10)` — tipe **towing** (penarik), pusher bisa jadi varian nanti [👤]

## 11. Catatan pembangunan (2026-12-10)

- Kode `A`, 3 kelas, default `2.000 HP`, 5 skema warna seperti §5.
- Panjang tali tunda dibuat **joint** `towLineOut` (`0..120 m`, drum winch ikut berputar), bukan parameter, karena berubah saat animasi (`R-PARAM-01`).
- Titik dorong `bowPush` **belum** dibuat; tongkang `N` tidak diubah. Fender karet haluan tetap ada.
- Propeler ditempatkan otomatis: posisi paling depan yang masih berjarak ≥ 0,25 m dari lambung. Pada `3.200 HP` poros dinaikkan agar nozzle tidak lebih rendah dari lunas.
- Anggaran memakai kelas **kapal** (target ≤ `120.000`, batas `220.000`) seperti `N`: hasil `112,5k–124,0k` tris, `81–86` mesh.
- Detail tambahan di luar tabel §4: lubang udara ruang mesin (louvre), palka darurat ruang mesin, kubah GPS, antena VHF, klakson, tangga naik atap anjungan, lampu buritan + lampu tunda kuning (COLREG 24).
