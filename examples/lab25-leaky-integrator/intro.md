---
level: advanced
age: 14+
prereqs: [lab-opamp-integrator]
teaches: [op-amp, integrator, first-order, time-constant, saturation]
---
## What you see
An op-amp first-order leaky integrator: an LM358 runs on +5 V / −5 V rails, with a 10 kΩ input resistor RIN feeding the inverting input, a 10 kΩ feedback resistor RF and a 0.2 µF feedback capacitor CF from the output back to the inverting input, and the non-inverting input at ground. A −1 V source is switched into RIN by **Input step**, while a 10 kΩ pulldown brings the input back to 0 V when the switch opens. A second switch, **High gain**, puts a 1 kΩ resistor in parallel with RIN. An analog meter reads the op-amp output.

## Try this
1. Click **Run** with both buttons off. The capacitor is uncharged and the output sits at 0 V.
2. Click **Input step** to connect −1 V through 10 kΩ to the inverting input. The output rises from 0 V toward +1 V (gain −RF/RIN = −1), reaching about 63% of the final value after one time constant τ = RF·CF = 10 kΩ × 0.2 µF = 2 ms and about 86% after two time constants (4 ms). Watch the meter climb.
3. Click **Input step** again to remove the source. The input returns to 0 V through the pulldown, and the output decays toward 0 V: about 37% remains after 2 ms and about 14% after another 2 ms — the same 2 ms time constant in both directions.
4. Click both **Input step** and **High gain**. The 1 kΩ resistor in parallel with 10 kΩ makes the input resistance about 909 Ω, so the target gain is about 11 and the op-amp wants roughly +11 V output while powered from +5 V. The output saturates near 3.4 V, well below the +5 V rail, and the meter stops climbing.
5. Open both buttons and watch the saturated output discharge through RF and CF back toward 0 V. The needle falls from its clamped value rather than from the 11 V target — the circuit only ever stored what the output could reach.

## What is going on
An ideal op-amp with negative feedback holds its inverting input at the same voltage as its non-inverting input, here 0 V. The input current into RIN is therefore fixed by V_IN and RIN; because the inverting node cannot absorb current, that current flows through the RF/CF feedback pair. With a resistor and capacitor in parallel in the feedback path, the output obeys the first-order differential equation dV_out/dt + V_out/(RF·CF) = −V_IN/(RIN·CF): a leaky integrator. Setting V_IN = −1 V gives a final value of −(−1)·RF/RIN = +1 V and a time constant τ = RF·CF = 2 ms, so the step response is 1 − e^(−t/τ) and, when the input returns to 0 V, the output decays as e^(−t/τ). Adding 1 kΩ in parallel with RIN raises the gain to ~11; the output runs out of headroom at the LM358's upper output swing (about 3.4 V on a 5 V supply), which is saturation: the feedback loop cannot make the inverting node follow the desired output any further, so the op-amp output clamps and the capacitor voltage stops changing.

## Why it matters
First-order op-amp circuits are the building blocks of analog computers, filters and control loops. The same time constant describes charging and decay, and comparing measured values at one and two time constants against e^(−1) and e^(−2) checks that real circuit behavior matches the differential equation. Saturation is equally important: a real amplifier cannot swing past its supply rails, so gain settings that ask for more headroom simply clamp and lose information.
