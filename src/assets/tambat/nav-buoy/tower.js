// Menara kisi baja 4 kaki, tangga, pelat nomor alur, reflektor radar, panel surya, lampu suar & topmark (NB).
// Satuan: meter. Dibangun dalam koordinat lokal badan pelampung (ikut oleng & putar).
import * as THREE from 'three';
import { M } from '../../../core/materials.js';
import {
  rbox,
  cyl,
  pipeBetween,
  at,
  nm,
  arcSeg,
  canvasTexture,
  decal,
  mergeStaticByMaterial,
} from '../../../core/helpers.js';

// Koordinat 1 kaki menara pada fraksi tinggi u (0 = dasar dek, 1 = platform puncak).
function legPoint(spec, legIdx, u) {
  const a = (legIdx * Math.PI) / 2 + Math.PI / 4;
  const r = THREE.MathUtils.lerp(spec.towerBaseR, spec.towerTopR, u);
  const y = THREE.MathUtils.lerp(spec.towerBaseY, spec.platformY, u);
  return new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
}

// Buat tekstur pelat nomor alur (daymark) deterministik.
function createDaymarkTexture(code, bgHex, fgHex) {
  if (typeof document === 'undefined') return null;
  return canvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = fgHex;
    ctx.lineWidth = 14;
    ctx.strokeRect(14, 14, w - 28, h - 28);
    ctx.fillStyle = fgHex;
    ctx.font = 'bold 156px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(code), w / 2, h / 2 + 8);
  });
}

// Bangun menara kisi baja 4 kaki, X-bracing, tangga panjat, pelat daymark & platform puncak berpagar.
function buildLatticeTower(spec, mats) {
  const g = new THREE.Group();
  g.name = 'latticeTower';

  const legMat = mats.ialaPrimary;
  const braceMat = spec.striped ? mats.ialaSecondary : mats.ialaPrimary;
  const legR = 0.036;
  const braceR = 0.02;

  // 4 kaki pipa miring dari flens dek ke platform puncak.
  for (let i = 0; i < 4; i++) {
    const p0 = legPoint(spec, i, 0);
    const p1 = legPoint(spec, i, 1);
    g.add(pipeBetween(p0, p1, legR, legMat, 'latticeTower', 16));
  }

  // 3 tingkat palang horizontal + palang silang (X-bracing) tiap sisi.
  const tiers = [0, 0.34, 0.68, 1.0];
  for (let t = 1; t < tiers.length; t++) {
    const uHi = tiers[t];
    const uLo = tiers[t - 1];
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      const aHi = legPoint(spec, i, uHi);
      const bHi = legPoint(spec, j, uHi);
      g.add(pipeBetween(aHi, bHi, braceR, braceMat, 'latticeTower', 12));

      // Sisi i = 0 adalah sisi +Z (45° ke 135°) tempat tangga panjat: lewati X-brace agar tangga bebas.
      if (i !== 0) {
        const aLo = legPoint(spec, i, uLo);
        const bLo = legPoint(spec, j, uLo);
        g.add(pipeBetween(aLo, bHi, braceR * 0.85, braceMat, 'latticeTower', 10));
        g.add(pipeBetween(bLo, aHi, braceR * 0.85, braceMat, 'latticeTower', 10));
      }
    }
  }

  // Tangga panjat miring di sisi +Z (antara kaki 0 dan kaki 1).
  const ladHalfW = 0.17;
  const zBot = legPoint(spec, 0, 0).z + 0.06;
  const zTop = legPoint(spec, 0, 1).z + 0.06;
  const yBot = spec.towerBaseY;
  const yTop = spec.platformY + 0.45;
  for (const sx of [-1, 1]) {
    const pA = new THREE.Vector3(sx * ladHalfW, yBot, zBot);
    const pB = new THREE.Vector3(sx * ladHalfW, spec.platformY, zTop);
    const pC = new THREE.Vector3(sx * ladHalfW, yTop, zTop);
    g.add(pipeBetween(pA, pB, 0.018, M.steel, 'accessLadder', 10));
    g.add(pipeBetween(pB, pC, 0.018, M.steel, 'accessLadder', 10));
    // Braket pengikat tangga ke palang horizontal menara.
    for (const u of [0.34, 0.68, 1.0]) {
      const zFace = THREE.MathUtils.lerp(legPoint(spec, 0, 0).z, legPoint(spec, 0, 1).z, u);
      const yFace = THREE.MathUtils.lerp(spec.towerBaseY, spec.platformY, u);
      g.add(
        pipeBetween(
          new THREE.Vector3(sx * ladHalfW, yFace, zFace - 0.02),
          new THREE.Vector3(sx * ladHalfW, yFace, zFace + 0.06),
          0.014,
          M.darkSteel,
          'accessLadder',
          8
        )
      );
    }
  }
  const rungCount = 8;
  for (let r = 1; r <= rungCount; r++) {
    const u = r / (rungCount + 0.5);
    const ry = THREE.MathUtils.lerp(yBot, spec.platformY, u);
    const rz = THREE.MathUtils.lerp(zBot, zTop, u);
    g.add(
      pipeBetween(
        new THREE.Vector3(-ladHalfW, ry, rz),
        new THREE.Vector3(ladHalfW, ry, rz),
        0.013,
        M.steel,
        'accessLadder',
        10
      )
    );
  }

  // Platform servis melingkar di puncak menara (y = platformY).
  const platR = spec.towerTopR + 0.16;
  const platDeck = cyl(platR, platR, 0.045, M.grating, 36);
  g.add(nm('servicePlatform', at(platDeck, 0, spec.platformY + 0.022, 0)));
  const platRim = new THREE.Mesh(
    new THREE.TorusGeometry(platR, 0.024, arcSeg(0.024, 12), arcSeg(platR, 36)),
    legMat
  );
  platRim.rotation.x = Math.PI / 2;
  platRim.castShadow = true;
  platRim.receiveShadow = true;
  g.add(nm('servicePlatform', at(platRim, 0, spec.platformY + 0.025, 0)));

  // Pagar pengaman keliling platform puncak (tinggi 0.55 m, celah masuk di sisi tangga +Z).
  const railH = 0.55;
  const railR = platR - 0.02;
  const gapHalfRad = 0.34; // bukaan ±19.5° di sekitar +Z (π/2)
  const postAngles = [];
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    const distToPlusZ = Math.abs(Math.atan2(Math.sin(a - Math.PI / 2), Math.cos(a - Math.PI / 2)));
    if (distToPlusZ < gapHalfRad) continue;
    postAngles.push(a);
  }
  postAngles.push(Math.PI / 2 - gapHalfRad, Math.PI / 2 + gapHalfRad);
  for (const a of postAngles) {
    const px = Math.cos(a) * railR;
    const pz = Math.sin(a) * railR;
    g.add(
      pipeBetween(
        new THREE.Vector3(px, spec.platformY + 0.03, pz),
        new THREE.Vector3(px, spec.platformY + railH, pz),
        0.016,
        legMat,
        'platformRailing',
        10
      )
    );
  }
  // Cincin rel atas & tengah (terbuka di celah tangga +Z).
  const arcLen = Math.PI * 2 - gapHalfRad * 2;
  for (const ry of [spec.platformY + railH * 0.52, spec.platformY + railH]) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(railR, 0.016, arcSeg(0.016, 10), arcSeg(railR, 36), arcLen),
      legMat
    );
    // Di bidang XZ setelah rotateX(-PI/2): sudut 0 di +X, sudut PI/2 di -Z, -PI/2 di +Z.
    ring.rotation.x = Math.PI / 2;
    ring.rotation.z = Math.PI / 2 + gapHalfRad;
    ring.castShadow = true;
    ring.receiveShadow = true;
    g.add(nm('platformRailing', at(ring, 0, ry, 0)));
  }

  // Pelat nomor alur (daymark) di sisi +X dan -X tingkat tengah menara.
  const uMid = 0.51;
  const dmY = THREE.MathUtils.lerp(spec.towerBaseY, spec.platformY, uMid);
  const dmX = THREE.MathUtils.lerp(legPoint(spec, 0, 0).x, legPoint(spec, 0, 1).x, uMid) + 0.04;
  const dmTex = createDaymarkTexture(spec.buoyCode, spec.daymarkBg, spec.daymarkFg);
  const plateGroup = new THREE.Group();
  plateGroup.name = 'daymarkPlate';
  for (const sx of [-1, 1]) {
    const back = rbox(0.025, 0.52, 0.52, mats.ialaPrimary, { bevel: 0.008, seg: 1 });
    plateGroup.add(nm('daymarkPlate', at(back, sx * dmX, dmY, 0)));
    // 2 batang pengikat belakang pelat ke sisi kaki menara.
    for (const dy of [-0.18, 0.18]) {
      plateGroup.add(
        pipeBetween(
          new THREE.Vector3(sx * (dmX - 0.14), dmY + dy, -0.22),
          new THREE.Vector3(sx * dmX, dmY + dy, -0.22),
          0.014,
          M.darkSteel,
          'daymarkPlate',
          8
        )
      );
      plateGroup.add(
        pipeBetween(
          new THREE.Vector3(sx * (dmX - 0.14), dmY + dy, 0.22),
          new THREE.Vector3(sx * dmX, dmY + dy, 0.22),
          0.014,
          M.darkSteel,
          'daymarkPlate',
          8
        )
      );
    }
    if (dmTex) {
      const dec = decal(0.46, 0.46, dmTex, { transparent: false });
      dec.position.set(sx * (dmX + 0.016), dmY, 0);
      dec.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
      plateGroup.add(nm('daymarkPlate', dec));
    }
  }

  mergeStaticByMaterial(g, 'latticeTower', { recursive: true });
  g.add(plateGroup);
  return g;
}

// Bangun reflektor radar oktahedral logam mengilap di rongga atas menara.
function buildRadarReflector(spec, mats) {
  const g = new THREE.Group();
  g.name = 'radarReflector';
  const cy = spec.platformY - 0.50;
  const sz = 0.42;
  const th = 0.012;

  const core = new THREE.Group();
  core.position.set(0, cy, 0);
  core.rotation.set(Math.PI / 4, Math.PI / 4, 0);
  core.add(nm('radarReflector', rbox(sz, sz, th, mats.aluminum, { bevel: 0.005, seg: 1 })));
  core.add(nm('radarReflector', rbox(sz, th, sz, mats.aluminum, { bevel: 0.005, seg: 1 })));
  core.add(nm('radarReflector', rbox(th, sz, sz, mats.aluminum, { bevel: 0.005, seg: 1 })));
  g.add(core);

  // Tiang gantung pusat ke bawah platform + 4 batang pengikat horizontal ke kaki menara.
  g.add(
    pipeBetween(
      new THREE.Vector3(0, cy, 0),
      new THREE.Vector3(0, spec.platformY, 0),
      0.018,
      M.steel,
      'radarReflector',
      10
    )
  );
  const uRef = (cy - spec.towerBaseY) / (spec.platformY - spec.towerBaseY);
  for (let i = 0; i < 4; i++) {
    const lp = legPoint(spec, i, uRef);
    g.add(pipeBetween(new THREE.Vector3(0, cy, 0), lp, 0.012, M.steel, 'radarReflector', 8));
  }

  mergeStaticByMaterial(g, 'radarReflector', { recursive: true });
  return g;
}

// Bangun 3 panel surya miring 30° mengelilingi puncak menara + kotak kontrol baterai.
function buildSolarPanels(spec, mats) {
  const g = new THREE.Group();
  g.name = 'solarPanels';

  const uSolar = 0.78;
  const panelY = THREE.MathUtils.lerp(spec.towerBaseY, spec.platformY, uSolar);
  const ringR = THREE.MathUtils.lerp(spec.towerBaseR, spec.towerTopR, uSolar) + 0.16;
  const angles = [-Math.PI / 2, Math.PI / 6, (5 * Math.PI) / 6]; // 120° merata, bebas dari tangga +Z

  for (const ang of angles) {
    const holder = new THREE.Group();
    holder.position.set(Math.cos(ang) * ringR, panelY, Math.sin(ang) * ringR);
    holder.rotation.y = -ang + Math.PI / 2;

    const tiltGroup = new THREE.Group();
    // Miring 30° terhadap vertikal (menghadap keluar & ke atas menangkap matahari).
    tiltGroup.rotation.x = -Math.PI / 6;

    const frame = rbox(0.54, 0.38, 0.03, M.steel, { bevel: 0.008, seg: 1 });
    tiltGroup.add(nm('solarPanels', frame));

    const cell = rbox(0.49, 0.33, 0.014, mats.solarCell, { bevel: 0.004, seg: 1 });
    tiltGroup.add(nm('solarPanels', at(cell, 0, 0, 0.014)));

    // 2 garis kisi aluminium tipis di permukaan modul fotovoltaik.
    for (const gx of [-0.16, 0.16]) {
      const bar = rbox(0.01, 0.33, 0.006, M.steel, { bevel: 0.002, seg: 1 });
      tiltGroup.add(nm('solarPanels', at(bar, gx, 0, 0.022)));
    }
    holder.add(tiltGroup);

    // 2 braket pipa pengikat belakang panel ke rangka menara (R-MATE-01).
    for (const bx of [-0.15, 0.15]) {
      holder.add(
        pipeBetween(
          new THREE.Vector3(bx, 0, -0.02),
          new THREE.Vector3(bx * 0.7, -0.05, -0.22),
          0.014,
          M.darkSteel,
          'solarPanels',
          8
        )
      );
    }
    g.add(holder);
  }

  // Kotak kontrol & baterai kedap air di bawah pusat platform.
  const boxY = spec.platformY - 0.16;
  g.add(nm('solarPanels', at(rbox(0.32, 0.24, 0.24, M.darkSteel, { bevel: 0.01, seg: 1 }), 0, boxY, 0)));

  mergeStaticByMaterial(g, 'solarPanels', { recursive: true });
  return g;
}

// Bangun lentera suar LED Fresnel berkedip + bird spikes + tanda puncak IALA (topmark).
function buildBeaconAndTopmark(spec, mats) {
  const g = new THREE.Group();
  g.name = 'beaconTopAssembly';

  const fY = spec.focalPlaneY;
  const platTop = spec.platformY + 0.045;
  const baseH = Math.max(0.10, fY - 0.10 - platTop);

  // Pedestal & dasar kedap air lentera suar.
  const lantern = new THREE.Group();
  lantern.name = 'beaconLantern';
  lantern.add(nm('beaconLantern', at(cyl(0.11, 0.15, baseH, M.darkSteel, 24), 0, platTop + baseH / 2, 0)));
  lantern.add(nm('beaconLantern', at(cyl(0.13, 0.13, 0.035, M.steel, 24), 0, fY - 0.095, 0)));

  // Inti LED emisif di dalam lensa Fresnel.
  const coreMesh = cyl(0.068, 0.068, 0.13, mats.beaconCore, 24);
  lantern.add(nm('beaconLantern', at(coreMesh, 0, fY, 0)));

  // Lensa Fresnel polikarbonat transparan berwarna + 3 cincin pembias.
  const lensMesh = cyl(0.105, 0.105, 0.165, mats.beaconLens, 28);
  lensMesh.castShadow = false;
  lantern.add(nm('beaconLantern', at(lensMesh, 0, fY, 0)));
  for (const dy of [-0.045, 0, 0.045]) {
    const rib = new THREE.Mesh(
      new THREE.TorusGeometry(0.106, 0.008, 8, 28),
      mats.beaconLens
    );
    rib.rotation.x = Math.PI / 2;
    rib.castShadow = false;
    lantern.add(nm('beaconLantern', at(rib, 0, fY + dy, 0)));
  }

  // Halo cahaya emisif lembut di sekeliling lensa (tampak jelas saat beaconOn = 1).
  const glowMesh = new THREE.Mesh(new THREE.SphereGeometry(0.18, 20, 14), mats.beaconGlow);
  glowMesh.castShadow = false;
  glowMesh.receiveShadow = false;
  lantern.add(nm('beaconLantern', at(glowMesh, 0, fY, 0)));

  // Tutup atas lentera + 6 jarum pelindung burung (bird spikes).
  const capY = fY + 0.098;
  lantern.add(nm('beaconLantern', at(cyl(0.095, 0.125, 0.036, M.darkSteel, 24), 0, capY, 0)));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    lantern.add(
      pipeBetween(
        new THREE.Vector3(Math.cos(a) * 0.09, capY + 0.01, Math.sin(a) * 0.09),
        new THREE.Vector3(Math.cos(a) * 0.145, capY + 0.11, Math.sin(a) * 0.145),
        0.005,
        M.steel,
        'beaconLantern',
        8
      )
    );
  }
  g.add(lantern);

  // Tanda puncak IALA (topmark): kerucut, silinder/kaleng, atau bola.
  const topmark = new THREE.Group();
  topmark.name = 'topmark';
  const stalkBot = capY + 0.015;
  const topPeak = spec.topmarkTopY;

  if (spec.topmarkShape === 'cone') {
    const coneH = 0.48;
    const coneBot = topPeak - coneH;
    topmark.add(pipeBetween(new THREE.Vector3(0, stalkBot, 0), new THREE.Vector3(0, coneBot + 0.04, 0), 0.022, M.darkSteel, 'topmark', 12));
    topmark.add(nm('topmark', at(cyl(0.016, 0.325, coneH, mats.topmarkMat, 36), 0, coneBot + coneH / 2, 0)));
  } else if (spec.topmarkShape === 'can') {
    const canH = 0.49;
    const canBot = topPeak - canH;
    topmark.add(pipeBetween(new THREE.Vector3(0, stalkBot, 0), new THREE.Vector3(0, canBot + 0.04, 0), 0.022, M.darkSteel, 'topmark', 12));
    topmark.add(nm('topmark', at(cyl(0.295, 0.295, canH, mats.topmarkMat, 36), 0, canBot + canH / 2, 0)));
    // Bevel cincin tepi atas & bawah kaleng agar siluet tegas.
    for (const ry of [canBot + 0.015, topPeak - 0.015]) {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.285, 0.014, 10, 36), mats.topmarkMat);
      rim.rotation.x = Math.PI / 2;
      rim.castShadow = true;
      rim.receiveShadow = true;
      topmark.add(nm('topmark', at(rim, 0, ry, 0)));
    }
  } else {
    // Bola IALA Safe Water
    const sphR = 0.315;
    const sphCy = topPeak - sphR;
    topmark.add(pipeBetween(new THREE.Vector3(0, stalkBot, 0), new THREE.Vector3(0, sphCy - sphR + 0.05, 0), 0.024, M.darkSteel, 'topmark', 12));
    const sph = new THREE.Mesh(new THREE.SphereGeometry(sphR, 32, 20), mats.topmarkMat);
    sph.castShadow = true;
    sph.receiveShadow = true;
    topmark.add(nm('topmark', at(sph, 0, sphCy, 0)));
  }

  mergeStaticByMaterial(topmark, 'topmark', { recursive: true });
  g.add(topmark);

  function setBeaconIntensity(v) {
    const lv = THREE.MathUtils.clamp(v, 0, 1);
    mats.beaconCore.emissiveIntensity = 0.12 + lv * 3.2;
    mats.beaconLens.emissiveIntensity = lv * 0.85;
    mats.beaconGlow.opacity = lv * 0.42;
    glowMesh.visible = lv > 0.02;
    glowMesh.scale.setScalar(0.85 + lv * 0.45);
  }

  return { group: g, setBeaconIntensity };
}

export function buildTower(spec, mats) {
  const group = new THREE.Group();
  group.name = 'buoyTowerAssembly';

  const lattice = buildLatticeTower(spec, mats);
  const radar = buildRadarReflector(spec, mats);
  const solar = buildSolarPanels(spec, mats);
  const beacon = buildBeaconAndTopmark(spec, mats);

  group.add(lattice, radar, solar, beacon.group);
  return { group, setBeaconIntensity: beacon.setBeaconIntensity };
}
