# Kartu Referensi: `E` Bucket Elevator (`REF-017`)

> Dipakai di `spek/bucket-elevator.md`. Indeks utama ada di `referensi/katalog.md`.

```text
REF-017  commercial-grain-bucket-elevator-buhler-agi-sweet-nfpa61
  jenis       : datasheet pabrikan Bühler RGEL/AHEL, AGI Sweet/York, & Chief Agri Commercial Grain Bucket Elevator (500–1.000 TPH) + standar keselamatan debu NFPA 61 [📐] | tanggal: 2026-12-09
  menunjukkan : menara angkat vertikal kembar (twin-leg up-leg & down-leg) ber-flens baut, kotak boot bawah dengan corong masuk + pengencang ulir (screw take-up), tudung kepala lengkung (head hood) ber-puli besar Ø 1,0 m + motor/gearbox + pelindung sabuk kuning + corong buang ber-katup pengalih 2 arah (diverter), panel pelepas ledakan NFPA 61 tiap ~6 m, serta menara penopang baja H-beam 4 kolom + platform servis + tangga berkurung
  arah depan  : +X arah buang kepala (corong headOut menghadap +X), -X sisi corong masuk boot (bootIn menghadap -X/atas di y = 1,20 m), +Z sisi depan Viewer (kaca intip, pintu inspeksi & motor penggerak), -Z sisi panel ledakan & tangga berkurung, +Y atas, y = 0 pondasi beton [👤/❓]
  ukuran      :
    - Kapasitas acuan: 500–1.000 TPH (kecepatan sabuk sentrifugal 2,2–3,2 m/s, kerapatan biji 0,75 t/m³) [📐]
    - Tinggi total (3 kelas menyelaraskan tinggi roofInlet S Silo 16,5–25,1 m):
      * Rendah: 18,0 m (headOut ~16,8 m → cocok S Silo Corong / Silo Kecil)
      * Sedang (default): 24,0 m (headOut ~22,2 m → cocok S Silo Dasar Datar 18 m)
      * Tinggi: 30,0 m (headOut ~28,0 m → cocok S Silo Dasar Datar Besar 24 m)
    - Penampang pipa kaki kembar (dual trunking): masing-masing 0,54 × 0,68 m (jarak pusat up-leg ke down-leg 1,08 m, total lebar casing ~1,65 m × tebal 0,68 m) [📐]
    - Diameter puli kepala (rubber-lagged): 1,00 m (40 in); puli boot bawah (winged self-cleaning): 0,76 m (30 in) [📐]
    - Menara penopang baja mandiri (self-supporting tower): tapak 3,2 × 3,2 m, tiang H-beam + pengaku silang X + bordes istirahat tiap ~7 m + platform kepala 3,4 × 3,4 m [📐/❓]
    - Tinggi corong terima boot (bootIn): y = 1,20 m (tepat menyambung V Conveyor & S Silo bottomOutlet) [👤]
  massa utama :
    1. Pondasi beton tebal + tapak angkur di y = 0 + kotak boot bawah (corong terima bootIn, puli bersirip, bantalan luar, pengencang ulir take-up) [📐]
    2. Menara rangka penopang baja H-beam 4 kolom + pengaku silang X + bordes istirahat + tangga berkurung berbatang vertikal (R-MATE-02) [📐]
    3. Dua kaki saluran vertikal kembar (up-leg & down-leg) baja galvanis ber-flens baut tiap 2,5 m + panel pelepas ledakan NFPA 61 tiap ~6 m + kaca intip multi-titik & pintu inspeksi berengsel (memperlihatkan sabuk & ember biji bergerak!) [📐/👤]
    4. Stasiun kepala: platform servis kisi baja berpagar 1,1 m berbukaan gerbang, tudung puli kepala lengkung, motor + gearbox + pelindung sabuk kuning, serta corong buang atas + katup pengalih 2 arah (diverterValve) [📐]
  proporsi    : siluet menara langsing tinggi (rasio tinggi:lebar ~7,5:1), didominasi 2 saluran vertikal kembar di dalam rangka baja bersilang dan kepala bongsor + platform servis di puncak [📐]
  palet       : saluran galvanis perak-abu (#bcc4cc), menara rangka & boot baja gelap (#34373b), motor biru industri (#245c94), aksen keselamatan pagar, tangga, pelindung drive & panel ledakan (#dfa60c), ember HDPE krem-oranye/putih (#e6a23c / #e6e3d8), sabuk karet (#1a1b1e), beton pondasi (#b6b1a6), biji gandum/jagung (#d4a84f / #e2b63b) [📐/❓]
  fitur wajib :
    - [ ] Dua saluran vertikal kembar (up-leg & down-leg) ber-flens baut + panel pelepas ledakan NFPA 61 di sisi aman [📐]
    - [ ] Kaca intip multi-titik & pintu inspeksi berengsel berlubang fisik (R-MESH-01) memperlihatkan sabuk & ember berisi biji bergerak naik di up-leg dan turun kosong di down-leg [📐/👤]
    - [ ] Kotak boot bawah dengan puli bersirip + pengencang ulir (takeUpTension) & corong bootIn tepat di y = 1,20 m [📐/👤]
    - [ ] Tudung kepala lengkung + motor + gearbox + pelindung kuning + corong buang ber-katup pengalih 2 arah (diverterValve) [📐]
    - [ ] Menara penopang H-beam + platform kepala & bordes berpagar 1,1 m dengan bukaan gerbang resmi di tangga berkurung [📐]
  diambil     : memadukan spesifikasi Bühler RGEL / AGI Sweet / Chief Agri & NFPA 61 dalam 3 pilihan tinggi agar langsung cocok dengan 3 ukuran S Silo & V Conveyor [📐/👤]
  belum jelas : apakah pada stasiun kepala diinginkan katup pengalih 2 arah (Y-diverter untuk 2 cabang pipa buang) sebagai standar atau cukup 1 corong buang tunggal [❓]
```
