import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const boardDir = process.env.BW_BOARD_DIR;
const {extractZ80Machine} = await import(boardDir ?
    pathToFileURL(resolve(boardDir, 'src', 'z80-extract.js')) : 'cw-board/z80-extract.js');
const circuit = JSON.parse(readFileSync(new URL('./circuit.json', import.meta.url), 'utf8'));
const result = extractZ80Machine(circuit);

assert.ok(result.ok, `extraction failed: ${result.reasons.join('; ')}`);
assert.deepEqual(result.reasons, [], 'expected zero refusals');

// ROM low, RAM high — /ROM_CE = /MREQ OR A15, /RAM_CE = /MREQ OR /A15.
const mapLines = result.lines.filter((l) => l.startsWith('MAP'));
assert.deepEqual(mapLines, [
    'MAP RAM $8000-$FFFF',
    'MAP ROM $0000-$7FFF',
], `memory map does not match PainfulDiodes:\n  got: ${mapLines.join(', ')}`);

// The OUT latch and the IN buffer share port 0 by direction. The extractor
// also carries each device's complete 256-bit select mask for runtime dispatch.
assert.deepEqual(result.ports.map(({kind, name, at}) => ({kind, name, at})), [
    { kind: 'latch', name: 'latch1', at: 0 },
    { kind: 'buffer', name: 'in1', at: 0 },
], 'port 0 must write the latch and read the buffer');
assert.ok(result.ports.every((p) => p.selectMask === 'f'.repeat(64)),
    'both port-0 devices answer every A0..A7 alias');

console.log('z80-pd-bench: memory map and port 0 — PASS');
console.log('  lines:', result.lines);
console.log('  ports:', result.ports);
console.log('  notes:', result.notes);
