# Kartu Referensi: `V` Conveyor Tertutup (`REF-015`)

> Dipakai di `spek/enclosed-conveyor.md`. Indeks utama ada di `referensi/katalog.md`.

```text
REF-015  enclosed-grain-conveyor-belt-aircushion-and-drag-chain
  jenis       : datasheet pabrikan AGI Hi Roller (48" Model) & Bruks Siwertell (Air-Cushion Belt / The Belt Conveyor) + Bühler RFKG / AGI Tramco Model G (Enclosed Chain Conveyor) + standar NFPA 68 / ATEX Explosion Venting [📐] | tanggal: 2026-12-09
  menunjukkan : penampang selubung tertutup kedap debu & hujan, rangka galeri truss modular 6–12 m + kaki menara penyangga (trestle bents), jalur inspeksi samping (catwalk) berpagar, unit motor+gearbox kepala berpelindung, stasiun pengencang ulir ekor (screw take-up), corong terima & corong buang ber-rok karet, serta panel pelepas ledakan debu bertudung pengarah
  arah depan  : +X arah aliran muatan (ekor masuk -X → kepala buang +X, selaras panjang dermaga D & jalur H Eco-Hopper), -X stasiun ekor, -Z jalur inspeksi sisi darat, +Z sisi penggerak/pintu inspeksi, +Y atas, y = 0 lantai dermaga/tanah [👤/❓]
  ukuran      :
    - Varian 1 — Sabuk Tertutup / Air-Cushion Belt (acuan AGI Hi Roller 48" & Bruks Siwertell 1.000–1.500 TPH) [📐]:
      * Lebar sabuk nominal: 1.200 mm (48 in); lebar selubung luar: ~1,36 m (53,5 in); tinggi selubung luar: ~0,75–0,95 m
      * Kecepatan sabuk: 2,0–5,0 m/s; diameter puli kepala: ~0,65 m dengan bantalan luar (external pillow block bearings)
      * Panjang modul rangka truss standar: 6,0 m & 12,2 m (40 ft); bentang bebas (free-span) standar: 12–30 m
    - Varian 2 — Rantai Tertutup / Drag Chain (acuan Bühler RFKG & AGI Tramco Model G 600–1.200 TPH) [📐]:
      * Lebar selubung luar: ~0,92–1,00 m; tinggi selubung luar: ~0,64–0,74 m; sambungan flens baut tiap 2,0 m
      * Kecepatan rantai lembut: 0,4–0,8 m/s (biji pecah < 0,5%); kemiringan standar maks 15°
    - Jalur inspeksi & keselamatan (standar pelabuhan & NFPA 68 / ATEX) [📐]:
      * Lebar catwalk servis: 0,75 m (rentang 0,5–0,8 m); tinggi pagar pengaman: 1,10 m
      * Panel pelepas ledakan (explosion vent): ~0,55 × 0,75 m berbingkai baut + tudung pengarah miring (deflector cowl)
      * Ruang bebas bawah galeri tinggi (melintasi jalur truk T 3,45 m): ≥ 5,0 m bersih di bawah balok rangka [📐/❓]
      * Tinggi ujung corong masuk (feedIn) mode dermaga/tanjakan: y = 1,20 m (tepat menyambung dischargeChute H Eco-Hopper) [👤/❓]
  massa utama :
    1. Tapak pondasi beton + kaki penyangga baja H-beam (stanchion rendah pada mode datar dermaga, atau trestle bents bersilang X pada mode tanjakan/galeri) [📐]
    2. Rangka galeri baja Warren truss (balok tepi, diagonal, gussetPlate, & balok melintang bawah) [📐]
    3. Selubung tertutup kedap debu & hujan ber-flens segmen (tudung trapesium/lengkung pada belt + kipas blower air-cushion; bak kotak ber-flens pada chain) + mekanisme sabuk/flight & biji di dalam + pintu inspeksi berengsel [📐]
    4. Stasiun ekor (rumah puli ekor, corong masuk ber-rok karet, pengencang ulir screw take-up) & stasiun kepala (tudung puli kepala, motor+gearbox+pelindung rantai kuning, corong buang bawah ber-gerbang, panel pelepas ledakan atas) [📐]
    5. Jalur inspeksi catwalk kisi baja (M.grating) berpagar pengaman + tangga akses vertikal berkurung (createLadder) & tali sakelar darurat (pull-cord) [📐]
  proporsi    : panjang modul kelipatan 6 m (12–30 m); penampang selubung lebar ~1,36 m (belt) / ~0,92 m (chain); tinggi struktur: 1,4 m (apron rendah) s.d. 7,6 m (galeri tinggi 6,0 m) [📐/❓]
  palet       : selubung baja galvanis/cat abu industri (#8b939c) / biru (#245c94) / kuning (#d49e15), rangka truss & tiang baja gelap (#34373b), panel baja terang/bantalan/baut (#b9bec4), karet seal & sabuk (#1a1b1e), aksen keselamatan pagar & pelindung drive (#f2b705), tali darurat merah (#c93428), beton pondasi (#9ca0a4), biji gandum/jagung (#d4a84f / #e2b63b) [📐/❓]
  fitur wajib :
    - [ ] Selubung tertutup kedap cuaca (tudung miring/melengkung agar air hujan turun) dengan sambungan flens baut berkala & tanpa celah [📐]
    - [ ] Panel pelepas ledakan debu (explosion vent) + tudung pengarah di atas selubung & sakelar tali darurat sepanjang sisi [📐]
    - [ ] Bantalan poros luar (external pillow block bearings), stasiun pengencang ulir ekor (screw take-up), serta motor + gearbox + pelindung penggerak kuning di kepala [📐]
    - [ ] Pintu inspeksi berengsel bisa dibuka untuk memperlihatkan sabuk/pelat rantai (flight) & aliran biji curah yang bergerak di dalamnya [📐/👤]
    - [ ] Kaki penopang H-beam + pengaku silang (R-MATE-01/02) menapak tepat y = 0; catwalk kisi baja berpagar & tangga akses tersambung rapat (celah ≤ 8 cm) [📐]
    - [ ] Socket feedIn tepat di y = 1,20 m (mode apron & inclined) agar langsung tersambung ke H Eco-Hopper mode conveyor [👤]
  diambil     : memadukan profil modular Hi Roller / Bruks (varian Sabuk Tertutup / Air-Cushion) dan Bühler RFKG / Tramco (varian Rantai Tertutup), lengkap dengan 3 konfigurasi terminal (apron datar, tanjakan 15°, dan galeri tinggi lintas truk) agar siap dirakit di seluruh Zona 2–4 model-domain.md [📐/👤]
  belum jelas : sisi pemasangan catwalk (-Z darat vs +Z depan kamera) dan posisi motor penggerak (+Z vs -Z) untuk kemudahan QC di Viewer [❓]
```
