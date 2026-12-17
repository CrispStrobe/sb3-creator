import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const boardDir = process.env.BW_BOARD_DIR;
const {extractZ80Machine} = await import(boardDir ?
    pathToFileURL(resolve(boardDir, 'src', 'z80-extract.js')) : 'bw-board/z80-extract.js');
const circuit = JSON.parse(readFileSync(new URL('./circuit.json', import.meta.url), 'utf8'));
const result = extractZ80Machine(circuit);
assert.ok(result.ok, `extraction failed: ${result.reasons.join('; ')}`);
assert.deepEqual(result.reasons, [], 'expected zero refusals');
assert.deepEqual(result.lines, [
    'MAP ROM $0000-$7FFF',
    'MAP RAM $8000-$FFFF',
    'CHIP acia1 = MC6850 AT PORT $0080',
    'CHIP crtc1 = MC6845 AT PORT $0000',
    'CHIP buf1 = 74HC244 IN buffer AT PORT $0040',
], `unexpected extraction lines:\n${result.lines.join('\n')}`);
assert.deepEqual(result.peripherals, [{kind: 'ps2', name: 'kbd1', buffer: 'buf1'}]);
const crtc = result.ports.find((p) => p.kind === 'crtc');
assert.equal(crtc.vramAt, 0xf000, 'CRTC framebuffer shares RAM at $F000');
console.log('z80-text-terminal: CRTC, PS/2 buffer and ACIA extraction — PASS');
