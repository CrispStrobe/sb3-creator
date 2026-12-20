; i8086-sampling-card — 8088 sampling card (ADC0809 + DAC0832 + 8255 status)
; Boot vector at F800:0000 in 32 KiB ROM; RAM is 00000h-1FFFFh.
; Port 0300h-030Fh: ADC0809 (Y0); port 0310h-031Fh: DAC0832 (Y1);
; port 0320h-032Fh: 8255 PPI (Y2), port A switch input, port B LED output.
; PA0 selects ADC channel 0 (open) or channel 1 (closed); the sampled byte
; lights the port B LEDs and updates the DAC.
ORG 0000h
START:
    CLI
    XOR AX, AX
    MOV SS, AX
    MOV SP, 0FFF0h
    MOV DS, AX
    MOV AL, 90h
    MOV DX, 0323h
    OUT DX, AL                   ; 8255: A input, B and C outputs
LOOP:
    MOV DX, 0320h
    IN AL, DX                    ; read PPI port A (PA0 = channel select)
    MOV BL, AL
    AND AL, 01h
    MOV DX, 0300h
    ADD DL, AL                   ; channel 0 = port 0300h, channel 1 = port 0301h
    OUT DX, AL                   ; A0-A2 select the multiplexer channel, value ignored
WAIT_EOC:
    MOV DX, 0308h
    IN AL, DX                    ; ADC status
    TEST AL, 01h                 ; EOC bit
    JZ WAIT_EOC
    MOV DX, 0300h
    IN AL, DX                    ; read converter code
    MOV DX, 0321h
    OUT DX, AL                   ; show code on port B LEDs
    MOV DX, 0310h
    OUT DX, AL                   ; send code to the DAC
    JMP LOOP
ORG 7FF0h
    JMP 0F800h:0000h
END
