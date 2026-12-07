// Alat QC di viewer:
//  1. Klik bagian objek → breadcrumb (bisa diklik untuk naik ke induknya), tooltip detail, salin kode ringkas.
//  2. Tombol sudut kamera tetap (umum + khusus per aset lewat asset.views).
import * as THREE from 'three';

let ctx; // { renderer, camera, controls, scene, state, getActives }
let selected = null; // Object3D terpilih (mesh, group, atau root aset)
let boxHelper = null;
const ray = new THREE.Raycaster();
const ndc = new THREE.Vector2();

// ---------- UI ----------
// Gaya ada di src/ui.css. Ikon: Tabler Icons (kelas "ti ti-<nama>").
export const ic = (name) => `<i class="ti ti-${name}"></i>`;

function injectUi() {
  for (const [id, cls] of [['pick', 'ui-panel'], ['views', 'ui-panel'], ['qcTip', '']]) {
    const el = document.createElement('div');
    el.id = id;
    el.className = cls;
    document.body.appendChild(el);
  }
}

// Tooltip kustom (tanpa jeda). Dipakai di panel pick, tombol kamera, dan UI viewer.
export function tipOn(el, html) {
  el.dataset.tip = '1';
  el._tip = html;
}
function setupTooltip() {
  const tip = document.getElementById('qcTip');
  const hideTip = () => (tip.style.display = 'none');
  addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return hideTip();
    const t = e.target.closest?.('[data-tip]');
    if (!t) return hideTip();
    tip.innerHTML = typeof t._tip === 'function' ? t._tip() : t._tip;
    tip.style.display = 'block';
    const w = tip.offsetWidth, h = tip.offsetHeight;
    tip.style.left = `${Math.min(e.clientX + 12, innerWidth - w - 8)}px`;
    tip.style.top = `${Math.min(e.clientY + 14, innerHeight - h - 8)}px`;
  });
  addEventListener('pointerdown', hideTip);
  addEventListener('wheel', hideTip, { passive: true });
  addEventListener('touchstart', hideTip, { passive: true });
  addEventListener('blur', hideTip);
  document.documentElement.addEventListener('mouseleave', hideTip);
}

// ---------- Identifikasi ----------
function ownerOf(obj) {
  for (const a of ctx.getActives()) {
    let o = obj;
    while (o) {
      if (o === a.asset.root) return a;
      o = o.parent;
    }
  }
  return null;
}

// Rantai objek bernama dari root aset ke obj (root tidak termasuk).
function chainOf(obj, root) {
  const chain = [];
  let o = obj;
  while (o && o !== root) {
    if (o.name && !o.name.startsWith('socket:')) chain.unshift(o);
    o = o.parent;
  }
  return chain;
}
const pathOf = (obj, root) => chainOf(obj, root).map((o) => o.name).join(' › ');

// Kode unik ringkas, mis. "C:pintuKanan/batang#1@0.34". Jalur dipendekkan selama tetap unik.
function shortCode(def, asset, obj, path, idx, total) {
  const prefix = def.code ?? def.id;
  if (obj === asset.root) return prefix;
  const parts = path.split(' › ');
  const all = new Set();
  asset.root.traverse((o) => {
    if (o !== asset.root && (o.isMesh || o.name)) all.add(pathOf(o, asset.root));
  });
  const last = (pp) => pp.split(' › ').slice(-1)[0];
  const topLast = (pp) => {
    const q = pp.split(' › ');
    return q.length > 1 ? `${q[0]}/${q[q.length - 1]}` : q[0];
  };
  const leaf = parts[parts.length - 1];
  let name;
  if ([...all].filter((pp) => last(pp) === leaf).length === 1) name = leaf;
  else if ([...all].filter((pp) => topLast(pp) === topLast(path)).length === 1) name = topLast(path);
  else name = parts.join('/');
  let code = `${prefix}:${name}`;
  if (total > 1) code += `#${idx}`;
  const st = ctx.state;
  if (asset.demo && !st.play && st.phase > 0.001) code += `@${st.phase.toFixed(2)}`;
  return code;
}

function describe(obj) {
  const owner = ownerOf(obj);
  if (!owner) return null;
  const { def, asset } = owner;
  const path = pathOf(obj, asset.root);
  const isGroup = !obj.isMesh;

  // nomor urut di antara objek sejenis (mesh/kelompok) dengan jalur yang sama
  const same = [];
  if (obj !== asset.root)
    asset.root.traverse((o) => {
      if (o !== asset.root && !o.isMesh === isGroup && pathOf(o, asset.root) === path) same.push(o);
    });
  const idx = Math.max(1, same.indexOf(obj) + 1);
  const total = Math.max(1, same.length);

  const box = new THREE.Box3().setFromObject(obj);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const local = asset.root.worldToLocal(center.clone());
  const colors = new Set();
  let parts = 0;
  obj.traverse((o) => {
    if (!o.isMesh) return;
    parts++;
    if (o.material?.color) colors.add(`#${o.material.color.getHexString()}`);
  });

  return {
    def, asset, obj, path, idx, total, size, local, center,
    colors: [...colors], parts,
    code: shortCode(def, asset, obj, path, idx, total),
    radius: Math.max(size.x, size.y, size.z),
  };
}

const labelOf = (def, name) => def.labels?.[name] ?? name;

// Detail untuk tooltip, tersusun ke bawah.
function tipHtml(d) {
  const f = (n) => n.toFixed(2);
  const sw = (c) => `<span class="sw" style="background:${c}"></span>`;
  const col = d.colors.length === 1
    ? `${sw(d.colors[0])}${d.colors[0]}`
    : `${d.colors.slice(0, 8).map(sw).join('')} ${d.colors.length} warna`;
  return [
    `<span class="dim">ID: ${d.path || d.def.id}</span>`,
    `dari (${d.idx}/${d.total})${d.parts > 1 ? ` · ${d.parts} bagian` : ''}`,
    `P ${f(d.size.x)} × L ${f(d.size.z)} × T ${f(d.size.y)} m`,
    `x ${f(d.local.x)}  y ${f(d.local.y)}  z ${f(d.local.z)}`,
    col,
    `<span class="dim">salin → ${d.code}</span>`,
  ].join('\n');
}

function select(obj) {
  const el = document.getElementById('pick');
  clearSelection();
  if (!obj) {
    el.style.display = 'none';
    return;
  }
  const d = describe(obj);
  if (!d) return;
  selected = obj;
  boxHelper = new THREE.BoxHelper(obj, 0xff2bd6);
  boxHelper.material.depthTest = false;
  boxHelper.renderOrder = 20;
  ctx.scene.add(boxHelper);

  // Breadcrumb: file › induk › ... › bagian. Setiap potongan bisa diklik.
  const levels = [d.asset.root, ...chainOf(obj, d.asset.root)];
  const crumbs = document.createElement('span');
  crumbs.className = 'crumbs';
  levels.forEach((o, i) => {
    if (i) crumbs.insertAdjacentHTML('beforeend', '<span class="sep">›</span>');
    const c = document.createElement('span');
    c.className = `crumb${o === obj ? ' on' : ''}`;
    c.textContent = i === 0 ? `${d.def.label} (${d.def.code ?? d.def.id})` : labelOf(d.def, o.name);
    c.onclick = () => select(o);
    crumbs.appendChild(c);
  });
  tipOn(crumbs, () => tipHtml(d));

  el.innerHTML = '';
  el.appendChild(crumbs);
  const btn = (icon, tip, fn) => {
    const b = document.createElement('button');
    b.className = 'ui-btn';
    b.innerHTML = ic(icon);
    tipOn(b, tip);
    b.onclick = fn;
    el.appendChild(b);
    return b;
  };
  btn('copy', `salin kode\n${d.code}`, async (e) => {
    const b = e.currentTarget;
    try {
      await navigator.clipboard.writeText(d.code);
      b.innerHTML = ic('check');
    } catch {
      prompt('Salin teks ini:', d.code);
    }
  });
  btn('focus-2', 'fokus ke bagian ini', () => {
    ctx.state.autoRotate = false;
    const dir = ctx.camera.position.clone().sub(ctx.controls.target).normalize();
    const dist = Math.max(ctx.fitDist(d.radius * 0.6, 1.3), 0.6);
    ctx.controls.target.copy(d.center);
    ctx.camera.position.copy(d.center).addScaledVector(dir, dist);
    ctx.camera.near = Math.min(ctx.camera.near, dist / 50);
    ctx.camera.updateProjectionMatrix();
  });
  btn('x', 'tutup (Esc)', () => select(null));
  el.style.display = 'flex';
}

function clearSelection() {
  if (boxHelper) {
    ctx.scene.remove(boxHelper);
    boxHelper.geometry.dispose();
    boxHelper = null;
  }
  selected = null;
}

function pickAt(clientX, clientY) {
  const rect = ctx.renderer.domElement.getBoundingClientRect();
  ndc.set(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
  ray.setFromCamera(ndc, ctx.camera);
  const roots = ctx.getActives().map((a) => a.asset.root);
  const hits = ray.intersectObjects(roots, true).filter((h) => h.object.isMesh && h.object.visible);
  // permukaan transparan (air, tempelan) dilewati bila ada bagian padat di belakangnya
  const solid = hits.find((h) => !h.object.material.transparent);
  return (solid ?? hits[0])?.object ?? null;
}

// ---------- Sudut kamera ----------
function focusBox() {
  const acts = ctx.getActives();
  const f = ctx.state.mode === 'Satu aset' && acts[0]?.asset.focus;
  if (f?.isBox3) return f.clone();
  const box = new THREE.Box3();
  if (f) return box.setFromObject(f).expandByScalar(0.6);
  for (const a of acts) box.expandByObject(a.asset.root);
  return box;
}

// [isi tombol (html), keterangan, arah kamera]
const axis = (t) => `<span class="txt">${t}</span>`;
const GENERIC = [
  [ic('cube'), 'iso (sudut miring)', [1, 0.55, 1.1]],
  [axis('+Z'), 'depan (+Z)', [0, 0.12, 1]],
  [axis('−Z'), 'belakang (−Z)', [0, 0.12, -1]],
  [axis('+X'), 'kanan (+X)', [1, 0.12, 0]],
  [axis('−X'), 'kiri (−X)', [-1, 0.12, 0]],
  [ic('arrow-big-down'), 'dari atas', [0.001, 1, 0.002]],
  [ic('arrow-big-up'), 'dari bawah', [0.001, -1, 0.002]],
];

function goView(dirArr) {
  const box = focusBox();
  const c = box.getCenter(new THREE.Vector3());
  const s = box.getSize(new THREE.Vector3());
  const r = Math.max(s.x, s.y, s.z) * 0.5;
  const dist = ctx.fitDist(r, 1.15); // memperhitungkan panel kanan
  ctx.state.autoRotate = false;
  ctx.controls.target.copy(c);
  ctx.camera.position.copy(c).addScaledVector(new THREE.Vector3(...dirArr).normalize(), dist);
  ctx.camera.near = dist / 200;
  ctx.camera.updateProjectionMatrix();
}

function goCustom(v, root) {
  ctx.state.autoRotate = false;
  const cam = root.localToWorld(new THREE.Vector3(...v.cam));
  const tgt = root.localToWorld(new THREE.Vector3(...v.target));
  ctx.controls.target.copy(tgt);
  ctx.camera.position.copy(cam);
  ctx.camera.near = Math.min(0.05, cam.distanceTo(tgt) / 50);
  ctx.camera.updateProjectionMatrix();
}

function buildViews() {
  const el = document.getElementById('views');
  el.innerHTML = '';
  const add = (html, tip, fn, cls = '') => {
    const b = document.createElement('button');
    b.className = `ui-btn ${cls}`;
    b.innerHTML = html;
    tipOn(b, tip);
    b.onclick = fn;
    el.appendChild(b);
  };
  for (const [sym, tip, dir] of GENERIC) add(sym, tip, () => goView(dir));
  const acts = ctx.getActives();
  if (ctx.state.mode === 'Satu aset' && acts[0]?.asset.views) {
    el.insertAdjacentHTML('beforeend', '<span class="ui-sep"></span>');
    Object.entries(acts[0].asset.views).forEach(([name, v], i) => {
      add(`${ic('zoom-in')}<span class="txt">${i + 1}</span>`, `close-up: ${name}`, () => goCustom(v, acts[0].asset.root), 'special');
    });
  }
  // Bantuan cara memakai mouse
  el.insertAdjacentHTML('beforeend', '<span class="ui-sep help-sep"></span>');
  add(ic('help-circle'), 'seret: putar kamera\nscroll: zoom\nklik kanan + seret: geser\nklik bagian: identifikasi', () => {}, 'help');
}

// ---------- API ----------
export function setupQc(c) {
  ctx = c;
  injectUi();
  setupTooltip();
  const dom = ctx.renderer.domElement;
  let down = null;
  dom.addEventListener('pointerdown', (e) => (down = { x: e.clientX, y: e.clientY, b: e.button }));
  dom.addEventListener('pointerup', (e) => {
    if (!down || down.b !== 0) return;
    const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
    down = null;
    const tol = e.pointerType === 'touch' ? 10 : 4;
    if (moved > tol) return; // itu seret kamera, bukan klik
    select(pickAt(e.clientX, e.clientY));
  });
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape') select(null);
  });
}

export function onBuild() {
  select(null);
  buildViews();
}

export function updateQc() {
  if (boxHelper && selected) boxHelper.update();
}

// Untuk pengecekan tanpa gambar: identifikasi bagian di titik layar (x, y piksel).
export function pickInfoAt(x, y) {
  const m = pickAt(x, y);
  if (!m) return null;
  const d = describe(m);
  return `${d.code}  ←  ${d.def.id}.js › ${d.path}`;
}

// Untuk pengecekan tanpa gambar: isi panel & tooltip saat ini.
export function pickPanelText() {
  const el = document.getElementById('pick');
  const crumbs = el.querySelector('.crumbs');
  return {
    panel: el.innerText.replace(/\n/g, ' '),
    tip: crumbs ? crumbs._tip().replace(/<[^>]+>/g, '') : null,
    copy: el.querySelector('.ui-btn')?._tip,
  };
}
