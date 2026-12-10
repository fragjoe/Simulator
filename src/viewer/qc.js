// Alat QC di viewer:
//  1. Klik bagian objek → breadcrumb (bisa diklik untuk naik ke induknya), tooltip detail, salin kode ringkas.
//     Mendukung peta bagian asli (mergedParts), klik ulang tembus lapis, dan intip nama saat hover (mouse).
//  2. Tombol sudut kamera tetap (umum + khusus per aset lewat asset.views).
import * as THREE from 'three';

let ctx; // { renderer, camera, controls, scene, state, getActives }
let selected = null; // { obj: Object3D, part: MergedPart | null }
let selectedLocalMat = null; // matriks kotak lokal untuk boxHelper bagian mergedParts
let boxHelper = null;
// Daftar bagian yang disembunyikan sementara (tidak disimpan ke localStorage; reload/ganti aset kembali normal).
const hiddenMap = new Map(); // key -> { target, backup?: Float32Array, prevVisible?: boolean }
const ray = new THREE.Raycaster();
const ndc = new THREE.Vector2();
const indexCache = new WeakMap(); // cache indeks jalur & jumlah bagian per asset.root
const lastPick = {
  x: -999,
  y: -999,
  cam: new THREE.Vector3(),
  tgt: new THREE.Vector3(),
  stack: [],
  idx: 0,
};

// ---------- UI ----------
// Gaya ada di src/viewer/ui.css. Ikon: Tabler Icons (kelas "ti ti-<nama>").
export const ic = (name) => `<i class="ti ti-${name}"></i>`;
const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));

function injectUi() {
  for (const [id, cls] of [['pick', 'ui-panel'], ['hiddenBar', 'ui-panel'], ['views', 'ui-panel'], ['qcTip', '']]) {
    const el = document.createElement('div');
    el.id = id;
    el.className = cls;
    document.body.appendChild(el);
  }
}

// Tooltip kustom (tanpa jeda). Dipakai di panel pick, tombol kamera, UI viewer, dan hover 3D.
export function tipOn(el, html) {
  el.dataset.tip = '1';
  el._tip = html;
}

function positionTip(tip, clientX, clientY) {
  const w = tip.offsetWidth, h = tip.offsetHeight;
  tip.style.left = `${Math.min(clientX + 12, innerWidth - w - 8)}px`;
  tip.style.top = `${Math.min(clientY + 14, innerHeight - h - 8)}px`;
}

function setupTooltip() {
  const tip = document.getElementById('qcTip');
  let hoverTimer = null;
  let lastHoverAt = 0;
  let hoverPt = null;
  let tipSource = null; // 'ui' | '3d' | null

  const cancelHover = () => {
    if (hoverTimer) {
      clearTimeout(hoverTimer);
      hoverTimer = null;
    }
    hoverPt = null;
  };
  const hideTip = () => {
    cancelHover();
    tipSource = null;
    tip.style.display = 'none';
  };
  const runHover3D = () => {
    hoverTimer = null;
    if (!hoverPt || !ctx) return;
    lastHoverAt = performance.now();
    const { x, y } = hoverPt;
    const stack = pickStackAt(x, y);
    if (!stack.length) {
      if (tipSource === '3d') {
        tipSource = null;
        tip.style.display = 'none';
      }
      return;
    }
    const d = describe(stack[0]);
    if (!d) return;
    const label = d.leafName ? labelOf(d.def, d.leafName) : `${d.def.label} (${d.def.code ?? d.def.id})`;
    const extra = stack.length > 1 ? ` <span class="dim">· ${stack.length}</span>` : '';
    tip.classList.add('mini');
    tip.innerHTML = `${esc(label)}${extra}`;
    tip.style.display = 'block';
    tipSource = '3d';
    positionTip(tip, x, y);
  };

  addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || e.buttons !== 0) return hideTip();
    const t = e.target.closest?.('[data-tip]');
    if (t) {
      cancelHover();
      tip.classList.remove('mini');
      tip.innerHTML = typeof t._tip === 'function' ? t._tip() : t._tip;
      tip.style.display = 'block';
      tipSource = 'ui';
      positionTip(tip, e.clientX, e.clientY);
      return;
    }
    if (ctx && e.target === ctx.renderer.domElement) {
      hoverPt = { x: e.clientX, y: e.clientY };
      if (tipSource === 'ui') {
        tipSource = null;
        tip.style.display = 'none';
      } else if (tipSource === '3d' && tip.style.display === 'block') {
        positionTip(tip, e.clientX, e.clientY);
      }
      const elapsed = performance.now() - lastHoverAt;
      if (elapsed >= 55 && !hoverTimer) runHover3D();
      else if (!hoverTimer) hoverTimer = setTimeout(runHover3D, Math.max(16, 55 - elapsed));
      return;
    }
    hideTip();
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
const normalizeTarget = (t) => (!t ? null : 'obj' in t ? t : { obj: t, part: null });
const targetKey = (t) => (t.part ? `${t.obj.uuid}:${t.part.startFace}` : t.obj.uuid);

function isTargetHidden(target) {
  return target ? hiddenMap.has(targetKey(target)) : false;
}

function setMergedPartHidden(obj, part, hide, existingBackup = null) {
  const pos = obj.geometry?.attributes?.position;
  if (!pos) return null;
  const fStart = part.startFace * 3 * 3;
  const fEnd = part.endFace * 3 * 3;
  if (hide) {
    const backup = pos.array.slice(fStart, fEnd);
    pos.array.fill(0, fStart, fEnd);
    pos.needsUpdate = true;
    return backup;
  }
  if (existingBackup) {
    pos.array.set(existingBackup, fStart);
    pos.needsUpdate = true;
  }
  return null;
}

function updateHiddenBar() {
  const bar = document.getElementById('hiddenBar');
  if (!bar) return;
  const n = hiddenMap.size;
  if (!n) {
    bar.style.display = 'none';
    bar.innerHTML = '';
    return;
  }
  bar.innerHTML = '';
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'ui-btn show-all-btn';
  b.innerHTML = `${ic('eye')}<span>Tampilkan semua (${n})</span>`;
  tipOn(b, 'tampilkan semua bagian yang disembunyikan (Shift+V)');
  b.onclick = () => showAllHidden();
  bar.appendChild(b);
  bar.style.display = 'flex';
}

function toggleHide(rawTarget) {
  const target = normalizeTarget(rawTarget);
  if (!target) return false;
  const key = targetKey(target);
  const existing = hiddenMap.get(key);
  if (existing) {
    if (target.part) setMergedPartHidden(target.obj, target.part, false, existing.backup);
    else target.obj.visible = existing.prevVisible ?? true;
    hiddenMap.delete(key);
  } else {
    if (target.part) {
      const backup = setMergedPartHidden(target.obj, target.part, true);
      if (!backup) return false;
      hiddenMap.set(key, { target, backup });
    } else {
      const prevVisible = target.obj.visible;
      target.obj.visible = false;
      hiddenMap.set(key, { target, prevVisible });
    }
  }
  lastPick.x = -999; // klik berikutnya di titik sama langsung raycast ulang menembus bagian tersembunyi
  updateHiddenBar();
  if (selected && targetKey(selected) === key) {
    // Perbarui tombol mata & tanda sembunyi pada panel #pick tanpa menghilangkan pilihan kotak ungu.
    select(selected, { keepStack: false });
  }
  return !existing;
}

function showAllHidden() {
  if (!hiddenMap.size) return 0;
  const count = hiddenMap.size;
  for (const entry of hiddenMap.values()) {
    const { target } = entry;
    if (target.part) setMergedPartHidden(target.obj, target.part, false, entry.backup);
    else target.obj.visible = entry.prevVisible ?? true;
  }
  hiddenMap.clear();
  updateHiddenBar();
  if (selected) select(selected, { keepStack: true });
  return count;
}

function findMergedPart(parts, faceIndex) {
  if (!parts?.length || faceIndex == null) return null;
  let lo = 0, hi = parts.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const p = parts[mid];
    if (faceIndex < p.startFace) hi = mid - 1;
    else if (faceIndex >= p.endFace) lo = mid + 1;
    else return p;
  }
  return null;
}

// Indeks semua bagian bernama per aset (termasuk sub-bagian mergedParts) agar shortCode & hover O(1).
function getAssetIndex(root) {
  let idx = indexCache.get(root);
  if (idx) return idx;
  const allPaths = new Set();
  const sameMap = new Map();
  const addSame = (key, item) => {
    let arr = sameMap.get(key);
    if (!arr) sameMap.set(key, (arr = []));
    arr.push(item);
  };
  root.traverse((o) => {
    if (o === root) return;
    if (o.isMesh && o.userData?.mergedParts?.length) {
      const parentNames = chainOf(o.parent, root).map((x) => x.name);
      for (const p of o.userData.mergedParts) {
        const pp = [...parentNames, ...p.subPath].join(' › ');
        allPaths.add(pp);
        addSame(`M:${pp}`, p);
      }
      return;
    }
    if (o.isMesh || o.name) {
      const pp = pathOf(o, root);
      if (!pp) return;
      allPaths.add(pp);
      addSame(`${o.isMesh ? 'M' : 'G'}:${pp}`, o);
    }
  });
  const leafCount = new Map();
  const topLastCount = new Map();
  for (const pp of allPaths) {
    const q = pp.split(' › ');
    const leaf = q[q.length - 1];
    const tl = q.length > 1 ? `${q[0]}/${leaf}` : q[0];
    leafCount.set(leaf, (leafCount.get(leaf) ?? 0) + 1);
    topLastCount.set(tl, (topLastCount.get(tl) ?? 0) + 1);
  }
  idx = { leafCount, topLastCount, sameMap };
  indexCache.set(root, idx);
  return idx;
}

// Kode unik ringkas, mis. "C:pintuKanan/batang#1@0.34". Jalur dipendekkan selama tetap unik.
function shortCode(def, asset, target, path, idx, total) {
  const prefix = def.code ?? def.id;
  if (!target.part && target.obj === asset.root) return prefix;
  const { leafCount, topLastCount } = getAssetIndex(asset.root);
  const parts = path.split(' › ');
  const leaf = parts[parts.length - 1];
  const topLast = parts.length > 1 ? `${parts[0]}/${leaf}` : parts[0];
  let name;
  if (leafCount.get(leaf) === 1) name = leaf;
  else if (topLastCount.get(topLast) === 1) name = topLast;
  else name = parts.join('/');
  let code = `${prefix}:${name}`;
  if (total > 1) code += `#${idx}`;
  const st = ctx.state;
  if (asset.demo && !st.play && st.phase > 0.001) code += `@${st.phase.toFixed(2)}`;
  return code;
}

function describe(rawTarget) {
  const target = normalizeTarget(rawTarget);
  if (!target) return null;
  const { obj, part } = target;
  const owner = ownerOf(obj);
  if (!owner) return null;
  const { def, asset } = owner;
  const assetIdx = getAssetIndex(asset.root);

  const parentChain = part ? chainOf(obj.parent, asset.root) : chainOf(obj, asset.root);
  const pathNames = part ? [...parentChain.map((o) => o.name), ...part.subPath] : parentChain.map((o) => o.name);
  const path = pathNames.join(' › ');
  const isGroup = !part && !obj.isMesh;

  const same = (!part && obj === asset.root) ? [] : (assetIdx.sameMap.get(`${isGroup ? 'G' : 'M'}:${path}`) ?? []);
  const item = part ?? obj;
  const idx = Math.max(1, same.indexOf(item) + 1);
  const total = Math.max(1, same.length);

  let box;
  if (part && part.box && !part.box.isEmpty()) {
    obj.updateWorldMatrix(true, false);
    box = part.box.clone().applyMatrix4(obj.matrixWorld);
  } else {
    box = new THREE.Box3().setFromObject(obj);
  }
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const local = asset.root.worldToLocal(center.clone());
  const colors = new Set();
  let partsCount = 0;
  if (part) {
    partsCount = 1;
    if (obj.material?.color) colors.add(`#${obj.material.color.getHexString()}`);
  } else {
    obj.traverse((o) => {
      if (!o.isMesh) return;
      partsCount += o.userData?.mergedParts?.length || 1;
      if (o.material?.color) colors.add(`#${o.material.color.getHexString()}`);
    });
  }

  return {
    def, asset, obj, part, parentChain, path, leafName: pathNames[pathNames.length - 1] ?? null,
    idx, total, size, local, center,
    colors: [...colors], parts: partsCount,
    code: shortCode(def, asset, target, path, idx, total),
    radius: Math.max(size.x, size.y, size.z),
  };
}

const labelOf = (def, name) => def.labels?.[name] ?? name;

// Detail untuk tooltip breadcrumb, ringkas 3 baris.
function tipHtml(d) {
  const f = (n) => n.toFixed(2);
  const sw = (c) => `<span class="sw" style="background:${c}"></span>`;
  const col = d.colors.length === 1
    ? `${sw(d.colors[0])}${d.colors[0]}`
    : `${d.colors.slice(0, 5).map(sw).join('')}${d.colors.length}w`;
  const cnt = d.total > 1 ? ` (${d.idx}/${d.total})` : '';
  const grp = d.parts > 1 ? ` · ${d.parts} bgn` : '';
  return [
    `${esc(d.code)}<span class="dim">${cnt}${grp}</span>`,
    `${f(d.size.x)}×${f(d.size.z)}×${f(d.size.y)} m · ${col}`,
    `<span class="dim">x ${f(d.local.x)} y ${f(d.local.y)} z ${f(d.local.z)}</span>`,
  ].join('\n');
}

function layerTipHtml() {
  const lines = [`<span class="dim">lapisan ${lastPick.idx + 1}/${lastPick.stack.length} · klik untuk ganti</span>`];
  const maxShow = 4;
  for (let i = 0; i < Math.min(lastPick.stack.length, maxShow); i++) {
    const d = describe(lastPick.stack[i]);
    if (!d) continue;
    const lbl = d.leafName ? labelOf(d.def, d.leafName) : d.def.label;
    const mark = i === lastPick.idx ? '▸' : ' ';
    lines.push(`${mark}${i + 1}. ${esc(lbl)}`);
  }
  if (lastPick.stack.length > maxShow) lines.push(`<span class="dim">  +${lastPick.stack.length - maxShow} lagi</span>`);
  return lines.join('\n');
}

function syncBoxHelper() {
  if (!boxHelper || !selected) return;
  if (selected.part && selectedLocalMat) {
    selected.obj.updateWorldMatrix(true, false);
    boxHelper.matrix.copy(selected.obj.matrixWorld).multiply(selectedLocalMat);
  } else {
    boxHelper.update();
  }
}

function select(rawTarget, { keepStack = false } = {}) {
  const el = document.getElementById('pick');
  clearSelection();
  if (!keepStack) lastPick.stack = [];
  const target = normalizeTarget(rawTarget);
  if (!target) {
    el.style.display = 'none';
    return;
  }
  const d = describe(target);
  if (!d) return;
  selected = target;

  if (target.part && target.part.box && !target.part.box.isEmpty()) {
    const sz = target.part.box.getSize(new THREE.Vector3());
    sz.set(Math.max(sz.x, 0.002), Math.max(sz.y, 0.002), Math.max(sz.z, 0.002));
    const ct = target.part.box.getCenter(new THREE.Vector3());
    selectedLocalMat = new THREE.Matrix4().compose(ct, new THREE.Quaternion(), sz);
    boxHelper = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)),
      new THREE.LineBasicMaterial({ color: 0xff2bd6, depthTest: false })
    );
    boxHelper.matrixAutoUpdate = false;
    boxHelper.renderOrder = 20;
    syncBoxHelper();
  } else {
    boxHelper = new THREE.BoxHelper(target.obj, 0xff2bd6);
    boxHelper.material.depthTest = false;
    boxHelper.renderOrder = 20;
  }
  ctx.scene.add(boxHelper);

  // Breadcrumb: aset › induk › ... › bagian. Induk nyata bisa diklik untuk naik level.
  const crumbs = document.createElement('span');
  crumbs.className = 'crumbs';
  const addCrumb = (text, onClick, isActive = false) => {
    if (crumbs.childNodes.length) crumbs.insertAdjacentHTML('beforeend', '<span class="sep">›</span>');
    const c = document.createElement('span');
    c.className = `crumb${isActive ? ' on' : ''}${onClick ? '' : ' ctx'}`;
    c.textContent = text;
    if (onClick) c.onclick = onClick;
    crumbs.appendChild(c);
  };
  const rootActive = !target.part && target.obj === d.asset.root;
  addCrumb(`${d.def.label} (${d.def.code ?? d.def.id})`, () => select(d.asset.root), rootActive);
  d.parentChain.forEach((o) => {
    const isAct = !target.part && o === target.obj;
    addCrumb(labelOf(d.def, o.name), () => select(o), isAct);
  });
  if (target.part) {
    target.part.subPath.forEach((seg, i) => {
      const isLast = i === target.part.subPath.length - 1;
      addCrumb(labelOf(d.def, seg), null, isLast);
    });
  }
  const hiddenNow = isTargetHidden(target);
  if (hiddenNow) crumbs.classList.add('is-hidden');
  tipOn(crumbs, () => tipHtml(d));

  el.innerHTML = '';
  el.appendChild(crumbs);
  const btn = (html, tip, fn, cls = '') => {
    const b = document.createElement('button');
    b.className = `ui-btn ${cls}`.trim();
    b.innerHTML = html;
    tipOn(b, tip);
    b.onclick = fn;
    el.appendChild(b);
    return b;
  };
  if (lastPick.stack.length > 1) {
    btn(
      `${ic('stack-2')}<span class="txt">${lastPick.idx + 1}/${lastPick.stack.length}</span>`,
      () => layerTipHtml(),
      () => {
        lastPick.idx = (lastPick.idx + 1) % lastPick.stack.length;
        select(lastPick.stack[lastPick.idx], { keepStack: true });
      },
      'layer-btn'
    );
  }
  btn(
    ic(hiddenNow ? 'eye' : 'eye-off'),
    hiddenNow ? 'tampilkan kembali (V)' : 'sembunyikan bagian ini (V)',
    () => toggleHide(target),
    `hide-btn${hiddenNow ? ' on' : ''}`
  );
  btn(ic('copy'), `salin kode\n${d.code}`, async (e) => {
    const b = e.currentTarget;
    try {
      await navigator.clipboard.writeText(d.code);
      b.innerHTML = ic('check');
    } catch {
      prompt('Salin teks ini:', d.code);
    }
  });
  btn(ic('focus-2'), 'fokus ke bagian ini', () => {
    ctx.state.autoRotate = false;
    const dir = ctx.camera.position.clone().sub(ctx.controls.target).normalize();
    const dist = Math.max(ctx.fitDist(d.radius * 0.6, 1.3), 0.6);
    ctx.controls.target.copy(d.center);
    ctx.camera.position.copy(d.center).addScaledVector(dir, dist);
    ctx.camera.near = Math.min(ctx.camera.near, dist / 50);
    ctx.camera.updateProjectionMatrix();
  });
  btn(ic('x'), 'tutup (Esc)', () => select(null));
  el.style.display = 'flex';
}

function clearSelection() {
  if (boxHelper) {
    ctx.scene.remove(boxHelper);
    boxHelper.geometry.dispose();
    boxHelper.material.dispose();
    boxHelper = null;
  }
  selected = null;
  selectedLocalMat = null;
}

// Daftar target unik yang tertembus sinar di titik (clientX, clientY), urut terdekat → terjauh.
// Bagian padat didahulukan agar air/decal transparan tidak menghalangi klik pertama, tapi tetap bisa dijangkau lewat klik ulang.
function pickStackAt(clientX, clientY) {
  const rect = ctx.renderer.domElement.getBoundingClientRect();
  ndc.set(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
  ray.setFromCamera(ndc, ctx.camera);
  const roots = ctx.getActives().map((a) => a.asset.root);
  const hits = ray.intersectObjects(roots, true).filter((h) => h.object.isMesh && h.object.visible);
  const solid = [];
  const trans = [];
  const seen = new Set();
  for (const h of hits) {
    const part = findMergedPart(h.object.userData?.mergedParts, h.faceIndex);
    const t = { obj: h.object, part };
    const k = targetKey(t);
    if (seen.has(k) || hiddenMap.has(k)) continue;
    seen.add(k);
    (h.object.material?.transparent ? trans : solid).push(t);
    if (solid.length + trans.length >= 12) break;
  }
  return [...solid, ...trans];
}

function pickAt(clientX, clientY) {
  return pickStackAt(clientX, clientY)[0] ?? null;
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
  // Bantuan cara memakai mouse / pintasan
  el.insertAdjacentHTML('beforeend', '<span class="ui-sep help-sep"></span>');
  add(
    ic('help-circle'),
    () =>
      ctx.state.editMode
        ? 'G geser · R putar · S skala · T tarik sisi\nX/Y/Z kunci sumbu · L lokal/dunia\nF fokus · I isolasi · V sembunyi\nShift+V tampil semua · Esc batal pilih'
        : 'seret: putar · scroll: zoom\nklik kanan: geser\narahkan: intip · klik: pilih\nklik ulang: lapis belakang\nV: sembunyi/tampil · Shift+V: tampil semua',
    () => {},
    'help'
  );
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
    if (ctx.state.editMode) return; // Mode Edit punya pemilihan bagian sendiri (editor.js)
    if (!down || down.b !== 0) return;
    const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
    down = null;
    const tol = e.pointerType === 'touch' ? 10 : 4;
    if (moved > tol) return; // itu seret kamera, bukan klik
    const sameSpot =
      lastPick.stack.length > 1 &&
      Math.hypot(e.clientX - lastPick.x, e.clientY - lastPick.y) <= (e.pointerType === 'touch' ? 14 : 6) &&
      ctx.camera.position.distanceTo(lastPick.cam) < 1e-3 &&
      ctx.controls.target.distanceTo(lastPick.tgt) < 1e-3;
    if (sameSpot) {
      lastPick.idx = (lastPick.idx + 1) % lastPick.stack.length;
      select(lastPick.stack[lastPick.idx], { keepStack: true });
      return;
    }
    const stack = pickStackAt(e.clientX, e.clientY);
    if (!stack.length) {
      select(null);
      return;
    }
    lastPick.x = e.clientX;
    lastPick.y = e.clientY;
    lastPick.cam.copy(ctx.camera.position);
    lastPick.tgt.copy(ctx.controls.target);
    lastPick.stack = stack;
    lastPick.idx = 0;
    select(stack[0], { keepStack: true });
  });
  const isTyping = (t) =>
    t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      select(null);
      return;
    }
    if (isTyping(e.target) || e.ctrlKey || e.metaKey || e.altKey || ctx.state.editMode) return;
    if (e.key.toLowerCase() === 'v') {
      if (e.shiftKey) {
        if (hiddenMap.size) {
          e.preventDefault();
          showAllHidden();
        }
      } else if (selected) {
        e.preventDefault();
        toggleHide(selected);
      }
    }
  });
}

export function onBuild() {
  hiddenMap.clear();
  updateHiddenBar();
  select(null);
  buildViews();
}

export function updateQc() {
  syncBoxHelper();
}

// Untuk pengecekan tanpa gambar: identifikasi bagian di titik layar (x, y piksel).
export function pickInfoAt(x, y) {
  const t = pickAt(x, y);
  if (!t) return null;
  const d = describe(t);
  return `${d.code}  ←  ${d.def.id}.js › ${d.path}`;
}

// Untuk pengecekan tanpa gambar: daftar semua lapisan yang tertembus di titik layar (x, y piksel).
export function pickStackInfoAt(x, y) {
  return pickStackAt(x, y).map((t) => {
    const d = describe(t);
    return `${d.code}  ←  ${d.def.id}.js › ${d.path}`;
  });
}

// Untuk pengecekan tanpa gambar: isi panel & tooltip saat ini.
export function pickPanelText() {
  const el = document.getElementById('pick');
  const crumbs = el.querySelector('.crumbs');
  const copyBtn = [...el.querySelectorAll('.ui-btn')].find((b) => b.querySelector('.ti-copy, .ti-check'));
  return {
    panel: el.innerText.replace(/\n/g, ' '),
    tip: crumbs ? crumbs._tip().replace(/<[^>]+>/g, '') : null,
    copy: copyBtn?._tip,
  };
}
