# m6809-trainer — expected behaviour

## Circuit

A drawn MC6809 trainer: MC6809 CPU, 62256 SRAM at 0000h-7FFFh, 28C256 ROM
at F000h-FFFFh (4 KiB window), MC6850 ACIA at A000h-BFFFh and MC6821 PIA at
C000h-DFFFh. Two 74HC00 packages decode the ROM chip select from A15-A12.
ACIA chip selects are CS0=A13, CS1=A15, /CS2=A14 with RS=A0. PIA selects are
CS0=A15, CS1=A14, /CS2=A13 with RS0=A0 and RS1=A1. Eight switches with 10k
pulldowns drive PIA port A; eight LEDs with 330 ohm series resistors hang
off port B.

## Program

main.s is assembled into the 4 KiB ROM image; the reset vector at FFFEh is
F000h. The code initialises the PIA (DDRA=00h, DDRB=FFh, CRA=CRB=04h), resets
the ACIA and writes 15h (8N1, /16). The loop reads C000h and writes C002h so
port A mirrors to port B, then polls A000h for RDRF (bit 0) and echoes any
received byte through A001h.

## Observable behaviour

- The extractor decodes RAM 0000h-7FFFh, ROM F000h-FFFFh, ACIA at A000h with
  an 8 KiB window and PIA at C000h with an 8 KiB window.
- With all switches open PIA port A reads 00h and all eight LEDs stay dark.
  Closing switch SWn drives PAn high and the program mirrors it to PBn, so
  the LED lights and the Controller LED gauge reads 1.
- Opening switch SWn clears the LED; multiple closed switches appear as the
  bitwise OR of their positions.
- A byte sent to serial RX is echoed exactly once on TX through the MC6850
  ACIA, including zero bytes.
