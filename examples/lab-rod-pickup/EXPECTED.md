# lab-rod-pickup — expected behaviour

## Circuit
- The 250 µH ferrite winding couples through 10 nF into the 9 V transistor preamp. The base uses a 4.7 kΩ / 1 kΩ divider. The collector has a 4.7 kΩ load, and a 100 µF capacitor bypasses the 1 kΩ emitter resistor.
- The slide switch connects 4.7 nF from the base to ground. The field probe models a hand near the rod.
- The collector feeds a 10 kΩ volume control and an LM386 with gain 200. Its output drives the speaker and a red LED.

## Observable behaviour
- Give the emitter capacitor about 120 ms of simulation time to charge. The preamp collector settles near 4.83 V.
- With the switch open, all three broadcast carriers are demodulated. Their audio tones are 400 Hz, 1 kHz and 1.5 kHz. The 400 Hz tone dominates, and the amplifier output swings about 0.81 V peak to peak.
- With the capacitor connected, each measured station tone falls below one tenth of its original amplitude. The measured total output is about 0.014 V peak to peak.
- With the capacitor connected and a hand close to the rod, the output carries a 50 Hz hum at about 0.64 V peak to peak.

## Measured on the engine

The exact pinned `bw-board` and `bw-circuit-ui` revisions run the scenarios in `test/lab-circuits-r7a.test.mjs`. All comparisons use the same settled time window, from 120 to 160 ms.

```assert
net vsource_2.pos V 9.00 +-0.01
net ferrite_coil_3.b V 0.00 +-0.01
```

<!-- engine-provenance -->
> **Engine provenance.** The measured numbers on this page were last held against
> `bw-board@027bf7b` and `bw-circuit-ui@659431c` — the revisions pinned in
> `test/fixtures/siblings.json`. `test/expected-quantities-hold.test.mjs` compares
> **8 of this page's 21** numeric claims against that engine
> (0 of them disagreeing) and declines the rest with a stated reason;
> `node scripts/expected-claim-census.mjs lab-rod-pickup` prints them one by one.
<!-- engine-provenance -->
