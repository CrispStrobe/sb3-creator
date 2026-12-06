# eater6502-vdp-hello — expected behaviour

The Controller video display stays blank when the circuit opens. Click Run
to see `HELLO` after the ROM configures the TMS9918A and writes the glyphs and
character codes to video RAM.

```assert
# Supply rail: VCC = 5.0V
net vcc1.vcc V 5.00 +-0.01
```
