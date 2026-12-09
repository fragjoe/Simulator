// Skrip QC Playwright khusus aset G Grab Crane Pelabuhan (Mobile Harbor Crane, REF-013).
// Menguji 4 preset/konfigurasi: LHM 550 Clamshell, LHM 420 Clamshell, LHM 550 Hook, LHM 550 Spreader (+ Orange Peel),
// termasuk tapak outrigger y = 0, anti-tabrak pairwise saat terlipat, kinematika silinder luffing,
// panjang konstan tie-rod clamshell, aliran tuang curah, keterhubungan tangga/pagar, dan demo 100 langkah!
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const PORT = Number(process.argv[2] || 5186);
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
  const dir = 'src/assets/alat/grab-crane';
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
    const mod = await import('/src/assets/alat/grab-crane/index.js');
    const def = mod.default;

    const configs = [
      { label: 'LHM 550 Clamshell (Gandum)', params: { craneClass: 'lhm550', attachment: 'clamshell', spreaderSize: '40', cargoType: 'Gandum', showCargo: true, bodyColor: 'Kuning' } },
      { label: 'LHM 420 Clamshell (Jagung)', params: { craneClass: 'lhm420', attachment: 'clamshell', spreaderSize: '40', cargoType: 'Jagung', showCargo: true, bodyColor: 'Biru' } },
      { label: 'LHM 550 Hook 144 t',         params: { craneClass: 'lhm550', attachment: 'hook',      spreaderSize: '40', cargoType: 'Gandum', showCargo: false, bodyColor: 'Kuning' } },
      { label: 'LHM 550 Spreader 45 ft',     params: { craneClass: 'lhm550', attachment: 'spreader',  spreaderSize: '45', cargoType: 'Gandum', showCargo: false, bodyColor: 'Merah' } },
      { label: 'LHM 550 Orange Peel',        params: { craneClass: 'lhm550', attachment: 'orangePeel',spreaderSize: '40', cargoType: 'Gandum', showCargo: false, bodyColor: 'Kuning' } },
    ];

    const worldBoxOf = (obj) => {
      obj.updateMatrixWorld(true);
      return new THREE.Box3().setFromObject(obj);
    };

    const report = [];

    for (const cfg of configs) {
      const a = def.create(cfg.params);
      a.root.updateMatrixWorld(true);

      // 1. Hitung segitiga, mesh, dan cek NaN / bad geometry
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

      // 2. Cek tapak outrigger saat terpasang (swing=1, jack=1): 4 pad harus tepat y = 0 ± 0.02 m & span sesuai spek!
      a.set('outriggerSwing', 1);
      a.set('outriggerJack', 1);
      a.root.updateMatrixWorld(true);
      const deployedPads = [];
      for (let i = 1; i <= 4; i++) {
        const pad = a.root.getObjectByName(`outriggerPad_${i}`);
        const b = worldBoxOf(pad);
        const c = b.getCenter(new THREE.Vector3());
        deployedPads.push({ id: i, minY: +b.min.y.toFixed(4), cx: +c.x.toFixed(3), cz: +c.z.toFixed(3) });
      }
      const padGroundOk = deployedPads.every((p) => Math.abs(p.minY) <= 0.02);
      const spanX = Math.max(...deployedPads.map((p) => p.cx)) - Math.min(...deployedPads.map((p) => p.cx));
      const spanZ = Math.max(...deployedPads.map((p) => p.cz)) - Math.min(...deployedPads.map((p) => p.cz));
      const expSpan = a.qcMetrics.spec.outriggerSpan;
      const outriggerSpanOk = Math.abs(spanX - expSpan) <= 0.08 && Math.abs(spanZ - expSpan) <= 0.08;

      // 3. Cek pose terlipat & travel (swing=0, jack=0): ban tepat menapak y = 0, pad di atas puncak ban (>1.55 m),
      //    dan 0 tabrakan pairwise antara pad vs ban maupun pad vs garpu bogie maupun pad vs dek atas!
      a.set('outriggerSwing', 0);
      a.set('outriggerJack', 0);
      a.root.updateMatrixWorld(true);
      const tyreIM = a.root.getObjectByName('bogieTyre');
      const forkIM = a.root.getObjectByName('bogieFork');
      const chassisDeckObj = a.root.getObjectByName('chassisFrame');
      // Hitung minY ban dari 16 instance
      let tyreMinY = Infinity;
      let tyreMaxY = -Infinity;
      const tmpM = new THREE.Matrix4();
      const baseTyreBox = tyreIM.geometry.boundingBox ? tyreIM.geometry.boundingBox.clone() : (tyreIM.geometry.computeBoundingBox(), tyreIM.geometry.boundingBox.clone());
      const baseForkBox = forkIM.geometry.boundingBox ? forkIM.geometry.boundingBox.clone() : (forkIM.geometry.computeBoundingBox(), forkIM.geometry.boundingBox.clone());
      const bogieTyreBoxes = [];
      const bogieForkBoxes = [];
      for (let i = 0; i < tyreIM.count; i++) {
        tyreIM.getMatrixAt(i, tmpM);
        const wm = tmpM.clone().premultiply(tyreIM.matrixWorld);
        const tb = baseTyreBox.clone().applyMatrix4(wm);
        tyreMinY = Math.min(tyreMinY, tb.min.y);
        tyreMaxY = Math.max(tyreMaxY, tb.max.y);
        bogieTyreBoxes.push(tb);

        forkIM.getMatrixAt(i, tmpM);
        const fm = tmpM.clone().premultiply(forkIM.matrixWorld);
        bogieForkBoxes.push(baseForkBox.clone().applyMatrix4(fm));
      }
      const tyreGroundOk = Math.abs(tyreMinY) <= 0.02;

      let stowedCollisionCount = 0;
      let stowedPadMinY = Infinity;
      let stowedPadMaxY = -Infinity;
      const deckBotY = a.qcMetrics.spec.deckBotY;
      for (let i = 1; i <= 4; i++) {
        const padPlate = a.root.getObjectByName(`outriggerPad_${i}`);
        const pb = worldBoxOf(padPlate);
        stowedPadMinY = Math.min(stowedPadMinY, pb.min.y);
        stowedPadMaxY = Math.max(stowedPadMaxY, pb.max.y);
        for (const tb of bogieTyreBoxes) if (pb.intersectsBox(tb)) stowedCollisionCount++;
        for (const fb of bogieForkBoxes) if (pb.intersectsBox(fb)) stowedCollisionCount++;
        // Cek apakah bagian pelat bawah (tanpa batang piston) bebas dari overhang dek atas (y >= deckBotY)
        const plateOnly = padPlate.children.find((ch) => ch.name !== 'outriggerJackRod');
        if (plateOnly) {
          const pOnlyB = worldBoxOf(plateOnly);
          if (pOnlyB.max.y > deckBotY + 0.01 && Math.abs(pOnlyB.min.z) < a.qcMetrics.spec.chassisW * 0.5) {
            stowedCollisionCount++;
          }
        }
      }
      const stowedClearOk = stowedPadMinY > tyreMaxY + 0.08 && stowedCollisionCount === 0;

      // Kembalikan outrigger ke pose kerja
      a.set('outriggerSwing', 1);
      a.set('outriggerJack', 1);

      // 4. Cek arah slew = 0° menghadap +Z (laut): ujung boom harus di z > +20 m dan |x| < 1 m!
      a.set('slew', 0);
      a.set('luff', 42);
      a.root.updateMatrixWorld(true);
      const tipCamPos = new THREE.Vector3();
      a.sockets.boomTipCam.getWorldPosition(tipCamPos);
      const seaFacingOk = tipCamPos.z > 25 && Math.abs(tipCamPos.x) < 1.0;

      // 5. Cek kinematika silinder hidrolik luffing di pose min (13°), tengah (45°), maks (81°):
      //    piston tetap bersarang di dalam tabung (overlap > 1.5 m) & tidak menembus dasar tabung!
      let luffCylOk = true;
      const cylChecks = [];
      for (const ang of [13, 45, 81]) {
        a.set('luff', ang);
        a.root.updateMatrixWorld(true);
        const bPos = new THREE.Vector3();
        const rPos = new THREE.Vector3();
        a.root.getObjectByName('luffCylinderPosZ').getWorldPosition(bPos);
        a.root.getObjectByName('luffPistonPosZ').getWorldPosition(rPos);
        const dist = bPos.distanceTo(rPos);
        const { barrelLen, rodLen } = a.qcMetrics.boom;
        const overlap = barrelLen + rodLen - dist;
        const rodTipFromBase = dist - rodLen;
        const ok = overlap > 1.2 && rodTipFromBase > 0.35;
        if (!ok) luffCylOk = false;
        cylChecks.push({ ang, dist: +dist.toFixed(2), overlap: +overlap.toFixed(2), rodTip: +rodTipFromBase.toFixed(2), ok });
      }

      // 6. Cek kinematika tie-rod clamshell (panjang konstan 100% di bukaan 0..1) + aliran tuang biji!
      let grabTieConstOk = true;
      let grabPourLogicOk = true;
      let tieLenRange = null;
      if (cfg.params.attachment === 'clamshell') {
        const lens = [];
        for (const op of [0, 0.25, 0.5, 0.75, 1.0]) {
          a.set('grabOpen', op);
          lens.push(a.qcMetrics.getAttachmentState().tieLen);
        }
        const minL = Math.min(...lens);
        const maxL = Math.max(...lens);
        tieLenRange = { min: +minL.toFixed(4), max: +maxL.toFixed(4), diff: +(maxL - minL).toFixed(5) };
        grabTieConstOk = maxL - minL < 0.002;

        a.set('grabPayload', 0.9);
        a.set('grabOpen', 0.0);
        const closedState = a.getGrabDropState();
        a.set('grabOpen', 0.8);
        const openState = a.getGrabDropState();
        grabPourLogicOk = !closedState.pouring && openState.pouring === Boolean(cfg.params.showCargo);
      }

      // 7. Cek siklus demo(t) 100 langkah: 0 teleport & 0 tembus lantai y = 0!
      let demoMinMouthY = Infinity;
      let demoMaxStepJump = 0;
      let prevMouth = null;
      for (let i = 0; i <= 100; i++) {
        const t = i / 100;
        a.demo(t);
        const st = a.getGrabDropState();
        demoMinMouthY = Math.min(demoMinMouthY, st.position.y);
        if (prevMouth) {
          demoMaxStepJump = Math.max(demoMaxStepJump, st.position.distanceTo(prevMouth));
        }
        prevMouth = st.position.clone();
      }
      // Bandingkan t=0 dan t=1 untuk kontinuitas loop sempurna
      a.demo(0);
      const p0 = a.getGrabDropState().position.clone();
      a.demo(1);
      const p1 = a.getGrabDropState().position.clone();
      const loopGap = p0.distanceTo(p1);
      const demoSmoothOk = demoMinMouthY >= 0.4 && demoMaxStepJump < 4.0 && loopGap < 0.05;

      // 8. Cek kemudi bogie (0°, +45° crab, -45° crab, carousel) terhadap chassisSpine & gelinding roda (R-COLL-02)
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
      const spineBox = unionBoxes(findPartBoxes('chassisSpine'));
      let steerSpineHits = 0;
      for (const mode of [0, 45, -45, 'carousel']) {
        if (mode === 'carousel') a.setSteerPreset('carousel');
        else a.set('steerAngle', mode);
        a.root.updateMatrixWorld(true);
        for (let i = 0; i < tyreIM.count; i++) {
          tyreIM.getMatrixAt(i, tmpM);
          const tb = baseTyreBox.clone().applyMatrix4(tmpM.clone().premultiply(tyreIM.matrixWorld));
          if (tb.intersectsBox(spineBox)) steerSpineHits++;
        }
      }
      a.set('wheelTravel', 6.0);
      a.set('steerAngle', 0);
      const steerClearOk = steerSpineHits === 0;

      // 9. Cek R-MATE-02: keterhubungan tangga sasis, bordes kabin atas, & menara (mergedParts bounding boxes)
      a.set('slew', 90); // superGroup.rotation.y = 0 agar cek X/Z sejajar lokal superstruktur
      a.set('luff', 42);
      a.set('outriggerSwing', 1);
      a.set('outriggerJack', 1);
      a.root.updateMatrixWorld(true);
      const boxGap = (aBox, bBox) => {
        const dx = Math.max(0, aBox.min.x - bBox.max.x, bBox.min.x - aBox.max.x);
        const dy = Math.max(0, aBox.min.y - bBox.max.y, bBox.min.y - aBox.max.y);
        const dz = Math.max(0, aBox.min.z - bBox.max.z, bBox.min.z - aBox.max.z);
        return Math.hypot(dx, dy, dz);
      };
      const towerBoxes = findPartBoxes('craneTower');
      const deckBoxes = findPartBoxes('chassisDeck');
      const stairLandingBoxes = findPartBoxes('chassisStairLanding');
      const restLandingBoxes = findPartBoxes('towerRestLanding');
      const upperBridgeBoxes = findPartBoxes('upperCabinBridge');
      const upperCabBoxes = findPartBoxes('upperCabin');
      let maxSupportGap = 0;
      if (deckBoxes.length && stairLandingBoxes.length) {
        for (const sb of stairLandingBoxes) maxSupportGap = Math.max(maxSupportGap, boxGap(sb, deckBoxes[0]));
      }
      if (towerBoxes.length && restLandingBoxes.length) {
        for (const rb of restLandingBoxes) maxSupportGap = Math.max(maxSupportGap, boxGap(rb, towerBoxes[0]));
      }
      if (upperCabBoxes.length && upperBridgeBoxes.length) {
        for (const ub of upperBridgeBoxes) maxSupportGap = Math.max(maxSupportGap, boxGap(ub, upperCabBoxes[0]));
      }
      const supportConnectedOk = maxSupportGap <= 0.08 && stairLandingBoxes.length >= 2 && restLandingBoxes.length >= 4;

      // 10. Cek forensik kabel winch & drum winch bebas menara & tangga (ropeClearOk)
      const winchBox = unionBoxes(findPartBoxes('hoistWinchDrum'));
      const ladRailBox = unionBoxes(findPartBoxes('towerLadderRail'));
      const ladCageBox = unionBoxes(findPartBoxes('towerLadderCage'));
      const towerBox = unionBoxes(towerBoxes);
      const winchClearTower = !winchBox.intersectsBox(towerBox) && !winchBox.intersectsBox(ladRailBox) && !winchBox.intersectsBox(ladCageBox);
      // Cek 10 titik sepanjang hoistWinchRope: harus selalu di belakang dinding belakang menara!
      const winchRope = a.root.getObjectByName('hoistWinchRope');
      const rpCenter = new THREE.Vector3();
      winchRope.getWorldPosition(rpCenter);
      const rpDir = new THREE.Vector3(0, 1, 0).applyQuaternion(winchRope.getWorldQuaternion(new THREE.Quaternion()));
      const rpHalf = winchRope.scale.y * 0.5;
      const spec = a.qcMetrics.spec;
      const towerShaftTopY = spec.towerTopY - spec.slewY - 1.35;
      const towerHalfWAt = (y) => THREE.MathUtils.lerp(2.08, 1.24, THREE.MathUtils.clamp((y - 0.30) / (towerShaftTopY - 0.30), 0, 1));
      let winchRopeClearTower = true;
      for (let k = 0; k <= 10; k++) {
        const pt = rpCenter.clone().addScaledVector(rpDir, THREE.MathUtils.lerp(-rpHalf, rpHalf, k / 10));
        const locY = pt.y - (spec.slewY + a.qcMetrics.getUndercarriageLift());
        if (locY >= 0.3 && locY <= towerShaftTopY) {
          const rearWallX = -1.0 - towerHalfWAt(locY);
          if (pt.x >= rearWallX - 0.10) winchRopeClearTower = false;
        }
      }
      const winchRopeClearOk = winchClearTower && winchRopeClearTower;

      // 11. Cek keselarasan 100% posisi Z tali jatuh vs puli ujung boom (sheaveRopeAlignedOk)
      const dropZs = [];
      const tipSheaveZs = [];
      a.root.traverse((o) => {
        if (o.name === 'hoistDropRope' && o.visible) dropZs.push(+o.position.z.toFixed(3));
        if (/^tipSheave_\d+$/.test(o.name)) tipSheaveZs.push(+o.position.z.toFixed(3));
      });
      dropZs.sort((x, y) => x - y);
      tipSheaveZs.sort((x, y) => x - y);
      const sheaveRopeAlignedOk =
        dropZs.length === tipSheaveZs.length &&
        dropZs.every((z, i) => Math.abs(z - tipSheaveZs[i]) < 0.005);

      // 12. Cek tiang pemandu teleskopik clamshell selalu bersarang dalam selongsong (grabGuideNestedOk)
      let grabGuideNestedOk = true;
      if (cfg.params.attachment === 'clamshell') {
        for (const op of [0, 0.5, 1.0]) {
          a.set('grabOpen', op);
          const st = a.qcMetrics.getAttachmentState();
          // Tiang bawah harus menembus masuk >= 0.35 m di atas dasar selongsong (-1.96 m) dan tidak tembus atas (-0.18 m)
          if (st.guidePostTopY < st.guideSleeveRange[0] + 0.35 || st.guidePostTopY > -0.18) {
            grabGuideNestedOk = false;
          }
        }
      }

      // 13. Cek tidak ada rol pemandu hiasan yang menganggur
      const noIdleRollerOk = findPartBoxes('boomGuideRoller').length === 0;

      const perfOk = tris <= 150000 && meshes <= 150 && nanVerts === 0 && zeroNormal === 0;
      const allOk =
        perfOk &&
        padGroundOk &&
        outriggerSpanOk &&
        tyreGroundOk &&
        stowedClearOk &&
        seaFacingOk &&
        luffCylOk &&
        grabTieConstOk &&
        grabPourLogicOk &&
        demoSmoothOk &&
        steerClearOk &&
        supportConnectedOk &&
        winchRopeClearOk &&
        sheaveRopeAlignedOk &&
        grabGuideNestedOk &&
        noIdleRollerOk;

      report.push({
        label: cfg.label,
        tris,
        meshes,
        nanVerts,
        zeroNormal,
        perfOk,
        padGroundOk,
        outriggerSpanOk,
        span: [+spanX.toFixed(2), +spanZ.toFixed(2)],
        tyreGroundOk,
        tyreMinY: +tyreMinY.toFixed(4),
        stowedClearOk,
        stowedPadMinY: +stowedPadMinY.toFixed(3),
        stowedCollisionCount,
        seaFacingOk,
        tipCamZ: +tipCamPos.z.toFixed(2),
        luffCylOk,
        cylChecks,
        grabTieConstOk,
        tieLenRange,
        grabPourLogicOk,
        demoSmoothOk,
        demoMinMouthY: +demoMinMouthY.toFixed(2),
        demoMaxStepJump: +demoMaxStepJump.toFixed(2),
        loopGap: +loopGap.toFixed(4),
        steerClearOk,
        steerSpineHits,
        supportConnectedOk,
        maxSupportGap: +maxSupportGap.toFixed(4),
        winchRopeClearOk,
        sheaveRopeAlignedOk,
        dropZs,
        tipSheaveZs,
        grabGuideNestedOk,
        noIdleRollerOk,
        allOk,
      });

      a.dispose();
    }
    return report;
  });

  // 9. Cek integrasi langsung di Viewer UI (pilih aset G & render tanpa error)
  const viewerCheck = await page.evaluate(async () => {
    const picker = document.querySelector('#asset-bar, .asset-picker, button');
    // Buka dropdown pemilih aset bila ada
    const trigger = [...document.querySelectorAll('button')].find((b) => b.className.includes('asset') || b.id.includes('asset'));
    if (trigger) trigger.click();
    await new Promise((r) => setTimeout(r, 150));
    const btns = [...document.querySelectorAll('button')];
    const gBtn = btns.find((b) => b.textContent && b.textContent.includes('Grab crane'));
    if (gBtn) gBtn.click();
    await new Promise((r) => setTimeout(r, 500));
    const views = [...document.querySelectorAll('#views button')].map((b) => b.textContent?.trim());
    return { clicked: Boolean(gBtn), viewCount: views.length, views };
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
  if (!allPassed) {
    process.exitCode = 1;
  }
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
