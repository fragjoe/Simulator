// JV · Kapal Tanker Jahre Viking, REF-042. +X haluan, +Z kanan kapal.
import { Asset } from '../../../core/asset.js';
import { mergeStaticByMaterial, pivot, shadowAll } from '../../../core/helpers.js';
import { setupLoading } from './loading.js';
import { length, beam, deck, bridge } from './structure.js';
import { buildHull, buildSteering } from './hull.js';
import { buildDeck } from './deck.js';
import { buildHouse } from './house.js';

export default {
  id: 'jahreViking',
  code: 'JV',
  label: 'Kapal Tanker Jahre Viking',
  icon: 'ship',
  presets: {
    'Tanker bermuatan': { showSea: true, initialLoad: 100 },
    'Setengah muatan': { showSea: true, initialLoad: 50 },
    'Kosong dengan ballast': { showSea: true, initialLoad: 0 },
    'Inspeksi lambung': { showSea: false, initialLoad: 100 },
  },
  params: {
    initialLoad: { label: 'Muatan awal (%)', value: 100, min: 0, max: 100, step: 1 },
    showSea: { label: 'Tampilkan permukaan air', value: true },
  },
  labels: {
    hullBottom: 'Lambung bawah air',
    hullTopsides: 'Lambung atas',
    mainDeck: 'Dek utama',
    propeller: 'Baling-baling',
    rudder: 'Kemudi',
    propellerNozzle: 'Nozel baling-baling',
    cargoManifold: 'Sambungan muatan',
    cargoPipeRack: 'Jalur pipa muatan',
    deckGirders: 'Penguat dek',
    superstructure: 'Bangunan atas',
    bridgeWings: 'Sayap anjungan',
    navigationMast: 'Tiang navigasi',
    lifeboat: 'Sekoci',
    cargoDerricks: 'Lengan derek',
    tankAccessHatches: 'Akses tangki',
    railings: 'Pagar dek',
    bowName: 'Nama di haluan',
    sternName: 'Nama di buritan',
  },
  create(p) {
    const asset = new Asset('jahreViking');
    const body = pivot('tankerBody', 0, deck, 0);
    const fixed = pivot('fixedStructure');
    asset.root.add(body);
    body.add(fixed);
    const rings = buildHull(fixed);
    buildSteering(asset, body, fixed);
    buildDeck(asset, body, fixed);
    buildHouse(asset, body, fixed);
    mergeStaticByMaterial(fixed, 'tankerStructure', { recursive: true });
    shadowAll(body);
    setupLoading(asset, body, rings, p);
    asset.hideGround = true;
    asset.info = { length, width: beam, height: 75 };
    asset.views = {
      'Serong haluan · Keppel': { cam: [445, 126, -210], target: [49, 7, 0] },
      'Samping kanan · J19': { cam: [0, 47, 490], target: [0, 9, 0] },
      'Dek dari anjungan · J15': { cam: [bridge + 2, 26, 0], target: [-28, 4, 0] },
      'Anjungan dan pipa · J16': { cam: [-85, 28, 11], target: [bridge, 18, 0] },
      'Manifold kanan': { cam: [31, 21, 52], target: [1, 8, 19] },
      'Buritan · J08': { cam: [-331, 21, 57], target: [-195, 22, 0] },
      'Kemudi dan baling-baling': { cam: [-234, -14, 31], target: [-215, deck - 23, 0] },
    };
    // ❓ asumsi tempo demo diperlambat agar arah putaran terbaca.
    asset.demoDuration = 12;
    asset.demo = (t) => {
      const phase = t % 1;
      asset.set('propellerSpin', 360 * ((phase * 6) % 1));
      asset.set('rudderAngle', 28 * Math.sin(2 * Math.PI * phase));
      asset.set('radarSpin', 360 * ((phase * 3) % 1));
    };
    return asset;
  },
};
