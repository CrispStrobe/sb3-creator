# rc2014-z80-cards — expected behaviour

## Circuit

A drawn RC2014-style Z80 card bus composed from the shared card composer:
Z80 CPU (the clock is supplied by the machine adapter rather than a board
waveform source), 28C256 ROM at 0000h-7FFFh, 62256
SRAM at 8000h-FFFFh, MC6850 ACIA at 80h-FFh, 74HC244 input buffer at
00h-7Fh with eight 10k pulldown resistors and eight clickable SPST switches,
and 74HC374 output latch at 00h-7Fh driving eight 220 ohm LED branches.
74HC00 and 74HC32 glue implements A15 memory banking and the direction-aware
shared port decode.

## Program

The gallery ROM is assembled from main.s. It is the three-instruction Z80
loop:
`IN A,(00h)` reads the 74HC244 input buffer, `OUT (00h),A` writes the
74HC374 output latch, and `JR LOOP` repeats.

## Observable behaviour

- The Z80 extractor decodes the ROM low half, RAM high half, ACIA at 80h,
  and the 74HC244 input buffer and 74HC374 output latch sharing port 00h-7Fh
  with direction-aware select masks.
- With all switches open the input buffer reads 00h and the eight-LED output
  stays dark. Closing switch SWn drives the matching 74HC244 input high and
  the program mirrors that bit to 74HC374 output Qn: the matching LED lights
  and the Controller LED gauge reads 1.
- Opening switch SWn clears the matching latch output and LED again. Two or
  more switches closed at once appear as the OR of their bits on the LEDs.
- The ACIA at 80h-FFh is decoded and independent of the switch/LED port pair:
  the switch-to-LED program does not write its registers.
