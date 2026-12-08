# Daftar Cek QC Anti-Slop (T4 & T5)

> Prinsip proyek: **cek angka & geometri dilakukan agen lewat teks/JS**, sedangkan **penilaian visual dilakukan user** (peran 50:50). Agen **tidak** mengambil screenshot kecuali user meminta.

---

## Kosakata Kedetailan (dipakai di spek & laporan QC)

| Istilah | Arti | Contoh kapal curah |
|---|---|---|
| **Primer** (siluet) | Bentuk besar yang terbaca dari jauh. | Lambung, bangunan akomodasi, deretan palka. |
| **Sekunder** | Bagian besar yang menempel pada bentuk primer. | Tutup palka, crane, dek bertingkat, pagar. |
| **Tersier** | Detail kecil penanda "asli". | Baut/klem tepi palka, engsel, lampu, bingkai jendela. |
| **Hero / latar** | Tingkat detail mengikuti jarak kamera di video. | Tutup palka yang disorot = *hero* (wajib sampai tersier); ruang tak terlihat = latar (cukup primer). ❓ penentuan hero/latar per adegan oleh user. |
| **Pemisahan part** (*part breakdown*) | Bagian yang di dunia nyata terpisah/bergerak dibuat sebagai objek bernama sendiri. | Panel tutup palka terpisah per panel, bukan satu blok. |
| **Clipping / tembus** | Dua benda saling menembus. | Bidang air laut terlihat di dalam lambung/palka. |

Urutan kerja: **primer → sekunder → tersier**. Jangan menambah detail tersier bila siluet primer masih `Miss`.

---

## Bagian A — Cek Teknis / Teks (Oleh Agen)

Jalankan pengecekan koordinat, *bounding box*, dan struktur kode sebelum menyerahkan aset ke user:

1. **Ukuran & proporsi (`R-SCALE-01`):** panjang × lebar × tinggi total sesuai `spek/<aset>.md`.
2. **Tidak melayang & uji keterhubungan ujung (`R-MATE-01`, `R-MATE-02`):** setiap bagian menempel pada penopangnya, serta ujung konsol/tangga/bordes/pagar lolos *endpoint support check* (jarak ≤ 8 cm ke struktur/tiang).
3. **Tidak tembus, *pairwise* & segitiga aktual (`R-KIN-01`, `R-COLL-01`, `R-COLL-02`):** uji pose joint pada `min`, `tengah`, dan `maks`, uji tabrakan berpasangan (*pairwise*) antar-komponen berdekatan, dan pakai irisan segitiga aktual (bukan AABB kasar) untuk ruang bebas pada mesh gabungan.
4. **Bentuk asli, bevel, artikulasi & material (`R-BEVEL-01`, `R-FORM-01`, `R-ART-01`, `R-MAT-01`):** gunakan `BEVEL_PRESET` per material; rangka baja memakai `ibeam`/`gussetPlate`, pagar pakai `pipeBetween`, roda/bagian lengkung pakai `lathe`/`extrude` (bukan `rbox` polos); bukaan berlapis; marka tetap datar; permukaan memakai material bertekstur prosedural (`materials.js`) dengan UV seragam.
5. **Deterministik & performa (`R-DET-01`, `R-PERF-01`):** tanpa `Math.random()` / `Date.now()`; bagian statis digabung (`mergeStaticByMaterial` di `src/core/helpers.js`); jumlah segitiga dan mesh masuk anggaran.
6. **Label asal (`R-SRC-01`):** semua asumsi `❓` tertulis jelas di spek dan komentar kode.
7. **Kelengkapan fitur wajib (`R-DETAIL-01`):** setiap butir "fitur wajib" di kartu `REF-0xx` punya bagian bernama (`mesh.name`) di aset; laporkan yang belum ada beserta tingkatnya (primer/sekunder/tersier).
8. **Pemisahan part (`R-PART-01`):** bagian yang punya joint atau yang di dunia nyata terpisah tidak ikut tergabung (`mergeStaticByMaterial`) dengan bodi statis.
9. **Air tidak tembus (`R-WATER-01`):** untuk aset terapung/berair, tidak ada permukaan air yang terlihat di dalam lambung/palka/ruang tertutup pada sarat (draft) minimum dan maksimum.

---

## Bagian B — Cek Kecocokan Visual (T4, Oleh User)

User membandingkan hasil 3D di viewer dengan kartu referensi `REF-0xx`, lalu menilai tiap kategori yang relevan sebagai **`Match`** (sesuai), **`Close`** (mendekati), atau **`Miss`** (meleset):

| Kategori | Yang diperhatikan |
|---|---|
| **1. Sudut & komposisi** | Arah depan aset benar, tampak wajar dari sudut ¾ dan samping. |
| **2. Siluet & proporsi** | Bentuk garis luar dan perbandingan antar-massa utama mirip referensi. |
| **3. Detail permukaan & bentuk** | Profil baja (H/I-beam, pipa, *gusset*), lengkung asli, panel, rusuk, bukaan berlapis, dan bevel per material terlihat realistis bersih (bukan balok kaku). |
| **4. Material & warna** | Kontras warna industri natural; tekstur permukaan halus (pelat, baja, kisi *grating*, karet) terbaca alami tanpa kesan plastik polos. |
| **5. Penopang (*tectonics*)** | Kaki, *bracket*, pelat dasar, dan baut sambungan terlihat masuk akal. |
| **6. Gerak (*joint*)** | Saat slider / `demo(t)` dijalankan, gerak terasa natural dan tidak menabrak bodi. |
| **7. Kelengkapan detail** | Primer, sekunder, dan tersier sesuai status *hero*/latar; ciri khas (mis. baut/klem palka) ada. Bila terasa "gak nyata", cocokkan dengan `penanda-nyata.md`. |
| **8. Pemisahan part & tembus** | Bagian yang seharusnya terpisah bisa dipilih sendiri; tidak ada air atau benda lain yang tembus. |

*(Kategori pencahayaan & gradasi warna video akan ditambahkan saat skill 9 Render dibuat.)*

- **Patokan awal (❓):** dianggap baik bila ≥ 80% kategori (misal 8/10 pada daftar penuh) bernilai `Match`/`Close`, dan perbaikan ditargetkan selesai dalam maks 3 putaran (fleksibel mengikuti keputusan user).
- Setiap kategori **`Miss`** menghasilkan satu perbaikan spesifik lewat kode QC.

---

## Bagian C — Tingkat Keparahan Cacat & Putusan (T5)

| Tingkat | Arti | Contoh nyata dari proyek ini |
|---|---|---|
| **`Blocker`** | Menghalangi fungsi/akurasi dasar; wajib diperbaiki dulu. | Skala salah jauh, *face* terbalik, anggaran segitiga jauh terlewati. |
| **`Major`** | Kesalahan bentuk/gerak utama yang langsung terlihat. | Pivot engsel di dalam tiang sudut; tali tidak tersambung ke mata tali; air laut tembus ke dalam palka; panel tutup palka masih tergabung sehingga tidak bisa dibuka. |
| **`Minor`** | Celah kecil atau ketidakrapian lokal. | Celah 3 cm `jalanPuncak ↔ jalanKepala`; `camKeeper` melayang 6 cm; detail tersier (baut/klem palka) hilang di aset *hero*. |
| **`Note`** | Catatan polesan atau pengecualian yang perlu didiskusikan. | Bevel dinding *corrugated* kontainer; detail tersier hilang di aset latar. |

### Putusan Akhir Aset

- **`LULUS`** — siap dipakai di rakit dunia & adegan. **(Hanya user yang boleh menetapkan status `LULUS`.)**
- **`LULUS DENGAN CATATAN`** — cukup baik untuk lanjut sementara, ada `Minor`/`Note` yang dicatat.
- **`TIDAK LULUS`** — masih ada `Blocker` atau `Major` yang harus diperbaiki.

### Format Ringkas Laporan QC Teks (Agen → User)

```text
QC <Kode> (<nama aset>)  seed <N>  <X>k segitiga / anggaran <Y>k  <Z> mesh
[<Tingkat>] <bagian> <temuan + posisi/ukuran>
            contoh: [Minor] K:hatchCover tersier: baut/klem tepi tidak ada
[OK]        <cek yang lolos, misal: 0 tembus pada pose min/tengah/maks>
Putusan sementara: LULUS DENGAN CATATAN (menunggu QC visual user)
```
