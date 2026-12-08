# Skill 5: Bangun Aset

## 1. Kapan dipakai
- Setelah `spek/<aset>.md` disetujui user ("ya / lanjut / kerjakan").
- Saat mengerjakan revisi terarah berdasarkan kode QC (misal `H:cabinFloor`).

## 2. Masukan (file hulu)
- `spek/<aset>.md` yang sudah disetujui.
- `src/core/helpers.js` (`BEVEL_PRESET`, `rbox`, `cyl`, `lathe`, `tube`, `pipeBetween`, `extrude`, `ibeam`, `gussetPlate`, `applyBoxUV`, `mergeStaticByMaterial`, `nm`), `materials.js` (`paint`, `paintedPlate`, `M.grating`, `M.*`), `asset.js`, `anim.js`, `rng.js`.
- `src/komponen/` (cek apakah `ladder.js`, `fasteners.js`, `sea.js`, `bulk-cargo.js` bisa dipakai ulang).
- `skills/inti/_bersama/konvensi-penamaan.md` & `aturan-anti-slop.md`.

## 3. Langkah
1. Buat folder `src/assets/<kategori>/<aset>/index.js` (pecah submodul jika kompleks, misal rangka bawah/mekanisme terpisah).
2. Tulis **Kartu Aset** di komentar kepala file (kode QC, kategori, sumber berlabel, orientasi, parameter, joint, socket, komponen pakai ulang).
3. Terapkan `R-SCALE-01` (satu sumber kebenaran ukuran), `R-KIN-01` (pivot di engsel nyata + `demo(t)` deterministik), `R-MATE-01` (posisi dihitung dari permukaan penopang, bukan angka lepas), `R-BEVEL-01` (`BEVEL_PRESET` per material), `R-FORM-01` (profil asli: `ibeam` + `gussetPlate` untuk rangka baja, `pipeBetween` untuk pagar/pegangan, `lathe`/`extrude` untuk roda & bagian lengkung), dan `R-MAT-01` (material prosedural dari `materials.js` + UV seragam `applyBoxUV`).
4. Gunakan ID kode **bahasa Inggris** (`mesh.name`, parameter, joint, socket) + label tampilan **bahasa Indonesia** + `presets` sesuai spek.
5. Tandai setiap asumsi di komentar kode (`// ❓ asumsi: ...`).
6. Optimasi performa (`R-PERF-01`): gabungkan mesh statis bermaterial sama dengan `mergeStaticByMaterial` dari `src/core/helpers.js`, dan pakai `InstancedMesh` untuk komponen berulang.
7. Daftarkan aset di `REGISTRY` dalam `src/viewer/viewer.js` dan langsung lanjut ke `qc-anti-slop` sebelum melapor selesai.

## 4. Keluaran (file tujuan)
- `src/assets/<kategori>/<aset>/index.js` (+ submodul opsional).
- Pendaftaran aset di `src/viewer/viewer.js`.

## 5. HARUS (*MUST DO*)
- Mematuhi Three.js prosedural murni tanpa file `.glb` atau tekstur gambar dari luar.
- Memakai `mulberry32` (`src/core/rng.js`) untuk variasi acak; nol `Math.random()` / `Date.now()` (`R-DET-01`).
- Menamai setiap bagian penting (`nm(...)`) agar kode QC di viewer bermakna.
- Memakai profil & material realistis bersih (`R-FORM-01`, `R-BEVEL-01`, `R-MAT-01`) sehingga bagian struktural, roda, pagar, dan bidang pelat besar tidak tampak seperti kotak polos.

## 6. DILARANG (*MUST NOT DO*)
- Menggunakan angka koordinat tebakan yang terpisah dari permukaan penopang.
- Melaporkan "sudah beres" sebelum lulus cek teknis `qc-anti-slop`.
- Mengubah aset lain di luar cakupan permintaan atau kode QC.

## 7. Pertanyaan kemungkinan
- Apakah ada komponen baru dari aset ini yang layak diekstrak ke `src/komponen/` agar bisa dipakai aset lain?
- Apakah ada batasan geometri/performa yang perlu dicatat ke `catatan/temuan.md`?
