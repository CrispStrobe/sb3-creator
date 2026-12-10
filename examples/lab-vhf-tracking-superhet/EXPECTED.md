# lab-vhf-tracking-superhet — expected behaviour

## Circuit
- 6 V. Aerial: a half-wave folded dipole (0.95 m, 300 Ω) through 1 pF onto the aerial tank: an air-core VHF coil (77.8 nH, Q 60) with 10 pF and a BB910 varicap (through 1 nF) across it. From its top, 2.2 pF go into input A of the mixer IC (input B held by 100 nF).
- Local oscillator: a BF199 RF transistor in common base (base on 10 kΩ / 4.7 kΩ, bypassed by 1 nF; emitter 2.2 kΩ; Colpitts feedback 2.2 pF collector–emitter, 22 pF emitter–ground). Its collector tank is the oscillator coil (63 nH, Q 60) to +6 V with 8.2 pF, and a second BB910 behind a 470 pF padding capacitor. The collector drives the mixer IC's oscillator pin through 2.2 pF; the chip's own oscillator transistor has no tank and is only a buffer.
- Tuning: 47 kΩ, the 100 kΩ tuning pot and 47 kΩ across the supply; the wiper feeds both varicaps through 100 kΩ each.
- IF: output A into a 10.7 MHz ceramic filter, then the FM IF IC (limiter and quadrature detector). Its output (10 nF) goes through 100 nF to a crystal earphone.
- Broadcast: a marker carrier just below the band at 87.3 MHz (10 mV/m, 400 Hz tone, 15 kHz deviation), and stations at 92 MHz (20 mV/m, 600 Hz), 98 MHz (50 mV/m, 1 kHz) and 106 MHz (30 mV/m, 1.5 kHz), each with 75 kHz deviation.

## Observable behaviour
- Tuning pot 0.148 / 0.378 (as authored) / 0.783: the 92 / 98 / 106 MHz station, its own tone at the IF chip's output at about 0.2–0.25 V.
- Across the band the oscillator stays 10.7 MHz above the aerial tank's resonance, within 0.7 MHz (the tank's loaded half-width is about 2.5 MHz).
- At the pot's low end stop: the marker's 400 Hz tone (it carries a smaller deviation, so it is quieter: about 0.05 V).
- With the oscillator coil at 65 nH instead of 63 nH: the end stop receives 85.8 MHz, and the marker is gone.

## Measured on the engine
bw-board 818e0263, `test/lab-circuits-r11.test.mjs`, after 2.5 ms (0.5 ms advances), 5 ms of audio at 10 µs:

| Tuning pot | Oscillator − 10.7 MHz | Aerial tank | IF at the filter | Tone (crossings) | Its level |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 0 (end stop) | 87.291 MHz | 87.24 MHz | 2.4 mV | 401 Hz | 0.054 V |
| 0.148 | 92.006 MHz | 91.79 MHz | 4.5 mV | 601 Hz | 0.249 V |
| 0.378 | 98.002 MHz | 97.57 MHz | 14.4 mV | 1002 Hz | 0.226 V |
| 0.783 | 105.998 MHz | 105.28 MHz | 8.2 mV | 1503 Hz | 0.196 V |
| 0, oscillator coil 65 nH | 85.764 MHz | 87.24 MHz | 2.6×10⁻⁷ V | — | 3.5×10⁻⁶ V |

The tuning voltage runs from 1.45 V at the low end stop to 4.55 V at the top. The oscillator's swing is 1.8–2.4 V at the BF199's collector and 0.63–0.83 V at the mixer's oscillator pin. At the top end stop (pot 1) the oscillator − 10.7 MHz read 109.2 MHz with the oscillator coil at 63.2 nH, before its final trim to 63 nH.

## What this verifies
1. Tracking: two varicap tanks, one with a parallel capacitor and one with a padding capacitor, follow one tuning voltage 10.7 MHz apart across the whole band. Each station is received where its own frequency is.
2. The local oscillator is a discrete transistor; the mixer IC only mixes.
3. The band start is set by the oscillator coil: a marker carrier just below the band belongs at the low end stop.

## Not modelled
- **Each station twice with the quadrature coil misaligned.** On the engine, the FM IF chip limits fully above about 30 µV. With the chip's quadrature knob at 0 (its tank 150 kHz low), the 98 MHz station has one best tuning spot, about 90 kHz low (1 kHz at 0.22 V), not two. Aligned, the spot is at the centre (0.228 V). These sweeps ran on a draft of this bench that still carried the earphone coil, switched off. The amplitude change on the filter's flanks never reaches the detector, so no second image appears.
- **Clicks from an earphone coil.** An air coil switched across the battery and linked to the aerial coil was tried. Between stations, breaking its current gave a 4.3 mV click against a 2×10⁻⁶ V background. On a station it stopped the local oscillator altogether (its band from 2.1 V to 10⁻⁵ V) and silenced the programme. The engine's radiated impulse is far too large here: it rang the 11 MHz IF band to 3.7 V. The coil is left off this bench.
- **The supply-ripple howl** with the tuning-voltage capacitors removed, the IF chip's AGC and tuning meter, and a discrete RF preamplifier.
- **An oscillator coil detuned to 61 nH** (up instead of down) puts the oscillator tank 1.2 MHz from the 98 MHz station. The engine then centres the oscillator's band on that station, and the oscillation does not start. Without the station it runs at 99.6 MHz. That is an engine limitation, so the check uses 65 nH.

```assert
# supply; the tuning voltage (pot at 0.378 between 1.45 and 4.55 V); the mixer's input bias (0.23 of the supply)
net vsource_2.pos V 6.00 +-0.01
net potentiometer_12.wiper V 2.62 +-0.05
net sa612_15.in_b V 1.38 +-0.03
```

<!-- engine-provenance -->
> **Engine provenance.** The measured numbers on this page were last held against
> `bw-board@d52c260` and `bw-circuit-ui@0e837dd` — the revisions pinned in
> `test/fixtures/siblings.json`. `test/expected-quantities-hold.test.mjs` compares
> **21 of this page's 89** numeric claims against that engine
> (0 of them disagreeing) and declines the rest with a stated reason;
> `node scripts/expected-claim-census.mjs lab-vhf-tracking-superhet` prints them one by one.
<!-- engine-provenance -->
