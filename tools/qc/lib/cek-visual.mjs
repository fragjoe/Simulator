// Modul QC Visual Multi-Sudut & Zoom (opt-in / hanya saat user meminta atau menyetujui penawaran).
// Membuka Viewer 3D asli di tab latar belakang browser Orca, memotret 6 sudut + close-up ke out/qc/visual/<kode>/
// agar agen dapat memeriksa bentuk, sambungan, dan proporsi secara visual lewat gambar.
import fs from 'node:fs';
import path from 'node:path';
import { launchOrcaBrowser } from './orca-browser.mjs';

const ROOT = process.cwd();

export async function runVisualQc(codeArg, focusParts = [], { port = 5173 } = {}) {
  if (!codeArg) {
    console.error('Pemakaian: node tools/qc/qc.mjs visual <kodeAset> [namaPart...]   contoh: node tools/qc/qc.mjs visual WL liftBaseClevis cabMirrorArm');
    return false;
  }
  const want = codeArg.toUpperCase();
  const browser = await launchOrcaBrowser({ port });
  const errors = [];

  try {
    const page = await browser.newPage({ url: `${browser.baseUrl}/studio/index.html` });
    page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(`console.error: ${m.text()}`); });

    const end = Date.now() + 35000;
    let ready = false;
    while (Date.now() < end) {
      try {
        if (await page.evaluate(() => Boolean(window.__viewer && (window.__viewer.actives.length > 0 || window.__viewer.world)))) {
          ready = true;
          break;
        }
      } catch {}
      await page.waitForTimeout(200);
    }
    if (!ready) throw new Error('Viewer gagal inisialisasi untuk QC visual.');

    // Cari modul & ID aset dari REGISTRY viewer.js
    const viewerSrc = fs.readFileSync(path.join(ROOT, 'src/viewer/viewer.js'), 'utf8');
    const modPaths = [...viewerSrc.matchAll(/^import \w+ from '\.\.\/(assets\/[^']+)';/gm)].map((m) => m[1]);

    // Temukan ID aset dari kode di REGISTRY, muat aset, sembunyikan UI agar kanvas bersih, lalu hitung 6 sudut + close-up part
    const setup = await page.evaluate(async (code, paths, wantParts) => {
      const THREE = await import('three');
      const v = window.__viewer;
      let def = null;
      for (const rel of paths) {
        const d = (await import(`/src/${rel}`)).default;
        if (String(d.code || '').toUpperCase() === code || String(d.id || '').toUpperCase() === code) {
          def = d;
          break;
        }
      }
      if (!def) return null;
      v.show(def.id);
      for (const sel of ['#list', '#listToggle', '.lil-gui', '#views', '#info', '#pick', '#compass', '#animBar']) {
        const el = document.querySelector(sel);
        if (el) el.style.visibility = 'hidden';
      }
      const root = v.actives[0].asset.root;
      root.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(root, true);
      const c = box.getCenter(new THREE.Vector3());
      const s = box.getSize(new THREE.Vector3());
      const r = Math.max(s.x, s.y, s.z) * 0.55;
      const d = Math.max(2.5, r * 2.2);
      const shots = [
        { file: '01-34-depan.png', label: 'Serong ¾ depan', cam: [c.x + d * 0.78, c.y + d * 0.36, c.z + d * 0.76], target: [c.x, c.y, c.z] },
        { file: '02-samping-kanan.png', label: 'Samping penuh (+Z)', cam: [c.x, c.y + s.y * 0.08, c.z + d * 1.15], target: [c.x, c.y, c.z] },
        { file: '03-samping-kiri.png', label: 'Samping penuh (-Z)', cam: [c.x, c.y + s.y * 0.08, c.z - d * 1.15], target: [c.x, c.y, c.z] },
        { file: '04-34-belakang.png', label: 'Serong ¾ belakang', cam: [c.x - d * 0.78, c.y + d * 0.38, c.z + d * 0.72], target: [c.x, c.y, c.z] },
        { file: '05-zoom-atas-kabin.png', label: 'Zoom dekat area atas/kabin/kap', cam: [c.x - s.x * 0.12 + d * 0.36, box.max.y + s.y * 0.08, c.z + d * 0.44], target: [c.x - s.x * 0.10, box.min.y + s.y * 0.68, c.z] },
        { file: '06-zoom-bawah-roda.png', label: 'Zoom dekat area bawah/roda/penopang', cam: [c.x + d * 0.28, box.min.y + s.y * 0.34, c.z + d * 0.52], target: [c.x, box.min.y + s.y * 0.28, c.z] },
      ];

      // Tambahan zoom khusus per nama part (membidik sisi +Z part agar detail kecil terlihat besar)
      const tv = new THREE.Vector3();
      const missingParts = [];
      for (let pi = 0; pi < wantParts.length; pi++) {
        const pn = wantParts[pi].replace(/^[^:]+:/, '').replace(/#.*$/, '').replace(/@.*$/, '');
        const pBox = new THREE.Box3();
        const pBoxPlusZ = new THREE.Box3();
        root.traverse((o) => {
          if (!o.isMesh || !o.geometry) return;
          const pos = o.geometry.attributes.position;
          const idx = o.geometry.index;
          const mps = o.userData?.mergedParts;
          if (mps?.length) {
            for (const mp of mps) {
              if (mp.name.toLowerCase() !== pn.toLowerCase()) continue;
              for (let t = mp.startFace; t < mp.endFace; t++) {
                for (let k = 0; k < 3; k++) {
                  const vi = idx ? idx.getX(t * 3 + k) : t * 3 + k;
                  tv.fromBufferAttribute(pos, vi).applyMatrix4(o.matrixWorld);
                  pBox.expandByPoint(tv);
                  if (tv.z >= -0.02) pBoxPlusZ.expandByPoint(tv);
                }
              }
            }
          } else if ((o.name || '').toLowerCase() === pn.toLowerCase()) {
            const b = new THREE.Box3().setFromObject(o, true);
            pBox.union(b);
            if (b.max.z >= -0.02) pBoxPlusZ.union(b);
          }
        });
        const useBox = !pBoxPlusZ.isEmpty() ? pBoxPlusZ : pBox;
        if (useBox.isEmpty()) { missingParts.push(pn); continue; }
        const pc = useBox.getCenter(new THREE.Vector3());
        const ps = useBox.getSize(new THREE.Vector3());
        const pd = Math.max(0.85, Math.max(ps.x, ps.y, ps.z) * 2.8);
        const sideSign = pc.z < -0.05 ? -1 : 1;
        const idxStr = String(shots.length + 1).padStart(2, '0');
        shots.push({
          file: `${idxStr}-focus-${pn}.png`,
          label: `Zoom part ${pn}`,
          cam: [pc.x + pd * 0.65, pc.y + pd * 0.32, pc.z + sideSign * pd * 0.92],
          target: [pc.x, pc.y, pc.z],
        });
      }
      return { code: def.code, id: def.id, label: def.label, shots, missingParts };
    }, want, modPaths, focusParts);

    if (!setup) {
      console.error(`Aset '${want}' tidak ditemukan di REGISTRY.`);
      return false;
    }

    const outDir = path.join(ROOT, 'out', 'qc', 'visual', setup.code.toLowerCase());
    fs.mkdirSync(outDir, { recursive: true });
    console.log(`=== QC VISUAL MULTI-SUDUT & ZOOM: ${setup.code} (${setup.label}) ===`);

    for (const sh of setup.shots) {
      await page.evaluate((cam, target) => {
        window.__viewer.pose(0, cam, target);
      }, sh.cam, sh.target);
      await page.waitForTimeout(220);
      const dest = path.join(outDir, sh.file);
      await page.screenshot(dest);
      console.log(`  [OK] ${sh.label.padEnd(36)} -> out/qc/visual/${setup.code.toLowerCase()}/${sh.file}`);
    }

    console.log(`\nSelesai: ${setup.shots.length} sudut tersimpan di out/qc/visual/${setup.code.toLowerCase()}/ (error JS: ${errors.length}).`);
    if (errors.length) for (const e of errors) console.log(`  [FAIL] ${e}`);
    return errors.length === 0;
  } finally {
    await browser.close();
  }
}
