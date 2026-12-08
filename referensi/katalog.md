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
