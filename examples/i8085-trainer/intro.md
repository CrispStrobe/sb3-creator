---
level: intermediate
age: 12+
prereqs: [gpio]
teaches: [8085, i8085, 74hc373, 74hc244, 74hc374, port-io, multiplexed-bus]
---
## What you see
An Intel 8085 trainer with a 32 KiB 28C256 ROM at 0000h-7FFFh, a 32 KiB 62256 SRAM at 8000h-FFFFh, an external 74HC373 address latch on the multiplexed AD0-AD7 bus, and I/O ports built from a 74HC244 input buffer and a 74HC374 output latch. Eight clickable switches feed the 74HC244; eight LEDs hang off the 74HC374 through 330 ohm resistors. The ROM program stores a marker at RAM 8000h and then loops reading port 42h and writing the same byte back to port 42h, so the switches mirror to the LEDs.

## Try this
1. Click **Run**. With all switches open the 74HC244 inputs are pulled low and all eight LEDs stay dark.
2. In **Controller**, click **SW0**–**SW7**. Closing switch SWn drives the matching 74HC244 A input high; the 8085 executes IN 42h and OUT 42h, and the matching LED on the 74HC374 latch lights. The **LED0**–**LED7** gauges mirror the output latch Q pins.
3. Open **Debugger** and inspect the 8085 registers and memory. The first instruction writes 5Ah to 8000h, proving the RAM path works; every loop iteration records the port 42h read and write in the I/O trace.
4. Find the 74HC373 on AD0-AD7: its LE pin is driven by ALE and its Q outputs feed A0-A7 of both memory chips. Without that external latch the low address byte would disappear after the ALE pulse, a classic 8085 multiplexed-bus fault.

## What is going on
The 8085 shares its low address bits A0-A7 with the data bus on AD0-AD7. During the address phase it pulses ALE high so an external 74HC373 captures the low byte; memory and I/O then use the latched address while the same pins carry data. A15 selects memory: when A15 is low, 28C256 /CE is active and ROM occupies 0000h-7FFFh; a 74HC00 NAND inverter drives 62256 /CS low for 8000h-FFFFh. The 8085 has a separate I/O space addressed by the 8-bit port number. Here port 42h is direction-selected: a read enables the 74HC244 to sample the switch byte, and a write updates the 74HC374 to drive the LEDs.

## Why it matters
The 8085 made the 8-bit microcomputer cheaper and easier to wire by integrating clock, interrupt vectors and a multiplexed bus. Learning why one external latch is needed on AD0-AD7 is the key hardware lesson that separates an 8085-style design from a 6502-style one.
