# Kartu Referensi: `GH` Gerbang Terminal, Pos & Pagar Modular (`REF-029`)

> Dipakai di `spek/gatehouse.md`. Indeks utama ada di `referensi/katalog.md` (akan didaftarkan saat aset dibangun).
> Disusun dari standar gerbang truk pelabuhan & kawasan industri **ISPS Code** (2 lajur kendaraan berat, pulau tengah pos sekuriti, kanopi portal tinggi, palang otomatis, serta pagar pengaman perimeter `≥ 2,4 m` + lengan Y kawat duri `📐`). Belum ada foto lapangan dari user.

```text
REF-029  port-terminal-gatehouse-2lane-and-isps-modular-fence
  jenis       : standar gerbang masuk terminal pelabuhan 2 lajur & pagar perimeter keamanan ISPS Code [📐] | tanggal: 2026-12-10
  menunjukkan : 2 lajur truk dipisah pulau tengah pos sekuriti, kanopi portal tinggi 5,2 m berfasia papan nama, 2 palang otomatis + lampu lajur + terminal kartu sopir + CCTV, dan pagar modular BRC/baja + kawat duri Y — tanpa foto sudut kamera (❓ perlu foto lapangan)
  arah depan  : +X = arah lintasan gerbang (lajur masuk -Z ke +X, lajur keluar +Z ke -X); +Z/-Z = lebar gerbang & arah sambung pagar perimeter; origin (0,0,0) di pusat pulau tengah pada y = 0 [👤]
  ukuran      :
    - Lebar per lajur truk: 4,20 m × 2 lajur (truk T 2,50 m + ruang spion & manuver 0,85 m/sisi) [📐]
    - Pulau tengah (center island): 9,00 × 2,60 × 0,18 m berujung membulat + 4 bollard pelindung [📐]
    - Pos sekuriti: 4,80 × 2,20 × 2,65 m di atas pulau tengah, jendela loket kiri-kanan [❓]
    - Kanopi portal gerbang: bentang 12,40 m (Z) × panjang 5,60 m (X), tinggi bebas 5,20 m, puncak fasia 6,40 m (tebal fasia 1,20 m) [📐]
    - Palang otomatis (barrier gate): lengan aluminium belang merah-putih 4,00 m (×2), buka 0..88° [📐]
    - Terminal kartu/interkom sopir: tinggi 2,20 m (setara jendela kabin truk T) [📐]
    - Pagar perimeter modular ISPS: modul panjang 3,00 m, tanggul beton 0,25 m, tinggi kisi baja 2,40 m + lengan Y kawat duri 0,50 m (total 2,90 m) [📐]
  massa utama :
    1. Pulau tengah beton 0,18 m + 4 bollard + kabin pos sekuriti berkaca 4 sisi [📐/❓]
    2. Kanopi portal baja bentang 12,40 m berfasia papan nama terminal & rambu MAKS 5,0 m [📐]
    3. 2 palang otomatis belang merah-putih + lampu lalu lintas + terminal sopir + kamera ANPR/CCTV [📐]
    4. Segmen pagar perimeter modular tinggi 2,90 m ber-kawat duri Y (bisa mode gerbang+pagar atau pagar saja) [📐]
  proporsi    : kanopi lebar & tinggi (12,4 × 6,4 m) mendominasi siluet gerbang; pos sekuriti terselip rapi di bawahnya pada pulau tengah; pagar modular memanjang tipis di kanan-kiri [📐]
  palet       : panel putih #e6e8eb, fasia biru maritim #1e4d7b (opsi abu/kuning), tiang & kusen #2f353b, motor palang oranye #d96b1c, belang merah-putih, pagar galvanis #78828c, aspal #3a3d42 [📐/❓]
  fitur wajib :
    - [ ] 2 lajur truk lebar bersih >= 4,20 m & tinggi bebas kanopi >= 5,20 m (lega truk T) [📐]
    - [ ] Pos sekuriti berkaca loket di kedua sisi di atas pulau tengah 0,18 m [📐]
    - [ ] 2 palang otomatis (0..88°) terbuka tegak tanpa menabrak fasia kanopi [📐]
    - [ ] Pagar perimeter modular 3,00 m/segmen tinggi 2,40 m + kawat duri Y (mode gerbang & mode pagar murni) [📐]
    - [ ] Lampu lajur merah/hijau, terminal kartu sopir 2,2 m, dan kamera CCTV [📐]
  diambil     : standar keamanan fasilitas pelabuhan ISPS Code (pagar >= 2,4 m + top guard kawat duri, kontrol akses 2 lajur terpisah, headroom truk >= 5,0 m) [📐]
  dipakai di  : spek/gatehouse.md
  belum jelas : teks papan nama terminal pilihan user, warna identitas operator, dan preferensi pagar kisi baja vs beton pracetak — ditandai ❓
```
