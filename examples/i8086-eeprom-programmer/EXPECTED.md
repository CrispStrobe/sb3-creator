# i8086-eeprom-programmer — expected behaviour

## Circuit

A drawn Intel 8088 computer with a 32 KiB 28C256 firmware ROM at
E0000h-FFFFFh (reset vector at F8000h), a 62256 SRAM at 00000h-1FFFFh,
two 8255 PPIs at I/O ports 0300h-0310h and an off-bus 28C256 target EEPROM
marked `programmerTarget: true`. 74HC138 memory and I/O decoders with
74HC00/74HC32/74HC04 glue select RAM on memory Y0, firmware ROM on memory
Y7, PPI1 on I/O Y0 (0300h-030Fh) and PPI2 on I/O Y1 (0310h-031Fh).

PPI1 port A is the target EEPROM data bus D0-D7, port B is A0-A7 and port C
drives eight LEDs through 330 ohm series resistors. PPI2 port A0-A6 is
A8-A14, port B0-B2 are /WE, /CE and /OE, and port C0-C7 samples eight
switches with 10k pulldowns.

## Program

The firmware ROM is assembled from main.s into the 32 KiB image at
F8000h-FFFFFh with the reset jump at 7FF0h. The guest initialises PPI1 with
control word 80h (all three ports outputs), PPI2 with 89h (PA and PB
outputs, PC inputs), idles the target control lines at 07h (/WE=/CE=/OE high),
sets A0-A7 to 00h and A8 to 1 (address 0100h), then enters the main loop:
read PPI2 port C switches into BL, configure PPI1 PA as an output (80h) and
present BL on port A, arm the target with /CE low (/CE=0,/OE=1,/WE=1), pull
/WE low and return it high to commit the byte on the trailing edge, idle the
control lines, switch PPI1 PA to input (90h), assert /OE and /CE low
(/CE=0,/OE=0,/WE=1), read the EEPROM byte on PPI1 port A into AL, store it
at RAM 0400h, return the target to idle, configure PPI1 all outputs (80h),
write the verified BL byte to PPI1 port C LEDs, delay 0FFFh LOOP iterations
and repeat.

## Observable behaviour

- The extractor decodes RAM 00000h-1FFFFh, ROM E0000h-FFFFFh, PPI1 at
  port 0300h (16-port span) and PPI2 at port 0310h (16-port span). The
  programmer-target 28C256 is off the CPU bus and is not mapped as a memory
  window.
- Running the machine with switches SW1 and SW6 closed (byte 42h) programs
  target EEPROM address 0100h to 42h, reads the same byte back into RAM 0400h,
  and lights LEDs 1 and 6 directly from PPI1 port C pins PC1 and PC6. The
  Controller LED gauges for those pins read 1 while the others read 0.
- Opening SW1/SW6 and closing SW0/SW7 (byte 81h) programs and verifies 81h on
  the next loop pass: RAM 0400h and target EEPROM address 0100h both hold 81h
  and only LEDs 0 and 7 are lit.
- The target EEPROM is only changed on the trailing edge of a selected write
  cycle (/CE low, /WE low); with /CE high or /WE stuck low no new byte
  commits.
