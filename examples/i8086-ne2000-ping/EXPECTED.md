# i8086-ne2000-ping — expected behaviour

## Circuit

A drawn Intel 8088 PC with a 32 KiB 28C256 ROM at E0000h-FFFFFh (reset
vector at F8000h), 62256 SRAM at 00000h-1FFFFh, an 8255 PPI at I/O ports
0300h-031Fh and an NE2000 card at 0320h-033Fh. 74HC138 memory and I/O
decoders with 74HC00/74HC32/74HC04 glue place RAM at 00000h, ROM at E0000h,
the PPI on Y0 and the NE2000 on Y1. Eight switches with 10k pulldowns drive
PPI port A; eight LEDs with 330 ohm series resistors sit on port B; three
status LEDs on PC0-PC2 show INIT, TX and RX.

## Program

The ROM is assembled from main.s. It configures the 8255 for A input and
B/C outputs (control word 90h), initialises the NE2000 from page 0/1 (stop,
byte mode, RCR, PSTART 46h, PSTOP 80h, BNRY 46h, IMR 0Bh, MAC
02:00:00:80:00:0a, CURR 47h, START), writes the 20-byte `PING42` frame to
card page 40h through remote DMA, sets TPSR/TBCR and commands `START|TXP`.
The main loop copies port A switches to port B LEDs, polls the NE2000 page 1
CURR and page 0 BNRY registers, reads any ring entry through remote DMA into
RAM 0500h, updates BNRY and lights PC2.

## Observable behaviour

- The extractor decodes RAM 00000h-1FFFFh, ROM E0000h-FFFFFh, PPI at 0300h
  (32-port G2 window) and NE2000 at 0320h (32-port card window).
- After reset the guest initialises both the PPI and NIC, sets TXSENT marker
  [0400h] = 1, transmits the `PING42` frame and lights the INIT and TX status
  LEDs. The transmitted Ethernet frame on an attached local `Lan` has
  destination 02:00:00:80:00:0b, source 02:00:00:80:00:0a, EtherType
  88b5h and payload `PING42`, padded to 60 bytes.
- With a local hub peer that answers `PING42` with `PONG99`, the receive
  ring delivers the reply to the card, the guest copies the 60-byte frame to
  RAM 0500h, sets [0401h] = 1, lights the RX status LED and leaves the peer
  reply visible in the RX buffer.
- Closing switches SWn drives the matching PPI port A pin high; the main
  loop copies port A to port B so the corresponding LED and Controller LED
  gauge read 1. Opening a switch clears that LED.
- With no peer on the link the card still initialises and transmits, the RX
  status LED stays off, and the switch-to-LED mirror keeps running.
