# KONTEKS PROYEK (ringkasan untuk agen AI)

> Baca file ini di awal setiap sesi, bersama `AGENTS.md`.
> `catatan`/arsip lengkap ada di `catatan/HISTORI.md` (±1.800 baris). **Jangan dibaca penuh**: buka bagian yang dirujuk saja (nomor bagian ditulis "§N").
> Perbarui file ini setiap selesai satu langkah kerja. Terakhir diperbarui: 10 Desember 2026.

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
- Mengumpulkan istilah untuk skill nanti (glosarium di `catatan/glosarium.md`).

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
| Aturan urutan susun & bangun komponen per kategori (`R-ORDER-01`) di `TEMPLAT-SPEK.md` §4, tetap dengan **1× persetujuan di spek** lalu bangun tuntas tanpa jeda konfirmasi per bagian | §84 |
| Temuan `V` titik terendah `Box3` semu dipromosikan: `mergeStaticUpright` + cek `cek-box3.mjs` lintas aset (`R-SCALE-01`, `R-PERF-01`) | §92 |
| Anggaran segitiga di `anggaran-performa.md` dilonggarkan (`R-SMOOTH-01` didahulukan agar lengkung mulus tidak kotak); paket aturan bentuk referensi (`R-PROP-01`, `R-FORM-02`, `R-SURF-01`, `R-MESH-01`, `R-LOOK-01`) + 2 temuan `Baru` dipromosikan | §86 |

## 4. Keputusan yang belum diambil / menunggu langkah

- **Mesin render:** arah realistis **WebGPU + TSL** (compute shader partikel curah, dunia besar).
  - *Status spike Mac (Apple M3, Three.js 0.187):* fungsional lulus (5 aset + Galeri, 0 error), tetapi benchmark performa belum valid & demo partikel masih sinus. Uji ulang di **PC Windows + RTX** menyusul; **viewer utama tetap WebGL** dulu & dilarang menulis GLSL sendiri. (§49–50, §56)

## 5. Kondisi kode sekarang

```
index.html                       viewer (importmap Three.js 0.160 WebGL, lil-gui, ikon Tabler, font Inter)
serve.py                         server lokal tanpa cache + live reload + POST /__save-presets (python serve.py 5173)
src/viewer/                      viewer.js (environment outdoor, GTAO, Animation player, preset JSON/localStorage), qc.js (klik via mergedParts, tembus lapis 1/N, hover 3D, V/Shift+V), editor.js (Mode Edit: koreksi bagian tanpa merge → Salin prompt untuk AI, §93), ui.css
src/core/                        materials.js (tekstur prosedural deterministik: cat, pelat las, baja, karet, kisi grating, beton), helpers.js (BEVEL, BEVEL_PRESET, rbox, lathe, tube, pipeBetween, ibeam, gussetPlate, applyBoxUV, extrude terkompensasi, mergeStaticByMaterial ber-peta bagian mergedParts, mergeStaticUpright untuk grup miring, …), asset.js, anim.js, rng.js
src/komponen/                    ladder.js, fasteners.js, sea.js, bulk-cargo.js, catenary.js
src/dunia/, src/adegan/          kerangka folder (kosong, siap diisi)
src/assets/custom-presets.json   preset kustom yang disimpan user dari Viewer
src/assets/muatan/container/     index.js, doors.js (C)
src/assets/tambat/bollard/, tambat/fender/  index.js (B, F)
src/assets/infrastruktur/quay/   index.js (D)
src/assets/infrastruktur/breakwater/  index.js, armour.js (P)
src/assets/infrastruktur/weighbridge/ index.js, deck.js, approach.js, control.js (W)
src/assets/alat/eco-hopper/      index.js, undercarriage.js, mechanisms.js (H)
src/assets/alat/grab-crane/      index.js, undercarriage.js, boom.js, attachments.js (G)
src/assets/kendaraan/bulk-truck/ index.js, cab.js, tipper.js, hopper-trailer.js (T)
src/assets/kapal/bulk-carrier/   index.js, hull.js, hatches.js, superstructure.js, deck-crane.js (K)
src/assets/kapal/barge/ (N), kapal/tugboat/ (A)  index.js, hull.js, deck.js + cargo.js (N) / house.js (A)
src/assets/angkut/enclosed-conveyor/ index.js, trestle.js, housing.js, mechanisms.js (V)
src/assets/angkut/bucket-elevator/   index.js, tower.js, casing.js, mechanisms.js (E)
src/assets/alat/ship-unloader/   index.js, gantry.js, turret.js, boom.js, intake.js, parts.js (U)
src/assets/alat/shiploader/      index.js, kit.js, portal.js, boom.js, chute.js, feed.js (L)
src/assets/simpan/grain-silo/    index.js, flat-silo.js, hopper-silo.js, warehouse.js (S)
tools/spike/                     webgpu.html, webgpu.js, run-spike.mjs (spike sementara)
tools/qc/                        qc-playwright.mjs, qc-batch-awal.mjs, qc-eco-hopper.mjs, qc-grab-crane.mjs, qc-bulk-truck.mjs, qc-bulk-carrier.mjs, qc-enclosed-conveyor.mjs, qc-grain-silo.mjs, qc-bucket-elevator.mjs, qc-ship-unloader.mjs, qc-barge.mjs, qc-shiploader.mjs, qc-tugboat.mjs, cek-faceting.mjs, cek-box3.mjs, cek-dokumen.mjs
tools/render/                    kerangka folder (kosong)
profil/                          profil-proyek.md
skills/inti/_bersama/            peta-skill.md, label-asal.md, aturan-anti-slop.md, konvensi-penamaan.md, anggaran-performa.md, daftar-cek-qc.md
skills/inti/<skill>/SKILL.md     pencatat-referensi, spesifikasi-aset, bangun-aset, qc-anti-slop (stabil, disinkronkan saat ada aturan baru)
pengetahuan/                     lingkup.md, model-domain.md, taksonomi.md, domain/curah-kering.md
referensi/                       katalog.md (templat + indeks), kartu/*.md (kartu REF per aset)
spek/                            TEMPLAT-SPEK.md
catatan/                         HISTORI.md, glosarium.md, TEMUAN-blender-skills.md, temuan.md
```

**Kode QC:** user mengirim kode singkat hasil tombol salin, misalnya `C:rightDoor › lockRod` atau `P:crestRoad`. Huruf depan = kode aset; sisanya = nama bagian (ID di kode). Kerjakan **hanya** yang disebut.

## 6. Masalah yang diketahui (belum diperbaiki)

*Seluruh utang revisi aset lama (`C`, `B`, `F`, `P`) dan simpan preset Viewer sudah selesai diperbaiki dan lulus 100% audit otomatis Playwright (`tools/qc/qc-batch-awal.mjs`, §81); menunggu QC visual user di viewer.*

## 7. Urutan langkah berikutnya (disetujui sebagai rencana, tiap langkah tetap menunggu instruksi user)

**Tahap A: fondasi kerja**
1. ✅ Folder proyek + git + GitHub privat (`Simulator`).
2. ⏭️ Uji coba WebGPU + TSL (spike) → fungsional lulus sementara di Mac; uji performa di **PC Windows + RTX** dengan skrip ukur yang diperbaiki dicatat sebagai **uji coba menyusul** (§56). Viewer utama tetap WebGL dulu.

**Tahap B: struktur proyek** (§50–51, §57–60)
3. ✅ Susun ulang folder ke arsitektur modular (`src/core, src/komponen, src/assets/<kategori>/<aset>/, src/dunia, src/adegan, src/viewer, tools/qc, profil, skills, pengetahuan, referensi, spek, catatan`, lihat peta §5).
4. ✅ Rapikan kode (kompensasi `extrude`, `rng.js`, komponen `sea/ladder/fasteners`, label Indonesia + Preset, konversi 5 aset lama) & dokumen aturan anti-slop (`R-*`), anggaran performa, daftar cek QC, katalog referensi, & `temuan.md`. (§57–60)

**Tahap C: curah kering**
6. ✅ Lingkup & riset domain curah kering biji-bijian (sumber berlabel) → `pengetahuan/lingkup.md`, `pengetahuan/domain/curah-kering.md`. (§59)
7. ✅ Model domain & taksonomi: 4 zona dermaga biji-bijian, daftar *socket* bertipe, alur bongkar/muat/hujan, dan pohon taksonomi + model acuan pabrikan (`📐`) → `pengetahuan/model-domain.md`, `pengetahuan/taksonomi.md`. (§61)
8. ✅ **`H` Eco-Hopper** (SAMSON EH 7.5): selesai 4 revisi + `R-SMOOTH-01`. QC Playwright 5 konfigurasi + `cek-faceting` (`0` Major) lulus 100% (`43,8k–61,1k` tris, `72–97` mesh). **Menunggu QC visual user.** (§62–63, §66, §88)
9. 🔄 **`K` Kapal Curah Kering** (Panamax 82k, Supramax 63k, Handysize 38k): selesai putaran 10 + `R-SMOOTH-01` + `mooringChock` bersih. Audit Playwright 4 konfigurasi & `cek-faceting` (`0` Major) lulus 100% (`203,2k–219,7k` tris, `119–149` mesh). **Menunggu QC visual user.** (§65–80, §88)
10. ✅ **`G` Grab Crane Pelabuhan (MHC)** (LHM 550 & LHM 420): modular 4 file + `R-SMOOTH-01`. QC Playwright 5 konfigurasi & `cek-faceting` (`0` Major) lulus 100% (`115,9k–127,9k` tris, `115–136` mesh). **Menunggu QC visual user.** (§82, §88)
11. ✅ **`T` Truk Curah Biji-Bijian** (Tipper 6×4 & Hopper Trailer 40 ft): modular 4 file + `R-SMOOTH-01`. QC Playwright 4 preset & `cek-faceting` (`0` Major) lulus 100% (`42,9k–62,1k` tris, `55–60` mesh). Trailer mengangguk di fifth wheel + bogie tandem: semua ban menapak di ramp `W` (§98). **Menunggu QC visual user.** (§83, §88, §98)
12. ✅ **`V` Conveyor Tertutup** (Sabuk Hi Roller/Bruks & Rantai Bühler/Tramco): modular 4 file, 3 susunan (`apron` `1,20 m`, `inclined 15°`, `gallery 6,4 m`), kaca intip multi-titik & pintu inspeksi + 5 perbaikan forensik. QC Playwright 6 konfigurasi & `cek-faceting` (`0` Major, `0` Minor) lulus 100% (`38,6k–63,5k` tris, `60–76` mesh); gabungan miring kini via `mergeStaticUpright` (§92). **Menunggu QC visual user.** (§89, §92)
13. ✅ **`S` Silo & Gudang Biji-Bijian** (GSI 40-Series Flat-Bottom, GSI/CESCO Hopper Drive-Through, & Gudang Datar): modular 4 file + mode `cutaway` edukasi + 2 putaran revisi QC visual user. QC Playwright 6 konfigurasi & `cek-faceting` (`0` Major, `0` Minor) lulus 100% (`16,9k–56,4k` tris, `11–47` mesh). **Menunggu QC visual user.** (§90)
14. ✅ **`E` Bucket Elevator** (Bühler RGEL / AGI Sweet / Chief Agri `18 / 24 / 30 m`, NFPA 61): modular 4 file (`bootIn 1,20 m`, kaki kembar kaca intip fisik, ember isi biji bergerak, *Y-diverter* 2 arah/tunggal, menara H-beam + tangga berkurung). QC Playwright 5 konfigurasi & `cek-faceting` (`0` Major, `0` Minor) lulus 100% (`71,1k–117,7k` tris, `65–72` mesh). **Menunggu QC visual user.** (§91)
15. ✅ **`U` Ship Unloader** (Vigan NIV 600 pneumatis / Bühler Portalink rantai / Siwertell sekrup; gauge `12 m` & `30,48 m`): modular 6 file, jangkauan palka `K` 3 kelas (kosong & penuh) terbukti 100%, interlock kick-in `35°`. QC Playwright 6 konfigurasi, `cek-faceting` & `cek-box3` lulus 100% (`64,3k–71,9k` tris, `96–100` mesh). **Menunggu QC visual user.** (§94)
    ✅ **`N` Tongkang Curah** (deck barge 270 / 300 / 330 ft, aset terpisah dari `K`): modular 4 file, lambung chine 45° + rake + twin skeg, dinding muatan 4 sisi bertiang H-beam, terpal biasa opsional (`tarpCover`), sarat dari berat biji nyata. QC Playwright 4 preset + 27 kombinasi, `cek-faceting` & `cek-box3` lulus 100% (`97,4k–115,2k` tris (≤ 120k saat terpal setengah tergulung), `42` mesh). **Menunggu QC visual user.** (§95)
16. ✅ **`W` Jembatan Timbang** (Rice Lake SURVIVOR OTR / Mettler VTS101, above-ground): modular 4 file, default dek beton `18,3 m` + variasi dek baja `24,4 m`, ramp 5 % kedua ujung, pos operator/layar angka/lampu/palang/terminal, truk contoh `T` di atas dek. QC Playwright 4 preset, `cek-faceting` (W `0`/`0`) & `cek-box3` lulus 100% (`28,3k–45,8k` tris, `23–55` mesh tanpa truk). **Menunggu QC visual user.** (§96)
17. ✅ **`L` Shiploader** (NEUERO Grain Loader 800 TPH / Bühler Portaload 1.400 TPH): modular 6 file, rel gauge `12 m`, boom tertutup luffing hidrolik, chute teleskopik anti-debu, tripper + conveyor penghubung `18°`, 5 skema warna. QC Playwright 5 preset, `cek-faceting` & `cek-box3` lulus 100% (`54,0k–96,4k` tris, `83–103` mesh). **Menunggu QC visual user.** (§97)
18. ✅ **`A` Kapal Tunda** (tug penarik tongkang 1.200 / 2.000 / 3.200 HP, acuan Cavalo Marinho 18 & Karya Pacific 2232, tipe towing): modular 4 file, kait tunda di busur rel + winch + 2 pelengkung tali, tali tunda terulur (joint) ke arah `N.towPoint`, Kort nozzle di kelas 3.200 HP, 5 skema warna. QC Playwright 5 preset, `cek-faceting` (`0` Major) & `cek-box3` lulus 100% (`112,5k–124,0k` tris, `81–86` mesh). **Menunggu QC visual user.** (§100)

**Alat bantu QC:** 🔄 **Mode Edit Viewer** (§93): langkah 1 (tombol View/Edit, pohon bagian, gizmo, tarik sisi, panel angka, batal/ulang, Salin prompt) & langkah 3 (pengaman melayang/tembus) selesai & lulus uji headless; berikutnya versi 2 (manusia patokan, overlay foto, sapu joint, ukur jarak). **Menunggu QC visual user.**

**Skill inti alur aset** (`pencatat-referensi`, `spesifikasi-aset`, `bangun-aset`, `qc-anti-slop`) sudah stabil pasca Eco-Hopper dan disinkronkan saat ada aturan baru yang dipromosikan dari `catatan/temuan.md` (terakhir perluasan `R-COLL-02`, `R-SCALE-01`, `R-BULK-01` dari temuan `U`/`N`, §99). (§64, §84–86, §99)

## 8. Prinsip inti yang sudah dipelajari (ringkas)

- **Gerak digerakkan angka:** joint + waktu `t`; skenario hanya mengubah angka. Render video offline frame demi frame, harus deterministik (seed, tanpa `Date.now`). (§24, §26)
- **Satu sumber kebenaran:** ukuran utama di satu tempat; yang lain dihitung darinya. (§18)
- **Beban = segitiga + draw call:** LOD, merge, instancing; kehalusan lengkung (`R-SMOOTH-01`) didahulukan di atas penghematan segitiga paksa (`anggaran-performa.md` dilonggarkan). (§13, §49, §86)
- **Kinematic first:** rancang engsel dan batas gerak dulu, bentuk belakangan; uji pose min/tengah/maks. (§18)
- **Mate/constraint + tectonics:** posisi dirujuk ke permukaan bagian lain; setiap bagian punya penopang yang terlihat (mounting, bracket, base plate). (§18, §33)
- **Articulation:** bukaan berlapis (reveal, frame, sill); yang memang datar (cat, marka, kode) tetap datar. (§34)
- **Bevel hanya di tepi terlihat;** bevel per material (baja kecil, besi cor sedang, karet besar). (§31–32, §44)
- **Anti-tembus:** batas desain (gratis) → cek QC (gratis) → tabrakan terarah dengan collider sederhana (murah). Physics engine hanya untuk adegan "liar", hasilnya di-bake. Curah = partikel + heightfield + angle of repose. (§22–25)
- **Generator:** aturan + parameter + seed. (§42)
- **Alur anti-slop:** referensi → lembar spesifikasi berlabel (susunan berurut per kategori `R-ORDER-01`) → user periksa **1×** → bangun tuntas berurut (asumsi ditandai) → cek otomatis + cek visual dari sudut foto. (§45, §84)
- **Parameter** hanya jika: varian nyata, terlihat beda di referensi, atau dibutuhkan skenario; selain itu konstanta. Joint = berubah saat animasi; turunan = dihitung. (§49)
- **Hemat token:** sesi baru per aset/topik besar; perintah tegas; gabung revisi kecil; verifikasi lewat teks, bukan screenshot. Model kuat untuk mekanisme/aset kompleks, model ringan untuk catatan/merapikan. (§29)
