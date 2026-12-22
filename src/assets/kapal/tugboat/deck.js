// Perlengkapan dek kapal tunda (A): kait tunda di busur rel (towing quadrant), winch tunda, 2 pelengkung tali
// (towing arch), H-bitt, rel gesek buritan, windlass + 2 jangkar di kantong haluan + rantai, bollard ganda,
// fairlead, ventilasi leher angsa & jamur, palka darurat.
// Koordinat lokal tugBody (y = 0 lunas). Posisi selalu dihitung dari permukaan dek (R-MATE-01).
import * as THREE from 'three';
import { cyl, lathe, extrude, rbox, nm, tube, tubeAdaptive, pipeBetween, gussetPlate } from '../../../core/helpers.js';
import { CHOCK, capTubeEnds, ringLathe } from './hull.js';

const DEG = Math.PI / 180;

// Tinggi dek, kemiringan sheer & lebar dek pada x (tanpa pengaruh rake karena di tepi dek)
export function deckAt(F, x) {
  const u = F.uAtX(x);
  const du = 0.002;
  const y = F.sheer(u);
  const slope = (F.sheer(Math.min(1, u + du)) - F.sheer(Math.max(0, u - du))) / ((Math.min(1, u + du) - Math.max(0, u - du)) * F.L);
  return { u, y, slope, hw: F.bd(u) };
}

// Tempatkan objek di dek: alas di permukaan dek, ikut miring sheer
function onDeck(F, obj, x, z, lift = 0) {
  const d = deckAt(F, x);
  obj.position.set(x, d.y + lift, z);
  obj.rotation.z = Math.atan(d.slope);
  return obj;
}

function bollardPair(mats, gap = 0.62, postR = 0.13, h = 0.48) {
  const g = new THREE.Group();
  g.name = 'bollardPair';
  const base = rbox(gap + postR * 2 + 0.36, 0.05, postR * 2 + 0.26, mats.darkSteel, { bevel: 0.012, seg: 1 });
  base.position.y = 0.025;
  g.add(nm('bollardBase', base));
  for (const s of [-1, 1]) {
    const post = lathe([[0.001, 0], [postR, 0], [postR, h - 0.06], [postR * 1.35, h - 0.04], [postR * 1.35, h], [0.001, h]], mats.darkSteel);
    post.position.set((s * gap) / 2, 0.04, 0);
    g.add(nm('bollardPost', post));
  }
  return g;
}

// Dipakai juga oleh kapal tunda HT (harbor-tug/anchor.js)
export function hallAnchor(mats, k) {
  const g = new THREE.Group();
  g.name = 'anchor';
  // sumbu lokal: +Y ke atas (batang), Z keluar dari lambung, X sepanjang kapal
  const shankL = 1.05 * k;
  const shank = rbox(0.13 * k, shankL, 0.11 * k, mats.anchor, { bevel: 0.015, seg: 1 });
  shank.position.y = shankL / 2;
  g.add(nm('anchorShank', shank));
  const crown = rbox(0.62 * k, 0.24 * k, 0.26 * k, mats.anchor, { bevel: 0.03, seg: 1 });
  crown.position.y = 0.1 * k;
  g.add(nm('anchorCrown', crown));
  const fs = new THREE.Shape();
  fs.moveTo(-0.13 * k, 0);
  fs.lineTo(0.13 * k, 0);
  fs.lineTo(0.07 * k, 0.55 * k);
  fs.lineTo(0, 0.62 * k);
  fs.lineTo(-0.07 * k, 0.5 * k);
  fs.closePath();
  for (const s of [-1, 1]) {
    const f = extrude(fs, 0.09 * k, mats.anchor, { bevel: 0.012 });
    f.geometry.translate(0, 0, -0.045 * k);
    f.position.set(s * 0.25 * k, 0.16 * k, 0.03 * k);
    f.rotation.z = -s * 0.12;
    g.add(nm('anchorFluke', f));
  }
  const sh = ringLathe(0.075 * k, 0.025 * k, mats.anchor, 10);
  sh.rotation.x = Math.PI / 2;
  sh.position.y = shankL + 0.06 * k;
  g.add(nm('anchorShackle', sh));
  return g;
}

export function buildDeckGear(spec, hull, mats) {
  const g = new THREE.Group();
  g.name = 'deckGear';
  const F = hull.form;
  const H = spec.bulwarkH;
  const moving = {};
  const sockets = {};

  // ===================== (A) Dek buritan: perlengkapan tunda =====================
  const xHook = spec.xH0 - spec.hookSetback;
  const dHook = deckAt(F, xHook);
  {
    const base = new THREE.Group();
    base.name = 'towHookFoundation';
    const plate = rbox(0.9, 0.05, 0.9, mats.darkSteel, { bevel: 0.012, seg: 1 });
    plate.position.y = 0.025;
    base.add(nm('towHookBasePlate', plate));
    const post = cyl(0.17, 0.2, spec.hookH, mats.darkSteel);
    post.position.y = spec.hookH / 2 + 0.04;
    base.add(nm('towHookPost', post));
    for (let k = 0; k < 4; k++) {
      const gu = gussetPlate(0.3, 0.42, 0.025, mats.darkSteel);
      const holder = new THREE.Group();
      holder.rotation.y = k * (Math.PI / 2) + Math.PI / 4;
      gu.position.set(0.17, 0.05, 0);
      holder.add(gu);
      base.add(holder);
      gu.name = 'towHookGusset';
    }
    onDeck(F, base, xHook, 0);
    g.add(base);

    // busur rel (towing quadrant) di belakang tiang, setengah lingkaran ±85°
    const rq = spec.hookArm;
    const yRail = spec.hookH - 0.06;
    const arc = [];
    for (let k = 0; k <= 34; k++) {
      const a = (-85 + (170 * k) / 34) * DEG;
      arc.push(new THREE.Vector3(-Math.cos(a) * rq, yRail, Math.sin(a) * rq));
    }
    const quad = new THREE.Group();
    quad.name = 'towQuadrant';
    quad.add(nm('towQuadrantRail', tube(new THREE.CatmullRomCurve3(arc), 0.055, mats.steel, 48)));
    for (const ad of [-80, -40, 0, 40, 80]) {
      const a = ad * DEG;
      const px = -Math.cos(a) * rq;
      const pz = Math.sin(a) * rq;
      quad.add(pipeBetween(new THREE.Vector3(px, 0.03, pz), new THREE.Vector3(px, yRail - 0.05, pz), 0.045, mats.darkSteel, 'towQuadrantStay'));
      const foot = rbox(0.2, 0.03, 0.2, mats.darkSteel, { bevel: 0.006, seg: 1 });
      foot.position.set(px, 0.015, pz);
      quad.add(nm('towQuadrantFoot', foot));
    }
    onDeck(F, quad, xHook, 0);
    g.add(quad);

    // kait tunda (bergerak, berayun di sumbu Y tiang)
    const hp = new THREE.Group();
    hp.name = 'towHookPivot';
    hp.position.set(xHook, dHook.y + spec.hookH + 0.04, 0);
    const hub = cyl(0.24, 0.24, 0.22, mats.towHook);
    hp.add(nm('towHookHub', hub));
    const arm = rbox(rq, 0.2, 0.18, mats.towHook, { bevel: 0.02, seg: 1 });
    arm.position.set(-rq / 2, 0, 0);
    hp.add(nm('towHookArm', arm));
    const roller = cyl(0.08, 0.08, 0.14, mats.steel);
    roller.rotation.x = Math.PI / 2;
    roller.position.set(-rq, -0.12, 0);
    hp.add(nm('towHookRoller', roller));
    const body = rbox(0.34, 0.3, 0.22, mats.towHook, { bevel: 0.03, seg: 1 });
    body.position.set(-rq - 0.12, 0, 0);
    hp.add(nm('towHookBody', body));
    const hookC = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.055, 12, 30, 1.45 * Math.PI), mats.towHook);
    hookC.position.set(-rq - 0.34, -0.2, 0);
    hookC.rotation.z = 0.55 * Math.PI;
    hp.add(nm('towHookJaw', hookC));
    const lever = pipeBetween(new THREE.Vector3(-rq - 0.18, 0.12, 0.12), new THREE.Vector3(-rq + 0.2, 0.32, 0.12), 0.025, mats.safety, 'towHookReleaseLever');
    hp.add(lever);
    moving.hookPivot = hp;
    sockets.towHook = { parent: hp, pos: new THREE.Vector3(-rq - 0.34, -0.33, 0) };
  }

  // winch tunda (kelas 2.000 & 3.200 HP)
  if (spec.winch) {
    const w = new THREE.Group();
    w.name = 'towWinch';
    const xW = spec.xH0 - 0.78;
    const halfW = 0.82;
    const skid = rbox(1.25, 0.12, 2.0, mats.machinery, { bevel: 0.015, seg: 1 });
    skid.position.y = 0.06;
    w.add(nm('winchSkid', skid));
    const fs = new THREE.Shape();
    fs.moveTo(-0.6, 0);
    fs.lineTo(0.6, 0);
    fs.lineTo(0.45, 1.05);
    fs.lineTo(-0.45, 1.05);
    fs.closePath();
    const hole = new THREE.Path();
    hole.absarc(0, 0.62, 0.12, 0, Math.PI * 2, true);
    fs.holes.push(hole);
    for (const s of [-1, 1]) {
      const f = extrude(fs, 0.05, mats.machinery, { bevel: 0.008 });
      f.position.set(0, 0.12, s * halfW - 0.025);
      w.add(nm('winchFrame', f));
    }
    const motor = cyl(0.2, 0.2, 0.42, mats.machinery);
    motor.rotation.x = Math.PI / 2;
    motor.position.set(0.1, 0.74, halfW + 0.26);
    w.add(nm('winchHydraulicMotor', motor));
    const gearbox = rbox(0.5, 0.5, 0.22, mats.machinery, { bevel: 0.02, seg: 1 });
    gearbox.position.set(0, 0.74, halfW + 0.12);
    w.add(nm('winchGearbox', gearbox));
    const brake = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.035, 8, 40, 1.6 * Math.PI), mats.darkSteel);
    brake.position.set(0, 0.74, -halfW + 0.12);
    brake.rotation.z = 0.7 * Math.PI;
    w.add(nm('winchBandBrake', brake));
    const brakeLever = pipeBetween(new THREE.Vector3(0.3, 0.2, -halfW + 0.12), new THREE.Vector3(0.62, 1.3, -halfW + 0.12), 0.025, mats.safety, 'winchBrakeLever');
    w.add(brakeLever);
    onDeck(F, w, xW, 0);
    g.add(w);
    // drum (bergerak)
    const drum = new THREE.Group();
    drum.name = 'winchDrum';
    const yDrum = 0.74;
    drum.position.set(xW, deckAt(F, xW).y + yDrum, 0);
    drum.rotation.z = Math.atan(deckAt(F, xW).slope);
    const core = cyl(0.42, 0.42, 2 * halfW - 0.3, mats.wire);
    core.rotation.x = Math.PI / 2;
    drum.add(nm('winchWireLayer', core));
    for (const s of [-1, 1]) {
      const fl = cyl(0.56, 0.56, 0.06, mats.machinery);
      fl.rotation.x = Math.PI / 2;
      fl.position.z = s * (halfW - 0.12);
      drum.add(nm('winchFlange', fl));
    }
    const axle = cyl(0.1, 0.1, 2 * halfW + 0.1, mats.steel);
    axle.rotation.x = Math.PI / 2;
    drum.add(nm('winchAxle', axle));
    moving.winchDrum = drum;
  }

  // pelengkung tali tunda (towing arch) ×2 — kaki duduk di bibir bulwark
  const arches = [];
  const xEnd = F.xS + 1.0;
  for (const f of spec.archF) {
    const x = xHook - f * (xHook - xEnd);
    const d = deckAt(F, x);
    const zb = d.hw - 0.02;
    const yFoot = d.y + H + 0.05;
    const yApex = d.y + spec.archApex;
    const pts = [];
    for (let k = 0; k <= 24; k++) {
      const a = Math.PI * (k / 24);
      pts.push(new THREE.Vector3(x, yFoot + (yApex - yFoot) * Math.sin(a), zb * Math.cos(a)));
    }
    const c = new THREE.CatmullRomCurve3(pts);
    g.add(nm('towArch', tube(c, 0.1, mats.archSteel, 40)));
    for (const s of [-1, 1]) {
      const foot = rbox(0.42, 0.1, 0.34, mats.archSteel, { bevel: 0.015, seg: 1 });
      foot.position.set(x, yFoot - 0.02, s * (zb - 0.04));
      g.add(nm('towArchFoot', foot));
      // penyangga segitiga di bawah tapak, menempel di muka dalam bulwark ❓
      const br = gussetPlate(0.2, 0.55, 0.03, mats.archSteel);
      br.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, -s), new THREE.Vector3(0, -1, 0), new THREE.Vector3(-s, 0, 0)));
      br.position.set(x, yFoot - 0.06, s * d.hw);
      g.add(nm('towArchFoot', br));
    }
    arches.push({ x, yFoot, yApex, zb });
  }

  // H-bitt dekat buritan
  {
    const x = F.xS + spec.hBittX;
    const hb = new THREE.Group();
    hb.name = 'hBitt';
    const zPost = 0.95;
    for (const s of [-1, 1]) {
      const post = lathe([[0.001, 0], [0.16, 0], [0.16, 0.86], [0.2, 0.88], [0.2, 0.94], [0.001, 0.94]], mats.darkSteel);
      post.position.set(0, 0.04, s * zPost);
      hb.add(nm('hBittPost', post));
      const bp = rbox(0.5, 0.05, 0.5, mats.darkSteel, { bevel: 0.012, seg: 1 });
      bp.position.set(0, 0.025, s * zPost);
      hb.add(nm('hBittBasePlate', bp));
    }
    const bar = cyl(0.1, 0.1, 2 * zPost, mats.darkSteel);
    bar.rotation.x = Math.PI / 2;
    bar.position.y = 0.66;
    hb.add(nm('hBittCrossbar', bar));
    onDeck(F, hb, x, 0);
    g.add(hb);
  }

  // rel gesek buritan (stern tow rail) di atas bulwark transom + sudut
  {
    const path = hull.deckPath.filter((pt) => pt.u < 0.06);
    // urut sesuai jalur (kanan → transom → kiri)
    const pts = path.map((pt) => hull.bwOuterAt(pt, H).addScaledVector(pt.out, -0.012).add(new THREE.Vector3(0, 0.12, 0)));
    const c = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
    g.add(nm('sternTowRail', tubeAdaptive(c, 0.13, mats.archSteel)));
    capTubeEnds(g, c, 0.13, mats.archSteel, 'sternTowRail');
  }

  // bollard ganda: haluan, tengah-buritan, buritan
  const bollards = [
    { x: spec.xH1 + spec.bowBollardDx, inset: 0.62 },
    { x: spec.xAftBollard, inset: 0.6 },
    { x: F.xS + 1.35, inset: 0.7 },
  ];
  for (const b of bollards) {
    const d = deckAt(F, b.x);
    for (const s of [-1, 1]) {
      const bp = bollardPair(mats);
      onDeck(F, bp, b.x, s * (d.hw - b.inset));
      g.add(bp);
    }
  }

  // fairlead (lubang tali tambat): bibir baja menembus lubang di pelat bulwark, setinggi kepala bollard
  {
    const stadium = (P, w, h) => {
      const s = new P();
      const x = (w - h) / 2;
      s.moveTo(-x, -h / 2);
      s.lineTo(x, -h / 2);
      s.absarc(x, 0, h / 2, -Math.PI / 2, Math.PI / 2, false);
      s.lineTo(-x, h / 2);
      s.absarc(-x, 0, h / 2, Math.PI / 2, 1.5 * Math.PI, false);
      return s;
    };
    const { hw, hh } = CHOCK;
    const fs = stadium(THREE.Shape, 2 * hw + 0.2, 2 * hh + 0.16);
    fs.holes.push(stadium(THREE.Path, 2 * hw - 0.08, 2 * hh - 0.08));
    for (const c of hull.chocks) {
      const fl = extrude(fs, 0.16, mats.darkSteel, { bevel: 0.025, bevelSegments: 1 });
      fl.geometry.translate(0, 0, -0.08);
      const tang = new THREE.Vector3().crossVectors(c.up, c.pt.out).normalize();
      const n = new THREE.Vector3().crossVectors(tang, c.up);
      fl.position.copy(c.pos);
      fl.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(tang, c.up, n));
      g.add(nm('fairlead', fl));
      if (c.side < 0) sockets[c.fwd ? 'chock_bow' : 'chock_stern'] = { pos: c.pos.clone() };
    }
  }

  // ===================== (B) Dek haluan: windlass, jangkar, rantai =====================
  const xWl = spec.xH1 + spec.windlassDx;
  const dW = deckAt(F, xWl);
  const gypsyZ = 0.52;
  const shaftY = 0.62;
  {
    const wl = new THREE.Group();
    wl.name = 'windlass';
    const bed = rbox(1.1, 0.1, 2.3, mats.machinery, { bevel: 0.015, seg: 1 });
    bed.position.y = 0.05;
    wl.add(nm('windlassBedPlate', bed));
    const gb = rbox(0.62, 0.62, 0.5, mats.machinery, { bevel: 0.03, seg: 1 });
    gb.position.set(0, 0.45, 0);
    wl.add(nm('windlassGearbox', gb));
    const mot = cyl(0.2, 0.2, 0.55, mats.machinery);
    mot.rotation.z = Math.PI / 2;
    mot.position.set(-0.55, 0.4, 0);
    wl.add(nm('windlassMotor', mot));
    for (const s of [-1, 1]) {
      const ped = rbox(0.3, shaftY, 0.12, mats.machinery, { bevel: 0.015, seg: 1 });
      ped.position.set(0, shaftY / 2 + 0.05, s * 1.02);
      wl.add(nm('windlassPedestal', ped));
      const gy = lathe([[0.05, -0.1], [0.3, -0.1], [0.24, -0.04], [0.24, 0.04], [0.3, 0.1], [0.05, 0.1]], mats.darkSteel);
      gy.rotation.x = Math.PI / 2;
      gy.position.set(0, shaftY, s * gypsyZ);
      wl.add(nm('windlassGypsy', gy));
      const wd = lathe([[0.05, -0.17], [0.26, -0.17], [0.19, -0.13], [0.17, 0], [0.19, 0.13], [0.26, 0.17], [0.05, 0.17]], mats.darkSteel);
      wd.rotation.x = Math.PI / 2;
      wd.position.set(0, shaftY, s * 1.3);
      wl.add(nm('windlassWarpingDrum', wd));
      const sp = cyl(0.13, 0.13, 0.22, mats.darkSteel);
      sp.position.set(-0.36, 0.11, s * gypsyZ);
      wl.add(nm('chainSpurlingPipe', sp));
      const brk = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.025, 8, 28, 1.5 * Math.PI), mats.darkSteel);
      brk.position.set(0, shaftY, s * (gypsyZ + 0.16));
      brk.rotation.z = 0.75 * Math.PI;
      wl.add(nm('windlassBrakeBand', brk));
      // tromol yang dijepit sabuk rem + tuas pengencang berkaki di pelat dasar ❓
      const bd = cyl(0.29, 0.29, 0.06, mats.steel);
      bd.rotation.x = Math.PI / 2;
      bd.position.set(0, shaftY, s * (gypsyZ + 0.16));
      wl.add(nm('windlassBrakeBand', bd));
      const zB = s * (gypsyZ + 0.16);
      wl.add(pipeBetween(new THREE.Vector3(-0.30, 0.08, zB), new THREE.Vector3(-0.30, shaftY + 0.12, zB), 0.025, mats.darkSteel, 'windlassBrakeBand'));
    }
    const shaft = cyl(0.06, 0.06, 2.8, mats.steel);
    shaft.rotation.x = Math.PI / 2;
    shaft.position.y = shaftY;
    wl.add(nm('windlassShaft', shaft));
    onDeck(F, wl, xWl, 0);
    g.add(wl);
  }

  // kantong jangkar (hawse pocket) + jangkar + pipa hawse dek + rantai dek
  const anchorK = Math.cbrt(spec.anchorKg / 420);
  // mata rantai lonjong yang saling mengait: jarak antar mata = panjang lubang dalam
  const linkR = 0.05 * anchorK + 0.02;
  const linkT = 0.016 * anchorK + 0.006;
  const linkGeo = ringLathe(linkR, linkT, mats.anchor, 6).geometry.clone().scale(1, 1, 1.5);
  const pitch = 2 * 1.5 * (linkR - linkT) + 0.01;
  const deckLinks = [];
  moving.anchors = [];
  for (const side of [1, -1]) {
    const ua = spec.anchorU;
    const ya = F.sheer(ua) - spec.anchorDrop0;
    const v = F.vAtY(ua, ya);
    const p = F.P(ua, v);
    // normal permukaan lambung (beda hingga)
    const pu = F.P(Math.min(1, ua + 0.004), v).sub(F.P(ua - 0.004, v));
    const pv = F.P(ua, Math.min(1, v + 0.01)).sub(F.P(ua, v - 0.01));
    const n = new THREE.Vector3().crossVectors(pu, pv).normalize();
    if (side < 0) {
      p.z = -p.z;
      n.z = -n.z;
    }
    const up = new THREE.Vector3(0, 1, 0).addScaledVector(n, -n.y).normalize();
    const xAx = new THREE.Vector3().crossVectors(up, n).normalize();
    const basis = new THREE.Matrix4().makeBasis(xAx, up, n);
    const pocket = new THREE.Group();
    pocket.name = 'hawsePocket';
    pocket.position.copy(p);
    pocket.quaternion.setFromRotationMatrix(basis);
    const fs = new THREE.Shape();
    const pw = 0.95 * anchorK;
    const ph = 1.25 * anchorK;
    const r = 0.22 * anchorK;
    fs.moveTo(-pw / 2 + r, -ph / 2);
    fs.lineTo(pw / 2 - r, -ph / 2);
    fs.absarc(pw / 2 - r, -ph / 2 + r, r, -Math.PI / 2, 0, false);
    fs.lineTo(pw / 2, ph / 2 - r);
    fs.absarc(pw / 2 - r, ph / 2 - r, r, 0, Math.PI / 2, false);
    fs.lineTo(-pw / 2 + r, ph / 2);
    fs.absarc(-pw / 2 + r, ph / 2 - r, r, Math.PI / 2, Math.PI, false);
    fs.lineTo(-pw / 2, -ph / 2 + r);
    fs.absarc(-pw / 2 + r, -ph / 2 + r, r, Math.PI, 1.5 * Math.PI, false);
    const inner = new THREE.Path(fs.getPoints(6).map((q) => q.clone().multiplyScalar(0.84)).reverse());
    const frameShape = new THREE.Shape(fs.getPoints(6));
    frameShape.holes.push(inner);
    const frame = extrude(frameShape, 0.09, mats.hull, { bevel: 0.008, bevelSegments: 1 });
    frame.geometry.translate(0, 0, -0.03);
    pocket.add(nm('hawsePocketFrame', frame));
    const recess = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(fs.getPoints(6).map((q) => q.clone().multiplyScalar(0.86))), 6), mats.recess);
    recess.position.z = 0.012;
    pocket.add(nm('hawsePocketRecess', recess));
    const pipe = cyl(0.14 * anchorK, 0.14 * anchorK, 0.12, mats.darkSteel);
    pipe.rotation.x = Math.PI / 2;
    pipe.position.set(0, ph * 0.28, 0.03);
    pocket.add(nm('hawsePipeLip', pipe));
    g.add(pocket);
    // jangkar (bergerak turun)
    const an = hallAnchor(mats, anchorK);
    const ag = new THREE.Group();
    ag.name = side > 0 ? 'anchorStbd' : 'anchorPort';
    ag.position.copy(p).addScaledVector(n, 0.1).addScaledVector(up, -ph * 0.42);
    ag.quaternion.setFromRotationMatrix(basis);
    ag.add(an);
    // rantai gantung (muncul saat jangkar turun)
    const hang = new THREE.InstancedMesh(linkGeo, mats.anchor, 60);
    hang.name = 'anchorChainHanging';
    hang.count = 0;
    const hangTop = p.clone().addScaledVector(n, 0.1).addScaledVector(up, ph * 0.28);
    moving.anchors.push({ group: ag, base: ag.position.clone(), hang, hangTop, shankTop: 1.05 * anchorK + 0.06 * anchorK, upV: up.clone(), pitch });

    // pipa hawse di dek + rantai dek dari gypsy ke pipa hawse
    const xh = xWl + spec.hawseDeckDx; // pipa hawse di depan windlass
    const dh = deckAt(F, xh);
    const zh = side * Math.min(dh.hw - 0.5, 0.85);
    const lip = lathe([[0.15, 0], [0.24, 0], [0.24, 0.1], [0.19, 0.12], [0.15, 0.12]], mats.darkSteel);
    onDeck(F, lip, xh, zh);
    g.add(nm('hawseDeckPipe', lip));
    const A = new THREE.Vector3(xWl, dW.y + shaftY + 0.24, side * gypsyZ);
    const Bp = new THREE.Vector3(xh, dh.y + 0.08, zh);
    const len = A.distanceTo(Bp);
    const nL = Math.floor(len / pitch);
    const dir = Bp.clone().sub(A).normalize();
    for (let i = 0; i <= nL; i++) deckLinks.push({ p: A.clone().addScaledVector(dir, i * pitch), dir: dir.clone(), twist: i % 2 });
  }
  const dl = new THREE.InstancedMesh(linkGeo, mats.anchor, deckLinks.length);
  dl.name = 'anchorChainDeck';
  {
    const q = new THREE.Quaternion();
    const m = new THREE.Matrix4();
    deckLinks.forEach((l, i) => {
      q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), l.dir);
      const tw = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), l.twist ? Math.PI / 2 : 0);
      // cincin lathe: sumbu Y = normal bidang mata rantai → putar agar bidang mata searah rantai
      const lay = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2);
      const qq = q.clone().multiply(tw).multiply(lay);
      m.compose(l.p, qq, new THREE.Vector3(1, 1, 1));
      dl.setMatrixAt(i, m);
    });
  }

  // ===================== (C) Ventilasi & palka =====================
  for (const s of [-1, 1]) {
    const x = spec.xH1 + 0.55;
    const d = deckAt(F, x);
    const z = s * Math.min(d.hw - 0.75, 2.0);
    const gv = new THREE.Group();
    gv.name = 'gooseneckVent';
    const r = 0.11;
    const up = 0.72;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, up, 0),
      new THREE.Vector3(0, up + 0.16, 0),
      new THREE.Vector3(0.09, up + 0.26, 0),
      new THREE.Vector3(0.22, up + 0.22, 0),
      new THREE.Vector3(0.28, up + 0.06, 0),
    ]);
    gv.add(nm('gooseneckVentPipe', tube(curve, r, mats.houseTrim, 20)));
    const coam = cyl(r + 0.04, r + 0.06, 0.12, mats.houseTrim);
    coam.position.y = 0.06;
    gv.add(nm('gooseneckVentCoaming', coam));
    gv.rotation.y = s > 0 ? -Math.PI / 2 : Math.PI / 2;
    onDeck(F, gv, x, z);
    gv.rotation.y = s > 0 ? -Math.PI / 2 : Math.PI / 2;
    g.add(gv);
  }
  for (const s of [-1, 1]) {
    const x = spec.xMushroom;
    const mv = new THREE.Group();
    mv.name = 'mushroomVent';
    const stem = cyl(0.14, 0.16, 0.62, mats.houseTrim);
    stem.position.y = 0.31;
    mv.add(nm('mushroomVentStem', stem));
    const cap = lathe([[0.001, 0.66], [0.32, 0.66], [0.33, 0.7], [0.24, 0.8], [0.001, 0.84]], mats.houseTrim);
    mv.add(nm('mushroomVentCap', cap));
    onDeck(F, mv, x, s * spec.mushroomZ);
    g.add(mv);
  }
  {
    const x = spec.xHatch;
    const hg = new THREE.Group();
    hg.name = 'escapeHatch';
    const co = rbox(0.86, 0.45, 0.86, mats.houseTrim, { bevel: 0.02, seg: 1 });
    co.position.y = 0.225;
    hg.add(nm('escapeHatchCoaming', co));
    const lid = rbox(0.94, 0.06, 0.94, mats.houseTrim, { bevel: 0.015, seg: 1 });
    lid.position.y = 0.48;
    hg.add(nm('escapeHatchLid', lid));
    for (const s of [-1, 1]) {
      const hinge = cyl(0.03, 0.03, 0.14, mats.darkSteel);
      hinge.rotation.x = Math.PI / 2;
      hinge.position.set(-0.47, 0.47, s * 0.28);
      hg.add(nm('escapeHatchHinge', hinge));
      const dog = rbox(0.04, 0.05, 0.12, mats.darkSteel, { bevel: 0.006, seg: 1 });
      dog.position.set(0.47, 0.42, s * 0.25);
      hg.add(nm('escapeHatchDog', dog));
    }
    onDeck(F, hg, x, spec.hatchZ);
    g.add(hg);
  }

  g.userData.instanced = [dl];
  return { group: g, moving, sockets, arches, xHook, dHook, instanced: [dl] };
}
