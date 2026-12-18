# z80-text-terminal — expected behaviour

Click Run to see the MC6845 program the 40-column, 25-row, 8-scanline text
geometry. The Controller screen is 320 × 200 and shows the glyph `A` at the
top-left cell from the redistributable FUNSCII font; the serial console shows
`K` from the ACIA, and the Machine Status widget reports CRTC 40×25, 8 px
scanlines, frame/cursor state and the PS/2 capture byte. A scanned PS/2 key
replaces the screen cell, updates the status widget, and is stored at RAM
`$F001`. The PS/2 DA strobe is wired through a spare inverter gate to the Z80
`/INT` pin; cutting DA leaves keyboard reads empty. A CP/M BBC BASIC image
runs on the same I/O map with the `$40` buffer as console input (entering
`10 PRINT 6*7` / `RUN` at the PS/2 keyboard prints `42` on the CRTC screen).

```assert
# Supply rail: VCC = 5.0V
net vcc1.vcc V 5.00 +-0.01
```
