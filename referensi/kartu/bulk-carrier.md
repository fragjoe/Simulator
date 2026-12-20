# Kartu Referensi: `K` Kapal Curah (`REF-003`–`REF-008`, `REF-011`)

> Dipakai di `spek/bulk-carrier.md` & `src/assets/kapal/bulk-carrier/`. Indeks utama ada di `referensi/katalog.md`.

```text
REF-003  bulk-carrier-kamsarmax-ultramax-handysize-specs
  jenis       : datasheet kapal & standar galangan (Tsuneishi 82k Kamsarmax, Baltic Exchange 63k Ultramax & 38k Handysize, Bertling, Reederei Nord) | tanggal: 2026-12-08
  menunjukkan : dimensi utama (LOA, beam, depth, draft penuh & ballast, air draft), jumlah & ukuran palka, tinggi coaming, dan jumlah lantai anjungan
  arah depan  : +X haluan (bow), -X buritan (stern), -Z kiri (port / sisi dermaga), +Z kanan (starboard / sisi laut), +Y atas, y = 0 muka air [👤 konvensi §60]
  ukuran      :
    - Kamsarmax / Panamax (~82.000 DWT, default): LOA 229,0 m, LBP 225,5 m, Beam 32,26 m, Depth 20,15 m (20,05–20,35 m), Draft penuh 14,50 m (desain 12,20 m), Draft ballast ~7,5 m (5,5–9,0 m), Air draft dari lunas 45–48 m, 7 palka (gearless), kapasitas biji ~98.000 m³ [📐]
    - Ukuran palka Kamsarmax: Palka #1 ~14,5×12,8 m; Palka #2,3,5,6,7 ~17,5×15,0 m; Palka #4 ~15,6×15,0 m; tinggi hatch coaming 1,25 m (1,00–1,35 m) [📐]
    - Ultramax / Supramax (~63.000 DWT): LOA 199,9 m, Beam 32,26 m, Depth ~18,50 m, Draft penuh 13,30 m, Draft ballast ~6,8 m, 5 palka, 4 crane dek 30 t, kapasitas biji ~77.000 m³ [📐]
    - Handysize (~38.000 DWT): LOA 180,0 m (175–190 m), Beam 28,40 m (27,8–30,0 m), Depth ~15,20 m, Draft penuh 10,40 m, Draft ballast ~5,5 m, 5 palka, 4 crane dek 30 t, kapasitas biji ~47.500 m³ [📐]
  massa utama :
    1. Lambung baja memanjang (parallel midbody rata untuk sandar, bulbous bow + forecastle di haluan, transom stern + baling-baling & kemudi di buritan) [📐]
    2. Deretan palka muatan ber-coaming tinggi (7 palka Panamax / 5 palka Supramax & Handysize) dengan dinding palka terbuka ke bawah & hopper tank miring [📐]
    3. Rumah anjungan (accommodation superstructure) 4–5 tingkat putih di buritan dengan sayap anjungan (bridge wings) melebar hampir selebar kapal + cerobong asap (funnel) + tiang radar [📐]
    4. (Khusus Supramax/Handysize) 4 pedestal & crane dek 30 t di sela antar-palka [📐]
  proporsi    : ~11% haluan & forecastle, ~73% zona palka tengah, ~16% rumah anjungan & buritan [❓ diturunkan dari tata letak umum kapal curah]
  palet       : lambung bawah air merah antifouling (#8c2d24), lambung atas biru tua (#1d3557) / hitam (#22262b) / hijau laut (#1f4e46), dek hijau-abu kapal (#4b6156), coaming & tutup palka merah bata/abu gelap (#7c3029 / #464c52), rumah anjungan putih (#eceff1), crane kuning-krem/putih (#e3b21b / #d9dde2) [📐/❓]
  fitur wajib :
    - [ ] Lambung punya bentuk nyata (haluan meruncing + bulbous bow, sisi tengah rata untuk fender, buritan menyempit + rudder & propeller) [📐]
    - [ ] Ruang palka benar-benar berongga ke bawah (bukan lukisan datar) berisi tumpukan biji dengan angle of repose ~27° yang bisa naik-turun [📐/👤]
    - [ ] Draft / sarat lambung bisa berubah antara kondisi kosong (ballast) dan penuh (loaded) terhadap muka air y = 0 [📐]
    - [ ] Rumah anjungan 5 tingkat + bridge wings melebar + cerobong + tiang radar + sekoci [📐]
    - [ ] Perlengkapan tambat haluan & buritan (chock/fairlead & bollard dek) sejajar posisi tali tambat dermaga [📐]
  diambil     : lebar 32,26 m pada Kamsarmax & Ultramax adalah batas historis kanal Panama; sisa lebar dek samping (8,63 m per sisi pada palka lebar 15 m) persis cukup untuk menyimpan panel tutup palka side-rolling selebar 7,5 m di kiri & kanan tanpa menjorok keluar lambung [📐]
  dipakai di  : spek/bulk-carrier.md
  belum jelas : profil garis air (lines plan) matematis eksak milik galangan tertentu (dibuat dengan kurva stasiun halus koefisien balok Cb ≈ 0,83–0,85 khas kapal curah ❓)
```

```text
REF-004  macgregor-hatch-covers-and-glb-deck-cranes
  jenis       : datasheet pabrikan (MacGregor side-rolling & folding hatch covers, MacGregor GLB electro-hydraulic bulk deck cranes) | tanggal: 2026-12-08
  menunjukkan : cara kerja, arah simpan, kecepatan buka-tutup palka (side-rolling vs folding) serta spesifikasi crane dek 30 t SWL
  arah depan  : mengikuti koordinat kapal (+X haluan, -Z kiri/port, +Z kanan/starboard) [👤]
  ukuran      :
    - Side-rolling hatch cover (Panamax/Kamsarmax): 2 panel per palka, meluncur melintang ke -Z dan +Z di atas rel trackway di kiri/kanan coaming; waktu buka/tutup ~2,5 menit (2–3 menit) [📐]
    - Folding hatch cover (Handysize/Supramax): pasangan panel berengsel (2+2 panel) yang melipat secara longitudinal (depan-belakang) berdiri tegak di ujung coaming; waktu buka/tutup 1,5–3 menit [📐]
    - MacGregor GLB deck crane: SWL 30 t (rentang 25–45 t), outreach/boom 24–28 m (maks 30–32 m), kecepatan putar (slew) 0,2–0,4 rpm (1,2–2,4°/detik), luffing 60–90 detik penuh, hoist 18–50 m/menit [📐]
  massa utama :
    1. Side-rolling: 2 panel baja datar berbingkai tepi + rel trackway kiri-kanan bertumpu di dek samping [📐]
    2. Folding: 2 pasang panel berengsel (panel luar + panel dalam) + lengan/silinder penggerak ujung [📐]
    3. Deck crane: rumah pedestal silinder + menara/kabin berputar + boom miring + sandaran boom (crane crutch) + kabel luffing/hoist [📐]
  proporsi    : tebal panel tutup palka ~0,55–0,70 m [❓]; tinggi pedestal crane ~7–8 m di atas dek utama agar aman di atas tutup palka folding yang berdiri tegak [❓]
  palet       : tutup palka merah oksida / abu tua (#7c3029 / #464c52), rel baja gelap (#34373b), badan crane putih/krem/kuning (#e3b21b / #dfe3e8), kabel gelap (#25282c) [❓]
  fitur wajib :
    - [ ] Side-rolling: panel terangkat sedikit lalu bergeser keluar di atas rel tanpa menjorok keluar sisi kapal dan tanpa tembus coaming [📐]
    - [ ] Folding: 2+2 panel melipat memakai kinematika engsel ganda (θ dan -2θ) sehingga melipat tegak di ujung coaming tanpa menembus palka tetangga atau crane [📐]
    - [ ] Deck crane: pedestal duduk kokoh di antara palka, bisa berputar (slew) & naik-turun boom (luff), kabel tetap tersambung ke puncak menara dan ujung boom [📐]
  diambil     : pada skenario hujan, lengan crane/unloader harus ditarik ke posisi aman terlebih dulu sebelum tutup palka menutup rapat [📐/👤]
  dipakai di  : spek/bulk-carrier.md
  belum jelas : detail bentuk pengunci cleat individual & pompa hidrolik kecil (disederhanakan menjadi blok pengunci & rel utama agar hemat segitiga ❓)
```

```text
REF-005  bulk-carrier-superstructure-by-class-and-bulkheads
  jenis       : referensi arsitektur perkapalan & kelas kapal curah (Handysize/Handymax/Supramax, Panamax/Kamsarmax, Post-Panamax, Capesize — dinding flat stiffened vs swedged, engine casing, bridge wings, pintu & tangga) | tanggal: 2026-12-08
  menunjukkan : perbedaan jumlah dek, profil dinding depan (flush vertical vs stepped), konstruksi dinding belakang/casing (swedged/corrugated), ukuran engine casing & scrubber, lebar bridge wings, jumlah provision crane, serta ruang bukaan pintu kedap cuaca vs tangga luar
  ukuran      :
    - Handysize (38k DWT, geared): 4 tingkat (3 akomodasi + anjungan), dinding depan flush vertical, engine casing ramping menyatu, 1 provision crane [📐]
    - Supramax (63k DWT, geared): 5 tingkat kompak, dinding depan minimal-step (lantai 1 maju, lantai 2–4 flush), engine casing kompak menyatu, 1 provision crane [📐]
    - Panamax / Kamsarmax (82k DWT, gearless): 6 tingkat ramping (5 akomodasi + anjungan), sudut muka depan terpotong miring (chamfered corners), lebar sayap anjungan tepat sejajar batas kunci <= 32,26 m + jendela pandang ke bawah (floor-level windows), engine casing 2 tingkat + boks scrubber/silencer + 2 provision crane terlipat dalam batas lebar [📐]
    - Post-Panamax / Capesize (85k–400k DWT, gearless, catatan pembanding): 6–8 tingkat berundak aerodinamis, separated engine casing, enclosed bridge wings 45–50+ m. (Catatan: desain Split/Dual Island hanya untuk kapal kontainer ultra besar, BUKAN kapal curah kering!) [📐]
  fitur wajib :
    - [ ] Dinding samping kabin memakai flat stiffened bulkhead; dinding belakang casing memakai swedged ribs vertikal; lantai 1 Handysize/Supramax punya penegar ombak depan lebih masif & badan inset [📐]
    - [ ] Pintu kedap cuaca (membuka ke luar, ambang ~12 cm) wajib memiliki ruang bebas >= 1,0–1,2 m dari jalur tangga luar & saluran ventilasi [📐]
    - [ ] Ramp sekoci free-fall bebas celah dari tepi belakang dek casing & lebar total Panamax <= beam [📐]
  dipakai di  : src/assets/kapal/bulk-carrier/superstructure.js, tools/qc/qc-bulk-carrier.mjs
```

```text
REF-006  bulk-carrier-midship-octagonal-cargo-hold-section
  jenis       : gambar referensi visual dari user (Marine Insight — Midship Section of a Bulk Carrier, Ship Ballast Tank Arrangement, & Bulk Carrier Design Variants) | tanggal: 2026-12-08
  menunjukkan : penampang melintang ruang palka kapal curah kering berbentuk oktagonal (segi delapan) nyata beserta struktur internal saat palka kosong
  fitur wajib :
    - [ ] Topside / Upper Wing Ballast Tanks miring di sudut atas kiri & kanan di bawah main deck (membuat ruang dalam palka melebar dari bibir hatch opening) [📷]
    - [ ] Hopper Ballast Tanks miring di sudut bawah kiri & kanan menuju alas datar Inner Bottom Plating [📷]
    - [ ] Side Shell Frames (tulang vertikal di dinding samping palka) & Lower Bulkhead Stool miring di pangkal bawah sekat bergelombang [📷]
    - [ ] Bulwark / sheer strake di tepi atas main deck + hatch coaming merah bata ber-stiffener miring [📷]
  dipakai di  : src/assets/kapal/bulk-carrier/hull.js
```

```text
REF-007  mv-medi-sydney-bow-hull-wireframe-closeup
  jenis       : 3 gambar referensi visual dari user (Hum3D CARGO #008 — MV MEDI SYDNEY Panamax/Kamsarmax 7 palka: 3/4 haluan berwarna, 3/4 wireframe topology, & close-up haluan) | tanggal: 2026-12-08
  menunjukkan : bentuk nyata lambung bawah air (antifouling), haluan gembung terintegrasi (bulbous stem), pinggang cekung batas air, bow flare cekung kuat, forecastle menyatu tanpa patah + transisi belakang melandai, bulwark sewarna lambung, tabung hawsepipe jangkar miring, dan skala sarat vertikal di bahu haluan
  fitur wajib :
    - [ ] Haluan bawah air (antifouling + bulbousBow) berbentuk bulat-tumpul penuh menyatu mulus ke kulit lambung (bukan kapsul/sosis tempelan dengan garis lipatan) [📷]
    - [ ] Siluet haluan S-curve: gembung bundar bawah → pinggang cekung di batas warna merah-atas → bow flare mengembang cekung keluar + raked stem + ujung depan membulat lebar (rounded bow stem) [📷]
    - [ ] Dinding forecastleHull menyatu mulus meneruskan loft hullTopsides (0 patahan 90°) dengan transisi belakang turun melandai halus (curved sheer break) ke mainDeck [📷]
    - [ ] Bulwark forecastle sewarna lambung atas (topsides) + lubang chock rapi; kantong jangkar berbentuk tabung hawsepipe bolster miring keluar-bawah di lengkung bow flare [📷]
    - [ ] Garis skala sarat (draft marks) vertikal putih di bahu haluan [📷]
  dipakai di  : src/assets/kapal/bulk-carrier/hull.js
```

```text
REF-008  panamax-main-deck-walkway-fireline-hatches
  jenis       : 2 foto referensi visual nyata dari user (pandangan dari anjungan menghadap haluan kapal curah Panamax 7 palka: serong samping-atas & simetris tengah) | tanggal: 2026-12-08
  menunjukkan : tata letak nyata dek utama Panamax — warna dek merah oksida, jalur pejalan kaki keselamatan hijau bertepi kuning di kedua sisi, rak pipa + saluran kabel rendah + pipa pemadam merah terang + hidran, tangga pelintas pipa, rel trackway palka ber-gusset ujung luar, marka tutup palka (garis putus kuning tengah, 4 titik kuning sudut, nomor palka, helipad winching area di Palka #4), serta detail cross-deck (ventilator & booby hatch)
  fitur wajib :
    - [ ] Dek utama berwarna merah oksida (oxide red) serasi dengan coaming & tutup palka [📷]
    - [ ] Jalur pejalan kaki keselamatan hijau bertepi kuning (green safety walkway with yellow borders) menerus lurus di kiri & kanan dek, melintas di bawah rel hatchTrackway [📷]
    - [ ] Rak pipa dek mencakup saluran pelindung pipa/kabel rendah + pipa pemadam merah terang (fire main line) + cabang hidran + tangga pelintas pipa (pipe crossover) di antar-palka [📷]
    - [ ] Tutup palka Panamax memiliki garis sambungan kuning, titik marka sudut kuning, nomor palka pada coaming, & marka bundar helipad/winching area di Palka #4; rel trackway dilengkapi gusset segitiga di ujung luar [📷]
    - [ ] Ventilator & akses cross-deck rapi serasi warna dek/coaming dengan tangga kecil berpagar putih [📷]
  dipakai di  : src/assets/kapal/bulk-carrier/hull.js, src/assets/kapal/bulk-carrier/hatches.js, src/assets/kapal/bulk-carrier/index.js
```

```text
REF-011  bulk-carriers-by-size-dwt-classification
  jenis       : gambar infografis referensi dari user ("BULK CARRIERS BY SIZE" — Pinoy Maritime) | tanggal: 2026-12-08
  menunjukkan : jenjang lengkap 10 kelas kapal curah kering berdasarkan bobot mati (DWT) beserta peran rute dan pelabuhannya
  ukuran      :
    1. Mini Bulk Carrier : tertulis "< 100 DWT" [📷 — ⚠️ kemungkinan salah ketik di infografis; standar industri < 10.000 DWT 📐] | pelabuhan kecil, perdagangan pesisir atau sungai [📷]
    2. Handysize         : 10.000–35.000 DWT [📷] (rentang luas industri hingga ~38k–40k DWT 📐, lihat REF-003) | serbaguna, muat pelabuhan kecil; mengangkut batu bara, semen, biji-bijian (grain) [📷]
    3. Handymax          : 35.000–50.000 DWT [📷] | sedikit lebih besar, umum untuk rute curah kering regional [📷]
    4. Supramax          : tertulis "80,000–60,000" [📷 — ⚠️ salah ketik/terbalik di infografis; standar industri 50.000–60.000 DWT 📐] | "kuda beban" paling fleksibel, bisa mengakses lebih banyak pelabuhan [📷]
    5. Ultramax          : 60.000–65.000 DWT [📷] | desain modern & efisien untuk rute lebih panjang [📷]
    6. Panamax           : 68.000–80.000 DWT [📷] (standar umum mulai ~65.000 DWT 📐) | pas Terusan Panama lama; sering mengangkut batu bara atau biji-bijian (grain) [📷]
    7. Kamsarmax         : hingga 82.000 DWT [📷] | ukuran terbesar yang muat di Pelabuhan Kamsar (Guinea, ekspor bauksit) [📷]
    8. Post-Panamax      : 80.000–120.000 DWT [📷] | terlalu besar untuk Terusan Panama lama; hanya pelabuhan baru yang lebih dalam [📷]
    9. Capesize          : 120.000–200.000+ DWT [📷] | terlalu besar untuk Terusan Suez maupun Panama; memutar Tanjung Harapan (Cape of Good Hope) [📷]
    10. Very Large Ore Carrier (VLOC) : tertulis "200,000–400,000 0+ DWT" [📷 — ⚠️ salah ketik angka, maksudnya 200.000–400.000+ DWT 📐] | dirancang khusus bijih besi (mis. Brasil–Tiongkok) [📷]
  diambil     :
    - Menempatkan 3 kelas aktif aset K (Handysize, Supramax/Ultramax, Panamax/Kamsarmax) di dalam peta penuh 10 kelas kapal curah, sekaligus menegaskan bahwa komoditas biji-bijian (grain) utamanya diangkut oleh Handysize sampai Panamax/Kamsarmax [📷/📐].
    - Asal-usul nama Kamsarmax (Pelabuhan Kamsar di Guinea untuk ekspor bauksit, maks 82.000 DWT) berguna untuk penjelasan di video edukasi [📷].
  dipakai di  : pengetahuan/domain/curah-kering.md, pengetahuan/taksonomi.md, spek/bulk-carrier.md (referensi pelengkap kelas kapal)
  belum jelas : infografis tidak mencantumkan LOA/Beam/Draft, jumlah palka, maupun perbedaan crane dek (semua ilustrasi kapal di gambar digambar seragam tanpa crane; untuk dimensi & crane dek tetap mengacu ke REF-003 & REF-004 📐).
```

## Tali tambat simulasi (§161)
- 📐 Tali tambat Panamax Ø 64–72 mm (nilon/poliester, pedoman OCIMF MEG) → dipakai Ø 70 mm; tali tunda Ø ±80 mm.
- 👤 Warna putih krem (`M.mooringRope` `#e6dcc3`).
- Jalur logis: gulungan dek → lilitan angka-8 di 2 tiang bitt (`bitt_*_a/b`) → chock (`chock_*`) → bentang melendut → mata tali (eye) di leher bollard dermaga.
- ❓ Urutan pasang (tali depan & buritan dulu, lalu spring), sudut sebar 22 m / −6 m, lendutan 12 % → 1,2 % bentang.
