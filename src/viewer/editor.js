// Mode Edit di viewer: koreksi minor bagian aset secara visual, lalu salin hasilnya sebagai prompt untuk AI.
// Editan HANYA pratinjau: kode aset tidak diubah. Hasil akhirnya adalah teks prompt yang ditempel ke AI,
// lalu AI yang memindahkan perubahan ke kode prosedural (skill bangun-aset).
//
// Alat: pohon bagian, gizmo geser/putar/skala (G/R/S + kunci sumbu X/Y/Z), tarik sisi (T),
// panel angka (posisi, rotasi, ukuran), snap, sumbu lokal/dunia (L), batal/ulang, fokus (F),
// isolasi (I), sembunyikan sementara (V), daftar perubahan + "Salin prompt".
import * as THREE from 'three';
import { TransformControls } from 'three/addons/controls/TransformControls.js';
import { mergeSettings } from '../core/helpers.js';
import { ic, tipOn } from './qc.js';

const STORE_KEY = 'portsim.editor.v1';
const AXES = ['x', 'y', 'z'];
const AXIS_COLOR = { x: 0xe5484d, y: 0x30a46c, z: 0x3e7bfa };
const SNAP_STEPS = [
  [0, 'mati'],
  [0.01, '1 cm'],
  [0.05, '5 cm'],
  [0.1, '10 cm'],
];
const EPS_LEN = 0.0005; // 0,5 mm
const EPS_DEG = 0.05;

let ctx; // { renderer, camera, controls, scene, state, getActives, rebuild, fitDist, assetInfo, onModeChange }
const ed = {
  on: false,
  tool: 'translate', // translate | rotate | scale | pull
  space: 'local',
  snap: 0.01,
  axisLock: null,
  selected: null,
  tc: null,
  box: null,
  handles: null,
  drag: null, // drag tarik sisi yang sedang berjalan
  undo: [],
  redo: [],
  orig: new Map(), // obj -> { snap, rootMat }
  anchors: new Map(), // obj -> { x|y|z: 'min' | 'max' } sisi yang ditahan saat tarik sisi terakhir
  checks: new Map(), // obj -> { sig, floating, hits: Mesh[] } hasil cek melayang/tembus
  baseline: new Map(), // obj -> { floating, hits: Set<Mesh> } keadaan asli (sebelum diedit)
  warnBoxes: [], // kotak merah bagian yang bermasalah
  checkTimer: null,
  keys: new Map(), // obj -> { key, path: string[], idx, total }
  byKey: new Map(), // key -> obj
  viewHidden: new Map(), // obj -> visible sebelumnya (sembunyi sementara, tidak masuk prompt)
  isolated: null, // Map obj -> visible sebelumnya
  pending: null, // undo yang sedang direkam (gizmo / tarik sisi)
  treeEls: new Map(), // obj -> elemen baris pohon
  lastLoadNote: '',
};

const fmt = (n, d = 3) => {
  const v = Math.abs(n) < 0.5 * 10 ** -d ? 0 : n;
  return v.toFixed(d).replace('.', ',');
};
const fmtSigned = (n, d = 3) => `${n >= 0 ? '+' : '−'}${fmt(Math.abs(n), d)}`;
const parseNum = (s) => {
  const v = parseFloat(String(s).replace(/\s/g, '').replace('−', '-').replace(',', '.'));
  return Number.isFinite(v) ? v : null;
};
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const active = () => ctx.getActives()[0] ?? null;
const rootObj = () => active()?.asset.root ?? null;
const labelOf = (name) => active()?.def.labels?.[name] ?? name;

// ---------- Snapshot transform ----------
const snapOf = (o) => ({ p: o.position.clone(), q: o.quaternion.clone(), s: o.scale.clone() });
function applySnap(o, s) {
  o.position.copy(s.p);
  o.quaternion.copy(s.q);
  o.scale.copy(s.s);
  o.updateMatrixWorld(true);
}
const sameSnap = (a, b) =>
  a.p.distanceTo(b.p) < 1e-6 && Math.abs(a.q.dot(b.q)) > 1 - 1e-9 && a.s.distanceTo(b.s) < 1e-6;

function rootMatrixOf(o) {
  const root = rootObj();
  root.updateMatrixWorld(true);
  o.updateMatrixWorld(true);
  return root.matrixWorld.clone().invert().multiply(o.matrixWorld);
}

// Catat keadaan asli sebelum bagian pertama kali diubah.
function ensureOrig(o) {
  if (!ed.orig.has(o)) ed.orig.set(o, { snap: snapOf(o), rootMat: rootMatrixOf(o), box: localBox(o) });
}

function isChanged(o) {
  const r = ed.orig.get(o);
  return r ? !sameSnap(r.snap, snapOf(o)) : false;
}
const changedList = () => [...ed.orig.keys()].filter(isChanged);

// Kotak batas bagian dalam koordinat lokal bagian itu sendiri (tanpa skala bagian itu).
function localBox(o) {
  o.updateMatrixWorld(true);
  const inv = o.matrixWorld.clone().invert();
  const box = new THREE.Box3();
  const tmp = new THREE.Box3();
  o.traverse((c) => {
    if (!c.isMesh || !c.geometry || c.name.startsWith('penanda:')) return;
    if (!c.geometry.boundingBox) c.geometry.computeBoundingBox();
    const m = inv.clone().multiply(c.matrixWorld);
    tmp.copy(c.geometry.boundingBox).applyMatrix4(m);
    box.union(tmp);
  });
  if (box.isEmpty()) box.set(new THREE.Vector3(-0.05, -0.05, -0.05), new THREE.Vector3(0.05, 0.05, 0.05));
  return box;
}

// Panjang dunia per 1 satuan lokal pada sumbu a (memasukkan skala bagian & induknya).
function axisScale(m, a) {
  const e = new THREE.Vector3(a === 'x' ? 1 : 0, a === 'y' ? 1 : 0, a === 'z' ? 1 : 0);
  return e.applyMatrix3(new THREE.Matrix3().setFromMatrix4(m)).length();
}

// ---------- Kunci bagian (jalur nama + urutan) ----------
function chainNames(o, root) {
  const names = [];
  let x = o;
  while (x && x !== root) {
    if (x.name && !x.name.startsWith('socket:')) names.unshift(x.name);
    x = x.parent;
  }
  return names;
}
const isEditable = (o) => !o.name?.startsWith('penanda:') && !o.name?.startsWith('socket:');

function indexParts() {
  ed.keys.clear();
  ed.byKey.clear();
  const root = rootObj();
  if (!root) return;
  const groups = new Map();
  root.traverse((o) => {
    if (o === root || !isEditable(o)) return;
    if (!o.name && !o.isMesh) return;
    const path = chainNames(o, root);
    if (!o.name) path.push('(tanpa nama)');
    const pk = path.join(' › ');
    if (!groups.has(pk)) groups.set(pk, []);
    groups.get(pk).push({ o, path });
  });
  for (const [pk, arr] of groups) {
    arr.forEach(({ o, path }, i) => {
      const key = `${pk}#${i + 1}`;
      ed.keys.set(o, { key, path, idx: i + 1, total: arr.length });
      ed.byKey.set(key, o);
    });
  }
}

function codeOf(o) {
  const k = ed.keys.get(o);
  const info = ctx.assetInfo();
  if (!k) return info.code;
  return `${info.code}:${k.path.join(' › ')}${k.total > 1 ? `#${k.idx}` : ''}`;
}
const nameOf = (o) => {
  const k = ed.keys.get(o);
  return k ? labelOf(k.path[k.path.length - 1]) : o.name || '(tanpa nama)';
};

// ---------- Simpan sementara (localStorage) ----------
function readStore() {
  try {
    return JSON.parse(localStorage.getItem(STORE_KEY) || '{}') || {};
  } catch {
    return {};
  }
}
function saveEdits() {
  const info = ctx.assetInfo();
  const data = readStore();
  const edits = {};
  for (const o of changedList()) {
    const k = ed.keys.get(o);
    if (!k) continue;
    edits[k.key] = { p: o.position.toArray(), q: o.quaternion.toArray(), s: o.scale.toArray(), a: ed.anchors.get(o) ?? null };
  }
  if (Object.keys(edits).length) data[info.id] = { sig: JSON.stringify(info.params), edits };
  else delete data[info.id];
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(data));
  } catch { /* abaikan */ }
}
function loadEdits() {
  ed.lastLoadNote = '';
  const info = ctx.assetInfo();
  const saved = readStore()[info.id];
  if (!saved?.edits) return;
  if (saved.sig !== JSON.stringify(info.params)) {
    ed.lastLoadNote = 'Editan tersimpan ada di preset lain.';
    return;
  }
  let missing = 0;
  for (const [key, v] of Object.entries(saved.edits)) {
    const o = ed.byKey.get(key);
    if (!o) {
      missing++;
      continue;
    }
    ensureOrig(o);
    if (v.a) ed.anchors.set(o, { ...v.a });
    applySnap(o, { p: new THREE.Vector3().fromArray(v.p), q: new THREE.Quaternion().fromArray(v.q), s: new THREE.Vector3().fromArray(v.s) });
  }
  if (missing) ed.lastLoadNote = `${missing} editan lama tidak cocok.`;
}

// ---------- Batal / ulang ----------
function beginEdit(objs) {
  ed.pending = objs.map((o) => {
    ensureOrig(o);
    return { o, before: snapOf(o) };
  });
}
function commitEdit() {
  if (!ed.pending) return;
  const items = ed.pending
    .map((it) => ({ ...it, after: snapOf(it.o) }))
    .filter((it) => !sameSnap(it.before, it.after));
  ed.pending = null;
  if (!items.length) return;
  ed.undo.push(items);
  if (ed.undo.length > 200) ed.undo.shift();
  ed.redo.length = 0;
  afterChange();
}
function doEdit(objs, fn) {
  beginEdit(objs);
  fn();
  commitEdit();
}
function undo() {
  const items = ed.undo.pop();
  if (!items) return;
  for (const it of items) applySnap(it.o, it.before);
  ed.redo.push(items);
  afterChange();
}
function redo() {
  const items = ed.redo.pop();
  if (!items) return;
  for (const it of items) applySnap(it.o, it.after);
  ed.undo.push(items);
  afterChange();
}
function revert(objs) {
  const list = objs.filter((o) => ed.orig.has(o));
  if (!list.length) return;
  doEdit(list, () => list.forEach((o) => applySnap(o, ed.orig.get(o).snap)));
  list.forEach((o) => ed.anchors.delete(o));
}

function afterChange() {
  if (!ed.proxyRef) syncProxy();
  saveEdits();
  refreshSelectionUi();
  renderChanges();
  markTree();
  scheduleChecks();
}

// ---------- Gizmo di tengah bagian ----------
// Banyak bagian prosedural punya titik asal jauh dari bendanya (geometri dibuat langsung di koordinat induk).
// Gizmo karena itu dipasang ke "proksi" di tengah kotak batas bagian (searah bagian), lalu perubahan proksi
// diteruskan ke bagian: dunia_baru = proksi_sekarang × proksi_awal⁻¹ × dunia_awal.
function centerWorld(o) {
  return o.localToWorld(localBox(o).getCenter(new THREE.Vector3()));
}
function syncProxy() {
  const o = ed.selected;
  const px = ed.proxy;
  if (!o || !px) return;
  o.updateMatrixWorld(true);
  const q = new THREE.Quaternion();
  o.matrixWorld.decompose(new THREE.Vector3(), q, new THREE.Vector3());
  px.position.copy(centerWorld(o));
  px.quaternion.copy(q);
  px.scale.set(1, 1, 1);
  px.updateMatrixWorld(true);
}
function proxyStart() {
  const o = ed.selected;
  if (!o) return;
  syncProxy();
  o.updateMatrixWorld(true);
  ed.proxyRef = { o, P0inv: ed.proxy.matrixWorld.clone().invert(), W0: o.matrixWorld.clone() };
}
function proxyApply() {
  const r = ed.proxyRef;
  if (!r) return;
  const { o } = r;
  ed.proxy.updateMatrixWorld(true);
  const W = ed.proxy.matrixWorld.clone().multiply(r.P0inv).multiply(r.W0);
  o.parent.updateMatrixWorld(true);
  const L = o.parent.matrixWorld.clone().invert().multiply(W);
  L.decompose(o.position, o.quaternion, o.scale);
  o.updateMatrixWorld(true);
}
// Jalankan fn lalu kembalikan pusat bagian ke posisi dunia semula (putar/skala berporos di tengah bagian).
function keepCenter(o, fn) {
  const c0 = centerWorld(o);
  fn();
  o.updateMatrixWorld(true);
  const c1 = centerWorld(o);
  const a = o.parent.worldToLocal(c0.clone());
  const b = o.parent.worldToLocal(c1);
  o.position.add(a.sub(b));
  o.updateMatrixWorld(true);
}

// ---------- Seleksi ----------
function select(o) {
  ed.selected = o && rootObj() && o !== rootObj() ? o : null;
  if (ed.box) {
    ctx.scene.remove(ed.box);
    ed.box.geometry.dispose();
    ed.box.material.dispose();
    ed.box = null;
  }
  ed.tc.detach();
  if (ed.selected) {
    ed.box = new THREE.BoxHelper(ed.selected, 0xff2bd6);
    ed.box.material.depthTest = false;
    ed.box.renderOrder = 20;
    ctx.scene.add(ed.box);
    syncProxy();
    if (ed.tool !== 'pull') ed.tc.attach(ed.proxy);
  }
  syncHandles();
  refreshSelectionUi();
  revealInTree(ed.selected);
}

function pickAt(clientX, clientY) {
  const root = rootObj();
  if (!root) return null;
  const rect = ctx.renderer.domElement.getBoundingClientRect();
  const ndc = new THREE.Vector2(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
  const ray = new THREE.Raycaster();
  ray.setFromCamera(ndc, ctx.camera);
  const hits = ray.intersectObject(root, true).filter((h) => h.object.isMesh && isVisibleDeep(h.object) && isEditable(h.object));
  const solid = hits.find((h) => !h.object.material?.transparent);
  return (solid ?? hits[0])?.object ?? null;
}
function isVisibleDeep(o) {
  for (let x = o; x; x = x.parent) if (!x.visible) return false;
  return true;
}

// ---------- Tarik sisi ----------
function makeHandles() {
  const g = new THREE.Group();
  g.name = 'penanda:tarikSisi';
  for (const a of AXES) {
    for (const sign of [1, -1]) {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(1, 1, 1),
        new THREE.MeshBasicMaterial({ color: AXIS_COLOR[a], depthTest: false, transparent: true, opacity: 0.95 })
      );
      m.renderOrder = 30;
      m.userData = { axis: a, sign };
      m.name = `penanda:tarik ${sign > 0 ? '+' : '−'}${a.toUpperCase()}`;
      g.add(m);
    }
  }
  g.visible = false;
  return g;
}

function syncHandles() {
  const h = ed.handles;
  if (!h) return;
  const o = ed.selected;
  h.visible = Boolean(ed.on && o && ed.tool === 'pull');
  if (!h.visible) return;
  const box = localBox(o);
  const c = box.getCenter(new THREE.Vector3());
  o.updateMatrixWorld(true);
  const q = new THREE.Quaternion();
  o.matrixWorld.decompose(new THREE.Vector3(), q, new THREE.Vector3());
  for (const m of h.children) {
    const { axis, sign } = m.userData;
    const p = c.clone();
    p[axis] = sign > 0 ? box.max[axis] : box.min[axis];
    o.localToWorld(p);
    m.position.copy(p);
    m.quaternion.copy(q);
    const d = ctx.camera.position.distanceTo(p);
    m.scale.setScalar(Math.max(0.01, d * 0.016));
  }
}

function handleAt(clientX, clientY) {
  if (!ed.handles?.visible) return null;
  const rect = ctx.renderer.domElement.getBoundingClientRect();
  const ndc = new THREE.Vector2(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
  const ray = new THREE.Raycaster();
  ray.setFromCamera(ndc, ctx.camera);
  return ray.intersectObjects(ed.handles.children, false)[0]?.object ?? null;
}

function startPull(handle, e) {
  const o = ed.selected;
  const { axis, sign } = handle.userData;
  o.updateMatrixWorld(true);
  const box = localBox(o);
  const c = box.getCenter(new THREE.Vector3());
  const opp = c.clone();
  opp[axis] = sign > 0 ? box.min[axis] : box.max[axis];
  const face = c.clone();
  face[axis] = sign > 0 ? box.max[axis] : box.min[axis];
  const e3 = new THREE.Vector3(axis === 'x' ? 1 : 0, axis === 'y' ? 1 : 0, axis === 'z' ? 1 : 0);
  const dirW = e3.clone().transformDirection(o.matrixWorld).multiplyScalar(sign);
  const faceW = o.localToWorld(face.clone());
  const camDir = new THREE.Vector3().subVectors(ctx.camera.position, faceW).normalize();
  // Bidang seret: memuat garis sumbu dan menghadap kamera semaksimal mungkin.
  const side = new THREE.Vector3().crossVectors(dirW, camDir);
  let normal = new THREE.Vector3().crossVectors(side, dirW).normalize();
  if (normal.lengthSq() < 1e-8) normal = camDir.clone();
  const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(normal, faceW);
  const startPt = rayPlane(e.clientX, e.clientY, plane) ?? faceW.clone();
  const L = box.max[axis] - box.min[axis];
  ed.drag = {
    o, axis, sign, plane, startPt, dirW,
    opp,
    oppW: o.localToWorld(opp.clone()),
    start: snapOf(o),
    worldLen: L * axisScale(o.matrixWorld, axis),
  };
  beginEdit([o]);
  ctx.controls.enabled = false;
}

function rayPlane(clientX, clientY, plane) {
  const rect = ctx.renderer.domElement.getBoundingClientRect();
  const ndc = new THREE.Vector2(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
  const ray = new THREE.Raycaster();
  ray.setFromCamera(ndc, ctx.camera);
  return ray.ray.intersectPlane(plane, new THREE.Vector3());
}

function movePull(e) {
  const d = ed.drag;
  const pt = rayPlane(e.clientX, e.clientY, d.plane);
  if (!pt) return;
  let delta = pt.sub(d.startPt).dot(d.dirW);
  if (ed.snap > 0) delta = Math.round(delta / ed.snap) * ed.snap;
  setPull(d, delta);
}

// Ubah panjang bagian sebesar delta (meter, + = memanjang ke arah sisi yang ditarik), sisi seberang tetap.
function setPull(d, delta) {
  const { o, axis } = d;
  const newLen = Math.max(0.005, d.worldLen + delta);
  applySnap(o, d.start);
  o.scale[axis] = d.start.s[axis] * (newLen / Math.max(1e-6, d.worldLen));
  o.updateMatrixWorld(true);
  const now = o.localToWorld(d.opp.clone());
  const a = o.parent.worldToLocal(d.oppW.clone());
  const b = o.parent.worldToLocal(now);
  o.position.add(a.sub(b));
  o.updateMatrixWorld(true);
  d.delta = newLen - d.worldLen;
  refreshSelectionUi(true);
}

function rememberAnchor(o, axis, sign) {
  if (!ed.anchors.has(o)) ed.anchors.set(o, {});
  ed.anchors.get(o)[axis] = sign > 0 ? 'min' : 'max';
}

function endPull() {
  if (ed.drag?.delta) rememberAnchor(ed.drag.o, ed.drag.axis, ed.drag.sign);
  ed.drag = null;
  ctx.controls.enabled = true;
  commitEdit();
}

// ---------- Ukuran, posisi, rotasi (panel angka) ----------
function sizeOf(o) {
  const box = localBox(o);
  o.updateMatrixWorld(true);
  const out = {};
  for (const a of AXES) out[a] = (box.max[a] - box.min[a]) * axisScale(o.matrixWorld, a);
  return out;
}
function setSize(o, a, val) {
  const cur = sizeOf(o)[a];
  if (!(val > 0) || cur <= 0) return;
  if (ed.anchors.get(o)) delete ed.anchors.get(o)[a];
  doEdit([o], () => keepCenter(o, () => {
    o.scale[a] *= val / cur;
  }));
}
// Posisi = pusat kotak batas bagian, dalam koordinat aset (bukan titik asal yang bisa jauh dari bendanya).
function assetPosOf(o) {
  o.updateMatrixWorld(true);
  return rootObj().worldToLocal(centerWorld(o));
}
function setAssetPos(o, a, val) {
  const p = assetPosOf(o);
  const target = p.clone();
  target[a] = val;
  doEdit([o], () => {
    const w0 = rootObj().localToWorld(p.clone());
    const w1 = rootObj().localToWorld(target);
    const d = o.parent.worldToLocal(w1).sub(o.parent.worldToLocal(w0));
    o.position.add(d);
    o.updateMatrixWorld(true);
  });
}
function setRotDeg(o, a, deg) {
  doEdit([o], () => keepCenter(o, () => {
    const eul = new THREE.Euler().setFromQuaternion(o.quaternion, 'XYZ');
    eul[a] = THREE.MathUtils.degToRad(deg);
    o.quaternion.setFromEuler(eul);
  }));
}

// ---------- Kamera ----------
function focusSelected() {
  const o = ed.selected;
  if (!o) return;
  const box = new THREE.Box3().setFromObject(o);
  const c = box.getCenter(new THREE.Vector3());
  const s = box.getSize(new THREE.Vector3());
  const r = Math.max(s.x, s.y, s.z);
  const dir = ctx.camera.position.clone().sub(ctx.controls.target).normalize();
  const dist = Math.max(ctx.fitDist(r * 0.6, 1.3), 0.6);
  ctx.state.autoRotate = false;
  ctx.controls.target.copy(c);
  ctx.camera.position.copy(c).addScaledVector(dir, dist);
  ctx.camera.near = Math.min(ctx.camera.near, dist / 50);
  ctx.camera.updateProjectionMatrix();
}

function toggleIsolate() {
  const root = rootObj();
  if (!root) return;
  if (ed.isolated) {
    for (const [o, v] of ed.isolated) o.visible = v;
    ed.isolated = null;
  } else if (ed.selected) {
    const keep = new Set();
    ed.selected.traverse((o) => keep.add(o));
    ed.isolated = new Map();
    root.traverse((o) => {
      if (o.isMesh && !keep.has(o) && !o.name.startsWith('penanda:')) {
        ed.isolated.set(o, o.visible);
        o.visible = false;
      }
    });
  }
  refreshToolbar();
}

function toggleViewHide(o) {
  if (!o) return;
  if (ed.viewHidden.has(o)) {
    o.visible = ed.viewHidden.get(o);
    ed.viewHidden.delete(o);
  } else {
    ed.viewHidden.set(o, o.visible);
    o.visible = false;
    if (o === ed.selected) select(null);
  }
  refreshToolbar();
}
function showAllHidden() {
  for (const [o, v] of ed.viewHidden) o.visible = v;
  ed.viewHidden.clear();
  refreshToolbar();
}

// ---------- Alat & gizmo ----------
function setTool(t) {
  ed.tool = t;
  ed.axisLock = null;
  if (t === 'pull') ed.tc.detach();
  else {
    ed.tc.setMode(t);
    if (ed.selected) {
      syncProxy();
      ed.tc.attach(ed.proxy);
    }
  }
  applyAxisLock();
  syncHandles();
  refreshToolbar();
}
function setSpace(s) {
  ed.space = s;
  ed.tc.setSpace(s);
  refreshToolbar();
}
function setSnap(step) {
  ed.snap = step;
  ed.tc.setTranslationSnap(step > 0 ? step : null);
  ed.tc.setRotationSnap(step > 0 ? THREE.MathUtils.degToRad(5) : null);
  ed.tc.setScaleSnap(step > 0 ? 0.01 : null);
  refreshToolbar();
}
function applyAxisLock() {
  const l = ed.axisLock;
  ed.tc.showX = !l || l === 'x';
  ed.tc.showY = !l || l === 'y';
  ed.tc.showZ = !l || l === 'z';
}

// ---------- Pengaman: melayang & tembus ----------
// Dicek hanya untuk bagian yang diedit, dibandingkan dengan keadaan aslinya (yang sudah menempel/menembus
// sejak awal tidak dilaporkan). "Melayang" = kotak batas bagian tidak menyentuh bagian lain sama sekali
// (pasti). "Tembus" = ada sisi segitiga yang memotong permukaan bagian lain (uji sinar per sisi, disampel).
const TOUCH_TOL = 0.005; // 5 mm
const EDGE_CAP = 500; // sisi per arah uji (sampel)
const NEIGHBOR_CAP = 14;
const SKIP_NAMES = new Set(['seaWater', 'seaBed', 'waterContext']);
let meshCache = null; // { root, list: Mesh[] }

function checkableMesh(m) {
  return m.isMesh && m.geometry?.attributes?.position && isEditable(m) && !SKIP_NAMES.has(m.name) && !m.material?.transparent;
}
function allMeshes() {
  const root = rootObj();
  if (meshCache?.root !== root) {
    const list = [];
    root?.traverse((m) => { if (checkableMesh(m)) list.push(m); });
    meshCache = { root, list };
  }
  return meshCache.list;
}
const worldBox = (m) => new THREE.Box3().setFromObject(m);

// Sisi segitiga mesh dalam koordinat dunia (disampel rata hingga cap), opsional hanya yang menyentuh kotak filter.
function edgesOf(mesh, filterBox, cap) {
  if (mesh.isInstancedMesh) return [];
  const pos = mesh.geometry.attributes.position;
  const idx = mesh.geometry.index;
  const triCount = (idx ? idx.count : pos.count) / 3;
  const mw = mesh.matrixWorld;
  const va = new THREE.Vector3(), vb = new THREE.Vector3(), vc = new THREE.Vector3();
  const seg = new THREE.Box3();
  const cand = [];
  const get = (i, v) => v.fromBufferAttribute(pos, idx ? idx.getX(i) : i).applyMatrix4(mw);
  for (let t = 0; t < triCount; t++) {
    get(t * 3, va); get(t * 3 + 1, vb); get(t * 3 + 2, vc);
    for (const [p, q] of [[va, vb], [vb, vc], [vc, va]]) {
      if (filterBox) {
        seg.makeEmpty().expandByPoint(p).expandByPoint(q);
        if (!seg.intersectsBox(filterBox)) continue;
      }
      cand.push([p.clone(), q.clone()]);
    }
  }
  if (cand.length <= cap) return cand;
  const out = [];
  const step = cand.length / cap;
  for (let i = 0; i < cap; i++) out.push(cand[Math.floor(i * step)]);
  return out;
}

const rc = new THREE.Raycaster();
function edgesCut(edges, target) {
  const dir = new THREE.Vector3();
  for (const [p, q] of edges) {
    dir.subVectors(q, p);
    const len = dir.length();
    if (len < 1e-4) continue;
    dir.divideScalar(len);
    rc.set(p, dir);
    rc.near = 0;
    rc.far = len;
    const hit = rc.intersectObject(target, false)[0];
    // Titik potong minimal 5 mm dari kedua ujung sisi: sentuhan/tembus < 5 mm diabaikan (toleransi).
    if (hit && hit.distance > TOUCH_TOL && hit.distance < len - TOUCH_TOL) return true;
  }
  return false;
}

// Titik di dalam mesh tertutup: jumlah perpotongan sinar ganjil (dihitung per jarak unik).
function pointInside(pt, mesh) {
  rc.set(pt, new THREE.Vector3(0.5774, 0.5774, 0.5774));
  rc.near = 0;
  rc.far = Infinity;
  const ds = [];
  for (const h of rc.intersectObject(mesh, false)) if (!ds.some((d) => Math.abs(d - h.distance) < 1e-4)) ds.push(h.distance);
  return ds.length % 2 === 1;
}

// Uji dua arah: sisi bagian A memotong B, atau sisi B (di sekitar A) memotong A.
function meshesCut(aList, b) {
  const bBox = worldBox(b);
  const sides = new Map();
  const dbl = (m) => {
    const mats = Array.isArray(m.material) ? m.material : [m.material];
    for (const mt of mats) if (mt && !sides.has(mt)) { sides.set(mt, mt.side); mt.side = THREE.DoubleSide; }
  };
  try {
    for (const a of aList) {
      const aBox = worldBox(a);
      if (!aBox.intersectsBox(bBox)) continue;
      dbl(a); dbl(b);
      const zone = aBox.clone().intersect(bBox).expandByScalar(TOUCH_TOL);
      if (edgesCut(edgesOf(a, zone, EDGE_CAP), b)) return true;
      if (edgesCut(edgesOf(b, zone, EDGE_CAP), a)) return true;
      // Tertanam utuh di dalam B (tidak ada sisi yang memotong): uji paritas sinar dari pusat A.
      if (bBox.containsBox(aBox) && pointInside(aBox.getCenter(new THREE.Vector3()), b)) return true;
    }
    return false;
  } finally {
    for (const [mt, side] of sides) mt.side = side;
  }
}

function analyze(o) {
  o.updateMatrixWorld(true);
  const own = [];
  o.traverse((m) => { if (checkableMesh(m)) own.push(m); });
  if (!own.length) return { floating: false, hits: new Set(), depth: new Map() };
  const ownSet = new Set(own);
  const ownBoxes = own.map((m) => worldBox(m).expandByScalar(TOUCH_TOL));
  const ownBox = ownBoxes.reduce((acc, b) => acc.union(b), new THREE.Box3());
  const center = ownBox.getCenter(new THREE.Vector3());
  const touching = [];
  const depth = new Map(); // kedalaman tumpang tindih kotak batas (sumbu terkecil), dipakai menyaring perubahan kecil
  const tight = ownBoxes.map((b) => b.clone().expandByScalar(-TOUCH_TOL));
  for (const m of allMeshes()) {
    if (ownSet.has(m)) continue;
    const b = worldBox(m);
    if (!b.intersectsBox(ownBox)) continue;
    if (!ownBoxes.some((ob) => ob.intersectsBox(b))) continue;
    touching.push({ m, d: b.distanceToPoint(center) });
    let dmax = 0;
    for (const tb of tight) {
      if (!tb.intersectsBox(b)) continue;
      const sz = tb.clone().intersect(b).getSize(new THREE.Vector3());
      dmax = Math.max(dmax, Math.min(sz.x, sz.y, sz.z));
    }
    depth.set(m, dmax);
  }
  touching.sort((x, y) => x.d - y.d);
  const hits = new Set();
  for (const { m } of touching.slice(0, NEIGHBOR_CAP)) if (meshesCut(own, m)) hits.add(m);
  return { floating: touching.length === 0, hits, depth };
}

// Keadaan asli dihitung sekali per bagian: pasang sementara transform aslinya, uji, lalu kembalikan.
function baselineOf(o) {
  let b = ed.baseline.get(o);
  if (b) return b;
  const r = ed.orig.get(o);
  const cur = snapOf(o);
  applySnap(o, r.snap);
  b = analyze(o);
  applySnap(o, cur);
  ed.baseline.set(o, b);
  return b;
}

const sigOf = (o) => { const s = snapOf(o); return [...s.p.toArray(), ...s.q.toArray(), ...s.s.toArray()].map((n) => n.toFixed(5)).join(','); };

// Hasil untuk satu bagian yang diedit: { floating: bool, hits: Mesh[] } (hanya yang BARU dibanding aslinya).
function issuesOf(o) {
  if (!isChanged(o)) return null;
  const sig = sigOf(o);
  const c = ed.checks.get(o);
  if (c?.sig === sig) return c;
  const base = baselineOf(o);
  const now = analyze(o);
  // Tembus BARU: memotong sekarang, tidak terdeteksi di keadaan asli, dan tumpang tindihnya bertambah > 5 mm
  // (menyaring bagian yang sejak awal tertanam, mis. kepala baut di pelat, yang hanya bergeser sedikit).
  const grew = (m) => (now.depth.get(m) ?? 0) > (base.depth.get(m) ?? 0) + TOUCH_TOL;
  const res = { sig, floating: now.floating && !base.floating, hits: [...now.hits].filter((m) => !base.hits.has(m) && grew(m)) };
  ed.checks.set(o, res);
  return res;
}
const hasIssue = (r) => Boolean(r && (r.floating || r.hits.length));
function issueText(r) {
  const out = [];
  if (r.floating) out.push('melayang (tidak menyentuh bagian lain)');
  if (r.hits.length) out.push(`tembus ke ${r.hits.slice(0, 4).map((m) => nameOf(m)).join(', ')}${r.hits.length > 4 ? ` +${r.hits.length - 4}` : ''}`);
  return out.join('; ');
}

function scheduleChecks() {
  clearTimeout(ed.checkTimer);
  ed.checkTimer = setTimeout(runChecks, 120);
}
function runChecks() {
  if (!ed.on) return;
  for (const b of ed.warnBoxes) {
    ctx.scene.remove(b);
    b.geometry.dispose();
    b.material.dispose();
  }
  ed.warnBoxes = [];
  for (const o of changedList()) {
    const r = issuesOf(o);
    if (!hasIssue(r)) continue;
    const box = new THREE.BoxHelper(o, 0xe5484d);
    box.material.depthTest = false;
    box.renderOrder = 19;
    box.userData.target = o;
    ctx.scene.add(box);
    ed.warnBoxes.push(box);
  }
  renderChanges();
  refreshSelectionUi();
}

// ---------- Prompt ----------
function describeChange(o) {
  const r = ed.orig.get(o);
  const Mo = r.rootMat;
  const Mn = rootMatrixOf(o);
  const box = r.box;
  const c = box.getCenter(new THREE.Vector3());
  const lines = [];
  const contrib = new THREE.Vector3();
  for (const a of AXES) {
    const L = box.max[a] - box.min[a];
    const so = L * axisScale(Mo, a);
    const sn = L * axisScale(Mn, a);
    if (Math.abs(sn - so) < EPS_LEN) continue;
    const pMin = c.clone();
    pMin[a] = box.min[a];
    const pMax = c.clone();
    pMax[a] = box.max[a];
    // Sisi yang ditahan: dari catatan tarik sisi; bila tidak ada, deteksi dari posisi sisi sebelum/sesudah.
    const note = ed.anchors.get(o)?.[a];
    const minFixed = note ? note === 'min' : pMin.clone().applyMatrix4(Mo).distanceTo(pMin.clone().applyMatrix4(Mn)) < 0.001;
    const maxFixed = note ? note === 'max' : pMax.clone().applyMatrix4(Mo).distanceTo(pMax.clone().applyMatrix4(Mn)) < 0.001;
    const A = a.toUpperCase();
    let anchor = 'dari tengah';
    const e3 = new THREE.Vector3(a === 'x' ? 1 : 0, a === 'y' ? 1 : 0, a === 'z' ? 1 : 0);
    const dirN = e3.clone().transformDirection(Mn);
    if (minFixed) {
      anchor = `sisi −${A} tetap, memanjang ke arah +${A} lokal`;
      contrib.addScaledVector(dirN, (sn - so) / 2);
    } else if (maxFixed) {
      anchor = `sisi +${A} tetap, memanjang ke arah −${A} lokal`;
      contrib.addScaledVector(dirN, -(sn - so) / 2);
    }
    if (sn < so) anchor = anchor.replace('memanjang ke arah', 'memendek dari sisi');
    lines.push(`ukuran sumbu ${A} lokal ${fmt(so)} → ${fmt(sn)} m (${fmtSigned(sn - so)} m), ${anchor}`);
  }
  const co = c.clone().applyMatrix4(Mo);
  const cn = c.clone().applyMatrix4(Mn);
  const shift = cn.clone().sub(co).sub(contrib);
  const mv = AXES.filter((a) => Math.abs(shift[a]) >= EPS_LEN).map((a) => `${fmtSigned(shift[a])} m arah ${a.toUpperCase()} aset`);
  if (mv.length) lines.push(`geser pusat bagian ${mv.join(', ')}`);
  const qo = new THREE.Quaternion();
  const qn = new THREE.Quaternion();
  Mo.decompose(new THREE.Vector3(), qo, new THREE.Vector3());
  Mn.decompose(new THREE.Vector3(), qn, new THREE.Vector3());
  const dq = qo.clone().invert().multiply(qn);
  const eul = new THREE.Euler().setFromQuaternion(dq, 'XYZ');
  const rot = AXES.map((a) => [a, THREE.MathUtils.radToDeg(eul[a])]).filter(([, d]) => Math.abs(d) >= EPS_DEG);
  if (rot.length) lines.push(`putar ${rot.map(([a, d]) => `${fmtSigned(d, 1)}° di sumbu ${a.toUpperCase()} lokal`).join(', ')}`);
  lines.push(`pusat bagian sekarang (koordinat aset): x ${fmt(cn.x)}, y ${fmt(cn.y)}, z ${fmt(cn.z)} m`);
  return lines;
}

export function buildPrompt() {
  const info = ctx.assetInfo();
  const list = changedList();
  if (!list.length) return '';
  const params = Object.entries(info.params).map(([k, v]) => `${k}=${typeof v === 'number' ? fmt(v, 3).replace(/,?0+$/, '').replace(/,$/, '') : v}`).join(', ');
  const out = [];
  out.push(`Revisi minor aset ${info.code} "${info.label}" (id \`${info.id}\`) dari Mode Edit viewer.`);
  out.push(`Preset: ${info.preset}. Parameter: ${params}.`);
  out.push('Pose: pose awal aset (joint di nilai bawaan, animasi berhenti).');
  out.push('Ikuti skill `bangun-aset` dan aturan proyek: pindahkan perubahan ini ke kode prosedural asli (ubah ukuran/posisi sumber, atau parameter bila ukurannya berasal dari parameter), jangan menambal dengan offset di akhir. Tandai sumber 👤 (koreksi visual user di Mode Edit).');
  out.push('');
  list.forEach((o, i) => {
    out.push(`${i + 1}. \`${codeOf(o)}\` (${nameOf(o)}):`);
    for (const l of describeChange(o)) out.push(`   - ${l}`);
    const iss = issuesOf(o);
    if (hasIssue(iss)) {
      if (iss.floating) out.push('   - ⚠ setelah diubah bagian ini MELAYANG (tidak menyentuh bagian lain): tambahkan/sesuaikan penopangnya.');
      if (iss.hits.length) out.push(`   - ⚠ setelah diubah bagian ini TEMBUS ke ${iss.hits.map((m) => `\`${codeOf(m)}\``).join(', ')}: sesuaikan salah satunya agar menempel tanpa tembus.`);
    }
  });
  out.push('');
  out.push('Catatan: "lokal" = sumbu bagian itu sendiri; "aset" = sumbu aset (+Y atas). Bila bagian lain harus ikut menyesuaikan agar tidak melayang/tembus, sesuaikan juga dan sebutkan.');
  out.push('Setelah selesai, jalankan QC otomatis aset ini lewat browser Orca (`node tools/qc/qc.mjs <kode>` dan `node tools/qc/qc.mjs aset <slug>`) dan laporkan hasilnya.');
  return out.join('\n');
}

async function copyPrompt() {
  const text = buildPrompt();
  if (!text) {
    notice('Belum ada perubahan untuk disalin.');
    return;
  }
  try {
    await navigator.clipboard.writeText(text);
    notice('Prompt tersalin. Tempel ke AI untuk diproses.');
  } catch {
    showPromptBox(text);
  }
}

function showPromptBox(text) {
  let box = document.getElementById('edPromptBox');
  if (!box) {
    box = document.createElement('div');
    box.id = 'edPromptBox';
    box.className = 'ui-panel';
    box.innerHTML = `<div class="ed-prompt-head"><span class="ed-prompt-title">${ic('file-text')}<b>Prompt untuk AI</b></span><span style="flex:1"></span><button type="button" class="ui-btn ed-primary" data-copy>${ic('copy')}<span class="txt">Salin</span></button><button type="button" class="ui-btn" data-x>${ic('x')}</button></div><textarea readonly></textarea>`;
    box.querySelector('[data-copy]').onclick = async () => {
      try {
        await navigator.clipboard.writeText(box.querySelector('textarea').value);
        notice('Prompt tersalin.');
      } catch {
        box.querySelector('textarea').select();
      }
    };
    box.querySelector('[data-x]').onclick = () => box.remove();
    document.body.appendChild(box);
  }
  const ta = box.querySelector('textarea');
  ta.value = text;
  ta.focus();
  ta.select();
}

// ---------- UI ----------
let panel, modeSwitch, editHiddenBar;
const ui = {};

function notice(text) {
  let el = document.getElementById('viewerNotice');
  if (!el) {
    el = document.createElement('div');
    el.id = 'viewerNotice';
    document.body.appendChild(el);
  }
  el.textContent = text;
  el.classList.add('show');
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.remove('show'), 2600);
}

function buildModeSwitch() {
  modeSwitch = document.createElement('div');
  modeSwitch.id = 'modeSwitch';
  modeSwitch.className = 'ui-panel';
  const mk = (mode, icon, label, tip) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'ui-btn';
    b.dataset.mode = mode;
    b.innerHTML = `${ic(icon)}<span class="txt">${label}</span>`;
    tipOn(b, tip);
    b.onclick = () => {
      const wantEdit = mode === 'edit';
      if (ctx.onToggleEdit?.(wantEdit) === true) return;
      if (wantEdit) enterEdit();
      else exitEdit();
    };
    modeSwitch.appendChild(b);
  };
  mk('view', 'eye', 'View', 'mode View');
  mk('edit', 'pencil', 'Edit', 'mode Edit');
  document.body.appendChild(modeSwitch);
  syncModeSwitch();
}
export function syncModeSwitch(forceEdit) {
  if (!modeSwitch) return;
  const activeEdit = typeof forceEdit === 'boolean' ? forceEdit : ed.on;
  for (const b of modeSwitch.querySelectorAll('button')) b.classList.toggle('on', (b.dataset.mode === 'edit') === activeEdit);
}

function sec(title, icon, cls = '', { open = true } = {}) {
  const s = document.createElement('div');
  s.className = `ed-sec ${cls}${open ? '' : ' closed'}`.trim();
  const hdr = document.createElement('button');
  hdr.type = 'button';
  hdr.className = 'ed-title';
  hdr.setAttribute('aria-expanded', String(open));
  hdr.innerHTML = `<i class="ti ti-chevron-down ed-chev"></i>${ic(icon)}<span>${title}</span>`;
  hdr.onclick = () => {
    const closed = s.classList.toggle('closed');
    hdr.setAttribute('aria-expanded', String(!closed));
  };
  const body = document.createElement('div');
  body.className = 'ed-body';
  s.append(hdr, body);
  panel.appendChild(s);
  return { s, body, title: hdr.querySelector('span') };
}

function btn(parent, html, tip, fn, cls = '') {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = `ui-btn ${cls}`.trim();
  b.innerHTML = html;
  if (tip) tipOn(b, tip);
  b.onclick = fn;
  parent.appendChild(b);
  return b;
}

function syncEditHiddenBar() {
  if (!editHiddenBar) return;
  const hiddenCount = ed.viewHidden.size;
  const show = ed.on && (Boolean(ed.isolated) || hiddenCount > 0);
  editHiddenBar.style.display = show ? 'flex' : 'none';
  if (!show) return;
  editHiddenBar.innerHTML = '';
  if (ed.isolated) {
    btn(editHiddenBar, `${ic('box')}<span class="txt">Keluar isolasi</span>`, 'tampilkan semua bagian (I)', toggleIsolate, 'show-all-btn');
  }
  if (ed.isolated && hiddenCount > 0) {
    editHiddenBar.insertAdjacentHTML('beforeend', '<span class="ui-sep"></span>');
  }
  if (hiddenCount > 0) {
    btn(editHiddenBar, `${ic('eye')}<span class="txt">Tampilkan ${hiddenCount} tersembunyi</span>`, 'tampilkan semua (Shift+V)', showAllHidden, 'show-all-btn');
  }
}

function buildPanel() {
  panel = document.createElement('div');
  panel.id = 'editPanel';
  document.body.appendChild(panel);

  editHiddenBar = document.createElement('div');
  editHiddenBar.id = 'editHiddenBar';
  editHiddenBar.className = 'ui-panel';
  document.body.appendChild(editHiddenBar);

  const bar = document.createElement('div');
  bar.className = 'ed-bar';
  bar.innerHTML = `${ic('pencil')}<span>Mode Edit</span>`;
  panel.appendChild(bar);

  const info = document.createElement('div');
  info.className = 'ed-info';
  info.innerHTML = '<b class="ed-asset-name"></b><div class="stats"></div><div class="ed-note"></div>';
  panel.appendChild(info);
  ui.assetName = info.querySelector('.ed-asset-name');
  ui.assetStats = info.querySelector('.stats');
  ui.note = info.querySelector('.ed-note');

  // Alat
  const t = sec('Alat', 'tool');
  const row1 = document.createElement('div');
  row1.className = 'ed-row ed-tools';
  t.body.appendChild(row1);
  ui.tools = {
    translate: btn(row1, ic('arrows-move'), 'geser (G)', () => setTool('translate')),
    rotate: btn(row1, ic('rotate-clockwise'), 'putar (R)', () => setTool('rotate')),
    scale: btn(row1, ic('arrows-maximize'), 'skala (S)', () => setTool('scale')),
    pull: btn(row1, ic('arrow-autofit-width'), 'tarik sisi (T)', () => setTool('pull')),
  };
  row1.insertAdjacentHTML('beforeend', '<span class="ui-sep"></span>');
  ui.space = btn(row1, '', '', () => setSpace(ed.space === 'local' ? 'world' : 'local'), 'ed-space');
  const row2 = document.createElement('div');
  row2.className = 'ed-row ed-snap-row';
  row2.innerHTML = `<span class="ed-lbl">${ic('magnet')}Snap</span>`;
  ui.snapSel = document.createElement('select');
  ui.snapSel.className = 'ed-select';
  for (const [v, l] of SNAP_STEPS) ui.snapSel.insertAdjacentHTML('beforeend', `<option value="${v}">${l}</option>`);
  ui.snapSel.onchange = () => setSnap(parseFloat(ui.snapSel.value));
  tipOn(ui.snapSel, 'langkah snap (putar 5°)');
  row2.appendChild(ui.snapSel);
  row2.insertAdjacentHTML('beforeend', '<span style="flex:1"></span>');
  ui.undoBtn = btn(row2, ic('arrow-back-up'), 'batal (Ctrl+Z)', undo);
  ui.redoBtn = btn(row2, ic('arrow-forward-up'), 'ulang (Ctrl+Y)', redo);
  t.body.appendChild(row2);

  // Bagian terpilih
  const p = sec('Bagian terpilih', 'click');
  ui.selBody = p.body;
  ui.crumbs = document.createElement('div');
  ui.crumbs.className = 'ed-crumbs';
  p.body.appendChild(ui.crumbs);
  const grid = document.createElement('div');
  grid.className = 'ed-grid';
  grid.innerHTML = '<span></span><span class="ed-ax ax-x">X</span><span class="ed-ax ax-y">Y</span><span class="ed-ax ax-z">Z</span>';
  p.body.appendChild(grid);
  ui.fields = {};
  const addRow = (key, label, tip, unit, onSet) => {
    const lab = document.createElement('span');
    lab.className = 'ed-lbl';
    lab.textContent = label;
    tipOn(lab, tip);
    grid.appendChild(lab);
    ui.fields[key] = {};
    for (const a of AXES) {
      const inp = document.createElement('input');
      inp.type = 'text';
      inp.inputMode = 'decimal';
      inp.className = `ed-num ax-${a}`;
      inp.title = `${a.toUpperCase()} (${unit})`;
      inp.onchange = () => {
        const v = parseNum(inp.value);
        if (v !== null && ed.selected) onSet(ed.selected, a, v);
        refreshSelectionUi();
      };
      inp.onkeydown = (e) => { if (e.key === 'Enter') inp.blur(); };
      grid.appendChild(inp);
      ui.fields[key][a] = inp;
    }
  };
  addRow('pos', 'Posisi m', 'posisi pusat (m)', 'm', setAssetPos);
  addRow('rot', 'Putar °', 'rotasi lokal (°)', '°', setRotDeg);
  addRow('size', 'Ukuran m', 'ukuran lokal (m)', 'm', setSize);
  const row3 = document.createElement('div');
  row3.className = 'ed-row ed-sel-actions';
  p.body.appendChild(row3);
  btn(row3, ic('focus-2'), 'fokus kamera (F)', focusSelected);
  ui.isoBtn = btn(row3, ic('box-off'), 'isolasi (I)', toggleIsolate);
  btn(row3, ic('eye-off'), 'sembunyikan sementara (V)', () => toggleViewHide(ed.selected));
  row3.insertAdjacentHTML('beforeend', '<span style="flex:1"></span>');
  ui.revertSel = btn(row3, `${ic('restore')}<span class="txt">Asli</span>`, 'kembalikan ke asli', () => ed.selected && revert([ed.selected]));
  ui.pullInfo = document.createElement('div');
  ui.pullInfo.className = 'ed-hint';
  p.body.appendChild(ui.pullInfo);
  ui.selWarn = document.createElement('div');
  ui.selWarn.className = 'ed-warn';
  ui.selWarn.style.display = 'none';
  p.body.appendChild(ui.selWarn);

  // Pohon bagian
  const tr = sec('Pohon bagian', 'list-tree', 'ed-tree-sec');
  const searchWrap = document.createElement('div');
  searchWrap.className = 'ed-search-wrap';
  searchWrap.innerHTML = ic('search');
  ui.search = document.createElement('input');
  ui.search.type = 'search';
  ui.search.className = 'ed-search';
  ui.search.placeholder = 'Cari bagian…';
  ui.search.oninput = () => renderTree();
  searchWrap.appendChild(ui.search);
  tr.body.appendChild(searchWrap);
  ui.tree = document.createElement('div');
  ui.tree.className = 'ed-tree';
  tr.body.appendChild(ui.tree);

  // Perubahan
  const ch = sec('Perubahan', 'list-check', 'ed-changes-sec');
  ui.chTitle = ch.title;
  ui.changes = document.createElement('div');
  ui.changes.className = 'ed-changes';
  ch.body.appendChild(ui.changes);
  const row4 = document.createElement('div');
  row4.className = 'ed-row ed-ch-actions';
  ch.body.appendChild(row4);
  ui.copyBtn = btn(row4, `${ic('copy')}<span class="txt">Salin prompt</span>`, 'salin prompt untuk AI', copyPrompt, 'ed-primary');
  btn(row4, ic('file-text'), 'lihat prompt', () => {
    const tx = buildPrompt();
    if (tx) showPromptBox(tx);
    else notice('Belum ada perubahan.');
  });
  row4.insertAdjacentHTML('beforeend', '<span style="flex:1"></span>');
  ui.revertAll = btn(row4, `${ic('restore')}<span class="txt">Reset</span>`, 'kembalikan semua ke asli', () => {
    if (changedList().length && confirm('Kembalikan semua bagian ke bentuk asli?')) revert(changedList());
  });
}

function refreshToolbar() {
  if (!panel) return;
  for (const [k, b] of Object.entries(ui.tools)) b.classList.toggle('on', ed.tool === k);
  ui.space.innerHTML = `${ic(ed.space === 'local' ? 'cube' : 'world')}<span class="txt">${ed.space === 'local' ? 'Lokal' : 'Dunia'}</span>`;
  tipOn(ui.space, ed.space === 'local' ? 'sumbu lokal (L)' : 'sumbu dunia (L)');
  ui.snapSel.value = String(ed.snap);
  ui.undoBtn.disabled = !ed.undo.length;
  ui.redoBtn.disabled = !ed.redo.length;
  ui.isoBtn.classList.toggle('on', Boolean(ed.isolated));
  syncEditHiddenBar();
}

function refreshSelectionUi(fromDrag = false) {
  if (!panel) return;
  refreshToolbar();
  const o = ed.selected;
  ui.selBody.classList.toggle('empty', !o);
  if (!o) {
    ui.crumbs.innerHTML = '<span class="ed-dim">Pilih bagian di 3D atau pohon</span>';
    for (const k of Object.keys(ui.fields)) for (const a of AXES) ui.fields[k][a].value = '';
    ui.pullInfo.textContent = '';
    ui.selWarn.style.display = 'none';
    return;
  }
  // Breadcrumb: klik induk untuk memilih induknya (mis. satu kelompok utuh)
  ui.crumbs.innerHTML = '';
  const chain = [];
  for (let x = o; x && x !== rootObj(); x = x.parent) if (ed.keys.has(x)) chain.unshift(x);
  chain.forEach((x, i) => {
    if (i) ui.crumbs.insertAdjacentHTML('beforeend', '<span class="sep">›</span>');
    const c = document.createElement('span');
    c.className = `crumb${x === o ? ' on' : ''}`;
    const k = ed.keys.get(x);
    c.textContent = labelOf(k.path[k.path.length - 1]) + (k.total > 1 ? ` #${k.idx}` : '');
    tipOn(c, codeOf(x));
    c.onclick = () => select(x);
    ui.crumbs.appendChild(c);
  });
  const active = document.activeElement;
  const pos = assetPosOf(o);
  const eul = new THREE.Euler().setFromQuaternion(o.quaternion, 'XYZ');
  const size = sizeOf(o);
  for (const a of AXES) {
    if (ui.fields.pos[a] !== active) ui.fields.pos[a].value = fmt(pos[a]);
    if (ui.fields.rot[a] !== active) ui.fields.rot[a].value = fmt(THREE.MathUtils.radToDeg(eul[a]), 1);
    if (ui.fields.size[a] !== active) ui.fields.size[a].value = fmt(size[a]);
  }
  ui.revertSel.disabled = !isChanged(o);
  const iss = ed.checks.get(o);
  const warnOn = !fromDrag && iss?.sig === sigOf(o) && hasIssue(iss);
  ui.selWarn.innerHTML = warnOn ? `${ic('alert-triangle')}${esc(issueText(iss))}` : '';
  ui.selWarn.style.display = warnOn ? '' : 'none';
  if (ed.drag && fromDrag) {
    ui.pullInfo.textContent = `Tarik ${ed.drag.sign > 0 ? '+' : '−'}${ed.drag.axis.toUpperCase()}: ${fmtSigned(ed.drag.delta ?? 0)} m`;
  } else {
    ui.pullInfo.textContent = ed.tool === 'pull' ? 'Seret kotak sisi (X/Y/Z)' : '';
  }
  if (ed.box) ed.box.update();
  if (!fromDrag) syncHandles();
}

function renderChanges() {
  if (!panel) return;
  const list = changedList();
  ui.chTitle.textContent = `Perubahan (${list.length})`;
  ui.changes.innerHTML = '';
  if (!list.length) {
    ui.changes.innerHTML = '<span class="ed-dim">Belum ada perubahan.</span>';
  }
  for (const o of list) {
    const row = document.createElement('div');
    row.className = 'ed-change';
    const lines = describeChange(o).slice(0, -1);
    const iss = ed.checks.get(o);
    const warn = iss?.sig === sigOf(o) && hasIssue(iss) ? `<span class="ed-warn">${ic('alert-triangle')}${esc(issueText(iss))}</span>` : '';
    row.innerHTML = `<div class="ed-ch-main"><b>${esc(nameOf(o))}</b><span class="ed-dim">${esc(lines.join(' · ') || 'perubahan sangat kecil')}</span>${warn}</div>`;
    row.querySelector('.ed-ch-main').onclick = () => select(o);
    tipOn(row.querySelector('.ed-ch-main'), esc(codeOf(o)));
    btn(row, ic('x'), 'buang perubahan ini', () => revert([o]));
    ui.changes.appendChild(row);
  }
  ui.copyBtn.disabled = !list.length;
  ui.revertAll.disabled = !list.length;
}

// Pohon bagian: kelompok tanpa nama diratakan; anak dirender saat dibuka (aset besar bisa ribuan bagian).
function childrenOf(o) {
  const out = [];
  for (const c of o.children) {
    if (!isEditable(c)) continue;
    if (ed.keys.has(c)) out.push(c);
    else if (!c.isMesh) out.push(...childrenOf(c));
  }
  return out;
}

function treeRow(o, depth) {
  const k = ed.keys.get(o);
  const kids = childrenOf(o);
  const row = document.createElement('div');
  row.className = 'ed-node';
  const line = document.createElement('div');
  line.className = 'ed-line';
  line.style.paddingLeft = `${4 + depth * 12}px`;
  const tw = document.createElement('span');
  tw.className = 'ed-tw';
  tw.innerHTML = kids.length ? ic('chevron-right') : '';
  line.appendChild(tw);
  const nm = document.createElement('span');
  nm.className = 'ed-nm';
  nm.innerHTML = `${ic(o.isMesh ? 'cube' : 'folder')}<span>${esc(labelOf(k.path[k.path.length - 1]))}${k.total > 1 ? ` <span class="ed-dim">#${k.idx}</span>` : ''}</span>`;
  line.appendChild(nm);
  row.appendChild(line);
  const kidsEl = document.createElement('div');
  kidsEl.className = 'ed-kids';
  row.appendChild(kidsEl);
  row._open = false;
  row._depth = depth;
  row._obj = o;
  row._expand = (open) => {
    if (!kids.length) return;
    row._open = open ?? !row._open;
    tw.innerHTML = ic(row._open ? 'chevron-down' : 'chevron-right');
    if (row._open && !kidsEl.childNodes.length) for (const c of kids) kidsEl.appendChild(treeRow(c, depth + 1));
    kidsEl.style.display = row._open ? '' : 'none';
  };
  tw.onclick = (e) => {
    e.stopPropagation();
    row._expand();
  };
  line.onclick = () => select(o);
  line.ondblclick = () => {
    select(o);
    focusSelected();
  };
  ed.treeEls.set(o, row);
  if (o === ed.selected) line.classList.add('on');
  if (isChanged(o)) line.classList.add('changed');
  return row;
}

function renderTree() {
  if (!panel) return;
  ui.tree.innerHTML = '';
  ed.treeEls.clear();
  const root = rootObj();
  if (!root) return;
  const q = ui.search.value.trim().toLowerCase();
  if (q) {
    let n = 0;
    for (const [o, k] of ed.keys) {
      const hay = `${k.path.join(' ')} ${k.path.map(labelOf).join(' ')}`.toLowerCase();
      if (!hay.includes(q)) continue;
      const row = document.createElement('div');
      row.className = 'ed-line ed-flat';
      row.innerHTML = `${ic(o.isMesh ? 'cube' : 'folder')}<span>${esc(k.path.map(labelOf).join(' › '))}${k.total > 1 ? ` <span class="ed-dim">#${k.idx}</span>` : ''}</span>`;
      if (o === ed.selected) row.classList.add('on');
      if (isChanged(o)) row.classList.add('changed');
      row.onclick = () => select(o);
      ui.tree.appendChild(row);
      if (++n >= 300) {
        ui.tree.insertAdjacentHTML('beforeend', '<div class="ed-dim" style="padding:4px">Hasil dibatasi 300, perjelas pencarian.</div>');
        break;
      }
    }
    if (!n) ui.tree.innerHTML = '<div class="ed-dim" style="padding:4px">Tidak ditemukan.</div>';
    return;
  }
  for (const c of childrenOf(root)) ui.tree.appendChild(treeRow(c, 0));
}

function revealInTree(o) {
  if (!panel) return;
  for (const el of ui.tree.querySelectorAll('.ed-line.on')) el.classList.remove('on');
  if (!o) return;
  if (ui.search.value.trim()) {
    renderTree();
    return;
  }
  const chain = [];
  for (let x = o; x && x !== rootObj(); x = x.parent) if (ed.keys.has(x)) chain.unshift(x);
  for (const x of chain) {
    const row = ed.treeEls.get(x);
    if (!row) break;
    if (x !== o) row._expand(true);
  }
  const row = ed.treeEls.get(o);
  if (row) {
    const line = row.querySelector(':scope > .ed-line');
    line.classList.add('on');
    line.scrollIntoView({ block: 'nearest' });
  }
}

function markTree() {
  for (const [o, row] of ed.treeEls) row.querySelector(':scope > .ed-line')?.classList.toggle('changed', isChanged(o));
  if (ui.search?.value.trim()) renderTree();
}

// ---------- Masuk / keluar mode ----------
function resetChecks() {
  clearTimeout(ed.checkTimer);
  for (const b of ed.warnBoxes) {
    ctx.scene.remove(b);
    b.geometry.dispose();
    b.material.dispose();
  }
  ed.warnBoxes = [];
  ed.checks.clear();
  ed.baseline.clear();
  meshCache = null;
}

export function isEditing() {
  return ed.on;
}

function enterEdit() {
  if (ed.on) return;
  ed.on = true;
  ctx.state.editMode = true;
  ctx.state.play = false;
  ctx.state.phase = 0; // Mode Edit selalu di pose awal supaya angka di prompt konsisten
  ctx.state.autoRotate = false;
  ed.prevDockHidden = ctx.state.dockHidden;
  ctx.state.dockHidden = false;
  document.body.classList.add('edit-mode');
  mergeSettings.enabled = false; // bangun ulang tanpa penggabungan → tiap bagian bisa dipegang
  syncModeSwitch();
  ctx.onModeChange?.(true);
}

export function exitEdit({ rebuild = true } = {}) {
  if (!ed.on) return;
  select(null);
  ed.on = false;
  ctx.state.editMode = false;
  ctx.state.dockHidden = ed.prevDockHidden ?? ctx.state.dockHidden;
  document.body.classList.remove('edit-mode');
  mergeSettings.enabled = true;
  ed.orig.clear();
  ed.anchors.clear();
  resetChecks();
  ed.undo.length = 0;
  ed.redo.length = 0;
  ed.viewHidden.clear();
  ed.isolated = null;
  syncEditHiddenBar();
  syncModeSwitch();
  if (rebuild) ctx.onModeChange?.(false);
}

// Dipanggil viewer setiap kali aset dibangun ulang.
export function editorOnBuild() {
  if (!ed.on) return;
  ed.orig.clear();
  ed.anchors.clear();
  resetChecks();
  ed.undo.length = 0;
  ed.redo.length = 0;
  ed.viewHidden.clear();
  ed.isolated = null;
  ed.selected = null;
  ed.tc.detach();
  indexParts();
  loadEdits();
  const info = ctx.assetInfo();
  let meshes = 0;
  rootObj()?.traverse((o) => { if (o.isMesh) meshes++; });
  ui.assetName.textContent = info.label;
  ui.assetStats.innerHTML = `<span class="stat">${ic('tag')}${esc(info.code)} · ${esc(info.preset)}</span><span class="stat">${ic('box-multiple')}${meshes} bagian</span>`;
  ui.note.textContent = ed.lastLoadNote;
  ui.note.style.display = ed.lastLoadNote ? '' : 'none';
  if (ed.lastLoadNote) notice(ed.lastLoadNote);
  select(null);
  renderTree();
  renderChanges();
  syncEditHiddenBar();
}

export function updateEditor() {
  if (!ed.on) return;
  if (ed.box) ed.box.update();
  for (const b of ed.warnBoxes) b.update();
  if (ed.handles?.visible && !ed.drag) syncHandles();
}

export function setupEditor(c) {
  ctx = c;
  buildModeSwitch();
  buildPanel();
  ed.tc = new TransformControls(ctx.camera, ctx.renderer.domElement);
  const tcHelper = typeof ed.tc.getHelper === 'function' ? ed.tc.getHelper() : ed.tc;
  tcHelper.name = 'penanda:gizmo';
  ed.tc.setSpace(ed.space);
  ctx.scene.add(tcHelper);
  ed.proxy = new THREE.Object3D();
  ed.proxy.name = 'penanda:gizmoProxy';
  ctx.scene.add(ed.proxy);
  ed.handles = makeHandles();
  ctx.scene.add(ed.handles);
  setSnap(ed.snap);
  ed.tc.addEventListener('dragging-changed', (e) => {
    ctx.controls.enabled = !e.value;
  });
  ed.tc.addEventListener('mouseDown', () => {
    if (ed.selected) {
      proxyStart();
      beginEdit([ed.selected]);
    }
  });
  ed.tc.addEventListener('mouseUp', () => {
    ed.proxyRef = null;
    commitEdit();
    syncProxy();
  });
  ed.tc.addEventListener('objectChange', () => {
    if (!ed.tc.dragging) return;
    proxyApply();
    refreshSelectionUi(true);
  });

  const dom = ctx.renderer.domElement;
  let down = null;
  dom.addEventListener('pointerdown', (e) => {
    if (!ed.on || e.button !== 0) return;
    const h = handleAt(e.clientX, e.clientY);
    if (h) {
      e.stopImmediatePropagation();
      dom.setPointerCapture?.(e.pointerId);
      startPull(h, e);
      return;
    }
    down = { x: e.clientX, y: e.clientY, onGizmo: ed.tc.axis !== null || ed.tc.dragging };
  }, { capture: true });
  dom.addEventListener('pointermove', (e) => {
    if (ed.drag) movePull(e);
  });
  dom.addEventListener('pointerup', (e) => {
    if (!ed.on) return;
    if (ed.drag) {
      endPull();
      return;
    }
    if (!down || down.onGizmo) {
      down = null;
      return;
    }
    const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
    down = null;
    if (moved > (e.pointerType === 'touch' ? 10 : 4)) return;
    select(pickAt(e.clientX, e.clientY));
  });

  const isTyping = (t) => t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);
  addEventListener('keydown', (e) => {
    if (!ed.on || isTyping(e.target)) return;
    const k = e.key.toLowerCase();
    if ((e.ctrlKey || e.metaKey) && k === 'z') {
      e.preventDefault();
      if (e.shiftKey) redo();
      else undo();
      return;
    }
    if ((e.ctrlKey || e.metaKey) && k === 'y') {
      e.preventDefault();
      redo();
      return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const map = { g: 'translate', r: 'rotate', s: 'scale', t: 'pull' };
    if (map[k]) setTool(map[k]);
    else if (k === 'l') setSpace(ed.space === 'local' ? 'world' : 'local');
    else if (k === 'x' || k === 'y' || k === 'z') {
      ed.axisLock = ed.axisLock === k ? null : k;
      applyAxisLock();
    } else if (k === 'f') focusSelected();
    else if (k === 'i') toggleIsolate();
    else if (k === 'v') {
      if (e.shiftKey) showAllHidden();
      else toggleViewHide(ed.selected);
    } else if (e.key === 'Escape') select(null);
    else return;
    e.preventDefault();
  });

  refreshToolbar();
}

// Akses untuk pemeriksaan otomatis (Playwright) tanpa klik mouse.
export const editorDebug = {
  get ed() { return ed; },
  enterEdit, exitEdit, select, setTool, setSpace, setSnap, undo, redo, revert, buildPrompt,
  changedList, codeOf, sizeOf, runChecks, issuesOf, issueText, setSize, setAssetPos, setRotDeg, toggleIsolate, focusSelected,
  byKey: (key) => ed.byKey.get(key),
  keys: () => [...ed.byKey.keys()],
  // Simulasikan tarik sisi tanpa mouse: delta meter pada sumbu & arah tertentu.
  pull(axis, sign, delta) {
    const o = ed.selected;
    if (!o) return false;
    const h = ed.handles.children.find((m) => m.userData.axis === axis && m.userData.sign === sign);
    o.updateMatrixWorld(true);
    const box = localBox(o);
    const c = box.getCenter(new THREE.Vector3());
    const opp = c.clone();
    opp[axis] = sign > 0 ? box.min[axis] : box.max[axis];
    const d = { o, axis, sign, opp, oppW: o.localToWorld(opp.clone()), start: snapOf(o), worldLen: (box.max[axis] - box.min[axis]) * axisScale(o.matrixWorld, axis) };
    beginEdit([o]);
    setPull(d, delta);
    rememberAnchor(o, axis, sign);
    commitEdit();
    return Boolean(h);
  },
  translate(v) {
    const o = ed.selected;
    if (!o) return;
    doEdit([o], () => {
      const w = o.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(...v));
      o.position.copy(o.parent.worldToLocal(w));
      o.updateMatrixWorld(true);
    });
  },
};
