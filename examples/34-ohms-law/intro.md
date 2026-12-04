---
level: beginner
age: 8+
prereqs: []
teaches: [ohms-law, resistance, current]
---

## What you see

A power supply, a resistor, and an LED are wired in series. The voltage across
the resistor and the current through the circuit are displayed. This is the
simplest possible complete circuit: a source, a load, and a wire connecting
them.

## Try this

1. Click **Sim** and read the voltage across the resistor and the current
   through the circuit.
2. Double the resistor value. Compare the new current with half of the
   original current and check the LED voltage.
3. Halve the original resistor value. Compare the new current with twice the
   original reading. In each case, divide the measured resistor voltage by
   its resistance to check the branch current.

## What is going on

Ohm's law says that current equals voltage divided by resistance (I = V / R).
The supply provides a fixed voltage. The resistor gets the supply voltage
minus the LED's forward voltage, which varies with current. The 2.0 V rating
is a starting estimate. In this simulation at 5 V and 1 kΩ, the LED drops
about 1.75 V and the current is about 3.25 mA. Ohm's law gives the exact
relationship for the resistor at each operating point. Halving or doubling
the current is an estimate based on treating its voltage as constant.

## Why it matters

Every circuit calculation starts with Ohm's law. Choosing a resistor for an LED,
sizing a power supply, understanding why a wire heats up -- they all come back
to V = I * R. It is three letters, and it is the foundation of everything else
in electronics.

## Go further

- **Adding resistors together:** [35-series-resistors](../35-series-resistors)
  -- what happens when you put two resistors in a row.
- **The LED without its resistor:**
  [31-no-resistor-led](../31-no-resistor-led) -- why skipping R is destructive.
- **Experiment:** with a fixed resistor, try supply voltages of 3.3 V and 5 V.
  Calculate the expected current for each before you simulate, then check. If
  your prediction is off, remember to subtract the LED's forward voltage first.
