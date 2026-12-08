# Penanda Nyata (pelengkap `R-DETAIL-01`)

Detail kecil ada **agar benda terlihat nyata**. Mata penonton langsung curiga bila sebuah benda tidak punya sambungan, ketebalan, atau kelengkapan kecil, walau tidak sadar alasannya. User sering hanya merasa "kok gak nyata ya" tanpa bisa menyebut detailnya. File ini menerjemahkan rasa itu menjadi hal yang bisa dibuat dan dicek.

**Patokan:** *Kalau detail ini dihapus, apakah penonton (pada jarak kamera adegan) akan merasa bendanya palsu atau seperti mainan?* Ya → buat. Tidak → lewati.
Batas jumlahnya mengikuti status *hero*/latar (`R-DETAIL-01`) dan anggaran (`R-PERF-01`). Semua dibuat lewat geometri & material prosedural (tanpa tekstur luar).

---

## A. Penanda umum (semua benda)

| Penanda | Contoh | Kalau tidak ada, terlihat… |
|---|---|---|
| **Sambungan** | Baut, las, garis panel, flens | Seperti dicetak satu blok plastik |
| **Ketebalan & tepi** | Bevel, bingkai, ambang, bibir pelat | Seperti kertas atau kotak tajam |
| **Kedalaman (masuk/menonjol)** | Bukaan masuk ke dinding, rusuk menonjol | Seperti stiker ditempel |
| **Skala manusia** | Tangga, pagar, pegangan, pintu | Tidak jelas besar-kecilnya |
| **Bagian gerak** | Engsel, pivot, pengunci, stopper | Seperti tidak bisa dipakai |
| **Kelengkapan kecil** | Lampu, rambu, kotak listrik, pipa, kabel | Kosong dan terlalu bersih |
| **Penopang** | Bracket, kaki, pelat dasar | Melayang "secara gaib" (lihat `R-MATE-01`) |
| **Variasi wajar** | Warna/kilap beda per bahan, sedikit tak seragam (pakai *seed*) | Seragam seperti hasil komputer |

## B. Bukaan: jendela, pintu, palka

Bukaan paling cepat terlihat "palsu" karena mata terbiasa melihatnya sehari-hari.

| Penanda | Jendela | Pintu | Palka |
|---|---|---|---|
| **Masuk ke dinding** (bukan kotak ditempel di permukaan) | Kaca sedikit masuk dari bingkai | Daun pintu masuk dari kusen | Tutup duduk di atas ambang (*coaming*) |
| **Bingkai & tepi** | Bingkai + ambang bawah, sudut membulat (jendela kapal) | Kusen + ambang tinggi (kedap cuaca) | Bibir panel + karet seal |
| **Pembagi** | Tiang pembagi kaca bila jendela lebar | Engsel terlihat | Garis sambung antar-panel |
| **Kaca tidak pekat** | Memantulkan langit, sedikit tembus/gelap bertingkat, bukan kotak hitam/biru rata | Kaca kecil di pintu (bila ada) | — |
| **Pelindung cuaca** | Lis/talang di atas jendela; *visor* & wiper di anjungan | Pegangan/pengunci tuas (*dog*) | Klem/baut tepi, engsel, mata angkat, lubang tiris |
| **Isi di baliknya** (*hero* saja) | Siluet tirai/ruangan gelap | — | Bagian dalam palka gelap, bukan air/langit |

## C. Cara pakai

1. **Spek (agen):** untuk setiap part, periksa tabel A dan B lalu tulis **daftar detail usulan** di spek dengan label `📐`/`❓`. User cukup mencoret atau menyetujui; yang disetujui menjadi "fitur wajib".
   Tip mencari ide: tanyakan fungsi part (cara disambung, dibuka, dirawat, dipakai orang, kena cuaca). Ini hanya alat bantu; patokannya tetap tampilan.
2. **QC visual (user):** bila terasa "gak nyata", cocokkan dengan baris tabel lalu tulis kode QC, misalnya:
   ```text
   K:cabinWindowGlass [Minor] penanda nyata: kaca pekat rata, tidak masuk ke dinding
   K:hatchCover [Minor] penanda nyata: sambungan (baut/klem tepi) tidak ada
   ```
3. Penanda baru yang ditemukan saat QC dicatat dulu di `catatan/temuan.md`, lalu ditambahkan ke tabel ini setelah disetujui user.
