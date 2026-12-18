# Spesifikasi Aset — `WH` Gudang Logistik, *Cross-Dock* & *Cold Store* (`simpan/logistics-warehouse`)

- **Kode QC:** `WH` | **ID:** `logisticsWarehouse` | **Sumber:** `REF-040` (adaptasi Portacaba `buildToyCargoTerminal` & `warehouse-shared/world.js` ke skala 1:1 m & gaya realistis industri bersih).
- **Orientasi:** panjang gedung sepanjang `X`, muka *loading dock* & apron truk menghadap `+Z`, alas tepat di `y = 0` (`👤`).

## Varian & Dimensi Utama (`📐`)
- **Lantai *loading dock*:** `+1,20 m` di atas apron beton (`y = 0,06 m`); bukaan pintu sektional `3,0 × 3,2 m` (`y = 1,20 .. 4,40 m`), jarak antar *bay* `6,5 m`, margin tepi `4,5 m`.
1. **`hub` (Hub Logistik):** default `3` *dock* (`28,5 × 20,0 × 10,6 m`), atap *sawtooth* 2 modul berkaca *clerestory*, aksen Biru Maritim.
2. **`crossDock` (Cross-Dock):** default `6` *dock* (`48,0 × 24,0 × 10,6 m`), atap *sawtooth* 3 modul berkaca *clerestory*, aksen Abu Baja.
3. **`coldStore` (Cold Store `-18 °C`):** default `3` *dock* (`28,5 × 22,0 × 11,2 m`), atap putih reflektif + panel *clerestory* berinsulasi + tirai strip PVC dingin + **4 unit *chiller* kondensor atap** dengan kipas berputar.
4. **`transitShed` (Transit Shed Lebar `100×40 m`):** adaptasi Portacaba `refactor/port-standalone` (`buildToyTransitShed` v6) — `4` pintu kargo per sisi (`8` pintu total `D1..D8`, `6,0 × 5,6 m`) pada dua sisi panjang (`±Z`), atap pelana *standing seam*, panel *skylight* berbingkai, monitor ventilasi bubungan + **turbin angin atap berputar** (`turbineSpin`), 2 penangkal petir, kisi ventilasi dinding atas, kanopi + batang tarik, lampu sorot, bollard kuning, & 4 pintu personel ujung.
5. **`transitShedMed` (Transit Shed Sedang `64×30 m`):** varian ringkas `3` pintu per sisi (`6` pintu total `D1..D6`), tinggi dinding `12 m`.

## Komponen, Joint & Socket
- **Struktur:** apron truk + marka kuning + pipa pemandu roda, pondasi beton `1,20 m` (atau *plinth* `0,34 m` untuk Transit Shed), dinding panel baja berusuk + pilaster sudut, atap *sawtooth* / pelana *standing seam* + talang + pipa hujan, pintu personel, panel listrik di `-X`.
- **Dock:** ruang dalam berpalet + lampu LED, pelat *dock leveler*, 2 bumper karet, bantalan *dock shelter*, kotak drum & pintu *roll-up*, lampu sinyal merah/hijau, papan nomor `D1..Dn`, papan nama gudang, bollard pengaman.
- **Joint:** `doorOpen` (`0..1`), `dockSignal` (`0..1`), `chillerFan` (`0..360°`, khusus `coldStore`), `turbineSpin` (`0..360°`, khusus `transitShed`/`transitShedMed`).
- **Socket:** `groundBase` (`ground_pad`), `dockBay1` (`truck_lane`), `dockBayCenter` (`truck_lane`), `powerIn` (`power_feed`).
