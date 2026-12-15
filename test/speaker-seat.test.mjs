/**
 * A pin DECLARED a speaker is drawn as a voice coil behind a series resistor.
 *
 * Until this rule, `PIN speaker = D8 TONE` (and spk1..spk3) was seated as a
 * `buzzer` straight on the pin, in the authored tone lessons and in every
 * bench generated from them: Brickwright's seated-part-matches-declared-name
 * gate counted 104 such parts across seven lessons. bw-circuit-ui 7f98562f
 * gave `speaker` a real footprint over bw-board's voice-coil model, so the
 * name now names a part, and an 8 Ω coil on a GPIO needs the series resistor
 * an LED gets. scripts/lib/speaker-seat.mjs is the rule; this holds the rule
 * and the corpus to it. No engine needed: it runs in CI without siblings.
 */
import {test, describe} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync, statSync} from 'node:fs';
import {join} from 'node:path';
import {assertsSpeaker, speakerSeatNetlist, speakerSeatWired, SPEAKER_SERIES_OHMS}
    from '../scripts/lib/speaker-seat.mjs';

const EXAMPLES = join(import.meta.dirname, '..', 'examples');

/** What bw-board's inferNetlist emits for `PIN speaker = d8 TONE`. */
const inferred = () => ({
    parts: [
        {id: 'MCU', kind: 'arduino_uno', terminals: ['d8', 'gnd']},
        {id: 'BUZZ_speaker', kind: 'buzzer', declName: 'speaker', params: {}, terminals: ['a', 'b']}],
    nets: [
        {id: 'net_speaker_pin', terminals: [{part: 'MCU', terminal: 'd8'}, {part: 'BUZZ_speaker', terminal: 'a'}]},
        {id: 'gnd', terminals: [{part: 'MCU', terminal: 'gnd'}, {part: 'BUZZ_speaker', terminal: 'b'}]}]
});

/** An authored lesson's wiring (pos/neg spelling, as the hand-drawn ones use). */
const authored = () => ({
    parts: [
        {id: 'board', kind: 'arduino_uno'},
        {id: 'buz', kind: 'buzzer', declName: 'spk2', params: {}, x: 64, y: 255},
        {id: 'gnd1', kind: 'gnd', params: {}}],
    wires: [
        {from: 'board', fromTerminal: 'd7', to: 'buz', toTerminal: 'pos'},
        {from: 'buz', fromTerminal: 'neg', to: 'gnd1', toTerminal: 'gnd'}]
});

const netOf = (nl, part, terminal) =>
    nl.nets.find(n => n.terminals.some(t => t.part === part && t.terminal === terminal));

describe('the speaker seating rule', () => {
    test('which names assert a loudspeaker', () => {
        for (const name of ['speaker', 'spk', 'spk1', 'spk3', 'mySpeaker'])
            assert.equal(assertsSpeaker(name), true, name);
        // A buzzer, a beeper or a piezo stays what it says it is.
        for (const name of ['buzzer', 'beep', 'piezo', 'buzz_speaker', 'led1', 'btn', ''])
            assert.equal(assertsSpeaker(name), false, name);
    });

    test('netlist form: the coil hangs behind the resistor, not on the pin', () => {
        const nl = speakerSeatNetlist(inferred());
        const spk = nl.parts.find(p => p.id === 'BUZZ_speaker');
        const r = nl.parts.find(p => p.kind === 'resistor');
        assert.equal(spk.kind, 'speaker');
        assert.equal(r.params.ohms, SPEAKER_SERIES_OHMS);
        const pin = netOf(nl, 'MCU', 'd8');
        assert.ok(pin.terminals.some(t => t.part === r.id && t.terminal === 'a'), 'pin drives the resistor');
        assert.ok(!pin.terminals.some(t => t.part === spk.id), 'the coil is NOT on the pin net');
        const coil = netOf(nl, spk.id, 'a');
        assert.deepEqual(coil.terminals.map(t => `${t.part}.${t.terminal}`).sort(),
            [`${r.id}.b`, `${spk.id}.a`].sort());
        assert.ok(netOf(nl, spk.id, 'b').terminals.some(t => t.part === 'MCU' && t.terminal === 'gnd'));
        // Idempotent: a second pass finds nothing to do.
        assert.equal(speakerSeatNetlist(nl)._speakers, 0);
        assert.equal(nl.parts.filter(p => p.kind === 'resistor').length, 1);
    });

    test('wired form: pos/neg become a/b and the pin wire lands on the resistor', () => {
        const d = authored();
        assert.equal(speakerSeatWired(d), 1);
        const r = d.parts.find(p => p.kind === 'resistor');
        assert.equal(d.parts.find(p => p.id === 'buz').kind, 'speaker');
        assert.deepEqual(d.wires, [
            {from: 'board', fromTerminal: 'd7', to: r.id, toTerminal: 'a'},
            {from: 'buz', fromTerminal: 'b', to: 'gnd1', toTerminal: 'gnd'},
            {from: r.id, fromTerminal: 'b', to: 'buz', toTerminal: 'a'}
        ]);
        assert.equal(speakerSeatWired(d), 0, 'idempotent');
    });

    test('a declared buzzer is left alone', () => {
        const nl = inferred();
        nl.parts[1].declName = 'buzzer';
        speakerSeatNetlist(nl);
        assert.equal(nl.parts[1].kind, 'buzzer');
        assert.equal(nl.parts.length, 2);
    });

    test('MUTATION: a speaker whose pin wire cannot be found is refused, not drawn bare', () => {
        const d = authored();
        d.wires.shift(); // Remove the authored fixture's drive wire.
        assert.throws(() => speakerSeatWired(d), /no wire reaches its driven lead/);
    });
});

describe('the corpus seats no buzzer for a declared speaker', () => {
    const rows = [];
    let speakers = 0;
    for (const ex of readdirSync(EXAMPLES)) {
        const dir = join(EXAMPLES, ex);
        if (!statSync(dir).isDirectory()) continue;
        for (const f of readdirSync(dir).filter(n => /^circuit.*\.json$/.test(n))) {
            const d = JSON.parse(readFileSync(join(dir, f), 'utf8'));
            for (const p of d.parts || []) {
                if (!assertsSpeaker(p.declName)) continue;
                if (p.kind === 'speaker') speakers++;
                else rows.push(`${ex}/${f}: ${p.declName} drawn as ${p.kind}`);
            }
        }
    }

    test('every declared speaker is a speaker', () => {
        assert.deepEqual(rows, []);
    });

    test('the scan saw the tone lessons', () => {
        // MEASURED 2026-12-15: 131 speaker parts (seven lessons, breadboard and
        // flat twins). A floor well under it, so a corpus that lost them fails.
        assert.ok(speakers >= 100, `only ${speakers} declared speakers found`);
    });
});
