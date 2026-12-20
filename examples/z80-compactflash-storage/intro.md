---
level: intermediate
age: 13+
prereqs: [gpio]
teaches: [z80, compactflash, storage, sectors, error-handling]
---
## What you see
A Z80 storage trainer with a 32 KiB 28C256 ROM at 0000h-7FFFh, a 62256 SRAM at 8000h-FFFFh, an 8-bit CompactFlash card at ports 30h-37h, a 74HC374 LED latch at 40h and a 74HC244 switch buffer at 50h. A 74HC138 decodes the I/O window, and a 74HC00 inverts A15 so ROM sits low and SRAM sits high. Eight switches feed the input buffer: **SW0**–**SW4** are five data bits, **SW5** requests a SAVE to sector 0, **SW6** requests a LOAD from sector 0, and **SW7** requests a REFUSED write to sector 9. Seven LEDs show the result: **LED0**–**LED4** display the data bits, **LED_OK** lights green on a successful save/load, and **LED_ERR** lights red on a refused or failed operation.

## Try this
1. Click **Run** with all switches open. The program keeps the outputs dark while no command is requested.
2. Close **SW0**, **SW2** and **SW4** (data value 15h), then close **SW5** (SAVE). The firmware writes a 512-byte sector to LBA 0, reads it back through the CompactFlash data port, lights **LED0**, **LED2** and **LED4** and switches **LED_OK** on. Check the card's sector 0 in the machine state: its first byte is 15h and the remaining 511 bytes are zero.
3. Open **SW5**, change the data switches to another value (for example close **SW1** and **SW3**, value 0Ah), and close **SW6** (LOAD). The LEDs return to 15h with **LED_OK** lit: the program read the stored sector back from the card instead of using the switch pattern.
4. Open **SW6**, choose a different value again and close **SW7** (REFUSE). The firmware tries to write sector 9, which is outside the card's eight sectors. The card reports an error and keeps sector 0 unchanged; after re-reading sector 0 the firmware shows the old value on **LED0**–**LED4** with **LED_ERR** lit and **LED_OK** off.
5. Open all switches and reset the machine, then close **SW6** (LOAD) with **SW7** open: the saved byte is still in the card image and loads again, showing that storage survives a CPU reset while RAM contents would not.

## What is going on
The CompactFlash card speaks the 8-bit True-IDE task-file subset. Eight consecutive ports are its registers: DATA at 30h, ERROR/FEATURES at 31h, SECTOR COUNT at 32h, LBA0–LBA2 at 33h–35h, DEVICE/HEAD at 36h and STATUS/COMMAND at 37h. To write sector 0, the firmware writes zero to LBA0–LBA2, sends command 30h (WRITE SECTORS) to port 37h, then streams 512 bytes to the data port: the selected data byte followed by 511 zeros. The card stages those bytes and commits them to the image only after the final byte. To read, it sends command 20h (READ SECTORS) and clocks 512 bytes out of the data port, saving the first byte and discarding the rest. Writing sector 9 sets the address beyond the eight-sector image, so the card immediately raises the ERR/IDNF condition and accepts no data; the old image stays intact. The firmware checks the ERR bit in the status register, keeps the chosen data byte in register H across calls, and drives the LED latch with bit 6 for OK or bit 7 for ERR alongside the five data bits. On a missing card, every status and data read floats at FFh with ERR set, so the same error path rejects the operation instead of returning stale data.

## Why it matters
Real storage needs more than moving bytes: a sector protocol defines addressing, a transfer length, and status/error reporting. A staging buffer that commits only after a complete sector and an out-of-range check that refuses a bad write are what keep the last good image from being corrupted by a failed operation. The same pattern — command, status, bounded transfer, explicit refusal, persistence across reset — appears in SD cards, floppy controllers and filesystems.
