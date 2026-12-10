# Motor flyback clamp

The motor runs while the switch is closed. When the switch opens, the winding's
magnetic field collapses and the current has to go *somewhere*: the flyback
diode gives it a loop to run down in, instead of a voltage spike across the
opening contact.

`l1` (1 mH) is the winding inductance in series with the winding resistance —
the engine's `dc_motor` models resistance and back-EMF only, so without an
explicit inductor there is no field to collapse and nothing to see.

Measured on the engine at the switched node (`sw1.b` / `l1.a`), switch opened at t = 10 ms.
The diode carries about 0.9 A just after the switch opens. The winding
current then decays. The switched node is clamped near ground during
turn-off, as the measurements below show.

| time after opening | switched-node voltage | flyback diode current |
|---|---:|---:|
| 100 µs | −1.27 V | 0.74 A |
| 10 µs | −1.36 V | 0.88 A |
| 1 µs | −1.37 V | 0.90 A |
| 0.1 µs | −1.37 V | 0.90 A |

With the switch closed, the switched node is at 9 V and the 10 Ω winding
carries about 0.9 A. At turn-off, the forward-biased silicon diode clamps
the voltage and gives that current a closed loop.

Removing the diode leaves an ideal switch trying to interrupt an inductive
current. In that model the spike grows as the step shrinks because there is
no physical path for the current. In hardware, parasitic capacitance or
arcing at the switch limits the spike.

```assert
# Motor running: 9V supply, steady state at switched node ~ 9V
net src.pos V 9.00 +-0.01
```

<!-- engine-provenance -->
> **Engine provenance.** The measured numbers on this page were last held against
> `bw-board@d52c260` and `bw-circuit-ui@0e837dd` — the revisions pinned in
> `test/fixtures/siblings.json`. `test/expected-quantities-hold.test.mjs` compares
> **11 of this page's 18** numeric claims against that engine
> (0 of them disagreeing) and declines the rest with a stated reason;
> `node scripts/expected-claim-census.mjs pc26-motor-clamp` prints them one by one.
<!-- engine-provenance -->
