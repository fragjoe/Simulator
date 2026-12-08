# Profil Proyek Simulator 3D

> Pengaturan bersama proyek. Semua aset, skill, dan skenario mengacu ke profil ini.

## 1. Identitas & Tujuan

- **Domain saat ini:** industri maritim & pelabuhan (pelabuhan *custom*, tidak meniru pelabuhan tertentu).
- **Alur (*flow*) pertama:** bongkar muat curah kering.
- **Hasil akhir:** video edukasi (format landscape utama) yang dirender offline dari skenario. Web interaktif hanya untuk pihak yang berhak akses.
- **Visi jangka panjang:** pola kerja dan skill dirancang agar bisa dipakai ulang lintas industri (militer, pabrik, gudang, sejarah) dan lintas alat. Fokus saat ini tetap maritim.

## 2. Gaya, Skala & Aturan Teknis Inti

- **Gaya visual:** **"realistis industri bersih"** — bentuk struktural asli (bukan balok pejal), proporsi nyata, detail mekanis & sambungan terlihat jujur, warna industri natural, permukaan bertekstur prosedural halus (tanpa karat/kotor berat), didukung pencahayaan pelabuhan & bayangan sudut GTAO. *(Menggantikan gaya awal toy-realistis sejak §66).*
- **Prosedural murni:** Three.js murni dari kode, **tanpa file model `.glb` dan tanpa tekstur dari luar** (tekstur permukaan dibuat prosedural deterministik via `CanvasTexture` di `src/core/materials.js`).
- **Skala:** `1 unit = 1 meter`.
- **Standar bevel per material (`BEVEL_PRESET`):** memakai preset bevel sesuai jenis bahan di `src/core/helpers.js` (`plate` 0,8 cm, `steel` 1,5 cm, `structural` 2 cm, `castIron` 2,5 cm, `rubber` 3,2 cm, `concrete` 2,5 cm; `BEVEL = 0.01` tetap menjadi batas bawah umum; pelat tipis/corrugated boleh dikecualikan bila dicatat).
- **Deterministik:** semua variasi acak wajib memakai *seed* (`mulberry32`). Dilarang memakai `Math.random()` atau `Date.now()` pada geometri maupun animasi agar render frame demi frame selalu sama.
- **Aset *rig-ready*:** setiap aset memiliki `params` (varian/ukuran), `joints` (bagian bergerak beserta batas min/max), `sockets` (titik sambung bernama), dan `demo(t)` (gerak berulang `t = 0..1`).
- **Konvensi arah dermaga & kapal (`👤`):** `y = 0` muka air rata-rata, `+Z` sisi laut, `-Z` sisi darat, panjang dermaga di sumbu `X`; kapal: `+X` haluan (*bow*), `-X` buritan (*stern*), `-Z` kiri (*port*, menempel dermaga), `+Z` kanan (*starboard*, sisi laut), `+Y` atas.

## 3. Bahasa & Penamaan

- **Di dalam kode (ID):** bahasa Inggris (`camelCase`), misalnya nama mesh, parameter, joint, dan socket.
- **Di tampilan viewer & rilis (label):** bahasa Indonesia yang sederhana. Untuk rilis, memakai nama umum *part* di lapangan.
- **Penyimpanan dari preview:** label tampilan dan angka parameter boleh disimpan dari preview; ID kode tidak diubah dari preview.

## 4. Mesin Render & Lingkungan Kerja

- **Mesin sekarang:** WebGL (Three.js 0.160) untuk viewer utama.
- **Arah realistis:** WebGPU + TSL (untuk partikel curah dengan *compute shader*, dunia besar, dan shader lingkungan). Uji performa di PC Windows + RTX dicatat sebagai uji coba menyusul.
- **Larangan shader:** jangan menulis kode GLSL sendiri; gunakan material standar atau TSL saat bermigrasi nanti.
- **Lingkungan kerja hybrid:** Windows 11 (PC rumah, RTX 5060 Ti) dan Mac (kantor). Semua kode dan skrip harus berjalan di keduanya.

## 5. Keputusan yang Masih Tertunda (❓)

| Hal | Status | Catatan |
|---|---|---|
| Standar bevel per material | ✅ diterapkan (`BEVEL_PRESET`) | Ditetapkan di `src/core/helpers.js` (§66); pengecualian pelat tipis/corrugated dicatat di spek masing-masing aset. |
| Default `dindingPuncak` pemecah ombak | ❓ belum diputuskan | Kemungkinan mati secara default sesuai pengalaman user (👤). |
