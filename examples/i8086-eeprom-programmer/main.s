; i8086-eeprom-programmer — 8088 + two 8255 PPIs + 28C256 target EEPROM
; Firmware ROM at E0000h-FFFFFh, RAM at 00000h-1FFFFh.
; PPI1 at 0300h: PA EEPROM data bus, PB A0-A7, PC eight LEDs.
; PPI2 at 0310h: PA0-A6 A8-A14, PB0 /WE, PB1 /CE, PB2 /OE, PC0-7 switches.
; The main loop reads switches, programs that byte to EEPROM address 0100h
; using a /WE pulse, reads it back through PPI1 PA as an input, lights the
; LEDs with the readback byte and repeats.
ORG 0000h
START:
    CLI
    XOR AX, AX
    MOV SS, AX
    MOV SP, 0FFF0h
    MOV DS, AX
    MOV AL, 80h
    MOV DX, 0303h
    OUT DX, AL          ; PPI1: PA/PB/PC outputs
    MOV AL, 89h
    MOV DX, 0313h
    OUT DX, AL          ; PPI2: PA/PB outputs, PC inputs
    MOV AL, 07h
    MOV DX, 0311h
    OUT DX, AL          ; /CE=/OE=/WE=1 (idle)
    MOV AL, 00h
    MOV DX, 0301h
    OUT DX, AL          ; A0-A7 = 0
    MOV AL, 01h
    MOV DX, 0310h
    OUT DX, AL          ; A8 = 1 -> address 0100h
MAIN:
    MOV DX, 0312h
    IN AL, DX                           ; switches on PPI2 port C
    MOV BL, AL
    MOV AL, 80h
    MOV DX, 0303h
    OUT DX, AL          ; PPI1 PA data output
    MOV DX, 0300h
    MOV AL, BL
    OUT DX, AL                          ; present data byte
    MOV AL, 05h
    MOV DX, 0311h
    OUT DX, AL          ; /CE=0, /OE=1, /WE=1 (write arm)
    NOP
    NOP
    NOP
    NOP
    MOV AL, 04h
    MOV DX, 0311h
    OUT DX, AL          ; /WE=0
    NOP
    NOP
    NOP
    NOP
    MOV AL, 05h
    MOV DX, 0311h
    OUT DX, AL          ; /WE=1 trailing edge commits byte
    NOP
    NOP
    NOP
    NOP
    MOV AL, 07h
    MOV DX, 0311h
    OUT DX, AL          ; idle
    NOP
    NOP
    NOP
    NOP
    MOV AL, 90h
    MOV DX, 0303h
    OUT DX, AL          ; PPI1: PA input, PB/PC outputs
    MOV AL, 01h
    MOV DX, 0311h
    OUT DX, AL          ; /CE=0, /OE=0, /WE=1 (read)
    NOP
    NOP
    NOP
    NOP
    MOV DX, 0300h
    IN AL, DX                           ; read back EEPROM byte
    MOV BL, AL
    MOV [0400h], AL                     ; verification marker
    MOV AL, 07h
    MOV DX, 0311h
    OUT DX, AL          ; idle
    MOV AL, 80h
    MOV DX, 0303h
    OUT DX, AL          ; PPI1 all outputs (latches cleared)
    MOV DX, 0302h
    MOV AL, BL
    OUT DX, AL                          ; show readback byte on PC LEDs
    MOV CX, 0FFFh
DELAY:
    LOOP DELAY
    JMP MAIN
ORG 7FF0h
    JMP 0F800h:0000h
END
