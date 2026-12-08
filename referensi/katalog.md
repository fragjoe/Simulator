# Katalog Referensi (`REF`)

> Setiap gambar, PDF, datasheet, atau catatan lapangan dibaca **sekali saja**, lalu diringkas menjadi kartu `REF-0xx` di file ini agar hemat token.
> Foto dari internet hanya untuk dipelajari bentuk/proporsinya, **bukan** untuk ditampilkan ulang sebagai aset.

---

## Templat Kartu Referensi (T3 + Label Asal)

Salin blok ini setiap kali ada referensi baru masuk (simpan file mentahnya di `referensi/<aset>/`):

```text
REF-0xx  <nama-file-atau-sumber>
  jenis       : foto / diagram / datasheet / catatan user | tanggal: YYYY-MM-DD
  menunjukkan : sisi yang tampak, sudut kamera (¾ / samping / atas / depan)
  arah depan  : +X / -X / +Z / -Z (atau belum ditetapkan ❓)
  ukuran      : P × L × T meter [label asal + penggaris pembanding jika dari foto]
  massa utama : 3–5 bentuk besar penyusun objek [label]
  proporsi    : perkiraan % panjang/tinggi tiap massa [label]
  palet       : hex warna per peran (badan, rangka gelap, aksen, karat/aus) [label]
  fitur wajib :
    - [ ] fitur penting 1 [label]
    - [ ] fitur penting 2 [label]
  diambil     : ringkasan detail teknis/bentuk lain yang terbaca [label]
  dipakai di  : spek/<aset>.md (atau pengetahuan/domain/...)
  belum jelas : sisi/bagian yang tertutup atau perlu dicari sumbernya
```

---

## Indeks Kartu Referensi

| ID | Aset / Topik | Jenis | Dipakai di | Status |
|---|---|---|---|---|
| `REF-001` | `H` Eco-Hopper — SAMSON Eco Hopper (AUMUND Group) | Datasheet pabrikan (`📐`) | `spek/eco-hopper.md` | Aktif |
| `REF-002` | `H` Eco-Hopper — Ruang kolong truk, *telescopic spout* & *clamshell gate* | Datasheet industri (`📐`) | `spek/eco-hopper.md` | Aktif |
| `REF-003` | `K` Kapal Curah — Dimensi utama Kamsarmax/Panamax (82k), Ultramax/Supramax (63k), Handysize (38k) | Datasheet kapal (`📐`) | `spek/bulk-carrier.md` | Aktif |
| `REF-004` | `K` Kapal Curah — Tutup palka MacGregor (*side-rolling* & *folding*) + Crane dek GLB 30t | Datasheet pabrikan (`📐`) | `spek/bulk-carrier.md` | Aktif |
| `REF-005` | `K` Kapal Curah — Diferensiasi suprastruktur antar-kelas (Handysize/Supramax/Panamax) | Referensi arsitektur (`📐`) | `superstructure.js` | Aktif |
| `REF-006` | `K` Kapal Curah — Penampang melintang palka oktagonal & tangki ballast | Gambar referensi (`📷`) | `hull.js` | Aktif |
| `REF-007` | `K` Kapal Curah — Haluan MV MEDI SYDNEY (render, wireframe, close-up haluan) | Gambar referensi (`📷`) | `hull.js` | Aktif |
| `REF-008` | `K` Kapal Curah — Dek utama Panamax (walkway hijau, fire main, marka palka & helipad) | Foto referensi (`📷`) | `hull.js`, `hatches.js`, `index.js` | Aktif |
| `REF-009` | Kapal Petikemas — Evolusi ukuran kapal kontainer 1956–2019 (`Evolution of Ship Size`, A–F) | Infografis referensi (`📷`) | Referensi lintas-domain & kapal kontainer mendatang | Aktif |
| `REF-010` | Kelas Ukuran Kapal — Batas kanal & tanjung lintas jenis (`HOW BIG IS BIG?`) | Infografis referensi (`📷`) | Referensi lintas-domain & edukasi pelabuhan | Aktif |
| `REF-011` | `K` Kapal Curah — Klasifikasi 10 kelas berdasarkan DWT (`BULK CARRIERS BY SIZE`) | Infografis referensi (`📷` + koreksi `📐`) | `pengetahuan/domain/curah-kering.md`, `spek/bulk-carrier.md` | Aktif |
| `REF-012` | Lintas Jenis Kapal & Tongkang — Kamus parameter utama, satuan & 9 kategori kapal (PDF 4 hal.) | Dokumen panduan (`📷` + koreksi `📐`) | `pengetahuan/domain/curah-kering.md`, `pengetahuan/taksonomi.md`, referensi lintas-domain | Aktif |
| `REF-013` | `G` Grab Crane Pelabuhan (MHC) — Liebherr LHM 550 & LHM 420 + adaptasi Portacaba | Datasheet pabrikan (`📐`) + aset lama user (`👤`) | `spek/grab-crane.md` | Aktif |
| `REF-014` | `T` Truk Curah Biji-Bijian — Hino 500 FM 260 JD / Volvo FMX 6×4 Tipper & Timpte/Wilson 40 ft Grain Hopper Trailer + adaptasi Portacaba | Datasheet pabrikan (`📐`) + aset lama user (`👤`) | `spek/bulk-truck.md` | Aktif |

---

## Kartu Referensi

```text
REF-001  samson-eco-hopper-aumund-datasheet
  jenis       : datasheet pabrikan (SAMSON Materials Handling / AUMUND Group: aumund.com, euromarket.bg, zkg.de, millingandgrain.com) | tanggal: 2026-12-08
  menunjukkan : spesifikasi seri modular EH 6, EH 7.5, EH 9 + varian kustom dermaga untuk curah kering/biji-bijian
  arah depan  : mengikuti dermaga — sumbu X sejajar dermaga (arah gerak & jalur truk), +Z sisi laut, -Z sisi darat, +Y atas [👤 konvensi §60]
  ukuran      :
    - Seri EH 6  (grab 1–12 m³)  : bukaan Ø/lebar 6,0 m, tinggi corong 3,60 m (60°) / 5,20 m (50°) [📐]
    - Seri EH 7.5 (grab 7–24 m³) : bukaan Ø/lebar 7,5 m (tudung atas melebar ±8,2 m), tinggi corong 4,60 m (60°) / 6,00 m (50°) [📐]
    - Seri EH 9  (grab 19–37 m³) : bukaan Ø/lebar 9,0 m, tinggi corong 5,60 m (60°) / 7,00 m (50°) [📐]
    - Tinggi total di atas dermaga: ~10–16 m (standar) s.d. 21,9 m (varian rel kustom kapasitas besar) [📐]
    - Tapak kaki / bentang portal: 6×6 m hingga 8×8 m (atau sampai 10 m) [📐]
    - Kapasitas: 300–1.500 TPH (puncak s.d. 5.000 TPH bergantung grab), volume 30–100+ m³ [📐]
  massa utama :
    1. Rangka kaki portal + roda (ban karet pneumatik / blok roda rel + bumper karet / dudukan statis) [📐]
    2. Badan corong bawah mengerucut (sudut lereng 50°–60° agar biji tidak macet) [📐]
    3. Seksi tengah: sistem penyekat debu Flex-Flap (balok baja tekan + sirip karet vertikal) & 3 unit filter baghouse/cartridge reverse-jet di sekeliling sisi atas [📐]
    4. Tudung angin atas melebar (top inlet shroud) + kisi baja pelindung benturan grab (grab impact grill) [📐]
    5. Perlengkapan samping: kabin operator berkaca, tangga & platform perawatan berpagar keliling, lampu lalu lintas truk [📐]
  proporsi    : ~35% rangka portal & ruang kolong bawah, ~30% badan corong kerucut, ~15% seksi Flex-Flap & modul filter, ~20% tudung angin atas [❓ dari komposisi dimensi 📐]
  palet       : cat industri visibilitas tinggi — biru korporat (#1f5fa8), kuning keselamatan (#e3b21b), atau oranye pelabuhan (#e07a1f); rangka/baja gelap (#34373b); karet flap & ban (#1c1c1e); pagar & marka kuning (#f2b705) [📐/❓]
  fitur wajib :
    - [ ] Sistem Flex-Flap terlihat di mulut corong (balok baja tekan + sirip karet yang membuka ke bawah saat biji turun dan menutup rapat menahan debu) [📐]
    - [ ] Kisi baja pelindung benturan grab (impact grill) di bawah bibir tudung atas [📐]
    - [ ] Modul filter debu baghouse/cartridge terpasang di 3 sisi keliling bagian atas (terpisah dari aliran utama biji) + pipa udara tekan / cerobong buang bersih [📐]
    - [ ] Platform perawatan keliling dengan pagar pengaman dan tangga akses [📐]
    - [ ] Opsi sistem kaki: roda ban karet (dengan poros kemudi), blok roda rel (+ bumper & rantai tambat badai), atau statis [📐]
    - [ ] Kabin operator (dengan kaca pandang) + lampu lalu lintas truk [📐]
    - [ ] Kompatibel standar ATEX Zone 20/21/22 untuk debu biji-bijian mudah meledak [📐]
  diambil     : prinsip Flex-Flap bertindak seperti katup satu arah (check valve) — berat biji mendorong sirip karet terbuka, lalu tekanan udara naik menutupnya rapat sehingga volume udara yang harus disaring baghouse jauh lebih kecil [📐]
  dipakai di  : spek/eco-hopper.md
  belum jelas : detail dimensi pasti kotak filter baghouse dan ukuran kabin operator (tidak dicantumkan di brosur publik → ditaksir proporsional dengan label ❓)
```

```text
REF-002  eco-hopper-truck-clearance-telescopic-spout
  jenis       : datasheet industri (GBM Industry, Zenitron, Darko, Palamatic — clearance truk & spout biji-bijian) | tanggal: 2026-12-08
  menunjukkan : dimensi kolong lintasan truk (drive-through), katup buang clamshell, dan belalai teleskopik anti-debu
  arah depan  : jalur truk melintas menembus kolong sepanjang sumbu X [❓ selaras dermaga]
  ukuran      :
    - Tinggi bebas kolong truk (vertical clearance): ≥ 4,0 m, umum 4,0–4,5 m (s.d. 5,5 m untuk dump truck ekstra tinggi) [📐]
    - Lebar bebas lorong truk (drive-through width): 3,5–5,0 m [📐]
    - Ukuran mulut buang bawah (discharge outlet): 0,8×0,8 m s.d. 1,2×1,2 m [📐]
    - Kecepatan naik-turun telescopic loading spout: 1,0–2,5 m/menit [📐]
  massa utama :
    1. Kotak leher buang + katup clamshell (2 daun lengkung buka-tutup mengatur aliran biji) [📐]
    2. Belalai teleskopik (telescopic loading spout): kerucut dalam bersusun + selubung luar akordeon/bellows fleksibel [📐]
    3. Rok penyegel debu (dust sealing skirt) berbentuk kerucut di ujung bawah belalai [📐]
  proporsi    : terlipat setinggi ~1,6–1,9 m di bawah leher corong; memanjang ekstra ~1,8 m saat mengisi bak/palka truk [❓]
  palet       : leher & katup baja gelap (#34373b), selubung bellows abu/hitam fleksibel (#2c2f33), rok karet bawah (#1c1c1e) [❓]
  fitur wajib :
    - [ ] Katup clamshell (2 daun berengsel) terpasang tepat di ujung bawah kerucut corong [📐]
    - [ ] Belalai teleskopik bersegmen akordeon yang memanjang/memendek mulus tanpa tembus [📐]
    - [ ] Ruang bebas kolong ≥ 4,5 m saat belalai terlipat penuh agar truk aman lewat [📐]
    - [ ] Opsi ganti mode pembuangan ke conveyor dermaga (corong miring/penutup terhubung ke belt conveyor) [📐]
  diambil     : urutan kerja nyata saat memuat truk — truk masuk saat lampu hijau & belalai terlipat → lampu merah → belalai turun menyegel palka/bak → katup clamshell buka → penuh → katup tutup → belalai naik → lampu hijau [📐]
  dipakai di  : spek/eco-hopper.md
  belum jelas : bentuk detil motor winch penarik kabel belalai di bagian luar leher (disederhanakan menjadi 2 kotak motor winch + kabel baja di sisi luar leher ❓)
```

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
REF-009  evolution-of-ship-size-containerships
  jenis       : gambar infografis referensi dari user ("Evolution of Ship Size" — evolusi kapal petikemas 1956–2019) | tanggal: 2026-12-08
  menunjukkan : perbandingan siluet samping dan penampang melintang tumpukan petikemas dari 6 generasi (A–F, 11 kelas kapal kontainer) beserta kapasitas TEU, dimensi LOA × Beam × Draft (meter), jumlah bay, dan susunan kontainer (melintang / di atas dek / di bawah dek)
  ukuran      :
    - [A] Early Containerships (1956–), 500–800 TEU:
      * 137 × 17 × 9 m | melintang 6, tinggi 4 [📷]
      * 200 × 20 × 9 m | melintang 8, tinggi 4 [📷]
    - [A] Fully Cellular (1970–), 1.000–2.500 TEU:
      * 215 × 20 × 10 m | melintang 10 | atas dek 5, bawah dek 4 [📷]
    - [B] Panamax (1980–), 3.000–3.400 TEU:
      * 250 × 32 × 12,5 m | melintang 13 | atas dek 6, bawah dek 5 [📷]
    - [B] Panamax Max (1985–), 3.400–4.500 TEU:
      * 290 × 32 × 12,5 m | 17 bay | melintang 13 | atas dek 8, bawah dek 6 [📷]
    - [C] Post Panamax I (1988–), 4.000–6.000 TEU:
      * 300 × 40 × 13 m | 17 bay | melintang 15 | atas dek 9, bawah dek 5 [📷]
    - [C] Post Panamax II (2000–), 6.000–8.500 TEU:
      * 340 × 43 × 14,5 m | 20 bay | melintang 17 | atas dek 9, bawah dek 6 [📷]
    - [D] VLCS (2006–), 11.000–15.000 TEU:
      * 397 × 56 × 15,5 m | 23 bay | melintang 22 | atas dek 10, bawah dek 8 [📷]
    - [E] New-Panamax (2014–), 12.500 TEU:
      * 366 × 49 × 15,2 m | 22 bay | melintang 19–20 | atas dek 10, bawah dek 6 [📷]
    - [F] ULCS (2013–), 18.000–21.000 TEU:
      * 400 × 59 × 16 m | 24 bay | melintang 23 | atas dek 11, bawah dek 10 [📷]
    - [F] MGX-24 (2019–), 21.000–25.000 TEU:
      * 400 × 61 × 16 m | 24 bay | melintang 24 | atas dek 13, bawah dek 12 [📷]
  diambil     :
    - Evolusi letak suprastruktur kapal kontainer: menara tunggal di buritan/tengah (Early s.d. VLCS) → desain twin-island / dua pulau terpisah (anjungan maju ke depan-tengah, cerobong di buritan) mulai New-Panamax (2014–), ULCS (2013–), dan MGX-24 (2019–) agar pandangan anjungan tidak terhalang tumpukan kontainer tinggi [📷] (selaras catatan REF-005: twin-island hanya untuk kapal kontainer besar, bukan kapal curah).
    - Lompatan lebar kapal mengikuti batas kanal: Panama lama 32 m (13 melintang) → Panama baru 49 m (19–20 melintang) → MGX-24 61 m (24 melintang) [📷].
  dipakai di  : referensi kapal petikemas & batas dimensi dermaga/kanal mendatang (di luar fokus Tahap C curah kering)
  belum jelas : tinggi lambung (depth), air draft, detail lashing bridge, dan ukuran selongsong palka tidak dicantumkan di diagram.
```

```text
REF-010  how-big-is-big-ship-size-classes-canals-capes
  jenis       : gambar infografis referensi dari user ("HOW BIG IS BIG? — Named after the canals and capes they fit — or don't") | tanggal: 2026-12-08
  menunjukkan : perbandingan siluet samping 8 kelas ukuran kapal lintas jenis (curah kering, petikemas, dan tanker) dari kecil ke terbesar beserta ciri utama dan batas kanal/tanjung
  ukuran      :
    - HANDYSIZE  : kecil, fleksibel, muat di sebagian besar pelabuhan; siluet dengan crane dek sendiri [📷]
    - SUPRAMAX   : punya crane dek sendiri (own cranes), "kuda beban" utama curah kering [📷]
    - PANAMAX    : batas pintu kunci Terusan Panama lama — lebar maksimum 32,3 m; siluet tanpa crane (gearless) [📷]
    - NEOPANAMAX : batas pintu kunci Terusan Panama baru — lebar maksimum 51,25 m; siluet kapal petikemas bermuatan [📷]
    - SUEZMAX    : kapal terbesar yang bisa melintasi Terusan Suez dalam kondisi muatan penuh; siluet tanker berpipa dek [📷]
    - CAPESIZE   : terlalu besar untuk Terusan Panama, berlayar memutar tanjung (Capes); siluet curah/bijih panjang gearless [📷]
    - VLCC       : Very Large Crude Carrier — sekitar 2 juta barel minyak mentah; siluet tanker besar [📷]
    - ULCC       : Ultra Large Crude Carrier — bobot mati lebih dari 320.000 ton (DWT); siluet tanker terpanjang [📷]
  diambil     :
    - Ringkasan visual perbedaan siluet antar-jenis kapal: curah kecil–menengah (Handysize, Supramax) berciri crane dek; curah besar (Panamax, Capesize) dek rata gearless; kontainer (Neopanamax) bertumpukan kotak di dek; tanker (Suezmax, VLCC, ULCC) dek rendah berpipa panjang tanpa palka tinggi [📷].
    - Patokan lebar pintu kunci Panama lama (32,3 m) vs baru (51,25 m) untuk bahan narasi video edukasi [📷].
  dipakai di  : referensi lintas-domain pelabuhan & glosarium edukasi maritim
  belum jelas : tidak mencantumkan angka LOA, draft, atau kapasitas DWT lengkap tiap kelas (untuk kapal curah dilengkapi oleh REF-003 & REF-011; untuk kontainer oleh REF-009).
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

```text
REF-012  panduan-parameter-utama-kategori-jenis-kapal-pdf
  jenis       : dokumen PDF panduan dari user ("Panduan Parameter Utama & Kategori Jenis Kapal", 4 halaman) | tanggal: 2026-12-08
  menunjukkan : kamus parameter fisik & satuan maritim (hal. 1) serta tabel klasifikasi 9 kategori jenis kapal lintas-domain beserta rentang ukuran/kapasitas populer (hal. 3–4)
  ukuran      :
    - Tug & Barge (Tongkang & Kapal Tunda — satuan Feet / BHP & Bollard Pull) [📷]:
      * Tongkang 270 ft (~82,3 m)  : muatan ± 5.000–6.000 ton
      * Tongkang 300 ft (~91,4 m)  : muatan ± 7.500–8.000 ton
      * Tongkang 330 ft (~100,6 m) : muatan ± 10.000–12.000 ton
    - Liquid Tanker (DWT & Draft) [📷]:
      * Product Tanker : 10.000–60.000 DWT (minyak olahan)
      * Aframax        : 80.000–120.000 DWT (LOA ±245 m)
      * Suezmax        : 120.000–200.000 DWT (LOA ±275 m)
      * VLCC           : 200.000–320.000 DWT (LOA ±330 m)
      * ULCC           : 320.000–550.000 DWT (LOA ±400 m)
    - Gas Carrier LNG / LPG (CBM & LOA) [📷]:
      * Conventional / Medium : 125.000–150.000 CBM (LOA ±290 m; kapal modern umumnya 150k–180k CBM 📐)
      * Q-Flex                : 210.000–216.000 CBM (LOA ±315 m)
      * Q-Max                 : 266.000 CBM (LOA ±345 m)
    - General Cargo / Multipurpose (DWT & GT) [📷]:
      * Mini-Bulk / Small Cargo : 3.000–10.000 DWT (LOA ±80–120 m)
      * Handy Cargo             : 10.000–25.000 DWT (LOA ±120–160 m)
    - Livestock Carrier / Kapal Ternak (m² & Head Capacity) [📷]:
      * Small  : < 2.000 m² (1.500–3.000 ekor sapi)
      * Medium : 2.000–4.500 m² (3.000–7.000 ekor sapi)
      * Large / Deep-Sea : tertulis > 4.500 m² (15.000–20.000+ ekor sapi) [📷 — ⚠️ koreksi 📐: 15k–20k sapi butuh ~18.000–30.000 m² pada standar ~1,2–1,7 m²/sapi; luas 4.500 m² setara ~3k–4k sapi atau belasan ribu domba]
    - Ro-Ro & Car Carrier (CEU & Lane Meters) [📷]:
      * Small PCC  : 1.000–3.000 CEU
      * Large LCTC : 4.000–8.000+ CEU (LOA ±200 m; juga lazim disebut PCTC 📐)
    - Cruise & Passenger (GT & Pax) [📷]:
      * Small / Explorer : < 30.000 GT (< 500 Pax)
      * Mega Cruise Ship : > 150.000–230.000+ GT (5.000+ Pax)
    - (Dry Bulk Carrier & Container Ship juga tercantum ringkas di PDF; untuk proyek tetap mengacu data lebih rinci pada REF-003, REF-009, & REF-011)
  diambil     :
    - Kamus parameter & satuan maritim [📷]: LOA, LBP, Breadth/Beam, Draft, DWT (Metric Ton), GT (Unitless), NT (Unitless), TEU (Box), CBM (m³), BHP/kW (daya mesin), Bollard Pull (Metric Ton — gaya tarik/dorong tugboat saat diam), Luas Kandang (m²), Head Capacity (ekor), ditambah istilah tabel CEU (Car Equivalent Unit), Lane Meters (panjang lajur kendaraan), dan Pax (penumpang) [📷/📐].
    - Catatan koreksi teknis [📐]:
      1. GT modern (IMO 1969) memakai rumus logaritmik terhadap volume tertutup dan tidak linear 1 GT = 2,83 m³ (angka 2,83 m³ = 100 ft³ adalah definisi GRT lama).
      2. Lebar yang diukur dari sisi dalam pelat kulit adalah Moulded Breadth; yang menentukan batas kanal/jembatan/dermaga adalah Extreme Breadth (sisi paling luar lambung).
      3. LOA Handysize curah 24k–35k DWT umumnya ~160–180 m (di PDF tertulis ±130–150 m; tetap pakai REF-003).
      4. Dua parameter pelabuhan penting yang melengkapi kamus ini: Depth (tinggi lambung) dan Air Draft (tinggi kapal di atas muka air, batas jembatan & alat bongkar-muat) [📐].
  dipakai di  : pengetahuan/domain/curah-kering.md, pengetahuan/taksonomi.md, referensi lintas-domain & glosarium edukasi
  belum jelas : tidak mencantumkan lebar (beam), tinggi (depth), atau sarat (draft) untuk tongkang 270/300/330 ft maupun detail bentuk palka/coaming tongkang (perlu datasheet galangan tongkang saat masuk tahap spek aset Tongkang).
```

```text
REF-013  mobile-harbor-crane-liebherr-lhm-and-portacaba
  jenis       : datasheet pabrikan Liebherr LHM 550 & LHM 420 (liebherr.com, karmsundhavn.no) [📐] + adaptasi rancangan MHC milik user di /Volumes/Extremez/Portacaba (mobile-harbor-crane.js & mhc-attachments.js) [👤] | tanggal: 2026-12-08
  menunjukkan : dimensi utama, jumlah gandar bogie, tapak outrigger X, tinggi menara & kabin atas, panjang boom kisi, silinder luffing ganda, sistem tali 2/4-rope, serta 4 alat ujung cepat-ganti (clamshell grab, orange peel, ramshorn hook, container spreader)
  arah depan  : sasis membujur sepanjang sumbu X (arah berjalan di dermaga); saat slew = 0° boom menghadap +Z (sisi laut / palka kapal), -Z sisi darat, +Y atas, y = 0 lantai dermaga [👤 konvensi model-domain.md]
  ukuran      :
    - Liebherr LHM 550 (kelas New-Panamax / Capesize, default) [📐]:
      * Kapasitas maks: 154 t; kinerja curah kering: 1.500 TPH (hingga 2.000 TPH dgn Pactronic)
      * Jangkauan maks (outreach): 54 m (panjang boom pusat-ke-pusat ~54–55 m; Portacaba 52,3 m)
      * Tapak outrigger (support base): 13,5 × 13,5 m (Portacaba 14,0 × 14,0 m); pelat alas 5,5 × 1,8 m (atau pad 2,6 × 2,4 m ❓)
      * Panjang undercarriage: 20,7 m (Portacaba 19,2 m), lebar sasis 6,4 m, 8 baris gandar × 2 sisi (16 bogie ban ganda)
      * Tinggi puncak menara: 35,9 m (Portacaba 36,4 m); elevasi mata kabin atas: 24,3 m; tail swing counterweight: 8,2 m [📐/👤]
    - Liebherr LHM 420 (kelas Panamax / Post-Panamax) [📐]:
      * Kapasitas maks: 124 t; kinerja curah kering: 1.500–2.000 TPH
      * Jangkauan maks (outreach): 48 m (panjang boom pusat-ke-pusat ~48,6 m)
      * Tapak outrigger: 12,5 × 12,5 m; panjang undercarriage: 20,0 m (7 baris gandar / 14 bogie ❓)
      * Tinggi puncak menara: 32,8 m; elevasi mata kabin atas: 24,0 m
    - Kecepatan gerak acuan (Portacaba + standar LHM) [📐/👤]:
      * Hoist maks ~1,5–2,0 m/detik (90–120 m/menit), slew ~1,0–1,6 rpm (~0,168 rad/detik), luff ~0,038 rad/detik, travel ~1,39 m/detik (5 km/jam)
  massa utama :
    1. Undercarriage + 14–16 bogie ban ganda dapat berbelok (normal/crab/carousel) + 4 lengan outrigger X berdongkrak hidrolik + tangga akses samping kiri-kanan [📐/👤]
    2. Rumah mesin & counterweight belakang (tail swing ~8,2 m) + kabin bawah + cincin putar (slewing ring) [📐/👤]
    3. Menara baja 4 sisi meruncing (tinggi 32,8–35,9 m) + tangga belakang bersangkar & bordes + kabin operator atas panoramik berkaca lantai [📐/👤]
    4. Boom kisi baja (lattice boom) 48–54 m dengan Warren bracing + 2 silinder hidrolik luffing ganda + puli puncak & puli ujung [📐/👤]
    5. Sistem hoist 2-tali & 4-tali + headblock + rotator quick-coupling + 4 alat ujung (default: 4-rope clamshell grab 38 m³ bermuatan biji curah) [📐/👤]
  proporsi    : ~10% tinggi undercarriage & slew ring, ~11% rumah mesin di bawah menara, ~79% tinggi menara hingga puli puncak; boom memanjang 1,45–1,5× tinggi menara [📐]
  palet       : kuning/okre industri crane (#d6a22c) atau biru/putih pelabuhan, rangka sasis biru-abu tua (#2d3b55), rumah mesin & kabin putih industri (#e4e5ea), baja kisi & mekanis (#b4bcc6 / #34373b), karet ban (#1c1c1e), strip bahaya kuning-hitam (#f2b705 / #1d2026) [👤/📐]
  fitur wajib :
    - [ ] 14–16 bogie ban ganda profil lathe nyata bisa berbelok (normal, crab, carousel) & berputar [📐/👤]
    - [ ] 4 kaki outrigger X mengayun keluar + dongkrak hidrolik & pad menapak tepat y = 0 (bersih di atas ban saat terlipat) [📐/👤]
    - [ ] Menara 4 sisi meruncing + tangga belakang bersangkar & bordes terhubung langsung ke pintu kabin atas [📐/👤]
    - [ ] Kabin atas panoramik berkaca depan, samping, dan lantai pandang bawah + visor & lampu sorot [📐/👤]
    - [ ] Boom kisi 4 chord + Warren bracing + catwalk kisi + 2 silinder hidrolik luffing ganda aktif [📐/👤]
    - [ ] Puli puncak & ujung beralur berputar sinkron dengan hoist + tali 2/4-rope tersambung akurat [📐/👤]
    - [ ] 4 alat ujung (clamshell grab curah ber-muatan biji + aliran tuang, ramshorn hook, telescopic spreader, orange peel) + rotator & indikator quick-coupling [📐/👤]
  diambil     : arsitektur kinematika & spesifikasi MHC_SPEC dari Portacaba sudah akurat pada skala 1:1 dan cocok langsung di-port sambil ditingkatkan dari gaya toy ke gaya realistis industri bersih SIMULATOR (BEVEL_PRESET, tekstur prosedural, ban lathe, slider-crank grab + muatan curah R-BULK-01) [👤/📐]
  dipakai di  : spek/grab-crane.md
  belum jelas : bentuk detail dalam rumah mesin tertutup & profil dimensi persis tangki bahan bakar di sasis (disederhanakan dengan kisi pendingin, cerobong knalpot, dan drum winch terlihat di ceruk servis ❓)
```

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
