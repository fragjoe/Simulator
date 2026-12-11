// Cek Box3 semu lintas aset (R-SCALE-01 / R-PERF-01, temuan V 2026-12-09, §92).
// Viewer menaruh lantai di box.min.y dari THREE.Box3().setFromObject(root) mode cepat (AABB lokal tiap
// geometri diputar ke dunia). Mesh gabungan panjang di dalam grup miring membuat AABB itu melar ke
// bawah, sehingga minY "semu" lebih rendah dari titik terendah sebenarnya dan lantai ikut turun.
// Skrip ini membandingkan Box3 cepat dengan Box3 presisi (per titik) untuk setiap preset + demo(t)
// semua aset di REGISTRY, lalu gagal bila selisih minY > 2 cm.
// Pakai: node tools/qc/cek-box3.mjs [port] [kodeAset...]   contoh: node tools/qc/cek-box3.mjs 5191 V K
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';

const args = process.argv.slice(2);
const hasPort = args.length > 0 && /^\d+$/.test(args[0]);
const PORT = hasPort ? Number(args[0]) : 5191;
const ONLY = (hasPort ? args.slice(1) : args).map((s) => s.toUpperCase());
const URL = `http://127.0.0.1:${PORT}/`;
const TOL = 0.02; // m

async function waitForUrl(url, timeoutMs = 15000) {
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    try { const r = await fetch(url); if (r.ok) return; } catch { /* tunggu */ }
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error(`Timeout menunggu ${url}`);
}

async function launchBrowser() {
  for (const channel of ['chrome', 'msedge', undefined]) {
    try {
      return await chromium.launch({
        ...(channel ? { channel } : {}),
        headless: true,
        args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
      });
    } catch { /* coba berikutnya */ }
  }
  throw new Error('Tidak dapat meluncurkan Chromium Playwright');
}

const ASSETS = [
  ['C', 'muatan/container'], ['B', 'tambat/bollard'], ['F', 'tambat/fender'],
  ['D', 'infrastruktur/quay'], ['P', 'infrastruktur/breakwater'], ['H', 'alat/eco-hopper'],
  ['G', 'alat/grab-crane'], ['T', 'kendaraan/bulk-truck'], ['K', 'kapal/bulk-carrier'],
  ['V', 'angkut/enclosed-conveyor'], ['S', 'simpan/grain-silo'], ['E', 'angkut/bucket-elevator'], ['U', 'alat/ship-unloader'], ['N', 'kapal/barge'], ['W', 'infrastruktur/weighbridge'], ['L', 'alat/shiploader'], ['A', 'kapal/tugboat'],
  ['X', 'angkut/transfer-tower'], ['M', 'properti/high-mast-light'], ['R', 'properti/rail-buffer'],
  ['RP', 'angkut/receiving-pit'], ['WL', 'kendaraan/wheel-loader'], ['GP', 'alat/grain-probe'], ['GH', 'properti/gatehouse'],
  ['CB', 'infrastruktur/control-building'], ['BU', 'alat/bagging-unit'], ['FC', 'kapal/floating-crane'],
  ['FL', 'kendaraan/forklift'], ['FT', 'kendaraan/flatbed-truck'], ['NB', 'tambat/nav-buoy'],
  ['PB', 'kapal/pilot-boat'], ['HT', 'kapal/harbor-tug'], ['VT', 'infrastruktur/vts-tower'],
].filter(([c]) => !ONLY.length || ONLY.includes(c));

async function run() {
  const srv = spawn('python3', ['-u', 'serve.py', String(PORT)], { stdio: ['ignore', 'pipe', 'pipe'] });
  let browser;
  try {
    await waitForUrl(URL);
    browser = await launchBrowser();
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(URL, { waitUntil: 'networkidle' });

    const report = await page.evaluate(async ({ assets, tol }) => {
      const THREE = await import('three');
      const out = [];
      const measure = (root) => {
        root.updateMatrixWorld(true);
        const fast = new THREE.Box3().setFromObject(root);
        const exact = new THREE.Box3().setFromObject(root, true);
        return { fast: fast.min.y, exact: exact.min.y };
      };
      for (const [code, dir] of assets) {
        const def = (await import(`/src/assets/${dir}/index.js`)).default;
        const defaults = Object.fromEntries(Object.entries(def.params || {}).map(([k, v]) => [k, v.value]));
        const presets = Object.entries(def.presets || { Bawaan: {} });
        for (const [label, p] of presets) {
          const a = def.create({ ...defaults, ...p });
          let worst = { gap: 0, fast: 0, exact: 0, t: null };
          const take = (t) => {
            const m = measure(a.root);
            const gap = m.exact - m.fast;
            if (gap > worst.gap) worst = { gap, ...m, t };
          };
          take(null);
          if (typeof a.demo === 'function') for (let i = 0; i <= 10; i++) { a.demo(i / 10); take(i / 10); }
          out.push({ code, label, ...worst, ok: worst.gap <= tol });
        }
      }
      return out;
    }, { assets: ASSETS, tol: TOL });

    let fail = 0;
    for (const r of report) {
      if (!r.ok) fail++;
      const t = r.t === null ? 'statis' : `demo t=${r.t}`;
      console.log(`${r.ok ? 'LULUS' : 'GAGAL'}  ${r.code}  ${r.label.padEnd(42)} selisih minY ${r.gap.toFixed(3)} m` +
        (r.gap > 0.0005 ? `  (cepat ${r.fast.toFixed(3)} / presisi ${r.exact.toFixed(3)}, ${t})` : ''));
    }
    for (const e of errors) console.log(`ERROR halaman: ${e}`);
    console.log(`\nRingkasan: ${report.length - fail}/${report.length} konfigurasi lulus (toleransi ${TOL * 100} cm), ${errors.length} error halaman.`);
    process.exitCode = fail || errors.length ? 1 : 0;
  } finally {
    if (browser) await browser.close();
    srv.kill();
  }
}

run().catch((e) => { console.error(e); process.exitCode = 1; });
