# z80-text-terminal — expected behaviour

Click Run to see the MC6845 program the 40-column, 25-row, 8-scanline text
geometry. The Controller screen is 320 × 200 and shows the glyph `A` at the
top-left cell from the redistributable FUNSCII font; the serial console shows
`K` from the ACIA. A scanned PS/2 key replaces the screen cell and is stored
at RAM `$F001`.

```assert
# Supply rail: VCC = 5.0V
net vcc1.vcc V 5.00 +-0.01
```
