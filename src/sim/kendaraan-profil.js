// Profil kendaraan + "kontrak kendaraan": menerjemahkan pose simulasi ke joint aset yang sudah ada.
// Catatan temuan: nama joint belum seragam (T: wheelTravel/articulation, PV: wheelRoll, FT: articulateYaw)
// → penyesuai (adapter) di sini; aset lama tidak diubah.
import * as THREE from 'three';
import bulkTruck from '../assets/kendaraan/bulk-truck/index.js';
import portVehicle from '../assets/kendaraan/port-vehicle/index.js';
import flatbedTruck from '../assets/kendaraan/flatbed-truck/index.js';
import { WHEEL_R as TRUCK_WHEEL_R } from '../assets/kendaraan/bulk-truck/cab.js';
import { applyBoxUV } from '../core/helpers.js';

// 📐 dari TRUCK_SPECS bulk-truck & spesifikasi port-vehicle (x lokal, +X depan)
export const PROFILES = {
  hopper: {
    kind: 'artic',
    label: 'Truk Hopper 40 ft (gandeng)',
    wheelbase: 4.13,        // gandar depan 6,82 → pusat tandem 2,69
    rearX: 2.69,
    kingpinX: 2.75,
    trailerL: 9.91,         // kingpin → pusat tandem trailer (-9,25 / -10,57)
    maxSteer: 35,
    maxArtic: 70,           // batas joint articulation (muka trailer r 1,73 m < dinding kabin 2,80 m dari kingpin, R-COLL-03)
    front: 8.24,
    trailerTail: 11.0,      // kingpin → ekor trailer
    trailerFront: 1.2,      // kingpin → muka depan trailer
    halfW: 1.3,
    vMax: 8.3,              // ❓ 30 km/j jalan lurus internal pelabuhan
    vReverse: 1.4,          // ❓ ±5 km/j saat atret
    aLat: 1.4,              // ❓ batas percepatan samping truk gandeng bermuatan (nyaman, anti-guling)
    acc: 0.75,              // ❓ truk gandeng ±40 t: 0→30 km/j ≈ 11 dtk
    dec: 2.2,               // pengereman normal
    decComfort: 0.9,        // perlambatan halus menjelang tikungan/zona pelan
    wheelR: TRUCK_WHEEL_R,
  },
  tipper: {
    kind: 'rigid',
    label: 'Truk Tipper 6×4',
    wheelbase: 5.16,        // depan 3,05 → pusat tandem -2,11
    rearX: -2.11,
    maxSteer: 35,
    front: 4.55,
    rear: -4.65,
    halfW: 1.3,
    vMax: 8.3,              // ❓ 30 km/j
    vReverse: 1.4,
    aLat: 1.6,
    acc: 0.9,
    dec: 2.4,
    decComfort: 1.0,
    wheelR: TRUCK_WHEEL_R,
  },
  // FT Rigid 6×4 9,5 m (📐 SPECS rigid6x4 flatbed-truck: gandar depan +3,55, tandem -1,55/-2,87, bumper +4,75, dek -4,75)
  //   barang panjang / palet → gudang tembus (👤 §164). Rigid dipilih: ruang belok pintu gudang (semi 16,5 m belum diuji sapuan)
  flatbed: {
    kind: 'rigid',
    label: 'Truk Flatbed 6×4',
    wheelbase: 5.76,
    rearX: -2.21,
    maxSteer: 35,
    front: 4.75,
    rear: -4.75,
    halfW: 1.3,
    vMax: 8.3,              // ❓ 30 km/j
    vReverse: 1.4,
    aLat: 1.6,
    acc: 0.9,
    dec: 2.4,
    decComfort: 1.0,
    wheelR: 0.525,
  },
  pickup: {
    kind: 'rigid',
    label: 'Pikap Patroli 4×4',
    wheelbase: 3.08,
    rearX: -1.46,
    maxSteer: 35,
    front: 2.7,
    rear: -2.6,
    halfW: 1.0,
    vMax: 11.1,             // ❓ 40 km/j patroli
    vReverse: 2.0,
    aLat: 2.6,
    acc: 1.8,
    dec: 3.5,
    decComfort: 1.6,
    wheelR: 0.38,
  },
  suv: {
    kind: 'rigid',
    label: 'SUV Kantor',
    wheelbase: 2.78,
    rearX: -1.34,
    maxSteer: 35,
    front: 2.4,
    rear: -2.35,
    halfW: 0.95,
    vMax: 11.1,             // ❓ 40 km/j
    vReverse: 2.0,
    aLat: 2.6,
    acc: 2.0,
    dec: 3.5,
    decComfort: 1.6,
    wheelR: 0.36,
  },
};

const CAB_COLORS = ['Hijau', 'Putih', 'Merah', 'Biru'];
const TWO_PI = Math.PI * 2;

// Buat kendaraan + holder (holder = posisi & arah dunia; root aset di dalamnya untuk tinggi/angguk ramp)
export function createVehicle(type, rng, { cargoType = 'Gandum', pvPreset = null } = {}) {
  const prof = PROFILES[type];
  let asset;
  if (type === 'hopper' || type === 'tipper') {
    const base = type === 'hopper'
      ? bulkTruck.presets['Hopper Biji Tertutup 40 ft (Putih · Gandum)']
      : bulkTruck.presets['Bak Curah Berterpal 6×4 (Hino/Volvo · Gandum)'];
    asset = bulkTruck.create({
      ...(base || {}),
      cargoType,
      showCargo: true,
      cabColor: CAB_COLORS[Math.floor(rng() * CAB_COLORS.length) % CAB_COLORS.length],
    });
  } else if (type === 'flatbed') {
    asset = flatbedTruck.create({
      ...(flatbedTruck.presets['Rigid 6×4 9,5 m'] || {}),
      cabColor: ['Hijau Hino', 'Putih', 'Biru'][Math.floor(rng() * 3) % 3],
      cargoKind: rng() < 0.5 ? 'karung50kg' : 'jumboBag1t',
    });
  } else {
    asset = portVehicle.create(portVehicle.presets[pvPreset] || {});
  }
  // Kendaraan bergerak tidak menulis ke peta bayangan statis Dunia (bayangan dunia diperbarui manual)
  asset.root.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = false;
    if (o.geometry?.attributes?.position && !o.geometry.attributes.uv) applyBoxUV(o.geometry, 2.0); // pengaman UV WebGPU (= Dunia)
  });
  const holder = new THREE.Group();
  holder.name = `sim:${type}`;
  holder.add(asset.root);
  holder.visible = false;
  return { type, prof, asset, holder };
}

// Terapkan pose ke holder + joint. pose: {x, z, h, steer, artic}; y0 = tinggi dasar jalan; groundAt(wx, wz) = tambahan ramp
export function applyPose(veh, pose, distTravelled, y0, groundAt) {
  const { prof, asset, holder } = veh;
  const fx = Math.cos(pose.h);
  const fz = Math.sin(pose.h);
  // titik acuan (gandar belakang) → titik asal aset
  const ox = pose.x - fx * prof.rearX;
  const oz = pose.z - fz * prof.rearX;
  holder.position.set(ox, y0, oz);
  holder.rotation.set(0, -pose.h, 0);

  if (asset.groundFit && groundAt) {
    const res = asset.groundFit.place(0, (lx) => groundAt(ox + fx * lx, oz + fz * lx));
    asset.root.position.set(0, res.y, 0);
    asset.root.rotation.set(0, 0, res.pitch);
  } else if (groundAt) {
    asset.root.position.set(0, groundAt(ox, oz), 0);
  }

  asset.set('steerAngle', pose.steer);
  if (asset.joints.wheelTravel) {
    const C = TWO_PI * prof.wheelR * 4;
    asset.set('wheelTravel', ((distTravelled % C) + C) % C);
  } else if (asset.joints.wheelRoll) {
    const deg = ((distTravelled / prof.wheelR) * 180) / Math.PI;
    asset.set('wheelRoll', ((deg % 360) + 360) % 360);
  }
  if (prof.kind === 'artic' && asset.joints.articulation) asset.set('articulation', pose.artic);
}

// Kerangka badan untuk deteksi kendaraan di depan: poliline [depan, (kingpin), ekor] di bidang XZ
export function bodyPolyline(veh, pose, out = []) {
  const { prof } = veh;
  const fx = Math.cos(pose.h);
  const fz = Math.sin(pose.h);
  const ox = pose.x - fx * prof.rearX;
  const oz = pose.z - fz * prof.rearX;
  out.length = 0;
  out.push([ox + fx * prof.front, oz + fz * prof.front]);
  if (prof.kind === 'artic') {
    const kx = ox + fx * prof.kingpinX;
    const kz = oz + fz * prof.kingpinX;
    out.push([kx, kz]);
    // arah trailer: rotation.y relatif = artic → h_trailer = h − artic
    const ht = pose.h - (pose.artic * Math.PI) / 180;
    out.push([kx - Math.cos(ht) * prof.trailerTail, kz - Math.sin(ht) * prof.trailerTail]);
  } else {
    out.push([ox + fx * prof.rear, oz + fz * prof.rear]);
  }
  return out;
}
