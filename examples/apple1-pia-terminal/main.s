; apple1-pia-terminal — Apple-1-style 6820/6821 PIA parallel terminal
; ROM at 8000h-FFFFh; RAM at 0000h-3FFFh; MC6821 PIA at 4000h-4FFFh.
; PIA registers: 4000 ORA/DDRA, 4001 CRA, 4002 ORB/DDRB, 4003 CRB.
; Port A reads eight switches; port B drives eight LEDs through 330 ohms.
START:
    LDA #$00
    STA $4001      ; CRA: select DDRA
    LDA #$04
    STA $4001      ; CRA: select ORA (port A is input)
    LDA #$00
    STA $4003      ; CRB: select DDRB
    LDA #$FF
    STA $4002      ; DDRB = $FF: all port B pins are outputs
    LDA #$04
    STA $4003      ; CRB: select ORB (port B is output)
LOOP:
    LDA $4000      ; read PIA port A switches
    STA $4002      ; write PIA port B LEDs
    JMP LOOP
