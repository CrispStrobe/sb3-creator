// diag.mjs <file.sb3> [--frames N] [--every K] [--norender] [--noraster] [--py] [--all]
// Same trace as scripts/game-corpus-score.mjs; prints the first diverging sample and the differing fields.
import { readFileSync, writeFileSync, mkdtempSync, mkdirSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { tmpdir } from 'node:os';
import { loadSb3, exportGame } from '../src/game/export.js';
import { loadJsGame, loadExportedJsGame, runVm, runJs } from '../test/helpers/game-differential.mjs';
import { rasterizeWithChromium } from '../src/game/raster-chromium.js';
const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf(n); return i < 0 ? d : Number(args[i + 1]); };
const has = n => args.includes(n);
const file = args[0];
const FRAMES = opt('--frames', 300), EVERY = opt('--every', 10);
const keys = ['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown', 'space'];
const trace = { frames: FRAMES, sample: Array.from({ length: Math.floor(FRAMES / EVERY) }, (_, i) => (i + 1) * EVERY), events: [{ frame: 0, type: 'flag' }] };
for (let f = 30, i = 0; f < 300 - 10; f += 25, i++) {
    const k = keys[i % keys.length];
    trace.events.push({ frame: f, type: 'keydown', key: k }, { frame: f + 8, type: 'keyup', key: k });
    if (i % 3 === 0) trace.events.push({ frame: f + 4, type: 'mousedown', x: 0, y: 0 }, { frame: f + 5, type: 'mouseup' });
}
const log = console.log; console.warn = () => {};
const bytes = readFileSync(file);
const input = await loadSb3(bytes);
const raster = !has('--noraster');
let once = null;
const rasterize = raster ? async jobs => once || (once = await rasterizeWithChromium(jobs)) : undefined;
const { game, dir } = raster ? await loadExportedJsGame(input, 5, { rasterize }) : await loadJsGame(input, 5);
const js = runJs(game, trace);
let ref;
if (has('--norender')) ref = await runVm(bytes, trace, 5);
else { const o = await import('../test/helpers/render-oracle.mjs'); ref = await o.runRenderedVm(bytes, trace, 5); await o.closeOracle(); }
const diff = (a, b, p = '', out = []) => {
    if (JSON.stringify(a) === JSON.stringify(b)) return out;
    if (a && b && typeof a === 'object' && typeof b === 'object') {
        for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) diff(a[k], b[k], `${p}.${k}`, out);
    } else out.push(`${p}: ours=${JSON.stringify(a)} scratch=${JSON.stringify(b)}`);
    return out;
};
let shown = 0;
for (let i = 0; i < ref.length; i++) {
    const d = diff(js[i], ref[i]);
    if (d.length) { log(`frame ${ref[i].frame}:`); for (const x of d.slice(0, 25)) log('  ' + x); if (d.length > 25) log(`  ... ${d.length} diffs`); if (++shown >= (has('--all') ? 99 : 1)) break; }
}
if (!shown) log('identical');
if (has('--py')) {
    const t2 = { ...trace, seed: 5 };
    const fresh = raster ? await loadExportedJsGame(input, 5, { rasterize }) : await loadJsGame(input, 5);
    const jsT = JSON.stringify(fresh.game.runTrace(t2));
    const r = await exportGame(input, { target: 'pygame', title: 'x', rasterize, allowUnsupported: true });
    const d2 = mkdtempSync(path.join(tmpdir(), 'bwgame-py-'));
    for (const [p, b] of Object.entries(r.files)) if (/^(game\.py|bwgame\.py|manifest\.json|assets\/raster\/)/.test(p)) { mkdirSync(path.dirname(path.join(d2, p)), { recursive: true }); writeFileSync(path.join(d2, p), b); }
    writeFileSync(path.join(d2, 'trace.json'), JSON.stringify(t2));
    const py = execFileSync('python', [path.join(d2, 'bwgame.py'), 'trace', d2, path.join(d2, 'trace.json')], { maxBuffer: 256 << 20 }).toString().trim();
    log('python parity:', py === jsT ? 'identical' : 'DIFFERENT');
    if (py !== jsT) { const a = JSON.parse(jsT), b = JSON.parse(py); const i = a.findIndex((x, k) => JSON.stringify(x) !== JSON.stringify(b[k])); log(diff(a[i], b[i]).slice(0, 10).join('\n')); }
    rmSync(d2, { recursive: true, force: true });
    rmSync(fresh.dir, { recursive: true, force: true });
}
rmSync(dir, { recursive: true, force: true });
