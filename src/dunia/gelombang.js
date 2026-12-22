import { createWakes, wakeBounds } from './jejak-kapal.js';
import { shoreMap } from './pesisir.js';
// Laut Dunia. Koordinat bidang lokal (x, y, z) menjadi (x, z, -y) setelah diputar.
import { MeshStandardNodeMaterial, PlaneGeometry } from 'three';
import {
  cameraPosition, cameraViewMatrix, color, cos, float, fwidth, mix, positionLocal,
  positionWorld, sin, smoothstep, uniform, texture as sample, vec2, vec3, vec4,
} from 'three/tsl';

import { makeWeatherMap, skyColor } from './langit.js';
import { ZONES } from './layout.js';
import { createReflection } from './pantulan.js';

// ❓ asumsi: amplitudo (m), panjang (m), arah (radian), laju fase (rad/detik).
// Gelombang panjang mengubah bentuk air. Riak pendek cukup mengubah pantulan.
const waves = [
  [0.115, 42, -1.24, 1.21], [0.065, 26, -2.1, 1.54], [0.04, 18, 0.46, 1.85],
  [0.026, 5.3, -0.91, 3.4], [0.014, 2.1, -1.94, 5.4],
  [0.005, 0.59, 0.34, 8.1], [0.002, 0.22, -1.48, 11.3],
].map(([amp, length, angle, speed]) => ({
  amp, length, speed, kx: Math.cos(angle) * 2 * Math.PI / length, kz: Math.sin(angle) * 2 * Math.PI / length,
}));

export function createWorldSea() {
  // ❓ asumsi: jarak titik 4 m, cukup untuk gelombang terpendek 18 m.
  const geometry = new PlaneGeometry(1800, 1440, 450, 360);
  // ❓ asumsi: sisakan kisi rapat di sisi terminal, rentangkan tepi jauh melewati kabut.
  const pos = geometry.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    if (Math.abs(pos.getX(i)) === 900) pos.setX(i, Math.sign(pos.getX(i)) * 5200);
    const y = pos.getY(i);
    pos.setY(i, Math.abs(y) === 720 ? Math.sign(y) * 5200 : y + 120);
  }
  const material = new MeshStandardNodeMaterial({ metalness: 0.08 });
  const elapsed = uniform(0);
  const tide = uniform(0);
  const map = makeWeatherMap();
  const shore = shoreMap();
  material.addEventListener("dispose", () => shore.dispose());
  const power = uniform(0.38);
  const amplitude = power.mul(2.65);
  const reflection = createReflection(tide);
  const localXZ = vec2(positionLocal.x.add(20), positionLocal.y.negate().add(599));
  const p = positionWorld.xz;
  // Kosongkan seluruh area darat agar air tidak menembus pit.
  material.maskNode = p.y.greaterThan(-1).or(p.x.lessThan(ZONES.landMinX)).or(p.x.greaterThan(ZONES.landMaxX));
  const footprint = fwidth(p).length();
  // ❓ asumsi: kolam terlindung lebih tenang daripada laut lepas.
  const strength = z => smoothstep(280, 395, z).mul(0.48).add(0.52);
  let height = float(0);
  let slope = vec2(0);
  let texture = float(0);
  let lost = float(0);
  for (const { amp, length, speed, kx, kz } of waves) {
    const k = vec2(kx, kz);
    const phase = point => point.dot(k).sub(elapsed.mul(speed));
    if (length >= 18) height = height.add(sin(phase(localXZ)).mul(amp));
    // Redam riak yang lebih kecil dari beberapa piksel agar kilau jauh tidak berkedip.
    const visible = smoothstep(length * 0.12, length * 0.45, footprint).oneMinus();
    const angle = phase(p);
    slope = slope.add(k.mul(cos(angle).mul(amp).mul(visible)));
    lost = lost.add(visible.mul(visible).oneMinus().mul((kx * kx + kz * kz) * amp * amp / 2));
    if (length < 18) texture = texture.add(sin(angle).mul(visible));
  }
  material.positionNode = positionLocal.add(vec3(0, 0, height.mul(strength(localXZ.y)).mul(amplitude)));
  // ❓ asumsi: dua skala riak silang dengan fase angin berbeda.
  const a = sample(map, p.mul(0.021).add(vec2(0.009, 0.017).mul(elapsed)));
  const b = sample(map, p.yx.mul(0.069).add(vec2(-0.022, 0.013).mul(elapsed)));
  const ripples = a.gb.add(b.bg.mul(0.65)).sub(0.825);
  const wakes=createWakes(map,elapsed,power,tide);
  const contact=wakes.contact;
  const bounds=wakeBounds;
  const wakeUV=p.sub(vec2(bounds.x,bounds.z)).div(vec2(bounds.width,bounds.depth));
  const wake=sample(wakes.map,wakeUV.add(ripples.mul(vec2(0.002,0.001))));
  const wash=wake.g.mul(0.55).add(wake.b.mul(0.45));
  const gradient = slope.add(ripples.mul(0.33)).mul(strength(p.y).sqrt()).mul(power.mul(1.7).add(0.35)).add(ripples.mul(wash.add(contact.x.mul(0.62))).mul(1.35));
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
  const foam=hullFoam.max(coastFoam).max(wake.r.mul(bubbles.mul(1.25).add(0.22)).add(wake.b.mul(0.13)).clamp());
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
  const shine = glancing.mul(0.58).add(0.095);
  material.colorNode = mix(mix(water, color(0xe2f5ed), foam), image.rgb, coverage).mul(shine.mul(0.72).oneMinus());
  material.emissiveNode = sky.mul(shine).mul(coverage.oneMinus()).mul(foam.oneMinus());
  // Riak yang terlalu kecil untuk terlihat dari jauh diubah menjadi kasar permukaan (0 = mati, dipakai Client).
  // ❓ asumsi: 0.012 mewakili riak tekstur yang ikut hilang dari jauh.
  const calm = uniform(0);
  const spread = lost.mul(strength(p.y)).mul(power.mul(1.7).add(0.35).pow(2)).add(smoothstep(0.6, 9, footprint).mul(0.012)).mul(calm);
  const smooth = float(0.19 ** 4).add(spread).pow(0.25).min(0.56);
  material.roughnessNode = mix(smooth, float(0.56), foam);
  return { calm, wakes, geometry, material, elapsed, tide, power, map, reflection };
}
