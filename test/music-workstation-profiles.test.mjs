// MUSIC-05: the workstation publishes rebuildable source profiles and their
// ordered AY/VDP/VIA register-write traces agree. Unavailable profiles explain
// the missing pack/primitive and point at an available route.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import SB3Creator from '../src/utils/sb3Creator.js';
import { requireSiblings, siblingGuardTest } from './helpers/siblings.mjs';

const EXAMPLES = join(import.meta.dirname, '..', 'examples');
const DIR = join(EXAMPLES, 'w65c02-music-workstation');
const boardGate = requireSiblings('bw-board');
siblingGuardTest(boardGate, 'the MUSIC-05 source profile build');
const BOARD = boardGate.paths['bw-board'];
const hasCl65 = spawnSync('cl65', ['--version'], { stdio: 'ignore' }).error?.code !== 'ENOENT';

function build() {
    const root = mkdtempSync(join(process.env.BW_TEST_TMPDIR || tmpdir(), 'bw-music-profiles-'));
    mkdirSync(root, { recursive: true });
    return root;
}

function linkerCfgFromBlocks(source) {
    const creator = new SB3Creator();
    creator.parse(source);
    const cfg = SB3Creator.generate6502LinkerCfg(creator.project.stc.machine);
    assert.equal(cfg.ok, true, cfg.reasons.join('; '));
    return { c: creator.generateC(), cfg: cfg.cfg.replace('fillval = $EA', 'fillval = $FF') };
}

function buildBlocks(dir, source) {
    const { c, cfg } = linkerCfgFromBlocks(source);
    writeFileSync(join(dir, 'main.c'), c);
    writeFileSync(join(dir, 'rom.cfg'), cfg);
    writeFileSync(join(dir, 'vectors.s'), '.segment "VECTORS"\n.word $8000, $8000, $8000\n');
    execFileSync('cl65', ['-t', 'none', '-Oirs', '-C', join(dir, 'rom.cfg'),
        '-o', join(dir, 'rom.bin'), join(dir, 'main.c'), join(dir, 'vectors.s')],
        { cwd: dir, stdio: 'pipe' });
    return readFileSync(join(dir, 'rom.bin'));
}

function buildC(dir, source) {
    const { cfg } = linkerCfgFromBlocks(readFileSync(join(DIR, 'program.bw'), 'utf8'));
    writeFileSync(join(dir, 'main.c'), source);
    writeFileSync(join(dir, 'rom.cfg'), cfg);
    writeFileSync(join(dir, 'vectors.s'), '.segment "VECTORS"\n.word $8000, $8000, $8000\n');
    execFileSync('cl65', ['-t', 'none', '-Oirs', '-C', join(dir, 'rom.cfg'),
        '-o', join(dir, 'rom.bin'), join(dir, 'main.c'), join(dir, 'vectors.s')],
        { cwd: dir, stdio: 'pipe' });
    return readFileSync(join(dir, 'rom.bin'));
}

function buildAsm(dir, source) {
    writeFileSync(join(dir, 'main.s'), source);
    writeFileSync(join(dir, 'rom.cfg'), readFileSync(join(DIR, 'rom.cfg'), 'utf8'));
    execFileSync('cl65', ['-t', 'none', '-C', join(dir, 'rom.cfg'),
        '-o', join(dir, 'rom.bin'), join(dir, 'main.s')],
        { cwd: dir, stdio: 'pipe' });
    return readFileSync(join(dir, 'rom.bin'));
}

test('MUSIC-05 manifest advertises the three rebuildable profiles and names unavailable reasons', () => {
    const manifest = JSON.parse(readFileSync(join(DIR, 'profiles.json'), 'utf8'));
    assert.equal(manifest.machine, 'eater6502');
    assert.equal(manifest.resetVector, '0x8000');
    const available = manifest.profiles.filter((p) => p.status === 'available');
    assert.deepEqual(available.map((p) => p.id), ['blocks', 'c-cc65', 'asm-ca65']);
    for (const profile of available) assert.ok(existsSync(join(DIR, profile.source)), profile.source);
    const unavailable = manifest.profiles.filter((p) => p.status === 'unavailable');
    assert.deepEqual(unavailable.map((p) => p.id), ['c-llvm-mos', 'crispbasic']);
    assert.match(unavailable.find((p) => p.id === 'c-llvm-mos').reason, /Install the LLVM-MOS pack in Settings.*Toolchains.*cc65/);
    assert.match(unavailable.find((p) => p.id === 'crispbasic').reason, /no AY-3-8912, TMS9918A and W65C22 primitives|no AY-3-8912/);
    assert.match(unavailable.find((p) => p.id === 'crispbasic').reason, /assembly profiles|C \(cc65\)/);
});

test('MUSIC-05 assembly, C and blocks rebuild edited sources with the same ordered register writes', {
    skip: boardGate.skip || (!hasCl65 && 'native cl65 unavailable')
}, async () => {
    const root = build();
    try {
        const { extract6502Machine } = await import(join(BOARD, 'src', 'm6502-extract.js'));
        const { M6502Machine } = await import(join(BOARD, 'src', 'm6502-machine.js'));
        const circuit = JSON.parse(readFileSync(join(DIR, 'circuit.json'), 'utf8'));
        const extracted = extract6502Machine(circuit);
        assert.ok(extracted.ok, extracted.reasons.join('; '));
        const runTrace = (rom) => {
            assert.equal(rom.length, 0x8000);
            for (const offset of [0x7ffa, 0x7ffc, 0x7ffe]) {
                assert.equal(rom.readUInt16LE(offset), 0x8000, `vector at $${offset.toString(16)} points to reset`);
            }
            const machine = new M6502Machine({ clockHz: 1_000_000, regions: extracted.regions, chips: extracted.chips }, {});
            const writes = [];
            const orig = machine._write.bind(machine);
            machine._write = (addr, val) => {
                if (addr >= 0x4000 && addr <= 0x7fff) writes.push([addr, val]);
                return orig(addr, val);
            };
            machine.loadRom(new Uint8Array(rom), 0x8000);
            machine.cpu.reset();
            const steps = (n) => { for (let i = 0; i < n; i++) machine.step(); };
            steps(5000);
            machine.setButtons(1); steps(3000);
            machine.setButtons(0); steps(3000);
            machine.setButtons(4); steps(3000);
            machine.setButtons(0); steps(3000);
            return { writes, machine };
        };

        const sources = {
            blocks: readFileSync(join(DIR, 'program.bw'), 'utf8'),
            'c-cc65': readFileSync(join(DIR, 'program.c'), 'utf8'),
            'asm-ca65': readFileSync(join(DIR, 'main.s'), 'utf8'),
        };
        const dirs = { blocks: 'blocks', 'c-cc65': 'c', 'asm-ca65': 'asm' };
        for (const id of Object.keys(sources)) mkdirSync(join(root, dirs[id]), { recursive: true });
        const baseline = {
            blocks: buildBlocks(join(root, 'blocks'), sources.blocks),
            'c-cc65': buildC(join(root, 'c'), sources['c-cc65']),
            'asm-ca65': buildAsm(join(root, 'asm'), sources['asm-ca65']),
        };
        const traces = Object.fromEntries(Object.entries(baseline).map(([id, rom]) => [id, runTrace(rom)]));
        const reference = traces.blocks.writes;
        assert.ok(reference.length > 35, `register-write trace covers setup and key transitions: counted ${reference.length}`);
        assert.deepEqual(traces['c-cc65'].writes, reference, 'C profile agrees with blocks register-write order');
        assert.deepEqual(traces['asm-ca65'].writes, reference, 'assembly profile agrees with blocks register-write order');
        assert.equal(traces.blocks.machine.chips.via1._pbOut(), 0x55);
        assert.ok(traces.blocks.machine.audioTone()[0].on === false);

        // Edit each source's first AY R0 setup value (71 -> 70) and prove the
        // rebuilt trace changes only that write in each available profile.
        const editedSources = {
            blocks: sources.blocks.replace('write ay register 0 value 71', 'write ay register 0 value 70'),
            'c-cc65': sources['c-cc65'].replace('ay_write(0, 71);', 'ay_write(0, 70);'),
            'asm-ca65': sources['asm-ca65'].replace('lda #71', 'lda #70'),
        };
        const builders = { blocks: buildBlocks, 'c-cc65': buildC, 'asm-ca65': buildAsm };
        for (const id of Object.keys(sources)) {
            assert.notEqual(editedSources[id], sources[id], `${id}: edit landed`);
            const dir = join(root, `edited-${dirs[id]}`);
            mkdirSync(dir, { recursive: true });
            const rom = builders[id](dir, editedSources[id]);
            const edited = runTrace(rom).writes;
            assert.equal(edited.length, reference.length, `${id}: rewrite leaves trace shape`);
            const diffs = [];
            for (let i = 0; i < reference.length; i++) {
                if (JSON.stringify(edited[i]) !== JSON.stringify(reference[i])) diffs.push([i, reference[i], edited[i]]);
            }
            assert.equal(diffs.length, 1, `${id}: only the edited AY R0 setup write changes`);
            assert.equal(diffs[0][1][0], 0x4001);
            assert.equal(diffs[0][1][1], 71);
            assert.equal(diffs[0][2][1], 70);
        }
    } finally {
        rmSync(root, { recursive: true, force: true });
    }
});
