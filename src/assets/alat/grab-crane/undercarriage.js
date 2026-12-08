// Submodul rangka bawah (undercarriage), 14–16 bogie ban ganda dapat berbelok, tangga akses,
// dan 4 lengan outrigger X berdongkrak hidrolik untuk G Grab Crane Pelabuhan (REF-013 📐/👤).
import * as THREE from 'three';
import { M } from '../../../core/materials.js';
import {
  rbox,
  cyl,
  lathe,
  extrude,
  ibeam,
  pipeBetween,
  gussetPlate,
  BEVEL_PRESET,
  at,
  nm,
  pivot,
  decal,
  canvasTexture,
  mergeStaticByMaterial,
} from '../../../core/helpers.js';

const PI = Math.PI;

// Tekstur chevron kuning-hitam deterministik untuk bumper & counterweight (📐 keselamatan pelabuhan).
export function createChevronTexture() {
  const tex = canvasTexture(256, 64, (g, w, h) => {
    g.fillStyle = '#dfa60c';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#1b1e23';
    for (let x = -h; x < w + h; x += 32) {
      g.beginPath();
      g.moveTo(x, h);
      g.lineTo(x + 16, h);
      g.lineTo(x + 16 + h, 0);
      g.lineTo(x + h, 0);
      g.closePath();
      g.fill();
    }
  });
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

// Tekstur papan rambu keselamatan industri (SWL / DANGER TAIL SWING).
export function createPlacardTexture(text, bg = '#1b1e23', fg = '#f0b829') {
  return canvasTexture(512, 96, (g, w, h) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = fg;
    g.lineWidth = 6;
    g.strokeRect(7, 7, w - 14, h - 14);
    g.fillStyle = fg;
    g.font = '800 38px Inter, Arial, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, w / 2, h / 2 + 2);
  });
}

// Helper pagar pipa bulat (pipeBetween) dengan tiang terikat rapat ke permukaan lantai (R-MATE-02).
export function addPipeHandrail(parent, pts, mat, { height = 1.05, postStep = 1.6, name = 'safetyHandrail' } = {}) {
  for (let i = 0; i < pts.length - 1; i++) {
    const a = new THREE.Vector3(...pts[i]);
    const b = new THREE.Vector3(...pts[i + 1]);
    const segLen = a.distanceTo(b);
    if (segLen < 0.05) continue;
    const n = Math.max(1, Math.round(segLen / postStep));
    for (let k = 0; k <= n; k++) {
      if (i > 0 && k === 0) continue;
      const p = a.clone().lerp(b, k / n);
      parent.add(
        pipeBetween(
          new THREE.Vector3(p.x, p.y - 0.02, p.z),
          new THREE.Vector3(p.x, p.y + height, p.z),
          0.024,
          mat,
          `${name}Post`,
          6
        )
      );
    }
    parent.add(
      pipeBetween(
        new THREE.Vector3(a.x, a.y + height, a.z),
        new THREE.Vector3(b.x, b.y + height, b.z),
        0.026,
        mat,
        `${name}Top`,
        6
      )
    );
    parent.add(
      pipeBetween(
        new THREE.Vector3(a.x, a.y + height * 0.52, a.z),
        new THREE.Vector3(b.x, b.y + height * 0.52, b.z),
        0.020,
        mat,
        `${name}Mid`,
        6
      )
    );
  }
}

// Geometri gabungan 1 pasang ban karet profil lathe + 1 pasang velg + 1 pasang hub/poros (untuk InstancedMesh 14–16 bogie).
function buildBogieWheelGeometries(wheelR, tireW, dualGap) {
  const off = (tireW + dualGap) * 0.5;
  const hw = tireW * 0.5;
  const rimR = wheelR * 0.52;

  // Profil ban pneumatik heavy-duty (R-FORM-01, titik terendah tepat r = wheelR)
  const tyreProf = [
    [rimR - 0.01, -hw * 0.78],
    [rimR + (wheelR - rimR) * 0.38, -hw * 0.96],
    [wheelR - 0.06, -hw * 0.98],
    [wheelR - 0.016, -hw * 0.84],
    [wheelR, -hw * 0.62],
    [wheelR, -hw * 0.14],
    [wheelR - 0.014, 0.0],
    [wheelR, +hw * 0.14],
    [wheelR, +hw * 0.62],
    [wheelR - 0.016, +hw * 0.84],
    [wheelR - 0.06, +hw * 0.98],
    [rimR + (wheelR - rimR) * 0.38, +hw * 0.96],
    [rimR - 0.01, +hw * 0.78],
  ];

  const rimProf = [
    [0.08, -hw * 0.48],
    [rimR * 0.72, -hw * 0.48],
    [rimR + 0.01, -hw * 0.82],
    [rimR * 0.94, -hw * 0.65],
    [rimR * 0.94, +hw * 0.65],
    [rimR + 0.01, +hw * 0.82],
    [rimR * 0.72, +hw * 0.48],
    [0.08, +hw * 0.48],
  ];

  const tyreG = new THREE.Group();
  const rimG = new THREE.Group();
  const hubG = new THREE.Group();

  for (const dz of [-off, +off]) {
    const t = lathe(tyreProf, M.rubber, 14);
    t.rotation.x = PI / 2;
    tyreG.add(at(t, 0, 0, dz));

    const r = lathe(rimProf, M.steel, 12);
    r.rotation.x = PI / 2;
    rimG.add(at(r, 0, 0, dz));

    const hub = cyl(wheelR * 0.22, wheelR * 0.24, tireW * 0.92, M.darkSteel, 8);
    hub.rotation.x = PI / 2;
    hubG.add(at(hub, 0, 0, dz));

    // 6 mur roda melingkar agar putaran ban terlihat jelas saat travel
    const lugR = wheelR * 0.34;
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * PI * 2;
      const lug = cyl(0.022, 0.022, tireW * 0.74, M.darkSteel, 5);
      lug.rotation.x = PI / 2;
      hubG.add(at(lug, Math.cos(a) * lugR, Math.sin(a) * lugR, dz));
    }
  }
  const axle = cyl(0.14, 0.14, tireW * 2 + dualGap + 0.12, M.darkSteel, 8);
  axle.rotation.x = PI / 2;
  hubG.add(axle);

  mergeStaticByMaterial(tyreG, 'bogieTyre');
  mergeStaticByMaterial(rimG, 'bogieRim');
  mergeStaticByMaterial(hubG, 'bogieHub');

  return {
    tyreGeo: tyreG.children[0].geometry,
    rimGeo: rimG.children[0].geometry,
    hubGeo: hubG.children[0].geometry,
  };
}

// Geometri garpu suspensi + cincin kemudi bogie (menggantung dari dasar dek atas ke poros y = wheelR).
function buildBogieForkGeometry(wheelR, mountTopY) {
  const g = new THREE.Group();
  const forkTop = mountTopY - wheelR; // jarak vertikal dari pusat poros ke bawah sasis

  // Cincin bantalan kemudi atas yang menempel rapat ke sasis
  g.add(at(cyl(0.26, 0.28, 0.16, M.darkSteel, 10), 0, forkTop - 0.06, 0));

  // Pelat garpu melengkung (extrude, R-FORM-01) di celah tengah antara ban ganda
  const s = new THREE.Shape();
  s.moveTo(-0.32, forkTop - 0.10);
  s.lineTo(+0.32, forkTop - 0.10);
  s.lineTo(+0.22, 0);
  s.absarc(0, 0, 0.22, 0, PI, true);
  s.lineTo(-0.32, forkTop - 0.10);
  s.closePath();
  const fork = extrude(s, 0.10, M.darkSteel, { bevel: 0.01, curveSegments: 6, bevelSegments: 1 });
  fork.geometry.translate(0, 0, -0.05);
  g.add(fork);

  // Rumah silinder suspensi hidrolik vertikal di atas garpu
  g.add(at(cyl(0.14, 0.16, Math.max(0.25, forkTop - 0.35), M.darkSteel, 8), 0, forkTop * 0.56, 0));

  mergeStaticByMaterial(g, 'bogieFork');
  return g.children[0].geometry;
}

export function buildUndercarriage(spec, mats) {
  const {
    chassisL,
    totalL,
    chassisW,
    clearance,
    deckY,
    deckBotY,
    slewY,
    axleLines,
    trackW,
    wheelR,
    tireW,
    dualGap,
    outriggerSpan,
    tailR,
  } = spec;

  const root = new THREE.Group();
  root.name = 'undercarriage';

  // --- 1. Rangka Sasis Statis, Bumper, Tangga Akses & Cincin Putar ---
  const chassisStatic = new THREE.Group();
  chassisStatic.name = 'chassisFrame';

  // Tulang punggung tengah ramping (dirancang dari trackW agar 14–16 bogie bebas putar ±90° carousel 0 tembus!)
  const spineH = deckY - clearance;
  const spineW = Math.min(2.60, trackW - 2.08); // LHM 550 & 420: 2.60 m (±1.30 m) -> >= 15–30 cm bebas ban saat belok 90°!
  chassisStatic.add(
    nm('chassisSpine', at(rbox(chassisL, spineH, spineW, mats.chassis, BEVEL_PRESET.structural), 0, clearance + spineH * 0.5, 0))
  );
  const upperDeckH = deckY - deckBotY;
  chassisStatic.add(
    nm('chassisDeck', at(rbox(chassisL, upperDeckH, chassisW, mats.chassis, BEVEL_PRESET.structural), 0, deckBotY + upperDeckH * 0.5, 0))
  );
  // Balok I-beam pinggir dek kiri-kanan & pengaku melintang (R-FORM-01)
  for (const sz of [-1, 1]) {
    chassisStatic.add(
      nm(
        'chassisSideBeam',
        at(ibeam(0.28, upperDeckH * 0.92, chassisL - 0.1, mats.chassis, { axis: 'x' }), 0, deckBotY + upperDeckH * 0.48, sz * (chassisW * 0.5 - 0.16))
      )
    );
  }
  // Lapisan lantai anti-selip kisi di atas dek sasis
  chassisStatic.add(
    nm('chassisDeckGrating', at(rbox(chassisL - 0.6, 0.04, chassisW - 0.6, M.grating, { bevel: 0.005, seg: 1 }), 0, deckY + 0.01, 0))
  );

  // Bumper depan & belakang (+X, -X) + lampu kerja + lampu suar amber di 4 sudut
  const bumperLen = (totalL - chassisL) * 0.5;
  const chevronTex = createChevronTexture();
  for (const sx of [-1, 1]) {
    const bx = sx * (chassisL * 0.5 + bumperLen * 0.5);
    chassisStatic.add(
      nm('chassisBumper', at(rbox(bumperLen, 0.90, chassisW - 0.2, M.darkSteel, BEVEL_PRESET.steel), bx, 1.32, 0))
    );
    // Pelat sambung gusset dari bumper ke sasis
    for (const sz of [-2.0, 0, 2.0]) {
      chassisStatic.add(
        nm('chassisBumperBrace', at(rbox(0.42, 0.60, 0.24, M.darkSteel, BEVEL_PRESET.plate), sx * (chassisL * 0.5), 1.60, sz))
      );
    }
    // Strip chevron bahaya di wajah bumper
    const chev = decal(chassisW - 0.4, 0.46, chevronTex, { transparent: false });
    chev.position.set(sx * (totalL * 0.5 + 0.012), 1.32, 0);
    chev.rotation.y = sx > 0 ? PI / 2 : -PI / 2;
    root.add(nm('chassisChevron', chev));

    // Lampu utama (+X) & lampu belakang (-X)
    const lampMat = sx > 0 ? mats.headlamp : mats.taillamp;
    for (const sz of [-chassisW * 0.38, chassisW * 0.38]) {
      const housing = rbox(0.10, 0.24, 0.42, M.darkSteel, BEVEL_PRESET.plate);
      chassisStatic.add(nm('chassisLampHousing', at(housing, sx * (totalL * 0.5 + 0.02), 1.44, sz)));
      const lens = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.16, 0.32), lampMat);
      root.add(nm(sx > 0 ? 'chassisHeadlamp' : 'chassisTaillamp', at(lens, sx * (totalL * 0.5 + 0.065), 1.44, sz)));
    }

    // Lampu suar amber di 4 sudut atas dek
    for (const sz of [-1, 1]) {
      const post = cyl(0.05, 0.07, 0.18, M.darkSteel, 8);
      chassisStatic.add(nm('chassisBeaconBase', at(post, sx * (chassisL * 0.5 - 0.32), deckY + 0.09, sz * (chassisW * 0.5 - 0.28))));
      const dome = cyl(0.075, 0.09, 0.16, mats.amberBeacon, 10);
      root.add(nm('chassisBeacon', at(dome, sx * (chassisL * 0.5 - 0.32), deckY + 0.25, sz * (chassisW * 0.5 - 0.28))));
    }
  }

  // Papan rambu bahaya "DANGER: TAIL SWING" di kedua sisi sasis
  const warnTex = createPlacardTexture(`DANGER: TAIL SWING ${tailR.toFixed(1)} m`);
  for (const sz of [-1, 1]) {
    const sign = decal(4.2, 0.42, warnTex, { transparent: false });
    sign.position.set(0, deckBotY + upperDeckH * 0.52, sz * (chassisW * 0.5 + 0.015));
    sign.rotation.y = sz > 0 ? 0 : PI;
    root.add(nm('chassisPlacard', sign));
  }

  // Tangga akses samping di kedua sisi (-Z & +Z) di tengah sasis (x = -1.15 .. +1.15 m, bebas outrigger!)
  const stX0 = -1.15;
  const stX1 = 1.15;
  const stairGroup = new THREE.Group();
  stairGroup.name = 'chassisStair';
  for (const side of [-1, 1]) {
    const zDeckEdge = side * (chassisW * 0.5);
    const szIn = zDeckEdge + side * 0.06;
    const szOut = zDeckEdge + side * 0.72;
    const zMid = (szIn + szOut) * 0.5;
    const stepW = Math.abs(szOut - szIn);

    const stepCount = 9;
    for (let s = 0; s < stepCount; s++) {
      const t = s / (stepCount - 1);
      const sy = 0.42 + t * (deckY - 0.50);
      const sx = THREE.MathUtils.lerp(stX0, stX1, t);
      stairGroup.add(
        nm('chassisStairStep', at(rbox(0.28, 0.045, stepW, M.grating, { bevel: 0.004, seg: 1 }), sx, sy, zMid))
      );
    }
    // Stringer miring + konsol ikat ke dinding sasis (R-MATE-02)
    for (const sz of [szIn, szOut]) {
      stairGroup.add(
        pipeBetween(
          new THREE.Vector3(stX0 - 0.16, 0.34, sz),
          new THREE.Vector3(stX1 + 0.12, deckY - 0.02, sz),
          0.045,
          M.darkSteel,
          'chassisStairStringer',
          6
        )
      );
      stairGroup.add(
        pipeBetween(
          new THREE.Vector3(stX0 - 0.16, 1.32, sz),
          new THREE.Vector3(stX1 + 0.12, deckY + 0.98, sz),
          0.024,
          M.safetyYel,
          'chassisStairRail',
          6
        )
      );
      stairGroup.add(
        pipeBetween(
          new THREE.Vector3(stX0 - 0.16, 0.34, sz),
          new THREE.Vector3(stX0 - 0.16, 1.32, sz),
          0.024,
          M.safetyYel,
          'chassisStairPost',
          6
        )
      );
      stairGroup.add(
        pipeBetween(
          new THREE.Vector3(stX1 + 0.12, deckY - 0.02, sz),
          new THREE.Vector3(stX1 + 0.12, deckY + 0.98, sz),
          0.024,
          M.safetyYel,
          'chassisStairPost',
          6
        )
      );
    }
    // Konsol penopang bawah tangga ke tulang sasis agar 0 melayang
    stairGroup.add(
      pipeBetween(
        new THREE.Vector3(stX0 - 0.10, 0.38, szOut),
        new THREE.Vector3(stX0 - 0.10, 0.96, side * (spineW * 0.5 - 0.05)),
        0.036,
        M.darkSteel,
        'chassisStairBrace',
        6
      )
    );
    stairGroup.add(
      pipeBetween(
        new THREE.Vector3(stX1 + 0.10, deckY - 0.06, szOut),
        new THREE.Vector3(stX1 + 0.10, deckBotY + 0.06, zDeckEdge - side * 0.04),
        0.036,
        M.darkSteel,
        'chassisStairBrace',
        6
      )
    );
    // Bordes atas tangga menyatu ke tepi dek
    stairGroup.add(
      nm(
        'chassisStairLanding',
        at(rbox(0.68, 0.07, stepW + 0.10, M.grating, { bevel: 0.006, seg: 1 }), stX1 + 0.24, deckY - 0.02, zMid - side * 0.03)
      )
    );
    // Pagar pinggir dek sasis dengan celah masuk tangga (x = 0.85 .. 1.65)
    const railZ = side * (chassisW * 0.5 - 0.14);
    const xLim = chassisL * 0.5 - 0.25;
    addPipeHandrail(stairGroup, [[-xLim, deckY, railZ], [0.85, deckY, railZ]], M.safetyYel, {
      height: 1.0,
      postStep: 1.7,
      name: 'chassisDeckRail',
    });
    addPipeHandrail(stairGroup, [[1.65, deckY, railZ], [xLim, deckY, railZ]], M.safetyYel, {
      height: 1.0,
      postStep: 1.7,
      name: 'chassisDeckRail',
    });
  }
  chassisStatic.add(stairGroup);

  // Pedestal cincin putar (slewing pedestal, y = deckY .. slewY) + flens baut keliling
  const pedH = slewY - deckY;
  chassisStatic.add(
    nm('slewingPedestal', at(cyl(2.35, 2.68, pedH, M.darkSteel, 24), 0, deckY + pedH * 0.5, 0))
  );
  chassisStatic.add(
    nm('slewingFlangeRing', at(cyl(2.48, 2.48, 0.14, M.steel, 24), 0, slewY - 0.08, 0))
  );
  // 16 rusuk gusset keliling pedestal cincin putar (R-FORM-01)
  for (let k = 0; k < 16; k++) {
    const a = (k / 16) * PI * 2;
    const rib = rbox(0.42, pedH - 0.14, 0.09, M.darkSteel, BEVEL_PRESET.plate);
    rib.position.set(Math.cos(a) * 2.52, deckY + pedH * 0.46, Math.sin(a) * 2.52);
    rib.rotation.y = -a;
    chassisStatic.add(nm('slewingPedestalRib', rib));
  }

  // Braket engsel 4 outrigger yang menempel kokoh ke sisi luar sasis (R-MATE-01)
  const hingeX = 2.2;
  const hingeY = 2.18;
  const hingeZ = chassisW * 0.5 + 0.62; // 3.82 m (LHM 550) / 3.62 m (LHM 420) — bersih total dari garpu bogie saat terlipat!
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const zInner = sz * (chassisW * 0.5 - 0.08);
      const zOuter = sz * hingeZ;
      const bLen = Math.abs(zOuter - zInner) + 0.36;
      const zMid = (zInner + zOuter) * 0.5;
      chassisStatic.add(
        nm('outriggerHingeBracket', at(rbox(0.95, 0.78, bLen, M.darkSteel, BEVEL_PRESET.steel), sx * hingeX, hingeY, zMid))
      );
      // Pin engsel vertikal outrigger
      chassisStatic.add(
        nm('outriggerHingePin', at(cyl(0.14, 0.14, 1.05, M.steel, 10), sx * hingeX, hingeY, zOuter))
      );
      // Gusset segitiga bawah penguat braket engsel
      const gPl = gussetPlate(0.46, 0.46, 0.12, M.darkSteel, { bevel: 0.006 });
      gPl.position.set(sx * hingeX, hingeY - 0.36, zInner);
      gPl.rotation.y = sz > 0 ? -PI / 2 : PI / 2;
      gPl.rotation.x = PI;
      chassisStatic.add(nm('outriggerHingeGusset', gPl));
    }
  }

  mergeStaticByMaterial(chassisStatic, 'chassisFrame', { recursive: true });
  root.add(chassisStatic);

  // --- 2. 14–16 Bogie Ban Ganda (InstancedMesh: hanya 4 draw call total!) ---
  const axleSpan = chassisL - 4.0;
  const axleXs = [];
  for (let i = 0; i < axleLines; i++) {
    const t = axleLines > 1 ? i / (axleLines - 1) : 0.5;
    axleXs.push(THREE.MathUtils.lerp(axleSpan * 0.5, -axleSpan * 0.5, t));
  }
  const halfTrack = trackW * 0.5;
  const bogies = [];
  for (const ax of axleXs) {
    for (const sz of [-1, 1]) {
      bogies.push({ x: ax, y: wheelR, z: sz * halfTrack, steer: 0, spin: 0 });
    }
  }

  const { tyreGeo, rimGeo, hubGeo } = buildBogieWheelGeometries(wheelR, tireW, dualGap);
  const forkGeo = buildBogieForkGeometry(wheelR, deckBotY + 0.05);

  const count = bogies.length;
  const forkIM = nm('bogieFork', new THREE.InstancedMesh(forkGeo, M.darkSteel, count));
  const tyreIM = nm('bogieTyre', new THREE.InstancedMesh(tyreGeo, M.rubber, count));
  const rimIM = nm('bogieRim', new THREE.InstancedMesh(rimGeo, M.steel, count));
  const hubIM = nm('bogieHub', new THREE.InstancedMesh(hubGeo, M.darkSteel, count));
  for (const im of [forkIM, tyreIM, rimIM, hubIM]) {
    im.castShadow = true;
    im.receiveShadow = true;
    im.frustumCulled = false;
    root.add(im);
  }

  const _mPos = new THREE.Vector3();
  const _mQuat = new THREE.Quaternion();
  const _mEuler = new THREE.Euler(0, 0, 0, 'YXZ');
  const _mScale = new THREE.Vector3(1, 1, 1);
  const _mMat = new THREE.Matrix4();

  const syncBogies = () => {
    for (let i = 0; i < bogies.length; i++) {
      const b = bogies[i];
      _mPos.set(b.x, b.y, b.z);
      // Garpu kemudi hanya berputar pada Y
      _mEuler.set(0, b.steer, 0, 'YXZ');
      _mQuat.setFromEuler(_mEuler);
      _mMat.compose(_mPos, _mQuat, _mScale);
      forkIM.setMatrixAt(i, _mMat);

      // Roda berputar kemudi (Y) lalu gelinding (Z)
      _mEuler.set(0, b.steer, b.spin, 'YXZ');
      _mQuat.setFromEuler(_mEuler);
      _mMat.compose(_mPos, _mQuat, _mScale);
      tyreIM.setMatrixAt(i, _mMat);
      rimIM.setMatrixAt(i, _mMat);
      hubIM.setMatrixAt(i, _mMat);
    }
    forkIM.instanceMatrix.needsUpdate = true;
    tyreIM.instanceMatrix.needsUpdate = true;
    rimIM.instanceMatrix.needsUpdate = true;
    hubIM.instanceMatrix.needsUpdate = true;
  };

  // --- 3. 4 Lengan Outrigger X + Dongkrak Hidrolik + Pelat Alas (R-PART-01) ---
  const halfSpan = outriggerSpan * 0.5;
  const dxOut = halfSpan - hingeX;
  const dzOut = halfSpan - hingeZ;
  const armL = Math.hypot(dxOut, dzOut);
  const deployAngle = Math.atan2(dzOut, dxOut);
  const padLenX = 2.40; // ❓ pelat alas baja penyebar beban (bersih saat terlipat)
  const padWidZ = 1.84; // ❓ inner edge saat terlipat: hingeZ - 0.92 >= 2.70..2.90 m (bersih dari garpu bogie!)
  const padH = 0.24;
  const stowedPadBottomY = 1.68; // +16 cm di atas puncak ban (1.52 m) & -13 cm di bawah deckBotY!

  const outriggerConfigs = [
    { id: 1, sx: +1, sz: +1, sign: -1 }, // Depan-Laut
    { id: 2, sx: +1, sz: -1, sign: +1 }, // Depan-Darat
    { id: 3, sx: -1, sz: +1, sign: +1 }, // Belakang-Laut
    { id: 4, sx: -1, sz: -1, sign: -1 }, // Belakang-Darat
  ];

  const outriggerArms = [];
  const outriggerJacks = [];
  const outriggerPivots = [];

  for (const cfg of outriggerConfigs) {
    const armG = pivot(`outriggerArm_${cfg.id}`, cfg.sx * hingeX, hingeY, cfg.sz * hingeZ);
    armG.userData = cfg;
    root.add(armG);

    const armStatic = new THREE.Group();
    const xEnd = cfg.sx * armL;
    // Balok lengan utama kotak baja ber-pengaku + rumah dongkrak vertikal ber-flens
    armStatic.add(
      nm('outriggerBeam', at(rbox(armL, 0.62, 0.56, mats.chassis, BEVEL_PRESET.structural), xEnd * 0.5, 0, 0))
    );
    // Flens atas-bawah lengan (kesan box-girder struktural nyata)
    for (const sy of [-0.32, +0.32]) {
      armStatic.add(
        nm('outriggerBeamFlange', at(rbox(armL + 0.12, 0.06, 0.64, M.darkSteel, BEVEL_PRESET.plate), xEnd * 0.5, sy, 0))
      );
    }
    // Rumah engsel & rumah silinder dongkrak di ujung lengan
    armStatic.add(nm('outriggerPivotBoss', at(cyl(0.36, 0.36, 0.76, M.darkSteel, 14), 0, 0, 0)));
    armStatic.add(nm('outriggerJackHousing', at(cyl(0.35, 0.35, 1.24, M.darkSteel, 16), xEnd, -0.14, 0)));
    armStatic.add(nm('outriggerJackFlange', at(cyl(0.42, 0.42, 0.10, M.steel, 16), xEnd, +0.46, 0)));
    armStatic.add(nm('outriggerJackFlange', at(cyl(0.40, 0.40, 0.10, M.steel, 16), xEnd, -0.74, 0)));

    mergeStaticByMaterial(armStatic, `outriggerArm_${cfg.id}`);
    armG.add(armStatic);

    // Grup dongkrak & pelat alas yang turun vertikal
    const jackG = pivot(`outriggerPad_${cfg.id}`, xEnd, stowedPadBottomY - hingeY + padH, 0);
    armG.add(jackG);

    const padStatic = new THREE.Group();
    // Pelat alas kuning keselamatan + rusuk baja atas + rumah sendi bola
    padStatic.add(
      nm('outriggerPadPlate', at(rbox(padLenX, padH, padWidZ, M.safetyYel, BEVEL_PRESET.structural), 0, -padH * 0.5, 0))
    );
    padStatic.add(
      nm('outriggerPadCollar', at(rbox(0.84, 0.14, 0.84, M.darkSteel, BEVEL_PRESET.steel), 0, 0.06, 0))
    );
    for (const rdx of [-0.68, +0.68]) {
      padStatic.add(nm('outriggerPadRib', at(rbox(0.54, 0.09, 0.12, M.darkSteel, BEVEL_PRESET.plate), rdx, 0.04, 0)));
    }
    mergeStaticByMaterial(padStatic, `outriggerPad_${cfg.id}`);
    jackG.add(padStatic);

    // Batang piston krom dongkrak yang memanjang dari dalam rumah dongkrak
    const rodMesh = nm('outriggerJackRod', cyl(0.18, 0.18, 1.0, mats.chrome, 12));
    jackG.add(rodMesh);
    jackG.userData = { rodMesh, topLocalY: -0.14 };

    outriggerArms.push(armG);
    outriggerJacks.push(jackG);
    outriggerPivots.push({ obj: armG, axis: 'y', sign: cfg.sign });
  }

  let swingT = 1;
  let jackT = 1;
  let steerModeVal = 0; // -45..+45° atau kode mode
  let travelDist = 0;

  const syncOutriggers = () => {
    // 0..0.85: dongkrak turun menyentuh lantai y = 0; 0.85..1.00: alas tetap di y = 0 sementara sasis terangkat +0.10 m!
    const lift = jackT > 0.85 ? 0.10 * ((jackT - 0.85) / 0.15) : 0;
    root.position.y = lift;

    const touchFrac = Math.min(1, jackT / 0.85);
    // Posisi bawah pad dalam koordinat lokal undercarriage agar di dunia tepat y = 0 saat jackT >= 0.85!
    const padBottomWorld = THREE.MathUtils.lerp(stowedPadBottomY, 0.0, touchFrac);
    const padBottomLocal = padBottomWorld - lift;
    const jackTopLocal = padBottomLocal + padH;
    const jackRelArmY = jackTopLocal - hingeY;

    for (const armG of outriggerArms) {
      armG.rotation.y = armG.userData.sign * deployAngle * swingT;
    }
    for (const jackG of outriggerJacks) {
      jackG.position.y = jackRelArmY;
      // Panjang batang piston dari puncak pad (jackRelArmY) ke dalam rumah dongkrak (y = -0.14 lokal arm)
      const rodH = Math.max(0.18, jackG.userData.topLocalY - jackRelArmY);
      const rod = jackG.userData.rodMesh;
      rod.scale.set(1, rodH, 1);
      rod.position.y = rodH * 0.5;
    }
    return lift;
  };

  const applyOutriggerSwing = (v) => {
    swingT = THREE.MathUtils.clamp(v, 0, 1);
    return syncOutriggers();
  };

  const applyOutriggerJack = (v) => {
    jackT = THREE.MathUtils.clamp(v, 0, 1);
    return syncOutriggers();
  };

  // steerDeg: -45..+45° (mode crab seragam), atau fungsi khusus setSteerMode('normal'|'crab'|'carousel')
  const applySteer = (deg) => {
    steerModeVal = deg;
    const rad = THREE.MathUtils.degToRad(deg);
    for (const b of bogies) b.steer = rad;
    syncBogies();
  };

  const setSteerPreset = (mode, crabDeg = 25) => {
    for (const b of bogies) {
      if (mode === 'carousel') b.steer = Math.atan2(b.x, -b.z);
      else if (mode === 'crab') b.steer = THREE.MathUtils.degToRad(crabDeg);
      else b.steer = 0;
    }
    syncBogies();
  };

  const applyTravel = (distMeters) => {
    travelDist = distMeters;
    const spin = -distMeters / wheelR;
    for (const b of bogies) b.spin = spin;
    syncBogies();
  };

  syncBogies();
  syncOutriggers();

  return {
    group: root,
    outriggerArms,
    outriggerJacks,
    outriggerPivots,
    bogies,
    metrics: { hingeX, hingeY, hingeZ, armL, deployAngle, padLenX, padWidZ, padH, stowedPadBottomY },
    applyOutriggerSwing,
    applyOutriggerJack,
    applySteer,
    setSteerPreset,
    applyTravel,
    getLift: () => root.position.y,
    getSteer: () => steerModeVal,
    getTravel: () => travelDist,
  };
}
