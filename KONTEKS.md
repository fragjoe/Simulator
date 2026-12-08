# KONTEKS PROYEK (ringkasan untuk agen AI)

> Baca file ini di awal setiap sesi, bersama `AGENTS.md`.
> `catatan`/arsip lengkap ada di `catatan/HISTORI.md` (±1.800 baris). **Jangan dibaca penuh**: buka bagian yang dirujuk saja (nomor bagian ditulis "§N").
> Perbarui file ini setiap selesai satu langkah kerja. Terakhir diperbarui: 8 Desember 2026.

---

## 1. Proyek ini apa

Simulator 3D industri maritim/pelabuhan dengan **Three.js murni prosedural**: semua bentuk dibuat dari kode, tanpa file model (.glb) dan tanpa tekstur dari luar. Hasil akhir: **video edukasi** (landscape utama) yang dirender dari skenario; web interaktif hanya untuk orang berhak akses.

- **Gaya:** **"realistis industri bersih"** (menggantikan gaya awal toy-realistis sejak §66) — bentuk struktural asli (H/I-beam, pipa, *lathe*/*extrude*, *gusset*), warna industri natural, tekstur prosedural halus tanpa karat/kotor berat, pencahayaan pelabuhan & GTAO. Skala **1 unit = 1 meter**. Bevel memakai **`BEVEL_PRESET`** per kelas material (`BEVEL = 0.01` sebagai batas bawah umum).
- **Aset rig-ready:** setiap aset punya joint (bagian bergerak dengan batas min/max), socket (titik sambung), dan `demo(t)` (gerak looping, t = 0..1) untuk preview.
- **Flow pertama yang disimulasikan:** **bongkar muat curah kering biji-bijian (gandum & jagung)**, mencakup arah bongkar dan muat untuk semua kelas kapal (tongkang, Handysize, Supramax, hingga Panamax) serta skenario hujan. Pelabuhan **custom** (tidak meniru pelabuhan tertentu).
- **Jangka panjang:** keahlian ini akan dijadikan **skill lintas industri** (militer, pabrik, gudang, sejarah) dan **lintas alat**; fokus sekarang tetap maritim. (§48)

## 2. Tentang user

- Awam 3D, sedang belajar; jelaskan dengan bahasa Indonesia sederhana.
- **Peran 50:50:** user mengarahkan, menganalisis, menawarkan asumsi, dan melakukan QC visual. **User tidak mengubah kode.** Struktur dan kartu aset harus mudah dibaca tanpa membaca kode.
- **Kerja hybrid:** rumah = PC Windows 11 (Ryzen 5 7600X, RTX 5060 Ti 16 GB, RAM 32 GB); kantor = Mac. Kode dan skrip harus jalan di keduanya.
- Mengumpulkan istilah untuk skill nanti (glosarium di `catatan/HISTORI.md` Lampiran A).

## 3. Keputusan yang sudah disetujui user

| Keputusan | Rujukan |
|---|---|
| Gaya resmi "realistis industri bersih", standar `BEVEL_PRESET` per material, aturan `R-FORM-01` (bentuk asli anti-balok) & `R-MAT-01` (tekstur prosedural) untuk semua aset berikutnya | §5–6, §31–32, §66 |
| Fokus aset dulu, skenario belakangan; aset harus rig-ready | §3–4 |
| ID di kode **bahasa Inggris** + label tampilan **bahasa Indonesia**; rilis memakai nama umum part di lapangan | §51, §53 |
| Git + GitHub (repo publik + GitHub Pages untuk preview online `https://fragjoe.github.io/Simulator/`) | §53, §63 |
| Merek/model asli boleh disebut sebagai referensi simulasi | §52 |
| Preset = patokan referensi asli; generator variasi boleh, dalam batas yang pernah teramati (pakai seed) | §52 |
| Label tampilan dan parameter boleh disimpan dari preview; ID kode tidak | §51 |
| Label asal setiap fakta/bentuk/ukuran: 📷 gambar, 📐 standar/datasheet, 👤 pengalaman user, ❓ asumsi | §45, §50 |
| Gaya low-poly **tidak** dipakai (hanya uji coba user di LLM lain) | §46 |
| Konvensi arah kapal: `+X` haluan, `-X` buritan, `-Z` kiri (dermaga), `+Z` kanan (laut), `+Y` atas | §60 |

## 4. Keputusan yang belum diambil / menunggu langkah

- **Mesin render:** arah realistis **WebGPU + TSL** (partikel curah butuh compute shader, dunia besar, shader lingkungan). **Status sementara (uji coba Windows + RTX menyusul):** spike awal di Mac (Apple M3, Three.js 0.187 `WebGPURenderer`) **lulus fungsional** (5 aset + Galeri, headless PNG, fallback WebGL2 jalan 0 error/warning), tetapi **tabel performa tidak valid** (`gl.finish()` vs `onSubmittedWorkDone()` tidak sebanding, draw call tidak di-reset, angka "tanpa jeda" tidak ada di `out/spike/report.json`, 20 frame terlalu sedikit) dan demo 10k partikel hanya gerak sederhana/sinus, bukan simulasi curah. Uji ulang performa di **PC Windows + RTX** dengan skrip ukur yang diperbaiki dicatat sebagai **uji coba menyusul** (dilewati dulu agar proyek bisa lanjut ke Tahap B). **Viewer utama belum dimigrasikan.** Jangan menulis GLSL sendiri. (§49–50, §56)
- Pengecualian pelat tipis untuk bevel (standar bevel per material `BEVEL_PRESET` sudah diterapkan di `helpers.js`, §31–32, §66).
- Default `dindingPuncak` pemecah ombak (kemungkinan mati, sesuai pengalaman user). (§43)

## 5. Kondisi kode sekarang

```
index.html                       viewer (importmap Three.js 0.160 WebGL, lil-gui, ikon Tabler, font Inter)
serve.py                         server lokal tanpa cache + live reload (python serve.py 5173)
src/viewer/                      viewer.js (environment pelabuhan outdoor, GTAO default mati, player Animation, sakelar water di Tampilan, tombol default/.PNG), qc.js (klik bagian asli via mergedParts, klik ulang tembus lapis + tombol 1/N, hover intip 3D), ui.css (responsif HP, slide on/off switch, slider UI bertombol, tooltip anti-macet)
src/core/                        materials.js (tekstur prosedural deterministik: cat, pelat las, baja, karet, kisi grating, beton), helpers.js (BEVEL, BEVEL_PRESET, rbox, lathe, tube, pipeBetween, ibeam, gussetPlate, applyBoxUV, extrude terkompensasi, mergeStaticByMaterial ber-peta bagian mergedParts, …), asset.js, anim.js, rng.js
src/komponen/                    ladder.js, fasteners.js, sea.js, bulk-cargo.js
src/dunia/, src/adegan/          kerangka folder (kosong, siap diisi)
src/assets/muatan/container/     index.js, doors.js (C)
src/assets/tambat/bollard/       index.js (B)
src/assets/tambat/fender/        index.js (F)
src/assets/infrastruktur/quay/   index.js (D)
src/assets/infrastruktur/breakwater/  index.js, armour.js (P)
src/assets/alat/eco-hopper/      index.js, undercarriage.js, mechanisms.js (H)
src/assets/kapal/bulk-carrier/   index.js, hull.js, hatches.js, superstructure.js, deck-crane.js (K)
tools/spike/                     webgpu.html, webgpu.js, run-spike.mjs (spike sementara)
tools/qc/                        qc-playwright.mjs (QC penuh + pairwise via Playwright), qc-eco-hopper.mjs, qc-bulk-carrier.mjs
tools/render/                    kerangka folder (kosong)
profil/                          profil-proyek.md
skills/inti/_bersama/            peta-skill.md, label-asal.md, aturan-anti-slop.md, konvensi-penamaan.md, anggaran-performa.md, daftar-cek-qc.md
skills/inti/<skill>/SKILL.md     pencatat-referensi, spesifikasi-aset, bangun-aset, qc-anti-slop (dibekukan pasca Eco-Hopper)
pengetahuan/                     lingkup.md, model-domain.md, taksonomi.md, domain/curah-kering.md
referensi/                       katalog.md
spek/                            TEMPLAT-SPEK.md
catatan/                         HISTORI.md, TEMUAN-blender-skills.md, temuan.md
```

**Kode QC:** user mengirim kode singkat hasil tombol salin, misalnya `C:pintuKanan › batangPengunci` atau `P:jalanPuncak`. Huruf depan = kode aset; sisanya = nama bagian (ID di kode). Kerjakan **hanya** yang disebut.

## 6. Masalah yang diketahui (belum diperbaiki)

| Aset / bagian | Masalah | Rujukan |
|---|---|---|
| Container: pintu | Pivot engsel di dalam tiang sudut; batang pengunci berputar ke arah salah; camKeeper melayang 6 cm; pintu menembus dinding samping dari ±220° | §17 |
| Bollard: tali | `taliTambat` tidak tersambung ke `mataTali` (titik awal tali angka tetap); panjang tali tidak dijaga (Bezier) | §21, §28 |
| Fender: rantai | `sag` tetap, belum catenary | §21 |
| Pemecah ombak | Celah `jalanPuncak` ↔ `jalanKepala` (bevel beda, silinder setengah terbuka); asumsi jalan/dinding/kepala belum ditandai di kode | §43–44 |
| Container: dinding | Dinding corrugated tanpa bevel (pengecualian belum tertulis) | §31 |
| Viewer | Pose/fase/kamera belum diingat setelah reload; parameter dari preview belum bisa disimpan ke file | §51 |

## 7. Urutan langkah berikutnya (disetujui sebagai rencana, tiap langkah tetap menunggu instruksi user)

**Tahap A: fondasi kerja**
1. ✅ Folder proyek + git + GitHub privat (`Simulator`).
2. ⏭️ Uji coba WebGPU + TSL (spike) → fungsional lulus sementara di Mac; uji performa di **PC Windows + RTX** dengan skrip ukur yang diperbaiki dicatat sebagai **uji coba menyusul** (§56). Viewer utama tetap WebGL dulu.

**Tahap B: struktur proyek** (§50–51)
3. ✅ Susun ulang folder (selesai: kerangka folder dibuat, viewer dipindah ke `src/viewer/`, aset ke `src/assets/<kategori>/<aset>/index.js`, catatan ke `catatan/`, spike ke `tools/spike/`):
   ```
   profil/profil-proyek.md     gaya, skala, mesin, konvensi arah, anggaran performa
   skills/inti/, skills/domain/maritim/
   pengetahuan/                lingkup.md, domain/, model-domain.md, taksonomi.md
   referensi/                  katalog.md (kartu REF), <aset>/
   spek/<aset>.md              lembar spesifikasi berlabel
   src/core, src/komponen, src/assets/<kategori>/<aset>/, src/dunia, src/adegan, src/viewer
   tools/qc, tools/render
   out/qc, out/render, out/web (hasil, bisa dibuat ulang)
   catatan/                    HISTORI.md, keputusan.md, temuan.md
   ```
4. ✅ Rapikan kode: perbaiki `extrude` (kompensasi bevel XY+Z), pisahkan `rng.js`, ekstrak komponen pakai ulang (`sea.js`, `ladder.js`, `fasteners.js`), tambah dukungan label Indonesia + Preset di viewer/QC, konversi 5 aset lama ke ID Inggris + label Indonesia + Kartu Aset + Preset, pecah `container/doors.js` dan `breakwater/armour.js`. (§60)
5. ✅ Dokumen aturan: profil proyek, peta skill (`T1–T2`), aturan anti-slop ber-ID, label asal, penamaan, anggaran performa, daftar cek QC (`T4–T5`), katalog referensi (`T3`), templat spek, dan kotak temuan selesai dibuat. (`T6–T7` ditunda sampai dibutuhkan.) (§57–58)

**Tahap C: curah kering**
6. ✅ Lingkup & riset domain curah kering biji-bijian (sumber berlabel) → `pengetahuan/lingkup.md`, `pengetahuan/domain/curah-kering.md`. (§59)
7. ✅ Model domain & taksonomi: 4 zona dermaga biji-bijian, daftar *socket* bertipe, alur bongkar/muat/hujan, dan pohon taksonomi + model acuan pabrikan (`📐`) → `pengetahuan/model-domain.md`, `pengetahuan/taksonomi.md`. (§61)
8. ✅ Aset pertama lewat alur lengkap (**`H` Eco-Hopper**, acuan SAMSON EH 7.5): revisi 2–3 selesai dan disetujui user; **revisi 4 (paket realisme industri bersih)** selesai — mengubah rangka portal ke profil baja H/I-beam + *gusset* & *web stiffener*, ban/roda rel *lathe* + garpu lengkung, daun katup *clamshell* lengkung, kipas *baghouse* bentuk keong, pagar pipa bulat, lantai kisi baja (`M.grating`), atap miring + seal karet kabin, visor lampu truk, standar `BEVEL_PRESET` per material, tekstur prosedural halus (`materials.js`), serta environment pelabuhan outdoor + bayangan sudut GTAO di `viewer.js`. **QC Playwright lulus 100% di 6 konfigurasi** (`40,3k–49,8k` segitiga, `72–97` mesh, `0` error/tembus/melayang, regresi Kapal Curah lulus 100%). **Menunggu QC visual user di viewer.** (§62–63, §66)
9. 🔄 Aset kedua lewat alur lengkap (**`K` Kapal Curah Kering**, acuan Kamsarmax/Panamax 82k DWT + preset Ultramax/Supramax 63k & Handysize 38k): revisi visual (§65), bevel & profil asli (§67), arsitektur suprastruktur & anti-bentrok (§68–69), palka oktagonal (`REF-006` 📷) + Panamax 6T *chamfered* (§70), revisi QC putaran 1 (§72), revisi QC putaran 2 + strategi curah `R-BULK-01` & `bulk-cargo.js` (§73), revisi haluan & lambung terpadu MV MEDI SYDNEY (`REF-007` 📷, §74), serta **revisi QC putaran 3 pada `mainDeck`, `deckPipeLine`, `anchorWindlass`, & detail dek *forecastle* (§75)** selesai — `mainDeck` dipotong tepat di belakang `forecastleBreakwater` dengan inset sisi bawah (`mainDeckCleanOk: true`, 0 tembus haluan), `deckPipeLine` dipindah ke koridor aman antara coaming & kaki rel Palka #1 sebagai rak pipa ganda berpenopang `deckPipeSupport` (`deckPipeCleanOk: true`, 0 melayang/tembus rel/keluar lambung), `anchorWindlass` dibangun ulang sebagai 2 unit *combined windlass-winch* (3 rangka samping, 2 drum gulungan tali merah-cokelat ber-flens, *gypsy wheel*, `anchorChain` → `chainStopper` → *spurling pipe*, *warping head*, roda rem), tangga haluan dipisah sebagai `forecastleStair` berpegangan + pagar belakang `forecastleRearRail`, plus `forecastleBulwarkChock`, *bulwark brackets*, `bosunStoreHatch`, serta `foremast` ber-3 kabel *stays*, klakson *tyfon*, & pagar platform. **QC Playwright (`tools/qc/qc-bulk-carrier.mjs`) lulus 100% di 4 konfigurasi** (`0` error/404, **`103,3k–117,6k` segitiga** / batas `120k`, `103–150` mesh / batas `150`, seluruh 27 cek `true`). **Menunggu QC visual user di viewer.** (§65, §67–70, §72–75)
   Aset *flow* selanjutnya: tongkang (`K`/terpisah), *grab crane* (`G`), *ship unloader* (`U`), *shiploader* (`L`), *conveyor* tertutup (`V`), *bucket elevator* (`E`), silo/gudang tertutup (`S`), truk curah (`T`), jembatan timbang (`W`).

**Skill inti alur aset** (`pencatat-referensi`, `spesifikasi-aset`, `bangun-aset`, `qc-anti-slop`) sudah dibekukan setelah retro Eco-Hopper (`mergeStaticByMaterial` dipindah ke `helpers.js`, aturan `R-MATE-02` & `R-COLL-02` diresmikan). (§64)

## 8. Prinsip inti yang sudah dipelajari (ringkas)

- **Gerak digerakkan angka:** joint + waktu `t`; skenario hanya mengubah angka. Render video offline frame demi frame, harus deterministik (seed, tanpa `Date.now`). (§24, §26)
- **Satu sumber kebenaran:** ukuran utama di satu tempat; yang lain dihitung darinya. (§18)
- **Beban = segitiga + draw call:** LOD, merge, instancing; anggaran performa per aset. (§13, §49)
- **Kinematic first:** rancang engsel dan batas gerak dulu, bentuk belakangan; uji pose min/tengah/maks. (§18)
- **Mate/constraint + tectonics:** posisi dirujuk ke permukaan bagian lain; setiap bagian punya penopang yang terlihat (mounting, bracket, base plate). (§18, §33)
- **Articulation:** bukaan berlapis (reveal, frame, sill); yang memang datar (cat, marka, kode) tetap datar. (§34)
- **Bevel hanya di tepi terlihat;** bevel per material (baja kecil, besi cor sedang, karet besar). (§31–32, §44)
- **Anti-tembus:** batas desain (gratis) → cek QC (gratis) → tabrakan terarah dengan collider sederhana (murah). Physics engine hanya untuk adegan "liar", hasilnya di-bake. Curah = partikel + heightfield + angle of repose. (§22–25)
- **Generator:** aturan + parameter + seed. (§42)
- **Alur anti-slop:** referensi → lembar spesifikasi berlabel → user periksa → bangun (asumsi ditandai) → cek otomatis + cek visual dari sudut foto. (§45)
- **Parameter** hanya jika: varian nyata, terlihat beda di referensi, atau dibutuhkan skenario; selain itu konstanta. Joint = berubah saat animasi; turunan = dihitung. (§49)
- **Hemat token:** sesi baru per aset/topik besar; perintah tegas; gabung revisi kecil; verifikasi lewat teks, bukan screenshot. Model kuat untuk mekanisme/aset kompleks, model ringan untuk catatan/merapikan. (§29)
