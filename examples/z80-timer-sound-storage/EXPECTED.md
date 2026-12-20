# z80-timer-sound-storage — expected behaviour

## Circuit

A drawn Z80 trainer: Z80 CPU, 28C256 ROM at 0000h-7FFFh (/CE=A15 low),
62256 SRAM at 8000h-FFFFh (/CS=~A15 from a 74HC00 inverter), Z8430 CTC
(`z80_ctc`) at ports 10h-1Fh, AY-3-8912 at 20h-2Fh with Y2 inverted to A8,
8-bit CompactFlash (`compactflash8`) at 30h-3Fh, 74HC374 output latch at
40h-4Fh and 74HC244 input buffer at 50h-5Fh. A single 74HC138 decodes
A6:A4 from the I/O cycle when /IORQ is low. Eight switches with 10k pulldowns
feed the 74HC244 A inputs; eight LEDs with 330 ohm series resistors hang off
the 74HC374 Q outputs.

## Program

main.s assembles into the 32 KiB ROM at 0000h with its ISR at 0200h. The guest
sets SP=FFFFh, installs the IM 2 vector at 8000h -> 0200h, sets I=80h,
programs CTC channel 0 (vector base 0, control 85h, time constant 50), writes
AY tone A period 100, mixer 3Eh and volume 15, then saves the four bytes
100/0/62/15 to CompactFlash sector 0 through the eight task-file ports
(LBA0-LBA2=0, command 30h, 512 data bytes on port 30h). It enables interrupts
and loops reading port 50h switches and writing port 40h LEDs. Each CTC
interrupt increments RAM 8002h and alternates AY tone period 100/150 while
writing R0/R1 and returning with RETI.

## Observable behaviour

- The Z80 extractor decodes ROM 0000h-7FFFh, RAM 8000h-FFFFh and I/O ports:
  CTC at 10h, AY at 20h, CompactFlash at 30h, 74HC374 latch at 40h and
  74HC244 buffer at 50h.
- With all switches open the eight output LEDs stay dark. Closing switch SWn
  drives the matching 74HC244 input high; the program's IN/OUT loop lights the
  matching 74HC374 Qn pin and LED and the Controller LED gauge reads 1.
- The CTC raises IM 2 interrupts: RAM 8002h advances and the AY tone period
  alternates between 100 and 150, producing two distinct tone frequencies at
  the machine clock (1302 Hz and 1953 Hz at 4 MHz) while volume stays 15.
- The CompactFlash card is selected on the port bus and receives a 512-byte
  WRITE SECTORS transfer: sector 0 of the card image begins with the four AY
  state bytes (100, 0, 62, 15) and the remaining bytes are zero.
