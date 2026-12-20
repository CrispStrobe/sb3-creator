# i8085-trainer — expected behaviour

## Circuit

A drawn Intel 8085 trainer: 8085 CPU, 74HC373 address latch on AD0-AD7 with
LE driven by ALE, 28C256 ROM at 0000h-7FFFh (/CE=A15), 62256 SRAM at
8000h-FFFFh (/CS=~A15 from a 74HC00 NAND inverter), a 74HC244 input buffer
on the I/O read side and a 74HC374 output latch on the I/O write side. Eight
switches with 10k pulldowns feed the 74HC244 A inputs; eight LEDs with 330
ohm series resistors hang from the 74HC374 Q outputs.

## Program

main.s assembles to the 32 KiB ROM image at 0000h. It executes MVI A,5Ah and
STA 8000h to prove the latched memory path, then loops with IN 42h, OUT 42h,
JMP 0005h so the switch byte is continuously copied to the output latch.

## Observable behaviour

- The extractor follows the 74HC373 latch from CPU AD0-AD7 to the memory
  A0-A7 lines and decodes ROM 0000h-7FFFh and RAM 8000h-FFFFh with no
  contention. The 74HC244 and 74HC374 are reported as direction-selected
  I/O cards on the shared port byte.
- After reset the program stores 5Ah at RAM 8000h and records port 42h reads
  and writes in the 8085 I/O trace. With all switches open the input buffer
  reads 00h and all output LEDs stay dark.
- Closing switch SWn drives the matching 74HC244 A input high; after the
  next IN/OUT pair the 74HC374 Qn pin and its LED turn on, and the Controller
  LED gauge reads 1. Opening the switch turns the LED off again.
- Multiple closed switches appear as the bitwise OR of their positions on the
  LEDs. The 8085 machine's internal bus trace reports the ALE-latched low
  address with each memory cycle.
