# Kartu Referensi: `T` Truk Curah Biji-Bijian (`REF-014`)

> Dipakai di `spek/bulk-truck.md`. Indeks utama ada di `referensi/katalog.md`.

```text
REF-014  bulk-grain-truck-tipper-6x4-and-hopper-trailer-portacaba
  jenis       : datasheet pabrikan Hino 500 FM 260 JD / Volvo FMX 6×4 Tipper & Timpte Super Hopper / Wilson Pacesetter 40 ft Grain Hopper Trailer [📐] + adaptasi mekanik bak/silinder/tailgate Dump Truck (site-shared/machines.js) & inspirasi kabin RedCabTractor (port-shared/vehicles/tractors.js) milik user di Portacaba [👤] | tanggal: 2026-12-08
  menunjukkan : dimensi jalan raya standar (lebar 2,50 m, tinggi 3,35–3,45 m — lega masuk kolong H Eco-Hopper 4,50 m), konfigurasi 10 roda (tipper 6×4) & 18 roda (tractor + hopper trailer), mekanisme bak jungkit 48° + tailgate + silinder 4 tingkat, terpal gulung anti-hujan (roll-over tarp), serta 2 corong bongkar bawah (twin bottom hoppers)
  arah depan  : +X depan (hidung truk maju, selaras arah lintasan truk underBay pada H Eco-Hopper & model-domain.md), -X belakang, +Z kanan, -Z kiri, +Y atas, y = 0 permukaan lantai dermaga [👤]
  ukuran      :
    - Varian 1 — Truk Bak Curah Berterpal 6×4 / 10 Roda (acuan Hino 500 FM 260 JD / Volvo FMX 6×4) [📐]:
      * Panjang total: 9,00 m (8,99–9,00 m); lebar bodi: 2,50 m (2,49–2,50 m); tinggi total: 3,35 m (3,30–3,37 m)
      * Jarak sumbu roda (wheelbase): depan-tengah 3,81 m + tandem belakang 1,30 m; ban jalan raya 11.00R20 (R = 0,54 m, lebar 0,29 m)
      * Bak curah berongga: P 5,80 m × L 2,46 m × T 1,55 m (~22 m³), sudut jungkit maks 48°, silinder hidrolik teleskopik 4 tingkat
    - Varian 2 — Truk Hopper Biji Tertutup 18 Roda (acuan Tractor 6×4 + Timpte/Wilson 40 ft Grain Hopper Trailer) [📐]:
      * Panjang total rangkaian: 16,50 m (traktor 6,8 m + trailer 12,20 m / 40 ft di atas fifth wheel, muat di jembatan timbang 18–24 m)
      * Lebar bodi: 2,50 m; tinggi total: 3,45 m (11 ft 4 in — lega +1,05 m di bawah kolong H Eco-Hopper 4,50 m)
      * 2 corong bawah (twin hoppers) sudut lereng ~38°, ruang kolong bawah corong (ground clearance) 0,68 m (25–28 in), pintu geser bawah + engkol
      * Atap terpal gulung (roll tarp) berbusur baja + opsional palka isi atas untuk belalai Eco-Hopper
  massa utama :
    1. Kabin depan cab-over realistis (kaca depan & samping berkusen, gril bilah, bumper ber-lampu, spion ganda, sun visor, tangga naik pintu, tangki BBM, knalpot tegak) [📐/👤]
    2. Sasis baja C/I-beam ganda + 10 roda (tipper) atau 18 roda (hopper trailer) berban lathe ganda belakang & ban depan belok [📐/👤]
    3. Varian 1: Bak curah berongga berusuk + kanopi pelindung kabin + pintu belakang berengsel atas + silinder jungkit 4 tingkat + terpal gulung anti-hujan + muatan biji curah R-BULK-01 [📐/👤]
    4. Varian 2: Trailer hopper berdinding tinggi rata berusuk aluminium/baja + 2 corong bawah ber-pintu geser + kaki penyangga (landing gear) 2 fase + tangga belakang + terpal gulung + sendi belok fifth-wheel [📐]
  proporsi    : Tipper: ~28% kabin depan, ~72% bak curah & sasis belakang; Hopper Trailer: ~30% kepala traktor, ~70% trailer hopper ganda [📐]
  palet       : kabin putih industri (#e8eaee) / hijau Hino (#2e7d47) / merah-oranye (#c94128) / biru (#1f5fa8), bak curah baja/kuning-abu (#d49e15 / #7c858e / #d8dde3 aluminium hopper), sasis baja gelap (#2c3036), terpal anti-hujan abu tua/biru tua (#2b333d), ban karet (#1a1b1e), biji gandum/jagung (#d4a84f / #e2b63b) [📐/❓]
  fitur wajib :
    - [ ] Skala jalan raya asli: lebar 2,50 m, tinggi ≤ 3,45 m (lega masuk kolong H Eco-Hopper 4,50 m & muat di W Jembatan Timbang) [📐]
    - [ ] Ban profil lathe nyata (10 roda tipper / 18 roda hopper trailer) dalam InstancedMesh + uji belok ban depan ±35° bebas sasis (R-COLL-03) [📐/👤]
    - [ ] Varian 1: bak berongga + pintu belakang menggantung tegak saat jungkit + silinder hidrolik 4 tingkat bersarang eksak (R-KIN-02) + terpal gulung buka-tutup + muatan biji R-BULK-01 & aliran tuang [📐/👤]
    - [ ] Varian 2: sendi belok fifth-wheel + 2 corong bawah ber-pintu geser + aliran tuang bawah + terpal gulung atas + landing gear 2 fase + tangga belakang [📐]
  diambil     : adaptasi mekanik bak berongga, tailgate, & silinder 4 tingkat dari Portacaba site-shared/machines.js sambil memperbaiki skala dari 3,5 m (toy) ke 2,5 m (nyata) dan menambah ban ganda, terpal anti-hujan, serta varian grain hopper trailer [👤/📐]
  belum jelas : detail bagian bawah mesin/gardan (disederhanakan dengan balok gardan, tangki BBM, tangki udara rem, & kotak aki agar hemat segitiga ❓)
```


### Interior kabin, 23 Desember 2026 (§208)
👤 Revisi interior T dan FT. ❓ Posisi kursi, setir, panel instrumen dan pedal disesuaikan terhadap ambang kaca dan lengkung roda setiap kabin. Ukuran interior adalah perkiraan desain.
👤 Perbaikan khusus `hopperBowl_2`. ❓ Ketebalan proyeksi dinding 12 mm ke dalam agar dimensi luar tetap.

## Varian kerja Studio (§212)

👤 [Rencana armada](../../pengetahuan/domain/rencana-armada.md). Silo pneumatik, lantai bergerak, trailer jungkit, bak tinggi berterpal, truk pakan ulir dan bak besi tua. 📐 Sasis mengikuti FT dan pilihan mengikuti [katalog](../../src/assets/kendaraan/work-trucks/catalog.js). ❓ Bentuk tambahan, ukuran, jangkauan dan waktu animasi merupakan perkiraan visual.

## §213 · Truk kerja curah Indonesia

👤 Joe meminta koreksi untuk versi Indonesia. 📐 [WGS Hi-Blow](https://wgsindo.co.id/blogisi/blogs3id.php) memberi acuan fungsi pemindahan semen dengan udara. [PATRIA XPRO](https://www.triatra.co.id/coal-mining) memberi contoh trailer jungkit samping. Trailer jungkit belakang dipertahankan terpisah.

❓ Panjang trailer, sudut jungkit, jumlah kompartemen, penggerak ulir, aliran visual, tekanan pada dial, ikatan terpal dan bilah lantai bersifat ilustratif. Acuan semen tidak memvalidasi penggunaan untuk pangan. Belum ada acuan dimensi lokal yang cukup spesifik untuk lantai bergerak dan truk pakan ulir.
