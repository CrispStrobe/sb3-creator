---
level: intermediate
age: 12+
prereqs: [03-night-light]
teaches: [thermistor, hysteresis, control-loop]
---
## What you see
Watch the heater LED cycle as the resistor warms the thermistor and the thermistor cools again. The LED indicates heater current. The series resistor supplies the heat in the simulation. An NTC thermistor in a voltage divider feeds the ADC, and the gap between the two thresholds prevents the heater from flickering on and off at the boundary. This example works on all supported microcontrollers — pick a different device in the toolbar to see the adapted circuit.

## Try this
1. Run the program at the default bench temperature of 25 °C. Watch the LED turn on, go dark as the thermistor warms, and turn on again as it cools. Use the meter on the junction of the thermistor and the 10 kΩ resistor to follow the sensor voltage.
2. Notice the heater does not turn off at the same temperature it turned on — there is a gap. That is hysteresis.
3. Widen or narrow the hysteresis band in the code and observe how it changes the switching behaviour.

## What is going on
An NTC thermistor's resistance falls as temperature rises. In the voltage divider, this produces a higher ADC reading when it is warm and a lower one when cold. A naive threshold would cause the heater to chatter on and off rapidly near the set point. Hysteresis solves this: the program uses two thresholds — a lower one to turn the heater on and a higher one to turn it off. Between those two values the heater stays in whatever state it was already in. This dead band eliminates jitter.

## Why it matters
Every thermostat, fridge, and HVAC system uses hysteresis. Without it, a relay or compressor would cycle hundreds of times per minute near the set point, wasting energy and destroying the hardware. This pattern applies to any on/off controller, not just temperature.

## Go further
- [03-night-light](../03-night-light) — the simpler version without hysteresis for comparison.
- [10-motor-speed](../10-motor-speed) — proportional analog control instead of on/off.
- Experiment: add a second LED that blinks when the temperature is inside the hysteresis band, showing the "dead zone."
