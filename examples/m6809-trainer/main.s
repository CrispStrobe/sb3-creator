; m6809-trainer — MC6809 trainer with MC6850 ACIA and MC6821 PIA
; ROM is 4 KiB at F000-FFFF (reset vector at FFFE -> F000); RAM is 0000-7FFF.
; ACIA is selected at A000-BFFF (registers A000 status/control, A001 RX/TX).
; PIA is selected at C000-DFFF (CRA C001, DDRA C000, CRB C003, DDRB C002,
; ORA C000, ORB C002). Port A reads eight switches; port B drives eight LEDs.
; The loop mirrors PA -> PB and echoes received ACIA bytes back through TX.
        ORG $F000
START:
        LDS #$7FFF
        CLRA
        STA $C001        ; CRA=0: select DDRA
        STA $C000        ; DDRA=0: port A input
        LDA #$04
        STA $C001        ; CRA=$04: select ORA
        CLRA
        STA $C003        ; CRB=0: select DDRB
        LDA #$FF
        STA $C002        ; DDRB=$FF: port B output
        LDA #$04
        STA $C003        ; CRB=$04: select ORB
        LDA #$03
        STA $A000        ; ACIA master reset
        LDA #$15
        STA $A000        ; 8N1, /16
LOOP:
        LDA $C000        ; switches on PA
        STA $C002        ; LEDs on PB
        LDA $A000        ; ACIA status
        ANDA #$01        ; RDRF?
        BEQ LOOP
        LDA $A001        ; received byte
        STA $A001        ; echo it
        BRA LOOP
        ORG $FFFE
        FDB START
        END
