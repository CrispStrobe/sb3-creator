/**
 * The round-11 radio benches from `scripts/gen-lab-circuits-4.mjs --set=r11`
 * do what their EXPECTED.md says, measured on the COMMITTED circuit.json with
 * the controls a learner would turn.
 *
 * The engine carries every RF signal as a complex envelope around the
 * circuit's resonances (bw-board src/radio.js, src/rf-bands.js): a mixer
 * puts the product of two bands into a third (the IF), an FM IF chip reads
 * the IF's frequency from its envelope's phase, a station may carry a sky
 * wave that the night lets through. Receivers are read through the band
 * envelopes (`bandAmplitudes`) and the audio at the detector. RF benches
 * cost real time: every scenario stays at a few simulated milliseconds.
 */
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { requireSiblings, siblingGuardTest } from './helpers/siblings.mjs';
import { injectEngine } from '../scripts/lib/engine-surface.mjs';
import { BENCHES, benchIds } from '../scripts/lib/lab-benches-r11.mjs';

const LOG_R11 = process.env.R11_LOG ? (...a) => console.log(...a) : () => {};
const near = (got, want, tol, what) => assert.ok(Math.abs(got - want) <= tol, `${what}: ${got} (want ${want} ± ${tol})`);

const gate = requireSiblings('bw-board', 'bw-circuit-ui');
siblingGuardTest(gate, 'the lab bench scenarios (set r11, radio)');
const SKIP = gate.skip || false;

let Circuit;
if (!SKIP) ({ Circuit } = await injectEngine({ board: gate.paths['bw-board'], cui: gate.paths['bw-circuit-ui'] }));

const EXAMPLES = join(import.meta.dirname, '..', 'examples');

function bench (id, edit = null) {
    const json = JSON.parse(readFileSync(join(EXAMPLES, id, 'circuit.json'), 'utf8'));
    if (edit) edit(json);
    const c = Circuit.fromJSON(json);
    const b = c.board;
    const ids = benchIds(BENCHES[id]);
    let tMs = 0;
    const netOf = (name, term) => {
        const n = b.getNets().find(n => n.terminals.some(x => x.part === ids[name] && x.terminal === term));
        assert.ok(n, `${id}: no net for ${name}.${term}`);
        return n.id;
    };
    return {
        c, b, ids,
        v (name, term) { return b.nodeVoltages.get(netOf(name, term)) ?? 0; },
        /** RF envelope (V peak) at a terminal in the band nearest `hz` (within 3 %), now. */
        band (name, term, hz) {
            const xs = b._radio.bandAmplitudes(netOf(name, term), tMs / 1000).filter(x => Math.abs(x.hz / hz - 1) <= 0.03);
            return xs.length ? Math.max(...xs.map(x => x.volts)) : 0;
        },
        /** [[tMs, v], …] of a terminal's voltage, sampled every dt ms for ms. */
        trace (name, term, ms, dt) { const out = []; const n = Math.round(ms / dt); for (let i = 0; i < n; i++) { this.run(dt, dt); out.push([tMs, this.v(name, term)]); } return out; },
        run (ms, step = 0.25) {
            const end = tMs + ms;
            while (tMs < end - 1e-9) {
                tMs = Math.min(end, tMs + step);
                b.advanceTo(BigInt(Math.round(tMs * 1e6)));
                assert.equal(b.transientAnalysisStatus().failure, null, `${id}: solver failed by ${tMs} ms`);
                assert.equal(b._radio?.error ?? null, null, `${id}: radio front end error`);
            }
        },
        set (name, value) { b.setControl(ids[name], value); },
        get t () { return tMs; },
    };
}

/** Amplitude of the `hz` component of a [[tMs, v], …] trace (one-bin DFT about its mean). */
const amplitude = (tr, hz) => {
    const m = tr.reduce((a, x) => a + x[1], 0) / tr.length;
    let re = 0, im = 0;
    for (const [t, v] of tr) { re += (v - m) * Math.cos(2 * Math.PI * hz * t / 1000); im += (v - m) * Math.sin(2 * Math.PI * hz * t / 1000); }
    return 2 * Math.hypot(re, im) / tr.length;
};
/** Amplitude of the `hz` component of a [[tMs, v], …] trace, Hann-windowed about its mean (a short window leaks less). */
const hannAmplitude = (tr, hz) => {
    const m = tr.reduce((a, x) => a + x[1], 0) / tr.length;
    let re = 0, im = 0, w0 = 0;
    tr.forEach(([t, v], i) => {
        const w = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (tr.length - 1));
        w0 += w; re += w * (v - m) * Math.cos(2 * Math.PI * hz * t / 1000); im += w * (v - m) * Math.sin(2 * Math.PI * hz * t / 1000);
    });
    return 2 * Math.hypot(re, im) / w0;
};
/** Zero-crossing frequency (Hz) of a [[tMs, v], …] trace about its mean. */
const crossings = (tr) => {
    const m = tr.reduce((a, x) => a + x[1], 0) / tr.length;
    let z = 0;
    for (let i = 1; i < tr.length; i++) if ((tr[i - 1][1] - m) * (tr[i][1] - m) < 0) z++;
    return z / 2 / ((tr.at(-1)[0] - tr[0][0]) / 1000);
};

describe('lab radio benches (set r11) behave as documented', { skip: SKIP }, () => {
    test('lab-vhf-superhet: the 98 MHz station\'s tone at the FM IF chip; off the station, no tone', () => {
        const listen = (tune) => {
            const x = bench('lab-vhf-superhet');
            if (tune !== undefined) x.set('tune', tune);
            x.run(1.5);
            const tr = x.trace('ifc', 'out', 2, 0.01);
            return { a1k: amplitude(tr, 1000), a2k: amplitude(tr, 2000), a600: amplitude(tr, 600), ifv: x.band('f', 'out', 10.7e6) };
        };
        const on = listen(), off = listen(0.6);
        // MEASURED 2026-11-25: tuned, 1 kHz 0.220 V, 2 kHz 2.8e-3 V, the IF at the filter's output 7.2e-3 V; tuning 0.60, 1 kHz 6.8e-7 V.
        assert.ok(on.a1k > 0.1, `tuned to 98 MHz: the 1 kHz programme ${on.a1k} V`); // MEASURED 2026-11-25: on.a1k > 0.1 -> observed 0.220.
        assert.ok(on.a2k < on.a1k / 5, `undistorted: 2 kHz ${on.a2k} V`); // MEASURED 2026-11-25: 2.8e-3 against 0.220 -> observed 1.3 %.
        assert.ok(on.ifv > 1e-3, `the IF out of the ceramic filter: ${on.ifv} V`); // MEASURED 2026-11-25: on.ifv > 1e-3 -> observed 7.2e-3.
        assert.ok(off.a1k < on.a1k / 100, `tuned away: ${off.a1k} V at 1 kHz`); // MEASURED 2026-11-25: 6.8e-7 against 0.220 -> observed 3e5x.
    });

    // lab-vhf-tracking-superhet: one tuning voltage, two tanks fitted to the
    // varicap curve, a discrete local oscillator. Each scenario reads, after
    // 2.5 ms (the tuning voltage settled, the oscillator steady): the
    // oscillator's frequency (its band's centre plus its own rotation), the
    // aerial tank's resonance, the IF at the ceramic filter's output and
    // 3 ms of the FM IF chip's output.
    const tracking = (pos, l2) => {
        const x = bench('lab-vhf-tracking-superhet', (j) => {
            const ids = benchIds(BENCHES['lab-vhf-tracking-superhet']);
            j.parts.find(p => p.id === ids.tune).params.position = pos;
            if (l2) j.parts.find(p => p.id === ids.l2).params.henrys = l2;
        });
        x.run(2.5, 0.5);
        const R = x.b._radio;
        // The oscillator's band: the one swinging the discrete transistor's collector.
        const qc = x.b.getNets().find(n => n.terminals.some(t => t.part === x.ids.q && t.terminal === 'collector')).id;
        const swing = (b) => R.bandAmplitudes(qc, x.t / 1000).find(a => a.hz === b.hz)?.volts ?? 0;
        const lo = R._bands.filter(b => b.hz > 50e6 && swing(b) > 0.1).sort((a, b) => swing(b) - swing(a))[0];
        LOG_R11('bands', pos, l2, R._bands.map(b => `${(b.hz / 1e6).toFixed(2)}:${swing(b).toExponential(2)}`).join(' '));
        assert.ok(lo, `tune ${pos}: the local oscillator runs`);
        const fLo = lo.hz + lo.rotationHz();
        const aerial = R._resonances.map(r => r.hz).filter(f => f > 50e6 && Math.abs(f - lo.hz) > 2e6);
        const ifv = x.band('f', 'out', 10.7e6);
        const tr = x.trace('ifc', 'out', 5, 0.01);
        const a = (hz) => hannAmplitude(tr, hz);
        const r = { fLo, fRx: fLo - 10.7e6, aerial, ifv, a400: a(400), a600: a(600), a1k: a(1000), a1k5: a(1500), hz: crossings(tr),
            loCollector: x.band('q', 'collector', lo.hz), loAtMixer: x.band('u', 'osc_b', lo.hz) };
        return r;
    };
    test('lab-vhf-tracking-superhet: the discrete oscillator and the aerial tank track 10.7 MHz apart across the band; each station plays where it is', () => {
        const lo = tracking(0.148), mid = tracking(0.378), hi = tracking(0.783);
        LOG_R11('tracking', JSON.stringify({ lo, mid, hi }));
        for (const [name, r, f] of [['92 MHz', lo, 92e6], ['98 MHz', mid, 98e6], ['106 MHz', hi, 106e6]]) {
            // MEASURED 2026-11-28: the oscillator 10.7 MHz above each station within 0.1 MHz.
            near(r.fRx / 1e6, f / 1e6, 0.15, `${name}: oscillator − 10.7 MHz (MHz)`);
            // MEASURED 2026-11-28: the aerial tank within 0.7 MHz of the received frequency (its loaded half-width is ~2.5 MHz).
            assert.ok(r.aerial.some(fa => Math.abs(fa - r.fRx) < 1e6), `${name}: the aerial tank tracks (${r.aerial.map(fa => (fa / 1e6).toFixed(2))} MHz against ${(r.fRx / 1e6).toFixed(2)})`); // MEASURED 2026-11-28: |aerial − received| < 1e6 -> observed 0.21 / 0.43 / 0.72 MHz.
        }
        // The oscillator is the discrete transistor: its collector carries the
        // swing, the mixer IC's oscillator pin a part of it through 2.2 pF.
        // MEASURED 2026-11-28: collector 1.94 / 2.13 / 2.35 V, osc_b 0.68 / 0.75 / 0.83 V (92 / 98 / 106 MHz).
        for (const r of [lo, mid, hi]) assert.ok(r.loCollector > 0.5 && r.loAtMixer > 0.05 && r.loAtMixer < r.loCollector, `the discrete oscillator drives the mixer (${r.loCollector} V at its collector, ${r.loAtMixer} V at osc_b)`); // MEASURED 2026-11-28: collector > 0.5, osc_b > 0.05 -> observed 1.94-2.35 V, 0.68-0.83 V.
        // Each station's own programme where it is tuned in: its tone's
        // frequency from the detector output's zero crossings over 5 ms, and
        // its level (Hann-windowed). MEASURED 2026-11-28: 601 / 1002 / 1503 Hz,
        // 0.249 / 0.226 / 0.196 V; oscillator − 10.7 MHz 92.006 / 98.002 / 105.998
        // MHz; aerial tank 91.79 / 97.57 / 105.28 MHz.
        for (const [name, r, hz, amp] of [['92 MHz', lo, 600, lo.a600], ['98 MHz', mid, 1000, mid.a1k], ['106 MHz', hi, 1500, hi.a1k5]]) {
            near(r.hz, hz, 0.1 * hz, `${name}: the programme's tone (Hz)`);
            assert.ok(amp > 0.1, `${name}: its ${hz} Hz at the detector (${amp} V)`); // MEASURED 2026-11-28: amp > 0.1 -> observed 0.249 / 0.226 / 0.196.
        }
    });
    test('lab-vhf-tracking-superhet: the marker just below the band sits at the pot\'s low end stop once the oscillator coil is trimmed', () => {
        const trimmed = tracking(0);
        LOG_R11('marker trimmed', JSON.stringify(trimmed));
        const off = tracking(0, 65e-9);
        LOG_R11('marker off', JSON.stringify(off));
        // MEASURED 2026-11-28: trimmed (63 nH) 87.291 MHz, 400 Hz 0.054 V, IF 2.4 mV;
        // 65 nH 85.76 MHz, 400 Hz 3.5e-6 V, IF 2.6e-7 V.
        near(trimmed.fRx / 1e6, 87.3, 0.1, 'trimmed: received at the end stop (MHz)');
        assert.ok(trimmed.a400 > 0.01 && trimmed.ifv > 1e-3, `trimmed: the marker's 400 Hz (${trimmed.a400} V), IF ${trimmed.ifv} V`); // MEASURED 2026-11-28: a400 > 0.01, ifv > 1e-3 -> observed 0.054, 2.4e-3.
        // 65 nH, not 61 nH: at 61 nH the oscillator tank lands 1.2 MHz from the
        // 98 MHz station, the engine centres the oscillator's band on that
        // station and the oscillation never starts (an engine limitation,
        // measured 2026-11-28; without the station it runs at 99.6 MHz).
        assert.ok(off.fRx < 86.3e6, `coil 65 nH: the end stop moves down (${(off.fRx / 1e6).toFixed(2)} MHz)`); // MEASURED 2026-11-28: off.fRx < 86.3e6 -> observed 85.76 MHz.
        assert.ok(off.a400 < trimmed.a400 / 20, `coil 65 nH: the marker gone (${off.a400} V)`); // MEASURED 2026-11-28: 3.5e-6 against 0.054 -> observed 1.6e4x.
    });

    test('lab-skywave: the distant 702 kHz station by day and after dark', () => {
        const at = (dial) => {
            const x = bench('lab-skywave');
            x.set('ant', dial);
            x.run(2, 0.5);
            const ifv = x.band('l3', 'a', 457e3);
            const tr = x.trace('d', 'cathode', 2, 0.02);
            return { ifv, a700: amplitude(tr, 700) };
        };
        const noon = at(0.5), night = at(22 / 24);
        // MEASURED 2026-11-25: IF 2.5e-3 V at noon, 0.41 V at 22:00; the 700 Hz tone at the detector 3.8e-3 / 1.8e-2 V
        // (at night the IF stage clips, which flattens the AM: the tone grows less than the carrier).
        assert.ok(night.ifv > 50 * noon.ifv, `IF at 22:00 ${night.ifv} V against noon ${noon.ifv} V`); // MEASURED 2026-11-25: 0.41 against 2.5e-3 -> observed 164x.
        assert.ok(night.a700 > 3 * noon.a700, `its 700 Hz tone at the detector: night ${night.a700} V, noon ${noon.a700} V`); // MEASURED 2026-11-25: 1.8e-2 against 3.8e-3 -> observed 4.8x.
    });
});
