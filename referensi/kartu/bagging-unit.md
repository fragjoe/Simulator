# Kartu Referensi: Mobile Bagging Unit (`REF-031`)

> Dipakai di `spek/bagging-unit.md`. Indeks utama ada di `referensi/katalog.md`.

```text
REF-031  nectar-compac-chronos-mobile-bagging-unit
  jenis       : datasheet pabrikan (Nectar Group Compac M140 / Compac XL 120 & Chronos Richardson / Premier Tech containerized bagging) [📐] | tanggal: 2026-12-10
  sumber      :
    - Nectar Group — Compac M140 Mobile Bagging Unit (20 ft ISO container, dual-line 50 kg bags, hingga 140 TPH / 20 karung/menit per jalur) [📐]
    - Nectar Group — Compac XL 120 FIBC / Big Bag Unit (20 ft ISO container, dual-line 1.000 kg big bags, hingga 120 TPH) [📐]
    - Chronos Richardson / Premier Tech — Containerized Twin-Line Port Bagging System (hopper umpan atas, timbangan net-weigher ganda, mesin jahit karung & conveyor keluar lipat) [📐]
  menunjukkan : arsitektur sistem pengantongan dermaga di dalam rangka kontainer ISO 20 ft dengan hopper atas, 2 jalur timbang-karung, conveyor keluar, dan kaki outrigger/roda
  arah depan  : +X arah keluar conveyor karung (menuju truk datar/palet), -X sisi ruang kompresor/panel PLC, +Z sisi laut (pengumpanan grab/loader), -Z sisi darat (akses operator), +Y atas [❓ selaras dermaga]
  ukuran      :
    - Badan kontainer ISO 20 ft standar : panjang 6,06 m × lebar 2,44 m × tinggi 2,59 m (varian XL High Cube: tinggi 2,89 m) [📐]
    - Sasis roda & outrigger bawah      : tinggi lantai kontainer ±0,85 m di atas dermaga (y = 0); bentang outrigger terbentang ±3,80 m (Z) [❓]
    - Hopper umpan atas (top hopper)    : mulut atas 3,80 × 2,40 m (dapat dilipat saat transport), tinggi 2,20 m di atas atap kontainer [❓]
    - Tinggi total saat beroperasi      : ±5,65 m (M140) / ±6,10 m (XL 120); saat terlipat transport ±3,85 m [❓]
    - 2 Conveyor karung keluar          : panjang masing-masing ±4,1 m menjulur ke +X (panjang total operasi ±10,2 m), lebar sabuk 0,50 m [❓]
    - Kapasitas nyata                   : M140 hingga 140 TPH (karung 50 kg, 2 jalur × 20 karung/menit); XL 120 hingga 120 TPH (big bag 1.000 kg) [📐]
  massa utama :
    1. Sasis beroda ganda (4 roda ban padat/pneumatik) + 4 kaki outrigger hidrolik penyetabil di 4 sudut [📐/❓]
    2. Rangka kontainer ISO 20 ft dengan 2 pintu sayap samping besar yang membuka ke atas menjadi kanopi kerja [📐]
    3. Hopper umpan piramida terpancung di atap kontainer lengkap dengan kisi penyaring (grill) & pagar keselamatan [📐]
    4. Interior ruang kerja terbuka: 2 unit mesin timbang-isi (twin-line net weigher), corong jepit karung, tiang mesin jahit/sealer [📐]
    5. 2 jalur conveyor sabuk (atau roller bermotor pada XL 120) menjulur keluar dari ujung +X menuju bak truk [📐]
    6. Ruang utilitas belakang (-X): kompresor udara, tangki penerima udara, panel kontrol PLC & tombol darurat [📐/❓]
  proporsi    : ~15% sasis roda/outrigger, ~46% bodi kontainer 20 ft, ~39% hopper umpan atas (tinggi vertikal); conveyor keluar menambah ~68% panjang ke +X [❓]
  palet       : cat badan utama biru industri (#1f5fa8) atau kuning (#e3b21b) / hijau Nectar (#2a7b4f), rangka/sasis baja gelap (#2f3338), ban & sabuk karet (#1c1c1e), karung curah putih-krem (#ece7da), pagar kuning keselamatan (#f2b705) [📐/❓]
  fitur wajib :
    - [ ] Rangka kontainer ISO 20 ft (corner casting, tiang sudut, dinding berombak di zona kompresor) [📐]
    - [ ] Hopper umpan atas berbentuk piramida terbalik dengan kisi pelindung & katup dosing ganda [📐]
    - [ ] 2 pintu sayap samping membuka ke atas sebagai kanopi pelindung operator [📐]
    - [ ] 2 jalur mesin timbang-isi kembar (twin-line) + 2 conveyor karung keluar dengan karung 50 kg (atau big bag) bergerak di atasnya [📐]
    - [ ] 4 kaki outrigger hidrolik + sasis roda mobilitas dermaga [📐]
    - [ ] Tangga akses ke hopper atas, panel kontrol PLC, dan lampu indikator operasi [📐/❓]
  diambil     : karena berbasis kontainer ISO 20 ft, unit ini bisa dipindah cepat di sepanjang dermaga dengan traktor/forklift, lalu menancapkan outrigger saat menerima curah dari grab crane atau eco-hopper [📐]
  dipakai di  : spek/bagging-unit.md
  belum jelas : mekanisme lipat persis hopper atas saat mode transport dan detail posisi dudukan mesin jahit karung (disederhanakan dengan label ❓)
```
