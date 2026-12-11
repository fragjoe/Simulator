// Skrip QC Playwright + forensik 3D aset PB Kapal Pandu (Pilot Boat, REF-036).
// Pemakaian: node tools/qc/qc-pilot-boat.mjs [port]
// Menguji:
// 1. Semua 3 preset + mode showSea:false, 0 console/page/HTTP error, 0 NaN/zeroNormal, deterministik.
// 2. Anggaran kelas Sedang (<= 60.000 tris, <= 90 mesh) & 0 Major faceting & semua file <= 450 baris.
// 3. Semua 6 joint (rudderAngle, propSpin, radarSpin, searchlightPan, cabinDoor, pilotLights) + tide.
// 4. Semua 5 socket (pilotBoardingPort, pilotBoardingStbd, hullFenderPort, bowMooring, sternMooring).
// 5. demo(t) loop mulus (t=0 ≈ t=1) & selisih Box3 cepat vs presisi <= 0.02 m.
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const PORT = Number(process.argv[2] || 5198);
const URL = `http://127.0.0.1:${PORT}/`;
const BOX3_TOL = 0.02;

async function waitForUrl(url, timeoutMs = 20000) {
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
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

function checkDeterminismSource() {
  const dir = 'src/assets/kapal/pilot-boat';
  const issues = [];
  for (const fn of fs.readdirSync(dir)) {
    if (!fn.endsWith('.js')) continue;
    const text = fs.readFileSync(path.join(dir, fn), 'utf8');
    if (/\bMath\.random\s*\(/.test(text)) issues.push(`${fn}: Math.random()`);
    if (/\bDate\.now\s*\(/.test(text)) issues.push(`${fn}: Date.now()`);
    const lines = text.split('\n').length;
    if (lines > 450) issues.push(`${fn}: ${lines} baris > 450`);
  }
  return issues;
}

async function run() {
  const srcIssues = checkDeterminismSource();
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

    const report = await page.evaluate(async ({ box3Tol }) => {
      const THREE = await import('three');
      const { arcInfo, mergeSettings } = await import('/src/core/helpers.js');
      const { hullForm } = await import('/src/assets/kapal/pilot-boat/hull-form.js');
      const { deckSurfaceY } = await import('/src/assets/kapal/pilot-boat/deck.js');
      const def = (await import('/src/assets/kapal/pilot-boat/index.js')).default;
      const defaults = Object.fromEntries(Object.entries(def.params).map(([k, v]) => [k, v.value]));

      const requiredJoints = ['rudderAngle', 'propSpin', 'radarSpin', 'searchlightPan', 'cabinDoor', 'pilotLights'];
      const requiredSockets = [
        ['pilotBoardingPort', 'boarding_contact'],
        ['pilotBoardingStbd', 'boarding_contact'],
        ['hullFenderPort', 'hull_fender'],
        ['bowMooring', 'mooring_line'],
        ['sternMooring', 'mooring_line'],
      ];

      const statsOf = (root) => {
        let tris = 0, meshes = 0, nan = 0, zeroN = 0, majorFacet = 0;
        root.traverse((o) => {
          if (!o.isMesh || !o.geometry) return;
          if (o.name === 'seaWater' || o.name === 'seaBed') return;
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
          const checkArc = (a) => {
            if (a && a.stepDeg > 20 && a.chord > 0.08) majorFacet++;
          };
          if (o.userData.mergedParts) {
            for (const p of o.userData.mergedParts) checkArc(p.arc);
          } else {
            const ws = new THREE.Vector3();
            o.matrixWorld.decompose(new THREE.Vector3(), new THREE.Quaternion(), ws);
            checkArc(arcInfo(g, Math.max(Math.abs(ws.x), Math.abs(ws.y), Math.abs(ws.z))));
          }
        });
        return { tris: Math.round(tris), meshes, nan, zeroN, majorFacet };
      };

      const hashGeo = (root) => {
        let h = 0;
        root.traverse((o) => {
          if (!o.isMesh) return;
          const p = o.geometry.attributes.position;
          for (let i = 0; i < p.count; i += 13) {
            h = (h * 31 + Math.round(p.getX(i) * 1000) + Math.round(p.getY(i) * 1000) * 3 + Math.round(p.getZ(i) * 1000) * 7) % 1000000007;
          }
        });
        return h;
      };

      const measureBox3Gap = (root) => {
        root.updateMatrixWorld(true);
        const fast = new THREE.Box3().setFromObject(root);
        const exact = new THREE.Box3().setFromObject(root, true);
        return +(exact.min.y - fast.min.y).toFixed(4);
      };

      // Verifikasi matematis: 0 inverted normals, UV PILOT kiri→kanan & tegak, 0 gap kaca kabin, 0 overhang boardingPlate
      const checkForensicGeometry = (params) => {
        const issues = [];
        mergeSettings.enabled = false;
        const raw = def.create(params);
        mergeSettings.enabled = true;
        raw.root.updateMatrixWorld(true);
        const F = hullForm(raw.spec);
        const bodyY = -raw.spec.draft;

        const checkNormalAlignment = (mesh, label) => {
          const g = mesh.geometry;
          const pos = g.attributes.position;
          const nor = g.attributes.normal;
          if (!pos || !nor) return;
          const idx = g.index;
          const triCount = idx ? idx.count / 3 : pos.count / 3;
          const va = new THREE.Vector3(), vb = new THREE.Vector3(), vc = new THREE.Vector3();
          const e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), fn = new THREE.Vector3(), vn = new THREE.Vector3();
          let inv = 0;
          for (let t = 0; t < triCount; t++) {
            const ia = idx ? idx.getX(t * 3) : t * 3;
            const ib = idx ? idx.getX(t * 3 + 1) : t * 3 + 1;
            const ic = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;
            va.fromBufferAttribute(pos, ia);
            vb.fromBufferAttribute(pos, ib);
            vc.fromBufferAttribute(pos, ic);
            e1.subVectors(vb, va);
            e2.subVectors(vc, va);
            fn.crossVectors(e1, e2);
            if (fn.lengthSq() < 1e-12) continue;
            fn.normalize();
            vn.set(
              nor.getX(ia) + nor.getX(ib) + nor.getX(ic),
              nor.getY(ia) + nor.getY(ib) + nor.getY(ic),
              nor.getZ(ia) + nor.getZ(ib) + nor.getZ(ic),
            ).normalize();
            if (fn.dot(vn) < 0) inv++;
          }
          if (inv > 0) issues.push(`${label}: ${inv} normal terbalik`);
        };

        const checkPilotSignUV = (name, expectedSignZ) => {
          const m = raw.root.getObjectByName(name);
          if (!m) { issues.push(`sign hilang: ${name}`); return; }
          checkNormalAlignment(m, name);
          const g = m.geometry;
          const pos = g.attributes.position, uv = g.attributes.uv, idx = g.index;
          const triCount = idx ? idx.count / 3 : pos.count / 3;
          const up = new THREE.Vector3(0, 1, 0);
          let bad = 0;
          for (let t = 0; t < triCount; t++) {
            const ia = idx ? idx.getX(t * 3) : t * 3;
            const ib = idx ? idx.getX(t * 3 + 1) : t * 3 + 1;
            const ic = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;
            const p0 = new THREE.Vector3().fromBufferAttribute(pos, ia);
            const p1 = new THREE.Vector3().fromBufferAttribute(pos, ib);
            const p2 = new THREE.Vector3().fromBufferAttribute(pos, ic);
            const du1 = uv.getX(ib) - uv.getX(ia), dv1 = uv.getY(ib) - uv.getY(ia);
            const du2 = uv.getX(ic) - uv.getX(ia), dv2 = uv.getY(ic) - uv.getY(ia);
            const det = du1 * dv2 - du2 * dv1;
            if (Math.abs(det) < 1e-10) continue;
            const e1 = p1.clone().sub(p0), e2 = p2.clone().sub(p0);
            const dPdu = e1.clone().multiplyScalar(dv2).sub(e2.clone().multiplyScalar(dv1)).divideScalar(det).normalize();
            const dPdv = e2.clone().multiplyScalar(du1).sub(e1.clone().multiplyScalar(du2)).divideScalar(det).normalize();
            const N = e1.clone().cross(e2).normalize();
            const viewRight = up.clone().cross(N).normalize();
            const handed = dPdu.clone().cross(dPdv).dot(N);
            if (N.z * expectedSignZ < 0.5 || dPdv.dot(up) < 0.5 || dPdu.dot(viewRight) < 0.5 || handed < 0.5) bad++;
          }
          if (bad > 0) issues.push(`${name}: ${bad} tri UV/normal terbalik`);
        };

        for (const hn of ['hullBottom', 'hullBootTop', 'hullTopsides', 'mainDeck', 'perimeterFender']) {
          const m = raw.root.getObjectByName(hn);
          if (m) checkNormalAlignment(m, hn);
        }
        checkPilotSignUV('pilotSignPort', -1);
        checkPilotSignUV('pilotSignStbd', +1);

        // Cek boardingPlate: normal keluar, tidak menggantung, dan 100% di dalam batas zDeck(u)
        const plates = [];
        raw.root.traverse((o) => { if (o.isMesh && o.name === 'boardingPlate') plates.push(o); });
        if (plates.length !== 2) issues.push(`boardingPlate count=${plates.length} != 2`);
        for (let pi = 0; pi < plates.length; pi++) {
          const pl = plates[pi];
          checkNormalAlignment(pl, `boardingPlate#${pi + 1}`);
          const pos = pl.geometry.attributes.position;
          let overhang = 0, floating = 0, vol6 = 0;
          const v0 = new THREE.Vector3(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), cr = new THREE.Vector3();
          for (let i = 0; i < pos.count; i += 3) {
            v0.fromBufferAttribute(pos, i);
            v1.fromBufferAttribute(pos, i + 1);
            v2.fromBufferAttribute(pos, i + 2);
            vol6 += v0.dot(cr.crossVectors(v1, v2));
          }
          if (vol6 <= 0) issues.push(`boardingPlate#${pi + 1}: signedVolume=${vol6.toFixed(4)} <= 0 (terbalik)`);
          for (let i = 0; i < pos.count; i++) {
            const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
            const u = F.uAtX(x);
            if (Math.abs(z) > F.zDeck(u) - 0.05) overhang++;
            if (y > deckSurfaceY(F, x, z) + 0.05) floating++;
          }
          if (overhang > 0) issues.push(`boardingPlate#${pi + 1}: ${overhang} vtx keluar bibir dek`);
          if (floating > 0) issues.push(`boardingPlate#${pi + 1}: ${floating} vtx melayang`);
        }

        // Cek 0 gap kaca depan & kaca samping rumah kemudi
        const boxOf = (o) => new THREE.Box3().setFromObject(o, true);
        const fGlass = raw.root.getObjectByName('wheelhouseFrontGlass');
        const fHdr = raw.root.getObjectByName('wheelhouseFrontHeader');
        const roof = raw.root.getObjectByName('wheelhouseRoof');
        const fLow = raw.root.getObjectByName('wheelhouseFrontLower');
        if (!fGlass || !fHdr || !roof || !fLow) {
          issues.push('komponen kaca/header depan hilang');
        } else {
          const bG = boxOf(fGlass), bH = boxOf(fHdr), bR = boxOf(roof), bL = boxOf(fLow);
          if (bH.min.y - bG.max.y > 0.002) issues.push(`gap atas wheelhouseFrontGlass=${(bH.min.y - bG.max.y).toFixed(4)}m`);
          if (bR.min.y - bH.max.y > 0.002) issues.push(`gap header depan ke atap=${(bR.min.y - bH.max.y).toFixed(4)}m`);
          if (bG.min.y - bL.max.y > 0.002) issues.push(`gap bawah wheelhouseFrontGlass=${(bG.min.y - bL.max.y).toFixed(4)}m`);
        }

        const sideGlasses = [], aftSideWalls = [], sideHdrs = [], sideLows = [];
        raw.root.traverse((o) => {
          if (!o.isMesh) return;
          if (o.name === 'wheelhouseSideGlass') sideGlasses.push(boxOf(o));
          if (o.name === 'wheelhouseAftSideWall') aftSideWalls.push(boxOf(o));
          if (o.name === 'wheelhouseHeader') sideHdrs.push(boxOf(o));
          if (o.name === 'wheelhouseLowerWall') sideLows.push(boxOf(o));
        });
        if (sideGlasses.length !== 2 || aftSideWalls.length !== 2) {
          issues.push(`wheelhouseSideGlass=${sideGlasses.length} aftSideWall=${aftSideWalls.length}`);
        } else {
          const bFG = boxOf(fGlass);
          for (let i = 0; i < 2; i++) {
            const sg = sideGlasses[i], aw = aftSideWalls[i], sh = sideHdrs[i], sl = sideLows[i];
            if (sg.min.x - aw.max.x > 0.002) issues.push(`gap belakang sideGlass#${i + 1}=${(sg.min.x - aw.max.x).toFixed(4)}m`);
            if (bFG.max.x - sg.max.x > 0.04) issues.push(`gap depan sideGlass#${i + 1}=${(bFG.max.x - sg.max.x).toFixed(4)}m`);
            if (sh.min.y - sg.max.y > 0.002) issues.push(`gap atas sideGlass#${i + 1}=${(sh.min.y - sg.max.y).toFixed(4)}m`);
            if (sg.min.y - sl.max.y > 0.002) issues.push(`gap bawah sideGlass#${i + 1}=${(sg.min.y - sl.max.y).toFixed(4)}m`);
          }
        }
        void bodyY;
        raw.dispose();
        return issues;
      };

      const configs = [
        ...Object.entries(def.presets).map(([label, p]) => ({ label, params: { ...defaults, ...p } })),
        { label: 'Standar 15 m (showSea: false)', params: { ...defaults, showSea: false } },
      ];

      const rows = [];
      for (const cfg of configs) {
        const a = def.create(cfg.params);
        const a2 = def.create(cfg.params);
        a.root.updateMatrixWorld(true);
        a2.root.updateMatrixWorld(true);
        const st = statsOf(a.root);
        const issues = [];

        if (hashGeo(a.root) !== hashGeo(a2.root)) issues.push('tidak deterministik');
        if (st.nan) issues.push(`NaN=${st.nan}`);
        if (st.zeroN) issues.push(`zeroNormal=${st.zeroN}`);
        if (st.tris > 60000) issues.push(`tris ${st.tris} > 60000`);
        if (st.meshes > 90) issues.push(`meshes ${st.meshes} > 90`);
        if (st.majorFacet > 0) issues.push(`majorFacet=${st.majorFacet}`);

        if (cfg.params.showSea === false) {
          if (a.root.getObjectByName('seaWater')) issues.push('showSea:false masih memunculkan seaWater');
          const exactBox = new THREE.Box3().setFromObject(a.root, true);
          if (Math.abs(exactBox.min.y + a.spec.draft) > 0.08) {
            issues.push(`lunas minY=${exactBox.min.y.toFixed(3)} != -draft (-${a.spec.draft})`);
          }
        } else {
          if (!a.root.getObjectByName('seaWater')) issues.push('showSea:true tanpa seaWater');
          if (!a.joints.tide) issues.push('showSea:true tanpa joint tide');
        }

        // Cek semua joint wajib
        for (const jn of requiredJoints) {
          if (!a.joints[jn]) issues.push(`joint hilang: ${jn}`);
        }

        // Uji aktuasi tiap joint
        const rudPort = a.root.getObjectByName('rudderPort');
        const rudStbd = a.root.getObjectByName('rudderStbd');
        a.set('rudderAngle', 35);
        if (Math.abs(rudPort.rotation.y - (35 * Math.PI) / 180) > 1e-3 || Math.abs(rudStbd.rotation.y - (35 * Math.PI) / 180) > 1e-3) {
          issues.push('rudderAngle tidak memutar kedua kemudi 35°');
        }
        a.set('rudderAngle', -35);
        a.set('rudderAngle', 0);

        const propPort = a.root.getObjectByName('propellerPort');
        const propStbd = a.root.getObjectByName('propellerStbd');
        a.set('propSpin', 0.25);
        if (Math.abs(propPort.rotation.x + Math.PI / 2) > 1e-3 || Math.abs(propStbd.rotation.x - Math.PI / 2) > 1e-3) {
          issues.push('propSpin tidak memutar propeler berlawanan arah');
        }
        a.set('propSpin', 0);

        const radar = a.root.getObjectByName('radarScanner');
        a.set('radarSpin', 0.5);
        if (Math.abs(radar.rotation.y - Math.PI) > 1e-3) issues.push('radarSpin tidak memutar 180°');
        a.set('radarSpin', 0);

        const searchlight = a.root.getObjectByName('searchlightPivot');
        a.set('searchlightPan', 90);
        if (Math.abs(searchlight.rotation.y - Math.PI / 2) > 1e-3) issues.push('searchlightPan tidak memutar 90°');
        a.set('searchlightPan', 0);

        const door = a.root.getObjectByName('cabinDoorPivot');
        a.set('cabinDoor', 100);
        if (Math.abs(door.rotation.y - (100 * Math.PI) / 180) > 1e-3) issues.push('cabinDoor tidak membuka 100°');
        a.set('cabinDoor', 0);

        a.set('pilotLights', 0);
        a.set('pilotLights', 1);

        // Cek semua socket wajib
        for (const [sn, stype] of requiredSockets) {
          const sk = a.sockets[sn];
          if (!sk) issues.push(`socket hilang: ${sn}`);
          else if (sk.userData.socketType !== stype) issues.push(`socket ${sn} tipe=${sk.userData.socketType} != ${stype}`);
        }

        // Cek Box3 cepat vs presisi (statis + demo t=0..1) & seamless loop
        let maxBox3Gap = measureBox3Gap(a.root);
        a.demo(0);
        const startRud = rudPort.rotation.y;
        const startDoor = door.rotation.y;
        const startLight = searchlight.rotation.y;
        for (let i = 0; i <= 10; i++) {
          a.demo(i / 10);
          const gap = measureBox3Gap(a.root);
          if (gap > maxBox3Gap) maxBox3Gap = gap;
        }
        if (
          Math.abs(rudPort.rotation.y - startRud) > 0.02 ||
          Math.abs(door.rotation.y - startDoor) > 0.02 ||
          Math.abs(searchlight.rotation.y - startLight) > 0.02
        ) {
          issues.push('demo(t) loop tidak mulus (t=0 != t=1)');
        }
        if (maxBox3Gap > box3Tol) issues.push(`maxBox3Gap=${maxBox3Gap} > ${box3Tol}`);
        issues.push(...checkForensicGeometry(cfg.params));

        rows.push({
          label: cfg.label,
          tris: st.tris,
          meshes: st.meshes,
          majorFacet: st.majorFacet,
          maxBox3Gap,
          issues,
        });
        a.dispose();
        a2.dispose();
      }
      return { id: def.id, code: def.code, label: def.label, rows };
    }, { box3Tol: BOX3_TOL });

    let fail = 0;
    console.log(`=== QC ${report.code} (${report.id} — ${report.label}) ===`);
    if (srcIssues.length) {
      fail++;
      console.log(`GAGAL determinisme/batas baris: ${srcIssues.join(', ')}`);
    }
    for (const r of report.rows) {
      const ok = r.issues.length === 0;
      if (!ok) fail++;
      console.log(
        `${ok ? 'LULUS' : 'GAGAL'}  ${r.label.padEnd(40)} tris=${String(r.tris).padStart(6)}  mesh=${String(r.meshes).padStart(3)}  facet=${r.majorFacet}  box3Gap=${r.maxBox3Gap.toFixed(4)}m` +
        (ok ? '' : `  [${r.issues.join('; ')}]`)
      );
    }
    for (const e of errors) console.log(`ERROR halaman: ${e}`);
    console.log(`\nRingkasan: ${report.rows.length - fail}/${report.rows.length} konfigurasi lulus, ${errors.length} error halaman.`);
    process.exitCode = fail || errors.length ? 1 : 0;
  } finally {
    if (browser) await browser.close();
    srv.kill();
  }
}

run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
