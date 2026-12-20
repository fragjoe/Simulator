# Kartu Referensi: `SP` Pos Jaga & Pemeriksaan Pelabuhan (`REF-047`)

> Dipakai di `spek/guard-post.md`. Indeks utama ada di `referensi/katalog.md`.
> Disusun dari standar pos jaga kawasan pelabuhan/industri (**ISPS Code**, kios keamanan modular baja/aluminium, *traffic control booth* 360°, *weighbridge/tally clerk booth*, dan *pedestrian turnstile booth* `📐`). Belum ada foto lapangan dari user (`❓`).

```text
REF-047  port-guard-post-and-checkpoints-5-variants
  jenis       : standar pos jaga & pemeriksaan pelabuhan modular (5 tipologi) [📐/❓] | tanggal: 2026-12-19
  menunjukkan : 5 variasi pos kecil untuk berbagai titik pelabuhan (pemeriksaan 1 lajur + palang, lalu lintas 360°, jaga dermaga ISPS, loket muatan/timbang, dan pejalan kaki + turnstile) — tanpa foto lapangan (❓ asumsi proporsi standar industri)
  arah depan  : +Z = sisi loket depan (menghadap jalan / pengguna); +Y = atas; +X = kiri layar saat menghadap +Z (R-COORD-01); origin (0,0,0) di pusat alas pos pada y = 0 [👤]
  ukuran      :
    - V1 Pos Pemeriksaan & Palang (checkpointBooth): kabin 2,20 × 1,80 × 2,60 m di atas pulau beton 3,40 × 2,20 × 0,16 m; lengan palang 3,40 m membentang ke +Z [📐/❓]
    - V2 Pos Lalu Lintas 360° (trafficPost): kabin oktagonal Ø 1,80 m tinggi 2,55 m di atas podium beton oktagonal 0,32 m + 2 anak tangga belakang (total tinggi ~3,15 m incl. rotator) [📐/❓]
    - V3 Pos Jaga Dermaga ISPS (dockGuardPost): kabin baja 2,60 × 2,00 × 2,70 m di atas skid baja + base plate 0,12 m, kanopi depan 0,75 m, atap miring 6°, unit AC luar, APAR & pelampung cincin [📐/❓]
    - V4 Pos Loket Muatan / Tally (tallyBooth): kabin 3,00 × 1,80 × 2,65 m di atas panggung beton 3,30 × 2,15 × 0,22 m, meja loket luar + kanopi menjorok 1,15 m ke +Z + lampu status & nomor pos [📐/❓]
    - V5 Pos Pejalan Kaki & Parkir (pedestrianPost): kios modern 1,50 × 1,50 × 2,45 m di atas alas beton 0,12 m + tripod turnstile (1,15 × 0,95 m) & pagar pengarah di sisi +X [📐/❓]
    - Ergonomi bersama: tinggi pintu 2,00 × 0,80 m, ambang jendela loket 0,98–1,05 m dari lantai dalam, plafon dalam >= 2,25 m, meja dalam 0,75 m, kursi 0,46 m [📐]
  massa utama :
    1. Alas / pulau beton atau skid baja ber-base-plate yang duduk rata di y = 0 (+ bollard pelindung pada pos tepi jalan) [📐]
    2. Badan kabin berongga nyata (dinding solid + bukaan fisik jendela berkusen & pintu ayun + interior meja/kursi/monitor) [📐/❓]
    3. Atap overhang / kanopi fasia dengan warna aksen identitas, papan nomor pos (POS 01..09), dan kelengkapan atap (AC/rotator/lampu) [❓]
    4. Perangkat kontrol titik khas per varian: palang 1 lajur + pembaca kartu (V1), rotator & horn speaker (V2), lifebuoy & APAR ISPS (V3), meja loket luar & lampu status (V4), tripod turnstile & pagar pengarah (V5) [📐/❓]
  proporsi    : bukaan kaca mengambil 40–55% tinggi dinding (terbuka luas untuk pengawasan); atap/fasia 10–14% tinggi total; alas/podium 5–12% tinggi total [📐/❓]
  palet       : dinding panel putih-abu #e4e7eb (r 0,52), kusen & rangka gelap #2d333a (r 0,50), aksen fasia biru maritim #1e4d7b / abu #4b5563 / kuning #d49e15 (r 0,46), kaca biru-abu transparan #9ec4d8 (r 0,10, opacity 0,38), palang oranye #d96b1c & belang merah-putih, beton #b5b2aa, pelampung oranye keselamatan #e85d1a, APAR merah #c92a2a [📐/❓]
  fitur wajib :
    - [ ] Semua 5 varian berbentuk berongga nyata (bukan kotak pejal berlapis stiker kaca), interior meja/kursi/monitor tampak dari luar [📐]
    - [ ] Seluruh pondasi, pulau beton, skid, bollard, tiang palang, & turnstile menapak rapat di y = 0 tanpa melayang [📐]
    - [ ] V1 memiliki palang otomatis 1 lajur (0..86°) + kotak pembaca kartu + bollard pelindung tanpa tabrakan dengan kanopi/kabin [📐]
    - [ ] V2 berbentuk oktagonal 360° di atas podium bertangga dengan kaca miring seragam & rotator atap [❓]
    - [ ] V3 memiliki perlengkapan keselamatan dermaga (lifebuoy cincin, kotak APAR, papan ISPS, unit AC outdoor berbraket) [📐/❓]
    - [ ] V4 memiliki kanopi lebar bertopang konsol, meja loket luar, lampu status merah-hijau, & nomor pos terbaca [📐/❓]
    - [ ] V5 memiliki tripod turnstile ber-joint putar 3 lengan & pagar pengarah pejalan kaki [📐/❓]
  diambil     : standar ergonomi ruang jaga & akses kontrol ISPS Code pelabuhan (tinggi loket, tinggi pintu, bollard pelindung sudut, turnstile standar lebar jalur 0,55–0,60 m) [📐]
  dipakai di  : spek/guard-post.md
  belum jelas : logo operator khusus atau teks kustom selain "POS 01..09" & "ISPS SECURITY" — memakai teks generik pelabuhan (❓)
```
