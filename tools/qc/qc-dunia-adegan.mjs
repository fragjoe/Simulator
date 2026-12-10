// Automated Playwright verification for:
// 1. 3 new reusable assets (X transferTower, M highMastLight, R railBuffer) + Box3 fast-vs-exact check
// 2. Existing single-asset Viewer (H ecoHopper)
// 3. Dunia Terminal ('penuh' & 'fokusDermaga'): mounted assets, getGroundY() across weighbridge ramp, 0 NaN
// 4. All 3 Scenarios ('unloading', 'loading', 'rainStop'): deterministic t=0/mid/end, observable joint changes, 0 errors
// Usage: node tools/qc/qc-dunia-adegan.mjs [port]

import { chromium } from 'playwright';
import { spawn } from 'node:child_process';

const PORT = Number(process.argv[2] || 5195);
const URL = `http://127.0.0.1:${PORT}/`;
const BOX3_TOL = 0.02;

async function waitForUrl(url, ms = 15000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    try { if ((await fetch(url)).ok) return; } catch { /* wait */ }
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error(`Timeout waiting for ${url}`);
}

async function launchBrowser() {
  for (const channel of ['chrome', 'msedge', undefined]) {
    try {
      return await chromium.launch({
        ...(channel ? { channel } : {}),
        headless: true,
        args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--enable-unsafe-swiftshader'],
      });
    } catch { /* try next */ }
  }
  throw new Error('Could not launch Chromium via Playwright');
}

const py = process.platform === 'win32' ? 'python' : 'python3';
const srv = spawn(py, ['-u', 'serve.py', String(PORT)], { stdio: ['ignore', 'pipe', 'pipe'] });

let browser;
const failures = [];
const log = (msg) => console.log(msg);
const fail = (area, detail) => {
  failures.push({ area, detail });
  console.error(`[FAIL] ${area}: ${detail}`);
};

try {
  await waitForUrl(URL);
  browser = await launchBrowser();
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });

  const consoleErrors = [];
  const pageErrors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', (err) => {
    pageErrors.push(err.stack || err.message || String(err));
  });

  const drainErrors = (label) => {
    const errs = [...consoleErrors.map((e) => `console.error: ${e}`), ...pageErrors.map((e) => `pageerror: ${e}`)];
    consoleErrors.length = 0;
    pageErrors.length = 0;
    if (errs.length) fail(label, errs.join(' | '));
    return errs.length;
  };

  await page.goto(URL, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => Boolean(window.__viewer), { timeout: 15000 });
  drainErrors('Initial Viewer Load');

  // --- 1. 3 New Assets in Viewer + Box3 Fast-vs-Exact ---
  const NEW_ASSETS = [
    { id: 'transferTower', code: 'X', mod: '/src/assets/angkut/transfer-tower/index.js' },
    { id: 'highMastLight', code: 'M', mod: '/src/assets/properti/high-mast-light/index.js' },
    { id: 'railBuffer', code: 'R', mod: '/src/assets/properti/rail-buffer/index.js' },
  ];

  log('=== 1. NEW ASSETS (Viewer + Box3 fast-vs-exact) ===');
  for (const a of NEW_ASSETS) {
    const res = await page.evaluate(async ({ id, mod, tol }) => {
      const THREE = await import('three');
      window.__viewer.show(id);
      const cur = window.__viewer.actives?.[0]?.asset;
      if (!cur || !cur.root) return { ok: false, reason: 'window.__viewer.actives[0].asset missing' };
      cur.root.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(cur.root);
      const size = box.getSize(new THREE.Vector3());
      const viewerCheck = {
        empty: box.isEmpty(),
        minY: +box.min.y.toFixed(4),
        maxY: +box.max.y.toFixed(4),
        size: [+size.x.toFixed(3), +size.y.toFixed(3), +size.z.toFixed(3)],
        hasNaN: [box.min.x, box.min.y, box.min.z, box.max.x, box.max.y, box.max.z].some((v) => !Number.isFinite(v)),
      };

      // Box3 fast vs exact across all presets and demo(t)
      const def = (await import(mod)).default;
      const measure = (root) => {
        root.updateMatrixWorld(true);
        const fast = new THREE.Box3().setFromObject(root).min.y;
        const exact = new THREE.Box3();
        const v = new THREE.Vector3();
        root.traverse((o) => {
          if (!o.isMesh || !o.visible || !o.geometry?.attributes?.position) return;
          const pos = o.geometry.attributes.position;
          for (let i = 0; i < pos.count; i++) {
            v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
            exact.expandByPoint(v);
          }
        });
        return { fast, exact: exact.min.y, diff: exact.min.y - fast };
      };
      const presets = Object.entries(def.presets || { Default: {} });
      let maxGap = 0;
      const boxFails = [];
      for (const [pname, pval] of presets) {
        const inst = def.create({ ...def.params, ...pval });
        const samples = [0, 0.25, 0.5, 0.75, 1];
        for (const t of samples) {
          if (inst.demo) inst.demo(t);
          const m = measure(inst.root);
          if (Math.abs(m.diff) > maxGap) maxGap = Math.abs(m.diff);
          if (Math.abs(m.diff) > tol) {
            boxFails.push(`${pname}@t=${t}: fast=${m.fast.toFixed(3)} exact=${m.exact.toFixed(3)} diff=${m.diff.toFixed(3)}`);
          }
        }
      }
      return { ok: true, viewerCheck, presetCount: presets.length, maxGap: +maxGap.toFixed(4), boxFails };
    }, { id: a.id, mod: a.mod, tol: BOX3_TOL });

    drainErrors(`Asset ${a.code} (${a.id})`);
    if (!res.ok) {
      fail(`Asset ${a.code}`, res.reason);
    } else {
      const vc = res.viewerCheck;
      log(`  ${a.code} (${a.id}): size=${vc.size.join('x')}m, minY=${vc.minY}, presets=${res.presetCount}, maxBox3Gap=${res.maxGap}m`);
      if (vc.empty || vc.hasNaN) fail(`Asset ${a.code}`, `Invalid Box3: ${JSON.stringify(vc)}`);
      if (Math.abs(vc.minY) > 0.05) fail(`Asset ${a.code}`, `minY=${vc.minY} not near 0`);
      if (res.boxFails.length) fail(`Asset ${a.code} Box3`, res.boxFails.join('; '));
    }
  }

  // --- 2. Existing Single-Asset Viewer (H Eco-Hopper) ---
  log('=== 2. EXISTING SINGLE-ASSET VIEWER (H ecoHopper) ===');
  const hRes = await page.evaluate(async () => {
    const THREE = await import('three');
    window.__viewer.show('ecoHopper');
    const cur = window.__viewer.actives?.[0]?.asset;
    if (!cur || !cur.root) return { ok: false, reason: 'ecoHopper active asset missing' };
    cur.root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(cur.root);
    const size = box.getSize(new THREE.Vector3());
    return {
      ok: !box.isEmpty() && Number.isFinite(box.min.y),
      minY: +box.min.y.toFixed(4),
      size: [+size.x.toFixed(3), +size.y.toFixed(3), +size.z.toFixed(3)],
    };
  });
  drainErrors('Asset H (ecoHopper)');
  log(`  H (ecoHopper): size=${hRes.size?.join('x')}m, minY=${hRes.minY}`);
  if (!hRes.ok) fail('Asset H (ecoHopper)', JSON.stringify(hRes));

  // --- 3. Dunia Terminal ('penuh' and 'fokusDermaga') ---
  log('=== 3. DUNIA TERMINAL (penuh & fokusDermaga) ===');
  for (const preset of ['penuh', 'fokusDermaga']) {
    const wRes = await page.evaluate(async (worldPreset) => {
      const THREE = await import('three');
      window.__viewer.loadWorld({ worldPreset });
      const world = window.__viewer.world;
      if (!world || !world.root) return { ok: false, reason: 'world missing' };
      world.root.updateMatrixWorld(true);
      const assetKeys = Object.keys(world.assets || {});
      let meshCount = 0;
      let nanObjects = [];
      const tmp = new THREE.Vector3();
      world.root.traverse((o) => {
        if (o.isMesh) meshCount++;
        o.getWorldPosition(tmp);
        if (!Number.isFinite(tmp.x) || !Number.isFinite(tmp.y) || !Number.isFinite(tmp.z)) {
          nanObjects.push(o.name || o.type);
        }
      });

      // Test getGroundY() across weighbridge ramp (if weighbridge mounted) or apron
      const wbEntry = Object.entries(world.assets || {}).find(([k]) => k.toLowerCase().includes('weigh') || k === 'W' || k.startsWith('W_'));
      let groundSamples = [];
      let rampCheck = { tested: false };
      if (wbEntry) {
        const [wbKey, wbAsset] = wbEntry;
        const wbPos = new THREE.Vector3();
        wbAsset.root.getWorldPosition(wbPos);
        const xs = [-30, -24, -18, -12, -5, 0, 5, 12, 18, 24, 30].map((dx) => +(wbPos.x + dx).toFixed(2));
        groundSamples = xs.map((x) => ({ x, z: +wbPos.z.toFixed(2), y: +world.getGroundY(x, wbPos.z).toFixed(4) }));
        const ys = groundSamples.map((s) => s.y);
        const minG = Math.min(...ys);
        const maxG = Math.max(...ys);
        rampCheck = {
          tested: true,
          wbKey,
          wbPos: [+wbPos.x.toFixed(2), +wbPos.y.toFixed(2), +wbPos.z.toFixed(2)],
          minG,
          maxG,
          delta: +(maxG - minG).toFixed(4),
          hasNaN: ys.some((y) => !Number.isFinite(y)),
        };
      } else {
        const yApron = world.getGroundY(0, -10);
        rampCheck = { tested: false, yApron: +yApron.toFixed(4), hasNaN: !Number.isFinite(yApron) };
      }

      const summary = window.__viewer.getWorldSummary ? window.__viewer.getWorldSummary() : null;
      return {
        ok: true,
        assetCount: assetKeys.length,
        assetKeys,
        meshCount,
        nanCount: nanObjects.length,
        nanSample: nanObjects.slice(0, 5),
        rampCheck,
        groundSamples,
        summary,
      };
    }, preset);

    drainErrors(`Dunia ${preset}`);
    if (!wRes.ok) {
      fail(`Dunia ${preset}`, wRes.reason);
    } else {
      log(`  Dunia '${preset}': assets=${wRes.assetCount}, meshes=${wRes.meshCount}, nanObjects=${wRes.nanCount}, ramp=${JSON.stringify(wRes.rampCheck)}`);
      if (wRes.assetCount < 5) fail(`Dunia ${preset}`, `Too few assets mounted: ${wRes.assetCount}`);
      if (wRes.nanCount > 0) fail(`Dunia ${preset}`, `NaN positions found: ${wRes.nanSample.join(', ')}`);
      if (wRes.rampCheck.hasNaN) fail(`Dunia ${preset}`, `getGroundY returned NaN`);
      if (preset === 'penuh') {
        if (!wRes.rampCheck.tested) fail(`Dunia penuh`, `Weighbridge asset not found for getGroundY ramp check`);
        else if (wRes.rampCheck.delta < 0.30 || wRes.rampCheck.delta > 0.55) {
          fail(`Dunia penuh`, `Weighbridge ramp delta=${wRes.rampCheck.delta}m (expected ~0.42m). Samples: ${JSON.stringify(wRes.groundSamples)}`);
        }
      }
    }
  }

  // --- 4. All 3 Scenarios ('unloading', 'loading', 'rainStop') ---
  log('=== 4. SCENARIOS (unloading, loading, rainStop) ===');
  for (const scId of ['unloading', 'loading', 'rainStop']) {
    const sRes = await page.evaluate(async (scenarioId) => {
      const THREE = await import('three');
      window.__viewer.loadScenario(scenarioId, { autoCamera: true });
      const runner = window.__viewer.scenarioRunner;
      const world = window.__viewer.world;
      if (!runner || !world) return { ok: false, reason: 'runner or world missing' };

      const snapshotJoints = () => {
        const out = {};
        for (const [k, asset] of Object.entries(world.assets || {})) {
          if (!asset?.joints) continue;
          for (const [jn, j] of Object.entries(asset.joints)) {
            if (typeof j?.value === 'number') out[`${k}.${jn}`] = +j.value.toFixed(5);
          }
        }
        return out;
      };

      const checkNaN = () => {
        let count = 0;
        const v = new THREE.Vector3();
        world.root.updateMatrixWorld(true);
        world.root.traverse((o) => {
          o.getWorldPosition(v);
          if (!Number.isFinite(v.x) || !Number.isFinite(v.y) || !Number.isFinite(v.z)) count++;
        });
        return count;
      };

      const st0 = runner.getState();
      const dur = st0.duration || 60;
      const times = [0, +(dur * 0.5).toFixed(2), dur];

      const evalAt = (t) => {
        window.__viewer.setScenarioTime(t);
        const st = runner.getState();
        const joints = snapshotJoints();
        const nanCount = checkNaN();
        return { t, chapter: st.chapter?.id || st.chapter?.label || null, rain: +(st.rainIntensity ?? 0).toFixed(4), nanCount, joints };
      };

      const r0 = evalAt(times[0]);
      const rMid = evalAt(times[1]);
      const rEnd = evalAt(times[2]);

      // Determinism check: jump back to 0 then re-evaluate mid
      evalAt(times[0]);
      const rMid2 = evalAt(times[1]);
      const detDiffs = [];
      for (const key of Object.keys(rMid.joints)) {
        if (Math.abs((rMid.joints[key] ?? 0) - (rMid2.joints[key] ?? 0)) > 1e-4) {
          detDiffs.push(`${key}: ${rMid.joints[key]} vs ${rMid2.joints[key]}`);
        }
      }

      // Count observable joint changes across t=0, mid, end
      const changedJoints = [];
      for (const key of Object.keys(r0.joints)) {
        const a = r0.joints[key];
        const b = rMid.joints[key];
        const c = rEnd.joints[key];
        if (Math.abs(a - b) > 1e-4 || Math.abs(b - c) > 1e-4 || Math.abs(a - c) > 1e-4) {
          changedJoints.push(`${key}: ${a} -> ${b} -> ${c}`);
        }
      }

      return {
        ok: true,
        duration: dur,
        times,
        chapters: [r0.chapter, rMid.chapter, rEnd.chapter],
        rain: [r0.rain, rMid.rain, rEnd.rain],
        nanCounts: [r0.nanCount, rMid.nanCount, rEnd.nanCount],
        totalJoints: Object.keys(r0.joints).length,
        changedCount: changedJoints.length,
        changedSample: changedJoints.slice(0, 6),
        detDiffs,
      };
    }, scId);

    drainErrors(`Scenario ${scId}`);
    if (!sRes.ok) {
      fail(`Scenario ${scId}`, sRes.reason);
    } else {
      log(`  Scenario '${scId}' (${sRes.duration}s): changedJoints=${sRes.changedCount}/${sRes.totalJoints}, rain=[${sRes.rain.join(',')}], detDiffs=${sRes.detDiffs.length}, nan=[${sRes.nanCounts.join(',')}]`);
      if (sRes.nanCounts.some((n) => n > 0)) fail(`Scenario ${scId}`, `NaN positions: ${JSON.stringify(sRes.nanCounts)}`);
      if (sRes.detDiffs.length > 0) fail(`Scenario ${scId}`, `Non-deterministic joints: ${sRes.detDiffs.slice(0, 5).join('; ')}`);
      if (sRes.changedCount === 0) fail(`Scenario ${scId}`, `No observable joint changes across t=0/mid/end`);
      if (scId === 'rainStop' && Math.max(...sRes.rain) < 0.2) {
        fail(`Scenario rainStop`, `rainIntensity never rose: ${JSON.stringify(sRes.rain)}`);
      }
    }
  }

  // --- 5. Quantitative Verification of All 5 User Fixes ---
  log('=== 5. QUANTITATIVE VERIFICATION OF 5 USER FIXES ===');

  // 5A. Layout, Transfer Chains & Weighbridge Location (in 'penuh')
  const layoutRes = await page.evaluate(async () => {
    const THREE = await import('three');
    window.__viewer.loadWorld({ worldPreset: 'penuh' });
    const world = window.__viewer.world;
    world.root.updateMatrixWorld(true);

    const getWorldPos = (obj) => {
      const v = new THREE.Vector3();
      obj.getWorldPosition(v);
      return v;
    };
    const getSocketWorld = (assetKey, sockName) => {
      const a = world.assets?.[assetKey];
      const s = a?.sockets?.[sockName];
      if (!s) return null;
      return getWorldPos(s);
    };
    const boxOf = (obj) => new THREE.Box3().setFromObject(obj);

    // 2a. V_load_* vs L_loader.quayConveyorStub Box3 check
    const loader = world.assets?.L_loader;
    let quayStub = null;
    loader?.root?.traverse((o) => {
      if (o.name === 'quayConveyorStub') quayStub = o;
    });
    const quayStubBox = quayStub ? boxOf(quayStub) : null;
    const vLoadKeys = Object.keys(world.assets || {}).filter((k) => k.startsWith('V_load'));
    const vLoadCollisions = [];
    const vLoadBoxes = {};
    for (const k of vLoadKeys) {
      const b = boxOf(world.assets[k].root);
      vLoadBoxes[k] = { minX: +b.min.x.toFixed(2), maxX: +b.max.x.toFixed(2), minZ: +b.min.z.toFixed(2), maxZ: +b.max.z.toFixed(2) };
      if (quayStubBox && b.intersectsBox(quayStubBox)) {
        vLoadCollisions.push(k);
      }
    }

    // 2b. Bongkar (x ≈ -19) vs Muat (x ≈ -56) conveyor lines do NOT cross
    const vUnloadLineKeys = ['V_unload_rise', 'V_unload_gal'].filter((k) => world.assets?.[k]);
    const vLoadLineKeys = vLoadKeys;
    const lineCrossings = [];
    const unloadXs = [];
    const loadXs = [];
    for (const uk of vUnloadLineKeys) {
      const ub = boxOf(world.assets[uk].root);
      unloadXs.push(+((ub.min.x + ub.max.x) / 2).toFixed(2));
      for (const lk of vLoadLineKeys) {
        const lb = boxOf(world.assets[lk].root);
        if (ub.intersectsBox(lb)) lineCrossings.push(`${uk} x ${lk}`);
      }
    }
    for (const lk of vLoadLineKeys) {
      const lb = boxOf(world.assets[lk].root);
      loadXs.push(+((lb.min.x + lb.max.x) / 2).toFixed(2));
    }

    // 2c. U_unloader.outChute -> V_unload_apron.feedIn (< 1.5 m horizontal error)
    const uOut = getSocketWorld('U_unloader', 'outChute');
    const vIn = getSocketWorld('V_unload_apron', 'feedIn');
    const uToVHorizErr = (uOut && vIn) ? Math.hypot(uOut.x - vIn.x, uOut.z - vIn.z) : null;

    // 2d. Overhead silo gallery horizontal above silo roofs (|ΔY| < 0.5 m across gallery)
    let overheadGal = null;
    world.root.traverse((o) => {
      if (o.name === 'siloOverheadGallery') overheadGal = o;
    });
    let overheadCheck = { found: false };
    if (overheadGal) {
      const topYsLeft = [];
      const topYsRight = [];
      const allTopYs = [];
      const v = new THREE.Vector3();
      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
      overheadGal.traverse((o) => {
        if (!o.isMesh || !o.geometry?.attributes?.position) return;
        const pos = o.geometry.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
          if (v.x < minX) minX = v.x;
          if (v.x > maxX) maxX = v.x;
          if (v.y < minY) minY = v.y;
          if (v.y > maxY) maxY = v.y;
        }
      });
      const midX = (minX + maxX) / 2;
      overheadGal.traverse((o) => {
        if (!o.isMesh || !o.geometry?.attributes?.position) return;
        const pos = o.geometry.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
          if (v.y > maxY - 0.15) {
            allTopYs.push(v.y);
            if (v.x < midX) topYsLeft.push(v.y);
            else topYsRight.push(v.y);
          }
        }
      });
      const leftMaxY = topYsLeft.length ? Math.max(...topYsLeft) : maxY;
      const rightMaxY = topYsRight.length ? Math.max(...topYsRight) : maxY;
      const deltaY = Math.abs(leftMaxY - rightMaxY);
      const sFlat1Roof = getSocketWorld('S_flat_1', 'roofInlet');
      overheadCheck = {
        found: true,
        minX: +minX.toFixed(2),
        maxX: +maxX.toFixed(2),
        minY: +minY.toFixed(3),
        maxY: +maxY.toFixed(3),
        leftMaxY: +leftMaxY.toFixed(3),
        rightMaxY: +rightMaxY.toFixed(3),
        deltaY: +deltaY.toFixed(4),
        siloRoofY: sFlat1Roof ? +sFlat1Roof.y.toFixed(3) : null,
      };
    }

    // 3. Weighbridge W_main location & getGroundY ramp
    const wMain = world.assets?.W_main;
    const wPos = wMain ? getWorldPos(wMain.root) : null;
    const wBox = wMain ? boxOf(wMain.root) : null;
    const wGroundXs = [95, 100.33, 104.5, 108.73, 116, 124, 132, 139.27, 143.5, 147.67, 155];
    const wGroundYs = wGroundXs.map((x) => ({ x, y: +world.getGroundY(x, -56).toFixed(4) }));
    const yApronEast = world.getGroundY(95, -56);
    const yDeckCenter = world.getGroundY(124, -56);
    const yApronExit = world.getGroundY(155, -56);

    return {
      hasVLoadFeed: Boolean(world.assets?.V_load_feed),
      quayStubFound: Boolean(quayStub),
      vLoadKeys,
      vLoadCollisions,
      lineCrossings,
      unloadXs,
      loadXs,
      uOut: uOut ? [+uOut.x.toFixed(3), +uOut.y.toFixed(3), +uOut.z.toFixed(3)] : null,
      vIn: vIn ? [+vIn.x.toFixed(3), +vIn.y.toFixed(3), +vIn.z.toFixed(3)] : null,
      uToVHorizErr: uToVHorizErr !== null ? +uToVHorizErr.toFixed(4) : null,
      overheadCheck,
      wPos: wPos ? [+wPos.x.toFixed(2), +wPos.y.toFixed(2), +wPos.z.toFixed(2)] : null,
      wBoxMinX: wBox ? +wBox.min.x.toFixed(2) : null,
      wBoxMaxX: wBox ? +wBox.max.x.toFixed(2) : null,
      yApronEast: +yApronEast.toFixed(4),
      yDeckCenter: +yDeckCenter.toFixed(4),
      yApronExit: +yApronExit.toFixed(4),
      wGroundYs,
    };
  });
  drainErrors('Fix 2 & 3 Layout/Transfer/Weighbridge');
  log(`  Transfer: vLoad=${layoutRes.vLoadKeys.join(',')}, collisionsWithQuayStub=${layoutRes.vLoadCollisions.length}, lineCrossings=${layoutRes.lineCrossings.length}, unloadX=[${layoutRes.unloadXs}], loadX=[${layoutRes.loadXs}]`);
  log(`  U->V: uOut=${JSON.stringify(layoutRes.uOut)}, vIn=${JSON.stringify(layoutRes.vIn)}, horizErr=${layoutRes.uToVHorizErr}m`);
  log(`  Overhead Gallery: ${JSON.stringify(layoutRes.overheadCheck)}`);
  log(`  W_main: pos=${JSON.stringify(layoutRes.wPos)}, boxX=[${layoutRes.wBoxMinX}, ${layoutRes.wBoxMaxX}], groundY=[${layoutRes.yApronEast} -> ${layoutRes.yDeckCenter} -> ${layoutRes.yApronExit}]`);

  if (layoutRes.hasVLoadFeed) fail('Fix 2 Transfer', 'V_load_feed still mounted');
  if (!layoutRes.quayStubFound) fail('Fix 2 Transfer', 'L_loader.quayConveyorStub not found');
  if (layoutRes.vLoadCollisions.length > 0) fail('Fix 2 Transfer', `V_load_* intersects L_loader.quayConveyorStub: ${layoutRes.vLoadCollisions.join(', ')}`);
  if (layoutRes.lineCrossings.length > 0) fail('Fix 2 Transfer', `Bongkar/Muat conveyor lines cross: ${layoutRes.lineCrossings.join(', ')}`);
  if (layoutRes.uToVHorizErr === null || layoutRes.uToVHorizErr >= 1.5) fail('Fix 2 Transfer', `U_unloader.outChute -> V_unload_apron.feedIn horizErr=${layoutRes.uToVHorizErr}m (must be < 1.5m)`);
  if (!layoutRes.overheadCheck.found || layoutRes.overheadCheck.deltaY >= 0.5) {
    fail('Fix 2 Overhead Gallery', `Overhead gallery not horizontal: ${JSON.stringify(layoutRes.overheadCheck)}`);
  }
  if (layoutRes.overheadCheck.siloRoofY !== null && layoutRes.overheadCheck.maxY <= layoutRes.overheadCheck.siloRoofY) {
    fail('Fix 2 Overhead Gallery', `Overhead gallery maxY=${layoutRes.overheadCheck.maxY} not above siloRoofY=${layoutRes.overheadCheck.siloRoofY}`);
  }
  if (!layoutRes.wPos || layoutRes.wPos[0] < 100 || Math.abs(layoutRes.wPos[2] + 56) > 2) {
    fail('Fix 3 Weighbridge', `W_main pos=${JSON.stringify(layoutRes.wPos)} (expected x>=100, z≈-56)`);
  }
  if (layoutRes.wBoxMinX === null || layoutRes.wBoxMinX <= 85) {
    fail('Fix 3 Weighbridge', `W_main boxMinX=${layoutRes.wBoxMinX} intrudes into central corridor [-60, +85]`);
  }
  if (Math.abs(layoutRes.yApronEast - 3.50) > 0.02 || Math.abs(layoutRes.yDeckCenter - 3.92) > 0.02 || Math.abs(layoutRes.yApronExit - 3.50) > 0.02) {
    fail('Fix 3 Weighbridge', `getGroundY across W_main expected 3.50->3.92->3.50, got ${layoutRes.yApronEast}->${layoutRes.yDeckCenter}->${layoutRes.yApronExit}`);
  }

  // 5B. Unloading Scenario: Procedure, Truck Turn Smoothness (0.25s), G_mhc & U_unloader Clearances
  const unloadCheck = await page.evaluate(async () => {
    const THREE = await import('three');
    window.__viewer.loadScenario('unloading', { autoCamera: false });
    const world = window.__viewer.world;
    const jVal = (k, jn) => world.assets?.[k]?.joints?.[jn]?.value;
    const sockPos = (k, sn) => {
      world.root.updateMatrixWorld(true);
      const s = world.assets?.[k]?.sockets?.[sn];
      if (!s) return null;
      const v = new THREE.Vector3();
      s.getWorldPosition(v);
      return v;
    };

    // Procedure check across t = 0..72 step 4s (use scenarioRunner.setTime directly to avoid 150+ SwiftShader renders)
    const runner = window.__viewer.scenarioRunner;
    let maxLoaderFlow = 0;
    let minBargeTarp = 1;
    let maxE2Flow = 0;
    for (let t = 0; t <= 72; t += 4) {
      runner.setTime(t, { applyCamera: false });
      maxLoaderFlow = Math.max(maxLoaderFlow, Math.abs(jVal('L_loader', 'cargoFlow') ?? 0));
      minBargeTarp = Math.min(minBargeTarp, jVal('N_barge', 'tarpCover') ?? 0);
      maxE2Flow = Math.max(maxE2Flow, Math.abs(jVal('E_2', 'cargoFlow') ?? 0));
    }

    // Truck T_1 smoothness every 0.25s across drive t=32..66
    let prevYaw = null;
    let maxDeltaYawDeg = 0;
    let maxDeltaYawT = 0;
    let maxSteerDeg = 0;
    let maxArticCurveDeg = 0;
    let maxArticWeighDeg = 0;
    let weighSamples = 0;
    const wrapAngle = (a) => {
      while (a > Math.PI) a -= Math.PI * 2;
      while (a < -Math.PI) a += Math.PI * 2;
      return a;
    };
    for (let i = 0; i <= 136; i++) {
      const t = 32 + i * 0.25;
      runner.setTime(t, { applyCamera: false });
      const t1 = world.assets?.T_1;
      const yaw = t1.root.rotation.y;
      const x = t1.root.position.x;
      const z = t1.root.position.z;
      const steer = Math.abs(jVal('T_1', 'steerAngle') ?? 0);
      const artic = Math.abs(jVal('T_1', 'articulation') ?? 0);
      if (prevYaw !== null) {
        const dy = Math.abs(wrapAngle(yaw - prevYaw)) * (180 / Math.PI);
        if (dy > maxDeltaYawDeg) { maxDeltaYawDeg = dy; maxDeltaYawT = t; }
      }
      prevYaw = yaw;
      if (steer > maxSteerDeg) maxSteerDeg = steer;
      if (artic > maxArticCurveDeg) maxArticCurveDeg = artic;
      if (x >= 101 && x <= 147 && Math.abs(z + 56) < 1.5) {
        weighSamples++;
        if (artic > maxArticWeighDeg) maxArticWeighDeg = artic;
      }
    }

    // G_mhc grab tip during scoop (t=13.0 -> u=0.233 in cycle 9.5..24.5) and dump (t=20.0 -> u=0.70)
    runner.setTime(13.0, { applyCamera: false });
    const grabScoop = sockPos('G_mhc', 'grabMouth');
    runner.setTime(20.0, { applyCamera: false });
    const grabDump = sockPos('G_mhc', 'grabMouth');
    const ecoMouth = sockPos('H_eco', 'intakeMouth');
    const dumpHorizErr = (grabDump && ecoMouth) ? Math.hypot(grabDump.x - ecoMouth.x, grabDump.z - ecoMouth.z) : null;

    // U_unloader intake tip during suction (t=20, 35, 60) inside hold_4 (coaming x∈[-4.62, 13.12], z∈[9.51, 25.41])
    const uSamples = [];
    for (const t of [20, 35, 60]) {
      runner.setTime(t, { applyCamera: false });
      const p = sockPos('U_unloader', 'intakeHead');
      if (p) {
        const marginX = Math.min(p.x - (-4.62), 13.12 - p.x);
        const marginZ = Math.min(p.z - 9.51, 25.41 - p.z);
        uSamples.push({ t, pos: [+p.x.toFixed(2), +p.y.toFixed(2), +p.z.toFixed(2)], minMargin: +Math.min(marginX, marginZ).toFixed(2) });
      }
    }

    return {
      maxLoaderFlow,
      minBargeTarp,
      maxE2Flow,
      truck: {
        maxDeltaYawDeg: +maxDeltaYawDeg.toFixed(3),
        maxDeltaYawT,
        maxSteerDeg: +maxSteerDeg.toFixed(2),
        maxArticCurveDeg: +maxArticCurveDeg.toFixed(2),
        maxArticWeighDeg: +maxArticWeighDeg.toFixed(2),
        weighSamples,
      },
      grabScoop: grabScoop ? [+grabScoop.x.toFixed(2), +grabScoop.y.toFixed(2), +grabScoop.z.toFixed(2)] : null,
      grabDump: grabDump ? [+grabDump.x.toFixed(2), +grabDump.y.toFixed(2), +grabDump.z.toFixed(2)] : null,
      ecoMouth: ecoMouth ? [+ecoMouth.x.toFixed(2), +ecoMouth.y.toFixed(2), +ecoMouth.z.toFixed(2)] : null,
      dumpHorizErr: dumpHorizErr !== null ? +dumpHorizErr.toFixed(3) : null,
      uSamples,
    };
  });
  drainErrors('Fix 1/4/5 Unloading');
  log(`  Unloading proc: L_cargoFlow=${unloadCheck.maxLoaderFlow}, N_tarp=${unloadCheck.minBargeTarp}, E2_cargoFlow=${unloadCheck.maxE2Flow}`);
  log(`  Truck T_1 (0.25s): max|Δyaw|=${unloadCheck.truck.maxDeltaYawDeg}°@t=${unloadCheck.truck.maxDeltaYawT}, max|steer|=${unloadCheck.truck.maxSteerDeg}°, max|artic|=${unloadCheck.truck.maxArticCurveDeg}°, weighbridge|artic|=${unloadCheck.truck.maxArticWeighDeg}° (n=${unloadCheck.truck.weighSamples})`);
  log(`  G_mhc: scoop=${JSON.stringify(unloadCheck.grabScoop)}, dump=${JSON.stringify(unloadCheck.grabDump)} vs H_eco=${JSON.stringify(unloadCheck.ecoMouth)} (err=${unloadCheck.dumpHorizErr}m)`);
  log(`  U_unloader suction: ${JSON.stringify(unloadCheck.uSamples)}`);

  if (unloadCheck.maxLoaderFlow > 0) fail('Fix 1 Unloading', `L_loader cargoFlow=${unloadCheck.maxLoaderFlow} (expected 0)`);
  if (unloadCheck.minBargeTarp < 1) fail('Fix 1 Unloading', `N_barge tarpCover=${unloadCheck.minBargeTarp} (expected 1)`);
  if (unloadCheck.maxE2Flow > 0) fail('Fix 1 Unloading', `E_2 cargoFlow=${unloadCheck.maxE2Flow} (expected 0)`);

  if (unloadCheck.truck.maxDeltaYawDeg >= 8) fail('Fix 4 Truck Turn', `max|Δyaw|=${unloadCheck.truck.maxDeltaYawDeg}° >= 8° at t=${unloadCheck.truck.maxDeltaYawT}`);
  if (unloadCheck.truck.maxSteerDeg < 15) fail('Fix 4 Truck Turn', `max|steerAngle|=${unloadCheck.truck.maxSteerDeg}° < 15°`);
  if (unloadCheck.truck.maxArticCurveDeg < 15) fail('Fix 4 Truck Turn', `max|articulation|=${unloadCheck.truck.maxArticCurveDeg}° < 15° on curves`);
  if (unloadCheck.truck.weighSamples === 0 || unloadCheck.truck.maxArticWeighDeg >= 3) {
    fail('Fix 4 Truck Turn', `weighbridge articulation=${unloadCheck.truck.maxArticWeighDeg}° (samples=${unloadCheck.truck.weighSamples}, expected < 3°)`);
  }

  const gs = unloadCheck.grabScoop;
  if (!gs || gs[0] < 44 || gs[0] > 59 || gs[2] < 11 || gs[2] > 24 || gs[1] >= 7.5) {
    fail('Fix 5 G_mhc Scoop', `grabMouth=${JSON.stringify(gs)} outside hold_2 [44..59, <7.5, 11..24]`);
  }
  const gd = unloadCheck.grabDump;
  if (!gd || unloadCheck.dumpHorizErr === null || unloadCheck.dumpHorizErr > 1.0 || gd[1] <= 17.6) {
    fail('Fix 5 G_mhc Dump', `grabMouth=${JSON.stringify(gd)}, horizErr=${unloadCheck.dumpHorizErr}m (expected <=1.0m, y>17.6)`);
  }
  for (const us of unloadCheck.uSamples) {
    const [ux, , uz] = us.pos;
    if (ux < -2 || ux > 11 || uz < 11 || uz > 24 || us.minMargin <= 3.0) {
      fail('Fix 5 U_unloader', `t=${us.t} intakeHead=${JSON.stringify(us.pos)}, minMargin=${us.minMargin}m (expected x∈[-2,11], z∈[11,24], margin>3m)`);
    }
  }

  // 5C. Loading Scenario: Procedure & L_loader Chute Outlet in hold_5 (NEVER z > 30)
  const loadCheck = await page.evaluate(async () => {
    const THREE = await import('three');
    window.__viewer.loadScenario('loading', { autoCamera: false });
    const world = window.__viewer.world;
    const dur = window.__viewer.scenarioRunner.getState().duration || 65;
    const jVal = (k, jn) => world.assets?.[k]?.joints?.[jn]?.value;
    const sockPos = (k, sn) => {
      world.root.updateMatrixWorld(true);
      const s = world.assets?.[k]?.sockets?.[sn];
      if (!s) return null;
      const v = new THREE.Vector3();
      s.getWorldPosition(v);
      return v;
    };

    const runner = window.__viewer.scenarioRunner;
    let maxUnloaderFlow = 0;
    let maxEcoFlow = 0;
    let minBargeTarp = 1;
    let maxChuteZ = -Infinity;
    const gSlewSet = new Set();
    for (let t = 0; t <= dur; t += 2) {
      runner.setTime(t, { applyCamera: false });
      maxUnloaderFlow = Math.max(maxUnloaderFlow, Math.abs(jVal('U_unloader', 'cargoFlow') ?? 0));
      maxEcoFlow = Math.max(maxEcoFlow, Math.abs(jVal('H_eco', 'cargoFlow') ?? 0));
      minBargeTarp = Math.min(minBargeTarp, jVal('N_barge', 'tarpCover') ?? 0);
      gSlewSet.add(+(jVal('G_mhc', 'slew') ?? 0).toFixed(2));
      const c = sockPos('L_loader', 'chuteOutlet');
      if (c && c.z > maxChuteZ) maxChuteZ = c.z;
    }

    // Pouring samples inside hold_5 (coaming x∈[-28.27, -10.53], z∈[9.51, 25.41])
    const lSamples = [];
    for (const t of [36, 44, 52]) {
      runner.setTime(t, { applyCamera: false });
      const p = sockPos('L_loader', 'chuteOutlet');
      const flow = jVal('L_loader', 'cargoFlow') ?? 0;
      if (p) {
        const marginX = Math.min(p.x - (-28.27), -10.53 - p.x);
        const marginZ = Math.min(p.z - 9.51, 25.41 - p.z);
        lSamples.push({ t, flow: +flow.toFixed(2), pos: [+p.x.toFixed(2), +p.y.toFixed(2), +p.z.toFixed(2)], minMargin: +Math.min(marginX, marginZ).toFixed(2) });
      }
    }

    return {
      maxUnloaderFlow,
      maxEcoFlow,
      minBargeTarp,
      gMhcMoved: gSlewSet.size > 1,
      maxChuteZ: +maxChuteZ.toFixed(2),
      lSamples,
    };
  });
  drainErrors('Fix 1/5 Loading');
  log(`  Loading proc: U_cargoFlow=${loadCheck.maxUnloaderFlow}, H_cargoFlow=${loadCheck.maxEcoFlow}, G_moved=${loadCheck.gMhcMoved}, N_tarp=${loadCheck.minBargeTarp}, maxChuteZ=${loadCheck.maxChuteZ}`);
  log(`  L_loader pouring: ${JSON.stringify(loadCheck.lSamples)}`);

  if (loadCheck.maxUnloaderFlow > 0) fail('Fix 1 Loading', `U_unloader cargoFlow=${loadCheck.maxUnloaderFlow} (expected 0)`);
  if (loadCheck.maxEcoFlow > 0) fail('Fix 1 Loading', `H_eco cargoFlow=${loadCheck.maxEcoFlow} (expected 0)`);
  if (loadCheck.gMhcMoved) fail('Fix 1 Loading', `G_mhc moved during loading scenario`);
  if (loadCheck.minBargeTarp < 1) fail('Fix 1 Loading', `N_barge tarpCover=${loadCheck.minBargeTarp} (expected 1)`);
  if (loadCheck.maxChuteZ > 30) fail('Fix 5 L_loader', `chuteOutlet reached z=${loadCheck.maxChuteZ} > 30 (spilling over side!)`);
  for (const ls of loadCheck.lSamples) {
    const [lx, , lz] = ls.pos;
    if (lx < -26 || lx > -12 || lz < 11 || lz > 24 || ls.minMargin <= 3.0) {
      fail('Fix 5 L_loader', `t=${ls.t} chuteOutlet=${JSON.stringify(ls.pos)}, minMargin=${ls.minMargin}m (expected x∈[-26,-12], z∈[11,24], margin>3m)`);
    }
  }

  // 5D. RainStop Scenario: L_loader cargoFlow===0 ALL times (0..50), U & G stop/retract, K_main hatches close cleanly
  const rainCheck = await page.evaluate(async () => {
    window.__viewer.loadScenario('rainStop', { autoCamera: false });
    const world = window.__viewer.world;
    const jVal = (k, jn) => world.assets?.[k]?.joints?.[jn]?.value;

    const runner = window.__viewer.scenarioRunner;
    let maxLoaderFlow = 0;
    let maxUFlowAfterRain = 0;
    let maxHFlowAfterRain = 0;
    for (let t = 0; t <= 50; t += 2) {
      runner.setTime(t, { applyCamera: false });
      maxLoaderFlow = Math.max(maxLoaderFlow, Math.abs(jVal('L_loader', 'cargoFlow') ?? 0));
      if (t >= 14) {
        maxUFlowAfterRain = Math.max(maxUFlowAfterRain, Math.abs(jVal('U_unloader', 'cargoFlow') ?? 0));
        maxHFlowAfterRain = Math.max(maxHFlowAfterRain, Math.abs(jVal('H_eco', 'cargoFlow') ?? 0));
      }
    }
    runner.setTime(2, { applyCamera: false });
    const uLuffBefore = jVal('U_unloader', 'luff') ?? 0;
    const uSlewBefore = jVal('U_unloader', 'slew') ?? 0;
    const uTeleBefore = jVal('U_unloader', 'armTelescope') ?? 0;
    const gSlewBefore = jVal('G_mhc', 'slew') ?? 0;
    runner.setTime(50, { applyCamera: false });
    const uLuffEnd = jVal('U_unloader', 'luff') ?? 0;
    const uSlewEnd = jVal('U_unloader', 'slew') ?? 0;
    const uTeleEnd = jVal('U_unloader', 'armTelescope') ?? 0;
    const gSlewEnd = jVal('G_mhc', 'slew') ?? 0;
    const hatchesEnd = [];
    for (let i = 1; i <= 7; i++) hatchesEnd.push(+(jVal('K_main', `hatchHold${i}`) ?? 0).toFixed(4));

    return {
      maxLoaderFlow,
      maxUFlowAfterRain,
      maxHFlowAfterRain,
      uRetracted: uLuffEnd >= uLuffBefore + 19.5 && Math.abs(uSlewEnd - uSlewBefore) > 80 && uTeleEnd < 0.1,
      gRetracted: Math.abs(gSlewEnd - gSlewBefore) > 30,
      uLuffBefore: +uLuffBefore.toFixed(1),
      uLuffEnd: +uLuffEnd.toFixed(1),
      uSlewBefore: +uSlewBefore.toFixed(1),
      uSlewEnd: +uSlewEnd.toFixed(1),
      uTeleBefore: +uTeleBefore.toFixed(1),
      uTeleEnd: +uTeleEnd.toFixed(1),
      gSlewBefore: +gSlewBefore.toFixed(1),
      gSlewEnd: +gSlewEnd.toFixed(1),
      hatchesEnd,
    };
  });
  drainErrors('Fix 1 RainStop');
  log(`  RainStop: L_cargoFlow=${rainCheck.maxLoaderFlow}, U_afterRain=${rainCheck.maxUFlowAfterRain}, H_afterRain=${rainCheck.maxHFlowAfterRain}, U_luff=${rainCheck.uLuffBefore}->${rainCheck.uLuffEnd}, U_slew=${rainCheck.uSlewBefore}->${rainCheck.uSlewEnd}, U_tele=${rainCheck.uTeleBefore}->${rainCheck.uTeleEnd}, G_slew=${rainCheck.gSlewBefore}->${rainCheck.gSlewEnd}, hatchesEnd=[${rainCheck.hatchesEnd.join(',')}]`);

  if (rainCheck.maxLoaderFlow > 0) fail('Fix 1 RainStop', `L_loader cargoFlow=${rainCheck.maxLoaderFlow} (must be 0 at ALL times t=0..50)`);
  if (rainCheck.maxUFlowAfterRain > 0) fail('Fix 1 RainStop', `U_unloader cargoFlow=${rainCheck.maxUFlowAfterRain} after rain`);
  if (rainCheck.maxHFlowAfterRain > 0) fail('Fix 1 RainStop', `H_eco cargoFlow=${rainCheck.maxHFlowAfterRain} after rain`);
  if (!rainCheck.uRetracted) fail('Fix 1 RainStop', `U_unloader did not retract: luff ${rainCheck.uLuffBefore}->${rainCheck.uLuffEnd}, slew ${rainCheck.uSlewBefore}->${rainCheck.uSlewEnd}, tele ${rainCheck.uTeleBefore}->${rainCheck.uTeleEnd}`);
  if (!rainCheck.gRetracted) fail('Fix 1 RainStop', `G_mhc did not retract: slew ${rainCheck.gSlewBefore}->${rainCheck.gSlewEnd}`);
  if (rainCheck.hatchesEnd.some((v) => v > 0.001)) fail('Fix 1 RainStop', `K_main hatches not closed at t=50: ${JSON.stringify(rainCheck.hatchesEnd)}`);

  // --- 6. Switch back to Single-Asset Viewer ---
  log('=== 5. RETURN TO SINGLE-ASSET VIEWER (H ecoHopper) ===');
  const backOk = await page.evaluate(() => {
    window.__viewer.show('ecoHopper');
    return Boolean(window.__viewer.actives?.[0]?.asset?.root && !window.__viewer.world);
  });
  drainErrors('Return to Single-Asset');
  log(`  Return to ecoHopper: ok=${backOk}`);
  if (!backOk) fail('Return to Single-Asset', 'world not cleaned up or current asset missing');

  log('\n=== SUMMARY ===');
  if (failures.length === 0) {
    log('ALL CHECKS PASSED (0 failures)');
  } else {
    log(`FAILED (${failures.length} issues):`);
    for (const f of failures) log(`  - ${f.area}: ${f.detail}`);
    process.exitCode = 1;
  }
} finally {
  if (browser) await browser.close().catch(() => {});
  srv.kill('SIGTERM');
}
