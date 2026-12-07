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
