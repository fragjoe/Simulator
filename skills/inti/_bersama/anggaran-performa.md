# Anggaran Performa (*Performance Budget*)

> Semua angka batas di bawah berstatus sementara (**❓**) dan akan dikalibrasi ulang setelah uji performa WebGPU + TSL di PC Windows + RTX.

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

## 2. Batas Sementara per Aset (❓)

| Kelas aset | Contoh | Batas segitiga (❓) | Batas mesh / *draw call* (❓) |
|---|---|---|---|
| **Kecil / perlengkapan** | Bollard, fender, lampu, tiang | ≤ 15.000 segitiga | ≤ 30 mesh |
| **Sedang / muatan / kendaraan** | Container, hopper, truk curah | ≤ 50.000 segitiga | ≤ 100 mesh |
| **Besar / mesin utama** | Grab crane, ship unloader, kapal curah | ≤ 120.000 segitiga | ≤ 150 mesh |
| **Infrastruktur berulang** | Quay, breakwater (banyak batu) | ≤ 150.000 segitiga | Pakai `InstancedMesh` (≤ 50 *draw call*) |
