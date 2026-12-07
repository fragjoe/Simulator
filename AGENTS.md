# AGENTS.md: aturan untuk agen AI (Antigravity, Claude Code, Codex, dll.)

## 0. Baca dulu
1. `KONTEKS.md`: ringkasan proyek, keputusan, status, langkah berikutnya.
2. `catatan/HISTORI.md`: arsip lengkap. **Buka hanya bagian yang dirujuk** (§N), jangan baca seluruhnya.

Balas user dalam **bahasa Indonesia sederhana**. User awam 3D dan **tidak mengubah kode**.

## 1. Aturan kerja (wajib)
- **Jangan bertindak tanpa instruksi.** Jangan langsung mengerjakan revisi atau langkah berikutnya. Usulkan dulu, lalu tunggu "ya / lanjut / kerjakan" dari user.
- **Kerjakan hanya yang diminta.** Kode QC seperti `P:jalanPuncak` berarti hanya bagian itu.
- **Verifikasi lewat teks**, bukan screenshot: hitung, raycast, dan cek lewat JS di tab browser terpisah atau Node. Ambil screenshot hanya jika user meminta. Jangan mengganggu tab viewer milik user.
- **Tandai sumber** setiap bentuk, ukuran, atau fakta: 📷 gambar referensi, 📐 standar/datasheet, 👤 pengalaman user, ❓ asumsi. Asumsi juga ditandai di komentar kode (`// ❓ asumsi: …`).
- **Pertanyaan berulang:** jika user bertanya hal yang mekanismenya sudah pernah dibahas, sebutkan dulu bagian HISTORI-nya dan benang merahnya.
- **Jujur soal hasil:** laporkan yang gagal atau belum dicek. Jangan menulis "sudah jalan" tanpa bukti.
- **Hemat token:** perubahan kecil langsung di file yang tepat, jangan membaca ulang file besar tanpa alasan.
- **Keamanan:** jangan pakai atau menyarankan `--dangerously-skip-permissions` atau mode lewati-izin sejenis.
- **Catatan:** setelah satu langkah selesai, perbarui `KONTEKS.md` (status) dan tambahkan bagian baru di `catatan/HISTORI.md` bila ada pelajaran baru. Diskusi gaya low-poly tidak dicatat.

## 2. Menjalankan
```bash
python serve.py 5173
```
Buka `http://localhost:5173`. Server tanpa cache dan **live reload**: halaman memuat ulang otomatis saat file `.js/.css/.html` berubah. Bisa dipakai di Mac (`python3`) maupun Windows (`py` / `python`).

## 3. Konvensi kode
- Three.js prosedural murni: **tanpa file .glb atau tekstur dari luar**.
- Skala **1 unit = 1 meter**. Bevel minimum `BEVEL = 0.01` (1 cm), hanya di tepi yang terlihat.
- Helper ada di `src/core/helpers.js` (`rbox`, `lathe`, `tube`, `extrude`, …). Peringatan: `extrude` saat ini membesarkan bentuk 2 cm, jadi perbaiki dulu sebelum dipakai.
- Material bersama ada di `src/core/materials.js`.
- Setiap aset adalah turunan class `Asset` (`src/core/asset.js`), yang menyediakan:
  - `params` (ukuran/varian) dan `addJoint(name, {obj, type:'rot'|'pos'|'fn', axis, min, max, value, unit, apply, pivots})`;
  - `sockets` (titik sambung bernama) dan `demo(t)` (gerak looping, t = 0..1);
  - opsional: `onUpdate`, `focus`, `hideGround`.
- Aset didaftarkan di `REGISTRY` dalam `src/viewer/viewer.js`. Kode aset satu huruf: C container, B bollard, F fender, D dermaga, P pemecah ombak.
- Nama bagian (`mesh.name`) menjadi kode QC, jadi beri nama yang bermakna.
- Pakai seed (mulberry32) untuk variasi acak. Jangan pakai `Math.random()` atau `Date.now()` di geometri/animasi, agar render tetap deterministik.
- Rencana: ID kode bahasa Inggris + label tampilan bahasa Indonesia (belum diterapkan; lihat KONTEKS §7).

## 4. Yang tidak boleh di-commit
Lihat `.gitignore`: `out/` (hasil render), cache, file sistem, dan setelan lokal agen.
