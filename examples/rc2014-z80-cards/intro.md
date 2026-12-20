---
level: intermediate
age: 12+
prereqs: [gpio]
teaches: [z80, rc2014, 74hc244, 74hc374, port-io, card-bus]
---
## What you see
A Z80 card-bus computer built from swappable RC2014-style modules: a 28C256 ROM at 0000h-7FFFh, a 62256 SRAM at 8000h-FFFFh, an MC6850 ACIA serial card at ports 80h-FFh, a 74HC244 input buffer card at ports 00h-7Fh, and a 74HC374 output latch card at ports 00h-7Fh. Eight controller switches drive the 74HC244 input card through 10k pulldowns. Eight LEDs hang off the 74HC374 outputs through 220 ohm resistors. The ROM program reads the input buffer at port 00h, writes the same byte to the output latch at port 00h, and repeats.

## Try this
1. Click **Run**. With all switches open the 74HC244 inputs are pulled low, so all eight LEDs stay dark.
2. In **Controller**, click **SW0**–**SW7**. Each closed switch drives the matching 74HC244 input high; the program reads port 00h and writes it to the 74HC374 latch, so the matching LED lights. The **LED0**–**LED7** gauges mirror the latch output pins.
3. Watch a pattern walk across the LEDs by closing SW0, then SW1, then SW2, and so on. Because the 74HC244 reads and the 74HC374 writes share ports 00h-7Fh, the bus decode uses /RD for the input buffer and /WR for the output latch.
4. Find the three 74HC00 glue chips and the 74HC32: they decode address line A15 into ROM low half and RAM high half and qualify the I/O cards with /IORQ, A7 and /RD or /WR. The ACIA card sits at ports 80h-FFh with CS1 tied to A7.

## What is going on
The RC2014 idea is a backplane with small, single-purpose cards: CPU, clock, ROM, RAM, serial, input and output. Here the clock and CPU drive one shared 8-bit data bus and 16-bit address bus; each card decodes only the address and control lines it needs. The 74HC244 input card is an 8-bit tri-state buffer, so the CPU reads the switch levels on port 00h. The 74HC374 output card is an 8-bit latch, so a write to port 00h stores the byte and holds it on the LEDs. The 74HC00/74HC32 glue makes the two cards share a port window without bus contention, because only the buffer answers a read and only the latch answers a write.

## Why it matters
Card buses like RC2014, S-100 and the IBM PC's ISA slots are how early microcomputers grew from one board to a system: a CPU talks to addressable cards, and each card adds memory, serial I/O or a parallel port without changing the CPU. Once you can see the Z80's IN and OUT cycles light the input buffer and latch cards, you can read and debug almost any bus-attached peripheral.
