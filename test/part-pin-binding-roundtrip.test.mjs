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

    test('relay: part pump = relay on D7 preserves alias across setrelay/activate/deactivate/state/energised', () => {
        const src = [
            'DEVICE ARDUINO-UNO',
            'WHEN flag clicked:',
            '  part pump = relay on D7',
            '  set relay pump on',
            '  activate device pump',
            '  deactivate pump',
            '  set st to state of device pump',
            '  IF device pump energised? THEN:',
            '    set relay pump off',
            ''
        ].join('\n');

        const c1 = new SB3Creator();
        const proj1 = c1.parse(src);
        const blocks1 = allBlocks(proj1);

        assert.deepEqual(blocks1.find((b) => b.opcode === 'devices_definepart').inputs.PIN, [1, [10, 'D7']]);
        assert.deepEqual(blocks1.find((b) => b.opcode === 'devices_setrelay').inputs.RELAY, [1, [10, 'pump']]);
        assert.deepEqual(blocks1.find((b) => b.opcode === 'devices_activate').inputs.DEVICE, [1, [10, 'pump']]);
        assert.deepEqual(blocks1.find((b) => b.opcode === 'devices_deactivate').inputs.DEVICE, [1, [10, 'pump']]);
        assert.deepEqual(blocks1.find((b) => b.opcode === 'devices_devicestate').inputs.DEVICE, [1, [10, 'pump']]);
        assert.deepEqual(blocks1.find((b) => b.opcode === 'devices_energised').inputs.DEVICE, [1, [10, 'pump']]);

        const dc1 = c1.decompile(proj1);
        assert.match(dc1, /part pump = relay on D7/);
        assert.match(dc1, /set relay pump on/);
        assert.match(dc1, /pump energised\?/);

        const c2 = new SB3Creator();
        assert.equal(c2.decompile(c2.parse(dc1)), dc1, 'relay round-trip must be a fixed point');

        const code = c1.generateC();
        assert.match(code, /#define PUMP_PIN 7\b/);
        assert.match(code, /bw_relay_set\(1,\s*1\)/);
        assert.match(code, /bw_energised\(1\)/);
        assert.doesNotMatch(code, /static long pump\b/);
    });

    test('led / rgb + neopixel: preserves alias across setrgb, setneopixel, clearneopixels', () => {
        const src = [
            'WHEN flag clicked:',
            '  part lamp = rgb on D6',
            '  part strip = neopixel on D5',
            '  set rgb lamp colour to R 255 G 128 B 0',
            '  set neopixel 0 to R 255 G 0 B 128 on strip',
            '  clear neopixels on strip',
            ''
        ].join('\n');

        const c1 = new SB3Creator();
        const proj1 = c1.parse(src);
        const blocks1 = allBlocks(proj1);

        assert.deepEqual(blocks1.find((b) => b.opcode === 'devices_setrgb').inputs.LED, [1, [10, 'lamp']]);
        assert.deepEqual(blocks1.find((b) => b.opcode === 'devices_setneopixel').inputs.STRIP, [1, [10, 'strip']]);
        assert.deepEqual(blocks1.find((b) => b.opcode === 'devices_clearneopixels').inputs.STRIP, [1, [10, 'strip']]);

        const dc1 = c1.decompile(proj1);
        assert.match(dc1, /part lamp = rgb on D6/);
        assert.match(dc1, /part strip = neopixel on D5/);
        assert.match(dc1, /set lamp colour to R 255 G 128 B 0/);
        assert.match(dc1, /set neopixel 0 to R 255 G 0 B 128 on strip/);
        assert.match(dc1, /clear neopixels on strip/);

        const c2 = new SB3Creator();
        assert.equal(c2.decompile(c2.parse(dc1)), dc1);
    });

    test('oled (I2C 0x3C) + displays (lcd, tft, matrix, 7-seg): preserves alias and bus binding', () => {
        const src = [
            'DEVICE ARDUINO-UNO',
            'WHEN flag clicked:',
            '  part screen = oled on I2C 0x3C',
            '  part panel = lcd on I2C 0x27',
            '  part d1 = display 1',
            '  part m1 = matrix 1',
            '  oled clear screen',
            '  oled set cursor 0 0 on screen',
            '  oled print "HI" on oled screen',
            '  oled pixel 10 20 1 on screen',
            '  oled hline 0 8 64 on screen',
            '  oled show screen',
            '  lcd clear panel',
            '  lcd print "OK" on lcd panel',
            '  show digit 7 on display d1',
            '  set pixel 0 0 to 1 on matrix m1',
            '  clear matrix m1',
            ''
        ].join('\n');

        const c1 = new SB3Creator();
        const proj1 = c1.parse(src);
        const blocks1 = allBlocks(proj1);

        const oledDef = blocks1.find((b) => b.opcode === 'devices_definepart' && b.inputs.NAME[1][1] === 'screen');
        assert.deepEqual(oledDef.inputs.PIN, [1, [10, 'I2C 0x3C']]);
        assert.deepEqual(blocks1.find((b) => b.opcode === 'devices_oledclear').inputs.DISPLAY, [1, [10, 'screen']]);
        assert.deepEqual(blocks1.find((b) => b.opcode === 'devices_oledprint').inputs.DISPLAY, [1, [10, 'screen']]);
        assert.deepEqual(blocks1.find((b) => b.opcode === 'devices_oledshow').inputs.DISPLAY, [1, [10, 'screen']]);
        assert.deepEqual(blocks1.find((b) => b.opcode === 'devices_lcdprint').inputs.DISPLAY, [1, [10, 'panel']]);
        assert.deepEqual(blocks1.find((b) => b.opcode === 'devices_showdigit').inputs.DISPLAY, [1, [10, 'd1']]);
        assert.deepEqual(blocks1.find((b) => b.opcode === 'devices_setpixel').inputs.MATRIX, [1, [10, 'm1']]);
        assert.deepEqual(blocks1.find((b) => b.opcode === 'devices_clearmatrix').inputs.MATRIX, [1, [10, 'm1']]);

        const dc1 = c1.decompile(proj1);
        assert.match(dc1, /part screen = oled on I2C 0x3C/);
        assert.match(dc1, /part d1 = display 1/);
        assert.match(dc1, /oled print "HI" on screen/);
        assert.match(dc1, /show digit 7 on d1/);

        const c2 = new SB3Creator();
        assert.equal(c2.decompile(c2.parse(dc1)), dc1);

        const code = c1.generateC();
        assert.match(code, /#define SCREEN_I2C_ADDR 0x3C\b/);
        assert.match(code, /#define PANEL_I2C_ADDR 0x27\b/);
        assert.match(code, /bw_oled_print_s\(1,\s*"HI"\)/);
        assert.match(code, /bw_7seg_show\(1,\s*7\)/);
    });

    test('button + sensor: preserves alias across pressed, reporters, predicates, and event hats', () => {
        const src = [
            'WHEN flag clicked:',
            '  part btn = button on D2',
            '  part s1 = sensor on A0',
            '  IF button btn pressed? THEN:',
            '    set t to temperature from sensor s1',
            '    set l to light from s1',
            '    set d to distance from s1',
            '    set fx to flex of s1',
            '    set fc to force on s1',
            '    set ir to ir code from s1',
            '  IF sensor s1 above 500 THEN:',
            '    say "high"',
            '  IF sensor s1 closer than 20 THEN:',
            '    say "near"',
            '  IF motion detected on s1 THEN:',
            '    say "move"',
            '  IF sensor s1 tilted? THEN:',
            '    say "tilt"',
            '',
            'WHEN sensor s1 above 500:',
            '  say "alert"',
            ''
        ].join('\n');

        const c1 = new SB3Creator();
        const proj1 = c1.parse(src);
        const blocks1 = allBlocks(proj1);

        assert.deepEqual(blocks1.find((b) => b.opcode === 'devices_pressed').inputs.BUTTON, [1, [10, 'btn']]);
        assert.deepEqual(blocks1.find((b) => b.opcode === 'devices_temperature').inputs.SENSOR, [1, [10, 's1']]);
        assert.deepEqual(blocks1.find((b) => b.opcode === 'devices_light').inputs.SENSOR, [1, [10, 's1']]);
        assert.deepEqual(blocks1.find((b) => b.opcode === 'devices_distance').inputs.SENSOR, [1, [10, 's1']]);
        assert.deepEqual(blocks1.find((b) => b.opcode === 'devices_flex').inputs.SENSOR, [1, [10, 's1']]);
        assert.deepEqual(blocks1.find((b) => b.opcode === 'devices_force').inputs.SENSOR, [1, [10, 's1']]);
        assert.deepEqual(blocks1.find((b) => b.opcode === 'devices_ircode').inputs.SENSOR, [1, [10, 's1']]);
        assert.deepEqual(blocks1.find((b) => b.opcode === 'devices_above').inputs.SENSOR, [1, [10, 's1']]);
        assert.deepEqual(blocks1.find((b) => b.opcode === 'devices_closer').inputs.SENSOR, [1, [10, 's1']]);
        assert.deepEqual(blocks1.find((b) => b.opcode === 'devices_motion').inputs.SENSOR, [1, [10, 's1']]);
        assert.deepEqual(blocks1.find((b) => b.opcode === 'devices_tilted').inputs.SENSOR, [1, [10, 's1']]);
        assert.deepEqual(blocks1.find((b) => b.opcode === 'devices_whenabove').inputs.SENSOR, [1, [10, 's1']]);

        const dc1 = c1.decompile(proj1);
        assert.match(dc1, /part btn = button on D2/);
        assert.match(dc1, /button btn pressed\?/);
        assert.match(dc1, /s1 above 500/);
        assert.match(dc1, /WHEN sensor s1 above 500:/);

        const c2 = new SB3Creator();
        assert.equal(c2.decompile(c2.parse(dc1)), dc1);
    });

    test('radio (SPI CS=D10) + rtc + eeprom: preserves alias and SPI bus binding', () => {
        const src = [
            'DEVICE ARDUINO-UNO',
            'WHEN flag clicked:',
            '  part rf = radio on SPI CS=D10',
            '  part clk = rtc on I2C 0x68',
            '  part mem = eeprom on I2C 0x50',
            '  set channel 76 on radio rf',
            '  start listening on radio rf',
            '  IF radio rf packet available? THEN:',
            '    set msg to packet from radio rf',
            '    send "hi" on radio rf',
            '    send "fast" without ack on radio rf',
            '  stop listening on radio rf',
            '  set time of rtc clk to 12 : 30 : 0',
            '  store 42 at 0 in eeprom mem',
            '  set b to byte 0 of eeprom mem',
            ''
        ].join('\n');

        const c1 = new SB3Creator();
        const proj1 = c1.parse(src);
        const blocks1 = allBlocks(proj1);

        const rfDef = blocks1.find((b) => b.opcode === 'devices_definepart' && b.inputs.NAME[1][1] === 'rf');
        assert.deepEqual(rfDef.inputs.PIN, [1, [10, 'SPI CS=D10']]);
        assert.deepEqual(blocks1.find((b) => b.opcode === 'devices_rfchannel').inputs.RADIO, [1, [10, 'rf']]);
        assert.deepEqual(blocks1.find((b) => b.opcode === 'devices_rfavailable').inputs.RADIO, [1, [10, 'rf']]);
        assert.deepEqual(blocks1.find((b) => b.opcode === 'devices_rfread').inputs.RADIO, [1, [10, 'rf']]);
        assert.deepEqual(blocks1.find((b) => b.opcode === 'devices_rfsend').inputs.RADIO, [1, [10, 'rf']]);
        assert.deepEqual(blocks1.find((b) => b.opcode === 'devices_rfsendnoack').inputs.RADIO, [1, [10, 'rf']]);
        assert.deepEqual(blocks1.find((b) => b.opcode === 'devices_settime').inputs.CLOCK, [1, [10, 'clk']]);
        assert.deepEqual(blocks1.find((b) => b.opcode === 'devices_eepromwrite').inputs.MEMORY, [1, [10, 'mem']]);
        assert.deepEqual(blocks1.find((b) => b.opcode === 'devices_eepromread').inputs.MEMORY, [1, [10, 'mem']]);

        const dc1 = c1.decompile(proj1);
        assert.match(dc1, /part rf = radio on SPI CS=D10/);
        assert.match(dc1, /send "hi" on rf/);
        assert.match(dc1, /set time of clk to 12 : 30 : 0/);
        assert.match(dc1, /store 42 at 0 in mem/);

        const c2 = new SB3Creator();
        assert.equal(c2.decompile(c2.parse(dc1)), dc1);

        // The C export drives a real nRF24L01+ (since 2026-12-20), which needs CE as
        // well as the chip select: a radio bound only by `SPI CS=` is refused with
        // the wiring it lacks, not emitted as calls nothing defines.
        assert.throws(() => c1.generateC(), /requires a named NRF24L01 PART: rf .*CE .*chip select/);
        const c3 = new SB3Creator();
        c3.parse(src.replace(/^.*\bradio\b.*$\n?/gm, '').replace(/^    .*$\n?/gm, ''));
        const code = c3.generateC();
        assert.match(code, /#define CLK_I2C_ADDR 0x68\b/);
        assert.match(code, /#define MEM_I2C_ADDR 0x50\b/);
    });

    test('GPIO alias resolution: part statusLed = led on D13 resolves in C, MicroPython, and JS/Python simulator', () => {
        const src = [
            'DEVICE ARDUINO-UNO',
            'WHEN flag clicked:',
            '  part statusLed = led on D13',
            '  part pot1 = pot on A0',
            '  pin mode statusLed output',
            '  digital write statusLed high',
            '  set v to digital read statusLed',
            '  set a to analog read pot1',
            ''
        ].join('\n');

        const c1 = new SB3Creator();
        const proj1 = c1.parse(src);
        const blocks1 = allBlocks(proj1);

        assert.deepEqual(blocks1.find((b) => b.opcode === 'devices_pinmode').inputs.PIN, [1, [10, 'statusLed']]);
        assert.deepEqual(blocks1.find((b) => b.opcode === 'devices_digitalwrite').inputs.PIN, [1, [10, 'statusLed']]);
        assert.deepEqual(blocks1.find((b) => b.opcode === 'devices_digitalread').inputs.PIN, [1, [10, 'statusLed']]);
        assert.deepEqual(blocks1.find((b) => b.opcode === 'devices_analogread').inputs.PIN, [1, [10, 'pot1']]);

        const dc1 = c1.decompile(proj1);
        assert.match(dc1, /part statusLed = led on D13/);
        assert.match(dc1, /pin mode statusLed output/);
        assert.match(dc1, /digital write statusLed 1/);
        assert.match(dc1, /digital read statusLed/);
        assert.match(dc1, /analog read pot1/);

        const c2 = new SB3Creator();
        assert.equal(c2.decompile(c2.parse(dc1)), dc1);

        // C lowering on Arduino Uno: D13 = PORTB bit 5, A0 = ADC0
        const code = c1.generateC();
        assert.match(code, /#define STATUSLED_PIN 13\b/);
        assert.match(code, /#define POT1_PIN A0\b/);
        assert.match(code, /DDRB \|= \(1 << 5\)/);
        assert.match(code, /PORTB \|= \(1 << 5\)/);
        assert.match(code, /\(\(PINB >> 5\) & 1\)/);
        assert.match(code, /adc_read\(0\)/);
        assert.doesNotMatch(code, /static long statusLed\b/);

        // MicroPython lowering on Pico: GP15 + GP26
        const picoSrc = [
            'DEVICE PICO',
            'WHEN flag clicked:',
            '  part statusLed = led on GP15',
            '  part pot1 = pot on GP26',
            '  pin mode statusLed output',
            '  digital write statusLed high',
            '  set v to digital read statusLed',
            '  set a to analog read pot1',
            ''
        ].join('\n');
        const cp = new SB3Creator();
        cp.parse(picoSrc);
        const mp = cp.generateMicroPython();
        assert.ok(mp.ok && mp.py, `generateMicroPython refused: ${JSON.stringify(mp.reasons)}`);
        assert.ok(mp.py.includes('from machine import Pin, I2C, ADC'), mp.py);
        assert.ok(mp.py.includes('Pin(15, Pin.OUT)'), mp.py);
        assert.ok(mp.py.includes('Pin(15, Pin.OUT).value(1 if (1) else 0)'), mp.py);
        assert.ok(mp.py.includes('Pin(15, Pin.IN).value()'), mp.py);
        assert.ok(mp.py.includes('ADC(Pin(26)).read_u16()'), mp.py);

        // JS & Python simulator lowering: emits definePart + GPIO calls and resolves alias -> D13
        const js = c1.generateJavaScript(undefined, { driver: 'simulator' });
        const py = c1.generatePython(c1.project, { driver: 'simulator' });
        const pyCode = Array.isArray(py) ? py.join('\n') : String(py.code || py);
        assert.ok(js.includes('_devices.definePart("statusLed", "led", "D13")'), js);
        assert.ok(js.includes('_devices.pinMode("statusLed", "output")'), js);
        assert.ok(js.includes('_devices.digitalWrite("statusLed", 1)'), js);
        assert.ok(js.includes('_devices.digitalRead("statusLed")'), js);
        assert.ok(js.includes('_devices.analogRead("pot1")'), js);
        assert.ok(pyCode.includes('_devices.definePart("statusLed", "led", "D13")'), pyCode);
        assert.ok(pyCode.includes('_devices.digitalWrite("statusLed", 1)'), pyCode);
        assert.ok(pyCode.includes('_devices.digitalRead("statusLed")'), pyCode);
        assert.ok(pyCode.includes('_devices.analogRead("pot1")'), pyCode);
    });
});
