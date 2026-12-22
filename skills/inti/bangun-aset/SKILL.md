# Skill 5: Bangun Aset

## 1. Kapan dipakai
- Setelah `spek/<aset>.md` disetujui user ("ya / lanjut / kerjakan").
- Saat mengerjakan revisi terarah berdasarkan kode QC (misal `H:cabinFloor`).

## 2. Masukan (file hulu)
- `spek/<aset>.md` yang sudah disetujui.
- `src/core/helpers.js` (`BEVEL_PRESET`, `rbox`, `cyl`, `lathe`, `tube`, `pipeBetween`, `extrude`, `ibeam`, `gussetPlate`, `roundedEar`, `applyBoxUV`, `mergeStaticByMaterial`, `mergeStaticUpright`, `nm`), `materials.js` (`paint`, `paintedPlate`, `M.grating`, `M.*`), `asset.js`, `anim.js`, `rng.js`.
- `src/komponen/` (cek apakah `ladder.js`, `fasteners.js`, `sea.js`, `bulk-cargo.js` bisa dipakai ulang).
- `skills/inti/_bersama/konvensi-penamaan.md` & `aturan-anti-slop.md`.

## 3. Langkah
1. Buat folder `src/assets/<kategori>/<aset>/index.js` (pecah submodul jika kompleks, misal rangka bawah/mekanisme terpisah).
2. Tulis **Kartu Aset** di komentar kepala file (kode QC, kategori, sumber berlabel, orientasi, parameter, joint, socket, komponen pakai ulang).
3. Terapkan `R-SCALE-01`, `R-PROP-01` & `R-COORD-01` (satu sumber kebenaran ukuran; anti-*mirror* 2D↔3D & pisahkan `WORLD_ROAD_GEOMS` dari rute Blueprint; `asset.focus` berupa `Box3`/`Object3D`; mesh efek tersembunyi `scale ≤ 0,01`), `R-ORDER-01` (bangun berurut per kategori tuntas sekaligus), `R-KIN-01` & `R-KIN-02` (pivot nyata, pemandu teleskopik, rel+*stopper*, dongkrak 2 fase, `demo(t)` aman `y = 0`), `R-MATE-01` & `R-GROUND-01`, `R-BEVEL-01` (`BEVEL_PRESET`), `R-FORM-01`, `R-FORM-02` & `R-SMOOTH-01` (profil asli, vegetasi *alpha-cutout sprig* `LeafBatcher`, trotoar *stitch→sweep*, `lathe` ban monoton dari `rimR - 0,012 m`, bebas `lineTo` mikro sebelum `absarc`), `R-SURF-01`, `R-SURF-02`, `R-MESH-01` & `R-MESH-02` (offset koplanar, potong list pintu `cutXs` `seamX = 0`, `road_seam_seal` + *simplify collinear*, 0 skala negatif, `signedVolume > 0`, trotoar `topDown === 0`, UV teks 2 sisi), `R-DETAIL-01` (dinding samping kendaraan 1 `THREE.Shape` berlubang `holes` + kabin berongga dalam ber-kursi pedestal+*armrest*+*wheelhouse*), `R-MAT-01` & `R-LOOK-01` (strobo merah/biru `emissiveIntensity 0,65–0,85`), `R-BULK-01`, & bebas bentrok bodi↔ban (`tyreX = 0`) + tali-puli (`R-COLL-03`).
   - Untuk tali (`R-ROPE-01`), hitung jalur dari drum atau pangkal hingga pengikat bergerak. Jaga kontak membulat, kelenturan dan kesinambungan panjang. Pakai ulang geometri dinamis.
   - Untuk tiap bagian (`R-FUNC-01`), pastikan jelas menempel ke apa, dipakai untuk apa dan bagaimana orang mencapainya. Kapal kecil: baca `pengetahuan/domain/kapal-tunda.md`.
4. Gunakan ID kode **bahasa Inggris** (`mesh.name`, parameter, joint, socket) + label tampilan **bahasa Indonesia** + `presets` sesuai spek.
5. Tandai setiap asumsi di komentar kode (`// ❓ asumsi: ...`).
6. Optimasi performa (`R-PERF-01`): gabungkan mesh statis bermaterial sama dengan `mergeStaticByMaterial` dari `src/core/helpers.js` (bagian statis di dalam grup miring/berputar pakai `mergeStaticUpright` ke grup tegak, `R-SCALE-01`), dan pakai `InstancedMesh` untuk komponen berulang.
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
