# TEMUAN: pola dari repo blender-skills

> Sumber: https://github.com/arjun988/blender-skills (MIT, 94 skill Blender lewat Blender MCP). Dibaca 7 Desember 2026: README, `blender-director`, `qa-review`, `hard-surface`, `collision-proxy`, `references/reference-analysis-template.md`, `references/visual-match-checklist.md`.
> Status: **T1–T5 disetujui & diterapkan** pada Tahap B langkah 5 (8 Desember 2026). **T6 & T7 ditunda** sampai skill stabil atau skrip QC otomatis benar-benar dibutuhkan. Diterapkan ke dokumen fondasi di `skills/inti/_bersama/`, `referensi/katalog.md`, dan `spek/TEMPLAT-SPEK.md`.
> Yang diambil hanya **pola/format**. Kodenya tidak dipakai (Blender, bukan Three.js). Semua angka dari repo itu tidak menyebut sumber → ❓.
> Terkait: HISTORI §45 (alur anti-slop), §49–50 (peta skill, katalog referensi), §31–32 (bevel), §22–25 (collider).

---

## Ringkasan: temuan → skill tujuan

Nomor skill mengikuti peta skill di HISTORI §49:
`0 Profil · 1 Lingkup · 2 Riset domain · 3 Model domain · 4 Spesifikasi aset · 5 Bangun aset · 6 QC anti-slop · 7 Rakit dunia · 8 Adegan · 9 Render`

| # | Temuan | Masuk ke | Bentuk penerapan |
|---|---|---|---|
| T1 | Skill pengatur rute (director) | Skill baru **"Pengarah"** di atas peta skill | Tabel rute: tanda permintaan → skill utama → skill pendukung |
| T2 | Folder `references/` dibuka hanya saat perlu | **Semua skill** (aturan format) | SKILL.md pendek + file detail terpisah |
| T3 | Templat analisis referensi | Skill **Pencatat referensi** (intake) + **4 Spesifikasi aset** | Kartu REF dan lembar spek mendapat kolom tambahan |
| T4 | Daftar cek kecocokan visual (Match/Close/Miss) | **6 QC anti-slop** | Daftar cek per kategori + ambang lulus |
| T5 | Tingkat keparahan cacat + putusan | **6 QC anti-slop** + kode QC di viewer | `Blocker/Major/Minor/Note` + `LULUS / LULUS DENGAN CATATAN / TIDAK LULUS` |
| T6 | Satu isi skill untuk banyak alat | **Struktur folder `skills/`** + rencana jual | Satu sumber, disalin ke folder tiap alat |
| T7 | Skrip cek QC otomatis (dari diskusi kita, bukan dari repo) | **6 QC anti-slop** (dipanggil juga oleh **5 Bangun**) | Skrip dua mode, keluaran laporan teks pendek; dipakai hanya jika dibutuhkan |

---

## T1. Skill "Pengarah" (router)

**Di repo itu:** `blender-director` selalu dipanggil pertama. Ia menganalisis permintaan, membuat ringkasan produksi, lalu memanggil skill spesialis secara berurutan.

**Penerapan di kita:**
- Skill `skills/inti/pengarah/` membaca permintaan user, lalu memeriksa file hulu mana yang sudah ada (`lingkup.md`, `domain.md`, `spek/<aset>.md`, …). Setelah itu ia menyarankan skill berikutnya. **Pengarah tidak menjalankan apa pun sebelum user setuju** (aturan kerja kita).
- Contoh tabel rute (❓ draf):

| Tanda permintaan | Skill utama | Pendukung | Syarat file hulu |
|---|---|---|---|
| "buat aset X" | 4 Spesifikasi | Pencatat referensi, 2 Riset | `domain.md` ada; jika tidak → tanya / ❓ |
| "bangun / lanjut X" | 5 Bangun | 6 QC | `spek/X.md` disetujui user |
| kode QC `P:…` | 6 QC → 5 Bangun | — | — |
| "ini referensi" + gambar | Pencatat referensi | 4 Spesifikasi | — |
| "susun dermaga / zona" | 7 Rakit dunia | 3 Model domain | `model.md` ada |

- Hasil Pengarah adalah **ringkasan rencana pendek** (3–6 baris), lalu ia berhenti dan menunggu jawaban.

## T2. Format skill: pendek + `references/`

**Di repo itu:** SKILL.md berisi alur kerja, tabel ringkas, dan MUST DO / MUST NOT DO. Detail panjang ditaruh di `references/*.md` dan baru dibaca saat dibutuhkan. Ada juga `references/` bersama untuk semua skill.

**Penerapan di kita (berlaku untuk semua skill):**
```
skills/
  inti/
    _bersama/            ← dipakai banyak skill
      label-asal.md      (📷 📐 👤 ❓)
      aturan-anti-slop.md
      konvensi-penamaan.md
      anggaran-performa.md
    pengarah/SKILL.md
    spesifikasi-aset/
      SKILL.md           ← maks ±100 baris
      references/templat-spek.md
    qc/
      SKILL.md
      references/daftar-cek-visual.md
      references/daftar-cek-teks.md
  domain/maritim/…
```
- Bagian wajib di setiap SKILL.md: *Kapan dipakai · Masukan (file hulu) · Langkah · Keluaran (file) · HARUS · DILARANG · Pertanyaan kemungkinan*.
- Manfaatnya: hemat token, karena agen hanya membuka file detail yang relevan (HISTORI §29).

## T3. Templat analisis referensi → kartu REF + spek

**Di repo itu:** isian wajib sebelum membangun, berisi identifikasi, arah depan, perkiraan ukuran, 3–5 massa utama, proporsi, kamera, cahaya, palet hex, material, dan daftar fitur wajib.

**Penerapan di kita:** kolom-kolomnya ditambahkan ke kartu REF (HISTORI §50) dan `spek/<aset>.md`. **Setiap isian diberi label asal.** Templat mereka tidak punya label ini, jadi versi kita lebih ketat.
```
REF-0xx  <nama-file>
  menunjukkan : sisi, sudut kamera (¾ / samping / atas)
  arah depan  : +X / +Z …                       ← baru
  ukuran      : P×L×T m  [📷 penggaris: orang]   ← baru
  massa utama : 3–5 bentuk besar                ← baru
  proporsi    : % panjang tiap massa            ← baru
  palet       : hex per peran (badan, gelap, karat) [📷] ← baru
  fitur wajib : [ ] … [ ] …                     ← baru, dipakai QC T4
  diambil     : 📷 …
  belum jelas : …
```

## T4. Daftar cek kecocokan visual

**Di repo itu:** referensi dan hasil dibandingkan dari sudut yang sama. Setiap kategori dinilai Match / Close / Miss. Lulus jika minimal 8 dari 10 kategori Match/Close. Setiap Miss menghasilkan satu tindakan perbaikan. Maksimal 3 putaran.

**Penerapan di kita (6 QC):**
- Kategori yang relevan: kamera & komposisi, siluet & proporsi, kerusakan permukaan (panel, rusuk, bevel), material & warna, penopang/tectonics, gerak (joint dalam batas). Kategori lighting/grading menyusul saat skill 9 Render.
- **Cara cek mengikuti aturan kita:** angka yang bisa diukur (ukuran, proporsi, melayang, tembus, segitiga) dicek lewat teks/JS. Penilaian visual dilakukan oleh **user** (QC 50:50), atau lewat screenshot **hanya jika user meminta**. Repo itu mewajibkan screenshot, dan aturan itu **tidak** kita ambil.
- Ambang 8/10 dan batas 3 putaran berstatus ❓ dan perlu diputuskan user.

## T5. Tingkat keparahan cacat + putusan

**Di repo itu:** Blocker (skala salah, normal terbalik, anggaran jauh terlewati) · Major (siluet, pivot salah) · Minor (penamaan, celah kecil) · Note (polesan). Putusannya SHIP / SHIP WITH NOTES / NO-SHIP.

**Penerapan di kita:**
- Laporan QC memakai tingkat yang sama, dengan contoh dari masalah nyata kita:

| Tingkat | Contoh dari proyek ini |
|---|---|
| Blocker | Face terbalik inti breakwater (sudah diperbaiki), skala salah |
| Major | Pivot engsel pintu container di dalam tiang, tali tidak tersambung ke mata tali |
| Minor | Celah `jalanPuncak` ↔ `jalanKepala`, camKeeper melayang 6 cm |
| Note | Bevel dinding corrugated |

- Kode QC dari viewer bisa diberi tingkat: `P:jalanPuncak [Minor] celah terlihat saat zoom`.
- Putusan per aset: **LULUS / LULUS DENGAN CATATAN / TIDAK LULUS**. Hanya user yang boleh mengubah status menjadi LULUS.

## T6. Satu isi skill untuk banyak alat

**Di repo itu:** isi yang sama disimpan di `.claude/skills/` dan `.cursor/skills/`, ditambah `.claude-plugin/plugin.json` + `marketplace.json` untuk distribusi.

**Penerapan di kita:**
- **Satu sumber**: `skills/` di proyek. Folder untuk tiap alat (Claude Code, Antigravity, Codex) dibuat dengan skrip salin atau symlink, tidak ditulis manual.
- Lokasi folder skill Antigravity **perlu dicek di dokumentasinya** (❓).
- Untuk rencana berbagi/jual nanti: pola `plugin.json`/marketplace bisa ditiru. Belum diperlukan sekarang.

## T7. Skrip cek QC otomatis (hemat token)

**Asal:** diskusi user dan Claude, 7 Desember 2026. Ini lanjutan HISTORI §29 dan §36, bukan dari repo blender-skills. User: verifikasi lewat browser boleh, asalkan pada saat yang tepat dan hemat token. Diselaraskan ke skill **jika dibutuhkan**.

**Prinsip:** yang mahal bukan browsernya, tetapi apa yang dikirim balik ke model. Skrip hanya mengirim **laporan teks pendek**. Screenshot disimpan ke file untuk user, tidak dikirim ke model.

**Kapan dijalankan:** tidak di setiap perubahan, hanya pada empat titik ini:
1. Selesai satu tahap bangun aset, sebelum meminta QC visual ke user.
2. Setelah memperbaiki kode QC dari user. Cek bagian itu saja.
3. Sebelum aset dinyatakan LULUS: cek lengkap + pose joint min/tengah/maks.
4. Setelah mesin render atau helper bersama berubah (WebGPU, perbaikan `extrude`): cek ulang semua aset.

**Dua mode** (rancangan ❓, misalnya `tools/qc/cek.mjs <kode-aset> [--render]`):

| Mode | Alat | Yang dicek | Kapan |
|---|---|---|---|
| Cepat | Node (tanpa browser) | Melayang, tembus, ukuran, jumlah segitiga, joint dalam batas | Titik 1, 2 |
| Render | Playwright (headless) | Error konsol, WebGPU benar jalan, z-fighting, screenshot ke `out/qc/` | Titik 1, 3, 4 |

**Bentuk laporan** (±10–20 baris, dengan tingkat dari T5):
```
QC P (pemecah ombak)  seed 7  102k segitiga / anggaran 150k   ❓anggaran
[Minor] jalanPuncak↔jalanKepala celah 3 cm di x=30
[OK]    0 batu melayang, 0 error konsol
Screenshot: out/qc/P-34.png, out/qc/P-samping.png
Putusan sementara: LULUS DENGAN CATATAN (menunggu QC visual user)
```

**Perkiraan token ❓:** agen menjelajah browser ±2–10 ribu per cek; skrip ±200–500 per cek.

**Aturan untuk skill:**
- Agen hanya membuka screenshot jika ada temuan yang perlu dinilai secara visual, atau jika user memintanya.
- Mode render di PC Windows: WebGPU di Chromium headless mungkin perlu flag tambahan agar memakai GPU (❓, dicek saat uji WebGPU).
- Skrip dibuat saat Tahap B atau aset curah kering pertama, **hanya jika dibutuhkan**.

---

## Yang TIDAK diambil

| Hal | Alasan |
|---|---|
| Bevel bertingkat 0,5–20 mm (tepi utama 0,5–2 cm, panel 1–3 mm, mikro 0,5–1 mm) | Di bawah minimum 1 cm kita, dan angkanya ❓. **Bahan pertimbangan** saat memutuskan standar bevel yang masih tertunda (HISTORI §31–32), bukan aturan |
| QC wajib screenshot | Bertentangan dengan aturan verifikasi lewat teks |
| Persona "veteran 15 tahun" | Tidak membuat isi lebih akurat. Kita memakai label asal |
| UV, tekstur, sculpt, retopo, ekspor engine | Kita prosedural tanpa tekstur luar dan tanpa ekspor engine |
| Gaya (low-poly, horror, anime, …) | Di luar keputusan gaya proyek |
| Memasang ke-94 skill | Deskripsi setiap skill ikut dimuat dan memakan token. Repo juga membawa `.mcp.json` (koneksi Blender), jadi **jangan di-clone ke folder proyek** |

Catatan kecil: skill `collision-proxy` mereka ("collider sederhana: kotak/kapsul/hull, sedikit lebih kecil dari mesh") **sejalan** dengan HISTORI §22–25. Tidak ada hal baru, hanya penguat.

## Urutan penerapan (usulan, menunggu instruksi)
1. Setelah uji WebGPU selesai: rujukan ke file ini dimasukkan ke `KONTEKS.md` §7 + satu bagian baru di `HISTORI.md`.
2. Tahap B langkah 3 (susun folder): buat `skills/inti/_bersama/` (T2).
3. Tahap B langkah 5: tulis templat spek + kartu REF (T3), daftar cek QC + tingkat keparahan (T4, T5), lalu Pengarah (T1) **terakhir**, karena ia merujuk skill lain.
4. Uji semuanya pada aset curah kering pertama (Tahap C), baru dibekukan menjadi skill.
5. T6 ditunda sampai skill stabil.
