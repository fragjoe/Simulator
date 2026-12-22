# Kartu Referensi — `PV` Kendaraan Staf, Patroli & Servis Pelabuhan (`portVehicle`)

> Dipakai di `spek/port-vehicle.md`. Indeks utama ada di `referensi/katalog.md`.
> Disusun dari standar dimensi kendaraan niaga ringan, *shuttle* kru, penyapu jalan curah kering, & pemadam ringan pelabuhan (5 tipe bodi dalam 1 tab aset atas arahan user; sepeda motor tidak disertakan).

```text
REF-046  port-staff-patrol-service-vehicles-5-types
  jenis       : spesifikasi 5 tipe kendaraan operasional, kantor & servis pelabuhan dalam 1 tab aset [📐/👤/❓] | tanggal: 2026-12-18
  menunjukkan : tampak ¾ depan, samping, belakang, dan atas (skala 1:1 m)
  arah depan  : +X depan, -X belakang, +Z kanan, -Z kiri, +Y atas, y = 0 permukaan jalan,
                origin (0, 0, 0) di tengah panjang total kendaraan (selaras T & FT) [👤]
  ukuran      :
    1. Pikap Double Cabin 4×4 (Toyota Hilux / Mitsubishi Triton) : 5,32 × 1,86 × 1,86 m, wheelR 0,38 m [📐]
    2. SUV / MPV Kantor (Toyota Kijang Innova / Fortuner)        : 4,76 × 1,84 × 1,80 m, wheelR 0,36 m (pas petak parkir OB 2,5×5,0 m) [📐]
    3. Minibus / Van Shuttle & Ambulans (Toyota HiAce Commuter)  : 5,40 × 1,92 × 2,26 m, wheelR 0,36 m (pas halte pekerja PD) [📐]
    4. Road Sweeper Curah Kering (Dulevo 5000 / Bucher CityCat)  : 5,10 × 1,90 × 2,42 m, wheelR 0,38 m (sikat piringan & hopper jungkit) [📐]
    5. Pemadam Ringan Terminal (Hino 300 / Isuzu Elf Fire 3,5kL) : 6,25 × 2,12 × 2,78 m, wheelR 0,42 m (roller shutter & meriam atap) [📐]
  massa utama :
    - Sasis tangga + gardan + ban profil lathe & velg cekung (InstancedMesh, kemudi ±35°, putar 360°) [📐]
    - Kabin berongga berkaca miring trapesium rapat pilar A + interior dasbor, setir kanan (RHD), & kursi proporsional [📐]
    - Bodi/bak khas tiap peran: bak pikap + rollbar/toolbox + buggy whip; bodi SUV 3 jendela; van berpintu geser & AC atap;
      hopper sweeper jungkit + 2 sikat putar + pipa hisap; bodi kompartemen pemadam ber-roller shutter + meriam air atap [📐/❓]
  proporsi    : ground clearance 0,22–0,32 m; lingkar spakbor archR = wheelR + 0,10 m bebas belok ±35°;
                kaca depan miring 22–32° (pikap/SUV/van) atau 8–12° (COE sweeper/pemadam) [📐]
  palet       :
    - Putih Operasional : #e6eaef (roughness 0.36) — patroli ISPS, shuttle, ambulans, sweeper [📐]
    - Kuning K3 / Sweeper: #e3a712 (roughness 0.38) — K3/HSE & penyapu jalan curah [📐]
    - Perak / Abu Kantor: #a8b1bc / #3a424d (roughness 0.34) — SUV manajer & tamu kantor OB [❓]
    - Merah Pemadam     : #c92a22 (roughness 0.36) — mobil pemadam ringan & strip ambulans [📐]
    - Biru Pelabuhan    : #1f5fa8 (roughness 0.38) — teknisi, strip shuttle & instansi [📐]
  fitur wajib :
    - [ ] 5 tipe bodi nyata dalam 1 tab aset PV (8 preset siap pakai, tanpa sepeda motor) [👤]
    - [ ] Kabin berongga berkaca transparan + kursi, dasbor & setir kanan (R-DETAIL-01) [📐]
    - [ ] Kemudi depan ±35° & putar roda 360° bebas tabrak sasis/spakbor (R-COLL-03) [📐]
    - [ ] Aksi khusus tiap tipe: pintu bak pikap/SUV, pintu geser van di rel, sikat putar + hopper jungkit sweeper,
          roller shutter + meriam air atap pemadam, & lampu strobo/rotator aktif [📐/❓]
  diambil     : standar dimensi kendaraan operasional pelabuhan curah kering & keselarasan OB/PD/T/FT
  dipakai di  : spek/port-vehicle.md, src/assets/kendaraan/port-vehicle/
  belum jelas : penempatan massal di parkir OB & jalan Dunia Curah Kering menunggu QC visual user
```

### Kontur armada, 23 Desember 2026 (§207)

📷 Tangkapan layar Joe pukul 01.35 memperlihatkan barisan SUV, pikap, minibus dan pemadam di parkiran kantor. 👤 Joe meminta lekukan modern di semua varian PV, termasuk penyapu jalan. ❓ Kelengkungan atap, lebar bahu, bentuk gril dan lampu serta palang velg adalah rancangan orisinal. Dimensi acuan REF-046 tetap dipakai.
