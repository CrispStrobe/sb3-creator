---
level: intermediate
age: 13+
prereqs: [gpio]
teaches: [8086, 8088, ne2000, ethernet, 8255-ppi, lan, remote-dma]
---
## What you see
An Intel 8088 PC with a 32 KiB 28C256 ROM at F8000h, a 62256 SRAM at 00000h, an 8255 PPI at I/O ports 0300h-031Fh, and an NE2000 Ethernet card at 0320h-033Fh. Eight clickable switches on PPI port A drive eight port B LEDs. Three status LEDs on port C show the card's progress: **INIT** (card initialised), **TX** (PING42 transmitted), and **RX** (a peer reply received). The guest ROM initialises the NE2000, transmits the frame `PING42` to MAC `02:00:00:80:00:0b`, mirrors the switches to the LEDs, and polls the card's receive ring. A peer on the same local hub can answer `PING42` with `PONG99`; the reply arrives in the card's ring, is copied to RAM at 0500h, and lights **RX**.

## Try this
1. Click **Run**. The **INIT** and **TX** LEDs light: the 8255 control word 90h makes port A input and ports B/C outputs, the NE2000 is reset and put into 8-bit byte mode, its MAC is written through page 1, and the 20-byte frame in the card's transmit page is sent with `START | TXP`.
2. In **Controller**, click **SW0**–**SW7**. The main loop reads port 0300h and writes port 0301h, so the matching LEDs on port B follow the switches. The **LED0**–**LED7** gauges mirror the 8255 port B pins.
3. Open **Debugger** and inspect the 8088 registers and RAM markers: `[0400h]` = 1 records the transmit, `[0401h]` = 1 records a consumed reply, and `[0500h]` holds the 60-byte received Ethernet frame. Without a peer on the local hub, **RX** stays off while the switches keep mirroring.
4. Find the I/O decoder: a 74HC138 with 74HC00/74HC32/74HC04 glue decodes ports 0300h-031Fh (Y0, PPI) and 0320h-033Fh (Y1, NE2000) whenever M/IO is low and A8/A9 are high. The card uses A0-A4 for its 32-register window; port 0330h is the remote DMA data port.

## What is going on
The NE2000 is a DP8390-style Ethernet controller behind 32 I/O ports. Its 16 KiB buffer RAM is not mapped into the CPU's memory space: the driver reaches it only through remote DMA by writing an address to RSAR, a count to RBCR, issuing a remote write or read in the command register, and streaming bytes through the data port at +10h. A transmitted frame is written into a page (40h here), its page and byte count are placed in TPSR/TBCR, and setting TXP sends it. Received frames land in a ring between PSTART and PSTOP, each prefixed by a four-byte header (status, next page, length low/high); the host reads the header and payload, then advances BNRY so the ring has space again. The 8255 PPI gives the 8088 simple switch inputs and LED outputs without needing a serial terminal.

## Why it matters
The NE2000 is the classic ISA Ethernet card that MS-DOS and early Linux drivers were written for. Seeing its register page, remote DMA buffer, transmit page and receive ring work offline shows the same building blocks used by real network drivers — initialisation, MAC programming, frame transmit and ring-buffer receive — without touching a host network or depending on a cloud service.
