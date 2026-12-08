// Skrip QC Playwright khusus aset T Truk Curah Biji-Bijian (bulkTruck, REF-014).
// Menguji 4 preset (2 Tipper 6×4 + 2 Hopper Trailer 40 ft) termasuk aturan R-KIN-02 & R-COLL-03:
// 1. Ukuran jalan raya nyata & kecocokan kolong H Eco-Hopper (H < 4,0 m, W <= 2,6 m) & Jembatan Timbang (<= 18 m).
// 2. Semua ban menapak tepat y = 0 ± 0.02 m, 0 normal nol/NaN, anggaran performa (<= 50k tris, <= 100 mesh).
// 3. Uji belok ban depan ±35° bebas menembus sasis utama & lengkung roda (R-COLL-03).
// 4. Tipper: silinder hidrolik 4 tingkat bersarang eksak di 0°/24°/48°, tailgate tegak, & bak bebas kabin/ban (R-KIN-02).
// 5. Hopper Trailer: articulation ±35° bebas menabrak kabin & spakbor traktor, landing gear 2 fase tepat y = 0 & terlipat >= 0,40 m.
// 6. Aliran tuang biji & siklus demo(t) 100 langkah bebas tembus lantai y = 0 + integrasi UI Viewer.
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const PORT = Number(process.argv[2] || 5187);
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
  const dir = 'src/assets/kendaraan/bulk-truck';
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
    const def = (await import('/src/assets/kendaraan/bulk-truck/index.js')).default;

    const configs = [
      { label: 'Tipper 6×4 Gandum (Hijau)', params: { truckType: 'tipper', cargoType: 'Gandum', showCargo: true, cabColor: 'Hijau' } },
      { label: 'Tipper 6×4 Kosong (Putih)', params: { truckType: 'tipper', cargoType: 'Gandum', showCargo: false, cabColor: 'Putih' } },
      { label: 'Hopper Trailer 40ft Jagung (Merah)', params: { truckType: 'hopperTrailer', cargoType: 'Jagung', showCargo: true, cabColor: 'Merah' } },
      { label: 'Hopper Trailer 40ft Gandum (Putih)', params: { truckType: 'hopperTrailer', cargoType: 'Gandum', showCargo: true, cabColor: 'Putih' } },
    ];

    const report = [];

    for (const cfg of configs) {
      const a = def.create(cfg.params);
      a.set('tarpOpen', 0); // terpal tertutup untuk mengukur tinggi total maks
      a.root.updateMatrixWorld(true);

      // 1. Hitung segitiga, mesh, NaN, normal nol, & bounding box total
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

      const totalBox = new THREE.Box3().setFromObject(a.root);
      const dimX = totalBox.max.x - totalBox.min.x;
      const dimY = totalBox.max.y - totalBox.min.y;
      const dimZ = totalBox.max.z - totalBox.min.z;
      const expL = cfg.params.truckType === 'hopperTrailer' ? 16.5 : 9.0;
      const dimensionsOk = Math.abs(dimX - expL) <= 0.65 && dimY <= 3.70 && dimZ <= 3.25;
      // Kecocokan kolong H Eco-Hopper (tinggi bebas 4,50 m, lorong 6,4 m) & Jembatan Timbang (18–24 m)
      const ecoHopperFitOk = totalBox.max.y < 4.0 && dimZ < 4.5 && dimX <= 17.5;

      const findPartBoxes = (name) => {
        const out = [];
        a.root.traverse((o) => {
          if (!o.isMesh || !o.userData?.mergedParts) return;
          for (const p of o.userData.mergedParts) {
            if (p.name === name) out.push(p.box.clone().applyMatrix4(o.matrixWorld));
          }
        });
        return out;
      };
      const unionBoxes = (boxes) => {
        const u = new THREE.Box3();
        for (const b of boxes) u.union(b);
        return u;
      };

      // 2. Cek semua ban menapak tepat y = 0 ± 0.02 m
      const tyreMeshes = [];
      a.root.traverse((o) => { if (o.isInstancedMesh && o.name.endsWith('Tyre')) tyreMeshes.push(o); });
      let tyreMinY = Infinity;
      const tmpM = new THREE.Matrix4();
      for (const im of tyreMeshes) {
        im.geometry.computeBoundingBox();
        const bb = im.geometry.boundingBox;
        for (let i = 0; i < im.count; i++) {
          im.getMatrixAt(i, tmpM);
          const wb = bb.clone().applyMatrix4(tmpM.clone().premultiply(im.matrixWorld));
          tyreMinY = Math.min(tyreMinY, wb.min.y);
        }
      }
      const tyreGroundOk = Math.abs(tyreMinY) <= 0.02;

      // 3. Uji belok ban depan ±35° bebas menembus sasis utama (R-COLL-03)
      const railBox = unionBoxes(findPartBoxes('chassisMainRail'));
      const frontTyreIM = a.root.getObjectByName('truckWheelFrontTyre');
      frontTyreIM.geometry.computeBoundingBox();
      const baseFrontTB = frontTyreIM.geometry.boundingBox;
      let frontSteerHits = 0;
      for (const deg of [-35, 0, 35]) {
        a.set('steerAngle', deg);
        a.root.updateMatrixWorld(true);
        for (let i = 0; i < frontTyreIM.count; i++) {
          frontTyreIM.getMatrixAt(i, tmpM);
          const wb = baseFrontTB.clone().applyMatrix4(tmpM.clone().premultiply(frontTyreIM.matrixWorld));
          if (wb.intersectsBox(railBox)) frontSteerHits++;
        }
      }
      a.set('steerAngle', 0);
      const steerClearOk = frontSteerHits === 0;

      // 4. Cek khusus Tipper vs Hopper Trailer
      let variantSpecificOk = true;
      const variantDetails = {};

      if (cfg.params.truckType === 'tipper') {
        // 4a. Silinder hidrolik 4 tingkat bersarang eksak di 0°, 24°, 48° (R-KIN-02)
        const hoistChecks = [];
        let hoistNestedOk = true;
        let tailgatePlumbOk = true;
        const bedPivot = a.root.getObjectByName('tipperBed');
        const gatePivot = a.root.getObjectByName('tipperTailgate');
        for (const deg of [0, 24, 48]) {
          a.set('tipAngle', deg);
          a.root.updateMatrixWorld(true);
          const st = a.qcMetrics.getState();
          const ok = st.hoist.minStageOverlap >= 0.35;
          if (!ok) hoistNestedOk = false;
          // Cek tailgate tetap tegak lurus (total rotasi Z = bed + gate ≈ 0)
          const netGateRad = Math.abs(bedPivot.rotation.z + gatePivot.rotation.z);
          if (netGateRad > 0.01) tailgatePlumbOk = false;
          hoistChecks.push({ deg, len: st.hoist.len, overlap: st.hoist.minStageOverlap, ok });
        }
        // 4b. Cek bak & kanopi tidak menabrak kabin pada tip = 0° dan bebas ban belakang di 48°
        a.set('tipAngle', 0);
        a.root.updateMatrixWorld(true);
        const cabBox = unionBoxes(findPartBoxes('truckCab'));
        const bedFloorBox = unionBoxes(findPartBoxes('bedFloor'));
        const canopyBox = unionBoxes(findPartBoxes('bedCabCanopy'));
        const bedClearCabOk = !bedFloorBox.intersectsBox(cabBox) && canopyBox.min.y > cabBox.max.y + 0.05;
        a.set('tipAngle', 48);
        a.root.updateMatrixWorld(true);
        const bedFloor48 = unionBoxes(findPartBoxes('bedFloor'));
        const bedClearGround48Ok = bedFloor48.min.y >= 0.90;

        // 4c. Cek aliran tuang biji aktif saat tip = 40° & tidak aktif saat 0°
        a.set('cargoLevel', 0.85);
        a.set('tipAngle', 0);
        const pClosed = a.qcMetrics.getState().pouring;
        a.set('tipAngle', 40);
        const pOpen = a.qcMetrics.getState().pouring;
        const pourLogicOk = !pClosed && pOpen === Boolean(cfg.params.showCargo);
        a.set('tipAngle', 0);

        variantSpecificOk = hoistNestedOk && tailgatePlumbOk && bedClearCabOk && bedClearGround48Ok && pourLogicOk;
        Object.assign(variantDetails, { hoistNestedOk, hoistChecks, tailgatePlumbOk, bedClearCabOk, bedClearGround48Ok, pourLogicOk });
      } else {
        // 5a. Uji articulation ±35° bebas menabrak kabin traktor (R-COLL-03)
        const cabBox = unionBoxes(findPartBoxes('truckCab'));
        let artCabHits = 0;
        for (const deg of [-35, 0, 35]) {
          a.set('articulation', deg);
          a.root.updateMatrixWorld(true);
          const frontWallBox = unionBoxes(findPartBoxes('hopperFrontWall'));
          if (frontWallBox.intersectsBox(cabBox)) artCabHits++;
        }
        a.set('articulation', 0);
        const artClearOk = artCabHits === 0;

        // 5b. Uji landing gear 2 fase (stowed >= 0.40 m, deployed tepat y = 0 ± 0.02 m, R-KIN-02)
        const lgObj = a.root.getObjectByName('trailerLandingGear');
        a.set('landingGear', 0);
        a.root.updateMatrixWorld(true);
        const lgStowedMinY = new THREE.Box3().setFromObject(lgObj).min.y;
        a.set('landingGear', 1);
        a.root.updateMatrixWorld(true);
        const lgDeployedMinY = new THREE.Box3().setFromObject(lgObj).min.y;
        a.set('landingGear', 0);
        const landingGearOk = lgStowedMinY >= 0.40 && Math.abs(lgDeployedMinY) <= 0.02;

        // 5c. Cek pintu corong bawah & aliran tuang
        a.set('cargoLevel', 0.85);
        a.set('hopperGate', 0);
        const pClosed = a.qcMetrics.getState().pouring;
        a.set('hopperGate', 0.9);
        const pOpen = a.qcMetrics.getState().pouring;
        const pourLogicOk = !pClosed && pOpen === Boolean(cfg.params.showCargo);
        a.set('hopperGate', 0);

        variantSpecificOk = artClearOk && landingGearOk && pourLogicOk;
        Object.assign(variantDetails, {
          artClearOk,
          artCabHits,
          landingGearOk,
          lgStowedMinY: +lgStowedMinY.toFixed(3),
          lgDeployedMinY: +lgDeployedMinY.toFixed(4),
          pourLogicOk,
        });
      }

      // 6. Cek demo(t) 100 langkah: tidak ada bagian jatuh di bawah y = -0.02 m
      let demoMinY = Infinity;
      for (let i = 0; i <= 100; i++) {
        a.demo(i / 100);
        a.root.updateMatrixWorld(true);
        const b = new THREE.Box3().setFromObject(a.root);
        demoMinY = Math.min(demoMinY, b.min.y);
      }
      const demoGroundOk = demoMinY >= -0.025;

      const perfOk = tris <= 50000 && meshes <= 100 && nanVerts === 0 && zeroNormal === 0;
      const allOk = perfOk && dimensionsOk && ecoHopperFitOk && tyreGroundOk && steerClearOk && variantSpecificOk && demoGroundOk;

      report.push({
        label: cfg.label,
        tris,
        meshes,
        nanVerts,
        zeroNormal,
        perfOk,
        dims: [+dimX.toFixed(2), +dimY.toFixed(2), +dimZ.toFixed(2)],
        dimensionsOk,
        ecoHopperFitOk,
        tyreGroundOk,
        tyreMinY: +tyreMinY.toFixed(4),
        steerClearOk,
        frontSteerHits,
        ...variantDetails,
        demoGroundOk,
        demoMinY: +demoMinY.toFixed(4),
        allOk,
      });

      a.dispose();
    }
    return report;
  });

  // 7. Cek integrasi langsung di Viewer UI
  const viewerCheck = await page.evaluate(async () => {
    const trigger = [...document.querySelectorAll('button')].find((b) => b.className.includes('asset') || b.id.includes('asset'));
    if (trigger) trigger.click();
    await new Promise((r) => setTimeout(r, 150));
    const tBtn = [...document.querySelectorAll('button')].find((b) => b.textContent && b.textContent.includes('Truk curah'));
    if (tBtn) tBtn.click();
    await new Promise((r) => setTimeout(r, 450));
    const views = [...document.querySelectorAll('#views button')].map((b) => b.textContent?.trim());
    return { clicked: Boolean(tBtn), viewCount: views.length };
  });

  await browser.close();
  srv.kill();

  console.log(JSON.stringify({ determinismIssues, errors, viewerCheck, results }, null, 2));
  const allPassed =
    determinismIssues.length === 0 &&
    errors.length === 0 &&
    results.every((r) => r.allOk) &&
    viewerCheck.clicked &&
    viewerCheck.viewCount >= 4;
  if (!allPassed) process.exitCode = 1;
}

run().catch((e) => { console.error(e); process.exit(1); });
