# i8086-control-card — expected behaviour

## Circuit

A drawn 8088 control card: 8088 CPU, 62256 SRAM at 00000h-1FFFFh, 28C256 ROM at
E0000h-FFFFFh (the reset vector), an 8255 PPI at ports 00h-1Fh (Y0), an 8254 PIT
at 20h-3Fh (Y1) and an 8259 PIC at 40h-5Fh (Y2). The I/O decoder is the
OR-tree + 74HC04 + 74HC138 network; memory is decoded by the first 74HC138
(Y0=RAM, Y7=ROM). 8255 port A has eight switches with 10k pulldowns, port B
has eight LEDs through 330 ohm resistors, and port C bit 0 drives a heartbeat
LED through a 330 ohm resistor. PIT OUT0 is wired to PIC IR0.

## Program

The gallery ROM is assembled from main.s. At reset the guest sets DS/SS=0,
installs the IRQ0 handler at F800:0400h, configures the 8255 (A input, B and C
outputs), programs the 8259 for 8086 mode with IRQ0 unmasked, and starts 8254
counter 0 in mode 3 with divisor 16384 (00h then 40h at port 20h). The main
loop increments word 0000:0500h and copies port 00h to port 01h. The ISR
increments word 0000:0502h and byte 0000:0504h; every 32 ticks it reads port
02h, toggles bit 0, and writes it back, then acknowledges the PIC with EOI
(20h) and returns with IRET.

## Observable behaviour

- With all switches open, PPI port A reads low and port B drives all eight LEDs
  off. Closing switch SWn drives PAn high, the next main-loop pass reads port
  00h and writes that bit to port 01h, and the matching port B LED lights.
- The PIT/PIC wiring raises IRQ0 repeatedly. The ISR at F800:0400h runs at
  least three times within 100 ms, leaves PIC ISR clear after EOI, and returns
  to the main loop, whose counter at 0500h continues advancing between
  interrupts.
- Every 32 interrupts the ISR toggles PC0, so the heartbeat LED changes state
  roughly once per 0.44 seconds; masking IRQ0 in the PIC or cutting the PIT
  OUT0 -> PIC IR0 wire suppresses both the PC0 toggles and the ISR counter
  while the main loop keeps running and the switch-mirror LEDs stay live.
- The independent logical I/O trace and the ALE-latched 8088 bus trace agree on
  every port cycle: port 00h reads, port 01h/02h writes, PIT control/reload at
  20h/23h, and PIC command/EOI writes at 40h.
