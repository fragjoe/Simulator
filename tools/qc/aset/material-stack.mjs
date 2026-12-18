// Skrip QC mendalam Browser Orca aset MS Tumpukan Material & Palet (materialStack).
// Pemakaian: node tools/qc/aset/material-stack.mjs [port]
import { launchOrcaBrowser } from '../lib/orca-browser.mjs';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const PORT = Number(process.argv[2] || 5173);
const URL = `http://localhost:${PORT}/tools/qc/runner.html`;
const TOL = 0.02;

async function isReachable(url) {
  try { return (await fetch(url)).ok; } catch { return false; }
}
async function waitForUrl(url, timeoutMs = 15000) {
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    if (await isReachable(url)) return;
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error(`Timeout menunggu ${url}`);
}

function checkDeterminismSource() {
  const dir = 'src/assets/muatan/material-stack';
  const issues = [];
  for (const fn of fs.readdirSync(dir)) {
    if (!fn.endsWith('.js')) continue;
    const text = fs.readFileSync(path.join(dir, fn), 'utf8').split(/\r?\n/).map((l) => l.replace(/\/\/.*$/, '')).join('\n');
    if (/\bMath\.random\s*\(/.test(text)) issues.push(`${fn}: Math.random()`);
    if (/\bDate\.now\s*\(/.test(text)) issues.push(`${fn}: Date.now()`);
  }
  return issues;
}

async function run() {
  const srcIssues = checkDeterminismSource();
  let srv = null;
  if (!(await isReachable(URL))) {
    srv = spawn(process.platform === 'win32' ? 'python' : 'python3', ['-u', 'serve.py', String(PORT)], { stdio: ['ignore', 'pipe', 'pipe'] });
    await waitForUrl(URL);
  }
  let browser;
  try {
    browser = await launchOrcaBrowser({ port: PORT });
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    const errors = [];
    page.on('console', (m) => { if (m.type() === 'error') errors.push(`console.error: ${m.text()}`); });
    page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
    await page.goto(URL, { waitUntil: 'networkidle' });

    const results = await page.evaluate(async (tol) => {
      const THREE = await import('three');
      const def = (await import('/src/assets/muatan/material-stack/index.js')).default;
      const defaults = Object.fromEntries(Object.entries(def.params).map(([k, v]) => [k, v.value]));
      const out = [];

      const hashGeo = (root) => {
        let h = 0;
        root.traverse((o) => {
          if (!o.isMesh || !o.geometry) return;
          const p = o.geometry.attributes.position;
          for (let i = 0; i < p.count; i += 7) {
            h = (h * 31 + Math.round(p.getX(i) * 1000) + Math.round(p.getY(i) * 1000) * 3 + Math.round(p.getZ(i) * 1000) * 7) % 1000000007;
          }
        });
        return h;
      };

      for (const [label, pr] of Object.entries(def.presets)) {
        const params = { ...defaults, ...pr };
        const a = def.create(params);
        const fails = [];

        let tris = 0, meshes = 0, nan = 0, negScale = 0;
        a.root.updateMatrixWorld(true);
        a.root.traverse((o) => {
          if (!o.isMesh || !o.geometry) return;
          meshes++;
          const g = o.geometry;
          const pos = g.attributes.position;
          tris += g.index ? g.index.count / 3 : pos.count / 3;
          for (let i = 0; i < pos.count; i++) {
            if (!Number.isFinite(pos.getX(i) + pos.getY(i) + pos.getZ(i))) { nan++; break; }
          }
          if (o.matrixWorld.determinant() < -1e-6) negScale++;
        });
        if (nan) fails.push(`NaN=${nan}`);
        if (negScale) fails.push(`negScale=${negScale}`);
        if (meshes > 40) fails.push(`mesh ${meshes} > 40`);

        const a2 = def.create(params);
        if (hashGeo(a.root) !== hashGeo(a2.root)) fails.push('tidak deterministik');

        const fast = new THREE.Box3().setFromObject(a.root);
        const exact = new THREE.Box3().setFromObject(a.root, true);
        const size = exact.getSize(new THREE.Vector3());
        const gap = exact.min.y - fast.min.y;
        if (Math.abs(exact.min.y) > tol) fails.push(`minY=${exact.min.y.toFixed(3)} ≠ 0`);
        if (gap > tol) fails.push(`boxGap=${gap.toFixed(3)} > ${tol}`);

        // Cek socket & joint
        for (const sn of ['groundBase', 'forkEntry', 'liftPoint']) {
          if (!a.sockets[sn]) fails.push(`socket ${sn} hilang`);
        }
        a.set('liftHeight', 1.2);
        a.root.updateMatrixWorld(true);
        const lifted = new THREE.Box3().setFromObject(a.root, true);
        if (Math.abs(lifted.min.y - 1.2) > tol) fails.push(`liftHeight 1.2 → minY=${lifted.min.y.toFixed(3)}`);
        a.resetPose();

        // Demo loop
        let worstGap = gap;
        for (let i = 0; i <= 10; i++) {
          a.demo(i / 10);
          a.root.updateMatrixWorld(true);
          const f = new THREE.Box3().setFromObject(a.root);
          const e = new THREE.Box3().setFromObject(a.root, true);
          worstGap = Math.max(worstGap, e.min.y - f.min.y);
        }
        if (worstGap > tol) fails.push(`demo boxGap=${worstGap.toFixed(3)} > ${tol}`);

        out.push({
          label,
          tris: Math.round(tris),
          meshes,
          size: `${size.x.toFixed(2)}×${size.y.toFixed(2)}×${size.z.toFixed(2)} m`,
          minY: +exact.min.y.toFixed(3),
          gap: +worstGap.toFixed(3),
          fails,
        });
      }
      return out;
    }, TOL);

    let failCount = srcIssues.length + errors.length;
    console.log('=== QC MS Tumpukan Material & Palet ===');
    for (const r of results) {
      console.log(`• ${r.label} | tris ${r.tris}, mesh ${r.meshes} | ${r.size} | minY ${r.minY} | gap ${r.gap} m`);
      if (r.fails.length) {
        failCount += r.fails.length;
        for (const f of r.fails) console.log(`  ✗ ${f}`);
      } else console.log('  ✓ lulus');
    }
    if (srcIssues.length) console.log(`✗ sumber: ${srcIssues.join(', ')}`);
    if (errors.length) console.log(`✗ browser: ${errors.join(', ')}`);
    console.log(`\nHASIL: ${failCount === 0 ? 'LULUS 100%' : `${failCount} masalah`} (${results.length} preset)`);
    process.exitCode = failCount ? 1 : 0;
  } finally {
    if (browser) await browser.close();
    if (srv) srv.kill();
  }
}

run().catch((e) => { console.error(e); process.exit(1); });
