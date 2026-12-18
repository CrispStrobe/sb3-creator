; z80-text-terminal — original reset program for the Searle-style Z80 bench.
;
; This is the readable source profile of the same program; the committed
; 32 KiB rom.bin is generated from the executable program.bw via C and SDCC
; by scripts/build-block-roms.mjs.
;
; I/O map (verified by check-extract.mjs):
;   $00  MC6845 address register (write)
;   $01  MC6845 data register (write)
;   $40  74HC244 keyboard IN buffer (PS/2 parallel byte)
;   $81  MC6850 ACIA data register (write)
; Shared screen RAM: $F000 (CRTC framebuffer window).

        ORG     $0000

start:
        LD      A, 49           ; R0: horizontal total - 1 (50 chars/line)
        OUT     ($00), A
        LD      A, 0
        OUT     ($01), A

        LD      A, 40           ; R1: 40 displayed columns
        OUT     ($00), A
        LD      A, 40
        OUT     ($01), A

        LD      A, 25           ; R6: 25 displayed rows
        OUT     ($00), A
        LD      A, 25
        OUT     ($01), A

        LD      A, 7            ; R9: 8 scan lines per row
        OUT     ($00), A
        LD      A, 7
        OUT     ($01), A

        LD      A, $20          ; R10: cursor disabled (bits 6:5 = 01)
        OUT     ($00), A
        LD      A, $20
        OUT     ($01), A

        LD      A, 'A'          ; write the initial glyph into shared screen RAM
        LD      ($F000), A

        LD      A, 'K'          ; keep the serial ACIA alive at $81
        OUT     ($81), A

scan:
        IN      A, ($40)        ; sample the keyboard buffer
        OR      A
        JR      Z, scan         ; 0 = no key
        CP      $FF
        JR      Z, scan         ; open bus $FF is not a key
        LD      ($F001), A      ; scanned PS/2 byte -> RAM key buffer
        LD      ($F000), A      ; and replace the screen cell
        HALT
