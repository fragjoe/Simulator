// Pintu masuk tunggal seluruh QC PortSim — semuanya berjalan lewat browser bawaan Orca (tanpa Chromium/Playwright terpisah).
// Pemakaian:
//   node tools/qc/qc.mjs <kode...>          → QC rutin penuh aset (Box3, faceting, joint, demo, socket, NaN, deterministik) di browser Orca
//   node tools/qc/qc.mjs semua              → QC rutin seluruh aset di REGISTRY di browser Orca
//   node tools/qc/qc.mjs box3 [kode...]     → Cek Box3 cepat vs presisi (R-SCALE-01) di browser Orca
//   node tools/qc/qc.mjs faceting [kode]    → Cek faceting (R-SMOOTH-01) di browser Orca + simpan out/qc/faceting.json
//   node tools/qc/qc.mjs aset <slug>        → Jalankan QC mendalam aset tertentu di tools/qc/aset/<slug>.mjs lewat browser Orca
//   node tools/qc/qc.mjs dunia              → QC Dunia Curah Kering (WebGPU + WebGL2, R-COORD-01, 7 preset, FPS) di browser Orca
//   node tools/qc/qc.mjs viewer             → Cek UI Viewer (init, backend GPU, daftar aset, 0 console error) di browser Orca
//   node tools/qc/qc.mjs dokumen            → Cek kesehatan dokumen & aturan R-*
//   node tools/qc/qc.mjs lalin [penuh]      → QC lalu lintas simulasi per aturan LL-xx (cepat ±6 mnt / penuh ±40 mnt, §170)
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { launchOrcaBrowser } from './lib/orca-browser.mjs';
import { runWorldQc } from './lib/cek-dunia.mjs';
import { runVisualQc } from './lib/cek-visual.mjs';
import { runTrafficQc } from './lib/cek-lalin.mjs';

const ROOT = process.cwd();

function getRegistryModulePaths() {
  const viewerSrc = fs.readFileSync(path.join(ROOT, 'src/viewer/viewer.js'), 'utf8');
  return [...viewerSrc.matchAll(/^import \w+ from '\.\.\/(assets\/[^']+)';/gm)].map((m) => m[1]);
}

function checkSourceDeterminism(assetRelPath) {
  const dir = path.dirname(path.resolve(ROOT, 'src', assetRelPath));
  const issues = [];
  for (const fn of fs.readdirSync(dir)) {
    if (!fn.endsWith('.js')) continue;
    const raw = fs.readFileSync(path.join(dir, fn), 'utf8');
    const stripped = raw.split(/\r?\n/).map((l) => l.replace(/\/\/.*$/, '')).join('\n');
    if (/\bMath\.random\s*\(/.test(stripped)) issues.push(`${fn}: Math.random()`);
    if (/\bDate\.now\s*\(/.test(stripped)) issues.push(`${fn}: Date.now()`);
  }
  return issues;
}

async function runRoutine(mode, codes) {
  const t0 = performance.now();
  const modulePaths = getRegistryModulePaths();
  const onlyCodes = codes.map((s) => s.toUpperCase()).filter((s) => s !== 'SEMUA');
  const browser = await launchOrcaBrowser();
  let failed = 0;

  try {
    const page = await browser.newPage();
    const browserErrors = [];
    page.on('pageerror', (e) => browserErrors.push(`pageerror: ${e.message}`));
    page.on('console', (m) => { if (m.type() === 'error') browserErrors.push(`console.error: ${m.text()}`); });

    const results = await page.evaluate(async (paths, only, m) => {
      const mod = await import('/tools/qc/lib/cek-rutin.mjs');
      return await mod.auditAssetsInBrowser(paths, { onlyCodes: only, mode: m });
    }, modulePaths, onlyCodes, mode);

    if (mode === 'all' || mode === 'faceting') {
      fs.mkdirSync(path.join(ROOT, 'out/qc'), { recursive: true });
      const facetOut = results.map((r) => ({
        code: r.code,
        id: r.id,
        maxTris: r.maxTris,
        perConfig: r.perConfig,
        findings: r.findings,
      }));
      fs.writeFileSync(path.join(ROOT, 'out/qc/faceting.json'), JSON.stringify(facetOut, null, 2));
    }

    if (mode === 'box3') {
      let total = 0;
      for (const r of results) {
        for (const row of r.boxRows) {
          total++;
          if (!row.ok) failed++;
          const tag = row.t === null ? 'statis' : `demo t=${row.t}`;
          console.log(
            `${row.ok ? 'LULUS' : 'GAGAL'}  ${row.code.padEnd(2)}  ${row.label.padEnd(42)} selisih minY ${row.gap.toFixed(3)} m` +
              (row.gap > 0.0005 ? `  (cepat ${row.fast.toFixed(3)} / presisi ${row.exact.toFixed(3)}, ${tag})` : ''),
          );
        }
      }
      const sec = ((performance.now() - t0) / 1000).toFixed(2);
      console.log(`\nRingkasan Box3 (Browser Orca, ${sec} dtk): ${total - failed}/${total} konfigurasi lulus.`);
    } else if (mode === 'faceting') {
      let totalMajor = 0;
      for (const r of results) {
        totalMajor += r.majorFacet;
        console.log(`QC faceting ${r.code} (${r.id})  maks ${r.maxTris.toLocaleString('id-ID')} segitiga  Major ${r.majorFacet}  Minor ${r.minorFacet}`);
        for (const f of r.findings.filter((x) => x.sev !== 'Note').slice(0, 8)) {
          const why = [
            f.kasar ? `lengkung kasar ${f.maxDeg}°/potongan (panjang ${f.maxW} m)` : '',
            f.pita ? `pita bayangan ${f.pita} rusuk` : '',
          ].filter(Boolean).join(', ');
          console.log(`  [${f.sev}] ${r.code}:${f.name} ${why}`);
        }
      }
      failed = totalMajor;
      const sec = ((performance.now() - t0) / 1000).toFixed(2);
      console.log(`\nSelesai Faceting (Browser Orca, ${sec} dtk): ${results.length} aset diperiksa, total Major ${totalMajor}.`);
    } else {
      let totalConfigs = 0;
      for (const r of results) {
        totalConfigs += r.presetCount;
        const srcIssues = checkSourceDeterminism(r.rel);
        const allErr = [...srcIssues, ...r.errors];
        const ok = allErr.length === 0;
        if (!ok) failed++;
        console.log(
          `${ok ? 'LULUS' : 'GAGAL'}  ${r.code.padEnd(2)} (${r.id.padEnd(18)})  ${r.presetCount} preset  maks ${(r.maxTris / 1000).toFixed(1)}k tris  ${r.maxMeshes} mesh  ${r.jointCount} joint  ${r.socketCount} socket  gap ${r.worstGap.toFixed(3)} m  facet ${r.majorFacet}M/${r.minorFacet}m`,
        );
        for (const e of allErr) console.log(`  [FAIL] ${e}`);
        for (const w of (r.sensorWarnings || [])) console.log(`  [SENSOR] ${w}`);
        for (const n of r.notes.slice(0, 2)) console.log(`  [NOTE] ${n}`);
      }
      const sec = ((performance.now() - t0) / 1000).toFixed(2);
      console.log(`\nRingkasan QC Rutin (Browser Orca, ${sec} dtk): ${results.length - failed}/${results.length} aset (${totalConfigs} konfigurasi) lulus.`);
    }

    if (browserErrors.length) {
      failed += browserErrors.length;
      console.log('[FAIL] Error konsol browser Orca:');
      for (const e of browserErrors) console.log(`  - ${e}`);
    }
  } finally {
    await browser.close();
  }
  return failed === 0;
}

async function runViewerQc() {
  const browser = await launchOrcaBrowser();
  const errors = [];
  try {
    const page = await browser.newPage({ url: `${browser.baseUrl}/studio/index.html` });
    page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(`console.error: ${m.text()}`); });

    await page.waitForSelector('#list button', { timeout: 15000 });
    const info = await page.evaluate(() => {
      const v = window.__viewer;
      const btns = document.querySelectorAll('#list button').length;
      return {
        hasViewer: Boolean(v),
        backend: v?.backend?.name || 'unknown',
        threeVersion: v?.backend?.threeVersion || '?',
        hasWebGPU: Boolean(navigator.gpu),
        activeCount: v?.actives?.length || 0,
        hasWorld: Boolean(v?.world),
        listButtons: btns,
        infoText: (document.querySelector('#info')?.innerText || '').trim(),
      };
    });
    console.log('=== QC VIEWER (Browser Orca) ===');
    console.log(`  Backend   : ${info.backend} (Three r${info.threeVersion}, navigator.gpu=${info.hasWebGPU})`);
    console.log(`  Daftar UI : ${info.listButtons} tombol | aktif: ${info.activeCount} | dunia: ${info.hasWorld ? 'ya' : 'tidak'}`);
    console.log(`  Info bar  : ${info.infoText.replace(/\s+/g, ' | ')}`);
    console.log(`  Error JS  : ${errors.length}`);
    for (const e of errors) console.log(`  [FAIL] ${e}`);
    const ok = info.hasViewer && (info.activeCount > 0 || info.hasWorld) && info.listButtons >= 30 && errors.length === 0;
    console.log(`\nHASIL QC VIEWER: ${ok ? 'LULUS' : 'GAGAL'}`);
    return ok;
  } finally {
    await browser.close();
  }
}

function runAssetDeepQc(slug, extraArgs) {
  if (!slug) {
    const list = fs.readdirSync(path.join(ROOT, 'tools/qc/aset')).filter((f) => f.endsWith('.mjs')).map((f) => f.replace(/\.mjs$/, ''));
    console.log('Daftar QC mendalam aset tersedia:\n  ' + list.join(', '));
    return false;
  }
  const clean = slug.replace(/^qc-/, '').replace(/\.mjs$/, '');
  const target = path.join(ROOT, 'tools/qc/aset', `${clean}.mjs`);
  if (!fs.existsSync(target)) {
    console.error(`Skrip QC aset tidak ditemukan: tools/qc/aset/${clean}.mjs`);
    return false;
  }
  const res = spawnSync(process.execPath, [target, ...extraArgs], { stdio: 'inherit', cwd: ROOT });
  return res.status === 0;
}

function runDocQc() {
  const res = spawnSync(process.execPath, [path.join(ROOT, 'tools/qc/cek-dokumen.mjs')], { stdio: 'inherit', cwd: ROOT });
  return res.status === 0;
}

async function main() {
  const args = process.argv.slice(2);
  if (args.length === 0 || args[0] === '--help' || args[0] === '-h') {
    console.log(`Pemakaian: node tools/qc/qc.mjs <perintah>
  <kode...|semua>      QC rutin penuh di browser Orca (contoh: qc.mjs FL VT | qc.mjs semua)
  box3 [kode...]       Cek Box3 cepat vs presisi di browser Orca
  faceting [kode]      Cek faceting (R-SMOOTH-01) di browser Orca
  aset <slug>          Jalankan QC mendalam khusus aset (tools/qc/aset/<slug>.mjs) di browser Orca
  dunia                QC Dunia Curah Kering (WebGPU + WebGL2) di browser Orca
  viewer               Cek UI Viewer + backend GPU + console error di browser Orca
  visual <kode> [part] (Opsional/atas permintaan) Potret 6 sudut + zoom (+ fokus part) ke out/qc/visual/<kode>/
  dokumen              Cek kesehatan dokumen & aturan R-*
  lalin [penuh]        QC lalu lintas simulasi per aturan LL-xx (cepat: 2 run saat memperbaiki; penuh: regresi akhir)`);
    return;
  }

  const cmd = args[0].toLowerCase();
  let ok = false;
  if (cmd === 'dunia') ok = await runWorldQc();
  else if (cmd === 'viewer') ok = await runViewerQc();
  else if (cmd === 'visual') ok = await runVisualQc(args[1], args.slice(2));
  else if (cmd === 'dokumen') ok = runDocQc();
  else if (cmd === 'lalin') ok = await runTrafficQc(args[1] === 'penuh' ? 'penuh' : 'cepat', { T: Number(args[2]) || 900 });
  else if (cmd === 'aset') ok = runAssetDeepQc(args[1], args.slice(2));
  else if (cmd === 'box3') ok = await runRoutine('box3', args.slice(1));
  else if (cmd === 'faceting') ok = await runRoutine('faceting', args.slice(1));
  else ok = await runRoutine('all', args);

  if (!ok) process.exitCode = 1; // orca-browser.mjs juga bisa menandai gagal
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
