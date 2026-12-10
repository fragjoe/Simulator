# Kartu Referensi: `U` Ship Unloader (`REF-018`)

> Dipakai di `spek/ship-unloader.md`. Indeks utama ada di `referensi/katalog.md`.
> Catatan: datasheet publik ketiga pabrikan **hampir tidak memuat ukuran** (panjang boom, gauge rel, tinggi). Angka yang tidak tertulis di sumber ditandai `❓` dan diturunkan dari geometri kapal `K` + dermaga `D` proyek ini.

```text
REF-018  ship-unloader-vigan-niv-buhler-portalink-siwertell-rail
  jenis       : halaman produk & katalog pabrikan (Vigan NIV, Bühler Portalink/Portalino, Bruks Siwertell rail-mounted) [📐] + keputusan user "semua tipe ship unloader" (§61) [👤] | tanggal: 2026-12-10
  menunjukkan : 3 tipe alat bongkar kontinu di rel dermaga: (1) pneumatis/penyedot (Vigan NIV), (2) mekanis rantai/marine leg (Bühler Portalink), (3) mekanis sekrup tertutup (Siwertell). Foto katalog umumnya serong ¾ dari darat dan samping.
  arah depan  : +Z arah laut (boom menjulur ke kapal), -Z darat, rel menyusuri X [👤 konvensi §60]
  ukuran      :
    - Vigan NIV 600: 600 TPH, 500 kW, boom berputar 28,5 m dengan pipa teleskopik, gantry rel swa-gerak + gulungan kabel, winch 10 t untuk bulldozer palka, kabin kendali, buang ke conveyor dermaga [📐]
    - Vigan NIV 300: 300 TPH, 250 kW, gantry ban + genset diesel [📐]; rentang pneumatis Vigan 160–800 TPH [📐]; kapal s.d. post-Panamax [📐]
    - Vigan membuat sendiri turbo blower, airlock (katup putar) & filter udara [📐]
    - Bühler Portalink: 440–1.200 TPH, kapal s.d. 100.000 DWT, uji gandum 0,75 t/m³; conveyor rantai tertutup HL-SKT kedap hujan & debu dengan intake boot yang terbenam di muatan; gantry dengan bagian atas berputar; gerak: jalan, angkat-turun & putar boom, kick-in/kick-out marine leg; unit hidrolik di kabin berinsulasi; varian rel 6 roda atau ban 16 roda [📐]
    - Bühler Portalino: s.d. ~330 TPH untuk tongkang/kapal kecil [📐 taksonomi.md]
    - Siwertell rel/stasioner: hingga 3.000 TPH, kapal maks 230.000 DWT / beam 50 m; inlet feeder berputar berlawanan (ambil dari bawah permukaan), konveyor sekrup vertikal tertutup (seksi standar + bantalan antara), konveyor sekrup horizontal di boom → chute transfer tertutup → chute vertikal di turret putar, hoist bantu tali di lengan horizontal, rumah listrik ber-AC, kabin operator sejajar lengan horizontal & ikut berputar [📐]
    - Jangkauan boom pneumatis 17–28 m [📐 taksonomi.md]
  massa utama :
    1. Gantry/portal kaki 4 di atas bogie rel + kolong untuk conveyor dermaga [📐/❓]
    2. Turret/kingpost berputar + rumah mesin/listrik + kabin operator [📐]
    3. Boom horizontal yang bisa diangkat-turun (luffing) & diputar (slewing) [📐]
    4. Lengan vertikal masuk palka dengan kepala ambil (nosel / intake boot / inlet feeder) [📐]
    5. Khusus pneumatis: tabung penerima-filter besar + airlock + rumah blower [📐]
  proporsi    : siluet "huruf Γ terbalik" — boom panjang ≈ 1,3–1,6× tinggi portal, lengan vertikal menggantung di ujung; portal ≈ 30–40% tinggi total [❓ dari foto katalog]
  palet       : badan putih/krem atau kuning pabrikan (Vigan hijau-putih, Bühler abu-putih, Siwertell biru-putih) — proyek memakai warna netral industri, aksen kuning keselamatan [📷 umum / ❓]
  fitur wajib :
    - [ ] Boom luffing + slewing dengan lengan vertikal ber-engsel di ujung boom (kick-in/out) [📐]
    - [ ] Kepala ambil khas per tipe: nosel hisap (pneumatis), intake boot rantai (marine leg), inlet feeder berputar (sekrup) [📐]
    - [ ] Jalur muatan tertutup penuh dari kepala ambil → boom → turret → chute buang ke conveyor dermaga [📐]
    - [ ] Gantry rel dengan bogie, gulungan kabel listrik, kabin operator, hoist bantu untuk alat palka [📐]
    - [ ] Pneumatis: tabung filter + airlock + rumah blower + pipa teleskopik [📐]
  diambil     : 3 tipe digabung dalam satu aset dengan pilihan tipe; gantry, turret, kabin, rel dipakai bersama [❓ keputusan rancang]
  dipakai di  : spek/ship-unloader.md
  belum jelas : panjang lengan vertikal, gauge portal, tinggi pivot boom, sudut luffing — tidak ada di sumber publik; diturunkan dari jangkauan yang dibutuhkan kapal K Panamax (lihat spek §2) [❓]
  sumber      : nauticexpo.com Vigan NIV 600/400/300; porttechnology.org VIGAN company brochure; pdf.nauticexpo.com Bühler Portalink & Portalink RSH; bruks-siwertell.com stationary-and-rail-mounted-unloaders & ship-unloader-technical-specification
```
