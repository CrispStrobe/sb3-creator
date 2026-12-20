# z80-compactflash-storage — expected behaviour

## Circuit

A drawn Z80 trainer: Z80 CPU, 28C256 ROM at 0000h-7FFFh (/CE=A15 low),
62256 SRAM at 8000h-FFFFh (/CS=~A15 from a 74HC00), 8-bit CompactFlash
(`compactflash8`) at ports 30h-37h, 74HC374 output latch at 40h and 74HC244
input buffer at 50h. A single 74HC138 decodes A6:A4 from the I/O cycle when
/IORQ is low. Eight switches with 10k pulldowns feed the 74HC244 A inputs;
seven LEDs with 330 ohm series resistors hang off output latch Q0-Q4, Q6 and
Q7.

## Program

main.s assembles into the 32 KiB ROM at 0000h. The guest sets SP=FFFFh and
loops reading port 50h. Switches SW0-SW4 supply a five-bit data byte, SW5
requests SAVE, SW6 requests LOAD and SW7 requests REFUSE. SAVE writes zero to
LBA0-LBA2, sends command 30h (WRITE SECTORS) to port 37h, checks the status
ERR bit, streams the selected byte followed by 511 zero bytes to port 30h,
reads sector 0 back with command 20h and compares the first byte. LOAD issues
READ SECTORS on sector 0, consumes all 512 bytes and displays the first byte.
REFUSE writes LBA 9, sends WRITE SECTORS (which sets ERR/IDNF because the card
has eight sectors), ignores the streamed byte, re-reads sector 0 and displays
its preserved first byte with the ERR LED. A 16-bit delay loop paces each
display before the switches are sampled again.

## Observable behaviour

- The Z80 extractor decodes ROM 0000h-7FFFh, RAM 8000h-FFFFh and ports:
  CompactFlash cf8 at 30h, 74HC374 latch at 40h and 74HC244 buffer at 50h.
- With all switches open the LEDs stay dark.
- Closing SW0/SW2/SW4 (pattern 15h) and SW5 writes sector 0 so its first byte
  is 15h and the remaining 511 bytes are zero; the output latch lights data
  LEDs Q0/Q2/Q4 and Q6 (OK), with Q7 (ERR) dark.
- Opening SW5, changing the switch pattern and closing SW6 loads sector 0 from
  the card: the LEDs return to 15h with OK lit and ERR dark, regardless of the
  new switch pattern.
- Closing SW7 with a new pattern attempts a write to out-of-range sector 9;
  the card reports an error and leaves sector 0's first byte unchanged. The
  firmware re-reads sector 0 and lights its preserved data plus Q7 (ERR) with
  Q6 (OK) dark.
- A saved card image reopens in a fresh machine: selecting LOAD reads the
  previously saved byte from sector 0. With a missing card (present=false),
  SAVE/LOAD report ERR with no OK and data LEDs dark rather than stale data.
