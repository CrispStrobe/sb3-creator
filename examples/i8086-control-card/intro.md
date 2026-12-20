---
level: intermediate
age: 12+
prereqs: [gpio]
teaches: [8086, 8088, 8255-ppi, 8254-pit, 8259-pic, interrupts, port-io]
---
## What you see
An Intel 8088 control-card computer on a bus: an 8255 PPI with eight DIP switches on port A, eight LEDs on port B and one heartbeat LED on port C, an 8254 PIT wired to an 8259 PIC, and an 8255/8254/8259 decode built from 74HC logic. The main loop continuously copies the switch byte from port A to the port B LEDs. Every PIT tick raises IRQ0, the PIC calls the handler at F800:0400h, and the handler sends EOI and returns with IRET. Every 32 interrupts the handler toggles PC0, so the blue heartbeat LED blinks about once a second.

## Try this
1. Click **Run** and watch the LEDs. With all switches open the eight main LEDs stay dark and the blue heartbeat LED on PC0 toggles about once per second.
2. In **Controller**, click **SW0**–**SW7** to close or open switches. The PPI port A pins follow the switches, the guest reads port 00h, and the matching LED on port B lights immediately. The **LED0**–**LED7** gauges mirror the port B pins and **HB** mirrors PC0.
3. Open **Debugger** and inspect the 8255/8254/8259 state, or pause and read the counters: the main-loop counter at 0000:0500h and the interrupt counter at 0000:0502h advance independently, while the interrupt counter at 0502h changes in steps of one per PIT tick.
4. Find the wire from **pit1.OUT0** to **pic1.IR0** and the two 74HC138 decoders: memory is decoded by Y0/Y7 and the I/O ports by the OR-tree + inverter + Y0/Y1/Y2 (PPI 00h, PIT 20h, PIC 40h). Mask IRQ0 in the PIC or cut the OUT0-to-IR0 wire and the heartbeat LED stops toggling while the main loop keeps mirroring the switches.

## What is going on
The 8088 has no GPIO pins of its own; it reaches peripherals over the bus. The 8255 exposes port A, port B and port C at I/O addresses 00h, 01h and 02h, so the switches, LEDs and heartbeat are simply parallel port bits. The 8254 counter 0 divides its 1.193 MHz clock by 16384 and its OUT0 pin is wired to the 8259 IRQ0 input. The 8259 vectors that request to interrupt type 08h; the guest installed F800:0400h in the interrupt vector table, and the handler increments the tick count, toggles PC0 every 32 ticks, and writes EOI (20h) to the PIC so the next tick can arrive.

## Why it matters
This is the classic 8088 trainer pattern: a CPU, a parallel port for switches and LEDs, and a timer interrupt controller. Once you can see the switch byte cross the bus to the LED port and see an interrupt handler run without stopping the main loop, you have the minimum hardware needed to debug almost any early PC-style peripheral.
