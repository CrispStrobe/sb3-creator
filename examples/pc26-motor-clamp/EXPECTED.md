# Motor flyback clamp

The motor runs while the switch is closed. When the switch opens, the winding's
magnetic field collapses and the current has to go *somewhere*: the flyback
diode gives it a loop to run down in, instead of a voltage spike across the
opening contact.

`l1` (1 mH) is the winding inductance in series with the winding resistance —
the engine's `dc_motor` models resistance and back-EMF only, so without an
explicit inductor there is no field to collapse and nothing to see.

Measured at the switched node (`sw1.b` / `l1.a`), switch opened at t = 10 ms.
The diode carries about 0.9 A just after the switch opens. The winding
current then decays. The switched node stays within about 1.4 V of ground
throughout the turn-off transient.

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
