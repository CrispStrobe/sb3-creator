# w65c02-music-workstation — expected behaviour

Click Run: the TMS9918A text frame is 256 × 192 and shows a 13-pixel note
glyph, while VIA port B reads `$55`, the VIA Status widget shows port A keys
and port B, and the live Audio widget lists voices A/B/C as silent. Click the VDP screen and hold an arrow key (or W/A/S/D):
the VIA Status widget shows the pressed key and VIA B `$10 | key`, the Audio
widget switches voice A on at the selected period (key 0 = 440 Hz, key 2 = 568 Hz). Releasing returns port B to `$55`
and silences the voice.

```assert
# Supply rail: VCC = 5.0V
net vcc1.vcc V 5.00 +-0.01
```


## Source profiles

`profiles.json` publishes three rebuildable profiles for this map: `blocks`
(`program.bw`), `c-cc65` (`program.c`) and `asm-ca65` (`main.s` + `rom.cfg`).
Each uses reset/IRQ/NMI vectors at `$8000` and produces the same ordered
AY/VDP/VIA register-write trace on boot and key press/release. `c-llvm-mos`
names its missing optional Toolchains pack and points at the available cc65
profile; `crispbasic` names the missing AY/TMS9918/VIA primitives for this map
and points at the available profiles.
