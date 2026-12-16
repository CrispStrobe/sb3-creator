# arduino-sk-p07-keyboard — expected behaviour

## Circuit

Arduino Uno D2, D3, D4, D5 <- four pushbuttons with pull-downs. D8 → 220 Ω → speaker → GND (the resistor keeps the speaker's low-resistance voice coil from overloading the pin).

## Program

Each button plays a different note: D2 = C4 (262 Hz), D3 = D4 (294 Hz), D4 = E4 (330 Hz), D5 = F4 (349 Hz). When no button is pressed, the speaker is silent.

## Observable behaviour

- **No buttons pressed:** speaker is **silent**.
- **Button on D2:** speaker plays **262 Hz** (C4).
- **Button on D3:** speaker plays **294 Hz** (D4).
- **Button on D4:** speaker plays **330 Hz** (E4).
- **Button on D5:** speaker plays **349 Hz** (F4).
- Press multiple buttons: the last-checked active button determines the pitch.

## What this verifies

1. Four-key input -> four distinct tones
2. `set tone speaker to` with different frequencies per button
3. Speaker silence when no button is pressed

```assert
# Supply rail: VCC = 5.0V
net VCC.vcc V 5.00 +-0.01
```
