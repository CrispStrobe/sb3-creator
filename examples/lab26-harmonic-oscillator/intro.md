---
level: advanced
age: 14+
prereqs: [lab25-leaky-integrator]
teaches: [op-amp, oscillator, integrator, harmonic-oscillator, damping]
---
## What you see
A three-op-amp analog harmonic oscillator built from one LM324 on +5 V / −5 V rails. Op-amp 1 with RX = 10 kΩ and CX = 80 nF is an inverting integrator whose output is the position voltage x. Op-amp 2 with RV = 10 kΩ and CV = 80 nF is a second integrator whose output is the velocity voltage v; a 1 TΩ resistor RD and a switched 50 kΩ RDAMP sit in parallel with CV. Op-amp 3 with RINV = RFB = 10 kΩ is a unity-gain inverter that feeds −v back to the first integrator, closing the loop. An oscilloscope probe shows x on channel 1 and v on channel 2. A 100 kΩ resistor and the momentary **Kick** button inject a small current from a 5 V source into the first integrator's summing node to start the oscillation.

## Try this
1. Click **Run**. With no energy stored, both x and v sit near 0 V.
2. Hold **Kick** for a short moment (about 0.1–0.2 s) and release it. The two integrators now hold nonzero state, and the loop oscillates freely: x and v are sine waves in quadrature at f = 1/(2π·R·C) = 1/(2π × 10 kΩ × 80 nF) ≈ 199 Hz, a period of about 5.03 ms. Open the **Scope** and watch the two channels keep a constant amplitude of roughly 0.35 V peak after the kick is released.
3. Click **Damping** to switch the 50 kΩ resistor in parallel with CV. The feedback now removes energy each cycle with damping ratio ζ ≈ R/(2·50 kΩ) = 0.1, so the envelope shrinks to about e^(−2πζ) ≈ 53% per cycle while the oscillation frequency shifts only slightly. Click **Damping** again to return to the undamped constant-amplitude case (then kick again if it has decayed).
4. Note the phase between channels: when x is at a positive peak, v is near zero and about to go negative by a quarter cycle (T/4 ≈ 1.26 ms); when x crosses zero downward, v is at its negative peak. That quarter-period phase relation is the signature of a harmonic oscillator, and the frequency depends only on the integrator RC values.

## What is going on
An op-amp integrator with R and C has output change proportional to the integral of its input: x' = −v_inv/(R·C). The unity-gain inverter makes v_inv = −v, so x' = ω·v. The second integrator integrates x: v' = −ω·x minus any damping term. With the damping resistor effectively absent (1 TΩ), differentiating the first equation and substituting the second gives x'' = −ω²·x, the simple harmonic oscillator equation with angular frequency ω = 1/(R·C) = 1250 rad/s (f ≈ 199 Hz). Its solution is a sine/cosine pair of constant total energy; the capacitor voltages CX and CV store the position and velocity states. Adding RDAMP in parallel with CV draws a current proportional to v, changing the second equation to v' = −ω·x − 2ζω·v with ζ = R/(2·RDAMP) = 0.1; the solution is a damped sinusoid whose envelope decays as e^(−ζωt), losing about 47% of its amplitude per cycle. The Kick resistor charges the first capacitor slightly while the button is held, giving the oscillator its initial position/velocity and therefore a visible amplitude; releasing it lets the free solution continue.

## Why it matters
This two-integrator loop is the analog computer's spring-mass oscillator and the core of quadrature oscillators, biquad filters and state-variable synthesizers. Its frequency is set by RC ratios, its damping by a feedback resistor, and its two state capacitors are exactly the position and velocity variables of the second-order differential equation. Comparing the measured period with 2πRC and the envelope ratio per cycle with e^(−2πζ) shows how an analog circuit solves a differential equation in real time.
