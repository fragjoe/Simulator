# Katalog Referensi (`REF`)

> File ini menyimpan **templat & indeks ringkas** kartu `REF-0xx`. Isi detail tiap kartu dipecah ke `referensi/kartu/<aset>.md` agar hanya kartu terkait yang dibaca saat mengerjakan satu aset.
> Foto dari internet hanya untuk dipelajari bentuk/proporsinya, **bukan** untuk ditampilkan ulang sebagai aset.

---

## Templat Kartu Referensi (T3 + Label Asal)

Salin blok ini ke `referensi/kartu/<aset>.md` setiap kali ada referensi baru masuk (simpan file mentah bila ada di `referensi/<aset>/`):

```text
REF-0xx  <nama-file-atau-sumber>
  jenis       : foto / diagram / datasheet / catatan user | tanggal: YYYY-MM-DD
  menunjukkan : sisi yang tampak, sudut kamera (¾ / samping / atas / depan)
  arah depan  : +X / -X / +Z / -Z (atau belum ditetapkan ❓)
  ukuran      : P × L × T meter [label asal + penggaris pembanding jika dari foto]
  massa utama : 3–5 bentuk besar penyusun objek [label]
  proporsi    : perkiraan % panjang/tinggi tiap massa & sub-zona [label]
  palet       : hex warna per peran & kontras roughness [label]
  fitur wajib :
    - [ ] fitur penting 1 [label]
    - [ ] fitur penting 2 [label]
  diambil     : ringkasan detail teknis/bentuk lain yang terbaca [label]
  dipakai di  : spek/<aset>.md (atau pengetahuan/domain/...)
  belum jelas : sisi/bagian yang tertutup atau perlu dicari sumbernya
```

---

## Indeks Kartu Referensi

| ID | Aset / Topik | Jenis | Kartu detail | Dipakai di | Status |
|---|---|---|---|---|---|
| `REF-001` | `H` Eco-Hopper — SAMSON Eco Hopper (AUMUND Group) | Datasheet (`📐`) | `referensi/kartu/eco-hopper.md` | `spek/eco-hopper.md` | Aktif |
| `REF-002` | `H` Eco-Hopper — Ruang kolong truk, *spout* & katup *clamshell* | Datasheet (`📐`) | `referensi/kartu/eco-hopper.md` | `spek/eco-hopper.md` | Aktif |
| `REF-003` | `K` Kapal Curah — Dimensi Kamsarmax/Ultramax/Handysize | Datasheet (`📐`) | `referensi/kartu/bulk-carrier.md` | `spek/bulk-carrier.md` | Aktif |
| `REF-004` | `K` Kapal Curah — Tutup palka MacGregor & Crane GLB 30t | Datasheet (`📐`) | `referensi/kartu/bulk-carrier.md` | `spek/bulk-carrier.md` | Aktif |
| `REF-005` | `K` Kapal Curah — Arsitektur suprastruktur antar-kelas | Referensi (`📐`) | `referensi/kartu/bulk-carrier.md` | `superstructure.js` | Aktif |
| `REF-006` | `K` Kapal Curah — Penampang palka oktagonal & tangki ballast | Gambar (`📷`) | `referensi/kartu/bulk-carrier.md` | `hull.js` | Aktif |
| `REF-007` | `K` Kapal Curah — Haluan MV MEDI SYDNEY | Gambar (`📷`) | `referensi/kartu/bulk-carrier.md` | `hull.js` | Aktif |
| `REF-008` | `K` Kapal Curah — Dek utama Panamax (walkway, fireline, marka) | Foto (`📷`) | `referensi/kartu/bulk-carrier.md` | `hull.js`, `hatches.js`, `index.js` | Aktif |
| `REF-009` | Kapal Petikemas — Evolusi ukuran 1956–2019 (A–F) | Infografis (`📷`) | `referensi/kartu/lintas-domain.md` | Referensi kapal petikemas | Aktif |
| `REF-010` | Kelas Ukuran Kapal — Batas kanal & tanjung (*HOW BIG IS BIG?*) | Infografis (`📷`) | `referensi/kartu/lintas-domain.md` | Edukasi & lintas-domain | Aktif |
| `REF-011` | `K` Kapal Curah — Klasifikasi 10 kelas DWT | Infografis (`📷`/`📐`) | `referensi/kartu/bulk-carrier.md` | `curah-kering.md`, `spek/bulk-carrier.md` | Aktif |
| `REF-012` | Lintas Jenis Kapal & Tongkang — Parameter & 9 kategori | PDF (`📷`/`📐`) | `referensi/kartu/lintas-domain.md` | `curah-kering.md`, `taksonomi.md` | Aktif |
| `REF-013` | `G` Grab Crane (MHC) — Liebherr LHM 550 & LHM 420 | Datasheet (`📐`/`👤`) | `referensi/kartu/grab-crane.md` | `spek/grab-crane.md` | Aktif |
| `REF-014` | `T` Truk Curah (§208, §212–213) termasuk 7 varian kerja — Tipper 6×4 & Hopper Trailer 40 ft | Datasheet (`📐`/`👤`) | `referensi/kartu/bulk-truck.md` | `spek/bulk-truck.md` | Aktif |
| `REF-015` | `V` Conveyor Tertutup — Hi Roller / Bruks Belt & Bühler / Tramco Chain | Datasheet (`📐`/`👤`) | `referensi/kartu/enclosed-conveyor.md` | `spek/enclosed-conveyor.md` | Aktif |
| `REF-016` | `S` Silo & Gudang — GSI 40-Series Flat/Hopper & Flat Storage Warehouse | Datasheet (`📐`/`❓`) | `referensi/kartu/grain-silo.md` | `spek/grain-silo.md` | Aktif |
| `REF-017` | `E` Bucket Elevator — Bühler RGEL / AGI Sweet / Chief (NFPA 61) | Datasheet (`📐`/`👤`) | `referensi/kartu/bucket-elevator.md` | `spek/bucket-elevator.md` | Aktif |
| `REF-018` | `U` Ship Unloader — Vigan NIV (pneumatis), Bühler Portalink (rantai), Siwertell rel (sekrup) | Halaman produk/katalog (`📐`/`❓`) | `referensi/kartu/ship-unloader.md` | `spek/ship-unloader.md` | Aktif |
| `REF-019` | `L` Shiploader — NEUERO, Bühler Portaload/Portalink, thyssenkrupp, Siwertell, Cimbria Moduflex (rel, biji-bijian) | Katalog/halaman produk (`📐`/`❓`) | `referensi/kartu/shiploader.md` | `spek/shiploader.md` | Aktif |
| `REF-020` | `W` Jembatan Timbang — Rice Lake SURVIVOR OTR (baja/beton) & Mettler Toledo VTS101, above-ground | Datasheet (`📐`/`❓`) | `referensi/kartu/weighbridge.md` | `spek/weighbridge.md` | Aktif |
| `REF-021` | Tongkang Curah — Deck barge 270 / 300 / 330 ft (Blackpink 331 BKI, broker 300 ft, spek 180 ft) | Datasheet/iklan (`📐`/`❓`) | `referensi/kartu/barge.md` | `spek/barge.md` | Aktif |
| `REF-022` | `A` Kapal Tunda — tug penarik tongkang Indonesia 1.200 / 2.000 / 3.200 HP (Cavalo Marinho 18, Karya Pacific 2232/TRAder 2700, broker BKI) | Iklan/ulasan (`📐`/`❓`) | `referensi/kartu/tugboat.md` | `spek/tugboat.md` | Aktif |
| `REF-023` | `X` Menara Transfer Conveyor — standar menara transfer curah kering tertutup (rangka H-beam, selubung bergelombang, katup diverter) | Standar (`📐`/`👤`/`❓`) | `referensi/kartu/transfer-tower.md` | `spek/transfer-tower.md` | Aktif |
| `REF-024` | `M` Tiang Lampu Sorot Pelabuhan — standar *high-mast* 20/25/30 m poligonal 12-sisi *slip-joint* (Valmont / Abacus) | Standar (`📐`/`👤`/`❓`) | `referensi/kartu/high-mast-light.md` | `spek/high-mast-light.md` | Aktif |
| `REF-025` | `R` Bumper Ujung Rel Dermaga — standar *rail buffer stop* crane dermaga & shiploader (Gantrex / Rawie) | Standar (`📐`/`👤`/`❓`) | `referensi/kartu/rail-buffer.md` | `spek/rail-buffer.md` | Aktif |
| `REF-026` | `RP` Lubang Bongkar Truk (*Receiving Pit*) — *drive-over grain pit*, kisi baja, konveyor penarik & kanopi (GSI / Sukup / Brock) | Standar (`📐`/`👤`/`❓`) | `referensi/kartu/receiving-pit.md` | `spek/receiving-pit.md` | Aktif |
| `REF-027` | `WL` Wheel Loader Curah — Caterpillar 950 & Komatsu WA380-8 dengan *grain bucket* `5,0 m³` | Datasheet (`📐`/`👤`/`❓`) | `referensi/kartu/wheel-loader.md` | `spek/wheel-loader.md` | Aktif |
| `REF-028` | `GP` Pos Uji Sampel Truk (*Grain Probe*) — Gamet Apollo / JaHam & InterSystems *hydraulic pedestal probe* | Datasheet (`📐`/`👤`/`❓`) | `referensi/kartu/grain-probe.md` | `spek/grain-probe.md` | Aktif |
| `REF-029` | `GH` Gerbang, Pos & Pagar Terminal — gerbang truk 2 lajur & pagar keamanan perimeter ISPS Code | Standar (`📐`/`👤`/`❓`) | `referensi/kartu/gatehouse.md` | `spek/gatehouse.md` | Aktif |
| `REF-030` | `CB` Gedung Kontrol Terminal 2 Lantai — ruang kontrol maritim panoramik, tangga baja luar & utilitas atap | Standar (`📐`/`👤`/`❓`) | `referensi/kartu/control-building.md` | `spek/control-building.md` | Aktif |
| `REF-031` | `BU` Mobile Bagging Unit — Nectar Compac M140 / XL 120 & Chronos Richardson kontainer 20 ft kembar | Datasheet (`📐`/`👤`/`❓`) | `referensi/kartu/bagging-unit.md` | `spek/bagging-unit.md` | Aktif |
| `REF-032` | `FC` Floating Crane Ponton — Liebherr CBG 300 / CBG 350 ponton baja + spud + hopper & conveyor buang | Datasheet (`📐`/`👤`/`❓`) | `referensi/kartu/floating-crane.md` | `spek/floating-crane.md` | Aktif |
| `REF-033` | `FL` Forklift Pelabuhan — Hyster H5.0FT / Toyota 8FD50 (3 / 5 / 7 t, mast 2-tingkat, palet karung & FIBC) | Datasheet (`📐`/`👤`/`❓`) | `referensi/kartu/forklift.md` | `spek/forklift.md` | Aktif |
| `REF-034` | `FT` Truk Flatbed & Palet Karung (§208, §212–213) termasuk 21 varian kerja — Hino 500 6×4, Semi-Trailer 40 ft & Rigid 4×2 7,5 m (palet karung 50 kg / FIBC 1 t) | Datasheet (`📐`/`👤`/`❓`) | `referensi/kartu/flatbed-truck.md` | `spek/flatbed-truck.md` | Aktif |
| `REF-035` | `NB` Pelampung Alur Navigasi — IALA Region A/B (Lateral Kanan/Kiri & Perairan Aman, Ø 2,6–3,0 m, solar LED) | Standar (`📐`/`👤`/`❓`) | `referensi/kartu/nav-buoy.md` | `spek/nav-buoy.md` | Aktif |
| `REF-036` | `PB` Kapal Pandu (*Pilot Boat*) — Damen Stan Pilot 1505 / 1705 & Safehaven Interceptor 48 (deep-V 13 / 15 / 17 m, COLREG Rule 29) | Datasheet (`📐`/`👤`/`❓`) | `referensi/kartu/pilot-boat.md` | `spek/pilot-boat.md` | Aktif |
| `REF-037` | `HT` Kapal Tunda Pelabuhan (*ASD Harbor Tug*) — Damen ASD Tug 2411 / 2810 / 2813 (50 / 60 / 80 t BP, azimuth thruster, FiFi-1) | Datasheet (`📐`/`👤`/`❓`) | `referensi/kartu/harbor-tug.md` | `spek/harbor-tug.md` | Aktif |
| `REF-038` | `VT` Menara Radar VTS — standar IALA V-128 & ICAO Annex 14 (22 / 27 / 32 m, ruang kontrol kaca 360° miring, radar X-band) | Standar (`📐`/`👤`/`❓`) | `referensi/kartu/vts-tower.md` | `spek/vts-tower.md` | Aktif |
| `REF-039` | `MS` Tumpukan Material & Palet — adaptasi Portacaba (`site.js`, `plant.js`, `gc-vehicles.js`) ke skala 1:1 m (rebar, pipa, coil, batako, palet) | Referensi proyek (`📐`/`👤`) | `referensi/kartu/material-stack.md` | `spek/material-stack.md` | Aktif |
| `REF-040` | `WH` Gudang Logistik, Cross-Dock & Cold Store — adaptasi Portacaba (`airside.js`, `warehouse-shared/world.js`) atap sawtooth & loading dock 1,2 m | Referensi proyek (`📐`/`👤`) | `referensi/kartu/logistics-warehouse.md` | `spek/logistics-warehouse.md` | Aktif |
| `REF-041` | `OB` Gedung Kantor Staf Pelabuhan — 4 tipologi (Administrasi Modern, Operasional Industri, Modular Portacabin, Fasilitas Staf/Kantin) + parameter tingkat/lebar/kedalaman & opsi area parkir | Standar (`📐`/`👤`/`❓`) | `referensi/kartu/port-office.md` | `spek/port-office.md` | Aktif |
| `REF-042` | `JV` Kapal Tanker Jahre Viking, ULCC 458,45 m | Lembar kapal dan foto (📐/📷/👤/❓) | `referensi/kartu/jahre-viking.md` | `spek/jahre-viking.md` | Aktif |
| `REF-043` | `TR` Tumbuhan Jalan & Kantor Pelabuhan — 6 spesies (Ketapang Kencana, Palem Raja, Glodokan Tiang, Tabebuya, Trembesi Parkir, Semak/Pot Kantor) + 4 alas tanam & parameter penuh | Standar (`📐`/`👤`/`❓`) | `referensi/kartu/port-vegetation.md` | `spek/port-vegetation.md` | Aktif |
| `REF-044` | `PD` Dekorasi & Perlengkapan Pelabuhan — 17 variasi dalam 4 kategori (Cone/Patok/Barikade, Jalan/Rambu/Bollard, K3/Darurat, Halaman Kantor/Utilitas) dalam 1 tab aset | Standar (`📐`/`👤`/`❓`) | `referensi/kartu/port-decor.md` | `spek/port-decor.md` | Aktif |
| `REF-045` | `SW` Trotoar & Kanstin Jalan Pelabuhan — 4 bentuk (Lurus, Tikungan 90° Fillet, Pulau Median Ujung Bulat, Turunan Zebra Cross Ramp) + parameter penuh | Standar (`📐`/`👤`/`❓`) | `referensi/kartu/sidewalk.md` | `spek/sidewalk.md` | Aktif |
| `REF-046` | `PV` Kendaraan Staf, Patroli & Servis Pelabuhan — 5 tipe bodi, kontur §207 (Double Cabin Patroli/Teknisi, SUV Kantor, Van Shuttle/Ambulans, Road Sweeper, Pemadam Ringan) | Standar (`📐`/`👤`/`❓`) | `referensi/kartu/port-vehicle.md` | `spek/port-vehicle.md` | Aktif |
| `REF-047` | `SP` Pos Jaga & Pemeriksaan Pelabuhan — 5 variasi pos kecil (Pemeriksaan + Palang 1 Lajur, Lalu Lintas 360°, Dermaga ISPS, Loket Muatan/Tally, Pejalan Kaki + Turnstile) | Standar (`📐`/`👤`/`❓`) | `referensi/kartu/guard-post.md` | `spek/guard-post.md` | Aktif |
| `REF-048` | Sistem tali proyek, contoh tunda HT ↔ kapal curah K | 📷 Dua tangkapan layar simulasi dan 👤 arahan pengguna | `referensi/kartu/sistem-tali.md` | `R-ROPE-01` | Aktif |
