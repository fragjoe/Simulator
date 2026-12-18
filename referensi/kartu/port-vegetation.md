# Kartu Referensi: `TR` Tumbuhan Jalan & Kantor Pelabuhan (`REF-043`)

> Dipakai di `spek/port-vegetation.md`. Indeks utama ada di `referensi/katalog.md`.
> Disusun dari proporsi lanskap jalan akses & perkantoran tropis (tanpa vegetasi pantai/laut sesuai arahan user). Belum ada foto lapangan dari user.

```text
REF-043  port-road-office-landscaping-vegetation-6-species
  jenis       : 6 jenis tumbuhan lanskap jalan akses, median, parkir, gerbang (GH) & kantor pelabuhan (OB/CB) [📐/👤/❓] | tanggal: 2026-12-17
  menunjukkan : siluet kontras 6 spesies — Ketapang Kencana bertingkat, Palem Raja ber-crownshaft, Glodokan Tiang kolom menjuntai, Tabebuya berbunga kuning/pink, Trembesi payung lebar berbanir akar, serta Semak pangkas/Pucuk Merah dalam 4 tipe alas tanam (Tanah/Pot Beton Kotak/Ring Beton Trotoar/Bak Taman)
  arah depan  : radial (+Y atas, alas menapak tepat di y = 0); pada varian Bak Taman sumbu panjang sepanjang X [👤]
  ukuran      :
    - Ketapang Kencana (Terminalia mantaly): tinggi 5–11 m, 3–5 tingkat tajuk horizontal [📐/❓]
    - Palem Raja (Roystonea regia): tinggi 6–12 m, batang menggembung lembut, leher hijau (crownshaft) ~16% tinggi, 12–22 pelepah melengkung [📐/❓]
    - Glodokan Tiang (Polyalthia longifolia): tinggi 5–12 m, kolom ramping berdaun menjuntai rapat [📐/❓]
    - Tabebuya (Handroanthus): tinggi 5–10 m, percabangan vas terbuka, opsi mekar kuning/pink [📐/❓]
    - Trembesi Parkir (Samanea saman): tinggi 7–13 m, 5 banir akar pangkal, tajuk payung lebar > tinggi [📐/❓]
    - Semak & Pot Kantor (Syzygium / perdu pangkas): tinggi 0,6–2,8 m, 1 rumpun (pot/ring/tanah) atau 3 rumpun berjajar (Bak Taman) [📐/❓]
  massa utama :
    1. Alas/planter beton atau gundukan tanah statis di y = 0 [👤/❓]
    2. Pangkal batang/akar statis menancap ke tanah/planter [📐]
    3. Batang utama, cabang bertingkat/menyebar/pelepah 3D, dan tajuk organik berlapis dalam grup berayun (windSway) [📐/❓]
  palet       : kulit kayu beralur #645446 / #52453a, batang palem abu bergelang #9c958b, crownshaft #4b7f3e, 5 nuansa daun/bunga (Hijau Segar, Hijau Tua, Bunga Kuning #e0bc34, Bunga Pink #da8aa9, Pucuk Merah #ba4a2f), beton planter #b8bec2/#9ea5aa, tanah #47392d [📐/❓]
  fitur wajib :
    - [ ] 6 spesies berbeda siluet nyata, bukan satu bentuk yang diubah skala [👤]
    - [ ] Seluruh parameter interaktif (species, height, canopySpread, trunkLean, leafDensity, foliageTone, baseType, seed) deterministik [👤]
    - [ ] Goyangan angin lembut (windSway & windDir) tanpa menggeser alas minY = 0 [📐]
  diambil     : fokus khusus lanskap jalan & gedung kantor (bukan vegetasi pesisir/laut) [👤]
  dipakai di  : spek/port-vegetation.md
  belum jelas : penempatan massal (instancing) di Dunia Terminal Curah Kering menunggu QC visual user atas 6 spesies
```
