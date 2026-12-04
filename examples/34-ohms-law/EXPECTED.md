# 34-ohms-law -- expected behaviour

## Circuit

VCC (5 V) -> 1 kOhm resistor -> red LED -> GND.
No MCU -- pure passive circuit, LED is always on.

The red LED model specifies a 2.0 V forward drop at 20 mA. Using 2.0 V
gives a first current estimate of 3.0 mA. At this lower current, the
simulated junction settles near 1.75 V and the branch current is a little
higher. The forward voltage depends on current.

## Observable behaviour

- **Voltage across LED:** 1.75 V
- **Circuit current:** 3.25 mA
- **Voltage across resistor:** 3.25 V
- **Power dissipated in resistor:** about 10.58 mW
- **Power dissipated in LED:** about 5.68 mW
- **Total power:** about 16.26 mW
- **LED state:** always ON, dim (3 mA is low but visible)

## What this verifies

1. Ohm's law: I = (V_supply - V_f) / R
2. KVL: V_supply = V_R + V_LED ≈ 3.25 V + 1.75 V = 5.0 V
3. The first circuit -- simplest possible LED driver

```assert
# LED anode voltage for the settled Shockley model
net r1.b V 1.75 +-0.02
```
