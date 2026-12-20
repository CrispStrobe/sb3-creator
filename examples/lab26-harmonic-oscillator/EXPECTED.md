# lab26-harmonic-oscillator — expected behaviour

## Circuit

A three-op-amp analog harmonic oscillator on one LM324 powered from +5 V and
−5 V rails, with the spare fourth op-amp parked as a grounded follower.
Op-amp 1 is an inverting integrator (RX = 10 kΩ, CX = 80 nF) with output x;
op-amp 2 is a second inverting integrator (RV = 10 kΩ, CV = 80 nF) with
output v and parallel feedback resistor RD = 1 TΩ plus a switched RDAMP =
50 kΩ; op-amp 3 is a unity-gain inverter (RINV = RFB = 10 kΩ) that feeds −v
into op-amp 1. All three non-inverting inputs are grounded. A 5 V source,
the momentary sw_kick switch and Rkick = 100 kΩ inject a small current into
op-amp 1's summing node to seed oscillation. An oscilloscope channel 1 probes
x and channel 2 probes v.

## Controls

- **Kick** is a momentary Controller button bound to sw_kick (off when
  released).
- **Damping** is a toggle Controller button bound to sw_damp; off selects
  the undamped oscillator, on adds the 50 kΩ damping resistor in parallel
  with CV.

## Observable behaviour

- With no kick the position and velocity outputs rest near 0 V.
- Holding Kick for about 0.1–0.2 s excites a free oscillation: after release
  x and v are quadrature sine waves with period T = 2π·R·C = 2π × 10 kΩ ×
  80 nF ≈ 5.03 ms (about 199 Hz) and roughly constant 0.35 V peak amplitude
  with Damping off.
- At a positive x peak, v is near zero and becomes negative a quarter period
  later (≈ 1.26 ms); at an x zero crossing, |v| is at its peak.
- Closing Damping (50 kΩ in parallel with CV) gives ζ = R/(2·50 kΩ) = 0.1.
  Successive same-sign x peaks shrink by about exp(−2πζ) ≈ 0.53 per cycle
  (roughly 47% amplitude loss per cycle) while the oscillation frequency
  shifts slightly under the damped natural frequency.
