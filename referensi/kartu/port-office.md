# Kartu Referensi — `OB` Gedung Kantor Staf Pelabuhan (`portOffice`)

```text
REF-041  Standar bangunan kantor administrasi, operasional, modular portacabin & fasilitas staf pelabuhan
  jenis       : standar desain arsitektur pelabuhan & kebutuhan user (📐/👤/❓) | tanggal: 2026-12-17
  menunjukkan : tampak ¾ depan, samping, belakang, dan atas (skala 1:1 m)
  arah depan  : +Z (fasad masuk utama & area parkir depan opsional), +X sisi kanan (parkir samping opsional),
                -X sisi kiri (tangga luar baja & rak utilitas AC), -Z belakang (utilitas MCC & jendela belakang) [👤]
  ukuran      :
    - lebar fasad X (width) : 12,0 .. 42,0 m (default per tipe 18..24 m) [👤/❓]
    - kedalaman Z (depth)   : 8,0 .. 20,0 m (default per tipe 10..12 m) [👤/❓]
    - jumlah tingkat        : 1 .. 4 lantai (modular portacabin diklamp maks 3 lantai) [📐/👤]
    - tinggi antar-lantai   : 3,40 m standar kantor (Lt.1 lobi 3,60 m adminModern); 2,85 m modular portacabin [📐]
    - petak parkir mobil    : 2,50 × 5,00 m + gang manuver 6,0 m [📐]
    - petak parkir motor    : 0,90 × 2,00 m [📐]
  massa utama :
    1. Plinth pondasi beton (y = 0 .. 0,30 m; 0,24 m modular) + tangga masuk & trotoar penghubung [📐]
    2. Bodi bertingkat 4 tipologi berbeda:
       - adminModern   : fasad panel komposit + pita kaca + sirip peneduh louver + lobi kanopi + atap parapet & chiller
       - opsIndustrial : rangka baja H-beam ekspos + panel metal berusuk + balkon/tangga luar + atap pelana rendah
       - modularOffice : susunan portacabin bertumpuk bergelombang + koridor/tangga baja luar + over-roof pelindung hujan
       - crewFacility  : selasar depan teduh lebar + meja/bangku kantin/istirahat + atap pelana overhang lebar + papan K3
    3. Zona akses & utilitas: pintu masuk ganda berengsel, tangga luar baja berpagar (sisi -X), panel MCC (-Z), AC/chiller [📐/❓]
    4. Area parkir opsional (Depan +Z, Samping +X, atau keduanya): aspal + kerb + marka mobil/motor + stopper + bollard + rambu P + lampu + kanopi baja opsional [👤/❓]
  proporsi    : plinth 0,24–0,30 m; jendela ~45–55% tinggi dinding per lantai; overhang atap 0,9–1,3 m;
                selasar crewFacility 2,4 m di +Z [📐/❓]
  palet       :
    - Korporat Biru : dinding #e5e8ec (roughness 0.78), aksen #1f5fa8 (0.45), rangka gelap #2d3239 (0.46) [❓]
    - Abu Industri  : dinding #cfd5dc (0.78), aksen #d99b18 (0.45), rangka gelap #2d3239 (0.46) [❓]
    - Krem-Hijau    : dinding #e6dfd1 (0.78), aksen #28543d (0.45), rangka gelap #2e3338 (0.46) [❓]
    - Aspal parkir  : #525357 (M.asphalt, roughness 0.94), marka #eef1f4 / kuning keselamatan #dfa60c [📐]
  fitur wajib :
    - [ ] 4 tipe gedung berbeda secara siluet, fasad, struktur, dan atap [👤]
    - [ ] Parameter jumlah tingkat (1..4), lebar (12..42 m), kedalaman (8..20 m) menyesuaikan kolom, jendela, tangga & parkir [👤]
    - [ ] Opsi area parkir (Tanpa / Depan +Z / Samping +X / Depan & Samping) + opsi kanopi parkir baja [👤]
    - [ ] Bukaan pintu berbingkai nyata (R-MESH-01), interior kerja sederhana di balik kaca (R-DETAIL-01), 0 z-fighting (R-SURF-02) [📐]
    - [ ] Joint pintu utama, pintu panel MCC, kipas AC/chiller berputar, dan sakelar lampu kantor & parkir [📐/❓]
  diambil     : prinsip PIANC / standar kantor pelabuhan & modular direksi keet + konsistensi palet CB/WH/GH
  dipakai di  : spek/port-office.md, src/assets/infrastruktur/port-office/
  belum jelas : tata letak penempatan akhir di Dunia Curah Kering (menunggu arahan user)
```
