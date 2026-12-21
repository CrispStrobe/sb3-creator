// LAB-32 line-following robot built from three analog sensors, LM393
// comparators, 74HC32 OR gates, an H-bridge and two DC motors — no MCU.
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { requireSiblings, siblingGuardTest } from './helpers/siblings.mjs';
import { injectEngine } from '../scripts/lib/engine-surface.mjs';

const gate = requireSiblings('bw-board', 'bw-circuit-ui');
siblingGuardTest(gate, 'the line-follower lesson scenario');
const SKIP = gate.skip || false;
let Circuit;
if (!SKIP) ({ Circuit } = await injectEngine({ board: gate.paths['bw-board'], cui: gate.paths['bw-circuit-ui'] }));

const EXAMPLES = join(import.meta.dirname, '..', 'examples');

function loadBench (edit = null) {
    const json = JSON.parse(readFileSync(join(EXAMPLES, 'lab32-line-follower', 'circuit.json'), 'utf8'));
    if (edit) edit(json);
    const circuit = Circuit.fromJSON(json);
    const board = circuit.board;
    const netOf = (part, terminal) => {
        const net = board.getNets().find(n => n.terminals.some(t => t.part === part && t.terminal === terminal));
        assert.ok(net, `missing net for ${part}.${terminal}`);
        return net.id;
    };
    const volts = (part, terminal) => board.nodeVoltage(netOf(part, terminal));
    let tMs = 0;
    const run = ms => {
        tMs += ms;
        board.advanceTo(BigInt(Math.round(tMs * 1e6)));
        assert.equal(board.transientAnalysisStatus().failure, null, `solver failed at ${tMs} ms`);
    };
    const sensors = ({ left, center, right }) => {
        circuit.setControl('pot_l', left);
        circuit.setControl('pot_c', center);
        circuit.setControl('pot_r', right);
        run(0.1);
    };
    const bits = () => ({
        left: volts('U1', '1_out') > 2.5,
        center: volts('U1', '2_out') > 2.5,
        right: volts('U2', '1_out') > 2.5,
    });
    const motors = () => {
        const l = board.getDeviceState('MOTOR_L');
        const r = board.getDeviceState('MOTOR_R');
        return { left: l, right: r };
    };
    return { circuit, board, volts, run, sensors, bits, motors };
}

describe('lab32-line-follower behaves as documented', { skip: SKIP }, () => {
    test('three sliders and a status widget drive the analog sensor pots', () => {
        const layout = JSON.parse(readFileSync(join(EXAMPLES, 'lab32-line-follower', 'controller.json'), 'utf8'));
        assert.equal(layout.mode, 'play');
        const sliders = layout.widgets.filter(w => w.type === 'slider');
        assert.deepEqual(sliders.map(w => [w.name, w.binding.partId]),
            [['Left sensor', 'pot_l'], ['Center sensor', 'pot_c'], ['Right sensor', 'pot_r']]);
        for (const w of sliders) {
            assert.equal(w.config.min, 0);
            assert.equal(w.config.max, 1);
        }
        const bench = loadBench();
        bench.sensors({ left: 0.2, center: 0.8, right: 0.2 });
        // MEASURED 2026-12-21 (scripts/threshold-observe.mjs, box load ~2): Math.abs(bench.volts('U1', '1_neg') - 2.5) < 0.05 -> observed 0.
        assert.ok(Math.abs(bench.volts('U1', '1_neg') - 2.5) < 0.05, 'reference divider is 2.5 V');
        // MEASURED 2026-12-21 (scripts/threshold-observe.mjs, box load ~2): Math.abs(bench.volts('pot_l', 'wiper') - 1.0) < 0.05 -> observed 0.
        assert.ok(Math.abs(bench.volts('pot_l', 'wiper') - 1.0) < 0.05);
        // MEASURED 2026-12-21 (scripts/threshold-observe.mjs, box load ~2): Math.abs(bench.volts('pot_c', 'wiper') - 4.0) < 0.05 -> observed 0.
        assert.ok(Math.abs(bench.volts('pot_c', 'wiper') - 4.0) < 0.05);
    });

    test('all eight sensor states follow the comparator and OR-gate truth table', () => {
        const bench = loadBench();
        for (const key of ['000', '001', '010', '011', '100', '101', '110', '111']) {
            const L = key[0] === '1', C = key[1] === '1', R = key[2] === '1';
            bench.sensors({
                left: L ? 0.8 : 0.2,
                center: C ? 0.8 : 0.2,
                right: R ? 0.8 : 0.2,
            });
            assert.deepEqual(bench.bits(), { left: L, center: C, right: R }, key);
            // MEASURED 2026-12-21 (scripts/threshold-observe.mjs, box load ~2): bench.volts('OR1', '1y') > 2.5 -> observed 0…5.
            assert.equal(bench.volts('OR1', '1y') > 2.5, C || R, `left drive for ${key}`);
            // MEASURED 2026-12-21 (scripts/threshold-observe.mjs, box load ~2): bench.volts('OR1', '2y') > 2.5 -> observed 0…5.
            assert.equal(bench.volts('OR1', '2y') > 2.5, C || L, `right drive for ${key}`);
        }
    });

    test('centre drives straight, left and right turn, and lost line brakes then recovers', () => {
        const centre = loadBench();
        centre.sensors({ left: 0.2, center: 0.8, right: 0.2 });
        centre.run(4);
        let motors = centre.motors();
        assert.equal(motors.left.direction, 'forward');
        assert.equal(motors.right.direction, 'forward');
        // MEASURED 2026-12-21 (scripts/threshold-observe.mjs, box load ~2): motors.right.velocity > 1 -> observed 16.6; motors.left.velocity > 1 -> observed 16.6.
        assert.ok(motors.left.velocity > 1 && motors.right.velocity > 1);
        // MEASURED 2026-12-21 (scripts/threshold-observe.mjs, box load ~2): Math.abs(motors.left.velocity - motors.right.velocity) < 0.01 -> observed 0.
        assert.ok(Math.abs(motors.left.velocity - motors.right.velocity) < 0.01);

        const left = loadBench();
        left.sensors({ left: 0.8, center: 0.2, right: 0.2 });
        left.run(4);
        motors = left.motors();
        // MEASURED 2026-12-21 (scripts/threshold-observe.mjs, box load ~2): motors.right.velocity > 2 -> observed 16.6.
        assert.ok(motors.right.velocity > 2, 'outer right wheel turns');
        // MEASURED 2026-12-21 (scripts/threshold-observe.mjs, box load ~2): motors.left.velocity < 0.01 -> observed 0.
        assert.ok(motors.left.velocity < 0.01, 'inner left wheel is braked');

        const right = loadBench();
        right.sensors({ left: 0.2, center: 0.2, right: 0.8 });
        right.run(4);
        motors = right.motors();
        // MEASURED 2026-12-21 (scripts/threshold-observe.mjs, box load ~2): motors.left.velocity > 2 -> observed 16.6.
        assert.ok(motors.left.velocity > 2, 'outer left wheel turns');
        // MEASURED 2026-12-21 (scripts/threshold-observe.mjs, box load ~2): motors.right.velocity < 0.01 -> observed 0.
        assert.ok(motors.right.velocity < 0.01, 'inner right wheel is braked');

        const lost = loadBench();
        lost.sensors({ left: 0.2, center: 0.8, right: 0.2 });
        lost.run(4);
        lost.sensors({ left: 0.2, center: 0.2, right: 0.2 });
        assert.deepEqual(lost.bits(), { left: false, center: false, right: false });
        lost.run(20);
        motors = lost.motors();
        // MEASURED 2026-12-21 (scripts/threshold-observe.mjs, box load ~2): Math.abs(motors.left.velocity) < 0.05 -> observed 0.
        assert.ok(Math.abs(motors.left.velocity) < 0.05);
        // MEASURED 2026-12-21 (scripts/threshold-observe.mjs, box load ~2): Math.abs(motors.right.velocity) < 0.05 -> observed 0.
        assert.ok(Math.abs(motors.right.velocity) < 0.05);
        assert.equal(motors.left.direction, 'stopped');
        assert.equal(motors.right.direction, 'stopped');
        lost.sensors({ left: 0.2, center: 0.8, right: 0.2 });
        lost.run(4);
        motors = lost.motors();
        assert.equal(motors.left.direction, 'forward');
        assert.equal(motors.right.direction, 'forward');
        // MEASURED 2026-12-21 (scripts/threshold-observe.mjs, box load ~2): motors.right.velocity > 1 -> observed 16; motors.left.velocity > 1 -> observed 16.
        assert.ok(motors.left.velocity > 1 && motors.right.velocity > 1);
    });
});
