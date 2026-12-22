// Skrip QC Browser Orca + forensik 3D khusus aset S Silo & Gudang Biji-Bijian (grainSilo, REF-016).
// Menguji seluruh 5 preset + varian Kecil/Kosong:
// 1. Pondasi tepat y = 0, 0 error/404/NaN/normal nol, anggaran performa (<= 150k tris, <= 150 mesh).
// 2. Hopper-Bottom: uji segitiga aktual kolong drive-through truk (|x|<=4, |z|<=2, y 0.05..4.46 m) = 0 tabrakan!
// 3. Warehouse: raycast menembus kedua gerbang truk roll-up (saat dibuka) langsung melihat grainCargoPile!
// 4. Flat-Bottom: bottomOutlet tepat y = 1,20 m (cocok ke V Conveyor), kipas aerasi & terowongan menempel rapat.
// 5. Bukaan gerbang pagar atap di titik masuk tangga (0 halangan), parkir pour scale <= 0.02, & demo(t) aman y >= 0.
import { launchOrcaBrowser, isUrlReachable } from '../lib/orca-browser.mjs';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const PORT = Number(process.argv[2] || 5173);
const URL = `http://localhost:${PORT}/tools/qc/runner.html`;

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
  return await launchOrcaBrowser({ port: PORT });
}

function checkDeterminism() {
  const dir = 'src/assets/simpan/grain-silo';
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
  const srv = (await isUrlReachable(URL)) ? null : spawn(process.platform === 'win32' ? 'python' : 'python3', ['-u', 'serve.py', String(PORT)], { stdio: ['ignore', 'pipe', 'pipe'] });
  await waitForUrl(URL);
  const browser = await launchBrowser();
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });

  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`console.error: ${m.text()}`); });
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('response', (r) => { if (r.status() >= 400) errors.push(`HTTP ${r.status()} ${r.url()}`); });

  await page.goto(URL, { waitUntil: 'networkidle' });

  const results = await page.evaluate(async () => {
    const THREE = await import('three');
    const def = (await import('/src/assets/simpan/grain-silo/index.js')).default;
    const defaults = Object.fromEntries(Object.entries(def.params).map(([k, v]) => [k, v.value]));
    const configs = [
      ...Object.entries(def.presets).map(([label, p]) => ({ label, params: { ...defaults, ...p } })),
      {
        label: 'Silo Corong Kecil Kosong (QC Kolong)',
        params: { ...defaults, siloType: 'hopperBottom', sizeClass: 'Kecil', showCargo: false },
      },
    ];

    const boxGap = (A, B) => {
      if (A.isEmpty() || B.isEmpty()) return 99;
      const dx = Math.max(0, A.min.x - B.max.x, B.min.x - A.max.x);
      const dy = Math.max(0, A.min.y - B.max.y, B.min.y - A.max.y);
      const dz = Math.max(0, A.min.z - B.max.z, B.min.z - A.max.z);
      return Math.hypot(dx, dy, dz);
    };

    const report = [];
    for (const cfg of configs) {
      const a = def.create(cfg.params);
      a.root.updateMatrixWorld(true);

      let tris = 0;
      let meshes = 0;
      let nanVerts = 0;
      let zeroNormal = 0;
      a.root.traverse((o) => {
        if (!o.isMesh) return;
        meshes++;
        const g = o.geometry;
        const mult = o.isInstancedMesh ? o.count : 1;
        const pos = g.attributes.position;
        if (pos) {
          const triCount = g.index ? g.index.count / 3 : pos.count / 3;
          tris += Math.round(triCount * mult);
          for (let i = 0; i < pos.count; i++) {
            if (!Number.isFinite(pos.getX(i)) || !Number.isFinite(pos.getY(i)) || !Number.isFinite(pos.getZ(i))) nanVerts++;
          }
        }
        const n = g.attributes.normal;
        if (n) {
          for (let i = 0; i < n.count; i++) {
            const len = Math.hypot(n.getX(i), n.getY(i), n.getZ(i));
            if (!Number.isFinite(len) || len < 1e-4) zeroNormal++;
          }
        }
      });

      const findPartBoxes = (name) => {
        const out = [];
        a.root.traverse((o) => {
          if (o.isMesh && o.userData?.mergedParts) {
            for (const p of o.userData.mergedParts) {
              if (p.name === name) out.push(p.box.clone().applyMatrix4(o.matrixWorld));
            }
          } else if (o.isMesh && o.name === name) {
            out.push(new THREE.Box3().setFromObject(o));
          }
        });
        return out;
      };
      const unionBoxes = (boxes) => {
        const u = new THREE.Box3();
        for (const b of boxes) u.union(b);
        return u;
      };

      const totalBox = new THREE.Box3().setFromObject(a.root);
      const groundOk = Math.abs(totalBox.min.y) <= 0.015;

      // 1. Cek socket resmi model-domain.md
      const inPos = new THREE.Vector3();
      const outPos = new THREE.Vector3();
      a.sockets.roofInlet.getWorldPosition(inPos);
      a.sockets.bottomOutlet.getWorldPosition(outPos);
      const socketsOk = Boolean(a.sockets.roofInlet && a.sockets.bottomOutlet && a.sockets.truckLoadBay) &&
        (cfg.params.siloType !== 'flatBottom' || Math.abs(outPos.y - 1.20) <= 0.025) &&
        (cfg.params.siloType !== 'hopperBottom' || Math.abs(outPos.y - 4.50) <= 0.025);

      // 2. Uji kolong truk drive-through pada hopperBottom (segitiga aktual, R-COLL-02)
      let truckLaneClearOk = true;
      if (cfg.params.siloType === 'hopperBottom') {
        const laneBox = new THREE.Box3(new THREE.Vector3(-4.0, 0.05, -2.0), new THREE.Vector3(4.0, 4.46, 2.0));
        const tri = new THREE.Triangle();
        const vA = new THREE.Vector3(), vB = new THREE.Vector3(), vC = new THREE.Vector3();
        const instM = new THREE.Matrix4(), worldM = new THREE.Matrix4();
        a.root.traverse((o) => {
          if (!o.isMesh || !o.visible || !truckLaneClearOk) return;
          const pos = o.geometry.attributes.position;
          const idx = o.geometry.index;
          const cnt = o.isInstancedMesh ? o.count : 1;
          for (let c = 0; c < cnt && truckLaneClearOk; c++) {
            if (o.isInstancedMesh) {
              o.getMatrixAt(c, instM);
              worldM.multiplyMatrices(o.matrixWorld, instM);
            } else {
              worldM.copy(o.matrixWorld);
            }
            const nTri = idx ? idx.count / 3 : pos.count / 3;
            for (let t = 0; t < nTri; t++) {
              const i0 = idx ? idx.getX(t * 3) : t * 3;
              const i1 = idx ? idx.getX(t * 3 + 1) : t * 3 + 1;
              const i2 = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;
              vA.fromBufferAttribute(pos, i0).applyMatrix4(worldM);
              vB.fromBufferAttribute(pos, i1).applyMatrix4(worldM);
              vC.fromBufferAttribute(pos, i2).applyMatrix4(worldM);
              tri.set(vA, vB, vC);
              if (laneBox.intersectsTriangle(tri)) truckLaneClearOk = false;
            }
          }
        });
      }

      // 3. Uji raycast gerbang truk gudang (warehouse) melihat grainCargoPile saat pintu terbuka
      let warehouseDoorRayOk = true;
      if (cfg.params.siloType === 'warehouse' && cfg.params.showCargo) {
        a.set('serviceDoor', 1);
        a.set('cargoLevel', 0.85);
        a.root.updateMatrixWorld(true);
        const ray = new THREE.Raycaster();
        const leaves = findPartBoxes('bayDoorLeaf');
        for (const lf of leaves) {
          const cx = (lf.min.x + lf.max.x) / 2;
          ray.set(new THREE.Vector3(cx, 2.0, totalBox.max.z + 2.0), new THREE.Vector3(0, 0, -1));
          const hits = ray.intersectObject(a.root, true).filter((h) => h.object.visible);
          const first = hits[0]?.object?.name || '';
          if (first !== 'grainCargoPile') warehouseDoorRayOk = false;
        }
        a.set('serviceDoor', 0);
      }

      // 4. Uji bukaan gerbang pagar atap, kemiringan rusuk atap 30°, & keterhubungan ujung (R-MATE-02)
      let endpointSupportOk = true;
      let roofGateClearOk = true;
      let roofRibSlopeOk = true;
      if (cfg.params.siloType !== 'warehouse') {
        const landings = findPartBoxes('ladderTopLanding');
        const rails = findPartBoxes('roofGuardRail');
        for (const ld of landings) {
          const acc = new THREE.Box3(
            new THREE.Vector3(ld.min.x + 0.08, ld.max.y + 0.05, ld.min.z + 0.08),
            new THREE.Vector3(ld.max.x - 0.08, ld.max.y + 1.15, ld.max.z - 0.08)
          );
          if (rails.some((r) => r.intersectsBox(acc))) roofGateClearOk = false;
        }
        const fanPads = unionBoxes(findPartBoxes('aerationFanPad'));
        const fanMounts = findPartBoxes('aerationFanMount');
        for (const fm of fanMounts) if (boxGap(fm, fanPads) > 0.08) endpointSupportOk = false;

        // Cek kemiringan siloRoofRibs: ujung luar harus lebih rendah dari ujung puncak!
        const ribIM = a.root.getObjectByName('siloRoofRibs');
        if (ribIM?.isInstancedMesh && ribIM.count > 0) {
          const m = new THREE.Matrix4();
          ribIM.getMatrixAt(0, m);
          ribIM.geometry.computeBoundingBox();
          const lenZ = ribIM.geometry.boundingBox.max.z;
          const pA = new THREE.Vector3(0, 0, lenZ).applyMatrix4(m);
          const pB = new THREE.Vector3(0, 0, -lenZ).applyMatrix4(m);
          const outer = Math.hypot(pA.x, pA.z) > Math.hypot(pB.x, pB.z) ? pA : pB;
          const inner = outer === pA ? pB : pA;
          if (outer.y >= inner.y) roofRibSlopeOk = false;
        }

        // Cek lubang tembus fisik siloInletCollar + siloPeakRing saat roofHatch=90° (ray masuk di dalam lubang r=0,40 m langsung mengenai grainCargoPile!)
        a.set('roofHatch', 90);
        a.root.updateMatrixWorld(true);
        const rayIn = new THREE.Raycaster(new THREE.Vector3(0.12, inPos.y + 1.5, 0.08), new THREE.Vector3(0, -1, 0));
        const inHits = rayIn.intersectObject(a.root, true).filter((h) => h.object.visible);
        const firstHit = inHits[0];
        let firstHitName = firstHit?.object?.name || '';
        if (firstHit?.object?.userData?.mergedParts) {
          const mp = firstHit.object.userData.mergedParts.find((p) => firstHit.faceIndex >= p.startFace && firstHit.faceIndex < p.endFace);
          if (mp) firstHitName = mp.name;
        }
        if (cfg.params.showCargo && firstHitName !== 'grainCargoPile') endpointSupportOk = false;
        if (!cfg.params.showCargo && firstHitName === 'siloPeakRing') endpointSupportOk = false;
        a.set('roofHatch', 0);

        // Cek hopperBottom: grainCargoPile tidak pernah menembus keluar dinding kerucut hopperCone pada level 0.25..1.0!
        if (cfg.params.siloType === 'hopperBottom' && cfg.params.showCargo) {
          const rWall = cfg.params.sizeClass === 'Besar' ? 4.30 : cfg.params.sizeClass === 'Kecil' ? 2.80 : 3.65;
          const coneBot = 4.86;
          const neckR = 0.44;
          const ringY = coneBot + (rWall - neckR);
          const gMesh = a.root.getObjectByName('grainCargoPile');
          for (const lv of [0.25, 0.55, 0.85, 1.0]) {
            a.set('cargoLevel', lv);
            a.root.updateMatrixWorld(true);
            const pos = gMesh?.geometry?.attributes?.position;
            if (!pos) continue;
            for (let i = 0; i < pos.count; i++) {
              const y = pos.getY(i);
              if (y >= coneBot && y < ringY - 0.02) {
                const r = Math.hypot(pos.getX(i), pos.getZ(i));
                const rLimit = neckR + (y - coneBot) - 0.02;
                if (r > rLimit) endpointSupportOk = false;
              }
            }
          }
          a.set('cargoLevel', 0.78);
        }
      } else {
        // Cek seluruh warehouseWallFan menempel rapat pada dinding atas gudang (0 melayang!)
        const upperBox = unionBoxes(findPartBoxes('warehouseUpperWall'));
        const fans = findPartBoxes('warehouseWallFan');
        if (fans.length < 4) endpointSupportOk = false;
        for (const f of fans) if (boxGap(f, upperBox) > 0.04) endpointSupportOk = false;
        // Cek seluruh concreteButtress menapak ke tanah y = 0 & bayBollardBasePlate menapak apron
        const butts = findPartBoxes('concreteButtress');
        for (const b of butts) if (Math.abs(b.min.y) > 0.02) endpointSupportOk = false;
        const apronBox = unionBoxes(findPartBoxes('warehouseTruckApron'));
        const bolPlates = findPartBoxes('bayBollardBasePlate');
        if (bolPlates.length < 4) endpointSupportOk = false;
        for (const bp of bolPlates) if (boxGap(bp, apronBox) > 0.02) endpointSupportOk = false;
      }

      // 5. Cek parkir aliran tuang saat nonaktif (R-SCALE-01) & demo(t) aman y >= 0
      const pourObj = a.root.getObjectByName('dischargeGrainPour');
      const hiddenBoxCleanOk = !pourObj || (!pourObj.visible && pourObj.scale.x <= 0.02);

      let demoMinY = Infinity;
      for (let i = 0; i <= 40; i++) {
        a.demo(i / 40);
        a.root.updateMatrixWorld(true);
        const b = new THREE.Box3().setFromObject(a.root);
        demoMinY = Math.min(demoMinY, b.min.y);
      }
      const demoSafeOk = demoMinY >= -0.015;

      const normalsOk = nanVerts === 0 && zeroNormal === 0;
      const perfOk = tris <= 150000 && meshes <= 150;
      const allPass =
        normalsOk && perfOk && groundOk && socketsOk && truckLaneClearOk &&
        warehouseDoorRayOk && endpointSupportOk && roofGateClearOk && roofRibSlopeOk &&
        hiddenBoxCleanOk && demoSafeOk;

      report.push({
        label: cfg.label,
        tris,
        meshes,
        minY: +totalBox.min.y.toFixed(3),
        maxY: +totalBox.max.y.toFixed(2),
        inY: +inPos.y.toFixed(2),
        outY: +outPos.y.toFixed(2),
        demoMinY: +demoMinY.toFixed(3),
        normalsOk,
        perfOk,
        groundOk,
        socketsOk,
        truckLaneClearOk,
        warehouseDoorRayOk,
        endpointSupportOk,
        roofGateClearOk,
        roofRibSlopeOk,
        hiddenBoxCleanOk,
        demoSafeOk,
        allPass,
      });
    }

    return { report };
  });

  // Uji UI Viewer memilih Silo & gudang biji-bijian di halaman utama index.html
  await page.goto(`http://localhost:${PORT}/studio/index.html`, { waitUntil: 'networkidle' });
  const uiSwitchOk = await page.evaluate(async () => {
    for (let i = 0; i < 40; i++) {
      if (window.__viewer && document.querySelectorAll('#list button').length > 0) break;
      await new Promise((r) => setTimeout(r, 150));
    }
    const siloBtn = [...document.querySelectorAll('#list button')].find((b) => b.textContent.includes('Silo & gudang'));
    siloBtn?.click();
    for (let i = 0; i < 20; i++) {
      if ((document.getElementById('info')?.innerText || '').includes('Silo & gudang')) return true;
      await new Promise((r) => setTimeout(r, 150));
    }
    return false;
  });
  results.uiSwitchOk = uiSwitchOk;

  await browser.close();
  srv?.kill();

  console.log('=== QC BROWSER ORCA S: SILO & GUDANG BIJI-BIJIAN ===');
  console.log('Determinisme (0 Math.random/Date.now):', determinismIssues.length === 0 ? 'OK' : determinismIssues.join(', '));
  console.log('Error konsol / 404:', errors.length === 0 ? '0' : errors.join(' | '));
  console.log('UI Viewer pilih S:', results.uiSwitchOk ? 'OK' : 'GAGAL');

  let anyFail = determinismIssues.length > 0 || errors.length > 0 || !results.uiSwitchOk;
  for (const r of results.report) {
    console.log(`\n[${r.allPass ? 'LULUS' : 'GAGAL'}] ${r.label}`);
    console.log(`  Tris: ${r.tris.toLocaleString('id-ID')} | Mesh: ${r.meshes} | MinY: ${r.minY} m | MaxY: ${r.maxY} m | RoofIn: ${r.inY} m | OutY: ${r.outY} m | Demo minY: ${r.demoMinY} m`);
    if (!r.allPass) {
      anyFail = true;
      const failedKeys = Object.entries(r).filter(([k, v]) => k.endsWith('Ok') && v === false).map(([k]) => k);
      console.log('  Cek gagal:', failedKeys.join(', '));
    }
  }

  process.exit(anyFail ? 1 : 0);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
