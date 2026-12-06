# Z80 Computer, USB-FIFO Design

## Run the breadboard

Open the example in Circuit and click Run. One LED lights at a time,
from LED 0 through LED 7, and the sequence repeats. The LEDs are dark
before the ROM writes its first value to the latch.

To control the LEDs yourself, open **Build Machine** and load the
**Switch Mirror** ROM preset. Toggle the four DIP switches on the third
breadboard. Switches 1–4 control LEDs 0–3. LEDs 4–7 stay dark. Set all
four switches off to clear the display.

The example uses four breadboards. The first carries the CPU, RAM and ROM.
The second carries the memory decode and reset circuit. The third carries
the port strobes, DIP switches, input buffer and output latch. The fourth
carries all eight LEDs, with their resistors split across the last two boards.

## How the wiring works

- ROM responds at `$0000–$7FFF` and RAM at `$8000–$FFFF`. The decode
  uses the CPU's /MREQ and A15 pins. Both memory chips use /RD for
  output enable, and the ROM's write enable is tied high.
- `OUT (0),A` clocks the 74HC374 latch that drives the eight LEDs.
  `IN A,(0)` enables the 74HC244 buffer that reads the DIP switches.
  The two chips share port 0 and use separate strobes from /IORQ and
  /WR or /RD.
- The example is based on the MIT-licensed PainfulDiodes Z80 design. It uses a 32 KiB
  EEPROM and a simulator-provided CPU clock. USB serial via the
  original design's FTDI UM245R is outside this simulation.

## Check the wiring

With Brickwright's dependencies installed, run this from the repository root.

```sh
node overlay/scratch-gui/examples/z80-pd-bench/check-extract.mjs
```

The check verifies the decoded memory ranges and both port 0 devices. Set
`BW_BOARD_DIR` to a bw-board checkout to use its extractor.

```assert
# Supply rail: VCC = 5.0V
net vcc1.vcc V 5.00 +-0.01
```
