# w65c02-music-workstation — expected behaviour

Click Run: the TMS9918A text frame is 256 × 192 and shows a 13-pixel note
glyph, while VIA port B reads `$55`. Click the VDP screen and hold an arrow
key (or W/A/S/D): VIA port B changes to `$10 | key`, AY tone A becomes audible
at the selected period (key 0 = 440 Hz, key 2 = 568 Hz). Releasing returns
port B to `$55` and silences the voice.

```assert
# Supply rail: VCC = 5.0V
net vcc1.vcc V 5.00 +-0.01
```
