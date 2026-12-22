# AGENTS.md: aturan untuk agen AI (Antigravity, Claude Code, Codex, dll.)

## 0. Baca dulu
1. `KONTEKS.md`: ringkasan proyek, keputusan, status, langkah berikutnya.
2. `catatan/HISTORI.md`: arsip lengkap. **Buka hanya bagian yang dirujuk** (§N), jangan baca seluruhnya.

Balas user dalam **bahasa Indonesia sederhana**. User awam 3D dan **tidak mengubah kode**.

## 1. Aturan kerja (wajib)
- **Jangan bertindak tanpa instruksi.** Jangan langsung mengerjakan revisi atau langkah berikutnya. Usulkan dulu, lalu tunggu "ya / lanjut / kerjakan" dari user.
- **Kerjakan hanya yang diminta.** Kode QC seperti `P:crestRoad` atau `C:rightDoor › lockRod` berarti hanya bagian itu.
- **Verifikasi lewat teks di browser Orca** (tanpa Chromium/Playwright terpisah): pilih QC **sesuai isi perubahan** dari tabel `skills/inti/_bersama/pilih-qc.md`, jalankan via **`node tools/qc/qc.mjs`** + `cek-dokumen.mjs`.
  - Revisi bentuk satu aset cukup QC aset itu (hitungan detik). `lalin penuh` (±40 menit) hanya untuk perubahan `src/sim/` atau bila user meminta.
  - Mode **QC visual multi-sudut & *zoom*** (`qc.mjs visual <kode>`) hanya sebagai **penawaran opsional** bila user meminta. Jangan ganggu tab viewer user.
- **Tandai sumber** setiap bentuk, ukuran, atau fakta: 📷 gambar referensi, 📐 standar/datasheet, 👤 pengalaman user, ❓ asumsi. Asumsi juga ditandai di komentar kode (`// ❓ asumsi: …`).
- **Pertanyaan berulang:** jika user bertanya hal yang mekanismenya sudah pernah dibahas, sebutkan dulu bagian HISTORI-nya dan benang merahnya.
- **Jujur soal hasil:** laporkan yang gagal atau belum dicek. Jangan menulis "sudah jalan" tanpa bukti.
- **Hemat token:** perubahan kecil langsung di file yang tepat, jangan membaca ulang file besar tanpa alasan.
- **Keamanan:** jangan pakai atau menyarankan `--dangerously-skip-permissions` atau mode lewati-izin sejenis.
- **Catatan & perawatan otomatis:** setelah satu langkah/aset selesai, jalankan `node tools/qc/cek-dokumen.mjs`, lalu:
  - Perbarui `KONTEKS.md` secara **ringkas** (aset selesai maks 2–3 baris status + rujukan `§N`; pangkas rincian revisi yang sudah ada di `HISTORI.md`).
  - Tambahkan bagian baru `§N` di `catatan/HISTORI.md` bila ada pelajaran baru (bila `> 2.200` baris, tawarkan arsip bab lama). Diskusi gaya low-poly tidak dicatat.
  - Simpan kartu referensi baru ke `referensi/kartu/<aset>.md` dan baris indeksnya ke `referensi/katalog.md`.
  - Sinkronkan rujukan aturan `R-*` bila ada aturan baru dan bersihkan catatan usang.
  - Laporkan bila ada temuan `Baru` di `catatan/temuan.md` atau peluang ekstrak komponen ke `src/komponen/` (tunggu "ya" user sebelum mengubah aturan/anggaran atau memecah file besar).

## 2. Menjalankan
```bash
python serve.py 5173
```
Buka `http://localhost:5173` (Client) atau `http://localhost:5173/studio/` (Studio). Server tanpa cache dan **live reload**: halaman memuat ulang otomatis saat file `.js/.css/.html` berubah. Bisa dipakai di Mac (`python3`) maupun Windows (`py` / `python`).

## 3. Konvensi kode
- Three.js prosedural murni: **tanpa file .glb atau tekstur dari luar**.
- Skala **1 unit = 1 meter**. Bevel minimum `BEVEL = 0.01` (1 cm), hanya di tepi yang terlihat.
- Helper ada di `src/core/helpers.js` (`rbox`, `lathe`, `tube`, `pipeBetween`, `ibeam`, `gussetPlate`, `extrude`, `mergeStaticByMaterial`, `mergeStaticUpright`, …).
- Material bersama ada di `src/core/materials.js`.
- Setiap aset adalah turunan class `Asset` (`src/core/asset.js`), yang menyediakan:
  - `params` (ukuran/varian) dan `addJoint(name, {obj, type:'rot'|'pos'|'fn', axis, min, max, value, unit, apply, pivots})`;
  - `sockets` (titik sambung bernama) dan `demo(t)` (gerak looping, t = 0..1);
  - opsional: `onUpdate`, `focus`, `hideGround`.
- Aset didaftarkan di `REGISTRY` dalam `src/viewer/viewer.js`. Daftar lengkap kode aset satu huruf ada di `skills/inti/_bersama/konvensi-penamaan.md`.
- Nama bagian (`mesh.name`) menjadi kode QC, jadi beri nama yang bermakna.
- Pakai seed (mulberry32) untuk variasi acak. Jangan pakai `Math.random()` atau `Date.now()` di geometri/animasi, agar render tetap deterministik.
- **Anti-mirror 2D ↔ 3D (`R-COORD-01`):** Three.js adalah sistem tangan kanan (`+Y` atas). Saat menghadap `+Z` (Laut di atas layar), **`+X` = KIRI layar** dan **`-X` = KANAN layar**. Peta 2D dengan `+Z` di atas wajib memakai `sx = -x`, dan kamera/QC wajib cek arah kiri-kanan agar tidak terbalik cermin.
- Seluruh ID di kode wajib bahasa Inggris (`camelCase`) dan label tampilan bahasa Indonesia (`skills/inti/_bersama/konvensi-penamaan.md`).

## 4. Yang tidak boleh di-commit
Lihat `.gitignore`: `out/` (hasil render), cache, file sistem, dan setelan lokal agen.
