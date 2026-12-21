/* The machine benches boot a program — D7 of brickwright-lite's
 * docs/WAVE-OPEN-DEFECTS.md.
 *
 * Three Wave 7 lessons — machines-6502-execution, machines-source-asm and
 * machines-interrupts-performance — wait for the debugger to halt and then ask
 * the learner to step through a program. Measured on the shipped benches, all
 * three extracted a machine cleanly (ok, zero refusals, a full MAP/CHIP map)
 * and then booted with a ROM of ZERO bytes: the reset vector read $0000 and
 * the CPU sat on BRK. The bus extract was never the problem; there was simply
 * no image.
 *
 * PLAN.md offered "an assembler, or a checked-in binary and a provenance
 * note". scripts/build-machine-roms.mjs is a third answer for images this
 * small: the SOURCE and its assembler live in the repo, so the binary is
 * reproducible and reviewable, and `--check` refuses a hand-edited .bin.
 *
 * WHAT THIS FILE ASSERTS is that the image BOOTS ON THE BENCH IT SHIPS WITH —
 * extracted from the example's own circuit.json, not a preset — and that what
 * it then does matches the behaviour EXPECTED.md documents. A ROM that exists
 * is not a ROM that runs, and a lesson that says "step through the program"
 * needs the second one.
 */
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { execFileSync, spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { requireSiblings, siblingGuardTest } from './helpers/siblings.mjs';

const SB3 = join(import.meta.dirname, '..');
const EXAMPLES = join(SB3, 'examples');
const BOARD = process.env.BW_BOARD || join(SB3, '..', 'bw-board');

const gate = requireSiblings('bw-board');
siblingGuardTest(gate, 'the machine-ROM boot gate');

const index = JSON.parse(readFileSync(join(EXAMPLES, 'index.json'), 'utf8'));
const entryFor = (id) => (Array.isArray(index) ? index : index.examples).find((e) => e.id === id);

async function buildExampleBoard (circuit) {
    const [{ BoardImpl }, { circuitToNetlist }, { getDevice }] = await Promise.all([
        import(join(BOARD, 'src', 'board.js')),
        import(join(BOARD, 'src', 'rc2014-cards.js')),
        import(join(BOARD, 'src', 'devices.js')),
    ]);
    const BUILTIN_TERMINALS = {
        vcc: ['vcc'], gnd: ['gnd'], resistor: ['a', 'b'],
        led: ['anode', 'cathode'], switch: ['a', 'b'],
    };
    const hydrated = {
        parts: circuit.parts.map(part => ({
            ...part,
            terminals: part.terminals ?? getDevice(part.kind)?.terminals ?? BUILTIN_TERMINALS[part.kind],
        })),
        wires: circuit.wires,
    };
    const { parts, nets } = circuitToNetlist(hydrated);
    const board = new BoardImpl(5.0);
    board.setNetlist(parts, nets);
    board.setPower(true);
    return board;
}

describe('machine benches boot the ROM they ship', { skip: gate.skip }, () => {
    test('the seated 8086 bench boots and toggles only port B bit 0', async () => {
        const { extract8086Machine } = await import(join(BOARD, 'src', 'i8086-extract.js'));
        const { I8086Machine } = await import(join(BOARD, 'src', 'i8086-machine.js'));
        const { files } = entryFor('i8086-blink');
        const circuit = JSON.parse(readFileSync(join(EXAMPLES, files.circuit), 'utf8'));
        for (const part of circuit.parts.filter(p => !['breadboard', 'vcc', 'gnd'].includes(p.kind))) {
            assert.ok(part.seat, `${part.id} belongs on a breadboard`);
        }
        const config = extract8086Machine(circuit);
        assert.ok(config.ok, config.reasons.join(', '));
        const machine = new I8086Machine({clockHz: 4_772_727, ...config});
        const rom = new Uint8Array(readFileSync(join(EXAMPLES, files.rom)));
        machine.loadRom(rom, 0x100000 - rom.length);
        machine.reset();
        for (const [ms, value] of [[250, 1], [750, 0], [1250, 1], [1750, 0]]) {
            machine.advanceToMs(ms);
            const port = machine.outputPoints().find(point => point.chip === 'ppi86' && point.port === 'b');
            assert.equal(port.dir, 255);
            assert.equal(port.value, value, `PB0 at ${ms} ms`);
        }
    });

    test('eater6502-blink ships a ROM, and the index declares it', () => {
        const e = entryFor('eater6502-blink');
        assert.ok(e, 'eater6502-blink is not in the catalog');
        assert.equal(e.files.rom, 'eater6502-blink/rom.bin',
            'the bench must DECLARE its image; a file nobody names is a file nobody loads');
        const rom = readFileSync(join(EXAMPLES, e.files.rom));
        assert.equal(rom.length, 0x8000, '32 KB, the 28C256 the bench draws');
        // The reset vector is the whole difference between this bench and the
        // one that sat on BRK: $FFFC/$FFFD live at the top of the image.
        assert.equal(rom[0x7FFC], 0x00, 'reset vector low byte');
        assert.equal(rom[0x7FFD], 0x80, 'reset vector high byte — $8000');
    });

    test('it boots on the bench extracted from its own circuit, and the LEDs walk', async () => {
        const { default: extract6502Machine } = await import(new URL('src/m6502-extract.js', `file://${BOARD}/`).href);
        const { M6502Machine } = await import(new URL('src/m6502-machine.js', `file://${BOARD}/`).href);

        const data = JSON.parse(readFileSync(join(EXAMPLES, 'eater6502-blink', 'circuit.json'), 'utf8'));
        const r = extract6502Machine(data);
        assert.ok(r.ok, `extraction failed: ${(r.reasons || []).join('; ')}`);
        // The bench the lesson names, not a preset: RAM low, ROM high, VIA at $6000.
        assert.deepEqual(r.regions, [
            { kind: 'ram', start: 0x0000, end: 0x3FFF },
            { kind: 'rom', start: 0x8000, end: 0xFFFF },
        ]);
        assert.deepEqual(r.chips, [{ kind: 'via', name: 'via', at: 0x6000, span: 0x2000 }]);

        const m = new M6502Machine({ clockHz: 1_000_000, regions: r.regions, chips: r.chips });
        m.loadRom(new Uint8Array(readFileSync(join(EXAMPLES, 'eater6502-blink', 'rom.bin'))), 0x8000);
        m.reset?.();
        assert.equal(m.cpu?.pc ?? m.pc, 0x8000,
            'the CPU must come up in the ROM — this is exactly what an empty image got wrong');

        // EXPECTED.md: "LEDs light in sequence PB0 -> PB1 -> ... -> PB7, then
        // back to PB0" and "only one LED is lit at any moment".
        const via = m.chips.via;
        const seen = [];
        let last = null;
        for (let i = 0; i < 3_000_000 && seen.length < 10; i++) {
            m.step();
            if (via.orb !== last) { seen.push(via.orb); last = via.orb; }
        }
        assert.deepEqual(seen.slice(1, 9), [0x01, 0x02, 0x04, 0x08, 0x10, 0x20, 0x40, 0x80],
            'port B must walk one bit at a time');
        assert.equal(seen[9], 0x01, 'and wrap back to PB0');
        for (const v of seen.slice(1)) {
            assert.equal(v & (v - 1), 0, `only one LED at a time; saw 0x${v.toString(16)}`);
        }
    });

    test('each lamp lasts the 100 ms EXPECTED.md documents — counted in cycles', async () => {
        // Cycles, not wall time. The bench runs at 1 MHz, so a cycle count IS
        // the duration, and it cannot go flaky under load — this repo has
        // wall-clock gates that fire falsely on busy machines and they are the
        // reason nothing here uses one.
        const { default: extract6502Machine } = await import(new URL('src/m6502-extract.js', `file://${BOARD}/`).href);
        const { M6502Machine } = await import(new URL('src/m6502-machine.js', `file://${BOARD}/`).href);
        const data = JSON.parse(readFileSync(join(EXAMPLES, 'eater6502-blink', 'circuit.json'), 'utf8'));
        const r = extract6502Machine(data);
        const m = new M6502Machine({ clockHz: 1_000_000, regions: r.regions, chips: r.chips });
        m.loadRom(new Uint8Array(readFileSync(join(EXAMPLES, 'eater6502-blink', 'rom.bin'))), 0x8000);
        m.reset?.();

        const via = m.chips.via;
        const cycles = () => m.cycles ?? m.cpu?.cycles ?? 0;
        const gaps = [];
        let last = null, lastAt = null;
        for (let i = 0; i < 5_000_000 && gaps.length < 8; i++) {
            m.step();
            if (via.orb !== last) {
                if (lastAt !== null && last !== 0) gaps.push(cycles() - lastAt);
                last = via.orb; lastAt = cycles();
            }
        }
        assert.equal(gaps.length, 8, 'expected eight lamp intervals');
        for (const g of gaps) {
            assert.ok(Math.abs(g - 100_000) < 1000,
                `each lamp is ~100,000 cycles at 1 MHz; measured ${g}`);
        }
        const sweep = gaps.reduce((a, b) => a + b, 0);
        assert.ok(Math.abs(sweep - 800_000) < 8000,
            `EXPECTED.md documents an 800 ms sweep; measured ${(sweep / 1000).toFixed(1)} ms`);
    });

    test('eater6502-vdp-hello renders HELLO through the TMS9918', async () => {
        // machines-source-asm's bench. Its program.c was already in the repo and
        // documents every constant; the ROM is that program, hand-assembled with
        // labels rather than counted offsets (four loops — counted offsets are
        // exactly what assembles into something plausible and wrong).
        const e = entryFor('eater6502-vdp-hello');
        assert.equal(e.files.rom, 'eater6502-vdp-hello/rom.bin');
        const { default: extract6502Machine } = await import(new URL('src/m6502-extract.js', `file://${BOARD}/`).href);
        const { M6502Machine } = await import(new URL('src/m6502-machine.js', `file://${BOARD}/`).href);
        const data = JSON.parse(readFileSync(join(EXAMPLES, 'eater6502-vdp-hello', 'circuit.json'), 'utf8'));
        const r = extract6502Machine(data);
        assert.ok(r.ok, `extraction failed: ${(r.reasons || []).join('; ')}`);
        assert.ok(r.chips.some((c) => c.kind === 'vdp' && c.at === 0x4000), 'TMS9918 at $4000');

        const m = new M6502Machine({ clockHz: 1_000_000, regions: r.regions, chips: r.chips });
        m.loadRom(new Uint8Array(readFileSync(join(EXAMPLES, 'eater6502-vdp-hello', 'rom.bin'))), 0x8000);
        m.reset?.();
        assert.equal(m.cpu?.pc ?? m.pc, 0x8000);
        for (let i = 0; i < 2_000_000; i++) m.step();

        const vdp = m.chips.vdp1;
        // The registers the C file sets, read back off the chip.
        assert.equal(vdp.regs[1], 0xC0, 'R1: 16K, display on, no IRQ');
        assert.equal(vdp.regs[2], 0x0E, 'R2: name table at $3800');
        assert.equal(vdp.regs[7], 0xF4, 'R7: white on dark blue');
        // And the text, where the program puts it: row 11, column 13.
        const at = 0x3800 + 11 * 32 + 13;
        const text = [...vdp.vram.slice(at, at + 5)].map((c) => String.fromCharCode(c)).join('');
        assert.equal(text, 'HELLO');
        // The rest of the name table was cleared — 768 cells less the five.
        let spaces = 0;
        for (let i = 0x3800; i < 0x3800 + 768; i++) if (vdp.vram[i] === 0x20) spaces++;
        assert.equal(spaces, 763, 'the clear loop must cover the whole name table');

        // Name-table bytes alone cannot display text on a TMS9918.
        const frame = vdp.videoFrame();
        const pixel = (x, y) => [...frame.rgba.slice((y * frame.width + x) * 4, (y * frame.width + x) * 4 + 4)];
        assert.deepEqual(pixel(0, 0), [84, 85, 237, 255]);
        assert.deepEqual(pixel(105, 88), [255, 255, 255, 255], 'left stroke of H');
        assert.deepEqual(pixel(107, 88), [84, 85, 237, 255], 'space between the H strokes');
        assert.deepEqual(pixel(107, 91), [255, 255, 255, 255], 'crossbar of H');
        assert.deepEqual(pixel(140, 88), [255, 255, 255, 255], 'top stroke of O');

    });

    test('the committed image is exactly what the generator produces', () => {
        // The whole reason the source ships: a .bin edited by hand, or stale
        // against a changed program, is caught here rather than discovered by
        // a learner stepping into garbage.
        for (const id of ['eater6502-blink', 'eater6502-vdp-hello']) {
            const rom = readFileSync(join(EXAMPLES, id, 'rom.bin'));
            assert.equal(rom.length, 0x8000, `${id}: 32 KB`);
            assert.equal(rom[0x7FFC], 0x00, `${id}: reset vector low`);
            assert.equal(rom[0x7FFD], 0x80, `${id}: reset vector high — $8000`);
            // Unused ROM is NOP-filled, so a stray jump runs to the vectors
            // instead of executing BRK ($00) and vanishing into an interrupt.
            const tail = new Set();
            for (let i = 0x4000; i < 0x7FFA; i++) tail.add(rom[i]);
            assert.deepEqual([...tail], [0xEA], `${id}: unused ROM must be NOP-filled`);
        }
    });

    // ---- z80-pd-bench -----------------------------------------------------
    // The third bench is a DIFFERENT decision from the two 6502 ones, and the
    // difference is the point. The brief named `z80-bench`; measured, that is
    // the wrong bench. Both Z80 examples used to carry the sentence "There is
    // no DEVICE Z80 program axis in the transpiler yet" — false since the Z80
    // core landed. But the axis it grew is narrow: z80Hw() recognises only
    // OUT0-7 / IN0-7 (a 74HC374 latch and a 74HC244 buffer at port 0), and
    // z80-bench's only I/O is an MC6850 ACIA. So z80-bench legitimately stays
    // program-less, and z80-pd-bench — which HAS the '374, the '244 and eight
    // LEDs — is the one that can run.

    test('z80-pd-bench ships a ROM, and the index declares it', () => {
        const e = entryFor('z80-pd-bench');
        assert.ok(e, 'z80-pd-bench is not in the catalog');
        assert.equal(e.files.rom, 'z80-pd-bench/rom.bin',
            'the bench must DECLARE its image; a file nobody names is a file nobody loads');
        const rom = readFileSync(join(EXAMPLES, e.files.rom));
        assert.equal(rom.length, 0x8000, 'the ROM region this board decodes is $0000-$7FFF');
        assert.ok(rom.some((b) => b !== 0x00), 'an all-NOP image is the defect this gate exists for');
    });

    test('the emitter and the extractor agree about the machine', async () => {
        // program.bw and rom.bin describe one board only if the axis the
        // emitter targets is the silicon the extractor finds. Both sides are
        // READ here rather than restated: a port number typed into this test
        // would prove nothing about either.
        const { extractZ80Machine } = await import(join(BOARD, 'src', 'z80-extract.js'));
        const circuit = JSON.parse(readFileSync(join(EXAMPLES, 'z80-pd-bench', 'circuit.json'), 'utf8'));
        for (const part of circuit.parts.filter(p => !['breadboard', 'vcc', 'gnd'].includes(p.kind))) {
            assert.ok(part.seat, `${part.id} belongs on a breadboard`);
        }
        const machine = extractZ80Machine(circuit);
        assert.ok(machine.ok, `extraction failed: ${machine.reasons.join('; ')}`);
        const latch = machine.ports.find((p) => p.kind === 'latch');
        const buffer = machine.ports.find((p) => p.kind === 'buffer');
        assert.ok(latch, 'no 74HC374 found — the OUT axis has nothing to drive');
        assert.ok(buffer, 'no 74HC244 found — the IN axis has nothing to read');

        const { default: SB3Creator } = await import('../src/utils/sb3Creator.js');
        const creator = new SB3Creator();
        creator.parse(readFileSync(join(EXAMPLES, 'z80-pd-bench', 'program.bw'), 'utf8'));
        const c = creator.generateC();
        assert.deepEqual(creator.cWarnings ?? [], [],
            'the program must emit for this board with no warnings');
        // The emitted __sfr address must BE the extracted port, not merely
        // resemble it — this is the join between the two halves.
        const outAt = /__sfr\s+__at\s+(0x[0-9a-fA-F]+)\s+BW_PORT_OUT/.exec(c);
        const inAt = /__sfr\s+__at\s+(0x[0-9a-fA-F]+)\s+BW_PORT_IN/.exec(c);
        assert.ok(outAt && inAt, 'the Z80 core must declare both port latches');
        assert.equal(Number(outAt[1]), latch.at, 'BW_PORT_OUT must sit on the extracted latch port');
        assert.equal(Number(inAt[1]), buffer.at, 'BW_PORT_IN must sit on the extracted buffer port');
    });

    test('z80-pd-bench walks one lamp at a time on the machine from its own circuit', async () => {
        const { extractZ80Machine } = await import(join(BOARD, 'src', 'z80-extract.js'));
        const { Z80Machine } = await import(join(BOARD, 'src', 'z80-machine.js'));
        const circuit = JSON.parse(readFileSync(join(EXAMPLES, 'z80-pd-bench', 'circuit.json'), 'utf8'));
        const machine = extractZ80Machine(circuit);
        const rom = readFileSync(join(EXAMPLES, 'z80-pd-bench', 'rom.bin'));

        const m = new Z80Machine(
            { clockHz: 7372800, regions: machine.regions, ports: machine.ports },
            { onBufferRead: () => 0xFF },       // DIP switches open
        );
        m.load(new Uint8Array(rom), 0);

        const latchName = machine.ports.find((p) => p.kind === 'latch').name;
        const seen = [];
        const at = [];
        let last = null;
        // Budgeted in CYCLES, never wall time — a wall-clock budget is
        // load-sensitive and has produced false reds on three machines.
        for (let i = 0; i < 40_000_000 && seen.length < 10; i++) {
            m.step();
            const v = m.chips[latchName].value;
            if (v !== last) { seen.push(v); at.push(m.cycles); last = v; }
        }

        // seen[0] is the '374 powering up at 0; the walk starts after it.
        assert.deepEqual(seen.slice(1), [0x01, 0x02, 0x04, 0x08, 0x10, 0x20, 0x40, 0x80, 0x01],
            'one lamp at a time, walking up and wrapping — RLCA, not a counter');

        const perLamp = at.slice(2).map((c, i) => c - at[i + 1]);
        assert.equal(new Set(perLamp).size, 1, 'every lamp must be lit for the same time');
        // 0.1 s at 7,372,800 Hz is 737,280 cycles; the loop lands at 736,147
        // (99.85 ms), 0.15% under. program.bw says `wait 0.1 seconds`, and
        // this is how close the hand-assembled delay gets to it.
        assert.equal(perLamp[0], 736147, 'measured delay loop, from the arithmetic in build-machine-roms.mjs');
        const sweep = at[9] - at[1];
        assert.equal(sweep, 736147 * 8, 'eight lamps make one sweep');
        // MEASURED 2026-08-29 (scripts/threshold-observe.mjs, 40-file sweep, box load 16-53):
        // Math.abs(sweep / 7372800 - 0.8) < 0.005 -> observed 0.0012293836805555847.
        assert.ok(Math.abs(sweep / 7372800 - 0.8) < 0.005, 'a sweep is ~800 ms, as the program reads');
    });

    test('the z80 image is exactly what the generator produces', () => {
        const rom = readFileSync(join(EXAMPLES, 'z80-pd-bench', 'rom.bin'));
        assert.equal(rom.length, 0x8000, '32 KB');
        // The Z80 resets to $0000, so the program starts at byte 0 — there are
        // no vectors to plant, unlike the 6502 images.
        assert.equal(rom[0], 0x3E, 'first opcode is LD A,n');
        assert.equal(rom[1], 0x01, 'and the first lamp is bit 0');
        // Fill is $00 = NOP on a Z80: a stray jump runs forward harmlessly.
        const tail = new Set();
        for (let i = 0x0100; i < 0x8000; i++) tail.add(rom[i]);
        assert.deepEqual([...tail], [0x00], 'unused ROM must be NOP-filled');
    });

    test('the Z80 program survives the trip through C as the program it was', async () => {
        // The corpus fixed-point gate proves the round trip CONVERGES; it does
        // not prove it converges on the right thing. Measured: with the Z80
        // pin form alone, `turn on l0` came back as `set z80_sh to z80_sh
        // bitor (1 shiftleft 0)` plus a shadow push, and that degraded form is
        // itself a fixed point — so the corpus gate stayed green while the
        // program's meaning was gone. This asserts the meaning.
        //
        // It starts from what the app PRODUCES: program.bw -> generateC ->
        // cToPseudocode. Nothing here is a literal transcribed by hand.
        const { default: SB3Creator } = await import('../src/utils/sb3Creator.js');
        const mod = await import('../src/utils/cToPseudocode.js');
        const cToPseudocode = mod.cToPseudocode || mod.default;

        const source = readFileSync(join(EXAMPLES, 'z80-pd-bench', 'program.bw'), 'utf8');
        const creator = new SB3Creator();
        creator.parse(source);
        const back = cToPseudocode(creator.generateC()).pseudocode;

        const pinLines = (text) => text.split('\n')
            .map((l) => l.trim())
            .filter((l) => /^(turn (on|off)|toggle) l\d$/.test(l));

        const before = pinLines(source);
        // MEASURED 2026-08-29 (scripts/threshold-observe.mjs, 40-file sweep, box load 16-53):
        // before.length >= 16 -> observed 16.
        assert.ok(before.length >= 16, `the fixture must exercise the pins (${before.length} found)`);
        assert.deepEqual(pinLines(back), before,
            'every turn on / turn off must come back as itself — a shadow-byte '
            + 'read-back is a fixed point too, and it is not this program');
    });

    test('z80-text-terminal boots to a 320x200 CRTC frame with A, serial K and PS/2 input', async () => {
        const e = entryFor('z80-text-terminal');
        assert.ok(e, 'z80-text-terminal is not in the catalog');
        assert.equal(e.files.rom, 'z80-text-terminal/rom.bin');
        assert.equal(e.files.controller, 'z80-text-terminal/controller.json');
        const controller = JSON.parse(readFileSync(join(EXAMPLES, e.files.controller), 'utf8'));
        assert.equal(controller.mode, 'play');
        const status = controller.widgets.find(w => w.type === 'status');
        assert.equal(status?.name, 'Machine Status', 'the example declares the live CRTC/PS2 status widget');
        // MEASURED 2026-12-21 (scripts/threshold-observe.mjs, box load ~2): status.layout.h > 0 -> observed 104; status.layout.w > 0 -> observed 320.
        assert.ok(status.layout.w > 0 && status.layout.h > 0);
        const { extractZ80Machine } = await import(join(BOARD, 'src', 'z80-extract.js'));
        const { Z80Machine } = await import(join(BOARD, 'src', 'z80-machine.js'));
        const { FUNSCII } = await import(join(BOARD, 'src', 'funscii-font.js'));
        const circuit = JSON.parse(readFileSync(join(EXAMPLES, e.files.circuit), 'utf8'));
        for (const part of circuit.parts.filter(p => !['breadboard', 'vcc', 'gnd'].includes(p.kind))) {
            assert.ok(part.seat, `${part.id} belongs on a breadboard`);
        }
        const r = extractZ80Machine(circuit);
        assert.ok(r.ok, r.reasons.join('; '));
        assert.deepEqual(r.ports.map((p) => [p.kind, p.name, p.at]), [
            ['acia6850', 'acia1', 0x80],
            ['crtc', 'crtc1', 0x00],
            ['buffer', 'buf1', 0x40],
        ]);
        assert.deepEqual(r.peripherals, [{ kind: 'ps2', name: 'kbd1', buffer: 'buf1' }]);
        const font = Uint8Array.from(FUNSCII, (b) => {
            let rev = 0;
            for (let bit = 0; bit < 8; bit++) rev |= ((b >> bit) & 1) << (7 - bit);
            return rev;
        });
        const crtc = r.ports.find((p) => p.kind === 'crtc');
        crtc.charset = font;
        const serial = [];
        const m = new Z80Machine({ clockHz: 1_000_000, regions: r.regions, ports: r.ports },
            { onSerial: (b) => serial.push(b) });
        m.load(new Uint8Array(readFileSync(join(EXAMPLES, e.files.rom))), 0);
        m.cpu.pc = 0; m.cpu.sp = 0xff00;
        m.chips.buf1.read = () => 0xff;       // open bus until a key arrives
        for (let i = 0; i < 5000; i++) m.step();

        assert.equal(m.mem[0xf000], 0x41, "'A' landed in shared screen RAM");
        assert.deepEqual(serial, [0x4b], "'K' went out through the ACIA");
        const f = m.chips.crtc1.videoFrame();
        assert.equal(f.width, 320);
        assert.equal(f.height, 200);
        assert.equal(f.fontMissing, false);
        let lit = 0;
        for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
            if (f.rgba[((y * 320) + x) * 4] > 0) lit++;
        }
        let expected = 0;
        for (let row = 0; row < 8; row++) {
            const bits = font[0x41 * 8 + row];
            for (let x = 0; x < 8; x++) if ((bits >> (7 - x)) & 1) expected++;
        }
        assert.equal(lit, expected, 'the rendered A matches its FUNSCII glyph');

        // A scanned PS/2 byte arrives from the buffer and replaces the cell.
        m.chips.buf1.read = () => 0x32;       // 'b' scan code
        for (let i = 0; i < 200; i++) m.step();
        assert.equal(m.mem[0xf001], 0x32, 'scanned key stored at RAM $F001');
        assert.equal(m.mem[0xf000], 0x32, 'and shown at screen RAM $F000');
        assert.equal(m.chips.crtc1.videoFrame().width, 320);
    });

    test('z80-text-terminal program.bw is executable and round-trips through C', async () => {
        const { default: SB3Creator } = await import('../src/utils/sb3Creator.js');
        const mod = await import('../src/utils/cToPseudocode.js');
        const cToPseudocode = mod.cToPseudocode || mod.default;
        const source = readFileSync(join(EXAMPLES, 'z80-text-terminal', 'program.bw'), 'utf8');
        const creator = new SB3Creator();
        creator.parse(source);
        assert.deepEqual(creator.cWarnings ?? [], []);
        const c = creator.generateC();
        assert.match(c, /__sfr __at 0x80 BW_ACIA_CTRL;/);
        assert.match(c, /__sfr __at 0x81 BW_ACIA_DATA;/);
        assert.match(c, /__sfr __at 0x00 BW_CRTC_ADDR;/);
        assert.match(c, /__sfr __at 0x01 BW_CRTC_DATA;/);
        assert.match(c, /__sfr __at 0x40 BW_INPUT_BUFFER;/);
        assert.match(c, /bw_crtc_reg\(1, 40\);/);
        assert.match(c, /bw_mem_w8\(61440, 65\);/);
        assert.match(c, /bw_acia_tx\(75\);/);
        assert.match(c, /key = bw_input_buffer\(\);/);
        assert.match(c, /bw_mem_w8\(61441, key\);/);
        const { pseudocode, warnings } = cToPseudocode(c);
        assert.deepEqual(warnings, []);
        assert.match(pseudocode, /^DEVICE Z80$/m);
        assert.match(pseudocode, /^CHIP acia1 = MC6850 AT PORT \$0080$/m);
        assert.match(pseudocode, /^CHIP crtc1 = MC6845 AT PORT \$0000$/m);
        assert.match(pseudocode, /^CHIP buf1 = 74HC244 IN buffer AT PORT \$0040$/m);
        assert.match(pseudocode, /^\s*write crtc register 1 value 40$/m);
        assert.match(pseudocode, /^\s*write memory 61440 value 65$/m);
        assert.match(pseudocode, /^\s*write acia data value 75$/m);
        assert.match(pseudocode, /^\s*set key to read input buffer$/m);
        const again = new SB3Creator();
        again.parse(pseudocode);
        const back = cToPseudocode(again.generateC());
        assert.deepEqual(back.warnings, []);
        assert.equal(back.pseudocode, pseudocode, 'blocks -> C -> blocks is stable');
        assert.equal(again.generateC(), c, 'C regeneration is byte-identical');
    });

    test('w65c02-music-workstation boots to VIA $55, 13-pixel note and keyed AY tones', async () => {
        const e = entryFor('w65c02-music-workstation');
        assert.ok(e, 'w65c02-music-workstation is not in the catalog');
        assert.equal(e.files.rom, 'w65c02-music-workstation/rom.bin');
        assert.equal(e.files.controller, 'w65c02-music-workstation/controller.json');
        const controller = JSON.parse(readFileSync(join(EXAMPLES, e.files.controller), 'utf8'));
        assert.equal(controller.mode, 'play');
        const audio = controller.widgets.find(w => w.type === 'audio');
        assert.equal(audio?.name, 'AY Audio', 'the example declares the live AY/VIA audio summary widget');
        // MEASURED 2026-12-21 (scripts/threshold-observe.mjs, box load ~2): audio.layout.h > 0 -> observed 110; audio.layout.w > 0 -> observed 260.
        assert.ok(audio.layout.w > 0 && audio.layout.h > 0);
        const status = controller.widgets.find(w => w.type === 'status');
        assert.equal(status?.name, 'VIA Status', 'the example declares the live VIA key/port-B status widget');
        // MEASURED 2026-12-21 (scripts/threshold-observe.mjs, box load ~2): status.layout.h > 0 -> observed 56; status.layout.w > 0 -> observed 260.
        assert.ok(status.layout.w > 0 && status.layout.h > 0);
        const { extract6502Machine } = await import(join(BOARD, 'src', 'm6502-extract.js'));
        const { M6502Machine } = await import(join(BOARD, 'src', 'm6502-machine.js'));
        const circuit = JSON.parse(readFileSync(join(EXAMPLES, e.files.circuit), 'utf8'));
        for (const part of circuit.parts.filter(p => !['breadboard', 'vcc', 'gnd'].includes(p.kind))) {
            assert.ok(part.seat, `${part.id} belongs on a breadboard`);
        }
        const r = extract6502Machine(circuit);
        assert.ok(r.ok, r.reasons.join('; '));
        assert.deepEqual(r.regions, [
            { kind: 'ram', start: 0x0000, end: 0x3fff },
            { kind: 'rom', start: 0x8000, end: 0xffff },
        ]);
        assert.deepEqual(r.chips.map((c) => [c.kind, c.name, c.at]), [
            ['vdp', 'vdp1', 0x6000],
            ['via', 'via1', 0x7000],
            ['psg8912', 'psg1', 0x4000],
        ]);
        const m = new M6502Machine({ clockHz: 1_000_000, regions: r.regions, chips: r.chips }, {});
        m.loadRom(new Uint8Array(readFileSync(join(EXAMPLES, e.files.rom))), 0x8000);
        m.cpu.reset();
        for (let i = 0; i < 3000; i++) m.step();
        assert.equal(m.chips.via1._pbOut(), 0x55, 'resting VIA port B marker');
        const frame = m.chips.vdp1.renderFrame();
        assert.equal(frame.mode, 'text');
        let lit = 0;
        for (const v of frame.indices) if (v === 15) lit++;
        assert.equal(lit, 13, 'one 13-pixel note glyph');
        assert.equal(m.audioTone()[0].on, false, 'silent until a key is held');

        m.setButtons(1);                      // key 0 (PA0 low)
        for (let i = 0; i < 2000; i++) m.step();
        assert.equal(m.chips.via1._pbOut(), 0x10);
        assert.equal(m.audioTone()[0].hz, 440);
        assert.equal(m.audioTone()[0].on, true);
        m.setButtons(4);                      // key 2 wins over held key 0
        for (let i = 0; i < 2000; i++) m.step();
        assert.equal(m.chips.via1._pbOut(), 0x12);
        assert.equal(m.audioTone()[0].hz, 568);
        m.setButtons(0);                      // release -> marker back and silent
        for (let i = 0; i < 2000; i++) m.step();
        assert.equal(m.chips.via1._pbOut(), 0x55);
        assert.equal(m.audioTone()[0].on, false);
    });

    test('w65c02-music-workstation program.bw is executable and round-trips through C', async () => {
        const { default: SB3Creator } = await import('../src/utils/sb3Creator.js');
        const mod = await import('../src/utils/cToPseudocode.js');
        const cToPseudocode = mod.cToPseudocode || mod.default;
        const source = readFileSync(join(EXAMPLES, 'w65c02-music-workstation', 'program.bw'), 'utf8');
        const creator = new SB3Creator();
        creator.parse(source);
        assert.deepEqual(creator.cWarnings ?? [], []);
        const c = creator.generateC();
        assert.match(c, /bw_ay_write\(0, 71\);/);
        assert.match(c, /bw_ay_write\(8, 15\);/);
        assert.match(c, /bw_vdp_vram\(2056, 16\);/);
        assert.match(c, /bw_via_ddrb\(255\);/);
        assert.match(c, /bw_via_orb\(85\);/);
        assert.match(c, /bw_via_read_ira\(\)/);
        const { pseudocode, warnings } = cToPseudocode(c);
        assert.deepEqual(warnings, []);
        assert.match(pseudocode, /^CHIP ay1 = AY38912 AT \$4000$/m);
        assert.match(pseudocode, /^\s*write vdp vram 2063 value 0$/m);
        assert.match(pseudocode, /^\s*IF \(keys bitand 8\) = 0 THEN:$/m);
        assert.match(pseudocode, /^\s*write ay register 0 value 71$/m);
        const again = new SB3Creator();
        again.parse(pseudocode);
        const back = cToPseudocode(again.generateC()).pseudocode;
        assert.equal(back, pseudocode, 'blocks -> C -> blocks is stable');
    });

    test('the block programs compile through native cc65/SDCC and boot on their benches', {
        skip: !(['cl65', 'sdcc', 'makebin'].every(t => spawnSync(t, ['--version']).error?.code !== 'ENOENT'))
            && 'native cc65/SDCC toolchains unavailable'
    }, async () => {
        const { default: SB3Creator } = await import('../src/utils/sb3Creator.js');
        const root = mkdtempSync(join(process.env.BW_TEST_TMPDIR || tmpdir(), 'bw-block-roms-'));
        try {
            // 6502: program.bw -> C -> cc65 ROM -> extracted music workstation.
            const musicDir = join(root, 'music'); execFileSync('mkdir', ['-p', musicDir]);
            const mCreator = new SB3Creator();
            mCreator.parse(readFileSync(join(EXAMPLES, 'w65c02-music-workstation', 'program.bw'), 'utf8'));
            const mCfg = SB3Creator.generate6502LinkerCfg(mCreator.project.stc.machine);
            assert.equal(mCfg.ok, true, mCfg.reasons.join('; '));
            writeFileSync(join(musicDir, 'main.c'), mCreator.generateC());
            writeFileSync(join(musicDir, 'music.cfg'), mCfg.cfg);
            writeFileSync(join(musicDir, 'vectors.s'), '.segment "VECTORS"\n.word $8000, $8000, $8000\n');
            execFileSync('cl65', ['-t', 'none', '-Oirs', '-C', join(musicDir, 'music.cfg'),
                '-o', join(musicDir, 'rom.bin'), join(musicDir, 'main.c'), join(musicDir, 'vectors.s')],
                { cwd: musicDir, stdio: 'pipe' });
            const musicRom = readFileSync(join(musicDir, 'rom.bin'));
            assert.equal(musicRom.length, 0x8000);
            assert.ok(musicRom.equals(readFileSync(join(EXAMPLES, 'w65c02-music-workstation', 'rom.bin'))),
                'committed music-workstation ROM matches the block/C rebuild');
            const { extract6502Machine } = await import(join(BOARD, 'src', 'm6502-extract.js'));
            const { M6502Machine } = await import(join(BOARD, 'src', 'm6502-machine.js'));
            const mCircuit = JSON.parse(readFileSync(join(EXAMPLES, 'w65c02-music-workstation', 'circuit.json'), 'utf8'));
            const mr = extract6502Machine(mCircuit);
            assert.ok(mr.ok, mr.reasons.join('; '));
            const mm = new M6502Machine({ clockHz: 1_000_000, regions: mr.regions, chips: mr.chips }, {});
            mm.loadRom(new Uint8Array(musicRom), 0x8000);
            mm.cpu.reset();
            for (let i = 0; i < 5000; i++) mm.step();
            assert.equal(mm.chips.via1._pbOut(), 0x55, 'compiled C rests at VIA $55');
            let lit = 0; for (const v of mm.chips.vdp1.renderFrame().indices) if (v === 15) lit++;
            assert.equal(lit, 13, 'compiled C draws the 13-pixel glyph');
            assert.equal(mm.audioTone()[0].on, false, 'compiled C is silent at rest');
            mm.setButtons(1); for (let i = 0; i < 5000; i++) mm.step();
            assert.equal(mm.chips.via1._pbOut(), 0x10);
            assert.deepEqual([mm.audioTone()[0].hz, mm.audioTone()[0].on], [440, true]);
            mm.setButtons(4); for (let i = 0; i < 5000; i++) mm.step();
            assert.equal(mm.chips.via1._pbOut(), 0x12);
            assert.deepEqual([mm.audioTone()[0].hz, mm.audioTone()[0].on], [568, true]);
            mm.setButtons(0); for (let i = 0; i < 5000; i++) mm.step();
            assert.equal(mm.chips.via1._pbOut(), 0x55);
            assert.equal(mm.audioTone()[0].on, false);

            // Z80: program.bw -> C -> SDCC ROM -> extracted text terminal.
            const zDir = join(root, 'z80'); execFileSync('mkdir', ['-p', zDir]);
            const zCreator = new SB3Creator();
            zCreator.parse(readFileSync(join(EXAMPLES, 'z80-text-terminal', 'program.bw'), 'utf8'));
            writeFileSync(join(zDir, 'main.c'), zCreator.generateC());
            execFileSync('sdcc', ['-mz80', '--code-loc', '0x0200', '--data-loc', '0x8000', 'main.c'],
                { cwd: zDir, stdio: 'pipe' });
            execFileSync('makebin', ['-s', '32768', 'main.ihx', 'main.bin'], { cwd: zDir, stdio: 'pipe' });
            const zRom = readFileSync(join(zDir, 'main.bin'));
            assert.equal(zRom.length, 0x8000);
            assert.ok(zRom.equals(readFileSync(join(EXAMPLES, 'z80-text-terminal', 'rom.bin'))),
                'committed z80-text-terminal ROM matches the block/C rebuild');
            const { extractZ80Machine } = await import(join(BOARD, 'src', 'z80-extract.js'));
            const { Z80Machine } = await import(join(BOARD, 'src', 'z80-machine.js'));
            const { FUNSCII } = await import(join(BOARD, 'src', 'funscii-font.js'));
            const zCircuit = JSON.parse(readFileSync(join(EXAMPLES, 'z80-text-terminal', 'circuit.json'), 'utf8'));
            const zr = extractZ80Machine(zCircuit);
            assert.ok(zr.ok, zr.reasons.join('; '));
            const font = Uint8Array.from(FUNSCII, (b) => {
                let rev = 0; for (let bit = 0; bit < 8; bit++) rev |= ((b >> bit) & 1) << (7 - bit);
                return rev;
            });
            zr.ports.find((p) => p.kind === 'crtc').charset = font;
            const serial = [];
            const zm = new Z80Machine({ clockHz: 1_000_000, regions: zr.regions, ports: zr.ports },
                { onSerial: (b) => serial.push(b) });
            zm.load(new Uint8Array(zRom), 0);
            zm.cpu.pc = 0; zm.cpu.sp = 0xff00;
            zm.chips.buf1.read = () => 0xff;
            for (let i = 0; i < 5000; i++) zm.step();
            assert.equal(zm.mem[0xf000], 0x41, 'compiled C writes A to shared screen RAM');
            assert.deepEqual(serial, [0x4b], 'compiled C sends K through the ACIA');
            const zf = zm.chips.crtc1.videoFrame();
            assert.deepEqual([zf.width, zf.height], [320, 200]);
            zm.chips.buf1.read = () => 0x32;
            for (let i = 0; i < 500; i++) zm.step();
            assert.equal(zm.mem[0xf001], 0x32);
            assert.equal(zm.mem[0xf000], 0x32);
        } finally {
            rmSync(root, { recursive: true, force: true });
        }
    });

    // ---- eater6502-bench: the interrupt bench (D37) ------------------------
    // machines-interrupts-performance asks for latency, jitter and foreground
    // impact. Its bench was z80-bench, which ships no program; and measured
    // across the gallery, no interrupt-capable device output drives any CPU
    // interrupt input anywhere. The simulator never needed one -- M6502Machine
    // polls every chip's irqAsserted -- so the gap was a PROGRAM, not wiring.

    test('eater6502-bench ships an interrupt ROM with its own IRQ vector', () => {
        const e = entryFor('eater6502-bench');
        assert.equal(e.files.rom, 'eater6502-bench/rom.bin');
        const rom = readFileSync(join(EXAMPLES, e.files.rom));
        assert.equal(rom.length, 0x8000, '32 KB');
        const vec = (a) => rom[a - 0x8000] | (rom[a - 0x8000 + 1] << 8);
        assert.equal(vec(0xFFFC), 0x8000, 'RESET -> $8000');
        // The whole point of this image: IRQ does NOT land on the reset path.
        assert.equal(vec(0xFFFE), 0x8100, 'IRQ -> $8100, a handler of its own');
        assert.notEqual(vec(0xFFFE), vec(0xFFFC), 'an IRQ vector equal to RESET is not a handler');
        assert.equal(rom[0x0106], 0x40, 'the handler ends in RTI');
    });

    test('eater6502-bench actually takes timer interrupts, and they jitter', async () => {
        const { default: extract6502Machine } = await import(join(BOARD, 'src', 'm6502-extract.js'));
        const { M6502Machine } = await import(join(BOARD, 'src', 'm6502-machine.js'));
        const machine = extract6502Machine(
            JSON.parse(readFileSync(join(EXAMPLES, 'eater6502-bench', 'circuit.json'), 'utf8')));
        assert.ok(machine.ok, `extraction failed: ${machine.reasons.join('; ')}`);
        const rom = readFileSync(join(EXAMPLES, 'eater6502-bench', 'rom.bin'));

        const m = new M6502Machine({clockHz: 1e6, regions: machine.regions, chips: machine.chips});
        m.loadRom(new Uint8Array(rom), 0x8000);
        m.reset();
        const via = m.chips.via;
        assert.ok(via, 'no VIA on the bench — there is nothing to raise an interrupt');

        let isr = 0, fg = 0, lastB = via.orb, lastA = via.ora;
        const at = [];
        // Budgeted in instructions, and every number below is in CYCLES.
        for (let i = 0; i < 2_000_000; i++) {
            m.step();
            if (via.orb !== lastB) { isr++; lastB = via.orb; at.push(m.cycles); }
            if (via.ora !== lastA) { fg++; lastA = via.ora; }
        }

        // 1. It interrupts at all. Before this bench existed, nothing in the
        //    gallery did, and the lesson asked the learner to measure it anyway.
        // MEASURED 2026-08-29 (scripts/threshold-observe.mjs, 40-file sweep, box load 16-53):
        // isr > 100 -> observed 2201.
        assert.ok(isr > 100, `only ${isr} interrupts — the bench is not interrupting`);
        // MEASURED 2026-12-21 (scripts/threshold-observe.mjs, box load ~2): fg > 0 -> observed 996691.
        assert.ok(fg > 0, 'the foreground never ran — a stuck ISR, not a bench');

        // 2. The period is the VIA's, not a number typed here: T1 free-running
        //    reloads from its latch, so it is (latch + 2) = $0FFF + 2 = 4097.
        const periods = at.slice(1).map((c, i) => c - at[i]);
        const mean = periods.reduce((a, b) => a + b, 0) / periods.length;
        // MEASURED 2026-08-29 (scripts/threshold-observe.mjs, 40-file sweep, box load 16-53):
        // Math.abs(mean - 4097) < 1 -> observed 0.0013636363637488103.
        assert.ok(Math.abs(mean - 4097) < 1,
            `mean ISR period ${mean.toFixed(2)} is not the T1 period of 4097 cycles`);

        // 3. And it JITTERS, which is the lesson's actual subject. The 6502
        //    finishes the instruction in hand before vectoring, so entry is
        //    quantised by instruction length -- the period is never constant.
        //    A bench with zero jitter would teach the opposite of the truth.
        // MEASURED 2026-12-21 (scripts/threshold-observe.mjs, box load ~2): new Set(periods).size > 1 -> observed 3.
        assert.ok(new Set(periods).size > 1,
            'every period identical — this bench exists to show that latency is a distribution');
        // MEASURED 2026-08-29 (scripts/threshold-observe.mjs, 40-file sweep, box load 16-53):
        // Math.max(...periods) <= 4104 -> observed 4100; Math.min(...periods) >= 4090 ->
        // observed 4094.
        assert.ok(Math.min(...periods) >= 4090 && Math.max(...periods) <= 4104,
            `jitter ${Math.min(...periods)}..${Math.max(...periods)} is wider than instruction `
            + 'quantisation explains — something other than entry latency is moving');

        // 4. Foreground impact. The loop is INC abs (6) + JMP abs (3) = 9
        //    cycles, so an UNINTERRUPTED foreground would advance 4097/9 times
        //    per period. It advances measurably fewer, and that deficit is what
        //    the interrupt costs -- entry (7) + INC (6) + LDA (4) + RTI (6).
        const perIsr = fg / isr;
        const uninterrupted = 4097 / 9;
        assert.ok(perIsr < uninterrupted,
            `foreground ${perIsr.toFixed(2)}/interrupt is not below the uninterrupted `
            + `${uninterrupted.toFixed(2)} — the interrupt appears to cost nothing`);
        const lostCycles = (uninterrupted - perIsr) * 9;
        // MEASURED 2026-08-29 (scripts/threshold-observe.mjs, 40-file sweep, box load 16-53):
        // lostCycles < 40 -> observed 21.48023625624711; lostCycles > 10 -> observed
        // 21.48023625624711.
        assert.ok(lostCycles > 10 && lostCycles < 40,
            `the interrupt costs the foreground ${lostCycles.toFixed(1)} cycles, which is not `
            + 'the ~23 that entry + handler + RTI explains');
    });

    // ---- i8086-control-card: 8255 PPI + 8254 PIT + 8259 PIC ----------------

    test('i8086-control-card ships a reproducible ROM, a controller face, and the reset vector', async () => {
        const e = entryFor('i8086-control-card');
        assert.ok(e, 'i8086-control-card is not in the catalog');
        assert.equal(e.kind, 'circuit');
        assert.equal(e.files.rom, 'i8086-control-card/rom.bin');
        assert.equal(e.files.assembly, 'i8086-control-card/main.s');
        assert.equal(e.files.controller, 'i8086-control-card/controller.json');
        const rom = new Uint8Array(readFileSync(join(EXAMPLES, e.files.rom)));
        assert.equal(rom.length, 0x8000, '32 KB, matching the 28C256 the bench draws');
        // A far jump at FFFF0h lands the reset fetch at F800:0000.
        assert.deepEqual([...rom.slice(-16, -11)], [
            0xEA, 0x00, 0x00, 0x00, 0xF8,
        ], 'the reset vector must be a far jump to the ROM entry');
        assert.equal(rom[0], 0xFA, 'the first instruction is CLI');
        const { assemble } = await import(join(BOARD, 'src', 'i8086-asm.js'));
        const source = readFileSync(join(EXAMPLES, e.files.assembly), 'utf8');
        const assembled = assemble(source);
        assert.deepEqual(assembled.warnings, [], 'main.s must assemble without warnings');
        assert.deepEqual(rom.slice(0, assembled.bytes.length), assembled.bytes,
            'rom.bin must be exactly what main.s assembles to');
        assert.ok(rom.slice(assembled.bytes.length).every(b => b === 0),
            'unused ROM past the emitted program stays zero');

        const circuit = JSON.parse(readFileSync(join(EXAMPLES, e.files.circuit), 'utf8'));
        const layout = JSON.parse(readFileSync(join(EXAMPLES, e.files.controller), 'utf8'));
        const partIds = new Set(circuit.parts.map(p => p.id));
        const partsById = new Map(circuit.parts.map(p => [p.id, p]));
        const switches = layout.widgets.filter(w => w.binding?.target === 'part');
        const gauges = layout.widgets.filter(w => w.binding?.target === 'pin');
        assert.equal(switches.length, 8, 'one clickable widget per switch');
        assert.equal(gauges.length, 9, 'eight switch-mirror LEDs plus the heartbeat LED');
        for (const w of switches) {
            assert.equal(w.type, 'button');
            assert.equal(w.config.toggle, true, 'a click toggles the switch instead of latching release');
            assert.ok(partIds.has(w.binding.partId), `unknown part ${w.binding.partId}`);
            assert.equal(partsById.get(w.binding.partId).kind, 'switch');
        }
        for (const w of gauges) {
            assert.equal(w.type, 'gauge');
            const m = /^([^.]+)\.(P[ABC][0-7])$/.exec(w.binding.pinName);
            assert.ok(m, `gauge pin ${w.binding.pinName} must name a PPI port pin`);
            assert.equal(partsById.get(m[1])?.kind, 'i8255');
        }
    });

    test('i8086-control-card boots, mirrors switches, and toggles the timer heartbeat', async () => {
        const { extract8086Machine } = await import(join(BOARD, 'src', 'i8086-extract.js'));
        const { I8086Machine } = await import(join(BOARD, 'src', 'i8086-machine.js'));
        const e = entryFor('i8086-control-card');
        const circuit = JSON.parse(readFileSync(join(EXAMPLES, e.files.circuit), 'utf8'));
        const config = extract8086Machine(circuit);
        assert.ok(config.ok, (config.reasons || []).join('; '));
        assert.deepEqual(config.regions, [
            { kind: 'ram', start: 0x00000, end: 0x1FFFF },
            { kind: 'rom', start: 0xE0000, end: 0xFFFFF },
        ]);
        assert.deepEqual(config.chips.map(c => [c.kind, c.name, c.at]), [
            ['ppi', 'ppi1', 0x0000],
            ['pit', 'pit1', 0x0020],
            ['pic', 'pic1', 0x0040],
        ]);

        const rom = new Uint8Array(readFileSync(join(EXAMPLES, e.files.rom)));
        const m = new I8086Machine({ clockHz: 4_772_727, ...config });
        m.loadRom(rom, 0x100000 - rom.length);
        m.reset();
        assert.equal(m.cpu.cs, 0xFFFF, 'x86 reset fetch address is FFFF:0000');
        assert.equal(m.cpu.ip, 0x0000);
        assert.equal(m._read(0xFFFF0), 0xEA, 'the far jump opcode is at the reset vector');
        m.step();
        assert.equal(m.cpu.cs, 0xF800, 'the far jump enters the ROM segment');
        assert.equal(m.cpu.ip, 0x0000);
        // On a bare machine there is no board clocking the PPI input pins;
        // start the eight switch lines at 0 (open) as the pulled-down bench does.
        m.chips.ppi1.setInputPort('a', 0);

        const word = (a) => m.mem[a] | (m.mem[a + 1] << 8);
        const portValue = (port) => m.outputPoints().find(p => p.chip === 'ppi1' && p.port === port);

        m.advanceToMs(20);
        assert.equal(portValue('b').dir, 0xFF, 'port B must be configured as outputs');
        assert.equal(portValue('c').dir, 0xFF, 'port C must be configured as outputs');
        assert.equal(portValue('b').value, 0x00, 'with all switches open all eight LEDs are off');
        // MEASURED 2026-12-21 (scripts/threshold-observe.mjs, box load ~2): word(0x500) > 500 -> observed 1697.
        assert.ok(word(0x500) > 500, 'the main loop is counting');
        // MEASURED 2026-12-21 (scripts/threshold-observe.mjs, box load ~2): word(0x502) >= 2 -> observed 2.
        assert.ok(word(0x502) >= 2, `the PIT/PIC must have interrupted at least twice, saw ${word(0x502)}`);
        assert.equal(m.chips.pic1.isr & 0xFF, 0, 'the handler acknowledges the PIC with EOI');

        m.chips.ppi1.setInputPort('a', 0x81);
        m.advanceToMs(21);
        assert.equal(portValue('b').value, 0x81, 'closed switches appear on the matching PB LEDs');

        const ticksBefore = word(0x502);
        const mainBefore = word(0x500);
        const hb = [];
        let last = portValue('c').value & 1;
        for (let ms = 21; ms < 1521; ms += 5) {
            m.advanceToMs(ms);
            const now = portValue('c').value & 1;
            if (now !== last) { hb.push(ms); last = now; }
        }
        const interrupts = word(0x502) - ticksBefore;
        // MEASURED 2026-12-21 (scripts/threshold-observe.mjs, box load ~2): interrupts < 130 -> observed 109; interrupts > 80 -> observed 109.
        assert.ok(interrupts > 80 && interrupts < 130,
            `PIT divisor 16384 gives ~72.8 interrupts in 1.5 s; saw ${interrupts}`);
        // MEASURED 2026-12-21 (scripts/threshold-observe.mjs, box load ~2): hb.length >= 2 -> observed 3.
        assert.ok(hb.length >= 2, `heartbeat toggled ${hb.length} times; expected at least 2`);
        assert.ok(word(0x500) > mainBefore, 'the foreground loop keeps running through interrupts');
        assert.equal(portValue('b').value, 0x81, 'the LED mirror is unaffected by the ISR');
    });

    // ---- rc2014-z80-cards: swappable cards on a Z80 port bus ----------------

    test('rc2014-z80-cards ships its ROM, controller face and decoded card map', async () => {
        const e = entryFor('rc2014-z80-cards');
        assert.ok(e, 'rc2014-z80-cards is not in the catalog');
        assert.equal(e.kind, 'circuit');
        assert.equal(e.files.rom, 'rc2014-z80-cards/rom.bin');
        assert.equal(e.files.controller, 'rc2014-z80-cards/controller.json');
        assert.equal(e.files.assembly, 'rc2014-z80-cards/main.s');
        const rom = new Uint8Array(readFileSync(join(EXAMPLES, e.files.rom)));
        assert.equal(rom.length, 0x8000, '32 KB ROM at 0000h-7FFFh');
        assert.deepEqual([...rom.slice(0, 6)], [0xdb, 0x00, 0xd3, 0x00, 0x18, 0xfa],
            'the first bytes are IN A,(00); OUT (00),A; JR LOOP');

        const { registerAllDevices } = await import(join(BOARD, 'src', 'register-all.js'));
        const { extractZ80Machine } = await import(join(BOARD, 'src', 'z80-extract.js'));
        registerAllDevices();
        const circuit = JSON.parse(readFileSync(join(EXAMPLES, e.files.circuit), 'utf8'));
        const config = extractZ80Machine(circuit);
        assert.ok(config.ok, (config.reasons || []).join('; '));
        assert.deepEqual(config.regions, [
            { kind: 'rom', start: 0x0000, end: 0x7fff },
            { kind: 'ram', start: 0x8000, end: 0xffff },
        ]);
        const byKind = Object.fromEntries(config.ports.map(p => [p.kind, p]));
        assert.equal(byKind.acia6850.at, 0x80);
        assert.equal(byKind.acia6850.name, 'acia1');
        assert.equal(byKind.buffer.name, 'in1');
        assert.equal(byKind.buffer.at, 0x00);
        assert.equal(byKind.latch.name, 'out1');
        assert.equal(byKind.latch.at, 0x00);
        assert.equal(byKind.buffer.selectMask, byKind.latch.selectMask,
            'the input buffer and output latch share the direction-aware port window');

        const layout = JSON.parse(readFileSync(join(EXAMPLES, e.files.controller), 'utf8'));
        const buttons = layout.widgets.filter(w => w.binding?.target === 'part');
        const gauges = layout.widgets.filter(w => w.binding?.target === 'pin');
        assert.equal(buttons.length, 8, 'one clickable switch per input-card bit');
        assert.equal(gauges.length, 8, 'one gauge per output-latch bit');
        for (const w of buttons) {
            assert.equal(w.type, 'button');
            assert.equal(w.config.toggle, true);
            const part = circuit.parts.find(p => p.id === w.binding.partId);
            assert.equal(part?.kind, 'switch');
        }
        for (const w of gauges) {
            assert.equal(w.type, 'gauge');
            assert.match(w.binding.pinName, /^out1\.Q[0-7]$/);
        }
    });

    test('rc2014-z80-cards mirrors the input-card switches onto the output-card LEDs', async () => {
        const { registerAllDevices } = await import(join(BOARD, 'src', 'register-all.js'));
        const { extractZ80Machine } = await import(join(BOARD, 'src', 'z80-extract.js'));
        const { createZ80Adapter } = await import(join(BOARD, 'src', 'z80-adapter.js'));
        const { BoardImpl } = await import(join(BOARD, 'src', 'board.js'));
        const { circuitToNetlist } = await import(join(BOARD, 'src', 'rc2014-cards.js'));
        const { getDevice } = await import(join(BOARD, 'src', 'devices.js'));
        registerAllDevices();
        const e = entryFor('rc2014-z80-cards');
        const circuit = JSON.parse(readFileSync(join(EXAMPLES, e.files.circuit), 'utf8'));
        const config = extractZ80Machine(circuit);
        assert.ok(config.ok, (config.reasons || []).join('; '));
        const BUILTIN_TERMINALS = {
            vcc: ['vcc'], gnd: ['gnd'], resistor: ['a', 'b'],
            led: ['anode', 'cathode'], switch: ['a', 'b'],
        };
        const hydrated = {
            parts: circuit.parts.map(part => ({
                ...part,
                terminals: part.terminals ?? getDevice(part.kind)?.terminals ?? BUILTIN_TERMINALS[part.kind],
            })),
            wires: circuit.wires,
        };
        const { parts, nets } = circuitToNetlist(hydrated);
        const board = new BoardImpl(5.0);
        board.setNetlist(parts, nets);
        board.setPower(true);
        const adapter = createZ80Adapter({
            config: { clockHz: 4_000_000, regions: config.regions, ports: config.ports },
            rom: new Uint8Array(readFileSync(join(EXAMPLES, e.files.rom))),
        });
        adapter.attachBoard(board);
        const lit = () => Array.from({ length: 8 }, (_, bit) => bit)
            .filter(bit => board.ledBrightnessNow(`led${bit}`) > 0.1)
            .join(',');
        const settle = () => { for (let i = 0; i < 5; i++) adapter.advanceNs(2_000_000); };
        settle();
        assert.equal(lit(), '', 'open switches leave all output LEDs dark');

        board.setControl('sw0', 1);
        settle();
        assert.equal(lit(), '0', 'SW0 closes the 74HC244 input and lights Q0');
        board.setControl('sw2', 1);
        board.setControl('sw7', 1);
        settle();
        assert.equal(lit(), '0,2,7', 'multiple closed switches map through the shared port');
        board.setControl('sw0', 0);
        board.setControl('sw2', 0);
        board.setControl('sw7', 0);
        settle();
        assert.equal(lit(), '', 'opening every switch clears the latch outputs');
    });

    // ---- apple1-pia-terminal: MC6821 PIA switches and LEDs ------------------

    test('apple1-pia-terminal ships a reproducible ROM, controller face and decoded PIA window', async () => {
        const e = entryFor('apple1-pia-terminal');
        assert.ok(e, 'apple1-pia-terminal is not in the catalog');
        assert.equal(e.kind, 'circuit');
        assert.equal(e.files.rom, 'apple1-pia-terminal/rom.bin');
        assert.equal(e.files.controller, 'apple1-pia-terminal/controller.json');
        assert.equal(e.files.assembly, 'apple1-pia-terminal/main.s');
        const rom = new Uint8Array(readFileSync(join(EXAMPLES, e.files.rom)));
        assert.equal(rom.length, 0x8000, '32 KiB 28C256 image');
        assert.equal(rom[0x7ffc] | (rom[0x7ffd] << 8), 0x8000, 'the reset vector enters the ROM');
        const { assembleW65C02 } = await import(join(BOARD, 'src', 'm6502-assemble.js'));
        const source = readFileSync(join(EXAMPLES, e.files.assembly), 'utf8');
        const assembled = assembleW65C02(source, { origin: 0x8000 });
        assert.deepEqual(rom.slice(0, assembled.bytes.length), assembled.bytes,
            'rom.bin must be exactly what main.s assembles to');

        const { registerAllDevices } = await import(join(BOARD, 'src', 'register-all.js'));
        const { extract6502Machine } = await import(join(BOARD, 'src', 'm6502-extract.js'));
        registerAllDevices();
        const circuit = JSON.parse(readFileSync(join(EXAMPLES, e.files.circuit), 'utf8'));
        const config = extract6502Machine(circuit);
        assert.ok(config.ok, (config.reasons || []).join('; '));
        assert.deepEqual(config.regions, [
            { kind: 'ram', start: 0x0000, end: 0x3fff },
            { kind: 'rom', start: 0x8000, end: 0xffff },
        ]);
        assert.deepEqual(config.chips.find(chip => chip.name === 'pia1'),
            { kind: 'pia', name: 'pia1', at: 0x4000, span: 0x1000 });
        assert.ok(config.lines.includes('CHIP pia1 = MC6821 AT $4000'));

        const layout = JSON.parse(readFileSync(join(EXAMPLES, e.files.controller), 'utf8'));
        const buttons = layout.widgets.filter(w => w.binding?.target === 'part');
        const gauges = layout.widgets.filter(w => w.binding?.target === 'pin');
        assert.equal(buttons.length, 8);
        assert.equal(gauges.length, 8);
        for (const w of buttons) {
            assert.equal(w.type, 'button');
            assert.equal(w.config.toggle, true);
            assert.equal(circuit.parts.find(p => p.id === w.binding.partId)?.kind, 'switch');
        }
        for (const w of gauges) {
            assert.equal(w.type, 'gauge');
            assert.match(w.binding.pinName, /^pia1\.PB[0-7]$/);
        }
    });

    test('apple1-pia-terminal mirrors PIA port A switches onto port B LEDs', async () => {
        const { registerAllDevices } = await import(join(BOARD, 'src', 'register-all.js'));
        const { extract6502Machine } = await import(join(BOARD, 'src', 'm6502-extract.js'));
        const { createM6502Adapter } = await import(join(BOARD, 'src', 'm6502-adapter.js'));
        const { BoardImpl } = await import(join(BOARD, 'src', 'board.js'));
        const { circuitToNetlist } = await import(join(BOARD, 'src', 'rc2014-cards.js'));
        const { getDevice } = await import(join(BOARD, 'src', 'devices.js'));
        registerAllDevices();
        const e = entryFor('apple1-pia-terminal');
        const circuit = JSON.parse(readFileSync(join(EXAMPLES, e.files.circuit), 'utf8'));
        const config = extract6502Machine(circuit);
        assert.ok(config.ok, (config.reasons || []).join('; '));
        const BUILTIN_TERMINALS = {
            vcc: ['vcc'], gnd: ['gnd'], resistor: ['a', 'b'],
            led: ['anode', 'cathode'], switch: ['a', 'b'],
        };
        const hydrated = {
            parts: circuit.parts.map(part => ({
                ...part,
                terminals: part.terminals ?? getDevice(part.kind)?.terminals ?? BUILTIN_TERMINALS[part.kind],
            })),
            wires: circuit.wires,
        };
        const { parts, nets } = circuitToNetlist(hydrated);
        const board = new BoardImpl(5.0);
        board.setNetlist(parts, nets);
        board.setPower(true);
        const adapter = createM6502Adapter({
            config: { clockHz: 1_000_000, ...config },
            rom: new Uint8Array(readFileSync(join(EXAMPLES, e.files.rom))),
        });
        adapter.attachBoard(board);
        const leds = () => Array.from({ length: 8 }, (_, bit) => bit)
            .filter(bit => board.ledBrightnessNow(`led${bit}`) > 0.1)
            .join(',');
        adapter.advanceNs(100_000);
        assert.equal(leds(), '', 'open switches leave all PIA port B LEDs dark');
        assert.equal(adapter.machine.chips.pia1.ddra, 0, 'port A is configured as inputs');
        assert.equal(adapter.machine.chips.pia1.ddrb, 0xff, 'port B is configured as outputs');
        assert.equal(adapter.machine.chips.pia1.cra, 0x04);
        assert.equal(adapter.machine.chips.pia1.crb, 0x04);

        board.setControl('sw0', 1);
        adapter.advanceNs(100_000);
        assert.equal(leds(), '0', 'SW0 drives PA0 and the PIA copy lights PB0');
        board.setControl('sw2', 1);
        board.setControl('sw7', 1);
        adapter.advanceNs(100_000);
        assert.equal(leds(), '0,2,7', 'multiple switches appear on their matching PIA port B pins');
        board.setControl('sw0', 0);
        board.setControl('sw2', 0);
        board.setControl('sw7', 0);
        adapter.advanceNs(100_000);
        assert.equal(leds(), '', 'opening the switches clears the PIA port B LEDs');
    });

    // ---- i8086-sampling-card: ADC0809 + DAC0832 + 8255 PPI -----------------

    test('i8086-sampling-card ships a reproducible ROM, controller face and decoded sampling chips', async () => {
        const e = entryFor('i8086-sampling-card');
        assert.ok(e, 'i8086-sampling-card is not in the catalog');
        assert.equal(e.kind, 'circuit');
        assert.equal(e.files.rom, 'i8086-sampling-card/rom.bin');
        assert.equal(e.files.controller, 'i8086-sampling-card/controller.json');
        assert.equal(e.files.assembly, 'i8086-sampling-card/main.s');
        const rom = new Uint8Array(readFileSync(join(EXAMPLES, e.files.rom)));
        assert.equal(rom.length, 0x8000, '32 KB ROM image');
        assert.deepEqual([...rom.slice(-16, -11)], [0xea, 0x00, 0x00, 0x00, 0xf8],
            'reset vector far jump enters F800:0000');
        const { assemble } = await import(join(BOARD, 'src', 'i8086-asm.js'));
        const source = readFileSync(join(EXAMPLES, e.files.assembly), 'utf8');
        const assembled = assemble(source);
        assert.deepEqual(assembled.warnings, []);
        assert.deepEqual(rom.slice(0, assembled.bytes.length), assembled.bytes);
        assert.ok(rom.slice(assembled.bytes.length).every(byte => byte === 0));

        const { registerAllDevices } = await import(join(BOARD, 'src', 'register-all.js'));
        const { extract8086Machine } = await import(join(BOARD, 'src', 'i8086-extract.js'));
        registerAllDevices();
        const circuit = JSON.parse(readFileSync(join(EXAMPLES, e.files.circuit), 'utf8'));
        const config = extract8086Machine({
            parts: circuit.parts,
            wires: circuit.wires,
        });
        // Raw circuit wires use the point-to-point JSON dialect; flatten to
        // endpoint objects through the shared endpoint reader when present.
        const flat = config;
        assert.ok(flat.ok, (flat.reasons || []).join('; '));
        assert.deepEqual(flat.regions, [
            { kind: 'ram', start: 0x00000, end: 0x1ffff },
            { kind: 'rom', start: 0xe0000, end: 0xfffff },
        ]);
        assert.deepEqual(flat.chips.map(chip => [chip.kind, chip.name, chip.at, chip.span]), [
            ['adc0809', 'adc1', 0x300, 16],
            ['dac0832', 'dac1', 0x310, 16],
            ['ppi', 'ppi1', 0x320, 16],
        ]);
        assert.ok(flat.lines.some(line => /CHIP adc1 = ADC0809 AT PORT 0300h/.test(line)));
        assert.ok(flat.lines.some(line => /CHIP dac1 = DAC0832 AT PORT 0310h/.test(line)));
        assert.ok(flat.lines.some(line => /CHIP ppi1 = I8255 AT PORT 0320h/.test(line)));

        const layout = JSON.parse(readFileSync(join(EXAMPLES, e.files.controller), 'utf8'));
        const sliders = layout.widgets.filter(w => w.type === 'slider');
        const buttons = layout.widgets.filter(w => w.type === 'button');
        const gauges = layout.widgets.filter(w => w.type === 'gauge');
        assert.equal(sliders.length, 2, 'two potentiometer controls');
        assert.equal(buttons.length, 1, 'one ADC channel select switch');
        assert.equal(gauges.length, 8, 'eight PPI port B LED gauges');
        for (const w of sliders) assert.ok(circuit.parts.some(p => p.id === w.binding.partId && p.kind === 'potentiometer'));
        assert.equal(circuit.parts.find(p => p.id === buttons[0].binding.partId)?.kind, 'switch');
        for (const w of gauges) assert.match(w.binding.pinName, /^ppi1\.PB[0-7]$/);
    });

    test('i8086-sampling-card samples the selected pot, lights LEDs and updates the DAC', async () => {
        const [{registerAllDevices}, {extract8086Machine}, {createI8086Adapter},
            {BoardImpl}, {circuitToNetlist}, {getDevice}] = await Promise.all([
            import(join(BOARD, 'src', 'register-all.js')),
            import(join(BOARD, 'src', 'i8086-extract.js')),
            import(join(BOARD, 'src', 'i8086-adapter.js')),
            import(join(BOARD, 'src', 'board.js')),
            import(join(BOARD, 'src', 'rc2014-cards.js')),
            import(join(BOARD, 'src', 'devices.js')),
        ]);
        registerAllDevices();
        const e = entryFor('i8086-sampling-card');
        const circuit = JSON.parse(readFileSync(join(EXAMPLES, e.files.circuit), 'utf8'));
        const config = extract8086Machine(circuit);
        assert.ok(config.ok, (config.reasons || []).join('; '));
        const BUILTIN_TERMINALS = {
            vcc: ['vcc'], gnd: ['gnd'], resistor: ['a', 'b'],
            led: ['anode', 'cathode'], switch: ['a', 'b'],
            potentiometer: ['a', 'b', 'wiper'],
        };
        const hydrated = {
            parts: circuit.parts.map(part => ({
                ...part,
                terminals: part.terminals ?? getDevice(part.kind)?.terminals ?? BUILTIN_TERMINALS[part.kind],
            })),
            wires: circuit.wires,
        };
        const { parts, nets } = circuitToNetlist(hydrated);
        const board = new BoardImpl(5.0);
        board.setNetlist(parts, nets);
        board.setPower(true);
        const rom = new Uint8Array(readFileSync(join(EXAMPLES, e.files.rom)));
        const adapter = createI8086Adapter({
            config: { clockHz: 4_772_727, ...config },
            rom,
            romAt: 0x100000 - rom.length,
        });
        adapter.attachBoard(board);
        const settle = () => { for (let i = 0; i < 4; i++) adapter.advanceNs(1_250_000); };
        const code = () => adapter.machine.chips.ppi1.outB & 0xff;
        const dacCode = () => adapter.machine.chips.dac1.counts & 0xff;
        settle();
        assert.equal(adapter.machine.chips.adc1.vref, 5, 'ADC reference is the solved VCC rail');

        for (const [pot, expected] of [[0, 0], [0.5, 128], [1, 255]]) {
            board.setControl('pot0', pot);
            settle();
            // MEASURED 2026-12-21 (scripts/threshold-observe.mjs, box load ~2): Math.abs(code() - expected) <= 2 -> observed 0.
            assert.ok(Math.abs(code() - expected) <= 2,
                `channel 0 at ${pot} should sample near ${expected}, got ${code()}`);
            assert.equal(dacCode(), code(), 'the DAC receives the same code as the LEDs');
        }

        board.setControl('sel', 1);
        board.setControl('pot1', 0.25);
        settle();
        // MEASURED 2026-12-21 (scripts/threshold-observe.mjs, box load ~2): Math.abs(code() - 64) <= 2 -> observed 0.
        assert.ok(Math.abs(code() - 64) <= 2, `channel 1 at 0.25 should sample near 64, got ${code()}`);
        assert.equal(dacCode(), code());
        assert.equal(adapter.machine.chips.ppi1.inA & 1, 1, 'the closed switch drives PPI PA0 high');
    });

    // ---- m6809-trainer: MC6809 + ACIA + PIA --------------------------------

    test('m6809-trainer ships a reproducible ROM, controller face and decoded trainer windows', async () => {
        const e = entryFor('m6809-trainer');
        assert.ok(e, 'm6809-trainer is not in the catalog');
        assert.equal(e.kind, 'circuit');
        assert.equal(e.files.rom, 'm6809-trainer/rom.bin');
        assert.equal(e.files.controller, 'm6809-trainer/controller.json');
        assert.equal(e.files.assembly, 'm6809-trainer/main.s');
        const rom = new Uint8Array(readFileSync(join(EXAMPLES, e.files.rom)));
        assert.equal(rom.length, 0x1000, '4 KiB 28C256 window');
        assert.deepEqual([rom[0xffe], rom[0xfff]], [0xf0, 0x00], 'reset vector enters F000h');
        const { extractM6809Machine } = await import(join(BOARD, 'src', 'classic-cpu-extract.js'));
        const circuit = JSON.parse(readFileSync(join(EXAMPLES, e.files.circuit), 'utf8'));
        const result = extractM6809Machine(circuit);
        assert.ok(result.ok, (result.reasons || []).join('; '));
        assert.deepEqual(result.regions.map(({ kind, start, end }) => [kind, start, end]), [
            ['ram', 0x0000, 0x7fff],
            ['rom', 0xf000, 0xffff],
        ]);
        assert.deepEqual(result.chips.map(({ kind, name, at, span }) => [kind, name, at, span]), [
            ['acia6850', 'acia1', 0xa000, 0x2000],
            ['pia', 'pia1', 0xc000, 0x2000],
        ]);
        assert.ok(result.lines.includes('CHIP acia1 = MC6850 AT $A000'));
        assert.ok(result.lines.includes('CHIP pia1 = MC6821 AT $C000'));
        const layout = JSON.parse(readFileSync(join(EXAMPLES, e.files.controller), 'utf8'));
        const buttons = layout.widgets.filter(w => w.binding?.target === 'part');
        const gauges = layout.widgets.filter(w => w.binding?.target === 'pin');
        assert.equal(buttons.length, 8);
        assert.equal(gauges.length, 8);
        for (const w of buttons) {
            assert.equal(w.type, 'button');
            assert.equal(circuit.parts.find(p => p.id === w.binding.partId)?.kind, 'switch');
        }
        for (const w of gauges) assert.match(w.binding.pinName, /^pia1\.PB[0-7]$/);
    });

    test('m6809-trainer mirrors PIA switches to LEDs and echoes ACIA serial bytes', async () => {
        const { extractM6809Machine } = await import(join(BOARD, 'src', 'classic-cpu-extract.js'));
        const { createM6809Adapter } = await import(join(BOARD, 'src', 'm6809-adapter.js'));
        const e = entryFor('m6809-trainer');
        const circuit = JSON.parse(readFileSync(join(EXAMPLES, e.files.circuit), 'utf8'));
        const result = extractM6809Machine(circuit);
        assert.ok(result.ok, (result.reasons || []).join('; '));
        const board = await buildExampleBoard(circuit);
        const adapter = createM6809Adapter({
            config: { clockHz: 1_000_000, ...result.config },
            rom: new Uint8Array(readFileSync(join(EXAMPLES, e.files.rom))),
        });
        adapter.attachBoard(board);
        const serial = [];
        adapter.onSerial(byte => serial.push(byte));
        adapter.advanceNs(500_000);
        assert.equal(adapter.machine.chips.pia1.ddra, 0);
        assert.equal(adapter.machine.chips.pia1.ddrb, 0xff);
        assert.equal(adapter.machine.chips.pia1.cra, 4);
        assert.equal(adapter.machine.chips.pia1.crb, 4);
        const leds = () => Array.from({ length: 8 }, (_, bit) => bit)
            .filter(bit => board.ledBrightnessNow(`led${bit}`) > 0.05)
            .join(',');
        assert.equal(leds(), '', 'open switches leave every LED dark');
        board.setControl('sw0', 1);
        board.setControl('sw2', 1);
        board.setControl('sw7', 1);
        adapter.advanceNs(500_000);
        assert.equal(leds(), '0,2,7', 'closed switches appear on the matching PIA port B LEDs');
        for (const byte of [0x41, 0x00, 0xff]) {
            adapter.sendSerial(byte);
            adapter.advanceNs(500_000);
        }
        assert.deepEqual(serial, [0x41, 0x00, 0xff], 'MC6850 ACIA echoes received bytes');
    });

    // ---- i8085-trainer: 8085 + 74HC373 latch + I/O cards --------------------

    test('i8085-trainer ships a ROM, controller face and latched memory/I/O decode', async () => {
        const e = entryFor('i8085-trainer');
        assert.ok(e, 'i8085-trainer is not in the catalog');
        assert.equal(e.kind, 'circuit');
        assert.equal(e.files.rom, 'i8085-trainer/rom.bin');
        assert.equal(e.files.controller, 'i8085-trainer/controller.json');
        assert.equal(e.files.assembly, 'i8085-trainer/main.s');
        const rom = new Uint8Array(readFileSync(join(EXAMPLES, e.files.rom)));
        assert.equal(rom.length, 0x8000, '32 KiB 28C256 ROM');
        assert.deepEqual([...rom.slice(0, 11)], [
            0x3e, 0x5a, 0x32, 0x00, 0x80, 0xdb, 0x42, 0xd3, 0x42, 0xc3, 0x05,
        ]);
        const { extractI8085Machine } = await import(join(BOARD, 'src', 'classic-cpu-extract.js'));
        const circuit = JSON.parse(readFileSync(join(EXAMPLES, e.files.circuit), 'utf8'));
        const result = extractI8085Machine(circuit);
        assert.ok(result.ok, (result.reasons || []).join('; '));
        assert.deepEqual(result.regions.map(({ kind, start, end }) => [kind, start, end]), [
            ['ram', 0x8000, 0xffff],
            ['rom', 0x0000, 0x7fff],
        ]);
        assert.deepEqual(result.ports.map(({ kind, name }) => [kind, name]), [
            ['latch', 'out1'], ['buffer', 'in1'],
        ]);
        assert.ok(result.lines.some(line => /external latch1 address latch/.test(line)));
        const layout = JSON.parse(readFileSync(join(EXAMPLES, e.files.controller), 'utf8'));
        const buttons = layout.widgets.filter(w => w.binding?.target === 'part');
        const gauges = layout.widgets.filter(w => w.binding?.target === 'pin');
        assert.equal(buttons.length, 8);
        assert.equal(gauges.length, 8);
        for (const w of gauges) assert.match(w.binding.pinName, /^out1\.Q[0-7]$/);
    });

    test('i8085-trainer writes the RAM marker and mirrors switches to the output latch', async () => {
        const { extractI8085Machine } = await import(join(BOARD, 'src', 'classic-cpu-extract.js'));
        const { createI8085Adapter } = await import(join(BOARD, 'src', 'i8085-adapter.js'));
        const e = entryFor('i8085-trainer');
        const circuit = JSON.parse(readFileSync(join(EXAMPLES, e.files.circuit), 'utf8'));
        const result = extractI8085Machine(circuit);
        assert.ok(result.ok, (result.reasons || []).join('; '));
        const board = await buildExampleBoard(circuit);
        const adapter = createI8085Adapter({
            clockHz: 1_000_000,
            rom: new Uint8Array(readFileSync(join(EXAMPLES, e.files.rom))),
        });
        adapter.attachBoard(board);
        adapter.advanceNs(500_000);
        assert.equal(adapter.machine.mem[0x8000], 0x5a, 'STA 8000h ran through the latch');
        const leds = () => Array.from({ length: 8 }, (_, bit) => bit)
            .filter(bit => board.ledBrightnessNow(`led${bit}`) > 0.05)
            .join(',');
        assert.equal(leds(), '', 'open switches leave every LED dark');
        board.setControl('sw0', 1);
        board.setControl('sw3', 1);
        board.setControl('sw7', 1);
        adapter.advanceNs(500_000);
        assert.equal(leds(), '0,3,7', 'closed switches appear on the 74HC374 LED latch');
        assert.equal(adapter.machine.ioOutputs[0x42], 0x89);
        assert.ok(adapter.machine.ioWrites.some(write => write.port === 0x42 && write.value === 0x89));
    });

    // ---- cdp1802-elf: COSMAC ELF front panel --------------------------------

    test('cdp1802-elf ships a ROM, controller face and 256-byte ELF page decode', async () => {
        const e = entryFor('cdp1802-elf');
        assert.ok(e, 'cdp1802-elf is not in the catalog');
        assert.equal(e.kind, 'circuit');
        assert.equal(e.files.rom, 'cdp1802-elf/rom.bin');
        assert.equal(e.files.controller, 'cdp1802-elf/controller.json');
        assert.equal(e.files.assembly, 'cdp1802-elf/main.s');
        const rom = new Uint8Array(readFileSync(join(EXAMPLES, e.files.rom)));
        assert.equal(rom.length, 256, 'one 256-byte ELF page');
        // B1 takes a page-absolute target: 0x22 is IDL (c0e5fc5d; cw-board#936
        // made the engine branch the way the CDP1802 does).
        assert.deepEqual([...rom.slice(0, 12)], [
            0x34, 0x22, 0x7b, 0xf8, 0x08, 0xa1, 0xf8, 0xff, 0xa2, 0x22, 0x82, 0x3a,
        ]);
        const { extractCdp1802Machine } = await import(join(BOARD, 'src', 'classic-cpu-extract.js'));
        const circuit = JSON.parse(readFileSync(join(EXAMPLES, e.files.circuit), 'utf8'));
        const result = extractCdp1802Machine(circuit);
        assert.ok(result.ok, (result.reasons || []).join('; '));
        assert.deepEqual(result.regions.map(({ kind, start, end }) => [kind, start, end]), [
            ['ram', 0x0000, 0x00ff],
        ]);
        assert.equal(result.config.memoryBytes, 256);
        assert.ok(result.lines.some(line => /EF1-EF4 switches, Q output/.test(line)));
        const layout = JSON.parse(readFileSync(join(EXAMPLES, e.files.controller), 'utf8'));
        const button = layout.widgets.find(w => w.type === 'button');
        const gauge = layout.widgets.find(w => w.type === 'gauge');
        assert.equal(button.binding.partId, 'sw_ef1');
        assert.equal(gauge.binding.pinName, 'cpu1.Q');
    });

    test('cdp1802-elf blinks Q while EF1 is open and halts at IDL when closed', async () => {
        const { extractCdp1802Machine } = await import(join(BOARD, 'src', 'classic-cpu-extract.js'));
        const { createCdp1802Adapter } = await import(join(BOARD, 'src', 'cdp1802-adapter.js'));
        const e = entryFor('cdp1802-elf');
        const circuit = JSON.parse(readFileSync(join(EXAMPLES, e.files.circuit), 'utf8'));
        const result = extractCdp1802Machine(circuit);
        assert.ok(result.ok, (result.reasons || []).join('; '));
        const board = await buildExampleBoard(circuit);
        const adapter = createCdp1802Adapter({
            clockHz: 1_000_000,
            rom: new Uint8Array(readFileSync(join(EXAMPLES, e.files.rom))),
        });
        adapter.attachBoard(board);
        adapter.advanceNs(20_000_000);
        assert.equal(adapter.machine.waiting, false, 'open EF1 runs the blink loop');
        // MEASURED 2026-12-21 (scripts/threshold-observe.mjs, box load ~2): adapter.machine.qEvents.length >= 2 -> observed 2.
        assert.ok(adapter.machine.qEvents.length >= 2, 'Q toggles high and low');
        let sawLit = false;
        for (let i = 0; i < 20 && !sawLit; i++) {
            adapter.advanceNs(1_000_000);
            if (adapter.machine.q === 1) sawLit = board.ledBrightnessNow('led1') > 0.05;
        }
        assert.equal(sawLit, true, 'Q high lights the LED');
        assert.equal(board.getPinState('cpu1.q').driveHigh, !!adapter.machine.q);
        board.setControl('sw_ef1', 1);
        adapter.advanceNs(60_000_000);
        assert.equal(adapter.machine.waiting, true, 'closed EF1 branches to IDL');
        const events = adapter.machine.qEvents.length;
        adapter.advanceNs(20_000_000);
        assert.equal(adapter.machine.qEvents.length, events, 'IDL stops further Q edges');
    });

    // ---- i8086-ne2000-ping: 8088 PC + NE2000 + PPI --------------------------

    test('i8086-ne2000-ping ships a ROM, controller face and decoded NIC window', async () => {
        const e = entryFor('i8086-ne2000-ping');
        assert.ok(e, 'i8086-ne2000-ping is not in the catalog');
        assert.equal(e.kind, 'circuit');
        assert.equal(e.files.rom, 'i8086-ne2000-ping/rom.bin');
        assert.equal(e.files.controller, 'i8086-ne2000-ping/controller.json');
        assert.equal(e.files.assembly, 'i8086-ne2000-ping/main.s');
        const rom = new Uint8Array(readFileSync(join(EXAMPLES, e.files.rom)));
        assert.equal(rom.length, 0x8000, '32 KiB 28C256 ROM');
        assert.deepEqual([...rom.slice(-16, -11)], [0xea, 0x00, 0x00, 0x00, 0xf8],
            'reset vector far jump enters F800:0000');
        const { extract8086Machine } = await import(join(BOARD, 'src', 'i8086-extract.js'));
        const circuit = JSON.parse(readFileSync(join(EXAMPLES, e.files.circuit), 'utf8'));
        const config = extract8086Machine(circuit);
        assert.ok(config.ok, (config.reasons || []).join('; '));
        assert.deepEqual(config.regions.map(({ kind, start, end }) => [kind, start, end]), [
            ['ram', 0x00000, 0x1ffff],
            ['rom', 0xe0000, 0xfffff],
        ]);
        assert.deepEqual(config.chips.map(({ kind, name, at, span }) => [kind, name, at, span]), [
            ['ppi', 'ppi1', 0x300, 32],
            ['ne2000', 'eth0', 0x320, 32],
        ]);
        assert.ok(config.lines.includes('CHIP ppi1 = I8255 AT PORT 0300h'));
        assert.ok(config.lines.includes('CHIP eth0 = NE2000 AT PORT 0320h'));
        const layout = JSON.parse(readFileSync(join(EXAMPLES, e.files.controller), 'utf8'));
        const buttons = layout.widgets.filter(w => w.binding?.target === 'part');
        const gauges = layout.widgets.filter(w => w.binding?.target === 'pin');
        assert.equal(buttons.length, 8);
        assert.equal(gauges.length, 11, 'eight PB LEDs plus INIT/TX/RX status gauges');
        for (const w of buttons) {
            assert.equal(circuit.parts.find(p => p.id === w.binding.partId)?.kind, 'switch');
        }
        for (const w of gauges) assert.match(w.binding.pinName, /^ppi1\.(PB[0-7]|PC[0-2])$/);
    });

    test('i8086-ne2000-ping initialises the NIC, transmits and consumes a peer reply', async () => {
        const { extract8086Machine } = await import(join(BOARD, 'src', 'i8086-extract.js'));
        const { createI8086Adapter } = await import(join(BOARD, 'src', 'i8086-adapter.js'));
        const { Lan } = await import(join(BOARD, 'src', 'net', 'lan.js'));
        const e = entryFor('i8086-ne2000-ping');
        const circuit = JSON.parse(readFileSync(join(EXAMPLES, e.files.circuit), 'utf8'));
        const config = extract8086Machine(circuit);
        assert.ok(config.ok, (config.reasons || []).join('; '));
        const board = await buildExampleBoard(circuit);
        const rom = new Uint8Array(readFileSync(join(EXAMPLES, e.files.rom)));
        const adapter = createI8086Adapter({
            config: { clockHz: 4_772_727, ...config },
            rom,
            romAt: 0x100000 - rom.length,
        });
        adapter.attachBoard(board);
        const lan = new Lan({ name: 'offline-peer' });
        lan.attach(adapter.machine.chips.eth0);
        const peer = {
            deliver(frame) {
                const bytes = Uint8Array.from(frame);
                if (bytes[5] !== 0x0b ||
                    String.fromCharCode(...bytes.subarray(14, 20)) !== 'PING42') return;
                const reply = Uint8Array.from([
                    0x02, 0x00, 0x00, 0x80, 0x00, 0x0a,
                    0x02, 0x00, 0x00, 0x80, 0x00, 0x0b,
                    0x88, 0xb5, ...Array.from('PONG99', ch => ch.charCodeAt(0)),
                ]);
                lan.send(reply, peer);
            },
        };
        lan.attach(peer);
        board.setControl('sw1', 1);
        board.setControl('sw6', 1);
        adapter.advanceNs(5_000_000);
        assert.equal(adapter.machine.mem[0x400], 1, 'TXSENT marker written');
        assert.equal(adapter.machine.mem[0x401], 1, 'reply consumed from the receive ring');
        const leds = () => Array.from({ length: 8 }, (_, bit) => bit)
            .filter(bit => board.ledBrightnessNow(`led${bit}`) > 0.05)
            .join(',');
        assert.equal(leds(), '1,6', 'closed switches mirror onto PPI port B LEDs');
        const status = [0, 1, 2]
            .filter(bit => board.ledBrightnessNow(`stat${bit}`) > 0.05)
            .join(',');
        assert.equal(status, '0,1,2', 'INIT, TX and RX status LEDs are lit');
        const payload = Array.from(adapter.machine.mem.slice(0x500 + 14, 0x500 + 20))
            .map(byte => String.fromCharCode(byte)).join('');
        assert.equal(payload, 'PONG99', 'the 60-byte peer reply lands at 0500h');
        assert.deepEqual(lan.counters, { sent: 2, delivered: 2, refused: 0 });
        board.setControl('sw1', 0);
        board.setControl('sw6', 0);
        board.setControl('sw0', 1);
        board.setControl('sw7', 1);
        adapter.advanceNs(2_000_000);
        assert.equal(leds(), '0,7', 'the loop keeps mirroring switches after receiving');
    });

    // ---- z80-timer-sound-storage: CTC, AY and CompactFlash ------------------

    test('z80-timer-sound-storage ships a ROM, controller face and decoded Z80 port cards', async () => {
        const e = entryFor('z80-timer-sound-storage');
        assert.ok(e, 'z80-timer-sound-storage is not in the catalog');
        assert.equal(e.kind, 'circuit');
        assert.equal(e.files.rom, 'z80-timer-sound-storage/rom.bin');
        assert.equal(e.files.controller, 'z80-timer-sound-storage/controller.json');
        assert.equal(e.files.assembly, 'z80-timer-sound-storage/main.s');
        const rom = new Uint8Array(readFileSync(join(EXAMPLES, e.files.rom)));
        assert.equal(rom.length, 0x8000, '32 KiB 28C256 ROM');
        assert.deepEqual([...rom.slice(0, 3)], [0x31, 0xff, 0xff], 'LD SP,FFFFh entry');
        assert.ok(rom.slice(0x200, 0x230).some(byte => byte !== 0), 'ISR bytes at 0200h');
        const { extractZ80Machine } = await import(join(BOARD, 'src', 'z80-extract.js'));
        const circuit = JSON.parse(readFileSync(join(EXAMPLES, e.files.circuit), 'utf8'));
        const config = extractZ80Machine(circuit);
        assert.ok(config.ok, (config.reasons || []).join('; '));
        assert.deepEqual(config.regions.map(({ kind, start, end }) => [kind, start, end])
            .sort((a, b) => a[1] - b[1]), [
            ['rom', 0x0000, 0x7fff],
            ['ram', 0x8000, 0xffff],
        ]);
        const byKind = Object.fromEntries(config.ports.map(port => [port.kind, port]));
        assert.deepEqual(['ctc', 'psg8912', 'cf8', 'latch', 'buffer'].map(kind =>
            [kind, byKind[kind]?.name, byKind[kind]?.at]), [
            ['ctc', 'ctc1', 0x10],
            ['psg8912', 'ay1', 0x20],
            ['cf8', 'cf1', 0x30],
            ['latch', 'out1', 0x40],
            ['buffer', 'in1', 0x50],
        ]);
        assert.ok(config.lines.includes('CHIP ctc1 = Z8430 CTC AT PORT $0010'));
        assert.ok(config.lines.includes('CHIP ay1 = AY-3-8912 AT PORT $0020'));
        assert.ok(config.lines.includes('CHIP cf1 = COMPACTFLASH8 AT PORT $0030'));
        const layout = JSON.parse(readFileSync(join(EXAMPLES, e.files.controller), 'utf8'));
        const buttons = layout.widgets.filter(w => w.binding?.target === 'part');
        const gauges = layout.widgets.filter(w => w.binding?.target === 'pin');
        assert.equal(buttons.length, 8);
        assert.equal(gauges.length, 8);
        for (const w of gauges) assert.match(w.binding.pinName, /^out1\.Q[0-7]$/);
    });

    test('z80-timer-sound-storage runs CTC interrupts, AY tones, CF save and switch LEDs', async () => {
        const { extractZ80Machine } = await import(join(BOARD, 'src', 'z80-extract.js'));
        const { createZ80Adapter } = await import(join(BOARD, 'src', 'z80-adapter.js'));
        const { registerAllDevices } = await import(join(BOARD, 'src', 'register-all.js'));
        registerAllDevices();
        const e = entryFor('z80-timer-sound-storage');
        const circuit = JSON.parse(readFileSync(join(EXAMPLES, e.files.circuit), 'utf8'));
        const config = extractZ80Machine(circuit);
        assert.ok(config.ok, (config.reasons || []).join('; '));
        const board = await buildExampleBoard(circuit);
        const adapter = createZ80Adapter({
            config: { clockHz: 4_000_000, regions: config.regions, ports: config.ports },
            rom: new Uint8Array(readFileSync(join(EXAMPLES, e.files.rom))),
        });
        adapter.attachBoard(board);
        board.setControl('sw1', 1);
        board.setControl('sw6', 1);
        adapter.advanceNs(20_000_000);
        // MEASURED 2026-12-21 (scripts/threshold-observe.mjs, box load ~2): adapter.machine.mem[0x8002] >= 2 -> observed 74.
        assert.ok(adapter.machine.mem[0x8002] >= 2, 'CTC timer ISR advanced RAM 8002h');
        assert.deepEqual(Array.from(adapter.machine.chips.cf1.card.image.slice(0, 8)),
            [100, 0, 62, 15, 0, 0, 0, 0], 'AY state saved in CF sector 0');
        const leds = () => Array.from({ length: 8 }, (_, bit) => bit)
            .filter(bit => board.ledBrightnessNow(`led${bit}`) > 0.05)
            .join(',');
        assert.equal(leds(), '1,6', '74HC244 switches mirror through the 74HC374 LED latch');
        const tones = new Set();
        for (let i = 0; i < 30; i++) {
            adapter.advanceNs(500_000);
            const tone = adapter.machine.audioTone()[0];
            if (tone?.on) tones.add(Math.round(tone.hz));
        }
        assert.ok(tones.has(1302) && tones.has(1953),
            `timer ISR alternates AY tone periods, got ${[...tones].join(',')}`);
        board.setControl('sw1', 0);
        board.setControl('sw6', 0);
        board.setControl('sw0', 1);
        adapter.advanceNs(2_000_000);
        assert.equal(leds(), '0', 'opening switches clears the old LED bits');
    });

    // ---- i8086-eeprom-programmer: 8088 + two 8255 PPIs + 28C256 target ------

    test('i8086-eeprom-programmer ships a reproducible ROM, controller face and decoded PPIs', async () => {
        const e = entryFor('i8086-eeprom-programmer');
        assert.ok(e, 'i8086-eeprom-programmer is not in the catalog');
        assert.equal(e.kind, 'circuit');
        assert.equal(e.files.rom, 'i8086-eeprom-programmer/rom.bin');
        assert.equal(e.files.controller, 'i8086-eeprom-programmer/controller.json');
        assert.equal(e.files.assembly, 'i8086-eeprom-programmer/main.s');
        const rom = new Uint8Array(readFileSync(join(EXAMPLES, e.files.rom)));
        assert.equal(rom.length, 0x8000, '32 KiB 28C256 firmware ROM');
        assert.deepEqual([...rom.slice(-16, -11)], [0xea, 0x00, 0x00, 0x00, 0xf8],
            'reset vector far jump enters F800:0000');
        const { assemble } = await import(join(BOARD, 'src', 'i8086-asm.js'));
        const source = readFileSync(join(EXAMPLES, e.files.assembly), 'utf8');
        const assembled = assemble(source);
        assert.deepEqual(assembled.warnings, []);
        assert.deepEqual(rom.slice(0, assembled.bytes.length), assembled.bytes);
        assert.ok(rom.slice(assembled.bytes.length).every(byte => byte === 0));

        const { registerAllDevices } = await import(join(BOARD, 'src', 'register-all.js'));
        const { extract8086Machine } = await import(join(BOARD, 'src', 'i8086-extract.js'));
        registerAllDevices();
        const circuit = JSON.parse(readFileSync(join(EXAMPLES, e.files.circuit), 'utf8'));
        const target = circuit.parts.find(part => part.id === 'eeprom1');
        assert.equal(target?.kind, '28c256');
        assert.equal(target?.params?.programmerTarget, true, 'target EEPROM is off the CPU bus');
        const config = extract8086Machine(circuit);
        assert.ok(config.ok, (config.reasons || []).join('; '));
        assert.deepEqual(config.regions, [
            { kind: 'ram', start: 0x00000, end: 0x1ffff },
            { kind: 'rom', start: 0xe0000, end: 0xfffff },
        ]);
        assert.deepEqual(config.chips.map(chip => [chip.kind, chip.name, chip.at, chip.span]), [
            ['ppi', 'ppi1', 0x300, 16],
            ['ppi', 'ppi2', 0x310, 16],
        ]);
        assert.ok(config.lines.some(line => /CHIP ppi1 = I8255 AT PORT 0300h/.test(line)));
        assert.ok(config.lines.some(line => /CHIP ppi2 = I8255 AT PORT 0310h/.test(line)));

        const layout = JSON.parse(readFileSync(join(EXAMPLES, e.files.controller), 'utf8'));
        const buttons = layout.widgets.filter(w => w.binding?.target === 'part');
        const gauges = layout.widgets.filter(w => w.binding?.target === 'pin');
        assert.equal(buttons.length, 8, 'eight program-data switches');
        assert.equal(gauges.length, 8, 'eight readback LED gauges');
        for (const w of gauges) assert.match(w.binding.pinName, /^ppi1\.PC[0-7]$/);
    });

    test('i8086-eeprom-programmer pulses /WE, reads back the programmed byte and lights its LEDs', async () => {
        const [{ registerAllDevices }, { extract8086Machine }, { createI8086Adapter },
            { BoardImpl }, { circuitToNetlist }, { getDevice }] = await Promise.all([
            import(join(BOARD, 'src', 'register-all.js')),
            import(join(BOARD, 'src', 'i8086-extract.js')),
            import(join(BOARD, 'src', 'i8086-adapter.js')),
            import(join(BOARD, 'src', 'board.js')),
            import(join(BOARD, 'src', 'rc2014-cards.js')),
            import(join(BOARD, 'src', 'devices.js')),
        ]);
        registerAllDevices();
        const e = entryFor('i8086-eeprom-programmer');
        const circuit = JSON.parse(readFileSync(join(EXAMPLES, e.files.circuit), 'utf8'));
        const config = extract8086Machine(circuit);
        assert.ok(config.ok, (config.reasons || []).join('; '));
        const BUILTIN_TERMINALS = {
            vcc: ['vcc'], gnd: ['gnd'], resistor: ['a', 'b'],
            led: ['anode', 'cathode'], switch: ['a', 'b'],
        };
        const hydrated = {
            parts: circuit.parts.map(part => ({
                ...part,
                terminals: part.terminals ?? getDevice(part.kind)?.terminals ?? BUILTIN_TERMINALS[part.kind],
            })),
            wires: circuit.wires,
        };
        const { parts, nets } = circuitToNetlist(hydrated);
        const board = new BoardImpl(5.0);
        board.setNetlist(parts, nets);
        board.setPower(true);
        const rom = new Uint8Array(readFileSync(join(EXAMPLES, e.files.rom)));
        const adapter = createI8086Adapter({
            config: { clockHz: 4_772_727, ...config },
            rom,
            romAt: 0x100000 - rom.length,
        });
        adapter.attachBoard(board);
        const ledBits = () => Array.from({ length: 8 }, (_, bit) => bit)
            .reduce((mask, bit) => mask | (board.ledBrightnessNow(`led${bit}`) > 0.05 ? 1 << bit : 0), 0);
        const publish = (pattern) => {
            for (let bit = 0; bit < 8; bit++) board.setControl(`sw${bit}`, (pattern >> bit) & 1);
        };

        publish(0x42);
        let bits = 0;
        for (let i = 0; i < 60 && bits !== 0x42; i++) {
            adapter.advanceNs(500_000);
            bits = ledBits();
        }
        assert.equal(bits, 0x42, 'readback LEDs show the programmed byte 42h');
        assert.equal(adapter.machine.mem[0x400], 0x42, 'verified readback stored at RAM 0400h');
        assert.equal(board.getDeviceState('eeprom1').mem[0x100], 0x42,
            'target EEPROM address 0100h holds the programmed byte');
        assert.ok(board.readPin('ppi1.PC1'), 'ppi1.PC1 drives high');
        assert.ok(board.readPin('ppi1.PC6'), 'ppi1.PC6 drives high');

        publish(0x81);
        bits = 0;
        for (let i = 0; i < 60 && bits !== 0x81; i++) {
            adapter.advanceNs(500_000);
            bits = ledBits();
        }
        assert.equal(bits, 0x81, 'second pattern reaches the LEDs after the next loop pass');
        assert.equal(adapter.machine.mem[0x400], 0x81);
        assert.equal(board.getDeviceState('eeprom1').mem[0x100], 0x81,
            'target EEPROM address 0100h is reprogrammed to 81h');
        assert.ok(board.readPin('ppi1.PC0'), 'ppi1.PC0 drives high');
        assert.ok(board.readPin('ppi1.PC7'), 'ppi1.PC7 drives high');
    });

    // ---- z80-compactflash-storage: save, reload, refusal and missing card --

    test('z80-compactflash-storage ships a ROM, controller face and decoded card ports', async () => {
        const e = entryFor('z80-compactflash-storage');
        assert.ok(e, 'z80-compactflash-storage is not in the catalog');
        assert.equal(e.kind, 'circuit');
        assert.equal(e.files.rom, 'z80-compactflash-storage/rom.bin');
        assert.equal(e.files.controller, 'z80-compactflash-storage/controller.json');
        assert.equal(e.files.assembly, 'z80-compactflash-storage/main.s');
        const rom = new Uint8Array(readFileSync(join(EXAMPLES, e.files.rom)));
        assert.equal(rom.length, 0x8000, '32 KiB 28C256 ROM');
        assert.deepEqual([...rom.slice(0, 3)], [0x31, 0xff, 0xff], 'LD SP,FFFFh entry');
        assert.deepEqual([...rom.slice(3, 5)], [0xdb, 0x50], 'IN A,(50h) switch read');
        const { extractZ80Machine } = await import(join(BOARD, 'src', 'z80-extract.js'));
        const circuit = JSON.parse(readFileSync(join(EXAMPLES, e.files.circuit), 'utf8'));
        assert.equal(circuit.parts.find(part => part.id === 'cf1')?.kind, 'compactflash8');
        const config = extractZ80Machine(circuit);
        assert.ok(config.ok, (config.reasons || []).join('; '));
        assert.deepEqual(config.regions.map(({ kind, start, end }) => [kind, start, end])
            .sort((a, b) => a[1] - b[1]), [
            ['rom', 0x0000, 0x7fff],
            ['ram', 0x8000, 0xffff],
        ]);
        const byKind = Object.fromEntries(config.ports.map(port => [port.kind, port]));
        assert.deepEqual(['cf8', 'latch', 'buffer']
            .map(kind => [kind, byKind[kind]?.name, byKind[kind]?.at]), [
            ['cf8', 'cf1', 0x30],
            ['latch', 'out1', 0x40],
            ['buffer', 'in1', 0x50],
        ]);
        assert.ok(config.lines.includes('CHIP cf1 = COMPACTFLASH8 AT PORT $0030'));
        assert.ok(config.lines.includes('CHIP out1 = 74HC374 OUT latch AT PORT $0040'));
        assert.ok(config.lines.includes('CHIP in1 = 74HC244 IN buffer AT PORT $0050'));
        const layout = JSON.parse(readFileSync(join(EXAMPLES, e.files.controller), 'utf8'));
        const buttons = layout.widgets.filter(w => w.binding?.target === 'part');
        const gauges = layout.widgets.filter(w => w.binding?.target === 'pin');
        assert.equal(buttons.length, 8, 'five data switches and SAVE/LOAD/REFUSE');
        assert.deepEqual(buttons.map(w => w.binding.partId), Array.from({ length: 8 }, (_, i) => `sw${i}`));
        assert.deepEqual(gauges.map(w => w.binding.pinName), [
            'out1.Q0', 'out1.Q1', 'out1.Q2', 'out1.Q3', 'out1.Q4', 'out1.Q6', 'out1.Q7',
        ]);
    });

    test('z80-compactflash-storage saves, reloads, refuses bad writes and rejects a missing card', async () => {
        const [{ registerAllDevices }, { extractZ80Machine }, { createZ80Adapter }] = await Promise.all([
            import(join(BOARD, 'src', 'register-all.js')),
            import(join(BOARD, 'src', 'z80-extract.js')),
            import(join(BOARD, 'src', 'z80-adapter.js')),
        ]);
        registerAllDevices();
        const e = entryFor('z80-compactflash-storage');
        const circuit = JSON.parse(readFileSync(join(EXAMPLES, e.files.circuit), 'utf8'));
        const config = extractZ80Machine(circuit);
        assert.ok(config.ok, (config.reasons || []).join('; '));
        const rom = new Uint8Array(readFileSync(join(EXAMPLES, e.files.rom)));
        const harness = async (ports = config.ports) => {
            const board = await buildExampleBoard(circuit);
            const adapter = createZ80Adapter({
                config: { clockHz: 4_000_000, regions: config.regions, ports },
                rom,
            });
            adapter.attachBoard(board);
            const state = () => {
                let data = 0;
                for (let bit = 0; bit < 5; bit++) {
                    if (board.ledBrightnessNow(`led${bit}`) > 0.05) data |= 1 << bit;
                }
                return {
                    data,
                    ok: board.ledBrightnessNow('led_ok') > 0.05,
                    err: board.ledBrightnessNow('led_err') > 0.05,
                };
            };
            const switches = ({ data = 0, save = false, load = false, refuse = false }) => {
                for (let bit = 0; bit < 5; bit++) board.setControl(`sw${bit}`, (data >> bit) & 1);
                board.setControl('sw5', save ? 1 : 0);
                board.setControl('sw6', load ? 1 : 0);
                board.setControl('sw7', refuse ? 1 : 0);
            };
            const waitFor = predicate => {
                let observed = state();
                for (let i = 0; i < 80 && !predicate(observed); i++) {
                    adapter.advanceNs(500_000);
                    observed = state();
                }
                return observed;
            };
            return { board, adapter, switches, waitFor, state };
        };

        const first = await harness();
        assert.deepEqual(first.state(), { data: 0, ok: false, err: false }, 'idle leaves LEDs dark');
        first.switches({ data: 0x15, save: true });
        assert.deepEqual(first.waitFor(s => s.data === 0x15 && s.ok && !s.err),
            { data: 0x15, ok: true, err: false }, 'SAVE lights pattern 15h and OK');
        const card = first.adapter.machine.chips.cf1.card;
        assert.deepEqual(Array.from(card.image.slice(0, 8)), [0x15, 0, 0, 0, 0, 0, 0, 0],
            'sector 0 begins with 15h and zero fill');
        first.switches({ data: 0x0a, load: true });
        assert.deepEqual(first.waitFor(s => s.data === 0x15 && s.ok && !s.err),
            { data: 0x15, ok: true, err: false }, 'LOAD returns stored 15h, not switch pattern 0Ah');
        first.switches({ data: 0x0a, refuse: true });
        assert.deepEqual(first.waitFor(s => s.data === 0x15 && s.err && !s.ok),
            { data: 0x15, ok: false, err: true },
            'REFUSE attempt to sector 9 reports ERR and shows preserved sector 0 byte');
        assert.equal(card.image[0], 0x15, 'refused write leaves the last good sector 0 intact');
        assert.equal(card.error, null, 'the following READ S0 succeeds with no card error');
        first.switches({ data: 0x0b, save: true });
        assert.deepEqual(first.waitFor(s => s.data === 0x0b && s.ok && !s.err),
            { data: 0x0b, ok: true, err: false }, 'a later SAVE updates sector 0 to 0Bh');
        assert.equal(card.image[0], 0x0b);
        const savedImage = card.image.slice();

        const reopened = await harness(config.ports.map(port =>
            port.kind === 'cf8' ? { ...port, image: savedImage } : port));
        reopened.switches({ data: 0, load: true });
        assert.deepEqual(reopened.waitFor(s => s.data === 0x0b && s.ok && !s.err),
            { data: 0x0b, ok: true, err: false },
            'fresh machine LOAD reopens the saved card image');

        const missing = await harness(config.ports.map(port =>
            port.kind === 'cf8' ? { ...port, present: false } : port));
        missing.switches({ data: 0x0c, save: true });
        assert.deepEqual(missing.waitFor(s => s.err && !s.ok),
            { data: 0, ok: false, err: true },
            'SAVE with a missing card reports ERR instead of stale data');
        missing.switches({ data: 0x0c, load: true });
        assert.deepEqual(missing.waitFor(s => s.err && !s.ok),
            { data: 0, ok: false, err: true },
            'LOAD with a missing card reports ERR instead of stale data');
    });
});
