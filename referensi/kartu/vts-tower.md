# Kartu Referensi: Menara Radar VTS (*Vessel Traffic Service Tower*) (`REF-038`)

> Dipakai di `spek/vts-tower.md`. Indeks utama ada di `referensi/katalog.md`. Penanda visual tertinggi & pusat kendali lalu lintas kapal pelabuhan (`K`, `PB`, `HT`, `D`).

```text
REF-038  vts-radar-tower-port-22-32m
  jenis       : standar operasional VTS internasional & desain menara kontrol pelabuhan (IALA / ICAO) [📐] | tanggal: 2026-12-11
  sumber      :
    - IALA Guideline V-128 / VTS Manual — persyaratan menara sensor & ruang operasi VTS: garis pandang 360° tak terhalang ke alur pelayaran, radar X-band resolusi tinggi (lebar antena 12–14 ft / 3,6–4,3 m, 20–24 rpm), AIS, radio VHF maritim, kamera EO/IR [📐]
    - Praktik arsitektur menara kontrol VTS pelabuhan modern (tinggi struktur 22–32 m, ruang kontrol kaca miring keluar 12°–15° anti-silau, balkon keliling berpagar 1,1 m, poros inti beton/baja memuat lift & tangga darurat) [📐]
    - ICAO Annex 14 — lampu halangan penerbangan merah berkedip (Medium/Low-intensity Obstruction Light) pada puncak struktur tinggi [📐]
  menunjukkan : proporsi vertikal menara ramping, ruang kontrol oktagonal berkaca miring 360°, balkon pengamatan keliling, pedestal radar X-band, antena AIS/VHF, dan lampu halangan merah
  arah depan  : +Z menghadap alur pelayaran/laut/dermaga, -Z sisi darat/pintu masuk pos bawah, +Y atas, y = 0 tanah [👤 konvensi §60]
  ukuran      :
    - Pelabuhan Sedang : tinggi struktur 22,0 m (puncak 26,0 m), poros Ø 3,8 m, kabin Ø 6,8 m, radar X-band 3,6 m [📐]
    - VTS Utama        : tinggi struktur 27,0 m (puncak 31,5 m), poros Ø 4,4 m, kabin Ø 8,0 m, radar X-band 4,0 m [📐]
    - Pelabuhan Besar  : tinggi struktur 32,0 m (puncak 37,0 m), poros Ø 5,0 m, kabin Ø 9,2 m, radar X-band 4,4 m [📐]
    - Balkon keliling  : lebar 1,1–1,3 m dengan pagar pengaman tinggi 1,10 m [📐]
  massa utama :
    1. Pos bawah / podium dasar (lobi, ruang UPS/genset, pintu masuk berkanopi, utilitas AC/panel) [📐/❓]
    2. Poros menara inti beton/baja tinggi memuat lift & tangga darurat internal [📐]
    3. Balkon pengamatan keliling ditopang 8 konsol miring 45° [📐]
    4. Ruang kontrol kaca panoramik 360° miring keluar 14° anti-silau + meja konsol operator di dalam [📐]
    5. Atap beroverhang + pedestal radar X-band berputar + antena AIS/VHF + lampu halangan penerbangan merah berkedip [📐]
  proporsi    : ±15% pos bawah, ±64% poros menara inti, ±16% ruang kontrol & balkon, ±5%+ pedestal radar puncak [📐/❓]
  palet       : putih-abu (#e4e7eb) dengan aksen biru maritim (#1d5696) atau pita keselamatan merah-putih (#c42b23), kusen & pagar baja gelap (#2b3038), kaca reflektif gelap (#192b38), lampu puncak merah (#ff1e1e) [📐/❓]
  fitur wajib :
    - [ ] Menara tinggi 22–32 m dengan pos bawah, poros inti lift/tangga, dan plinth duduk di y = 0 [📐]
    - [ ] Ruang kontrol kaca panoramik 360° miring keluar 14° anti-silau di puncak [📐]
    - [ ] Balkon pengamatan keliling berpagar 1,1 m dengan konsol penyangga fisik [📐]
    - [ ] Antena radar X-band besar berputar (radarSpin) + antena AIS/VHF [📐]
    - [ ] Lampu halangan penerbangan merah berkedip di puncak tertinggi (ICAO) [📐]
  diambil     : menara VTS menjadi landmark vertikal pelabuhan yang mengawasi manuver kapal curah K, kapal pandu PB, dan kapal tunda pelabuhan HT di seluruh kolam dermaga [📐]
  dipakai di  : spek/vts-tower.md
  belum jelas : foto menara VTS spesifik milik user (poros beton tertutup vs rangka kisi baja, dan warna korporat otoritas pelabuhan) [❓]
```
