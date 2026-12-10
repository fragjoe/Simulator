# Kartu Referensi: `L` Shiploader Dermaga (`REF-019`)

> Dipakai di `spek/shiploader.md`. Indeks utama ada di `referensi/katalog.md`.

```text
REF-019  shiploader-rel-biji-bijian-neuero-buhler-portaload-thyssenkrupp-cimbria
  jenis       : katalog/halaman produk pabrikan [📐] | tanggal: 2026-12-10
                - NEUERO Grain Ship Loader (katalog nauticexpo, 1 hlm)
                - Bühler Portaload (mobile/rel & stasioner) + Portalink (brosur dam.buhlergroup.com)
                - thyssenkrupp Shiploader Qinhuangdao (lembar data PDF)
                - Bruks Siwertell halaman "ship loading"
                - Cimbria Moduflex loading chute (brosur PDF)
  menunjukkan : angka utama & daftar gerak; TIDAK ada foto/gambar ukur yang dicerna (sudut kamera belum ada ❓)
  arah depan  : berjalan menyusuri rel sejajar dermaga (sumbu X); slew = 0° boom menghadap laut +Z; +Y atas;
                y = 0 lantai dermaga [👤 konvensi model-domain.md]
  ukuran      :
    - NEUERO Grain Ship Loader: 800 TPH, boom 24,5 m, tinggi total 34,0 m, kapal 12.000–65.000 DWT;
      gerak: berjalan (travel), memutar (slew), pipa muat teleskopik naik-turun + kick-in/kick-out [📐]
    - Bühler Portaload rel: 1.400 / 2.000 / 2.800 TPH; boom 28 / 32 / 36 m untuk kapal 80k / 100k / 120k DWT;
      pilon tegak melengkung + tali penggantung boom (cable suspension), gantry conveyor, boom belt conveyor,
      diumpan conveyor dermaga lewat titik transfer tetap ATAU tripper car; spout vertikal naik-turun,
      opsi dust suppressor / aspirasi [📐]
    - thyssenkrupp Qinhuangdao (batu bara, pembanding skala besar): gauge rel 21 m, jarak roda sudut 19 m,
      jangkauan ujung shuttle 17–39,5 m, luffing kerja -12°..+15°, boom teleskopik rack-pinion, trimming spoon ±180° [📐]
    - Bruks Siwertell: tripper berjalan di rel & DITARIK oleh shiploader; kabin di lengan sejajar boom ikut slew;
      chute teleskopik otomatis mengikuti tinggi muatan; spout bellows berdinding ganda / cascade [📐]
    - Cimbria Moduflex: chute dari deretan kerucut Ø300–800 mm, digantung 3 tali winch (3 drum) agar turun rata,
      tali pengaman kendur/tegang, rok debu (dust skirt) + sangkar pelindung + sensor level, lubang aspirasi Ø150 mm [📐]
  massa utama :
    1. Portal/gantry berkaki 4 di atas 2 rel + bogie roda rel tiap kaki [📐 Qinhuangdao "portal travel gears"]
    2. Menara/pilon + cincin putar (slewing) + kabin operator [📐]
    3. Boom rangka panjang berisi belt conveyor tertutup + jalan servis, digantung tali dari puncak pilon,
       lengan pengimbang + counterweight di belakang [📐 Portaload / ❓ bentuk detail]
    4. Chute teleskopik vertikal di ujung boom + kepala muat anti-debu [📐 Cimbria/Neuero]
    5. Gantry conveyor miring + tripper car di conveyor dermaga (umpan dari silo) [📐 Bühler/Siwertell]
  proporsi    : tinggi total ≈ 1,4 × panjang boom (Neuero 34 / 24,5) [📐]; sisanya ❓ (tanpa gambar ukur)
  palet       : ❓ belum ada foto; usul putih-abu industri + aksen biru tua + pagar kuning keselamatan
  fitur wajib :
    - [ ] 4 gerak dasar: travel, slew, luff, chute teleskopik (+ kick chute Neuero) [📐]
    - [ ] Boom conveyor TERTUTUP (biji tidak kena hujan) [📐]
    - [ ] Chute kerucut bertumpuk digantung 3 tali + rok debu di bawah [📐]
    - [ ] Tripper ditarik shiploader di conveyor dermaga [📐]
    - [ ] Kabin operator ikut slew, menghadap ujung boom [📐]
  diambil     : daftar gerak & rentang angka di atas; jenis umpan (tripper)
  dipakai di  : spek/shiploader.md
  belum jelas : gauge rel shiploader biji-bijian ukuran kecil–sedang, tinggi portal, letak pivot boom,
                bentuk persis pilon/counterweight, kecepatan gerak (semua ❓); butuh foto sudut samping & ¾
```

Sumber:
- https://pdf.nauticexpo.com/pdf/neuero-industrietechnik-gmbh/grain-ship-loader/30591-102460.html
- https://dam.buhlergroup.com/asset/e462e1f0454842c388a32c2fbeee8852
- https://ucpcdn.thyssenkrupp.com/_legacy/UCPthyssenkruppBAIS/assets.files/products___services/mining_systems/materials_handling/shiploaders/shiploader-qinhuangdao_koordinaten.pdf
- https://bruks-siwertell.com/ship-loading
- https://www.cimbria.com/wp-content/uploads/sites/cimbria/2025/05/Loading_Chute_Ship_Stckpiling-GB.pdf
