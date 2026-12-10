# Kartu Referensi: Gedung Kontrol Terminal 2 Lantai (`REF-030`)

> Dipakai di `spek/control-building.md`. Indeks utama ada di `referensi/katalog.md`.

```text
REF-030  port-terminal-control-building-2storey
  jenis       : standar desain bangunan operasi pelabuhan (PIANC / BS 6349 / standar ruang kontrol SCADA industri) [📐] | tanggal: 2026-12-10
  sumber      :
    - Standar tinggi lantai ruang panel/MCC & ruang kontrol pelabuhan (floor-to-floor 3,2–3,6 m, tinggi ruang bebas ≥ 2,8 m) [📐]
    - Praktik umum gedung operasi terminal curah kering (2 lantai: Lt.1 ruang panel MCC/server/lobi, Lt.2 ruang kontrol panoramik berkaca miring anti-silau menghadap dermaga & area silo) [📐/❓]
    - Standar tangga darurat/akses baja eksternal (lebar bersih 1,0–1,2 m, sudut 35°–42°, bordes tiap lantai, pagar 1,1 m) [📐]
  menunjukkan : proporsi massa 2 lantai, tata letak zona panel vs ruang kontrol panoramik, akses tangga luar baja, pelindung matahari (overhang atap)
  arah depan  : +Z menghadap dermaga/laut (pandangan langsung ke crane, hopper, kapal), -Z menghadap area silo/jembatan timbang, +Y atas [👤 konvensi §60]
  ukuran      :
    - Varian Kompak (pos dermaga kecil) : 9,0 m (X) × 6,5 m (Z) × 7,6 m (Y) [❓]
    - Varian Standar (default)          : 12,0 m (X) × 8,0 m (Z) × 8,2 m (Y) — plinth 0,30 m + Lt.1 3,40 m + pelat 0,30 m + Lt.2 3,20 m + atap overhang 1,00 m [📐/❓]
    - Varian Besar (terminal utama)     : 16,0 m (X) × 9,5 m (Z) × 8,6 m (Y) [❓]
    - Overhang atap pelindung silau     : menonjol 1,0–1,2 m di sisi depan (+Z) & belakang (-Z) [📐/❓]
    - Kaca panoramik Lt.2               : tinggi kaca ~1,75 m (sill 0,95 m dari lantai Lt.2), sudut miring keluar ~8° anti-silau lampu/matahari [📐/❓]
  massa utama :
    1. Plinth beton & lantai 1 solid (ruang panel MCC, ruang listrik, pintu masuk utama, kisi ventilasi) [📐]
    2. Lantai 2 ruang kontrol panoramik (jendela pita lebar keliling/depan-belakang dengan kusen gelap & sun-louvre) [📐]
    3. Atap pelindung datar/miring rendah beroverhang lebar + parapet/lis warna korporat [❓]
    4. Tangga luar baja 2 tingkat dengan bordes & pagar pengaman di sisi +X [📐]
    5. Zona utilitas di sisi -X: kabinet panel luar, rak 3 unit outdoor AC split/VRF, jalur kabel [❓]
  proporsi    : ~44% lantai 1 (solid/operasional), ~42% lantai 2 (kaca panoramik dominan), ~14% atap & overhang [❓]
  palet       : panel dinding putih-abu (#e4e6e8), lis korporat biru pelabuhan (#1f5fa8) atau kuning (#e3b21b), kusen & tangga baja gelap (#2d3138), kaca gelap reflektif (#1e2f3d), pagar kuning keselamatan (#f2b705) [❓]
  fitur wajib :
    - [ ] Kaca panoramik lantai 2 menghadap dermaga (+Z) dan silo (-Z) dengan tiang mullion tipis dan tirai anti-silau [📐]
    - [ ] Atap pelindung beroverhang lebar agar ruang kontrol tidak silau [📐]
    - [ ] Tangga luar baja dengan bordes lantai 2 dan pagar pengaman 1,1 m [📐]
    - [ ] Ruang/kabinet panel listrik & rak unit outdoor AC dengan kipas di sisi utilitas (-X) [📐/❓]
    - [ ] Plinth pondasi beton duduk tepat di y = 0 + anak tangga/ramp pintu masuk Lt.1 [📐]
    - [ ] Perlengkapan atap: antena radio VHF/CCTV, penangkal petir, lampu penerangan fasad [❓]
  diambil     : posisi ruang kontrol di lantai 2 memberi garis pandang tinggi (±5,5 m dari tanah) melewati atap truk curah (4,0 m) menuju dermaga & jembatan timbang [📐]
  dipakai di  : spek/control-building.md
  belum jelas : foto gedung kontrol spesifik milik user (bentuk atap datar vs miring satu arah, jumlah unit AC, warna fasad korporat) [❓]
```
