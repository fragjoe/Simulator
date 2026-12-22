// Skrip QC Browser Orca + forensik 3D aset HT Kapal Tunda Pelabuhan (ASD Harbor Tug, REF-037).
// Pemakaian: node tools/qc/qc-harbor-tug.mjs [port]
// Menguji:
// 1. 3 preset nyata + mode showSea:false, 0 console/page/HTTP error, 0 NaN/zeroNormal, deterministik.
// 2. Batas baris file <= 450 L, 0 Math.random()/Date.now(), anggaran kelas Kapal (<= 120.000 tris, <= 100 mesh), 0 Major faceting.
// 3. Semua 6 joint wajib (azimuthAngle, propSpin, bowWinchDrum, fifiPan, fifiTilt, radarSpin) + tide (showSea:true).
// 4. Semua 4 socket wajib (bowPush, bowTowFairlead, aftTowHook, portHullContact) lengkap & bertipe; demo(t) loop mulus.
// 5. Selisih Box3 cepat vs presisi <= 0.02 m (statis & demo, showSea true & false) + dimensi draft & clearance thruster.
import { launchOrcaBrowser, isUrlReachable } from '../lib/orca-browser.mjs';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const PORT = Number(process.argv[2] || 5173);
const URL = `http://localhost:${PORT}/tools/qc/runner.html`;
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
  return await launchOrcaBrowser({ port: PORT });
}

function checkDeterminismSource() {
  const dir = 'src/assets/kapal/harbor-tug';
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
  const srv = (await isUrlReachable(URL)) ? null : spawn(process.platform === 'win32' ? 'python' : 'python3', ['-u', 'serve.py', String(PORT)], { stdio: ['ignore', 'pipe', 'pipe'] });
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
      const { arcInfo } = await import('/src/core/helpers.js');
      const def = (await import('/src/assets/kapal/harbor-tug/index.js')).default;
      const defaults = Object.fromEntries(Object.entries(def.params).map(([k, v]) => [k, v.value]));

      const requiredJoints = ['azimuthAngle', 'propSpin', 'bowWinchDrum', 'fifiPan', 'fifiTilt', 'radarSpin'];
      const requiredSockets = [
        ['bowPush', 'push_contact'],
        ['bowTowFairlead', 'tow_line'],
        ['aftTowHook', 'tow_line'],
        ['portHullContact', 'hull_fender'],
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
          for (let i = 0; i < p.count; i += 17) {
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

      const configs = [
        ...Object.entries(def.presets).map(([label, p]) => ({ label, params: { ...defaults, ...p } })),
        { label: 'Default (showSea: false)', params: { ...defaults, showSea: false } },
      ];

      const { createTowRope } = await import('/src/sim/tali-tunda.js');
      // R-ROPE-01. ❓ asumsi uji: tarik menyamping menuju dua sisi dek tiruan.
      function checkTow(asset,issues) {
        const lead = asset.sockets.bowTowFairlead;
        if (!lead) return;
        const { windingRadius, bowRun, halfBeam, bowClearance } = lead.userData;
        if (!(windingRadius>0 && bowRun>0 && halfBeam>0 && Number.isFinite(bowClearance))) {
          issues.push('ukuran drum/pengarah tidak lengkap');
          return;
        }
        const group=new THREE.Group(), mat=new THREE.MeshBasicMaterial();
        const rope=createTowRope(group,mat), mesh=group.children[0], geo=mesh.geometry;
        const chock=new THREE.Object3D(), bitt=new THREE.Object3D();
        const anchor=lead.getWorldPosition(new THREE.Vector3());
        const sample=new THREE.Vector3(),center=new THREE.Vector3();
        const floor=()=>0;
        for(const sign of [-1,1]){
          chock.rotation.y=bitt.rotation.y=-sign*Math.PI/2;
          for(let i=0;i<=100;i++){
            const k=Math.min(1,i/30,(100-i)/30);
            chock.position.copy(anchor).add(sample.set(6+i/10,5,sign*8*Math.sin(i/17)));
            bitt.position.copy(chock.position).add(sample.set(0.42,0.17,-sign*1.45));
            const length=rope.update(lead,chock,bitt,sign,k,i>70,0.8,0.1,floor);
            if(!Number.isFinite(length)||mesh.geometry!==geo||mesh.visible!==(k>0)){
              issues.push('panjang, visibilitas atau pemakaian ulang geometri tali tunda gagal');
              break;
            }
            if(k<1)continue;
            const pos=geo.attributes.position;
            if(!pos.array.every(Number.isFinite)||geo.drawRange.count>geo.index.count){
              issues.push('geometri tali tidak valid');break;
            }
            // Titik potong sumbu tali dengan bidang tengah lubang harus di dalam bukaan.
            let dx=Infinity;
            const steps=geo.drawRange.count/60;
            const prev=new THREE.Vector3();
            for(let j=0;j<=steps;j++){
              center.set(0,0,0);
              for(let n=0;n<10;n++)center.add(sample.fromBufferAttribute(pos,10*j+n));
              center.multiplyScalar(0.1);
              if(j && prev.x<=chock.position.x && center.x>chock.position.x){
                const f=(chock.position.x-prev.x)/(center.x-prev.x);
                dx=prev.lerp(center,f).distanceTo(chock.position);
                break;
              }
              prev.copy(center);
            }
            if(dx>0.01){issues.push('tali tunda meleset dari lubang chock');break;}
          }
        }
        rope.dispose();mat.dispose();
        if(group.children.length)issues.push('tali tersisa setelah dispose');
      }
      const rows = [];
      for (const cfg of configs) {
        const a = def.create(cfg.params);
        const a2 = def.create(cfg.params);
        a.root.updateMatrixWorld(true);
        a2.root.updateMatrixWorld(true);
        const st = statsOf(a.root);
        const issues = [];
        checkTow(a,issues);

        if (hashGeo(a.root) !== hashGeo(a2.root)) issues.push('tidak deterministik');
        if (st.nan) issues.push(`NaN=${st.nan}`);
        if (st.zeroN) issues.push(`zeroNormal=${st.zeroN}`);
        if (st.tris > 120000) issues.push(`tris ${st.tris} > 120000`);
        if (st.meshes > 100) issues.push(`meshes ${st.meshes} > 100`);
        if (st.majorFacet > 0) issues.push(`majorFacet=${st.majorFacet}`);

        if (cfg.params.showSea === false) {
          if (a.root.getObjectByName('seaWater')) issues.push('showSea:false masih memunculkan seaWater');
          const exactBody = new THREE.Box3().setFromObject(a.root, true);
          if (Math.abs(exactBody.min.y + a.spec.draft) > 0.08) {
            issues.push(`dasar thruster ${exactBody.min.y.toFixed(2)} != -draft (-${a.spec.draft})`);
          }
        } else {
          if (!a.root.getObjectByName('seaWater')) issues.push('showSea:true tanpa seaWater');
          if (!a.joints.tide) issues.push('showSea:true tanpa joint tide');
        }

        // Cek semua joint wajib & jangkauan geraknya
        for (const jn of requiredJoints) {
          if (!a.joints[jn]) issues.push(`joint hilang: ${jn}`);
        }
        const podPort = a.root.getObjectByName('azimuthThrusterPort');
        const podStbd = a.root.getObjectByName('azimuthThrusterStbd');
        if (!podPort || !podStbd) {
          issues.push('pod azimuth thruster tidak ditemukan');
        } else {
          const spacing = Math.abs(podStbd.position.z - podPort.position.z);
          if (spacing < a.spec.nozzleD + 0.4) issues.push(`jarak antar thruster sempit (${spacing.toFixed(2)}m)`);
          a.set('azimuthAngle', 180);
          if (Math.abs(podPort.rotation.y - Math.PI) > 1e-3) issues.push('azimuthAngle gagal 180°');
          a.set('azimuthAngle', -180);
          if (Math.abs(podStbd.rotation.y + Math.PI) > 1e-3) issues.push('azimuthAngle gagal -180°');
          a.set('azimuthAngle', 0);
        }

        const propPort = a.root.getObjectByName('propellerPort');
        a.set('propSpin', 0.5);
        if (!propPort || Math.abs(Math.abs(propPort.rotation.x) - Math.PI) > 1e-3) issues.push('propSpin tidak memutar propeler');
        a.set('propSpin', 0);

        const drum = a.root.getObjectByName('bowWinchDrum');
        a.set('bowWinchDrum', 0.5);
        if (!drum || Math.abs(Math.abs(drum.rotation.z) - Math.PI) > 1e-3) issues.push('bowWinchDrum tidak memutar drum');
        a.set('bowWinchDrum', 0);

        const fifiPanP = a.root.getObjectByName('fifiMonitorPortPan');
        const fifiTiltP = a.root.getObjectByName('fifiMonitorPortTilt');
        a.set('fifiPan', 110);
        a.set('fifiTilt', 65);
        if (!fifiPanP || Math.abs(fifiPanP.rotation.y - (110 * Math.PI) / 180) > 1e-3) issues.push('fifiPan gagal 110°');
        if (!fifiTiltP || Math.abs(fifiTiltP.rotation.z - (65 * Math.PI) / 180) > 1e-3) issues.push('fifiTilt gagal 65°');
        a.set('fifiPan', 0);
        a.set('fifiTilt', 15);

        const radar = a.root.getObjectByName('radarScanner');
        a.set('radarSpin', 0.25);
        if (!radar || Math.abs(radar.rotation.y - Math.PI / 2) > 1e-3) issues.push('radarSpin gagal');
        a.set('radarSpin', 0);

        // Cek semua socket wajib
        for (const [sn, stype] of requiredSockets) {
          const sk = a.sockets[sn];
          if (!sk) issues.push(`socket hilang: ${sn}`);
          else if (sk.userData.socketType !== stype) issues.push(`socket ${sn} tipe=${sk.userData.socketType} != ${stype}`);
        }

        // Cek Box3 cepat vs presisi (statis + demo t=0..1) & seamless loop
        let maxBox3Gap = measureBox3Gap(a.root);
        a.demo(0);
        const startPodY = podPort ? podPort.rotation.y : 0;
        const startFifiY = fifiPanP ? fifiPanP.rotation.y : 0;
        for (let i = 0; i <= 10; i++) {
          a.demo(i / 10);
          const gap = measureBox3Gap(a.root);
          if (gap > maxBox3Gap) maxBox3Gap = gap;
        }
        const endPodY = podPort ? podPort.rotation.y : 0;
        const endFifiY = fifiPanP ? fifiPanP.rotation.y : 0;
        if (Math.abs(startPodY - endPodY) > 1e-3 || Math.abs(startFifiY - endFifiY) > 1e-3) {
          issues.push('demo(t) loop tidak mulus');
        }
        if (maxBox3Gap > box3Tol) issues.push(`maxBox3Gap=${maxBox3Gap} > ${box3Tol}`);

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
        `${ok ? 'LULUS' : 'GAGAL'}  ${r.label.padEnd(38)} tris=${String(r.tris).padStart(6)}  mesh=${String(r.meshes).padStart(3)}  facet=${r.majorFacet}  box3Gap=${r.maxBox3Gap.toFixed(4)}m` +
        (ok ? '' : `  [${r.issues.join('; ')}]`)
      );
    }
    for (const e of errors) console.log(`ERROR halaman: ${e}`);
    console.log(`\nRingkasan: ${report.rows.length - fail}/${report.rows.length} konfigurasi lulus, ${errors.length} error halaman.`);
    process.exitCode = fail || errors.length ? 1 : 0;
  } finally {
    if (browser) await browser.close();
    srv?.kill();
  }
}

run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
