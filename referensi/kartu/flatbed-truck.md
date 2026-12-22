# Kartu Referensi: `FT` Truk Flatbed & Palet Karung Curah (`REF-034`)

> Dipakai di `spek/flatbed-truck.md`. Indeks utama ada di `referensi/katalog.md` (akan didaftarkan saat aset dibangun).
> Disusun dari datasheet **Hino 500 Ranger FL 260 JW / Isuzu Giga FVM** (6×4 flatbed `9,5 m`) & **Semi-Trailer Flatbed 40 ft** (`13,6 m`) (`📐`). Belum ada foto lapangan dari user.

```text
REF-034  flatbed-truck-hino-500-isuzu-giga-semi-trailer-pallet-cargo
  jenis       : datasheet pabrikan Hino 500 Ranger FL 260 JW / Isuzu Giga FVM (rigid 6×4 flatbed) & standar semi-trailer flatbed ISO 40 ft [📐] | tanggal: 2026-12-11
  menunjukkan : truk flatbed kabin COE modern, sasis tangga dengan tangki solar & kotak perkakas, dek kayu/baja datar dengan headboard pelindung, side rail lipat, twistlock sudut, dan tumpukan palet karung 50 kg / jumbo bag 1 t diikat tie-down strap — tanpa foto sudut kamera (❓ perlu foto lapangan)
  arah depan  : +X = arah kabin menghadap (selaras T Bulk Truck & WL); -X = belakang dek; origin (0,0,0) di tengah panjang kendaraan pada y = 0 [👤/📐]
  ukuran      :
    - Rigid 6×4 (default, Hino 500 FL / Giga FVM): panjang total 9,50 m, lebar 2,50 m, tinggi kabin 2,95 m, dek 7,20 × 2,48 m, tinggi dek 1,25 m, 10 ban 11R22.5 (Ø 1,05 m), maks 12 palet / 12 jumbo bag [📐]
    - Semi-Trailer 40 ft (traktor 6×4 + trailer tridem): panjang total 16,50 m, lebar 2,50 m, tinggi kabin 3,15 m, dek 13,60 × 2,48 m, tinggi dek 1,35 m, 22 ban 11R22.5, maks 22 palet / 20 jumbo bag + 8 twistlock [📐]
    - Rigid 4×2 ringan (CDD): panjang total 7,50 m, lebar 2,30 m, tinggi kabin 2,65 m, dek 5,40 × 2,28 m, tinggi dek 1,10 m, 6 ban 9.00R20 (Ø 0,98 m), maks 8 palet / 8 jumbo bag [📐]
    - Muatan palet: palet kayu 1,20 × 1,00 × 0,15 m berisi tumpukan karung 50 kg atau jumbo bag FIBC 1 t (0,95 × 0,95 × 1,15 m, selaras BU) [📐]
  massa utama :
    1. Kabin COE modern (±22% panjang rigid) berkaca lebar, gril horizontal, spion tanduk, visor & strobo atap [📐]
    2. Sasis tangga baja + 6/10/22 roda + tangki solar, tangki rem, kotak perkakas & pelindung samping [📐]
    3. Dek datar papan kayu berbingkai baja + headboard pelindung kabin + side rail lipat (0..170°) + twistlock sudut [📐]
    4. Barisan rapi palet karung 50 kg / jumbo bag 1 t (cargoLoad 0..1) diikat ratchet tie-down strap kuning-oranye [📐]
  proporsi    : kabin tegak kompak di depan, dek panjang datar mendominasi ±75% panjang total, muatan palet tersusun 2 kolom sejajar di bawah puncak headboard [📐]
  palet       : hijau Hino #2e7d32 (opsi putih #e8ecef / biru #1f5fa8), sasis & rangka dek #262a2f, papan kayu dek #7c6348, palet kayu #b8935c, karung krem #ece7da, tie-down strap & twistlock #f29f05, ban #1c1e20 [📐/❓]
  fitur wajib :
    - [ ] Dek datar papan kayu berbingkai baja + headboard berkisi + twistlock sudut [📐]
    - [ ] Side rail lipat kiri-kanan (0..170°) tanpa menembus roda atau tangki solar saat terbuka [📐]
    - [ ] Muatan palet karung 50 kg / jumbo bag 1 t progresif (cargoLoad 0..1) lengkap dengan tie-down strap [📐]
    - [ ] Seluruh ban menapak tepat di y = 0; artikulasi fifth wheel ±45° aman pada preset Semi-Trailer [📐]
    - [ ] Kabin COE berkusen kaca gelap, gril depan, spion tanduk & lampu belakang/reflektor [📐]
  diambil     : spesifikasi Hino 500 FL 260 JW / Isuzu Giga FVM & semi-trailer flatbed ISO 40 ft (panjang, lebar 2,50 m, tinggi dek 1,25–1,35 m, ban 11R22.5, palet 1,20×1,00 m selaras BU & FL) [📐]
  dipakai di  : spek/flatbed-truck.md
  belum jelas : warna armada target dan apakah perlu opsi penutup terpal — ditandai ❓
```


### Interior kabin, 23 Desember 2026 (§208)
👤 Revisi interior T dan FT. ❓ Posisi kursi, setir, panel instrumen dan pedal disesuaikan terhadap ambang kaca dan lengkung roda setiap kabin. Ukuran interior adalah perkiraan desain.
