; rc2014-z80-cards — Z80 RC2014-style card-bus switch-to-LED monitor
; 74HC244 input buffer card: 8 switches at port 00h (read); 74HC374 output
; latch card: 8 LEDs at port 00h (write). The direction-aware decode lets
; both cards share the $00-$7F port window: /RD selects the buffer, /WR
; clocks the latch. The MC6850 ACIA is decoded at $80-$FF for serial I/O.
ORG 0000h
LOOP:
    IN A, (00h)        ; read the 74HC244 input-card switches
    OUT (00h), A       ; write the 74HC374 output-card LEDs
    JR LOOP
END
