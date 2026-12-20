---
level: intermediate
age: 13+
prereqs: [gpio]
teaches: [i8088, i8255, ppi, 28c256, eeprom, programming, bus]
---
## What you see
An 8088 trainer with a 32 KiB firmware ROM at E0000h-FFFFFh (reset vector at F8000h), a 62256 SRAM at 00000h-1FFFFh, two 8255 PPIs and a 28C256 EEPROM target. The firmware ROM and SRAM hang off the CPU address/data bus through a 74HC138 memory decoder. The target EEPROM does **not**: its address lines A0-A14 and data lines D0-D7 are wired to the two 8255 port chips, and its /WE, /CE and /OE control inputs are driven by PPI2 port B. PPI1 at ports 0300h-030Fh has PA on the EEPROM data bus, PB on A0-A7 and PC on eight LEDs. PPI2 at 0310h-031Fh has PA0-A6 on A8-A14, PB0-PB2 on /WE, /CE and /OE, and PC0-PC7 on eight switches with 10k pulldowns. A 74HC00/74HC32/74HC04 glue network lets the I/O decoder place the two PPIs at 0300h and 0310h.

## Try this
1. Click **Run**. The program sets up both PPIs, drives the selected switch pattern onto the EEPROM, pulses /WE, reads the byte back through PPI1 port A, and shows the result on the eight LEDs and **LED0**–**LED7** LEDs in **Controller**.
2. Close **SW1** and **SW6** (value 42h) and wait a moment: the readback byte 42h appears on the LEDs. Then open those switches, close **SW0** and **SW7** (value 81h), and the LEDs change to 81h. The delay loop makes each readback visible before the next pass.
3. Watch the EEPROM pins in the circuit view. During the write phase PPI1 PA presents the data and PPI2 PB walks /CE and /WE low and back high; the 28C256 commits the byte on the trailing edge of /WE. During the read phase PPI1 port A is switched to input, PPI2 asserts /OE and /CE low, and the EEPROM drives the data bus back into PA.
4. Inspect RAM 0400h in **Debugger**: it holds the last verified readback byte, proving the bit pattern in AL came from the EEPROM's D pins rather than from the switch port.

## What is going on
An 8255 PPI is a parallel interface chip: the CPU writes a control word to the control register (the fourth register offset, 0303h for PPI1 and 0313h for PPI2) to choose which port bits are inputs or outputs, then sends bytes to the ports with OUT and reads pin levels with IN. Here the two PPIs together provide 15 address outputs (PPI1 PB for A0-A7, PPI2 PA0-A6 for A8-A14), a bidirectional 8-bit data port (PPI1 PA) and three control outputs (PPI2 PB0-PB2). Because the 8088 has no built-in parallel GPIO pins, this is how a real retro trainer drives a parallel EEPROM. The firmware toggles /CE and /WE to write the byte at address 0100h, disables the EEPROM output while writing to avoid bus contention, then switches PPI1 PA to input and asserts /OE to read the stored byte back. Writing 90h to PPI1's control register makes PA an input; writing 80h makes PA an output again. That readback is the moment the example alternates: the LED latch shows the last byte, and the loop delays before sampling the switches again.

## Why it matters
EEPROM programmers are how firmware gets into embedded boards when a plain ROM image cannot be loaded over a serial cable. The pattern here — a microcontroller or CPU using general-purpose parallel ports as an address latch, a data bus and write/read strobes — is the same one used by small AVR/8051 programmers and by Z80/808x expansion cards. Seeing the EEPROM off the CPU bus also makes clear that a memory chip's pins are just address, data and control wires: if you can drive those wires from any port, you can program or read it.
