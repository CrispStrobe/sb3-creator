# Capacitor discharge

Two switches, one capacitor. Close `charge` to fill it from the 5 V supply
through 1 kΩ; open `charge` and close `discharge` to empty it through the 1 kΩ
load and the LED. The LED is lit by stored energy only — its supply is
disconnected the whole time it is on.

Measured on the engine (`--set charge=1`, then at t = 2.9 s
`charge → 0`, `discharge → 1`):

| t | capacitor | LED current |
|---|---|---|
| 0.1 s | 0.48 V | 0.00 mA |
| 1.0 s | 3.16 V | 0.00 mA |
| 2.9 s | 4.72 V | 0.00 mA |
| 3.0 s | 4.44 V | 2.71 mA |
| 3.5 s | 3.37 V | 1.67 mA |
| 4.0 s | 2.71 V | 1.03 mA |
| 5.0 s | 2.03 V | 0.41 mA |
| 7.0 s | 1.63 V | 0.09 mA |

Charging time constant is 1 kΩ × 1000 µF = **1 s**, which the 0.1 s / 1.0 s rows
follow (63 % of 5 V after one τ). During discharge, both the capacitor voltage and the LED
current fall. The LED's current drops sharply as the capacitor approaches its
nominal forward voltage. The diode model still carries a small current below
that voltage, so the final part of the discharge is slower.

```assert
# Charge/discharge circuit: supply 5V, tau = 1k * 1000uF = 1s
net src.pos V 5.00 +-0.01
```

<!-- engine-provenance -->
> **Engine provenance.** The measured numbers on this page were last held against
> `bw-board@d52c260` and `bw-circuit-ui@0e837dd` — the revisions pinned in
> `test/fixtures/siblings.json`. `test/expected-quantities-hold.test.mjs` compares
> **3 of this page's 35** numeric claims against that engine
> (0 of them disagreeing) and declines the rest with a stated reason;
> `node scripts/expected-claim-census.mjs pc29-capacitor-discharge` prints them one by one.
<!-- engine-provenance -->
