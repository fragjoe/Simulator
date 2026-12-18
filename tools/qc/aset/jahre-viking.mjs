// QC khusus REF-042 dengan geometri per bagian agar pengukuran bebas dari kotak hasil merge.
import { launchOrcaBrowser } from '../lib/orca-browser.mjs';

const browser = await launchOrcaBrowser();
try {
  const page = await browser.newPage();
  const report = await page.evaluate(async () => {
    const THREE = await import('three');
    const { mergeSettings } = await import('/src/core/helpers.js');
    const def = (await import('/src/assets/kapal/jahre-viking/index.js')).default;
    mergeSettings.enabled = false;
    const ship = def.create({ showSea: false });
    const { root } = ship;
    root.updateMatrixWorld(true);
    const failures = [];
    function check(name, value, expected, tolerance = 0.002) {
      if (!Number.isFinite(value) || Math.abs(value - expected) > tolerance)
        failures.push({ name, value, expected });
    }
    const bounds = (obj) => new THREE.Box3().setFromObject(obj, true);
    const size = bounds(root).getSize(new THREE.Vector3());
    const part = (name) => root.getObjectByName(name);
    check('LOA', size.x, 458.45, 0.002);
    check('Lebar', size.z, 68.8, 0.1);
    check('Tinggi', size.y, 75);
    check('Sarat', bounds(root).min.y, -24.611);
    for (const [name, side] of [
      ['portCargoManifold', -1],
      ['starboardCargoManifold', 1],
    ]) {
      const p = ship.sockets[name].getWorldPosition(new THREE.Vector3());
      check(name + ' dari haluan', 229.225 - p.x, 227.55);
      check(name + ' dari lunas', p.y + 24.611, 31.5);
      check(name + ' dari tepi', 34.4 - side * p.z, 4.6);
    }
    const prop = part('propeller');
    const center = prop.getWorldPosition(new THREE.Vector3());
    const nozzle = part('propellerNozzle');
    const nozzleBounds = bounds(nozzle);
    function radialRange(obj) {
      const positions = obj.geometry.attributes.position;
      const v = new THREE.Vector3();
      let min = Infinity,
        max = 0;
      for (let i = 0; i < positions.count; i++) {
        v.fromBufferAttribute(positions, i).applyMatrix4(obj.matrixWorld).sub(center);
        const r = Math.hypot(v.y, v.z);
        min = Math.min(min, r);
        max = Math.max(max, r);
      }
      return { min, max };
    }
    const blades = root.getObjectsByProperty('name', 'blade');
    check('Jumlah daun', blades.length, 5);
    const radius = Math.max(...blades.map((blade) => radialRange(blade).max));
    check('Diameter', 2 * radius, 9);
    check('Ujung daun dari lunas', center.y + radius - bounds(part('hullBottom')).min.y, 12.529);
    const gap = radialRange(nozzle).min * Math.cos(Math.PI / 96) - radius;
    if (gap <= 0) failures.push('Daun menyentuh nozel');
    let rudderGap = Infinity;
    for (let angle = -32; angle <= 32; angle++) {
      ship.set('rudderAngle', angle);
      rudderGap = Math.min(rudderGap, nozzleBounds.min.x - bounds(part('rudder')).max.x);
    }
    if (rudderGap <= 0) failures.push('Kemudi menyentuh nozel');
    // Setiap ruas kulit dan penutup harus berpasangan dengan arah berlawanan.
    const edges = new Map();
    for (const name of ['mainDeck', 'hullBottom', 'hullTopsides']) {
      const geo = part(name).geometry;
      const p = geo.attributes.position;
      const keys = Array.from({ length: p.count }, (_, i) => [p.getX(i), p.getY(i), p.getZ(i)].join(','));
      const idx = geo.index.array;
      for (let i = 0; i < idx.length; i += 3) {
        for (let j = 0; j < 3; j++) {
          const a = keys[idx[i + j]],
            b = keys[idx[i + ((j + 1) % 3)]];
          const key = a < b ? a + '|' + b : b + '|' + a;
          edges.set(key, (edges.get(key) ?? 0) + (a < b ? 1 : -1));
        }
      }
    }
    check('Tepi terbuka', Array.from(edges.values()).filter((v) => v !== 0).length, 0);
    // Uji jarak bebas radar, kait dan sambungan kabel pada kedua sisi.
    const mast = bounds(part('navigationMast'));
    for (let angle = 0; angle < 360; angle += 2) {
      ship.set('radarSpin', angle);
      if (bounds(part('radarScanner')).intersectsBox(mast)) failures.push('Radar mengenai tiang di ' + angle);
    }
    const world = (obj) => obj.getWorldPosition(new THREE.Vector3());
    for (const side of ['port', 'starboard']) {
      const sign = side === 'port' ? -1 : 1;
      const hook = part(side + 'Hook');
      const arm = part(side + 'Derrick');
      const rest = root.getObjectsByProperty('name', 'boomRest').find((obj) => sign * obj.position.z > 0);
      for (let angle = 0; angle <= 54; angle++) {
        ship.set(side + 'Luff', angle);
        for (const hoist of [0, 50, 100]) {
          ship.set(side + 'Hoist', hoist);
          root.updateMatrixWorld(true);
          const tip = world(arm.getObjectByName('tipSheave'));
          const end = world(hook);
          check('Panjang lengan', tip.distanceTo(world(arm)), 22);
          check('Kait tegak', Math.hypot(tip.x - end.x, tip.z - end.z), 0);
          const line = part(side + 'HookCable');
          const h = line.geometry.boundingBox.max.y;
          check('Sambungan kait', line.localToWorld(new THREE.Vector3(0, h, 0)).distanceTo(end), 0);
          check('Sambungan ujung', line.localToWorld(new THREE.Vector3(0, -h, 0)).distanceTo(tip), 0);
          if (bounds(hook).intersectsBox(bounds(rest))) failures.push({ side, angle, hoist });
        }
      }
      const anchor = part(side + 'Anchor');
      const start = world(anchor).y;
      for (let drop = 0; drop <= 16; drop++) {
        ship.set(side + 'AnchorDrop', drop);
        check('Turun jangkar', start - world(anchor).y, drop);
        const b = bounds(anchor);
        const ray = new THREE.Raycaster(new THREE.Vector3(), new THREE.Vector3(0, 0, -sign));
        for (let y = b.min.y; y < b.max.y; y += 0.25) {
          ray.ray.origin.set(b.min.x, y, sign * 40);
          const hit = ray.intersectObjects([part('hullBottom'), part('hullTopsides')])[0];
          if (hit && Math.abs(hit.point.z) >= Math.min(Math.abs(b.min.z), Math.abs(b.max.z)))
            failures.push({ side, drop, y });
        }
      }
    }
    ship.dispose();
    const loaded = def.create({ showSea: true, initialLoad: 50 });
    const water = loaded.root.getObjectByName('seaWater');
    const hull = loaded.root.getObjectByName('hullBottom');
    const drafts = [];
    for (const percent of [0, 25, 50, 75, 100]) {
      loaded.set('cargoLevel', percent);
      let draft;
      for (const tide of [-1.2, 0, 1.2]) {
        loaded.set('tide', tide);
        loaded.root.updateMatrixWorld(true);
        check('Pasang', world(water).y, tide);
        const measured = world(water).y - bounds(hull).min.y;
        if (tide === 0 && (percent === 0 || percent === 100)) {
          const pos = water.geometry.attributes.position;
          const parallel = [];
          for (let i = 0; i < pos.count; i++) {
            if (Math.abs(Math.abs(pos.getY(i)) - 34.4) < 0.0001) parallel.push(pos.getX(i));
          }
          check('Sisi sejajar di garis air', Math.max(...parallel) - Math.min(...parallel), percent ? 280 : 261);
        }
        draft ??= measured;
        check('Sarat tetap saat pasang', measured, draft);
        check('Manifold ikut lambung', world(loaded.sockets.portCargoManifold).y - tide + draft, 31.5);
        const ray = new THREE.Raycaster(new THREE.Vector3(), new THREE.Vector3(0, -1, 0));
        for (const x of [-170, 0, 175, 210]) {
          for (const sign of [-1, 1]) {
            const probe = new THREE.Raycaster(
              new THREE.Vector3(x, tide - 0.001, sign * 50),
              new THREE.Vector3(0, 0, -sign),
            );
            const edge = probe.intersectObject(hull)[0]?.point.z;
            for (const delta of [-0.03, 0.03]) {
              ray.ray.origin.set(x, 100, edge + sign * delta);
              check('Tepi bidang air', Number(ray.intersectObject(water).length > 0), Number(delta > 0));
            }
          }
        }
      }
      if (draft <= drafts.at(-1)) failures.push('Sarat tidak bertambah');
      drafts.push(draft);
    }
    check('Ballast asumsi', drafts[0], 12.8);
    check('Sarat penuh', drafts.at(-1), 24.611);
    loaded.resetPose();
    loaded.onReset();
    check('Reset muatan', loaded.get('cargoLevel'), 50);
    for (const side of ['port', 'starboard']) loaded.set(side + 'AnchorDrop', 16);
    let triangles = 0;
    loaded.root.traverse((obj) => {
      if (obj.isMesh)
        triangles +=
          ((obj.geometry.index?.count ?? obj.geometry.attributes.position.count) / 3) *
          (obj.isInstancedMesh ? obj.count : 1);
    });
    if (triangles > 220000) failures.push({ triangles });
    loaded.dispose();
    return { failures, size: size.toArray(), gap, rudderGap, drafts, triangles };
  });
  console.log(report);
  if (report.failures.length) process.exitCode = 1;
} finally {
  await browser.close();
}
