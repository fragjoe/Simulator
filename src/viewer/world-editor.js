// Mode Edit Tata Letak Pelabuhan (Mode Dunia):
// Geser & putar objek pelabuhan (kapal, crane, hopper, silo, gudang, gerbang, truk, dll.) secara visual,
// lalu salin daftar pergeseran & koordinat baru (R-COORD-01) untuk ditempel langsung ke chat AI.
import * as THREE from 'three';
import { TransformControls } from 'three/addons/controls/TransformControls.js';
import { ic, tipOn } from './qc.js';

const STORE_KEY = 'portsim.worldEditor.v7';
const SNAP_STEPS = [
  [0, 'mati'],
  [0.5, '0,5 m'],
  [1, '1 m'],
  [2, '2 m'],
  [5, '5 m'],
];
const ROT_SNAPS = [
  [0, 'mati'],
  [5, '5°'],
  [15, '15°'],
  [45, '45°'],
  [90, '90°'],
];
const EPS_POS = 0.01; // 1 cm
const EPS_DEG = 0.1;

// Label & kategori ramah pengguna untuk seluruh objek Dunia yang bisa digeser satu per satu
const ITEM_META = {
  // Kapal & Laut
  SHIP_main:   { label: 'Kapal Utama (Bongkar)',    cat: 'Kapal & Laut' },
  SHIP_load:   { label: 'Kapal Muat (Dermaga Barat)', cat: 'Kapal & Laut' },
  SHIP_layby:  { label: 'Kapal Tunggu (Jangkar)',   cat: 'Kapal & Laut' },
  N_transship: { label: 'Tongkang Transshipment',   cat: 'Kapal & Laut' },
  PB_1:        { label: 'Kapal Pandu (Pilot Boat)', cat: 'Kapal & Laut' },
  HT_1:        { label: 'Kapal Tunda 1 (HT1)',      cat: 'Kapal & Laut' },
  HT_2:        { label: 'Kapal Tunda 2 (HT2)',      cat: 'Kapal & Laut' },
  A_tug:       { label: 'Kapal Tunda Tongkang (A)', cat: 'Kapal & Laut' },
  FC_1:        { label: 'Floating Crane (FC)',      cat: 'Kapal & Laut' },
  VT_main:     { label: 'Menara Radar VTS',         cat: 'Kapal & Laut' },
  // Alat Dermaga
  U_unloader:  { label: 'Ship Unloader (U)',        cat: 'Alat Dermaga' },
  L_loader:    { label: 'Shiploader (L)',           cat: 'Alat Dermaga' },
  G_mhc:       { label: 'Grab Crane (G · Capit)',   cat: 'Alat Dermaga' },
  G2_hook:     { label: 'MHC Blok Kait 144 t (G2)', cat: 'Alat Dermaga' },
  H1_hopper:   { label: 'Eco-Hopper 1 (H1)',        cat: 'Alat Dermaga' },
  H2_hopper:   { label: 'Eco-Hopper 2 (H2)',        cat: 'Alat Dermaga' },
  // Silo & Curah
  S1:          { label: 'Silo Datar 1 (S1)',        cat: 'Silo & Curah' },
  S2:          { label: 'Silo Datar 2 (S2)',        cat: 'Silo & Curah' },
  S3:          { label: 'Silo Datar 3 (S3 · Belah)',cat: 'Silo & Curah' },
  S4:          { label: 'Silo Datar 4 (S4)',        cat: 'Silo & Curah' },
  SE1:         { label: 'Silo Ekspor 1 (SE1)',      cat: 'Silo & Curah' },
  SE2:         { label: 'Silo Ekspor 2 (SE2)',      cat: 'Silo & Curah' },
  SE3:         { label: 'Silo Ekspor 3 (SE3)',      cat: 'Silo & Curah' },
  SE4:         { label: 'Silo Ekspor 4 (SE4)',      cat: 'Silo & Curah' },
  SH1:         { label: 'Silo Corong Truk 1 (SH1)', cat: 'Silo & Curah' },
  SH2:         { label: 'Silo Corong Truk 2 (SH2)', cat: 'Silo & Curah' },
  SH3:         { label: 'Silo Corong Truk 3 (SH3)', cat: 'Silo & Curah' },
  SH4:         { label: 'Silo Corong Truk 4 (SH4)', cat: 'Silo & Curah' },
  E_in:        { label: 'Bucket Elevator Masuk (S & SH)', cat: 'Silo & Curah' },
  E_west:      { label: 'Bucket Elevator Masuk Barat (SE)', cat: 'Silo & Curah' },
  X_pier_unload:   { label: 'Transfer Tower Bongkar Dermaga', cat: 'Silo & Curah' },
  X_west_unload:   { label: 'Transfer Tower Cabang Bongkar 3-Arah', cat: 'Silo & Curah' },
  X_inbound_sw:    { label: 'Transfer Tower Belok Masuk 90°', cat: 'Silo & Curah' },
  X_reclaim_south: { label: 'Transfer Tower Reclaim Selatan (S1..S4)', cat: 'Silo & Curah' },
  X_reclaim_north: { label: 'Transfer Tower Gabung Reclaim (SE+S)', cat: 'Silo & Curah' },
  X_load:          { label: 'Transfer Tower Muat Ekspor', cat: 'Silo & Curah' },
  X_west:          { label: 'Transfer Tower Belok Muat 90°', cat: 'Silo & Curah' },
  X_pier:          { label: 'Transfer Tower Peron Timur L', cat: 'Silo & Curah' },
  RP_pit:        { label: 'Receiving Pit 1 (RP1)',    cat: 'Silo & Curah' },
  RP_pit_2:      { label: 'Receiving Pit 2 (RP2)',    cat: 'Silo & Curah' },
  V_west_pier_unload:     { label: 'Conveyor Bongkar Dermaga Barat', cat: 'Silo & Curah' },
  V_west_pier_lift:       { label: 'Conveyor Tanjakan 15° Bongkar',  cat: 'Silo & Curah' },
  V_west_unload_approach: { label: 'Galeri Bongkar Selatan',         cat: 'Silo & Curah' },
  V_inbound_west:         { label: 'Galeri Masuk Barat-Selatan',     cat: 'Silo & Curah' },
  V_inbound_south:        { label: 'Galeri Masuk Selatan ke E_in',   cat: 'Silo & Curah' },
  V_rp_collector:         { label: 'Conveyor Kolektor RP1 & RP2',    cat: 'Silo & Curah' },
  V_rp_to_ein:            { label: 'Conveyor Tanjakan RP -> E_in',   cat: 'Silo & Curah' },
  V_load_to_west:         { label: 'Galeri Ekspor X_load -> X_west', cat: 'Silo & Curah' },
  V_pier_approach:        { label: 'Galeri Peron Timur Muat L',      cat: 'Silo & Curah' },
  V_west_pier_load:       { label: 'Conveyor Peron Timur 250 m',     cat: 'Silo & Curah' },
  V_silo_roof_old:        { label: 'Conveyor Atap Silo S1..S4',      cat: 'Silo & Curah' },
  V_silo_roof_west:       { label: 'Conveyor Atap Silo SE1..SE4',    cat: 'Silo & Curah' },
  V_ein_to_sh:            { label: 'Jembatan Conveyor ke SH1..SH4',  cat: 'Silo & Curah' },
  V_sh_roof:              { label: 'Conveyor Atap Silo Corong SH',   cat: 'Silo & Curah' },
  V_reclaim_south:        { label: 'Conveyor Reclaim S1..S4',             cat: 'Silo & Curah' },
  V_reclaim_south_infeed: { label: 'Conveyor Tanjakan Masuk X_reclaim_s', cat: 'Silo & Curah' },
  V_reclaim_cross:        { label: 'Conveyor Penghubung Reclaim Selatan', cat: 'Silo & Curah' },
  V_reclaim_north:        { label: 'Conveyor Reclaim SE1..SE4',           cat: 'Silo & Curah' },
  V_reclaim_north_infeed: { label: 'Conveyor Tanjakan Masuk X_reclaim_n', cat: 'Silo & Curah' },
  V_reclaim_to_load:      { label: 'Conveyor Tanjakan Reclaim -> X_load', cat: 'Silo & Curah' },
  // Gudang & Gerbang
  S_warehouse: { label: 'Gudang Curah Datar Besar', cat: 'Gudang & Gerbang' },
  WH_transit:      { label: 'Gudang Transit 64×30 m (6 Pintu)',  cat: 'Gudang & Gerbang' },
  WH_transit_wide: { label: 'Gudang Transit 100×40 m (8 Pintu)', cat: 'Gudang & Gerbang' },
  WH_hub:      { label: 'Gudang Hub Logistik 3-Dock', cat: 'Gudang & Gerbang' },
  WL_1:        { label: 'Wheel Loader High-Lift',   cat: 'Gudang & Gerbang' },
  BU1:         { label: 'Mesin Bagging 1 (50 kg)',  cat: 'Gudang & Gerbang' },
  BU2:         { label: 'Mesin Bagging 2 (1 ton)',  cat: 'Gudang & Gerbang' },
  FL1:         { label: 'Forklift 1 (FL1 · 5t)',    cat: 'Gudang & Gerbang' },
  FL2:         { label: 'Forklift 2 (FL2 · 5t)',    cat: 'Gudang & Gerbang' },
  FL3:         { label: 'Forklift 3 (FL3 · 7t Yard)', cat: 'Gudang & Gerbang' },
  FL4:         { label: 'Forklift 4 (FL4 · Transit)', cat: 'Gudang & Gerbang' },
  GH_main:     { label: 'Gerbang Utama (GH)',       cat: 'Gudang & Gerbang' },
  GP_main:     { label: 'Grain Probe (GP)',         cat: 'Gudang & Gerbang' },
  W_in:        { label: 'Jembatan Timbang Masuk 1', cat: 'Gudang & Gerbang' },
  W_in_2:      { label: 'Jembatan Timbang Masuk 2', cat: 'Gudang & Gerbang' },
  W_out:       { label: 'Jembatan Timbang Keluar',  cat: 'Gudang & Gerbang' },
  CB_main:     { label: 'Gedung Kontrol (CB)',      cat: 'Gudang & Gerbang' },
  OB_control:  { label: 'Gedung Control Center (8 Lt)', cat: 'Gudang & Gerbang' },
  PD_flagpole: { label: 'Tiang Bendera Plasa (3 Tiang)', cat: 'Gudang & Gerbang' },
  // Truk & Armada Darat
  T_1:         { label: 'Truk Curah 1 (T1)',        cat: 'Truk & Armada' },
  T_2:         { label: 'Truk Curah 2 (T2)',        cat: 'Truk & Armada' },
  T_3:         { label: 'Truk Curah 3 (T3)',        cat: 'Truk & Armada' },
  T_4:         { label: 'Truk Curah 4 (T4)',        cat: 'Truk & Armada' },
  T_5:         { label: 'Truk Curah 5 (T5)',        cat: 'Truk & Armada' },
  T_6:         { label: 'Truk Curah 6 (T6)',        cat: 'Truk & Armada' },
  T_7:         { label: 'Truk Tipper SH2 (T7)',     cat: 'Truk & Armada' },
  T_8:         { label: 'Truk Tipper SH3 (T8)',     cat: 'Truk & Armada' },
  T_9:         { label: 'Truk Tipper SH4 (T9)',     cat: 'Truk & Armada' },
  FT_1:        { label: 'Truk Flatbed 1 (FT1)',     cat: 'Truk & Armada' },
  FT_2:        { label: 'Truk Flatbed 2 (FT2)',     cat: 'Truk & Armada' },
  FT_3:        { label: 'Truk Flatbed 40 ft (FT3)', cat: 'Truk & Armada' },
};

const CAT_ORDER = ['Alat Dermaga', 'Silo & Curah', 'Gudang & Gerbang', 'Kapal & Laut', 'Truk & Armada', 'Lainnya'];
const SKIP_IDS = new Set(['V_siloTubes', 'V_siloConnectors', 'V_uTravelingHopper']); // sambungan statis & hopper dinamis

let ctx; // { renderer, camera, controls, scene, state, getWorld, refreshShadow, onModeChange }
const we = {
  on: false,
  tool: 'translate', // translate | rotate
  lockGround: true,  // default: geser rata tanah XZ & putar sumbu Y saja agar bangunan tidak miring/terbang
  snapPos: 1,
  snapRot: 15,
  selected: null,    // item { id, label, cat, obj }
  tc: null,
  tcHelper: null,
  box: null,
  items: [],
  byId: new Map(),
  objToItem: new Map(),
  orig: new Map(),   // id -> { x, y, z, rotY }
  undo: [],
  redo: [],
  pending: null,
  rowEls: new Map(),
};

let panel = null;
const ui = {};
const raycaster = new THREE.Raycaster();
const ndc = new THREE.Vector2();

const radToDeg = (r) => (r * 180) / Math.PI;
const degToRad = (d) => (d * Math.PI) / 180;
const normDeg = (d) => {
  let v = ((d % 360) + 540) % 360 - 180;
  if (Math.abs(v + 180) < 1e-4) v = 180;
  return Math.abs(v) < 0.05 ? 0 : v;
};
const fmt = (n, d = 2) => (Math.abs(n) < 0.5 * 10 ** -d ? 0 : n).toFixed(d);
const fmtSign = (n, d = 2) => `${n >= 0 ? '+' : ''}${fmt(n, d)}`;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const parseNum = (s) => {
  const v = parseFloat(String(s).replace(/\s/g, '').replace('−', '-').replace(',', '.'));
  return Number.isFinite(v) ? v : null;
};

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

// ---------- Snapshot posisi & rotY ----------
const poseOf = (obj) => ({
  x: obj.position.x,
  y: obj.position.y,
  z: obj.position.z,
  rotY: normDeg(radToDeg(obj.rotation.y)),
});

function applyPose(obj, p) {
  obj.position.set(p.x, p.y, p.z);
  obj.rotation.y = degToRad(p.rotY);
  obj.updateMatrixWorld(true);
}

const samePose = (a, b) =>
  Math.abs(a.x - b.x) < 1e-4 &&
  Math.abs(a.y - b.y) < 1e-4 &&
  Math.abs(a.z - b.z) < 1e-4 &&
  Math.abs(normDeg(a.rotY - b.rotY)) < 1e-3;

function isChanged(item) {
  const o = we.orig.get(item.id);
  if (!o) return false;
  const c = poseOf(item.obj);
  return (
    Math.abs(c.x - o.x) >= EPS_POS ||
    Math.abs(c.y - o.y) >= EPS_POS ||
    Math.abs(c.z - o.z) >= EPS_POS ||
    Math.abs(normDeg(c.rotY - o.rotY)) >= EPS_DEG
  );
}

const changedItems = () => we.items.filter(isChanged);

// ---------- Indeks objek Dunia ----------
function indexWorld() {
  we.items = [];
  we.byId.clear();
  we.objToItem.clear();
  we.orig.clear();
  const world = ctx.getWorld?.();
  if (!world?.assets) return;

  for (const [id, asset] of Object.entries(world.assets)) {
    if (!asset?.root || SKIP_IDS.has(id)) continue;
    if ((asset.instanceCount ?? 1) > 1) continue; // hindari menggeser batch instancing secara tidak sengaja
    const meta = ITEM_META[id]
      || (id.startsWith('MS_') ? { label: `Tumpukan Material (${id.slice(3)})`, cat: 'Gudang & Gerbang' }
        : /^C_\d+$/.test(id) ? { label: `Petikemas ISO (${id})`, cat: 'Gudang & Gerbang' }
          : { label: id, cat: 'Lainnya' });
    const item = { id, label: meta.label, cat: meta.cat, obj: asset.root };
    we.items.push(item);
    we.byId.set(id, item);
    we.objToItem.set(asset.root, item);
    we.orig.set(id, poseOf(asset.root));
  }

  we.items.sort((a, b) => {
    const ca = CAT_ORDER.indexOf(a.cat);
    const cb = CAT_ORDER.indexOf(b.cat);
    if (ca !== cb) return ca - cb;
    return a.id.localeCompare(b.id, 'id', { numeric: true });
  });
}

// ---------- Simpan sementara di localStorage ----------
function storeKey() {
  return `${ctx.state.worldPreset || 'P1'}:${ctx.state.worldShipClass || 'Panamax'}`;
}
function readStore() {
  try { return JSON.parse(localStorage.getItem(STORE_KEY) || '{}') || {}; } catch { return {}; }
}
function saveEdits() {
  const data = readStore();
  const key = storeKey();
  const edits = {};
  for (const it of changedItems()) edits[it.id] = poseOf(it.obj);
  if (Object.keys(edits).length) data[key] = edits;
  else delete data[key];
  try { localStorage.setItem(STORE_KEY, JSON.stringify(data)); } catch { /* abaikan */ }
}
function loadEdits() {
  const saved = readStore()[storeKey()];
  if (!saved) return;
  let restored = 0;
  for (const [id, p] of Object.entries(saved)) {
    const it = we.byId.get(id);
    if (!it || !p) continue;
    applyPose(it.obj, p);
    restored++;
  }
  if (restored) {
    ctx.refreshShadow?.();
    notice(`${restored} pergeseran tersimpan dipulihkan.`);
  }
}

// ---------- Undo / Redo ----------
function beginEdit(items) {
  we.pending = items.map((it) => ({ it, before: poseOf(it.obj) }));
}
function commitEdit() {
  if (!we.pending) return;
  const list = we.pending
    .map((e) => ({ ...e, after: poseOf(e.it.obj) }))
    .filter((e) => !samePose(e.before, e.after));
  we.pending = null;
  if (!list.length) return;
  we.undo.push(list);
  if (we.undo.length > 200) we.undo.shift();
  we.redo.length = 0;
  afterChange();
}
function doEdit(items, fn) {
  beginEdit(items);
  fn();
  commitEdit();
}
function undo() {
  const list = we.undo.pop();
  if (!list) return;
  for (const e of list) applyPose(e.it.obj, e.before);
  we.redo.push(list);
  afterChange();
}
function redo() {
  const list = we.redo.pop();
  if (!list) return;
  for (const e of list) applyPose(e.it.obj, e.after);
  we.undo.push(list);
  afterChange();
}
function revertItems(items) {
  const valid = items.filter((it) => we.orig.has(it.id) && isChanged(it));
  if (!valid.length) return;
  doEdit(valid, () => {
    for (const it of valid) applyPose(it.obj, we.orig.get(it.id));
  });
}

function afterChange() {
  ctx.refreshShadow?.();
  saveEdits();
  refreshToolbar();
  refreshSelectionUi();
  markList();
  renderChanges();
}

// ---------- Seleksi & Gizmo ----------
function syncGizmoAxes() {
  if (!we.tc) return;
  we.tc.setMode(we.tool);
  if (we.tool === 'translate') {
    we.tc.showX = true;
    we.tc.showY = !we.lockGround;
    we.tc.showZ = true;
  } else {
    we.tc.showX = !we.lockGround;
    we.tc.showY = true;
    we.tc.showZ = !we.lockGround;
  }
  we.tc.setTranslationSnap(we.snapPos || null);
  we.tc.setRotationSnap(we.snapRot ? degToRad(we.snapRot) : null);
}

function select(item) {
  we.selected = item || null;
  if (we.box) {
    ctx.scene.remove(we.box);
    we.box.geometry.dispose();
    we.box.material.dispose();
    we.box = null;
  }
  if (we.selected) {
    we.tc.attach(we.selected.obj);
    syncGizmoAxes();
    we.box = new THREE.BoxHelper(we.selected.obj, 0xe84393);
    we.box.name = 'penanda:worldEditBox';
    we.box.material.depthTest = false;
    we.box.renderOrder = 20;
    ctx.scene.add(we.box);
  } else {
    we.tc.detach();
  }
  refreshSelectionUi();
  markList();
}

function setTool(tool) {
  we.tool = tool;
  syncGizmoAxes();
  refreshToolbar();
}

function setLockGround(v) {
  we.lockGround = Boolean(v);
  syncGizmoAxes();
  refreshToolbar();
}

function focusSelected() {
  if (!we.selected) return;
  we.selected.obj.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(we.selected.obj);
  if (box.isEmpty()) return;
  const center = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());
  const radius = Math.max(size.length() * 0.5, 8);
  const dir = ctx.camera.position.clone().sub(ctx.controls.target);
  if (dir.lengthSq() < 1e-4) dir.set(0.6, 0.7, -0.8);
  dir.normalize();
  const dist = Math.max(24, Math.min(220, radius * 2.4));
  ctx.controls.target.copy(center);
  ctx.camera.position.copy(center).addScaledVector(dir, dist);
  ctx.controls.update();
}

// ---------- Raycast klik 3D ----------
function pickAt(clientX, clientY) {
  const world = ctx.getWorld?.();
  if (!world || !we.items.length) return null;
  const rect = ctx.renderer.domElement.getBoundingClientRect();
  ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
  ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(ndc, ctx.camera);
  const roots = we.items.filter((it) => it.obj.visible).map((it) => it.obj);
  const hits = raycaster.intersectObjects(roots, true);
  for (const h of hits) {
    if (!h.object.visible || h.object.name?.startsWith('penanda:')) continue;
    let cur = h.object;
    while (cur) {
      const it = we.objToItem.get(cur);
      if (it) return it;
      cur = cur.parent;
    }
  }
  return null;
}

// ---------- Format Teks Prompt untuk Copy-Paste ke Chat AI ----------
function describeItem(it) {
  const o = we.orig.get(it.id);
  const c = poseOf(it.obj);
  const dx = c.x - o.x;
  const dy = c.y - o.y;
  const dz = c.z - o.z;
  const drot = normDeg(c.rotY - o.rotY);

  const deltas = [];
  if (Math.abs(dx) >= EPS_POS) deltas.push(`ΔX ${fmtSign(dx)} m`);
  if (Math.abs(dy) >= EPS_POS) deltas.push(`ΔY ${fmtSign(dy)} m`);
  if (Math.abs(dz) >= EPS_POS) deltas.push(`ΔZ ${fmtSign(dz)} m`);
  if (Math.abs(drot) >= EPS_DEG) deltas.push(`putar ΔRotY ${fmtSign(drot, 1)}°`);

  return {
    summary: deltas.join(', '),
    line: `- ${it.id} (${it.label}): ${deltas.join(', ')} → posisi baru x: ${fmt(c.x)}, y: ${fmt(c.y)}, z: ${fmt(c.z)}, rotY: ${fmt(c.rotY, 1)}°`,
  };
}

export function buildWorldPrompt() {
  const list = changedItems();
  if (!list.length) return '';
  const preset = ctx.state.worldPreset || 'P1';
  const ship = ctx.state.worldShipClass || 'Panamax';
  const lines = [
    `Perbarui posisi objek di Dunia Terminal Curah Kering (Preset ${preset} · Kapal ${ship}, konvensi R-COORD-01: +X Kiri/Barat, -X Kanan/Timur, +Z Laut):`,
  ];
  for (const it of list) lines.push(describeItem(it).line);
  return lines.join('\n');
}

function showPromptBox(text) {
  document.getElementById('edPromptBox')?.remove();
  const box = document.createElement('div');
  box.id = 'edPromptBox';
  box.className = 'ui-panel';
  box.innerHTML = `<div class="ed-prompt-head">
    <strong class="ed-prompt-title">${ic('file-text')}Daftar Pergeseran Pelabuhan</strong>
    <span style="flex:1"></span>
    <button type="button" class="ui-btn ed-primary" data-a="copy">${ic('copy')}<span class="txt">Salin</span></button>
    <button type="button" class="ui-btn" data-a="close">${ic('x')}</button>
  </div>
  <textarea readonly spellcheck="false"></textarea>`;
  const ta = box.querySelector('textarea');
  ta.value = text;
  box.querySelector('[data-a="copy"]').onclick = async () => {
    try {
      await navigator.clipboard.writeText(text);
      notice('Teks pergeseran disalin! Tinggal paste ke chat.');
    } catch {
      ta.select();
      document.execCommand('copy');
      notice('Teks dipilih — tekan Ctrl+C lalu paste ke chat.');
    }
  };
  box.querySelector('[data-a="close"]').onclick = () => box.remove();
  document.body.appendChild(box);
  ta.focus();
  ta.select();
}

async function copyPrompt() {
  const text = buildWorldPrompt();
  if (!text) {
    notice('Belum ada objek yang digeser.');
    return;
  }
  try {
    await navigator.clipboard.writeText(text);
    notice(`${changedItems().length} pergeseran disalin! Tinggal paste ke chat.`);
  } catch {
    showPromptBox(text);
  }
}

// ---------- UI Panel Kanan ----------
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

function buildPanel() {
  panel = document.createElement('div');
  panel.id = 'worldEditPanel';
  document.body.appendChild(panel);

  const bar = document.createElement('div');
  bar.className = 'ed-bar';
  bar.innerHTML = `${ic('pencil')}<span>Mode Edit Pelabuhan</span>`;
  panel.appendChild(bar);

  const info = document.createElement('div');
  info.className = 'ed-info';
  info.innerHTML = '<b class="ed-asset-name">Terminal Curah Kering</b><div class="stats"></div><div class="ed-hint">Klik objek di 3D lalu seret panah gizmo. Selesai? Klik <b>Salin pergeseran</b> & tempel di chat.</div>';
  panel.appendChild(info);
  ui.stats = info.querySelector('.stats');

  // Alat
  const t = sec('Alat Tata Letak', 'tool');
  const row1 = document.createElement('div');
  row1.className = 'ed-row ed-tools';
  t.body.appendChild(row1);
  ui.tools = {
    translate: btn(row1, `${ic('arrows-move')}<span class="txt">Geser</span>`, 'geser objek (G)', () => setTool('translate')),
    rotate: btn(row1, `${ic('rotate-clockwise')}<span class="txt">Putar</span>`, 'putar objek (R)', () => setTool('rotate')),
  };
  row1.insertAdjacentHTML('beforeend', '<span class="ui-sep"></span>');
  ui.lockBtn = btn(row1, `${ic('lock')}<span class="txt">Rata XZ</span>`, 'kunci geser mendatar (XZ) & putar Y saja', () => setLockGround(!we.lockGround), 'ed-space');

  const row2 = document.createElement('div');
  row2.className = 'ed-row ed-snap-row';
  row2.innerHTML = `<span class="ed-lbl">${ic('magnet')}Snap</span>`;
  ui.snapPosSel = document.createElement('select');
  ui.snapPosSel.className = 'ed-select';
  for (const [v, lbl] of SNAP_STEPS) {
    const opt = document.createElement('option');
    opt.value = String(v);
    opt.textContent = lbl;
    ui.snapPosSel.appendChild(opt);
  }
  ui.snapPosSel.onchange = () => {
    we.snapPos = parseFloat(ui.snapPosSel.value) || 0;
    syncGizmoAxes();
  };
  ui.snapRotSel = document.createElement('select');
  ui.snapRotSel.className = 'ed-select';
  for (const [v, lbl] of ROT_SNAPS) {
    const opt = document.createElement('option');
    opt.value = String(v);
    opt.textContent = lbl;
    ui.snapRotSel.appendChild(opt);
  }
  ui.snapRotSel.onchange = () => {
    we.snapRot = parseFloat(ui.snapRotSel.value) || 0;
    syncGizmoAxes();
  };
  row2.append(ui.snapPosSel, ui.snapRotSel);
  row2.insertAdjacentHTML('beforeend', '<span style="flex:1"></span>');
  ui.undoBtn = btn(row2, ic('arrow-back-up'), 'batal (Ctrl+Z)', undo);
  ui.redoBtn = btn(row2, ic('arrow-forward-up'), 'ulang (Ctrl+Y)', redo);
  t.body.appendChild(row2);

  // Objek terpilih
  const p = sec('Objek Terpilih', 'cursor-text');
  ui.selBody = p.body;
  ui.selTitle = document.createElement('div');
  ui.selTitle.className = 'ed-crumbs';
  p.body.appendChild(ui.selTitle);

  const grid = document.createElement('div');
  grid.className = 'ed-grid';
  p.body.appendChild(grid);
  grid.insertAdjacentHTML('beforeend', '<span></span><span class="ed-ax ax-x">X (+Kiri)</span><span class="ed-ax ax-y">Y (Tinggi)</span><span class="ed-ax ax-z">Z (+Laut)</span>');

  ui.fields = {};
  const addNumField = (key, cls, setter) => {
    const inp = document.createElement('input');
    inp.type = 'text';
    inp.className = `ed-num ${cls}`;
    inp.onfocus = () => inp.select();
    inp.onchange = () => {
      if (!we.selected) return;
      const v = parseNum(inp.value);
      if (v === null) { refreshSelectionUi(); return; }
      doEdit([we.selected], () => setter(we.selected.obj, v));
    };
    inp.onkeydown = (e) => { if (e.key === 'Enter') inp.blur(); };
    ui.fields[key] = inp;
    return inp;
  };

  grid.insertAdjacentHTML('beforeend', '<span class="ed-lbl">Posisi m</span>');
  grid.append(
    addNumField('x', 'ax-x', (o, v) => { o.position.x = v; o.updateMatrixWorld(true); }),
    addNumField('y', 'ax-y', (o, v) => { o.position.y = v; o.updateMatrixWorld(true); }),
    addNumField('z', 'ax-z', (o, v) => { o.position.z = v; o.updateMatrixWorld(true); }),
  );
  grid.insertAdjacentHTML('beforeend', '<span class="ed-lbl">Putar Y°</span>');
  const rotInp = addNumField('rotY', 'ax-y', (o, v) => { o.rotation.y = degToRad(normDeg(v)); o.updateMatrixWorld(true); });
  grid.append(rotInp);
  const rot90L = btn(grid, '-90°', 'putar kanan -90°', () => {
    if (!we.selected) return;
    doEdit([we.selected], () => {
      we.selected.obj.rotation.y = degToRad(normDeg(radToDeg(we.selected.obj.rotation.y) - 90));
      we.selected.obj.updateMatrixWorld(true);
    });
  });
  const rot90R = btn(grid, '+90°', 'putar kiri +90°', () => {
    if (!we.selected) return;
    doEdit([we.selected], () => {
      we.selected.obj.rotation.y = degToRad(normDeg(radToDeg(we.selected.obj.rotation.y) + 90));
      we.selected.obj.updateMatrixWorld(true);
    });
  });
  rot90L.style.justifyContent = 'center';
  rot90R.style.justifyContent = 'center';

  const row3 = document.createElement('div');
  row3.className = 'ed-row ed-sel-actions';
  p.body.appendChild(row3);
  btn(row3, `${ic('focus-2')}<span class="txt">Fokus (F)</span>`, 'arahkan kamera ke objek (F)', focusSelected);
  row3.insertAdjacentHTML('beforeend', '<span style="flex:1"></span>');
  ui.revertSel = btn(row3, `${ic('restore')}<span class="txt">Asli</span>`, 'kembalikan objek ini ke posisi awal', () => we.selected && revertItems([we.selected]));

  // Daftar Objek Pelabuhan
  const tr = sec('Daftar Objek Pelabuhan', 'list-tree', 'ed-tree-sec');
  const searchWrap = document.createElement('div');
  searchWrap.className = 'ed-search-wrap';
  searchWrap.innerHTML = ic('search');
  ui.search = document.createElement('input');
  ui.search.type = 'search';
  ui.search.className = 'ed-search';
  ui.search.placeholder = 'Cari objek (Silo, Gate, Crane, Truk…)';
  ui.search.oninput = () => renderList();
  searchWrap.appendChild(ui.search);
  tr.body.appendChild(searchWrap);
  ui.list = document.createElement('div');
  ui.list.className = 'ed-tree';
  tr.body.appendChild(ui.list);

  // Perubahan & Salin
  const ch = sec('Pergeseran', 'list-check', 'ed-changes-sec');
  ui.chTitle = ch.title;
  ui.changes = document.createElement('div');
  ui.changes.className = 'ed-changes';
  ch.body.appendChild(ui.changes);

  const row4 = document.createElement('div');
  row4.className = 'ed-row ed-ch-actions';
  ch.body.appendChild(row4);
  ui.copyBtn = btn(row4, `${ic('copy')}<span class="txt">Salin pergeseran</span>`, 'salin daftar pergeseran & koordinat baru untuk ditempel ke chat', copyPrompt, 'ed-primary');
  btn(row4, ic('file-text'), 'lihat teks pergeseran', () => {
    const tx = buildWorldPrompt();
    if (tx) showPromptBox(tx);
    else notice('Belum ada objek yang digeser.');
  });
  row4.insertAdjacentHTML('beforeend', '<span style="flex:1"></span>');
  ui.revertAll = btn(row4, `${ic('restore')}<span class="txt">Reset</span>`, 'kembalikan seluruh objek ke posisi awal', () => {
    const list = changedItems();
    if (list.length && confirm(`Kembalikan ${list.length} objek ke posisi awal?`)) revertItems(list);
  });
}

function refreshToolbar() {
  if (!panel) return;
  for (const [k, b] of Object.entries(ui.tools)) b.classList.toggle('on', we.tool === k);
  ui.lockBtn.classList.toggle('on', we.lockGround);
  ui.lockBtn.innerHTML = `${ic(we.lockGround ? 'lock' : 'lock-open')}<span class="txt">${we.lockGround ? 'Rata XZ' : 'Bebas XYZ'}</span>`;
  ui.snapPosSel.value = String(we.snapPos);
  ui.snapRotSel.value = String(we.snapRot);
  ui.undoBtn.disabled = !we.undo.length;
  ui.redoBtn.disabled = !we.redo.length;
}

function refreshSelectionUi(fromDrag = false) {
  if (!panel) return;
  const it = we.selected;
  ui.selBody.classList.toggle('empty', !it);
  if (!it) {
    ui.selTitle.innerHTML = '<span class="ed-dim">Klik objek di pelabuhan atau pilih dari daftar</span>';
    for (const inp of Object.values(ui.fields)) inp.value = '';
    ui.revertSel.disabled = true;
    return;
  }
  ui.selTitle.innerHTML = `<span class="crumb on">${esc(it.label)}</span> <span class="ed-dim">(${esc(it.id)})</span>`;
  ui.revertSel.disabled = !isChanged(it);
  const p = poseOf(it.obj);
  const active = document.activeElement;
  if (!fromDrag || active !== ui.fields.x) ui.fields.x.value = fmt(p.x);
  if (!fromDrag || active !== ui.fields.y) ui.fields.y.value = fmt(p.y);
  if (!fromDrag || active !== ui.fields.z) ui.fields.z.value = fmt(p.z);
  if (!fromDrag || active !== ui.fields.rotY) ui.fields.rotY.value = fmt(p.rotY, 1);
}

function renderList() {
  if (!ui.list) return;
  ui.list.innerHTML = '';
  we.rowEls.clear();
  const q = (ui.search?.value || '').trim().toLowerCase();
  const grouped = new Map();
  for (const it of we.items) {
    if (q && !`${it.id} ${it.label} ${it.cat}`.toLowerCase().includes(q)) continue;
    if (!grouped.has(it.cat)) grouped.set(it.cat, []);
    grouped.get(it.cat).push(it);
  }
  for (const [cat, arr] of grouped) {
    const head = document.createElement('div');
    head.className = 'ed-hint';
    head.style.fontWeight = '600';
    head.style.margin = '6px 2px 2px';
    head.textContent = `${cat} (${arr.length})`;
    ui.list.appendChild(head);
    for (const it of arr) {
      const row = document.createElement('div');
      row.className = 'ed-line ed-flat';
      row.innerHTML = `${ic('box')}<span>${esc(it.label)}</span><span class="ed-dim" style="margin-left:auto;font-size:10.5px">${esc(it.id)}</span>`;
      row.onclick = () => select(it);
      row.ondblclick = () => { select(it); focusSelected(); };
      ui.list.appendChild(row);
      we.rowEls.set(it.id, row);
    }
  }
  markList();
}

function markList() {
  for (const [id, row] of we.rowEls) {
    const it = we.byId.get(id);
    row.classList.toggle('on', we.selected?.id === id);
    row.classList.toggle('changed', Boolean(it && isChanged(it)));
  }
}

function renderChanges() {
  if (!ui.changes) return;
  const list = changedItems();
  ui.chTitle.textContent = `Pergeseran (${list.length})`;
  ui.copyBtn.disabled = list.length === 0;
  ui.revertAll.disabled = list.length === 0;
  ui.changes.innerHTML = '';
  if (!list.length) {
    ui.changes.innerHTML = '<div class="ed-dim">Belum ada objek yang digeser.</div>';
    return;
  }
  for (const it of list) {
    const d = describeItem(it);
    const c = poseOf(it.obj);
    const row = document.createElement('div');
    row.className = 'ed-change';
    const main = document.createElement('div');
    main.className = 'ed-ch-main';
    main.innerHTML = `<strong>${esc(it.id)} · ${esc(it.label)}</strong>
      <span class="ed-dim">${esc(d.summary)}</span>
      <span class="ed-dim">baru: X ${fmt(c.x)}, Y ${fmt(c.y)}, Z ${fmt(c.z)} · ${fmt(c.rotY, 1)}°</span>`;
    main.onclick = () => { select(it); focusSelected(); };
    const rev = btn(row, ic('restore'), 'kembalikan ke posisi awal', () => revertItems([it]));
    row.prepend(main);
    row.appendChild(rev);
    ui.changes.appendChild(row);
  }
}

// ---------- Masuk / keluar Mode Edit Pelabuhan ----------
export function isWorldEditing() {
  return we.on;
}

export function enterWorldEdit() {
  if (we.on) return;
  const world = ctx.getWorld?.();
  if (!world) return;
  we.on = true;
  ctx.state.worldEditMode = true;
  ctx.state.play = false;
  ctx.state.autoRotate = false;
  we.prevDockHidden = ctx.state.dockHidden;
  ctx.state.dockHidden = false;
  document.body.classList.add('world-edit-mode');
  worldEditorOnBuild();
  ctx.onModeChange?.(true);
}

export function exitWorldEdit() {
  if (!we.on) return;
  select(null);
  we.on = false;
  ctx.state.worldEditMode = false;
  ctx.state.dockHidden = we.prevDockHidden ?? ctx.state.dockHidden;
  document.body.classList.remove('world-edit-mode');
  document.getElementById('edPromptBox')?.remove();
  ctx.onModeChange?.(false);
}

export function worldEditorOnBuild() {
  if (!we.on) return;
  select(null);
  we.undo.length = 0;
  we.redo.length = 0;
  indexWorld();
  loadEdits();
  if (ui.stats) {
    ui.stats.innerHTML = `<span class="stat">${ic('tag')}Preset ${esc(ctx.state.worldPreset)} · ${esc(ctx.state.worldShipClass)}</span><span class="stat">${ic('box-multiple')}${we.items.length} objek dapat digeser</span>`;
  }
  refreshToolbar();
  refreshSelectionUi();
  renderList();
  renderChanges();
}

export function updateWorldEditor() {
  if (!we.on) return;
  if (we.box) we.box.update();
}

export function setupWorldEditor(c) {
  ctx = c;
  buildPanel();
  we.tc = new TransformControls(ctx.camera, ctx.renderer.domElement);
  we.tcHelper = typeof we.tc.getHelper === 'function' ? we.tc.getHelper() : we.tc;
  we.tcHelper.name = 'penanda:worldGizmo';
  we.tc.setSpace('world');
  we.tc.setSize(1.05);
  ctx.scene.add(we.tcHelper);
  syncGizmoAxes();

  we.tc.addEventListener('dragging-changed', (e) => {
    if (!we.on) return;
    ctx.controls.enabled = !e.value;
  });
  we.tc.addEventListener('mouseDown', () => {
    if (!we.on || !we.selected) return;
    beginEdit([we.selected]);
  });
  we.tc.addEventListener('mouseUp', () => {
    if (!we.on) return;
    commitEdit();
  });
  we.tc.addEventListener('objectChange', () => {
    if (!we.on || !we.tc.dragging || !we.selected) return;
    we.selected.obj.updateMatrixWorld(true);
    refreshSelectionUi(true);
  });

  const dom = ctx.renderer.domElement;
  let down = null;
  dom.addEventListener('pointerdown', (e) => {
    if (!we.on || e.button !== 0) return;
    down = { x: e.clientX, y: e.clientY, onGizmo: we.tc.axis !== null || we.tc.dragging };
  }, { capture: true });
  dom.addEventListener('pointerup', (e) => {
    if (!we.on) return;
    if (!down || down.onGizmo) { down = null; return; }
    const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
    down = null;
    if (moved > (e.pointerType === 'touch' ? 10 : 4)) return;
    select(pickAt(e.clientX, e.clientY));
  });

  const isTyping = (t) => t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);
  addEventListener('keydown', (e) => {
    if (!we.on || isTyping(e.target)) return;
    const k = e.key.toLowerCase();
    if ((e.ctrlKey || e.metaKey) && k === 'z') {
      e.preventDefault();
      if (e.shiftKey) redo(); else undo();
      return;
    }
    if ((e.ctrlKey || e.metaKey) && k === 'y') {
      e.preventDefault();
      redo();
      return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (k === 'g') setTool('translate');
    else if (k === 'r') setTool('rotate');
    else if (k === 'f') focusSelected();
    else if (e.key === 'Escape') select(null);
    else return;
    e.preventDefault();
  });

  refreshToolbar();
}

export const worldEditorDebug = {
  isEditing: isWorldEditing,
  enter: enterWorldEdit,
  exit: exitWorldEdit,
  items: () => we.items.map((it) => ({ id: it.id, label: it.label, cat: it.cat, ...poseOf(it.obj) })),
  selectById: (id) => { const it = we.byId.get(id); select(it || null); return Boolean(it); },
  moveById(id, dx = 0, dy = 0, dz = 0, dRotY = 0) {
    const it = we.byId.get(id);
    if (!it) return false;
    doEdit([it], () => {
      it.obj.position.x += dx;
      it.obj.position.y += dy;
      it.obj.position.z += dz;
      it.obj.rotation.y = degToRad(normDeg(radToDeg(it.obj.rotation.y) + dRotY));
      it.obj.updateMatrixWorld(true);
    });
    return true;
  },
  undo,
  redo,
  revertAll: () => revertItems(changedItems()),
  buildPrompt: buildWorldPrompt,
  changed: () => changedItems().map((it) => ({ id: it.id, ...poseOf(it.obj) })),
};
