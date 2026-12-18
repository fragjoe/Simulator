```text
REF-040  Portacaba logistics warehouses & Multipurpose Transit Shed (airside.js, warehouse-shared/world.js, refactor/port-standalone gc-clean-bulk.js)
  jenis       : referensi proyek (adaptasi skala 1:1 m) | tanggal: 2026-12-16
  menunjukkan : 5 preset gudang: Harbor Hub, Cross-Dock, Cold Store (sawtooth + loading dock) & Multipurpose Transit Shed 100×40 m / 64×30 m (atap pelana + skylight + turbin angin)
  arah depan  : +Z (deretan pintu loading dock & apron truk), panjang di X, alas y = 0 [👤]
  ukuran      : Hub 28,5×20×10,6 m (3 dock); Cross-Dock 48×24×10,6 m (6 dock); Cold Store 28,5×22×11,2 m (3 dock) [📐]
  massa utama : pondasi beton dock 1,2 m + dinding panel baja berusuk + atap gigi gergaji (sawtooth) + unit chiller atap [📐]
  proporsi    : lantai dock +1,20 m, pintu sektional 3,0×3,2 m per 6,5 m pitch, apron truk 6,2 m [📐]
  palet       : dinding abu terang #d5dbe2/#e4e8ed, atap baja #43556b (putih #e6ebf0 untuk Cold Store), trim #2f3b49, keselamatan #dfa60c [📐]
  fitur wajib :
    - [x] atap sawtooth dengan kaca clerestory (panel insulasi untuk Cold Store) [📐]
    - [x] loading dock +1,20 m lengkap dengan bumper karet, shelter, dock leveler, pintu roll-up animasi, lampu sinyal & pelat D1..Dn [📐]
    - [x] unit chiller atap dengan kipas berputar & tirai strip PVC khusus Cold Store [📐]
  diambil     : adaptasi penuh dari gaya toy Portacaba ke realistis industri bersih [👤]
  dipakai di  : spek/logistics-warehouse.md
  belum jelas : opsi gerbang dock dua sisi (front+back cross-dock) bisa ditambah nanti bila skenario membutuhkan [❓]
```
