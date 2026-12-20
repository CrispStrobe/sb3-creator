---
level: intermediate
age: 12+
prereqs: [gpio]
teaches: [6502, w65c02, mc6821, pia, parallel-io, memory-mapped-io]
---
## What you see
A W65C02 computer with an Apple-1-style terminal interface: a 32 KiB 28C256 ROM at 8000h-FFFFh, a 32 KiB 62256 SRAM at 0000h-3FFFh, and a Motorola MC6821 Peripheral Interface Adapter at 4000h-4FFFh. The ROM program configures PIA port A as an input with eight switches and port B as an output driving eight LEDs through 330 ohm resistors. The PIA register selects and chip selects are decoded with 74HC00 glue and address lines A12-A15.

## Try this
1. Click **Run**. With all switches open the PIA port A inputs are pulled low by their 10k resistors, so all eight LEDs stay dark.
2. In **Controller**, click **SW0**–**SW7**. Closing a switch drives the matching PIA PA input high; the program reads port A and writes port B, so the matching LED lights. The **LED0**–**LED7** gauges mirror the PIA port B pins.
3. Open and close several switches to build a byte on the LEDs: each switch controls one bit, with SW0 as bit 0 and SW7 as bit 7.
4. Find the MC6821 and the four PIA registers: 4000h is ORA/DDRA, 4001h is CRA, 4002h is ORB/DDRB and 4003h is CRB. The program selects each data register through bit 2 of its control register before using the port.

## What is going on
The MC6821 PIA is a parallel interface chip with two 8-bit ports and two data-direction registers. Writing 00h to the DDRA register makes all PA pins inputs, so the switches are read as logic levels; writing FFh to DDRB makes all PB pins outputs, so the latch value appears on the LEDs. The CRA and CRB control registers select whether a port address reaches the data register or the direction register, and the 74HC00 glue decodes the PIA's CS0, CS1 and /CS2 selects from the address bus. The W65C02 reads and writes those registers with ordinary memory-mapped LDA and STA instructions.

## Why it matters
The PIA is the classic bridge between a microprocessor bus and the outside world: the same port pair with configurable direction appears on the Apple-1, the Commodore PET, the Motorola 6800 trainer and countless industrial controllers. Once you can see memory-mapped port A switches flow through the PIA registers to port B LEDs, you have the basic pattern for keyboards, displays, latches and handshakes on almost any 8-bit computer.
