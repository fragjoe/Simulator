# Kartu Referensi: `NB` Pelampung Alur Navigasi (`REF-035`)

> Dipakai di `spek/nav-buoy.md`. Indeks utama ada di `referensi/katalog.md` (akan didaftarkan saat aset dibangun).
> Disusun dari standar **IALA Maritime Buoyage System (Region A & B)** dan datasheet pelampung alur pelabuhan Ø `2,6–3,0 m` (**Sealite SL-B2600 / Pharos Marine Class 2–3**) (`📐`). Belum ada foto lapangan dari user.

```text
REF-035  nav-buoy-iala-region-a-b-channel-marker-sl-b2600
  jenis       : standar internasional IALA Maritime Buoyage System (Region A/B) & datasheet pelampung alur kelas 2,6–3,0 m (Sealite SL-B2600 / Pharos Marine) [📐] | tanggal: 2026-12-11
  menunjukkan : pelampung navigasi alur pelabuhan terapung di y = 0 MSL (showSea: true), badan ponton silinder/kerucut + tabung pemberat bawah air, menara kisi baja 4 kaki, reflektor radar oktahedral, 3 panel surya miring, lampu suar LED berkedip (beaconOn), topmark IALA (kerucut/kaleng/bola), dan rantai jangkar bawah air — tanpa foto sudut kamera (❓ perlu foto lapangan)
  arah depan  : simetris radial; y = 0 = muka air laut rata-rata (MSL, showSea: true); +Y = menara & suar; -Y = tabung pemberat & rantai jangkar; origin (0,0,0) di pusat garis air [📐/👤]
  ukuran      :
    - Lateral Kanan (Hijau Kerucut, default Reg. A): Ø ponton 2,60 m, freeboard 1,15 m, draft 1,85 m, tinggi fokus lampu 4,20 m, tinggi puncak topmark 4,85 m, topmark kerucut Ø 0,65 m [📐]
    - Lateral Kiri (Merah Kaleng, Reg. A): Ø ponton 2,60 m, freeboard 1,15 m, draft 1,85 m, tinggi fokus lampu 4,20 m, tinggi puncak topmark 4,85 m, topmark silinder Ø 0,60 × 0,65 m [📐]
    - Perairan Aman (Merah-Putih Bola): Ø ponton 3,00 m, freeboard 1,35 m, draft 2,10 m, tinggi fokus lampu 4,80 m, tinggi puncak topmark 5,55 m, topmark bola Ø 0,75 m [📐]
    - Panel surya: 3 modul miring 30° di puncak menara; rantai jangkar bawah air 4..18 m (default 10 m) ke blok beton sinker [📐/❓]
  massa utama :
    1. Badan ponton kedap air + cincin fender karet di garis air y = 0 + tabung pemberat antifouling bawah air [📐]
    2. Menara kisi baja 4 tiang miring (X-bracing) + tangga servis + platform puncak [📐]
    3. Reflektor radar oktahedral mengilap + 3 panel surya miring 30° [📐]
    4. Lampu suar LED berkedip (beaconOn, lensa Fresnel) + tanda puncak IALA (kerucut / kaleng / bola) [📐]
    5. Mata tambat bawah + rantai jangkar baja melengkung catenary + blok pemberat beton di dasar laut [📐]
  proporsi    : ponton lebar menstabilkan profil garis air, menara kisi ramping mengerucut ke puncak (±3× tinggi freeboard), topmark & lampu suar menjadi siluet paling menonjol di puncak [📐]
  palet       : hijau IALA #1b7a3d, merah IALA #c82828, putih IALA #eef1f4, antifouling bawah air #7c2a22, reflektor aluminium #cfd6de, panel surya #16263d, lampu emisif hijau/merah/putih [📐]
  fitur wajib :
    - [ ] Badan ponton terapung di y = 0 MSL dengan showSea: true & animasi gelombang (waveBob) [📐]
    - [ ] Menara kisi baja 4 kaki, reflektor radar oktahedral & 3 panel surya miring 30° [📐]
    - [ ] Topmark (kerucut / kaleng / bola) & lampu suar berkedip (beaconOn) sesuai IALA Region A/B [📐]
    - [ ] Tabung pemberat bawah air, mata tambat & rantai jangkar (chainDepth 4..18 m) ke sinker [📐]
  diambil     : standar IALA Maritime Buoyage System (Region A default Indonesia & opsi Region B) + ukuran Sealite SL-B2600 / Pharos Marine Class 2–3 [📐]
  dipakai di  : spek/nav-buoy.md
  belum jelas : pilihan preset ketiga (Perairan Aman vs Kardinal) & nomor alur pada daymark — ditandai ❓
```
