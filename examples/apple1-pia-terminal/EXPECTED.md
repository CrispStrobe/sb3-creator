# apple1-pia-terminal — expected behaviour

## Circuit

A drawn W65C02 computer with a 62256 SRAM at 0000h-3FFFh, a 28C256 ROM
at 8000h-FFFFh, and an MC6821 PIA at 4000h-4FFFh decoded through two
74HC00 glue chips. PIA port A is wired to eight clickable SPST switches
with 10k pulldowns; PIA port B drives eight LEDs through 330 ohm resistors.
The 6502 extractor maps the PIA select and RS1/RS0 wiring into a pia
chip window at 4000h.

## Program

The gallery ROM is assembled from main.s. It configures the PIA
registers: CRA selects DDRA then ORA (port A input), CRB selects DDRB
then ORB, and DDRB is written FFh so all port B pins are outputs. The main
loop reads port A at 4000h and writes that byte to port B at 4002h.

## Observable behaviour

- The extractor decodes RAM 0000h-3FFFh, ROM 8000h-FFFFh and the MC6821
  PIA at 4000h-4FFFh, with the PIA register selects RS0=A0 and RS1=A1.
- With all switches open, PIA port A reads 00h and all eight LEDs stay
  dark. Closing switch SWn drives PAn high; after the main loop copies
  port A to port B, the matching LED lights and the Controller LED gauge
  reads 1.
- Opening SWn clears PAn and the matching LED again. Multiple closed
  switches appear as the bitwise union of their positions on the LEDs.
- The PIA control words are observable: CRA holds 04h (ORA selected) and
  CRB holds 04h (ORB selected), with DDRB set to FFh.
