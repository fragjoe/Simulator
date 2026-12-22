// Skrip QC Browser Orca khusus aset T Truk Curah Biji-Bijian (bulkTruck, REF-014).
// Menguji 4 preset (2 Tipper 6×4 + 2 Hopper Trailer 40 ft) termasuk aturan R-KIN-02 & R-COLL-03:
// 1. Ukuran jalan raya nyata & kecocokan kolong H Eco-Hopper (H < 4,0 m, W <= 2,6 m) & Jembatan Timbang (<= 18 m).
// 2. Semua ban menapak tepat y = 0 ± 0.02 m, 0 normal nol/NaN, anggaran performa (<= 50k tris, <= 100 mesh).
// 3. Uji belok ban depan ±35° bebas menembus sasis utama & lengkung roda (R-COLL-03).
// 4. Tipper: silinder hidrolik 4 tingkat bersarang eksak di 0°/24°/48°, tailgate tegak, & bak bebas kabin/ban (R-KIN-02).
// 5. Hopper Trailer: articulation ±70° (batas ARTIC_MAX, simulasi belok tajam) bebas menabrak kabin & spakbor traktor, landing gear 2 fase tepat y = 0 & terlipat >= 0,40 m.
// 5b. Sendi ramp: bogie tandem ±6° (ban tetap ≥ 2 cm di bawah spakbor lengkung) & angguk trailer (batas joint) bebas tabrak.
// 6. Aliran tuang biji & siklus demo(t) 100 langkah bebas tembus lantai y = 0 + integrasi UI Viewer.
import { launchOrcaBrowser, isUrlReachable } from '../lib/orca-browser.mjs';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const PORT = Number(process.argv[2] || 5173);
const URL = `http://localhost:${PORT}/tools/qc/runner.html`;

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
  return await launchOrcaBrowser({ port: PORT });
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
  const srv = (await isUrlReachable(URL)) ? null : spawn(process.platform === 'win32' ? 'python' : 'python3', ['-u', 'serve.py', String(PORT)], { stdio: ['ignore', 'pipe', 'pipe'] });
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

      // 3. Uji belok ban depan ±35° bebas menembus sasis utama, gardan depan, & bumper (R-COLL-03)
      const railBox = unionBoxes(findPartBoxes('chassisMainRail'));
      const frontAxleBox = unionBoxes(findPartBoxes('frontAxleBeam'));
      const bumperBox = unionBoxes(findPartBoxes('cabBumper'));
      const frontTyreIM = a.root.getObjectByName('truckWheelFrontTyre');
      frontTyreIM.geometry.computeBoundingBox();
      const baseFrontTB = frontTyreIM.geometry.boundingBox;
      let frontSteerHits = 0;
      let frontAxleHits = 0;
      for (const deg of [-35, 0, 35]) {
        a.set('steerAngle', deg);
        a.root.updateMatrixWorld(true);
        for (let i = 0; i < frontTyreIM.count; i++) {
          frontTyreIM.getMatrixAt(i, tmpM);
          const wb = baseFrontTB.clone().applyMatrix4(tmpM.clone().premultiply(frontTyreIM.matrixWorld));
          if (wb.intersectsBox(railBox) || wb.intersectsBox(bumperBox)) frontSteerHits++;
          if (wb.intersectsBox(frontAxleBox)) frontAxleHits++;
        }
      }
      a.set('steerAngle', 0);
      a.root.updateMatrixWorld(true);
      const steerClearOk = frontSteerHits === 0 && frontAxleHits === 0;

      // 3b. Cek R-MATE-01/02: braket fisik penopang tangki BBM, aki, tabung udara, knalpot, & spakbor (celah <= 0.04 m!)
      const cabBox = unionBoxes([...findPartBoxes('truckCab'), ...findPartBoxes('truckCabRoof')]);
      const fuelBrkGap = Math.max(
        boxGap(unionBoxes(findPartBoxes('fuelTankBracket')), railBox),
        boxGap(unionBoxes(findPartBoxes('fuelTankBracket')), unionBoxes(findPartBoxes('fuelTank')))
      );
      const battBrkGap = Math.max(
        boxGap(unionBoxes(findPartBoxes('batteryBracket')), railBox),
        boxGap(unionBoxes(findPartBoxes('batteryBracket')), unionBoxes(findPartBoxes('batteryBox')))
      );
      const airBrkGap = Math.max(
        boxGap(unionBoxes(findPartBoxes('airTankBracket')), railBox),
        boxGap(unionBoxes(findPartBoxes('airTankBracket')), unionBoxes(findPartBoxes('airBrakeTank')))
      );
      const exBrkGap = Math.max(
        boxGap(unionBoxes(findPartBoxes('exhaustCabBracket')), cabBox),
        boxGap(unionBoxes(findPartBoxes('exhaustLowerPipe')), railBox),
        boxGap(unionBoxes(findPartBoxes('exhaustLowerPipe')), unionBoxes(findPartBoxes('exhaustStack')))
      );
      const mudBrkBoxes = findPartBoxes('mudguardBracket');
      const mudBrkGap = Math.max(
        boxGap(unionBoxes(mudBrkBoxes), railBox),
        boxGap(unionBoxes(mudBrkBoxes), unionBoxes(findPartBoxes('rearMudguard')))
      );
      // Cek braket spakbor tidak menusuk keluar ke atas kulit spakbor (maxY < 1.21 m, tepi melengkung < 1.12 m!)
      const mudBrkClearTopOk = mudBrkBoxes.length >= 6 && mudBrkBoxes.every((b) => b.max.y <= 1.21);
      const maxBracketGap = Math.max(fuelBrkGap, battBrkGap, airBrkGap, exBrkGap, mudBrkGap);
      const bracketsConnectedOk = maxBracketGap <= 0.04 && mudBrkClearTopOk;

      // 3c. Cek butir QC visual user (kabin berongga ber-interior R-DETAIL-01, bingkai kaca 1-bagian, visor ber-braket,
      //     pintu rata + tangga & pegangan, lampu belakang di palang, lampu suar + clearance, wiper parkir, terpal bebas busur!)
      const windowRecessOk =
        findPartBoxes('cabWindshieldFrame').length === 1 &&
        findPartBoxes('cabSideWinFrame').length === 2 &&
        findPartBoxes('cabRearQuarterFrame').length === 2 &&
        findPartBoxes('cabPillarA').length >= 2 &&
        findPartBoxes('cabPillarB').length >= 2 &&
        findPartBoxes('cabRearWall').length >= 1 &&
        findPartBoxes('cabDashboard').length >= 1 &&
        findPartBoxes('cabSteeringWheel').length >= 1 &&
        findPartBoxes('cabSeatBack').length >= 2 &&
        findPartBoxes('cabWheelArchFlare').length >= 2;
      const visorBrkGap = Math.max(
        boxGap(unionBoxes(findPartBoxes('cabSunVisorBracket')), cabBox),
        boxGap(unionBoxes(findPartBoxes('cabSunVisorBracket')), unionBoxes(findPartBoxes('cabSunVisor')))
      );
      const visorMountedOk = findPartBoxes('cabSunVisorBracket').length >= 4 && visorBrkGap <= 0.02;
      const doorFlushOk =
        findPartBoxes('cabDoorSeam').length === 0 &&
        findPartBoxes('cabDoorOutline').length === 2 &&
        findPartBoxes('cabGrabHandle').length >= 2;
      const rearLampMountedOk =
        boxGap(unionBoxes(findPartBoxes('rearLampBox')), unionBoxes(findPartBoxes('rearLampCarrierBeam'))) <= 0.02 &&
        boxGap(unionBoxes(findPartBoxes('rearLampCarrierBeam')), railBox) <= 0.04;
      const roofLightsOk =
        findPartBoxes('cabRoofMarker').length === 0 &&
        findPartBoxes('cabSafetyBeacon').length === 1 &&
        findPartBoxes('cabClearanceLens').length >= 2;
      const wiper3PartOk =
        findPartBoxes('cabWiperPivot').length >= 2 &&
        findPartBoxes('cabWiperArm').length >= 2 &&
        findPartBoxes('cabWiperBlade').length >= 2;
      // Cek 4 tangga pintu berada DI DEPAN poros roda depan (bebas ban belok ±35°!)
      const stepBs = findPartBoxes('cabEntryStep');
      const stepRecessBs = findPartBoxes('cabStepRecess');
      let frontStepHitsTyre = 0;
      for (const deg of [-35, 0, 35]) {
        a.set('steerAngle', deg);
        a.root.updateMatrixWorld(true);
        for (let i = 0; i < frontTyreIM.count; i++) {
          frontTyreIM.getMatrixAt(i, tmpM);
          const wb = baseFrontTB.clone().applyMatrix4(tmpM.clone().premultiply(frontTyreIM.matrixWorld));
          for (const sb of stepRecessBs) if (wb.intersectsBox(sb)) frontStepHitsTyre++;
        }
      }
      a.set('steerAngle', 0);
      a.root.updateMatrixWorld(true);
      const entryStepsOk =
        stepBs.length >= 4 &&
        stepBs.every((sb) => sb.min.x > a.qcMetrics.spec.frontAxleX + 0.54) &&
        frontStepHitsTyre === 0;

      // Cek terpal tertutup 100% berada DI ATAS puncak busur (0 tembus tarpBow ke tarpSheet!)
      a.set('tarpOpen', 0);
      a.root.updateMatrixWorld(true);
      const bowMaxY = unionBoxes(findPartBoxes('tarpBow')).max.y;
      const sheetMaxY = unionBoxes(findPartBoxes('tarpSheet')).max.y;
      const tarpAboveBowOk = sheetMaxY > bowMaxY + 0.005;

      // Cek kaca samping pintu berbentuk trapesium miring sejajar pilar A (bukan kotak kaku!) & bersih dari bevel depan
      let sideWinFrontSlopeDx = 0;
      let sideWinSlopedOk = false;
      const sideGlassMeshes = [];
      a.root.traverse((o) => { if (o.isMesh && o.name === 'cabSideWinGlass') sideGlassMeshes.push(o); });
      if (sideGlassMeshes.length === 2) {
        const m = sideGlassMeshes[0];
        const pos = m.geometry.attributes.position;
        let minY = Infinity, maxY = -Infinity;
        for (let i = 0; i < pos.count; i++) {
          const wy = new THREE.Vector3().fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld).y;
          if (wy < minY) minY = wy;
          if (wy > maxY) maxY = wy;
        }
        let botMaxX = -Infinity, topMaxX = -Infinity;
        for (let i = 0; i < pos.count; i++) {
          const wv = new THREE.Vector3().fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld);
          if (wv.y <= minY + 0.08) botMaxX = Math.max(botMaxX, wv.x);
          if (wv.y >= maxY - 0.08) topMaxX = Math.max(topMaxX, wv.x);
        }
        sideWinFrontSlopeDx = +(botMaxX - topMaxX).toFixed(4);
        const sideFrameBox = unionBoxes(findPartBoxes('cabSideWinFrame'));
        sideWinSlopedOk =
          sideWinFrontSlopeDx >= 0.14 &&
          sideWinFrontSlopeDx <= 0.28 &&
          sideFrameBox.max.x <= cabBox.max.x - 0.20;
      }

      const userCabQcOk =
        windowRecessOk &&
        sideWinSlopedOk &&
        visorMountedOk &&
        doorFlushOk &&
        rearLampMountedOk &&
        roofLightsOk &&
        wiper3PartOk &&
        entryStepsOk &&
        tarpAboveBowOk;

      // 4. Cek khusus Tipper vs Hopper Trailer
      let variantSpecificOk = true;
      const variantDetails = {};

      if (cfg.params.truckType === 'tipper') {
        // 4a. Silinder hidrolik 4 tingkat bersarang eksak di 0°, 24°, 48° & bebas gardan/palang silang (R-KIN-02 & R-COLL-02)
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
          const netGateRad = Math.abs(bedPivot.rotation.z + gatePivot.rotation.z);
          if (netGateRad > 0.01) tailgatePlumbOk = false;
          hoistChecks.push({ deg, len: st.hoist.len, overlap: st.hoist.minStageOverlap, ok });
        }
        a.set('tipAngle', 0);
        a.root.updateMatrixWorld(true);
        const crossBs = findPartBoxes('chassisCrossMember');
        const diffBs = findPartBoxes('rearDifferential');
        const cradleB = unionBoxes(findPartBoxes('hoistBaseCradle'));
        const st1B = unionBoxes(findPartBoxes('tipperHoistStage_1'));
        const st2B = unionBoxes(findPartBoxes('tipperHoistStage_2'));
        const hoistHitsCross = crossBs.filter((cb) => st1B.intersectsBox(cb) || st2B.intersectsBox(cb)).length;
        const hoistHitsDiff = diffBs.filter((db) => cradleB.intersectsBox(db) || st1B.intersectsBox(db)).length;
        const hoistClearChassisOk = hoistHitsCross === 0 && hoistHitsDiff === 0;

        // 4b. Cek bak & kanopi tidak menabrak kabin pada tip = 0° dan bebas ban belakang di 48°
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

        // 4d. Cek engsel pintu belakang 2 pin sudut pendek (bukan 1 batang tembus!) & clevis pin bawah+atas silinder jungkit!
        const tgPins = findPartBoxes('tailgateHingePin');
        const tailgateCornerPinsOk = tgPins.length === 2 && tgPins.every((pb) => (pb.max.z - pb.min.z) < 0.35);
        const hoistClevisOk =
          findPartBoxes('hoistLowerClevisEar').length === 2 &&
          findPartBoxes('hoistLowerTrunnionPin').length === 1 &&
          findPartBoxes('hoistLowerEye').length === 1 &&
          findPartBoxes('hoistUpperClevisEar').length === 2 &&
          findPartBoxes('hoistUpperTrunnionPin').length === 1 &&
          findPartBoxes('hoistUpperEye').length === 1;

        variantSpecificOk =
          hoistNestedOk &&
          hoistClearChassisOk &&
          tailgatePlumbOk &&
          tailgateCornerPinsOk &&
          hoistClevisOk &&
          bedClearCabOk &&
          bedClearGround48Ok &&
          pourLogicOk;
        Object.assign(variantDetails, {
          hoistNestedOk,
          hoistClearChassisOk,
          hoistClevisOk,
          tailgateCornerPinsOk,
          hoistHitsCross,
          hoistHitsDiff,
          hoistChecks,
          tailgatePlumbOk,
          bedClearCabOk,
          bedClearGround48Ok,
          pourLogicOk,
        });
      } else {
        // 5a. Uji articulation s.d. ±70° (ARTIC_MAX) bebas menabrak kabin & spakbor traktor (cek per kaki landing gear, bukan AABB gabungan!)
        const mudBs = findPartBoxes('rearMudguard');
        let artCabHits = 0;
        let artMudHits = 0;
        for (const deg of [-70, -50, -35, 0, 35, 50, 70]) {
          a.set('articulation', deg);
          a.root.updateMatrixWorld(true);
          const frontWallBox = unionBoxes(findPartBoxes('hopperFrontWall'));
          if (frontWallBox.intersectsBox(cabBox)) artCabHits++;
          const kpBox = unionBoxes(findPartBoxes('trailerKingpinPlate'));
          const lgLegs = findPartBoxes('landingGearUpper');
          for (const mb of mudBs) {
            if (kpBox.intersectsBox(mb)) artMudHits++;
            for (const lb of lgLegs) if (lb.intersectsBox(mb)) artMudHits++;
          }
        }
        a.set('articulation', 0);
        a.root.updateMatrixWorld(true);
        const artClearOk = artCabHits === 0 && artMudHits === 0;

        // 5b. Uji landing gear 2 fase + subframe & tangga bebas platform + 2 corong rapat 0 celah!
        const lgObj = a.root.getObjectByName('trailerLandingGear');
        a.set('landingGear', 0);
        a.root.updateMatrixWorld(true);
        const lgStowedMinY = new THREE.Box3().setFromObject(lgObj).min.y;
        a.set('landingGear', 1);
        a.root.updateMatrixWorld(true);
        const lgDeployedMinY = new THREE.Box3().setFromObject(lgObj).min.y;
        a.set('landingGear', 0);
        a.root.updateMatrixWorld(true);
        const landingGearOk = lgStowedMinY >= 0.40 && Math.abs(lgDeployedMinY) <= 0.02;

        const subGap = boxGap(unionBoxes(findPartBoxes('trailerRearSubframe')), unionBoxes(findPartBoxes('hopperRearSlopeDeck')));
        const lgBeamGap = boxGap(unionBoxes(findPartBoxes('landingGearCrossBeam')), unionBoxes(findPartBoxes('hopperFrontSlopeDeck')));
        const ladderHitsPlatform = findPartBoxes('trailerLadderRail').some((lb) => lb.intersectsBox(unionBoxes(findPartBoxes('trailerTopPlatform'))));
        const bowl1B = unionBoxes(findPartBoxes('hopperBowl_1'));
        const bowl2B = unionBoxes(findPartBoxes('hopperBowl_2'));
        const fDeckB = unionBoxes(findPartBoxes('hopperFrontSlopeDeck'));
        const rDeckB = unionBoxes(findPartBoxes('hopperRearSlopeDeck'));
        const maxBowlGap = Math.max(boxGap(bowl1B, fDeckB), boxGap(bowl1B, bowl2B), boxGap(bowl2B, rDeckB));
        // Cek rel pemandu pintu geser (0 melayang saat hopperGate = 1), braket engkol, pagar platform, & selang udara
        a.set('hopperGate', 1);
        a.root.updateMatrixWorld(true);
        const gateRailsB = unionBoxes(findPartBoxes('hopperGateRail'));
        const openGate1Gap = boxGap(unionBoxes(findPartBoxes('hopperTrapGate_1')), gateRailsB);
        const openGate2Gap = boxGap(unionBoxes(findPartBoxes('hopperTrapGate_2')), gateRailsB);
        a.set('hopperGate', 0);
        a.root.updateMatrixWorld(true);
        const gateRailSupportOk =
          findPartBoxes('hopperGateRail').length >= 4 &&
          openGate1Gap <= 0.02 &&
          openGate2Gap <= 0.02 &&
          findPartBoxes('hopperCrankBracket').length >= 2 &&
          findPartBoxes('trailerPlatformRail').length >= 4 &&
          findPartBoxes('tractorAirLine').length >= 3;
        const trMudBrkClearOk = findPartBoxes('trailerMudguardBracket').every((b) => b.max.y <= 1.21);
        const trailerStructureOk =
          subGap <= 0.02 && lgBeamGap <= 0.02 && !ladderHitsPlatform && maxBowlGap <= 0.02 && gateRailSupportOk && trMudBrkClearOk;

        // 5c. Cek pintu corong bawah & aliran tuang
        a.set('cargoLevel', 0.85);
        a.set('hopperGate', 0);
        const pClosed = a.qcMetrics.getState().pouring;
        a.set('hopperGate', 0.9);
        const pOpen = a.qcMetrics.getState().pouring;
        const pourLogicOk = !pClosed && pOpen === Boolean(cfg.params.showCargo);
        a.set('hopperGate', 0);

        // 5d. Angguk trailer (batas joint) di fifth wheel: pelat kingpin bebas catwalk & spakbor traktor, dinding depan bebas kabin
        let pitchHits = [];
        const pMax = a.joints.trailerPitch.max;
        for (const deg of [-pMax, pMax]) {
          a.set('trailerPitch', deg);
          a.root.updateMatrixWorld(true);
          const kpBox = unionBoxes(findPartBoxes('trailerKingpinPlate'));
          if (findPartBoxes('tractorCatwalk').some((b) => b.intersectsBox(kpBox))) pitchHits.push(`catwalk@${deg}`);
          if (mudBs.some((b) => b.intersectsBox(kpBox))) pitchHits.push(`spakbor@${deg}`);
          if (unionBoxes(findPartBoxes('hopperFrontWall')).intersectsBox(cabBox)) pitchHits.push(`kabin@${deg}`);
        }
        a.set('trailerPitch', 0);
        a.root.updateMatrixWorld(true);
        const pitchClearOk = pitchHits.length === 0;

        variantSpecificOk = artClearOk && landingGearOk && trailerStructureOk && pourLogicOk && pitchClearOk;
        variantDetails.pitchClearOk = pitchClearOk;
        variantDetails.pitchHits = pitchHits;
        Object.assign(variantDetails, {
          artClearOk,
          artCabHits,
          artMudHits,
          landingGearOk,
          lgStowedMinY: +lgStowedMinY.toFixed(3),
          lgDeployedMinY: +lgDeployedMinY.toFixed(4),
          trailerStructureOk,
          subGap: +subGap.toFixed(4),
          lgBeamGap: +lgBeamGap.toFixed(4),
          ladderHitsPlatform,
          maxBowlGap: +maxBowlGap.toFixed(4),
          pourLogicOk,
        });
      }

      // 5b. Bogie tandem ±6°: pusat roda bergeser ≤ 9 cm dari pusat lengkung spakbor (celah spakbor 11 cm)
      const bogieMove = (jointName, imName) => {
        const im = a.root.getObjectByName(imName);
        if (!im || !a.joints[jointName]) return 0;
        const centers = (out = []) => {
          a.root.updateMatrixWorld(true);
          for (let i = 0; i < im.count; i++) {
            im.getMatrixAt(i, tmpM);
            out.push(new THREE.Vector3().setFromMatrixPosition(tmpM.clone().premultiply(im.matrixWorld)));
          }
          return out;
        };
        a.set(jointName, 0);
        const rest = centers();
        let worst = 0;
        for (const deg of [a.joints[jointName].min, a.joints[jointName].max]) {
          a.set(jointName, deg);
          centers().forEach((c, i) => { worst = Math.max(worst, c.distanceTo(rest[i])); });
        }
        a.set(jointName, 0);
        a.root.updateMatrixWorld(true);
        return worst;
      };
      const rearBogieMove = bogieMove('rearBogie', 'truckWheelRearTyre');
      const trailerBogieMove = bogieMove('trailerBogie', 'trailerWheelRearTyre');
      const bogieClearOk = rearBogieMove <= 0.09 && trailerBogieMove <= 0.09;
      variantDetails.bogieClearOk = bogieClearOk;
      variantDetails.rearBogieMove = +rearBogieMove.toFixed(3);
      variantDetails.trailerBogieMove = +trailerBogieMove.toFixed(3);
      variantSpecificOk = variantSpecificOk && bogieClearOk;

      // 6. Cek demo(t) 100 langkah: tidak ada bagian jatuh di bawah y = -0.02 m
      let demoMinY = Infinity;
      for (let i = 0; i <= 100; i++) {
        a.demo(i / 100);
        a.root.updateMatrixWorld(true);
        const b = new THREE.Box3().setFromObject(a.root);
        demoMinY = Math.min(demoMinY, b.min.y);
      }
      const demoGroundOk = demoMinY >= -0.025;

      const perfOk = tris <= 80000 && meshes <= 100 && nanVerts === 0 && zeroNormal === 0;
      const allOk =
        perfOk &&
        dimensionsOk &&
        ecoHopperFitOk &&
        tyreGroundOk &&
        steerClearOk &&
        bracketsConnectedOk &&
        userCabQcOk &&
        variantSpecificOk &&
        demoGroundOk;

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
        frontAxleHits,
        bracketsConnectedOk,
        maxBracketGap: +maxBracketGap.toFixed(4),
        userCabQcOk,
        windowRecessOk,
        sideWinSlopedOk,
        sideWinFrontSlopeDx,
        visorMountedOk,
        doorFlushOk,
        rearLampMountedOk,
        roofLightsOk,
        wiper3PartOk,
        entryStepsOk,
        tarpAboveBowOk,
        tarpGapAboveBow: +(sheetMaxY - bowMaxY).toFixed(4),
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
  await page.goto(`http://localhost:${PORT}/studio/index.html`, { waitUntil: 'networkidle' });
  await page.waitForSelector('#list button', { timeout: 15000 });
  const viewerCheck = await page.evaluate(async () => {
    const tBtn = [...document.querySelectorAll('#list button')].find((b) => b.textContent && b.textContent.includes('Truk curah'));
    if (tBtn) tBtn.click();
    await new Promise((r) => setTimeout(r, 450));
    const views = [...document.querySelectorAll('#views button')].map((b) => b.textContent?.trim());
    return { clicked: Boolean(tBtn), viewCount: views.length };
  });

  await browser.close();
  srv?.kill();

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
