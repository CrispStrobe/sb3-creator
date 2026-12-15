# arduino-02-tone-multiple — expected behaviour

## Circuit

Arduino Uno D6, D7, D8 → three separate speakers, each through its own 220 Ω, → GND.

## Program

Cycles through three speakers in sequence, forever: speaker 1 at 440 Hz for 200 ms, speaker 2 at 523 Hz for 500 ms, speaker 3 at 659 Hz for 300 ms.

## Observable behaviour

Each cycle (~1 second total):
1. **Speaker on D6** sounds at **440 Hz** (A4) for 200 ms, then silent.
2. **Speaker on D7** sounds at **523 Hz** (C5) for 500 ms, then silent.
3. **Speaker on D8** sounds at **659 Hz** (E5) for 300 ms, then silent.
4. Cycle repeats. Only one speaker sounds at a time.

## What this verifies

1. Multiple tone outputs on separate pins
2. Each speaker produces a distinct pitch
3. Sequential control with explicit `turn off` between notes

```assert
# Supply rail: VCC = 5.0V
net vcc1.vcc V 5.00 +-0.01
```
