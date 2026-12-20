# lab25-leaky-integrator — expected behaviour

## Circuit

A drawn first-order leaky integrator: an LM358 powered from +5 V and −5 V
rails, with its non-inverting input at GND. A 10 kΩ RIN feeds the inverting
input; a 10 kΩ RF and 0.2 µF CF are connected in parallel from the output
back to the inverting input. A −1 V source is switched onto RIN's input by
sw_in; a 10 kΩ pull-down holds the input at 0 V when sw_in is open. sw_gain
places a 1 kΩ RIN2 in parallel with RIN. An analog meter reads the output with
1.5 V full scale.

## Controls

Two Controller buttons, both initially open (off):
- **Input step** binds sw_in: applies −1 V at RIN.
- **High gain** binds sw_gain: parallels 1 kΩ with RIN.

## Observable behaviour

- With both switches open the output sits near 0 V.
- Closing Input step drives the output toward +1 V with time constant
  τ = RF·CF = 2 ms. After 2 ms the output is about 1 − e^(−1) = 0.632 V; after
  4 ms about 1 − e^(−2) = 0.865 V. Stepping the same interval in smaller
  solver substeps agrees within tolerance.
- Opening Input step returns the input to 0 V via the pull-down and the output
  decays to 0 V with the same τ: after 2 ms about e^(−1) of the starting
  output remains, and after a further 2 ms about e^(−2).
- Closing both Input step and High gain reduces the effective RIN to about
  909 Ω, asking for a gain near 11 and +11 V out. The LM358 clamps near 3.4 V,
  well below the +5 V rail, and the output holds constant; opening both lets
  the clamped output discharge toward 0 V.
