# Kartu Referensi: `S` Silo & Gudang Biji-Bijian (`REF-016`)

> Dipakai di `spek/grain-silo.md`. Indeks utama ada di `referensi/katalog.md`.

```text
REF-016  gsi-commercial-grain-silo-flat-hopper-and-flat-storage-warehouse
  jenis       : datasheet pabrikan GSI Commercial 40-Series / Z-Tek Flat-Bottom Grain Silo & GSI / CESCO Commercial Hopper-Bottom Drive-Through Loadout Silo [📐] + konfigurasi umum gudang curah datar pelabuhan (Flat Storage Warehouse) [❓] | tanggal: 2026-12-09
  menunjukkan : silinder dinding baja galvanis bergelombang dengan tulang pengaku vertikal (external stiffeners) & wind rings, atap kerucut 30° berusuk Z-Tek + puncak datar (peak ring) penopang galeri conveyor, ventilator atap, kipas aerasi sentrifugal + saluran plenum, tangga berkurung + tangga miring atap, corong bawah 45° + menara drive-through truk (clearance ≥ 4,5 m), serta gudang curah datar ber-dinding beton bawah & pintu gerbang truk
  arah depan  : +X arah lintasan truk drive-through (selaras T Truk Curah & H Eco-Hopper), +Z sisi pintu akses & kipas aerasi menghadap kamera awal Viewer, +Y atas, y = 0 permukaan lantai dermaga/tanah [👤/❓]
  ukuran      :
    - Varian 1 — Silo Dasar Datar Komersial (acuan GSI 40-Series / Z-Tek) [📐]:
      * Diameter: 18,0 m (~60 ft; rentang nyata GSI 4,6–47,5 m); tinggi dinding (eave): 15,0 m; kemiringan atap kerucut: 30° (tinggi atap ~5,0 m → tinggi total ~20,8 m)
      * Atap berusuk Z-Tek 24–32 rusuk + cincin puncak datar (peak ring D ~2,6 m) + 6–8 ventilator atap + pagar keliling tepi atap (1,1 m)
      * Tulang pengaku vertikal luar (external stiffeners) keliling + 2 wind rings + 2 kipas aerasi sentrifugal + pintu servis bawah + terowongan buang bawah
    - Varian 2 — Silo Corong Drive-Through Truk (acuan GSI / CESCO Hopper Loadout) [📐]:
      * Diameter: 7,3 m (~24 ft; rentang loadout 15–24 ft); sudut kerucut corong: 45° (standar gandum/jagung kering)
      * Menara kaki baja H-beam + K/X-bracing: ruang kolong drive-through truk bersih tinggi 4,50 m × lebar 4,40 m (lega untuk T Truk Curah 3,45 × 2,50 m!)
      * Tinggi dinding silinder ~8,0 m → tinggi total ~17,5 m; gerbang buang bawah + belalai muat pendek + aliran tuang biji
    - Varian 3 — Gudang Curah Datar Tertutup (Flat Storage Warehouse) [❓]:
      * Ukuran: P 24,0 m × L 16,0 m × T dinding 7,0 m, atap pelana 22° (tinggi puncak ~10,5 m)
      * Dinding bawah beton penahan curah 3,2 m ber-buttress + dinding atas baja bergelombang + gerbang truk roll-up (L 4,4 m × T 4,6 m) + kanopi hujan + menara masuk puncak (ridge inlet monitor) untuk V Conveyor
  massa utama :
    1. Pondasi cincin beton / pelat beton + kaki menara H-beam (khusus hopperBottom) tepat di y = 0 [📐]
    2. Badan silinder baja galvanis bergelombang + tulang pengaku vertikal + wind rings (atau dinding beton bawah + cladding baja gudang) [📐/❓]
    3. Atap kerucut 30° berusuk + puncak datar penopang conveyor + ventilator atap + pagar keliling (atau atap pelana 22° + monitor puncak pada gudang) [📐/❓]
    4. Kelengkapan mekanis & akses: kipas aerasi + saluran plenum, tangga berkurung + bordes istirahat + tangga atap 30°, pintu servis / pintu gerbang truk, corong buang & gerbang bawah, serta gundukan biji gandum/jagung R-BULK-01 di dalam [📐/👤]
  proporsi    : Flat-Bottom: rasio diameter:eave ~1,2:1, atap 30° ~25% tinggi total; Hopper Drive-Through: kolong 4,5 m (~26%), kerucut 45° (~20%), silinder (~44%), atap 30° (~10%); Gudang: dinding beton bawah ~30%, cladding atas ~35%, atap pelana ~35% [📐/❓]
  palet       : baja galvanis perak-abu terang (#b8c0c8), rangka & tulang pengaku baja (#8a939c / #34373b), beton pondasi & dinding bawah (#b6b1a6), kipas aerasi biru/abu (#245c94 / #34373b), aksen keselamatan pagar & tangga (#dfa60c), biji gandum/jagung (#d4a84f / #e2b63b) [📐/❓]
  fitur wajib :
    - [ ] Siluet silo galvanis komersial langsung dikenali: dinding bergelombang/bercincin + deretan tulang pengaku vertikal + atap kerucut 30° berusuk + puncak datar + ventilator atap [📐]
    - [ ] Varian Hopper-Bottom: sudut corong 45° + ruang kolong drive-through bersih >= 4,50 m × 4,40 m (lega untuk T Truk Curah 3,45 × 2,50 m) [📐]
    - [ ] Varian Gudang Tertutup: dinding beton bawah ber-buttress + pintu roll-up truk buka-tutup memperlihatkan tumpukan biji R-BULK-01 (27°) di dalam [❓/👤]
    - [ ] Akses keselamatan lengkap: tangga vertikal berkurung + bordes + pagar atap 1,1 m + tangga miring atap 30° tersambung rapat (R-MATE-02) [📐]
    - [ ] 3 socket resmi model-domain.md: roofInlet (grain_intake), bottomOutlet (grain_drop), dan truckLoadBay (truck_lane) [👤]
  diambil     : memadukan GSI 40-Series/Z-Tek (Flat-Bottom), GSI/CESCO Drive-Through Loadout (Hopper-Bottom), dan Flat Storage Warehouse dalam satu aset S agar seluruh skenario penyimpanan Zona 4 di model-domain.md & taksonomi.md tercakup [📐/👤]
  belum jelas : apakah pada varian Silo Dasar Datar diinginkan sakelar mode potongan/jendela intip (atau cukup lewat pintu servis & palka atap) untuk melihat gundukan biji + sweep auger di dalam [❓]
```
