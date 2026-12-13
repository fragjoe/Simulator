// Skrip QC Browser Orca aset WL Wheel Loader Curah (wheel-loader).
// Pemakaian: node tools/qc/qc-wheel-loader.mjs [port]
// Menguji semua preset (curahStandar, highLift, kompakGudang):
// 1. 0 error konsol/halaman/HTTP, 0 NaN/normal nol, deterministik (R-DET-01).
// 2. minY = 0 (±2 cm) dan Box3 cepat vs presisi ≤ 2 cm (statis & sepanjang demo).
// 3. Semua 5 joint (steerAngle, boomLift, bucketTilt, wheelRoll, grainLoad) berfungsi mulus.
// 4. Socket lengkap & bertipe (wheelCenter: truck_lane di y=0, bucketMouth: grain_drop dinamis).
// 5. demo(t) berjalan mulus tanpa NaN & 0 faceting Major (R-SMOOTH-01).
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
  const dir = 'src/assets/kendaraan/wheel-loader';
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
      const def = (await import('/src/assets/kendaraan/wheel-loader/index.js')).default;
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

      for (const [label, pr] of Object.entries(def.presets)) {
        const params = { ...defaults, ...pr };
        const a = def.create(params);
        const fails = [];

        a.root.updateMatrixWorld(true);
        const st = statsOf(a.root);
        if (st.nan) fails.push(`NaN=${st.nan}`);
        if (st.zeroN) fails.push(`zeroNormal=${st.zeroN}`);
        if (st.majorFacet) fails.push(`majorFaceting=${st.majorFacet}`);
        if (st.tris > 180000) fails.push(`tris ${st.tris} > 180000`);
        if (st.meshes > 140) fails.push(`mesh ${st.meshes} > 140`);

        const a2 = def.create(params);
        if (hashGeo(a.root) !== hashGeo(a2.root)) fails.push('geometri tidak deterministik');

        // Box3 & minY statis
        const m0 = measure(a.root);
        const size = m0.exact.getSize(new THREE.Vector3());
        if (Math.abs(m0.exact.min.y) > tol) fails.push(`minY statis ${m0.exact.min.y.toFixed(3)} ≠ 0`);
        if (m0.gap > tol) fails.push(`selisih Box3 statis ${m0.gap.toFixed(3)} > ${tol}`);

        // Socket
        const needSockets = { wheelCenter: 'truck_lane', bucketMouth: 'grain_drop' };
        for (const [sn, stype] of Object.entries(needSockets)) {
          const sock = a.sockets[sn];
          if (!sock) fails.push(`socket ${sn} hilang`);
          else if (sock.userData.socketType !== stype) fails.push(`socket ${sn} tipe ${sock.userData.socketType} ≠ ${stype}`);
        }
        if (a.sockets.wheelCenter) {
          const wp = a.sockets.wheelCenter.getWorldPosition(new THREE.Vector3());
          if (Math.abs(wp.y) > 0.01) fails.push(`socket wheelCenter y=${wp.y.toFixed(3)} ≠ 0`);
        }

        // Cek 5 joint wajib
        const needJoints = ['steerAngle', 'boomLift', 'bucketTilt', 'wheelRoll', 'grainLoad'];
        for (const jn of needJoints) {
          if (!a.joints[jn]) fails.push(`joint ${jn} hilang`);
        }

        // Cek kelengkapan part hasil revisi bentuk, penopang & detail (R-MATE-01, R-DETAIL-01, R-MESH-02)
        const partNames = new Set();
        let negDetCount = 0;
        let hoodSignedVol = 0;
        a.root.traverse((o) => {
          if (o.name) partNames.add(o.name);
          if (!o.isMesh || !o.geometry) return;
          if (o.matrixWorld.determinant() < -1e-6) negDetCount++;
          const parts = o.userData?.mergedParts;
          if (parts?.length) {
            for (const mp of parts) {
              partNames.add(mp.name);
              if (mp.name === 'engineHood') {
                const pos = o.geometry.attributes.position;
                const idx = o.geometry.index;
                const v0 = new THREE.Vector3(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), cr = new THREE.Vector3();
                for (let t = mp.startFace; t < mp.endFace; t++) {
                  const i0 = idx ? idx.getX(t * 3) : t * 3;
                  const i1 = idx ? idx.getX(t * 3 + 1) : t * 3 + 1;
                  const i2 = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;
                  v0.fromBufferAttribute(pos, i0); v1.fromBufferAttribute(pos, i1); v2.fromBufferAttribute(pos, i2);
                  hoodSignedVol += v0.dot(cr.crossVectors(v1, v2)) / 6;
                }
              }
            }
          }
        });
        if (negDetCount > 0) fails.push(`skala negatif (R-MESH-02): ${negDetCount} mesh`);
        if (hoodSignedVol <= 0.5) fails.push(`engineHood loft signedVolume=${hoodSignedVol.toFixed(3)} <= 0.5`);

        const mustHaveParts = [
          'frontFenderBracket', 'rearFenderBracket', 'rearFenderApron', 'frontMudflap', 'rearMudflap',
          'steerClevisRear', 'steerClevisFront', 'liftBaseClevis', 'hydraulicHose', 'frameLockBar',
          'radiatorFrame', 'hoodSideLouver', 'airPreCleaner',
          'cabFrontHeader', 'cabDoorHandle', 'cabStepSupport', 'cabGrabBracket', 'operatorHeadrest', 'cabDashboard', 'hydraulicJoystick',
          'bucketWearRib', 'bucketSideCutter', 'cuttingEdgeBolt', 'spillGuardLip',
        ];
        for (const pn of mustHaveParts) {
          if (!partNames.has(pn)) fails.push(`bagian wajib hilang: ${pn}`);
        }

        // Cek kaca samping trapesium rapat pilar A (R-DETAIL-01): max X kaca samping harus mendekati aBotX = 0.20 m
        const sideGlasses = [];
        a.root.traverse((o) => {
          if (o.isMesh && o.name === 'cabGlass') {
            const b = new THREE.Box3().setFromObject(o, true);
            if (Math.abs(b.max.z - b.min.z) < 0.05) sideGlasses.push(b);
          }
        });
        if (sideGlasses.length < 2) fails.push(`kaca samping trapesium kurang (${sideGlasses.length})`);
        else {
          for (const sb of sideGlasses) {
            if (sb.max.x < 0.17) fails.push(`kaca samping menyisakan celah pilar A (maxX=${sb.max.x.toFixed(3)} < 0.17)`);
          }
        }

        // Cek kinematika Z-bar 4-batang & 3 pasang silinder hidrolik (R-KIN-02)
        const armM = a.qcMetrics.arm;
        const steerM = a.qcMetrics.steer;
        if (armM.liftMin <= armM.liftBarrelLen + 0.02) fails.push(`liftCylinder bottom-out (min=${armM.liftMin.toFixed(3)} <= barrel=${armM.liftBarrelLen})`);
        if (armM.liftBarrelLen + armM.liftRodLen - armM.liftMax < 0.10) fails.push(`liftCylinder overlap kurang (${(armM.liftBarrelLen + armM.liftRodLen - armM.liftMax).toFixed(3)} m)`);
        if (armM.tiltMin <= armM.tiltBarrelLen + 0.02) fails.push(`tiltCylinder bottom-out (min=${armM.tiltMin.toFixed(3)} <= barrel=${armM.tiltBarrelLen})`);
        if (armM.tiltBarrelLen + armM.tiltRodLen - armM.tiltMax < 0.10) fails.push(`tiltCylinder overlap kurang (${(armM.tiltBarrelLen + armM.tiltRodLen - armM.tiltMax).toFixed(3)} m)`);

        let maxLinkErr = 0;
        let tiltLinkScaleBad = false;
        let tiltLinkMesh = null;
        a.root.traverse((o) => { if (o.name === 'tiltLink') tiltLinkMesh = o; });
        for (const bl of [-8, 0, 25, 52]) {
          a.set('boomLift', bl);
          for (const bt of [-50, 0, 45]) {
            a.set('bucketTilt', bt);
            maxLinkErr = Math.max(maxLinkErr, armM.checkCurrentLinkErr());
            if (tiltLinkMesh && Math.abs(tiltLinkMesh.scale.y - 1) > 1e-4) tiltLinkScaleBad = true;
          }
        }
        if (tiltLinkScaleBad) fails.push('tiltLink tidak kaku (scale.y berubah)');
        if (maxLinkErr > 0.005) fails.push(`tiltLink error sambungan 4-bar ${(maxLinkErr * 1000).toFixed(1)} mm > 5 mm`);

        // Cek steerCylinder overlap & bebas benturan ban di ±40° (R-KIN-02, R-COLL-03)
        let steerMin = Infinity, steerMax = 0;
        const steerBarrels = [], steerRods = [];
        a.root.traverse((o) => {
          if (o.name === 'steerCylinder') steerBarrels.push(o);
          if (o.name === 'steerCylinderRod') steerRods.push(o);
        });
        for (const stDeg of [-40, 0, 40]) {
          a.set('steerAngle', stDeg);
          a.root.updateMatrixWorld(true);
          for (let i = 0; i < steerBarrels.length; i++) {
            const u = new THREE.Vector3(0, 1, 0).applyQuaternion(steerBarrels[i].quaternion);
            const pA = steerBarrels[i].position.clone().addScaledVector(u, -steerM.barrelLen * 0.5);
            const pB = steerRods[i].position.clone().addScaledVector(u, steerM.rodLen * 0.5);
            const d = pA.distanceTo(pB);
            steerMin = Math.min(steerMin, d);
            steerMax = Math.max(steerMax, d);
          }
        }
        if (steerMin <= steerM.barrelLen + 0.015) fails.push(`steerCylinder bottom-out (${steerMin.toFixed(3)} <= ${steerM.barrelLen})`);
        if (steerM.barrelLen + steerM.rodLen - steerMax < 0.12) fails.push(`steerCylinder overlap kurang (${(steerM.barrelLen + steerM.rodLen - steerMax).toFixed(3)} m)`);

        // === CEK TAMBAHAN HASIL QC VISUAL USER (8 titik anti-tembus & keterlekatan, semua 3 preset) ===
        a.set('steerAngle', 0);
        a.set('boomLift', 0);
        a.set('bucketTilt', 0);
        a.root.updateMatrixWorld(true);

        const getVertsOf = (targetName, onlyPlusZ = false) => {
          const pts = [];
          const tv = new THREE.Vector3();
          a.root.traverse((o) => {
            if (!o.isMesh || !o.geometry) return;
            const pos = o.geometry.attributes.position;
            const idx = o.geometry.index;
            const parts = o.userData?.mergedParts;
            if (parts?.length) {
              for (const mp of parts) {
                if (mp.name !== targetName) continue;
                for (let t = mp.startFace; t < mp.endFace; t++) {
                  for (let k = 0; k < 3; k++) {
                    const vi = idx ? idx.getX(t * 3 + k) : t * 3 + k;
                    tv.fromBufferAttribute(pos, vi).applyMatrix4(o.matrixWorld);
                    if (!onlyPlusZ || tv.z > 0) pts.push(tv.clone());
                  }
                }
              }
            } else if (o.name === targetName) {
              for (let i = 0; i < pos.count; i++) {
                tv.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
                if (!onlyPlusZ || tv.z > 0) pts.push(tv.clone());
              }
            }
          });
          return pts;
        };
        const boxOfPts = (pts) => {
          const b = new THREE.Box3();
          for (const p of pts) b.expandByPoint(p);
          return b;
        };

        const spec = a.qcMetrics.spec;
        const halfWB = spec.wheelbase * 0.5;
        const wheelR = spec.wheelR;
        const wheelZ = spec.overTires * 0.5 - spec.tireW * 0.5;
        const tireZMin = wheelZ - spec.tireW * 0.5;

        // 1. Cek frontMudflap & rearMudflap bebas ban >= 6 cm
        for (const [mName, cx] of [['frontMudflap', halfWB], ['rearMudflap', -halfWB]]) {
          const pts = getVertsOf(mName, true);
          let minClr = Infinity;
          for (const p of pts) minClr = Math.min(minClr, Math.hypot(p.x - cx, p.y - wheelR) - wheelR);
          if (minClr < 0.06) fails.push(`${mName} terlalu dekat/tembus ban (${(minClr * 100).toFixed(1)} cm < 6 cm)`);
        }

        // 2. Cek counterweight bebas ban belakang >= 10 cm di jalur ban
        {
          const cwPts = getVertsOf('counterweight', true).filter((p) => p.z >= tireZMin - 0.02);
          let minCwClr = Infinity;
          for (const p of cwPts) minCwClr = Math.min(minCwClr, Math.hypot(p.x - (-halfWB), p.y - wheelR) - wheelR);
          if (minCwClr < 0.10) fails.push(`counterweight terlalu mepet ban belakang (${(minCwClr * 100).toFixed(1)} cm < 10 cm)`);
        }

        // 3. Cek fuelTank & hydraulicTank bebas tembus tangga (cabSteps)
        {
          const tankB = boxOfPts(getVertsOf('fuelTank', true));
          const stepB = boxOfPts(getVertsOf('cabSteps', true));
          const gapZ = stepB.min.z - tankB.max.z;
          if (gapZ < 0.02) fails.push(`fuelTank menembus/mepet cabSteps (gapZ=${(gapZ * 100).toFixed(1)} cm < 2 cm)`);
        }

        // 4. Cek cabAcUnit terpisah dari cabBeacon (0 menyatu, gap >= 15 cm)
        {
          const acB = boxOfPts(getVertsOf('cabAcUnit'));
          const bcnB = boxOfPts(getVertsOf('cabBeacon'));
          const acBcnGap = Math.max(0, bcnB.min.x - acB.max.x, acB.min.x - bcnB.max.x);
          if (acBcnGap < 0.15) fails.push(`cabAcUnit menyatu/terlalu dekat cabBeacon (gap=${(acBcnGap * 100).toFixed(1)} cm < 15 cm)`);
        }

        // 5. Cek cabGrabRail berjarak aman di luar kaca samping (>= 5 cm di luar cabGlass)
        {
          const grabB = boxOfPts(getVertsOf('cabGrabRail', true));
          const maxGlassZ = Math.max(...sideGlasses.map((g) => g.max.z));
          if (grabB.min.z - maxGlassZ < 0.05) fails.push(`cabGrabRail menempel ke kaca samping (gap=${((grabB.min.z - maxGlassZ) * 100).toFixed(1)} cm < 5 cm)`);
        }

        // 6. Cek cabLowerBody tidak terlalu tinggi kotak (<= 32 cm)
        {
          const lowB = boxOfPts(getVertsOf('cabLowerBody'));
          const lowH = lowB.max.y - lowB.min.y;
          if (lowH > 0.32) fails.push(`cabLowerBody terlalu tinggi/kotak (${lowH.toFixed(2)} m > 0,32 m)`);
        }

        // 7. Cek hoodSideVent (+Z) miring sejajar bahu kap (makin ke atas Z makin kecil, 0 mencuat!)
        {
          const vPts = getVertsOf('hoodSideVent', true);
          const vB = boxOfPts(vPts);
          const zBot = vPts.filter((p) => p.y < vB.min.y + 0.03).map((p) => p.z);
          const zTop = vPts.filter((p) => p.y > vB.max.y - 0.03).map((p) => p.z);
          const avgBot = zBot.reduce((s, x) => s + x, 0) / Math.max(1, zBot.length);
          const avgTop = zTop.reduce((s, x) => s + x, 0) / Math.max(1, zTop.length);
          if (avgTop >= avgBot - 0.02) fails.push(`hoodSideVent arah miring salah/menggantung (zBot=${avgBot.toFixed(3)}, zTop=${avgTop.toFixed(3)})`);
        }

        // 8. Cek hoodGrabHandle berada di atas atap engineHood (tidak tenggelam!)
        {
          const hInfo = a.qcMetrics.hoodInfo;
          const hPts = getVertsOf('hoodGrabHandle', true);
          let minAbove = Infinity;
          for (const p of hPts) minAbove = Math.min(minAbove, p.y - hInfo.yTopAt(p.x));
          if (minAbove < 0.04) fails.push(`hoodGrabHandle tenggelam di kap mesin (minAbove=${(minAbove * 100).toFixed(1)} cm < 4 cm)`);
        }

        // 10. Cek boomArmPlate tidak menembus masuk dinding belakang bucketShell + cabMirrorArm menempel penuh ke cabRopsPillarA + frontLampHousing bebas boom
        {
          const boomB = boxOfPts(getVertsOf('boomArmPlate', true));
          const shellB = boxOfPts(getVertsOf('bucketShell', true));
          if (boomB.max.x > shellB.min.x + 0.01) {
            fails.push(`boomArmPlate menembus ke dalam bucketShell (boomMaxX=${boomB.max.x.toFixed(3)} > shellMinX=${shellB.min.x.toFixed(3)})`);
          }
          const mirArmB = boxOfPts(getVertsOf('cabMirrorArm', true));
          const pilAB = boxOfPts(getVertsOf('cabRopsPillarA', true));
          if (mirArmB.min.z > pilAB.max.z - 0.01) {
            fails.push(`cabMirrorArm tidak menancap ke cabRopsPillarA (armMinZ=${mirArmB.min.z.toFixed(3)} > pilMaxZ=${pilAB.max.z.toFixed(3)})`);
          }
          const lampHB = boxOfPts(getVertsOf('frontLampHousing', true));
          if (lampHB.min.z - boomB.max.z < 0.25) {
            fails.push(`frontLampHousing terlalu dekat lengan boom (gapZ=${((lampHB.min.z - boomB.max.z) * 100).toFixed(1)} cm < 25 cm)`);
          }
        }
        {
          const stepB = boxOfPts(getVertsOf('cabSteps', true));
          const tankB = boxOfPts(getVertsOf('fuelTank', true));
          for (const ang of [-40, 40]) {
            a.set('steerAngle', ang);
            a.root.updateMatrixWorld(true);
            const mudPts = getVertsOf('frontMudflap');
            for (const p of mudPts) {
              if (stepB.containsPoint(p) || tankB.containsPoint(p)) {
                fails.push(`frontMudflap menabrak tangga/tangki saat steer=${ang}°`);
                break;
              }
            }
          }
          a.set('steerAngle', 0);
        }

        // Uji gerak dinamis socket bucketMouth & tinggi pin maksimum
        a.set('boomLift', 0);
        a.set('bucketTilt', 0);
        a.set('steerAngle', 0);
        a.root.updateMatrixWorld(true);
        const mouthLow = a.sockets.bucketMouth.getWorldPosition(new THREE.Vector3());

        a.set('boomLift', 52);
        a.set('steerAngle', 40);
        a.root.updateMatrixWorld(true);
        const mouthHigh = a.sockets.bucketMouth.getWorldPosition(new THREE.Vector3());
        const pinMaxY = a.qcMetrics.getHingePinY();
        if (mouthHigh.y - mouthLow.y < 1.8) fails.push(`bucketMouth kurang naik (${(mouthHigh.y - mouthLow.y).toFixed(2)} m)`);
        if (Math.abs(mouthHigh.z) < 1.0) fails.push(`steerAngle +40° tidak membelokkan bucket (z=${mouthHigh.z.toFixed(2)})`);

        a.set('steerAngle', -40);
        a.set('bucketTilt', -50);
        a.set('wheelRoll', 180);
        a.set('grainLoad', 0);
        let cargoMesh = null;
        a.root.traverse((o) => { if (o.isMesh && o.name === 'bucketCargo') cargoMesh = o; });
        if (!cargoMesh) fails.push('bucketCargo mesh tidak ditemukan');
        else if (cargoMesh.visible) fails.push('grainLoad=0 bucketCargo masih visible');
        a.set('grainLoad', 0.9);
        if (cargoMesh && !cargoMesh.visible) fails.push('grainLoad=0.9 bucketCargo tidak visible');

        // Reset sebelum uji demo(t)
        a.set('wheelRoll', 0);
        a.set('steerAngle', 0);
        a.set('boomLift', 0);
        a.set('bucketTilt', 0);

        // demo(t) & Box3 sepanjang animasi
        let worstGap = m0.gap;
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
          pinMaxY: +pinMaxY.toFixed(2),
          minY: +worstMinY.toFixed(3),
          boxGap: +worstGap.toFixed(3),
          fails,
        });
      }
      return out;
    }, TOL);

    let failCount = srcIssues.length + errors.length;
    console.log('=== QC WL Wheel Loader Curah ===');
    for (const r of results) {
      console.log(`• ${r.label} | tris ${r.stats.tris}, mesh ${r.stats.meshes} | ukuran ${r.size.x}×${r.size.y}×${r.size.z} m | pinMax ${r.pinMaxY} m | minY ${r.minY} | gap Box3 ${r.boxGap} m`);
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
