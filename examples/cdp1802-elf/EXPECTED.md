# cdp1802-elf — expected behaviour

## Circuit

A drawn RCA CDP1802 COSMAC ELF: CDP1802 CPU, 62256 SRAM with MA0-MA7 on
A0-A7 and A8-A14 grounded (256-byte page), an EF1 switch from 5V with a 10k
pulldown, and a green LED from Q through 330 ohms. EF2-EF4 are tied low. The
loaded 256-byte image is installed into the 1802's page at entry 0000h.

## Program

main.s documents the hand-assembled bytes. At 0000h B1 jumps to IDL when
EF1 is high. Otherwise the CPU executes SEQ, waits in two nested loops using
R1/R2 as counters (LDI/PLO, DEC/GLO, BNZ), clears Q with REQ, waits in the
same delay pair, and branches back to SEQ. Closing EF1 branches to IDL.

## Observable behaviour

- The extractor maps the 256-byte ELF page 0000h-00FFh and reports the EF1-EF4
  and Q front-panel signals.
- With EF1 open (low) the CPU is in RUN and Q emits alternating high/low
  events; the board Q pin and the green LED follow Q, and the Controller Q LED
  gauge reads 1 while Q is high.
- Closing EF1 (high) reaches IDL: the CPU becomes waiting, no further Q edges
  occur, and the LED holds the last Q level. A reset reloads the image at
  entry 0000h and restarts the blink loop.
