; i8086-control-card — 8088 control card (8255 PPI + 8254 PIT + 8259 PIC)
; Boot vector at F800:0000 in a 32 KiB ROM; RAM is 00000h-1FFFFh.
; Port 00h-03h: 8255 PPI: port A switches input, port B LEDs output, port C heartbeat LED.
; Port 20h-23h: 8254 PIT, counter 0 mode 3, divisor 4000h.
; Port 40h-43h: 8259 PIC, IRQ0 -> INT 08h.
; IRQ0 enters the ISR at F800:0400, toggles PC0 every 32 ticks, and sends EOI.
ORG 0000h
START:
    CLI
    XOR AX, AX
    MOV SS, AX
    MOV SP, 0FFF0h
    MOV DS, AX
    MOV WORD PTR [32], 0400h      ; IVT entry 8 (IRQ0) -> F800:0400
    MOV WORD PTR [34], 0F800h
    MOV AL, 90h
    OUT 03h, AL                   ; 8255: A input, B and C outputs
    MOV AL, 13h
    OUT 40h, AL                   ; 8259 ICW1: single, ICW4 follows
    MOV AL, 08h
    OUT 41h, AL                   ; ICW2: IRQ0 -> INT 08h
    MOV AL, 01h
    OUT 41h, AL                   ; ICW4: 8086 mode
    MOV AL, 0FEh
    OUT 41h, AL                   ; unmask IRQ0
    MOV AL, 36h
    OUT 23h, AL                   ; 8254 counter 0, mode 3, lobyte/hibyte
    XOR AL, AL
    OUT 20h, AL                   ; divisor low byte = 00h
    MOV AL, 40h
    OUT 20h, AL                   ; divisor high byte = 40h (16384)
    STI
LOOP:
    INC WORD PTR [500h]           ; main-loop counter
    IN AL, 00h                    ; read switches on port A
    OUT 01h, AL                   ; mirror them on the port B LEDs
    JMP LOOP

ORG 0400h
ISR:
    PUSH AX
    INC WORD PTR [502h]           ; interrupt counter
    INC BYTE PTR [504h]
    MOV AL, [504h]
    AND AL, 1Fh                   ; every 32 ticks
    JNZ NOHB
    IN AL, 02h                    ; read port C latch
    XOR AL, 01h
    OUT 02h, AL                   ; toggle PC0 heartbeat LED
NOHB:
    MOV AL, 20h
    OUT 40h, AL                   ; EOI re-arms the PIC
    POP AX
    IRET

ORG 7FF0h
    JMP 0F800h:0000h
END
