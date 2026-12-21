// LAB-25 real BoardImpl op-amp + R + C MNA first-order bench, published as a
// gallery lesson with an input-step and high-gain control.
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { requireSiblings, siblingGuardTest } from './helpers/siblings.mjs';
import { injectEngine } from '../scripts/lib/engine-surface.mjs';

const gate = requireSiblings('bw-board', 'bw-circuit-ui');
siblingGuardTest(gate, 'the leaky-integrator lesson scenario');
const SKIP = gate.skip || false;
let Circuit;
if (!SKIP) ({ Circuit } = await injectEngine({ board: gate.paths['bw-board'], cui: gate.paths['bw-circuit-ui'] }));

const EXAMPLES = join(import.meta.dirname, '..', 'examples');
const TAU_MS = 2;

function loadBench () {
    const json = JSON.parse(readFileSync(join(EXAMPLES, 'lab25-leaky-integrator', 'circuit.json'), 'utf8'));
    const circuit = Circuit.fromJSON(json);
    const board = circuit.board;
    const netOf = (part, terminal) => {
        const net = board.getNets().find(n => n.terminals.some(t => t.part === part && t.terminal === terminal));
        assert.ok(net, `missing net for ${part}.${terminal}`);
        return net.id;
    };
    const output = () => board.nodeVoltage(netOf('U1', '1_out'));
    const summing = () => board.nodeVoltage(netOf('U1', '1_neg'));
    const capacitor = () => board.getCapVoltage('CF');
    let tMs = 0;
    const run = ms => {
        tMs += ms;
        board.advanceTo(BigInt(Math.round(tMs * 1e6)));
        const failure = board.transientAnalysisStatus().failure;
        assert.equal(failure, null, `solver failed at ${tMs} ms: ${failure?.reason}`);
        return { output: output(), summing: summing(), capacitor: capacitor() };
    };
    const step = on => circuit.setControl('sw_in', on ? 1 : 0);
    const gain = on => circuit.setControl('sw_gain', on ? 1 : 0);
    return { circuit, board, run, step, gain, output };
}

const close = (actual, expected, tolerance, label) =>
    assert.ok(Math.abs(actual - expected) <= tolerance,
        `${label}: ${actual.toFixed(4)} vs ${expected.toFixed(4)} (tol ${tolerance})`);

describe('lab25-leaky-integrator behaves as documented', { skip: SKIP }, () => {
    test('Controller buttons and status face drive the input step and high-gain switches', () => {
        const layout = JSON.parse(readFileSync(join(EXAMPLES, 'lab25-leaky-integrator', 'controller.json'), 'utf8'));
        assert.equal(layout.mode, 'play');
        const buttons = layout.widgets.filter(w => w.type === 'button');
        assert.deepEqual(buttons.map(w => [w.name, w.binding.partId]),
            [['Input step', 'sw_in'], ['High gain', 'sw_gain']]);
        const bench = loadBench();
        // MEASURED 2026-12-21 (scripts/threshold-observe.mjs, box load ~2): Math.abs(bench.output()) < 0.01 -> observed 0.00005.
        assert.ok(Math.abs(bench.output()) < 0.01, 'open switches leave output at 0 V');
        // MEASURED 2026-12-21 (scripts/threshold-observe.mjs, box load ~2): Math.abs(bench.run(0.1).summing) < 0.01 -> observed 0.00005.
        assert.ok(Math.abs(bench.run(0.1).summing) < 0.01, 'inverting input is a virtual ground');
    });

    test('a -1 V input step follows 1 - exp(-t/tau) at one and two time constants', () => {
        const bench = loadBench();
        bench.run(0.1);
        bench.step(true);
        const atTau = bench.run(TAU_MS);
        close(atTau.output, 1 - Math.exp(-1), 0.03, 'step at 1 tau');
        const atTwoTau = bench.run(TAU_MS);
        close(atTwoTau.output, 1 - Math.exp(-2), 0.03, 'step at 2 tau');
        // MEASURED 2026-12-21 (scripts/threshold-observe.mjs, box load ~2): Math.abs(atTwoTau.capacitor + atTwoTau.output) < 0.02 -> observed 0.0000701.
        assert.ok(Math.abs(atTwoTau.capacitor + atTwoTau.output) < 0.02,
            'feedback capacitor stores the output voltage with the virtual ground at 0 V');

        const fine = loadBench();
        fine.run(0.1);
        fine.step(true);
        for (let i = 0; i < 8; i++) fine.run(TAU_MS / 8);
        close(fine.run(0).output, atTau.output, 0.02, 'finer substeps agree with the same 2 ms step');
    });

    test('opening the input decays exponentially with the same time constant', () => {
        const bench = loadBench();
        bench.run(0.1);
        bench.step(true);
        bench.run(20); // settle near +1 V
        const start = bench.output();
        close(start, 1, 0.02, 'settled step value');
        bench.step(false);
        const afterOne = bench.run(TAU_MS).output;
        close(afterOne / start, Math.exp(-1), 0.04, 'decay ratio at 1 tau');
        bench.run(TAU_MS);
        const afterTwo = bench.output();
        close(afterTwo / start, Math.exp(-2), 0.04, 'decay ratio at 2 tau');
        assert.ok(afterTwo < afterOne && afterOne < start);
    });

    test('high gain saturates the LM358 output below the +5 V rail and holds', () => {
        const bench = loadBench();
        bench.run(0.1);
        bench.step(true);
        bench.gain(true);
        bench.run(20);
        const saturated = bench.output();
        // MEASURED 2026-12-21 (scripts/threshold-observe.mjs, box load ~2): saturated < 4.5 -> observed 3.37; saturated > 3.0 -> observed 3.37.
        assert.ok(saturated > 3.0 && saturated < 4.5,
            `output should clamp below +5 V rail, got ${saturated}`);
        bench.run(10);
        close(bench.output(), saturated, 0.01, 'saturated output remains clamped');
        bench.gain(false);
        bench.step(false);
        bench.run(TAU_MS);
        assert.ok(bench.output() < saturated - 1, 'releasing both inputs lets the clamped output decay');
    });
});
