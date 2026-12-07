// Skrip QC penuh berbasis Playwright (tanpa screenshot) — mencakup:
// 1. Uji UI viewer nyata: klik aset, ganti 4 Preset, klik 12 sudut kamera, raycast klik 3D (#pick),
//    sakelar Pivot & Socket, serta mode Galeri — dengan 0 console error / 0 pageerror.
// 2. Audit geometri & anti-tembus mendalam (pairwise) pada semua 4 Preset + Statis + EH 6 ber-kabin:
//    - min.y = 0, winding 0 error, koridor kolong truk 0 segitiga, Flex-Flap 0 tembus dinding (55°),
//    - roda ban/rel 0 tembus bogie, filter baghouse 0 masuk walkway platform,
//    - katup clamshell 0 tembus belalai (0°/22,5°/45°), kabel winch 0 melayang & 0 tembus bellows,
//    - tangga tingkat 2 0 tembus lantai platform & bukaan pintu pagar terbuka bersih,
//    - kabin 0 tumpang tindih tangga & 0 overhang kolom portal di EH 6 / EH 7.5 / EH 9,
//    - anggaran performa R-PERF-01 (≤ 50.000 segitiga & ≤ 100 mesh).
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import fs from 'node:fs';

const PORT = Number(process.argv[2] || 5182);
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
        args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl'],
      });
    } catch { /* coba channel berikutnya */ }
  }
  throw new Error('Tidak dapat meluncurkan browser Playwright (Chrome/Edge/Chromium).');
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

    // --- A. Uji Interaksi UI Viewer untuk Eco-Hopper ---
    await page.locator('#list button', { hasText: 'Eco-hopper anti-debu' }).click();
    await page.waitForTimeout(350);

    const infoText = (await page.locator('#info').innerText()).trim();

    const viewButtons = page.locator('#views button');
    const viewCount = await viewButtons.count();
    for (let i = 0; i < viewCount; i++) {
      await viewButtons.nth(i).click();
      await page.waitForTimeout(90);
    }

    await page.mouse.click(640, 400);
    await page.waitForTimeout(200);
    const pickVisible = await page.locator('#pick').isVisible();
    const pickText = pickVisible ? (await page.locator('#pick').innerText()).trim() : null;

    const presetSelect = page.locator('.lil-gui select').first();
    const presetOptions = await presetSelect.locator('option').allTextContents();
    const presetChecks = [];
    for (const opt of presetOptions) {
      if (opt === 'Kustom') continue;
      await presetSelect.selectOption(opt);
      await page.waitForTimeout(180);
      presetChecks.push(opt);
    }

    const pivotBox = page.locator('.lil-gui .controller', { hasText: 'pivot' }).locator('input[type="checkbox"]');
    const socketBox = page.locator('.lil-gui .controller', { hasText: 'socket' }).locator('input[type="checkbox"]');
    if ((await pivotBox.count()) > 0) await pivotBox.check();
    if ((await socketBox.count()) > 0) await socketBox.check();
    await page.waitForTimeout(120);

    await page.locator('#list button', { hasText: 'Galeri' }).click();
    await page.waitForTimeout(300);
    const galleryOk = (await page.locator('#info').innerText()).trim().length > 0;

    // --- B. Audit Geometri & Anti-Tembus Mendalam (Pairwise) ---
    const audit = await page.evaluate(async () => {
      const THREE = await import('three');
      const def = (await import('/src/assets/alat/eco-hopper/index.js')).default;

      function statsOf(root) {
        let tris = 0;
        let meshes = 0;
        root.traverse((o) => {
          if (o.isMesh) {
            meshes++;
            const g = o.geometry;
            const c = o.isInstancedMesh ? o.count : 1;
            const t = g.index ? g.index.count / 3 : (g.attributes.position?.count || 0) / 3;
            tris += t * c;
          }
        });
        return { tris: Math.round(tris), meshes };
      }

      function forEachTri(obj, cb) {
        obj.updateMatrixWorld(true);
        const vA = new THREE.Vector3(), vB = new THREE.Vector3(), vC = new THREE.Vector3();
        const instM = new THREE.Matrix4(), worldM = new THREE.Matrix4();
        obj.traverse((o) => {
          if (!o.isMesh) return;
          const pos = o.geometry.attributes.position;
          const idx = o.geometry.index;
          const count = o.isInstancedMesh ? o.count : 1;
          for (let c = 0; c < count; c++) {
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
              cb(vA, vB, vC, o);
            }
          }
        });
      }

      function checkFrustumWinding(root) {
        const bad = [];
        const e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), n = new THREE.Vector3(), ctr = new THREE.Vector3();
        forEachTri(root, (a, b, c, o) => {
          const isOuter = /^(hopperCone|flexSection|topShroud)Outer$/.test(o.name);
          const isInner = /^(hopperCone|flexSection|topShroud)Inner$/.test(o.name);
          if (!isOuter && !isInner) return;
          e1.subVectors(b, a);
          e2.subVectors(c, a);
          n.crossVectors(e1, e2).normalize();
          if (Math.abs(n.y) > 0.95) return;
          ctr.copy(a).add(b).add(c).multiplyScalar(1 / 3);
          const dot = n.x * ctr.x + n.z * ctr.z;
          if ((isOuter && dot <= 0) || (isInner && dot >= 0)) bad.push(o.name);
        });
        return bad.length;
      }

      function checkTruckLane(root, halfSpan) {
        const laneBox = new THREE.Box3(
          new THREE.Vector3(-halfSpan, 0.05, -2.4),
          new THREE.Vector3(halfSpan, 4.46, 2.4)
        );
        const tri = new THREE.Triangle();
        let hits = 0;
        forEachTri(root, (a, b, c) => {
          tri.set(a, b, c);
          if (laneBox.intersectsTriangle(tri)) hits++;
        });
        return hits;
      }

      const cases = [
        ...Object.entries(def.presets).map(([name, params]) => ({ name, params })),
        { name: 'Statis EH 7.5 (Truk)', params: { sizeClass: 'EH 7.5', mobility: 'static', dischargeMode: 'truck', color: 'Biru', operatorCabin: true } },
        { name: 'EH 6 + Kabin', params: { sizeClass: 'EH 6', mobility: 'tyre', dischargeMode: 'truck', color: 'Kuning', operatorCabin: true } },
      ];

      const results = [];
      for (const c of cases) {
        const asset = def.create(c.params);
        asset.root.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(asset.root);
        const st = statsOf(asset.root);
        const mouthW = ({ 'EH 6': 6, 'EH 7.5': 7.5, 'EH 9': 9 })[c.params.sizeClass];
        const halfSpan = (mouthW + 0.5) / 2;
        const innerFilter = mouthW / 2 + 0.88 + 0.06;
        const outerFilter = innerFilter + 0.95;
        const yConeTop = 6.45 + ((mouthW - 1.0) / 2) * Math.tan((50 * Math.PI) / 180);
        const stairEntryX = halfSpan - 0.55;

        // 1. Cek roda vs bogie (minY bogie > maxY roda!)
        let wheelVsBogieOk = true;
        if (c.params.mobility !== 'static') {
          const beamName = c.params.mobility === 'tyre' ? 'bogieBeam' : 'railBogieBeam';
          const wheelPrefix = c.params.mobility === 'tyre' ? 'tyreWheel_1' : 'railWheel_1';
          const beamObj = asset.root.getObjectByName(beamName);
          const wheelObj = asset.root.getObjectByName(wheelPrefix);
          if (beamObj && wheelObj) {
            const wb = new THREE.Box3().setFromObject(wheelObj);
            const bb = new THREE.Box3().setFromObject(beamObj);
            // Cek garpu/balok: puncak roda harus di bawah dasar balok bogie utama
            // Karena beamObj bisa berisi garpu samping yang di-merge jika se-material, cek langsung centroid segitiga bogie yang berada di dalam kotak ban
            const wbShrunk = wb.clone().expandByScalar(-0.02);
            let bogieTrisInWheel = 0;
            const ctr = new THREE.Vector3();
            forEachTri(asset.root.getObjectByName('undercarriage'), (a, b, cPt, o) => {
              if (o.parent?.name?.includes('Wheel_')) return;
              ctr.copy(a).add(b).add(cPt).multiplyScalar(1 / 3);
              // Abaikan batang poros tipis di tengah hub (radius <= 0,07 dari pusat roda)
              const distToAxle = Math.hypot(ctr.x - (wb.min.x + wb.max.x) / 2, ctr.y - (wb.min.y + wb.max.y) / 2);
              if (distToAxle < 0.08) return;
              if (wbShrunk.containsPoint(ctr)) bogieTrisInWheel++;
            });
            if (bogieTrisInWheel > 0) wheelVsBogieOk = false;
          }
        }

        // 2. Cek filter baghouse tidak masuk ruang walkway platform (radial >= innerFilter)
        let baghouseTrisInWalkway = 0;
        const bagObj = asset.root.getObjectByName('baghouseFilter');
        const ctr = new THREE.Vector3();
        if (bagObj) {
          forEachTri(bagObj, (a, b, cPt) => {
            ctr.copy(a).add(b).add(cPt).multiplyScalar(1 / 3);
            if (Math.max(Math.abs(ctr.x), Math.abs(ctr.z)) >= innerFilter - 0.005) baghouseTrisInWalkway++;
          });
        }

        // 3. Cek katup clamshell vs belalai teleskopik pada 0°, 22,5°, 45°
        let clamshellOverlap = 0;
        if (c.params.dischargeMode === 'truck') {
          const jawSea = asset.root.getObjectByName('clamshellPivot_sea');
          const spoutObj = asset.root.getObjectByName('telescopicSpout');
          for (const deg of [0, 22.5, 45]) {
            asset.set('dischargeGate', deg);
            asset.root.updateMatrixWorld(true);
            const jb = new THREE.Box3().setFromObject(jawSea);
            const sb = new THREE.Box3().setFromObject(spoutObj);
            if (jb.min.y < sb.max.y - 0.005) {
              // Pastikan bukan kabel vertikal (kabel di x=±0,62 di luar jaw, jadi cek hanya segmen bellows)
              asset.root.traverse((o) => {
                if (o.name === 'spoutBellowsSegment') {
                  const bb = new THREE.Box3().setFromObject(o);
                  if (jb.min.y < bb.max.y + 0.001) clamshellOverlap++;
                }
              });
            }
          }
          asset.set('dischargeGate', 0);
        }

        // 4. Cek kabel winch sejajar dengan puli (x = ±0,62) dan di luar bellows
        let cableAlignedOk = true;
        if (c.params.dischargeMode === 'truck') {
          let cableX = null, bellowsMaxX = 0;
          asset.root.traverse((o) => {
            if (o.name === 'spoutCable' && o.position.x > 0) cableX = o.position.x;
            if (o.name === 'spoutBellowsSegment') {
              const bb = new THREE.Box3().setFromObject(o);
              bellowsMaxX = Math.max(bellowsMaxX, bb.max.x);
            }
          });
          cableAlignedOk = cableX !== null && Math.abs(cableX - 0.62) < 0.01 && cableX > bellowsMaxX + 0.05;
        }

        // 5. Cek tangga tidak menembus lantai platform (dalam ketebalan pelat yConeTop - 0,085 .. +0,12) & bukaan pagar sisi -Z terbuka bersih
        let stairInPlatform = 0;
        const stairObj = asset.root.getObjectByName('accessStair');
        if (stairObj) {
          forEachTri(stairObj, (a, b, cPt) => {
            ctr.copy(a).add(b).add(cPt).multiplyScalar(1 / 3);
            if (ctr.y > yConeTop - 0.085 && ctr.y < yConeTop + 0.12 && ctr.z > -outerFilter + 0.03) stairInPlatform++;
          });
        }
        // Cek bukaan pintu pagar di sisi -Z: 0 segitiga pagar berada di x ∈ [stairEntryX - 0,45 .. +0,45] pada z <= -outerFilter + 0,15
        let railBlockingDoor = 0;
        const platObj = asset.root.getObjectByName('servicePlatform');
        if (platObj) {
          forEachTri(platObj, (a, b, cPt, o) => {
            if (o.name === 'platformDeck' || o.name === 'platformBracket') return;
            ctr.copy(a).add(b).add(cPt).multiplyScalar(1 / 3);
            if (ctr.z < -outerFilter + 0.15 && ctr.y > yConeTop + 0.02 && Math.abs(ctr.x - stairEntryX) < 0.44) {
              railBlockingDoor++;
            }
          });
        }

        // 6. Cek Flex-Flap pada 55° & Kabin (0 tumpang tindih tangga, 0 overhang kolom)
        asset.set('flexFlap', 55);
        asset.root.updateMatrixWorld(true);
        let flexMinY = Infinity, flexMaxZ = 0;
        asset.root.traverse((o) => {
          if (o.name === 'flexFlapLeaf') {
            const lb = new THREE.Box3().setFromObject(o);
            flexMinY = Math.min(flexMinY, lb.min.y);
            flexMaxZ = Math.max(flexMaxZ, Math.abs(lb.min.z), Math.abs(lb.max.z));
          }
        });
        asset.set('flexFlap', 0);

        let cabinOk = true;
        const cabObj = asset.root.getObjectByName('operatorCabin');
        if (cabObj) {
          const cb = new THREE.Box3().setFromObject(cabObj);
          if (cb.min.x < -halfSpan - 0.12) cabinOk = false; // cek overhang kolom
          if (stairObj) {
            const sb = new THREE.Box3().setFromObject(stairObj);
            const ix = Math.min(cb.max.x, sb.max.x) - Math.max(cb.min.x, sb.min.x);
            const iy = Math.min(cb.max.y, sb.max.y) - Math.max(cb.min.y, sb.min.y);
            const iz = Math.min(cb.max.z, sb.max.z) - Math.max(cb.min.z, sb.min.z);
            if (ix > 0.02 && iy > 0.02 && iz > 0.02) cabinOk = false;
          }
        }

        // 7. Uji keterhubungan ujung penopang & pegangan (endpointSupportOk — R-MATE-01 anti-besi-menggantung!)
        // Cek jarak minimum dari setiap titik jangkar konsol kabin & bordes ke segitiga aktual portalFrame (harus <= 0,08 m)
        const portalObj = asset.root.getObjectByName('portalFrame');
        const minDistToObj = (pt, targetObj) => {
          let best = Infinity;
          const tri = new THREE.Triangle();
          const closest = new THREE.Vector3();
          forEachTri(targetObj, (a, b, cPt) => {
            tri.set(a, b, cPt);
            tri.closestPointToPoint(pt, closest);
            const d = closest.distanceTo(pt);
            if (d < best) best = d;
          });
          return best;
        };

        const braceSpan = halfSpan - 0.15;
        const yBraceAt = (x) => 1.50 + (1 - Math.min(1, Math.abs(x) / braceSpan)) * (5.30 - 1.50);
        const cabW = 1.95;
        const cabX = -halfSpan + cabW / 2 + 0.12;
        const midLeftX = cabX + cabW / 2 + 0.08;
        const midRightX = midLeftX + 1.24;

        const anchorPts = [
          // 2 titik kontak konsol bordes tengah pada muka luar portalBracing (z = -halfSpan - 0,09)
          new THREE.Vector3(midLeftX + 0.16, yBraceAt(midLeftX + 0.16), -halfSpan - 0.09),
          new THREE.Vector3(midRightX - 0.16, yBraceAt(midRightX - 0.16), -halfSpan - 0.09),
          // 2 titik kontak kantilever pendaratan atas pada muka luar portalRingBeam (z = -halfSpan - 0,22)
          new THREE.Vector3(stairEntryX - 0.38, yConeTop - 0.17, -halfSpan - 0.22),
          new THREE.Vector3(stairEntryX + 0.38, yConeTop - 0.17, -halfSpan - 0.22),
        ];
        if (c.params.operatorCabin) {
          // Titik kontak konsol kabin kiri (muka luar portalColumn, z = -halfSpan - 0,21) & kanan (muka luar portalBracing)
          anchorPts.push(
            new THREE.Vector3(-halfSpan, 5.43 - 1.25, -halfSpan - 0.21),
            new THREE.Vector3(cabX + (cabW / 2 - 0.20), yBraceAt(cabX + (cabW / 2 - 0.20)), -halfSpan - 0.09)
          );
        }
        let maxAnchorGap = 0;
        for (const pt of anchorPts) {
          maxAnchorGap = Math.max(maxAnchorGap, minDistToObj(pt, portalObj));
        }

        // Cek ujung pagar/pegangan bordes & tangga: pastikan setiap ujung terhubung ke tiang stairRailPost (<= 0,08 m)
        const postObj = asset.root.getObjectByName('stairRailPost');
        const zBotFlight = -outerFilter - 1.42;
        const zTopFlight = -outerFilter - 0.48;
        const railCheckPts = [
          new THREE.Vector3(stairEntryX, 0.05 + 1.05, zBotFlight - 0.42),
          new THREE.Vector3(stairEntryX, 0.05 + 1.05, zBotFlight + 0.42),
          new THREE.Vector3(midRightX, 5.45 + 1.05, zBotFlight - 0.42),
          new THREE.Vector3(midRightX, 5.45 + 1.05, zTopFlight + 0.42),
          new THREE.Vector3(midLeftX + 0.04, 5.45 + 1.05, zBotFlight - 0.42),
          new THREE.Vector3(stairEntryX - 0.52, yConeTop + 1.10, zTopFlight - 0.42),
          new THREE.Vector3(stairEntryX + 0.48, yConeTop + 1.10, -outerFilter - 0.92),
        ];
        let maxRailPostGap = 0;
        for (const pt of railCheckPts) {
          maxRailPostGap = Math.max(maxRailPostGap, minDistToObj(pt, postObj));
        }
        const endpointSupportOk = maxAnchorGap <= 0.08 && maxRailPostGap <= 0.08;

        // Cek siklus demo
        for (const t of [0, 0.12, 0.32, 0.52, 0.78, 0.95]) asset.demo(t);

        results.push({
          name: c.name,
          minY: +box.min.y.toFixed(4),
          maxY: +box.max.y.toFixed(3),
          tris: st.tris,
          meshes: st.meshes,
          budgetOk: st.tris <= 50000 && st.meshes <= 100,
          windingOk: checkFrustumWinding(asset.root) === 0,
          laneOk: c.params.dischargeMode === 'truck' ? checkTruckLane(asset.root, halfSpan) === 0 : true,
          wheelVsBogieOk,
          baghouseWalkwayOk: baghouseTrisInWalkway === 0,
          clamshellSpoutOk: clamshellOverlap === 0,
          cableAlignedOk,
          stairPlatformOk: stairInPlatform === 0 && railBlockingDoor === 0,
          flexClearOk: flexMinY > yConeTop && flexMaxZ < mouthW / 2 - 0.14,
          cabinOk,
          endpointSupportOk,
          maxAnchorGap: +maxAnchorGap.toFixed(3),
          maxRailPostGap: +maxRailPostGap.toFixed(3),
        });
        asset.dispose();
      }
      return results;
    });

    const detIssues = [
      'src/assets/alat/eco-hopper/index.js',
      'src/assets/alat/eco-hopper/undercarriage.js',
      'src/assets/alat/eco-hopper/mechanisms.js',
    ].filter((f) => {
      const s = fs.readFileSync(f, 'utf8');
      return s.includes('Math.random') || s.includes('Date.now');
    });

    const summary = {
      errors,
      detIssues,
      ui: {
        infoLine: infoText.split('\n')[0],
        viewCount,
        pickVisible,
        pickText,
        presetChecks,
        galleryOk,
      },
      audit,
    };
    console.log(JSON.stringify(summary, null, 2));

    const allOk =
      errors.length === 0 &&
      detIssues.length === 0 &&
      pickVisible &&
      galleryOk &&
      audit.every(
        (r) =>
          Math.abs(r.minY) < 1e-4 &&
          r.budgetOk &&
          r.windingOk &&
          r.laneOk &&
          r.wheelVsBogieOk &&
          r.baghouseWalkwayOk &&
          r.clamshellSpoutOk &&
          r.cableAlignedOk &&
          r.stairPlatformOk &&
          r.flexClearOk &&
          r.cabinOk &&
          r.endpointSupportOk
      );
    if (!allOk) process.exitCode = 1;
  } finally {
    if (browser) await browser.close();
    server.kill();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
