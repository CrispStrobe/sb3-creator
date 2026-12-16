# arduino-sk-p06-light-theremin — expected behaviour

## Circuit

Arduino Uno A0 <- wiper of 10 kohm pot (simulating LDR). D8 → 220 Ω → speaker → GND (the resistor keeps the speaker's low-resistance voice coil from overloading the pin).

## Program

Phase 1 (5 s): calibrates sensor range by recording min/max over 100 readings. Phase 2: maps sensor reading from calibrated range to speaker frequency and plays the tone.

## Observable behaviour

- **First 5 seconds (calibration):** move the pot to set the sensor range. No sound yet.
- **After calibration:** speaker pitch tracks the pot position:
  - Pot at calibrated minimum -> low pitch.
  - Pot at calibrated maximum -> high pitch.
  - Smooth pitch changes as pot is turned — like a theremin.

## What this verifies

1. Auto-calibration: recording min/max over a 5-second window
2. Sensor-to-frequency mapping within calibrated range
3. Continuous tone modulation on the speaker

```assert
# Supply rail: VCC = 5.0V
net VCC.vcc V 5.00 +-0.01
# The bench seats a real ldr, not a potentiometer standing in for one. Dark
# is the engine's default (no light control set): rDark 1 MOhm against the
# 10k pulldown gives 5 V * 10k/1.01M = 0.0495 V, and the pitch rises as the
# LDR is lit.
net LDR_ldr.b V 0.0495 +-0.005
```
