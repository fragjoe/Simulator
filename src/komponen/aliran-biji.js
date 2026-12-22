// Komponen pakai ulang: aliran biji curah yang jatuh bebas (gaya B 👤 §202).
// Tiga lapis: badan aliran yang padat, butiran lepas di tepinya, dan sedikit debu di titik jatuh.
// - Penampang badan aliran diambil dari ukuran MULUT KELUAR alat (`shape`), jadi tiap alat berbeda (👤 §202).
// - Gerak memakai rumus jatuh bebas 📐: v(s) = √(v0² + 2·g·s). Saat dibuka ujungnya jatuh dulu, saat ditutup ekornya habis dulu.
// - Bentuk dihitung di GPU dari ukuran mesh sederhana, sehingga satu material dipakai semua aliran sejenis.
import * as THREE from 'three';
import {
  attribute, cameraPosition, cameraWorldMatrix, cos, float, fract, max, min, mix, modelWorldMatrix, modelWorldMatrixInverse,
  positionGeometry, pow, sin, smoothstep, sqrt, step, texture, transformNormalToView, userData, uv, varying, vec2, vec3, vec4,
} from 'three/tsl';
import { createRng } from '../core/rng.js';

const G = 9.81; // 📐 percepatan gravitasi m/s²
const FIT = 0.94; // ❓ asumsi: aliran penuh mengisi 94% mulut, sisanya celah ke dinding
const THIN = 0.35; // ❓ asumsi: pangkat penyempitan; air murni 0,5, biji lebih longgar karena udara ikut terseret
const LOOSEN = 0.018; // ❓ asumsi: aliran merenggang 1,8% per meter jatuh
const PATTERN = 4; // ❓ asumsi: kecepatan acuan pola butir (m/s)
const SINK = 0.06; // ujung aliran masuk 6 cm ke tumpukan supaya tidak ada celah
const BOUNCE_LIFE = 0.6; // ❓ asumsi: umur butiran yang memantul (detik)
const DUST_LIFE = 2.2; // ❓ asumsi: umur satu kepulan debu (detik)

// Ukuran butir 📐 (panjang × lebar × tebal, mm): gandum 7,1 × 3,3 × 3,0; jagung 10,65 × 7,85 × 4,88.
// Dari jauh butir diperbesar supaya tetap ± 2 piksel (`perMeter`, batas `far`), ❓ asumsi tampilan.
const GRAINS = {
  Gandum: { color: '#d4a84f', size: 0.0071, aspect: [1, 0.46, 0.42], perMeter: 0.0015, far: 0.06, count: 220, bounce: 0.12, tile: 1.1, dots: 5200, dot: 1.5 },
  Jagung: { color: '#e2b63b', size: 0.01065, aspect: [1, 0.74, 0.46], perMeter: 0.0019, far: 0.085, count: 150, bounce: 0.3, tile: 1.1, dots: 2600, dot: 2.5 },
};

const U = (name) => userData(name, 'float');
const speedAt = (s) => sqrt(U('v0').mul(U('v0')).add(s.max(0).mul(2 * G)));
const thinAt = (s, v) => pow(U('v0').div(v), THIN).mul(s.max(0).mul(LOOSEN).add(1));

// Pola butir (R) dan gumpalan halus (G), berulang tanpa sambungan.
function grainMap(spec, seed) {
  const n = 256;
  const px = new Uint8Array(n * n * 4);
  const rng = createRng(seed);
  const cells = 8;
  const grid = Array.from({ length: cells * cells }, () => rng());
  const ease = (t) => t * t * (3 - 2 * t);
  const cell = (x, y) => grid[((y + cells) % cells) * cells + ((x + cells) % cells)];
  const clump = new Float32Array(n * n);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const gx = (x / n) * cells, gy = (y / n) * cells;
      const ix = Math.floor(gx), iy = Math.floor(gy), fx = ease(gx - ix), fy = ease(gy - iy);
      const a = cell(ix, iy) + (cell(ix + 1, iy) - cell(ix, iy)) * fx;
      const b = cell(ix, iy + 1) + (cell(ix + 1, iy + 1) - cell(ix, iy + 1)) * fx;
      clump[y * n + x] = a + (b - a) * fy;
    }
  }
  for (let i = 0; i < n * n; i++) px.set([150, 0, 0, 255], i * 4);
  for (let i = 0; i < spec.dots; i++) {
    const cx = rng() * n, cy = rng() * n, r = spec.dot * (0.75 + rng() * 0.6), light = 165 + rng() * 90;
    for (let y = Math.floor(cy - r * 1.7); y <= cy + r * 1.7; y++) {
      for (let x = Math.floor(cx - r); x <= cx + r; x++) {
        const d = ((x - cx) / r) ** 2 + ((y - cy) / (r * 1.7)) ** 2;
        if (d < 1) px[((y & (n - 1)) * n + (x & (n - 1))) * 4] = light * (1 - d * 0.28);
      }
    }
  }
  for (let i = 0; i < n * n; i++) px[i * 4 + 1] = Math.round(clump[i] * 150 + (px[i * 4] / 255) * 105);
  const map = new THREE.DataTexture(px, n, n, THREE.RGBAFormat);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.magFilter = THREE.LinearFilter;
  map.generateMipmaps = true;
  map.anisotropy = 4;
  map.needsUpdate = true;
  return map;
}

function columnMaterial(spec, map) {
  const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.95, metalness: 0, side: THREE.DoubleSide });
  const p = positionGeometry;
  const s = U('tail').sub(p.y.mul(U('len')));
  const v = speedAt(s);
  const fall = v.sub(U('v0')).div(G); // lama jatuh sampai jarak s
  const beat = fall.sub(U('clock')); // satu gumpalan biji = satu nilai beat, jadi pola ikut jatuh dengan percepatan yang benar
  const angle = uv().x.mul(Math.PI * 2);
  const swell = sin(angle.mul(3).add(beat.mul(11)).add(U('seed'))).mul(sin(angle.mul(2).sub(beat.mul(17)))).mul(smoothstep(0.1, 1.4, s)).mul(0.07);
  const flare = smoothstep(U('foot').sub(0.4), U('foot'), s).mul(0.4);
  const k = thinAt(s, v).mul(swell.add(1)).mul(flare.add(1));
  m.positionNode = vec3(p.x.mul(k).add(U('pushX').mul(fall).div(U('halfX'))), p.y, p.z.mul(k).add(U('pushZ').mul(fall).div(U('halfZ'))));

  const along = beat.mul(PATTERN / spec.tile);
  const st = varying(vec4(uv().x.mul(U('wrap')), along, uv().x.mul(U('wrapWide')), along.mul(0.25).add(U('seed'))));
  const dist = varying(s);
  const fine = texture(map, st.xy);
  const wide = texture(map, st.zw).g;
  m.colorNode = vec3(...new THREE.Color(spec.color).toArray()).mul(fine.r.mul(1.15).add(wide.mul(0.3)).add(0.04));
  // Tepi robek: makin jauh jatuh makin berlubang; ujung depan dan ekor paling longgar.
  const loose = smoothstep(0.6, 7, dist).mul(0.32);
  const front = smoothstep(U('head').sub(0.9), U('head'), dist).mul(U('landed').oneMinus()).mul(0.85);
  const back = smoothstep(U('tail'), U('tail').add(0.9), dist).oneMinus().mul(U('closing')).mul(0.85);
  const sparse = U('flow').oneMinus().mul(0.4); // aliran kecil (tetesan) tampak jarang, bukan tirai padat
  m.maskNode = fine.g.mul(0.35).add(wide.mul(0.65)).greaterThan(max(loose, max(front, back)).add(sparse).add(0.08));
  return m;
}

function looseMaterial(spec) {
  const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.85, metalness: 0 });
  const a = attribute('seedA', 'vec4'), b = attribute('seedB', 'vec4');
  const total = U('fallTime').add(BOUNCE_LIFE);
  const t = fract(U('phase').add(a.x)).mul(total);
  const tf = min(t, U('fallTime')), tb = t.sub(U('fallTime')).max(0);
  const s = U('v0').mul(tf).add(tf.mul(tf).mul(G / 2));
  const v = speedAt(s);
  const angle = a.y.mul(Math.PI * 2);
  const round = vec2(cos(angle), sin(angle));
  const dir = mix(round, round.div(max(round.x.abs(), round.y.abs())), U('square'));
  // di mulut masih di dalam aliran, makin turun makin menyebar ke luar tepi
  const out = thinAt(s, v).mul(a.z.mul(min(s, 4)).mul(0.13).add(0.86));
  const hop = tb.mul(b.y.mul(1.1).add(0.5));
  const x = dir.x.mul(U('halfX')).mul(out).add(U('pushX').mul(tf)).add(round.x.mul(hop));
  const z = dir.y.mul(U('halfZ')).mul(out).add(U('pushZ').mul(tf)).add(round.y.mul(hop));
  const y = s.negate().add(tb.mul(b.z.mul(1.3).add(0.9))).sub(tb.mul(tb).mul(G / 2));
  const center = vec3(x, y, z);

  const far = modelWorldMatrix.mul(vec4(center, 1)).xyz.distance(cameraPosition);
  const size = far.mul(spec.perMeter).clamp(spec.size, spec.far).mul(b.w.mul(0.5).add(0.75));
  const jumps = step(a.w, spec.bounce);
  const shown = step(b.x, U('flow'))
    .mul(step(U('tail'), s)).mul(step(s, U('head')))
    .mul(mix(step(t, U('fallTime')), float(1), jumps.mul(U('landed'))))
    .mul(smoothstep(90, 130, far).oneMinus()); // ❓ asumsi: butiran lepas tidak terlihat lagi di atas 130 m
  const turn = t.mul(b.y.mul(9).add(3)).add(a.y.mul(40));
  const g = positionGeometry.mul(100).mul(vec3(...spec.aspect));
  const g1 = vec3(g.x.mul(cos(turn)).sub(g.y.mul(sin(turn))), g.x.mul(sin(turn)).add(g.y.mul(cos(turn))), g.z);
  const yaw = b.z.mul(40);
  const g2 = vec3(g1.x.mul(cos(yaw)).add(g1.z.mul(sin(yaw))), g1.y, g1.z.mul(cos(yaw)).sub(g1.x.mul(sin(yaw))));
  m.positionNode = center.add(g2.mul(size).mul(0.5).mul(shown));
  m.colorNode = vec3(...new THREE.Color(spec.color).toArray()).mul(varying(b.w.mul(0.5).add(0.8)));
  return m;
}

function dustMaterial(spec) {
  const m = new THREE.MeshStandardNodeMaterial({ roughness: 1, metalness: 0, transparent: true, depthWrite: false });
  const a = attribute('seedA', 'vec4');
  const age = fract(U('dustPhase').add(a.x));
  const reach = max(U('halfX'), U('halfZ'));
  const size = age.mul(1.5).add(0.5).mul(reach.mul(0.9).add(0.35));
  const angle = a.y.mul(Math.PI * 2);
  const go = reach.mul(0.55).add(age.mul(a.z.mul(0.9).add(0.5)));
  const center = vec3(
    U('pushX').mul(U('fallTime')).add(cos(angle).mul(go)),
    U('foot').negate().add(size.mul(0.42)).add(age.mul(a.w.mul(0.7).add(0.3))),
    U('pushZ').mul(U('fallTime')).add(sin(angle).mul(go)),
  );
  const q = positionGeometry.xy.mul(100);
  const middle = modelWorldMatrix.mul(vec4(center, 1)).xyz;
  const far = middle.distance(cameraPosition);
  const near = smoothstep(80, 130, far).oneMinus();
  const world = middle.add(cameraWorldMatrix.mul(vec4(q.mul(size).mul(step(0.001, near)), 0, 0)).xyz);
  m.positionNode = modelWorldMatrixInverse.mul(vec4(world, 1)).xyz;
  m.normalNode = transformNormalToView(vec3(0, 1, 0));
  const hue = new THREE.Color(spec.color).lerp(new THREE.Color('#efe6d2'), 0.6);
  m.colorNode = vec3(...hue.toArray());
  const soft = smoothstep(0, 1, uv().sub(0.5).length().mul(2)).oneMinus();
  const life = varying(smoothstep(0, 0.18, age).mul(smoothstep(0.35, 1, age).oneMinus()).mul(near).mul(U('dust')));
  m.opacityNode = soft.mul(life);
  return m;
}

const looks = new Map();
function lookOf(grain) {
  const type = GRAINS[grain] ? grain : 'Gandum';
  if (!looks.has(type)) {
    const spec = GRAINS[type];
    const look = { spec, column: columnMaterial(spec, grainMap(spec, type === 'Jagung' ? 2107 : 2008)), loose: looseMaterial(spec), dust: dustMaterial(spec) };
    for (const m of [look.column, look.loose, look.dust]) m.userData.noMerge = true;
    looks.set(type, look);
  }
  return looks.get(type);
}

// Tabung satuan: radius 1, dari y = 0 (mulut) ke y = −1 (ujung bawah).
const tubes = {};
function tubeGeometry(square) {
  const key = square ? 'square' : 'round';
  if (tubes[key]) return tubes[key];
  const around = 32, rows = 22;
  const pos = [], nor = [], tex = [], idx = [];
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i <= around; i++) {
      const t = (i / around) * Math.PI * 2;
      let x = Math.cos(t), z = Math.sin(t);
      if (square) { // persegi bersudut bulat
        const k = 1 / (Math.abs(x) ** 7 + Math.abs(z) ** 7) ** (1 / 7);
        x *= k; z *= k;
      }
      const nx = square ? Math.sign(x) * Math.abs(x) ** 6 : x, nz = square ? Math.sign(z) * Math.abs(z) ** 6 : z;
      const l = Math.hypot(nx, nz) || 1;
      pos.push(x, -j / rows, z);
      nor.push(nx / l, 0, nz / l);
      tex.push(i / around, 1 - j / rows);
    }
  }
  const w = around + 1;
  for (let j = 0; j < rows; j++) for (let i = 0; i < around; i++) {
    const a = j * w + i;
    idx.push(a, a + 1, a + w, a + 1, a + w + 1, a + w);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(tex, 2));
  g.setIndex(idx);
  return (tubes[key] = g);
}

// Bentuk dasar sengaja 1 cm (dibesarkan di GPU) supaya kotak batas aset tidak ikut membesar.
function seeded(base, count, seed) {
  const g = new THREE.InstancedBufferGeometry();
  g.index = base.index;
  for (const k of ['position', 'normal', 'uv']) g.setAttribute(k, base.attributes[k]);
  const rng = createRng(seed);
  for (const k of ['seedA', 'seedB']) {
    g.setAttribute(k, new THREE.InstancedBufferAttribute(Float32Array.from({ length: count * 4 }, () => rng()), 4));
  }
  g.instanceCount = count;
  return g;
}
const seeds = new Map();
function looseGeometry(count) {
  if (!seeds.has(count)) seeds.set(count, seeded(new THREE.IcosahedronGeometry(0.01, 0), count, 4100 + count));
  return seeds.get(count);
}
let puffs = null;
const dustGeometry = () => (puffs ??= seeded(new THREE.PlaneGeometry(0.01, 0.01), 9, 77));

const _q = new THREE.Quaternion(), _v = new THREE.Vector3(), _e = new THREE.Euler(0, 0, 0, 'YXZ');
const noHit = () => {};

/**
 * @param {object} o
 * @param {string} o.name - nama mesh badan aliran (kode QC)
 * @param {'Gandum'|'Jagung'} [o.grain]
 * @param {{r:number}|{x:number,z:number}} o.shape - mulut keluar alat: jari-jari, atau lebar penuh X × Z (meter)
 * @param {number} [o.v0] - kecepatan biji saat lepas dari mulut (m/s)
 * @param {number} [o.dust] - 0..1 banyaknya debu di titik jatuh
 * @param {number} [o.seed]
 * @param {number|(() => number)} [o.floor] - tinggi dunia permukaan jatuh; bila tidak diisi pakai `drop`
 * @returns {{group, column, set, step, settle, state}}
 */
export function createGrainStream({ name, grain = 'Gandum', shape, v0 = 2, dust = 0.5, seed = 1, floor = null }) {
  const look = lookOf(grain);
  const { spec } = look;
  const group = new THREE.Group();
  group.name = `${name}Stream`;
  group.visible = false;
  group.userData.noDetailCull = true;

  // Satu objek nilai dipakai tiga mesh, dibaca GPU lewat userData().
  const u = {
    noDetailCull: true, noCollide: true, seed: (seed * 0.61803) % 1, square: 0, v0, clock: 0, phase: 0, dustPhase: 0, flow: 0,
    head: 0, tail: 0, len: 0.01, foot: 1e4, landed: 0, closing: 0, fallTime: 1, dust: 0, halfX: 0.01, halfZ: 0.01, pushX: 0, pushZ: 0, wrap: 1, wrapWide: 1,
  };
  const part = (geometry, material, id) => {
    const m = new THREE.Mesh(geometry, material);
    m.name = id;
    m.userData = u;
    m.receiveShadow = true;
    return m;
  };
  const isSquare = shape.r === undefined;
  const column = part(tubeGeometry(isSquare), look.column, name);
  const loose = part(looseGeometry(spec.count), look.loose, `${name}Loose`);
  const puff = part(dustGeometry(), look.dust, `${name}Dust`);
  for (const m of [loose, puff]) { m.frustumCulled = false; m.raycast = noHit; }
  puff.renderOrder = 2;
  column.visible = false;
  column.scale.set(0.01, 0.01, 0.01);
  group.add(column, loose, puff);

  const want = { flow: 0, drop: 1, floor, shape, v0, pushX: 0, pushZ: 0 };
  const st = { active: false, headTime: 0, tailTime: 0, shownFlow: 0, settled: 0 };
  const clockWrap = (spec.tile * 800) / PATTERN; // pola berulang tepat di sini
  const fallTo = (t) => u.v0 * t + (G / 2) * t * t;
  const timeFor = (d) => (Math.sqrt(u.v0 * u.v0 + 2 * G * d) - u.v0) / G;

  function hide() {
    st.active = false;
    st.headTime = st.tailTime = st.shownFlow = st.settled = 0;
    u.head = u.tail = u.closing = u.landed = u.dust = u.flow = 0;
    group.visible = column.visible = false;
    column.scale.set(0.01, 0.01, 0.01);
    column.position.y = 0;
  }

  // Aliran selalu jatuh tegak lurus bumi walaupun corong atau baknya miring.
  function upright() {
    const parent = group.parent;
    if (!parent) return 0;
    parent.updateWorldMatrix(true, false);
    parent.matrixWorld.decompose(_v, _q, group.scale);
    group.scale.set(1, 1, 1);
    _e.setFromQuaternion(_q, 'YXZ');
    _e.x = _e.z = 0;
    group.quaternion.setFromEuler(_e).premultiply(_q.invert());
    return _v.copy(group.position).applyMatrix4(parent.matrixWorld).y;
  }

  function layout(mouthY) {
    const target = typeof want.floor === 'function' ? want.floor() : want.floor;
    const drop = Math.max(0.12, target == null ? want.drop : mouthY - target);
    const sh = want.shape;
    // ❓ asumsi: pintu yang belum terbuka penuh menyempitkan aliran sampai 45% lebar mulut
    const open = FIT * (0.45 + 0.55 * Math.sqrt(st.shownFlow));
    u.halfX = Math.max(0.01, (isSquare ? sh.x / 2 : sh.r) * open);
    u.halfZ = Math.max(0.01, (isSquare ? sh.z / 2 : sh.r) * open);
    u.square = isSquare ? 1 : 0;
    u.v0 = Math.max(0.3, want.v0);
    u.pushX = want.pushX;
    u.pushZ = want.pushZ;
    const round = isSquare ? 4 * (u.halfX + u.halfZ) : Math.PI * 2 * u.halfX;
    u.wrap = Math.max(1, Math.round(round / spec.tile));
    u.wrapWide = Math.max(1, Math.round(round / spec.tile / 2.5));
    return drop;
  }

  function place(drop) {
    if (!u.landed && fallTo(st.headTime) >= drop) u.landed = 1;
    if (u.landed) st.headTime = Math.max(st.headTime, timeFor(drop));
    u.head = u.landed ? drop : fallTo(st.headTime);
    u.tail = Math.min(u.head, fallTo(st.tailTime));
    u.foot = u.landed ? drop : 1e4;
    u.closing = st.tailTime > 0 ? 1 : 0;
    u.fallTime = timeFor(drop);
    u.flow = st.shownFlow;
    u.dust = dust * 0.14 * st.settled * (0.4 + 0.6 * st.shownFlow);
    u.len = Math.max(0.01, u.head - u.tail + (u.landed ? SINK : 0));
    column.position.y = -u.tail;
    column.scale.set(u.halfX, u.len, u.halfZ);
  }

  /** Atur target: flow 0..1, drop (m) atau floor (tinggi dunia), shape, v0, pushX/pushZ (m/s mendatar). */
  function set(next) {
    Object.assign(want, next);
  }

  /** Majukan aliran. dt = waktu simulasi; dtView = waktu gerak butir di layar (tidak ikut dipercepat). */
  function step_(dt, dtView = dt) {
    const open = want.flow > 0.002;
    if (!st.active) {
      if (!open || !(dt > 0)) return false;
      st.active = true;
      st.shownFlow = want.flow;
      group.visible = column.visible = true;
      column.castShadow = loose.castShadow = puff.castShadow = false;
    }
    if (open && !u.closing) st.shownFlow += (want.flow - st.shownFlow) * Math.min(1, dt * 5);
    const drop = layout(upright());
    st.headTime += dt;
    if (!open || u.closing) st.tailTime += dt; // dibuka lagi saat ekor masih jatuh: habiskan dulu, lalu mulai baru
    place(drop);
    const landing = u.landed && u.tail < u.head;
    st.settled += ((landing ? 1 : 0) - st.settled) * Math.min(1, dt * 2.5);
    if (u.closing && u.tail >= u.head) { hide(); return false; }
    u.clock = (u.clock + dtView) % clockWrap;
    u.phase = (u.phase + dtView / (u.fallTime + BOUNCE_LIFE)) % 1;
    u.dustPhase = (u.dustPhase + dtView / DUST_LIFE) % 1;
    return true;
  }

  /** Langsung ke keadaan mengalir penuh sampai permukaan (untuk uji dan pose diam). */
  function settle() {
    if (!(want.flow > 0.002)) { hide(); return; }
    hide();
    step_(1e-4, 0);
    st.shownFlow = want.flow;
    st.headTime = 1e3;
    st.settled = 1;
    place(layout(upright()));
  }

  return {
    group, column, set, step: step_, settle,
    get state() {
      return { active: st.active, flow: want.flow, drop: u.landed ? u.head : null, head: u.head, tail: u.tail, halfX: u.halfX, halfZ: u.halfZ, landed: !!u.landed };
    },
  };
}
