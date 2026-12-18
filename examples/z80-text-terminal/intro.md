---
level: advanced
age: 16+
prereqs: [z80-bench]
teaches: [z80-cpu, crtc, text-terminal, ps2-keyboard, shared-ram]
---
## What you see

A Z80 breadboard computer with a 40-column text display and a serial console.
The ROM programs the MC6845 CRT controller through ports `$00/$01`, writes
`A` into shared screen RAM at `$F000`, and sends `K` through the MC6850 ACIA.
The screen is 320 × 200 with an original public-domain FUNSCII character ROM.

## Try this

1. Click Run and look for the `A` on the CRTC screen and `K` in the serial
   console; the Machine Status widget reports the 40×25×8 geometry and the
   PS/2 capture byte.
2. Type on the keyboard: the scanned PS/2 byte lands at `$F001`, replaces
   the displayed glyph at `$F000`, and updates the status widget.
3. Switch the display to 40 columns by writing 40 to CRTC register R1 through
   `$00/$01`, and watch the frame width change.

## How it works

- The Z80 fetches from ROM at `$0000–$7FFF` and uses RAM at `$8000–$FFFF`.
  74HC00 gates decode `/MREQ` and `/IORQ`.
- `$00/$01` is the MC6845 address/data pair. Its framebuffer is the shared
  system RAM window at `$F000`, so a CPU store appears on screen without a
  copy. The character ROM is supplied by the machine; without it the display
  warns that fallback glyphs are being shown.
- `$40` reads the 74HC244 buffer driven by the 9-pin parallel PS/2 keyboard
  interface module. Its DA (data-available) strobe is inverted by a spare
  74HC00 gate onto the Z80 `/INT` line and gates the capture bridge; cut DA
  and the keyboard buffer reads blind. `$80–$FF` keeps the existing serial
  ACIA working.

[Original Z80 assembly source](main.s)

## Check the wiring

```sh
node overlay/scratch-gui/examples/z80-text-terminal/check-extract.mjs
```
