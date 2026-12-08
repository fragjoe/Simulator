// Skrip QC otomatis (Playwright, tanpa screenshot) untuk memverifikasi perbaikan utang revisi:
// - C (Petikemas): pivot engsel luar 270°, arah putar batang pengunci, camKeeper menempel, 0 tabrakan segitiga
// - B (Bollard): sambungan eyeSplice ↔ mooringRope, panjang catenary konstan, 0 tembus dermaga/air
// - F (Fender): rantai catenary berpanjang konstan, jarak mata rantai seragam, kompatibel dengan Dermaga (D)
// - P (Pemecah Ombak): default crownWall=false, pelat jalan stadion utuh (0 celah/0 sisi terbuka)
// - Viewer: simpan → reload → terapkan → hapus preset ke src/assets/custom-presets.json lewat serve.py
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const PORT = Number(process.argv[2] || 5186);
const BASE_URL = `http://127.0.0.1:${PORT}`;
const PRESETS_PATH = path.resolve('src/assets/custom-presets.json');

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
        args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl'],
      });
    } catch { /* coba channel berikutnya */ }
  }
  throw new Error('Tidak dapat meluncurkan browser Playwright.');
}

async function main() {
  const pyCmd = process.platform === 'win32' ? 'python' : 'python3';
  const server = spawn(pyCmd, ['serve.py', String(PORT)], { stdio: 'ignore' });
  let browser;

  try {
    await waitForUrl(`${BASE_URL}/index.html`, 10000);
    browser = await launchBrowser();
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });

    const errors = [];
    page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(`console.error: ${msg.text()}`);
    });

    await page.goto(`${BASE_URL}/index.html`, { waitUntil: 'networkidle' });
    await page.waitForSelector('#list button', { timeout: 10000 });

    const audit = await page.evaluate(async () => {
      const THREE = await import('three');
      const containerDef = (await import('/src/assets/muatan/container/index.js')).default;
      const bollardDef = (await import('/src/assets/tambat/bollard/index.js')).default;
      const fenderDef = (await import('/src/assets/tambat/fender/index.js')).default;
      const quayDef = (await import('/src/assets/infrastruktur/quay/index.js')).default;
      const breakwaterDef = (await import('/src/assets/infrastruktur/breakwater/index.js')).default;

      // Helper irisan segitiga-segitiga (Möller / segment-triangle) untuk audit anti-tembus akurat
      function getWorldTris(meshes) {
        const tris = [];
        const v0 = new THREE.Vector3(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3();
        for (const m of meshes) {
          m.updateWorldMatrix(true, false);
          const g = m.geometry;
          const pos = g.attributes.position;
          const idx = g.index;
          const n = idx ? idx.count : pos.count;
          for (let i = 0; i < n; i += 3) {
            const a = idx ? idx.getX(i) : i;
            const b = idx ? idx.getX(i + 1) : i + 1;
            const c = idx ? idx.getX(i + 2) : i + 2;
            v0.fromBufferAttribute(pos, a).applyMatrix4(m.matrixWorld);
            v1.fromBufferAttribute(pos, b).applyMatrix4(m.matrixWorld);
            v2.fromBufferAttribute(pos, c).applyMatrix4(m.matrixWorld);
            const box = new THREE.Box3().setFromPoints([v0, v1, v2]);
            tris.push({ a: v0.clone(), b: v1.clone(), c: v2.clone(), box });
          }
        }
        return tris;
      }

      function segTriIntersect(p0, p1, a, b, c, eps = 1e-4) {
        const dir = new THREE.Vector3().subVectors(p1, p0);
        const e1 = new THREE.Vector3().subVectors(b, a);
        const e2 = new THREE.Vector3().subVectors(c, a);
        const pvec = new THREE.Vector3().crossVectors(dir, e2);
        const det = e1.dot(pvec);
        if (Math.abs(det) < 1e-9) return false;
        const invDet = 1 / det;
        const tvec = new THREE.Vector3().subVectors(p0, a);
        const u = tvec.dot(pvec) * invDet;
        if (u < eps || u > 1 - eps) return false;
        const qvec = new THREE.Vector3().crossVectors(tvec, e1);
        const v = dir.dot(qvec) * invDet;
        if (v < eps || u + v > 1 - eps) return false;
        const t = e2.dot(qvec) * invDet;
        return t > eps && t < 1 - eps;
      }

      function countIntersections(meshesA, meshesB) {
        const boxA = new THREE.Box3();
        meshesA.forEach((m) => { m.updateWorldMatrix(true, false); boxA.expandByObject(m); });
        const boxB = new THREE.Box3();
        meshesB.forEach((m) => { m.updateWorldMatrix(true, false); boxB.expandByObject(m); });
        if (!boxA.intersectsBox(boxB)) return 0;
        const trisA = getWorldTris(meshesA);
        const trisB = getWorldTris(meshesB);
        let hits = 0;
        for (const ta of trisA) {
          if (!ta.box.intersectsBox(boxB)) continue;
          for (const tb of trisB) {
            if (!ta.box.intersectsBox(tb.box)) continue;
            if (
              segTriIntersect(ta.a, ta.b, tb.a, tb.b, tb.c) ||
              segTriIntersect(ta.b, ta.c, tb.a, tb.b, tb.c) ||
              segTriIntersect(ta.c, ta.a, tb.a, tb.b, tb.c) ||
              segTriIntersect(tb.a, tb.b, ta.a, ta.b, ta.c) ||
              segTriIntersect(tb.b, tb.c, ta.a, ta.b, ta.c) ||
              segTriIntersect(tb.c, tb.a, ta.a, ta.b, ta.c)
            ) {
              hits++;
              if (hits >= 5) return hits;
            }
          }
        }
        return hits;
      }

      function collectByNames(root, names) {
        const set = new Set(names);
        const out = [];
        root.traverse((o) => {
          if (o.isMesh) {
            let cur = o;
            while (cur) {
              if (set.has(cur.name)) { out.push(o); break; }
              cur = cur.parent;
            }
          }
        });
        return out;
      }

      function collectSubtreeMeshes(obj, excludeNames = []) {
        const excl = new Set(excludeNames);
        const out = [];
        obj.traverse((o) => {
          if (o.isMesh && !excl.has(o.name)) out.push(o);
        });
        return out;
      }

      // ================= 1. AUDIT CONTAINER (C) =================
      const containerReport = [];
      for (const [presetName, params] of Object.entries(containerDef.presets)) {
        const a = containerDef.create({ ...params });
        a.root.updateMatrixWorld(true);

        const cornerPosts = collectByNames(a.root, ['cornerPost']);
        const sideWalls = collectByNames(a.root, ['sideWall']);
        const bottomSillEnd = collectByNames(a.root, ['bottomSill']).filter((m) => m.position.x > 0);
        const topHeaderEnd = collectByNames(a.root, ['topHeader']).filter((m) => m.position.x > 0);
        const keepers = collectByNames(a.root, ['camKeeper']);

        // Cek camKeeper menempel ke bottomSill / topHeader (celah X <= 0.002 m)
        const sillBox = new THREE.Box3().setFromObject(bottomSillEnd[0]);
        const headBox = new THREE.Box3().setFromObject(topHeaderEnd[0]);
        let maxKeeperGap = 0;
        for (const k of keepers) {
          const kb = new THREE.Box3().setFromObject(k);
          const refMaxX = kb.getCenter(new THREE.Vector3()).y < 1 ? sillBox.max.x : headBox.max.x;
          const gap = kb.min.x - refMaxX;
          if (gap > maxKeeperGap) maxKeeperGap = gap;
        }

        const rightDoor = a.root.getObjectByName('rightDoor');
        const leftDoor = a.root.getObjectByName('leftDoor');
        const rightMeshesNoHinge = collectSubtreeMeshes(rightDoor, ['doorHinge', 'codeMarking']);
        const leftMeshesNoHinge = collectSubtreeMeshes(leftDoor, ['doorHinge', 'codeMarking']);
        const rightHinges = collectByNames(rightDoor, ['doorHinge']);
        const leftHinges = collectByNames(leftDoor, ['doorHinge']);
        const rightPanels = collectByNames(rightDoor, ['doorPanel', 'doorRib']);
        const rightHandles = collectByNames(rightDoor, ['lockHandle', 'lockCam']);
        const leftPanels = collectByNames(leftDoor, ['doorPanel', 'doorRib']);
        const leftHandles = collectByNames(leftDoor, ['lockHandle', 'lockCam']);

        // Cek arah putar lockBars (0..90°): tidak boleh menabrak panel & ujung handle bergeser ke +X
        a.set('rightDoor', 0); a.set('leftDoor', 0);
        a.set('lockBars', 0);
        a.root.updateMatrixWorld(true);
        const handleMaxX0 = Math.max(...rightHandles.map((m) => new THREE.Box3().setFromObject(m).max.x));
        let lockHitsPanel = 0;
        for (const deg of [0, 30, 60, 90]) {
          a.set('lockBars', deg);
          a.root.updateMatrixWorld(true);
          lockHitsPanel += countIntersections(rightHandles, rightPanels);
          lockHitsPanel += countIntersections(leftHandles, leftPanels);
        }
        a.set('lockBars', 90);
        a.root.updateMatrixWorld(true);
        const handleMaxX90 = Math.max(...rightHandles.map((m) => new THREE.Box3().setFromObject(m).max.x));
        const lockSwingsOut = handleMaxX90 > handleMaxX0 + 0.15;

        // Cek ayunan pintu 0..270° terhadap cornerPost & sideWall (termasuk bilah engsel)
        a.set('lockBars', 0);
        let doorHitsPost = 0;
        let doorHitsWall = 0;
        let hingeHitsPost = 0;
        for (const deg of [0, 30, 60, 90, 135, 180, 220, 250, 270]) {
          a.set('rightDoor', deg);
          a.set('leftDoor', deg);
          a.root.updateMatrixWorld(true);
          doorHitsPost += countIntersections(rightMeshesNoHinge, cornerPosts);
          doorHitsPost += countIntersections(leftMeshesNoHinge, cornerPosts);
          doorHitsWall += countIntersections(rightMeshesNoHinge, sideWalls);
          doorHitsWall += countIntersections(leftMeshesNoHinge, sideWalls);
          hingeHitsPost += countIntersections(rightHinges, cornerPosts);
          hingeHitsPost += countIntersections(leftHinges, cornerPosts);
        }

        // Cek sepanjang demo(t) 40 langkah
        let demoHits = 0;
        for (let i = 0; i <= 40; i++) {
          a.demo(i / 40);
          a.root.updateMatrixWorld(true);
          demoHits += countIntersections(rightMeshesNoHinge, cornerPosts);
          demoHits += countIntersections(rightMeshesNoHinge, sideWalls);
          demoHits += countIntersections(leftMeshesNoHinge, cornerPosts);
          demoHits += countIntersections(leftMeshesNoHinge, sideWalls);
        }

        // Cek decal codeMarking tidak tertimpa doorRib
        a.set('rightDoor', 0); a.set('lockBars', 0); a.root.updateMatrixWorld(true);
        const decalBox = new THREE.Box3().setFromObject(a.root.getObjectByName('codeMarking'));
        const ribBoxes = collectByNames(rightDoor, ['doorRib']).map((m) => new THREE.Box3().setFromObject(m));
        const decalHitsRib = ribBoxes.some((rb) => rb.intersectsBox(decalBox));

        containerReport.push({
          preset: presetName,
          keeperGapMm: +(maxKeeperGap * 1000).toFixed(2),
          keeperAttachedOk: maxKeeperGap <= 0.002,
          lockSwingsOut,
          lockHitsPanel,
          doorHitsPost,
          doorHitsWall,
          hingeHitsPost,
          demoHits,
          decalHitsRib,
        });
        a.dispose();
      }

      // ================= 2. AUDIT BOLLARD (B) =================
      const bollardReport = [];
      for (const cap of ['30 t', '50 t', '100 t', '150 t']) {
        const a = bollardDef.create({ type: 'Tee', capacity: cap, color: 'Hitam + kepala kuning', showRope: true });
        const ropeMesh = a.root.getObjectByName('mooringRope');
        const spliceMesh = a.root.getObjectByName('eyeSplice');
        const chockMesh = a.root.getObjectByName('chock');
        const expectedLen = a.info.ropeLength;
        const lengths = [];
        let maxStartGap = 0;
        let maxEndGap = 0;
        let minQuayClearance = Infinity;
        let minWaterClearance = Infinity;

        for (const v of [0, 0.25, 0.5, 0.75, 1.0]) {
          a.set('tension', v);
          a.root.updateMatrixWorld(true);
          // Ambil pusat tiap cincin radial dari TubeGeometry (tubularSegments = 64, radialSegments = 10)
          const pos = ropeMesh.geometry.attributes.position;
          const radial = 10 + 1;
          const rings = Math.floor(pos.count / radial);
          const pts = [];
          for (let r = 0; r < rings; r++) {
            const c = new THREE.Vector3();
            for (let j = 0; j < 10; j++) {
              c.x += pos.getX(r * radial + j);
              c.y += pos.getY(r * radial + j);
              c.z += pos.getZ(r * radial + j);
            }
            c.divideScalar(10);
            pts.push(c);
          }
          let L = 0;
          for (let i = 1; i < pts.length; i++) L += pts[i].distanceTo(pts[i - 1]);
          lengths.push(L);

          // Cek ujung awal masuk rapat ke bounding box eyeSplice
          const spBox = new THREE.Box3().setFromObject(spliceMesh);
          const startDist = spBox.distanceToPoint(pts[0]);
          if (startDist > maxStartGap) maxStartGap = startDist;

          // Cek ujung akhir tepat di pusat chock
          const chCenter = new THREE.Box3().setFromObject(chockMesh).getCenter(new THREE.Vector3());
          const endDist = chCenter.distanceTo(pts[pts.length - 1]);
          if (endDist > maxEndGap) maxEndGap = endDist;

          // Cek tali tidak tembus dermaga (z <= 1.2 → y > 0.04) dan tidak tembus air (y > -1.96)
          for (const pt of pts) {
            if (pt.z <= 1.22) minQuayClearance = Math.min(minQuayClearance, pt.y - 0.04);
            minWaterClearance = Math.min(minWaterClearance, pt.y - (-2.0) - 0.04);
          }
        }
        const lenDrift = Math.max(...lengths.map((L) => Math.abs(L - expectedLen) / expectedLen));
        bollardReport.push({
          capacity: cap,
          expectedLen: +expectedLen.toFixed(3),
          lenDriftPct: +(lenDrift * 100).toFixed(2),
          lengthConstOk: lenDrift < 0.01,
          startGapMm: +(maxStartGap * 1000).toFixed(2),
          endGapMm: +(maxEndGap * 1000).toFixed(2),
          endsConnectedOk: maxStartGap <= 0.01 && maxEndGap <= 0.015,
          minQuayClearance: +minQuayClearance.toFixed(3),
          minWaterClearance: +minWaterClearance.toFixed(3),
          noClipOk: minQuayClearance > 0 && minWaterClearance > 0,
        });
        a.dispose();
      }

      // ================= 3. AUDIT FENDER (F) + QUAY (D) =================
      const fenderReport = [];
      for (const sc of [0.6, 1.0, 1.6]) {
        const a = fenderDef.create({ scale: sc, panelColor: 'Kuning' });
        const chains = [];
        a.root.traverse((o) => { if (o.name === 'chain') chains.push(o); });
        let maxLenDrift = 0;
        let maxStepVar = 0;
        let baselineLens = null;

        for (const c of [0, 0.25, 0.5, 0.75, 1.0]) {
          a.set('compression', c);
          a.root.updateMatrixWorld(true);
          const lens = [];
          for (const ch of chains) {
            const pts = ch.children.map((l) => l.position.clone());
            const steps = [];
            let L = 0;
            for (let i = 1; i < pts.length; i++) {
              const d = pts[i].distanceTo(pts[i - 1]);
              steps.push(d);
              L += d;
            }
            const avg = L / steps.length;
            const sVar = Math.max(...steps.map((d) => Math.abs(d - avg) / avg));
            if (sVar > maxStepVar) maxStepVar = sVar;
            lens.push(L);
          }
          if (!baselineLens) baselineLens = lens;
          else {
            lens.forEach((L, idx) => {
              const dr = Math.abs(L - baselineLens[idx]) / baselineLens[idx];
              if (dr > maxLenDrift) maxLenDrift = dr;
            });
          }
        }
        fenderReport.push({
          scale: sc,
          chainCount: chains.length,
          lenDriftPct: +(maxLenDrift * 100).toFixed(2),
          stepVarPct: +(maxStepVar * 100).toFixed(2),
          catenaryOk: maxLenDrift < 0.015 && maxStepVar < 0.05,
        });
        a.dispose();
      }

      // Regresi cepat Dermaga (D)
      const q = quayDef.create({ length: 40, width: 40, bollardSpacing: 15, craneRail: true, ladder: true });
      q.demo(0.25);
      q.demo(0.75);
      const quayOk = q.root.children.length > 0;
      q.dispose();

      // ================= 4. AUDIT BREAKWATER (P) =================
      const bwDefaultCrown = breakwaterDef.params.crownWall.value;
      const bwCases = [];
      for (const cfg of [
        { name: 'default (tanpa dinding)', p: Object.fromEntries(Object.entries(breakwaterDef.params).map(([k, v]) => [k, v.value])) },
        { name: 'Batu 60m + Dinding (bulat)', p: breakwaterDef.presets['Batu 60m + Dinding'] },
        { name: 'Batu 60m + Dinding (lurus)', p: { ...breakwaterDef.presets['Batu 60m + Dinding'], roundHead: false } },
      ]) {
        const a = breakwaterDef.create({ ...cfg.p });
        a.root.updateMatrixWorld(true);
        const crestRoads = collectByNames(a.root, ['crestRoad']);
        const headRoads = collectByNames(a.root, ['headRoad']);
        let roadOk = true;
        let boxInfo = null;
        if (cfg.p.crownWall) {
          const r = crestRoads[0];
          const b = new THREE.Box3().setFromObject(r);
          const expectedMaxX = cfg.p.length / 2 + (cfg.p.roundHead ? cfg.p.crestWidth / 2 : 0);
          boxInfo = {
            minX: +b.min.x.toFixed(3),
            maxX: +b.max.x.toFixed(3),
            expectedMaxX: +expectedMaxX.toFixed(3),
            minY: +b.min.y.toFixed(3),
            maxY: +b.max.y.toFixed(3),
            expectedTopY: cfg.p.crestHeight,
          };
          roadOk =
            crestRoads.length === 1 &&
            headRoads.length === 0 &&
            Math.abs(b.min.x - (-cfg.p.length / 2)) < 0.01 &&
            Math.abs(b.max.x - expectedMaxX) < 0.01 &&
            Math.abs(b.max.y - cfg.p.crestHeight) < 0.01 &&
            Math.abs(b.min.y - (cfg.p.crestHeight - 0.6)) < 0.01;
        } else {
          roadOk = crestRoads.length === 0 && headRoads.length === 0;
        }
        bwCases.push({ name: cfg.name, crestRoadCount: crestRoads.length, headRoadCount: headRoads.length, boxInfo, roadOk });
        a.dispose();
      }

      return { containerReport, bollardReport, fenderReport, quayOk, bwDefaultCrown, bwCases };
    });

    // ================= 5. AUDIT SIMPAN / RELOAD / HAPUS PRESET VIEWER =================
    const testPresetName = '__qc_preset_sementara__';
    await page.evaluate(async (name) => {
      window.__viewer.show('container', { size: "40' high cube", color: 'Biru', ownerCode: 'QCTU', logoText: 'TESTQC' });
      const res = await window.__viewer.savePreset('container', name, { silent: true });
      if (!res?.savedToFile) throw new Error('Gagal menyimpan preset ke serve.py');
    }, testPresetName);

    const diskAfterSave = JSON.parse(fs.readFileSync(PRESETS_PATH, 'utf8'));
    const savedOnDiskOk = diskAfterSave?.presets?.container?.[testPresetName]?.ownerCode === 'QCTU';

    // Muat ulang browser & pastikan preset kustom tetap ada di dropdown dan bisa diterapkan
    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForSelector('#list button', { timeout: 10000 });
    const reloadCheck = await page.evaluate(async (name) => {
      window.__viewer.show('container', { size: "20' standar", color: 'Merah', ownerCode: 'PRTU', logoText: 'PORTSIM' });
      const applied = window.__viewer.applyPreset('container', name);
      const cur = { ...window.__viewer.paramsById.container };
      await window.__viewer.deletePreset('container', name, { silent: true });
      return { applied, ownerCode: cur.ownerCode, size: cur.size, color: cur.color };
    }, testPresetName);

    const diskAfterDelete = JSON.parse(fs.readFileSync(PRESETS_PATH, 'utf8'));
    const cleanedOnDiskOk = !diskAfterDelete?.presets?.container?.[testPresetName];

    // Cek mode Galeri + semua aset di UI viewer tanpa error
    await page.locator('#list button', { hasText: 'Galeri' }).click();
    await page.waitForTimeout(300);

    const summary = {
      errors,
      container: audit.containerReport,
      bollard: audit.bollardReport,
      fender: audit.fenderReport,
      quayOk: audit.quayOk,
      breakwater: { defaultCrownWall: audit.bwDefaultCrown, cases: audit.bwCases },
      viewerPresets: { savedOnDiskOk, reloadCheck, cleanedOnDiskOk },
    };

    console.log(JSON.stringify(summary, null, 2));

    const allOk =
      errors.length === 0 &&
      audit.containerReport.every((r) => r.keeperAttachedOk && r.lockSwingsOut && r.lockHitsPanel === 0 && r.doorHitsPost === 0 && r.doorHitsWall === 0 && r.hingeHitsPost === 0 && r.demoHits === 0 && !r.decalHitsRib) &&
      audit.bollardReport.every((r) => r.lengthConstOk && r.endsConnectedOk && r.noClipOk) &&
      audit.fenderReport.every((r) => r.catenaryOk) &&
      audit.quayOk &&
      audit.bwDefaultCrown === false &&
      audit.bwCases.every((c) => c.roadOk) &&
      savedOnDiskOk &&
      reloadCheck.applied &&
      reloadCheck.ownerCode === 'QCTU' &&
      cleanedOnDiskOk;

    if (!allOk) {
      console.error('AUDIT GAGAL — lihat detail JSON di atas.');
      process.exitCode = 1;
    } else {
      console.log('SEMUA AUDIT LULUS 100%!');
    }
  } finally {
    if (browser) await browser.close();
    server.kill();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
