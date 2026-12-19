/**
 * First-class part/pin-binding block round-trip (`devices_definepart`).
 *
 * Verifies:
 *  1. `part arm = servo on D9` + `set servo arm angle to 180` lowers to
 *     `devices_definepart` (NAME="arm", KIND="servo", PIN="D9") and
 *     `devices_setservo` with SERVO="arm" (NOT erased to "1"), and
 *     round-trips losslessly through Pseudocode -> Blocks -> Pseudocode -> Blocks.
 *  2. `part arm = servo 1` backward compatibility (PIN="auto (#1)" -> `part arm = servo 1`),
 *     plus `servo arm 180` shorthand, reporters (`angle of arm`), and motors.
 *  3. C (`#define ARM_PIN 9` + `bw_servo_set(1, 180)` + C round-trip),
 *     Pico MicroPython (`Pin(15)` override + `_servo_set(int(1), int(90))`),
 *     and JS/Python simulator lowering.
 */
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import SB3Creator from '../src/utils/sb3Creator.js';
import cToPseudocode from '../src/utils/cToPseudocode.js';

function allBlocks(project) {
    const out = [];
    for (const t of project.targets || []) {
        for (const b of Object.values(t.blocks || {})) {
            if (b && !b.shadow) out.push(b);
        }
    }
    return out;
}

describe('part/pin-binding first-class block round-trip', () => {
    test('explicit pin: part arm = servo on D9 + set servo arm angle to 180 round-trips losslessly', () => {
        const src = [
            'WHEN flag clicked:',
            '  part arm = servo on D9',
            '  set servo arm angle to 180',
            ''
        ].join('\n');

        const c1 = new SB3Creator();
        const proj1 = c1.parse(src);
        const blocks1 = allBlocks(proj1);

        const def1 = blocks1.find((b) => b.opcode === 'devices_definepart');
        assert.ok(def1, 'expected a devices_definepart block in the stack');
        assert.deepEqual(def1.inputs.NAME, [1, [10, 'arm']]);
        assert.deepEqual(def1.fields.KIND, ['servo', null]);
        assert.deepEqual(def1.inputs.PIN, [1, [10, 'D9']]);

        const set1 = blocks1.find((b) => b.opcode === 'devices_setservo');
        assert.ok(set1, 'expected a devices_setservo block in the stack');
        assert.deepEqual(set1.inputs.SERVO, [1, [10, 'arm']], 'SERVO alias must be preserved as "arm", not erased to "1"');
        assert.deepEqual(set1.inputs.ANGLE, [1, [4, '180']]);

        // Blocks -> Pseudocode -> Blocks -> Pseudocode fixed point
        const dc1 = c1.decompile(proj1);
        assert.match(dc1, /part arm = servo on D9/);
        assert.match(dc1, /set arm angle to 180/);
        assert.doesNotMatch(dc1, /set 1 angle to 180/);

        const c2 = new SB3Creator();
        const proj2 = c2.parse(dc1);
        const blocks2 = allBlocks(proj2);
        const def2 = blocks2.find((b) => b.opcode === 'devices_definepart');
        const set2 = blocks2.find((b) => b.opcode === 'devices_setservo');
        assert.deepEqual(def2.inputs.NAME, [1, [10, 'arm']]);
        assert.deepEqual(def2.fields.KIND, ['servo', null]);
        assert.deepEqual(def2.inputs.PIN, [1, [10, 'D9']]);
        assert.deepEqual(set2.inputs.SERVO, [1, [10, 'arm']]);

        const dc2 = c2.decompile(proj2);
        assert.equal(dc2, dc1, 'blocks <-> pseudocode round-trip must be a fixed point');
    });

    test('top-level PART arm = SERVO ON D9 emits devices_definepart block without duplication', () => {
        const src = [
            'DEVICE ARDUINO-UNO',
            'PART arm = SERVO ON D9',
            '',
            'WHEN flag clicked:',
            '  set arm angle to 180',
            ''
        ].join('\n');

        const c1 = new SB3Creator();
        const proj1 = c1.parse(src);
        const defs1 = allBlocks(proj1).filter((b) => b.opcode === 'devices_definepart');
        assert.equal(defs1.length, 1);
        assert.deepEqual(defs1[0].inputs.NAME, [1, [10, 'arm']]);
        assert.deepEqual(defs1[0].inputs.PIN, [1, [10, 'D9']]);

        const set1 = allBlocks(proj1).find((b) => b.opcode === 'devices_setservo');
        assert.deepEqual(set1.inputs.SERVO, [1, [10, 'arm']]);

        const dc1 = c1.decompile(proj1);
        const partLines = dc1.split('\n').filter((l) => /\bpart\s+arm\b/i.test(l));
        assert.equal(partLines.length, 1, `expected exactly one part declaration line, got:\n${dc1}`);
        assert.match(partLines[0], /^\s+part arm = servo on D9$/);

        const c2 = new SB3Creator();
        const dc2 = c2.decompile(c2.parse(dc1));
        assert.equal(dc2, dc1);
    });

    test('backward compatibility: part arm = servo 1 -> PIN "auto (#1)" -> part arm = servo 1', () => {
        const src = [
            'PART arm = SERVO 1',
            '',
            'WHEN flag clicked:',
            '  servo arm 180',
            '  set cur to angle of servo arm',
            ''
        ].join('\n');

        const c1 = new SB3Creator();
        const proj1 = c1.parse(src);
        const blocks1 = allBlocks(proj1);

        const def1 = blocks1.find((b) => b.opcode === 'devices_definepart');
        assert.ok(def1);
        assert.deepEqual(def1.inputs.NAME, [1, [10, 'arm']]);
        assert.deepEqual(def1.fields.KIND, ['servo', null]);
        assert.deepEqual(def1.inputs.PIN, [1, [10, 'auto (#1)']]);

        const set1 = blocks1.find((b) => b.opcode === 'devices_setservo');
        assert.deepEqual(set1.inputs.SERVO, [1, [10, 'arm']]);
        assert.deepEqual(set1.inputs.ANGLE, [1, [4, '180']]);

        const rep1 = blocks1.find((b) => b.opcode === 'devices_servoangle');
        assert.deepEqual(rep1.inputs.SERVO, [1, [10, 'arm']]);

        const dc1 = c1.decompile(proj1);
        assert.match(dc1, /part arm = servo 1/);
        assert.match(dc1, /set arm angle to 180/);
        assert.match(dc1, /angle of arm/);

        const c2 = new SB3Creator();
        const dc2 = c2.decompile(c2.parse(dc1));
        assert.equal(dc2, dc1);
    });

    test('motor parity: part wheel = motor on D5 preserves alias across set/direction/reporters', () => {
        const src = [
            'WHEN flag clicked:',
            '  part wheel = motor on D5',
            '  set motor wheel speed to 80',
            '  set motor wheel direction reverse',
            '  set s to speed of wheel',
            '  set d to direction of motor wheel',
            ''
        ].join('\n');

        const c1 = new SB3Creator();
        const proj1 = c1.parse(src);
        const blocks1 = allBlocks(proj1);

        assert.deepEqual(blocks1.find((b) => b.opcode === 'devices_definepart').inputs.PIN, [1, [10, 'D5']]);
        assert.deepEqual(blocks1.find((b) => b.opcode === 'devices_setmotor').inputs.MOTOR, [1, [10, 'wheel']]);
        assert.deepEqual(blocks1.find((b) => b.opcode === 'devices_setdirection').inputs.MOTOR, [1, [10, 'wheel']]);
        assert.deepEqual(blocks1.find((b) => b.opcode === 'devices_motorspeed').inputs.MOTOR, [1, [10, 'wheel']]);
        assert.deepEqual(blocks1.find((b) => b.opcode === 'devices_motordirection').inputs.MOTOR, [1, [10, 'wheel']]);

        const dc1 = c1.decompile(proj1);
        const c2 = new SB3Creator();
        assert.equal(c2.decompile(c2.parse(dc1)), dc1);
    });

    test('C lowering emits #define ARM_PIN 9, resolves channel 1, and round-trips via cToPseudocode', () => {
        const src = [
            'DEVICE ARDUINO-UNO',
            'PART arm = SERVO ON D9',
            '',
            'WHEN flag clicked:',
            '  set servo arm angle to 180',
            ''
        ].join('\n');

        const c = new SB3Creator();
        c.parse(src);
        const code = c.generateC();
        assert.match(code, /#define ARM_PIN 9\b/);
        assert.match(code, /bw_servo_set\(1,\s*180\)/);
        assert.doesNotMatch(code, /static long arm\b/);

        const { pseudocode, warnings } = cToPseudocode(code);
        assert.deepEqual((warnings || []).filter((w) => /no pseudocode for the call/.test(w)), []);
        assert.match(pseudocode, /PART arm = SERVO ON D9/);
        assert.match(pseudocode, /set arm angle to 180/);
    });

    test('Pico MicroPython lowering binds explicit GP15 pin and resolves alias cleanly', () => {
        const src = [
            'DEVICE PICO',
            'PART arm = SERVO ON GP15',
            '',
            'WHEN flag clicked:',
            '  set servo arm angle to 90',
            ''
        ].join('\n');

        const c = new SB3Creator();
        c.parse(src);
        const mp = c.generateMicroPython();
        assert.ok(mp.ok && mp.py, `generateMicroPython refused: ${JSON.stringify(mp.reasons)}`);
        assert.deepEqual(mp.warnings, [], `unexpected warnings: ${JSON.stringify(mp.warnings)}`);
        assert.ok(mp.py.includes('_servos = {1: PWM(Pin(15), freq=50), 2: PWM(Pin(17), freq=50)}'), mp.py);
        assert.ok(mp.py.includes('_servo_set(int(1), int(90))'), mp.py);
    });

    test('JS and Python simulator drivers emit definePart + alias-preserving setServo', () => {
        const src = [
            'WHEN flag clicked:',
            '  part arm = servo on D9',
            '  set servo arm angle to 180',
            ''
        ].join('\n');

        const c = new SB3Creator();
        c.parse(src);
        const js = c.generateJavaScript(undefined, { driver: 'simulator' });
        const py = c.generatePython(c.project, { driver: 'simulator' });
        const pyCode = Array.isArray(py) ? py.join('\n') : String(py.code || py);

        assert.ok(js.includes('_devices.definePart("arm", "servo", "D9")'), js);
        assert.ok(js.includes('_devices.setServo("arm", 180)'), js);
        assert.ok(pyCode.includes('_devices.definePart("arm", "servo", "D9")'), pyCode);
        assert.ok(pyCode.includes('_devices.setServo("arm", 180)'), pyCode);
    });
});
