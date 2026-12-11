# Histori Pembelajaran: Simulator Pelabuhan 3D Prosedural (Three.js)

> **Sifat dokumen:** catatan histori obrolan dan proses belajar, urut waktu.
> **Bukan** skill dan **bukan** acuan resmi pembuatan. Dokumen ini menjadi bahan mentah sebelum skill sesungguhnya disusun.
>
> **Tanggal:** 7 Desember 2026
> **Peserta:** User (pemilik proyek, awam 3D) dan Claude (asisten)

---

## Daftar isi

1. [Pembukaan: arah proyek](#1-pembukaan-arah-proyek)
2. [Brainstorm: gambaran besar sistem](#2-brainstorm-gambaran-besar-sistem)
3. [Fokus aset dulu, siap digerakkan](#3-fokus-aset-dulu-siap-digerakkan)
4. [Demo gerak looping di preview](#4-demo-gerak-looping-di-preview)
5. [Pendalaman: 3D dari kode, gaya toy-realistis, bevel](#5-pendalaman-3d-dari-kode-gaya-toy-realistis-bevel)
6. [Keputusan bevel 1 cm dan pembuatan batch pertama](#6-keputusan-bevel-1-cm-dan-pembuatan-batch-pertama)
7. [Teguran: jangan bertindak sendiri](#7-teguran-jangan-bertindak-sendiri)
8. [Alternatif cara kerja QC yang hemat token](#8-alternatif-cara-kerja-qc-yang-hemat-token)
9. [Pembuatan alat QC: klik identifikasi dan sudut kamera](#9-pembuatan-alat-qc-klik-identifikasi-dan-sudut-kamera)
10. [Corrugated dan extrusion](#10-corrugated-dan-extrusion)
11. [WebGL dan lapisan teknologi](#11-webgl-dan-lapisan-teknologi)
12. [Kenapa dinding berbeda dengan rusuk atap/pintu](#12-kenapa-dinding-berbeda-dengan-rusuk-ataupintu)
13. [Mana yang lebih berat: extrusion atau rusuk satu per satu](#13-mana-yang-lebih-berat-extrusion-atau-rusuk-satu-per-satu)
14. [Cara menentukan bagian yang di-extrusion](#14-cara-menentukan-bagian-yang-di-extrusion)
15. [Dari prompt awam ke daftar bagian](#15-dari-prompt-awam-ke-daftar-bagian)
16. [Cara mengurai kapal](#16-cara-mengurai-kapal)
17. [Temuan QC: bagian saling tembus saat bergerak](#17-temuan-qc-bagian-saling-tembus-saat-bergerak)
18. [Metode mencegah cacat sejak awal](#18-metode-mencegah-cacat-sejak-awal)
19. [Apakah uji ini QC? Biaya token](#19-apakah-uji-ini-qc-biaya-token)
20. [Pencatatan](#20-pencatatan)
21. [Tali dan rantai: kendor dan tegang](#21-tali-dan-rantai-kendor-dan-tegang)
22. [Apakah tali akan tembus? Deteksi dan respons tabrakan](#22-apakah-tali-akan-tembus-deteksi-dan-respons-tabrakan)
23. [Pasir curah kering: perlu physics engine?](#23-pasir-curah-kering-perlu-physics-engine)
24. [Game dan simulator: scripted vs simulated](#24-game-dan-simulator-scripted-vs-simulated)
25. [Beban anti-tembus pada puluhan objek](#25-beban-anti-tembus-pada-puluhan-objek)
26. [Preview browser dan render video](#26-preview-browser-dan-render-video)
27. [Pertanyaan berbeda, mekanisme sama](#27-pertanyaan-berbeda-mekanisme-sama)
28. [Sambungan tali dan mata tali; eye splice](#28-sambungan-tali-dan-mata-tali-eye-splice)
29. [Token dan pemilihan model](#29-token-dan-pemilihan-model)
30. [Referensi teknik geometri: bevel, chamfer, fillet, junction](#30-referensi-teknik-geometri-bevel-chamfer-fillet-junction)
31. [Apakah ada masalah pada penentuan bevel?](#31-apakah-ada-masalah-pada-penentuan-bevel)
32. [Bagaimana menentukan bevel: aturan, referensi, atau asumsi?](#32-bagaimana-menentukan-bevel-aturan-referensi-atau-asumsi)
33. [Tectonics: apa yang menahan setiap bagian](#33-tectonics-apa-yang-menahan-setiap-bagian)
34. [Articulation dan depth grammar: lapisan kedalaman](#34-articulation-dan-depth-grammar-lapisan-kedalaman)
35. [Lapisan dari geometry sampai hasil render](#35-lapisan-dari-geometry-sampai-hasil-render)
36. [Alat bantu hemat token: Playwright, CodeGraph, agy-fast](#36-alat-bantu-hemat-token-playwright-codegraph-agy-fast)
37. [Aspal dan marka jalan: tekstur](#37-aspal-dan-marka-jalan-tekstur)
38. [Z-fighting dan permukaan lingkungan berlapis](#38-z-fighting-dan-permukaan-lingkungan-berlapis)
39. [Terrain](#39-terrain)
40. [Pemecah ombak: struktur, bukan terrain](#40-pemecah-ombak-struktur-bukan-terrain)
41. [Membuat aset pemecah ombak (breakwater.js)](#41-membuat-aset-pemecah-ombak-breakwaterjs)
42. [Generator (procedural generation)](#42-generator-procedural-generation)
43. [Asal bentuk: referensi atau kesimpulan?](#43-asal-bentuk-referensi-atau-kesimpulan)
44. [Celah antara jalanPuncak dan jalanKepala](#44-celah-antara-jalanpuncak-dan-jalankepala)
45. [Slop dan alur berbasis referensi](#45-slop-dan-alur-berbasis-referensi)
46. [Temuan dari diskusi dengan LLM lain](#46-temuan-dari-diskusi-dengan-llm-lain)
47. [Mode Dunia: aset → dunia → skenario](#47-mode-dunia-aset--dunia--skenario)
48. [Skill lintas industri](#48-skill-lintas-industri)
49. [Susunan skill modular, WebGPU vs GLSL, anggaran performa, parameter](#49-susunan-skill-modular-webgpu-vs-glsl-anggaran-performa-parameter)
50. [Mesin render dikaji ulang, struktur folder, katalog referensi, realisme, taksonomi](#50-mesin-render-dikaji-ulang-struktur-folder-katalog-referensi-realisme-taksonomi)
51. [Skill yang berkembang, git, kode hemat token, pemakaian ulang, penamaan, simpan dari preview](#51-skill-yang-berkembang-git-kode-hemat-token-pemakaian-ulang-penamaan-simpan-dari-preview)
52. [Graf aset (mekanisme CodeGraph), merek asli, preset + generator variasi](#52-graf-aset-mekanisme-codegraph-merek-asli-preset--generator-variasi)
53. [Jawaban user atas pertanyaan Claude](#53-jawaban-user-atas-pertanyaan-claude)
54. [Penanda pivot dan socket; hitungan segitiga instancing](#54-penanda-pivot-dan-socket-hitungan-segitiga-instancing)
55. [Status akhir dan hal yang tertunda](#55-status-akhir-dan-hal-yang-tertunda)
56. [Lampiran A: daftar istilah yang muncul](#lampiran-a-daftar-istilah-yang-muncul)
57. [Lampiran B: file yang dibuat](#lampiran-b-file-yang-dibuat)

> Catatan: obrolan soal perombakan UI viewer (panel, ikon, tooltip, posisi kamera) sengaja tidak dicatat di sini, karena hanya alat bantu agar preview mudah dilihat.

---

## 1. Pembukaan: arah proyek

**User:** sedang membuat animasi 3D simulator dengan Three.js secara **prosedural**, tanpa file GLB atau referensi masukan apa pun.

**Claude** menjelaskan bahwa semuanya bisa dibuat dari kode:
- **Geometri**: primitif bawaan (Box, Cylinder, Lathe, Extrude, Tube) atau BufferGeometry buatan sendiri.
- **Material dan tekstur**: warna dari material standar, pola dari `CanvasTexture` atau shader noise.
- **Karakter dan rig**: hierarki `Group` sebagai "tulang", animasi dengan rumus.
- **Lingkungan**: terrain dari noise, langit gradient, objek berulang dengan instancing.
- **Fisika/gerak**: integrasi sederhana yang ditulis sendiri.

Claude lalu bertanya: simulator apa, untuk apa hasilnya, gaya visual seperti apa, dan apakah sudah ada kode.

**Jawaban user:**
1. Industri maritim: pelabuhan, kapal, alat, kendaraan, dan seluruh environment-nya.
2. Animasi prosedural sesuai kebutuhan, nanti dirender. Contoh: "simulasi kapal bersandar", "bongkar muat cargo", "bongkar muat curah kering", atau kegiatan pelabuhan apa pun.
3. Gaya **semi realistis, gaya toy tapi tetap realistis detail**.
4. Ingin **brainstorm** dulu.

---

## 2. Brainstorm: gambaran besar sistem

Claude mengusulkan sistem 4 lapisan:
```
[ Skenario ]    "kapal bersandar", "bongkar curah kering" → script/timeline
[ Aktor ]       kapal, crane, truk, tug, conveyor → generator prosedural + rig
[ Environment ] laut, dermaga, lapangan penumpukan, gudang, langit
[ Render ]      preview interaktif + export video frame-by-frame
```
Prinsip kunci: setiap objek adalah **fungsi generator dengan parameter**, misalnya `makeShip({type:'bulk', loa:180, ...})`. Satu kode bisa menghasilkan banyak variasi.

**Katalog aset yang diusulkan:**
- **Kapal**: container ship, bulk carrier, tanker, general cargo, Ro-Ro, tugboat, pilot boat, tongkang.
- **Alat dermaga**: STS crane, Mobile Harbour Crane, grab, hopper, ship unloader, conveyor, ship loader, bollard, fender, tali tambat.
- **Lapangan dan kendaraan**: RTG/RMG, reach stacker, side loader, forklift, head truck + chassis, dump truck, wheel loader, excavator, petikemas.
- **Environment**: laut (shader), dermaga, tiang pancang, gudang, silo, stockpile, breakwater, mercusuar, buoy, kota latar.

**Ciri gaya "toy tapi detail realistis":** bevel halus, proporsi sedikit dilebihkan, palet jenuh tapi kalem, detail kecil tetap ada, soft shadow + ambient occlusion, sedikit tilt-shift.

**Sistem animasi** sebagai data (timeline deklaratif), path follower, rig mesin dengan joint bernama, aksi siap pakai, efek partikel, dan kamera sinematik.

**Render video**: preview real-time, export **deterministik frame-by-frame** (waktu dikendalikan kode), lalu digabung ke MP4 dengan ffmpeg. Tersedia preset rasio 16:9, 9:16, 1:1, dan 4K.

**Usulan tahapan:** Fondasi → kapal bersandar → petikemas → curah kering → exporter video.

**Keputusan yang diajukan:** vanilla Three.js + Vite, ukuran meter asli, kebutuhan caption, dan titik awal.

---

## 3. Fokus aset dulu, siap digerakkan

**User:** ingin fokus ke aset dulu, urusan menggerakkan nanti, tapi aset sudah disiapkan untuk itu.

**Claude** menyetujui dan menetapkan **standar aset rig-ready**:
1. Bentuk fungsi dengan parameter.
2. **Pivot di titik putar yang benar**: bagian bergerak dibungkus `Group` yang titik asalnya tepat di engsel.
3. **Daftar joint bernama** beserta batas geraknya (min/max).
4. **Socket**: titik sambung ke aset lain (spreader, chassis, bollard, grab, slot petikemas).
5. **Skala meter asli dan arah seragam**: depan +Z, atas +Y, alas y = 0.
6. **LOD**: versi `high` dan `low`.
7. **Material bersama** (palet global).

Diusulkan juga **Asset Viewer** (showroom): daftar aset, slider parameter, slider joint, wireframe, tampilan pivot/socket, dan lighting final.

**Urutan batch:** 0 fondasi → 1 petikemas, bollard, fender, dermaga → 2 tug, container ship → 3 STS, truk, RTG, reach stacker → 4 paket curah → 5 environment.

---

## 4. Demo gerak looping di preview

**User:** di preview, setiap objek aset terlihat bergerak looping.

**Claude:** setiap aset diberi fungsi `demo(t)` dengan t = 0..1 per siklus. Fungsi ini hanya menggerakkan joint yang sudah ada, dengan gerakan mulus yang kembali ke awal sehingga loop tidak patah.

Contoh gerak demo per aset: petikemas (pintu buka-tutup), bollard (tali tegang-kendur), fender (tertekan-memantul), tugboat (mengapung, propeller berputar), STS (boom, trolley, spreader), dan seterusnya.

Fitur viewer: play/pause, kecepatan, scrub siklus, mode manual, mode galeri, kamera orbit otomatis. Logika demo bisa dipakai ulang sebagai aksi saat tahap animasi skenario.

---

## 5. Pendalaman: 3D dari kode, gaya toy-realistis, bevel

**User:** ingin mendalami "semua dibuat dari kode", gaya "toy tapi detail realistis", dan bevel, karena masih awam 3D.

**Penjelasan Claude:**

**Apa itu objek 3D**
- **Vertex**: titik di ruang (x, y, z).
- **Face**: segitiga yang menghubungkan 3 titik. Permukaan melengkung pun tersusun dari segitiga kecil.
- **Material**: aturan pantulan cahaya (warna, kilap, kasar/halus, logam atau bukan).
- Di Three.js: **Mesh = Geometry + Material**.

**"Dibuat dari kode"** berarti menuliskan resep bentuk, bukan memahat dengan mouse di Blender. Benda rumit dirakit dari bentuk sederhana:
- Primitif (kotak, silinder, bola, torus)
- **Lathe**: profil diputar (bollard, tiang, cerobong)
- **Extrude**: bentuk 2D ditarik jadi 3D (lambung, rangka)
- **Tube**: pipa mengikuti garis (tali, railing, selang)
- **Group**: wadah bagian, sekaligus engsel untuk animasi

Kelebihannya: variasi mudah, file kecil, terkendali. Kekurangannya: bentuk organik lebih sulit. Benda industri sangat cocok.

**Apa itu bevel**
- Di dunia nyata tidak ada tepi yang benar-benar tajam 90°. Bevel membulatkan tepi.
- Tepi membulat **menangkap cahaya** (highlight tipis), sehingga terbaca sebagai benda nyata.
- **Besar bevel menentukan kesan skala**: bevel kecil terasa besar dan nyata, bevel besar terasa mainan.

**Resep gaya:** bentuk ala mainan + detail dan cahaya ala dunia nyata.

| Unsur | Kesan toy | Kesan realistis |
|---|---|---|
| Bentuk | Bevel sedang, proporsi sedikit gemuk | Ukuran meter asli |
| Detail | Disederhanakan | Rusuk, engsel, tangga, railing, baut |
| Material | Warna jenuh dan bersih | Kilap berbeda per bahan |
| Cahaya | Bayangan lembut, langit cerah | Bayangan benar, ambient occlusion |
| Kamera | Depth of field (tilt-shift) | Lensa wajar |

**Demo interaktif:** sebuah petikemas 20' dengan slider bevel (0–30 cm) dan tombol lapisan: (1) bentuk dasar, (2) + bevel, (3) + detail, (4) + cahaya lembut.

**Catatan untuk pemula:** bevel "mahal" (butuh banyak segitiga), detail lebih penting dari tekstur, material berbeda per bahan, dan cahaya menentukan separuh hasil.

---

## 6. Keputusan bevel 1 cm dan pembuatan batch pertama

**User:** "saya oke di bevel 1 cm, ya lanjut".

**Claude membuat proyek** (Three.js via CDN dengan importmap, server lokal `python3 -m http.server 5173`):

**Fondasi**
- `src/core/materials.js`: palet material global (cat, baja, besi cor, karet, UHMW, beton, aspal, kuning keselamatan, tali, kayu, interior, air) dan warna petikemas generik.
- `src/core/helpers.js`: `BEVEL = 0.01` (1 cm), `rbox`, `cyl`, `lathe`, `tube`, `extrude`, `at`, `pivot`, `shadowAll`, `canvasTexture`, `decal`, `ladder`.
- `src/core/asset.js`: kelas `Asset` (root, joints, sockets, demo, onUpdate, resetPose).
- `src/core/anim.js`: fungsi gerak (`smooth`, `pingpong`, `seg`, `hold`, `spring`).

**Aset batch 1**
| Aset | Isi | Demo |
|---|---|---|
| Petikemas | 20'/40', standar/high cube, 8 warna, dinding bergelombang, corner casting, batang pengunci, kode dan logo dari canvas, interior + lantai kayu | Kunci diputar → pintu terbuka → tutup → kunci |
| Bollard + tali | Tee/jamur, 30–150 t, pelat + baut angkur, tali dengan kurva yang melengkung sesuai tegangan, konteks bibir dermaga + air + lambung kapal | Kendur → tegang (pantulan pegas) → kendur |
| Fender kerucut | Karet kerucut (lathe), panel baja + bantalan UHMW, rantai mata per mata | Tertekan (memendek + menggembung) → memantul |
| Segmen dermaga | Deck di atas tiang pancang, rel crane STS (gauge 30,48 m), pita kuning-hitam, tangga, bollard dan fender dipakai ulang, laut sampai cakrawala, daratan | Pasang-surut + fender tertekan bergantian |

**Viewer** (`index.html`, `src/viewer.js`): daftar aset, mode galeri, panel kontrol (demo, parameter, joint, tampilan), info ukuran dan jumlah segitiga, simpan PNG.

**Perbaikan saat pengecekan awal:** konteks bollard dibenahi (kapal tidak lagi berdiri di tanah), kamera membingkai bagian utama (`asset.focus`), laut dermaga diganti laut sampai cakrawala, anchor rantai fender dipindah, galeri menyembunyikan konteks besar.

---

## 7. Teguran: jangan bertindak sendiri

**User:** "jangan lanjut bentuk baru dulu, masih mendalami keutuhan dan kesempurnaan bentuk objek."

Claude menafsirkannya sebagai perintah revisi, lalu mulai memotret close-up petikemas di tab browser.

**User menegur:** "jangan bertindak sendiri, saya tidak memberi pernyataan untuk melanjutkan sebagai revisi."

**Claude** meminta maaf, berhenti, dan melaporkan:
- Tidak ada bentuk aset yang diubah.
- Ditambahkan fungsi bantu pemeriksaan (`show`, `pose`) di `viewer.js`.
- Catatan dari close-up (belum dikerjakan): arah pegangan tidak seragam, kode tertimpa batang, corner casting kurang menonjol, belum ada gasket pintu.

> **Pelajaran cara kerja:** penjelasan dan usulan boleh, eksekusi hanya setelah ada instruksi.

---

## 8. Alternatif cara kerja QC yang hemat token

**User:** fungsi pemeriksaan ini memakan token, butuh alternatif.

**Claude meluruskan:** fungsi di kode tidak memakan token. Yang mahal adalah **screenshot yang dibaca Claude**.

**Empat alternatif:**
1. **User memeriksa, Claude mengerjakan**: alat klik-identifikasi bagian + tombol sudut kamera tetap.
2. **Pemeriksaan otomatis berbasis teks**: skrip mengecek bagian melayang, tembus, celah, dan ukuran.
3. **Screenshot hanya bila diminta**, resolusi kecil.
4. **Checklist** bagian benda asli per aset.

**User:** "viewer.js ini berfungsi sebagai QC ya kurang lebih?" Jawabannya: ya, ruang **QC sekaligus showroom**, dan tidak ikut ke hasil akhir.

**Keputusan user:** setuju **nomor 1 sebagai utama**. Nomor 2, 3, dan 4 dijalankan **hanya jika ada input dari user**.

---

## 9. Pembuatan alat QC: klik identifikasi dan sudut kamera

**Yang dibuat:**
- Semua bagian di 4 aset **diberi nama** (fungsi `nm()`), misalnya `tiangSudut`, `dindingSamping`, `panelPintu`, `batangPengunci`, `pegangan`, `camKeeper`, `kerucutKaret`, `bantalanUHMW`, `tiangPancang`.
- `src/qc.js`:
  - **Klik bagian**: kotak magenta, panel berisi nama bertingkat, nomor urut (mis. 3/8), ukuran, posisi dari pusat aset, dan warna.
  - Tombol **Salin untuk chat**, **Fokus ke bagian ini**, **Tutup (Esc)**.
  - **Tombol sudut kamera**: Iso, Depan, Belakang, Kanan, Kiri, Atas, Bawah. Khusus petikemas: Close-up pintu, Close-up sudut atas/bawah, Kolong.
- Diverifikasi **lewat teks**, tanpa screenshot.

**Format catatan QC yang disepakati:**
```
[container.js] Petikemas › pintuKanan › batangPengunci › pegangan (3/8) | ukuran ... | posisi ... | warna ...
+ catatan user, mis. "terlalu panjang"
```

---

## 10. Corrugated dan extrusion

**User** (dengan baris QC `dindingSamping`): pola seperti bentuk asli itu disebut apa di 3D?

**Claude:**
- Di dunia nyata disebut **corrugated** (pelat baja bergelombang trapesium, kuat tanpa harus tebal).
- Di 3D dibuat sebagai **geometri asli** dengan **extrusion profile**: profil zig-zag 2D (gelombang 27,8 cm, kedalaman 3,6 cm) ditarik setinggi dinding. Fungsinya `corrugated()`.
- Terlihat nyata karena setiap sisi miring menerima cahaya berbeda, dan siluet serta bayangannya benar.

| Teknik | Cara kerja | Kelebihan | Kekurangan |
|---|---|---|---|
| Geometri asli | Bentuk benar-benar bergelombang | Paling meyakinkan | Segitiga lebih banyak |
| Normal/bump map | Gambar yang menipu arah cahaya | Sangat ringan | Datar dari samping |
| Displacement | Gambar menggeser titik permukaan | Bentuk asli dari tekstur | Berat |

---

## 11. WebGL dan lapisan teknologi

**User** mencatat istilah untuk skill nanti (corrugated, extrusion, bevel, lathe, tube, show, pose, LOD, vertex, face, material, group, rotation, joints, socket, demo(t)), lalu bertanya: ini WebGL, kan?

**Koreksi istilah:** "joins" yang benar **joints**. `show` dan `pose` adalah fungsi buatan sendiri, bukan istilah umum.

| Lapisan | Apa itu | Analogi |
|---|---|---|
| WebGL | Kemampuan browser menyuruh GPU menggambar segitiga | Mesin mobil |
| Three.js | Library di atas WebGL (scene, kamera, cahaya, geometri) | Mobil utuh |
| Kode kita | Aset, joint, demo, viewer QC | Rute dan cara mengemudi |

Sebutan yang tepat: **animasi 3D prosedural berbasis WebGL dengan Three.js**. Penerus WebGL adalah **WebGPU**, dan Three.js sudah mendukung keduanya. Render video juga lewat WebGL, frame demi frame.

---

## 12. Kenapa dinding berbeda dengan rusuk atap/pintu

**User:** kenapa `dindingSamping` diperlakukan berbeda dengan `rusukAtap` dan `rusukPintu`? Apa yang memutuskan?

**Claude:** keputusannya ada pada penulis kode (Claude), bukan aturan 3D.

| | dindingSamping | rusukAtap / rusukPintu |
|---|---|---|
| Teknik | Extrusion profil gelombang | Pelat datar + balok `rbox` ditempel |
| Objek | 1 mesh per dinding | 1 mesh per rusuk |
| Sisi gelombang | Miring (trapesium) | Tegak + bevel |
| Kesan | Pelat ditekuk | Balok ditempel |

Alasannya: dinding paling terlihat dan gelombangnya dalam. Atap asli bergelombang dangkal, dan pintu asli berupa panel bergelombang horizontal. Keduanya disederhanakan.

**Penilaian jujur:** penyederhanaan atap dan pintu **kurang konsisten** dan termasuk catatan QC yang valid. Fungsi `corrugated()` bisa dipakai ulang untuk keduanya.

---

## 13. Mana yang lebih berat: extrusion atau rusuk satu per satu

**Claude:** secara konsep **extrusion lebih ringan**. Beratnya diukur dari dua hal:
1. **Jumlah segitiga (beban GPU)**: dinding extrusion sekitar 500, sedangkan 14 rusuk atap dengan bevel sekitar 4.000. Bevel menambah banyak segitiga pada setiap balok kecil.
2. **Draw call (beban CPU)**: setiap mesh = 1 perintah gambar per frame. 1 dinding = 1 draw call, 14 rusuk = 14. Pada 2.000 petikemas perbedaannya terasa.

| Pakai extrusion | Pakai bagian terpisah |
|---|---|
| Pola berulang yang menyatu dan statis | Bagian yang bergerak sendiri |
| Penampang konsisten | Bahan/warna berbeda |
| | Perlu bisa diklik terpisah di QC |

**Teknik penghemat:** **merge** (gabung geometri statis jadi 1 mesh) dan **instancing** (satu bentuk diulang ribuan kali dengan 1 draw call).

---

## 14. Cara menentukan bagian yang di-extrusion

**Pertanyaan kunci:** *"Kalau dipotong, apakah irisannya selalu sama?"*
- Irisan sama → **extrusion**
- Irisan lingkaran yang ukurannya berubah → **lathe**
- Mengikuti lengkungan → **tube**
- Rumit → rakitan

Bentuk seperti ini disebut **profil / prismatik**, dan meniru cara benda dibuat di pabrik (pelat tekuk, kanal C, pipa).

**Pertimbangan tambahan:** seberapa terlihat, pentingnya siluet, berulang atau tidak, bergerak atau tidak.

**Kondisi petikemas (jujur):** baru dinding yang memakai extrusion. Kandidat kuat untuk diubah: atap, pintu, tiang sudut (profil tekuk), rel bawah dan cross member (kanal C). Corner casting, engsel, pegangan, dan cam tetap rakitan.

---

## 15. Dari prompt awam ke daftar bagian

**User:** dari prompt awam "buat box container", bagaimana Claude menentukan dindingSamping, panelPintu, dan mana yang di-extrusion?

**Sumber pengetahuan:** pelatihan dari banyak teks: standar ISO 668/1496 (ukuran, corner casting, kode 22G1), cara pembuatan, dan istilah bagian. Claude tidak "melihat" petikemas, tapi membangunnya dari pengetahuan tertulis.

**Cara mengurai:**
1. Identifikasi benda dan standarnya.
2. Urai berdasarkan struktur pabrik: **rangka → kulit → lantai → pintu/mekanisme → tanda**.
3. Tentukan apa yang bergerak (joint, pivot).
4. Tentukan teknik per bagian (uji irisan).
5. Tentukan tingkat detail sesuai gaya.
6. Beri nama bagian.

**Keterbatasan:** ingatan bisa keliru, level detail ditebak, dan mata user tetap penentu.

**Prompt yang lebih baik** menyebut benda, ukuran/standar, bagian yang bergerak, dan bagian yang harus detail. Foto referensi boleh diberikan untuk dibaca Claude (bukan sebagai aset 3D).

---

## 16. Cara mengurai kapal

**User:** bagaimana kalau kapal?

**Perbedaan dengan benda kecil:** bagian jauh lebih banyak (bertingkat), lambung melengkung ke segala arah, dan ada jenis-jenis kapal.

**Struktur container ship:** lambung (haluan + bulbous bow, badan tengah, buritan + transom, garis air), geladak (hatch cover, lashing bridge, forecastle, poop deck), bangunan atas (akomodasi, bridge, funnel, mast), keselamatan (sekoci + davit), penggerak (propeller, rudder, bow thruster), dan muatan (bay/row/tier).

**Teknik:**
- Badan tengah: **extrusion** (*parallel midbody*, 50–70% panjang kapal).
- Haluan dan buritan: **loft**, yaitu beberapa irisan berbeda (**station**, dari **lines plan**) yang disambung.
- Bangunan atas: kotak + bevel. Cerobong dan tiang: lathe/extrusion. Railing dan pipa: tube.
- Bollard, winch, fairlead: **pakai ulang builder**. Petikemas muatan: **instancing**.

**Parametrik:** LOA, Beam, Depth, Draft, dan **Cb** (*block coefficient*: tanker ~0,85, kapal kontainer cepat ~0,65).

**Joint kapal:** propeller, rudder, radar, hatch cover, jangkar, crane, davit. Untuk seluruh kapal: sarat, roll, pitch. **Socket:** tali tambat, slot petikemas, titik dorong tug.

**Urutan kerja:** lambung dulu (QC paling teliti) → geladak dan bangunan atas → perlengkapan → detail + joint → LOD.

User menunda topik **"metode menangkap informasi dari referensi"** untuk dibahas nanti.

---

## 17. Temuan QC: bagian saling tembus saat bergerak

**User** menggeser posisi siklus petikemas dan menemukan:
1. **Fase 0.04**: batang pengunci menabrak panel pintu, artinya arah animasi salah.
2. **Fase 0.23**: panel pintu terbuka dengan arah benar, tapi engselPintu menabrak tiangSudut.
3. **Fase 0.33–0.34** (pintu kanan 222°): `batangPengunci › batang` tembus ke interior, menabrak `dindingSamping`.
4. **Semua camKeeper terlihat terbang.**

**Penjelasan umum:** di 3D, **benda tidak punya badan padat**. Mesh hanya kulit segitiga, dan komputer tidak tahu pintu tidak boleh menembus tiang. Gerak yang benar harus **dirancang**. Istilahnya **clipping / interpenetration**.

**Penjelasan per temuan (dicocokkan dengan angka kode):**
1. **Arah putar terbalik.** Tanda plus/minus sudut (aturan tangan kanan) salah, sehingga pegangan dan cam berputar masuk ke panel pintu.
2. **Pivot di dalam tiang.** Tiang sudut menempati x 2,87–3,03 m dan z 1,06–1,22 m, sedangkan pivot engsel ada di x 3,01 dan z 1,07, yaitu **di dalam tiang**. Pada petikemas asli, engsel berada di sisi luar tiang.
3. **Akibat lanjutan dari nomor 2.** Di atas 180°, sisi luar pintu (yang ada batang) menghadap dinding samping. Pada petikemas asli memang begitu di 270°. Supaya muat, engsel harus di luar dinding minimal sejauh tebal pintu + tonjolan batang (sekitar 15–20 cm). Di kode, engsel justru sekitar 15 cm di dalam garis dinding, jadi sejak sekitar 220° batang masuk dinding.
4. **camKeeper melayang.** Diletakkan di x 3,12 m, padahal muka balok atas dan ambang hanya sampai x 3,03 m. Ada celah sekitar 6 cm di udara yang baru terlihat saat pintu terbuka.

**Akar masalah:** bagian ditempatkan dengan angka satu per satu tanpa memeriksa hubungan antarbagian. Bentuk diam benar, tapi **rakitan geraknya tidak dirancang**.

**Perbaikan yang diusulkan (belum dikerjakan):** pindahkan pivot engsel ke luar tiang, balik arah putar batang, tempelkan camKeeper ke balok, atur batas buka ke 270°, dan pasang cek tabrakan otomatis.

---

## 18. Metode mencegah cacat sejak awal

**User:** sebelum mengubah, apakah ada metode untuk meminimalisir ini dari awal?

**Metode dari dunia teknik mesin / CAD:**
1. **Kinematic first**: tentukan engsel, sumbu putar, dan batas gerak dulu, lalu **swept volume** (ruang yang dilewati gerak harus kosong), baru bentuk.
2. **Mate / constraint**: posisi bagian dirujuk ke permukaan bagian lain, bukan angka lepas. Ukuran utama disimpan di satu tempat (**single source of truth**).
3. **Uji pose ekstrem**: setiap joint diuji di min, tengah, dan maks, termasuk kombinasinya.
4. **Interference check otomatis**: tabrakan sepanjang siklus, bagian melayang, arah joint, dan ukuran standar. Hasilnya teks dan dijalankan sebelum aset diserahkan.
5. **Definition of done** per aset: pivot benar, posisi terikat, cek otomatis bersih, pose ekstrem diuji, bagian bernama, dan QC visual oleh user.

| Metode | Mencegah |
|---|---|
| Kinematic first | Engsel dalam tiang, pintu tembus dinding |
| Mate / constraint | Bagian melayang, celah salah |
| Uji pose ekstrem | Tabrakan di luar jalur demo |
| Cek otomatis | Semua di atas, sebelum sampai ke user |
| Definition of done | Aset dianggap jadi padahal belum |

---

## 19. Apakah uji ini QC? Biaya token

**User:** apakah uji ini seperti QC? Dengan membaca kode, atau harus melihat browser dengan banyak token?

**Claude:** ya, ini **QC teknis otomatis**, tanpa screenshot dan tanpa membaca kode baris per baris.

| Cara | Token | Akurasi |
|---|---|---|
| Melihat screenshot | Besar | Sedang (tabrakan kecil bisa terlewat) |
| Membaca kode | Sedang–besar | Rendah (posisi setelah diputar sulit dihitung di kepala; buktinya kesalahan lolos) |
| **Skrip cek otomatis** | **Kecil** (hanya laporan teks) | **Tinggi** (dihitung matematis) |

**Cara kerja skrip:** bangun aset di memori → geser siklus 0..1 (misalnya 200 langkah) → hitung posisi dan batas setiap bagian → laporkan tabrakan, bagian melayang, arah salah. Contoh laporan:
```
container.js — 3 masalah
✗ tabrakan  fase 0.23–0.41  pintuKanan › engselPintu  ×  tiangSudut (2/4)
✗ arah      kunci +        batangPengunci bergerak masuk ke panelPintu
✗ melayang  camKeeper (1–8) celah 6 cm dari balokAtasUjung
```

**Tempat menjalankan:** di tab browser lewat JavaScript (tanpa screenshot), atau **di Node tanpa browser** (disarankan: satu perintah terminal, perlu sedikit penyesuaian untuk tulisan yang memakai canvas).

**Pembagian QC:** QC teknis = skrip otomatis. QC visual = user (bentuk, proporsi, gaya, warna).

---

## 20. Pencatatan

**User:** "menarik, catat".

Claude menyimpan ke memori proyek:
- Glosarium istilah dan metode (bahan skill nanti, **belum** dibuat skill).
- Cara kerja yang diminta user: tidak bertindak tanpa instruksi, verifikasi lewat teks, tidak mengganggu tab yang dipakai user, dan alur QC lewat "Salin untuk chat".

**User:** minta seluruh obrolan dicatat dalam markdown sebagai **histori lengkap**, bukan skill dan bukan acuan pembuatan, karena ini masih tahap pembelajaran sebelum menyusun skill sesungguhnya. Dokumen ini adalah hasilnya.

---

## 21. Tali dan rantai: kendor dan tegang

**User:** rantai atau tali yang bisa kendor dan tegang itu di 3D bagaimana penjelasan dan mekanismenya?

**Claude:** tali tidak bisa digerakkan seperti engsel, yang cukup diputar pada satu titik. Bentuknya dihitung ulang setiap frame dari empat hal: **dua titik ujung**, **panjang tali**, **gravitasi**, dan **berat tali**.

- **Kendor (slack):** tali lebih panjang dari jarak kedua ujungnya. Kelebihannya turun ke bawah dan membentuk lengkungan yang disebut **sag**.
- **Tegang (tension):** panjang tali hampir sama dengan jarak ujungnya, jadi tali lurus.
- Bentuk alami tali yang menggantung disebut **catenary** ("kurva rantai").
- Penggeraknya adalah selisih panjang tali dan jarak ujung. Contoh: kapal menjauh, jarak bertambah, panjang tali tetap, maka tali makin tegang.

**Tiga cara membuatnya (ringan → berat):**

| Cara | Prinsip | Kelebihan | Kekurangan |
|---|---|---|---|
| 1. Kurva tiruan (dipakai sekarang di `bollard.js`) | Kurva Bezier; titik tengah diturunkan sesuai joint `tegangan` | Sangat ringan, mudah di-rig | Panjang tali tidak dijaga, tali seperti karet |
| 2. Catenary matematis | `y = a·cosh(x/a)`; nilai `a` dicari dari panjang tali dan jarak ujung | Panjang tetap, akurat, ringan, deterministik | Tidak bisa berayun atau bergoyang |
| 3. Simulasi fisika (Verlet / mass-spring / PBD) | Tali = 20–50 titik yang diikat **constraint** jarak, lalu gravitasi dihitung berulang | Bisa berayun, tersentak, tertiup angin, menempel | Lebih berat, hasil bisa beda tiap putaran; untuk video di-**bake** |

**Cara menggambar:**
- **Tali:** tabung disapukan mengikuti kurva (**sweep**, `TubeGeometry`), dibangun ulang setiap frame.
- **Rantai:** mata rantai (**torus**) diletakkan berjarak sama di sepanjang kurva, arahnya mengikuti **tangen**, dan setiap mata diputar 90° bergantian. Ini dilakukan fungsi `layChain` di `fender.js`, dengan `sag` tetap.

**Hal yang sering terlupa:**
- Tali yang sangat kendor harus rebah di lantai atau air, tidak menembusnya.
- Ujung tali menempel di socket (leher bollard, **chock** kapal) dan ikut bergerak.
- Lebih benar jika yang diatur adalah *panjang tali*, lalu tegang atau kendor menjadi hasilnya (single source of truth). Joint `tegangan` sekarang terbalik: lengkungannya diatur langsung.

**Kondisi aset:** tali bollard masih Bezier (panjang berubah), rantai fender memakai `sag` tetap. Keduanya bisa dinaikkan ke catenary atas keputusan user.

**User:** istilah "catenary", "TubeGeometry", "layChain", "sag", "slack", "tension" menarik untuk dicatat.

---

## 22. Apakah tali akan tembus? Deteksi dan respons tabrakan

**User:** apakah kurva tiruan sekarang akan tembus jika menyentuh objek lain, misalnya kapal mendekat lalu tali melonggar dan menempel ke kapal, atau jatuh ke dermaga? Kalau dibuat agar objek tidak bisa saling tembus, apakah berat? Seperti kasus batang pintu container yang menembus dinding dalam, padahal di dunia nyata mentok di dinding luar. Mungkin berlaku juga untuk roda di pijakan.

**Claude:** ya, tembus. Di Three.js objek hanya gambar; tali, kapal, dan dermaga tidak tahu satu sama lain ada. Semuanya saling tembus kecuali aturannya ditulis sendiri.

**Pekerjaan anti-tembus terdiri dari dua bagian:**
1. **Deteksi:** apakah dua benda bersentuhan. Mesh asli terhadap mesh asli itu berat (container ±35 ribu segitiga), jadi dipakai **collider**: bentuk pengganti sederhana yang tidak terlihat (kotak, bola, kapsul, bidang). Lambung kapal cukup satu kotak atau kapsul, lantai dermaga cukup satu bidang.
2. **Respons:** apa yang terjadi setelah bersentuhan (berhenti, didorong keluar, memantul, rebah). Bagian inilah yang menentukan berat atau tidaknya sistem.

| Kasus | Cara | Beban saat jalan |
|---|---|---|
| Batang pintu container | Tanpa deteksi. Hitung sekali sudut saat pintu menempel di dinding luar (±270°), jadikan batas `max` joint. Pivot engsel dipindah ke luar tiang. | Nol |
| Tali menyentuh dermaga/kapal | Setiap titik kurva dicek terhadap collider; titik yang masuk didorong ke permukaan | Sangat ringan |
| Roda di pijakan | **Raycast**: sinar dari roda lurus ke bawah mencari permukaan | Ringan |

**Prinsip:** kita yang menentukan pasangan mana yang boleh bertabrakan; tidak semua benda dicek terhadap semua benda.

**Physics engine** (Rapier, cannon-es, Ammo.js): semua benda menjadi **rigid body** dan engine menghitung tabrakan, gravitasi, dorongan. Ratusan benda sederhana masih lancar, tetapi untuk proyek ini bermasalah: sulit dikendalikan (kapal bisa memantul, benda bergetar/*jitter*), hasil tidak selalu sama tiap putaran, dan setiap benda perlu diatur massa, gesekan, pantulannya.

**Pendekatan yang dipakai simulator dan film:** kinematik untuk alat berat, pintu, dan kapal; tabrakan terarah hanya di tempat perlu; fisika penuh hanya untuk yang "liar" (kargo jatuh, curah tumpah), hasilnya di-bake.

---

## 23. Pasir curah kering: perlu physics engine?

**User:** physics engine mungkin berguna untuk pasir yang dipindahkan dari dry bulk carrier ke truk? Pasirnya butuh fisika.

**Claude:** arahnya benar, curah kering memang bagian yang butuh perilaku fisika. Tetapi physics engine rigid body bukan alat yang tepat untuk pasir: satu bak truk berisi jutaan butir. Simulasi pasir sungguhan disebut **DEM (Discrete Element Method)**, dihitung berjam-jam di komputer khusus.

**Cara yang biasa dipakai (gabungan tiga trik):**

| Bagian | Cara | Beban |
|---|---|---|
| Aliran jatuh dari grab/hopper | **Partikel**: beberapa ribu butir digambar sekaligus (instancing), hanya kena gravitasi, tidak saling bertabrakan | Ringan |
| Tumpukan di palka dan bak truk | **Heightfield**: grid permukaan yang tingginya naik di titik jatuhnya pasir | Ringan |
| Debu | Sprite transparan yang mengembang lalu memudar | Ringan |

**Angle of repose:** sudut lereng maksimum sebelum longsor (pasir kering ±30–35°, batu bara ±38°). Jika lereng di satu titik grid lebih curam, sebagian pasir dipindahkan ke tetangganya. Hasilnya kerucut alami dan kawah bekas grab muncul sendiri.

**Jaga volume:** isi grab yang diambil dari palka = yang dijatuhkan ke truk, dicatat sebagai satu angka (single source of truth). Tumpukan palka turun, bak truk naik, tonase di layar sesuai yang terlihat.

**Kesimpulan:** untuk pasir yang dipakai adalah partikel + heightfield + angle of repose. Physics engine berguna untuk benda padat yang sedikit (karung jatuh, palet terguling, container terlepas).

**User:** minta ini dicatat.

---

## 24. Game dan simulator: scripted vs simulated

**User:** berarti physics engine cocok untuk game? Simulator seperti ini ditentukan oleh skenario yang mau dibuat dan dijalankan sesuai cerita; benturan dibuat sebagai skenario, bukan dari coding yang sudah disiapkan.

**Claude:** hampir tepat, dengan satu pelurusan.

- **Game:** pemain bebas, tabrakan tidak bisa ditebak, jadi dunia harus bereaksi sendiri. Physics engine wajib.
- **Simulator video:** cerita sudah ditentukan seperti naskah film. Benturan menjadi adegan dalam skenario. Ini pendekatan **scripted**, lawan dari **simulated**.

**Pelurusannya:** skenario menentukan *apa dan kapan*; kode aset menjamin *terjadi dengan benar* ("hukum dunia").

| Disiapkan di kode aset (berlaku selalu) | Ditentukan di skenario (per cerita) |
|---|---|
| Batas sudut engsel pintu container | Kapan pintu dibuka |
| Tali tidak menembus dermaga/kapal | Kapan kapal mendekat, tali dikendorkan |
| Roda menempel di jalan | Rute dan kecepatan truk |
| Tumpukan pasir mengikuti angle of repose | Berapa kali grab mengambil dan menuang |
| Fender tertekan sesuai jarak kapal | Seberapa keras kapal bersandar |

Skenario cukup bilang "kapal merapat"; fender tertekan, tali rebah, dan tidak ada yang tembus karena aturannya ada di aset. Ini gunanya aset **rig-ready**.

**Kapan simulator butuh fisika seperti game:** simulator pelatihan interaktif (operator memegang kendali crane), dan adegan "liar" dalam video yang fisikanya dijalankan sekali lalu di-bake.

**Ringkas:** game → fisika memutuskan. Simulator video → skenario memutuskan, kode aset menjaga hukumnya, fisika hanya untuk adegan tertentu lalu di-bake.

---

## 25. Beban anti-tembus pada puluhan objek

**User:** apakah tetap berat jika konsep anti-tembus disiapkan sekarang? Nanti puluhan objek rasanya akan berat.

**Claude:** tidak berat jika disiapkan dengan benar. Beban puluhan objek datang dari tampilan, bukan pengecekan tembus.

| Jenis anti-tembus | Contoh | Kapan dihitung | Beban saat jalan |
|---|---|---|---|
| Batas desain | Sudut maks engsel, posisi camKeeper | Sekali saat aset dibuat | Nol |
| Pengecekan QC (interference check) | Cek tabrakan antar-bagian di pose ekstrem | Saat QC, di Node | Nol |
| Tabrakan terarah | Tali–lantai, roda–jalan | Setiap frame | Sangat kecil |

**Hitungan kasar:** satu frame di 60 fps = ±16,7 ms. Satu cek "titik terhadap kotak/bidang" = beberapa nanodetik. Skenario 50 objek, 10 tali × 30 titik × 5 collider ≈ 1.500 cek ≈ 0,01–0,05 ms, kurang dari 1% jatah frame.

**Tiga aturan agar tetap ringan:** hanya benda bergerak yang dicek; hanya pasangan yang relevan; pakai collider sederhana. Untuk ratusan objek ada **broad phase**: dunia dibagi kotak area, hanya benda di kotak yang sama yang dicek.

**Yang benar-benar berat:**

| Sumber beban | Penanganan |
|---|---|
| Jumlah segitiga | LOD |
| Jumlah draw call | Merge, instancing |
| Bayangan | Batasi area dan resolusi |

---

## 26. Preview browser dan render video

**User:** berarti paling lag di preview browser, tetapi kalau dirender menjadi video akan enteng? Misalnya memakai HyperFrames atau FFmpeg.

**Claude:** betul. Ini **render offline**: video tidak pernah lag, hanya proses rendernya yang lebih lama.

| | Preview di browser | Render video |
|---|---|---|
| Target | 60 fps real-time | Tidak ada batas waktu per frame |
| Kalau berat | Patah-patah | Render lebih lama |
| Hasil | Tergantung komputer | Selalu mulus |

Contoh: 0,5 detik per frame, video 60 detik di 30 fps (1.800 frame) → render ±15 menit, hasil tetap mulus. Kualitas bisa dinaikkan (4K, bayangan lebih halus, antialiasing lebih tinggi).

**Peran alat:**
- **FFmpeg** hanya menyusun gambar menjadi video (MP4/ProRes); tidak bisa menggambar 3D.
- **HyperFrames** (atau Puppeteer manual) menjalankan halaman Three.js di browser **headless**, melompat ke waktu tertentu per frame, menangkap gambar, lalu menyerahkannya ke FFmpeg.

```
skenario(t) → Three.js gambar frame → tangkap PNG → ulang semua frame → FFmpeg → MP4
```

**Syarat render offline:**
1. Animasi digerakkan oleh waktu `t`, bukan jam asli (`demo(t)` sudah begini).
2. **Deterministik:** waktu sama → gambar sama. Tidak memakai `Math.random()` tanpa **seed**, tidak memakai `Date.now()`, fisika di-bake.
3. Tidak bergantung pada frame sebelumnya, atau dihitung berurutan dari awal (tali simulasi, pasir).
4. GPU aktif di browser headless; tanpanya Chrome menggambar dengan CPU (**SwiftShader**) dan jauh lebih lambat.

**Kesimpulan:** preview dijaga ringan (tempat kerja dan QC); render video boleh berat, taruhannya hanya waktu tunggu. Keputusan awal `demo(t)` membuat proyek sudah siap untuk render offline.

**User:** minta obrolan 3D ini ditambahkan ke histori; obrolan perombakan UI tidak perlu.

---

## 27. Pertanyaan berbeda, mekanisme sama

**User:** minta diberi tahu jika pertanyaannya ternyata memakai mekanisme yang sudah dibahas di kasus lain, karena sebagai awam ia kadang tidak sadar.

**Claude:** menyimpannya sebagai aturan cara kerja, lalu meninjau obrolan sejauh ini:

| Pertanyaan baru | Sudah dibahas di | Benang merahnya |
|---|---|---|
| 22. Batang pintu menembus dinding | 17–18 | Kinematic first: pivot benar + batas joint, dicek interference check |
| 25. Puluhan objek akan berat | 13 | Beban = segitiga + draw call; merge, instancing, LOD |
| 24. Simulator digerakkan skenario | 3–4 | Aset digerakkan angka (joint + `t`); skenario hanya mengubah angka |
| 26. Render video jadi enteng | 4 | Gerak berbasis `t` → setiap frame bisa dipanggil langsung |
| 21 & 23. Panjang tali; volume pasir | 18 | Single source of truth |

**Tiga ide dasar yang terus berulang:**
1. Gerak digerakkan oleh angka (joint dan `t`).
2. Satu sumber kebenaran.
3. Beban = segitiga + draw call.

---

## 28. Sambungan tali dan mata tali; eye splice

**User:** kode QC `B:taliTambat` dan `B:mataTali`: ujungnya tidak saling terkait jika di-zoom. Apakah ini sudah dibahas secara mekanisme?

**Claude:** ya, ini **mate / constraint** (bagian 18), sama dengan kasus camKeeper melayang dan engsel pintu.
- `mataTali` adalah cincin (torus) yang kemiringannya ikut berubah sesuai `tegangan`.
- Titik awal `taliTambat` (`p0`) adalah angka tetap, tidak dihitung dari cincin. Saat cincin miring, ujung tali tertinggal.
- Solusinya: socket kecil di titik depan cincin; setiap frame posisi dan arahnya diambil sebagai awal kurva tali, dengan arah awal searah cincin.
- Hal baru: pada tali asli, mata tali dibuat dengan **eye splice** (ujung tali dilipat dan dianyam kembali ke badan tali), ada bagian peralihan yang menebal lalu meruncing.

**User:** eye splice berlaku ke objek seperti apa saja?

**Claude:** eye splice termasuk keluarga **terminasi tali** (cara mengakhiri ujung tali/kawat agar bisa dikaitkan).

| Objek | Terminasi | Ciri visual |
|---|---|---|
| Tali tambat | Soft eye splice | Anyaman menebal lalu meruncing |
| Tali tunda kapal tunda | Eye splice + pelindung gesekan | Mata berselubung |
| Sling angkat | Eye; sling kawat memakai Flemish eye + **ferrule** | Selongsong logam pres |
| Kawat crane | **Wedge socket** atau **thimble** | Blok baji / cincin logam tetes air |
| Tali fender, tangga, jaring gangway | Eye kecil + **shackle** | Logam U dengan pin ulir |
| Rantai fender | Shackle (tanpa splice) | — |

**Tiga varian utama:** soft eye, eye + thimble, Flemish eye + ferrule.

**Di 3D polanya sama:** ujung tali = socket; tali dimulai dari socket (mate/constraint); terminasi = bentuk peralihan kecil. Bisa dibuat sebagai komponen pakai ulang, misalnya `buatMataTali(jenis)`.

---

## 29. Token dan pemilihan model

**User:** proses mana yang menghabiskan token: membuat/upgrade/revisi kode, mencari referensi, atau yang lain? Tujuannya untuk menentukan model saat menjalankan perintah.

**Claude:** ada dua jenis token:
1. **Input:** semua yang dibaca setiap kali menjawab (riwayat obrolan, file, hasil perintah, isi halaman, screenshot).
2. **Output:** semua yang ditulis (kode, penjelasan, proses berpikir).

**Setiap giliran seluruh riwayat obrolan dibaca ulang.** Sebagian besar di-cache sehingga lebih murah, tetapi makin panjang sesi makin besar beban setiap jawaban.

| Aktivitas (paling boros → hemat) | Kenapa |
|---|---|
| Sesi sangat panjang | Seluruh riwayat terbaca setiap giliran |
| Screenshot | ±1–1,5 ribu token per gambar |
| Membaca isi halaman browser | Daftar elemen bisa ±2 ribu token |
| Membuat aset baru | Banyak kode ditulis + membaca helper dan contoh |
| Mencari referensi di web | Halaman panjang perlu disaring |
| Revisi kecil | Hanya bagian yang diubah |
| Penjelasan konsep | Output sedang, tanpa membaca file |

**Yang sudah menghemat:** kode singkat QC, `grep` ke baris relevan, edit sebagian (bukan tulis ulang file), verifikasi lewat teks tanpa screenshot.

**Pemilihan model (Claude):**

| Jenis perintah | Model | Alasan |
|---|---|---|
| Merancang aset kompleks (kapal, crane, mekanisme) | Opus | Butuh penalaran 3D, pivot, constraint |
| Memperbaiki bug mekanisme | Opus | Perlu hitungan posisi dan arah yang teliti |
| Revisi jelas dan kecil | Sonnet | Instruksi tegas |
| UI viewer, server, alat bantu | Sonnet | Pola web biasa |
| Penjelasan konsep | Sonnet | Cukup akurat |
| Mencari di file, merangkum, catatan | Haiku / Sonnet | Pekerjaan mekanis |

**Kebiasaan paling berpengaruh:**
1. Satu sesi untuk satu aset atau topik besar; sesi baru cukup membaca `HISTORI.md`.
2. Perintah tegas ("pindahkan pivot engsel ke luar tiang sudut") lebih hemat daripada perintah terbuka.
3. Gabungkan revisi kecil dalam satu pesan.

**User:** minta dicatat, karena kemungkinan akan memakai **Antigravity** dengan perintah **/swarm** saat mengerjakannya, meskipun belum tahu betul apa itu.

**Catatan Claude:** prinsip di atas (input/output, riwayat panjang, model kuat untuk mekanisme, model ringan untuk pekerjaan mekanis) berlaku umum, tetapi nama model dan cara memilihnya di Antigravity bisa berbeda. Memori Claude Code tersimpan di luar folder proyek dan tidak terbaca alat lain; yang terbawa adalah file di folder proyek seperti `HISTORI.md`.

---

## 30. Referensi teknik geometri: bevel, chamfer, fillet, junction

**User:** mengirim gambar referensi berisi tiga profil pertemuan geometri (*abrupt*, *chamfered*, *filleted junction*) dan tabel teknik: bevel, chamfer, fillet, taper, lofting, sweeping, CSG/Boolean, vertex welding, surface continuity. Apakah sudah dibahas?

**Claude:**

| Teknik | Status | Rujukan |
|---|---|---|
| Bevel | Sudah | Bagian 5–6 |
| Lofting | Sudah | Bagian 16 |
| Sweeping | Sudah | Extrusion (10, 14) = sweep jalur lurus; `TubeGeometry` (21) = sweep jalur lengkung |
| Taper | Sekilas | Eye splice (28) |
| Chamfer | Belum | — |
| Fillet | Belum (nama), sudah dipakai | `RoundedBoxGeometry` |
| CSG / Boolean | Belum | — |
| Vertex welding | Belum | Berbeda dengan merge |
| Surface continuity | Belum | — |

**Pelurusan:** "bevel" adalah istilah payung. Chamfer = potong miring, fillet = membulatkan. Helper `rbox` memakai `RoundedBoxGeometry`, jadi yang dipakai proyek sebenarnya **fillet 1 cm pada tepi**.

**Penjelasan yang baru:**
- **Chamfer vs fillet** soal karakter material. Chamfer: logam dilas/dipotong (pelat kapal, sudut balok). Fillet: benda cor, karet, plastik cetak (bollard, fender, corner casting). Transisi dipilih sesuai material, bukan rata ke semua benda.
- **Junction (pertemuan geometri):** titik dua bentuk bertemu, bukan tepi luar.
  - *Abrupt:* dua kotak menempel begitu saja (container sekarang: tiang sudut bertemu rel atas). Aman untuk baja las.
  - *Filleted:* pertemuan melengkung. Seharusnya untuk leher bollard ke alas, pangkal fender ke pelat, peralihan eye splice ke tali.
- **Taper:** ukuran mengecil bertahap (ujung eye splice, tiang lampu, lengan crane).
- **CSG / Boolean:** union, intersection, subtraction; dipakai untuk melubangi (lubang oval corner casting, chock di lambung, bukaan palka). Di Three.js butuh library tambahan (misal `three-bvh-csg`); hasilnya sering berat dan kotor, jadi bila bisa bentuk dirakit langsung berlubang.
- **Vertex welding vs merge:** merge = banyak mesh jadi satu (performa, draw call). Welding = menyatukan titik berposisi sama agar permukaan mulus tanpa garis cahaya (kualitas). Di Three.js: `mergeVertices`.
- **Surface continuity:** G0 = hanya bersentuhan (sudut tajam); G1 = arah sama (tanpa sudut, pantulan masih sedikit patah); G2 = kelengkungan sama (pantulan mengalir mulus). Penting untuk lambung kapal hasil loft.

**Benang merah:** fillet di pertemuan dan taper adalah **bentuk peralihan**, sama dengan eye splice (28). Dua bagian yang bertemu perlu ditentukan *cara* bertemunya, bukan hanya *posisinya* (mate/constraint, 18).

---

## 31. Apakah ada masalah pada penentuan bevel?

**User:** apa ada masalah penentuan bevel dengan temuan baru itu?

**Claude:** ukuran 1 cm tetap aman. Setelah kode dicek:

1. **Bug tersembunyi di helper `extrude`** (`helpers.js`). Bevel `ExtrudeGeometry` di Three.js **menambah ke luar**: profil membesar 1 cm per sisi (`bevelSize`) dan ketebalan bertambah 1 cm di depan dan belakang (`bevelThickness`). Bentuk jadi 2 cm lebih besar dari rancangan, resep bagian saling tembus (17) dan melanggar mate (18). Helper ini belum dipakai aset mana pun, tetapi rencana atap/pintu extrusion akan memakainya; perlu diperbaiki dulu (profil dikecilkan 1 cm ke dalam dan posisi digeser).
2. **Standar tidak seragam:** dinding corrugated container dibuat dengan `bevelEnabled: false` (tepi tajam), sementara bagian lain membulat. Tidak terlalu terlihat dan realistis untuk pelat tipis, tetapi merupakan pengecualian yang belum tertulis.
3. **Bevel seragam vs sesuai material:** semua bagian di-fillet 1 cm. Cocok dengan gaya toy; untuk lebih realistis bisa dibedakan per material (baja las kecil, besi cor lebih besar, karet besar).
4. **Junction tetap abrupt:** fillet hanya membulatkan tepi setiap kotak; di pertemuan dua kotak muncul alur V kecil. Realistis untuk baja las; benda cor sebaiknya dilengkungkan di profil lathe.
5. **Benda sangat besar** (mekanisme sama dengan bagian 13): bevel 1 cm di lambung 200 m tidak terlihat dari jauh tetapi menambah segitiga; dipakai hanya di bagian yang dilihat dekat, atau dihilangkan di LOD jauh.

**Yang sudah benar:** bagian lebih tipis dari 2 cm aman; radius otomatis dibatasi setengah ketebalan.

**Prioritas:** hanya nomor 1 yang perlu ditangani (sebelum `extrude` dipakai). Nomor 2 dan 3 adalah keputusan standar milik user.

---

## 32. Bagaimana menentukan bevel: aturan, referensi, atau asumsi?

**User:** penentuan bevel sebaiknya ditentukan dari benda yang mau dibuat, diasumsikan, atau dibaca dari referensi gambar dan ditimbang dengan aset 1:1?

**Claude:** gabungan ketiganya dengan urutan prioritas (menyentuh topik tertunda "menangkap informasi dari referensi"):

**1. Aturan per material (default, ditetapkan sekali):**

| Cara dibuat | Tepi luar | Pertemuan | Contoh |
|---|---|---|---|
| Baja pelat/las | Fillet atau chamfer kecil (1 cm) | Abrupt (garis las) | Container, kapal, rel |
| Besi cor | Fillet sedang (2–5 cm) | Filleted | Bollard, corner casting |
| Karet cetak | Fillet besar | Filleted | Fender |
| Beton cor | Chamfer (dari bekisting) | Abrupt atau chamfer | Dermaga, tiang pancang |

Pola single source of truth: aturan di satu tempat, setiap aset cukup menyatakan kelas materialnya.

**2. Referensi gambar (mengalahkan aturan umum):**
- Jenis transisi (tajam/chamfer/membulat) cukup mudah dibaca.
- Ukuran kira-kira lewat **skala 1:1**: cari ukuran pasti di foto sebagai penggaris. Contoh: corner casting ISO ±178 mm; jika 178 piksel dan lengkungan tepi ±20 piksel, radius ±2 cm.
- Batasan: perspektif miring membuat ukuran meleset; resolusi rendah menyembunyikan lengkung kecil. Terbaik: close-up tegak lurus dengan benda berukuran standar di dekatnya.

**3. Asumsi (cadangan terakhir):** ditulis terbuka, misalnya "corner casting: fillet 2 cm (asumsi, belum dicek referensi)", agar bisa diperiksa saat QC visual.

**Khusus gaya toy:** 1 cm adalah **batas bawah agar terlihat**. Bevel nyata yang lebih kecil (tepi pelat baja ±1–2 mm) tetap dibuat 1 cm, karena kilau tepi itulah yang membuat gaya toy terasa; bevel nyata yang lebih besar mengikuti ukuran aslinya.

**User:** minta yang belum tercatat dicatat.

---

## 33. Tectonics: apa yang menahan setiap bagian

**User:** mengirim gambar referensi "Tectonic grammar & attachment coherence": penampang kanopi. Kiri *disconnected assembly* (celah melayang di dinding, balok, tiang, tanah). Kanan *coherent assembly* (mounting ke dinding, bracket penyangga, base plate di tanah).

**Claude:** sebagian besar mekanisme lama dengan nama lebih luas:

| Di gambar | Sudah dibahas sebagai | Kasus proyek |
|---|---|---|
| Floating gaps | Bagian melayang (17) | camKeeper melayang 6 cm |
| Attachment constraint | Mate / constraint (18) | Posisi dirujuk ke permukaan lain |
| Sambungan terputus | Socket (28) | `taliTambat` ↔ `mataTali` |
| Junction detailing | Junction (30) | Cara dua bentuk bertemu |
| Deteksi celah otomatis | Interference check (18–19) | Laporan "melayang" |

**Yang baru: tectonics.** Setiap bagian harus menjawab "**apa yang menahanku?**" dan sambungannya terlihat jujur, lewat **bagian penghubung** nyata:
- **Mounting:** pelat/baut yang menempel ke dinding.
- **Bracket:** siku penyangga miring.
- **Base plate:** pelat kaki tiang di atas tanah.

**Beda dengan mate:** mate = posisinya pas (geometri). Tectonics = ada benda penghubung yang masuk akal secara konstruksi; posisi bisa pas tetapi tetap terlihat palsu (tiang menancap tanpa pelat kaki).

**Tectonic grammar:** kumpulan aturan cara bagian tersambung, seperti tata bahasa. Contoh: "tiang baja di atas beton → base plate + baut"; "balok ke dinding → mounting atau bracket".

**Penerapan di aset:**

| Aset | Sudah koheren | Perlu dicek |
|---|---|---|
| Container | Engsel pintu ada | camKeeper melayang; engsel menembus tiang |
| Bollard | Duduk di dermaga | Base plate/baut ke deck; mata tali tidak tersambung |
| Fender | Rantai dan jangkarnya | Pelat pemasangan fender ke dinding dermaga |
| Dermaga | Deck di atas tiang pancang | Pile cap di pertemuan tiang dan deck |

Aset berikutnya yang akan sering memakainya: tiang lampu (base plate), tangga (bracket), rel crane (klem rel), tangga kapal (mounting ke lambung).

**Terjemahan ke procedural 3D:**
1. **Support relationship:** setiap bagian mencatat penopangnya (misal `ditopang: 'deck'`); hanya tanah dan dasar laut boleh tanpa penopang.
2. **Konektor sebagai bagian resmi:** base plate, bracket, mounting dibuat otomatis sesuai jenis sambungan.
3. **Cek otomatis:** jarak bagian ke penopangnya harus nol; lebih dari toleransi = "melayang".

**Ringkas:** mate menjawab "posisinya pas?", tectonics menjawab "apa yang menahannya, dan apakah sambungannya terlihat?".

---

## 34. Articulation dan depth grammar: lapisan kedalaman

**User:** mengirim gambar "Geometric articulation & depth grammar": *flat facade* (jendela persegi gelap di permukaan dinding) vs *articulated facade* (opening, reveal, jamb, frame, glazing, mullion, sill, shadow depth). Disebut sebagai salah satu alasan bangunan terlihat seperti prototipe Three.js.

**Claude:** sebagian sudah disentuh dari sisi lain:

| Di gambar | Sudah dibahas sebagai |
|---|---|
| Kedalaman dari bentuk, bukan warna | Corrugated: geometri, bukan tekstur (10, 12) |
| Tepi yang menangkap cahaya | Bevel (5) |
| Bentuk peralihan antar-lapisan | Junction (30) |
| Detail jauh cukup palsu | Normal map, LOD (5, 13) |

**Yang baru:** flat facade adalah ciri prototipe: tanpa kedalaman dan bayangan, mata membacanya palsu. Articulated facade menyusun bukaan dalam lapisan yang mundur bertahap:

| Lapisan | Arti | Fungsi visual |
|---|---|---|
| Opening | Lubang di dinding | Dasar bukaan |
| Reveal | Sisi tebal dinding di dalam lubang | Menunjukkan ketebalan dinding |
| Jamb | Sisi kiri/kanan kusen | Tepi vertikal |
| Frame | Kusen yang sedikit menonjol | Garis tepi penangkap cahaya |
| Glazing | Kaca, mundur dari permukaan | Bidang paling dalam |
| Mullion | Batang pembagi kaca | Ritme dan skala |
| Sill | Ambang bawah menonjol keluar | Garis cahaya + bayangan di bawahnya |
| Shadow depth | Bayangan di dalam reveal | Membuat semuanya terbaca "dalam" |

**Depth grammar:** aturan seberapa jauh setiap lapisan maju/mundur (misal kaca mundur 10 cm, sill menonjol 5 cm, frame menonjol 2 cm), dipakai ulang agar konsisten.

**Penting:** jangan articulate yang memang datar. Cat, kode container, logo, marka jalan tetap datar (seperti `markaKode` dan `logo` sekarang).

**Penerapan di pelabuhan:** jendela anjungan kapal (frame, kaca miring, visor), porthole (cincin frame, kaca mundur), kabin crane/pos jaga/gudang, panel pintu container (sudah sebagian), tutup palka dengan **coaming** (dinding tepi yang menonjol).

**Beban** (mekanisme bagian 13): jendela berulang → instancing; dari jauh → LOD jendela datar + normal map. Istilah terkait: **ambient occlusion (AO)**, bayangan halus di sudut dan celah yang membuat reveal terlihat dalam tanpa matahari langsung.

**Ringkas:** tectonics menjawab "apa yang menahannya", articulation menjawab "seberapa dalam lapisannya".

---

## 35. Lapisan dari geometry sampai hasil render

**User:** mengirim gambar tiga lapisan: *Geometry* (vertices & topology) → *Mesh* (form & materials) → *Rendered result* (shaders & lighting), dengan tabel geometry, topology, mesh, material, shader, texture, lighting, assembly; serta catatan bahwa Three.js menyediakan `BufferGeometry`, `ExtrudeGeometry` (termasuk bevel), dan material PBR `MeshStandardMaterial`, tetapi tidak otomatis tahu bagaimana jendela seharusnya terpasang pada dinding.

**Claude:** hampir seluruhnya rangkuman yang sudah dibahas: vertex/face/mesh/material (5), texture normal/displacement (5), assembly (18, 28, 33), `ExtrudeGeometry` (10, 14, bug bevel 31), lapisan WebGL → Three.js → kode (11).

**Istilah baru:**
- **Topology:** cara titik dan segitiga saling tersambung, bukan sekadar letaknya. Menentukan pencahayaan mulus, bisa ditekuk rapi, dan keberhasilan vertex welding (30).
- **Shader:** program kecil di GPU yang menghitung posisi akhir titik dan warna akhir piksel. Material Three.js adalah shader siap pakai.
- **PBR (Physically Based Rendering):** material meniru fisika cahaya. **Albedo** = warna dasar tanpa cahaya/bayangan; **roughness** = kasar/licin (mengatur kilau; sudah dipakai di `paint`); **metalness** = logam atau bukan.
- **Silhouette:** garis luar bentuk sebagai bayangan hitam, yang pertama dibaca mata dari jauh. Bevel memengaruhi kilau tepi; silhouette ditentukan bentuk besar (rusuk, tiang, lapisan menonjol).
- **Transform:** gabungan posisi, rotasi, skala. Joint proyek pada dasarnya transform yang dibatasi min/max.

**Kalimat terpenting:** Three.js menyediakan **bahan** (geometri, material, cahaya); **pengetahuan cara merakit** (tectonics, articulation, aturan bevel per material, mate/constraint) harus ditulis sendiri. Lapisan pengetahuan ini yang membedakan prototipe dari aset yang terasa nyata, dan kumpulan aturannya layak dijadikan skill nanti.

**User:** minta temuan yang belum tercatat dicatat.

---

## 36. Alat bantu hemat token: Playwright, CodeGraph, agy-fast

**User:** apakah Playwright, CodeGraph, dan agy-fast (github.com/INK-Q/agy-fast) membantu mengirit token?

**Claude:** ketiganya membantu untuk hal berbeda; untuk proyek yang masih kecil penghematannya belum besar. Kebiasaan kerja (bagian 29) tetap paling berpengaruh.

**Playwright** (pengendali browser otomatis): tergantung cara pakai.
- Mengirit jika dipakai sebagai **skrip** yang berjalan sendiri dan hanya mengeluarkan laporan teks singkat (misal cek QC otomatis).
- Bisa boros jika dipakai lewat MCP untuk menjelajah halaman langkah demi langkah (isi halaman ±2 ribu token atau screenshot setiap langkah).
- Cocok untuk render video (bagian 26) dan QC otomatis versi browser; untuk cek tabrakan, Node tanpa browser tetap lebih ringan.

**CodeGraph** (indeks kode): satu pertanyaan langsung mengembalikan potongan kode relevan beserta hubungan antarfungsi, tanpa cari-buka file berulang.
- Sekarang (±10 file, sudah memakai `grep`) penghematannya kecil.
- Terasa saat ada puluhan aset, helper, skenario (misal "bagian mana saja yang memakai `rbox`?").
- Proyek belum diindeks; keputusan user (`codegraph init`). Indeks di folder sesi ikut terhapus bila sesi dihapus.

**agy-fast** (dibaca dari halaman GitHub-nya, 7 Desember 2026):
- Plugin untuk **Google Antigravity**, bukan Claude Code. Lima alat yang menggabungkan pencarian, baca potongan file, edit banyak file, dan cek build menjadi lebih sedikit langkah, plus ringkasan folder kerja ≤1,5 KB di awal sesi. Model tidak berubah.
- Klaim: giliran −34%, kuota −31%, dari transkrip penulis sendiri dengan sampel kecil; data mentah tidak dipublikasikan, ada alat benchmark untuk menguji di transkrip sendiri.
- Perhatian: `apply_edits` menulis langsung ke file proyek; README menyarankan `agy --dangerously-skip-permissions` (mematikan konfirmasi izin; disarankan **tidak** dipakai karena bertentangan dengan cara kerja user); klaim "pemeriksaan keamanan berurutan menjadi 1/N" perlu dicek; instal lewat `curl … | sh`, baca skripnya dulu.
- Kesimpulan: bisa dicoba jika benar memakai Antigravity, diuji dengan benchmark-nya sendiri, tanpa opsi skip-permissions.

| Cara | Perkiraan dampak di proyek ini |
|---|---|
| Sesi baru per aset/topik besar | Besar |
| Perintah tegas + gabung revisi dalam satu pesan | Besar |
| Verifikasi lewat teks, bukan screenshot | Besar (sudah dipakai) |
| Cek QC otomatis lewat skrip (Node/Playwright) | Sedang |
| CodeGraph | Kecil sekarang, sedang nanti |
| agy-fast | Belum terbukti; hanya untuk Antigravity |

**User:** minta dicatat.

---

## 37. Aspal dan marka jalan: tekstur

**User:** aspal atau marka jalan yang terlihat mirip tekstur itu mekanismenya bagaimana? Bukankah berat jika memakai tekstur asli?

**Claude:** sebagian mekanisme lama: marka termasuk "yang memang datar" (34), detail permukaan lewat tekstur (5), roughness PBR (35).

**Beban tekstur:** tekstur tidak menambah segitiga, tetapi memakai memori GPU (1024² ±5 MB, 4096² ±85 MB). Yang berat adalah tekstur besar unik; tekstur kecil yang diulang (**tiling**) murah. Proyek ini tanpa file referensi, jadi tekstur dibuat oleh kode.

**Kondisi `quay.js`:** aspal = warna rata, `roughness 0.95`, tanpa tekstur (terlihat seperti plastik). Marka putih = geometri tipis dengan `polygonOffset`. Pita kuning-hitam = `canvasTexture` diulang.

**Aspal prosedural:**
1. Tekstur **noise** dari kode → tiga peta: albedo (bintik agregat), roughness (bagian aus lebih licin), normal/bump (permukaan bergerindil).
2. **Dua skala** agar pengulangan tidak terlihat: detail kecil diulang rapat + variasi besar tidak berulang (bercak, bekas ban, tambalan).
3. Alternatif: **noise di shader** (dihitung GPU per piksel, tanpa memori tekstur, tanpa pengulangan, kode lebih rumit).

**Marka jalan:**

| Cara | Kelebihan | Kekurangan |
|---|---|---|
| Geometri tipis di atas aspal (sekarang) | Tajam dari dekat | Satu mesh per marka; rawan z-fighting |
| Digambar di tekstur aspal | Nol mesh tambahan | Perlu tekstur unik, kurang tajam |
| Decal | Bisa diberi efek aus | Perlu pengaturan lapisan |

**Z-fighting:** dua permukaan di ketinggian sama membuat GPU bingung mana yang di depan → berkedip belang. Solusi: `polygonOffset` (sudah dipakai) atau angkat marka 1–2 mm (cat thermoplastic memang timbul). Marka nyata: efek aus dengan noise, roughness sedikit lebih rendah dari aspal.

**User:** "Z-fighting" dan "polygonOffset" menarik, karena beberapa aset pernah terlihat flicker berkedip.

---

## 38. Z-fighting dan permukaan lingkungan berlapis

**Pelurusan:** z-fighting bukan tabrakan.

| | Tembus (17) | Z-fighting |
|---|---|---|
| Yang terjadi | Volume saling masuk | Dua permukaan di bidang yang persis sama |
| Gejala | Bagian menembus | Belang berkedip saat kamera bergerak |
| Penyebab | Posisi/pivot salah | GPU tidak bisa memutuskan mana di depan |

**Empat penyebab:** (1) dua muka di bidang sama → `polygonOffset` atau angkat 1–2 mm; (2) kotak yang menempel persis → beri jarak kecil atau jangan buat sisi tersembunyi; (3) rentang kamera terlalu lebar (`near` terlalu kecil, `far` sangat jauh seperti laut sampai cakrawala) → naikkan `near` atau **logarithmic depth buffer**; (4) pelat tipis sejajar → seperti nomor 1.

**User:** saran untuk environment? Aspal dan dermaga polos terasa aneh; curah kering minimal ada pasir, area batu bara ada pudar hitam, tanker ada minyak. Gradasinya bagaimana?

**Claude: material berlapis.**
```
lapisan dasar (aspal / beton / pelat baja)
+ detail kecil (butiran, pori)          → diulang, murah
+ variasi besar (bercak, tambalan)       → tidak berulang
+ lapisan kotoran (pasir / batu bara / minyak) → di tempat tertentu, lewat mask
```
**Mask:** peta hitam-putih yang menentukan di mana dan seberapa tebal kotoran.

| Kotoran | Albedo | Roughness | Tambahan |
|---|---|---|---|
| Pasir / curah kering | Lebih terang, kekuningan | Naik (kusam) | Gundukan kecil di sudut dan kaki dinding (heightfield, 23) |
| Debu batu bara | Menggelap ke hitam | Naik (hitam kusam) | Paling pekat dekat hopper/conveyor |
| Minyak (tanker) | Menggelap, kecokelatan | **Turun** (mengilap basah) | Genangan terbaca dari pantulan |

Batu bara dan minyak sama-sama gelap, tetapi roughness berlawanan: itu yang membedakan debu kering dari tumpahan basah.

**Gradasi alami (empat aturan):**
1. **Sumber + falloff:** paling pekat di sumber, memudar halus (`smoothstep`).
2. **Tepi dipecah noise:** batas pudar tidak berbentuk lingkaran sempurna (paling berpengaruh).
3. **Arah:** condong mengikuti angin atau jalur ban truk.
4. **Menumpuk di sudut:** pojok, kaki dinding, celah (konsep AO, 34).

**Cara membuat:** canvas texture per zona (mudah, deterministik dengan seed, cocok render); shader berlapis (tanpa batas resolusi, bisa dianimasikan, rumit); decal untuk noda lokal (rawan z-fighting).

**Saran:** satu **kit permukaan** dipakai ulang, misalnya `permukaan({ dasar: 'aspal', kotoran: [{ jenis: 'batuBara', pusat, radius, kekuatan }] })`, memakai seed. Bonus (single source of truth, 18): jumlah muatan yang dibongkar bisa menggerakkan `kekuatan` kotoran, sehingga area makin kotor seiring skenario (24).

---

## 39. Terrain

**User:** kalau soal terrain?

**Claude:** hampir seluruhnya mekanisme lama dalam skala lebih luas: heightfield (23), material berlapis + mask (38), LOD (13), raycast (22), seed (26).

**Terrain di pelabuhan sedikit tetapi terlihat:** area pelabuhan hampir semuanya datar buatan. Terrain alami muncul di **dasar laut** (bathymetry: alur pelayaran yang dikeruk, lereng ke dermaga), **garis pantai**, **breakwater** (sebenarnya struktur, lihat 40), dan **latar belakang** (bukit, kota; cukup siluet).

**Membentuk tinggi: fBm (fractal Brownian motion)** = noise ditumpuk beberapa **octave** (bukit besar + punggungan sedang + gundukan kecil). Lalu **flatten**: area dermaga, jalan, lapangan penumpukan dipaksa rata dengan tepi melandai (falloff), sesuai kenyataan urugan.

**Pewarnaan otomatis (splat map):** mask dari aturan ketinggian (bawah air lumpur/pasir laut, garis pantai pasir basah, atas rumput/tanah), kemiringan (curam = batu/tanah terbuka), dan aturan pelabuhan (dekat area kerja = debu). Bentuk bisa diubah tanpa melukis ulang.

**Garis pantai:** warna air ikut kedalaman (dangkal terang, dalam gelap), **foam** di garis pertemuan, pita pasir basah (lebih gelap dan mengilap).

**Beban:** **chunk** (petak dekat detail, jauh kasar); latar belakang siluet; untuk render video detail hanya di area yang terlihat kamera.

---

## 40. Pemecah ombak: struktur, bukan terrain

**User:** pemecah ombak misalnya butuh terrain?

**Claude:** tidak. **Breakwater** adalah struktur buatan yang **berdiri di atas terrain** (dasar laut). Mekanismenya lama: sweep (21, 30), instancing (13), tectonics (33).

**Susunan rubble mound (penampang trapesium berlapis):**
```
              ┌──crown wall──┐        ← dinding beton di puncak
         ▲▲▲▲▲│              │▲▲▲▲▲   ← armour layer: batu besar / tetrapod
       ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓    ← underlayer: batu sedang
~~~~~▓▓▓▓▓▓▓▓▓▓▓▓ core ▓▓▓▓▓▓▓▓▓▓▓▓~~~~ ← inti   (muka air)
══toe══════════ dasar laut ═════════toe═ ← kaki pengunci
```

| Lapisan | Teknik |
|---|---|
| Inti + underlayer | Sweep profil trapesium sepanjang jalur |
| Armour | Instancing 3–5 bentuk batu/tetrapod, acak dengan seed |
| Penempatan armour | **Surface sampling** (Three.js: `MeshSurfaceSampler`) |
| Crown wall | Extrusion profil dinding |
| Dasar laut | Heightfield di sekitar kaki saja |

**Agar nyata:** busa di garis air, batu basah di bawah garis air, **zona pasang surut** (pita gelap berlumut), rotasi tetrapod benar-benar acak. **Hemat:** buat hanya bagian di atas air + sedikit di bawahnya. **Varian:** **caisson breakwater** (kotak beton raksasa berjajar, dinding tegak).

---

## 41. Membuat aset pemecah ombak (`breakwater.js`)

**User:** "coba kita buat pembatas pemecah ombak", dari pengalamannya bentuknya seperti tumpukan batu.

**Claude membuat aset `breakwater.js`** (kode QC **P**, tipe rubble mound):

| Bagian (nama QC) | Teknik | Keterangan |
|---|---|---|
| `inti` | Sweep profil trapesium (Extrude diputar) | Melebar ke dasar laut; teras kecil tempat batu terbawah bertumpu |
| `kepalaInti` | Lathe setengah putaran | Ujung bulat menghadap laut |
| `batuArmour` / `tetrapod` | Instancing, acak dengan seed | Batu = ikosahedron diacak dan dipipihkan; tetrapod = 4 kaki kerucut terpancung |
| `lapisanBawah` | Instancing batu low-poly | Hanya terlihat dari celah (hemat segitiga) |
| `jalanPuncak`, `jalanKepala`, `dindingGelombang` | Kotak/silinder beton | Jalan inspeksi + crown wall (lihat bagian 43: ini asumsi) |
| `daratan (konteks)` | Kotak beton | Pangkal menempel daratan (tectonics) |

**Detail:** zona pasang surut lewat warna per batu (`setColorAt`, tanpa tekstur); batu diacak posisi/rotasi/ukuran dengan seed; armour hanya sampai 3 m di bawah air; pusat batu sedikit tenggelam ke selubung agar bertumpu.

**Parameter:** panjang, kedalaman, tinggi dan lebar puncak, kemiringan, jenis armour, ukuran armour, batas bawah armour, dinding puncak, kepala bulat, seed. **Joint:** `pasang` (demo air naik-turun). **Socket:** `lampuNavigasi`, `pangkal`. Tidak ikut Galeri (punya laut sendiri).

**Hasil cek otomatis (teks, raycast dari setiap batu ke penopangnya):**
- Masalah ditemukan dan diperbaiki: inti dan kepala bulat **terbalik arah mukanya** (sisi luar menghadap ke dalam, tidak tergambar dari luar). Penyebab: pencerminan `scale(1, 1, -1)` membalik urutan segitiga; urutan titik profil lathe terbalik. Perbaikan: hanya rotasi tanpa cermin; profil lathe diurut dari kaki ke pusat puncak.
- Batu melayang: 0 di ketiga variasi (batu, tetrapod, tanpa dinding). Baris terbawah terbenam ±10 cm di teras (bertumpu).
- Beban: ±100 ribu segitiga untuk ±2.000 batu. Console tanpa error.
- Live reload sempat memuat ulang tab cek di tengah pengecekan; cek diulang.

**Pelajaran:** **arah muka (face winding)**. Cermin dengan skala negatif membalik muka segitiga; renderer hanya menggambar sisi depan, sehingga bentuk "hilang" dari luar. Ini bisa dideteksi otomatis dengan raycast dari luar.

---

## 42. Generator (procedural generation)

**User:** pernah mendengar "generator", apakah cocok untuk tumpukan acak?

**Claude:** cocok, dan pemecah ombak sudah memakai generator (mekanisme yang sudah ada, belum diberi nama).

**Generator** = kode yang menghasilkan bentuk dari aturan + parameter + seed (**procedural generation, PCG**). Di `breakwater.js`: generator bentuk (`rockGeometry`, 4 variasi batu) dan generator penempatan (`scatter`). Berbeda dengan "generator function" (`function*`) di JavaScript.

| Cara tumpukan acak | Prinsip | Hasil | Beban |
|---|---|---|---|
| Scatter terstruktur (sekarang) | Grid digeser acak | Rapat, dari dekat bisa terlalu teratur | Sangat ringan |
| **Poisson disk sampling** | Titik acak dengan jarak minimum | Acak alami tanpa tumpuk/lubang besar | Ringan |
| **Relaxation** | Batu tumpang-tindih didorong menjauh berulang | Mengurangi saling tembus | Ringan |
| **Physics drop + bake** | Batu dijatuhkan physics engine sampai diam, lalu direkam | Paling alami, saling mengunci | Berat saat dibuat, nol saat diputar |

Physics drop + bake = contoh nyata bagian 22–24 (fisika sekali, hasil di-bake, tetap deterministik).

**Saran:** scatter cukup untuk kamera jauh/sedang; Poisson + relaxation jika dari dekat terlalu teratur; physics drop + bake untuk close-up sinematik di ruas yang disorot. Generator lain di proyek: terrain (fBm), lapangan penumpukan container, kotoran permukaan, kota latar belakang. Pola selalu: aturan + parameter + seed.

---

## 43. Asal bentuk: referensi atau kesimpulan?

**User:** `P:jalanKepala`, `P:jalanPuncak`, `P:dindingGelombang`: bentuknya disimpulkan atau dari referensi? Jika referensi, dalam bentuk apa (memori, gambar, catatan)?

**Claude:** disimpulkan, bukan dari referensi. Tidak ada gambar, catatan, atau pencarian web. Sumbernya pengetahuan umum dari pelatihan model ("ingatan" tentang buku teknik pantai dan contoh pelabuhan), bukan memori proyek, dan tidak bisa ditunjuk sumbernya satu per satu.

| Bagian | Pengetahuan umum | Murni asumsi |
|---|---|---|
| `dindingGelombang` | Banyak rubble mound memakai crown wall di sisi laut | Tinggi 1,5 m, tebal 1 m, kotak tegak; aslinya sering melengkung ke laut (recurved) atau bertangga |
| `jalanPuncak` | Puncak sering diberi jalan inspeksi | Tebal 0,6 m, lebar mengikuti puncak inti |
| `jalanKepala` | — | Setengah lingkaran beton; aslinya kepala biasanya tetap tumpukan armour, kadang dengan alas kecil untuk menara lampu |

**Pelanggaran aturan bagian 32:** asumsi tidak ditandai terbuka di kode. Selain itu, pengalaman user "tumpukan batu" dan banyak breakwater pelabuhan Indonesia **tanpa** dinding dan jalan beton, jadi default `dindingPuncak` mungkin seharusnya mati.

**Pilihan perapian (menunggu user):** (1) tandai asumsi di kode; (2) ubah default `dindingPuncak` mati; (3) pakai foto referensi user dengan skala 1:1; (4) kepala menjadi tumpukan armour penuh dengan alas kecil untuk socket `lampuNavigasi`.

**User:** minta semua dicatat lengkap sebelum melanjutkan pembahasan itu.

---

## 44. Celah antara `jalanPuncak` dan `jalanKepala`

**User:** kenapa bevel `P:jalanPuncak` berbeda dengan `P:jalanKepala`, sehingga saat di-zoom terlihat celah tembus sampai air?

**Claude:** mekanisme lama (junction, 30; alur V di pertemuan kotak ber-bevel, 31 poin 4), diperparah karena dua bagian dibuat dengan dua generator bentuk berbeda:

| | `jalanPuncak` | `jalanKepala` |
|---|---|---|
| Dibuat dengan | `rbox` → `RoundedBoxGeometry` | `CylinderGeometry` setengah lingkaran |
| Tepi | Semua 12 tepi dibulatkan 4 cm, termasuk ujung yang menempel | Tajam, tanpa bevel |
| Sisi potong | — | Bidang datar di garis potong **tidak dibuat** (silinder parsial Three.js terbuka) |

**Di sambungan:** (1) alur V di atas (ujung kotak melengkung turun, tepi silinder tajam); (2) takik di dua sudut yang tidak tertutup, tembus ke sela batu armour sampai air; (3) silinder terbuka di sisi potong, bagian dalamnya tidak tergambar (hanya sisi depan, 41), terlihat tembus.

**Akar masalah umum:** `rbox` membulatkan semua tepi, termasuk yang menempel ke bagian lain. Di dunia nyata jalan badan dan kepala dicor menyatu sebagai satu pelat. **Aturan: bevel hanya untuk tepi yang terlihat (exposed); tepi yang menempel tidak di-bevel, atau kedua bagian dijadikan satu bentuk.**

| Perbaikan | Prinsip | Catatan |
|---|---|---|
| 1. Satu bentuk utuh (disarankan) | Garis luar persegi panjang + setengah lingkaran ("stadion"), di-extrude sekali | Sesuai kenyataan; perlu perbaikan bug `extrude` dulu (31) |
| 2. Tumpang-tindih | Kotak diperpanjang masuk ke silinder | Cepat tetapi hanya menutupi; rawan z-fighting |
| 3. Bevel selektif | Helper yang bisa memilih tepi | Berguna untuk aset lain, kerja paling banyak |

Terkait bagian 43: jalan kepala sendiri adalah asumsi; jika kepala menjadi tumpukan armour penuh, sambungan ini hilang.

---

## 45. Slop dan alur berbasis referensi

**User:** masalah-masalah ini bisa disebut **slop**. Jika nanti memberi referensi 2–4 gambar dari beberapa sudut, dan AI dianggap mengerti tetapi masih ada slop, apakah perlu aturan dan penilaian tentang bentuk dan gerak yang seharusnya, bukan berdasarkan asumsi?

**Claude:** perlu. Gambar saja tidak cukup; yang menghilangkan slop adalah aturan + spesifikasi tertulis + pemeriksaan.

**Kenapa slop tetap muncul:** bentuk ditulis sebagai kode tanpa melihat hasil render; 2–4 gambar tidak menunjukkan bagian tersembunyi, sambungan dalam, ketebalan, dan gerak (diisi asumsi). Masalahnya bukan kurang paham, tetapi tidak ada titik periksa antara "saya kira" dan "sudah benar".

**Alur: spesifikasi dulu, baru bangun.**
1. **User kirim referensi:** 2–4 gambar (depan, samping, atas, serong ¾); benda berukuran pasti sebagai penggaris skala 1:1; close-up sambungan; untuk gerak: video pendek atau foto beberapa posisi.
2. **Claude buat lembar spesifikasi tertulis (tanpa kode),** setiap baris berlabel asal: 📷 terlihat di gambar, 📐 standar/pengetahuan umum, ❓ asumsi.

   | Bagian | Ukuran | Material / transisi | Ditopang oleh | Gerak | Asal |
   |---|---|---|---|---|---|
   | jalanPuncak | lebar 5 m, tebal 0,6 m | beton, chamfer | inti | — | 📷 gambar 2 |
   | dindingGelombang | tinggi 1,5 m | beton, profil melengkung | jalanPuncak | — | 📐 standar umum |
   | kepala | — | tumpukan armour | inti | — | ❓ asumsi |
3. **User periksa lembar itu** (koreksi di sini jauh lebih murah daripada membongkar kode).
4. **Bangun,** dengan asumsi ditandai di kode.
5. **Periksa:** cek otomatis (skrip, teks) untuk slop teknis; cek visual user dengan viewer pada **sudut kamera yang sama dengan foto referensi**, dibandingkan berdampingan.

**Aturan anti-slop (bisa dicek otomatis):**

| Aturan | Slop yang pernah terjadi |
|---|---|
| Tidak ada bagian melayang (tectonics) | camKeeper, mata tali |
| Tidak saling tembus di seluruh rentang gerak | engsel dan batang pengunci container |
| Arah muka menghadap keluar | inti breakwater terbalik |
| Tidak ada bentuk terbuka (mesh tertutup) | silinder setengah tanpa sisi potong |
| Bevel hanya di tepi terlihat | celah `jalanPuncak` ↔ `jalanKepala` |
| Tidak ada permukaan sejajar berimpit | z-fighting |
| Ukuran sesuai spesifikasi (toleransi) | bevel `extrude` membesarkan 2 cm |
| Semua asumsi ditandai | jalan dan dinding breakwater |

Ini **definition of done** (18) yang dibuat konkret; penilaian lulus/gagal per aturan, bukan "kelihatannya bagus".

**Khusus gerak:** setiap joint dicatat sumbu, pivot, batas min/max, apa yang membatasinya (mentok di mana), dan asalnya (📷/📐/❓). Skrip memutar joint dari min ke max dan memeriksa tabrakan di setiap langkah (kinematic first, 18).

**Ringkas:** referensi mengurangi asumsi; spesifikasi berlabel membuat sisa asumsi terlihat sebelum dibangun; aturan + cek otomatis menangkap slop teknis; cek visual dari sudut foto menangkap sisanya.

---

## 46. Temuan dari diskusi dengan LLM lain

**User:** menempelkan jawaban LLM lain atas pertanyaannya (kira-kira: bagaimana agar AI menerjemahkan gambar referensi kapal tanker LNG menjadi kode Three.js WebGPU prosedural tanpa `.glb`), meminta dipelajari dan dipilah yang layak dicatat. Pembahasan pemilihan gaya low-poly **tidak dicatat** atas permintaan user (itu uji coba perbandingan gaya di LLM tersebut).

**Sudah dibahas sebelumnya:** bagian tersembunyi dikarang AI (43, 45); rasio ukuran/skala (32); detail geometri vs disederhanakan (13, 34); 1 unit = 1 m; group dan pivot per bagian (5, 16); roughness/metalness (35); InstancedMesh (13, 41); bangun bertahap (18, 45).

**Pelurusan atas jawaban itu:**
1. "Z-fighting / clipping" digabung, padahal berbeda (38): clipping = volume masuk; z-fighting = permukaan berimpit. Menyebut posisi relatif mencegah clipping, tidak z-fighting.
2. "Sediakan fallback WebGPU": `WebGPURenderer` versi baru Three.js otomatis jatuh ke WebGL2.
3. "4 tangki kubah/membran": dua tipe kapal LNG yang bentuknya sangat berbeda. **Moss** = 4–5 bola besar menonjol di atas dek; **membran** = tangki prismatik di dalam lambung, dari luar dek rata dengan trunk memanjang. Referensi yang menentukan (contoh pentingnya label 📷/❓).
4. Tidak dibahas sama sekali: aturan pemeriksaan, penandaan asumsi, rig (joint, socket). Fokus ke cara membuat, belum cara memastikan benar.

**Yang baru dan layak dicatat:**
1. **Flat vs smooth shading:** flat = satu arah cahaya per segitiga (bersegi); smooth = dihaluskan antar-segitiga (silinder tampak bulat walau segmen sedikit). Pilih per bagian; lambung/tangki smooth 12–24 segmen.
2. **Konvensi arah kapal** (diputuskan sebelum kapal pertama): misalnya haluan (bow) +Z, buritan (stern) −Z, kiri kapal (port) +X, kanan (starboard) −X, garis air y = 0. Ditulis di spesifikasi, dipakai semua kapal, agar socket/joint konsisten dan skenario bersandar tidak tertukar sisi.
3. **Kunci pencahayaan dan latar** untuk QC dan render: perbedaan warna/roughness memang dari material, bukan lampu.
4. **WebGPU dan TSL** (keputusan, bukan langkah sekarang): TSL = Three Shading Language, cara menulis shader di JavaScript untuk WebGPU, relevan untuk kit permukaan dan shader noise (37–38). Konsekuensi: Three.js naik versi, viewer dan material khusus disesuaikan; aset prosedural umumnya tetap jalan. Saran: tetap WebGL selama fokus aset; pertimbangkan WebGPU saat shader lingkungan atau performa adegan besar.
5. `MeshPhysicalMaterial`: material PBR lanjutan (clearcoat, kaca).

---

## 47. Mode Dunia: aset → dunia → skenario

**User:** selain mode per aset dan Galeri, bagaimana jika ada world/map besar untuk melihat tata letak pelabuhan dan aset di dalamnya, bisa digerakkan atau tidak (opsional)? Simulasi nanti tergantung kebutuhan: bongkar muat container di dermaga, bongkar muat truk di gudang, jembatan timbang, segala aspek kegiatan industri maritim (jenis rangkaian, flow, alat, kendaraan, keterhubungan, apa menggunakan apa, fleksibilitas objek sesuai kenyataan).

**Claude:** mekanisme sebagian besar sudah ada: socket (28), single source of truth (18), scripted (24), LOD/instancing (13), generator (42). Yang baru: cara menyusunnya dalam skala pelabuhan.

| Tingkat | Pertanyaan | Status |
|---|---|---|
| 1. Aset | Bentuk, bagian bergerak, titik sambung | Ada (per aset + Galeri) |
| 2. Dunia (layout) | Ditaruh di mana, terhubung lewat apa | Belum |
| 3. Skenario (flow) | Siapa melakukan apa, memakai apa, urutannya | Belum |

Pemisahan ini membuat satu aset dan satu dunia dipakai untuk banyak skenario.

**Dunia dari data (data-driven layout):**
```
zona: dermagaContainer   → posisi, panjang, tambatan, rel crane
zona: lapanganPenumpukan → blok, baris, tingkat tumpukan
zona: gerbang            → jembatan timbang, pos pemeriksaan
zona: gudang (CFS)       → pintu muat truk
zona: dermagaCurah       → hopper, conveyor, lapangan curah
zona: jettyTanker        → manifold, pipa
breakwater, alur pelayaran, kolam pelabuhan
jaringan jalan           → titik & ruas penghubung semua zona
```
Jaringan jalan = **graf** (titik: simpang, gerbang, pintu gudang, bawah crane; ruas: jalan). Truk cukup diberi tujuan; rute dicari lewat graf.

**"Apa menggunakan apa": socket bertipe.**

| Socket bertipe | Dimiliki oleh | Menerima |
|---|---|---|
| `twistlock` (4 titik sudut ISO) | spreader, chassis truk, kapal, tumpukan | container |
| `tali tambat` | bollard ↔ chock kapal | tali |
| `hopper` | grab ↔ hopper ↔ bak truk | curah |
| `manifold` | jetty ↔ tanker | pipa/lengan muat |
| `jalur roda` | jalan, rel crane, jembatan timbang | truk, crane |

Terbentuk peta hubungan (STS crane memakai spreader → mengangkat container → diletakkan di chassis; truk melewati jembatan timbang → ke lapangan → RTG mengangkat ke tumpukan). Fleksibel sesuai kenyataan: alat untuk dua jenis muatan cukup ditambah tipe socket.

**Flow = rantai langkah (scripted, 24).** Contoh impor container: kapal sandar → STS angkat → truk → lapangan (graf jalan) → RTG ke tumpukan → (hari lain) truk luar masuk gerbang → jembatan timbang → ambil → keluar. Skenario lain memakai dunia dan aset yang sama dengan rantai berbeda.

| Mode gerak (opsional) | Isi | Guna |
|---|---|---|
| Diam | Tata letak, pose awal | Periksa denah dan proporsi |
| Hidup ringan | Demo looping tiap aset | Pelabuhan terasa hidup |
| Skenario | Satu flow, kamera mengikuti | Render video |

**Beban:** kamera jauh → aset jadi kotak/siluet, ribuan container lewat instancing; kamera dekat → hanya zona itu detail; pindah zona → kamera terbang ke zona (seperti tombol fokus).

**Urutan disarankan (belum dikerjakan):** (1) model domain tertulis (zona, aset, tipe socket, hubungan), diperiksa user; (2) blockout dunia kecil dari aset yang ada, aset belum ada diganti kotak bertanda; (3) dunia tumbuh mengikuti aset baru; (4) skenario pertama setelah aset satu flow lengkap.

---

## 48. Skill lintas industri

**User:** catatan memori terfokus pelabuhan karena idenya di sana; apakah skill yang dibuat nanti bisa dipakai di industri lain?

**Claude:** bisa, asal dipisah menjadi lapisan. Sebagian besar yang dipelajari adalah ilmu membuat aset 3D prosedural yang benar; pelabuhan hanya kasus pertama.

| Lapisan | Isi | Lintas industri? |
|---|---|---|
| Inti: cara membuat aset | Bevel per material, tectonics, articulation, junction, extrusion/lathe/sweep/loft, shading, generator + seed, LOD/instancing | Ya |
| Inti: cara memastikan benar | Spesifikasi berlabel, aturan anti-slop, cek otomatis, QC visual dari sudut foto, definition of done | Ya |
| Inti: rig dan gerak | Joint, socket bertipe, `demo(t)`, kinematic first, scripted vs simulated, bake, render offline | Ya |
| Inti: dunia dan flow | Layout dari data, zona, graf jalan, apa memakai apa, rantai langkah | Ya |
| Domain: pelabuhan | ISO container, bollard, fender, breakwater, STS/RTG, bongkar muat, curah, tanker | Tidak |

Bentuk skill nanti: **satu skill inti + satu skill domain per industri.** Contoh pemakaian ulang: pergudangan/logistik, pertambangan (curah, conveyor, angle of repose), rail yard, pabrik (robot lengan = joint), bandara (garbarata teleskopik), migas (manifold, tangki).

**Syarat agar portabel:** ditulis sebagai file markdown di folder proyek (memori Claude tidak terbaca alat lain); aturan inti tanpa nama benda pelabuhan; contoh boleh dari pelabuhan.

**Jawaban user atas pertanyaan Claude:**
1. Industri lain yang dibayangkan: militer, pabrik pembuatan khusus, bongkar muat gudang, sejarah (strategi perang, bangunan zaman lampau), "apapun aspek simulasi objek".
2. Tujuan video: pembelajaran/edukasi berbasis simulasi di industri terkait.
3. Skill harus lintas alat.
4. **Fokus sekarang tetap uji coba di industri maritim.**

**Implikasi ke cara kerja sekarang:**
- Sejarah/militer kuno: label asal (📷/📐/❓) jauh lebih penting; sumber berupa catatan sejarah, rekonstruksi, asumsi; penonton edukasi perlu bisa membedakan bukti dari rekonstruksi.
- Edukasi: butuh kejelasan alur. Bagian bernama dan socket bisa jadi label di video; flow sebagai rantai langkah bisa jadi narasi; kemungkinan perlu **mode tampilan edukasi** (bagian yang dijelaskan disorot, sisanya pudar).
- Lintas alat: aturan dan catatan penting harus berakhir sebagai markdown di folder proyek (`HISTORI.md` sudah memenuhi). Folder proyek sekarang adalah folder sementara milik sesi ini; jika dibawa ke alat lain, perlu dipindah ke folder tetap.

**User:** minta semua dicatat agar tidak lupa.

---

## 49. Susunan skill modular, WebGPU vs GLSL, anggaran performa, parameter

**User:** masih bingung harus WebGPU atau GLSL, tetap gaya toy-realistis prosedural; belum dibahas cara agar ringan dibuka di browser. Bagaimana urutan dan kategori skill (tidak semua harus terhubung): skill menentukan lingkup industri/market; skill mencari pengetahuan lengkap (flow, alur, keadaan); turunannya menentukan denah, bangunan, alat, perlengkapan sampai detail kecil yang saling terhubung; skill membuat objek. Tidak harus berurutan, tetap terstruktur, bisa dikustomisasi, dan AI selalu bisa menanyakan kemungkinan yang tidak terpikirkan antara relasi dan pengetahuan. Parameter ditentukan bagaimana? Skill adegan menyusul, tetapi tulangnya sudah disiapkan. Apakah bisa?

**Claude:**

**WebGPU vs GLSL bukan pilihan "atau":**

| Istilah | Apa itu | Lapisan |
|---|---|---|
| WebGL | Antarmuka browser ke GPU (dipakai sekarang) | Mesin |
| WebGPU | Penerus WebGL | Mesin |
| GLSL | Bahasa shader untuk WebGL | Bahasa shader |
| WGSL | Bahasa shader untuk WebGPU | Bahasa shader |
| TSL | Bahasa shader Three.js di JavaScript, diterjemahkan otomatis ke GLSL atau WGSL | Jembatan |

Gaya toy-realistis tidak bergantung pada mesin. Jangan menulis GLSL sendiri; pakai material standar agar perpindahan mudah. (Keputusan mesin dikaji ulang di bagian 50.)

**Ringan di browser: anggaran performa tertulis (performance budget):**

| Tuas | Cara |
|---|---|
| Render saat perlu | Gambar ulang hanya saat ada perubahan |
| Batasi resolusi piksel | Pixel ratio maks 1,5–2 |
| Anggaran bayangan | Area/resolusi dibatasi; benda kecil tanpa bayangan |
| Instancing + merge | Satu draw call untuk benda berulang/statis |
| LOD | Versi sederhana untuk benda jauh |
| Pakai ulang geometri dan material | Satu bentuk/material untuk bagian sama |
| Muat per zona | Mode Dunia hanya memuat zona yang dilihat |
| Anggaran per aset | Misal maks 50 ribu segitiga, 100 mesh; masuk aturan anti-slop |

**Peta skill (modular, masukan/keluaran berupa file markdown di proyek):**
```
0. Profil proyek (pengaturan bersama, bukan skill): gaya, skala, mesin, konvensi arah, anggaran, bahasa
1. Lingkup          → lingkup.md       industri, market, tujuan edukasi, penonton, batasan
2. Riset domain     → domain.md        flow, alat, kendaraan, standar, keadaan, sumber berlabel
3. Model domain     → model.md         zona, bangunan, alat, perlengkapan, relasi, socket bertipe
4. Spesifikasi aset → spek/<aset>.md   bagian, ukuran, parameter, joint, label asal
5. Bangun aset      → src/assets/…     mengikuti aturan inti
6. QC anti-slop     → laporan QC
7. Rakit dunia      → dunia.md + data
8. Adegan           → adegan/<nama>    (menyusul)
9. Render           → video            (menyusul)
Lintas semua: "pertanyaan kemungkinan"
```
**Tidak wajib berurutan:** setiap skill memeriksa file hulu; jika ada dipakai, jika tidak bertanya seperlunya atau lanjut dengan asumsi ❓ dan mencatat "perlu dicek". Kustomisasi lewat profil proyek per industri.

**Pertanyaan kemungkinan** (langkah terakhir setiap skill, disajikan sebagai pilihan untuk user): pemicu sebelum/sesudah, penopang, varian nyata, keadaan khusus (hujan, malam, pasang), kegagalan, relasi yatim (socket tanpa pemakai), pengetahuan yang tidak terpakai.

**Parameter** (diakui: parameter breakwater ditentukan dari pengetahuan umum tanpa aturan):

| | Kapan berubah | Contoh |
|---|---|---|
| Parameter | Sekali saat dibuat (beda antar-unit) | Ukuran container, panjang breakwater |
| Joint | Selama animasi | Sudut pintu, tekanan fender |
| Turunan | Dihitung dari yang lain | Tebal armour = 1,7 × ukuran batu |

Parameter layak dibuat jika lolos salah satu: (1) varian nyata, (2) terlihat berbeda di referensi, (3) dibutuhkan skenario. Jika tidak, konstanta. Setiap parameter dicatat dengan satuan, rentang nyata, default, label asal.

**Skill adegan:** fondasi sudah ada (joint berbatas, socket serah terima, `demo(t)`, scripted).

---

## 50. Mesin render dikaji ulang, struktur folder, katalog referensi, realisme, taksonomi

**User:** jangan mengandalkan "karena sudah jalan"; harus realistis untuk kebutuhan yang mungkin kompleks. Struktur file seperti apa (asumsi: folder sistem, skill, out seperti preview, rilis prototipe web)? Perlukah setiap referensi dicatat agar tidak dibaca ulang, semacam skill yang memetakan input dari pengalaman atau referensi? Parameter dan bentuk realistis sepertinya perlu skill; apakah fondasi gerak termasuk realisme? Apakah referensi merek/jenis membantu dan bisa diklasifikasikan?

**Mesin render menurut kebutuhan:**

| Kebutuhan | WebGL | WebGPU + TSL |
|---|---|---|
| Ribuan partikel curah | Terbatas, CPU | Compute shader di GPU |
| Dunia besar | Bisa dengan instancing | Lebih efisien |
| Kit permukaan, shader noise | GLSL | TSL, lebih mudah dirawat |
| Dukungan browser | Semua | Chrome/Edge; Safari/Firefox menyusul; `WebGPURenderer` jatuh otomatis ke WebGL2 |
| Render video headless | Paling aman | Risiko; perlu diuji |

Kesimpulan: arah realistis **WebGPU + TSL**. Saran: **uji coba kecil (spike)**: viewer ke Three.js terbaru + `WebGPURenderer`, cek 5 aset, render satu frame headless, bandingkan performa; pindah sebelum aset bertambah jika lulus. Pengetahuan dukungan browser Claude bisa tertinggal, jadi uji coba sekaligus verifikasi.

**Struktur folder usulan:**
```
proyek/
├─ README.md
├─ profil/profil-proyek.md
├─ skills/inti/, skills/domain/maritim/
├─ pengetahuan/ lingkup.md, domain/, model-domain.md, taksonomi.md
├─ referensi/ katalog.md, <aset>/ (foto, PDF, catatan)
├─ spek/<aset>.md
├─ src/ core/, assets/<kategori>/, dunia/, adegan/, viewer/
├─ tools/ qc/, render/
├─ out/ qc/, render/, web/   (bisa dihapus dan dibuat ulang)
└─ catatan/ HISTORI.md, keputusan.md
```
**Preview vs rilis web:** preview membaca kode sumber langsung + alat QC; rilis dibundel (misal Vite), alat QC dibuang, hasil di `out/web/`.

**Katalog referensi:** setiap referensi dibaca sekali lalu dicatat sebagai kartu (gambar mahal token):
```
REF-012  breakwater-pelabuhan-x-01.jpg
  jenis      : foto (dari user) | tanggal masuk
  menunjukkan: sisi laut, serong ¾
  diambil    : 📷 puncak tanpa dinding beton; batu ±1–2 m (penggaris: orang)
  dipakai di : spek/breakwater.md
  belum jelas: sisi kolam tidak terlihat
```
Label asal menjadi empat: **📷 gambar, 📐 standar, 👤 pengalaman user, ❓ asumsi.** Usulan skill **"Pencatat referensi" (intake)**: membaca masukan apa pun, memecah jadi fakta berlabel, menyimpan ke katalog dan pengetahuan.

**Realisme:** bukan skill terpisah, tetapi aturan yang tertanam di skill spesifikasi dan dicek di QC.

| Aspek | Ditentukan di spesifikasi | Dicek di QC |
|---|---|---|
| Bentuk | Proporsi dari referensi, transisi per material, tectonics | Melayang, tembus, ukuran |
| Parameter | Varian nyata, rentang nyata, berlabel | Nilai di luar rentang ditolak |
| Gerak (fondasi) | Per joint: sumbu, pivot, batas, **kecepatan dan urutan nyata** | Tabrakan, kecepatan dalam batas |

Fondasi gerak masuk spesifikasi aset; koreografi masuk skill adegan, yang memakai batas dan kecepatan dari spesifikasi.

**Taksonomi:** kategori → jenis → tipe → **model** (datasheet pabrikan: ukuran, jangkauan, kapasitas, kecepatan; sumber 📐 terbaik), disimpan di `pengetahuan/taksonomi.md`; sumber dari user (👤) atau pencarian (📐).

---

## 51. Skill yang berkembang, git, kode hemat token, pemakaian ulang, penamaan, simpan dari preview

**User:** apakah skill fleksibel bisa diperbaiki jika ada penemuan baru? Bagaimana AI membaca setiap create/edit/update jika baris terlalu banyak (batas baris tetapi fleksibel)? Bisakah memakai ulang part jika merek/jenis/fungsi sama, dalam bentuk penawaran; jika referensi baru sejenis tetapi parameter beda? Bagaimana menamai aset di kode dan tampilan nama, apakah pecah file memungkinkan? Apakah perubahan nama atau string di preview bisa disimpan?

**Skill berkembang:** kotak temuan (`catatan/temuan.md`) → promosi ke aturan resmi setelah disetujui → **ID aturan** (misal `R-BEVEL-02`) dirujuk QC dan spesifikasi → catatan perubahan per skill → **retro per aset** ("apa yang muncul yang belum ada aturannya?").

**Belum pernah dibahas:** **git** (proyek belum memakai git; fondasi fleksibilitas dan pembatalan perubahan), standar cahaya dan kamera, palet warna, lisensi referensi (foto internet untuk dipelajari, bukan ditampilkan), bahasa nama/label/narasi.

**Kode hemat token:** batas lunak ±300 baris per file; **kartu aset** di kepala file (bagian, joint, socket, parameter, asumsi, file berisi apa); nama bagian = alamat (sama di kode QC, spesifikasi, kode); edit sebagian.

**Pemakaian ulang:** **komponen** (`src/komponen/`: corner casting, twistlock, tangga, pagar, bollard, rel, pelat kaki) dirakit menjadi aset. Referensi baru yang mirip dinilai lalu AI **menawarkan**:

| Perbedaan | Keputusan | Contoh |
|---|---|---|
| Hanya ukuran/warna | **Preset** baru | Container 45' |
| Bagian tambahan/hilang | **Parameter fitur** (on/off) | Reefer = container + unit pendingin |
| Gerak/struktur berbeda | Aset/tipe baru | Open-top |

**Penamaan tiga lapis:** ID di kode (alamat, tidak berubah sembarangan) / label tampilan / istilah teknis (penghubung ke datasheet). Usulan: ID Inggris + label Indonesia. **Pecah file per aset:** `src/assets/container/` → `index.js` (kartu + perakitan), `rangka.js`, `dinding.js`, `pintu.js`, `preset.json`.

**Simpan dari preview:** sekarang tidak tersimpan (hilang saat reload). Usulan: tombol simpan → file di proyek lewat `serve.py` (satu sumber kebenaran untuk viewer, AI, render, rilis). Boleh disimpan: parameter/preset, label tampilan. **Tidak** dari preview: ID kode (memutus rujukan; lewat permintaan edit).

---

## 52. Graf aset (mekanisme CodeGraph), merek asli, preset + generator variasi

**User:** mekanisme CodeGraph mana yang bisa diterapkan ke proyek? Penamaan alat sesuai merek asli boleh, dengan penjelasan bahwa ini bagian dari referensi asli yang disimulasikan (contoh "Toyota … 1980"). Parameter dan preset berpatokan pada referensi asli, tetapi generator variasi diperbolehkan (misal warna container). Label tampilan aman. User mempersilakan Claude bertanya.

**Graf aset (knowledge graph proyek):**

| Titik | Garis |
|---|---|
| Aset, bagian, komponen | memakai |
| Socket bertipe | tersambung ke |
| Kartu referensi | bersumber dari |
| Baris spesifikasi, aturan ber-ID | dicek oleh / melanggar |
| Preset, model/merek | varian dari |
| Zona, langkah flow | berada di / dipakai di |

| Mekanisme CodeGraph | Penerapan |
|---|---|
| Blast radius | "Corner casting diubah → aset mana terdampak?" |
| Jejak panggilan | "Container sampai truk lewat socket dan alat apa?" |
| Potongan relevan saja | Edit pintu → kirim kartu aset + spek pintu + kartu REF saja |
| Indeks bertahap | Hanya file yang berubah diindeks ulang |
| Simbol yatim | Socket tanpa pasangan, referensi tak terpakai, aturan tak pernah dicek → sumber pertanyaan kemungkinan |
| Jejak asal | Bagian → baris spek → kartu REF → foto asli |

Graf dibangun otomatis dari kartu aset, kepala spesifikasi, dan kartu referensi; hasilnya satu file data di `out/`.

**Merek asli:** boleh nama lengkap merek dan model dengan keterangan "simulasi berdasarkan referensi asli". Tanggung jawab hak publikasi merek di video tetap pada user saat rilis.

**Preset + generator variasi:** preset = patokan asli; generator = keragaman di dalam batas yang pernah teramati, dengan seed. Contoh: warna container dari daftar warna perusahaan pelayaran nyata; tingkat karat/kotor/penyok dari rentang foto lapangan; kode container format **ISO 6346** (4 huruf + 7 angka, digit cek benar); susunan tumpukan dari model domain. Variasi tanpa referensi ditandai ❓.

---

## 53. Jawaban user atas pertanyaan Claude

| No | Pertanyaan | Jawaban user |
|---|---|---|
| 1 | Penonton | Bisa ditargetkan ke penonton tertentu (fleksibel); utamanya mekanisme belajar yang detail |
| 2 | Video atau web interaktif | Web interaktif hanya untuk orang dengan hak akses tertentu; publik melalui video |
| 3 | Format video | Landscape (seperti sekarang) utama; vertikal disesuaikan nanti dari komposisi |
| 4 | Bahasa | Untuk dev: campuran agar tidak membingungkan; untuk rilis: nama part asli sesuai bahasa umum |
| 5 | Flow pertama | **Bongkar muat curah kering** |
| 6 | Pelabuhan | Dibuat custom |
| 7 | Sumber referensi | Agen AI mencari referensi, user juga memberi input; AI memastikan sedikit dari internet (dokumen atau apa pun); mungkin perlu skill pencarian |
| 8 | Datang ke pelabuhan | Mungkin |
| 9 | Komputer | Hybrid: di rumah PC Windows 11 Pro (AMD Ryzen 5 7600X, NVIDIA RTX 5060 Ti 16 GB, RAM 32 GB DDR5, NVMe 1 TB + 500 GB, monitor 24" 165 Hz); di kantor Mac |
| 10 | Git dan GitHub | Ya |
| 11 | Folder tetap | Nanti dibuatkan |
| 12 | ID kode | Setuju Inggris + label Indonesia |
| 13 | Peran user | Tidak mengubah kode; melihat struktur, menganalisis, menawarkan asumsi ke AI; mengarahkan dan QC 50:50 |
| 14 | Pengguna skill | Sementara user sendiri |
| 15 | Dibagikan/dijual | Ya, seperti proses pembuatan objeknya |

**Implikasi (catatan Claude):**
- **Curah kering sebagai flow pertama** menentukan aset berikutnya: kapal curah (bulk carrier), alat bongkar (grab crane / ship unloader), hopper, conveyor, truk curah, lapangan tumpukan (stockpile), jembatan timbang. Teknik yang langsung terpakai: partikel + heightfield + angle of repose (23), kit permukaan debu (38). Kebutuhan partikel ini menambah alasan untuk WebGPU (compute).
- **Kerja hybrid Windows + Mac:** git + GitHub (repo privat) menjadi wajib untuk sinkron rumah–kantor. Kode dan skrip harus jalan di kedua sistem. PC rumah dengan RTX 5060 Ti cocok untuk render video dan uji WebGPU headless.
- **Web interaktif berakses terbatas:** hosting rilis nanti perlu pembatas akses (bukan halaman publik biasa); diputuskan saat rilis.
- **Bahasa:** dev campuran (ID kode Inggris, label Indonesia); rilis memakai nama umum part yang dipakai di lapangan.
- **Skill pencarian referensi:** agen mencari dokumen/referensi seperlunya, hasilnya masuk katalog referensi lewat skill pencatat referensi.
- **Skill akan dibagikan/dijual:** lisensi referensi, keterangan merek, dan dokumentasi skill menjadi lebih penting; skill harus rapi dan mandiri.
- **Peran user 50:50 (arah + QC):** struktur file dan kartu aset harus mudah dibaca tanpa membaca kode; asumsi dan analisis user dicatat sebagai 👤.

**User:** minta semua obrolan yang belum masuk dicatat.

---

## 54. Penanda pivot dan socket; hitungan segitiga instancing

**User:** di preview, pivot efeknya apa, dan socket apa?

**Claude:** keduanya penanda bantu QC (tidak ikut render). **Pivot** = sumbu kecil (merah X, hijau Y, biru Z) di titik engsel joint, untuk memeriksa titik dan arah putar (kasus engsel pintu container, 17). **Socket** = bola magenta di titik sambung (bollard `leher`; dermaga `bollard_N`, `fender_N`, `relSisiLaut/Darat`; pemecah ombak `lampuNavigasi`, `pangkal`), fondasi socket bertipe dan mode Dunia (47).

**User:** pivot tidak menampilkan apa pun; bola socket muncul tetapi tidak hilang saat dimatikan.

**Cek teks (tab terpisah) mengonfirmasi dua bug:**
- **Pivot tidak pernah tampil di aset mana pun.** Penjelasan Claude sebelumnya (pivot muncul di container) **salah**: ketiga joint container juga bertipe `fn` (rumus khusus), sedangkan penanda hanya mencari joint tipe putar/geser.
- **Socket menumpuk:** 9 → dimatikan 18 → dinyalakan lagi 27. Penanda ditempel langsung ke bagian aset, sedangkan pembersih hanya mengosongkan wadah penanda terpisah; setiap perubahan di grup Tampilan menambah bola baru.

**Perbaikan (atas persetujuan user):**
- `asset.js`: setiap joint bisa mencatat `pivots: [{ obj, axis, sign }]` (titik engsel, sumbu, arah putar saat nilai naik). Joint `rot` otomatis; joint `fn` yang memutar bagian wajib mengisinya; joint tanpa engsel (pasang, tegangan, tekanan) kosong.
- `container.js`: `kunci` (4 batang pengunci), `pintuKanan`, `pintuKiri` diberi data engsel.
- `viewer.js`: penanda pivot = sumbu warna + **busur kuning berpanah** (arah putar); tidak ikut terpilih saat klik-identifikasi. Semua penanda dicatat di satu daftar dan dihapus bersih setiap tampilan diperbarui. Nama socket muncul saat bola **diklik** (breadcrumb), bukan saat hover (viewer belum punya hover 3D).
- Hasil cek: container 6 pivot + 9 socket; mati = 0; nyala lagi = 6 + 9; ubah wireframe tidak menambah. Bollard dan pemecah ombak tanpa pivot (normal). Console tanpa error.

**Temuan berikutnya:** panel info pemecah ombak menulis "1.9k segitiga" padahal ±100 ribu, karena InstancedMesh dihitung sekali.

**Perbaikan (atas persetujuan user):** segitiga InstancedMesh dikalikan jumlah salinan; penanda QC tidak dihitung; tooltip angka mesh menyebut jumlah salinan instancing.

| Aset | Sebelum | Sesudah |
|---|---|---|
| Container | 35.2k | 35.2k |
| Pemecah ombak (batu) | 1.9k | 102.4k |
| Pemecah ombak (tetrapod) | ±1.9k | 106.6k |

Angka mesh pemecah ombak tetap 15 (jumlah perintah gambar ke GPU): bukti instancing bekerja.

**Pelajaran:** penjelasan tentang perilaku alat harus diverifikasi di kode atau lewat cek, bukan dari ingatan. Penanda QC yang rusak membuat seluruh pemeriksaan engsel (17) tidak pernah bisa dilakukan secara visual.

**Lanjutan:** user memutuskan mengerjakan tahap berikutnya di **Antigravity**. Claude menyiapkan paket serah terima: `KONTEKS.md` (ringkasan + isi memori Claude yang tidak terbaca alat lain), `AGENTS.md` (aturan agen), `.gitignore`, pindah ke folder tetap, git + GitHub.

---

## 55. Status akhir dan hal yang tertunda

**Sudah ada:**
- Fondasi (material, helper bevel 1 cm, kelas Asset, fungsi gerak).
- 5 aset: petikemas, bollard + tali, fender kerucut, segmen dermaga, pemecah ombak (bagian 41), masing-masing dengan joint, socket, dan demo looping.
- Viewer QC + showroom: klik identifikasi bagian, salin untuk chat, sudut kamera tetap.

**Belum dikerjakan (menunggu keputusan user):**
- Perbaikan rakitan pintu petikemas: pivot engsel ke luar tiang, arah putar batang pengunci, camKeeper menempel ke balok, batas buka 270°.
- Keseragaman atap dan pintu ke extrusion bergelombang. Kandidat lain: tiang sudut, rel bawah, cross member.
- Catatan close-up: arah pegangan seragam, posisi kode petikemas, corner casting menonjol + lubang oval, gasket pintu.
- Skrip cek otomatis (interference check), dijalankan di Node.
- Keputusan apakah metode pencegahan (kinematic first, mate, uji pose, cek otomatis, definition of done) dijadikan standar semua aset.
- Tali bollard dan rantai fender dinaikkan ke catenary dengan panjang tali sebagai input, plus tali rebah di lantai/air (bagian 21–22).
- Sambungan `taliTambat` ke `mataTali` lewat socket di cincin, opsional bentuk peralihan eye splice (bagian 28).
- Live reload sudah aktif di viewer; pose, fase, dan sudut kamera belum diingat setelah reload.
- Perbaikan helper `extrude` agar bevel tidak membesarkan bentuk 2 cm (bagian 31); wajib sebelum atap/pintu dijadikan extrusion.
- Keputusan standar bevel: pengecualian pelat tipis (dinding corrugated tanpa bevel) dan tabel aturan per material dengan batas bawah 1 cm (bagian 31–32).

**Topik "menangkap informasi dari referensi"** sudah mulai tersentuh lewat cara membaca transisi dan ukuran dari foto dengan skala 1:1 (bagian 32), tetapi pembahasan lengkapnya masih ditunda.

**Cek tectonics (bagian 33), belum dikerjakan:** base plate/baut bollard ke deck, pelat pemasangan fender ke dinding dermaga, pile cap di pertemuan tiang pancang dan deck. Keputusan apakah support relationship dan konektor otomatis dijadikan standar aset.

**Pemecah ombak (bagian 41–44), menunggu user:** celah sambungan jalan puncak–kepala (44); tandai asumsi di kode; default `dindingPuncak` mati atau tidak; bentuk kepala (tumpukan armour + alas lampu); foto referensi; Poisson disk + relaxation atau physics drop + bake jika susunan terlalu teratur; foam di garis air.

**Lingkungan (bagian 37–39), belum dikerjakan:** kit permukaan berlapis (aspal noise dua skala, kotoran pasir/batu bara/minyak dengan mask dan falloff); cek `near`/`far` kamera bila flicker di kejauhan; terrain dasar laut dan garis pantai.

**Cara kerja dan arah (bagian 45–48), menunggu user:** jadikan alur spesifikasi berlabel + aturan anti-slop sebagai standar (file aturan di folder proyek); konvensi arah kapal sebelum kapal pertama; keputusan WebGL vs WebGPU (nanti); model domain tertulis lalu blockout mode Dunia; skill inti + skill domain (lintas alat, markdown) saat diminta; folder proyek perlu dipindah ke folder tetap jika dibawa ke alat lain.

**Fondasi proyek (bagian 49–53), sudah disetujui atau menunggu langkah:**
- Disetujui user: git + GitHub; ID kode Inggris + label Indonesia; flow pertama bongkar muat curah kering; pelabuhan custom; landscape utama; merek asli boleh; preset + generator variasi dalam batas referensi; label tampilan boleh disimpan dari preview.
- Belum dikerjakan: folder tetap proyek (akan dibuatkan); uji coba WebGPU + TSL (termasuk render headless, cocok di PC Windows + RTX); struktur folder baru; profil proyek; peta skill; katalog referensi + skill pencatat referensi + skill pencarian referensi; kotak temuan + ID aturan; graf aset; komponen + preset + pecah file per aset; ganti ID kode ke Inggris; simpan parameter/label dari preview ke file lewat `serve.py`; anggaran performa.
- Aset untuk flow curah kering: kapal curah, grab crane / ship unloader, hopper, conveyor, truk curah, stockpile, jembatan timbang.

**Alat (bagian 36), keputusan user:** indeks CodeGraph (`codegraph init`); cek QC otomatis lewat skrip; agy-fast hanya jika memakai Antigravity.

**Topik ditunda:** metode menangkap informasi dari referensi (foto, gambar teknik).

**Aset berikutnya (diperbarui bagian 53):** flow pertama = **bongkar muat curah kering**, didahului fondasi (folder tetap + git, uji coba WebGPU + TSL, struktur folder, profil proyek, rapikan kode). Urutan lama (kapal → petikemas → curah) tidak berlaku lagi.

**Alat kerja berikutnya:** user akan melanjutkan di **Antigravity**; konteks ringkas ada di `KONTEKS.md`, aturan agen di `AGENTS.md`.

---

## 56. Spike sementara WebGPU + TSL di Mac (belum final)

Dilakukan uji coba terpisah di `spike/` (`webgpu.html`, `webgpu.js`, `run-spike.mjs`) memakai Three.js 0.187 (`WebGPURenderer` + `three/tsl`) pada Mac Apple M3 (Metal 3, Chrome 158 headless), tanpa mengubah viewer WebGL utama.

- **Fungsional lulus di Mac:** ke-5 aset (`container`, `bollard`, `fender`, `quay`, `breakwater`) + Galeri, `RoomEnvironment`/`PMREMGenerator`, render 1 frame PNG headless (`--headless=new` tanpa flag khusus), `toDataURL`, dan mode fallback WebGL2 berjalan dengan 0 error dan 0 warning (penyesuaian: `await renderer.init()`, `PCFShadowMap`, `renderer.render()`).
- **Tabel performa tidak valid:** (1) `gl.finish()` di WebGL tidak sebanding dengan `onSubmittedWorkDone()` di WebGPU, (2) hitungan draw call tidak di-reset antar-uji sehingga kumulatif, (3) angka "tanpa jeda" tidak tersimpan di `out/spike/report.json`, (4) 20 frame terlalu sedikit untuk pengukuran stabil.
- **Demo 10k partikel bukan simulasi curah:** hanya gerak jatuh berulang + warna sinus untuk uji pipeline compute/TSL, bukan simulasi material curah (tanpa tabrakan butir, heightfield, maupun *angle of repose*).
- **Keputusan ditahan (uji Windows + RTX menyusul):** viewer utama **belum dimigrasikan**. Sesuai instruksi user, uji performa di **PC Windows + RTX** dengan skrip pengukuran yang diperbaiki dilewati dulu dan dicatat sebagai **uji coba menyusul**, agar proyek bisa lanjut ke Tahap B.

---

## 57. Temuan pola skill dan QC dari repo blender-skills (usulan)

Dipelajari pola dan format dari repo `blender-skills` (bukan kodenya) dan dirangkum sebagai 7 usulan **T1–T7** di `TEMUAN-blender-skills.md` (status: **usulan**, belum disetujui untuk diterapkan).
Isinya mencakup: skill pengatur rute "Pengarah" (T1), format `SKILL.md` pendek + folder `references/` agar hemat token (T2), kolom tambahan pada kartu REF dan lembar spek (T3), daftar cek kecocokan visual yang disesuaikan dengan QC teks + visual user (T4), tingkat keparahan cacat `Blocker/Major/Minor/Note` beserta putusan (T5), satu sumber skill untuk banyak alat (T6), serta rancangan skrip cek QC otomatis hemat token dari diskusi proyek ini (T7).
Rujukan lengkap dan hal-hal yang ditolak (bevel <1 cm, QC wajib screenshot, persona, pemasangan 94 skill) tercatat di `TEMUAN-blender-skills.md`, untuk dievaluasi di Tahap B langkah 5 (`KONTEKS.md` §7).

---

## 58. Dokumen aturan, peta skill, dan penerapan T1–T5 (Tahap B langkah 5)

Atas persetujuan user, **T1–T5** dari `TEMUAN-blender-skills.md` resmi diterapkan ke dokumen fondasi proyek, sedangkan **T6** (banyak alat) dan **T7** (skrip QC otomatis) ditunda sampai dibutuhkan. Semua angka asumsi diberi label `❓` (termasuk patokan awal T4 minimal 80% kategori Match/Close dan target maks 3 putaran, yang tetap fleksibel mengikuti putusan user).

Dokumen fondasi yang dibuat:
- `profil/profil-proyek.md` — gaya, skala meter, konvensi bahasa, mesin render, keputusan tertunda.
- `skills/inti/_bersama/` — `peta-skill.md` (Pengarah T1 + peta 0–9 + format T2 + pertanyaan kemungkinan), `label-asal.md`, `aturan-anti-slop.md` (aturan ber-ID `R-*`), `konvensi-penamaan.md`, `anggaran-performa.md`, dan `daftar-cek-qc.md` (cek teks + visual T4 + tingkat keparahan & putusan T5).
- `referensi/katalog.md` — kartu `REF-0xx` dengan kolom T3 + label asal.
- `spek/TEMPLAT-SPEK.md` — templat lembar spesifikasi aset berlabel sebelum coding.
- `catatan/temuan.md` — kotak temuan untuk mencatat pelajaran baru sebelum dipromosikan menjadi aturan ber-ID.

---

## 59. Lingkup & riset domain curah kering biji-bijian (Tahap C langkah 6)

User menetapkan arah **Tahap C** ke terminal curah kering **biji-bijian / pangan** (gandum & jagung) dengan penonton utama **umum & pemula**, mendukung **bongkar dan muat sekaligus**, mencakup semua kelas kapal (tongkang hingga Panamax), menggunakan **grab crane + eco-hopper sekaligus ship unloader**, serta menyertakan **skenario hujan** (tutup palka).

Riset standar teknik (`📐` ASABE, USDA, spesifikasi alat pelabuhan) dan keputusan ruang lingkup dicatat ke:
- `pengetahuan/lingkup.md` — tujuan video edukasi, target pemula, cakupan bongkar-muat & hujan, glosarium sederhana.
- `pengetahuan/domain/curah-kering.md` — sifat fisik gandum/jagung (densitas curah, *angle of repose*, risiko kelembapan & ledakan debu), alur alat tertutup (*eco-hopper*, *ship unloader*, *conveyor* tertutup, truk + jembatan timbang, *bucket elevator*, silo, *shiploader*), dimensi kelas kapal, dan skenario khusus.

---

## 60. Perapian kode, perbaikan extrude, komponen pakai ulang, dan preset (Tahap B langkah 4)

User meminta menyelesaikan Tahap B Langkah 4 dulu sebelum lanjut ke Model Domain (Langkah 7), sekaligus menyetujui **konvensi arah kapal** (`+X` haluan, `-X` buritan, `-Z` kiri/menempel dermaga, `+Z` kanan/laut, `+Y` atas — selaras dengan `quay`).

Perubahan yang diterapkan:
- **Perbaikan `extrude()` (`src/core/helpers.js`):** kompensasi bevel ke dalam dengan *polygon inset* di bidang XY (termasuk *outset* pada lubang) dan pengurangan `innerDepth` + `translate(0, 0, b)` di sumbu Z, sehingga ukuran akhir tidak lagi membesar 2 cm.
- **Generator acak & komponen pakai ulang:** `src/core/rng.js` (`createRng` mulberry32), `src/komponen/ladder.js`, `src/komponen/fasteners.js`, dan `src/komponen/sea.js`.
- **Viewer, QC, & Asset (`asset.js`, `viewer.js`, `qc.js`, `tools/spike/webgpu.js`):** dukungan `label` bahasa Indonesia untuk parameter, joint, dan breadcrumb QC sementara ID kode & kode QC yang disalin tetap bahasa Inggris; dukungan dropdown **Preset** per aset; persiapan `type` pada `addSocket`.
- **5 aset lama dirapikan:** diberi Kartu Aset di kepala file, ID Inggris + peta `labels` Indonesia + `presets`, serta `container` dipecah (`doors.js`) dan `breakwater` dipecah (`armour.js`).

---

## 61. Model domain, socket bertipe, dan taksonomi curah kering (Tahap C langkah 7)

Disusun peta tata letak terminal biji-bijian dan klasifikasi lengkap seluruh aset Tahap C berdasarkan keputusan user (`👤` semua tipe *ship unloader*, semua tipe truk curah, kedua tipe tutup palka sesuai kelas kapal, konvensi arah kapal) serta datasheet pabrikan (`📐` Liebherr LHM, Samson Eco Hopper, Vigan NIV, Bühler Portalino/Portalink, Bruks Siwertell, Neuero Shiploader, GSI Grain Silo):
- `pengetahuan/model-domain.md` — 4 zona terminal dari laut (`+Z`) ke darat (`-Z`), tabel *socket* bertipe (0 *socket* yatim), dan peta alur serah terima untuk mode Bongkar, Muat, dan Hujan.
- `pengetahuan/taksonomi.md` — pohon Kategori → Jenis → Tipe → Model Acuan (`📐`) serta kode aset 1 huruf baru (`K, G, H, U, L, V, E, S, T, W`) yang juga dicatat di `skills/inti/_bersama/konvensi-penamaan.md`.

---

## 62. Aset pertama curah kering: `H` Eco-Hopper (Tahap C langkah 8 — bangun & QC teknis)

Aset **`H` Eco-Hopper anti-debu** (`src/assets/alat/eco-hopper/`) selesai melewati alur lengkap anti-slop (referensi internet `REF-001` & `REF-002` acuan SAMSON Eco Hopper EH 6 / 7.5 / 9 → spek `spek/eco-hopper.md` disetujui user → bangun modular `index.js`, `undercarriage.js`, `mechanisms.js` → QC teks otomatis `tools/qc/qc-eco-hopper.mjs`).

Pelajaran penting yang langsung tertangkap oleh skrip QC teknis sebelum masuk ke QC visual user:
1. **Anggaran *draw call* (`R-PERF-01`):** rakitan awal menghasilkan `247` mesh (melebihi batas `≤ 100` mesh kelas sedang). Dengan menambahkan `mergeStaticByMaterial()` (penggabungan geometri statis bermaterial sama di dalam grup) dan `InstancedMesh` untuk kisi benturan, tiang pagar, serta anak tangga, jumlah mesh turun ke **`68–92` mesh** (`27k–32k` segitiga / batas `50k`) tanpa mengurangi detail maupun klik QC per bagian.
2. **Tembus 5 mm pada sirip *Flex-Flap* (`R-KIN-01`):** pengecekan koordinat pose `55°` mendeteksi ujung sirip terluar turun di bawah leher atas kerucut dan menyentuh dinding miring 5 mm. Dinaikkan `+22 cm` ke seksi tegak sehingga margin aman `+10,4 cm` (Y) dan `+9,2 cm` (Z).
3. **Cek ruang bebas setelah *merge* (`R-COLL-01`):** setelah balok kiri-kanan portal digabung menjadi satu mesh, AABB (*bounding box*) gabungannya melintasi kolong kosong di tengah. Pengecekan koridor truk wajib menggunakan uji irisan **segitiga aktual** (`Box3.intersectsTriangle`), bukan AABB kasar.
4. **Ergonomi tangga & kabin:** batas kotak kabin dan bordes tangga dicek otomatis (`0` tumpang tindih; bordes menempel tepat di sisi `+X` pintu kabin).

Menunggu QC visual user di viewer (`http://localhost:5173`) sebelum penetapan status `LULUS` dan penulisan skill teruji.

---

## 63. Audit QC mendalam berbasis Playwright & Revisi 2 `H` Eco-Hopper

User meminta QC ulang memakai **Playwright** untuk mencari bagian yang saling tembus dan belum sesuai referensi. Playwright (`playwright` devDependency, menggunakan Chrome lokal) dipasang dan skrip audit *pairwise* mendalam berhasil mengungkap 6 cacat nyata yang sebelumnya terlewat oleh QC ringkas:
1. Ban karet (`36 cm`) dan roda rel (`25 cm`) menembus balok bogie padat → diganti **4 bogie ban kembar di sudut** + garpu samping terbuka dan bogie rel berlubang bawah (`undercarriageH = 1,25 m`, `0` tembus).
2. 3 kotak filter *baghouse* menembus lantai platform & menyisakan jalan hanya `28 cm` → platform dipindah mengelilingi **di luar** 3 kotak filter (lebar jalan bersih `0,95 m`), ditambah kotak kipas hisap (*extractor fan*) & saluran udara (`REF-001`).
3. Daun katup *clamshell* menembus pangkal belalai teleskopik (`20,7 cm`) → dipisah bertingkat bersih (`+12,5 cm` di atas pangkal belalai).
4. Kabel winch melayang `26 cm` dari motor winch → diberi puli pengarah dan diluruskan di `x = ±0,62 m` sejajar telinga kait (`0` melayang, `0` tembus).
5. Tangga tingkat 2 memotong lantai platform & pagar tertutup rapat → dibuat bukaan pintu pagar resmi sisi `-Z` dengan pelat pendaratan luar.
6. Kabin operator keluar `79 cm` melewati kolom pada `EH 6` → posisi `X` dihitung relatif dari `halfSpan`, plus disempurnakan dengan **kaca depan miring ke bawah**, **balok V-terbalik *Flex-Flap*** (`extrude`), dan **rusuk vertikal tudung angin** (`REF-001`), serta `<link rel="icon" href="data:," />` di `index.html` untuk menghilangkan `404` *favicon*.

Seluruh cek *pairwise* digabungkan permanen ke `tools/qc/qc-playwright.mjs` dan **lulus 100%** (exit code `0`, `0` error, 11 cek × 6 konfigurasi semuanya `true`, `67–91` mesh, `31,4k–36,2k` segitiga). Pelajaran utama: skrip QC wajib menyertakan uji tabrakan *pairwise* antar-komponen berdekatan, bukan hanya batas luar dan ruang kolong.

**Revisi 3 (QC visual user dari GitHub Pages `https://fragjoe.github.io/Simulator/`):** foto QC user menangkap konsol bawah kabin (`H:cabinFloor`), konsol bordes (`H:stairStringer`), dan ujung pagar bordes/tangga menggantung di udara (lolos uji tabrakan karena memang berada di ruang kosong). Diperbaiki dengan balok kantilever tertanam ke `portalLongBeam`/`portalRingBeam`, siku diagonal menancap presisi ke `portalColumn` & `portalBracing`, tiang sudut wajib di semua ujung tangga & bordes, serta ditambah **uji keterhubungan ujung (`endpointSupportOk`, `maxAnchorGap = 0,000 m`, `maxRailPostGap = 0,000 m`)** di `tools/qc/qc-playwright.mjs`.

### §64. Retro Eco-Hopper & Pembekuan 4 Skill Inti (8 Desember 2026)

Setelah user menyetujui `H` Eco-Hopper sebagai aset pertama yang lulus alur lengkap, dilakukan *retro* dan pembekuan skill inti (Opsi A):
1. **Perkakas bersama:** `mergeStaticByMaterial` dipindahkan dari `src/assets/alat/eco-hopper/index.js` ke `src/core/helpers.js` agar bisa langsung dipakai aset berikutnya untuk menjaga anggaran *draw call* (`R-PERF-01`).
2. **Promosi 3 temuan ke aturan resmi:** temuan Eco-Hopper di `catatan/temuan.md` dipromosikan menjadi `R-MATE-02` (uji keterhubungan ujung / anti-melayang ≤ 8 cm) dan `R-COLL-02` (audit tabrakan *pairwise* antar-bagian berdekatan + uji irisan segitiga aktual pada mesh gabungan) di `skills/inti/_bersama/aturan-anti-slop.md` dan `daftar-cek-qc.md`.
3. **Pembekuan 4 `SKILL.md` inti (format ramping T2, ≤ 100 baris):** `pencatat-referensi`, `spesifikasi-aset`, `bangun-aset`, dan `qc-anti-slop` ditulis di `skills/inti/<nama>/SKILL.md` berdasarkan praktik nyata Eco-Hopper.

### §65. Aset Kedua Lewat Alur Lengkap: `K` Kapal Curah Kering (8 Desember 2026)

Aset `K` (`src/assets/kapal/bulk-carrier/`) dibangun mengikuti 4 skill inti yang baru dibekukan:
1. **Referensi (`REF-003`, `REF-004`) & Spek (`spek/bulk-carrier.md`):** acuan **Kamsarmax/Panamax 82k DWT** (`229 × 32,26 × 20,15 m`, 7 palka *side-rolling*, *gearless*) sebagai default, ditambah preset **Ultramax/Supramax 63k DWT** (`199,9 × 32,26 m`, 5 palka *folding* + 4 crane dek 30t) dan **Handysize 38k DWT** (`180 × 28,4 m`, 5 palka *folding* + 4 crane dek 30t); 4 pilihan warna lambung, 2 opsi sekoci (*free-fall* & *davit* sisi), serta tumpukan biji gandum/jagung (`angle of repose 27°`) di dalam palka. Tongkang ditunda sesuai arahan user.
2. **Arsitektur 5 modul:** `hull.js` (lambung *loft* stasiun halus + *bulbous bow* + dek berlubang palka nyata via `Shape.holes` + ruang palka interior + *forecastle* + kemudi/baling-baling + *mooring gear* + marka Plimsoll), `hatches.js` (tutup palka *side-rolling* & *folding* 2+2 berengsel ganda `θ` & `-2θ` + isi biji berskala dinamis di atas `holdFloorY`), `superstructure.js` (anjungan 5 tingkat + *bridge wings* berkonsol + cerobong + radar berputar + sekoci), `deck-crane.js` (4 crane GLB 30t + kabel luffing/hoist dinamis), `index.js` (parameter, preset, joint, socket bertipe, `demo(t)`, dan `focus: Box3` ketat agar kamera/bayangan tajam meski laut radius 500 m aktif).
3. **Verifikasi QC Playwright (`tools/qc/qc-bulk-carrier.mjs`):** lulus 100% di 4 konfigurasi (`0` error/404, `48,5k–62,6k` segitiga / batas `120k`, `76–121` mesh / batas `150`, `0` *winding* terbalik, `0` tabrakan *pairwise* tutup palka & crane, `0` celah penopang, `ballast`/`loaded` tepat sesuai spek) serta regresi `tools/qc/qc-playwright.mjs` (Eco-Hopper & Galeri) lulus 100%.
4. **Revisi Besar pasca Inspeksi Visual Playwright (atas izin user):** 8 tangkapan layar diagnostik menangkap 9 ketidaksesuaian visual yang lolos uji kotak batas kasar, lalu seluruhnya diperbaiki dan diverifikasi ulang lewat screenshot + Playwright (`88,6k–100k` segitiga, `83–127` mesh, semua cek `true`): (a) jendela samping akomodasi yang sempat melayang di `x = 0` diperbaiki dengan `centerCoord = xCenter` + ditambah cek batas `superBoundsOk`, (b) *bulbous bow* runcing diganti profil tumpul-membulat + cek `bulbOk`, (c) buritan bawah diubah menjadi *stern cutaway* sehingga baling-baling elips 4 daun & *rudder horn* terlihat penuh di ruang terbuka, (d) lambung diubah menjadi *indexed BufferGeometry* 32 stasiun agar shading halus tanpa faset + sambungan *forecastle* bebas celah hijau, (e) kanvas nama kapal diperlebar ke `1024×128` agar tidak terpotong, (f) anjungan ditingkatkan (cerobong aerodinamis, kubah VSAT, lampu navigasi merah/hijau, tangga luar di belakang bebas jendela, sekoci lancip + *recovery davit*), (g) crane dek dirombak ke profil atap miring MacGregor GLB 30t + puli + lampu sorot + pintu pedestal, dan (h) palka ditambah sekat bergelombang, hidrolik *folding*, ventilator jamur, & *cleat*.

### §66. Paket Realisme Industri pada `H` Eco-Hopper, Standar Bevel, Material Prosedural & GTAO Viewer (8 Desember 2026)

User mengamati objek yang sudah dibuat terasa terlalu kaku/kotak-kotak dan menanyakan peran bevel. Diagnosis mengaitkan §5–6, §30–32, dan §33–35: bevel 1 cm bukan satu-satunya penyebab — kesan kaku terutama muncul dari dominasi balok `rbox` pejal, pertemuan kaku tanpa *gusset*, permukaan warna datar tanpa tekstur mikro, dan belum adanya bayangan sudut (AO). Atas arahan user ("Eco-Hopper dulu gabungan terukur — realistis bersih tapi nyata"), diterapkan 4 lapis perbaikan:
1. **Fondasi geometri & standar bevel (`src/core/helpers.js`):** menambah `BEVEL_PRESET` per kelas material (§32), helper `ibeam` (profil baja H/I-beam), `pipeBetween` (pipa bulat antar-titik), `gussetPlate` (pelat siku penguat), `applyBoxUV` (UV proyeksi kotak seragam dalam meter), dan pembaruan `mergeStaticByMaterial` agar material bertekstur prosedural tetap di-merge sambil mempertahankan UV seragam (decal/teks tetap dilewati).
2. **Material prosedural deterministik (`src/core/materials.js`):** tekstur `CanvasTexture` berbasis `createRng` (tanpa file luar) untuk cat industri halus (`paint`), pelat baja bergaris sambungan las tipis (`paintedPlate`), baja canai (`steel`, `darkSteel`), butiran besi cor/karet/beton, dan kisi-kisi lantai baja (`M.grating`).
3. **Peningkatan bentuk `H` Eco-Hopper (`undercarriage.js`, `mechanisms.js`, `index.js`):** kolom & balok portal diganti profil H/I-beam + pelat *gusset* & *web stiffener*, ban & roda rel diganti profil `lathe` + garpu meruncing berujung bulat + bumper karet kerucut, daun katup *clamshell* jadi pelat lengkung busur + hidrolik berpiston, belalai akordeon `lathe` + puli alur V + padeye membulat, kipas filter bentuk rumah keong sentrifugal + pipa *pulse-jet* + engsel/tuas pintu, lantai platform & tangga pakai `M.grating` + pagar pipa bulat, kabin dengan atap miring + seal karet + kisi AC, serta visor pada lampu lalu lintas truk.
4. **Pencahayaan pelabuhan & GTAO (`src/viewer/viewer.js`):** mengganti `RoomEnvironment` dengan environment langit-cakrawala pelabuhan prosedural, menambah cahaya pengisi langit, lantai slab beton prosedural, serta `EffectComposer` + `GTAOPass` (bayangan sudut kontak dengan toggle "bayangan sudut" di panel Tampilan, otomatis menyesuaikan radius terhadap ukuran aset, fallback aman bila gagal).
5. **Verifikasi & pelajaran performa:** sempat melonjak ke `83k` segitiga / `103` mesh saat memakai `RoundedBoxGeometry` `seg: 2` berulang dan 2 material per segmen belalai; dirampingkan dengan memanfaatkan *smooth normals* `seg: 1`, `bevelSegments: 1` pada ekstrusi kecil, dan menyatukan profil cincin belalai. Hasil akhir: `qc-eco-hopper.mjs` & `qc-playwright.mjs` **lulus 100%** di 6 konfigurasi (`40,3k–49,8k` segitiga / batas `50k`, `72–97` mesh / batas `100`, `maxAnchorGap ≤ 0,004 m`, `0` error/tembus/melayang), serta regresi `qc-bulk-carrier.mjs` **lulus 100%** (`0` error).
6. **Pembakuan aturan untuk aset berikutnya (disetujui user):** gaya resmi proyek diperbarui menjadi **"realistis industri bersih"** di `profil/profil-proyek.md` & `KONTEKS.md`; `R-BEVEL-01` diperbarui memakai `BEVEL_PRESET`, ditambah aturan resmi **`R-FORM-01`** (bentuk struktural asli anti-balok: `ibeam`, `gussetPlate`, `pipeBetween`, `lathe`, `extrude`) dan **`R-MAT-01`** (material bertekstur prosedural bersih + `applyBoxUV`) di `aturan-anti-slop.md`, `daftar-cek-qc.md`, `spesifikasi-aset/SKILL.md`, dan `bangun-aset/SKILL.md`.

### §67. Pengaturan Ulang Bevel & Realisme Industri pada `K` Kapal Curah Kering (8 Desember 2026)

Atas instruksi user, standar baru (`R-BEVEL-01`, `R-FORM-01`, `R-MAT-01`) diterapkan menyeluruh ke seluruh 5 modul `K` Kapal Curah Kering (`index.js`, `hull.js`, `hatches.js`, `superstructure.js`, `deck-crane.js`):
1. **Bevel skala kapal (`R-BEVEL-01`):** massa besar (5 tingkat akomodasi, anjungan, casing cerobong, cerobong, tutup palka, coaming, rumah & boom crane) dinaikkan ke `5–14 cm` (`seg: 1–2` selektif) agar tepi menangkap highlight & GTAO dari jarak pandang kapal 229 m; dek utama dan *forecastle* diberi bevel tepi aktif (bukan lagi `bevelEnabled: false`); detail kecil berulang memakai `BEVEL_PRESET.plate`/`steel`.
2. **Bentuk struktural asli (`R-FORM-01`):** pagar teras akomodasi, *bridge wing*, dan pegangan tangga luar diganti pipa bulat (`pipeBetween`/`cyl`); lubang tambat *Panama chock* berbentuk oval berlubang nyata (`extrude` + `Path`); daun jangkar Hall meruncing; *stern skeg*, *rudder horn*, dan *rudder blade* berprofil hidrodinamis/foil; *coaming stiffener* memakai *gusset* miring, rel *trackway* memakai `ibeam`, roda tutup palka memakai silinder; kisi kamar mesin berlapis bilah; kabin crane berkaca miring + puli beralur V (`lathe`) + kait angkat J lengkung (`extrude`).
3. **Material pelat kapal (`R-MAT-01`):** lambung (`topsides` & `antifouling`, diberi `applyBoxUV` 7,5 m pada `buildIndexedBand`), *coaming*, tutup palka, akomodasi, dan crane dialihkan ke `paintedPlate` + kaca reflektif tinggi; tumpukan biji diberi `applyBoxUV`.
4. **Verifikasi QC (`tools/qc/qc-bulk-carrier.mjs`):** **lulus 100%** di 4 konfigurasi (`0` error/404, `0` *winding* terbalik, `0` tabrakan *pairwise*, `0` celah penopang, `superBoundsOk` & `bulbOk` `true`). Segitiga justru turun lebih ringan dari `88,6k–100k` menjadi **`87,1k–92,9k`** (`84–128` mesh) karena mengganti puluhan kotak pagar/roda kecil menjadi pipa/silinder & *gusset*.

### §68. Revisi Arsitektur Menyeluruh `K:superstructure` — Atas ke Bawah hingga Area Cerobong (8 Desember 2026)

User meminta meninjau kompleksitas bagian, struktur dinding gedung dari atas ke bawah, hingga area gedung dekat cerobong pada `K` Kapal Curah Kering. `src/assets/kapal/bulk-carrier/superstructure.js` dibangun ulang secara terstruktur:
1. **Atas (Anjungan & *Compass Deck*):** badan anjungan di-`extrude` dengan muka depan miring ke depan ±13° (anti-silau kaca kemudi), kaca melingkar depan–samping, *catwalk* pembersih kaca ber-kisi (`M.grating`) dengan *gusset* & pagar pipa, konsol manuver + visor lampu navigasi di *bridge wings*, pagar keliling *compass deck*, kompas magnetik *binnacle*, tiang radar tripod 3 kaki dengan 2 platform & 2 scanner berputar (S-band & X-band), 2 kubah VSAT, dan 2 antena komunikasi.
2. **Tengah & Bawah (Dinding Akomodasi Tier 1–4):** Tier 1 diperlebar membentuk overhang koridor samping ditopang kolom `ibeam` + rusuk depan penahan ombak + pintu kedap cuaca berkaca bundar (*porthole*); seluruh teras depan & samping dipagari pipa bulat keliling penuh; jendela diberi ambang *sill*; tangga luar diganti tangga nyata 2-*stringer* + anak tangga kisi (`InstancedMesh`) + pagar ganda; ditambah 6 tabung *liferaft* (`InstancedMesh`) dan unit AHU di *Boat Deck*.
3. **Area Dekat Cerobong (*Engine Casing* & *Funnel Deck*):** *engine casing* 2 tingkat menyatu rapat ke belakang akomodasi (tanpa ruang putus), dilengkapi dek belakang berkolom & berpagar keliling, pintu ruang mesin, kotak saluran ventilasi + kisi *louver* berlapis + kipas hisap samping, jembatan dek penghubung + tangga servis, platform servis cerobong ber-kisi (`M.grating`), boks *silencer* belakang cerobong + 4 pipa knalpot bertingkat (2 utama + 2 bantu), serta 2 unit **derek perbekalan kapal (*provision cranes*)** di sisi kiri & kanan dek belakang.
4. **Verifikasi QC (`tools/qc/qc-bulk-carrier.mjs`):** **lulus 100%** di 4 konfigurasi (`0` error/404, `109,9k–117,2k` segitiga / batas `120k`, `91–135` mesh / batas `150`, `maxSupportGap = 0`, `superBoundsOk` & `bulbOk` `true`, `0` tabrakan).

### §69. Riset Perbedaan Suprastruktur Antar-Kelas & Perbaikan Bentrok Pintu–Tangga (`REF-005`, 8 Desember 2026)

User meminta riset referensi perbedaan suprastruktur antar-kelas kapal curah (Handysize/Handymax/Supramax vs Panamax/Kamsarmax vs Post-Panamax/Capesize), perbedaan konstruksi dinding (*flat stiffened* vs *swedged/corrugated*), serta audit posisi pintu terhadap tangga. Hasil riset dicatat sebagai `REF-005` di `referensi/katalog.md`. Audit koordinat eksak mengungkap 4 bentrok nyata pada kode §68 (pintu samping Tier 2–4 terhalang tangga luar 24 cm di semua kelas; tangga servis belakang menabrak `engineVentTrunk`; `deckAhuUnit` menutupi jendela Tier 2; ramp *free-fall* menembus `aftCasingDeck` 54–89 cm di Supramax & Handysize). Seluruhnya diperbaiki sekaligus dibedakan per kelas di `superstructure.js`:
1. **Diferensiasi per kelas (`📐` REF-005):** **Handysize** = 4 tingkat (`4T · flush · 1PC`), dinding depan tegak lurus, casing ramping, 1 *provision crane*; **Supramax** = 5 tingkat kompak (`5T · minimal-step · 1PC`), lantai 1 maju & lantai 2–4 rata, 1 *provision crane*; **Panamax** = 5 tingkat berundak sedang (`5T · moderately-stepped · 2PC`), casing 2 lapis ber-*swedged ribs* vertikal di dinding belakang + boks *scrubber/silencer* + 2 *provision crane*.
2. **Zona bebas bentrok + QC permanen:** pintu kedap cuaca dipindah ke zona depan dinding samping (terpisah ≥ 5 m dari tangga zona belakang), jendela di tengah, `engineVentTrunk` di depan casing, `doorER` & `rearServiceStair` bersih tanpa tabrakan, `deckAhuUnit` dipindah ke dek samping belakang casing, dan posisi ramp *free-fall* diturunkan langsung dari `aftDeckBack` (celah bersih ≥ 0,55 m). Ditambahkan cek otomatis **`doorClearanceOk`** & **`rearClearanceOk`** di `tools/qc/qc-bulk-carrier.mjs` — seluruh 4 konfigurasi **lulus 100%** (`103,5k–116,8k` segitiga, `91–135` mesh, `0` bentrok pintu/belakang, `0` error).

### §70. Palka Oktagonal (`REF-006` 📷), Panamax 6T *Chamfered*, & Detail Eksterior Kapal Curah (8 Desember 2026)

User membandingkan hasil riset suprastruktur (meluruskan bahwa desain *Split/Dual Island* khusus kapal kontainer, bukan kapal curah) dan mengirim 2 gambar referensi penampang melintang kapal curah (`REF-006` 📷: *Midship Section of a Bulk Carrier* & *Ship Ballast Tank Arrangement*). Diterapkan menyeluruh pada `hull.js`, `superstructure.js`, `index.js`, dan `qc-bulk-carrier.mjs`:
1. **Interior palka oktagonal nyata (`hull.js`, 📷 REF-006):** ditambah *Topside / Upper Wing Ballast Tanks* miring di sudut atas kiri-kanan (ruang dalam melebar di bawah dek lalu menyempit kembali di *Hopper Tanks* bawah), *Lower Bulkhead Stool* miring di pangkal sekat bergelombang, dan *Side Shell Frames* vertikal; ditambah tiang bendera buritan (`sternFlagstaff`).
2. **Suprastruktur Panamax 6T *chamfered* & detail dek (`superstructure.js`):** Panamax ditingkatkan menjadi 6 tingkat ramping bersudut muka depan terpotong miring (*chamfered corners*), ujung *bridge wings* tepat sejajar batas lebar `32,25 m ≤ 32,26 m` + jendela pandang bawah (*floor-level windows*), *provision crane* terlipat dalam batas lebar (`panamaxWidthOk: true`); Supramax & Handysize badan lebih *inset* + 6 penegar ombak depan lantai 1 lebih masif; seluruh kelas ditambah papan `SAFETY FIRST`, 4 lampu sorot dek, pelampung cincin oranye (`InstancedMesh`), dan tangga lambung terlipat (*accommodation ladder*) kiri-kanan.
3. **Optimasi segitiga & QC (`qc-bulk-carrier.mjs`):** mengalihkan bingkai/sill jendela & rusuk palka dalam dari `rbox` ke `BoxGeometry` menghemat ~25k segitiga tanpa mengurangi tampilan pada skala 229 m — seluruh 4 konfigurasi **lulus 100%** di **`85,4k–94,2k` segitiga** (turun jauh dari `116,8k`!), `94–138` mesh, `panamaxWidthOk`, `doorClearanceOk`, `rearClearanceOk` semuanya `true`.

### §71. Perbaikan Klik QC Viewer: Peta Bagian `mergedParts`, Klik Ulang Tembus Lapis, & Hover Intip 3D (8 Desember 2026)

User melaporkan bahwa di preview `K:superstructure` klik di posisi yang berdekatan sering memunculkan nama yang membingungkan (`K:accommodationDeckCap`, `K:accommodationLadder#2`, dll.). Penyebab utamanya: `mergeStaticByMaterial()` (§62, §64) menggabungkan semua mesh statis bermaterial sama menjadi 1 mesh dengan nama bagian pertama, sementara `qc.js` hanya memilih 1 objek terdepan tanpa informasi sub-bagian.

Paket lengkap diterapkan di 2 file inti (tanpa mengubah file aset mana pun):
1. **Peta bagian asli di `src/core/helpers.js` (`mergeStaticByMaterial`):** setiap penggabungan kini menyimpan `mesh.userData.mergedParts` berisi rentang segitiga (`startFace`–`endFace`), jalur nama asli (`subPath`), dan kotak batas lokal (`box`), termasuk mendukung *nested merge*. Jumlah *draw call* tetap sama (0 tambahan beban GPU).
2. **Klik presisi, tembus lapis, & hover di `src/viewer/qc.js` (+ sedikit gaya di `ui.css`):**
   - Raycast membaca `hit.faceIndex` (binary search) → breadcrumb, kode salin, dimensi/posisi tooltip, tombol fokus kamera, dan kotak pilihan merah muda (`LineSegments` mengikuti matriks lokal + animasi) pas membungkus bagian aslinya.
   - Indeks nama aset di-cache per `asset.root` (`WeakMap`) agar `shortCode` & hover berjalan $O(1)$.
   - **Klik ulang di titik yang sama** (atau tekan tombol lapisan `1/N` di panel `#pick`) bergeser ke lapisan di belakangnya (bagian padat didahulukan, transparan tetap bisa dijangkau di akhir daftar).
   - **Hover intip 3D** (khusus mouse, ter-throttle ~55 ms, otomatis mati di perangkat sentuh & saat drag) menampilkan label Indonesia, kode ringkas, dan jumlah lapis di `#qcTip`.
3. **Verifikasi otomatis Playwright (tanpa screenshot):** seluruh 10 cek fitur baru lulus (`0` error; suprastruktur Kapal Curah mendeteksi `59` bagian unik presisi, Eco-Hopper `50` bagian, Container `21` bagian; klik ulang `1/3 → 2/3 → 3/3`, tombol lapisan, breadcrumb induk, & hover on/off semuanya terverifikasi). Regresi penuh `qc-bulk-carrier.mjs` (4 preset) dan `qc-eco-hopper.mjs` (4 preset) juga lulus `100%` (`0` error).

### §72. Revisi QC Visual User pada `K` Kapal Curah Kering: Deck Cap, Pagar & Akses Tangga, Lampu, Air Palka (`R-WATER-01`), & Tutup Palka (`R-DETAIL-01`, `R-PART-01`) (8 Desember 2026)

User melaporkan 6 kelompok temuan QC visual pada `K` Kapal Curah Kering: `K:accommodationDeckCap#5` tembus & tidak rapi, `K:terraceHandrail#39` belum lengkap, tangga menembus & tidak ada akses di setiap dek, lampu sorot & lampu lainnya kurang lengkap/menggantung, `K:hatchCover` clipping air laut ke dalam palka, baut/klem tepi tidak ada, dan panel tutup palka perlu pemisahan & kontrol buka mandiri. Seluruhnya diperbaiki menyeluruh di 5 file (`sea.js`, `hull.js`, `superstructure.js`, `hatches.js`, `index.js`) dan ditambah cek permanen di `tools/qc/qc-bulk-carrier.mjs`:
1. **Anti-clipping air laut (`R-WATER-01`):** `src/komponen/sea.js` ditambah opsi `cutoutHole` (menggunakan `THREE.Shape` + `Path` lubang kontur dalam lambung dari `buildWaterlineCutout(spec)` di `hull.js`, inset `0,24 m` pada rentang sarat `ballast..loaded` ± pasang surut `1,2 m`). Hasil raycast QC: `waterInsideHits = 0` di seluruh palka dan `waterOutsideMisses = 0` di kulit luar lambung (`waterClipOk: true`).
2. **Perbaikan `accommodationDeckCap#5` & pertemuan anjungan (`superstructure.js`):** bevel pelat dek dikecilkan ke `3,5 cm`, `deckDripEdge` ditempatkan di sisi luar tanpa *z-fighting*, `navigationBridge` duduk tepat di atas `capTopY` di dalam tapak `cap#5`, `bridgeWingFloor` bertemu rata (*butt-joint*) setinggi `yBrBot` dengan konsol `bridgeWingBracket` 100% di bawah cap, dan `funnelServiceDeck` mundur bebas dari seluruh cap (`bridgeCapCleanOk: true`).
3. **Pagar lengkap + tangga bebas tembus & akses tiap dek (`superstructure.js`):** step `capWid` antar-tingkat dinaikkan `≥ 1,10 m/sisi` sehingga semua tangga luar berdiri `5 cm` bersih di luar tepi cap atas + dilengkapi bordes pendaratan (`exteriorStairLanding`) berpenopang dan bukaan gerbang resmi (`addRailWithGaps`) pada pagar; pagar belakang & pagar keliling Bridge Deck dilengkapi; ditambah akses tangga Main→Boat Deck, Bridge→Compass Deck, dan tangga vertikal `funnelAccessLadder` ke Funnel Service Deck (`stairClearanceOk: true`, `deckAccessOk: true`).
4. **Lampu kapal lengkap & tertambat (`superstructure.js`, `hull.js`):** 4 lampu sorot dek di bawah catwalk kini punya braket yoke + lensa menyala + tudung, ditambah 2 searchlight sayap anjungan, 2 lampu sorot cerobong, lampu navigasi sisi berumah layar + visor menempel rapat, lampu kerja dinding teras (`InstancedMesh`), lampu tiang haluan (`foremastPlatform`) & tiang radar, serta lampu buritan (`lightsOk: true`).
5. **Tutup palka tersier & pemisahan part (`hatches.js`, `index.js`, `R-DETAIL-01` & `R-PART-01`):** baut/klem *quick-acting* keliling 4 sisi coaming (`178` klem Panamax / `126` klem Supramax & Handysize via 2 `InstancedMesh`), lug klem tepi panel, klem sambungan tengah, strip seal karet gelap, engsel silinder, padeye angkat, rumah roda, serta joint buka-tutup terpisah per palka (`hatchHold1..hatchHoldN`) selain master `hatchOpen` (`hatchCleatOk: true`, `hatchBreakdownOk: true`).
6. **Verifikasi QC Playwright:** `qc-bulk-carrier.mjs` lulus 100% di 4 konfigurasi (`96,7k–108,9k` segitiga / batas `120k`, `100–145` mesh / batas `150`, `0` error/404, semua 19 cek `true`), serta regresi `qc-eco-hopper.mjs` & `sea.js` pada dermaga/pemecah ombak lulus 100%.

### §73. Revisi QC Putaran 2 `K` Kapal Curah (Gangway, Mooring, Booby Hatch, Ventilator, Lower Stool) & Strategi Volume Curah `R-BULK-01` (8 Desember 2026)

User melaporkan 6 kode QC lanjutan pada `K` (`accommodationLadderPort`, `mooringGear`, `holdAccessHatch#6`, `deckVentCap#11`, `bulkheadLowerStool#1`, `grainCargoPile`), meminta palka terbuka/terisi masing-masing, sakelar on/off muatan untuk QC penopang dasar palka, serta menanyakan strategi skill bila material curah menyesuaikan bentuk wadah. Audit koordinat/vertex mengungkap masalah nyata: gangway melayang 1,2–1,8 m di luar lambung buritan & menembus gunwale; `mooringChock` dipasang lurus tidak mengikuti lengkung bulwark + bollard buritan Handysize menembus `aftDeckColumn`; `holdAccessHatch` kotak polos & `deckVentCap` silinder tirus terbalik; `bulkheadLowerStool` kemiringannya terbalik seperti kanopi + kurang lebar 1,29 m ke *hopper*; dan `grainCargoPile` berbentuk balok kotak sempit menyisakan celah 2,37–2,66 m dari dinding palka oktagonal. Seluruhnya diselesaikan sekaligus meresmikan strategi curah proyek:
1. **Strategi `R-BULK-01` & komponen `src/komponen/bulk-cargo.js`:** aturan baru ditambahkan di `skills/inti/_bersama/aturan-anti-slop.md` (*Volume curah mengikuti kontur rongga wadah*). Komponen `createBulkCargoVolume()` menerima profil rongga wadah (`xHalf(y)`, `zHalf(y)`, `yCeiling(x,z)`, `yFloor(x,z)`) dan membentuk grid *heightfield* deterministik ber-*angle of repose* 27° (`📐` curah-kering.md, melanjutkan prinsip §23–24) yang otomatis menempel ke lereng *hopper*, *lower stool*, dinding samping, dan langit-langit *topside wing tank* (siap dipakai ulang untuk *eco-hopper*, silo, truk, & tongkang, serta mendukung kawah kerukan `dimples`).
2. **Perbaikan dek & gangway (`superstructure.js`, `hull.js`):** `accommodationLadder` diputar mengikuti kontur tepi dek di sisi dalam gunwale (0 melayang/tembus) dengan lengan cradle davit nyata & turntable; `mooringChock` & bollard diputar tangensial terhadap lengkung lambung, elevasi forecastle akurat (`depth + 2,41`), posisi buritan bebas `aftDeckColumn`, `aftMooringWinch` ber-rangka samping + motor + drum ber-flens + *warping head*, dan `sternFlagstaff` ber-flens dasar; `holdAccessHatch` menjadi *booby hatch* berlapis (flens, coaming, seal, tutup berengsel, roda kunci) di seluruh kelas kapal; `deckVentCap` menjadi kubah jamur `lathe` + leher kisi gelap + roda pengatur puncak.
3. **Perbaikan interior palka & kontrol per palka (`hull.js`, `hatches.js`, `index.js`):** `bulkheadLowerStool` dibangun sebagai prisma trapesium padat tertutup dengan arah lereng benar (lebar di lantai, rapat ke sekat di atas, menyentuh penuh `holdHopperSlope`), ditambah `holdLadder`, `bilgeWellCover`, dan warna lantai *tank top* kontras; ditambah sakelar Parameter **`showCargo` (on/off)** + preset *Kosong/QC Palka*, joint isi per palka **`cargoHold1..N`** (sarat kapal otomatis mengikuti rata-rata isi seluruh palka; otomatis ballast saat `showCargo = false`), serta siklus `demo(t)` dengan buka palka bergantian & sebagian palka sempat kosong penuh (`0`).
4. **Verifikasi QC Playwright (`tools/qc/qc-bulk-carrier.mjs`):** ditambah cek vertex aktual `gangwayCleanOk` & `mooringCleanOk` (`R-COLL-02`), `lowerStoolDirOk`, `bulkOctagonFitOk`, `perHoldCargoOk`, & `showCargoToggleOk` — seluruh **25 cek lulus 100%** di 4 konfigurasi (`101,3k–115,6k` segitiga / batas `120k`, `97–144` mesh / batas `150`, `0` error/404; regresi `qc-eco-hopper.mjs` lulus 100%).

### §74. Revisi Haluan & Lambung Terpadu `K` Kapal Curah Berdasarkan Referensi MV MEDI SYDNEY (`REF-007` 📷, 8 Desember 2026)

User meminta peninjauan ulang realisme `K:forecastleHull`, `K:hullTopsides`, `K:hullAntifouling`, dan `K:bulbousBow` serta mengirim 3 foto referensi visual **MV MEDI SYDNEY** (render ¾ haluan, wireframe topologi, dan *close-up* haluan → dicatat sebagai `REF-007` di `referensi/katalog.md`). Seluruh profil haluan & lambung dibangun ulang secara terpadu di `src/assets/kapal/bulk-carrier/hull.js`:
1. **Loft S-curve & normal G1 terpadu (`hullPoint`, `computeSmoothGridNormals`, `buildLoftedHull`):** menghapus kapsul `bulbousBow` tempelan & ekstrusi vertikal `forecastleHull` 90°. Seluruh 5 pita kulit lambung (`hullAntifouling`, `bulbousBow` di hidung bawah air `u ≥ 0,88`, `hullBootTop` ramping, `hullTopsides`, & `forecastleHull`) berbagi normal G1 terhitung langsung dari grid permukaan (`0` garis lipatan shading, `0` face terbalik). Profil haluan mengikuti siluet S-curve `REF-007`: hidung bawah air membulat-tumpul penuh menyatu ke lunas → pinggang cekung di batas garis air → *bow flare* cekung kuat (~18–20°) + *raked stem* maju dengan ujung depan membulat lebar (*rounded bow stem*).
2. **Transisi *forecastle* melandai & perlengkapan haluan tersinkron (`buildFairedForecastleWall`, `buildBowAndForecastle`, `buildMooringGear`):** dinding `forecastleHull` menerus mulus dari `hullTopsides` dan turun melandai halus (*curved sheer break*) di belakang menuju `deckGunwale`, dilengkapi dinding belakang `forecastleBreakwater` + 2 tangga naik; `forecastleBulwark` diubah sewarna lambung atas (`mats.topsides`); `anchorPocket` diubah menjadi tabung *hawsepipe bolster* miring keluar-bawah di lengkung *bow flare* dengan jangkar Hall di mulut bawahnya; `mooringGear` haluan membaca kontur puncak `forecastleTopV(spec)`; dan ditambah skala sarat vertikal putih (`bowDraftMark`) di bahu haluan.
3. **Verifikasi QC Playwright (`tools/qc/qc-bulk-carrier.mjs`):** seluruh **25 cek lulus 100%** di 4 konfigurasi (`100,4k–114,5k` segitiga / batas `120k`, `100–147` mesh / batas `150`, `badWinding = 0` pada seluruh 5 pita loft, `waterClipOk = true`, `mooringCleanOk = true`, `0` error/404).

### §75. Revisi QC Putaran 3 `K` Kapal Curah: `mainDeck`, `deckPipeLine`, `anchorWindlass`, & Detail Dek *Forecastle* (`REF-007` 📷, 8 Desember 2026)

User melaporkan 4 temuan QC pada fase `@0.54`: `K:mainDeck` menembus ke depan, `K:deckPipeLine` tidak realistis, `K:anchorWindlass#1`, serta permintaan melengkapi area `K:forecastleFloor#17` sesuai 2 foto *close-up* **MV MEDI SYDNEY** (`REF-007`). Audit vertex & overlap mengonfirmasi: `mainDeck` masih memanjang sampai `u = 1,0` sehingga tepi bawahnya menyembul keluar dinding miring *bow flare* (`12–20` vertex tembus); `deckPipeLine` melayang `12 cm` tanpa penopang, menembus keluar gunwale buritan hingga `0,48 m`, dan menabrak `12` kaki rel `trackwayLeg` di Panamax; tangga naik masih bernama `forecastleFloor`; serta windlass & area forecastle masih polos. Seluruhnya diperbaiki di `hull.js`, `index.js`, dan `tools/qc/qc-bulk-carrier.mjs`:
1. **`mainDeck` bebas tembus (`mainDeckCleanOk: true`):** kontur `mainDeck` dipotong berhenti rapi tepat di belakang `forecastleBreakwater` (`forecastleStartX + 0,15 m`) dan lebar tiap stasiun memakai nilai aman sisi bawah pelat (`depth - 0,26 m`) dikurangi inset `0,10 m`.
2. **`deckPipeLine` & `deckPipeSupport` (`deckPipeCleanOk: true`):** jalur pipa dipindah ke koridor aman antara stiffener coaming & kaki rel Palka #1 (`z = holdStd.wid/2 + 1,35 m`), dibangun sebagai rak pipa ganda sejajar ditopang `deckPipeSupport` setiap `~10 m` yang menancap kokoh ke dek (`0` melayang, `0` keluar lambung, `0` tembus rel).
3. **`anchorWindlass` & detail dek *forecastle* (`📷 REF-007`):** 2 unit *combined anchor windlass & mooring winch* lengkap (pelat dasar, 3 rangka samping, motor, 2 drum tali merah-cokelat ber-flens, *gypsy wheel*, `anchorChain` → `chainStopper` → *spurling pipe*, *warping head*, & 2 roda tangan rem); tangga dipisah bernama `forecastleStair` berpegangan + pagar belakang `forecastleRearRail` dengan bukaan gerbang resmi; ditambah deretan `forecastleBulwarkChock`, *bulwark brackets*, `bosunStoreHatch` + 2 ventilator kecil, serta `foremast` ber-2 *forestays*, 1 *backstay*, klakson *tyfon*, dan pagar platform atas.
4. **Verifikasi QC Playwright (`tools/qc/qc-bulk-carrier.mjs`):** seluruh **27 cek lulus 100%** di 4 konfigurasi (`103,3k–117,6k` segitiga / batas `120k`, `103–150` mesh / batas `150`, `mainDeckCleanOk: true`, `deckPipeCleanOk: true`, `0` error/404).

### §76. Revisi QC Putaran 4 `K` Kapal Curah: `foremastStay#3`, `bridgeWingBracket#3`, `exteriorStairLanding#1`, `aftMooringWinch`, & Pagar Pipa Dek Sewarna Lambung (8 Desember 2026)

User melaporkan 5 kelompok temuan QC lanjutan: `K:foremastStay#3` menembus palka gudang haluan, `K:bridgeWingBracket#3` menembus pintu/pagar teras, `K:exteriorStairLanding#1` (tangga Main→Boat Deck) keluar lambung di Panamax & menabrak pagar dek di Supramax/Handysize, `K:aftMooringWinch#4` & `aftMooringDrum#3` perlu diperdetail, serta `K:deckGunwale#38..#20` diubah menjadi pagar pipa sewarna lambung sesuai foto `MV MEDI SYDNEY` (`REF-007` 📷). Seluruhnya diperbaiki di `hull.js`, `superstructure.js`, `index.js`, dan `tools/qc/qc-bulk-carrier.mjs`:
1. **`foremastStay#3` (`stayCleanOk: true`):** `bosunStoreHatch` digeser ke `z = -2,0 m` dan ujung bawah kabel *backstay* ditambatkan ke pelat padeye di bibir belakang dek *forecastle* (`z = 0`, 0 bentrok).
2. **`bridgeWingBracket` (`bracketCleanOk: true`):** konsol diagonal sayap anjungan kini bertumpu pada sisi luar pelat dek teras di bawahnya (`tPrevAcc.capWid/2 + 0,08 m`) + balok penguat bawah lantai sayap (`0` tembus `weathertightDoor`, `0` tembus `terraceHandrail`).
3. **`exteriorStairLanding#1` & tangga Main→Boat Deck (`landingCleanOk: true`):** `capWid` lantai 1–N dirapikan (`t1.capWid`: `22,0 / 21,4 / 18,6 m`) dan tangga Main→Boat Deck digeser maju `+3,4..3,8 m` ke bagian lambung yang lebih lebar → seluruh tangga & bordes `100%` di dalam pagar dek di Panamax, Supramax, & Handysize.
4. **`aftMooringWinch` & `aftMooringDrum`:** dibangun ulang setara windlass haluan (3 rangka samping, 2 drum gulungan tali merah-cokelat ber-flens, poros baja menerus ke *warping head*, boks motor, panel tuas kontrol, & 2 roda tangan rem).
5. **Pagar pipa dek samping sewarna lambung (`deckGunwale` + `deckRailPost`):** dinding solid & topi putih sepanjang tepi dek utama diganti **pagar pipa 3 susun (tinggi `1,04 m`) + tiang stanchion setiap ~2,8 m + *toe-board* rendah `18 cm`** memakai `mats.topsides` (otomatis mengikuti warna lambung pilihan user, persis foto `MV MEDI SYDNEY` 📷).
6. **Verifikasi QC Playwright (`tools/qc/qc-bulk-carrier.mjs`):** seluruh **30 cek lulus 100%** di 4 konfigurasi (`100,5k–114,9k` segitiga / batas `120k`, `103–150` mesh / batas `150`, `0` error/404).

### §77. Revisi QC Putaran 5 `K` Kapal Curah: `bowDraftMark` Melengkung, Transom `mainDeck`, Kulit Dalam `forecastleHull`, `anchorPocket`, Pipa 2 Sisi, Tiang Pagar, Winch Buritan, & `weathertightDoor#13` (8 Desember 2026)

User melaporkan 7 temuan QC visual: `K:bowDraftMark#1` melayang `49 cm` di atas lengkung cekung haluan, `K:mainDeck` menyembul `+5,1 cm` di belakang transom buritan, `K:forecastleHull` tembus pandang dari sisi dalam, `K:anchorPocket#1` arah miring tabung terbalik, `K:deckRailPost` terlalu tipis (`5,5 cm`) & `K:aftMooringWinch#5` kurang detail, `K:deckPipeLine` baru di 1 sisi, serta `K:weathertightDoor#13` & `weathertightDoorFrame#13` (belakang anjungan) melayang di atas dek & menonjol keluar kusen. Seluruhnya diselesaikan di `hull.js`, `superstructure.js`, dan `tools/qc/qc-bulk-carrier.mjs`:
1. **`bowDraftMark` melengkung (`draftMarkOk: true`):** dibangun sebagai strip 12 segmen vertikal mengikuti `hullPoint(spec, uDraft, v)` + offset normal luar `4,5 cm` (`draftMarkMaxGap = 4,8–5,3 cm`, turun dari `49,2 cm`).
2. **`mainDeck` buritan (`mainDeckCleanOk: true`):** tepi belakang ditarik masuk `+16 cm` dari sisi bawah transom miring (`0` tembus depan, samping, maupun belakang).
3. **`forecastleHull` solid 2 sisi:** ditambah kulit dalam (`innerMesh`, inset `16 cm`) + bibir penutup atas (*top coping*) di-merge ke `forecastleDeck` (`0` tambahan draw call, `badWinding = 0` pada kulit luar).
4. **`anchorPocket` & `bowAnchor`:** tabung *hawsepipe bolster*, cincin `lip`, dan batang `shank` jangkar kini berbagi 1 sumbu vektor `pTop → pBot` (tertanam di atas, menonjol keluar di bawah, menyatu pas di mulut lubang `lip`).
5. **`deckPipeLine` 2 sisi, `deckRailPost` tegas, & detail `aftMooringWinch#5`:** rak pipa ganda + `deckPipeSupport` kini hadir simetris di sisi Port (`-Z`) & Starboard (`+Z`); tiang pagar dipertegas `9 cm` + pelat kaki dasar & pipa `3,2–4,5 cm`; winch buritan ditambah silinder motor hidrolik + tutup, 3 tuas panel kontrol, pipa hidrolik pendek, & batang *roller guide*.
6. **`weathertightDoor` & `weathertightDoorFrame` (termasuk `#13`):** ditambah ambang *sill* `14 cm` menancap kokoh ke dek (`0` celah bawah), daun pintu duduk rapi di dalam bingkai kusen, lengkap gagang pengunci & 2 engsel.
7. **Verifikasi QC Playwright (`tools/qc/qc-bulk-carrier.mjs`):** seluruh **31 cek lulus 100%** di 4 konfigurasi (`103,7k–118,7k` segitiga / batas `120k`, `103–150` mesh / batas `150`, `0` error/404).

### §78. Revisi QC Putaran 6 `K` Kapal Curah: Muka Depan Akomodasi Rata (*Flush Front*) & Jendela Gaya MV MEDI SYDNEY (`REF-007` 📷, 8 Desember 2026)

User menanyakan mengapa muka depan `K:accommodationTier1..N` masih menyisakan tonjolan `K:accommodationDeckCap#1..#(N-1)` dan `K:deckDripEdge#1..#(N-1)` (tidak rata seperti foto referensi **MV MEDI SYDNEY** `REF-007` 📷), serta meminta jendela diperbaiki mengikuti referensi tersebut. Seluruhnya diterapkan di `src/assets/kapal/bulk-carrier/superstructure.js` dan `tools/qc/qc-bulk-carrier.mjs`:
1. **Muka depan rata mulus (*flush front bulkhead* 📷 REF-007):** seluruh kelas kapal (`Panamax` 6T, `Supramax` 5T, `Handysize` 4T) kini menggunakan `dxFront = 0` & `chamfer = 0` dengan bevel `3 cm` + overlap vertikal `6 cm` antar-tingkat agar dinding putih depan menyatu mulus tanpa garis celah. Panjang `len` tier `2..N` pada Panamax & Supramax disesuaikan sehingga posisi dinding belakang (`xBack`) tetap persis di koordinat teruji (area `engineCasing`, `provisionCrane`, tangga belakang, & `freefall` lifeboat tidak bergeser).
2. **Tanpa sisa `accommodationDeckCap` & `deckDripEdge` di depan tingkat rata (`flushFrontOk: true`):** pada lantai `1..N-1`, `capFront` ditarik mundur `8 cm` di belakang dinding muka depan (`xFront - 0,08`) dan `deckDripEdge` dihapus (termasuk pagar depan tingkat rata; ujung depan koridor samping tetap berpagar rapi dan `liferaftCradle` Boat Deck digeser ke belakang pintu samping). Hanya lantai teratas (`Bridge Deck`) yang tetap memanjang `+0,50 m` dengan `deckDripEdge` untuk menopang `bridgeFrontCatwalk`, lampu sorot, & anjungan.
3. **Jendela kabin & kaca anjungan gaya `REF-007` 📷 / 📐 ISO 3903:** ukuran `addWindowRow` diubah ke jendela maritim kompak (`0,62 × 0,72 m`) dengan bingkai gelap tipis (`5 cm`), kaca tipis rapat, dan *sill* rata (`6 cm` × `3,5 cm`). Lantai 1 muka depan dibuat polos hanya ber-`frontBulkheadStiffener` penahan ombak (*green water* 📐) + 2 lampu kerja; lantai `2..N` memakai grid kolom vertikal sejajar antar-tingkat (`6` kolom Handysize, `6–8` kolom Supramax/Panamax sesuai lebar lantai). Kaca depan anjungan (`navigationBridge`) diperhalus menjadi 7 panel simetris dengan mullion ramping (`8 cm`).
4. **Verifikasi QC Playwright (`tools/qc/qc-bulk-carrier.mjs`):** ditambah cek `flushFrontOk` — seluruh **32 cek lulus 100%** di 4 konfigurasi (`Panamax Free-fall: 117.154 tris / 103 mesh`, `Panamax Davit: 118.794 tris / 103 mesh`, `Supramax: 108.126 tris / 150 mesh`, `Handysize: 102.898 tris / 150 mesh`, `0` error/404, `badWinding: 0`).

### §79. Revisi QC Putaran 7 `K` Kapal Curah: Hapus `accommodationDeckCap#1..#(N-1)`, *Panama Chock* Oval Haluan, & Pembaruan Dek Utama Panamax (`REF-008` 📷, 8 Desember 2026)

User meminta menghapus sisa `K:accommodationDeckCap#1`, memperbaiki `K:forecastleBulwarkChock#3`, serta mengunggah 2 foto referensi nyata dek **Panamax** (dicatat sebagai `REF-008` di `referensi/katalog.md`). Seluruhnya diselesaikan di `superstructure.js`, `hull.js`, `hatches.js`, `index.js`, `deck-crane.js`, dan `tools/qc/qc-bulk-carrier.mjs`:
1. **Hapus total `accommodationDeckCap#1..#(N-1)` (`flushFrontOk: true` 📷 REF-007):** lebar badan akomodasi dibuat seragam tegak (`16,4 / 15,8 / 14,0 m`) tanpa pelat teras menonjol di lantai bawah — hanya tersisa 1 pelat `Bridge Deck` di puncak + `aftCasingDeck` di belakang. Tangga luar diubah menjadi **tangga zig-zag (*switchback*)** menempel dinding samping belakang lengkap bordes & pintu kedap cuaca tiap lantai (`deckAccessOk: true`, `stairClearanceOk: true`), rakit penolong pindah ke `aftCasingDeck`, dan `bridgeWingBracket` bertumpu langsung ke dinding samping putih rumah akomodasi (`bracketCleanOk: true`).
2. **Perbaikan `forecastleBulwarkChock` (📷 REF-007):** balok kotak kasar diganti **lubang tambat oval (*Panama chock*)** tipis (`24 cm`, pas menyelimuti pagar `22 cm`) dengan cincin luar membulat & rongga oval gelap, dipasang di posisi nyata (1 unit di ujung hidung haluan `z = 0` + 2 pasang di bahu landai kiri–kanan, 0 tembus dinding lengkung).
3. **Pembaruan dek utama `mainDeck` & palka Panamax (📷 REF-008):**
   - Warna dek utama diubah ke **merah oksida / bata (`#7e3b30`)** serasi coaming & tutup palka.
   - Ditambahkan **jalur pejalan kaki keselamatan hijau bertepi kuning (`deckWalkway`, 1 mesh menyatu 2 sisi)** yang mengikuti lengkung haluan di kiri & kanan dek, melintas rapi di bawah rel palka.
   - Rak pipa dek diperkaya dengan **saluran pelindung kabel/pipa (`deckPipeDuct`)**, **pipa pemadam kebakaran merah terang (`firePipeLine`)** + katup hidran (`fireHydrant`), serta **tangga pelintas pipa (`pipeCrossover`)** berpegangan putih di tiap antar-palka.
   - Ventilator jamur (`deckVent`) & *booby hatch* (`holdAccessHatch`) dipindahkan rapi ke ruang *cross-deck* antar-palka serasi warna dek dengan pagar pengaman putih.
   - Khusus Panamax (`side-rolling`): rel `hatchTrackway` diubah menjadi **1 kolom kaki utama di ujung luar** + **braket segitiga `trackwayGusset`** (koridor bawah rel 100% lega bagi jalur hijau!), ditambah **garis putus kuning tengah & 4 marka lingkaran kuning sudut** pada tutup palka, **nomor palka putih `1..7`** (1 mesh atlas kanvas), serta **marka bundar area *winching* helikopter ("H" hijau–putih–kuning)** di atas Palka #4 yang terbelah presisi mengikuti kedua panel saat dibuka!
4. **Verifikasi QC Playwright (`tools/qc/qc-bulk-carrier.mjs`):** seluruh **32 cek lulus 100%** di 4 konfigurasi (`Panamax Free-fall: 117.734 tris / 120 mesh`, `Panamax Davit: 119.374 tris / 120 mesh`, `Supramax: 107.570 tris / 149 mesh`, `Handysize: 103.258 tris / 149 mesh`, `0` error/404, `badWinding: 0`).

### §80. Revisi QC Putaran 8 `K` Kapal Curah: Kembalikan Koridor Samping, Anti-Tabrak Baling-Baling, Pagar Buritan, Kaca Anjungan Menyatu, & Paket Detail Perlengkapan (8 Desember 2026)

User melaporkan 11 butir QC: mengembalikan koridor samping & tangga beraturan (tanpa sisa `accommodationDeckCap` di muka depan), `K:propellerBlade#3` menabrak `hullAntifouling`, pagar pipa dek belakang dengan celah luncur sekoci, posisi `engineVentTrunk#1`, kaca samping anjungan menyatu dengan kaca depan, klarifikasi & perbaikan `bridgeWingFloorWindow#3`, serta penambahan detail pada `liferaftCanister`, `deckAhuUnit`, `provisionCrane`, `navSideLight`, `chainStopper#1/#3`, dan `anchorChain#1`. Seluruhnya dikerjakan di `superstructure.js`, `hull.js`, `hatches.js`, `index.js`, dan `tools/qc/qc-bulk-carrier.mjs`:
1. **Koridor samping & tangga lurus beraturan (`flushFrontOk: true`):** mengembalikan susunan teras samping bertingkat + tangga luar lurus rapi (§78) sementara ujung depan pelat koridor lantai `1..N-1` ditarik mundur `55 cm` di belakang dinding depan putih (`capFront = xFront - 0,55`) sehingga muka depan tetap 100% bersih tanpa sisa pelat.
2. **Baling-baling bebas tabrakan (`propellerClearOk: true`):** poros & radius daun (`propY = min(3,85, 0,195·depth)`, `bladeR = min(2,90, 0,76·propY)`) dihitung langsung dari kontur buritan `hullPoint(spec, 0, (propY + bladeR)/depth).x - 1,15 m` → jarak bebas ≥ 65 cm dari `hullAntifouling` pada seluruh putaran `360°`, diverifikasi otomatis lewat cek vertex `propellerClearOk`.
3. **Pagar pipa dek belakang bercelah sekoci:** menambahkan pagar pipa 3 susun + *toe-board* + tiang `deckRailPost` melintang di tepi transom buritan (sewarna lambung `mats.topsides`), dengan bukaan celah resmi `±2,35 m` di tengah khusus untuk jalur luncur sekoci *free-fall* (dan pagar penuh untuk tipe *davit*).
4. **Area belakang akomodasi (`rearClearanceOk: true`):** `engineVentTrunk` dirapikan duduk kokoh di atas `aftCasingDeck` bersih di belakang `tier1` & di depan `rearServiceStair`; `liferaftCanister` dibangun detail (kapsul kubah *lathe* + 2 sabuk gelap + strip oranye + cradle pelana V + HRU); `deckAhuUnit` ditambah skid dasar, louver, kipas kondensor, panel kontrol, & saluran udara masuk ke casing; `provisionCrane` dilengkapi flens ber-gusset, pintu inspeksi, tangga vertikal pedestal, *slew bearing*, boks & tuas hidrolik, silinder 2 tingkat, & puli ujung.
5. **Anjungan & sayap:** kaca depan & kaca samping kiri–kanan anjungan (trapesium miring 13°) menyatu menerus (*wrap-around*); `navSideLight` dilengkapi layar sudut COLREGs 112,5° berbentuk L, braket, visor atas-bawah, lensa Fresnel ber-cincin, & pipa kabel; `bridgeWingFloorWindow` dipindahkan duduk rata horizontal di lantai ujung sayap Panamax (0 menabrak dinding sayap).
6. **Rantai & stopper haluan (`REF-007` 📷):** `chainStopper#1` diubah menjadi *roller bow stopper* (alas lebar, 2 dinding pipi ber-gusset, *roller*, palang *pawl/guillotine* + tuas); `chainStopper#3` menjadi corong bibir *hawsepipe* miring bertingkat + penutup cuaca berengsel; `anchorChain` menjadi **deretan mata rantai *stud-link* bergantian 90°**.
7. **Verifikasi QC Playwright (`tools/qc/qc-bulk-carrier.mjs`):** seluruh **33 cek lulus 100%** di 4 konfigurasi (`Panamax Free-fall: 115.618 tris / 119 mesh`, `Panamax Davit: 117.210 tris / 119 mesh`, `Supramax: 113.390 tris / 148 mesh`, `Handysize: 108.574 tris / 148 mesh`, `0` error/404, `badWinding: 0`).

### §81. Penyelesaian Utang Revisi Aset Lama (`C`, `B`, `F`, `P`) & Simpan Preset Viewer (8 Desember 2026)

User meminta membereskan seluruh utang revisi aset awal dan fitur simpan parameter dari preview (§17, §21, §28, §31, §43–44, §51). Seluruhnya selesai dan lulus audit otomatis:
1. **Komponen *catenary* bersama (`src/komponen/catenary.js`):** solver catenary analitik 3D (`solveCatenary`, `CatenaryCurve`, `layChainCatenary`) yang menjaga panjang busur tetap dengan sampling berjarak busur seragam (deterministik, bebas drift).
2. **Petikemas (`C` — `doors.js`, `index.js`, §17 & §31):** ambang bawah & balok atas ujung pintu dimundurkan 6 cm membentuk ceruk rangka (📐 ISO 1496-1); pivot engsel dipindah ke luar sudut tiang (`L/2 + 0,024`, `W/2 + 0,012`) dengan 4 kuping tetap + pin + bilah engsel berbentuk L sehingga pintu & batang pengunci melipat bersih sampai **270°** (`0` tabrakan segitiga ke tiang sudut maupun dinding samping); arah putar `lockBars` dibalik agar pegangan & *cam* mengayun keluar (`+X`); `camKeeper` ditempel rapat ke `bottomSill`/`topHeader` (`0,00 mm` melayang); marka kode pintu digeser di atas rusuk teratas (`0` tumpang tindih); komentar dinding *corrugated* merujuk resmi `R-BEVEL-01`.
3. **Bollard (`B` — `bollard/index.js`, §21 & §28):** ditambahkan terminasi *soft eye splice* (📐) pada grup `ropeEye` yang sudutnya otomatis mengikuti tangen awal tali sehingga ujung `mooringRope` menempel `0,00 mm` ke ujung *splice* dan `0,00 mm` ke `chock` kapal; kurva Bezier diganti *catenary* berpanjang tetap (`drift ≤ 0,02%`) dengan deteksi kontak bibir beton dermaga (`z = 1,20 m`) agar tali yang sangat kendur bersandar di bibir dermaga tanpa menembus beton maupun air.
4. **Fender (`F` — `fender/index.js`, §21 & §28):** keempat rantai memakai `layChainCatenary` berpanjang tetap (`drift ≤ 0,70%`) ditambah `chainShackle` di kedua ujung (`chainAnchor` & `chainLug`); kompatibilitas dengan Dermaga (`D`) terverifikasi.
5. **Pemecah Ombak (`P` — `breakwater/index.js`, §43–44):** default `crownWall` diubah ke `false` (👤 pengalaman user); saat aktif, `crestRoad` + kepala bulat dicor menjadi **satu bentuk pelat stadion utuh** lewat `extrude` terkompensasi bevel `4 cm` + `applyBoxUV` (`0` celah, `0` sisi silinder terbuka, dimensi eksak); seluruh asumsi (`❓`) dan pengalaman user (`👤`) ditandai di kode.
6. **Viewer — Simpan Preset ke File (`serve.py`, `src/viewer/viewer.js`, `src/assets/custom-presets.json`, §51):** ditambahkan endpoint `POST /__save-presets` (tulis atomik) + tombol `simpan preset` / `hapus preset` di panel `Parameter` yang otomatis dimuat ulang bersama preset bawaan (fallback unduh JSON bila berjalan statis tanpa `serve.py`; ID kode tetap terkunci).
7. **Verifikasi QC Playwright:** `tools/qc/qc-batch-awal.mjs` lulus **100%** untuk `C` (4 preset), `B` (4 kapasitas), `F` (3 skala), `D`, `P` (3 kasus), dan siklus simpan→reload→terapkan→hapus preset Viewer (`0` error); regresi `tools/qc/qc-playwright.mjs` (Eco-Hopper + Viewer + Galeri) juga lulus **100%** (`0` error).

### §82. Aset Ketiga Curah Kering: `G` Grab Crane Pelabuhan / Mobile Harbor Crane (Adaptasi Portacaba + Liebherr LHM 550/420, 8 Desember 2026)

User menyetujui adaptasi rancangan Mobile Harbor Crane dari `/Volumes/Extremez/Portacaba` (`mobile-harbor-crane.js` & `mhc-attachments.js`) yang ditingkatkan ke standar **realistis industri bersih** `SIMULATOR` serta diselaraskan dengan datasheet resmi **Liebherr LHM 550 & LHM 420** (`REF-013` 📐/👤, `spek/grab-crane.md`):
1. **Arsitektur modular 4 file (`src/assets/alat/grab-crane/`):** `undercarriage.js` (sasis I-beam, tangga kisi kiri-kanan, 14–16 bogie ban ganda profil `lathe` dalam 4 `InstancedMesh` ber-kemudi normal/crab/carousel, 4 *outrigger* X berdongkrak hidrolik), `boom.js` (rumah mesin, *counterweight*, kabin bawah & atas panoramik berkaca lantai bawah, menara 4 sisi meruncing + tangga bersangkar & 5 bordes, boom kisi `54 / 48 m`, 2 silinder hidrolik *luffing* eksak, puli beralur berputar & kabel 2/4-tali singgung eksak), `attachments.js` (4 alat ujung cepat-ganti: *Clamshell Grab* 4-tali *slider-crank* + muatan biji curah & aliran tuang `R-BULK-01`, *Ramshorn Hook 144 t*, *Telescopic Spreader 20/40/45 ft*, *Orange Peel 6 cakar*), dan `index.js` (`Asset` kode `G`, 4 preset, 10 *joint* terkelompok, 4 *socket* bertipe, `getGrabDropState()`, `demo(t)` siklus bongkar halus 18 dtk).
2. **Pelajaran teknis baru:**
   - **Fisika dongkrak *outrigger* 2 fase (`0..0,85` turun ke `y = 0`, `0,85..1,0` angkat sasis `+10 cm` sambil alas tetap menapak `y = 0,000 m`)** — mencegah pelat alas ikut melayang saat sasis terangkat.
   - **Audit celah *outrigger* terlipat (*stowed*)** langsung menangkap selisih 10 cm antara pinggir dalam pad dan cincin kemudi bogie di putaran pertama; diselesaikan dengan memundurkan engsel `hingeZ` (`+10 cm`) & merampingkan `padWidZ` (`1,84 m`) → `stowedCollisionCount: 0` di LHM 550 & LHM 420.
3. **Audit forensik 3D & revisi 5 temuan nyata (sebagian warisan kode Portacaba):**
   - **Drum & kabel *winch* bebas menara/tangga (`winchRopeClearOk: true`):** `hoistWinchDrum` dipindah ke belakang tangga menara (`x = -4,65 / -4,40 m`) dengan puli deflektor belakang (`rearApexSheave` di `x = -2,80 m`, `z = ±0,90 m` di luar lebar tangga `±0,66 m`) + kabel lintasan atas puncak menara sehingga 100% bebas tembus dinding menara & tangga.
   - **Kemudi bogie ekstrem bebas sasis (`steerClearOk: true`, `steerSpineHits: 0`):** `chassisSpine` dirampingkan ke `2,60 m` (`±1,30 m`) dari `spec.trackW` sehingga seluruh 14–16 bogie bebas berbelok `±45°` & `carousel` (`0` tembus, sebelumnya tembus `16–32 cm`).
   - **Tiang pemandu teleskopik *clamshell* (`grabGuideNestedOk: true`):** diubah menjadi selongsong atas (`grabGuideSleeve`) + tiang geser naik dari balok bawah (`grabGuidePost`) yang selalu bersarang `0,53–1,46 m` di seluruh bukaan `0..1` (`0` lepas, `0` masuk ruang biji curah).
   - **Keselarasan 1 sumber kebenaran tali & puli (`sheaveRopeAlignedOk: true`):** jumlah & posisi `z` puli puncak, puli ujung boom, dan puli *headblock* diturunkan langsung dari `hoistRig.ropeZs` (`[-0,90, -0,32, +0,32, +0,90]` utk 4-tali & `[-0,72, +0,72]` utk 2-tali, `0 mm` offset).
   - **Pembersihan komponen hiasan menganggur (`noIdleRollerOk: true`):** `boomGuideRoller` (warisan Portacaba yang menganggur `7–10 m` di bawah kabel) dihapus.
4. **Promosi pembelajaran (`catatan/temuan.md` & `skills/inti/_bersama/aturan-anti-slop.md`):** temuan MHC dipromosikan menjadi aturan tetap **`R-KIN-02`** (pemandu geser dari batas *joint*, dongkrak 2 fase, lantai aman `demo(t)`) dan **`R-COLL-03`** (uji pose lipat & belok ekstrem, kabel bebas tembus bodi padat, tali-puli 1 sumber kebenaran, tanpa komponen hiasan menganggur), plus pola `InstancedMesh` 4-draw-call untuk kendaraan banyak roda (`R-PERF-01`).
5. **Verifikasi QC Playwright (`tools/qc/qc-grab-crane.mjs` — 16 cek):** lulus **100%** di 5 konfigurasi (`LHM 550 Clamshell`, `LHM 420 Clamshell`, `LHM 550 Hook`, `LHM 550 Spreader 45 ft`, `LHM 550 Orange Peel`) — `62.698–66.702` segitiga (batas `120k`), `115–136` mesh (batas `150`), `0` error/404/NaN, seluruh 16 cek `true`, dan klik UI Viewer terverifikasi. Menunggu QC visual user di viewer.

### §83. Aset Keempat Curah Kering: `T` Truk Curah Biji-Bijian — Tipper 6×4 & Hopper Trailer 40 ft (8 Desember 2026)

User menyetujui spesifikasi `spek/bulk-truck.md` (`REF-014` 📐/👤) dengan 2 varian truk curah biji-bijian dalam satu aset `T` (`src/assets/kendaraan/bulk-truck/`), langsung menerapkan pelajaran baru `R-KIN-02`, `R-COLL-03`, dan pola `InstancedMesh` roda dari `G` MHC:
1. **Arsitektur modular 4 file:** `cab.js` (kabin *cab-over* ber-lengkung roda `extrude`, gril 5 bilah, kaca berkusen + wiper, *sun visor*, spion ganda, tangga pintu, sasis I-beam, tangki BBM/aki/udara, komponen `createWheelSet` ban `lathe` `InstancedMesh`, serta komponen `buildRollTarp` terpal gulung anti-hujan), `tipper.js` (Varian 1: bak berongga 4 rusuk + kanopi kabin, pintu belakang menggantung tegak, silinder hidrolik 4 tingkat miring bersarang `0,58–1,25 m`, `bulk-cargo.js` + aliran tuang belakang), `hopper-trailer.js` (Varian 2: trailer aluminium 40 ft ber-sendi *fifth wheel* `±35°`, 2 corong bongkar bawah `clearance 0,68 m` + pintu geser + engkol + 2 aliran tuang bawah, *landing gear* 2 fase, tangga belakang & platform intip, 8 roda tandem trailer, 2 kompartemen biji `bulk-cargo.js`), dan `index.js` (`Asset` kode `T`, 4 preset, *socket* `cargoBedIn`/`cargoDischargeOut`/`wheelCenter`, `demo(t)`).
2. **Pelajaran teknis baru:** `THREE.Box3().setFromObject` tetap menghitung mesh `visible = false`, sehingga mesh aliran tuang `tipperCargoPour` saat nonaktif wajib diparkir di dalam bodi (`scale = 0.01`) agar tidak menarik `minY` ke `-1,0 m` (dicatat di `catatan/temuan.md`).
3. **Audit forensik 3D & revisi QC putaran 1 (`R-MATE-01/02`, `R-ART-01`, `R-COLL-02/03`):**
   - Menambahkan **braket fisik nyata (`maxBracketGap = 0,0000 m`)** untuk tangki BBM, kotak aki, tabung udara, knalpot (2 klem kabin + pipa bawah & muffler ke sasis), spakbor tandem (3 batang braket ke sasis), per daun suspensi depan/belakang, serta menyambung rapat `trailerRearSubframe` & `landingGearCrossBeam` ke dek trailer (`subGap = 0`, `lgBeamGap = 0`).
   - Memperpendek `frontAxleBeam` (`±0,57 m`) agar `frontAxleHits = 0` di `0°` & `±35°`; memindahkan dudukan silinder jungkit tipper ke depan gardan (`x = -0,72 m`) & mengosongkan palang silang di ruang kerja silinder (`hoistHitsDiff = 0`, `hoistHitsCross = 0`); menggeser tangga belakang trailer ke sisi kiri platform (`ladderHitsPlatform = false`), menaikkan `fifthY` (`1,30 m`) & menggeser `landingGear` ke `-2,35 m` (`artMudHits = 0`), serta merapatkan bibir 2 corong hopper ke dek depan/belakang & sekat tengah (`maxBowlGap = 0,0000 m`).
   - Menambahkan **lapisan rongga interior gelap + bingkai karet menonjol** pada kaca depan & kaca samping (`windowRecessOk: true`), memunculkan **4 tangga naik pintu** pada kedua varian (`entryStepsOk: true`), menambah bibir lengkung spakbor roda depan (`cabWheelArchFlare`), dan mengganti engkol terpal menjadi engkol huruf-Z tersambung + rel pengait tepi.
4. **Revisi QC visual user putaran 2 (10 butir spesifik + realisme truk nyata):**
   - `cabWindshieldFrame` & `cabSideWinFrame` diubah menjadi bingkai karet 1-bagian utuh berlubang (`buildContinuousWindowFrame` bersudut membulat, `0` sudut patah); `cabSunVisor` diberi profil lengkung + 4 braket fisik ke dahi kabin (`visorMountedOk: true`); `cabDoorSeam` batang timbul dihapus & diganti garis pintu penuh datar (`cabDoorOutline` decal) + pegangan naik pilar B tepat di atas tangga pintu (`doorFlushOk: true`).
   - `rearLampBox` (dan `trailerLampBox`) dipasang rapat di palang dudukan lampu belakang penuh selebar truk (`rearLampCarrierBeam` / `trailerLampValance`, `rearLampMountedOk: true`); kubus `cabRoofMarker` diganti lampu *clearance* terintegrasi di visor + 1 lampu suar kerja kuning pelabuhan ber-dudukan karet (`roofLightsOk: true`); `cabWiper` dibangun 3 bagian nyata (poros cowl + lengan + bilah karet, `wiper3PartOk: true`).
   - Kurva busur & lembaran terpal diturunkan dari 1 rumus sinus eksak (`tarpGapAboveBow = +1,44 cm`, `0` tembus busur); `tailgateHingePin` dipecah jadi 2 engsel sudut pendek (`< 35 cm`, bukan 1 batang melintang) + kait kunci bawah (`tailgateCornerPinsOk: true`); `hoistBaseCradle` & `hoistUpperCradle` dilengkapi kuping clevis + pin trunnion horizontal + mata engsel silinder di kedua ujung (`hoistClevisOk: true`).
   - Peningkatan realisme truk menyeluruh: profil kabin aerodinamis membulat, gril berbingkai utuh + emblem + pijakan cuci kaca di bumper, **spakbor tandem lengkung** (`buildCurvedTandemFender` di kedua varian, menggantikan papan datar kaku), poros penggerak (*driveshaft*) mesin→gardan tandem, tangki oli hidrolik (tipper), & boks gir pintu corong (hopper).
5. **Revisi QC visual user putaran 3 (proporsi pintu, kaca samping kedua, & tangga naik depan):** berdasarkan foto close-up kabin dari user, `createExactDoorOutlineTexture` dihitung langsung dari koordinat 3D meter aktual kabin & lengkung roda sehingga garis pintu 100% konsentris dengan spakbor roda & pilar A; lebar pintu dirampingkan ke depan (`~1,35 m`) sambil menambah **kaca samping kedua (`cabRearQuarterFrame/Glass`)** di belakang pilar B; 2 anak tangga naik pintu dipindah ke **depan lengkung roda tepat di bawah pintu depan** (khas truk *cab-over* nyata, `0` tabrak ban belok `±35°`); serta 4 braket *sun visor* dirapikan menempel di sisi bawah visor agar profil atasnya mulus.
6. **Revisi QC visual user putaran 4 (kaca pintu trapesium miring & garis pintu bersih dari bevel depan):** `cabSideWinFrame`/`cabSideWinRecess`/`cabSideWinGlass` diubah dari persegi panjang kaku menjadi **trapesium miring bersudut membulat (`buildSlopedSideWindow`)** dengan tepi depan lurus sejajar pilar A (`sideWinFrontSlopeDx = 0,1738–0,1781 m`); garis depan pintu pada `createExactDoorOutlineTexture` digeser mundur ke inset `0,145 m` dengan lengkung lutut kontinu agar 100% menempel di bidang datar samping kabin (tidak pernah naik ke bevel depan `7,5 cm` maupun area kaca depan); serta pangkal tangkai spion diposisikan di strip logam pilar A tanpa menutupi kaca.
7. **Verifikasi QC Playwright forensik (`tools/qc/qc-bulk-truck.mjs`):** lulus **100%** di 4 preset (`Tipper 6×4`: `28.790` tris / `55` mesh, `9,32 × 3,38 × 3,14 m`; `Hopper Trailer 40 ft`: `39.330` tris / `60` mesh, `17,00 × 3,52 × 3,14 m`, `0` error/404/NaN, `sideWinSlopedOk: true`, seluruh cek forensik & QC visual `true`). Menunggu QC visual user di viewer.

### §84. Penambahan aturan urutan komponen per kategori `R-ORDER-01` (9 Desember 2026)

1. **Konteks diskusi:** user menanyakan apakah pembuatan objek prosedural di Three.js untuk kendaraan, traktor, kapal, bangunan, dan jalan harus berurut, bagaimana memastikan komponen dan keterhubungannya, serta memastikan penambahan urutan baku tidak memperlambat kerja dengan konfirmasi berulang per komponen (`A → confirm → B → confirm`).
2. **Keputusan user:** menyetujui penambahan **urutan susunan komponen baku per kategori** ke aturan dan templat spek dengan tetap mempertahankan alur **1× persetujuan di lembar spek** (setelah disetujui, agen membangun berurut dari komponen dasar hingga detail dan menyelesaikan cek QC otomatis sekaligus sebelum diserahkan ke QC visual user).
3. **File yang diperbarui:**
   - `skills/inti/_bersama/aturan-anti-slop.md`: menambah aturan resmi **`R-ORDER-01`**.
   - `spek/TEMPLAT-SPEK.md`: menambah panduan urutan baku di Bagian 4 untuk 4 kategori (*Kendaraan/Traktor*, *Alat Berat & Mesin*, *Kapal & Aset Air*, dan *Bangunan/Silo/Jalan/Infrastruktur*).
   - `skills/inti/spesifikasi-aset/SKILL.md` & `skills/inti/bangun-aset/SKILL.md`: merujuk `R-ORDER-01` dan menegaskan 1× persetujuan spek lalu bangun tuntas tanpa jeda konfirmasi per bagian.
   - `catatan/temuan.md` & `KONTEKS.md`: mencatat promosi `R-ORDER-01`.

### §85. Sinkronisasi dokumen skill & catatan usang Bagian 1 (9 Desember 2026)

1. **Sinkronisasi yang dibereskan:**
   - `skills/inti/_bersama/peta-skill.md` & `KONTEKS.md`: meluruskan status 4 skill inti (*stabil & diperbarui saat ada promosi aturan baru*) serta status skrip QC otomatis (T7 aktif di `tools/qc/`).
   - `skills/inti/_bersama/daftar-cek-qc.md`, `skills/inti/qc-anti-slop/SKILL.md`, & `skills/inti/bangun-aset/SKILL.md`: melengkapi rujukan aturan yang sempat tertinggal (`R-KIN-02`, `R-COLL-03`, `R-BULK-01`, `R-ORDER-01`, `R-SMOOTH-01`).
   - `skills/inti/_bersama/konvensi-penamaan.md` & `KONTEKS.md`: memperbarui status Langkah 4 (5 aset awal sudah memakai ID Inggris) & contoh kode QC (`P:crestRoad`, `C:rightDoor › lockRod`).
   - `src/core/asset.js`: meluruskan komentar kepala soal arah depan aset (`+X` atau `+Z` sesuai profil/spek).
2. **Yang menunggu keputusan user (disertai rekomendasi):** anggaran segitiga `anggaran-performa.md` vs `R-SMOOTH-01`, 2 temuan `Baru` di `catatan/temuan.md`, serta `skills/domain/maritim/` & skill 7–9.

### §86. Pelonggaran anggaran performa, promosi 2 temuan `Baru`, & paket aturan bentuk referensi (9 Desember 2026)

1. **Keputusan user atas Bagian 1:**
   - **Anggaran performa (`skills/inti/_bersama/anggaran-performa.md`):** user memutuskan untuk melonggarkan batas segitiga agar benda melengkung mulus (`R-SMOOTH-01` didahulukan, tidak kotak/patah-patah). Batas sementara (`❓`) dinaikkan menjadi: kecil `≤ 25k`, sedang/kendaraan `≤ 80k`, mesin besar `≤ 150k`, kapal utama `≤ 220k`, infrastruktur berulang `≤ 180k`, sementara batas jumlah mesh/*draw call* dan optimasi *merge*/*instancing*/*LOD* tetap dijaga.
   - **2 temuan `Baru` di `catatan/temuan.md` dipromosikan:** temuan `T` (mesh efek `visible = false` wajib diparkir di dalam bodi `scale ≤ 0,01` agar tidak merusak `Box3`) masuk ke `R-SCALE-01`; temuan `K` (batas sub-zona & *lofting* terindeks) masuk bersama paket aturan bentuk Bagian 2.
   - **`skills/domain/maritim/` & skill 7–9:** dibiarkan dulu hingga aset Tahap C masuk tahap rakit dunia (`src/dunia/`).
2. **Penambahan Bagian 2 (5 aturan bentuk & referensi di `aturan-anti-slop.md` + sinkronisasi penuh):**
   - **`R-PROP-01`:** kunci rasio & batas sub-zona dari foto/datasheet (bukan hanya `P × L × T` total).
   - **`R-FORM-02`:** bodi meruncing 2–3 arah wajib memakai *lofting* terindeks (*shared vertices*) agar mulus saat `R-SMOOTH-01` aktif, serta keselarasan sudut miring dengan struktur induknya.
   - **`R-SURF-01`:** garis pintu/trim/terpal/marka diturunkan dari rumus/kurva induk dan aman di luar radius bevel sudut.
   - **`R-MESH-01`:** validasi *normal* menghadap keluar (0 tembus pandang), lubang struktural dekat dilubangi fisik bukan stiker, dan tebal dinding berongga nyata.
   - **`R-LOOK-01`:** pemisahan kontras terang-gelap & *roughness* antar-bagian bersentuhan serta cek sudut kamera foto referensi di QC visual.
   - Seluruhnya disinkronkan ke `spek/TEMPLAT-SPEK.md`, `pencatat-referensi/SKILL.md`, `spesifikasi-aset/SKILL.md`, `bangun-aset/SKILL.md`, `qc-anti-slop/SKILL.md`, `daftar-cek-qc.md`, `catatan/temuan.md`, dan `KONTEKS.md`.

### §87. Pemecahan katalog & glosarium, ringkas `KONTEKS.md`, & perawatan otomatis dokumen (9 Desember 2026)

1. **Perapian dokumen berlebih:**
   - `KONTEKS.md` §7 poin 8–11 diringkas dari uraian per revisi menjadi ringkasan status 1–2 kalimat + metrik akhir + rujukan `§N`.
   - `referensi/katalog.md` (407 baris) dipecah menjadi templat + indeks ringkas, sedangkan detail kartu `REF-001`–`REF-014` dipindahkan ke `referensi/kartu/*.md` (`eco-hopper.md`, `bulk-carrier.md`, `grab-crane.md`, `bulk-truck.md`, `lintas-domain.md`).
   - Lampiran A (`HISTORI.md`) dipindahkan ke `catatan/glosarium.md`, dan Lampiran B (daftar file pra-Tahap B yang sudah usang) dihapus karena digantikan `KONTEKS.md` §5.
2. **Perawatan otomatis (`AGENTS.md`, `qc-anti-slop`, & `tools/qc/cek-dokumen.mjs`):**
   - Menambahkan aturan tata kelola otomatis di setiap akhir langkah/aset (ringkas `KONTEKS.md`, pecah kartu `REF`, sinkronkan rujukan `R-*`, bersihkan catatan kedaluwarsa, serta usulkan promosi temuan `Baru` & ekstraksi `src/komponen/`).
   - Membuat skrip `tools/qc/cek-dokumen.mjs` untuk memindai batas baris `.md`, sinkronisasi `R-*`, kelengkapan `REGISTRY ↔ spek ↔ REF ↔ qc`, keselarasan `socket` vs `model-domain.md`, audit `Math.random()`/`Date.now()` + `// ❓ asumsi:`, file kode gemuk, dan temuan `Baru` dalam satu perintah terminal.

### §88. Audit bersih & perbaikan `R-SMOOTH-01` + `K` (`mooringChock` / `socketsOk`) (9 Desember 2026)

1. **Perbaikan akar masalah *shading* & *faceting* (`helpers.js` + `H`/`G`/`T`/`K`):**
   - `smoothCreased` di `src/core/helpers.js` ditingkatkan menjadi **kelompok halus terhubung rusuk (*edge-connected smoothing groups*)** sehingga dua segitiga di kedua ujung rusuk `< creaseDeg` selalu berbagi normal identik (`0` pita bayangan pada bevel/extrude); `extrude` juga mendeteksi lengkung penuh `absellipse`/`absarc` (`hasWideArc`) agar jumlah titik kurva memakai `arcSegShape` penuh.
   - Menghilangkan segmen keras manual di `H:extractorFanBox` (`pts 10 → 32`), `G:hoistWinchRope`/`hoistDropRope` (`6 → 36`) & `G:grabPour` (`10 → arcSeg`), `T:rearDifferential` (`10,8 → arcSeg`), serta `K` (`firePipeLine` elbows, `craneGrabPour`, `lifeboatHull` nozzle, `compassBinnacleDome`, `vsatDome`, `forecastleFloor`, `forecastleBulwarkChock`).
2. **Perbaikan `K` & sinkronisasi 4 skrip `tools/qc/qc-*.mjs`:**
   - Menggeser `mooringChock` samping di `src/assets/kapal/bulk-carrier/hull.js` (`zChEdge - 0,50` & tangen di `xCh`) → `mooringCleanOk: true` di seluruh kelas kapal.
   - Menyelaraskan batas anggaran di `qc-eco-hopper.mjs` (`80k`), `qc-grab-crane.mjs` (`150k`), `qc-bulk-truck.mjs` (`80k`), & `qc-bulk-carrier.mjs` (`220k`), serta memperbaiki cek `socketsOk` (`cfg.expectGrab`) pada `qc-bulk-carrier.mjs`.
3. **Verifikasi akhir 100% lulus:** `cek-faceting.mjs semua` (`0` Major di semua 9 aset `C/B/F/D/P/H/G/T/K`), `qc-eco-hopper.mjs` (`EXIT=0`), `qc-grab-crane.mjs` (`EXIT=0`), `qc-bulk-truck.mjs` (`EXIT=0`), dan `qc-bulk-carrier.mjs` (`EXIT=0`).

### §89. Aset Kelima Curah Kering: `V` Conveyor Tertutup — Sabuk & Rantai (`REF-015`, 9 Desember 2026)

User memilih melanjutkan Tahap C pada aset **`V` Conveyor Tertutup** (`src/assets/angkut/enclosed-conveyor/`), menyetujui spesifikasi `spek/enclosed-conveyor.md` (`REF-015` 📐/👤) dengan permintaan tambahan kaca intip di beberapa titik selain pintu inspeksi:
1. **Arsitektur modular 4 file (`R-ORDER-01`):** `trestle.js` (tapak pondasi beton + baut angkur di `y = 0`, menara tiang H-beam bersilang X, rangka galeri *under-slung Warren truss* sehingga kedua sisi selubung bebas halangan, *catwalk* kisi baja `M.grating` berpagar `1,1 m` di sisi `-Z`, & tangga vertikal berkurung `createLadder` / tangga masuk), `housing.js` (palung bawah + tudung atap tahan hujan berongga nyata, dinding samping modular ber-flens tiap `2 m` dengan lubang fisik `THREE.Path` untuk `2` pintu inspeksi & `6–7` kaca intip + `1` kaca intip tudung kepala `R-MESH-01`, panel pelepas ledakan NFPA 68 + tudung pengarah, kipas *blower air-cushion* pada varian sabuk, motor + *gearbox* + pelindung kuning + panel kontrol di `+Z`, sakelar & tali darurat merah, serta corong terima `feedIn` & corong buang bawah), `mechanisms.js` (puli mahkota & puli ekor bersirip `lathe` + pengencang ulir ekor `takeUpTension`, *cleat* sabuk / *flight* rantai UHMW `InstancedMesh`, aliran biji dalam palung dengan tekstur bergerak `beltRun`, aliran tuang corong kepala parkir `scale 0,01` saat nonaktif `R-SCALE-01`, `2` pintu inspeksi berengsel `0°..95°`, gerbang corong buang, & lampu status), serta `index.js` (`Asset` kode `V`, `5` preset, `6` joint, `4` socket `model-domain.md`, `4` sudut close-up QC, dan `demo(t)`).
2. **Pelajaran teknis baru:** menggabungkan (*merge*) rangka/selubung panjang (`18–30 m`) di dalam grup miring (`15°`) membuat `THREE.Box3().setFromObject` memproyeksikan sudut kotak lokal terbawah dari ujung tinggi ke ujung ekor sehingga menghasilkan `minY = -0,62 m` semu dan berisiko menurunkan lantai Viewer (`ground.position.y`). Mengaitkan (`attach`) grup statis miring ke grup tegak `worldRoot` sebelum `mergeStaticByMaterial` membakukan orientasi tegak sehingga `Box3` akurat (`minY = 0,000 m`).
3. **Audit forensik & verifikasi akhir (`tools/qc/qc-enclosed-conveyor.mjs`, `cek-faceting.mjs V`, & `cek-dokumen.mjs`):** audit forensik 3D mandiri menangkap & langsung menuntaskan 5 cacat (menutup rapat `tailCasingWall` + slot rel poros ekor, memotong bukaan gerbang resmi `catwalkHandrail`/`catwalkToeBoard` di titik tangga, menyelaraskan elevasi sabuk/biji dengan semua kaca intip & pintu inspeksi serta memindahkan `headSightWindowGlass` bebas dari `headPillowBlock`, mengganti kaki bantet `< 24 cm` menjadi pedestal beton-baja rendah, dan mengubah `inletHopperWall` menjadi corong frustum trapesium mulus). Seluruh **6 konfigurasi lulus 100%** (`38.552–63.536` tris / batas `80k`, `60–76` mesh / batas `120`, `0` error/404/NaN/normal nol, `FeedY = 1,20 m`, kolong Galeri bersih `≥ 4,90 m`, `Max gap ujung = 0,0000 m`, `Demo minY = 0,000 m`, `tailSealedOk`/`catwalkGateClearOk`/`sightInteriorVisibleOk`/`noStubColumnOk` semuanya `true`), `cek-faceting.mjs V` lulus **`Major 0, Minor 0`**, dan `cek-dokumen.mjs` `0` error. Menunggu QC visual user di Viewer.

### §90. Aset Keenam Curah Kering: `S` Silo & Gudang Biji-Bijian (`REF-016`, 9 Desember 2026)

User menyetujui spesifikasi `spek/grain-silo.md` (`REF-016` 📐/❓) mencakup seluruh 3 tipe penyimpanan Zona 4 di `taksonomi.md` §2D:
1. **Arsitektur modular 4 file (`src/assets/simpan/grain-silo/`):** `flat-silo.js` (Silo Dasar Datar GSI 40-Series Ø `12–24 m`, dinding galvanis bercincin + `InstancedMesh` tulang pengaku vertikal + 2 *wind rings*, atap kerucut `30°` berusuk Z-Tek + cincin puncak + ventilator, 2 kipas aerasi sentrifugal, pintu servis berengsel, terowongan buang bawah `bottomOutlet` tepat `y = 1,20 m`, tangga berkurung + tangga atap `30°` + bukaan gerbang pagar atap, tumpukan biji `27°` + *sweep auger* berputar, serta sakelar `cutaway` 90° edukasi), `hopper-silo.js` (Silo Corong *Drive-Through* GSI/CESCO Ø `5,6–8,6 m`, kerucut `45°` di atas menara H-beam dengan ruang kolong truk bersih `4,50 × 4,60+ m`, gerbang geser & belalai karet), `warehouse.js` (Gudang Curah Datar `18–30 × 12–18 m`, dinding beton penahan curah `3,2 m` ber-*buttress*, atap pelana `22°` + monitor masuk puncak, 2 pintu *roll-up* truk berkanopi, dan tumpukan biji `createBulkCargoVolume` `R-BULK-01`), serta `index.js` (`Asset` kode `S`, 5 preset, 5 joint, 3 socket resmi `roofInlet`/`bottomOutlet`/`truckLoadBay`, dan `demo(t)`).
2. **Verifikasi QC Playwright + forensik (`tools/qc/qc-grain-silo.mjs`) & `cek-faceting.mjs S`:** setelah pelebaran bukaan gerbang pagar atap (`roofGateClearOk`), perbaikan arah miring `siloRoofRibs` (`+ribPitch` dari temuan QC visual user), perbaikan rumus sebaran `warehouseWallFan` (0 melayang), dan penyesuaian jarak tangga terhadap `siloWindRing`, seluruh **6 konfigurasi lulus 100%** (`6.056–50.292` tris / batas `150k`, `10–47` mesh / batas `150`, `0` error/404/NaN/normal nol, `roofRibSlopeOk: true`, kolong `hopperBottom` bebas segitiga `4,46 m`, *raycast* pintu gudang langsung mengenai `grainCargoPile`, `OutY = 1,20 m` pada `flatBottom` & `4,50 m` pada `hopperBottom`, `Demo minY = 0,000 m`), `cek-faceting.mjs S` lulus **`Major 0, Minor 0`**, dan `cek-dokumen.mjs` `0` error. Menunggu QC visual user di Viewer.
3. **Revisi QC visual user (2 putaran):** cincin `ladderSafetyCage` disambung pas ke kedua `ladderRail` + 3 batang vertikal pengikat; satu rumus `roofY(r)` menyelaraskan `siloRoofRibs` (`+4,2 cm`) & `roofStair` (`+15 cm` di atas `roofStairStringer`) agar 0 tenggelam di `siloRoofCone`; `siloPeakRing` & `siloInletCollar` dibuat lubang tembus fisik tanpa `siloInletWell` (*raycast* saat `roofHatch=90°` langsung mengenai `grainCargoPile`); tiap ujung `roofGuardRail` ditutup tiang `roofGuardPost`; `reclaimTunnelBody` keluar miring dari dasar pondasi silo ke kepala buang `y = 1,20 m`; normal `siloRoofInner` menghadap dalam & `grainCargoPile` pada `hopperBottom` dihitung ulang per level (`R-BULK-01`); `warehouseWallFan` ber-louver sejajar 4 teluk `concreteButtress` trapesium; `bayDoorLeaf` bertekstur bilah *roll-up*; dan `warehouseInletCollar` berongga berflens & bertudung hujan. Verifikasi ulang 6/6 lulus (`16.880–56.400` tris, `11–47` mesh, `cek-faceting.mjs S` **`Major 0, Minor 0`**, `cek-dokumen.mjs` `0` error).

### §91. Aset Ketujuh Curah Kering: `E` Bucket Elevator (`REF-017`, 10 Desember 2026)

User menyetujui spesifikasi `spek/bucket-elevator.md` (`REF-017` Bühler RGEL/AHEL, AGI Sweet/Chief Agri `500–1.000 TPH`, & standar ledakan debu NFPA 61 `📐`/`👤`, serta konfirmasi `twoWay` Y-diverter & tinggi default `24 m`):
1. **Arsitektur modular 4 file (`src/assets/angkut/bucket-elevator/`):** `tower.js` (pondasi slab beton + pedestal *boot* + plinth & angkur `y = 0`, menara penopang H-beam opsional dengan pengaku silang X `pipeBetween` & `gussetPlate`, bordes istirahat kisi baja tiap `~7 m`, platform servis kepala berlubang fisik mengelilingi kaki saluran dengan bukaan gerbang resmi pagar pengaman, dan tangga vertikal berkurung `createLadder` + cincin + 3 batang pengikat), `casing.js` (kotak *boot* dengan rel pemandu *take-up*, corong masuk `bootIn` di `y = 1,20 m` sisi `-X`, kaki saluran kembar galvanis ber-flens tiap `2,5 m` dengan dinding depan berlubang fisik `R-MESH-01` untuk `4–6` kaca intip & `2` pintu inspeksi berengsel, panel pelepas ledakan NFPA 61 kuning di `-Z`, tudung kepala lengkung berlubang intip bundar + *pillow block* luar, serta motor listrik bersirip + *gearbox* + pelindung sabuk kuning + lampu status), `mechanisms.js` (puli kepala `Ø 0,90 m`, puli *boot* bersirip `Ø 0,86 m` pada rel `takeUpTension` `0..0,20 m`, sabuk karet + `InstancedMesh` ember HDPE oranye + `bucketGrainCargo` yang naik penuh di `upLeg` `+X` dan turun terbalik kosong di `downLeg` `-X`, 2 pintu inspeksi berengsel `0°..95°`, serta corong buang atas 2 arah `Y-diverter` / 1 arah `single` dengan aliran tuang biji parkir `scale 0,01` `R-SCALE-01`), dan `index.js` (`bucketElevator` kode `E`, 4 preset, 6 joint, 3 socket `bootIn`/`headOut`/`headOutAlt`, 4 sudut close-up, & `demo(t)`).
2. **Perbaikan selama verifikasi QC:** menyelaraskan pemanggilan argumen helper (`createAnchorBolt`, `createLadder`, `ibeam`, `pipeBetween`, `mergeStaticByMaterial(..., { recursive: true })`), menggeser elevasi 1 kaca intip dari tinggi balok horizontal menara (`avoidBeamY`), menyesuaikan metode kartu aset menjadi `create(p)` sesuai standar Viewer & `cek-faceting.mjs`, serta memperhalus silinder cabang `diverterChute` & `dischargePour` menjadi 36 segmen untuk menghapus 2 temuan `Minor`.
3. **Verifikasi akhir (`tools/qc/qc-bucket-elevator.mjs`, `cek-faceting.mjs E`, & `cek-dokumen.mjs`):** seluruh **5 konfigurasi lulus 100%** (`71.104–117.740` tris / batas `120k`, `65–72` mesh / batas `120`, `0` error/404/NaN/normal nol, `bootIn = 1,20 m`, `headOut = 16,2 / 22,2 / 28,2 m`, `raycast` menembus seluruh `5–7` kaca intip & `2/2` pintu inspeksi terbuka mengenai sabuk/ember/puli, gerbang tangga puncak bebas halangan, `takeUpTension = 0,20 m` & `demo(t)` `minY = 0,000 m`), serta `cek-faceting.mjs E` lulus **`Major 0, Minor 0`**. Menunggu QC visual user di Viewer.

### §92. Promosi Temuan `V`: Titik Terendah `Box3` Semu pada Gabungan Miring (10 Desember 2026)

User memilih menuntaskan temuan `Baru` 2026-12-09 (`V`, §89) dari `catatan/temuan.md`:
1. **Akar masalah:** `THREE.Box3().setFromObject()` mode cepat (dipakai Viewer untuk lantai `ground.position.y`, framing, & Galeri) memutar kotak batas lokal tiap geometri ke dunia. Mesh gabungan panjang (`18–30 m`) yang tinggal di grup miring `15°` punya kotak lokal besar, sehingga sudut bawahnya terproyeksi ke `minY` semu. Reproduksi dengan pola lama: tanjakan sabuk `-0,623 m`, tanjakan rantai `-0,546 m` (presisi per titik `0,000 m`).
2. **Perbaikan umum:** pola `attach` ke grup tegak yang sudah ada di `V` (§89) dibakukan menjadi helper `mergeStaticUpright(staticGroup, uprightParent, nama)` di `src/core/helpers.js`; `trestle.js` (`trussStructure`) & `housing.js` (`housingStatic`) kini memakainya. Hanya untuk bagian yang tidak ikut bergerak bersama joint grup miringnya (`R-PART-01`).
3. **Cek baru lintas aset `tools/qc/cek-box3.mjs [port] [kode…]`:** membandingkan `minY` `Box3` cepat vs presisi untuk setiap preset + `demo(t)` 11 langkah; gagal bila selisih `> 2 cm`. Hasil: **47/47 konfigurasi dari 12 aset lulus** (selisih `0,000 m`), dan cek ini menangkap pola lama `V` (2 GAGAL) sehingga terbukti peka.
4. **Promosi aturan:** `R-SCALE-01` (kalimat + kolom cek `cek-box3.mjs`) & `R-PERF-01` (rujukan `mergeStaticUpright`), disinkronkan ke `daftar-cek-qc.md`, `qc-anti-slop`, `bangun-aset`, `AGENTS.md`, & `KONTEKS.md`.
5. **Verifikasi ulang `V`:** `qc-enclosed-conveyor.mjs` 6/6 lulus dengan angka identik §89 (`38.552–63.536` tris, `60–76` mesh, `MinY`/`Demo minY = 0 m`, 0 error/404), `cek-faceting.mjs V` **`Major 0, Minor 0`**.

### §93. Mode Edit di Viewer: koreksi minor visual → prompt untuk AI (10 Desember 2026)

User ingin membetulkan slop **minor** sendiri tanpa membaca kode; slop mayor tetap lewat AI + skill QC. Keputusan user: tombol mode **View / Edit** terpisah, dan **output editor berupa prompt siap salin** untuk AI (bukan file koreksi JSON, bukan mengubah kode langsung).
1. **Cara kerja:** `src/viewer/editor.js`. Masuk Mode Edit membangun ulang aset dengan `mergeSettings.enabled = false` (saklar baru di `helpers.js`) sehingga `mergeStaticByMaterial` dilewati dan setiap bagian jadi mesh sendiri yang bisa digeser. Animasi dihentikan di pose awal (fase 0). Keluar Mode Edit membangun ulang aset normal (ter-*merge*).
2. **Alat versi 1:** pohon bagian (lazy, cari), gizmo `TransformControls` G/R/S + kunci sumbu X/Y/Z + lokal/dunia (L), **tarik sisi** (T, sisi seberang tetap), panel angka posisi (koordinat aset)/putar/ukuran, snap 1/5/10 cm (+5°), batal/ulang, fokus F, isolasi I, sembunyi sementara V, daftar perubahan + **Salin prompt**. Editan disimpan sementara di `localStorage` (`portsim.editor.v1`, per aset + tanda parameter).
3. **Isi prompt:** kode bagian gaya QC (`H:jalur › bagian#n`), perubahan ukuran per sumbu lokal + sisi yang ditahan, geser pusat bagian (sumbu aset), putar (sumbu lokal), pusat akhir, preset & parameter, dan instruksi agar AI mengubah sumber prosedural (bukan offset tambalan) dengan label 👤.
4. **Pelajaran:** penggabungan mesh menghapus identitas objek, jadi alat edit per bagian butuh jalur bangun tanpa *merge*; jumlah bagian naik (mis. `K` `121 → 3.835` mesh) tetapi bangun ulang tetap `< 0,4 s` di uji headless.
5. **Langkah 3 pengaman:** hanya untuk bagian yang diedit, dibanding keadaan asli. Melayang = kotak batas tidak menyentuh bagian lain; tembus = sisi segitiga memotong permukaan (toleransi 5 mm, tumpang tindih harus bertambah > 5 mm) atau tertanam utuh (paritas sinar). Uji geser 1 mm pada 467 bagian di 12 aset: 0 peringatan palsu. Kotak merah di 3D + baris ⚠ di prompt.
6. **Bug lama `E` diperbaiki** (atas "ya" user): `asset.focus = Vector3` dihapus (Viewer butuh `Box3`/`Object3D`) dan socket `E` memakai `addSocket` sehingga sakelar socket tidak error; `qc-bucket-elevator.mjs` membaca `socket.position`. Belum: versi 2 (manusia patokan, overlay foto referensi, sapu joint, ukur jarak).

### §94. Aset Kedelapan Curah Kering: `U` Ship Unloader — Pneumatis, Rantai & Sekrup (`REF-018`, 10 Desember 2026)

User menyetujui `spek/ship-unloader.md` (`REF-018` Vigan NIV, Bühler Portalink, Siwertell rel `📐`; semua asumsi default: gauge `12 m`, boom `28,5 m` untuk 3 tipe, warna putih krem netral, kabin sekrup di boom). Brosur publik hampir tanpa ukuran, sehingga ukuran portal/turret/lengan `❓` dihitung dari jangkauan palka `K`.
1. **Arsitektur 6 file (`src/assets/alat/ship-unloader/`):** `gantry.js` (4 bogie rel ber-flens + motor/bumper/jepit badai, sill, kaki portal meruncing, girder & kursi turret, lantai berlubang chute, pengaku silang & siku lutut di atas kolong `7,5 m`, gulungan kabel, chute buang tengah ke `V` `feedIn`, tangga 2 bentang digantung ke girder), `turret.js` (cincin putar, rumah mesin/listrik + AC, pemberat, A-frame engsel, 2 silinder luffing, kabin; pneumatis: tabung filter + airlock + cerobong blower + selang fleksibel; rantai/sekrup: rumah transfer), `boom.js` (girder meruncing, pipa/casing rantai/tabung sekrup, kepala swivel ujung, walkway, hoist bantu, lampu sorot, kabin sekrup yang selalu datar), `intake.js` (pipa teleskopik + nosel / casing rantai + intake boot ber-rantai-dayung / tabung sekrup + inlet feeder berputar berlawanan), `parts.js`, `index.js` (4 preset, 9 joint, 5 socket, `demo(t)` aman lantai).
2. **Temuan saat QC:** (a) kotak batas `mergedParts` girder meruncing dalam grup berputar memberi positif palsu tabrakan → uji di rangka lokal + uji analitik girder; (b) pose ekstrem `luff +30°` + `kick −15°` memang menyentuh girder → interlock sudut lengan relatif boom ≤ `35°`; (c) roda bundar yang diputar membuat `Box3` cepat turun `−0,13 m` (`cek-box3`) → hanya jari-jari roda yang diputar; (d) kutub `lathe` ber-normal nol → `poleFix`.
3. **Verifikasi akhir:** `tools/qc/qc-ship-unloader.mjs` 6/6 lulus (`64.348–71.864` tris, `96–100` mesh, 0 error/404/NaN/normal nol, 60–120 pose sapuan tanpa tabrakan lengan/boom/turret/silinder, rod silinder sisa ≥ `0,43 m`, `demo minY = 0`), jangkauan Panamax/Supramax/Handysize kosong & penuh: lolos coaming `1,4–9,3 m`, sampai dasar palka kosong, cakupan lebar palka 100% (dengan putar + jalan rel ≤ `20 m`); `cek-faceting.mjs U` **`Major 0, Minor 0`**; `cek-box3.mjs U` 4/4. Menunggu QC visual user di Viewer.

### §95. Aset Flow: `N` Tongkang Curah — aset terpisah dari `K` (`REF-021`, 10 Desember 2026)

User memilih tongkang sebagai **aset terpisah kode `N`** (bukan varian `K`), menjawab "ya" untuk spek `spek/barge.md`, minta **semua ukuran**, **terpal = opsi** (biasa terlihat terbuka; "penutup tongkang ternyata terpal biasa"), dan kapal tunda dibuat sebagai aset lain. User mengirim 8 foto/diagram (`referensi/tongkang/`, `REF-021b`).
1. **Modular 4 file (`src/assets/kapal/barge/`):** `hull.js` (pelat sisi dibelah garis boot-top, chine 45° + round bar atas/bawah, rake haluan ±10% & buritan ±8%, twin skeg, flat plate fender, fender karet sudut, tug push pad, ban bekas `InstancedMesh` tiap ±6 m, anoda, tangga lambung, marka nama/sarat/garis muat), `deck.js` (dek + siku tepi, manhole, dinding muatan 4 sisi: pelat bawah ber-gerbang buang air nyata + pita atas aksen + bibir, tiang H250 luar + doubling plate, tiang miring tiap 2 tiang, penguat horizontal; tangga dinding, 8 bollard ganda, 4 braket Smit + fairlead berlubang, tali kekang rantai + pelat segitiga `towPoint`, jangkar stockless + winch tangan + rantai, 3 tiang lampu surya, pagar lepas pasang, papan tanda), `cargo.js` (gundukan biji beberapa puncak + terpal lentur ber-pemberat + gulungan), `index.js` (3 ukuran, 3 warna, 4 preset, joint `cargoLevel` & `tarpCover`, 9 socket, `demo(t)`).
2. **Pelajaran:** `createBulkCargoVolume` dirancang untuk palka hampir persegi; pada kurungan panjang (`> 2×` lebar) lereng puncak tunggal turun sampai lantai di kedua ujung sehingga isi "penuh" hanya ±45%. Solusi: bagi kurungan menjadi segmen ±selebar kurungan (beberapa puncak, sesuai terpal bergelombang di foto-8). Dicatat ke `temuan.md` (`Baru`).
3. **Sarat dari berat nyata:** volume gundukan × massa jenis (gandum `0,78`, jagung `0,72 t/m³`) ÷ luas bidang air. Biji ringan sehingga 300 ft penuh = ±5.500 t gandum, sarat ±3,2 m (batas batu bara 4,3 m).
4. **Verifikasi (`tools/qc/qc-barge.mjs`, `cek-faceting.mjs N`, `cek-box3.mjs N`):** 4 preset + matriks 27 kombinasi (ukuran × muatan × terpal) lulus 100% (`97,4k–115,2k` tris (≤ 120k saat terpal setengah tergulung), `42` mesh, 0 error/404/NaN/normal nol, ukuran lambung tepat, sarat kosong = `draftLight`, terpal selalu di atas gundukan, kaki perlengkapan ≤ 8 cm dari dek, 0 bentrok AABB antar-perlengkapan, mesh tersembunyi terparkir, demo loop mulus, deterministik); faceting `Major 0, Minor 0`; `cek-box3` 4/4. Anggaran memakai kelas kapal (target ≤ 120k) karena ban & lengkung mengikuti `R-SMOOTH-01`. Menunggu QC visual user.

### §96. Aset Flow: `W` Jembatan Timbang Truk — above-ground, dek beton & baja (`REF-020`, 10 Desember 2026)

User menyetujui `spek/weighbridge.md` dengan keputusan: **default dek beton 18 m**, dek baja sebagai variasi, pos/palang/lampu/layar dibuat detail, dan **truk contoh `T`** ditampilkan di atas dek [👤].
1. **Arsitektur 4 file (`src/assets/infrastruktur/weighbridge/`):** `deck.js` (plinth pondasi, grout pad, sel beban double-ended beam `2 × (modul + 1)` di ruang bebas `0,105 m`, modul `6,10 m` baja berusuk/beton di atas rangka, P-bracket sambungan, tutup akses sel beban, pagar pipa kuning ganda `0,64 m`, kotak sambungan + conduit), `approach.js` (approach datar `2 × lebar` + ramp beton 5 % ke bibir `3 cm`, siku coping, pelat bordes ujung, marka kuning & garis henti, fungsi `surfaceHeightAt`), `control.js` (pos operator berjendela & berpintu berlubang nyata + isi ruangan, layar 7-segmen canvas, 2 lampu lalu lintas, 2 palang belang + penyangga garpu, 2 terminal sopir, rambu `MAKS 100 t` & `5 km/jam`), `index.js` (4 preset, 6 joint, 5 socket `truck_lane`, `demo(t)` truk masuk → timbang → keluar).
2. **Pelajaran:** (a) truk kaku di puncak ramp membuat gandar tengah tenggelam → badan diangkat setinggi gandar paling tenggelam (ban boleh melayang sesaat ≤ `0,17 m`, karena truk `T` belum punya sendi pitch trailer); (b) kotak batas ban yang berputar membesar `±0,22 m` → cek tapak ban memakai pusat roda − jari-jari; (c) skrip QC mematikan live reload (`window.EventSource = undefined`) karena thread lain menyunting file bersamaan.
3. **Verifikasi:** `tools/qc/qc-weighbridge.mjs` 96/96 lulus (4 preset, `28,3k–45,8k` tris & `23–55` mesh tanpa truk, dek/approach `0,420 m`, ramp `4,6 %`, sambungan dek–approach `0,001 m`, palang 0/45/90° bebas tabrakan, truk di dalam pagar, ban tidak tenggelam sepanjang demo, angka stabil di berat target), `cek-faceting.mjs W` `Major 0` (7 `Minor` hanya milik truk contoh `T`), `cek-box3.mjs W` 4/4. Viewer memuat `W` tanpa error. Menunggu QC visual user.

### §97. Aset Flow: `L` Shiploader — portal rel, boom tertutup & chute anti-debu (`REF-019`, 10 Desember 2026)

User menyetujui `spek/shiploader.md` ("lanjut, warna variasiin aja") → warna dibuat parameter `livery` (5 skema).
1. **Arsitektur 6 file (`src/assets/alat/shiploader/`):** `kit.js` (rangka kisi kotak, pagar, tangga, silinder ber-panjang-verteks), `portal.js` (8 roda rel ber-flens, bogie + motor/bumper/penyapu/jepit badai, kaki portal meruncing, sill, girder, dek & tangga, rumah listrik, gulungan kabel, menara umpan), `boom.js` (cincin & meja putar, pelat kaki boom, pemberat, rumah hidrolik, kabin + kaca + anemometer, boom kisi + conveyor berpalung + atap lengkung, ujung geser Panamax, kotak kepala + winch 3 drum, 2 silinder luffing), `chute.js` (kerucut `InstancedMesh` + selongsong + 3 tali + kepala muat: rok karet, sangkar, sensor, selang hisap, aliran biji), `feed.js` (conveyor penghubung `18°` + tripper + potongan conveyor dermaga diam), `index.js`.
2. **Pelajaran:** (a) pilon tali yang ikut berputar pasti memotong jalur conveyor penghubung ke pusat putar → luffing hidrolik; aturan umum: **bagian berputar di atas elevasi umpan tidak boleh ada di sekitar sumbu**; (b) silinder/tali yang dipanjangkan lewat `scale` membuat `arcInfo` salah baca (skala = panjang) → panjang diubah lewat posisi verteks; (c) `a.focus` harus `Box3`/`Object3D`, bukan `Vector3` (viewer memanggil `setFromObject`).
3. **Verifikasi:** `tools/qc/qc-shiploader.mjs` 5/5 lulus (`53.974–96.378` tris, `83–103` mesh, 8 roda tepat `y = 0`, chute tegak di 5 sudut luff, batang silinder tidak lepas, 25 pose slew×luff tanpa tabrakan boom vs conveyor penghubung/rumah kepala/corong pusat/kabin & rumah putar vs menara umpan, jangkauan Panamax `35,9 m` & Supramax `21,5 m` dari bibir dermaga, demo aman); `cek-faceting.mjs L` `Major 0, Minor 0`; `cek-box3.mjs L` 5/5. Belum diuji berdampingan dengan `K` di satu adegan. Menunggu QC visual user.

### §98. Revisi `T`: Trailer Mengangguk di Fifth Wheel + Bogie Tandem, Ban Menapak di Ramp `W` (10 Desember 2026)

User minta trailer truk `T` bisa menekuk di sambungan agar ban tidak terangkat di puncak ramp `W` (sebelumnya ban melayang sampai `0,16 m`, §96 2a).
1. **Sendi baru (`R-KIN-01`):** `trailerPitch` (±4°, + = ekor turun) memutar trailer di pin trunnion fifth wheel (6 cm di bawah kingpin); pelat fifth wheel ikut mengangguk. Urutan rotasi `YZX` = belok dulu di rangka traktor, lalu angguk di rangka trailer. `rearBogie` & `trailerBogie` (±6°): gandar tandem, balok suspensi & roda mengayun di trunnion tengah (walking beam), karena sisa melayang `6–7 cm` ternyata dari tandem kaku, bukan trailer.
2. **Penapak tanah dipindah ke aset `T`:** `a.groundFit.place(x, groundAt)` menyelesaikan tinggi + angguk sasis, ayun bogie, dan angguk trailer dengan Newton numerik kecil (syarat celah tiap gandar = 0), lalu mengatur joint sendiri. `W` cukup memanggilnya; adegan lain (dermaga, jalan miring) bisa memakai fungsi yang sama.
3. **Batas angguk dari ruang nyata:** ±6° membuat pelat kingpin menyentuh spakbor tandem traktor (celah diam hanya ±8 cm) → dibatasi ±4° (ramp 5 % hanya butuh ±2,9°). ❓ katalog fifth wheel umum ±15° belum diverifikasi.
4. **Verifikasi:** `qc-weighbridge.mjs` 96/96 dengan syarat diperketat **ban melayang ≤ 2 cm** (hasil `0,000 m` di 3 preset bertruk; sebelumnya `0,16 m`); `qc-bulk-truck.mjs` 4/4 preset lulus + cek baru angguk trailer bebas catwalk/spakbor/kabin & pergeseran roda bogie ≤ 9 cm (`0,071` / `0,077 m`, celah spakbor 11 cm); `cek-box3.mjs T W` 8/8. Menunggu QC visual user.

### §99. Promosi 3 Temuan `U`/`N` ke Aturan (10 Desember 2026)

User menyetujui ketiganya ("Setujui ketiganya"). Tidak ada aturan baru; tiga aturan diperjelas di `aturan-anti-slop.md`, `daftar-cek-qc.md`, dan `qc-anti-slop/SKILL.md`:
1. **`R-COLL-02`:** uji tabrakan bagian di grup berputar/miring dilakukan di rangka lokal grup (kotak dunia melar → positif palsu); bentuk panjang meruncing diuji analitik (dari `U`, §94).
2. **`R-SCALE-01`:** pelek/roda rel/drum bundar tidak diputar sebagai satu grup; hanya penanda putarnya, agar `minY` `Box3` tepat (dari `U`).
3. **`R-BULK-01`:** kurungan curah panjang (`> 2×` lebar) dibagi beberapa puncak; QC membandingkan volume isi penuh dengan volume kurungan (dari `N`, §95). Opsi `peaks`/`segments` di `bulk-cargo.js` belum dibuat.

### §100. Aset Flow: `A` Kapal Tunda Penarik Tongkang (`REF-022`, 10 Desember 2026)

User memilih kapal tunda sebagai aset terpisah pasangan tongkang `N`, menyetujui spek, dan menegaskan **tipe towing** (bukan pusher) [👤]. Kode baru **`A`** ("k**A**pal tund**A**").
1. **Arsitektur 4 file (`src/assets/kapal/tugboat/`):** `hull.js` (loft penampang terindeks: sheer naik ke haluan, round bilge superellips, stem miring 25°, transom 12° bersudut bulat; pita antifouling/boot-top/lambung dipotong tepat per bidang `y`; dek; bulwark tebal dengan lubang buang air nyata; pelat gesek; skeg; 2 poros + A-bracket + propeler 4 daun; Kort nozzle; 2 kemudi; ban fender; fender haluan; nama & skala sarat menempel lengkung), `deck.js` (kait tunda di busur rel, winch tunda, 2 pelengkung tali, H-bitt, rel gesek buritan, windlass + 2 jangkar di kantong haluan + rantai, bollard, fairlead, ventilasi, palka darurat), `house.js` (rumah geladak berpintu kedap & porthole, dek anjungan berpagar, tangga miring, anjungan berjendela keliling miring gaya ASD + visor + wiper + pintu belakang, cerobong ganda miring, tiang radar + 2 lampu tiang menunda, radar berputar, lampu sorot, monitor pemadam, rakit penyelamat), `index.js` (3 kelas 1.200 / 2.000 / 3.200 HP, 5 skema warna, 6 joint, 4 socket).
2. **Pelajaran:** (a) jalur tepi dek yang berjalan searah jarum jam dari atas membuat lembar `gridGeometry` terbalik (normal ke dalam) → cek normal keluar dimasukkan ke QC; (b) profil `lathe` yang menyentuh sumbu (jari-jari 0) menghasilkan normal nol di kutub → pakai `0,001`; (c) benda miring (cerobong) memakai geser (*shear*) agar alas tetap rata di dudukan, bukan rotasi; (d) tinggi daun kemudi dihitung dari titik lambung terendah di area sapuan ±35°, bukan hanya di poros; (e) posisi propeler dicari otomatis: paling depan yang masih berjarak ≥ 0,25 m dari lambung.
3. **Penyimpangan dari spek:** panjang tali tunda dibuat **joint** `towLineOut` (bukan parameter) karena berubah saat animasi (`R-PARAM-01`); titik dorong `bowPush` belum dibuat (tongkang `N` tidak diubah); anggaran memakai kelas kapal (target ≤ 120k) seperti `N`.
4. **Verifikasi:** `tools/qc/qc-tugboat.mjs` 5/5 preset lulus 100% (`112,5k–124,0k` tris, `81–86` mesh; ukuran lambung tepat, lunas = −sarat, normal keluar 100%, propeler ↔ lambung `0,52–0,87 m`, celah ujung daun–nozzle `0,043 m`, kemudi ±35° ↔ propeler `≥ 0,44 m` & ↔ lambung `≥ 0,12 m`, kait ±80° bebas rumah/winch, penopang ≤ 8 cm, 0 tabrakan AABB, tali 60 m pada 0/±30/±80° di atas dek & tidak menembus perlengkapan, socket `towHook` ↔ `N.towPoint`, demo loop); `cek-faceting.mjs A` `Major 0` (8 `Minor`: kerutan transom & sambungan lathe); `cek-box3.mjs A` 5/5. Belum diuji bersama tongkang dalam satu adegan. Menunggu QC visual user.

### §101. Dunia Terminal 2 Lapis (`src/dunia/`), 3 Aset Properti (`X/M/R`), & 3 Skenario Adegan (`src/adegan/`) (10 Desember 2026)

User menyetujui spek `spek/dunia-terminal-curah.md` & `spek/adegan-dan-render.md` dengan 3 arahan utama: (a) arsitektur `src/dunia/` 2 lapis agar terminal lain (mis. Petikemas) bisa langsung ditempel di pelabuhan yang sama, (b) objek pendukung reusable dibangun sebagai aset terpisah di `src/assets/` (`X` Menara Transfer, `M` Tiang Lampu Sorot, `R` Bumper Ujung Rel), dan (c) `cutaway` Silo 2 default aktif (bisa dimatikan), sementara `tools/render/` (render video offline) ditunda ke tahap berikutnya [👤].
1. **Arsitektur 2 lapis `src/dunia/`:** Lapis 1 (`inti/sea-world.js`, `lighting.js`, `pelabuhan.js`) menyediakan 1 laut bersama radius `1.200 m` ber-lubang *multi-cutout* lambung (`R-WATER-01`), dasar laut `-17 m`, pencahayaan/kabut/efek basah hujan, dan `composePort()` yang mengekspos antarmuka `World` terpadu. Lapis 2 (`terminal/curah-kering/`) merakit 16 aset inti + `X/M/R` beserta metadata sambungan `quayWest/quayEast/roadWest/roadEast`.
2. **Solusi 6 selisih hasil audit 16 aset:** (a) datum vertikal ganda (`y = 0` air vs `y = +3,50 m` apron, `L` di `+3,60 m`, `U` di `+3,535 m` kompensasi flens roda `0,065 m`); (b) filter mesh konteks duplikat (`seaWater/seaBed/landContext/asphaltContext`) pada `D`/`P`, `showSea:false` pada `K/N/A`, `sampleTruck:'none'` pada `W`; (c) sistem **3 rel** di apron (`-2,50 / -14,50 / -32,98 m`) + `H` pakai `mobility:'tyre'`; (d) dasar laut `-17 m` aman bagi Panamax penuh (`14,5 m` + surut `-1,2 m`) dan `A` tugboat di perairan bebas dekat haluan `N` (`tow_line`); (e) rantai curah `V inclined 30m → V gallery 30m` melintas tinggi di atas jalan truk Zona 3, semua `E` pakai `24 m`, serta dudukan baja `+0,34 m` di bawah `V_load_feed`; (f) `W` diputar `180°` agar arus truk dari kolong `H` → timbang `W` → Zona 4 satu arah memakai `T.groundFit.place()`.
3. **Sistem Adegan & Integrasi Viewer (`src/adegan/`, `src/viewer/viewer.js`):** `ScenarioRunner` menggerakkan 3 skenario deterministik (`unloading` 72 dtk, `loading` 56 dtk, `rainStop` 50 dtk) lengkap dengan aliran muatan visual, sutradara kamera (`QUICK_VIEWS` + otomatis → orbit bebas saat mouse digeser), efek hujan 3D, dan mode `Dunia & Adegan` di sidebar Viewer tanpa merusak mode aset tunggal/Edit/QC.
4. **Verifikasi (`tools/qc/qc-dunia-adegan.mjs`, `cek-faceting.mjs`, `cek-dokumen.mjs`):** 100% lulus dengan `0` error konsol/halaman. `X` (`18,6k` tris), `M` (`25,4k` tris), `R` (`3,2k` tris): `Major 0 / Minor 0`, Box3 gap `0,000 m`. Dunia `penuh` (`45` aset, `6.817` mesh) & `fokusDermaga` (`41` aset, `5.367` mesh): `0` NaN, `getGroundY()` ramp `W` tepat `3,50 → 3,92 m`. Ketiga skenario deterministik (`detDiffs = 0`), transisi balik ke aset tunggal (`ecoHopper`) bersih. Menunggu QC visual user di Viewer.

### §102. Revisi QC User Dunia & Adegan: 5 Perbaikan Operasional & Geometris (10 Desember 2026)

Berdasarkan QC visual user pada mode Dunia & Adegan, dilakukan audit forensik 3D Playwright terhadap 5 temuan dan seluruhnya diperbaiki serta diverifikasi kuantitatif (`tools/qc/qc-dunia-adegan.mjs`, 100% lulus):
1. **Prosedur ketat per mode (`src/adegan/skenario/`):** `unloading` hanya mengaktifkan jalur bongkar (`L_loader` parkir `cargoFlow=0`, `N_barge` terpal tertutup `tarpCover=1`, `E_2` idle); `loading` hanya mengaktifkan jalur muat (`G_mhc/H_eco/U_unloader` parkir/idle, `N_barge` tertutup); `rainStop` diubah menjadi *unloading-only* murni (`L_loader.cargoFlow=0` sepanjang `t=0..50`, stream `loaderRainStop` dihapus, `U_unloader` & `G_mhc` retract lalu palka `#2/#4` menutup penuh `0` di akhir).
2. **Jalur transfer lurus tanpa silang/gap + galeri atas datar (`src/dunia/terminal/curah-kering/layout.js`, `transfer.js`):** Bongkar diluruskan sepanjang `x = -19,0` (`U_unloader` di `x = +4,25` → `V_unload_apron` `feedIn` galat `0,00 m` → `TT_unload_1/2` `rotY=+90°` → jembatan datar + corong curam `53,9°` ke `E_1.bootIn`); pipa miring `5°–7°` `E → S` diganti **galeri atap datar tertutup (`siloOverheadGallery`, `y = 24,55 m`, `|ΔY| = 0,02 m`) + spout vertikal `90°`** ke semua silo. Muat dipisahkan `37 m` di `x = -56,0`: `V_load_feed` yang menabrak `L_loader.quayConveyorStub` dihapus, diganti *reclaim conveyor* bawah silo (`z = -100`) → `V_load_rise/gal/apron` → `TT_load_3 (-56, -8,50)` + corong curam `63°` (`0` benturan `Box3`, `0` persilangan).
3. **Jembatan timbang `W_main` dipindah ke gerbang timur (`layout.js`, `ground.js`):** Posisi baru `(124,0, 3,50, -56,0)`, `rotY = 0°` (`roadEntry +100,33 → roadExit +147,67`), bersih di luar koridor proses `[-60, +85]`; `getGroundY(x, -56)` naik `3,50 → 3,92 → 3,50 m`; jalan aspal Zona 3 & simpang lengkung `R = 12 m` dengan bukaan kanstin `x = 58..90` menghubungkan kolong `H_eco` ke `W_main`.
4. **Belok truk mulus (`src/adegan/vehicle-path.js`):** Jalur `T_1` memakai segmen lurus + 2 busur lingkaran `R = 12 m` terparameterisasi panjang busur beserta `steerAngle`, lag `articulation`, dan `wheelTravel` kontinyu (`max|Δyaw| = 5,37° < 8°` per `0,25 s`, `max|steer| = 22,21°`, `max|artic| = 32,25°` di tikungan, `1,38° < 3°` saat melintasi `W_main`).
5. **Ruang bebas palka & akurasi alat (`src/adegan/skenario/`):** `G_mhc` menyendok tepat di pusat `hold_2` (`[51,56, 2,15, 17,45]`) dan menuang tepat ke `H_eco.intakeMouth` (galat `0,005 m`); `U_unloader` (`x = +4,25`) menyedot di pusat `hold_4` (margin `7,12–7,75 m`); `L_loader` (`slew = 50,5°, luff = 4°`) menuang tepat di pusat `hold_5` (`maxChuteZ = 18,27 m`, margin `7,83–7,91 m`, nol tumpah ke laut).

### §103. 7 Aset Pelengkap Terminal: Batch A (`RP, WL, GP, GH`) & Batch B (`CB, BU, FC`) (`REF-026..032`, 10 Desember 2026)

Seluruh 7 aset pelengkap terminal dibangun modular (`<= 450` baris/file) mengikuti spek & kartu referensi `REF-026..032`, terdaftar di `REGISTRY` Viewer (total **27 aset**; konvensi kode diperluas ke **1–2 huruf kapital** sejak Batch A), dan lulus 100% audit otomatis:
1. **Batch A (4 aset):**
   - `RP` (`angkut/receiving-pit`, `REF-026`): lubang bongkar truk curah `4,2–8,4 m` + kisi baja + konveyor penarik + kanopi opsional (`<= 29,7k` tris, `58–62` mesh, `0` Major/`0` Minor, Box3 `0,000 m`, 3/3 preset).
   - `WL` (`kendaraan/wheel-loader`, `REF-027`): CAT 950 / Komatsu WA380-8 artikulasi ±40° + Z-bar + *grain bucket* `3,5–5,0 m³` (`44,7k` tris, `62` mesh, `0` Major/`3` Minor velg, Box3 `0,000 m`, 3/3 preset).
   - `GP` (`alat/grain-probe`, `REF-028`): Gamet Apollo / InterSystems pos uji sampel truk hidrolik (`<= 10,3k` tris, `20–31` mesh, `0` Major/`0` Minor, Box3 `0,000 m`, 3/3 preset).
   - `GH` (`properti/gatehouse`, `REF-029`): gerbang truk 2 lajur ISPS + pos sekuriti + pagar modular (`<= 26,5k` tris, `4–73` mesh, `0` Major/`0` Minor, Box3 `0,000 m`, 3/3 preset).
2. **Batch B (3 aset):**
   - `CB` (`infrastruktur/control-building`, `REF-030`): gedung kontrol terminal 2 lantai (`12×8×8,2 m`, kaca observasi 2 arah `+Z`/`-Z`, meja kontrol & monitor, tangga baja luar, panel & 3 AC atap; `31,9k–35,0k` tris, `93–96` mesh, 6 joint, 5 socket, `0` Major/`0` Minor, Box3 `0,000 m`, 3/3 preset).
   - `BU` (`alat/bagging-unit`, `REF-031`): Nectar Compac M140 / XL 120 kontainer 20 ft kembar + corong atas + 4 kaki hidrolik (`y = 0`) + kanopi lipat + 2 konveyor keluar berkarung (`29,7k–33,5k` tris, `98–99` mesh, 6 joint, 4 socket, `0` Major/`0` Minor, Box3 `0,000 m`, 3/3 preset).
   - `FC` (`kapal/floating-crane`, `REF-032`): Liebherr CBG 300/350 ponton baja `42–66 m` + `showSea` cutout (`R-WATER-01`) + boom `28–36 m` + *clamshell grab* `14 m³` + 2 spud + hopper/conveyor buang (`39,8k–48,4k` tris, `66–73` mesh, 6 joint, 9 socket, `0` Major/`3` Minor tali kawat, Box3 `0,000 m`, 4/4 konfigurasi termasuk `showSea: false`).
3. **Verifikasi lintas proyek:** `cek-dokumen.mjs` lulus `0` error / `0` perhatian untuk seluruh 27 aset. Menunggu QC visual user di Viewer.

### §104. 6 Aset Pelengkap Operasi Pelabuhan: Paket 1 (`FL, FT, NB`) & Paket 2 (`PB, HT, VT`) (`REF-033..038`, 11 Desember 2026)

Seluruh 6 aset pelengkap operasi pelabuhan & navigasi dibangun modular (`<= 450` baris/file) mengikuti spek & kartu referensi `REF-033..038`, terdaftar di `REGISTRY` Viewer (total **33 aset**), dan lulus 100% audit otomatis:
1. **Paket 1 (3 aset):**
   - `FL` (`kendaraan/forklift`, `REF-033`): forklift counterbalance diesel `3 / 5 / 7 t` (Hyster H5.0FT / Toyota 8FD50, mast 2-tingkat, palet karung `50 kg` & FIBC `1 t`; `44,7k–52,6k` tris, `56–70` mesh, `0` Major/`2` Minor, Box3 `0,000 m`, 3/3 preset).
   - `FT` (`kendaraan/flatbed-truck`, `REF-034`): truk flatbed & palet karung (Rigid 6×4 `9,5 m`, Semi-Trailer `40 ft`, Rigid 4×2 `7,5 m`, *drop-side* lipat; `65,8k–121,3k` tris, `63–95` mesh, `0` Major/`2` Minor, Box3 `0,000 m`, 3/3 preset).
   - `NB` (`tambat/nav-buoy`, `REF-035`): pelampung alur navigasi IALA Region A/B (Lateral Kanan/Kiri & Perairan Aman, Ø `2,6–3,0 m`, solar LED; `32,6k–36,5k` tris, `51–54` mesh, `0` Major/`1` Minor, Box3 `0,000 m`, 6/6 konfigurasi).
2. **Paket 2 (3 aset):**
   - `PB` (`kapal/pilot-boat`, `REF-036`): kapal pandu cepat deep-V `13 / 15 / 17 m` (Damen Stan Pilot 1505 / 1705 & Safehaven Interceptor 48, fender D-karet keliling, dek boarding depan, lampu COLREG Rule 29, `showSea` cutout `R-WATER-01`; `22,5k–22,6k` tris, `58` mesh, 6 joint + `tide`, 5 socket, `0` Major/`3` Minor, Box3 `0,000 m`, 4/4 konfigurasi termasuk `showSea: false`).
   - `HT` (`kapal/harbor-tug`, `REF-037`): kapal tunda pelabuhan ASD `2411 / 2810 / 2813` (`50 / 60 / 80 t BP`, haluan dorong berfender silinder + W-fender, winch depan, anjungan 360°, 2 meriam air FiFi, 2 azimuth thruster buritan, `showSea` cutout; `63,2k–63,3k` tris, `68` mesh, 6 joint + `tide`, 4 socket, `0` Major/`0` Minor pasca perbaikan `smoothCreased` pada `hullTopsides`/`kortNozzle`, Box3 `0,000 m`, 4/4 konfigurasi termasuk `showSea: false`).
   - `VT` (`infrastruktur/vts-tower`, `REF-038`): menara radar VTS standar IALA V-128 / ICAO `22 / 27 / 32 m` (puncak `26–37 m`, podium dasar, poros inti, balkon keliling, ruang kontrol kaca 360° miring `14°`, radar X-band berputar, lampu halangan merah; `25,7k–26,2k` tris, `79` mesh, 6 joint, 4 socket, `0` Major/`1` Minor, Box3 `0,000 m`, 3/3 preset).
3. **Verifikasi lintas proyek:** `cek-dokumen.mjs` lulus `0` error / `0` perhatian untuk seluruh 33 aset. Menunggu QC visual user di Viewer.

### §105. Revisi QC Visual 6 Aset Pelengkap (`VT, PB, FT, FL, HT, NB`) & Promosi Aturan `R-MESH-02` / `R-SURF-02` (11 Desember 2026)

Berdasarkan laporan QC visual user dan audit menyeluruh terhadap 6 aset Paket 1–2 (`VT, PB, FT, FL, HT, NB`), seluruh cacat visual & bug tersembunyi diperbaiki dan lulus 100% QC Playwright, `cek-faceting` (`0` Major), serta `cek-box3` (`0,000 m`):
1. **`VT` (`vts-tower`) & `NB` (`nav-buoy`):**
   - `VT`: hilangkan *z-fighting* koplanar pada `podiumRoofSlab`, `galleryDeckSlab`, `roofSoffit`/`roofMainSlab`/`roofFasciaBand`, kisi `louver*`, `vtsSignBacking`, dan `radarTip` dengan offset/langkah `1,5–4 cm`; naikkan segmen `gpsSatcomDome` (`24×16 → 32×18`) sehingga `VT` mencapai `Major 0, Minor 0` (`26,1k–26,6k` tris, `79` mesh, 3/3 preset).
   - `NB`: ganti `fin.scale.y = -1` pada 4 sirip `submergedSkirt` menjadi `fin.rotation.x = Math.PI` (menghapus `144` segitiga ber-normal terbalik → `0` *inverted normal*, `0` koplanar; `32,6k–36,5k` tris, 6/6 konfigurasi).
2. **`PB` (`pilot-boat`) & `HT` (`harbor-tug`):**
   - `PB` putaran 1–2: balik *winding* `hullTopsides`/`hullBottom`/`hullBootTop`/`pilotSignPort`/`Stbd` (`signedVolume > 0`, `0` *inverted normal*), rapatkan `pilotWaterCutout`, hilangkan koplanar sudut `wheelhouse`, perbaiki UV tulisan `PILOT` kiri → kanan & tegak di 2 sisi (`dP/du · (up × N) > 0`, `dP/dv · up > 0`), ganti `boardingPlate` menjadi strip anti-selip lengkung konformal, tutup celah atas `wheelhouseFrontGlass` (`wheelhouseFrontHeader`) & bentuk ulang `wheelhouseSideGlass` menjadi trapesium 22° rapat pilar A + gasket karet (`0` celah), serta perdetail maritim (3 wiper, interior konsol + 3 kursi suspensi, fender dorong diagonal, cleat/fairlead, knalpot transom, liferaft, klakson tiang; `32,2k–33,0k` tris, `60` mesh, 4/4 konfigurasi).
   - `HT`: balik urutan profil `lathe` `kortNozzle` (sebelumnya *inside-out* `vol -0,478` → `+2,882` per pod) dan rapikan sudut koplanar `bulwark` buritan (`63,2k–63,3k` tris, `68` mesh, `Major 0, Minor 0`, 4/4 konfigurasi).
3. **`FT` (`flatbed-truck`) & `FL` (`forklift`):**
   - `FT`: naikkan pagar *drop-side* ke `0,68–0,74 m` berusuk/engsel/pengunci + tambah `rearTailgate` lipat `0..170°` bebas benturan bumper/lampu; perbaiki spakbor belakang tembus dek, mudflap/toolbox/ratchet mengambang, dan strobo tertimpa deflektor (`74,5k–133,4k` tris, `66–98` mesh, 3/3 preset).
   - `FL`: bentuk ulang `engineHood` berprofil & bangun submodul baru `cockpit.js` (`operatorSeat` ergonomis bersuspensi/bolster/sabuk + `cockpitControls`); hilangkan tabrakan `chassisUnderbody`/`operatorFloor`/`engineHood`/`cwTail` terhadap ban depan & sapuan ban belakang `±75°`, tambatkan pilar depan OHG & `grabHandle`, serta amankan rantai angkat saat lift maks (`52,4k–60,3k` tris, `69–83` mesh, 3/3 preset).
4. **Promosi aturan baru (`catatan/temuan.md`, `aturan-anti-slop.md`, `daftar-cek-qc.md`, `bangun-aset/SKILL.md`, `qc-anti-slop/SKILL.md`):**
   - **`R-MESH-02`:** larangan skala negatif pada mesh gabungan, cek matematis *signed volume > 0* / *outward normal* pada *loft*/*lathe*/*extrude*, serta cek matematis vektor UV pelat teks/logo 2 sisi (`dP/du · (up × N) > 0`, `dP/dv · up > 0`).
   - **`R-SURF-02`:** anti-kedip koplanar (*z-fighting*) dengan offset/langkah `1,5–4 cm` + cek koplanar otomatis di skrip QC.
   - **Perluasan `R-DETAIL-01` & `R-COLL-03`:** kaca samping trapesium rapat pilar A + balok *header*/gasket (`0` celah) bila kaca depan miring; kursi & kendali proporsional pada kokpit berkaca; serta sasis/spakbor/kap bebas benturan ban pada sudut belok ekstrem (`±35°`/`±75°`).

---

> Glosarium istilah dipindahkan ke `catatan/glosarium.md`; peta file terkini berada di `KONTEKS.md` §5.
