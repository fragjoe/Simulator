// Skrip QC Browser Orca aset FT Truk Flatbed & Palet Karung (flatbed-truck).
// Pemakaian: node tools/qc/qc-flatbed-truck.mjs [port]
// Menguji varian kerja serta 3 preset awal (Rigid 6×4 9,5 m, Semi-Trailer 40 ft, Rigid 4×2 7,5 m):
// 1. 0 error konsol/halaman/HTTP, 0 NaN/normal nol, deterministik (R-DET-01), <= 450 baris/file.
// 2. 0 faceting Major (R-SMOOTH-01), anggaran geometri sehat.
// 3. minY = 0 (±2 cm) dan Box3 cepat vs presisi <= 2 cm (statis, ekstrem, & sepanjang demo(t)).
// 4. Semua 5 joint (cargoLoad, sideRailFold, steerAngle, articulateYaw, wheelRoll) berfungsi mulus.
// 5. Semua 4 socket (wheelCenter, deckCenter, sideLoadLeft, sideLoadRight) lengkap & bertipe benar.
import { launchOrcaBrowser, isUrlReachable } from '../lib/orca-browser.mjs';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const PORT = Number(process.argv[2] || 5173);
const URL = `http://localhost:${PORT}/tools/qc/runner.html`;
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
  return await launchOrcaBrowser({ port: PORT });
}

function checkSourceRules() {
  const dir = 'src/assets/kendaraan/flatbed-truck';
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
    srv = spawn(process.platform === 'win32' ? 'python' : 'python3', ['-u', 'serve.py', String(PORT)], { stdio: ['ignore', 'pipe', 'pipe'] });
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
      const def = (await import('/src/assets/kendaraan/flatbed-truck/index.js')).default;
      const { freight, bulk } = await import('/src/assets/kendaraan/work-trucks/catalog.js');
      const bulkDef = (await import('/src/assets/kendaraan/bulk-truck/index.js')).default;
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

      for (const [label, pr] of Object.entries({...def.presets, ...Object.fromEntries(
        Object.entries(bulkDef.presets).filter(([,p])=>bulk[p.truckType]))})) {
        const work = freight[pr.preset] ?? bulk[pr.truckType];
        const factory = pr.truckType ? bulkDef : def;
        const params = { ...defaults, ...pr };
        const a = factory.create(params);
        const fails = [];

        if (def.id !== 'flatbedTruck') fails.push(`id ${def.id} ≠ flatbedTruck`);
        if (def.code !== 'FT') fails.push(`code ${def.code} ≠ FT`);

        a.root.updateMatrixWorld(true);
        const st = statsOf(a.root);
        if (st.nan) fails.push(`NaN=${st.nan}`);
        if (st.zeroN) fails.push(`zeroNormal=${st.zeroN}`);
        if (st.majorFacet) fails.push(`majorFaceting=${st.majorFacet}`);

        const a2 = factory.create(params);
        if (hashGeo(a.root) !== hashGeo(a2.root)) fails.push('geometri tidak deterministik');

        // Box3 & minY statis
        const m0 = measure(a.root);
        const size = m0.exact.getSize(new THREE.Vector3());
        if (Math.abs(m0.exact.min.y) > tol) fails.push(`minY statis ${m0.exact.min.y.toFixed(3)} ≠ 0`);
        if (m0.gap > tol) fails.push(`selisih Box3 statis ${m0.gap.toFixed(3)} > ${tol}`);

        // Socket wajib (4 buah)
        const needSockets = {
          wheelCenter: 'truck_lane',
          deckCenter: 'cargo_deck',
          sideLoadLeft: 'forklift_dock',
          sideLoadRight: 'forklift_dock',
        };
        for (const [sn, stype] of Object.entries(needSockets)) {
          const sock = a.sockets[sn];
          if (!sock) fails.push(`socket ${sn} hilang`);
          else if (sock.userData.socketType !== stype) fails.push(`socket ${sn} tipe ${sock.userData.socketType} ≠ ${stype}`);
        }
        if (a.sockets.wheelCenter) {
          const wp = a.sockets.wheelCenter.getWorldPosition(new THREE.Vector3());
          if (Math.abs(wp.y) > 0.01) fails.push(`wheelCenter y=${wp.y.toFixed(3)} ≠ 0`);
        }
        if (a.sockets.deckCenter) {
          const dp = a.sockets.deckCenter.getWorldPosition(new THREE.Vector3());
          // 📐 CIMC, ketinggian pelana kontainer dihitung 30 mm di bawah puncak kunci (§213).
          if (['iso20','iso40'].includes(pr.preset)) {
            const small=pr.preset==='iso20';
            if(Math.abs(dp.y-(small?1.626:1.47))>.001)fails.push('Tinggi sasis CIMC');
            const seat=a.root.getObjectByName('containerSeat');
            const locks=[],spares=[];
            a.root.traverse(obj=>{
              if(obj.name==='cornerLock')locks.push(obj);
              if(obj.name==='retractableLock')spares.push(obj);
            });
            if(locks.length!==4||spares.length!==(small?0:4))fails.push('Jumlah pengunci');
            for(const lock of locks){
              const pos=seat.worldToLocal(lock.getWorldPosition(new THREE.Vector3()));
              if(Math.abs(Math.abs(pos.x)-(small?2.94:6.007))>.001||Math.abs(Math.abs(pos.z)-1.138)>.001||Math.abs(pos.y)>.001)fails.push('Pengunci meleset dari sudut');
            }
            if(seat.localToWorld(new THREE.Vector3(1,0,0)).x>=dp.x+seat.position.x)fails.push('Pintu menghadap kabin');
            const rear=seat.localToWorld(new THREE.Vector3(small?3.029:6.096,0,0)).x;
            if(Math.abs(rear-dp.x+(small?7.165:12.25)/2-.029)>.001)fails.push('Julur belakang peti');
          } else if (dp.y < 1.0 || dp.y > 1.5) fails.push(`deckCenter y=${dp.y.toFixed(3)} di luar 1.0..1.5 m`);
        }
        if (a.sockets.sideLoadLeft && a.sockets.sideLoadRight) {
          const lp = a.sockets.sideLoadLeft.getWorldPosition(new THREE.Vector3());
          const rp = a.sockets.sideLoadRight.getWorldPosition(new THREE.Vector3());
          if (lp.z >= -1.0 || rp.z <= 1.0) fails.push(`sideLoad Z tidak simetris (${lp.z.toFixed(2)}, ${rp.z.toFixed(2)})`);
        }

        const needJoints = work ? ['cargoLoad','workCycle','steerAngle','wheelRoll'] :
          ['cargoLoad','sideRailFold','steerAngle','articulateYaw','wheelRoll'];
        if (work?.[1]) needJoints.push('articulateYaw');
        for (const name of needJoints) if (!a.joints[name]) fails.push('joint hilang '+name);
        if (work) {
          const deck = a.root.getObjectByName('workDeck');
          if (pr.preset==='extend') {
            const tail=deck.getObjectByName('slidingTail');
            const light=tail.getObjectByName('trailerRearTaillamp');
            const plate=tail.getObjectByName('trailerFleetNumber');
            const bumper=tail.getObjectByName('trailerRearUnderrideBar');
            if(!light||!plate||!bumper)fails.push('Kelengkapan dek teleskopik');
            else {
              const parts=[light,plate,bumper];
              const start=parts.map(o=>o.getWorldPosition(new THREE.Vector3()).x);
              for(const [phase,travel] of [[0,0],[.5,3],[1,0]]){
                a.set('workCycle',phase);
                parts.forEach((o,i)=>{
                  const x=o.getWorldPosition(new THREE.Vector3()).x;
                  if(Math.abs(x-start[i]+travel)>.001)fails.push(o.name+' tidak mengikuti dek pada '+phase);
                });
              }
            }
          }
          const poses = new Set();
          for(const amount of [0,.5,1]){
            a.set('cargoLoad',amount);
            a.set('workCycle',.5);
            const {exact}=measure(a.root);
            if(!Number.isFinite(exact.max.y)||exact.min.y < -tol)fails.push('Batas saat isi '+amount);
          }
          for (const t of [0,.23,.45,.65,.89,1]) {
            a.demo(t);
            a.root.updateMatrixWorld(true);
            const state = [];
            deck.traverse(o=>{
              if (!o.matrixWorld.elements.every(Number.isFinite)) fails.push(o.name+' pose NaN');
              state.push(o.visible,...o.matrix.elements);
            });
            poses.add(JSON.stringify(state));
          }
          if (poses.size < 3) fails.push('Gerak kerja tidak terdeteksi');
          a.demo(0);
        } else {
          // Uji cargoLoad 0 vs 1
          a.set('cargoLoad', 0);
          const cargoNode = a.root.getObjectByName('palletCargo');
          if (!cargoNode || cargoNode.children.some((c) => c.visible)) fails.push('cargoLoad=0 masih ada baris muatan terlihat');
          a.set('cargoLoad', 1);
          if (!cargoNode || !cargoNode.children.every((c) => c.visible)) fails.push('cargoLoad=1 tidak menampilkan semua baris muatan');

          // Uji tinggi & bebas tabrakan pagar samping + rearTailgate saat tegak (0°) & lipat (170°)
          a.set('sideRailFold', 0);
          a.root.updateMatrixWorld(true);
          const rightRail = a.root.getObjectByName('sideRailRight');
          const leftRail = a.root.getObjectByName('sideRailLeft');
          const rearTailgate = a.root.getObjectByName('rearTailgate');
          if (!rightRail || !leftRail) fails.push('sideRailLeft/Right hilang');
          if (!rearTailgate) fails.push('rearTailgate hilang');
          if (rightRail && rearTailgate) {
            const rb0 = new THREE.Box3().setFromObject(rightRail, true);
            const tg0 = new THREE.Box3().setFromObject(rearTailgate, true);
            const cargoBox = cargoNode ? new THREE.Box3().setFromObject(cargoNode, true) : null;
            if (rb0.max.y - rb0.min.y < 0.65) fails.push(`sideRailRight tinggi ${(rb0.max.y - rb0.min.y).toFixed(2)} m < 0.65 m`);
            if (tg0.max.y - tg0.min.y < 0.65) fails.push(`rearTailgate tinggi ${(tg0.max.y - tg0.min.y).toFixed(2)} m < 0.65 m`);
            if (cargoBox && rb0.intersectsBox(cargoBox)) fails.push('sideRailRight menabrak muatan saat 0°');
            if (cargoBox && tg0.intersectsBox(cargoBox)) fails.push('rearTailgate menabrak muatan saat 0°');
          }

          a.set('sideRailFold', 170);
          a.root.updateMatrixWorld(true);
          if (rightRail) {
            const rb = new THREE.Box3().setFromObject(rightRail, true);
            if (rb.min.y < 0.35) fails.push(`sideRailRight saat 170° terlalu rendah minY=${rb.min.y.toFixed(3)}`);
            const rearWheel = a.root.getObjectByName(params.preset === 'semiTrailer40ft' ? 'trailerWheelRearTyre' : 'truckWheelRearTyre');
            if (rearWheel) {
              const wb = new THREE.Box3().setFromObject(rearWheel, true);
              if (rb.min.z <= wb.max.z) fails.push(`sideRailRight saat 170° menyentuh ban (${rb.min.z.toFixed(3)} <= ${wb.max.z.toFixed(3)})`);
            }
          }
          if (rearTailgate) {
            const tgb = new THREE.Box3().setFromObject(rearTailgate, true);
            if (tgb.min.y < 0.35) fails.push(`rearTailgate saat 170° terlalu rendah minY=${tgb.min.y.toFixed(3)}`);
            const lampName = params.preset === 'semiTrailer40ft' ? 'trailerRearTaillamp' : 'rearTaillamp';
            const lamp = a.root.getObjectByName(lampName);
            if (lamp) {
              const lb = new THREE.Box3().setFromObject(lamp, true);
              if (tgb.intersectsBox(lb)) fails.push(`rearTailgate saat 170° menabrak ${lampName}`);
            }
          }

        }
        // Uji articulateYaw = ±45° pada Semi-Trailer menggerakkan deckCenter
        const dcBefore = a.sockets.deckCenter.getWorldPosition(new THREE.Vector3());
        a.set('articulateYaw', 45);
        a.root.updateMatrixWorld(true);
        const dcAfter = a.sockets.deckCenter.getWorldPosition(new THREE.Vector3());
        if (params.preset === 'semiTrailer40ft' || work?.[1]) {
          if (dcBefore.distanceTo(dcAfter) < 2.0) fails.push(`articulateYaw=45° kurang menggerakkan trailer (${dcBefore.distanceTo(dcAfter).toFixed(2)} m)`);
        }

        // Uji semua joint ekstrem tidak mematahkan Box3 / minY
        a.set('steerAngle', 35);
        a.set('wheelRoll', 180);
        const mExt = measure(a.root);
        if (Math.abs(mExt.exact.min.y) > tol) fails.push(`minY ekstrem ${mExt.exact.min.y.toFixed(3)} ≠ 0`);
        if (mExt.gap > tol) fails.push(`selisih Box3 ekstrem ${mExt.gap.toFixed(3)} > ${tol}`);

        // Uji demo(t) sepanjang 21 frame
        let worstGap = Math.max(m0.gap, mExt.gap);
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
          minY: +worstMinY.toFixed(3),
          boxGap: +worstGap.toFixed(3),
          fails,
        });
      }
      return out;
    }, TOL);

    let failCount = srcIssues.length + errors.length;
    console.log('=== QC FT Truk Flatbed & Palet Karung ===');
    for (const r of results) {
      console.log(`• ${r.label} | tris ${r.stats.tris}, mesh ${r.stats.meshes} | ukuran ${r.size.x}×${r.size.y}×${r.size.z} m | minY ${r.minY} | gap Box3 ${r.boxGap} m`);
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
    if (srv) srv?.kill();
  }
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
