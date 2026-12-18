---
level: advanced
age: 16+
prereqs: [eater6502-vdp-hello]
teaches: [w65c02, ay-3-8912, tms9918, via, sound, video]
---
## What you see

A W65C02 breadboard workstation with an AY-3-8912 sound chip, a TMS9918A
video display and a W65C22 VIA. The ROM installs the $4000/$6000/$7000 map,
draws a 13-pixel note glyph in TMS9918 text mode and leaves `$55` on VIA port
B. Click the video and hold an arrow/WASD key to play a note.

## Try this

1. Click Run: the screen shows the note glyph, the Audio widget lists the
   three AY voices as silent and VIA B as `$55`, and the VIA Status widget
   shows the port-A key lines.
2. Click the display and hold key 0 (down/W): VIA Status shows the pressed
   key and VIA B `$10`; the Audio widget shows AY voice A on at 440 Hz.
3. Hold a second key while keeping the first: the higher key wins, the AY
   period changes, and releasing it falls back to the held key.
4. Release all keys: port B returns to `$55` and the AY voice goes silent.

## How it works

- The 74HC00 glue decodes A15/A14 into RAM and ROM selects, A13/A12 into the
  `$4000-$5FFF` AY window, `$6000-$6FFF` TMS9918 and `$7000-$7FFF` VIA.
- AY BDIR/BC1 are generated from the AY select, `R/W` and A0 so `$4000`
  selects a register and `$4001` writes its value.
- TMS9918 text mode places character 1 at the first name-table cell and loads
  its eight glyph rows at VRAM `$0808`; VIA port A bits 0–3 are active-low
  keys scanned by the ROM.

[65C02 assembly source](main.s) · [C source](program.c) · [Linker configuration](rom.cfg) · [Source profiles](profiles.json)

## Check the wiring

```sh
node overlay/scratch-gui/examples/w65c02-music-workstation/check-extract.mjs
```
