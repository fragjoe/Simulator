import { createWakes, wakeBounds } from './jejak-kapal.js';
import { shoreMap } from './pesisir.js';
// Laut Dunia. Koordinat bidang lokal (x, y, z) menjadi (x, z, -y) setelah diputar.
import { MeshStandardNodeMaterial } from 'three';
import { createSeaGrid } from './kisi-laut.js';
import {
  cameraPosition, cameraViewMatrix, color, cos, float, fwidth, mix, modelPosition, positionLocal,
  positionWorld, sin, smoothstep, uniform, texture as sample, vec2, vec3, vec4,
} from 'three/tsl';

import { makeWeatherMap, skyColor } from './langit.js';
import { ZONES } from './layout.js';
import { createReflection } from './pantulan.js';

// 👤 Nilai awal bersama untuk laut, Client dan Studio.
export const DEFAULT_WAVES_PERCENT = 70;

// ❓ asumsi: amplitudo (m), panjang (m), arah (radian), laju fase (rad/detik).
// ❓ Kolom terakhir = jarak akhir relief (m). Sisakan pantulan saat kisi mulai renggang.
// Dua riak terpendek hanya memecah kilau. Arah dan fase dihitung di koordinat dunia.
const waves = [
  [0.145, 42, -1.24, 1.21, 405], [0.092, 26, -2.1, 1.54, 300],
  [0.064, 18, 0.46, 1.85, 205], [0.085, 9.6, -1.37, 2.53, 102],
  [0.052, 5.3, -0.91, 3.4, 54], [0.032, 3.7, 0.27, 4.08, 45],
  [0.022, 2.1, -1.94, 5.4, 25], [0.012, 1.25, -1.08, 7, 13],
  [0.0035, 0.59, 0.34, 8.1, 0], [0.0012, 0.22, -1.48, 11.3, 0],
].map(([amp, length, angle, speed, range]) => ({
  amp, length, speed, range, kx: Math.cos(angle) * 2 * Math.PI / length, kz: Math.sin(angle) * 2 * Math.PI / length,
}));

export function createWorldSea() {
  const geometry = createSeaGrid();
  const material = new MeshStandardNodeMaterial({ metalness: 0.08 });
  const elapsed = uniform(0);
  const tide = uniform(0);
  const map = makeWeatherMap();
  const shore = shoreMap();
  material.addEventListener("dispose", () => shore.dispose());
  const power = uniform(DEFAULT_WAVES_PERCENT / 100);
  const amplitude = power.mul(2.65);
  const reflection = createReflection(tide);
  // Geser kisi mengikuti kamera. Fase tetap di tempat saat kamera berputar atau maju.
  const offset = vec2(positionLocal.x, positionLocal.y.negate());
  const localXZ = cameraPosition.xz.add(offset);
  const distance = offset.length();
  const p = positionWorld.xz;
  // Kosongkan seluruh area darat agar air tidak menembus pit.
  material.maskNode = p.y.greaterThan(-1).or(p.x.lessThan(ZONES.landMinX)).or(p.x.greaterThan(ZONES.landMaxX));
  const footprint = fwidth(p).length();
  // ❓ asumsi: kolam terlindung lebih tenang daripada laut lepas.
  const strength = z => smoothstep(280, 395, z).mul(0.48).add(0.52);
  // ❓ asumsi: dua skala riak silang dengan fase angin berbeda.
  const a = sample(map, p.mul(0.021).add(vec2(0.009, 0.017).mul(elapsed)));
  const b = sample(map, p.yx.mul(0.069).add(vec2(-0.022, 0.013).mul(elapsed)));
  const ripples = a.gb.add(b.bg.mul(0.65)).sub(0.825);
  let height = float(0);
  let slope = vec2(0);
  let texture = float(0);
  let lost = float(0);
  for (const { amp, length, speed, range, kx, kz } of waves) {
    const k = vec2(kx, kz);
    const phase = point => point.dot(k).sub(elapsed.mul(speed));
    // ❓ Harmonik kedua menajamkan puncak dan melebarkan lembah tanpa menggeser muka rata-rata.
    const steep = length >= 3 && length < 18;
    if (range) {
      const wave = sin(phase(localXZ));
      const profile = steep ? wave.add(wave.mul(wave).sub(0.5).mul(0.32)) : wave;
      height = height.add(profile.mul(amp).mul(smoothstep(range * 0.58, range, distance).oneMinus()));
    }
    // Redam riak yang lebih kecil dari beberapa piksel agar kilau jauh tidak berkedip.
    const visible = smoothstep(length * 0.12, length * 0.45, footprint).oneMinus();
    // ❓ Acak fase kilau halus dengan medan angin agar tidak membentuk garis sejajar.
    const angle = range ? phase(p) : phase(p).add(a.r.mul(6)).add(b.r.mul(9));
    const tilt = steep ? cos(angle).mul(sin(angle).mul(0.64).add(1)) : cos(angle);
    slope = slope.add(k.mul(tilt.mul(amp).mul(visible)));
    lost = lost.add(visible.mul(visible).oneMinus().mul((kx * kx + kz * kz) * amp * amp / 2));
    if (length <= 5.3) texture = texture.add(sin(angle).mul(visible));
  }
  const wakes = createWakes(map, elapsed, power, tide, waves);
  const bounds = wakeBounds;
  const wakeCoords = point => point.sub(vec2(bounds.x, bounds.z)).div(vec2(bounds.width, bounds.depth));
  const swell = height.mul(strength(localXZ.y)).mul(amplitude);
  // ❓ Kanal hijau menyimpan dua lengan V dan gelombang pantul yang tertinggal di air.
  // Peta tidak dipengaruhi pengaturan ombak angin. Kapal tetap membelah laut yang tenang.
  const trailHeight = 0.48;
  const track = wakeCoords(localXZ);
  const trail = sample(wakes.map, track).level(0);
  // ❓ Kurangi rata-rata sekitar puncak agar ada lembah di antara lengan V.
  const delta = vec2(2.25 / bounds.width, 2.25 / bounds.depth);
  const nearby = sample(wakes.map, track.add(delta)).level(0).g
    .add(sample(wakes.map, track.sub(delta)).level(0).g)
    .add(sample(wakes.map, track.add(vec2(delta.x,delta.y.negate()))).level(0).g)
    .add(sample(wakes.map, track.add(vec2(delta.x.negate(),delta.y))).level(0).g).mul(0.25);
  const ridges = trail.g.sub(nearby.mul(0.43)).mul(trailHeight);
  // ❓ Dua arus silang di area pusaran saja, termasuk saat ombak angin nol.
  const boil = sin(localXZ.x.mul(1.34).add(localXZ.y.mul(0.93)).sub(elapsed.mul(3.65)))
    .add(cos(localXZ.y.mul(1.75).sub(localXZ.x.mul(0.56)).add(elapsed.mul(4.8))));
  const turbulence = trail.b.mul(boil.mul(0.15).add(0.09));
  const lift = wakes.bowLift(vec3(localXZ.x, swell.add(tide), localXZ.y));
  const shipWave = lift.add(ridges).mul(smoothstep(78, 182, distance).oneMinus())
    .add(turbulence.mul(smoothstep(28, 74, distance).oneMinus()));
  const local = localXZ.sub(modelPosition.xz);
  material.positionNode = vec3(local.x, local.y.negate(), swell.add(shipWave));
  const contact = wakes.contact;
  const wakeUV = wakeCoords(p);
  const disturbed = wakeUV.add(ripples.mul(vec2(0.0036,0.0018)));
  const wake = sample(wakes.map, disturbed);
  // 📐 Selisih ketinggian jejak sepanjang satu piksel peta, dalam meter dunia.
  const texel = vec2(1 / wakes.map.image.width, 1 / wakes.map.image.height);
  const nextX = sample(wakes.map, disturbed.add(vec2(texel.x,0))).g;
  const nextZ = sample(wakes.map, disturbed.add(vec2(0,texel.y))).g;
  const wakeTilt = vec2(nextX,nextZ).sub(wake.g).mul(trailHeight)
    .div(texel.mul(vec2(bounds.width,bounds.depth)));
  const wash=wake.g.mul(0.55).add(wake.b.mul(0.45));
  // ❓ Batasi kemiringan kilau saat angin kencang. Riak halus mereda saat angin mati.
  const breeze = power.mul(2.65).min(1);
  const gradient = slope.mul(strength(p.y)).mul(amplitude.min(1.85))
    .add(wakeTilt).add(ripples.mul(0.29).mul(breeze))
    .add(ripples.mul(wash.add(contact.x.mul(0.62))).mul(1.35));
  const normal = vec3(gradient.x.negate(), 1, gradient.y.negate()).normalize();
  material.normalNode = cameraViewMatrix.mul(vec4(normal, 0)).xyz.normalize();

  const crest = positionWorld.y.sub(tide);
  const profile = sample(shore, vec2(p.x.add(2048.5).div(4096),0.5));
  const coastZ = profile.r.mul(65280).add(profile.g.mul(255)).div(100).sub(100);
  const shoreDistance = p.y.sub(coastZ).add(tide.mul(4));
  const fringe = smoothstep(0.4, 6.5, shoreDistance.add(b.r.mul(3)).abs()).oneMinus();
  const coastFoam = fringe.mul(smoothstep(-0.9, 2.3, texture.add(crest.mul(7)).add(b.r.sub(0.5).mul(5))))
    .mul(power.mul(1.5).add(0.25).min(1));
  const bubbles=smoothstep(-1.8,1.8,texture.add(b.r.sub(0.5).mul(6)));
  // ❓ Buih terputus, pekat di puncak ombak dan larut menjadi butiran halus.
  const flecks=sample(wakes.dots,contact.zw.mul(vec2(0.3,0.5)).add(ripples.mul(0.048)).add(elapsed.mul(0.033))).r;
  const grain=mix(flecks,float(0.5),smoothstep(0.035,0.27,footprint));
  const pulse=crest.mul(2.3).add(b.r.sub(0.5).mul(1.12)).add(grain.sub(0.5).mul(1.35));
  const froth=contact.x.mul(pulse.add(0.72).max(0)).clamp();
  const hullFoam=smoothstep(0.08,0.94,froth).mul(0.9).add(contact.x.mul(0.14)).clamp();
  // ❓ Rongga dan gerombol buih pecah pada puncak. Hindari memutihkan seluruh palung.
  const grains = sample(wakes.dots,p.mul(0.24).add(ripples.mul(0.064))
    .add(vec2(0.081,-0.053).mul(elapsed))).r;
  const breakup = bubbles.mul(0.55).add(grains.mul(0.85)).add(crest.mul(0.7));
  const churn = wake.b.mul(0.91).add(wake.r.mul(0.56));
  const caps = wake.g.mul(0.85).add(wake.r.mul(0.32));
  const lowAngle = cameraPosition.y.sub(positionWorld.y).abs()
    .div(cameraPosition.sub(positionWorld).length().max(0.1));
  const grazing = smoothstep(0.05,0.4,lowAngle).oneMinus();
  // ❓ Pada sudut rendah puncak saling menutupi. Pertahankan kontras buih yang tersisa.
  const scattered = breakup.add(a.r.sub(0.5).mul(0.72)).add(0.08).add(grazing.mul(0.32));
  const trailFoam = smoothstep(0.08,mix(float(1.17),float(0.81),grazing),churn.max(caps).mul(scattered))
    .mul(grazing.mul(0.27).add(0.73));
  const foam = hullFoam.max(coastFoam).max(trailFoam);
  const view = cameraPosition.sub(positionWorld).normalize();
  const glancing = normal.dot(view).clamp(0, 1).oneMinus().pow(3);
  const tint = gradient.y.mul(1.5).add(crest.mul(0.85)).add(a.r.mul(0.42)).add(0.17).clamp();
  const deep = smoothstep(180, 970, p.y);
  const shallow = smoothstep(1, 58, shoreDistance).oneMinus().mul(smoothstep(225, 315, p.x.sub(27.5).abs()));
  const lagoon = mix(color(0x074358), color(0x259c9f), tint);
  const water = mix(lagoon.mul(deep.mul(0.42).oneMinus()), color(0x339c89), shallow.mul(0.74)).mul(contact.y.mul(0.38).oneMinus());
  const reflected = normal.mul(normal.dot(view).mul(2)).sub(view);
  const sky = skyColor(reflected, map, elapsed, false);
  const clip = reflection.projection.mul(vec4(p.x, tide, p.y, 1));
  const uv = clip.xy.div(clip.w.max(0.001)).mul(0.5).add(0.5).add(gradient.mul(vec2(0.052, 0.12)));
  const border = uv.min(uv.oneMinus());
  const valid = smoothstep(0, 0.04, border.x.min(border.y)).mul(clip.w.greaterThan(0).select(1, 0));
  const image = sample(reflection.target.texture, vec2(uv.x, uv.y.oneMinus()));
  const coverage = valid.mul(image.a).mul(reflection.amount).mul(foam.oneMinus());
  // Buih menyebarkan cahaya. Jangan biarkan pantulan langit menutupi jejak pada sudut rendah.
  const shine = glancing.mul(0.58).add(0.095).mul(foam.oneMinus());
  material.colorNode = mix(mix(water, color(0xe2f5ed), foam), image.rgb, coverage).mul(shine.mul(0.72).oneMinus());
  material.emissiveNode = sky.mul(shine).mul(coverage.oneMinus())
    .add(color(0xe5faff).mul(trailFoam.max(hullFoam).mul(grazing.mul(0.21).add(0.30))));
  // Riak yang terlalu kecil untuk terlihat dari jauh diubah menjadi kasar permukaan (0 = mati, dipakai Client).
  // ❓ asumsi: 0.012 mewakili riak tekstur yang ikut hilang dari jauh.
  const calm = uniform(0);
  const spread = lost.mul(strength(p.y)).mul(power.mul(1.7).add(0.35).pow(2)).add(smoothstep(0.6, 9, footprint).mul(0.012)).mul(calm);
  const smooth = float(0.19 ** 4).add(spread).pow(0.25).min(0.56);
  material.roughnessNode = mix(smooth, float(0.56), foam);
  return { calm, wakes, geometry, material, elapsed, tide, power, map, reflection };
}
