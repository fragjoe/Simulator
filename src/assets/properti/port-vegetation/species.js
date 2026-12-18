// 6 jenis tumbuhan lanskap jalan & sekitar kantor pelabuhan (Three.js prosedural murni).
// Memakai LeafBatcher (kartu ranting berdaun alpha-cutout 3D melengkung) & pelepah 3D Palem Raja
// sehingga tajuk rimbun alami, bebas tembus pandang, & bayangan tanah bertekstur dedaunan asli.
import * as THREE from 'three';
import { nm } from '../../../core/helpers.js';
import { taperedTube, LeafBatcher, buildPalmFrond } from './materials.js';

function makeTrunkCurve(h, leanX, leanZ, bend, rng) {
  const midOffX = leanX * 0.42 + (rng() - 0.5) * bend;
  const midOffZ = leanZ * 0.42 + (rng() - 0.5) * bend;
  return new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(leanX * 0.14, h * 0.28, leanZ * 0.14),
    new THREE.Vector3(midOffX, h * 0.62, midOffZ),
    new THREE.Vector3(leanX, h, leanZ),
  ]);
}

// Semak penutup tanah kecil di kiri-kanan batang bila pohon ditanam di Bak Taman memanjang.
function addLongBoxUnderstory(parent, baseInfo, mats, rng) {
  if (!baseInfo.isLongBox) return;
  const lb = new LeafBatcher();
  const off = baseInfo.boxLen * 0.32;
  for (const sx of [-1, 1]) {
    const p = new THREE.Vector3(sx * off, baseInfo.rootY + 0.16, 0);
    lb.addSprigCluster(mats.leafDeep, 'understoryShrub', p, 0.34, 0.22, 0.30, rng, { cards: 7, mode: 'bush' });
    lb.addSprigCluster(mats.leafBright, 'understoryShrub', p.clone().add(new THREE.Vector3(0, 0.08, 0)), 0.26, 0.16, 0.24, rng, { cards: 5, mode: 'bush' });
  }
  lb.flushTo(parent);
}

// ============================================================================
// 1. KETAPANG KENCANA (Terminalia mantaly) — kanopi bertingkat horizontal rimbun
// ============================================================================
export function buildKetapang({ H, spread, lean, density, baseInfo, mats, rng }) {
  const staticGroup = new THREE.Group();
  staticGroup.name = 'trunkBase';
  const swayGroup = new THREE.Group();
  swayGroup.name = 'treeCanopy';
  const lb = new LeafBatcher();

  const rootY = baseInfo.rootY;
  const rBot = THREE.MathUtils.clamp(H * 0.021, 0.09, 0.23);
  const pivotH = Math.min(0.45, H * 0.08);
  const swayY = rootY + pivotH;
  swayGroup.position.y = swayY;

  const baseCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, rootY - 0.03, 0),
    new THREE.Vector3(0, rootY + pivotH * 0.5, 0),
    new THREE.Vector3(0, swayY + 0.08, 0),
  ]);
  staticGroup.add(nm('trunkLower', taperedTube(baseCurve, rBot * 1.24, rBot * 0.96, mats.bark, { tubularSeg: 6, capTop: false })));
  addLongBoxUnderstory(staticGroup, baseInfo, mats, rng);

  const topH = Math.max(2.0, H - pivotH - 0.22);
  const leanAng = rng() * Math.PI * 2;
  const leanDist = H * lean * 0.24;
  const trunkCurve = makeTrunkCurve(topH, Math.cos(leanAng) * leanDist, Math.sin(leanAng) * leanDist, H * 0.015, rng);
  swayGroup.add(nm('trunkShaft', taperedTube(trunkCurve, rBot * 0.98, Math.max(0.022, rBot * 0.16), mats.bark, { tubularSeg: 14, capTop: true })));

  // 4..5 tingkat (whorl) cabang horizontal + hamparan ranting berdaun pipih organik
  const tierCount = Math.max(3, Math.min(5, Math.round(2.8 + H * 0.22 + (density - 1) * 1.1)));
  const maxTierR = H * 0.35 * spread;

  for (let ti = 0; ti < tierCount; ti++) {
    const frac = tierCount === 1 ? 0.85 : ti / (tierCount - 1);
    const tTrunk = THREE.MathUtils.lerp(0.42, 0.95, frac);
    const origin = trunkCurve.getPointAt(tTrunk);
    const tierR = maxTierR * THREE.MathUtils.lerp(1.0, 0.38, Math.pow(frac, 0.88));
    const branches = Math.max(5, Math.round((6 + (1 - frac) * 2.5) * (0.82 + density * 0.24)));
    const phase = rng() * Math.PI * 2;

    // Daun tengah mengelilingi batang per tingkat
    lb.addSprigCluster(
      ti === tierCount - 1 ? mats.leafBright : mats.leafDeep,
      'canopyTierPad',
      origin.clone().add(new THREE.Vector3(0, 0.14, 0)),
      tierR * 0.42, 0.24, tierR * 0.42, rng,
      { cards: Math.round(7 * density), mode: 'flatPad' },
    );

    for (let bi = 0; bi < branches; bi++) {
      const ang = phase + (bi / branches) * Math.PI * 2 + (rng() - 0.5) * 0.26;
      const bLen = tierR * (0.76 + rng() * 0.28);
      const lift = bLen * (0.06 + frac * 0.08 + (rng() - 0.5) * 0.04);
      const dirX = Math.cos(ang);
      const dirZ = Math.sin(ang);

      const bCurve = new THREE.CatmullRomCurve3([
        origin.clone().add(new THREE.Vector3(dirX * 0.02, -0.02, dirZ * 0.02)),
        origin.clone().add(new THREE.Vector3(dirX * bLen * 0.52, lift * 0.58, dirZ * bLen * 0.52)),
        origin.clone().add(new THREE.Vector3(dirX * bLen, lift, dirZ * bLen)),
      ]);
      const brR = Math.max(0.015, rBot * (0.32 - frac * 0.13));
      swayGroup.add(nm('horizontalBranch', taperedTube(bCurve, brR, brR * 0.28, mats.bark, { tubularSeg: 7, radialSeg: 8 })));

      // Ranting cabang samping kiri-kanan + daun pipih bertingkat
      for (const fracB of [0.50, 0.78, 0.98]) {
        const pt = bCurve.getPointAt(fracB);
        const padR = Math.max(0.36, bLen * (0.44 - fracB * 0.08));
        const mat = fracB < 0.65 ? mats.leafDeep : (ti >= tierCount - 2 ? mats.leafBright : mats.leafMid);
        lb.addSprigCluster(
          mat,
          'canopyTierPad',
          pt.clone().add(new THREE.Vector3(0, 0.12 + (rng() - 0.5) * 0.06, 0)),
          padR, 0.22, padR, rng,
          { cards: Math.max(4, Math.round(5.5 * density)), mode: 'flatPad' },
        );
      }
    }
  }

  const tipPt = trunkCurve.getPointAt(1.0);
  lb.addSprigCluster(
    mats.leafBright, 'canopyCrownTip',
    tipPt.clone().add(new THREE.Vector3(0, 0.16, 0)),
    maxTierR * 0.30, 0.24, maxTierR * 0.30, rng,
    { cards: Math.round(6 * density), mode: 'flatPad' },
  );

  lb.flushTo(swayGroup);
  return { staticGroup, swayGroup, swayScale: 1.0 };
}

// ============================================================================
// 2. PALEM RAJA (Roystonea regia) — batang menggembung + leher hijau + pelepah 3D
// ============================================================================
export function buildRoyalPalm({ H, spread, lean, density, baseInfo, mats, rng }) {
  const staticGroup = new THREE.Group();
  staticGroup.name = 'trunkBase';
  const swayGroup = new THREE.Group();
  swayGroup.name = 'treeCanopy';

  const rootY = baseInfo.rootY;
  const rBase = THREE.MathUtils.clamp(H * 0.025, 0.14, 0.30);
  const pivotH = Math.min(0.52, H * 0.07);
  const swayY = rootY + pivotH;
  swayGroup.position.y = swayY;

  const baseCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, rootY - 0.03, 0),
    new THREE.Vector3(0, rootY + pivotH * 0.55, 0),
    new THREE.Vector3(0, swayY + 0.09, 0),
  ]);
  staticGroup.add(nm('palmRootBoss', taperedTube(baseCurve, rBase * 1.28, rBase * 1.02, mats.palmBark, { tubularSeg: 7, capTop: false })));
  addLongBoxUnderstory(staticGroup, baseInfo, mats, rng);

  const frondLen = THREE.MathUtils.clamp(H * 0.29 * spread, 1.5, 3.8);
  const shaftH = Math.max(2.2, H * 0.66 - pivotH);
  const crownshaftH = Math.max(0.85, H * 0.16);
  const leanAng = rng() * Math.PI * 2;
  const leanDist = H * lean * 0.34;

  const trunkCurve = makeTrunkCurve(shaftH, Math.cos(leanAng) * leanDist, Math.sin(leanAng) * leanDist, H * 0.02, rng);
  const palmBulge = (t) => 1 + 0.22 * Math.sin(t * Math.PI * 1.05) - 0.14 * t;
  swayGroup.add(nm('palmTrunk', taperedTube(trunkCurve, rBase * 1.02, rBase * 0.72, mats.palmBark, {
    tubularSeg: 18,
    radiusFn: palmBulge,
    capTop: true,
  })));

  const neckStart = trunkCurve.getPointAt(0.985);
  const neckTang = trunkCurve.getTangentAt(1.0).normalize();
  const neckEnd = neckStart.clone().addScaledVector(neckTang, crownshaftH);
  const neckCurve = new THREE.CatmullRomCurve3([
    neckStart,
    neckStart.clone().lerp(neckEnd, 0.5),
    neckEnd,
  ]);
  const rNeck = rBase * 0.64;
  swayGroup.add(nm('palmCrownshaft', taperedTube(neckCurve, rNeck * 1.08, rNeck * 0.82, mats.crownshaft, {
    tubularSeg: 10,
    radiusFn: (t) => 1 + 0.08 * Math.sin(t * Math.PI),
    capTop: true,
  })));

  const crownTop = neckEnd.clone().addScaledVector(neckTang, -0.06);
  const totalFronds = Math.max(14, Math.min(24, Math.round(15 + density * 6)));
  const tiers = [
    { count: Math.max(4, Math.round(totalFronds * 0.28)), pitch: -0.76, lenMul: 0.78, rise: 0.62, drop: 0.12, yOff: 0.06 },
    { count: Math.max(6, Math.round(totalFronds * 0.42)), pitch: -0.28, lenMul: 1.02, rise: 0.60, drop: 0.58, yOff: 0.00 },
    { count: Math.max(4, totalFronds - Math.round(totalFronds * 0.70)), pitch: 0.08, lenMul: 0.96, rise: 0.34, drop: 0.88, yOff: -0.08 },
  ];

  const basePhase = rng() * Math.PI * 2;
  for (let ti = 0; ti < tiers.length; ti++) {
    const td = tiers[ti];
    for (let i = 0; i < td.count; i++) {
      const yaw = basePhase + ti * 0.65 + (i / td.count) * Math.PI * 2 + (rng() - 0.5) * 0.22;
      const fLen = frondLen * td.lenMul * (0.90 + rng() * 0.18);
      const lLen = fLen * 0.22;
      const frond = buildPalmFrond(fLen, lLen, fLen * 0.22 * td.rise, fLen * 0.34 * td.drop, mats, rng);
      frond.name = 'palmFrond';
      frond.position.copy(crownTop).add(new THREE.Vector3(0, td.yOff, 0));
      frond.rotation.order = 'YXZ';
      frond.rotation.y = yaw;
      frond.rotation.x = td.pitch + (rng() - 0.5) * 0.14;
      frond.rotation.z = (rng() - 0.5) * 0.18;
      swayGroup.add(frond);
    }
  }

  return { staticGroup, swayGroup, swayScale: 1.25 };
}

// ============================================================================
// 3. GLODOKAN TIANG (Polyalthia longifolia) — kolom ramping berdaun runcing menjuntai
// ============================================================================
export function buildAshokaTree({ H, spread, lean, density, baseInfo, mats, rng }) {
  const staticGroup = new THREE.Group();
  staticGroup.name = 'trunkBase';
  const swayGroup = new THREE.Group();
  swayGroup.name = 'treeCanopy';
  const lb = new LeafBatcher();

  const rootY = baseInfo.rootY;
  const rBot = THREE.MathUtils.clamp(H * 0.020, 0.08, 0.20);
  const pivotH = Math.min(0.42, H * 0.07);
  const swayY = rootY + pivotH;
  swayGroup.position.y = swayY;

  const baseCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, rootY - 0.03, 0),
    new THREE.Vector3(0, rootY + pivotH * 0.5, 0),
    new THREE.Vector3(0, swayY + 0.08, 0),
  ]);
  staticGroup.add(nm('trunkLower', taperedTube(baseCurve, rBot * 1.20, rBot * 0.96, mats.barkDark, { tubularSeg: 6, capTop: false })));
  addLongBoxUnderstory(staticGroup, baseInfo, mats, rng);

  const topH = Math.max(2.2, H - pivotH - 0.18);
  const leanAng = rng() * Math.PI * 2;
  const leanDist = H * lean * 0.18;
  const trunkCurve = makeTrunkCurve(topH, Math.cos(leanAng) * leanDist, Math.sin(leanAng) * leanDist, H * 0.012, rng);
  swayGroup.add(nm('trunkShaft', taperedTube(trunkCurve, rBot * 0.98, 0.020, mats.barkDark, { tubularSeg: 14, capTop: true })));

  // Deretan ranting pendek & kartu daun runcing menjuntai rapat membentuk menara ramping
  const maxColR = Math.max(0.55, H * 0.145 * spread);
  const rings = Math.max(9, Math.min(16, Math.round(7 + H * 0.85)));
  const goldenAng = 2.399963;

  for (let ri = 0; ri < rings; ri++) {
    const f = ri / (rings - 1);
    const tTrunk = THREE.MathUtils.lerp(0.16, 0.97, f);
    const origin = trunkCurve.getPointAt(tTrunk);
    const env = Math.sin(Math.pow(1 - f, 0.76) * Math.PI * 0.86) * 0.85 + (1 - f) * 0.24;
    const ringR = Math.max(0.20, maxColR * Math.min(1.05, env));
    const perRing = Math.max(4, Math.round((f < 0.78 ? 6 : 4) * (0.78 + density * 0.26)));
    const stepH = (topH * 0.82) / rings;

    // Lapisan inti dalam dekat batang
    lb.addSprigCluster(
      mats.lanceDeep, 'columnFoliage',
      origin.clone().add(new THREE.Vector3(0, -stepH * 0.2, 0)),
      ringR * 0.65, stepH * 0.95, ringR * 0.65, rng,
      { cards: 4, mode: 'droop' },
    );

    for (let k = 0; k < perRing; k++) {
      const ang = ri * goldenAng + (k / perRing) * Math.PI * 2 + (rng() - 0.5) * 0.28;
      const dist = ringR * (0.48 + rng() * 0.26);
      const dropY = -Math.max(0.14, ringR * 0.36);
      const cx = origin.x + Math.cos(ang) * dist;
      const cz = origin.z + Math.sin(ang) * dist;
      const cy = origin.y + dropY * 0.45;

      if (f < 0.65 && k % 2 === 0) {
        const bCurve = new THREE.CatmullRomCurve3([
          origin.clone(),
          new THREE.Vector3(origin.x + Math.cos(ang) * dist * 0.55, origin.y + dropY * 0.2, origin.z + Math.sin(ang) * dist * 0.55),
          new THREE.Vector3(cx, cy, cz),
        ]);
        swayGroup.add(nm('droopingBranch', taperedTube(bCurve, Math.max(0.013, rBot * 0.20), 0.008, mats.barkDark, { tubularSeg: 5, radialSeg: 8 })));
      }

      const mat = f > 0.70 ? mats.lanceBright : (k % 2 === 0 ? mats.lanceMid : mats.lanceDeep);
      lb.addSprigCluster(
        mat, 'droopingFoliage',
        new THREE.Vector3(cx, cy, cz),
        Math.max(0.24, ringR * 0.55),
        Math.max(0.45, stepH * 1.15),
        Math.max(0.24, ringR * 0.55),
        rng,
        { cards: Math.max(3, Math.round(3.6 * density)), mode: 'droop' },
      );
    }
  }

  const topPt = trunkCurve.getPointAt(1.0);
  lb.addSprigCluster(
    mats.lanceBright, 'canopyCrownTip',
    topPt.clone().add(new THREE.Vector3(0, 0.26, 0)),
    Math.max(0.20, maxColR * 0.30), Math.max(0.55, H * 0.09), Math.max(0.20, maxColR * 0.30), rng,
    { cards: 5, mode: 'droop' },
  );

  lb.flushTo(swayGroup);
  return { staticGroup, swayGroup, swayScale: 0.85 };
}

// ============================================================================
// 4. TABEBUYA TEPI JALAN (Handroanthus) — cabang vas + gugusan bunga & daun alami
// ============================================================================
export function buildTabebuia({ H, spread, lean, density, tone, baseInfo, mats, rng }) {
  const staticGroup = new THREE.Group();
  staticGroup.name = 'trunkBase';
  const swayGroup = new THREE.Group();
  swayGroup.name = 'treeCanopy';
  const lb = new LeafBatcher();

  const isBlooming = tone === 'Bunga Kuning' || tone === 'Bunga Pink';
  const rootY = baseInfo.rootY;
  const rBot = THREE.MathUtils.clamp(H * 0.025, 0.10, 0.25);
  const pivotH = Math.min(0.45, H * 0.08);
  const swayY = rootY + pivotH;
  swayGroup.position.y = swayY;

  const baseCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, rootY - 0.03, 0),
    new THREE.Vector3(0, rootY + pivotH * 0.5, 0),
    new THREE.Vector3(0, swayY + 0.08, 0),
  ]);
  staticGroup.add(nm('trunkLower', taperedTube(baseCurve, rBot * 1.28, rBot * 0.98, mats.barkDark, { tubularSeg: 6, capTop: false })));
  addLongBoxUnderstory(staticGroup, baseInfo, mats, rng);

  const splitH = Math.max(1.2, H * 0.38 - pivotH);
  const leanAng = rng() * Math.PI * 2;
  const leanDist = H * lean * 0.30;
  const trunkCurve = makeTrunkCurve(splitH, Math.cos(leanAng) * leanDist, Math.sin(leanAng) * leanDist, H * 0.03, rng);
  swayGroup.add(nm('trunkShaft', taperedTube(trunkCurve, rBot * 0.98, rBot * 0.68, mats.barkDark, { tubularSeg: 10, capTop: true })));

  const forkPt = trunkCurve.getPointAt(0.95);
  const primCount = Math.max(4, Math.min(6, Math.round(4 + density * 1.0)));
  const phase = rng() * Math.PI * 2;
  const crownH = Math.max(1.8, H * 0.56);
  const crownR = H * 0.36 * spread;

  const addCanopyBunch = (pos, r) => {
    const nCards = Math.max(5, Math.round(7 * density));
    // Daun hijau menyela di inti bawah & tengah
    lb.addSprigCluster(
      isBlooming ? mats.leafMid : mats.leafDeep,
      'canopyFoliage',
      pos.clone().add(new THREE.Vector3(0, -r * 0.14, 0)),
      r * 0.92, r * 0.72, r * 0.92, rng,
      { cards: Math.max(4, Math.round(nCards * (isBlooming ? 0.55 : 0.90))), mode: 'bush' },
    );
    // Gugusan bunga bermekaran (atau daun cerah) tercampur organik di luar & puncak
    const topMat = isBlooming ? (rng() < 0.55 ? mats.blossomAccent : mats.blossomBright) : mats.leafBright;
    lb.addSprigCluster(
      topMat,
      isBlooming ? 'blossomCluster' : 'canopyFoliage',
      pos.clone().add(new THREE.Vector3((rng() - 0.5) * 0.18, r * 0.18, (rng() - 0.5) * 0.18)),
      r * 1.05, r * 0.85, r * 1.05, rng,
      { cards: Math.max(6, Math.round(nCards * (isBlooming ? 1.25 : 0.95))), mode: 'bush' },
    );
  };

  for (let i = 0; i < primCount; i++) {
    const yaw = phase + (i / primCount) * Math.PI * 2 + (rng() - 0.5) * 0.40;
    const reach = crownR * (0.56 + rng() * 0.30);
    const rise = crownH * (0.52 + rng() * 0.24);
    const dx = Math.cos(yaw);
    const dz = Math.sin(yaw);

    const pStart = forkPt.clone().add(new THREE.Vector3(0, -0.06, 0));
    const pMid = pStart.clone().add(new THREE.Vector3(dx * reach * 0.46, rise * 0.58, dz * reach * 0.46));
    const pEnd = pStart.clone().add(new THREE.Vector3(dx * reach, rise, dz * reach));
    const pCurve = new THREE.CatmullRomCurve3([pStart, pMid, pEnd]);
    const prR = rBot * (0.50 + rng() * 0.12);
    swayGroup.add(nm('primaryBranch', taperedTube(pCurve, prR, prR * 0.36, mats.barkDark, { tubularSeg: 8, radialSeg: 8 })));

    const secCount = Math.max(2, Math.round(2.4 + (density - 0.8) * 1.4));
    for (let s = 0; s < secCount; s++) {
      const sT = 0.52 + (s / Math.max(1, secCount - 1)) * 0.46;
      const sOrigin = pCurve.getPointAt(Math.min(0.98, sT));
      const sYaw = yaw + (s - (secCount - 1) * 0.5) * 0.82 + (rng() - 0.5) * 0.32;
      const sReach = crownR * (0.28 + rng() * 0.22);
      const sRise = crownH * (0.22 + rng() * 0.22);
      const sEnd = sOrigin.clone().add(new THREE.Vector3(Math.cos(sYaw) * sReach, sRise, Math.sin(sYaw) * sReach));
      const sMid = sOrigin.clone().lerp(sEnd, 0.5).add(new THREE.Vector3(0, 0.10, 0));
      const sCurve = new THREE.CatmullRomCurve3([sOrigin, sMid, sEnd]);
      swayGroup.add(nm('secondaryBranch', taperedTube(sCurve, prR * 0.42, prR * 0.15, mats.barkDark, { tubularSeg: 6, radialSeg: 8 })));

      const cR = Math.max(0.55, crownR * (0.32 + density * 0.05) * (0.85 + rng() * 0.30));
      addCanopyBunch(sEnd, cR);
      // Sub-gugus tambahan di tengah dahan sekunder agar tajuk menyatu organik tidak bolong-terpisah
      addCanopyBunch(sCurve.getPointAt(0.68), cR * 0.78);
    }
  }

  const topOrigin = forkPt.clone().add(new THREE.Vector3(0, crownH * 0.72, 0));
  const midBranch = new THREE.CatmullRomCurve3([
    forkPt.clone().add(new THREE.Vector3(0, -0.04, 0)),
    forkPt.clone().add(new THREE.Vector3((rng() - 0.5) * 0.2, crownH * 0.4, (rng() - 0.5) * 0.2)),
    topOrigin,
  ]);
  swayGroup.add(nm('primaryBranch', taperedTube(midBranch, rBot * 0.42, rBot * 0.14, mats.barkDark, { tubularSeg: 7, radialSeg: 8 })));
  addCanopyBunch(topOrigin.clone().add(new THREE.Vector3(0, crownH * 0.10, 0)), crownR * 0.48);

  lb.flushTo(swayGroup);
  return { staticGroup, swayGroup, swayScale: 1.05 };
}

// ============================================================================
// 5. TREMBESI PENEDUH PARKIR (Samanea saman) — banir akar + payung dedaunan lebar
// ============================================================================
export function buildRainTree({ H, spread, lean, density, baseInfo, mats, rng }) {
  const staticGroup = new THREE.Group();
  staticGroup.name = 'trunkBase';
  const swayGroup = new THREE.Group();
  swayGroup.name = 'treeCanopy';
  const lb = new LeafBatcher();

  const rootY = baseInfo.rootY;
  const rBot = THREE.MathUtils.clamp(H * 0.036, 0.18, 0.40);
  const pivotH = Math.min(0.62, H * 0.08);
  const swayY = rootY + pivotH;
  swayGroup.position.y = swayY;

  const baseCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, rootY - 0.03, 0),
    new THREE.Vector3(0, rootY + pivotH * 0.55, 0),
    new THREE.Vector3(0, swayY + 0.12, 0),
  ]);
  staticGroup.add(nm('trunkLower', taperedTube(baseCurve, rBot * 1.32, rBot * 1.0, mats.barkDark, { tubularSeg: 7, capTop: false })));

  const buttressCount = 5;
  const maxRootSpan = Math.min(baseInfo.soilRadius * 0.86, rBot * 2.25);
  for (let i = 0; i < buttressCount; i++) {
    const ang = (i / buttressCount) * Math.PI * 2 + (rng() - 0.5) * 0.35;
    const span = maxRootSpan * (0.78 + rng() * 0.22);
    const rCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(ang) * rBot * 0.45, swayY - 0.02, Math.sin(ang) * rBot * 0.45),
      new THREE.Vector3(Math.cos(ang) * span * 0.55, rootY + pivotH * 0.32, Math.sin(ang) * span * 0.55),
      new THREE.Vector3(Math.cos(ang) * span, rootY - 0.01, Math.sin(ang) * span),
    ]);
    staticGroup.add(nm('rootButtress', taperedTube(rCurve, rBot * 0.38, rBot * 0.14, mats.barkDark, { tubularSeg: 6, radialSeg: 8 })));
  }
  addLongBoxUnderstory(staticGroup, baseInfo, mats, rng);

  const splitH = Math.max(1.4, H * 0.32 - pivotH);
  const leanAng = rng() * Math.PI * 2;
  const leanDist = H * lean * 0.22;
  const trunkCurve = makeTrunkCurve(splitH, Math.cos(leanAng) * leanDist, Math.sin(leanAng) * leanDist, H * 0.025, rng);
  swayGroup.add(nm('trunkShaft', taperedTube(trunkCurve, rBot * 1.02, rBot * 0.80, mats.barkDark, { tubularSeg: 9, capTop: true })));

  const forkPt = trunkCurve.getPointAt(0.92);
  const umbrellaR = H * 0.56 * spread;
  const umbrellaH = Math.max(2.2, H * 0.58);
  const limbs = Math.max(5, Math.min(7, Math.round(5 + density * 1.0)));
  const phase = rng() * Math.PI * 2;

  const addUmbrellaFoliage = (pos, r, h, layer) => {
    const mat = layer === 'top' ? mats.leafBright : (layer === 'mid' ? mats.leafMid : mats.leafDeep);
    lb.addSprigCluster(mat, 'canopyUmbrella', pos, r, h, r, rng, {
      cards: Math.max(6, Math.round(7.5 * density)),
      mode: layer === 'top' ? 'flatPad' : 'bush',
    });
  };

  for (let i = 0; i < limbs; i++) {
    const yaw = phase + (i / limbs) * Math.PI * 2 + (rng() - 0.5) * 0.28;
    const dx = Math.cos(yaw);
    const dz = Math.sin(yaw);
    const reach = umbrellaR * (0.64 + rng() * 0.24);
    const rise = umbrellaH * (0.48 + rng() * 0.18);

    const p0 = forkPt.clone().add(new THREE.Vector3(0, -0.08, 0));
    const p1 = p0.clone().add(new THREE.Vector3(dx * reach * 0.45, rise * 0.62, dz * reach * 0.45));
    const p2 = p0.clone().add(new THREE.Vector3(dx * reach, rise, dz * reach));
    const limbCurve = new THREE.CatmullRomCurve3([p0, p1, p2]);
    const limbR = rBot * (0.48 + rng() * 0.08);
    swayGroup.add(nm('umbrellaLimb', taperedTube(limbCurve, limbR, limbR * 0.34, mats.barkDark, { tubularSeg: 9, radialSeg: 8 })));

    for (const side of [-1, 1]) {
      const sOrig = limbCurve.getPointAt(0.60 + rng() * 0.16);
      const sYaw = yaw + side * (0.50 + rng() * 0.20);
      const sLen = umbrellaR * (0.30 + rng() * 0.12);
      const sEnd = sOrig.clone().add(new THREE.Vector3(Math.cos(sYaw) * sLen, umbrellaH * 0.20, Math.sin(sYaw) * sLen));
      const sCurve = new THREE.CatmullRomCurve3([sOrig, sOrig.clone().lerp(sEnd, 0.5).add(new THREE.Vector3(0, 0.16, 0)), sEnd]);
      swayGroup.add(nm('secondaryBranch', taperedTube(sCurve, limbR * 0.44, limbR * 0.16, mats.barkDark, { tubularSeg: 6, radialSeg: 8 })));

      const cR = Math.max(0.85, umbrellaR * 0.30);
      addUmbrellaFoliage(sEnd.clone().add(new THREE.Vector3(0, 0.18, 0)), cR, cR * 0.48, 'low');
      addUmbrellaFoliage(sEnd.clone().add(new THREE.Vector3(0, 0.48, 0)), cR * 0.90, cR * 0.38, 'mid');
    }

    const endR = Math.max(0.90, umbrellaR * 0.32);
    addUmbrellaFoliage(p2.clone().add(new THREE.Vector3(dx * 0.18, 0.28, dz * 0.18)), endR, endR * 0.44, 'mid');
    addUmbrellaFoliage(p2.clone().add(new THREE.Vector3(dx * 0.10, 0.60, dz * 0.10)), endR * 0.85, endR * 0.34, 'top');
  }

  const crownCenter = forkPt.clone().add(new THREE.Vector3(0, umbrellaH * 0.74, 0));
  const cCurve = new THREE.CatmullRomCurve3([
    forkPt.clone().add(new THREE.Vector3(0, -0.05, 0)),
    forkPt.clone().add(new THREE.Vector3(0, umbrellaH * 0.42, 0)),
    crownCenter,
  ]);
  swayGroup.add(nm('umbrellaLimb', taperedTube(cCurve, rBot * 0.44, rBot * 0.16, mats.barkDark, { tubularSeg: 7, radialSeg: 8 })));
  addUmbrellaFoliage(crownCenter.clone().add(new THREE.Vector3(0, 0.08, 0)), umbrellaR * 0.55, umbrellaH * 0.32, 'mid');
  addUmbrellaFoliage(crownCenter.clone().add(new THREE.Vector3(0, 0.42, 0)), umbrellaR * 0.48, umbrellaH * 0.24, 'top');

  lb.flushTo(swayGroup);
  return { staticGroup, swayGroup, swayScale: 0.72 };
}

// ============================================================================
// 6. SEMAK PANGKAS & TANAMAN POT KANTOR (Pucuk Merah / Perdu Median rimbun dari dasar)
// ============================================================================
export function buildOfficeShrub({ H, spread, lean, density, tone, baseInfo, mats, rng }) {
  const staticGroup = new THREE.Group();
  staticGroup.name = 'shrubBase';
  const swayGroup = new THREE.Group();
  swayGroup.name = 'shrubCanopy';
  const lb = new LeafBatcher();

  const hasAccent = tone === 'Pucuk Merah' || tone === 'Bunga Kuning' || tone === 'Bunga Pink';
  const isBlossom = tone === 'Bunga Kuning' || tone === 'Bunga Pink';
  const rootY = baseInfo.rootY;
  const shH = THREE.MathUtils.clamp(H, 0.55, 2.4);
  const pivotH = Math.min(0.10, shH * 0.08);
  const swayY = rootY + pivotH;
  swayGroup.position.y = swayY;

  // Di Bak Taman memanjang: 3 rumpun rimbun padat hampir menyatu sepanjang bak; selain itu 1 rumpun penuh
  const centers = baseInfo.isLongBox
    ? [-baseInfo.boxLen * 0.31, 0, baseInfo.boxLen * 0.31]
    : [0];

  const baseSpreadR = baseInfo.isLongBox
    ? Math.min(baseInfo.soilRadius * 1.15, baseInfo.boxLen * 0.23)
    : Math.max(0.42, Math.min(shH * 0.56 * spread, Math.max(0.75, baseInfo.soilRadius * 1.38)));

  for (let ci = 0; ci < centers.length; ci++) {
    const cx = centers[ci];
    const hMul = centers.length > 1 ? (ci === 1 ? 1.05 : 0.92 + rng() * 0.08) : 1.0;
    const localH = Math.max(0.42, (shH - pivotH) * 0.85 * hMul);
    const localR = baseSpreadR * (0.95 + rng() * 0.12);

    // 4 batang kayu pendek di dalam rumpun menancap ke tanah
    for (let st = 0; st < 4; st++) {
      const a = (st / 4) * Math.PI * 2 + rng() * 0.5;
      const ox = cx + Math.cos(a) * localR * 0.16;
      const oz = Math.sin(a) * localR * 0.16;
      const stemCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(ox, rootY - 0.03, oz),
        new THREE.Vector3(ox + Math.cos(a) * 0.06, swayY + localH * 0.30, oz + Math.sin(a) * 0.06),
      ]);
      staticGroup.add(nm('shrubStem', taperedTube(stemCurve, 0.026, 0.014, mats.bark, { tubularSeg: 4, radialSeg: 8 })));
    }

    const leanOffX = Math.cos(ci * 1.7 + 0.5) * localH * lean * 0.14;
    const leanOffZ = Math.sin(ci * 1.7 + 0.5) * localH * lean * 0.14;

    // Batas bawah daun di ruang swayGroup agar tidak pernah menembus bawah tanah (y = 0) saat bergoyang
    const leafMinY = Math.max(-pivotH + 0.04, -swayY + 0.05);

    // Lapisan bawah rimbun langsung menutup tanah bak (tidak melayang di atas batang kurus!)
    lb.addSprigCluster(
      mats.leafDeep, 'shrubBody',
      new THREE.Vector3(cx, localH * 0.28, 0),
      localR * 1.02, localH * 0.40, localR * 0.98, rng,
      { cards: Math.max(8, Math.round(9 * density)), mode: 'bush', minY: leafMinY },
    );

    // Lapisan tengah penuh hijau segar
    lb.addSprigCluster(
      mats.leafMid, 'shrubBody',
      new THREE.Vector3(cx + leanOffX * 0.4, localH * 0.54, leanOffZ * 0.4),
      localR * 0.96, localH * 0.40, localR * 0.92, rng,
      { cards: Math.max(8, Math.round(9 * density)), mode: 'bush', minY: leafMinY },
    );

    // Lapisan atas & pucuk daun merah / bunga bermekaran alami menyembul di mahkota atas
    const shootMat = isBlossom ? mats.blossomAccent : (hasAccent ? mats.leafAccent : mats.leafBright);
    const shootMat2 = isBlossom ? mats.blossomBright : (hasAccent ? mats.leafBright : mats.leafMid);
    lb.addSprigCluster(
      shootMat2, hasAccent ? 'shrubShoot' : 'shrubBody',
      new THREE.Vector3(cx + leanOffX * 0.7, localH * 0.76, leanOffZ * 0.7),
      localR * 0.76, localH * 0.34, localR * 0.74, rng,
      { cards: Math.max(6, Math.round(7 * density)), mode: 'bush', minY: leafMinY },
    );
    lb.addSprigCluster(
      shootMat, hasAccent ? 'shrubShoot' : 'shrubCrown',
      new THREE.Vector3(cx + leanOffX, localH * 0.92, leanOffZ),
      localR * 0.54, localH * 0.26, localR * 0.52, rng,
      { cards: Math.max(5, Math.round(6 * density)), mode: 'bush', minY: leafMinY },
    );
  }

  lb.flushTo(swayGroup);
  return { staticGroup, swayGroup, swayScale: 0.50 };
}
