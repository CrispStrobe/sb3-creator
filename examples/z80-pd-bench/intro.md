---
level: advanced
age: 16+
prereqs: []
teaches: [z80-cpu, retro-computing, address-decoding, glue-logic]
---
## What you see

This four-breadboard Z80 computer is based on the PainfulDiodes USB-FIFO
design. It has 32 KiB of ROM, 32 KiB of RAM, eight LEDs and four DIP switches.

## Try this

1. Click Run. The bundled ROM walks the LEDs from 0 to 7, then repeats.
2. Open **Build Machine** and select **Switch Mirror**. Flip the four DIP
   switches on the third breadboard to control LEDs 0–3.
3. Follow A15 from the CPU to the memory decode. With /MREQ low, A15 selects
   ROM in the lower half of memory and RAM in the upper half.

## How port 0 works

The CPU uses /IORQ to signal an I/O operation. A write to port 0 clocks
the 74HC374 latch that drives the LEDs. A read from port 0 enables the
74HC244 buffer that puts the DIP switch values on the data bus.

The original design used an FTDI UM245R USB FIFO to exchange bytes with
a host. This example simulates the switch and LED I/O. For serial I/O,
try the [Z80 Breadboard Computer](../z80-bench) with its MC6850 ACIA.
