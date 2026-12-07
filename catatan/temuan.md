# Kotak Temuan & Pelajaran Baru

> Tempat menampung temuan teknis, celah aturan, atau pelajaran lapangan saat membangun aset (*retro per aset*).
> Jika sebuah temuan disetujui user untuk dijadikan aturan tetap, promosikan ke `skills/inti/_bersama/aturan-anti-slop.md` dengan **ID aturan baru** dan perbarui statusnya di sini.

---

## Daftar Temuan

| Tanggal | Aset / Konteks | Temuan | Usulan aturan | Status |
|---|---|---|---|---|
| 2026-12-07 | Container (`C`) | Pelat tipis bergelombang (*corrugated*) dan bukaan kecil tidak cocok diberi bevel besar seperti blok padat; butuh aturan pengecualian pelat tipis & standar bevel per material. | `R-BEVEL-02` (pengecualian pelat tipis & kelas material) | `Dipertimbangkan` (menunggu keputusan di `KONTEKS.md` §4) |
| 2026-12-07 | Bollard (`B`) & Fender (`F`) | Tali dan rantai perlu menjaga panjang total (*catenary* / kurva berbatas) dan titik pangkalnya wajib mengikat ke `socket`/mata tali, bukan angka koordinat lepas. | Tambahan contoh di `R-MATE-01` / aturan kabel & rantai | `Baru` |
| 2026-12-07 | `helpers.js` (`extrude`) | Fungsi `extrude` Three.js menambah ukuran bentuk keluar sebesar `2 × bevel`; perlu kompensasi ukuran sebelum dipakai oleh aset baru. | Wajib cek dimensi *bounding box* setelah `extrude` (`R-SCALE-01`) | `Selesai` (diperbaiki di Langkah 4) |
| 2026-12-07 | Breakwater (`P`) | Pada pemecah ombak tertentu di lapangan, puncak tidak memiliki dinding beton (*crown wall*), hanya jalan puncak; default `dindingPuncak` perlu diverifikasi. | Parameter varian infrastruktur berlabel 👤 | `Dipertimbangkan` (menunggu keputusan di `KONTEKS.md` §4) |
| 2026-12-08 | Eco-Hopper (`H`) | Penggabungan geometri statis per material (`mergeStaticByMaterial`) menurunkan mesh dari `247` menjadi `68–92`, tetapi AABB gabungan mesh berjauhan melintasi ruang kosong di tengah; cek ruang bebas (*clearance*) wajib memakai uji irisan segitiga aktual, bukan AABB kasar. | Pindahkan `mergeStaticByMaterial` ke `src/core/helpers.js` + jadikan uji segitiga aktual standar skrip `tools/qc/` (`R-PERF-01` & `R-COLL-02`) | `Dipromosikan` (`helpers.js`, `R-PERF-01`, `R-COLL-02`) |
| 2026-12-08 | Eco-Hopper (`H`) | Cek QC ringkas (hanya bounding box & ruang kolong) meloloskan 6 tabrakan *pairwise* (roda vs bogie, filter vs platform, katup vs belalai, tangga vs pagar, kabel melayang, overhang kabin EH 6). Audit *pairwise* di Playwright menangkap seluruhnya dengan angka pasti. | Wajibkan uji tabrakan *pairwise* antar-bagian berdekatan di skrip QC Playwright setiap aset baru (`R-COLL-02`) | `Dipromosikan` (`R-COLL-02`) |
| 2026-12-08 | Eco-Hopper (`H`) | Foto QC visual user menangkap 2 pasang konsol bawah kabin/bordes dan ujung pagar bordes/tangga menggantung di udara; uji tabrakan saja meloloskan batang yang melayang di ruang kosong. | Wajibkan uji keterhubungan ujung (*endpoint support check*, jarak ≤ 8 cm ke permukaan struktur/tiang) di skrip QC Playwright (`R-MATE-02`) | `Dipromosikan` (`R-MATE-02`) |
| 2026-12-08 | Kapal Curah (`K`) | Jendela samping anjungan nyasar ke `x = 0` karena lupa offset `centerCoord`, *bulbous bow* terlalu panjang, dan baling-baling sempat tertelan buritan karena `Box3` total aset tidak memeriksa batas per sub-zona. | Tambahkan cek batas sub-zona (`superBoundsOk`, `bulbOk`) & pastikan *loft* lengkung memakai geometri terindeks (*shared vertices*) agar tidak berfaset kasar. | `Baru` |
