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
3. Terapkan `R-SCALE-01`, `R-PROP-01` & `R-COORD-01` (satu sumber kebenaran ukuran + batas sub-zona; orientasi tangan kanan 2D ↔ 3D anti-*mirror*; `asset.focus` berupa `Box3`/`Object3D`; mesh efek `visible = false` diparkir `scale ≤ 0,01` di dalam bodi), `R-ORDER-01` (bangun berurut sesuai urutan kategori di spek: dasar `y = 0` → struktur → engsel/gerak → bodi → detail, tuntas sekaligus tanpa berhenti minta konfirmasi per bagian), `R-KIN-01` & `R-KIN-02` (pivot di engsel nyata, pemandu teleskopik, rel+*stopper* gerbang geser, dongkrak 2 fase, `demo(t)` deterministik & aman `y = 0`), `R-MATE-01` & `R-GROUND-01` (posisi dari permukaan penopang, tiang atap tepat di `roofY(r)`, braket spakbor menempel sisi dalam lengkung, kerah tanah `y = 0` untuk `minY < 0`), `R-BEVEL-01` (`BEVEL_PRESET` per material), `R-FORM-01`, `R-FORM-02` & `R-SMOOTH-01` (profil asli `ibeam` + `gussetPlate` + `roundedEar`, `pipeBetween`, kurva pipa `CatmullRomCurve3` + `tube`, `lathe` ujung cembung / `r ≥ 0,001 m`, *shear* benda miring, `extrude` CCW bebas potong-diri, panjang silinder/tali via verteks bukan `scale`, *lofting* terindeks & sudut miring selaras induk), `R-SURF-01`, `R-SURF-02`, `R-MESH-01` & `R-MESH-02` (garis/trim/terpal dari kurva induk aman dari bevel, offset koplanar `1,5–4 cm` anti-*z-fighting*, tanpa skala negatif, *outward normal* / `signedVolume > 0`, UV teks/logo 2 sisi kiri → kanan & tegak, lubang fisik mulut flens/corong & bukaan platform, `cutaway` memotong ring + `cutEdge`), `R-DETAIL-01` (hierarki primer→tersier, kaca samping trapesium rapat pilar A + *header*/gasket bila kaca depan miring, kabin/kokpit berongga dengan kursi & kendali proporsional), `R-MAT-01` & `R-LOOK-01` (tekstur prosedural `materials.js` + UV seragam + kontras terang-gelap/`roughness`), `R-BULK-01` (`bulk-cargo.js` + aliran tuang parabolik), serta bebas bentrok pose ekstrem (`±35°`/`±45°`/`±75°` sasis/spakbor/kap vs ban) & tali-puli (`R-COLL-03`).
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
