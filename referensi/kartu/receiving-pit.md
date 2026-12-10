# Kartu Referensi: `RP` Pit Terima Truk Curah (`REF-026`)

> Dipakai di `spek/receiving-pit.md`. Indeks utama ada di `referensi/katalog.md` (akan didaftarkan saat aset dibangun).
> Disusun dari standar teknik *drive-over grain receiving pit* komersial (GSI / Sukup / Brock / Westeel `📐`) serta keselarasan dengan `T` Truk Curah (`16,5 m` / `9,0 m`), `E` Bucket Elevator (`bootIn = 1,20 m`), dan `V` Conveyor Tertutup (`feedIn = 1,20 m`). Belum ada foto lapangan dari user.

```text
REF-026  drive-over-grain-receiving-pit-and-canopy-commercial-standard
  jenis       : standar teknik drive-over grain receiving pit (GSI / Sukup / Brock) + konveyor penarik drag/belt miring & kanopi anti-hujan [📐] | tanggal: 2026-12-10
  menunjukkan : kisi baja heavy-duty rata jalan, corong bunker miring bawah tanah, sirip baffle anti-debu, konveyor penarik keluar 18° ke sisi silo, dan kanopi drive-through portal H-beam — tanpa foto sudut kamera (❓ perlu foto lapangan)
  arah depan  : +X = arah truk melaju melintasi pit (selaras T & W); -Z = arah keluar konveyor menuju silo/elevator (selaras model-domain.md); y = 0 di permukaan apron [👤]
  ukuran      :
    - Panjang pelat apron beton: 18,00 m standar (muat trailer hopper 16,5 m); 12,00 m ringkas (truk bak 6×4 9,0 m) [📐]
    - Lebar jalur bersih: 4,40 m (truk T 2,50 m + ruang aman 0,95 m per sisi) [📐]
    - Kisi lubang terima (drive-over grate): 8,40 × 3,00 m (standar 2 corong trailer); 4,20 × 3,00 m (ringkas); 10,00 × 3,00 m (besar) [📐]
    - Kedalaman corong bunker: 2,20–3,20 m (default 2,80 m), sudut dinding 48° agar gandum/jagung kering meluncur lancar [📐]
    - Beban gandar kisi: 20–25 t per gandar (balok I melintang tiap 1,20 m + bilah kisi celah 8–10 cm) [📐]
    - Konveyor penarik (under-pit takeaway): miring 18° ke -Z, ujung keluar tepat y = 1,20 m (selaras E.bootIn & V.feedIn) [📐]
    - Kanopi anti-hujan (opsional): bentang 6,20 m, tinggi bebas lintasan 5,40 m, puncak atap pelana 15° di y = 6,40 m [📐]
  massa utama :
    1. Pelat apron beton berlubang fisik dengan pemandu roda rendah & kisi baja berat rata jalan [📐]
    2. Corong bunker bawah tanah gelap miring 48° + sirip baffle anti-debu di bawah kisi [📐]
    3. Konveyor penarik tertutup naik miring 18° ke sisi -Z lengkap dengan penopang & motor [📐]
    4. Kanopi portal H-beam 5 bentang ber-atap pelana, tirai strip PVC, dan kap aspirasi debu [📐/❓]
  proporsi    : kisi sangat datar & menyatu jalan, bunker menjorok ke bawah y < 0; kanopi 16–18 m × 6,2 m × 6,4 m memberi siluet lorong drive-through [📐]
  palet       : beton apron #b5b2aa, kisi baja gelap #383e45, rongga bunker #1c2024, selubung kanopi & konveyor abu baja #8b939c (selaras V/E/X), rangka #3f464e, bollard & garis kuning keselamatan #e2b21c [📐/❓]
  fitur wajib :
    - [ ] Bukaan kisi berongga fisik (rongga gelap & dinding bunker miring terlihat dari atas) [📐]
    - [ ] Permukaan kisi rata y = 0 tanpa undakan untuk ban truk T [📐]
    - [ ] Sirip baffle anti-debu bergerak buka-tutup di bawah kisi [📐]
    - [ ] Elevasi keluar konveyor penarik tepat y = 1,20 m [📐]
    - [ ] Kanopi anti-hujan (opsional) dengan tinggi bebas >= 5,40 m & kap aspirasi debu [📐]
  diambil     : standar sudut bunker curah kering >= 45°, celah bilah kisi 8–10 cm tahan gandar 20 t, keselarasan socket truck_lane / grain_intake / conveyor_link [📐]
  dipakai di  : spek/receiving-pit.md
  belum jelas : apakah di terminal target pit bertipe kanopi penuh tinggi untuk truk jungkit (7,5 m) atau khusus trailer hopper (5,4 m), serta sisi keluar konveyor (-Z vs +Z) — ditandai ❓
```
