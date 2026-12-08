# Daftar Cek QC Anti-Slop (T4 & T5)

> Prinsip proyek: **cek angka & geometri dilakukan agen lewat teks/JS**, sedangkan **penilaian visual dilakukan user** (peran 50:50). Agen **tidak** mengambil screenshot kecuali user meminta.

---

## Bagian A — Cek Teknis / Teks (Oleh Agen)

Jalankan pengecekan koordinat, *bounding box*, dan struktur kode sebelum menyerahkan aset ke user:

1. **Ukuran & proporsi (`R-SCALE-01`):** panjang × lebar × tinggi total sesuai `spek/<aset>.md`.
2. **Tidak melayang & uji keterhubungan ujung (`R-MATE-01`, `R-MATE-02`):** setiap bagian menempel pada penopangnya, serta ujung konsol/tangga/bordes/pagar lolos *endpoint support check* (jarak ≤ 8 cm ke struktur/tiang).
3. **Tidak tembus, *pairwise* & segitiga aktual (`R-KIN-01`, `R-COLL-01`, `R-COLL-02`):** uji pose joint pada `min`, `tengah`, dan `maks`, uji tabrakan berpasangan (*pairwise*) antar-komponen berdekatan, dan pakai irisan segitiga aktual (bukan AABB kasar) untuk ruang bebas pada mesh gabungan.
4. **Bentuk asli, bevel, artikulasi & material (`R-BEVEL-01`, `R-FORM-01`, `R-ART-01`, `R-MAT-01`):** gunakan `BEVEL_PRESET` per material; rangka baja memakai `ibeam`/`gussetPlate`, pagar pakai `pipeBetween`, roda/bagian lengkung pakai `lathe`/`extrude` (bukan `rbox` polos); bukaan berlapis; marka tetap datar; permukaan memakai material bertekstur prosedural (`materials.js`) dengan UV seragam.
5. **Deterministik & performa (`R-DET-01`, `R-PERF-01`):** tanpa `Math.random()` / `Date.now()`; bagian statis digabung (`mergeStaticByMaterial` di `src/core/helpers.js`); jumlah segitiga dan mesh masuk anggaran.
6. **Label asal (`R-SRC-01`):** semua asumsi `❓` tertulis jelas di spek dan komentar kode.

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

*(Kategori pencahayaan & gradasi warna video akan ditambahkan saat skill 9 Render dibuat.)*

- **Patokan awal (❓):** dianggap baik bila ≥ 80% kategori (misal 8/10 pada daftar penuh) bernilai `Match`/`Close`, dan perbaikan ditargetkan selesai dalam maks 3 putaran (fleksibel mengikuti keputusan user).
- Setiap kategori **`Miss`** menghasilkan satu perbaikan spesifik lewat kode QC.

---

## Bagian C — Tingkat Keparahan Cacat & Putusan (T5)

| Tingkat | Arti | Contoh nyata dari proyek ini |
|---|---|---|
| **`Blocker`** | Menghalangi fungsi/akurasi dasar; wajib diperbaiki dulu. | Skala salah jauh, *face* terbalik, anggaran segitiga jauh terlewati. |
| **`Major`** | Kesalahan bentuk/gerak utama yang langsung terlihat. | Pivot engsel di dalam tiang sudut; tali tidak tersambung ke mata tali. |
| **`Minor`** | Celah kecil atau ketidakrapian lokal. | Celah 3 cm `jalanPuncak ↔ jalanKepala`; `camKeeper` melayang 6 cm. |
| **`Note`** | Catatan polesan atau pengecualian yang perlu didiskusikan. | Bevel dinding *corrugated* kontainer. |

### Putusan Akhir Aset

- **`LULUS`** — siap dipakai di rakit dunia & adegan. **(Hanya user yang boleh menetapkan status `LULUS`.)**
- **`LULUS DENGAN CATATAN`** — cukup baik untuk lanjut sementara, ada `Minor`/`Note` yang dicatat.
- **`TIDAK LULUS`** — masih ada `Blocker` atau `Major` yang harus diperbaiki.

### Format Ringkas Laporan QC Teks (Agen → User)

```text
QC <Kode> (<nama aset>)  seed <N>  <X>k segitiga / anggaran <Y>k  <Z> mesh
[<Tingkat>] <bagian> <temuan + posisi/ukuran>
[OK]        <cek yang lolos, misal: 0 tembus pada pose min/tengah/maks>
Putusan sementara: LULUS DENGAN CATATAN (menunggu QC visual user)
```
