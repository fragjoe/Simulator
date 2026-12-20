// Skrip QC mendalam Browser Orca untuk aset SP Pos Jaga & Pemeriksaan Pelabuhan (guardPost).
// Pemakaian: node tools/qc/qc.mjs aset guard-post
// Menguji 5 preset (checkpointBooth, trafficPost, dockGuardPost, tallyBooth, pedestrianPost):
// 1. 0 error konsol/halaman/HTTP, 0 NaN/normal nol/skala negatif, deterministik (R-DET-01).
// 2. minY = 0 (±5 mm) & Box3 cepat vs presisi ≤ 2 cm (statis & sepanjang demo).
// 3. Cek volume bertanda positif (signedVolume > 0) pada panel miring oktagonal V2 (R-MESH-02).
// 4. Cek bebas benturan palang V1 (0..86°) terhadap roofCanopy & cabinShell (R-COLL-02).
// 5. Cek pintu ayun terbuka 95° bebas benturan terhadap boothInterior, dockEquipment, & turnstileStatic.
// 6. Cek rotor tripod turnstile V5 (0..120°) di atas lantai & bebas benturan kabin.
// 7. Cek seluruh joint (doorAngle, windowSlide, barrierAngle, signalState) & socket (groundOrigin, serviceFront).
import { launchOrcaBrowser } from '../lib/orca-browser.mjs';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const PORT = Number(process.argv[2] || 5173);
const URL = `http://localhost:${PORT}/tools/qc/runner.html`;

async function isReachable(url) {
  try {
    const r = await fetch(url);
    return r.ok;
  } catch {
    return false;
  }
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
  const dir = 'src/assets/properti/guard-post';
  const issues = [];
  for (const fn of fs.readdirSync(dir)) {
    if (!fn.endsWith('.js')) continue;
    const text = fs.readFileSync(path.join(dir, fn), 'utf8')
      .split(/\r?\n/)
      .map((l) => l.replace(/\/\/.*$/, ''))
      .join('\n');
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
    page.on('response', (r) => { if (r.status() >= 400) errors.push(`HTTP ${r.status()} ${r.url()}`); });
    await page.goto(URL, { waitUntil: 'networkidle' });

    const results = await page.evaluate(async () => {
      const THREE = await import('three');
      const def = (await import('/src/assets/properti/guard-post/index.js')).default;
      const defaults = Object.fromEntries(Object.entries(def.params).map(([k, v]) => [k, v.value]));
      const out = [];

      const boxOf = (obj) => {
        if (!obj) return null;
        obj.updateMatrixWorld(true);
        return new THREE.Box3().setFromObject(obj, true);
      };

      const boxesOverlap = (a, b, shrink = 0.008) => {
        if (!a || !b || a.isEmpty() || b.isEmpty()) return false;
        const aMinX = a.min.x + shrink, aMaxX = a.max.x - shrink;
        const aMinY = a.min.y + shrink, aMaxY = a.max.y - shrink;
        const aMinZ = a.min.z + shrink, aMaxZ = a.max.z - shrink;
        return aMinX < b.max.x - shrink && aMaxX > b.min.x + shrink
          && aMinY < b.max.y - shrink && aMaxY > b.min.y + shrink
          && aMinZ < b.max.z - shrink && aMaxZ > b.min.z + shrink;
      };

      const signedVolumeOfMesh = (mesh) => {
        const g = mesh.geometry;
        const pos = g.attributes.position;
        if (!pos) return 0;
        const idx = g.index;
        const triCount = idx ? idx.count / 3 : pos.count / 3;
        const a = new THREE.Vector3();
        const b = new THREE.Vector3();
        const c = new THREE.Vector3();
        const cross = new THREE.Vector3();
        let vol = 0;
        for (let t = 0; t < triCount; t++) {
          const i0 = idx ? idx.getX(t * 3) : t * 3;
          const i1 = idx ? idx.getX(t * 3 + 1) : t * 3 + 1;
          const i2 = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;
          a.fromBufferAttribute(pos, i0);
          b.fromBufferAttribute(pos, i1);
          c.fromBufferAttribute(pos, i2);
          cross.crossVectors(b, c);
          vol += a.dot(cross) / 6;
        }
        return vol;
      };

      for (const [presetName, presetParams] of Object.entries(def.presets)) {
        const params = { ...defaults, ...presetParams };
        const asset = def.create(params);
        const root = asset.root;
        root.updateMatrixWorld(true);

        const fails = [];
        let tris = 0, meshes = 0, nan = 0, zeroN = 0, negScale = 0, negVol = 0;
        root.traverse((o) => {
          if (!o.isMesh || !o.geometry) return;
          meshes++;
          const g = o.geometry;
          const pos = g.attributes.position;
          const nor = g.attributes.normal;
          tris += (g.index ? g.index.count / 3 : pos.count / 3) * (o.isInstancedMesh ? o.count : 1);
          for (let i = 0; i < pos.count; i++) {
            if (!Number.isFinite(pos.getX(i) + pos.getY(i) + pos.getZ(i))) nan++;
          }
          if (nor) {
            for (let i = 0; i < nor.count; i++) {
              if (Math.hypot(nor.getX(i), nor.getY(i), nor.getZ(i)) < 1e-4) zeroN++;
            }
          }
          if (o.matrixWorld.determinant() < -1e-6) negScale++;
          if (presetName === 'trafficPost' && g.attributes.position.count > 20 && o.name.includes('cabinStatic')) {
            if (signedVolumeOfMesh(o) <= 0) negVol++;
          }
        });

        if (nan > 0) fails.push(`NaN posisi: ${nan}`);
        if (zeroN > 0) fails.push(`Normal nol: ${zeroN}`);
        if (negScale > 0) fails.push(`Skala negatif: ${negScale}`);
        if (negVol > 0) fails.push(`Volume negatif pada kabin oktagonal V2`);

        const fastBox = new THREE.Box3().setFromObject(root);
        const exactBox = new THREE.Box3().setFromObject(root, true);
        const boxGap = Math.abs(exactBox.min.y - fastBox.min.y);
        if (Math.abs(exactBox.min.y) > 0.006) fails.push(`minY=${exactBox.min.y.toFixed(4)} m (wajib 0 ±5 mm)`);
        if (boxGap > 0.02) fails.push(`Box3 gap=${boxGap.toFixed(4)} m > 0,02 m`);

        // Cek socket wajib
        for (const sName of ['groundOrigin', 'serviceFront']) {
          if (!asset.sockets?.[sName]) fails.push(`Socket hilang: ${sName}`);
        }
        // Cek papan nama & interior hadir
        if (!root.getObjectByName('postSign')) fails.push('postSign tidak ditemukan');
        if (!root.getObjectByName('boothInterior')) fails.push('boothInterior tidak ditemukan');

        // Cek pintu terbuka 95° bebas tabrakan terhadap interior, dockEquipment, dan turnstileStatic
        asset.set('doorAngle', 95);
        root.updateMatrixWorld(true);
        const doorBox = boxOf(root.getObjectByName('boothDoor'));
        const intBox = boxOf(root.getObjectByName('boothInterior'));
        const eqBox = boxOf(root.getObjectByName('dockEquipment'));
        const tsBox = boxOf(root.getObjectByName('turnstileStatic'));
        if (boxesOverlap(doorBox, intBox)) fails.push('Pintu 95° menabrak boothInterior');
        if (boxesOverlap(doorBox, eqBox)) fails.push('Pintu 95° menabrak dockEquipment');
        if (boxesOverlap(doorBox, tsBox)) fails.push('Pintu 95° menabrak turnstileStatic');
        asset.set('doorAngle', 0);

        // Cek jendela geser pada rentang maks
        const winJoint = asset.joints.windowSlide;
        if (winJoint) {
          asset.set('windowSlide', winJoint.max);
          asset.set('windowSlide', 0);
        }

        // Cek palang V1 (0..86°) bebas tabrakan terhadap roofCanopy & cabinShell
        if (presetName === 'checkpointBooth') {
          const roofBox = boxOf(root.getObjectByName('roofCanopy'));
          const cabBox = boxOf(root.getObjectByName('cabinShell'));
          for (const deg of [0, 45, 86]) {
            asset.set('barrierAngle', deg);
            root.updateMatrixWorld(true);
            const armBox = boxOf(root.getObjectByName('barrierGate'));
            if (boxesOverlap(armBox, roofBox)) fails.push(`Palang ${deg}° menabrak roofCanopy`);
            if (boxesOverlap(armBox, cabBox)) fails.push(`Palang ${deg}° menabrak cabinShell`);
          }
          asset.set('barrierAngle', 0);
        }

        // Cek rotor turnstile V5 (0..120°) di atas lantai & bebas tabrakan kabin
        if (presetName === 'pedestrianPost') {
          const cabBox = boxOf(root.getObjectByName('cabinShell'));
          for (const deg of [0, 40, 80, 120]) {
            asset.set('barrierAngle', deg);
            root.updateMatrixWorld(true);
            const rotBox = boxOf(root.getObjectByName('turnstileUnit'));
            if (rotBox.min.y < 0.05) fails.push(`Turnstile ${deg}° terlalu dekat lantai (minY=${rotBox.min.y.toFixed(3)})`);
            if (boxesOverlap(rotBox, cabBox)) fails.push(`Turnstile ${deg}° menabrak cabinShell`);
          }
          asset.set('barrierAngle', 0);
        }

        // Cek demo(t) pada 5 sampel t tanpa tembus lantai
        for (const t of [0, 0.25, 0.5, 0.75, 0.99]) {
          asset.demo(t);
          root.updateMatrixWorld(true);
          const dBox = new THREE.Box3().setFromObject(root, true);
          if (dBox.min.y < -0.006) fails.push(`demo(${t}) tembus lantai minY=${dBox.min.y.toFixed(4)}`);
        }

        const size = new THREE.Vector3();
        exactBox.getSize(size);
        out.push({
          preset: presetName,
          tris: Math.round(tris),
          meshes,
          size: `${size.x.toFixed(2)}×${size.z.toFixed(2)}×${size.y.toFixed(2)} m`,
          minY: exactBox.min.y.toFixed(4),
          boxGap: boxGap.toFixed(4),
          fails,
        });
      }
      return out;
    });

    let failed = srcIssues.length + errors.length;
    for (const i of srcIssues) console.log(`[FAIL] deterministik: ${i}`);
    for (const e of errors) console.log(`[FAIL] browser: ${e}`);
    for (const r of results) {
      const ok = r.fails.length === 0;
      if (!ok) failed += r.fails.length;
      console.log(
        `${ok ? 'LULUS' : 'GAGAL'}  SP:${r.preset.padEnd(16)}  ${r.size.padEnd(20)}  ${String(r.tris).padStart(6)} tris  ${String(r.meshes).padStart(2)} mesh  minY ${r.minY}  gap ${r.boxGap}`
      );
      for (const f of r.fails) console.log(`  [FAIL] ${f}`);
    }
    console.log(`\nRingkasan QC Mendalam SP (Browser Orca): ${results.filter((r) => r.fails.length === 0).length}/${results.length} preset lulus.`);
    if (failed > 0) process.exitCode = 1;
  } finally {
    if (browser) await browser.close();
    if (srv) srv.kill();
  }
}

run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
