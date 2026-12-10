// Inti Pelabuhan (Lapis 1): menjejerkan satu atau lebih blok terminal sepanjang z = 0, y = +3,50 m
// dan mengekspos antarmuka World terpadu untuk src/adegan/ & src/viewer/.
import * as THREE from 'three';
import { createSeaWorld } from './sea-world.js';
import { createWorldLighting } from './lighting.js';

export const PORT_DATUM = {
  SEABED_Y: -17.0, // ❓ aman untuk Panamax penuh (14,5 m) + surut (-1,2 m)
  MSL_Y: 0.0,      // 📐 muka air laut rata-rata
  APRON_Y: 3.5,    // 📐 lantai apron dermaga (D.top)
  RAIL_TOP_Y: 3.6, // 📐 puncak rel dermaga (D.seaRail.y)
};

/**
 * Rakit satu pelabuhan utuh dari daftar blok terminal.
 * Tiap terminal menyediakan:
 *   { id, root, assets, ports: { quayWest, quayEast, roadWest, roadEast },
 *     cutouts, getGroundY(x, z), set?, update?, setWeather?, dispose? }
 *
 * @param {object} opts
 * @param {Array<object>} opts.terminals daftar blok terminal (sudah dibuat)
 * @param {number} [opts.seaRadius=1200]
 * @param {number} [opts.seabed=-17]
 */
export function composePort({
  terminals = [],
  seaRadius = 1200,
  seabed = PORT_DATUM.SEABED_Y,
} = {}) {
  const root = new THREE.Group();
  root.name = 'portWorldRoot';

  const assets = {};
  const sockets = {};
  const allCutouts = [];
  const lighting = createWorldLighting();

  // Pasang setiap blok terminal (urutan barat ke timur bila offsetX disediakan)
  for (const term of terminals) {
    if (!term || !term.root) continue;
    root.add(term.root);

    if (term.assets) {
      for (const [key, asset] of Object.entries(term.assets)) {
        assets[key] = asset;
        if (asset?.sockets) {
          for (const [sName, sObj] of Object.entries(asset.sockets)) {
            sockets[`${key}.${sName}`] = sObj;
          }
        }
      }
    }

    if (Array.isArray(term.cutouts)) {
      for (const c of term.cutouts) allCutouts.push(c);
    }

    if (Array.isArray(term.wetMaterials)) {
      for (const m of term.wetMaterials) lighting.registerWetMaterial(m);
    }
  }

  // 1 laut tunggal bersama untuk seluruh pelabuhan
  const sea = createSeaWorld({ radius: seaRadius, seabed, cutoutHoles: allCutouts });
  root.add(sea.group);

  // Perbarui matriks dunia awal agar getSocketWorldPos akurat sejak frame 0
  root.updateMatrixWorld(true);

  let currentTide = 0;

  function setTide(v) {
    currentTide = THREE.MathUtils.clamp(v, -1.2, 1.2);
    sea.setTide(currentTide);
    for (const term of terminals) {
      if (typeof term.setTide === 'function') term.setTide(currentTide);
    }
  }

  function set(assetKey, jointName, value) {
    if (assetKey === 'sea' && jointName === 'tide') {
      setTide(value);
      return;
    }
    for (const term of terminals) {
      if (typeof term.set === 'function' && term.assets && assetKey in term.assets) {
        term.set(assetKey, jointName, value);
        return;
      }
    }
    const a = assets[assetKey];
    if (a && typeof a.set === 'function') a.set(jointName, value);
  }

  function get(assetKey, jointName) {
    if (assetKey === 'sea' && jointName === 'tide') return currentTide;
    const a = assets[assetKey];
    return a && typeof a.get === 'function' ? a.get(jointName) : undefined;
  }

  function getSocketWorldPos(assetKey, socketName, target = new THREE.Vector3()) {
    const a = assets[assetKey];
    const s = a?.sockets?.[socketName];
    if (!s) return target.set(0, PORT_DATUM.APRON_Y, 0);
    s.updateWorldMatrix(true, false);
    return s.getWorldPosition(target);
  }

  function getGroundY(x, z) {
    for (const term of terminals) {
      if (typeof term.getGroundY === 'function') {
        const y = term.getGroundY(x, z);
        if (typeof y === 'number' && !Number.isNaN(y)) return y;
      }
    }
    return PORT_DATUM.APRON_Y;
  }

  function setWeather(state = {}) {
    sea.setWeather(state);
    lighting.setWeather(state);
    for (const term of terminals) {
      if (typeof term.setWeather === 'function') term.setWeather(state);
    }
  }

  function update(tSec = 0, dtFixed = 1 / 30) {
    sea.update(tSec);
    for (const term of terminals) {
      if (typeof term.update === 'function') term.update(tSec, dtFixed);
    }
  }

  function dispose() {
    lighting.restoreScene();
    sea.dispose();
    for (const term of terminals) {
      if (typeof term.dispose === 'function') term.dispose();
    }
  }

  return {
    root,
    assets,
    sockets,
    terminals,
    sea,
    lighting,
    datum: PORT_DATUM,
    setTide,
    set,
    get,
    getSocketWorldPos,
    getGroundY,
    setWeather,
    update,
    dispose,
  };
}
