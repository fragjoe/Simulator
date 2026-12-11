# Kartu Referensi: `FL` Forklift Pelabuhan (`REF-033`)

> Dipakai di `spek/forklift.md`. Indeks utama ada di `referensi/katalog.md` (akan didaftarkan saat aset dibangun).
> Disusun dari datasheet **Toyota 8FD50N / 8FD70N** & **Hyster H5.0FT / H7.0FT** kelas 3–7 ton dengan ban pneumatik industri (`📐`). Belum ada foto lapangan dari user.

```text
REF-033  forklift-toyota-8fd50-hyster-h5ft-port-pneumatic
  jenis       : datasheet pabrikan Toyota 8FD30/8FD50N/8FD70N & Hyster H3.0FT/H5.0FT/H7.0FT (counterbalance diesel forklift 3–7 t, ban pneumatik) [📐] | tanggal: 2026-12-11
  menunjukkan : forklift pelabuhan counterweight melengkung, tiang mast 2-stage teleskopik + rantai angkat + 2 silinder tilt, kereta garpu & sandaran beban, garpu baja + palet karung biji 50 kg / jumbo bag 1 t, pelindung atap OHG & lampu strobo — tanpa foto sudut kamera (❓ perlu foto lapangan)
  arah depan  : +X = arah garpu & mast menghadap (selaras T & WL); -X = counterweight belakang; origin (0,0,0) di tengah wheelbase pada y = 0 [👤/📐]
  ukuran      :
    - Kelas 5 Ton (default, H5.0FT / 8FD50N): panjang ke muka garpu 3,28 m, garpu 1,22 m (total 4,50 m), wheelbase 2,15 m, lebar 1,48 m, tinggi OHG 2,30 m, mast turun 2,45 m, angkat maks 4,50 m [📐]
    - Kelas 3 Ton (kompak, 8FD30): panjang ke muka garpu 2,70 m, garpu 1,07 m (total 3,77 m), wheelbase 1,70 m, lebar 1,24 m, tinggi OHG 2,14 m, mast turun 2,18 m, angkat maks 4,00 m [📐]
    - Kelas 7 Ton (apron, 8FD70 / H7.0FT): panjang ke muka garpu 3,60 m, garpu 1,52 m (total 5,12 m), wheelbase 2,30 m, lebar 1,96 m (ban depan ganda), tinggi OHG 2,48 m, mast turun 2,70 m, angkat maks 5,00 m [📐]
    - Ban 5 Ton: depan 300-15 (Ø 0,84 m × 0,30 m), belakang 7.00-12 (Ø 0,67 m × 0,19 m); kemudi belakang ±75° [📐]
    - Sudut tilt mast: -6° maju s.d. +10° mundur [📐]
    - Muatan palet: palet kayu 1,20 × 1,00 × 0,15 m dengan tumpukan karung biji 50 kg atau jumbo bag FIBC 1 t (0,95 × 0,95 × 1,15 m) [📐]
  massa utama :
    1. Sasis & counterweight melengkung berat di ekor -X dengan kisi radiator & pin tarik [📐]
    2. Roda pneumatik industri asimetris (depan besar penggerak, belakang lebih kecil berbelok ±75°) [📐]
    3. Rangka pelindung atap OHG 4 pilar miring + jok, setir, tuas hidrolik, lampu kerja & strobo kuning [📐]
    4. Tiang mast 2-stage teleskopik (outer + inner mast) + 2 silinder angkat + rantai leaf chain + 2 silinder tilt [📐]
    5. Kereta garpu, sandaran beban (load backrest), sepasang garpu baja L-section, & palet karung/jumbo bag [📐]
  proporsi    : mast tegak dominan di depan gardan depan, counterweight tebal membulat di belakang gardan belakang, OHG memayungi tengah sasis, ban depan lebih besar dari ban belakang [📐]
  palet       : kuning Hyster #e5a916 (opsi oranye Toyota #df5a1e / merah #c43228), mast/OHG/garpu abu-hitam #25292e, batang hidrolik krom #d6dce2, ban #1c1e20, palet kayu #b8935c, karung krem #ece7da, strobo #ffaa00 [📐/❓]
  fitur wajib :
    - [ ] Tiang mast 2-stage teleskopik naik-turun sinkron dengan kereta garpu & rantai angkat [📐]
    - [ ] 2 silinder tilt memanjang-memendek sinkron saat mastTilt -6°..+10° [📐]
    - [ ] Kemudi roda belakang ±75° tanpa ban menembus counterweight/sasis [📐]
    - [ ] Sepasang garpu baja + load backrest + palet karung 50 kg / jumbo bag 1 t duduk rapi [📐]
    - [ ] OHG 4 pilar berkisi atap + lampu kerja LED & strobo kuning [📐]
  diambil     : spesifikasi Toyota 8FD30/8FD50N/8FD70N & Hyster H5.0FT/H7.0FT (panjang, wheelbase, ban pneumatik, mast 2-stage, sudut tilt -6°/+10°, palet 1,20×1,00 m selaras BU) [📐]
  dipakai di  : spek/forklift.md
  belum jelas : warna armada pelabuhan target & apakah kabin tertutup kaca perlu dijadikan default — ditandai ❓
```
