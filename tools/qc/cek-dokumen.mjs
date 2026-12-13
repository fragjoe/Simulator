// Cek kesehatan dokumen, sinkronisasi aturan, socket, dan kepatuhan kode tanpa browser.
// Pemakaian: node tools/qc/cek-dokumen.mjs
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const errors = [];
const warnings = [];
const infos = [];

function read(rel) {
  return fs.readFileSync(path.join(ROOT, rel), 'utf8');
}

function exists(rel) {
  return fs.existsSync(path.join(ROOT, rel));
}

function listFiles(dir, ext = null) {
  const out = [];
  const base = path.join(ROOT, dir);
  if (!fs.existsSync(base)) return out;
  for (const ent of fs.readdirSync(base, { withFileTypes: true })) {
    if (ent.name.startsWith('._') || ent.name === 'node_modules' || ent.name === '.git') continue;
    const rel = path.join(dir, ent.name);
    if (ent.isDirectory()) out.push(...listFiles(rel, ext));
    else if (!ext || ent.name.endsWith(ext)) out.push(rel);
  }
  return out.sort();
}

// 1. Cek batas ukuran dokumen .md (anti-bengkak token)
const mdLimits = [
  ['KONTEKS.md', 135, 450],
  ['AGENTS.md', 60, 450],
  ['referensi/katalog.md', 120, 450],
  ['catatan/HISTORI.md', 2200, null],
  ['spek/TEMPLAT-SPEK.md', 120, 450],
];
for (const file of listFiles('skills/inti', '.md')) {
  if (path.basename(file) === 'SKILL.md') mdLimits.push([file, 100, null]);
  else mdLimits.push([file, 100, null]);
}
for (const [rel, maxLines, maxLineLen] of mdLimits) {
  if (!exists(rel)) { errors.push(`Dokumen wajib hilang: ${rel}`); continue; }
  const lines = read(rel).split(/\r?\n/);
  if (lines.length > maxLines) {
    warnings.push(`Dokumen terlalu panjang: ${rel} (${lines.length} baris > batas ${maxLines})`);
  }
  if (maxLineLen) {
    const longLines = lines
      .map((l, i) => ({ line: i + 1, len: l.length }))
      .filter((x) => x.len > maxLineLen);
    if (longLines.length > 0) {
      warnings.push(`Baris terlalu panjang (> ${maxLineLen} kar) di ${rel}: baris ${longLines.map((x) => `${x.line}(${x.len})`).join(', ')}`);
    }
  }
}

// 2. Cek sinkronisasi ID aturan R-* (ambil hanya dari kolom ID tabel resmi)
const antiSlop = read('skills/inti/_bersama/aturan-anti-slop.md');
const ruleIds = [...new Set([...antiSlop.matchAll(/^\|\s*\*\*`(R-[A-Z]+-\d+)`\*\*/gm)].map((m) => m[1]))];
const syncTargets = [
  'skills/inti/_bersama/daftar-cek-qc.md',
  'skills/inti/qc-anti-slop/SKILL.md',
  'skills/inti/bangun-aset/SKILL.md',
  'skills/inti/spesifikasi-aset/SKILL.md',
  'skills/inti/pencatat-referensi/SKILL.md',
  'spek/TEMPLAT-SPEK.md',
].map((f) => read(f)).join('\n');

const unsyncedRules = ruleIds.filter((id) => !syncTargets.includes(id));
if (unsyncedRules.length > 0) {
  errors.push(`Aturan R-* belum dirujuk di skill/templat QC: ${unsyncedRules.join(', ')}`);
}

// 3. Cek temuan status Baru di catatan/temuan.md
const temuanLines = read('catatan/temuan.md').split(/\r?\n/);
const newFindings = temuanLines
  .map((l, i) => ({ line: i + 1, text: l }))
  .filter((x) => /\|\s*`?Baru`?\s*\|/i.test(x.text));
if (newFindings.length > 0) {
  infos.push(`Ada ${newFindings.length} temuan berstatus Baru di catatan/temuan.md (baris ${newFindings.map((x) => x.line).join(', ')})`);
}

// 4. Cek kelengkapan REGISTRY ↔ spek ↔ referensi ↔ tools/qc
const viewerSrc = read('src/viewer/viewer.js');
const regImports = [...viewerSrc.matchAll(/^import (\w+) from '\.\.\/assets\/([^/]+)\/([^/]+)\/index\.js';/gm)];
const legacyAwal = new Set(['container', 'bollard', 'fender', 'quay', 'breakwater']);
const refFiles = [read('referensi/katalog.md'), ...listFiles('referensi/kartu', '.md').map(read)].join('\n');

for (const [, varName, cat, slug] of regImports) {
  const spekPath = `spek/${slug}.md`;
  const qcPath = `tools/qc/aset/${slug}.mjs`;
  const hasSpek = exists(spekPath);
  const hasRef = refFiles.includes(`spek/${slug}.md`) || refFiles.includes(`${cat}/${slug}`);
  const hasQc = exists(qcPath) || (legacyAwal.has(slug) && exists('tools/qc/aset/batch-awal.mjs'));

  if (!legacyAwal.has(slug)) {
    if (!hasSpek) warnings.push(`Aset ${cat}/${slug} (${varName}) belum punya ${spekPath}`);
    if (!hasRef) warnings.push(`Aset ${cat}/${slug} belum punya kartu di referensi/kartu/`);
    if (!hasQc) warnings.push(`Aset ${cat}/${slug} belum punya skrip QC ${qcPath}`);
  }
}

// 5. Cek socket aset vs pengetahuan/model-domain.md
const domainTypes = new Set(
  [...read('pengetahuan/model-domain.md').matchAll(/^\|\s*`([a-z_]+)`\s*\|/gm)].map((m) => m[1]),
);
const assetJs = listFiles('src/assets', '.js');
const komponentJs = listFiles('src/komponen', '.js');
const unknownSockets = new Map();

for (const rel of assetJs) {
  const src = read(rel);
  for (const m of src.matchAll(/addSocket\([^\n;]*type:\s*'([^']+)'/g)) {
    const t = m[1];
    if (!domainTypes.has(t)) {
      if (!unknownSockets.has(t)) unknownSockets.set(t, []);
      unknownSockets.get(t).push(rel);
    }
  }
}
for (const [sockType, files] of unknownSockets.entries()) {
  infos.push(`Socket '${sockType}' di ${files[0]} belum ada di tabel curah-kering model-domain.md (wajar jika non-curah/kamera)`);
}

// 6. Cek deterministik (R-DET-01), jumlah asumsi ❓, dan file kode gemuk (> 450 baris)
const openAssumptions = [];
const bigCodeFiles = [];
for (const rel of [...assetJs, ...komponentJs]) {
  const src = read(rel);
  const lines = src.split(/\r?\n/);
  // Hapus komentar baris sederhana saat memeriksa Math.random / Date.now
  const codeOnly = lines.map((l) => l.replace(/\/\/.*$/, '')).join('\n');
  if (/\bMath\.random\s*\(/.test(codeOnly) || /\bDate\.now\s*\(/.test(codeOnly)) {
    errors.push(`Pelanggaran R-DET-01 (Math.random/Date.now) di ${rel}`);
  }
  const qCount = lines.filter((l) => l.includes('❓')).length;
  if (qCount > 0) openAssumptions.push(`${rel} (${qCount})`);
  if (lines.length > 450) bigCodeFiles.push(`${rel} (${lines.length} baris)`);
}

if (bigCodeFiles.length > 0) {
  infos.push(`File kode > 450 baris (kandidat pecah modul jika direvisi besar): ${bigCodeFiles.join(', ')}`);
}
infos.push(`Total aturan aktif R-*: ${ruleIds.length} | Aset di REGISTRY: ${regImports.length} | File kode ber-asumsi ❓: ${openAssumptions.length}`);

// Cetak laporan ringkas
console.log('=== CEK KESEHATAN DOKUMEN & PROYEK ===');
if (errors.length === 0) console.log('[OK] 0 error aturan / deterministik / dokumen wajib.');
else for (const e of errors) console.log(`[ERROR] ${e}`);

for (const w of warnings) console.log(`[PERHATIAN] ${w}`);
for (const info of infos) console.log(`[INFO] ${info}`);

process.exit(errors.length > 0 ? 1 : 0);
