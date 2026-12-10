# Kartu Referensi: Floating Crane Ponton (`REF-032`)

> Dipakai di `spek/floating-crane.md`. Indeks utama ada di `referensi/katalog.md`. Pasangan aset `K` Kapal Curah (`REF-007`) & `N` Tongkang (`REF-021`) untuk transshipment di perairan.

```text
REF-032  liebherr-cbg300-cbg350-floating-crane-pontoon
  jenis       : datasheet pabrikan (Liebherr Maritime Cranes — CBG 300 & CBG 350 four-rope grab transshipment crane) & spesifikasi ponton transshipment [📐] | tanggal: 2026-12-10
  sumber      :
    - Liebherr CBG 300 Datasheet (SWL 30 t grab/hook, outreach 5–30 m standar atau 36–40 m dgn ex-centre arm 6/10 m, ~1.000 TPH / 25.000 TPD) [📐]
    - Liebherr CBG 350 Datasheet (SWL 35 t @ 36 m hingga 45 t @ 32 m pada max ±3° heel/trim, outreach 9–36 m dgn extended cabin 5/8 m, ~45 siklus/jam, hingga 30.000 TPD) [📐]
    - Parameter umum ponton floating crane curah kelas CBG 300/350 (LOA 50–90 m, lebar 20–30 m, tinggi lambung 4,0–5,0 m, sarat 2,5–3,5 m, momen guling ~30.000–32.000 kNm) [📐]
  menunjukkan : ukuran crane 4-tali Liebherr CBG di atas ponton baja lebar, lengkap dengan hopper transfer, conveyor pemuat tongkang, tiang spud, dan winch tambat
  arah depan  : +X haluan ponton (titik tarik tugboat), -X buritan (rumah genset/akomodasi), +Z sisi kanan (menghadap kapal induk K), -Z sisi kiri (menghadap tongkang N), +Y atas, y = 0 MSL [👤 konvensi §60]
  ukuran      :
    - Kelas Kompak Sungai (25 t · 28 m) : ponton 42,0 × 18,0 × 3,6 m, sarat 2,2 m; boom 28 m; grab 10 m³ [❓]
    - Kelas CBG 300 (30 t · 36 m, def.) : ponton 54,0 × 22,0 × 4,2 m, sarat 2,6 m (freeboard 1,6 m); pedestal Ø 4,0 m tinggi 9,5 m; boom 36 m; grab 14 m³ [📐 crane; ❓ ponton]
    - Kelas CBG 350 (45 t · 36 m)       : ponton 66,0 × 26,0 × 4,8 m, sarat 3,0 m (freeboard 1,8 m); pedestal Ø 4,6 m tinggi 11,0 m; boom 36 m + extended cabin 8 m; grab 18 m³ [📐 crane; ❓ ponton]
    - 2 Tiang Spud (spud legs)          : penampang pipa/kotak Ø 1,2–1,4 m, tinggi total 16–20 m, gerak turun 0..8 m [❓]
    - Hopper transfer & conveyor sisi   : hopper 7,0 × 7,0 m di sisi -Z dek + boom conveyor menjulur ±14 m ke palka tongkang [❓]
  massa utama :
    1. Lambung ponton baja kotak lebar dengan haluan & buritan miring (raked swim ends), fender karet keliling, 4 winch tambat sudut & bollard [📐/❓]
    2. Pedestal silinder baja + menara putar (slewing column) + rumah mesin CBG + kabin operator berkaca tinggi/menjorok (extended cabin) [📐]
    3. Boom kisi/box miring (luffing boom) panjang 28–36 m dengan sistem 4 tali kawat (2 holding + 2 closing) & clamshell grab besar [📐]
    4. Hopper transfer anti-debu + lengan conveyor pemuat di sisi -Z untuk menuang muatan langsung ke tongkang [📐/❓]
    5. Rumah genset & akomodasi kru 2 tingkat di buritan (-X) lengkap dengan cerobong & tiang navigasi/radar [❓]
    6. 2 tiang spud baja vertikal dalam rumah pemandu (spud well) + gantry pengangkat [❓]
  proporsi    : lebar ponton ~40% LOA agar stabil menahan momen guling crane; puncak pedestal/rumah crane ~15–17 m di atas air; ujung boom mencapai ~38–42 m pada sudut kerja [📐/❓]
  palet       : lambung ponton biru tua (#1f3b5c) atau abu-hitam (#2f353d) + antifouling merah (#8e2a22), dek abu anti-licin (#565d63), menara & boom crane kuning Liebherr (#eab308) atau putih-kuning, hopper biru (#1f5fa8), grab baja gelap/oranye (#d95b16) [📐/❓]
  fitur wajib :
    - [ ] Ponton baja lebar kedap air (lunas di -draft, air tidak tembus dek R-WATER-01) dengan fender keliling & 4 winch tambat [📐]
    - [ ] Crane Liebherr CBG putar 360° di atas pedestal kokoh + kabin operator berkaca lebar menghadap grab [📐]
    - [ ] Boom luffing + 4 tali kawat baja dinamis terhubung ke clamshell grab 2-rahang yang membuka-menutup [📐]
    - [ ] 2 tiang spud vertikal yang bisa naik-turun dalam spud well [📐/❓]
    - [ ] Hopper transfer + conveyor boom sisi -Z untuk alur transshipment ke tongkang [📐/❓]
    - [ ] Rumah genset/akomodasi buritan, pagar pengaman dek, lampu kerja & lampu navigasi jangkar/kerja [❓]
  diambil     : floating crane bekerja di antara kapal induk (sisi +Z) dan tongkang (sisi -Z) — grab mengambil dari palka kapal, memutar (slew), lalu menuang langsung ke tongkang atau lewat hopper transfer [📐]
  dipakai di  : spek/floating-crane.md
  belum jelas : detail bentuk ex-centre arm 10 m opsional vs pedestal sentral, serta jumlah persis tali/sheave di puncak boom (disederhanakan menjadi 4 tali utama + puli puncak ❓)
```
