// Skrip QC Playwright khusus aset V Conveyor Tertutup (enclosedConveyor, REF-015).
// Menguji semua 5 preset + konfigurasi panjang 30 m & showCargo=false, termasuk:
// 1. Tapak pondasi tepat di y = 0, 0 error/404/NaN, anggaran performa (<= 80k tris, <= 120 mesh).
// 2. Kecocokan socket feedIn = 1,20 m (apron & inclined -> H Eco-Hopper) & kolong galeri bersih >= 4,90 m (T Truk Curah).
// 3. Keterhubungan ujung (R-MATE-02): catwalk, pagar, jembatan tangga, menara trestle, motor, blower, panel kontrol.
// 4. Uji gerak & pairwise (R-KIN-01/02, R-COLL-02/03): pintu inspeksi 0..95°, screw take-up 0..0,24 m, gerbang corong 0..1.
// 5. Kaca intip multi-titik & lubang fisik (R-MESH-01), parkir mesh nonaktif (R-SCALE-01), & demo(t) 50 langkah.
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const PORT = Number(process.argv[2] || 5189);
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
  const dir = 'src/assets/angkut/enclosed-conveyor';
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
    const def = (await import('/src/assets/angkut/enclosed-conveyor/index.js')).default;

    const defaults = Object.fromEntries(Object.entries(def.params).map(([k, v]) => [k, v.value]));
    const configs = [
      ...Object.entries(def.presets).map(([label, p]) => ({ label, params: { ...defaults, ...p } })),
      {
        label: 'Sabuk Galeri 30m Kosong (QC Internal)',
        params: { ...defaults, conveyorType: 'belt', configuration: 'gallery', spanLength: 30, showCargo: false },
      },
    ];

    const report = [];

    for (const cfg of configs) {
      const a = def.create(cfg.params);
      a.root.updateMatrixWorld(true);

      let tris = 0;
      let meshes = 0;
      let nanVerts = 0;
      let zeroNormal = 0;
      let sightWindowCount = 0;
      let headSightCount = 0;

      a.root.traverse((o) => {
        if (!o.isMesh) return;
        meshes++;
        if (o.name === 'sightWindowGlass') sightWindowCount++;
        if (o.name === 'headSightWindowGlass') headSightCount++;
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
      const boxGap = (A, B) => {
        if (A.isEmpty() || B.isEmpty()) return 99;
        const dx = Math.max(0, A.min.x - B.max.x, B.min.x - A.max.x);
        const dy = Math.max(0, A.min.y - B.max.y, B.min.y - A.max.y);
        const dz = Math.max(0, A.min.z - B.max.z, B.min.z - A.max.z);
        return Math.hypot(dx, dy, dz);
      };

      const totalBox = new THREE.Box3().setFromObject(a.root);
      const groundOk = Math.abs(totalBox.min.y) <= 0.015;
      const spanOk = Math.abs((totalBox.max.x - totalBox.min.x) - cfg.params.spanLength) <= 1.25;

      // 1. Cek socket & keselarasan elevasi Eco-Hopper (y = 1,20 m)
      const feedPos = new THREE.Vector3();
      const outPos = new THREE.Vector3();
      a.sockets.feedIn.getWorldPosition(feedPos);
      a.sockets.dischargeOut.getWorldPosition(outPos);
      const feedEcoFitOk = cfg.params.configuration === 'gallery'
        ? feedPos.y > 6.0
        : Math.abs(feedPos.y - 1.20) <= 0.025;
      const socketsOk = Boolean(a.sockets.feedIn && a.sockets.dischargeOut && a.sockets.inlet && a.sockets.outlet) && outPos.y >= 0.15;

      // 2. Cek ruang kolong galeri tinggi terhadap segitiga aktual (R-COLL-02)
      let galleryUnderClearOk = true;
      if (cfg.params.configuration === 'gallery') {
        const laneBox = new THREE.Box3(new THREE.Vector3(-3.0, 0.05, -1.6), new THREE.Vector3(3.0, 4.90, 1.6));
        const tri = new THREE.Triangle();
        const vA = new THREE.Vector3(), vB = new THREE.Vector3(), vC = new THREE.Vector3();
        const instM = new THREE.Matrix4(), worldM = new THREE.Matrix4();
        a.root.traverse((o) => {
          if (!o.isMesh || !o.visible || !galleryUnderClearOk) return;
          const pos = o.geometry.attributes.position;
          const idx = o.geometry.index;
          const cnt = o.isInstancedMesh ? o.count : 1;
          for (let c = 0; c < cnt && galleryUnderClearOk; c++) {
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
              if (laneBox.intersectsTriangle(tri)) galleryUnderClearOk = false;
            }
          }
        });
      }

      // 3. Cek keterhubungan ujung (R-MATE-02): catwalk, tangga, pondasi, motor, blower
      let endpointSupportOk = true;
      let maxEndpointGap = 0;
      const checkEachGap = (partsA, targetBox) => {
        for (const b of partsA) {
          const g = boxGap(b, targetBox);
          maxEndpointGap = Math.max(maxEndpointGap, g);
          if (g > 0.08) endpointSupportOk = false;
        }
      };

      const colBoxes = findPartBoxes('trestleColumn');
      const capBoxes = findPartBoxes('trestleCapBeam');
      const bpBoxes = findPartBoxes('trestleBasePlate');
      const bedBoxes = findPartBoxes('conveyorBedBeam');
      const chordBoxes = findPartBoxes('trussBottomChord');
      const wallBoxes = findPartBoxes('conveyorSideWall');
      const allBp = unionBoxes(bpBoxes);
      const allCap = unionBoxes(capBoxes);
      const allBed = unionBoxes(bedBoxes);
      const allSupportDeck = unionBoxes([...bedBoxes, ...chordBoxes]);
      const allMountBase = unionBoxes([...bedBoxes, ...wallBoxes]);
      checkEachGap(colBoxes, allBp);
      checkEachGap(colBoxes, allCap);
      checkEachGap(capBoxes, allSupportDeck);

      const motorBox = unionBoxes(findPartBoxes('driveMotor'));
      const shelfBox = unionBoxes(findPartBoxes('driveMountShelf'));
      const guardBox = unionBoxes(findPartBoxes('driveSafetyGuard'));
      const cabBox = unionBoxes(findPartBoxes('controlCabinet'));
      const cabBrkBox = unionBoxes(findPartBoxes('controlCabinetBracket'));
      maxEndpointGap = Math.max(maxEndpointGap, boxGap(shelfBox, allMountBase), boxGap(cabBox, cabBrkBox), boxGap(cabBrkBox, allMountBase));
      if (boxGap(shelfBox, allMountBase) > 0.08 || boxGap(cabBox, cabBrkBox) > 0.08 || boxGap(cabBrkBox, allMountBase) > 0.08) endpointSupportOk = false;

      if (cfg.params.walkway) {
        const brkBoxes = findPartBoxes('catwalkBracket');
        const postBoxes = findPartBoxes('catwalkPost');
        const strBoxes = findPartBoxes('catwalkStringer');
        const railBox = unionBoxes(findPartBoxes('catwalkHandrail'));
        const allStr = unionBoxes(strBoxes);
        checkEachGap(brkBoxes, allBed);
        checkEachGap(brkBoxes, allStr);
        checkEachGap(postBoxes, allStr);
        checkEachGap(postBoxes, railBox);
        if (cfg.params.configuration !== 'apron') {
          const bridgeBox = unionBoxes(findPartBoxes('ladderLandingBridge'));
          const grateBox = unionBoxes(findPartBoxes('catwalkGrating'));
          const gBridge = boxGap(bridgeBox, grateBox);
          maxEndpointGap = Math.max(maxEndpointGap, gBridge);
          if (gBridge > 0.08) endpointSupportOk = false;
        }
      }

      // 4. Uji gerak & pairwise (R-KIN-02 & R-COLL-02/03)
      // 4a. Pintu inspeksi 0..95° tidak menabrak pagar/motor/blower/panel ledakan/panel kontrol
      const hatchTail = a.root.getObjectByName('inspectionHatchTail');
      const hatchHead = a.root.getObjectByName('inspectionHatchHead');
      const blowerBox = unionBoxes(findPartBoxes('airBlowerVolute'));
      const ventBox = unionBoxes(findPartBoxes('explosionVentDeflector'));
      const catwalkUnion = cfg.params.walkway ? unionBoxes(findPartBoxes('catwalkHandrail')) : new THREE.Box3();
      let hatchClearOk = Boolean(hatchTail && hatchHead);
      for (const deg of [0, 45, 95]) {
        a.set('inspectionHatch', deg);
        a.root.updateMatrixWorld(true);
        for (const hp of [hatchTail, hatchHead]) {
          if (!hp) continue;
          const hb = new THREE.Box3().setFromObject(hp);
          if (hb.intersectsBox(motorBox) || hb.intersectsBox(guardBox) || hb.intersectsBox(cabBox)) hatchClearOk = false;
          if (!blowerBox.isEmpty() && hb.intersectsBox(blowerBox)) hatchClearOk = false;
          if (!ventBox.isEmpty() && hb.intersectsBox(ventBox)) hatchClearOk = false;
          if (!catwalkUnion.isEmpty() && hb.intersectsBox(catwalkUnion)) hatchClearOk = false;
        }
      }

      // 4b. Screw take-up 0..0,24 m tetap bersarang di rel pemandu & bebas dari penutup ujung ekor (cek vertex aktual di ruang lokal runRoot)
      const runRootObj = a.root.getObjectByName('conveyorRunRoot');
      const invRun = runRootObj.matrixWorld.clone().invert();
      const partLocalBox = (partName) => {
        const box = new THREE.Box3();
        const v = new THREE.Vector3();
        a.root.traverse((o) => {
          if (!o.isMesh) return;
          const pos = o.geometry.attributes.position;
          const idx = o.geometry.index;
          if (o.userData?.mergedParts) {
            for (const p of o.userData.mergedParts) {
              if (p.name !== partName) continue;
              for (let t = p.startFace; t < p.endFace; t++) {
                for (let k = 0; k < 3; k++) {
                  const vi = idx ? idx.getX(t * 3 + k) : t * 3 + k;
                  v.fromBufferAttribute(pos, vi).applyMatrix4(o.matrixWorld).applyMatrix4(invRun);
                  box.expandByPoint(v);
                }
              }
            }
          } else if (o.name === partName) {
            const cnt = pos.count;
            for (let i = 0; i < cnt; i++) {
              v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld).applyMatrix4(invRun);
              box.expandByPoint(v);
            }
          }
        });
        return box;
      };
      const objLocalBox = (obj) => {
        const box = new THREE.Box3();
        const v = new THREE.Vector3();
        obj.traverse((o) => {
          if (!o.isMesh) return;
          const pos = o.geometry.attributes.position;
          for (let i = 0; i < pos.count; i++) {
            v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld).applyMatrix4(invRun);
            box.expandByPoint(v);
          }
        });
        return box;
      };
      const railBoxLocal = partLocalBox('tailTakeUpRail');
      const tailEndBoxLocal = partLocalBox('tailEndPlate');
      const tailBlock = a.root.getObjectByName('tailTakeUpGroup');
      let takeUpNestedOk = Boolean(tailBlock);
      for (const m of [0, 0.12, 0.24]) {
        a.set('takeUpTension', m);
        a.root.updateMatrixWorld(true);
        const pb = partLocalBox('tailPillowBlock');
        if (pb.isEmpty() || pb.min.x < railBoxLocal.min.x - 0.01 || pb.max.x > railBoxLocal.max.x + 0.01) takeUpNestedOk = false;
        const pulleyM = a.root.getObjectByName('tailPulleyGroup');
        if (pulleyM) {
          const pBox = objLocalBox(pulleyM);
          if (pBox.intersectsBox(tailEndBoxLocal)) takeUpNestedOk = false;
        }
      }

      // 4c. Gerbang corong buang & parkir mesh nonaktif (R-SCALE-01)
      const gateFrameBox = unionBoxes(findPartBoxes('dischargeGateFrame'));
      const gateBlade = a.root.getObjectByName('dischargeGateBlade');
      let gateOk = Boolean(gateBlade);
      for (const gv of [0, 0.5, 1]) {
        a.set('dischargeGate', gv);
        a.root.updateMatrixWorld(true);
        const gb = new THREE.Box3().setFromObject(gateBlade);
        if (gb.max.x > gateFrameBox.max.x + 0.15 || gb.min.x < gateFrameBox.min.x - 0.15) gateOk = false;
      }

      // 4d. Corong buang kepala bebas tembus balok transom / pengaku truss / kepala menara (R-COLL-02)
      const headChuteBox = unionBoxes(findPartBoxes('headDischargeChute'));
      const transomBox = unionBoxes(findPartBoxes('trussTransom'));
      const lowerTieBox = unionBoxes(findPartBoxes('trussLowerTie'));
      const headChuteClearOk = !headChuteBox.isEmpty() && !headChuteBox.intersectsBox(transomBox) &&
        (lowerTieBox.isEmpty() || !headChuteBox.intersectsBox(lowerTieBox)) && !headChuteBox.intersectsBox(allCap);

      // 4e. Cek forensik permanen: rumah ekor tertutup rapat, pintu masuk catwalk bebas pagar,
      //     tidak ada kolom H-beam bantet (< 0,20 m), & raycast semua kaca intip + pintu inspeksi melihat isi dalam!
      const tailPlateBox = unionBoxes(findPartBoxes('tailEndPlate'));
      const tailWallBox = unionBoxes(findPartBoxes('tailCasingWall'));
      const sideWallBox = unionBoxes(findPartBoxes('conveyorSideWall'));
      const tailSealedOk = !tailWallBox.isEmpty() && boxGap(tailPlateBox, tailWallBox) <= 0.04 && boxGap(tailWallBox, sideWallBox) <= 0.04;

      const noStubColumnOk = colBoxes.every((b) => (b.max.y - b.min.y) >= 0.20);

      let catwalkGateClearOk = true;
      if (cfg.params.walkway) {
        const hrs = findPartBoxes('catwalkHandrail');
        const tbs = findPartBoxes('catwalkToeBoard');
        const bridges = findPartBoxes('ladderLandingBridge');
        const steps = findPartBoxes('catwalkEntryStep');
        for (const br of bridges) {
          const acc = new THREE.Box3(
            new THREE.Vector3(br.min.x + 0.08, br.max.y + 0.06, br.min.z),
            new THREE.Vector3(br.max.x - 0.08, br.max.y + 1.15, br.max.z + 0.25)
          );
          if (hrs.some((h) => h.intersectsBox(acc)) || tbs.some((tb) => tb.intersectsBox(acc))) catwalkGateClearOk = false;
        }
        if (steps.length) {
          const topSt = steps.reduce((best, s) => (s.max.y > best.max.y ? s : best), steps[0]);
          const acc = new THREE.Box3(
            new THREE.Vector3(topSt.min.x + 0.08, topSt.max.y + 0.06, topSt.min.z),
            new THREE.Vector3(topSt.max.x - 0.08, topSt.max.y + 1.15, topSt.max.z + 0.35)
          );
          if (hrs.some((h) => h.intersectsBox(acc)) || tbs.some((tb) => tb.intersectsBox(acc))) catwalkGateClearOk = false;
        }
      }

      let sightInteriorVisibleOk = true;
      const sightFails = [];
      if (cfg.params.showCargo) {
        const ray = new THREE.Raycaster();
        a.set('cargoFlow', 0.85);
        a.set('inspectionHatch', 90);
        a.root.updateMatrixWorld(true);
        const hitName = (h) => {
          if (h.object.userData?.mergedParts) {
            const mp = h.object.userData.mergedParts.find((p) => h.faceIndex >= p.startFace && h.faceIndex < p.endFace);
            return mp ? mp.name : h.object.name;
          }
          return h.object.name;
        };
        a.root.traverse((o) => {
          if (!o.isMesh || (o.name !== 'sightWindowGlass' && o.name !== 'headSightWindowGlass')) return;
          const ctr = new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3());
          const side = ctr.z >= 0 ? 1 : -1;
          ray.set(new THREE.Vector3(ctr.x, ctr.y, ctr.z + side * 2.0), new THREE.Vector3(0, 0, -side));
          const names = ray.intersectObject(a.root, true)
            .filter((h) => h.object.visible && h.object !== o)
            .slice(0, 6)
            .map(hitName);
          if (!names.some((n) => /Grain|Belt|Cleat|Flight|pulleyDrum|pulleyHub|pulleyWing/.test(n))) {
            sightInteriorVisibleOk = false;
            sightFails.push(`${o.name}@(${ctr.x.toFixed(1)},${ctr.z.toFixed(1)}):[${names.join(',')}]`);
          }
        });
        for (const hName of ['inspectionHatchTail', 'inspectionHatchHead']) {
          const hp = a.root.getObjectByName(hName);
          if (!hp) continue;
          const wp = new THREE.Vector3();
          hp.getWorldPosition(wp);
          ray.set(new THREE.Vector3(wp.x, wp.y - 0.14, wp.z + 2.0), new THREE.Vector3(0, 0, -1));
          const names = ray.intersectObject(a.root, true).filter((h) => h.object.visible).slice(0, 5).map(hitName);
          if (!names.some((n) => /Grain|Belt|Cleat|Flight/.test(n))) {
            sightInteriorVisibleOk = false;
            sightFails.push(`${hName}:[${names.join(',')}]`);
          }
        }
        a.set('inspectionHatch', 0);
      }

      a.set('cargoFlow', 0);
      a.root.updateMatrixWorld(true);
      const pourObj = a.root.getObjectByName('dischargeGrainPour');
      const hiddenBoxCleanOk = Boolean(pourObj && !pourObj.visible && pourObj.scale.x <= 0.02);

      // 5. Uji demo(t) 50 langkah aman di atas y = 0 & loop mulus
      let demoMinY = Infinity;
      for (let i = 0; i <= 50; i++) {
        a.demo(i / 50);
        a.root.updateMatrixWorld(true);
        const b = new THREE.Box3().setFromObject(a.root);
        demoMinY = Math.min(demoMinY, b.min.y);
      }
      const demoSafeOk = demoMinY >= -0.015;
      const sightWindowsOk = sightWindowCount >= 4 && headSightCount >= 1;

      const normalsOk = nanVerts === 0 && zeroNormal === 0;
      const perfOk = tris <= 80000 && meshes <= 120;
      const allPass =
        normalsOk && perfOk && groundOk && spanOk &&
        feedEcoFitOk && socketsOk && galleryUnderClearOk && endpointSupportOk &&
        hatchClearOk && takeUpNestedOk && gateOk && headChuteClearOk &&
        tailSealedOk && noStubColumnOk && catwalkGateClearOk && sightInteriorVisibleOk &&
        hiddenBoxCleanOk && demoSafeOk && sightWindowsOk;

      report.push({
        label: cfg.label,
        tris,
        meshes,
        minY: +totalBox.min.y.toFixed(3),
        dimX: +(totalBox.max.x - totalBox.min.x).toFixed(2),
        feedY: +feedPos.y.toFixed(3),
        outY: +outPos.y.toFixed(3),
        sightWindowCount,
        headSightCount,
        maxEndpointGap: +maxEndpointGap.toFixed(4),
        demoMinY: +demoMinY.toFixed(3),
        normalsOk,
        perfOk,
        groundOk,
        spanOk,
        feedEcoFitOk,
        socketsOk,
        galleryUnderClearOk,
        endpointSupportOk,
        hatchClearOk,
        takeUpNestedOk,
        gateOk,
        headChuteClearOk,
        tailSealedOk,
        noStubColumnOk,
        catwalkGateClearOk,
        sightInteriorVisibleOk,
        sightFails,
        hiddenBoxCleanOk,
        demoSafeOk,
        sightWindowsOk,
        allPass,
      });
    }

    // Uji klik UI Viewer memilih Conveyor Tertutup
    const listToggle = document.getElementById('listToggle');
    listToggle?.click();
    const convBtn = [...document.querySelectorAll('#listItems button')].find((b) => b.textContent.includes('Conveyor tertutup'));
    convBtn?.click();
    await new Promise((r) => setTimeout(r, 350));
    const infoText = document.getElementById('info')?.innerText || '';
    const uiSwitchOk = infoText.includes('Conveyor tertutup');

    return { report, uiSwitchOk };
  });

  await browser.close();
  srv.kill();

  console.log('=== QC PLAYWRIGHT V: CONVEYOR TERTUTUP ===');
  console.log('Determinisme (0 Math.random/Date.now):', determinismIssues.length === 0 ? 'OK' : determinismIssues.join(', '));
  console.log('Error konsol / 404:', errors.length === 0 ? '0' : errors.join(' | '));
  console.log('UI Viewer pilih V:', results.uiSwitchOk ? 'OK' : 'GAGAL');

  let anyFail = determinismIssues.length > 0 || errors.length > 0 || !results.uiSwitchOk;
  for (const r of results.report) {
    console.log(`\n[${r.allPass ? 'LULUS' : 'GAGAL'}] ${r.label}`);
    console.log(`  Tris: ${r.tris.toLocaleString('id-ID')} | Mesh: ${r.meshes} | DimX: ${r.dimX} m | MinY: ${r.minY} m | FeedY: ${r.feedY} m | OutY: ${r.outY} m`);
    console.log(`  Kaca intip: ${r.sightWindowCount} (+ ${r.headSightCount} tudung kepala) | Max gap ujung: ${r.maxEndpointGap} m | Demo minY: ${r.demoMinY} m`);
    if (!r.allPass) {
      anyFail = true;
      const failedKeys = Object.entries(r).filter(([k, v]) => k.endsWith('Ok') && v === false).map(([k]) => k);
      console.log('  Cek gagal:', failedKeys.join(', '));
      if (r.sightFails?.length) console.log('  Detail kaca intip:', r.sightFails.join(' | '));
    }
  }

  process.exit(anyFail ? 1 : 0);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
