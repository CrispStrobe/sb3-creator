; i8086-ne2000-ping — 8088 PC with an NE2000 card on the local hub
; Boot vector at F800:0000 in a 32 KiB ROM; RAM is 00000h-1FFFFh.
; Port 0300h-031Fh: 8255 PPI (A switches, B LEDs, C status: PC0 INIT, PC1 TX, PC2 RX).
; Port 0320h-033Fh: NE2000 card registers (A0-A4), remote DMA data at 0330h.
; The guest initialises the NIC, transmits PING42 to MAC 02:00:00:80:00:0b,
; then mirrors port A switches to port B LEDs and polls the receive ring; a
; peer's reply lights PC2 and lands at 0500h.
ORG 0000h
START:
    CLI
    XOR AX, AX
    MOV SS, AX
    MOV SP, 0FFF0h
    MOV DS, AX
    MOV AL, 90h
    MOV DX, 0303h
    OUT DX, AL          ; PPI: A input, B and C outputs
    MOV AL, 00h
    MOV DX, 0301h
    OUT DX, AL          ; LEDs off
    MOV AL, 00h
    MOV DX, 0302h
    OUT DX, AL          ; status LEDs off
    MOV AL, 21h
    MOV DX, 0320h
    OUT DX, AL
    MOV AL, 48h
    MOV DX, 032Eh
    OUT DX, AL
    MOV AL, 00h
    MOV DX, 032Ah
    OUT DX, AL
    MOV AL, 00h
    MOV DX, 032Bh
    OUT DX, AL
    MOV AL, 04h
    MOV DX, 032Ch
    OUT DX, AL
    MOV AL, 02h
    MOV DX, 032Dh
    OUT DX, AL
    MOV AL, 46h
    MOV DX, 0321h
    OUT DX, AL
    MOV AL, 80h
    MOV DX, 0322h
    OUT DX, AL
    MOV AL, 46h
    MOV DX, 0323h
    OUT DX, AL
    MOV AL, 0FFh
    MOV DX, 0327h
    OUT DX, AL
    MOV AL, 0Bh
    MOV DX, 032Fh
    OUT DX, AL
    MOV AL, 61h
    MOV DX, 0320h
    OUT DX, AL
    MOV AL, 02h
    MOV DX, 0321h
    OUT DX, AL
    MOV AL, 00h
    MOV DX, 0322h
    OUT DX, AL
    MOV AL, 00h
    MOV DX, 0323h
    OUT DX, AL
    MOV AL, 80h
    MOV DX, 0324h
    OUT DX, AL
    MOV AL, 00h
    MOV DX, 0325h
    OUT DX, AL
    MOV AL, 0Ah
    MOV DX, 0326h
    OUT DX, AL
    MOV AL, 47h
    MOV DX, 0327h
    OUT DX, AL
    MOV AL, 21h
    MOV DX, 0320h
    OUT DX, AL
    MOV AL, 00h
    MOV DX, 032Dh
    OUT DX, AL
    MOV AL, 22h
    MOV DX, 0320h
    OUT DX, AL
    MOV AL, 01h
    MOV DX, 0302h
    OUT DX, AL          ; PC0 = INIT
    ; remote-write PING42 into the card TX page 40h
    MOV AL, 22h
    MOV DX, 0320h
    OUT DX, AL
    MOV AL, 00h
    MOV DX, 0328h
    OUT DX, AL
    MOV AL, 40h
    MOV DX, 0329h
    OUT DX, AL
    MOV AL, 14h
    MOV DX, 032Ah
    OUT DX, AL
    MOV AL, 00h
    MOV DX, 032Bh
    OUT DX, AL
    MOV AL, 12h
    MOV DX, 0320h
    OUT DX, AL
    MOV AL, 02h
    MOV DX, 0330h
    OUT DX, AL
    MOV AL, 00h
    MOV DX, 0330h
    OUT DX, AL
    MOV AL, 00h
    MOV DX, 0330h
    OUT DX, AL
    MOV AL, 80h
    MOV DX, 0330h
    OUT DX, AL
    MOV AL, 00h
    MOV DX, 0330h
    OUT DX, AL
    MOV AL, 0Bh
    MOV DX, 0330h
    OUT DX, AL
    MOV AL, 02h
    MOV DX, 0330h
    OUT DX, AL
    MOV AL, 00h
    MOV DX, 0330h
    OUT DX, AL
    MOV AL, 00h
    MOV DX, 0330h
    OUT DX, AL
    MOV AL, 80h
    MOV DX, 0330h
    OUT DX, AL
    MOV AL, 00h
    MOV DX, 0330h
    OUT DX, AL
    MOV AL, 0Ah
    MOV DX, 0330h
    OUT DX, AL
    MOV AL, 88h
    MOV DX, 0330h
    OUT DX, AL
    MOV AL, 0B5h
    MOV DX, 0330h
    OUT DX, AL
    MOV AL, 50h
    MOV DX, 0330h
    OUT DX, AL
    MOV AL, 49h
    MOV DX, 0330h
    OUT DX, AL
    MOV AL, 4Eh
    MOV DX, 0330h
    OUT DX, AL
    MOV AL, 47h
    MOV DX, 0330h
    OUT DX, AL
    MOV AL, 34h
    MOV DX, 0330h
    OUT DX, AL
    MOV AL, 32h
    MOV DX, 0330h
    OUT DX, AL
    MOV AL, 40h
    MOV DX, 0324h
    OUT DX, AL
    MOV AL, 14h
    MOV DX, 0325h
    OUT DX, AL
    MOV AL, 00h
    MOV DX, 0326h
    OUT DX, AL
    MOV AL, 26h
    MOV DX, 0320h
    OUT DX, AL
    MOV AL, 1
    MOV [0400h], AL             ; TXSENT marker
    MOV AL, 03h
    MOV DX, 0302h
    OUT DX, AL          ; PC0 + PC1 = INIT + TX
MAIN:
    MOV DX, 0300h
    IN AL, DX
    MOV DX, 0301h
    OUT DX, AL                  ; mirror switches to PB LEDs
    MOV AL, [0401h]
    CMP AL, 1
    JE MAIN                     ; reply already consumed
    MOV AL, 61h
    MOV DX, 0320h
    OUT DX, AL          ; page 1
    MOV DX, 0327h
    IN AL, DX                   ; CURR
    MOV BL, AL
    MOV AL, 22h
    MOV DX, 0320h
    OUT DX, AL          ; page 0, started
    MOV DX, 0323h
    IN AL, DX                   ; BNRY
    INC AL                      ; next page = BNRY + 1
    CMP AL, BL
    JE MAIN                     ; ring empty
    MOV BH, AL
    MOV AL, 00h
    MOV DX, 0328h
    OUT DX, AL
    MOV AL, 00h
    MOV DX, 0329h
    OUT DX, AL
    MOV DX, 0329h
    MOV AL, BH
    OUT DX, AL
    MOV AL, 04h
    MOV DX, 032Ah
    OUT DX, AL
    MOV AL, 00h
    MOV DX, 032Bh
    OUT DX, AL
    MOV AL, 0Ah
    MOV DX, 0320h
    OUT DX, AL
    MOV DX, 0330h
    IN AL, DX                   ; status
    IN AL, DX                   ; next page
    MOV BL, AL
    IN AL, DX                   ; length low
    MOV CL, AL
    IN AL, DX                   ; length high
    MOV CH, AL
    SUB CX, 4
    MOV AL, 04h
    MOV DX, 0328h
    OUT DX, AL
    MOV DX, 0329h
    MOV AL, BH
    OUT DX, AL
    MOV DX, 032Ah
    MOV AL, CL
    OUT DX, AL
    MOV DX, 032Bh
    MOV AL, CH
    OUT DX, AL
    MOV AL, 0Ah
    MOV DX, 0320h
    OUT DX, AL
    MOV DI, 0500h
READ_RX:
    MOV DX, 0330h
    IN AL, DX
    MOV [DI], AL
    INC DI
    DEC CX
    JNZ READ_RX
    MOV DX, 0323h
    MOV AL, BL
    DEC AL
    OUT DX, AL
    MOV AL, 1
    MOV [0401h], AL             ; RX consumed
    MOV AL, 07h
    MOV DX, 0302h
    OUT DX, AL          ; PC0 + PC1 + PC2 = INIT + TX + RX
    JMP MAIN
ORG 7FF0h
    JMP 0F800h:0000h
END
