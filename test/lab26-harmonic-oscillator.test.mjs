// LAB-26 real BoardImpl three-op-amp + R + C MNA harmonic oscillator.
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { requireSiblings, siblingGuardTest } from './helpers/siblings.mjs';
import { injectEngine } from '../scripts/lib/engine-surface.mjs';

const gate = requireSiblings('bw-board', 'bw-circuit-ui');
siblingGuardTest(gate, 'the harmonic-oscillator lesson scenario');
const SKIP = gate.skip || false;
let Circuit;
if (!SKIP) ({ Circuit } = await injectEngine({ board: gate.paths['bw-board'], cui: gate.paths['bw-circuit-ui'] }));

const EXAMPLES = join(import.meta.dirname, '..', 'examples');
const R_OHMS = 10_000;
const C_FARADS = 8e-8;
const PERIOD_MS = 2 * Math.PI * R_OHMS * C_FARADS * 1000;

function fresh() {
    const json = JSON.parse(readFileSync(join(EXAMPLES, 'lab26-harmonic-oscillator', 'circuit.json'), 'utf8'));
    const circuit = Circuit.fromJSON(json);
    const board = circuit.board;
    const netOf = (part, terminal) => {
        const net = board.getNets().find(n => n.terminals.some(t => t.part === part && t.terminal === terminal));
        assert.ok(net, `missing net for ${part}.${terminal}`);
        return net.id;
    };
    const x = () => board.nodeVoltage(netOf('U1', '1_out'));
    const v = () => board.nodeVoltage(netOf('U1', '2_out'));
    let tMs = 0;
    const run = ms => {
        tMs += ms;
        board.advanceTo(BigInt(Math.round(tMs * 1e6)));
        const failure = board.transientAnalysisStatus().failure;
        assert.equal(failure, null, `solver failed at ${tMs} ms: ${failure?.reason}`);
        return { x: x(), v: v() };
    };
    const kick = (ms = 100) => {
        run(0.1);
        circuit.setControl('sw_kick', 1);
        run(ms);
        circuit.setControl('sw_kick', 0);
    };
    const damping = on => circuit.setControl('sw_damp', on ? 1 : 0);
    return { circuit, board, run, kick, damping, x, v };
}

describe('lab26-harmonic-oscillator behaves as documented', { skip: SKIP }, () => {
    test('Controller face and circuit expose Kick, Damping and the scope probe', () => {
        const layout = JSON.parse(readFileSync(join(EXAMPLES, 'lab26-harmonic-oscillator', 'controller.json'), 'utf8'));
        assert.equal(layout.mode, 'play');
        const buttons = layout.widgets.filter(w => w.type === 'button');
        assert.deepEqual(buttons.map(w => [w.name, w.binding.partId]),
            [['Kick', 'sw_kick'], ['Damping', 'sw_damp']]);
        assert.equal(buttons[0].config.toggle, false, 'Kick is momentary');
        assert.equal(buttons[1].config.toggle, true, 'Damping latches');
        const circuit = JSON.parse(readFileSync(join(EXAMPLES, 'lab26-harmonic-oscillator', 'circuit.json'), 'utf8'));
        assert.ok(circuit.parts.some(p => p.kind === 'lm324'));
        assert.ok(circuit.parts.some(p => p.kind === 'oscilloscope'));
        const bench = fresh();
        // MEASURED 2026-12-21 (scripts/threshold-observe.mjs, box load ~2): Math.abs(bench.run(0.1).x) < 0.01 -> observed 0.0000533.
        assert.ok(Math.abs(bench.run(0.1).x) < 0.01, 'rest state is near 0 V');
    });

    test('kick starts a free oscillation with period 2*pi*R*C and constant amplitude', () => {
        const bench = fresh();
        bench.kick(100);
        const dt = 0.25;
        const samples = [];
        for (let i = 0; i < 120; i++) samples.push({ t: i * dt, ...bench.run(dt) });
        const crossings = [];
        for (let i = 1; i < samples.length; i++) {
            const a = samples[i - 1], b = samples[i];
            if (a.x <= 0 && b.x > 0) {
                crossings.push(a.t + (b.t - a.t) * (-a.x) / (b.x - a.x));
            }
        }
        // MEASURED 2026-12-21 (scripts/threshold-observe.mjs, box load ~2): crossings.length >= 3 -> observed 6.
        assert.ok(crossings.length >= 3, 'recorded several rising zero crossings');
        const periods = crossings.slice(1).map((t, i) => t - crossings[i]);
        const average = periods.reduce((a, b) => a + b, 0) / periods.length;
        // MEASURED 2026-12-21 (scripts/threshold-observe.mjs, box load ~2): Math.abs(average - PERIOD_MS) / PERIOD_MS < 0.025 -> observed 0.000407.
        assert.ok(Math.abs(average - PERIOD_MS) / PERIOD_MS < 0.025,
            `period ${average.toFixed(3)} ms vs 2*pi*R*C ${PERIOD_MS.toFixed(3)} ms`);
        const amplitude = arr => Math.max(...arr.map(s => Math.abs(s.x)));
        const early = amplitude(samples.slice(0, 40));
        const late = amplitude(samples.slice(80));
        // MEASURED 2026-12-21 (scripts/threshold-observe.mjs, box load ~2): early < 0.6 -> observed 0.37; early > 0.2 -> observed 0.37.
        assert.ok(early > 0.2 && early < 0.6, `kick gives usable amplitude, got ${early}`);
        // MEASURED 2026-12-21 (scripts/threshold-observe.mjs, box load ~2): Math.abs(early - late) / early < 0.12 -> observed 0.0031.
        assert.ok(Math.abs(early - late) / early < 0.12,
            `undamped amplitude stays constant: ${early} -> ${late}`);
        const vPeak = Math.max(...samples.map(s => Math.abs(s.v)));
        assert.ok(vPeak > early * 0.7 && vPeak < early * 1.3,
            `velocity and position amplitudes match: x=${early}, v=${vPeak}`);
    });

    test('Damping resistor 50 kOhm gives zeta=0.1 and decays the envelope per cycle', () => {
        const bench = fresh();
        bench.kick(100);
        bench.damping(true);
        const dt = 0.25;
        const samples = [];
        for (let i = 0; i < 120; i++) samples.push({ t: i * dt, ...bench.run(dt) });
        const peaks = [];
        for (let i = 1; i < samples.length - 1; i++) {
            const a = samples[i - 1], b = samples[i], c = samples[i + 1];
            if (b.x > 0 && b.x >= a.x && b.x > c.x && b.x > 0.01) peaks.push(b.x);
        }
        // MEASURED 2026-12-21 (scripts/threshold-observe.mjs, box load ~2): peaks.length >= 3 -> observed 5.
        assert.ok(peaks.length >= 3, `recorded positive peaks: ${peaks.length}`);
        const ratio = peaks[1] / peaks[0];
        const expected = Math.exp(-2 * Math.PI * 0.1);
        // MEASURED 2026-12-21 (scripts/threshold-observe.mjs, box load ~2): Math.abs(ratio - expected) < 0.1 -> observed 0.00437.
        assert.ok(Math.abs(ratio - expected) < 0.1,
            `envelope ratio per cycle ${ratio.toFixed(3)} vs exp(-2*pi*0.1)=${expected.toFixed(3)}`);
        assert.ok(peaks.at(-1) < peaks[0] * 0.35, 'damped oscillation decays across cycles');
    });
});
