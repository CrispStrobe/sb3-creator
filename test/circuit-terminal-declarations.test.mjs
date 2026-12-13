import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {auditCircuits, auditFailures, declareFlatSupplyTerminals, readCircuitTree, SUPPLY_BASELINE, undeclaredEndpoints}
    from '../scripts/lib/circuit-terminal-audit.mjs';

const examples = path.resolve(import.meta.dirname, '../examples');
const load = rel => JSON.parse(readFileSync(path.join(examples, rel), 'utf8'));

test('no shipped bench wires a signal pin its part does not declare', () => {
    const report = auditCircuits(readCircuitTree(examples));
    // The instrument before the subject: a scanner that reads nothing reports a
    // clean tree. MEASURED 2026-12-09: 2,903 circuit files; the floor leaves room
    // for deliberate removals, not for a silent parse failure.
    assert.ok(report.files > 2000, `only ${report.files} circuit files found (counted 2,903 on 2026-12-09)`);
    assert.deepEqual(report.signal, []);
    assert.deepEqual(auditFailures(report), []);
    assert.deepEqual(report.supply, {endpoints: 0, files: 0});
});

// Each row is a confirmed regression: the pin that the generator dropped from the
// part's terminals while the wire still named it. Removing the pin from today's
// fixed bench must reproduce exactly that finding.
const regressions = [
    // 22f2399c9c reseat pass
    ['mega01-blink/circuit.json', 'mega1', 'D13'],
    ['mega02-adc-print/circuit.json', 'mega1', 'A9'],
    ...['D22', 'D23', 'D24', 'D25', 'D26', 'D27', 'D28', 'D29']
        .map(pin => ['mega03-port-current/circuit.json', 'mega1', pin]),
    // retargeted ultrasonic benches
    ['arduino-06-ping/circuit.arduino-mega.json', 'board', 'd22'],
    ['arduino-06-ping/circuit.atmega168p.json', 'board', 'd12'],
    ...['stc12c5a60s2', 'stc15f2k60s2', 'stc89c52rc'].flatMap(machine => [
        [`arduino-06-ping/circuit.${machine}.json`, 'board', 'P1.1'],
        [`arduino-06-ping/circuit-flat.${machine}.json`, 'board', 'P1.1']
    ]),
    // c726c7d8a5 moved the STC12 PWM LED to P1.4 without its terminal
    ['arduino-05-while-statement/circuit.stc12c5a60s2.json', 'board', 'P1.4'],
    ['arduino-05-while-statement/circuit-flat.stc12c5a60s2.json', 'board', 'P1.4']
];

test('the audit reproduces every confirmed reseat and retarget terminal loss', () => {
    for (const [rel, partId, pin] of regressions) {
        const data = load(rel);
        assert.deepEqual(undeclaredEndpoints(data), undeclaredEndpoints(data).filter(item => item.supply),
            `${rel} is clean today`);
        const part = data.parts.find(item => item.id === partId);
        assert.ok(part, `${rel}: ${partId}`);
        const before = part.terminals.length;
        part.terminals = part.terminals.filter(t => String(t).toLowerCase() !== pin.toLowerCase());
        assert.equal(part.terminals.length, before - 1, `${rel} declares ${pin} today`);
        const signal = undeclaredEndpoints(data).filter(item => !item.supply);
        assert.ok(signal.length > 0, `${rel}: dropping ${pin} is detected`);
        assert.ok(signal.every(item => item.part === partId && item.terminal.toLowerCase() === pin.toLowerCase()),
            `${rel}: only ${pin} is reported`);
        assert.equal(auditFailures(auditCircuits([[rel, data]])).length, signal.length, rel);
    }
});

test('both endpoint spellings are audited and breadboard holes are not', () => {
    const data = {
        parts: [{id: 'u', kind: 'mcu', terminals: ['P1.0', 'VCC']}, {id: 'led', kind: 'led'}],
        wires: [
            {from: 'u', fromTerminal: 'p1.0', to: 'led', toTerminal: 'anode'},
            {from: {part: 'u', terminal: 'P1.4'}, to: {part: 'led', terminal: 'cathode'}},
            {from: 'u', fromTerminal: 'GND', to: {board: 'bb1', hole: 'b-1'}},
            {from: {board: 'bb1', hole: 'a1'}, to: {part: 'u', terminal: 'P3.7'}}
        ]
    };
    const found = undeclaredEndpoints(data).map(item => `${item.terminal}:${item.supply}`);
    assert.deepEqual(found, ['P1.4:false', 'GND:true', 'P3.7:false']);
});

test('an undeclared supply fails like a signal loss', () => {
    const grown = {files: 1, signal: [], supply: {endpoints: SUPPLY_BASELINE.endpoints + 1, files: 1}};
    assert.equal(auditFailures(grown).length, 1);
    assert.deepEqual(auditFailures({files: 1, signal: [], supply: {endpoints: 0, files: 0}}), []);
});

test('flat export declares each wired supply once and refuses to infer signal pins', () => {
    const mcu = {id: 'board', kind: 'arduino_nano', terminals: ['d13']};
    const wire = (terminal, to) => ({
        from: {part: 'board', terminal}, to: {part: to, terminal: 'a'}
    });
    const data = {parts: [mcu], wires: [
        wire('5v', 'power'), wire('5V', 'sensor'), wire('gnd', 'ground'), wire('d12', 'load')
    ]};
    const wires = structuredClone(data.wires);
    assert.equal(declareFlatSupplyTerminals(data), 2);
    assert.deepEqual(mcu.terminals, ['d13', '5v', 'gnd']);
    assert.deepEqual(data.wires, wires);
    assert.equal(declareFlatSupplyTerminals(data), 0);
    assert.deepEqual(undeclaredEndpoints(data).map(item => item.terminal), ['d12']);
});
