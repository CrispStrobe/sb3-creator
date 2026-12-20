---
level: intermediate
age: 12+
prereqs: [gpio]
teaches: [m6809, mc6809, mc6850, mc6821, acia, pia, port-io]
---
## What you see
A Motorola MC6809 trainer with a 32 KiB 62256 SRAM at 0000h-7FFFh, a 4 KiB 28C256 ROM image at F000h-FFFFh, an MC6850 ACIA serial console at A000h-BFFFh, and an MC6821 PIA at C000h-DFFFh. Eight clickable switches on PIA port A feed eight LEDs on port B through 330 ohm resistors. The ROM code at F000h initialises the PIA and ACIA, then loops: it copies port A to port B and, whenever the ACIA receives a byte, echoes that byte back out through TX so it appears in the Serial console.

## Try this
1. Click **Run**. With all switches open the eight LEDs are dark. An 8N1 serial console at 1 MHz (9600 baud style /16 prescaler model) is attached to the ACIA; sending any character returns the same character.
2. In **Controller**, click **SW0**–**SW7**. The MC6821 port A pins follow the switches, the 6809 loads C000h, stores the byte to C002h, and the matching LED on port B lights. The **LED0**–**LED7** gauges mirror the PIA port B pins.
3. Open **Debugger** and inspect the 6809 registers and the memory at F000h; the reset vector at FFFEh points to F000h. The PIA registers live at C000h-C003h and the ACIA registers at A000h-A001h.
4. Find the 74HC00 decode gates: A15 low selects RAM, A15-high selects the ACIA and the MC6809 vectors, and four NAND gates decode F000h-FFFFh for the ROM. Change one address wire and the decoded map refuses or moves the window.

## What is going on
The MC6809 is an 8/16-bit CPU with a 16-bit address bus, stack pointers X, Y, U and S, and a rich indexed addressing mode. Here the trainer uses direct extended addressing: LDA $C000 reads PIA port A, STA $C002 writes port B, and LDA $A000 tests the ACIA status bit RDRF before reading and writing A001h to echo a byte. The MC6821 PIA has four registers selected by RS1:RS0: DDRA/CRA and ORB/CRB configure and access its two 8-bit ports. The MC6850 ACIA is the serial UART: a master reset followed by control 15h selects 8 data bits, no parity, one stop bit and a /16 clock divide.

## Why it matters
The 6809 powered classic 8-bit machines such as the Tandy Color Computer and many industrial trainers. Seeing the CPU, memory map, parallel PIA and serial ACIA work together on one board is the pattern for every microcomputer of its generation: the CPU does not care whether the bytes come from RAM, ROM or a peripheral register, only which address window the decoder gives each chip.
