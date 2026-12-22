# Membaca ombak dan jejak kapal dari dua sudut

Pelajaran dari Dunia di Client dan Studio, 23 Desember 2026. Rincian pengujian ada di [HISTORI §203–204](../../catatan/HISTORI.md). 👤 Dari atas, jejak putih terlihat jelas. Saat kamera turun mendekati permukaan, jejak yang sama hampir hilang.

**Lihat batas air dengan lambung.** 📷 Jika kilau bergerak sementara garis air tetap lurus, periksa apakah riak ikut mengubah tinggi permukaan. Untuk jejak di belakang kapal, lihat apakah puncak air memotong pantulan buritan. Dua pemeriksaan ini membantu membedakan bentuk gelombang dari pola cahaya.

## Mengenali sumber efek

| Yang terlihat | Cara memeriksanya di simulator |
|---|---|
| Ombak di luar lintasan | 📐 Matikan **Gerak dan jejak kapal**. Ombak lingkungan tetap ada dan mengikuti pengatur **Ombak**. |
| Dua lengan V | 📐 Saat kapal lewat, puncak di kedua sisi makin menjauh dari jalur kapal. Jejak lama tetap di lokasi yang sudah dilewati saat kapal berbelok. |
| Air bergolak di tengah | 📐 Pada kapal bermesin, setel **Ombak** ke 0% untuk memisahkan gerak pusaran dari ombak lingkungan. Tongkang yang ditarik hanya meninggalkan gelombang lambung dan buih. |
| Buih di garis air | 📷 Amati batas putih ketika sarat kapal berubah. Batasnya mengikuti irisan lambung dengan air. |
| Percikan di atas air | 📷 Ujung haluan kapal pandu yang terangkat bisa berada di luar air. Titik awal percikan mengikuti bagian yang terendam pada sarat saat itu. |

## Cara membandingkan revisi

1. 📐 Samakan kapal, muatan, kecepatan, waktu, kekuatan ombak dan posisi kamera untuk tiap pasangan gambar. Catat persentase ombak. Perbandingan §203–204 memakai **38%**.
2. 📷 Lihat dari atas untuk memeriksa lebar dan arah jejak. Turunkan kamera ke dekat muka air untuk melihat tinggi puncak dan kontras buih. Pada uji kapal curah, kamera samping sekitar 1,6 m dan kamera belakang 2,7 m di atas muka air rata-rata.
3. 📷 Bandingkan efek aktif dan mati di posisi yang sama. Dalam proyek ini, mempertebal semua buih membuat tiga pita putih dari atas. Mengurangi pantulan langit pada buih dan menyesuaikan kontras menurut sudut pandang memperjelas jejak dari bawah.
4. 📐 Uji maju, mundur, melambat, berhenti dan jeda. Saat berhenti, percikan mereda dan jejak lama memudar. Saat jeda, waktu yang sama menghasilkan bentuk air yang sama. Mematikan efek langsung menghapus riwayat jejak.
5. 📐 Untuk memastikan relief bergerak, ukur tinggi air pada titik yang sama di dua waktu. Warna piksel yang berubah saja belum membuktikan adanya gerak vertikal. Ulangi di WebGPU dan WebGL2.

## Pelajaran untuk penerapan lain

- 📐 Rapatkan kisi dekat kamera dan pertahankan fase ombak di koordinat dunia agar pola tetap di tempat ketika kamera bergeser. Satukan titik pada batas dua tingkat kerapatan untuk mencegah celah.
- 📐 Pada §203, jumlah segitiga air turun dari 324.000 menjadi 195.848. Waktu gambar air yang baru masih bervariasi. Ukur versi lama dan baru bergantian pada kamera dan resolusi yang sama sebelum menyimpulkan perubahan kecepatan.
- ❓ Jumlah lapisan gelombang, tinggi puncak, laju peluruhan jejak dan ukuran percikan merupakan pilihan visual simulator. Angka tersebut belum dikalibrasi dengan pengukuran laut atau kapal sebenarnya.

Jejak implementasi ada di [kisi laut](../../src/dunia/kisi-laut.js), [gelombang](../../src/dunia/gelombang.js), [riwayat jejak](../../src/dunia/jejak-kapal.js), [irisan lambung](../../src/dunia/buih-lambung.js) dan [percikan](../../src/dunia/percikan-kapal.js).
