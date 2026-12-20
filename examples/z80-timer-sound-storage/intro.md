---
level: intermediate
age: 13+
prereqs: [gpio]
teaches: [z80, z8430, ctc, ay-3-8912, compactflash, timer, interrupts, storage]
---
## What you see
A Z80 trainer with 32 KiB 28C256 ROM at 0000h-7FFFh, 32 KiB 62256 SRAM at 8000h-FFFFh, a Z8430 CTC timer at ports 10h-13h, an AY-3-8912 sound chip at 20h/21h, an 8-bit CompactFlash card at 30h-37h, a 74HC374 LED latch at 40h and a 74HC244 switch buffer at 50h. A 74HC138 decodes the I/O window with 74HC00/74HC04 glue. The ROM configures CTC channel 0 for IM 2 interrupts, initialises AY tone A, writes the AY state bytes into CompactFlash sector 0, then loops echoing the eight switches to the eight LEDs. Each timer interrupt runs the ISR at 0200h, which increments a RAM counter and alternates the AY tone period between 100 and 150.

## Try this
1. Click **Run**. The **LED0**–**LED7** gauges follow **SW0**–**SW7** in **Controller**: the main loop reads the 74HC244 on port 50h and writes the 74HC374 on port 40h. The AY core makes sound and alternates between two tone periods as the CTC interrupts fire.
2. Open **Debugger** and inspect the RAM counter at 8002h: it increments once per timer interrupt, proving the CTC vector table at 8000h and the ISR at 0200h are executing. The CTC is programmed with vector base 0, control byte 85h and time constant 50.
3. Inspect the CompactFlash state: sector 0 begins with the four saved AY bytes (100, 0, 62, 15) followed by zeros, written through the 30h data port after the LBA registers and the 30h WRITE SECTORS command. This is a real 8-bit task-file CF card on the Z80 port bus, not a memory-mapped device.
4. Trace the I/O decode: 74HC138 outputs Y1..Y5 select CTC (10h-1Fh), AY (20h-2Fh, with Y2 inverted to A8), CompactFlash (30h-3Fh), the output latch (40h-4Fh) and the input buffer (50h-5Fh) whenever /IORQ is low. Move an address line and the decoded port window shifts or refuses.

## What is going on
The Z8430 CTC is a four-channel counter/timer. Channel 0 here is programmed in timer mode with interrupt enable, prescaler 16 and time constant 50, so it requests an interrupt every 800 CPU clocks. With IM 2, the Z80 reads a vector from the table at 8000h; the ISR acknowledges by returning with RETI. The AY-3-8912 is a three-voice programmable sound generator: an even port writes selects a register and the following odd port writes its value, so the ISR changes tone A's period register (R0/R1) and volume/mixer registers at each tick. The 8-bit CompactFlash card exposes the standard eight task-file registers: set LBA0-LBA2, issue command 30h through the command port, and stream 512 data bytes through port 30h. The Z80's IN/OUT instructions make the switch buffer, LED latch, timer, sound chip and storage card all look like simple byte ports.

## Why it matters
This is the Z80 peripheral pattern behind classic home computers, arcade boards and embedded controllers: a timer drives periodic interrupts, a sound chip supplies programmable tones, and a storage card holds persistent state over a small task-file port window. Seeing the timer, sound and storage side by side makes clear how independent cards share one CPU bus through address decoding and a handful of I/O instructions.
