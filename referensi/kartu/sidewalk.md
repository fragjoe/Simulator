# Kartu Referensi: `SW` Trotoar & Kanstin Jalan Pelabuhan (`REF-045`)

> Dipakai di `spek/sidewalk.md`. Indeks utama ada di `referensi/katalog.md`.
> Disusun dari standar trotoar & kanstin jalan pelabuhan/industri Indonesia (lebar 1,2–3,5 m, kanstin chamfer 0,22 m belang 0,80 m per warna, ubin pemandu kuning, kisi tali air drainase, lubang pohon, & turunan zebra cross).

```text
REF-045  port-sidewalk-curb-modular-4-shapes
  jenis       : modul trotoar & kanstin jalan pelabuhan berparameter lengkap (4 bentuk: Lurus, Tikungan 90° Fillet, Pulau Median Ujung Bulat, Turunan Zebra Cross Ramp) [📐/👤/❓] | tanggal: 2026-12-18
  menunjukkan : kanstin pracetak ber-chamfer menghadap jalan (+Z), dek permukaan (beton nat / paving blok / + guiding block kuning), bibir penahan belakang, kisi tali air drainase berengsel, lubang tanam pohon berkisi akar (tree grate), serta opsi pagar pejalan kaki / patok bollard
  arah depan  : panjang sepanjang X, sisi kanstin menghadap jalan (+Z), belakang trotoar (-Z), alas menapak tepat di y = 0 [👤]
  ukuran      : panjang 4–28 m, lebar 1,2–3,5 m, tinggi kanstin 0,12–0,22 m (lebar kanstin 0,22 m selaras src/dunia/jalan.js), belang 0,80 m/warna, ubin guiding block 0,30 m, kisi drainase 0,62×0,34 m, tinggi pagar 1,00 m [📐/❓]
  palet       : kanstin belang hitam-putih / kuning-hitam / beton polos, beton nat abu terang #c4c7ca, paving blok interlocking, ubin pemandu kuning #e2b21d, besi cor gelap M.darkSteel, pagar galvanis + rel atas kuning [📐]
  fitur wajib :
    - [ ] 4 bentuk modul sejati (Lurus, Tikungan 90°, Pulau Median, Turunan Zebra Cross Ramp) dengan kanstin chamfer mulus [👤]
    - [ ] Pagar/bollard otomatis membuka celah pada turunan Zebra Cross Ramp [📐]
    - [ ] Kisi tali air drainase punya engsel buka-tutup (joint drainGrateOpen) & 3 socket sambung (groundBase, endLeft, endRight) [📐]
  diambil     : kebutuhan user untuk mengecek bentuk trotoar dari dekat di Viewer & memainkan parameternya [👤]
  dipakai di  : spek/sidewalk.md
  belum jelas : integrasi langsung ke src/dunia/jalan.js menunggu QC visual user di Viewer
```
