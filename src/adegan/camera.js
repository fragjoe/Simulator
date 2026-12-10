// Sutradara Kamera deterministik (src/adegan/camera.js) untuk sistem adegan.
// Mendukung bidikan terjadwal: 'cut' (langsung), 'glide' (meluncur halus), dan 'follow' (mengikuti aset/socket).
import * as THREE from 'three';
import { clamp01, smooth } from './timeline.js';

// Sudut pandang cepat bersama seluruh terminal curah kering (selaras spek/dunia-terminal-curah.md 📐).
export const QUICK_VIEWS = [
  { id: 'overview', label: 'Tampak Udara 4 Zona', cam: [165, 95, 135], target: [0, 8, -35] },
  { id: 'berth', label: 'Palka Kapal & Alat Dermaga', cam: [115, 42, 78], target: [20, 12, 4] },
  { id: 'hopper', label: 'Grab & Kolong Eco-Hopper', cam: [114, 24, 16], target: [74, 10, -16] },
  { id: 'weighbridge', label: 'Jembatan Timbang & Truk', cam: [64, 18, -28], target: [20, 6, -56] },
  { id: 'unloader', label: 'Ship Unloader & Conveyor', cam: [54, 28, 34], target: [8, 12, -12] },
  { id: 'shiploader', label: 'Shiploader & Palka Muat', cam: [14, 34, 52], target: [-42, 13, 6] },
  { id: 'silo', label: 'Menara Elevator & Silo (Cutaway)', cam: [34, 36, -52], target: [-8, 16, -98] },
];

export class CameraDirector {
  constructor() {
    this._pos = new THREE.Vector3();
    this._tgt = new THREE.Vector3();
    this._tmpA = new THREE.Vector3();
    this._tmpB = new THREE.Vector3();
    this._tmpTgtA = new THREE.Vector3();
    this._tmpTgtB = new THREE.Vector3();
    this._followRef = new THREE.Vector3();
  }

  _resolvePoint(spec, world, out) {
    if (Array.isArray(spec)) {
      out.set(spec[0], spec[1], spec[2]);
      return out;
    }
    if (spec && typeof spec === 'object' && spec.follow) {
      const { asset, socket, offset = [0, 0, 0] } = spec.follow;
      let got = false;
      if (world && socket && typeof world.getSocketWorldPos === 'function') {
        const res = world.getSocketWorldPos(asset, socket, this._followRef);
        if (res) got = true;
      }
      if (!got && world?.assets?.[asset]?.root) {
        world.assets[asset].root.getWorldPosition(this._followRef);
        got = true;
      }
      if (got) {
        out.copy(this._followRef).add(this._tmpA.set(offset[0], offset[1], offset[2]));
        return out;
      }
      if (spec.fallback) {
        out.set(spec.fallback[0], spec.fallback[1], spec.fallback[2]);
        return out;
      }
    }
    out.set(0, 20, 60);
    return out;
  }

  /**
   * Evaluasi bidikan aktif pada waktu tSec dan terapkan ke camera + OrbitControls.
   * Mengembalikan objek shot aktif atau null bila daftar shot kosong.
   */
  apply(shots, tSec, { camera, controls, world } = {}) {
    if (!shots || !shots.length || !camera) return null;

    let shot = shots[shots.length - 1];
    for (let i = 0; i < shots.length; i++) {
      const s = shots[i];
      if (tSec >= s.start && (tSec < s.end || i === shots.length - 1)) {
        shot = s;
        break;
      }
    }

    const span = Math.max(1e-5, shot.end - shot.start);
    const u = smooth(clamp01((tSec - shot.start) / span));

    const fromCam = shot.fromCam ?? shot.cam;
    const toCam = shot.toCam ?? shot.cam;
    const fromTgt = shot.fromTarget ?? shot.target;
    const toTgt = shot.toTarget ?? shot.target;

    // Resolve kamera (dengan buffer terpisah agar follow offset tidak menimpa)
    const camStart = new THREE.Vector3();
    const camEnd = new THREE.Vector3();
    const tgtStart = new THREE.Vector3();
    const tgtEnd = new THREE.Vector3();

    this._resolvePoint(fromCam, world, camStart);
    this._resolvePoint(toCam, world, camEnd);
    this._resolvePoint(fromTgt, world, tgtStart);
    this._resolvePoint(toTgt, world, tgtEnd);

    if (shot.transition === 'cut' && !shot.toCam && !shot.toTarget) {
      this._pos.copy(camStart);
      this._tgt.copy(tgtStart);
    } else {
      this._pos.lerpVectors(camStart, camEnd, u);
      this._tgt.lerpVectors(tgtStart, tgtEnd, u);
    }

    camera.position.copy(this._pos);
    if (controls) {
      controls.target.copy(this._tgt);
      controls.update();
    } else {
      camera.lookAt(this._tgt);
    }
    return shot;
  }

  /**
   * Pindahkan kamera langsung ke salah satu sudut cepat (QUICK_VIEWS).
   */
  applyQuickView(viewId, { camera, controls } = {}) {
    const v = QUICK_VIEWS.find((q) => q.id === viewId);
    if (!v || !camera) return false;
    camera.position.set(v.cam[0], v.cam[1], v.cam[2]);
    if (controls) {
      controls.target.set(v.target[0], v.target[1], v.target[2]);
      controls.update();
    } else {
      camera.lookAt(v.target[0], v.target[1], v.target[2]);
    }
    return true;
  }
}
