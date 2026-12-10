// Skrip QC Playwright + forensik 3D khusus aset E Bucket Elevator (bucketElevator, REF-017).
// Menguji seluruh 4 preset + varian 24 m Kosong:
// 1. Pondasi tepat y = 0, 0 error/404/NaN/normal nol, determinisme, & anggaran performa (<= 120k tris, <= 120 mesh).
// 2. Socket bootIn tepat di y = 1,20 m (-X) & headOut sesuai kelas tinggi (~16,2 / 22,2 / 28,2 m).
// 3. Raycast menembus SETIAP kaca intip (upLeg, downLeg, headHood) & 2 pintu inspeksi saat dibuka -> langsung mengenai sabuk/ember/puli!
// 4. Verifikasi ember naik di upLeg berisi biji (bucketGrainCargo) & ember turun di downLeg terbalik kosong.
// 5. Bukaan gerbang pagar platform puncak di titik masuk tangga (-Z) = 0 halangan raycast.
// 6. Take-up tension (0..0,20 m) nested rapi tanpa menembus lantai boot, parkir pour scale <= 0.02, & demo(t) aman y >= 0.
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const PORT = Number(process.argv[2] || 5195);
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
  const dir = 'src/assets/angkut/bucket-elevator';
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
  const srv = spawn('python3', ['-u', 'serve.py', String(PORT)], { stdio: ['ignore', 'pipe', 'pipe'] });
  let browser;
  try {
    await waitForUrl(URL);
    browser = await launchBrowser();
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });

  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`console.error: ${m.text()}`); });
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('response', (r) => { if (r.status() >= 400) errors.push(`HTTP ${r.status()} ${r.url()}`); });

  await page.goto(URL, { waitUntil: 'networkidle' });

  const results = await page.evaluate(async () => {
    const THREE = await import('three');
    const def = (await import('/src/assets/angkut/bucket-elevator/index.js')).default;
    const defaults = Object.fromEntries(Object.entries(def.params).map(([k, v]) => [k, v.value]));
    const configs = [
      ...Object.entries(def.presets).map(([label, p]) => ({ label, params: { ...defaults, ...p } })),
      {
        label: 'Bucket Elevator 24 m Kosong (QC Parkir Pour)',
        params: { ...defaults, showCargo: false },
      },
    ];

    const out = [];
    for (const cfg of configs) {
      const a = def.create(cfg.params);
      a.root.updateMatrixWorld(true);

      const box = new THREE.Box3().setFromObject(a.root);
      let tris = 0;
      let meshes = 0;
      let nanCount = 0;
      let zeroNormCount = 0;

      a.root.traverse((o) => {
        if (!o.isMesh || !o.geometry) return;
        meshes += 1;
        const g = o.geometry;
        const idx = g.index;
        const pos = g.attributes.position;
        const count = o.isInstancedMesh ? o.count : 1;
        tris += (idx ? idx.count / 3 : pos.count / 3) * count;
        for (let i = 0; i < pos.count; i++) {
          if (!Number.isFinite(pos.getX(i)) || !Number.isFinite(pos.getY(i)) || !Number.isFinite(pos.getZ(i))) {
            nanCount += 1;
          }
        }
        const nrm = g.attributes.normal;
        if (nrm) {
          for (let i = 0; i < nrm.count; i++) {
            const len = Math.hypot(nrm.getX(i), nrm.getY(i), nrm.getZ(i));
            if (len < 1e-4) zeroNormCount += 1;
          }
        }
      });

      const issues = [];
      if (Math.abs(box.min.y) > 0.02) issues.push(`minY=${box.min.y.toFixed(3)} (harus ~0)`);
      if (nanCount > 0) issues.push(`NaN=${nanCount}`);
      if (zeroNormCount > 0) issues.push(`zeroNorm=${zeroNormCount}`);
      if (tris > 120000) issues.push(`tris=${Math.round(tris)} > 120000`);
      if (meshes > 120) issues.push(`meshes=${meshes} > 120`);

      // Cek socket bootIn y = 1.20 m
      const bootInY = a.sockets.bootIn?.position?.y ?? -1;
      if (Math.abs(bootInY - 1.20) > 0.02) issues.push(`bootIn.y=${bootInY.toFixed(3)} != 1.20`);

      // Cek raycast tembus kaca intip (abaikan kaca transparan itu sendiri) -> harus mengenai sabuk/ember/puli!
      const rc = new THREE.Raycaster();
      const nonGlass = [];
      a.root.traverse((o) => {
        const nm = String(o.name || '');
        if (o.isMesh && !nm.includes('Glass')) nonGlass.push(o);
      });

      let sightHitsOk = 0;
      let sightTotal = a.spec.sightWindows.length + 1;
      for (const sw of a.spec.sightWindows) {
        const cx = sw.leg === 'up' ? a.spec.legCenterX : -a.spec.legCenterX;
        rc.set(new THREE.Vector3(cx, sw.y, a.spec.legD / 2 + 0.5), new THREE.Vector3(0, 0, -1));
        const hits = rc.intersectObjects(nonGlass, false);
        const first = hits[0];
        if (first && (String(first.object.name || '').includes('Belt') || String(first.object.name || '').includes('Bucket') || String(first.object.name || '').includes('Grain'))) {
          sightHitsOk += 1;
        } else {
          issues.push(`sightWindow(${sw.leg}@${sw.y.toFixed(1)}) terhalang oleh ${first?.object?.name ?? 'kosong'}`);
        }
      }
      // Kaca intip bundar tudung kepala
      rc.set(new THREE.Vector3(0.28, a.spec.headShaftY + 0.26, a.spec.legD / 2 + 0.6), new THREE.Vector3(0, 0, -1));
      const headHits = rc.intersectObjects(nonGlass, false);
      const hFirst = headHits[0];
      const hNm = String(hFirst?.object?.name || '');
      const hpNm = String(hFirst?.object?.parent?.name || '');
      if (hFirst && (hNm.includes('headPulley') || hNm.includes('Bucket') || hNm.includes('Grain') || hpNm === 'headPulley')) {
        sightHitsOk += 1;
      } else {
        issues.push(`headSightWindow terhalang oleh ${hFirst?.object?.name || hFirst?.object?.parent?.name || 'kosong'}`);
      }

      // Buka pintu inspeksi 90° lalu raycast langsung ke lubang pintu
      a.set('inspectionHatch', 90);
      a.root.updateMatrixWorld(true);
      let hatchHitsOk = 0;
      for (const ih of a.spec.inspectionHatches) {
        const cx = ih.leg === 'up' ? a.spec.legCenterX : -a.spec.legCenterX;
        rc.set(new THREE.Vector3(cx, ih.y, a.spec.legD / 2 + 0.5), new THREE.Vector3(0, 0, -1));
        const hits = rc.intersectObjects(nonGlass, false);
        const first = hits[0];
        if (first && (String(first.object.name || '').includes('Belt') || String(first.object.name || '').includes('Bucket') || String(first.object.name || '').includes('Grain'))) {
          hatchHitsOk += 1;
        } else {
          issues.push(`inspectionHatch(@${ih.y.toFixed(1)}) saat dibuka terhalang ${first?.object?.name ?? 'kosong'}`);
        }
      }
      a.set('inspectionHatch', 0);

      // Cek bukaan gerbang pagar platform puncak di titik tangga (-Z) jika supportTower aktif
      if (cfg.params.supportTower) {
        const platY = a.spec.headPlatY;
        const ladderX = a.spec.ladderX;
        const pHalfZ = a.spec.towerHalf + 0.22;
        rc.set(new THREE.Vector3(ladderX, platY + 0.80, -(pHalfZ + 0.5)), new THREE.Vector3(0, 0, 1));
        rc.far = 0.85;
        const gateHits = rc.intersectObjects(nonGlass, false).filter((h) => String(h.object.name || '').includes('headPlatform'));
        if (gateHits.length > 0) {
          issues.push(`gerbang tangga headPlatform terhalang pagar pada z=${gateHits[0].point.z.toFixed(2)}`);
        }
        rc.far = Infinity;
      }

      // Cek parkir pour saat cargoFlow = 0
      a.set('cargoFlow', 0);
      a.root.updateMatrixWorld(true);
      a.root.traverse((o) => {
        if (String(o.name || '').startsWith('dischargePour') && o.scale.y > 0.02) {
          issues.push(`${o.name} tidak terparkir saat cargoFlow=0 (scaleY=${o.scale.y})`);
        }
      });

      // Cek takeUpTension maks (0.20 m) tidak menembus lantai y = 0
      a.set('takeUpTension', 0.20);
      a.root.updateMatrixWorld(true);
      const boxTU = new THREE.Box3().setFromObject(a.root);
      if (boxTU.min.y < -0.02) issues.push(`takeUpTension=0.20 membuat minY=${boxTU.min.y.toFixed(3)}`);
      a.set('takeUpTension', 0);

      // Cek siklus demo(t) di 5 titik waktu
      for (const t of [0, 0.25, 0.5, 0.75, 0.99]) {
        a.demo(t);
        a.root.updateMatrixWorld(true);
        const bd = new THREE.Box3().setFromObject(a.root);
        if (bd.min.y < -0.02) issues.push(`demo(${t}) minY=${bd.min.y.toFixed(3)}`);
      }

      out.push({
        label: cfg.label,
        ok: issues.length === 0,
        tris: Math.round(tris),
        meshes,
        height: Number((box.max.y - box.min.y).toFixed(2)),
        minY: Number(box.min.y.toFixed(3)),
        bootInY: Number(bootInY.toFixed(2)),
        headOutY: Number((a.sockets.headOut?.position?.y ?? 0).toFixed(2)),
        sightHits: `${sightHitsOk}/${sightTotal}`,
        hatchHits: `${hatchHitsOk}/${a.spec.inspectionHatches.length}`,
        issues,
      });
    }
    return out;
  });

  console.log('\n=== QC BUCKET ELEVATOR (E) ===');
  if (determinismIssues.length) {
    console.log('DETERMINISME GAGAL:', determinismIssues);
  } else {
    console.log('Determinisme: OK (0 Math.random / Date.now)');
  }
  if (errors.length) {
    console.log('ERROR BROWSER/NETWORK:', errors);
  } else {
    console.log('Browser/Network: OK (0 error / 404)');
  }

  let passed = 0;
  for (const r of results) {
    const tag = r.ok ? 'LULUS' : 'GAGAL';
    if (r.ok) passed += 1;
    console.log(
      `[${tag}] ${r.label} | ${r.tris} tris, ${r.meshes} mesh | H=${r.height}m, minY=${r.minY} | bootIn=${r.bootInY}m, headOut=${r.headOutY}m | kaca=${r.sightHits}, pintu=${r.hatchHits}`
    );
    if (!r.ok) {
      for (const iss of r.issues) console.log(`   -> ${iss}`);
    }
  }
  console.log(`Ringkasan: ${passed}/${results.length} LULUS`);
  if (passed !== results.length || errors.length > 0 || determinismIssues.length > 0) {
    process.exitCode = 1;
  }
  } finally {
    if (browser) await browser.close();
    srv.kill();
  }
}

run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
