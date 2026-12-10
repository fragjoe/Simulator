// Pintu masuk utama sistem Dunia Pelabuhan (src/dunia/).
// Arsitektur 2 lapis:
//   - Lapis 1 (inti/): composePort, createSeaWorld, createWorldLighting, PORT_DATUM
//   - Lapis 2 (terminal/): createBulkGrainTerminal (siap ditambah terminal lain di sebelah barat/timur)
//   - Helper siap pakai: createTerminalWorld(opts) yang kompatibel penuh dengan src/adegan/ & src/viewer/.
import { composePort, PORT_DATUM } from './inti/pelabuhan.js';
import { createBulkGrainTerminal } from './terminal/curah-kering/index.js';

export { composePort, PORT_DATUM, createBulkGrainTerminal };

/**
 * Buat dunia Terminal Curah Kering lengkap di dalam kerangka Pelabuhan terpadu.
 * @param {object} [opts]
 * @param {'penuh'|'fokusDermaga'} [opts.worldPreset='penuh']
 * @param {'Panamax'|'Supramax'|'Handysize'|'Barge'} [opts.shipClass='Panamax']
 * @param {'Gandum'|'Jagung'} [opts.cargoType='Gandum']
 * @param {boolean} [opts.cutawaySilo2=true]
 */
export function createTerminalWorld(opts = {}) {
  const bulkTerminal = createBulkGrainTerminal(opts);
  const world = composePort({
    terminals: [bulkTerminal],
  });
  world.options = bulkTerminal.options;
  return world;
}
