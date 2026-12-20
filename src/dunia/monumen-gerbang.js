// Monumen Papan Nama Pelabuhan Arsitektural 3D (Port Entrance Monument Sign — bukan billboard!).
// Terdiri dari plasa beton berundak, bak taman koral & semak pangkas, pilar layar maritim ber-emblem kompas 3D,
// dinding beton miring ber-kisi aluminium, fasia nama baja gelap ber-LED cove, & lampu sorot tanah (uplight).
import * as THREE from 'three';
import { BEVEL_PRESET, arcSeg, rbox, cyl, smoothCreased, at, nm } from '../core/helpers.js';
import { createRng } from '../core/rng.js';
import { getVegetationMaterials, LeafBatcher } from '../assets/properti/port-vegetation/materials.js';

function createMonumentSignTex() {
  if (typeof document === 'undefined') return null;
  const w = 2048;
  const h = 440;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  // Latar pelat baja biru-antrasit gelap bertekstur sapuan horizontal halus (brushed metal)
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, '#162436');
  grad.addColorStop(0.55, '#1d324a');
  grad.addColorStop(1, '#142232');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = 'rgba(255,255,255,0.025)';
  for (let y = 0; y < h; y += 3) ctx.fillRect(0, y, w, 1);

  // Garis aksen emas tipis di tepi kiri & bawah judul utama
  ctx.fillStyle = '#d9a628';
  ctx.fillRect(64, 72, 10, h - 144);
  ctx.fillRect(108, 254, w - 196, 5);

  // Nama utama dengan bayangan drop-shadow lembut (memberi kesan huruf timbul 3D tajam)
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = '800 116px Inter, system-ui, -apple-system, sans-serif';
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.fillText('TERMINAL CURAH KERING', 114, 174);
  ctx.fillStyle = '#f4f7fa';
  ctx.fillText('TERMINAL CURAH KERING', 108, 168);

  // Sub-judul maritim dengan jarak huruf lega
  ctx.font = '600 44px Inter, system-ui, -apple-system, sans-serif';
  ctx.fillStyle = '#e5be58';
  ctx.fillText('PELABUHAN MARITIM   •   DRY BULK PORT', 112, 326);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// Bangun emblem kompas maritim 3D timbul (cincin kuningan + bintang 4-penjuru)
function buildCompassEmblem(goldMat, silverMat) {
  const g = new THREE.Group();
  g.name = 'compassEmblem';

  const ring = nm('emblemRing', new THREE.Mesh(
    new THREE.TorusGeometry(0.46, 0.036, arcSeg(0.036), arcSeg(0.46)),
    goldMat,
  ));
  ring.castShadow = true;
  g.add(ring);

  const innerRing = nm('emblemInnerRing', new THREE.Mesh(
    new THREE.TorusGeometry(0.28, 0.018, arcSeg(0.018), arcSeg(0.28)),
    silverMat,
  ));
  g.add(innerRing);

  const star = new THREE.Shape();
  const rOut = 0.60;
  const rIn = 0.13;
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const r = i % 2 === 0 ? rOut : rIn;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) star.moveTo(x, y);
    else star.lineTo(x, y);
  }
  star.closePath();
  const starGeo = smoothCreased(new THREE.ExtrudeGeometry(star, {
    depth: 0.045,
    bevelEnabled: true,
    bevelThickness: 0.010,
    bevelSize: 0.008,
    bevelSegments: 1,
  }));
  starGeo.translate(0, 0, -0.022);
  const starMesh = nm('emblemStar', new THREE.Mesh(starGeo, silverMat));
  starMesh.castShadow = true;
  g.add(starMesh);

  const hub = nm('emblemHub', at(cyl(0.075, 0.085, 0.07, goldMat), 0, 0, 0.01));
  hub.rotation.x = Math.PI * 0.5;
  g.add(hub);
  return g;
}

export function buildPortMonument() {
  const root = new THREE.Group();
  root.name = 'portMonument';

  const disposables = [];
  const trackMat = (mat) => { disposables.push(mat); return mat; };

  const concreteLight = trackMat(new THREE.MeshStandardMaterial({ color: 0xd2d6da, roughness: 0.88, metalness: 0.0 }));
  const concreteBody  = trackMat(new THREE.MeshStandardMaterial({ color: 0xbec4ca, roughness: 0.86, metalness: 0.0 }));
  const graniteDark   = trackMat(new THREE.MeshStandardMaterial({ color: 0x353d47, roughness: 0.68, metalness: 0.12 }));
  const maritimeBlue  = trackMat(new THREE.MeshStandardMaterial({ color: 0x1d4f82, roughness: 0.42, metalness: 0.22 }));
  const goldAccent    = trackMat(new THREE.MeshStandardMaterial({ color: 0xd4a12a, roughness: 0.34, metalness: 0.62 }));
  const brushedSteel  = trackMat(new THREE.MeshStandardMaterial({ color: 0xcfd6de, roughness: 0.34, metalness: 0.72 }));
  const darkMetal     = trackMat(new THREE.MeshStandardMaterial({ color: 0x262d36, roughness: 0.52, metalness: 0.55 }));
  const gravelMat     = trackMat(new THREE.MeshStandardMaterial({ color: 0xbfc3c5, roughness: 0.96, metalness: 0.0 }));
  const warmLed       = trackMat(new THREE.MeshStandardMaterial({
    color: 0xfff0cc,
    emissive: 0xffd584,
    emissiveIntensity: 0.95,
    roughness: 0.30,
    metalness: 0.0,
  }));

  const signTex = createMonumentSignTex();
  if (signTex) disposables.push(signTex);
  const signFaceMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: signTex,
    roughness: 0.46,
    metalness: 0.18,
  }));

  // 1. Plasa Beton Berundak 2-Lapis (menapak penuh di y = 0)
  root.add(nm('monumentPlinthLow', at(rbox(15.4, 0.16, 4.2, concreteLight, BEVEL_PRESET.concrete), 0, 0.08, 0)));
  root.add(nm('monumentPlinthTop', at(rbox(14.3, 0.18, 3.1, graniteDark, BEVEL_PRESET.concrete), 0, 0.25, -0.15)));

  // 2. Bak Taman Depan Berisi Koral + Semak Pangkas Organik + 5 Lampu Sorot Tanah (Uplight)
  const bedZ = 1.28;
  root.add(nm('planterCurbFront', at(rbox(12.2, 0.22, 0.16, concreteLight, BEVEL_PRESET.concrete), 0.2, 0.27, bedZ + 0.52)));
  root.add(nm('planterCurbLeft',  at(rbox(0.16, 0.22, 1.06, concreteLight, BEVEL_PRESET.concrete), -5.82, 0.27, bedZ)));
  root.add(nm('planterCurbRight', at(rbox(0.16, 0.22, 1.06, concreteLight, BEVEL_PRESET.concrete),  6.22, 0.27, bedZ)));
  root.add(nm('planterGravel',    at(rbox(11.9, 0.12, 0.96, gravelMat, { bevel: 0.01, seg: 1 }), 0.2, 0.22, bedZ)));

  // Semak pangkas daun sprig alpha-cutout asli (LeafBatcher standar TR, R-FORM-01) di bak koral depan monumen
  const rng = createRng(905);
  const vegGreen = getVegetationMaterials('Hijau Segar');
  const vegRed = getVegetationMaterials('Pucuk Merah');
  const lb = new LeafBatcher();
  const addSprigBush = (cx, cz, isRedTip = false) => {
    const mats = isRedTip ? vegRed : vegGreen;
    const h = isRedTip ? 0.62 : 0.44;
    const r = isRedTip ? 0.34 : 0.28;
    const baseY = 0.27;
    lb.addSprigCluster(mats.leafDeep, 'monumentShrubDeep', new THREE.Vector3(cx, baseY + h * 0.28, cz), r, h * 0.36, r * 0.88, rng, { cards: 6, mode: 'bush', minY: baseY + 0.02 });
    lb.addSprigCluster(mats.leafMid, 'monumentShrubMid', new THREE.Vector3(cx, baseY + h * 0.58, cz), r * 0.92, h * 0.34, r * 0.82, rng, { cards: 6, mode: 'bush', minY: baseY + 0.04 });
    lb.addSprigCluster(isRedTip ? mats.leafAccent : mats.leafBright, 'monumentShrubTop', new THREE.Vector3(cx, baseY + h * 0.86, cz), r * 0.70, h * 0.26, r * 0.66, rng, { cards: 5, mode: 'bush', minY: baseY + 0.08 });
  };
  for (const bx of [-5.2, -4.3, 4.9, 5.6]) addSprigBush(bx, bedZ, true);
  for (const bx of [-3.3, -2.2, -1.0, 0.2, 1.4, 2.6, 3.8]) addSprigBush(bx, bedZ + 0.18, false);
  lb.flushTo(root);

  // 5 Lampu Sorot Tanah (Ground Uplight) mengarah ke dinding papan nama
  for (const lx of [-5.3, -2.6, 0.2, 3.0, 5.3]) {
    root.add(nm('uplightBase', at(cyl(0.085, 0.095, 0.05, darkMetal), lx, 0.30, bedZ - 0.24)));
    const head = nm('uplightHead', at(cyl(0.068, 0.058, 0.14, darkMetal), lx, 0.37, bedZ - 0.26));
    head.rotation.x = -0.35;
    root.add(head);
    const lens = nm('uplightLens', at(cyl(0.056, 0.056, 0.016, warmLed), lx, 0.43, bedZ - 0.29));
    lens.rotation.x = -0.35;
    root.add(lens);
  }

  // 3. Pilar Layar Maritim Ikonik (sisi kiri, x = -5,55 .. -3,75, puncak melengkung hingga 4,55 m)
  const sailShape = new THREE.Shape();
  sailShape.moveTo(-5.85, 0.32);
  sailShape.lineTo(-3.85, 0.32);
  sailShape.lineTo(-3.85, 3.95);
  sailShape.quadraticCurveTo(-4.45, 4.55, -5.55, 4.45);
  sailShape.quadraticCurveTo(-5.95, 2.55, -5.85, 0.32);
  sailShape.closePath();
  const sailGeo = smoothCreased(new THREE.ExtrudeGeometry(sailShape, {
    depth: 0.86,
    bevelEnabled: true,
    bevelThickness: 0.028,
    bevelSize: 0.025,
    bevelSegments: 2,
    curveSegments: 16,
  }));
  sailGeo.translate(0, 0, -0.43);
  disposables.push(sailGeo);
  const sailMesh = nm('monumentSailPylon', at(new THREE.Mesh(sailGeo, maritimeBlue), 0, 0, -0.18));
  sailMesh.castShadow = true;
  sailMesh.receiveShadow = true;
  root.add(sailMesh);

  // Sirip aksen emas tipis di tepi dalam pilar layar
  root.add(nm('sailGoldTrim', at(rbox(0.09, 3.62, 0.94, goldAccent, BEVEL_PRESET.steel), -3.82, 2.13, -0.18)));

  // Emblem kompas maritim 3D timbul di sisi depan (+Z) & belakang (-Z) pilar layar
  const emblemFront = buildCompassEmblem(goldAccent, brushedSteel);
  emblemFront.position.set(-4.88, 2.55, 0.28);
  root.add(emblemFront);

  const emblemBack = buildCompassEmblem(goldAccent, brushedSteel);
  emblemBack.position.set(-4.88, 2.55, -0.64);
  emblemBack.rotation.y = Math.PI;
  root.add(emblemBack);

  // 4. Dinding Monumen Utama Asimetris (beton ekspose miring lembut, bukan papan tipis!)
  const wallShape = new THREE.Shape();
  wallShape.moveTo(-4.05, 0.32);
  wallShape.lineTo(6.35, 0.32);
  wallShape.lineTo(6.35, 2.86);
  wallShape.lineTo(-4.05, 3.38);
  wallShape.closePath();
  const wallGeo = smoothCreased(new THREE.ExtrudeGeometry(wallShape, {
    depth: 0.64,
    bevelEnabled: true,
    bevelThickness: 0.024,
    bevelSize: 0.022,
    bevelSegments: 2,
  }));
  wallGeo.translate(0, 0, -0.32);
  disposables.push(wallGeo);
  const wallMesh = nm('monumentMainWall', at(new THREE.Mesh(wallGeo, concreteBody), 0, 0, -0.22));
  wallMesh.castShadow = true;
  wallMesh.receiveShadow = true;
  root.add(wallMesh);

  // Lis topi logam gelap (metal coping) mengikuti kemiringan puncak dinding
  const slopeAngle = Math.atan2(2.86 - 3.38, 6.35 - (-4.05));
  const capLen = Math.hypot(6.35 - (-4.05), 2.86 - 3.38) + 0.14;
  const coping = nm('monumentWallCoping', at(rbox(capLen, 0.08, 0.74, darkMetal, BEVEL_PRESET.steel), 1.15, 3.15, -0.22));
  coping.rotation.z = slopeAngle;
  root.add(coping);

  // 9 Bilah Kisi Aluminium Vertikal (fluted architectural slats) di ujung kanan dinding (+X)
  for (let i = 0; i < 9; i++) {
    const sx = 4.95 + i * 0.155;
    const hSlat = 2.48 - i * 0.008;
    root.add(nm('wallFlutedSlat', at(rbox(0.055, hSlat, 0.06, brushedSteel, BEVEL_PRESET.plate), sx, 0.36 + hSlat * 0.5, 0.13)));
  }

  // 5. Panel Fasia Nama Pelabuhan (menonjol 3D dengan bingkai stainless, LED cove atas-bawah, & pita emas)
  const signW = 8.40;
  const signH = 1.76;
  const signCx = 0.52;
  const signCy = 1.82;
  root.add(nm('signFrameBack', at(rbox(signW + 0.18, signH + 0.18, 0.12, brushedSteel, BEVEL_PRESET.steel), signCx, signCy, 0.15)));
  root.add(nm('signBackingBox', at(rbox(signW, signH, 0.08, darkMetal, BEVEL_PRESET.plate), signCx, signCy, 0.19)));

  const faceGeo = new THREE.PlaneGeometry(signW - 0.06, signH - 0.06);
  disposables.push(faceGeo);
  const faceMesh = nm('portNameplateFace', at(new THREE.Mesh(faceGeo, signFaceMat), signCx, signCy, 0.236));
  faceMesh.receiveShadow = true;
  root.add(faceMesh);

  // Pita LED cove tipis atas & bawah bingkai + strip aksen emas arsitektural bawah
  root.add(nm('signCoveLedTop', at(rbox(signW + 0.04, 0.032, 0.032, warmLed, { bevel: 0.004, seg: 1 }), signCx, signCy + signH * 0.5 + 0.055, 0.17)));
  root.add(nm('signCoveLedBot', at(rbox(signW + 0.04, 0.032, 0.032, warmLed, { bevel: 0.004, seg: 1 }), signCx, signCy - signH * 0.5 - 0.055, 0.17)));
  root.add(nm('monumentBaseGoldBar', at(rbox(10.1, 0.09, 0.06, goldAccent, BEVEL_PRESET.plate), 1.15, 0.62, 0.12)));

  // 6. Panel Belakang Arsitektural Rapi (terlihat bersih dari sisi dalam pelabuhan!)
  root.add(nm('backAccentPanel', at(rbox(9.4, 1.45, 0.06, graniteDark, BEVEL_PRESET.steel), 1.05, 1.78, -0.56)));
  root.add(nm('backGoldBand',    at(rbox(9.4, 0.08, 0.08, goldAccent, BEVEL_PRESET.plate), 1.05, 1.02, -0.57)));
  for (let i = 0; i < 6; i++) {
    root.add(nm('backRib', at(rbox(0.08, 1.32, 0.05, brushedSteel, BEVEL_PRESET.plate), -3.2 + i * 1.7, 1.78, -0.59)));
  }

  // Aktifkan bayangan rapi
  root.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });

  return {
    root,
    dispose() {
      root.traverse((o) => {
        if (o.isMesh && o.geometry) o.geometry.dispose();
      });
      for (const d of disposables) d.dispose?.();
    },
  };
}
