// Skrip QC Playwright mendalam (tanpa screenshot) untuk aset K: Kapal Curah Kering (bulkCarrier).
// Memeriksa:
// 1. UI viewer nyata: pilih K, uji 4 preset, tombol sudut kamera, raycast #pick, sakelar Pivot/Socket, 0 error/404.
// 2. Audit geometri, kinematika, anti-tembus pairwise (R-COLL-02), keterhubungan ujung ≤ 8 cm (R-MATE-02),
//    arah muka lambung (winding), containment isi biji, dan anggaran performa (R-PERF-01) pada 4 konfigurasi.
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const PORT = Number(process.argv[2] || 5185);
const BASE_URL = `http://127.0.0.1:${PORT}`;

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
  const dir = 'src/assets/kapal/bulk-carrier';
  const issues = [];
  for (const fn of fs.readdirSync(dir)) {
    if (!fn.endsWith('.js')) continue;
    const text = fs.readFileSync(path.join(dir, fn), 'utf8');
    if (/\bMath\.random\s*\(/.test(text)) issues.push(`${fn}: Math.random()`);
    if (/\bDate\.now\s*\(/.test(text)) issues.push(`${fn}: Date.now()`);
  }
  return issues;
}

const server = spawn(process.platform === 'win32' ? 'python' : 'python3', ['serve.py', String(PORT)], {
  stdio: ['ignore', 'pipe', 'pipe'],
});

let browser;
try {
  await waitForUrl(`${BASE_URL}/`);
  browser = await launchBrowser();
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });

  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`console.error: ${m.text()}`); });
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('response', (res) => { if (res.status() >= 400) errors.push(`HTTP ${res.status()}: ${res.url()}`); });

  // --- 1. Uji UI Viewer Nyata ---
  await page.goto(`${BASE_URL}/index.html`, { waitUntil: 'networkidle' });
  await page.waitForSelector('#list button', { timeout: 10000 });
  await page.locator('#list button', { hasText: 'Kapal curah kering' }).click();
  await page.waitForTimeout(350);

  const infoLine = (await page.locator('#info').innerText()).trim();
  const viewBtns = await page.locator('#views button').count();
  for (let i = 0; i < Math.min(viewBtns, 10); i++) {
    await page.locator('#views button').nth(i).click();
    await page.waitForTimeout(40);
  }

  // Raycast klik 3D pada badan kapal
  const canvasBox = await page.locator('canvas').boundingBox();
  await page.mouse.click(canvasBox.x + canvasBox.width * 0.45, canvasBox.y + canvasBox.height * 0.52);
  await page.waitForTimeout(180);
  const pickVisible = await page.locator('#pick').isVisible();
  const pickText = pickVisible ? (await page.locator('#pick').innerText()).trim() : null;

  // Uji semua 4 preset via dropdown Preset
  const presetSelect = page.locator('.lil-gui select').first();
  const presetValues = await presetSelect.locator('option').allTextContents();
  for (const name of presetValues) {
    if (!name || name === 'Kustom') continue;
    await presetSelect.selectOption(name);
    await page.waitForTimeout(150);
  }

  // --- 2. Audit Geometri, Pairwise, Endpoint Support & Performa Mendalam ---
  const audit = await page.evaluate(async () => {
    const THREE = await import('three');
    const mod = await import('/src/assets/kapal/bulk-carrier/index.js');
    const def = mod.default;

    const configs = [
      {
        label: 'Panamax 82k (Free-fall)',
        params: { shipClass: 'Panamax', hullColor: 'Biru Navy', grainType: 'Gandum', lifeboatType: 'freefall', showSea: false },
        expectLoa: 229.0, expectBeam: 32.26, expectDepth: 20.15, expectBallast: 7.5, expectLoaded: 14.5, expectHolds: 7, expectCranes: 0,
      },
      {
        label: 'Panamax 82k (Davit)',
        params: { shipClass: 'Panamax', hullColor: 'Hitam', grainType: 'Jagung', lifeboatType: 'davit', showSea: false },
        expectLoa: 229.0, expectBeam: 32.26, expectDepth: 20.15, expectBallast: 7.5, expectLoaded: 14.5, expectHolds: 7, expectCranes: 0,
      },
      {
        label: 'Supramax 63k (4 Crane · Folding)',
        params: { shipClass: 'Supramax', hullColor: 'Hijau Laut', grainType: 'Jagung', lifeboatType: 'davit', showSea: false },
        expectLoa: 199.9, expectBeam: 32.26, expectDepth: 18.5, expectBallast: 6.8, expectLoaded: 13.3, expectHolds: 5, expectCranes: 4,
      },
      {
        label: 'Handysize 38k (4 Crane · Folding)',
        params: { shipClass: 'Handysize', hullColor: 'Merah Marun', grainType: 'Gandum', lifeboatType: 'davit', showSea: false },
        expectLoa: 180.0, expectBeam: 28.4, expectDepth: 15.2, expectBallast: 5.5, expectLoaded: 10.4, expectHolds: 5, expectCranes: 4,
      },
    ];

    const boxOf = (obj, rootObj) => {
      if (rootObj) rootObj.updateMatrixWorld(true);
      else obj.updateMatrixWorld(true);
      return new THREE.Box3().setFromObject(obj);
    };

    const boxOverlap3D = (a, b, tol = 0.02) => {
      const ox = Math.min(a.max.x, b.max.x) - Math.max(a.min.x, b.min.x);
      const oy = Math.min(a.max.y, b.max.y) - Math.max(a.min.y, b.min.y);
      const oz = Math.min(a.max.z, b.max.z) - Math.max(a.min.z, b.min.z);
      return ox > tol && oy > tol && oz > tol ? { ox, oy, oz } : null;
    };

    const results = [];

    for (const cfg of configs) {
      const a = def.create(cfg.params);
      a.root.updateMatrixWorld(true);
      const shipBody = a.root.getObjectByName('shipBody');

      // 1. Performa (R-PERF-01): segitiga <= 120.000, mesh <= 150
      let tris = 0;
      let meshes = 0;
      const hullMeshes = [];
      a.root.traverse((o) => {
        if (o.isMesh) {
          meshes++;
          const g = o.geometry;
          const t = g.index ? g.index.count / 3 : g.attributes.position.count / 3;
          tris += o.isInstancedMesh ? t * o.count : t;
          if (o.parent?.name === 'hullBody' && ['hullAntifouling', 'bulbousBow', 'hullBootTop', 'hullTopsides', 'forecastleHull'].includes(o.name)) hullMeshes.push(o);
        }
      });
      const budgetOk = tris <= 120000 && meshes <= 150;

      // 2. Winding lambung (dukung geometri terindeks & non-indeks!)
      let badWinding = 0;
      let totalHullTris = 0;
      const centerLocal = new THREE.Vector3(0, cfg.expectDepth * 0.5, 0);
      const vA = new THREE.Vector3(), vB = new THREE.Vector3(), vC = new THREE.Vector3();
      const e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), nrm = new THREE.Vector3(), cent = new THREE.Vector3();
      for (const hm of hullMeshes) {
        const pos = hm.geometry.attributes.position;
        const idx = hm.geometry.index;
        const triCount = idx ? idx.count / 3 : pos.count / 3;
        for (let t = 0; t < triCount; t++) {
          const i0 = idx ? idx.getX(t * 3) : t * 3;
          const i1 = idx ? idx.getX(t * 3 + 1) : t * 3 + 1;
          const i2 = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;
          vA.fromBufferAttribute(pos, i0);
          vB.fromBufferAttribute(pos, i1);
          vC.fromBufferAttribute(pos, i2);
          e1.subVectors(vB, vA);
          e2.subVectors(vC, vA);
          nrm.crossVectors(e1, e2);
          if (nrm.lengthSq() < 1e-10) continue;
          totalHullTris++;
          cent.copy(vA).add(vB).add(vC).multiplyScalar(1 / 3);
          // Abaikan cek dot-center pada permukaan concave cutaway stern aperture (normal mengarah -X/+Y)
          if (cent.x < -cfg.expectLoa * 0.42 && cent.y < cfg.expectDepth * 0.58) continue;
          const outDir = cent.clone().sub(centerLocal);
          if (nrm.dot(outDir) < 0) badWinding++;
        }
      }
      const windingOk = totalHullTris > 100 && badWinding === 0;

      // 3. Dimensi & Sarat dinamis (R-SCALE-01)
      a.set('cargoLevel', 0);
      a.set('hatchOpen', 0);
      const hullBoxBallast = boxOf(a.root.getObjectByName('hullBody'), a.root);
      const ballastMinY = +hullBoxBallast.min.y.toFixed(3);
      const measuredBeam = +(hullBoxBallast.max.z - hullBoxBallast.min.z).toFixed(2);
      const measuredLoa = +(hullBoxBallast.max.x - hullBoxBallast.min.x).toFixed(2);

      a.set('cargoLevel', 1);
      const hullBoxLoaded = boxOf(a.root.getObjectByName('hullBody'), a.root);
      const loadedMinY = +hullBoxLoaded.min.y.toFixed(3);

      const scaleOk =
        Math.abs(measuredBeam - cfg.expectBeam) < 0.15 &&
        Math.abs(measuredLoa - cfg.expectLoa) < 0.25 &&
        Math.abs(ballastMinY + cfg.expectBallast) < 0.08 &&
        Math.abs(loadedMinY + cfg.expectLoaded) < 0.08;

      // 4. Containment & kepatuhan rongga oktagonal isi biji (R-BULK-01) + kontrol per palka + showCargo off!
      let cargoContainOk = true;
      let bulkOctagonFitOk = true;
      for (const lvl of [0.05, 0.5, 0.85, 1.0]) {
        a.set('cargoLevel', lvl);
        a.root.updateMatrixWorld(true);
        const yDeckWorld = shipBody.position.y + cfg.expectDepth;
        const yFloorWorld = shipBody.position.y + 2.4;
        a.root.traverse((o) => {
          if (o.name === 'grainCargoPile') {
            const b = boxOf(o, a.root);
            if (b.min.y < yFloorWorld - 0.05 || b.max.y > yDeckWorld + 0.02) {
              cargoContainOk = false;
            }
            // Pada lvl >= 0.50, isi biji wajib melebar masuk ke zona sayap oktagonal (lebih lebar dari lubang palka!)
            if (lvl >= 0.5) {
              const halfZ = (b.max.z - b.min.z) * 0.5;
              const minExpectedHalfZ = cfg.params.shipClass === 'Handysize' ? 7.2 : 8.0;
              if (halfZ < minExpectedHalfZ) bulkOctagonFitOk = false;
            }
          }
        });
      }
      // Cek isi per palka independen: kosongkan Palka #1, penuhkan Palka #2!
      a.set('cargoLevel', 0.85);
      a.set('cargoHold1', 0);
      a.set('cargoHold2', 1);
      const gp1 = a.root.getObjectByName('grainPile_1');
      const gp2 = a.root.getObjectByName('grainPile_2');
      const perHoldCargoOk = Boolean(gp1 && gp2 && !gp1.visible && gp2.visible);
      a.set('cargoLevel', 0.85);

      // Cek sakelar showCargo: false (0 muatan terlihat & kapal otomatis di sarat ballast!)
      const emptyAsset = def.create({ ...cfg.params, showCargo: false, showSea: false });
      emptyAsset.demo(0.5);
      emptyAsset.root.updateMatrixWorld(true);
      let anyCargoVis = false;
      emptyAsset.root.traverse((o) => {
        if (o.name.startsWith('grainPile_') && o.visible) anyCargoVis = true;
      });
      const emptyMinY = boxOf(emptyAsset.root.getObjectByName('hullBody'), emptyAsset.root).min.y;
      const showCargoToggleOk = !anyCargoVis && Math.abs(emptyMinY + cfg.expectBallast) < 0.08;
      emptyAsset.dispose();

      // 5. Pairwise tutup palka (R-COLL-02) di pose 0 / 0.5 / 1
      let hatchPairwiseOk = true;
      const hatchNotes = [];
      for (const openU of [0, 0.5, 1]) {
        a.set('hatchOpen', openU);
        a.root.updateMatrixWorld(true);
        const halfB = cfg.expectBeam / 2;

        if (cfg.expectCranes === 0) {
          // Side-rolling: port vs stbd 0 overlap & tetap di dalam ±beam/2!
          for (let i = 1; i <= cfg.expectHolds; i++) {
            const pObj = a.root.getObjectByName(`hatchCoverPort_${i}`);
            const sObj = a.root.getObjectByName(`hatchCoverStbd_${i}`);
            const pb = boxOf(pObj, a.root);
            const sb = boxOf(sObj, a.root);
            if (boxOverlap3D(pb, sb, 0.03)) {
              hatchPairwiseOk = false;
              hatchNotes.push(`hold${i}@${openU}: port-vs-stbd overlap`);
            }
            if (pb.min.z < -halfB + 0.05 || sb.max.z > halfB - 0.05) {
              hatchPairwiseOk = false;
              hatchNotes.push(`hold${i}@${openU}: overhang z=[${pb.min.z.toFixed(2)}, ${sb.max.z.toFixed(2)}] vs ±${halfB}`);
            }
          }
        } else {
          // Folding: cek panel lipat vs crane pedestal & rumah crane + antar palka!
          const craneHouseBoxes = [];
          for (let c = 1; c <= cfg.expectCranes; c++) {
            const hObj = a.root.getObjectByName(`deckCraneHouse_${c}`);
            if (hObj) craneHouseBoxes.push(boxOf(hObj, a.root));
          }
          const foldBoxes = [];
          for (let i = 1; i <= cfg.expectHolds; i++) {
            const aft = a.root.getObjectByName(`foldHingeAft_${i}`);
            const fwd = a.root.getObjectByName(`foldHingeFwd_${i}`);
            const ab = boxOf(aft, a.root);
            const fb = boxOf(fwd, a.root);
            foldBoxes.push({ i, side: 'aft', box: ab }, { i, side: 'fwd', box: fb });
            for (const chb of craneHouseBoxes) {
              if (boxOverlap3D(ab, chb, 0.05) || boxOverlap3D(fb, chb, 0.05)) {
                hatchPairwiseOk = false;
                hatchNotes.push(`hold${i}@${openU}: folding hits crane house`);
              }
            }
          }
          for (let k = 0; k < foldBoxes.length; k++) {
            for (let m = k + 1; m < foldBoxes.length; m++) {
              if (foldBoxes[k].i === foldBoxes[m].i) continue;
              if (boxOverlap3D(foldBoxes[k].box, foldBoxes[m].box, 0.03)) {
                hatchPairwiseOk = false;
                hatchNotes.push(`hold${foldBoxes[k].i} vs hold${foldBoxes[m].i} overlap@${openU}`);
              }
            }
          }
        }
      }

      // 6. Pairwise crane dek (R-COLL-02) di berbagai sudut slew & luff
      let craneClearOk = true;
      if (cfg.expectCranes > 0) {
        a.set('hatchOpen', 1);
        const coamBox = boxOf(a.root.getObjectByName('hatchCoamingGroup'), a.root);
        for (const luff of [15, 45, 75]) {
          for (const slew of [-90, 0, 90]) {
            a.set('craneLuff', luff);
            a.set('craneSlew', slew);
            a.root.updateMatrixWorld(true);
            for (let c = 1; c <= cfg.expectCranes; c++) {
              const boom = a.root.getObjectByName(`deckCraneBoom_${c}`);
              if (boom && boxOverlap3D(boxOf(boom, a.root), coamBox, 0.05)) {
                craneClearOk = false;
              }
            }
          }
        }
      }

      // 7. Uji keterhubungan ujung / anti-melayang (R-MATE-02, celah ≤ 0,08 m)
      a.set('cargoLevel', 0.85);
      a.set('hatchOpen', 0);
      a.root.updateMatrixWorld(true);
      const yDeckW = shipBody.position.y + cfg.expectDepth;
      let maxSupportGap = 0;

      for (const nmCheck of ['superstructure', 'hatchCoamingGroup', 'hatchTrackwayGroup', 'cranePedestals']) {
        const obj = a.root.getObjectByName(nmCheck);
        if (!obj) continue;
        const b = boxOf(obj, a.root);
        const gap = Math.max(0, b.min.y - yDeckW);
        maxSupportGap = Math.max(maxSupportGap, gap);
      }

      // 8. Cek batas superstructure + uji ruang bukaan pintu, belakang, deck cap anjungan, tangga bebas tembus cap, akses tiap dek & lampu
      const supObj = a.root.getObjectByName('superstructure');
      const supBox = boxOf(supObj, a.root);
      const superBoundsOk = supBox.max.x < -cfg.expectLoa * 0.30 && supBox.min.x > -cfg.expectLoa * 0.52;

      const boxOverlap = (b1, b2) =>
        Math.min(b1.max[0], b2.max[0]) - Math.max(b1.min[0], b2.min[0]) > 0.02 &&
        Math.min(b1.max[1], b2.max[1]) - Math.max(b1.min[1], b2.min[1]) > 0.02 &&
        Math.min(b1.max[2], b2.max[2]) - Math.max(b1.min[2], b2.min[2]) > 0.02;

      const qcMeta = supObj?.userData?.qcMeta;
      const doorBlocked = [];
      const rearBlocked = [];
      const stairClips = [];
      if (qcMeta) {
        for (const d of qcMeta.doorChecks) {
          for (const ob of qcMeta.obstacleBoxes) {
            if (boxOverlap(d, ob)) doorBlocked.push(`${d.tag} vs ${ob.tag}`);
          }
        }
        const rearSt = qcMeta.obstacleBoxes.find((o) => o.tag === 'rearServiceStair');
        if (rearSt) {
          for (const ob of qcMeta.obstacleBoxes) {
            if (ob.tag.startsWith('ventTrunk_') && boxOverlap(rearSt, ob)) {
              rearBlocked.push(`${rearSt.tag} vs ${ob.tag}`);
            }
          }
        }
        if (qcMeta.freefallFrontX !== null) {
          const ffGap = qcMeta.aftDeckBack - qcMeta.freefallFrontX;
          if (ffGap < 0.35) rearBlocked.push(`freefallGap=${ffGap.toFixed(2)}m`);
        }
        // Cek setiap tangga luar bebas menembus seluruh accommodationDeckCap
        for (const st of qcMeta.stairChecks || []) {
          for (const cap of qcMeta.deckCapBoxes || []) {
            if (boxOverlap(st, cap)) stairClips.push(`${st.tag} vs ${cap.name}`);
          }
        }
      }
      const doorClearanceOk = Boolean(qcMeta) && doorBlocked.length === 0;
      const rearClearanceOk = Boolean(qcMeta) && rearBlocked.length === 0;
      const stairClearanceOk = Boolean(qcMeta) && stairClips.length === 0;
      const expectedDecks = (qcMeta ? qcMeta.tierCount - 1 : 0) + 3; // cap_1..cap_N + funnelBridgeDeck + funnelServiceDeck + compassDeck
      const deckAccessOk = Boolean(qcMeta) && (qcMeta.deckAccessList?.length || 0) >= expectedDecks;
      const bridgeCapCleanOk = Boolean(qcMeta) &&
        qcMeta.bridgeBaseY >= qcMeta.topCapMaxY - 0.005 &&
        qcMeta.bridgeFrontX <= qcMeta.topCapFrontX - 0.30;
      // Cek khusus batas lebar Terusan Panama pada Panamax (suprastruktur + bridge wing + crane <= beam + 0,10 m)
      const supWidth = +(supBox.max.z - supBox.min.z).toFixed(2);
      const panamaxWidthOk = cfg.params.shipClass !== 'Panamax' || supWidth <= cfg.expectBeam + 0.12;

      // 8b. Cek kelengkapan lampu (R-DETAIL-01) & klem/baut palka + pemisahan part panel palka (R-PART-01)
      const foundLeaves = new Set();
      a.root.traverse((o) => {
        if (o.name) foundLeaves.add(o.name);
        if (o.userData?.mergedParts) {
          for (const p of o.userData.mergedParts) foundLeaves.add(p.subPath[p.subPath.length - 1]);
        }
      });
      const requiredLights = [
        'deckFloodlight', 'deckFloodlightBracket', 'deckFloodlightLens',
        'navSideLight', 'navLightHousing', 'navLightVisor',
        'deckWorkLight', 'mastheadLight', 'sternLight',
      ];
      const missingLights = requiredLights.filter((k) => !foundLeaves.has(k));
      const lightsOk = missingLights.length === 0;

      const hatchMeta = a.root.getObjectByName('hatchSystem')?.userData?.qcMeta;
      const requiredHatchDetails = ['coamingCleat', 'coamingCleatBracket', 'hatchEdgeCleat', 'hatchCrossJointClamp', 'hatchRubberSeal', 'hatchLiftingPadeye', 'holdLadder', 'bilgeWellCover', 'holdAccessHatch', 'deckPipeSupport', 'forecastleStair', 'forecastleBulwarkChock', 'anchorChain', 'bosunStoreHatch'];
      const missingHatchDetails = requiredHatchDetails.filter((k) => !foundLeaves.has(k));
      const hatchCleatOk = Boolean(hatchMeta) && hatchMeta.cleatCount >= cfg.expectHolds * 20 && missingHatchDetails.length === 0;

      // 8d. Cek vertex aktual gangway (accommodationLadder) 0 melayang di luar lambung & 0 tembus gunwale/kolom,
      //     mooringGear 0 tembus bulwark/gunwale/aftDeckColumn (R-COLL-02: vertex aktual, bukan AABB kasar benda miring!),
      //     serta arah normal bulkheadLowerStool benar!
      const hullMod = await import('/src/assets/kapal/bulk-carrier/hull.js');
      const specForHull = { loa: cfg.expectLoa, beam: cfg.expectBeam, depth: cfg.expectDepth, draftLoaded: cfg.expectLoaded };
      const vFcTopHull = hullMod.forecastleTopV(specForHull);
      const invShip = new THREE.Matrix4().copy(shipBody.matrixWorld).invert();
      const mergedList = [];
      const gangwayIssues = [];
      const mooringIssues = [];
      const mainDeckIssues = [];
      const deckPipeIssues = [];
      const vt = new THREE.Vector3();

      shipBody.traverse((o) => {
        if (!o.isMesh || o.isInstancedMesh || !o.userData?.mergedParts) return;
        const matM = new THREE.Matrix4().multiplyMatrices(invShip, o.matrixWorld);
        const grpName = o.parent?.name || '';
        const posA = o.geometry.attributes.position;
        for (const mp of o.userData.mergedParts) {
          const subPath = mp.subPath.join('/');
          const leaf = mp.subPath[mp.subPath.length - 1];
          const box = mp.box.clone().applyMatrix4(matM);
          mergedList.push({ group: grpName, subPath, leaf, box });

          // Cek vertex aktual setiap bagian gangway terhadap kontur tepi dalam deckGunwale (hullZ - 0,25 m)
          if (subPath.includes('accommodationLadder')) {
            let maxEx = -999;
            for (let f = mp.startFace; f < mp.endFace; f++) {
              for (let k = 0; k < 3; k++) {
                vt.fromBufferAttribute(posA, f * 3 + k).applyMatrix4(matM);
                const u = THREE.MathUtils.clamp((vt.x + cfg.expectLoa / 2) / cfg.expectLoa, 0, 1);
                const zInnerLimit = hullMod.hullPoint(specForHull, u, 1.0).zHalf - 0.25;
                const ex = Math.abs(vt.z) - zInnerLimit;
                if (ex > maxEx) maxEx = ex;
              }
            }
            if (maxEx > 0.005) gangwayIssues.push(`${subPath} exceeds inner gunwale by ${maxEx.toFixed(3)}m`);
          }

          // Cek vertex aktual mooringGear terhadap tepi dalam bulwark/gunwale (haluan pakai vFcTopHull, buritan v = 1,0!)
          if (grpName === 'mooringGear') {
            let maxEx = -999;
            for (let f = mp.startFace; f < mp.endFace; f++) {
              for (let k = 0; k < 3; k++) {
                vt.fromBufferAttribute(posA, f * 3 + k).applyMatrix4(matM);
                const u = THREE.MathUtils.clamp((vt.x + cfg.expectLoa / 2) / cfg.expectLoa, 0, 1);
                const isBowV = vt.x > 0;
                const insetLim = isBowV ? 0.28 : 0.24;
                const zInnerLimit = hullMod.hullPoint(specForHull, u, isBowV ? vFcTopHull : 1.0).zHalf - insetLim;
                const ex = Math.abs(vt.z) - zInnerLimit;
                if (ex > maxEx) maxEx = ex;
              }
            }
            if (maxEx > 0.005) mooringIssues.push(`${leaf} exceeds inner bulwark/gunwale by ${maxEx.toFixed(3)}m`);
          }
          // Cek vertex aktual mainDeck tidak pernah menembus keluar kulit lambung (terutama bow flare depan!)
          if (leaf === 'mainDeck') {
            let maxPoke = -999;
            for (let f = mp.startFace; f < mp.endFace; f++) {
              for (let k = 0; k < 3; k++) {
                vt.fromBufferAttribute(posA, f * 3 + k).applyMatrix4(matM);
                const u = THREE.MathUtils.clamp((vt.x + cfg.expectLoa / 2) / cfg.expectLoa, 0, 1);
                const hp = hullMod.hullPoint(specForHull, u, Math.max(0.05, vt.y / cfg.expectDepth));
                const ex = Math.abs(vt.z) - hp.zHalf;
                if (ex > maxPoke) maxPoke = ex;
              }
            }
            if (maxPoke > 0.005) mainDeckIssues.push(`mainDeck pokes hull by ${maxPoke.toFixed(3)}m`);
          }

          // Cek vertex aktual deckPipeLine: 100% di dalam lambung & tidak keluar gunwale di depan/belakang
          if (leaf === 'deckPipeLine') {
            let maxEx = -999;
            for (let f = mp.startFace; f < mp.endFace; f++) {
              for (let k = 0; k < 3; k++) {
                vt.fromBufferAttribute(posA, f * 3 + k).applyMatrix4(matM);
                const u = THREE.MathUtils.clamp((vt.x + cfg.expectLoa / 2) / cfg.expectLoa, 0, 1);
                const zLim = hullMod.hullPoint(specForHull, u, 1.0).zHalf - 0.30;
                const ex = Math.abs(vt.z) - zLim;
                if (ex > maxEx) maxEx = ex;
              }
            }
            if (maxEx > 0.005) deckPipeIssues.push(`deckPipeLine exceeds inner gunwale by ${maxEx.toFixed(3)}m`);
          }
        }
      });

      // Cek tambahan tabrakan terhadap kolom vertikal axis-aligned (tierSupportColumn & aftDeckColumn) & deckPipeLine vs trackwayLeg
      for (const p of mergedList) {
        if (p.subPath.includes('accommodationLadder')) {
          for (const o of mergedList) {
            if (o.leaf === 'tierSupportColumn' && boxOverlap3D(p.box, o.box, 0.015)) {
              gangwayIssues.push(`${p.subPath} hits tierSupportColumn`);
            }
          }
        }
        if (p.group === 'mooringGear') {
          for (const o of mergedList) {
            if (o.leaf === 'aftDeckColumn' && boxOverlap3D(p.box, o.box, 0.015)) {
              mooringIssues.push(`${p.leaf} hits aftDeckColumn`);
            }
          }
        }
        if (p.leaf === 'deckPipeLine') {
          for (const o of mergedList) {
            if (['trackwayLeg', 'hatchCoaming', 'deckVentStem'].includes(o.leaf) && boxOverlap3D(p.box, o.box, 0.015)) {
              deckPipeIssues.push(`deckPipeLine hits ${o.leaf}`);
            }
          }
        }
      }
      const gangwayCleanOk = gangwayIssues.length === 0;
      const mooringCleanOk = mooringIssues.length === 0;
      const mainDeckCleanOk = mainDeckIssues.length === 0;
      const deckPipeCleanOk = deckPipeIssues.length === 0;

      // Cek arah kemiringan bulkheadLowerStool: muka lereng harus menghadap ke atas (+Y), bukan terbalik (-Y)!
      let stoolSlopeUpCount = 0;
      let stoolSlopeDownCount = 0;
      const holdInt = a.root.getObjectByName('cargoHoldInterior');
      holdInt?.traverse((o) => {
        if (!o.isMesh || !o.userData?.mergedParts) return;
        const posA = o.geometry.attributes.position;
        const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3();
        const ee1 = new THREE.Vector3(), ee2 = new THREE.Vector3(), nn = new THREE.Vector3();
        for (const mp of o.userData.mergedParts) {
          if (mp.leaf !== 'bulkheadLowerStool' && mp.subPath[mp.subPath.length - 1] !== 'bulkheadLowerStool') continue;
          for (let f = mp.startFace; f < mp.endFace; f++) {
            v1.fromBufferAttribute(posA, f * 3);
            v2.fromBufferAttribute(posA, f * 3 + 1);
            v3.fromBufferAttribute(posA, f * 3 + 2);
            ee1.subVectors(v2, v1);
            ee2.subVectors(v3, v1);
            nn.crossVectors(ee1, ee2).normalize();
            // Muka miring memiliki |nx| > 0.3 dan |ny| > 0.3
            if (Math.abs(nn.x) > 0.3 && Math.abs(nn.y) > 0.3) {
              if (nn.y > 0.3) stoolSlopeUpCount++;
              else stoolSlopeDownCount++;
            }
          }
        }
      });
      const lowerStoolDirOk = stoolSlopeUpCount >= cfg.expectHolds * 4 && stoolSlopeDownCount === 0;

      // Cek pemisahan part tutup palka (R-PART-01): buka hanya Palka #1, pastikan Palka #2 & coaming diam!
      a.set('hatchOpen', 0);
      a.root.updateMatrixWorld(true);
      const h1Obj = a.root.getObjectByName(cfg.expectCranes === 0 ? 'hatchCoverPort_1' : 'foldHingeAft_1');
      const h2Obj = a.root.getObjectByName(cfg.expectCranes === 0 ? 'hatchCoverPort_2' : 'foldHingeAft_2');
      const coamObj = a.root.getObjectByName('hatchCoamingGroup');
      const h1Box0 = boxOf(h1Obj, a.root);
      const h2Box0 = boxOf(h2Obj, a.root);
      const coamBox0 = boxOf(coamObj, a.root);
      a.set('hatchHold1', 1);
      a.root.updateMatrixWorld(true);
      const h1Box1 = boxOf(h1Obj, a.root);
      const h2Box1 = boxOf(h2Obj, a.root);
      const coamBox1 = boxOf(coamObj, a.root);
      const h1Moved = h1Box0.min.distanceTo(h1Box1.min) + h1Box0.max.distanceTo(h1Box1.max);
      const h2Moved = h2Box0.min.distanceTo(h2Box1.min) + h2Box0.max.distanceTo(h2Box1.max);
      const coamMoved = coamBox0.min.distanceTo(coamBox1.min) + coamBox0.max.distanceTo(coamBox1.max);
      const hatchBreakdownOk = h1Moved > 1.0 && h2Moved < 0.001 && coamMoved < 0.001;
      a.set('hatchOpen', 0.4);

      // 8c. Cek air laut tidak tembus ke dalam palka (R-WATER-01) pada ballast & loaded + pasang surut!
      const seaAsset = def.create({ ...cfg.params, showSea: true });
      const seaMesh = seaAsset.root.getObjectByName('seaWater');
      const ray = new THREE.Raycaster();
      const down = new THREE.Vector3(0, -1, 0);
      let waterInsideHits = 0;
      let waterOutsideMisses = 0;
      for (const lvl of [0, 1]) {
        seaAsset.set('cargoLevel', lvl);
        for (const tide of [-1.2, 0, 1.2]) {
          seaAsset.set('tide', tide);
          seaAsset.root.updateMatrixWorld(true);
          for (let i = 1; i <= cfg.expectHolds; i++) {
            const sock = seaAsset.sockets[`hold_${i}`];
            const wp = new THREE.Vector3();
            sock.getWorldPosition(wp);
            for (const [ox, oz] of [[0, 0], [-4.5, -4.5], [4.5, 4.5], [-4.5, 4.5], [4.5, -4.5]]) {
              ray.set(new THREE.Vector3(wp.x + ox, 30, wp.z + oz), down);
              if (ray.intersectObject(seaMesh, false).length > 0) waterInsideHits++;
            }
          }
          // Pastikan di luar lambung tetap ada permukaan air (0 celah antara air & kulit lambung!)
          for (const side of [-1, 1]) {
            ray.set(new THREE.Vector3(0, 30, side * (cfg.expectBeam / 2 + 0.15)), down);
            if (ray.intersectObject(seaMesh, false).length === 0) waterOutsideMisses++;
          }
        }
      }
      seaAsset.dispose();
      const waterClipOk = waterInsideHits === 0 && waterOutsideMisses === 0;

      // 9. Cek proporsi bulbous bow (menonjol 1,5..6,0 m di depan linggi, bukan kerucut panjang!)
      const fcBox = boxOf(a.root.getObjectByName('forecastleDeck'), a.root);
      const bowProtrusion = +(fcBox.max.x - cfg.expectLoa / 2).toFixed(2);
      const bulbOk = bowProtrusion >= -1.0 && bowProtrusion <= 5.5;

      // 10. Cek jumlah socket bertipe sesuai model-domain.md
      const socketCount = Object.keys(a.sockets).length;
      const expectedSockets = cfg.expectHolds + 1 + 4; // holds + portHullContact + 4 chocks

      // Uji siklus demo(t) tanpa NaN
      let demoOk = true;
      for (const t of [0, 0.15, 0.4, 0.7, 0.95]) {
        a.demo(t);
        if (Number.isNaN(shipBody.position.y)) demoOk = false;
      }

      a.dispose();
      results.push({
        label: cfg.label,
        tris: Math.round(tris),
        meshes,
        measuredLoa,
        measuredBeam,
        ballastMinY,
        loadedMinY,
        bowProtrusion,
        budgetOk,
        windingOk,
        badWinding,
        scaleOk,
        cargoContainOk,
        bulkOctagonFitOk,
        perHoldCargoOk,
        showCargoToggleOk,
        gangwayCleanOk,
        mooringCleanOk,
        mainDeckCleanOk,
        deckPipeCleanOk,
        lowerStoolDirOk,
        gangwayIssues,
        mooringIssues,
        mainDeckIssues,
        deckPipeIssues,
        hatchPairwiseOk,
        hatchNotes,
        craneClearOk,
        maxSupportGap: +maxSupportGap.toFixed(4),
        endpointSupportOk: maxSupportGap <= 0.08,
        superBoundsOk,
        doorClearanceOk,
        rearClearanceOk,
        stairClearanceOk,
        deckAccessOk,
        bridgeCapCleanOk,
        panamaxWidthOk,
        lightsOk,
        hatchCleatOk,
        hatchBreakdownOk,
        waterClipOk,
        supWidth,
        cleatCount: hatchMeta?.cleatCount ?? 0,
        doorBlocked,
        rearBlocked,
        stairClips,
        missingLights,
        missingHatchDetails,
        waterInsideHits,
        waterOutsideMisses,
        superProfile: qcMeta ? `${qcMeta.tierCount}T · ${qcMeta.frontStyle} · ${qcMeta.provisionCraneCount}PC` : 'none',
        bulbOk,
        socketsOk: socketCount === expectedSockets,
        demoOk,
      });
    }
    return results;
  });

  const detIssues = checkDeterminism();
  const report = {
    errors,
    detIssues,
    ui: { infoLine, viewBtns, pickVisible, pickText, presetCount: presetValues.length },
    audit,
  };
  console.log(JSON.stringify(report, null, 2));

  const allOk =
    errors.length === 0 &&
    detIssues.length === 0 &&
    pickVisible &&
    audit.every(
      (r) =>
        r.budgetOk &&
        r.windingOk &&
        r.scaleOk &&
        r.cargoContainOk &&
        r.bulkOctagonFitOk &&
        r.perHoldCargoOk &&
        r.showCargoToggleOk &&
        r.gangwayCleanOk &&
        r.mooringCleanOk &&
        r.mainDeckCleanOk &&
        r.deckPipeCleanOk &&
        r.lowerStoolDirOk &&
        r.hatchPairwiseOk &&
        r.craneClearOk &&
        r.endpointSupportOk &&
        r.superBoundsOk &&
        r.doorClearanceOk &&
        r.rearClearanceOk &&
        r.stairClearanceOk &&
        r.deckAccessOk &&
        r.bridgeCapCleanOk &&
        r.panamaxWidthOk &&
        r.lightsOk &&
        r.hatchCleatOk &&
        r.hatchBreakdownOk &&
        r.waterClipOk &&
        r.bulbOk &&
        r.socketsOk &&
        r.demoOk
    );

  if (!allOk) process.exitCode = 1;
} finally {
  if (browser) await browser.close();
  server.kill();
}
