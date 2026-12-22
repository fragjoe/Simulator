# Anggaran Performa (*Performance Budget*)

> Semua angka batas di bawah berstatus sementara (**❓**) dan akan dikalibrasi ulang setelah uji performa WebGPU + TSL di PC Windows + RTX.
> **Prinsip prioritas:** kehalusan lengkung (`R-SMOOTH-01`) **didahulukan** agar benda melengkung tidak terlihat patah-patah atau kotak. Anggaran segitiga dilonggarkan mengikuti hasil `R-SMOOTH-01`; efisiensi tetap dijaga lewat *merge* (`mergeStaticByMaterial`), `InstancedMesh`, dan *LOD* untuk objek jauh di adegan penuh.

## 1. Delapan Tuas Ringan di Browser

| Tuas | Cara penerapan |
|---|---|
| **Render saat perlu** | Di mode interaktif/viewer, gambar ulang hanya saat kamera/parameter berubah atau animasi aktif. |
| **Batasi resolusi piksel** | `pixelRatio` dibatasi maksimal `1,5–2` [❓]. |
| **Anggaran bayangan** | Area dan resolusi *shadow map* dibatasi; bagian kecil (baut, paku, rantai tipis) tidak melempar bayangan. |
| ***Instancing* + *merge*** | Benda berulang (batu, baut, *tiang pancang*) pakai `InstancedMesh`; bagian statis yang satu material digabung (*merge*). |
| **LOD (*Level of Detail*)** | Sediakan versi sederhana untuk objek yang terlihat dari jauh di adegan dunia besar. |
| **Pakai ulang geometri & material** | Gunakan material bersama dari `src/core/materials.js` dan geometri yang sama untuk bentuk identik. |
| **Muat per zona** | Di adegan pelabuhan penuh, hanya zona yang masuk kamera yang dimuat detail penuhnya. |
| **Anggaran per aset** | Setiap aset punya batas segitiga dan *draw call* agar adegan gabungan tidak berat. |

**Pipa panjang (📐 §196):** pakai `tubeAdaptive()` dari `helpers.js` untuk fender, rel dan pipa yang banyak lurusnya. Potongannya rapat hanya di tikungan. Fender sisi `HT` turun dari 13,3 ke 7,0 ribu segitiga tanpa beda yang terlihat di foto. Tetap pakai `tube()` untuk tali yang bergerak. Setelah meringankan bentuk, jalankan `qc.mjs <kode>`, karena bagian yang terlalu bersudut tidak tertangkap oleh `qc.mjs aset`.

## 2. Batas Sementara per Aset (❓)

| Kelas aset | Contoh | Batas segitiga (❓) | Batas mesh / *draw call* (❓) |
|---|---|---|---|
| **Kecil / perlengkapan** | Bollard, fender, lampu, tiang | ≤ 25.000 segitiga | ≤ 30 mesh |
| **Sedang / muatan / kendaraan / hopper** | Container (`C`), eco-hopper (`H`), truk curah (`T`) | ≤ 80.000 segitiga | ≤ 100 mesh |
| **Besar / mesin utama** | Grab crane (`G`), ship unloader (`U`), shiploader (`L`), silo (`S`) | ≤ 150.000 segitiga | ≤ 150 mesh |
| **Kapal utama** | Kapal curah (`K`: Panamax/Supramax/Handysize) | ≤ 220.000 segitiga | ≤ 150 mesh |
| **Infrastruktur berulang** | Quay (`D`), breakwater (`P` banyak batu) | ≤ 180.000 segitiga | Pakai `InstancedMesh` (≤ 50 *draw call*) |
