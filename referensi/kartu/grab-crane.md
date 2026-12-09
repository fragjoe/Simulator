# Kartu Referensi: `G` Grab Crane Pelabuhan (`REF-013`)

> Dipakai di `spek/grab-crane.md`. Indeks utama ada di `referensi/katalog.md`.

```text
REF-013  mobile-harbor-crane-liebherr-lhm-and-portacaba
  jenis       : datasheet pabrikan Liebherr LHM 550 & LHM 420 (liebherr.com, karmsundhavn.no) [📐] + adaptasi rancangan MHC milik user di /Volumes/Extremez/Portacaba (mobile-harbor-crane.js & mhc-attachments.js) [👤] | tanggal: 2026-12-08
  menunjukkan : dimensi utama, jumlah gandar bogie, tapak outrigger X, tinggi menara & kabin atas, panjang boom kisi, silinder luffing ganda, sistem tali 2/4-rope, serta 4 alat ujung cepat-ganti (clamshell grab, orange peel, ramshorn hook, container spreader)
  arah depan  : sasis membujur sepanjang sumbu X (arah berjalan di dermaga); saat slew = 0° boom menghadap +Z (sisi laut / palka kapal), -Z sisi darat, +Y atas, y = 0 lantai dermaga [👤 konvensi model-domain.md]
  ukuran      :
    - Liebherr LHM 550 (kelas New-Panamax / Capesize, default) [📐]:
      * Kapasitas maks: 154 t; kinerja curah kering: 1.500 TPH (hingga 2.000 TPH dgn Pactronic)
      * Jangkauan maks (outreach): 54 m (panjang boom pusat-ke-pusat ~54–55 m; Portacaba 52,3 m)
      * Tapak outrigger (support base): 13,5 × 13,5 m (Portacaba 14,0 × 14,0 m); pelat alas 5,5 × 1,8 m (atau pad 2,6 × 2,4 m ❓)
      * Panjang undercarriage: 20,7 m (Portacaba 19,2 m), lebar sasis 6,4 m, 8 baris gandar × 2 sisi (16 bogie ban ganda)
      * Tinggi puncak menara: 35,9 m (Portacaba 36,4 m); elevasi mata kabin atas: 24,3 m; tail swing counterweight: 8,2 m [📐/👤]
    - Liebherr LHM 420 (kelas Panamax / Post-Panamax) [📐]:
      * Kapasitas maks: 124 t; kinerja curah kering: 1.500–2.000 TPH
      * Jangkauan maks (outreach): 48 m (panjang boom pusat-ke-pusat ~48,6 m)
      * Tapak outrigger: 12,5 × 12,5 m; panjang undercarriage: 20,0 m (7 baris gandar / 14 bogie ❓)
      * Tinggi puncak menara: 32,8 m; elevasi mata kabin atas: 24,0 m
    - Kecepatan gerak acuan (Portacaba + standar LHM) [📐/👤]:
      * Hoist maks ~1,5–2,0 m/detik (90–120 m/menit), slew ~1,0–1,6 rpm (~0,168 rad/detik), luff ~0,038 rad/detik, travel ~1,39 m/detik (5 km/jam)
  massa utama :
    1. Undercarriage + 14–16 bogie ban ganda dapat berbelok (normal/crab/carousel) + 4 lengan outrigger X berdongkrak hidrolik + tangga akses samping kiri-kanan [📐/👤]
    2. Rumah mesin & counterweight belakang (tail swing ~8,2 m) + kabin bawah + cincin putar (slewing ring) [📐/👤]
    3. Menara baja 4 sisi meruncing (tinggi 32,8–35,9 m) + tangga belakang bersangkar & bordes + kabin operator atas panoramik berkaca lantai [📐/👤]
    4. Boom kisi baja (lattice boom) 48–54 m dengan Warren bracing + 2 silinder hidrolik luffing ganda + puli puncak & puli ujung [📐/👤]
    5. Sistem hoist 2-tali & 4-tali + headblock + rotator quick-coupling + 4 alat ujung (default: 4-rope clamshell grab 38 m³ bermuatan biji curah) [📐/👤]
  proporsi    : ~10% tinggi undercarriage & slew ring, ~11% rumah mesin di bawah menara, ~79% tinggi menara hingga puli puncak; boom memanjang 1,45–1,5× tinggi menara [📐]
  palet       : kuning/okre industri crane (#d6a22c) atau biru/putih pelabuhan, rangka sasis biru-abu tua (#2d3b55), rumah mesin & kabin putih industri (#e4e5ea), baja kisi & mekanis (#b4bcc6 / #34373b), karet ban (#1c1c1e), strip bahaya kuning-hitam (#f2b705 / #1d2026) [👤/📐]
  fitur wajib :
    - [ ] 14–16 bogie ban ganda profil lathe nyata bisa berbelok (normal, crab, carousel) & berputar [📐/👤]
    - [ ] 4 kaki outrigger X mengayun keluar + dongkrak hidrolik & pad menapak tepat y = 0 (bersih di atas ban saat terlipat) [📐/👤]
    - [ ] Menara 4 sisi meruncing + tangga belakang bersangkar & bordes terhubung langsung ke pintu kabin atas [📐/👤]
    - [ ] Kabin atas panoramik berkaca depan, samping, dan lantai pandang bawah + visor & lampu sorot [📐/👤]
    - [ ] Boom kisi 4 chord + Warren bracing + catwalk kisi + 2 silinder hidrolik luffing ganda aktif [📐/👤]
    - [ ] Puli puncak & ujung beralur berputar sinkron dengan hoist + tali 2/4-rope tersambung akurat [📐/👤]
    - [ ] 4 alat ujung (clamshell grab curah ber-muatan biji + aliran tuang, ramshorn hook, telescopic spreader, orange peel) + rotator & indikator quick-coupling [📐/👤]
  diambil     : arsitektur kinematika & spesifikasi MHC_SPEC dari Portacaba sudah akurat pada skala 1:1 dan cocok langsung di-port sambil ditingkatkan dari gaya toy ke gaya realistis industri bersih SIMULATOR (BEVEL_PRESET, tekstur prosedural, ban lathe, slider-crank grab + muatan curah R-BULK-01) [👤/📐]
  dipakai di  : spek/grab-crane.md
  belum jelas : bentuk detail dalam rumah mesin tertutup & profil dimensi persis tangki bahan bakar di sasis (disederhanakan dengan kisi pendingin, cerobong knalpot, dan drum winch terlihat di ceruk servis ❓)
```
