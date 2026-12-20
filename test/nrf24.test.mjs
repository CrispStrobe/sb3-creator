import test from 'node:test';
import assert from 'node:assert/strict';
import SB3Creator from '../src/utils/sb3Creator.js';
import cToPseudocode from '../src/utils/cToPseudocode.js';
import { PIN_ROLE_PARTS, matchPinRoleDecl, pinRoleDeclText, pinRoleMarkerText, parsePinRoleMarker } from '../src/utils/pinRoleParts.js';

test('PIN_ROLE_PARTS includes nrf24l01 with SPI roles and round-trips decl/marker', () => {
    assert.ok(PIN_ROLE_PARTS.nrf24l01);
    assert.equal(PIN_ROLE_PARTS.nrf24l01.word, 'NRF24L01');
    assert.equal(PIN_ROLE_PARTS.nrf24l01.bus, 'spi');

    const decl = matchPinRoleDecl('PART radio = NRF24L01 CE D9 CSN D10 SCK D13 MOSI D11 MISO D12 IRQ D2');
    assert.equal(decl.name, 'radio');
    assert.equal(decl.type, 'nrf24l01');
    assert.deepEqual(decl.wheres, { ce: 'D9', csn: 'D10', sck: 'D13', mosi: 'D11', miso: 'D12', irq: 'D2' });

    const part = {
        name: 'radio', type: 'nrf24l01',
        ce: { where: 'D9' }, csn: { where: 'D10' }, sck: { where: 'D13' },
        mosi: { where: 'D11' }, miso: { where: 'D12' }, irq: { where: 'D2' }
    };
    assert.equal(pinRoleDeclText(part), 'PART radio = NRF24L01 CE D9 CSN D10 SCK D13 MOSI D11 MISO D12 IRQ D2');
    const marker = pinRoleMarkerText(part);
    assert.equal(marker, 'part radio nrf24l01 ce D9 csn D10 sck D13 mosi D11 miso D12 irq D2');
    const parsed = parsePinRoleMarker(marker.replace(/^part\s+/, ''));
    assert.deepEqual(parsed, part);
});

test('nrf24l01 pseudocode -> blocks -> pseudocode round-trip and shared SPI bus', () => {
    const src = [
        'DEVICE arduino-uno',
        'PART tx = NRF24L01 CE D9 CSN D10 SCK D13 MOSI D11 MISO D12 IRQ D2',
        'PART rx = NRF24L01 CE D7 CSN D8 SCK D13 MOSI D11 MISO D12 IRQ D3',
        '',
        'WHEN flag clicked:',
        '    set channel 76 on tx',
        '    set channel 76 on rx',
        '    start listening on rx',
        '    send "hello" on tx',
        '    send "ping" without ack on tx',
        '    IF packet available on rx THEN:',
        '        set msg to packet from rx',
        '    IF carrier detected on rx THEN:',
        '        stop listening on rx'
    ].join('\n');

    const creator = new SB3Creator();
    creator.parse(src);
    assert.equal(creator.warnings.length, 0, `warnings: ${creator.warnings.join(' | ')}`);
    const project = creator.project;
    const opcodes = new Set(project.targets.flatMap((t) => Object.values(t.blocks || {})).map((b) => b.opcode));

    for (const op of [
        'devices_rfchannel', 'devices_rfsend', 'devices_rfsendnoack',
        'devices_rflisten', 'devices_rfavailable', 'devices_rfread', 'devices_rfcarrier'
    ]) {
        assert.ok(opcodes.has(op), `expected opcode ${op}`);
    }

    const decompiled = creator.decompile();
    assert.match(decompiled, /PART tx = NRF24L01 CE D9 CSN D10 SCK D13 MOSI D11 MISO D12 IRQ D2/);
    assert.match(decompiled, /set channel 76 on tx/);
    assert.match(decompiled, /start listening on rx/);
    assert.match(decompiled, /send "hello" on tx/);
    assert.match(decompiled, /send "ping" without ack on tx/);
    assert.match(decompiled, /packet available on rx/);
    assert.match(decompiled, /packet from rx/);
    assert.match(decompiled, /carrier detected on rx/);
    assert.match(decompiled, /stop listening on rx/);
});

test('nrf24l01 C lowering initializes the named radio and cToPseudocode decompiles back', () => {
    const src = [
        'DEVICE arduino-uno',
        'PART radio = NRF24L01 CE D9 CSN D10 SCK D13 MOSI D11 MISO D12 IRQ D2',
        '',
        'WHEN flag clicked:',
        '    set channel 76 on radio',
        '    start listening on radio',
        '    send "hi" on radio',
        '    send 255 on radio',
        '    send "ok" without ack on radio',
        '    IF packet available on radio THEN:',
        '        set msg to packet from radio',
        '    IF carrier detected on radio THEN:',
        '        stop listening on radio'
    ].join('\n');

    const creator = new SB3Creator();
    creator.parse(src);
    const cCode = creator.generateC();

    assert.match(cCode, /#include <crisp\/nrf24.h>/);
    assert.match(cCode, /bw_rf_init\(&bw_rf_radio, &bw_rf_pins_radio\);/);
    assert.match(cCode, /bw_rf_set_channel\(&bw_rf_radio, 76\);/);
    assert.match(cCode, /bw_rf_start_listening\(&bw_rf_radio\);/);
    assert.match(cCode, /bw_rf_send_text\(&bw_rf_radio, "hi", sizeof\("hi"\) - 1, 0\);/);
    assert.match(cCode, /bw_rf_send_text\(&bw_rf_radio, "ok", sizeof\("ok"\) - 1, 1\);/);
    assert.match(cCode, /bw_rf_send_byte\(&bw_rf_radio, 255, 0\);/);
    assert.match(cCode, /bw_rf_available\(&bw_rf_radio\)/);
    assert.match(cCode, /bw_rf_read\(&bw_rf_radio\)/);
    assert.match(cCode, /bw_rf_carrier_detect\(&bw_rf_radio\)/);
    assert.match(cCode, /bw_rf_stop_listening\(&bw_rf_radio\);/);

    const pseudo = cToPseudocode(cCode).pseudocode;
    assert.match(pseudo, /set channel 76 on radio/);
    assert.match(pseudo, /start listening on radio/);
    assert.match(pseudo, /send "hi" on radio/);
    assert.match(pseudo, /send 255 on radio/);
    assert.match(pseudo, /send "ok" without ack on radio/);
    assert.match(pseudo, /packet available on radio/);
    assert.match(pseudo, /packet from radio/);
    assert.match(pseudo, /carrier detected on radio/);
    assert.match(pseudo, /stop listening on radio/);
});

for (const device of ['stm32f030', 'stm32g030']) {
    test(device + ' radio export uses the shared GPIO and timer helpers', () => {
        const creator = new SB3Creator();
        const source = [
            'DEVICE ' + device,
            'PART radio = NRF24L01 CE PA4 CSN PA2 SCK PA3 MOSI PA7 MISO PA6 IRQ PA1',
            'WHEN flag clicked:',
            '    send 32 on radio',
            '    print "sent"'
        ].join('\n');
        creator.parse(source);
        assert.deepEqual(creator.warnings, []);
        const code = creator.generateC();
        assert.match(code, /return bw_pin_get\(pin\)/);
        assert.match(code, /uint32_t previous = TIM3_CNT/);
        assert.match(code, /bw_rf_pins_radio = \{\s*4u,\s*2u,\s*3u,\s*7u,\s*6u/);
        creator.parse(source.replace('SCK PA3', 'SCK PA9'));
        assert.throws(() => creator.generateC(), /reserved for USART1/);
    });
}

test('ATtiny88 radio export maps GPIO and protects software serial pins', () => {
    const creator = new SB3Creator();
    const source = [
        'DEVICE attiny88',
        'PART radio = NRF24L01 CE PD4 CSN PD2 SCK PB5 MOSI PB3 MISO PB4 IRQ PD3',
        'WHEN flag clicked:',
        '    send 32 on radio',
        '    print "sent"'
    ].join('\n');
    creator.parse(source);
    assert.deepEqual(creator.warnings, []);
    const code = creator.generateC();
    const pins = code.match(/bw_rf_pins_radio = \{([^;]+);/)[1];
    assert.deepEqual([...pins.matchAll(/&PORT([BD]), &PIN\1, \(1 << (\d)\)/g)]
        .map(match => match[1] + match[2]), ['D4', 'D2', 'B5', 'B3', 'B4']);
    creator.parse(source.replace('SCK PB5', 'SCK PD6'));
    assert.throws(() => creator.generateC(), /reserved for software serial/);
});

test('radio C export reports unsupported devices at generation time', () => {
    const creator = new SB3Creator();
    creator.parse('DEVICE arduino-uno\nPART radio = NRF24L01 CE D9 CSN D10 SCK D13 MOSI D11 MISO D12 IRQ D2\nWHEN flag clicked:\n    send 255 on radio');
    assert.throws(() => creator.generateC(undefined, {device: 'rp2040'}), /Radio C export supports Arduino Uno, classic Nano, Mega 2560, Pico, STM32F030, STM32G030, and ATtiny88/);
});
