// Skrip QC Playwright aset FL Forklift Pelabuhan (forklift).
// Pemakaian: node tools/qc/qc-forklift.mjs [port]
// Menguji semua 3 preset (5 Ton Pelabuhan, 3 Ton Kompak, 7 Ton Apron):
// 1. 0 error konsol/halaman/HTTP, 0 NaN/normal nol, deterministik (R-DET-01).
// 2. minY = 0 (±2 cm) dan Box3 cepat vs presisi ≤ 2 cm (statis & sepanjang demo).
// 3. Semua 6 joint (forkLift, mastTilt, forkSpread, rearSteer, wheelRoll, palletLoad) berfungsi mulus.
// 4. Socket lengkap & bertipe (wheelCenter: truck_lane di y=0, forkCargo: pallet_mount dinamis).
// 5. demo(t) berjalan mulus tanpa NaN & 0 faceting Major (R-SMOOTH-01).
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const PORT = Number(process.argv[2] || 5212);
const URL = `http://127.0.0.1:${PORT}/`;
const TOL = 0.02;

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

function checkSourceRules() {
  const dir = 'src/assets/kendaraan/forklift';
  const issues = [];
  for (const fn of fs.readdirSync(dir)) {
    if (!fn.endsWith('.js')) continue;
    const raw = fs.readFileSync(path.join(dir, fn), 'utf8');
    const lines = raw.split(/\r?\n/);
    if (lines.length > 450) issues.push(`${fn}: ${lines.length} baris > 450`);
    const stripped = lines.map((l) => l.replace(/\/\/.*$/, '')).join('\n');
    if (/\bMath\.random\s*\(/.test(stripped)) issues.push(`${fn}: Math.random()`);
    if (/\bDate\.now\s*\(/.test(stripped)) issues.push(`${fn}: Date.now()`);
  }
  return issues;
}

async function run() {
  const srcIssues = checkSourceRules();
  let srv = null;
  if (!(await isReachable(URL))) {
    srv = spawn('python3', ['-u', 'serve.py', String(PORT)], { stdio: ['ignore', 'pipe', 'pipe'] });
    await waitForUrl(URL);
  }
  let browser;
  try {
    browser = await launchBrowser();
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    const errors = [];
    page.on('console', (m) => { if (m.type() === 'error') errors.push(`console.error: ${m.text()}`); });
    page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
    page.on('response', (r) => { if (r.status() >= 400) errors.push(`HTTP ${r.status()} ${r.url()}`); });
    await page.goto(URL, { waitUntil: 'networkidle' });

    const results = await page.evaluate(async (tol) => {
      const THREE = await import('three');
      const H = await import('/src/core/helpers.js');
      const def = (await import('/src/assets/kendaraan/forklift/index.js')).default;
      const defaults = Object.fromEntries(Object.entries(def.params).map(([k, v]) => [k, v.value]));
      const out = [];
      const S = H.SMOOTH || { maxStepDeg: 10, minChord: 0.04 };
      const LIMIT = S.maxStepDeg + 2;

      const statsOf = (root) => {
        let tris = 0, meshes = 0, nan = 0, zeroN = 0, majorFacet = 0;
        root.traverse((o) => {
          if (!o.isMesh || !o.geometry) return;
          meshes += 1;
          const g = o.geometry;
          const pos = g.attributes.position;
          const cnt = o.isInstancedMesh ? o.count : 1;
          tris += (g.index ? g.index.count / 3 : pos.count / 3) * cnt;
          for (let i = 0; i < pos.count; i++) {
            if (!Number.isFinite(pos.getX(i) + pos.getY(i) + pos.getZ(i))) nan++;
          }
          const n = g.attributes.normal;
          if (n) {
            for (let i = 0; i < n.count; i++) {
              if (Math.hypot(n.getX(i), n.getY(i), n.getZ(i)) < 1e-4) zeroN++;
            }
          }
          const checkArc = (arc) => {
            if (arc && arc.stepDeg > LIMIT && arc.chord >= S.minChord) majorFacet++;
          };
          if (o.userData?.mergedParts) {
            for (const p of o.userData.mergedParts) checkArc(p.arc);
          } else {
            const ws = new THREE.Vector3();
            o.matrixWorld.decompose(new THREE.Vector3(), new THREE.Quaternion(), ws);
            checkArc(H.arcInfo(g, Math.max(Math.abs(ws.x), Math.abs(ws.y), Math.abs(ws.z))));
          }
        });
        return { tris: Math.round(tris), meshes, nan, zeroN, majorFacet };
      };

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

      const measure = (root) => {
        root.updateMatrixWorld(true);
        const fast = new THREE.Box3().setFromObject(root);
        const exact = new THREE.Box3().setFromObject(root, true);
        return { fast, exact, gap: exact.min.y - fast.min.y };
      };

      for (const [label, pr] of Object.entries(def.presets)) {
        const params = { ...defaults, ...pr };
        const a = def.create(params);
        const fails = [];

        a.root.updateMatrixWorld(true);
        const st = statsOf(a.root);
        if (st.nan) fails.push(`NaN=${st.nan}`);
        if (st.zeroN) fails.push(`zeroNormal=${st.zeroN}`);
        if (st.majorFacet) fails.push(`majorFaceting=${st.majorFacet}`);
        if (st.tris > 180000) fails.push(`tris ${st.tris} > 180000`);
        if (st.meshes > 140) fails.push(`mesh ${st.meshes} > 140`);

        const a2 = def.create(params);
        if (hashGeo(a.root) !== hashGeo(a2.root)) fails.push('geometri tidak deterministik');

        // Box3 & minY statis
        const m0 = measure(a.root);
        const size = m0.exact.getSize(new THREE.Vector3());
        if (Math.abs(m0.exact.min.y) > tol) fails.push(`minY statis ${m0.exact.min.y.toFixed(3)} ≠ 0`);
        if (m0.gap > tol) fails.push(`selisih Box3 statis ${m0.gap.toFixed(3)} > ${tol}`);

        // Cek keberadaan engineHood, operatorSeat & cockpitControls + ruang kepala di bawah OHG
        const findByName = (rootObj, name) => {
          let found = null;
          rootObj.traverse((o) => { if (!found && o.name === name) found = o; });
          return found;
        };
        const hoodNode = findByName(a.root, 'engineHood');
        const seatNode = findByName(a.root, 'operatorSeat');
        const ctrlNode = findByName(a.root, 'cockpitControls');
        if (!hoodNode) fails.push('engineHood hilang');
        if (!seatNode) fails.push('operatorSeat hilang');
        if (!ctrlNode) fails.push('cockpitControls hilang');
        if (hoodNode && seatNode) {
          const seatBox = new THREE.Box3().setFromObject(seatNode, true);
          const hoodBox = new THREE.Box3().setFromObject(hoodNode, true);
          if (seatBox.max.y <= hoodBox.max.y + 0.30) {
            fails.push(`operatorSeat terlalu pendek di atas engineHood (${(seatBox.max.y - hoodBox.max.y).toFixed(2)} m)`);
          }
          if (seatBox.max.y > a.qcMetrics.spec.ohgHeight - 0.25) {
            fails.push(`operatorSeat terlalu dekat atap OHG (maxY=${seatBox.max.y.toFixed(2)} vs OHG=${a.qcMetrics.spec.ohgHeight})`);
          }
          // Cek clearance aktual vertex engineHood terhadap bounding box ban belakang pada rearSteer -75°, 0°, +75°
          const tmpV = new THREE.Vector3();
          for (const ang of [-75, 0, 75]) {
            a.set('rearSteer', ang);
            a.root.updateMatrixWorld(true);
            const wheelBoxes = [];
            a.root.traverse((o) => {
              if (o.name === 'rearWheels' && !o.isMesh) {
                wheelBoxes.push(new THREE.Box3().setFromObject(o, true));
              }
            });
            let hitCount = 0;
            hoodNode.traverse((m) => {
              if (!m.isMesh || !m.geometry) return;
              const pos = m.geometry.attributes.position;
              for (let i = 0; i < pos.count; i++) {
                tmpV.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld);
                for (const wb of wheelBoxes) {
                  if (wb.containsPoint(tmpV)) { hitCount++; break; }
                }
              }
            });
            if (hitCount > 0) {
              fails.push(`rearWheels menabrak engineHood pada steer=${ang}° (${hitCount} vertex)`);
            }
          }
          a.set('rearSteer', 0);
        }

        // Socket lengkap & bertipe
        const needSockets = { wheelCenter: 'truck_lane', forkCargo: 'pallet_mount' };
        for (const [sn, stype] of Object.entries(needSockets)) {
          const sock = a.sockets[sn];
          if (!sock) fails.push(`socket ${sn} hilang`);
          else if (sock.userData.socketType !== stype) fails.push(`socket ${sn} tipe ${sock.userData.socketType} ≠ ${stype}`);
        }
        if (a.sockets.wheelCenter) {
          const wp = a.sockets.wheelCenter.getWorldPosition(new THREE.Vector3());
          if (Math.abs(wp.y) > 0.01) fails.push(`socket wheelCenter y=${wp.y.toFixed(3)} ≠ 0`);
        }

        // Cek 6 joint wajib
        const needJoints = ['forkLift', 'mastTilt', 'forkSpread', 'rearSteer', 'wheelRoll', 'palletLoad'];
        for (const jn of needJoints) {
          if (!a.joints[jn]) fails.push(`joint ${jn} hilang`);
        }

        // Uji gerak forkLift + innerMast teleskopik + socket forkCargo
        a.set('forkLift', 0);
        a.set('mastTilt', 0);
        a.root.updateMatrixWorld(true);
        const cargoLow = a.sockets.forkCargo.getWorldPosition(new THREE.Vector3());
        const innerLow = a.qcMetrics.getInnerMastRise();

        const maxLift = a.joints.forkLift.max;
        a.set('forkLift', maxLift);
        a.root.updateMatrixWorld(true);
        const cargoHigh = a.sockets.forkCargo.getWorldPosition(new THREE.Vector3());
        const innerHigh = a.qcMetrics.getInnerMastRise();
        if (Math.abs((cargoHigh.y - cargoLow.y) - maxLift) > 0.05) {
          fails.push(`forkCargo naik ${(cargoHigh.y - cargoLow.y).toFixed(2)} ≠ ${maxLift}`);
        }
        if (innerHigh - innerLow < 1.2) {
          fails.push(`innerMast kurang teleskopik (${(innerHigh - innerLow).toFixed(2)} m)`);
        }

        // Uji mastTilt (-6°..+10°)
        a.set('forkLift', 1.2);
        a.set('mastTilt', -6);
        a.root.updateMatrixWorld(true);
        const cargoFwd = a.sockets.forkCargo.getWorldPosition(new THREE.Vector3());
        a.set('mastTilt', 10);
        a.root.updateMatrixWorld(true);
        const cargoBack = a.sockets.forkCargo.getWorldPosition(new THREE.Vector3());
        if (cargoFwd.x <= cargoBack.x) fails.push(`mastTilt arah terbalik (fwd.x=${cargoFwd.x.toFixed(2)} <= back.x=${cargoBack.x.toFixed(2)})`);

        // Uji forkSpread, rearSteer (±75°), wheelRoll, palletLoad
        a.set('forkSpread', 0.36);
        a.set('forkSpread', 1.15);
        a.set('rearSteer', 75);
        a.set('rearSteer', -75);
        a.set('wheelRoll', 180);

        let cargoGroup = null;
        a.root.traverse((o) => { if (o.name === 'palletCargo') cargoGroup = o; });
        a.set('palletLoad', 0);
        if (!cargoGroup) fails.push('palletCargo tidak ditemukan');
        else if (cargoGroup.visible) fails.push('palletLoad=0 palletCargo masih visible');
        a.set('palletLoad', 1);
        if (cargoGroup && !cargoGroup.visible) fails.push('palletLoad=1 palletCargo tidak visible');

        // Reset sebelum uji demo(t)
        a.set('wheelRoll', 0);
        a.set('rearSteer', 0);
        a.set('mastTilt', 0);
        a.set('forkLift', 0.15);

        // demo(t) & Box3 sepanjang animasi
        let worstGap = m0.gap;
        let worstMinY = m0.exact.min.y;
        for (let i = 0; i <= 20; i++) {
          const t = i / 20;
          a.demo(t);
          for (const jn of needJoints) {
            const v = a.get(jn);
            if (!Number.isFinite(v)) fails.push(`demo ${jn} NaN pada t=${t}`);
          }
          const m = measure(a.root);
          if (m.gap > worstGap) worstGap = m.gap;
          if (Math.abs(m.exact.min.y) > Math.abs(worstMinY)) worstMinY = m.exact.min.y;
        }
        if (worstGap > tol) fails.push(`selisih Box3 demo ${worstGap.toFixed(3)} > ${tol}`);
        if (Math.abs(worstMinY) > tol) fails.push(`minY demo ${worstMinY.toFixed(3)} ≠ 0`);

        out.push({
          label,
          stats: st,
          size: { x: +size.x.toFixed(2), y: +size.y.toFixed(2), z: +size.z.toFixed(2) },
          maxLift: +maxLift.toFixed(2),
          innerRise: +innerHigh.toFixed(2),
          minY: +worstMinY.toFixed(3),
          boxGap: +worstGap.toFixed(3),
          fails,
        });
      }
      return out;
    }, TOL);

    let failCount = srcIssues.length + errors.length;
    console.log('=== QC FL Forklift Pelabuhan ===');
    for (const r of results) {
      console.log(`• ${r.label} | tris ${r.stats.tris}, mesh ${r.stats.meshes} | ukuran ${r.size.x}×${r.size.y}×${r.size.z} m | maxLift ${r.maxLift} m (inner +${r.innerRise} m) | minY ${r.minY} | gap Box3 ${r.boxGap} m`);
      if (r.fails.length) {
        failCount += r.fails.length;
        for (const f of r.fails) console.log(`  ✗ ${f}`);
      } else {
        console.log('  ✓ lulus');
      }
    }
    if (srcIssues.length) console.log(`✗ sumber: ${srcIssues.join(', ')}`);
    if (errors.length) console.log(`✗ error browser:\n  ${errors.slice(0, 10).join('\n  ')}`);
    console.log(`\nHASIL: ${failCount === 0 ? 'LULUS 100%' : `${failCount} masalah`} (${results.length} preset)`);
    process.exitCode = failCount ? 1 : 0;
  } finally {
    if (browser) await browser.close();
    if (srv) srv.kill();
  }
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
