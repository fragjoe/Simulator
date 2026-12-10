// Skrip QC Playwright khusus aset W Jembatan Timbang (weighbridge, REF-020).
// Menguji 4 preset (beton 18 m default, baja 24 m, baja 18 m + tipper, beton polos):
// 1. Modul memuat tanpa error, deterministik (tanpa Math.random / Date.now).
// 2. Permukaan jalan lewat raycast: dek & approach 0,42 m, ramp 5 %, kaki ramp ≈ 0, selisih sambungan dek–approach ≤ 2 cm.
// 3. Celah gelap di bawah dek (dasar balok ≥ 0,13 m) & jumlah sel beban = 2 × (modul + 1).
// 4. Alas aset tidak di bawah y = 0, normal valid, anggaran (≤ 60 mesh & ≤ 60k segitiga tanpa truk contoh).
// 5. Truk contoh: muat di dek, ban di dalam pagar pemandu, roda tidak menembus permukaan di sepanjang demo.
// 6. Palang 0°/90° tidak menabrak bagian lain; selama demo palang tertutup tidak mengenai truk.
// 7. Angka timbangan stabil di berat target saat truk berhenti.
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const PORT = Number(process.argv[2] || 5191);
const URL = `http://127.0.0.1:${PORT}/`;

async function waitForUrl(url, timeoutMs = 15000) {
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    try {
      const res = await fetch(url);
      if (res.ok) return res;
    } catch { /* tunggu */ }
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

function checkDeterminism() {
  const dir = 'src/assets/infrastruktur/weighbridge';
  const issues = [];
  for (const fn of fs.readdirSync(dir)) {
    if (!fn.endsWith('.js')) continue;
    const text = fs.readFileSync(path.join(dir, fn), 'utf8');
    if (/\bMath\.random\s*\(/.test(text)) issues.push(`${fn}: Math.random()`);
    if (/\bDate\.now\s*\(/.test(text)) issues.push(`${fn}: Date.now()`);
  }
  return issues;
}

async function run() {
  const determinismIssues = checkDeterminism();
  const py = process.platform === 'win32' ? 'python' : 'python3';
  const srv = spawn(py, ['-u', 'serve.py', String(PORT)], { stdio: ['ignore', 'pipe', 'pipe'] });
  await waitForUrl(URL);
  const browser = await launchBrowser();
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`console.error: ${m.text()}`); });
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('response', (r) => { if (r.status() >= 400) errors.push(`HTTP ${r.status()} ${r.url()}`); });
  // matikan live reload agar halaman QC tidak dimuat ulang saat file lain sedang disunting
  await page.addInitScript(() => { window.EventSource = undefined; });
  await page.goto(URL, { waitUntil: 'networkidle' });

  const results = await page.evaluate(async () => {
    const THREE = await import('three');
    const def = (await import('/src/assets/infrastruktur/weighbridge/index.js')).default;
    const report = [];
    const near = (a, b, tol) => Math.abs(a - b) <= tol;

    const partBoxes = (root, filter) => {
      // kotak batas tiap bagian asli (termasuk bagian dalam mesh gabungan)
      root.updateMatrixWorld(true);
      const out = [];
      root.traverse((o) => {
        if (!o.isMesh || !o.visible) return;
        const path = [];
        for (let p = o; p && p !== root; p = p.parent) path.unshift(p.name);
        if (o.userData.mergedParts) {
          for (const mp of o.userData.mergedParts) {
            const b = mp.box.clone().applyMatrix4(o.matrixWorld);
            const full = [...path.slice(0, -1), ...mp.subPath];
            if (!filter || filter(full, mp.name)) out.push({ name: mp.name, path: full, box: b });
          }
        } else {
          o.geometry.computeBoundingBox();
          const b = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld);
          if (!filter || filter(path, o.name)) out.push({ name: o.name, path, box: b });
        }
      });
      return out;
    };

    for (const [presetName, params] of Object.entries(def.presets)) {
      const checks = [];
      const add = (name, ok, detail) => checks.push({ name, ok: Boolean(ok), detail });
      const a = def.create({ ...params });
      const R = a.root;
      R.updateMatrixWorld(true);
      const m = a.qcMetrics;
      const spec = m.spec;
      const truckHolder = R.getObjectByName('sampleTruck');

      // --- anggaran & normal (tanpa truk contoh)
      let tris = 0, meshes = 0, badNormals = 0, minY = Infinity;
      R.traverse((o) => {
        if (!o.isMesh) return;
        for (let p = o; p; p = p.parent) if (p === truckHolder) return;
        meshes++;
        const g = o.geometry;
        tris += (g.index ? g.index.count : g.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : 1);
        const n = g.attributes.normal;
        if (n) for (let i = 0; i < n.count; i++) {
          const l = Math.hypot(n.getX(i), n.getY(i), n.getZ(i));
          if (!Number.isFinite(l) || l < 1e-6) { badNormals++; break; }
        }
        g.computeBoundingBox();
        const b = g.boundingBox.clone().applyMatrix4(o.matrixWorld);
        minY = Math.min(minY, b.min.y);
      });
      add('Anggaran mesh ≤ 60', meshes <= 60, `${meshes} mesh`);
      add('Anggaran segitiga ≤ 60k', tris <= 60000, `${Math.round(tris)} tris`);
      add('Normal valid', badNormals === 0, `${badNormals} mesh bermasalah`);
      add('Alas aset tidak di bawah y = 0', minY >= -0.002, `minY ${minY.toFixed(3)}`);

      // --- permukaan lewat raycast (tanpa truk, tanpa pagar)
      if (truckHolder) truckHolder.visible = false;
      const ray = new THREE.Raycaster();
      const targets = [];
      R.traverse((o) => {
        if (!o.isMesh) return;
        for (let p = o; p; p = p.parent) if (p === truckHolder) return;
        targets.push(o);
      });
      const surfY = (x, z = 0) => {
        ray.set(new THREE.Vector3(x, 10, z), new THREE.Vector3(0, -1, 0));
        const hits = ray.intersectObjects(targets, false).filter((h) => h.object.visible);
        return hits.length ? hits[0].point.y : null;
      };
      const L2 = spec.deckLen / 2;
      const deckYs = [-L2 + 0.8, -L2 / 2, 0.3, L2 / 2, L2 - 0.8].map((x) => surfY(x, 0.6));
      add('Permukaan dek 0,42 m', deckYs.every((y) => y !== null && near(y, 0.42, 0.01)), deckYs.map((y) => y?.toFixed(3)).join(', '));
      const apX = L2 + spec.approachGap + spec.approachLen / 2;
      const apY = [surfY(-apX, 0.6), surfY(apX, 0.6)];
      add('Permukaan approach 0,42 m', apY.every((y) => y !== null && near(y, 0.42, 0.012)), apY.map((y) => y?.toFixed(3)).join(', '));
      const midX = spec.approachEndX + spec.rampLen / 2;
      const rampY = [surfY(-midX, 0.6), surfY(midX, 0.6)];
      add('Ramp tengah ≈ 0,225 m (0,42 → 0,03 m)', rampY.every((y) => y !== null && near(y, 0.225, 0.01)), rampY.map((y) => y?.toFixed(3)).join(', '));
      const slope = (surfY(spec.approachEndX + 1, 0.6) - surfY(spec.approachEndX + 7, 0.6)) / 6;
      add('Kemiringan ramp ≤ 5,5 %', slope > 0 && slope <= 0.055, `${(slope * 100).toFixed(2)} %`);
      const foot = surfY(spec.rampFootX - 0.05, 0.6);
      add('Kaki ramp ≤ 4 cm', foot !== null && foot <= 0.045, `${foot?.toFixed(3)}`);
      const jIn = Math.abs(surfY(-L2 + 0.05, 0.6) - surfY(-L2 - spec.approachGap - 0.05, 0.6));
      const jOut = Math.abs(surfY(L2 - 0.05, 0.6) - surfY(L2 + spec.approachGap + 0.05, 0.6));
      add('Sambungan dek–approach rata (≤ 2 cm)', jIn <= 0.02 && jOut <= 0.02, `masuk ${jIn.toFixed(3)}, keluar ${jOut.toFixed(3)}`);
      if (truckHolder) truckHolder.visible = true;

      // --- celah bawah dek & sel beban
      const beams = partBoxes(R, (p, n) => n === 'deckLongBeam');
      const beamBot = Math.min(...beams.map((b) => b.box.min.y));
      add('Celah gelap bawah dek (dasar balok ≥ 0,13 m)', beamBot >= 0.13, `dasar balok ${beamBot.toFixed(3)} m`);
      const cells = [];
      R.traverse((o) => { if (o.name === 'loadCell') cells.push(o); });
      const cellBodies = partBoxes(R, (p, n) => n === 'loadCellBody');
      const expectCells = 2 * (spec.moduleCount + 1);
      add('Jumlah sel beban 2 × (modul + 1)', cellBodies.length === expectCells, `${cellBodies.length} / ${expectCells}`);
      const cellTop = Math.max(...partBoxes(R, (p, n) => n === 'loadCellTopPlate').map((b) => b.box.max.y));
      add('Sel beban menyentuh dasar balok (≤ 5 mm)', near(cellTop, beamBot, 0.005), `atas sel ${cellTop.toFixed(3)} vs balok ${beamBot.toFixed(3)}`);

      // --- palang
      if (a.joints.entryBarrier) {
        const others = (excludeRoot) => partBoxes(R, (p, n) => !p.includes('sampleTruck') && !p.some((x) => x.startsWith(excludeRoot)) && !n.startsWith('barrier'));
        for (const jb of ['entryBarrier', 'exitBarrier']) {
          for (const ang of [0, 45, 90]) {
            a.set(jb, ang);
            R.updateMatrixWorld(true);
            const arm = R.getObjectByName(jb).getObjectByName('barrierArm');
            const ab = new THREE.Box3().setFromObject(arm);
            const hit = others(jb).filter((o) => o.box.intersectsBox(ab) && !['approachRamp', 'approachEdgeLine', 'rampEdgeLine'].includes(o.name));
            add(`${jb} ${ang}° bebas tabrakan`, hit.length === 0, hit.slice(0, 3).map((h) => h.name).join(', ') || 'bersih');
          }
          a.set(jb, 0);
        }
        // lengan tertutup di atas permukaan approach & pagar
        const arm = R.getObjectByName('entryBarrier').getObjectByName('barrierArm');
        const ab = new THREE.Box3().setFromObject(arm);
        add('Lengan palang di atas pagar approach', ab.min.y > spec.deckTop + spec.railH, `bawah lengan ${ab.min.y.toFixed(2)} m`);
      }

      // --- truk contoh
      if (m.truck) {
        a.set('truckPosition', 0);
        R.updateMatrixWorld(true);
        const tb = new THREE.Box3().setFromObject(truckHolder);
        add('Panjang truk muat di dek', tb.max.x - tb.min.x <= spec.deckLen, `${(tb.max.x - tb.min.x).toFixed(2)} m vs dek ${spec.deckLen.toFixed(2)} m`);
        // bagian truk yang lebih rendah dari puncak pagar harus di dalam pagar
        const railInner = spec.deckWidth / 2 - spec.railInset - spec.railR;
        let maxZ = 0;
        let widest = '';
        for (const pb of partBoxes(truckHolder)) {
          if (pb.box.min.y >= spec.deckTop + spec.railH) continue;
          const z = Math.max(Math.abs(pb.box.min.z), Math.abs(pb.box.max.z));
          if (z > maxZ) { maxZ = z; widest = pb.name; }
        }
        add('Truk di dalam pagar pemandu', maxZ < railInner, `terlebar ${widest} ${maxZ.toFixed(3)} m vs pagar ${railInner.toFixed(3)} m`);
        // roda tidak tenggelam / melayang sepanjang demo (gandar depan & belakang)
        let worstSink = 0, worstFloat = 0, barrierHits = [];
        const tyreParts = () => {
          const out = [];
          truckHolder.traverse((o) => { if (o.isMesh && /Tyre/.test(o.name)) out.push(o); });
          return out;
        };
        const tyres = tyreParts();
        for (let i = 0; i <= 200; i++) {
          const t = i / 200;
          a.demo(t);
          R.updateMatrixWorld(true);
          // titik terendah tiap ban instanced dibanding permukaan di bawahnya
          for (const o of tyres) {
            const n = o.isInstancedMesh ? o.count : 1;
            o.geometry.computeBoundingBox();
            const mtx = new THREE.Matrix4();
            for (let k = 0; k < n; k++) {
              if (o.isInstancedMesh) o.getMatrixAt(k, mtx); else mtx.identity();
              const wm = new THREE.Matrix4().multiplyMatrices(o.matrixWorld, mtx);
              // pusat roda (tidak terpengaruh putaran ban) dikurangi jari-jari ban 0,54 m (📐 11.00R20)
              const c = o.geometry.boundingBox.getCenter(new THREE.Vector3()).applyMatrix4(wm);
              const b = { min: { y: c.y - 0.54 } };
              const cx = c.x;
              const s = m.surfaceHeightAt(cx);
              worstSink = Math.max(worstSink, s - b.min.y);
              worstFloat = Math.max(worstFloat, b.min.y - s);
            }
          }
          // berat tidak boleh dicek di sini; palang tertutup vs truk
          if (a.joints.entryBarrier) {
            const tb2 = new THREE.Box3().setFromObject(truckHolder);
            for (const jb of ['entryBarrier', 'exitBarrier']) {
              if (a.get(jb) > 80) continue;
              const arm = R.getObjectByName(jb).getObjectByName('barrierArm');
              const ab = new THREE.Box3().setFromObject(arm);
              if (ab.intersectsBox(tb2)) barrierHits.push(`${jb}@t=${t.toFixed(3)}`);
            }
          }
        }
        add('Ban tidak tenggelam > 2 cm sepanjang demo', worstSink <= 0.02, `terdalam ${worstSink.toFixed(3)} m`);
        add('Ban menapak, melayang ≤ 2 cm (termasuk puncak ramp)', worstFloat <= 0.02, `tertinggi ${worstFloat.toFixed(3)} m`);
        add('Palang tertutup tidak mengenai truk', barrierHits.length === 0, barrierHits.slice(0, 4).join(', ') || 'bersih');
      }

      // --- angka timbangan
      if (a.joints.weightReading) {
        a.demo(0.48);
        add('Angka stabil di berat target saat berhenti', near(a.get('weightReading'), m.targetW, 0.02), `${a.get('weightReading').toFixed(2)} t vs ${m.targetW} t`);
        a.demo(0.97);
        add('Angka kembali 0 setelah truk keluar', a.get('weightReading') < 0.05, `${a.get('weightReading').toFixed(2)} t`);
      }

      report.push({ preset: presetName, meshes, tris: Math.round(tris), checks });
      a.dispose();
    }
    return report;
  });

  await browser.close();
  srv.kill();

  let pass = 0, fail = 0;
  console.log('=== QC W Jembatan Timbang ===');
  if (determinismIssues.length) { console.log('✗ Determinisme:', determinismIssues.join('; ')); fail++; } else { console.log('✓ Determinisme (tanpa Math.random/Date.now)'); pass++; }
  for (const r of results) {
    console.log(`\n# ${r.preset}  (${r.meshes} mesh, ${r.tris} tris tanpa truk)`);
    for (const c of r.checks) {
      console.log(`${c.ok ? '✓' : '✗'} ${c.name} — ${c.detail}`);
      if (c.ok) pass++; else fail++;
    }
  }
  const realErrors = errors.filter((e) => !/favicon/.test(e));
  if (realErrors.length) { console.log('\n✗ Error halaman:', realErrors.join('\n')); fail++; } else { console.log('\n✓ 0 error konsol/halaman'); pass++; }
  console.log(`\nHasil: ${pass} lulus, ${fail} gagal`);
  process.exit(fail ? 1 : 0);
}

run().catch((e) => { console.error(e); process.exit(2); });
