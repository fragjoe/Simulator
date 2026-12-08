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

## 5. Kondisi kode sekarang

```
index.html                       viewer (importmap Three.js 0.160 WebGL, lil-gui, ikon Tabler, font Inter)
serve.py                         server lokal tanpa cache + live reload + POST /__save-presets (python serve.py 5173)
src/viewer/                      viewer.js (environment pelabuhan outdoor, GTAO default mati, player Animation, sakelar water di Tampilan, tombol default/.PNG, simpan/hapus preset ke src/assets/custom-presets.json dengan fallback unduh JSON, simpan/pulihkan sesi terakhir lewat localStorage), qc.js (klik bagian asli via mergedParts, klik ulang tembus lapis + tombol 1/N, hover intip 3D, sembunyikan/tampilkan sementara dengan V / Shift+V tanpa disimpan saat reload), ui.css (responsif HP, slide on/off switch, slider UI bertombol, tooltip anti-macet)
src/core/                        materials.js (tekstur prosedural deterministik: cat, pelat las, baja, karet, kisi grating, beton), helpers.js (BEVEL, BEVEL_PRESET, rbox, lathe, tube, pipeBetween, ibeam, gussetPlate, applyBoxUV, extrude terkompensasi, mergeStaticByMaterial ber-peta bagian mergedParts, …), asset.js, anim.js, rng.js
src/komponen/                    ladder.js, fasteners.js, sea.js, bulk-cargo.js, catenary.js
src/dunia/, src/adegan/          kerangka folder (kosong, siap diisi)
src/assets/custom-presets.json   preset kustom yang disimpan user dari Viewer
src/assets/muatan/container/     index.js, doors.js (C)
src/assets/tambat/bollard/       index.js (B)
src/assets/tambat/fender/        index.js (F)
src/assets/infrastruktur/quay/   index.js (D)
src/assets/infrastruktur/breakwater/  index.js, armour.js (P)
src/assets/alat/eco-hopper/      index.js, undercarriage.js, mechanisms.js (H)
src/assets/alat/grab-crane/      index.js, undercarriage.js, boom.js, attachments.js (G)
src/assets/kendaraan/bulk-truck/ index.js, cab.js, tipper.js, hopper-trailer.js (T)
src/assets/kapal/bulk-carrier/   index.js, hull.js, hatches.js, superstructure.js, deck-crane.js (K)
tools/spike/                     webgpu.html, webgpu.js, run-spike.mjs (spike sementara)
tools/qc/                        qc-playwright.mjs (QC penuh + pairwise via Playwright), qc-batch-awal.mjs (QC C/B/F/P/D + simpan preset Viewer), qc-eco-hopper.mjs, qc-grab-crane.mjs, qc-bulk-truck.mjs, qc-bulk-carrier.mjs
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

*Seluruh utang revisi aset lama (`C`, `B`, `F`, `P`) dan simpan preset Viewer sudah selesai diperbaiki dan lulus 100% audit otomatis Playwright (`tools/qc/qc-batch-awal.mjs`, §81); menunggu QC visual user di viewer.*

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
9. 🔄 Aset kedua lewat alur lengkap (**`K` Kapal Curah Kering**, acuan Kamsarmax/Panamax 82k DWT + preset Ultramax/Supramax 63k & Handysize 38k): revisi visual (§65), bevel & profil asli (§67), arsitektur suprastruktur & anti-bentrok (§68–69), palka oktagonal (`REF-006` 📷) + revisi QC putaran 1–7 (§70, §72–79: pagar & tangga tiap dek, lampu, anti-clipping air `R-WATER-01`, klem tutup palka, strategi curah `R-BULK-01` + `bulk-cargo.js` + `showCargo` on/off & kontrol per palka, haluan & lambung MV MEDI SYDNEY `REF-007` 📷, pagar pipa dek sewarna lambung, `bowDraftMark` melengkung, `forecastleHull` 2 sisi, `anchorPocket` searah, `weathertightDoor` rapat, jendela kabin kompak sejajar vertikal, *Panama chock* oval haluan, & dek Panamax `REF-008` 📷 merah bata + jalur hijau-kuning + pipa merah pemadam + marka helipad Palka #4), serta **revisi QC putaran 8 (§80)** selesai — mengembalikan koridor dek samping bertingkat + tangga lurus beraturan sambil menarik mundur ujung depan pelat koridor `55 cm` di belakang muka depan (`flushFrontOk: true`, 0 sisa `accommodationDeckCap` di muka depan), menggeser & menyesuaikan radius `propeller` terhadap `hullPoint` buritan (`propellerClearOk: true`, 0 tabrak `hullAntifouling`), menambah **pagar pipa melintang di dek paling belakang** bercelah `±2,35 m` untuk jalur luncur sekoci *free-fall*, merapikan `engineVentTrunk` duduk di atas `aftCasingDeck` (`rearClearanceOk: true`), memperdetail `liferaftCanister` (kapsul kubah *lathe* + 2 sabuk + strip oranye + cradle & HRU), `deckAhuUnit` (skid + louver + kipas + *supply duct* masuk casing + panel), `provisionCrane` (gusset dasar + pintu inspeksi + tangga pedestal + *slew bearing* + boks hidrolik + tuas + silinder 2 tingkat + puli ujung), menyatukan **kaca depan & samping anjungan (*wrap-around* miring 13°)**, memperdetail `navSideLight` (layar COLREGs L `112,5°` + lensa Fresnel + pipa kabel), memindahkan `bridgeWingFloorWindow` rata horizontal di lantai ujung sayap Panamax, serta memperdetail `chainStopper#1` (*roller bow stopper* + *pawl*), `chainStopper#3` (corong *hawsepipe* bertingkat + penutup cuaca), dan `anchorChain` (**deretan mata rantai *stud-link* bergantian 90°**). **revisi QC putaran 9** selesai — membalik UV horizontal `bowDraftMark` sisi *Port* (`-Z`) & mengkalibrasi tinggi meter terhadap lunas `y = 0` (`draftMarkUvOk: true`), melubangi dinding `forecastleBulwark` secara nyata (tembus pandang 0 pelat penambal, 9 lubang *Panama chock* di pagar haluan + socket tali langsung di lubang, `chockHoleOk: true`), meredam warna merah `firePipeLine` (`#9c2622`) serta menyambungkan ujung belakang & depan `firePipeLine`/`deckPipeLine`/`deckPipeDuct` berbelok siku + flens penetrasi langsung ke dinding depan lantai 1 akomodasi & dinding belakang *forecastle* di semua kelas kapal (`pipeConnectedOk: true`), serta memecah `deckCranes` menjadi 4 unit mandiri (`deckCrane_1..4`) lengkap dengan *boom crutch*, tangga akses & platform berpagar, *cable reel*, lampu puncak, tangga boom, pilihan ujung **`Capit curah (Grab)`** (2 rahang berengsel + tie rods) & **`Blok kait (Hook)`**, sub-folder lipat `Crane #1..4` di panel `Joint` (`asset.js` + `viewer.js`), dan siklus demo bongkar halus bertahap tanpa *teleport* (`craneIndividualOk: true`, `craneSmoothDemoOk: true`). **QC Playwright (`tools/qc/qc-bulk-carrier.mjs`) lulus 100% di 4 konfigurasi** (`0` error/404, **`112,6k–118,7k` segitiga** / batas `120k`, `119–146` mesh / batas `150`, seluruh **36 cek `true`**). **revisi QC putaran 10** selesai — engsel lipat tutup palka (`hatchHinge` di `hatches.js`) dipindahkan tepat ke sumbu putar `(0, 0)` dengan kupingan berselang-seling (`0,000 m` lepas), dan 6 perbaikan `deck-crane.js` + `index.js`: pangkal boom membulat + pin engsel `craneBoomPin` (`+0,12 m` bebas dinding rumah crane), kinematika *slider-crank* clamshell grab (kepala atas + balok engsel bawah `craneGrabLowerBeam` bergerak `0,91 m`, panjang 4 *tie rod* konstan `1,429 m`, 2 tali *holding* + 2 tali *closing*), *clearance guard* anti-benturan palka/dek/*crutch* + turun palka demo masuk mulut palka, puli `craneTopSheave` & `craneTipSheave` berputar aktif dengan jalur kabel *luffing* + *hoist* singgung eksak, platform servis diturunkan (`+1,31 m` bersih di bawah rumah putar 360°) + tangga luar ber-sangkar U terbuka (`+0,115 m` di luar pelat platform), serta detail `craneFloodlight` (braket U, rumah miring, tudung, & lensa `craneFloodlightLens`), serta **penyempurnaan sekoci penyelamat & dek peluncur (`superstructure.js` + `hull.js`)**: kapsul sekoci hidrodinamis SOLAS/Norsafe (moncong menukik, menara kemudi *cupola* berkaca, pintu naik belakang, rel luncur bawah, baling-baling *Kort nozzle* + kemudi mini, strip putih SOLAS, pegangan tangan luar), dek peluncur *free-fall* digeser tepat ke bibir *transom* buritan (`+0,48 m` *overhang* sejajar celah pagar `±2,35 m`, `sternFlagstaff` digeser ke `+2,85 m`) dengan 2 rel luncur paralel, rangka kaki bersilang eksak (`0` melayang/`0` tembus), platform & tangga naik awak berpagar, *release hook*, dan *recovery davit* ber-winch + puli + tali *sling*, serta sekoci *davit* sisi duduk rapat di sadel *cradle* dilengkapi puli, tali kawat *falls*, dan boks *winch*, dilanjutkan **lofting 3D mulus `lifeboatHull`** (`100%` normal keluar, volume `+12,45–12,95 m³`, *rub-rail* & strip putih mengikuti lengkung) dan **detail bollard dek `deckBollardPost` + pemasangan di pinggir dek utama** (`16` unit bollard kembar profil *lathe* ber-bibir jamur + tanduk pengunci + pelat pengaku tengah, termasuk `8` unit + *chock* baru sepanjang pinggir dek kiri-kanan di sela antar-palka). serta **penyempurnaan menara rumah crane `craneHouseBody` (MacGregor GLB/Tsuji meruncing 3D)** (skirt belakang *chamfer*, menara atas meruncing 3D, kisi pendingin berlapis, pintu akses samping, platform perawatan puncak gantry berpagar + tangga menara belakang, serta kabin operator berkaca pandang bawah & visor) dan **logika angkut benda butiran pada capit curah** (bibir potong rapat + *spill-guard*, gundukan biji `craneGrabCargo` + aliran tuang `craneGrabPour`, *joint* `craneGrabPayload`/`crane1..4Payload`, API `getGrabDropState`, *socket* bertipe `crane_1..4_drop` `grain_drop`, serta siklus demo sendok → angkut → tuang yang otomatis mengikuti `showCargo` & isi palka, dan **parkir boom horizontal `0°` berpasangan saling menyilang `1↔2` & `3↔4`** pada *cross-deck* pasangan (`z = ±4,10 m`, bebas *forecastle*, gerak 2 tahap angkat-dulu-baru-putar sehingga `0` bentrok seluruh sandaran di 100 langkah demo) serta **jangkau *hoist* hingga `54 m`** sehingga capit dapat mengeruk sampai lantai dasar palka (`tank top` `y = 2,40 m`, `0` tembus dasar lambung). **Audit Three.js Chrome Playwright lulus 100% di 4 konfigurasi** (`114,1k–119,0k` segitiga / batas `120k`, `119–149` mesh / batas `150`, seluruh cek normal, kinematika, logika butiran, & anti-benturan `true`). **Menunggu QC visual user di viewer.** (§65, §67–70, §72–80)
10. ✅ Aset ketiga lewat alur lengkap (**`G` Grab Crane Pelabuhan / Mobile Harbor Crane**, acuan **Liebherr LHM 550 & LHM 420** `REF-013` 📐 + adaptasi rancangan MHC Portacaba 👤): modular 4 file (`undercarriage.js`, `boom.js`, `attachments.js`, `index.js`) bergaya realistis industri bersih — 14–16 bogie ban ganda `lathe` dalam 4 `InstancedMesh` (bebas belok `±45°` & `carousel` tanpa menyenggol `chassisSpine`), 4 lengan *outrigger* X dengan dongkrak hidrolik 2 fase menapak tepat `y = 0` (`13,5×13,5 m` / `12,5×12,5 m`, `0` tabrak saat terlipat), menara 4 sisi meruncing + tangga bersangkar & 5 bordes (`0,000 m` celah) + kabin atas panoramik berkaca lantai bawah, drum *winch* & jalur kabel belakang bebas menara/tangga + puli deflektor belakang, boom kisi `54 m` / `48 m` + 2 silinder hidrolik *luffing* eksak + 4/2 puli puncak & ujung beralur berputar tepat segaris tali jatuh (`0 mm` offset), serta 4 alat ujung cepat-ganti (`Clamshell` 4-tali *slider-crank* `0,0000 m` drift *tie-rod* + tiang pemandu teleskopik selalu bersarang `≥ 0,53 m` + muatan biji curah & aliran tuang `R-BULK-01`, `Ramshorn Hook 144 t`, `Telescopic Spreader 20/40/45 ft`, `Orange Peel 6 cakar`), 10 *joint* + `demo(t)` bongkar halus, dan API `getGrabDropState()`. **QC Playwright (`tools/qc/qc-grab-crane.mjs`, 16 cek termasuk 5 cek forensik) lulus 100% di 5 konfigurasi** (`62,7k–66,7k` segitiga / batas `120k`, `115–136` mesh / batas `150`, `0` error/tabrak/celah). Pelajaran retro dipromosikan ke `temuan.md` & `aturan-anti-slop.md` (`R-KIN-02`, `R-COLL-03`). **Menunggu QC visual user di viewer.** (§82)
11. ✅ Aset keempat lewat alur lengkap (**`T` Truk Curah Biji-Bijian**, acuan **Hino 500 FM 260 JD / Volvo FMX 6×4 Tipper** & **Timpte/Wilson 40 ft Grain Hopper Trailer**, `REF-014` 📐 + adaptasi mekanik bak/silinder/tailgate `site-shared/machines.js` & inspirasi kabin `RedCabTractor` Portacaba 👤): modular 4 file (`cab.js`, `tipper.js`, `hopper-trailer.js`, `index.js`) skala jalan raya asli (`9,32 × 2,5 × 3,38 m` tipper 10 roda & `17,0 × 2,5 × 3,52 m` hopper trailer 18 roda — lega masuk kolong `H` Eco-Hopper `4,5 m` & muat `W` Jembatan Timbang `18–24 m`). Revisi QC visual putaran 2–4 selesai: profil kabin aerodinamis membulat, **pintu depan proporsional (`~1,35 m`) dengan garis pintu kontinu & konsentris eksak mengikuti lengkung roda & pilar A (`createExactDoorOutlineTexture`, inset `14,5 cm` di bidang datar belakang bevel depan `7,5 cm`)**, **kaca utama pintu berbentuk trapesium miring sejajar pilar A (`buildSlopedSideWindow`, kemiringan depan `17,4–17,8 cm`) + kaca samping kedua di belakang pilar B (*quarter glass*)** berbingkai karet 1-bagian utuh (`0` sudut patah) + ceruk interior gelap, tangkai spion menempel rapi di strip pilar A, **2 anak tangga naik pintu dipindah ke depan lengkung roda tepat di bawah pintu** (`0` tabrak ban belok `±35°`), wiper 3-bagian, *sun visor* lengkung ber-4 braket tersembunyi di bawah visor + lampu *clearance* & lampu suar putar atap, palang dudukan lampu belakang penuh (`0` lampu menggantung), spakbor tandem lengkung (`extrude`) + poros kopel (*driveshaft*) + tangki oli hidrolik + braket fisik `0,000 m`, terpal gulung ber-kurva sinus eksak (`+1,44 cm` di atas busur), engsel pintu belakang 2 pin sudut terpisah, serta dudukan clevis ber-pin trunnion bawah & atas pada silinder 4 tingkat. **QC Playwright forensik (`tools/qc/qc-bulk-truck.mjs`) lulus 100% di 4 preset** (`28,8k–39,3k` segitiga / batas `50k`, `55–60` mesh / batas `100`, `0` error/tabrak/celah). **Menunggu QC visual user di viewer.** (§83)
   Aset *flow* selanjutnya: tongkang (`K`/terpisah), *ship unloader* (`U`), *shiploader* (`L`), *conveyor* tertutup (`V`), *bucket elevator* (`E`), silo/gudang tertutup (`S`), jembatan timbang (`W`).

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
