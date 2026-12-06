# Expected behavior: eater6502-full-build

In Circuit, the LCD stays blank until Run. The demonstration ROM writes
`HI BRICKWRIGHT` to the breadboard LCD and the Controller mirrors it. Running
the editable program from Code counts from 0 to 255 on the ACIA serial console
and then wraps to 0.

```assert
# Supply rail: VCC = 5.0V
net vcc1.vcc V 5.00 +-0.01
# Contrast is preset to 15%: 5.0 × 0.15 = 0.75 V.
net contrast.wiper V 0.75 +-0.05
```

## Peripheral wiring

The LCD is genuinely in four-bit mode: PB4–PB7 carry D4–D7 and PB0–PB2 carry
RS/RW/E. That leaves all of PORTA for the simulator's PS/2 interface model:
PA0–PA7 carry its latched scan-code byte and CA1 carries data-available. The
old decorative bar graph was removed instead of claiming the same pins twice.
