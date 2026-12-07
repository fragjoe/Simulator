# Aturan Label Asal Fakta, Bentuk, dan Ukuran (`R-SRC-01`)

Setiap ukuran, bentuk, proporsi, warna, parameter, maupun fakta lapangan yang masuk ke **kartu referensi**, **lembar spesifikasi**, **pengetahuan domain**, dan **kode** wajib mencantumkan salah satu dari 4 label berikut.

| Label | Sumber | Kapan dipakai | Contoh penulisan |
|---|---|---|---|
| 📷 | **Gambar referensi** | Diambil langsung dari foto, video, atau diagram acuan. **Jika menaksir ukuran dari gambar, wajib sebutkan penggaris pembandingnya** (misal tinggi orang, ukuran truk, kontainer). | `Tinggi hopper ±6 m [📷 penggaris: truk di sampingnya]` |
| 📐 | **Standar / datasheet** | Diambil dari standar resmi (ISO, SNI, PIANC), brosur/datasheet pabrikan, atau manual teknis. | `Panjang ISO 20ft = 6,058 m [📐 ISO 668]` |
| 👤 | **Pengalaman user** | Pengamatan langsung di lapangan atau keputusan/arahan eksplisit dari user. | `Puncak pemecah ombak tanpa dinding beton [👤 pengalaman user]` |
| ❓ | **Asumsi** | Perkiraan sementara karena belum ada bukti 📷, 📐, atau 👤. Harus mudah ditemukan untuk diverifikasi nanti. | `Tebal pelat hopper 0,02 m [❓ asumsi]` |

## Aturan Penandaan di Kode

- Setiap angka ukuran, posisi, warna, atau batas gerak yang berstatus asumsi **wajib** diberi komentar langsung di baris kode terkait:
  ```js
  // ❓ asumsi: jarak engsel sementara sebelum datasheet masuk
  const HINGE_OFFSET = 0.04;
  ```
- Jika suatu angka kemudian terkonfirmasi oleh gambar, datasheet, atau user, ubah labelnya di `spek/<aset>.md` dan di komentar kode menjadi `📷`, `📐`, atau `👤`.
- Dilarang mengarang angka teknis (seolah-olah dari standar) tanpa sumber nyata. Jika tidak yakin, wajib tulis `❓`.
