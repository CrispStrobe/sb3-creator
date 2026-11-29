import { readFileSync } from 'node:fs';
import { loadSb3, exportGame } from '../src/game/export.js';
import { loadJsGame } from '../test/helpers/game-differential.mjs';
console.warn = () => {};
const t0 = Date.now();
const input = await loadSb3(readFileSync(process.argv[2]));
const raster = process.argv.includes('--raster');
let game;
if (raster) { const { rasterizeWithChromium } = await import('../src/game/raster-chromium.js'); const { loadExportedJsGame } = await import('../test/helpers/game-differential.mjs'); ({ game } = await loadExportedJsGame(input, 5, { rasterize: rasterizeWithChromium })); }
else ({ game } = await loadJsGame(input, 5));
const t1 = Date.now();
console.log('load', t1 - t0, 'ms');
game.greenFlag();
for (let f = 1; f <= 300; f++) {
  const s = Date.now(); game.step(); const d = Date.now() - s;
  if (d > 500 || f % 50 === 0) console.log('frame', f, d, 'ms threads', game.threads.length);
}
console.log('total', Date.now() - t1);
