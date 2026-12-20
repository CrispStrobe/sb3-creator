; z80-compactflash-storage — save, reload and refused writes on an 8-bit CompactFlash card
; ROM 0000-7FFF, RAM 8000-FFFF. CompactFlash task file at ports 30h-37h,
; 74HC374 LED latch at 40h, 74HC244 switch buffer at 50h.
; Switches: SW0-SW4 data bits 0-4; SW5 SAVE sector 0; SW6 LOAD sector 0;
; SW7 REFUSE (attempt a write to sector 9 and show sector 0 unchanged).
; LEDs: Q0-Q4 data, Q6 OK, Q7 ERR.
START:
        LD SP, 0FFFFh
MAIN:
        IN A, (50h)
        LD B, A
        BIT 7, B
        JR NZ, DO_REFUSE
        BIT 5, B
        JR NZ, DO_SAVE
        BIT 6, B
        JR NZ, DO_LOAD
        JR DELAY
DO_LOAD:
        CALL READ_S0
        LD A, E
        OR A
        JR NZ, SHOW_ERR_ONLY
        JR SHOW_OK
DO_SAVE:
        LD A, B
        AND 1Fh
        LD H, A
        CALL WRITE_S0
        LD A, E
        OR A
        JR NZ, SHOW_ERR_ONLY
        CALL READ_S0
        LD A, E
        OR A
        JR NZ, SHOW_ERR_ONLY
        LD A, D
        CP H
        JR NZ, SHOW_ERR_ONLY
SHOW_OK:
        LD A, D
        AND 1Fh
        OR 40h
        OUT (40h), A
        JR DELAY
SHOW_ERR_ONLY:
        LD A, 80h
        OUT (40h), A
        JR DELAY
DO_REFUSE:
        LD A, B
        AND 1Fh
        LD H, A
        ; Sector 9 is outside the eight-sector card; the WRITE command must fail.
        XOR A
        OUT (34h), A
        OUT (35h), A
        LD A, 9
        OUT (33h), A
        LD A, 30h
        OUT (37h), A
        IN A, (37h)
        AND 01h
        JR Z, SHOW_ERR_ONLY
        ; The card has no staging buffer after the refused command, so the
        ; streamed bytes are ignored and sector 0 keeps its old value.
        LD A, H
        OUT (30h), A
        LD BC, 01FFh
REF_LOOP:
        XOR A
        OUT (30h), A
        DEC BC
        LD A, B
        OR C
        JR NZ, REF_LOOP
        CALL READ_S0
        LD A, E
        OR A
        JR NZ, SHOW_ERR_ONLY
        LD A, D
        AND 1Fh
        OR 80h
        OUT (40h), A
        JR DELAY
DELAY:
        LD DE, 0400h
DLY:
        DEC DE
        LD A, D
        OR E
        JR NZ, DLY
        JP MAIN
WRITE_S0:
        XOR A
        OUT (33h), A
        OUT (34h), A
        OUT (35h), A
        LD A, 30h
        OUT (37h), A
        IN A, (37h)
        AND 01h
        JR NZ, W_FAIL
        LD A, H
        OUT (30h), A
        LD BC, 01FFh
W_LOOP:
        XOR A
        OUT (30h), A
        DEC BC
        LD A, B
        OR C
        JR NZ, W_LOOP
        LD E, 0
        RET
W_FAIL:
        LD E, 1
        RET
READ_S0:
        XOR A
        OUT (33h), A
        OUT (34h), A
        OUT (35h), A
        LD A, 20h
        OUT (37h), A
        IN A, (37h)
        AND 01h
        JR NZ, R_FAIL
        IN A, (30h)
        LD D, A
        LD BC, 01FFh
R_LOOP:
        IN A, (30h)
        DEC BC
        LD A, B
        OR C
        JR NZ, R_LOOP
        LD E, 0
        RET
R_FAIL:
        LD E, 1
        RET
