// Uji pembaca error QC dengan error yang sengaja dibuat. Jalankan setelah mengubah tools/qc/lib/orca-browser.mjs,
// perekam-error.js atau buka.html: node tools/qc/uji-perekam.mjs
import fs from 'node:fs';
import path from 'node:path';

const { launchOrcaBrowser } = await import(process.argv[2] ? path.resolve(process.argv[2]) : './lib/orca-browser.mjs');
const DIR = path.join(process.cwd(), 'out/qc');
const fileOf = (i) => `uji-perekam-${process.pid}-${i}.htm`; // .htm tidak dipantau live reload, tab user tidak ikut memuat ulang
// [nama, isi halaman, potongan pesan yang harus tertangkap (null = harus bersih), tindakan setelah dimuat]
const CASES = [
  ['halaman bersih', '<script type="module">import "/tools/qc/lib/perekam-error.js"</script>', null],
  ['error dilempar saat memuat', '<script>throw new Error("SENGAJA-1")</script>', 'SENGAJA-1'],
  ['fungsi tidak dikenal di modul', '<script type="module">fungsiSengaja2()</script>', 'fungsiSengaja2'],
  ['impor yang tidak ada', '<script type="module">import { sengaja3 } from "/tools/qc/lib/perekam-error.js"</script>', 'sengaja3'],
  ['berkas skrip hilang', '<script type="module" src="/out/qc/sengaja-4.mjs"></script>', 'sengaja-4.mjs'],
  ['janji gagal tanpa penangkap', '<script>Promise.reject(new Error("SENGAJA-5"))</script>', 'SENGAJA-5'],
  ['console.error saat memuat', '<script>console.error("SENGAJA-6", new Error("rinci"))</script>', 'SENGAJA-6'],
  ['berkas data hilang (HTTP 404)', '<script>fetch("/out/qc/sengaja-7.json")</script>', 'sengaja-7.json', (page) => page.waitForTimeout(500)],
  ['error menyusul setelah perintah', '', 'SENGAJA-8', (page) => page.evaluate(() => { queueMicrotask(() => { throw new Error('SENGAJA-8'); }); })],
  ['halaman memuat ulang sendiri', '', 'memuat ulang sendiri', async (page) => {
    await page.evaluate(() => { setTimeout(() => location.reload(), 0); });
    await page.waitForTimeout(700);
  }],
  ['error setelah penilaian selesai', '', 'SENGAJA-10', (page) => page.evaluate(() => { setTimeout(() => { throw new Error('SENGAJA-10'); }, 300); }), true],
];

fs.mkdirSync(DIR, { recursive: true });
const browser = await launchOrcaBrowser();
let failed = 0;
try {
  const run = async ([name, html, want, act, late], i) => {
    const FILE = fileOf(i);
    fs.writeFileSync(path.join(DIR, FILE), `<!doctype html><meta charset="utf-8"><title>Uji perekam</title>${html}`);
    const page = await browser.newPage({ url: `${browser.baseUrl}/out/qc/${FILE}` });
    const got = [];
    page.on('pageerror', (e) => got.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') got.push(m.text()); });
    page.on('response', (r) => { if (r.status() >= 400) got.push(`HTTP ${r.status()} ${r.url()}`); });
    if (act) await act(page);
    let title = '';
    if (late) await page.waitForTimeout(500);
    else title = await page.evaluate(() => `${document.title} ${location.pathname}`);
    await page.close();
    if (late) { got.push(...(page.unheard ?? []).map((m) => m.text)); }
    const place = late || title === `Uji perekam /out/qc/${FILE}`;
    const ok = place && (want ? got.some((t) => t.includes(want)) : got.length === 0);
    if (!ok) failed++;
    console.log(`${ok ? 'LULUS' : 'GAGAL'}  ${name.padEnd(34)} ${got.length} tercatat${ok ? '' : `: ${place ? '' : `[${title}] `}${got.join(' | ').slice(0, 300)}`}`);
  };
  // Empat tab sekaligus, supaya cepat tanpa membebani komputer.
  const queue = CASES.map((c, i) => [c, i]);
  await Promise.all(Array.from({ length: 4 }, async () => { while (queue.length) await run(...queue.shift()); }));
} finally {
  CASES.forEach((_, i) => fs.rmSync(path.join(DIR, fileOf(i)), { force: true }));
  await browser.close();
}
console.log(`\nUji perekam error: ${CASES.length - failed}/${CASES.length} lulus.`);
process.exitCode = failed ? 1 : 0;
