import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const boardDir = process.env.BW_BOARD_DIR;
const {extract6502Machine} = await import(boardDir ?
    pathToFileURL(resolve(boardDir, 'src', 'm6502-extract.js')) : 'bw-board/m6502-extract.js');
const circuit = JSON.parse(readFileSync(new URL('./circuit.json', import.meta.url), 'utf8'));
const result = extract6502Machine(circuit);
assert.ok(result.ok, `extraction failed: ${result.reasons.join('; ')}`);
assert.deepEqual(result.reasons, [], 'expected zero refusals');
assert.deepEqual(result.lines, [
    'MAP RAM $0000-$3FFF',
    'MAP ROM $8000-$FFFF',
    'CHIP vdp1 = TMS9918 AT $6000',
    'CHIP via1 = W65C22 AT $7000',
    'CHIP psg1 = AY38912 AT $4000',
], `unexpected extraction lines:\n${result.lines.join('\n')}`);
const via = result.chips.find((c) => c.kind === 'via');
const ay = result.chips.find((c) => c.kind === 'psg8912');
assert.equal(via.at, 0x7000);
assert.equal(ay.at, 0x4000);
console.log('w65c02-music-workstation: AY/VDP/VIA decode — PASS');
