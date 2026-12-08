# 47-battery-led -- expected behaviour

## Circuit

3 V battery, two AA cells (internal resistance 0.5 Ohm) -> 470 Ohm resistor -> red LED (Vf = 2.0 V at its rated current) -> battery negative.
No MCU -- pure passive circuit powered by a real battery, not VCC.

## Observable behaviour

- **Circuit current:** about 2.7 mA. With little voltage left over, the LED sits low on
  its curve: at this current it drops about 1.73 V, not its rated 2.0 V, so
  (3.0 - 1.73) / (470 + 0.5) = 2.7 mA rather than the 2.1 mA a fixed 2.0 V predicts.
- **Voltage across resistor:** 2.7 mA x 470 = 1.27 V
- **Voltage across LED:** about 1.73 V
- **Voltage drop across battery internal resistance:** 2.7 mA x 0.5 = 1.4 mV (negligible)
- **LED state:** always ON, dim but clearly lit

## What this verifies

1. A battery part works as a voltage source with internal resistance
2. Ohm's law: I = (V_bat - V_f) / R_total
3. Battery replaces VCC/GND as power source in a self-contained circuit
4. Current-limiting resistor protects the LED

```assert
# Battery: 3.0 V, two AA cells
net bat1.pos V 3.00 +-0.01
current led1 mA -2.7 +-0.3
```
